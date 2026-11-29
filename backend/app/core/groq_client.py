import asyncio
import json
import logging
import math
import os
import re
import threading
import time
from collections import deque
from collections.abc import AsyncIterator, Callable
from contextlib import asynccontextmanager
from dataclasses import dataclass
from typing import Any, TypeVar

from dotenv import load_dotenv
from groq import AsyncGroq

load_dotenv()

logger = logging.getLogger(__name__)

groq_client: AsyncGroq | None = None

GROQ_FAST_MODEL = "openai/gpt-oss-20b"
GROQ_STRONG_MODEL = "openai/gpt-oss-120b"
GROQ_BACKUP_MODEL = GROQ_FAST_MODEL

T = TypeVar("T")


def _bounded_env_int(name: str, default: int, maximum: int, minimum: int = 0) -> int:
    raw_value = os.environ.get(name)
    try:
        value = int(raw_value) if raw_value is not None else default
    except ValueError as exc:
        raise ValueError(f"{name} must be an integer.") from exc
    if not minimum <= value <= maximum:
        raise ValueError(f"{name} must be between {minimum} and {maximum}.")
    return value


GROQ_MAX_REQUESTS_PER_MINUTE = _bounded_env_int("GROQ_MAX_REQUESTS_PER_MINUTE", 20, 30)
GROQ_MAX_REQUESTS_PER_DAY = _bounded_env_int("GROQ_MAX_REQUESTS_PER_DAY", 700, 1000)
GROQ_MAX_TOKENS_PER_MINUTE = _bounded_env_int("GROQ_MAX_TOKENS_PER_MINUTE", 6000, 8000)
GROQ_MAX_TOKENS_PER_DAY = _bounded_env_int("GROQ_MAX_TOKENS_PER_DAY", 150000, 200000)
GROQ_MAX_COMPLETION_TOKENS = _bounded_env_int("GROQ_MAX_COMPLETION_TOKENS", 2048, 8192, 1)
GROQ_MAX_CONCURRENT_REQUESTS = _bounded_env_int("GROQ_MAX_CONCURRENT_REQUESTS", 2, 4, 1)
GROQ_CONCURRENCY_WAIT_SECONDS = 60.0
GROQ_MAX_BUDGET_QUEUE_WAIT_SECONDS = 60.0
GROQ_REQUEST_TIMEOUT_SECONDS = 45.0


class GroqBudgetExceeded(RuntimeError):
    def __init__(
        self,
        message: str,
        retry_after: int = 60,
        *,
        code: str = "budget_exceeded",
        retryable: bool = True,
    ):
        super().__init__(message)
        self.retry_after = retry_after
        self.code = code
        self.retryable = retryable


@dataclass
class _TokenReservation:
    created_at: float
    tokens: int


