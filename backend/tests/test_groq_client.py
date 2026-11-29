import json
from types import SimpleNamespace
from unittest.mock import patch

import pytest

from app.core import groq_client


def _permissive_budget():
    return groq_client.GroqUsageBudget(100, 100, 100000, 100000)


class FakeCompletions:
    def __init__(self, responses):
        self.responses = iter(responses)
        self.requests = []

    async def create(self, **request):
        self.requests.append(request)
        content = next(self.responses)
        return SimpleNamespace(
            choices=[
                SimpleNamespace(message=SimpleNamespace(content=content))
            ]
        )


class FakeStreamingCompletions:
    def __init__(self):
        self.requests = []

    async def create(self, **request):
        self.requests.append(request)
        if len(self.requests) == 1:
            raise RuntimeError("primary unavailable")

        async def chunks():
            yield SimpleNamespace(
                choices=[
                    SimpleNamespace(delta=SimpleNamespace(content="Next step"))
                ]
            )

        return chunks()


@pytest.mark.asyncio
async def test_json_array_retries_with_backup_without_object_mode():
    completions = FakeCompletions(["not json", '[{"task": "review"}]'])
    fake_client = SimpleNamespace(
        chat=SimpleNamespace(completions=completions)
    )

    with (
        patch.object(groq_client, "groq_client", fake_client),
        patch.object(groq_client, "_groq_budget", _permissive_budget()),
    ):
        result = await groq_client.groq_generate_json_with_backup(
            primary_model=groq_client.GROQ_STRONG_MODEL,
            system="Extract tasks.",
            user="Review the project.",
            fallback=[],
            max_retries=0,
        )

    assert result == [{"task": "review"}]
    assert [request["model"] for request in completions.requests] == [
        groq_client.GROQ_STRONG_MODEL,
        groq_client.GROQ_FAST_MODEL,
    ]
    assert all(request["response_format"] is None for request in completions.requests)
    assert all("JSON array" in request["messages"][0]["content"] for request in completions.requests)


@pytest.mark.asyncio
async def test_json_object_uses_groq_json_mode():
    completions = FakeCompletions([json.dumps({"intent": "summary"})])
    fake_client = SimpleNamespace(
        chat=SimpleNamespace(completions=completions)
    )

    with (
        patch.object(groq_client, "groq_client", fake_client),
        patch.object(groq_client, "_groq_budget", _permissive_budget()),
    ):
        result = await groq_client.groq_generate_json_with_backup(
            primary_model=groq_client.GROQ_FAST_MODEL,
            system="Classify intent.",
            user="Summarize this project.",
            fallback={},
            max_retries=0,
        )

    assert result == {"intent": "summary"}
    assert completions.requests[0]["response_format"] == {"type": "json_object"}


@pytest.mark.asyncio
async def test_streaming_uses_backup_when_primary_fails_before_first_chunk():
    completions = FakeStreamingCompletions()
    fake_client = SimpleNamespace(
        chat=SimpleNamespace(completions=completions)
    )

    with (
        patch.object(groq_client, "groq_client", fake_client),
        patch.object(groq_client, "_groq_budget", _permissive_budget()),
    ):
        chunks = [
            chunk
            async for chunk in groq_client.groq_stream_text_with_backup(
                primary_model=groq_client.GROQ_STRONG_MODEL,
                system="Give one next step.",
                user="Review the project.",
            )
        ]

    assert chunks == ["Next step"]
    assert [request["model"] for request in completions.requests] == [
        groq_client.GROQ_STRONG_MODEL,
        groq_client.GROQ_FAST_MODEL,
    ]


def test_usage_budget_caps_request_and_token_windows():
    budget = groq_client.GroqUsageBudget(
        requests_per_minute=2,
        requests_per_day=3,
        tokens_per_minute=100,
        tokens_per_day=200,
    )
    budget.reserve(40, now=0)
    budget.reserve(40, now=1)

    with pytest.raises(groq_client.GroqBudgetExceeded, match="request-per-minute"):
        budget.reserve(10, now=2)

    budget.reserve(10, now=61)

    with pytest.raises(groq_client.GroqBudgetExceeded, match="daily request"):
        budget.reserve(10, now=62)

    with pytest.raises(groq_client.GroqBudgetExceeded, match="per-minute token"):
        groq_client.GroqUsageBudget(10, 10, 100, 200).reserve(101, now=0)


@pytest.mark.asyncio
async def test_rate_limit_does_not_retry_or_switch_models():
    class RateLimitError(Exception):
        status_code = 429
        response = SimpleNamespace(headers={"retry-after": "5"})

    class RateLimitedCompletions:
        def __init__(self):
            self.requests = []

        async def create(self, **request):
            self.requests.append(request)
            raise RateLimitError("quota exceeded")

    completions = RateLimitedCompletions()
    fake_client = SimpleNamespace(
        chat=SimpleNamespace(completions=completions)
    )

    with (
        patch.object(groq_client, "groq_client", fake_client),
        patch.object(groq_client, "_groq_budget", _permissive_budget()),
        patch.object(groq_client, "_start_provider_cooldown", return_value=5),
    ):
        with pytest.raises(groq_client.GroqBudgetExceeded, match="rate-limited"):
            await groq_client.groq_generate_json_with_backup(
                primary_model=groq_client.GROQ_STRONG_MODEL,
                system="Classify intent.",
                user="Summarize this project.",
                fallback={},
                max_retries=2,
            )

    assert len(completions.requests) == 1