class GroqUsageBudget:
    """Conservative per-process sliding-window limits for provider attempts."""

    def __init__(
        self,
        requests_per_minute: int,
        requests_per_day: int,
        tokens_per_minute: int,
        tokens_per_day: int,
    ):
        self.requests_per_minute = requests_per_minute
        self.requests_per_day = requests_per_day
        self.tokens_per_minute = tokens_per_minute
        self.tokens_per_day = tokens_per_day
        self._minute_requests: deque[float] = deque()
        self._daily_requests: deque[float] = deque()
        self._minute_tokens: deque[_TokenReservation] = deque()
        self._daily_tokens: deque[_TokenReservation] = deque()
        self._lock = threading.Lock()

    def reserve(self, estimated_tokens: int, now: float | None = None) -> _TokenReservation:
        current_time = time.monotonic() if now is None else now
        with self._lock:
            while self._minute_requests and self._minute_requests[0] <= current_time - 60:
                self._minute_requests.popleft()
            while self._daily_requests and self._daily_requests[0] <= current_time - 86400:
                self._daily_requests.popleft()
            while self._minute_tokens and self._minute_tokens[0].created_at <= current_time - 60:
                self._minute_tokens.popleft()
            while self._daily_tokens and self._daily_tokens[0].created_at <= current_time - 86400:
                self._daily_tokens.popleft()

            if estimated_tokens > self.tokens_per_minute:
                raise GroqBudgetExceeded(
                    "This prompt is over the configured Groq per-minute token budget.",
                    retry_after=60,
                    code="request_exceeds_minute_token_limit",
                    retryable=False,
                )
            if estimated_tokens > self.tokens_per_day:
                raise GroqBudgetExceeded(
                    "This prompt is over the configured Groq daily token budget.",
                    retry_after=86400,
                    code="request_exceeds_daily_token_limit",
                    retryable=False,
                )
            if len(self._minute_requests) >= self.requests_per_minute:
                raise GroqBudgetExceeded(
                    "The app's Groq request-per-minute cap has been reached.",
                    retry_after=(
                        max(1, math.ceil(self._minute_requests[0] + 60 - current_time))
                        if self._minute_requests
                        else 60
                    ),
                    code="minute_request_limit",
                    retryable=bool(self._minute_requests),
                )
            if len(self._daily_requests) >= self.requests_per_day:
                raise GroqBudgetExceeded(
                    "The app's Groq daily request cap has been reached.",
                    retry_after=86400,
                    code="daily_request_limit",
                    retryable=bool(self._daily_requests),
                )

            minute_total = sum(reservation.tokens for reservation in self._minute_tokens)
            if minute_total + estimated_tokens > self.tokens_per_minute:
                remaining_tokens = minute_total
                retry_after = 60
                for reservation in self._minute_tokens:
                    remaining_tokens -= reservation.tokens
                    if remaining_tokens + estimated_tokens <= self.tokens_per_minute:
                        retry_after = max(
                            1,
                            math.ceil(reservation.created_at + 60 - current_time),
                        )
                        break
                raise GroqBudgetExceeded(
                    "The app's Groq per-minute token cap has been reached.",
                    retry_after=retry_after,
                    code="minute_token_limit",
                )
            daily_total = sum(reservation.tokens for reservation in self._daily_tokens)
            if daily_total + estimated_tokens > self.tokens_per_day:
                raise GroqBudgetExceeded(
                    "The app's Groq daily token cap has been reached.",
                    retry_after=86400,
                    code="daily_token_limit",
                )

            self._minute_requests.append(current_time)
            self._daily_requests.append(current_time)
            reservation = _TokenReservation(current_time, estimated_tokens)
            self._minute_tokens.append(reservation)
            self._daily_tokens.append(reservation)
            return reservation

    def reconcile(self, reservation: _TokenReservation, actual_tokens: int | None) -> None:
        """Replace a successful call's estimate with provider-reported usage."""
        if actual_tokens is None or actual_tokens < 0:
            return
        with self._lock:
            reservation.tokens = actual_tokens


_groq_budget = GroqUsageBudget(
    requests_per_minute=GROQ_MAX_REQUESTS_PER_MINUTE,
    requests_per_day=GROQ_MAX_REQUESTS_PER_DAY,
    tokens_per_minute=GROQ_MAX_TOKENS_PER_MINUTE,
    tokens_per_day=GROQ_MAX_TOKENS_PER_DAY,
)
_groq_semaphore = asyncio.Semaphore(GROQ_MAX_CONCURRENT_REQUESTS)
_cooldown_lock = threading.Lock()
_provider_cooldown_until = 0.0


def _backup_for(primary_model: str) -> str:
    if primary_model == GROQ_FAST_MODEL:
        return GROQ_STRONG_MODEL
    return GROQ_FAST_MODEL


def _get_groq_client() -> AsyncGroq:
    global groq_client
    if groq_client is None:
        api_key = os.environ.get("GROQ_API_KEY")
        if not api_key:
            raise RuntimeError("GROQ_API_KEY is not configured.")
        groq_client = AsyncGroq(api_key=api_key)
    return groq_client


def _is_rate_limited(exc: Exception) -> bool:
    status_code = getattr(exc, "status_code", None)
    return status_code == 429 or bool(re.search(r"\b429\b", str(exc)))


def _retry_after_seconds(exc: Exception) -> int:
    response = getattr(exc, "response", None)
    headers = getattr(response, "headers", {}) or {}
    try:
        return min(3600, max(1, math.ceil(float(headers.get("retry-after", 60)))))
    except (TypeError, ValueError):
        return 60


def _start_provider_cooldown(exc: Exception) -> int:
    global _provider_cooldown_until
    retry_after = _retry_after_seconds(exc)
    with _cooldown_lock:
        _provider_cooldown_until = max(
            _provider_cooldown_until,
            time.monotonic() + retry_after,
        )
    return retry_after


def _check_provider_cooldown() -> None:
    with _cooldown_lock:
        remaining = math.ceil(_provider_cooldown_until - time.monotonic())
    if remaining > 0:
        raise GroqBudgetExceeded(
            f"Groq rate-limited the app; requests are paused for {remaining}s.",
            retry_after=remaining,
            code="provider_cooldown",
        )


def _is_retryable_server_error(exc: Exception) -> bool:
    status_code = getattr(exc, "status_code", None)
    if status_code in (500, 502, 503, 504):
        return True
    return bool(re.search(r"\b(500|502|503|504)\b", str(exc)))


@asynccontextmanager
async def _provider_slot(system: str, user: str, max_tokens: int):
    client = _get_groq_client()
    queue_started_at = time.monotonic()
    acquired = False
    try:
        while True:
            try:
                await asyncio.wait_for(
                    _groq_semaphore.acquire(),
                    timeout=GROQ_CONCURRENCY_WAIT_SECONDS,
                )
                acquired = True
            except asyncio.TimeoutError as exc:
                raise GroqBudgetExceeded(
                    "The app is at its maximum concurrent Groq request capacity.",
                    retry_after=GROQ_CONCURRENCY_WAIT_SECONDS,
                    code="concurrency_limit",
                ) from exc

            try:
                _check_provider_cooldown()
                output_limit = min(max_tokens, GROQ_MAX_COMPLETION_TOKENS)
                input_estimate = max(1, math.ceil((len(system) + len(user)) / 3))
                reservation = _groq_budget.reserve(input_estimate + output_limit)
                break
            except GroqBudgetExceeded as exc:
                _groq_semaphore.release()
                acquired = False
                elapsed = time.monotonic() - queue_started_at
                remaining_wait = GROQ_MAX_BUDGET_QUEUE_WAIT_SECONDS - elapsed
                can_wait = (
                    exc.retryable
                    and exc.code in {
                        "minute_request_limit",
                        "minute_token_limit",
                        "provider_cooldown",
                    }
                    and exc.retry_after <= remaining_wait
                )
                if not can_wait:
                    raise
                logger.info(
                    "Groq request queued for %ss by %s",
                    exc.retry_after,
                    exc.code,
                )
                await asyncio.sleep(exc.retry_after)

        yield client, output_limit, reservation
    finally:
        if acquired:
            _groq_semaphore.release()


def _actual_usage_tokens(response: Any) -> int | None:
    usage = getattr(response, "usage", None)
    if usage is None:
        return None

    total_tokens = getattr(usage, "total_tokens", None)
    if total_tokens is None and isinstance(usage, dict):
        total_tokens = usage.get("total_tokens")
    if isinstance(total_tokens, int) and total_tokens >= 0:
        return total_tokens

    prompt_tokens = getattr(usage, "prompt_tokens", None)
    completion_tokens = getattr(usage, "completion_tokens", None)
    if isinstance(usage, dict):
        prompt_tokens = usage.get("prompt_tokens", prompt_tokens)
        completion_tokens = usage.get("completion_tokens", completion_tokens)
    if (
        isinstance(prompt_tokens, int)
        and prompt_tokens >= 0
        and isinstance(completion_tokens, int)
        and completion_tokens >= 0
    ):
        return prompt_tokens + completion_tokens
    return None


async def _generate_with_backup(
    primary_model: str,
    system: str,
    user: str,
    parser: Callable[[str], T],
    *,
    temperature: float,
    max_tokens: int,
    response_format: dict[str, Any] | None = None,
    backup_model: str | None = None,
    timeout: float = 45.0,
    max_retries: int = 1,
    base_delay: float = 1.0,
) -> T:
    models = [primary_model, backup_model or _backup_for(primary_model)]
    last_error: Exception | None = None

    for model in dict.fromkeys(models):
        for attempt in range(max_retries + 1):
            try:
                async with _provider_slot(system, user, max_tokens) as (
                    client,
                    output_limit,
                    reservation,
                ):
                    response = await asyncio.wait_for(
                        client.chat.completions.create(
                            model=model,
                            messages=[
                                {"role": "system", "content": system},
                                {"role": "user", "content": user},
                            ],
                            temperature=temperature,
                            max_tokens=output_limit,
                            response_format=response_format,
                        ),
                        timeout=min(timeout, GROQ_REQUEST_TIMEOUT_SECONDS),
                    )
                    _groq_budget.reconcile(reservation, _actual_usage_tokens(response))
                text = response.choices[0].message.content
                if not text:
                    raise ValueError(f"Groq returned an empty completion for {model}")
                return parser(text)
            except GroqBudgetExceeded:
                raise
            except Exception as exc:
                last_error = exc
                logger.warning(
                    "Groq completion failed (%s, attempt %d/%d): %s: %s",
                    model,
                    attempt + 1,
                    max_retries + 1,
                    type(exc).__name__,
                    exc,
                )
                if _is_rate_limited(exc):
                    retry_after = _start_provider_cooldown(exc)
                    raise GroqBudgetExceeded(
                        f"Groq rate-limited the app; requests are paused for {retry_after}s.",
                        retry_after=retry_after,
                    ) from exc
                if _is_retryable_server_error(exc) and attempt < max_retries:
                    await asyncio.sleep(base_delay * (2**attempt))
                    continue
                break

    if last_error is None:
        raise RuntimeError("No Groq model was attempted.")
    raise last_error


async def groq_generate_text_with_backup(
    primary_model: str,
    system: str,
    user: str,
    *,
    temperature: float = 0.4,
    max_tokens: int = 1024,
    response_format: dict[str, Any] | None = None,
    backup_model: str | None = None,
    timeout: float = 45.0,
) -> str:
    return await _generate_with_backup(
        primary_model,
        system,
        user,
        lambda text: text,
        temperature=temperature,
        max_tokens=max_tokens,
        response_format=response_format,
        backup_model=backup_model,
        timeout=timeout,
    )


async def groq_generate_json_with_backup(
    primary_model: str,
    system: str,
    user: str,
    fallback: dict | list,
    backup_model: str | None = None,
    max_retries: int = 0,
    base_delay: float = 1.0,
    max_tokens: int = 1024,
    raise_on_error: bool = False,
) -> dict | list:
    """Generate JSON with retry/fallback models, returning the supplied fallback on failure."""
    if isinstance(fallback, list):
        system = f"{system}\nReturn only a valid JSON array, not an object or prose."
        response_format = None
    else:
        system = f"{system}\nReturn only a valid JSON object, not an array or prose."
        response_format = {"type": "json_object"}

    def parse_json(text: str) -> dict | list:
        cleaned = text.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
        result = json.loads(cleaned)
        if isinstance(fallback, dict) and not isinstance(result, dict):
            raise ValueError("Groq returned JSON with the wrong top-level type; expected an object.")
        if isinstance(fallback, list) and not isinstance(result, list):
            raise ValueError("Groq returned JSON with the wrong top-level type; expected an array.")
        return result

    try:
        return await _generate_with_backup(
            primary_model,
            system,
            user,
            parse_json,
            temperature=0.3,
            max_tokens=max_tokens,
            response_format=response_format,
            backup_model=backup_model,
            max_retries=max_retries,
            base_delay=base_delay,
        )
    except GroqBudgetExceeded:
        raise
    except Exception as exc:
        if response_format is not None and "json_validate_failed" in str(exc):
            logger.warning(
                "Groq JSON mode rejected the generated response; retrying with locally validated JSON."
            )
            try:
                return await _generate_with_backup(
                    primary_model,
                    system,
                    user,
                    parse_json,
                    temperature=0.3,
                    max_tokens=max_tokens,
                    response_format=None,
                    backup_model=backup_model,
                    max_retries=0,
                    base_delay=base_delay,
                )
            except GroqBudgetExceeded:
                raise
            except Exception as fallback_exc:
                logger.error("Groq plain-JSON retry failed: %s", fallback_exc)
                if raise_on_error:
                    raise
                return fallback

        logger.error("Groq JSON generation failed for both configured models: %s", exc)
        if raise_on_error:
            raise
        return fallback


async def groq_stream_text_with_backup(
    primary_model: str,
    system: str,
    user: str,
    *,
    temperature: float = 0.6,
    max_tokens: int = 4096,
) -> AsyncIterator[str]:
    """Stream text, switching models only if the primary fails before yielding output."""
    models = list(dict.fromkeys((primary_model, _backup_for(primary_model))))
    last_error: Exception | None = None

    for model in models:
        yielded_content = False
        try:
            async with _provider_slot(system, user, max_tokens) as (
                client,
                output_limit,
                _reservation,
            ):
                stream = await asyncio.wait_for(
                    client.chat.completions.create(
                        model=model,
                        messages=[
                            {"role": "system", "content": system},
                            {"role": "user", "content": user},
                        ],
                        temperature=temperature,
                        max_tokens=output_limit,
                        stream=True,
                    ),
                    timeout=GROQ_REQUEST_TIMEOUT_SECONDS,
                )
                async for chunk in stream:
                    content = chunk.choices[0].delta.content
                    if content:
                        yielded_content = True
                        yield content
            return
        except GroqBudgetExceeded:
            raise
        except Exception as exc:
            last_error = exc
            logger.warning("Groq stream failed for %s: %s: %s", model, type(exc).__name__, exc)
            if _is_rate_limited(exc):
                retry_after = _start_provider_cooldown(exc)
                raise GroqBudgetExceeded(
                    f"Groq rate-limited the app; requests are paused for {retry_after}s.",
                    retry_after=retry_after,
                ) from exc
            if yielded_content:
                raise

    if last_error is not None:
        raise last_error
