"""
ai_utils.py — Centralized Gemini API wrapper

This module is the single entry point for all Gemini API calls across the backend.
No agent should call `client.aio.models.generate_content` directly after this.

Provides:
- async_generate(model, prompt, config, timeout=25.0) -> str
- extract_json(text: str) -> Any
- safe_generate_json(model, prompt, config, fallback, timeout=25.0) -> Any
- safe_generate_text(model, prompt, config, fallback: str = "", timeout=25.0) -> str

The wrapper handles:
- Automatic quota/rate error fallback to lite models
- JSON extraction from markdown-fenced responses
- Graceful error handling with fallback values
"""

import asyncio
import json
import logging
import re
from typing import Any

from app.core.gemini import client, flash_config, pro_config, get_fallback_model, is_quota_error
from app.core.gemini import FLASH_MODEL, PRO_MODEL, FLASH_LITE_MODEL, PRO_LITE_MODEL

logger = logging.getLogger("nexus.ai")


async def async_generate(model: str, prompt: str, config, timeout: float = 25.0) -> str:
    """Call Gemini API with automatic fallback on quota/rate errors.
    
    Args:
        model: The Gemini model name to use
        prompt: The prompt string to send
        config: The GenerateContentConfig object
        timeout: Request timeout in seconds (default 25.0)
    
    Returns:
        The response text as a string
    
    Raises:
        Exception: On non-quota errors after fallback attempts
    """
    logger.info(f"[ai_utils] Calling {model} (timeout={timeout}s)")

    try:
        async with asyncio.timeout(timeout):
            response = await client.aio.models.generate_content(
                model=model,
                contents=prompt,
                config=config
            )
        try:
            result_text = getattr(response, "text", None) or getattr(response, "content", "") or ""
        except ValueError:
            # google-genai raises ValueError from the .text accessor when there are
            # no text parts to return (e.g. the response was safety-blocked).
            result_text = ""

        if not result_text:
            # Surface *why* nothing came back instead of silently falling through
            # to the generic fallback value — this is the difference between
            # "the model declined to answer" and "the model returned nothing".
            block_reason = getattr(getattr(response, "prompt_feedback", None), "block_reason", None)
            finish_reason = None
            safety_ratings = None
            candidates = getattr(response, "candidates", None) or []
            if candidates:
                finish_reason = getattr(candidates[0], "finish_reason", None)
                safety_ratings = getattr(candidates[0], "safety_ratings", None)
            logger.warning(
                "[ai_utils] %s returned empty text — block_reason=%s finish_reason=%s safety_ratings=%s",
                model, block_reason, finish_reason, safety_ratings,
            )

        logger.info(f"[ai_utils] Response received: {len(result_text)} chars")
        return result_text
    
    except Exception as exc:
        exc_str = str(exc).lower()
        
        # Check if this is a quota/rate error and we can retry with fallback model
        if is_quota_error(exc):
            fallback_model = get_fallback_model(model)
            logger.info(f"[ai_utils] Quota error on {model}, retrying with {fallback_model}")
            
            try:
                async with asyncio.timeout(timeout):
                    response = await client.aio.models.generate_content(
                        model=fallback_model,
                        contents=prompt,
                        config=config
                    )
                result_text = getattr(response, "text", getattr(response, "content", ""))
                logger.info(f"[ai_utils] Fallback response received: {len(result_text)} chars")
                return result_text
            except Exception as inner_exc:
                logger.warning(f"[ai_utils] Fallback to {fallback_model} also failed: {inner_exc}")
                raise
        else:
            logger.warning(f"[ai_utils] Non-quota error: {exc}")
            raise


def extract_json(text: str) -> Any:
    """Extract and parse JSON from a response string.
    
    Strips markdown code fences, then attempts JSON parsing.
    If that fails, searches for the first {..} or [..] block.
    
    Args:
        text: The raw response text from Gemini
    
    Returns:
        Parsed JSON object (dict or list)
    
    Raises:
        ValueError: If JSON parsing fails
    """
    # Strip markdown code fences — handle cases where model wraps JSON in ```json ... ```
    # even when there's trailing text after the closing fence
    cleaned = text.strip()
    if "```" in cleaned:
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
        cleaned = cleaned.split("```")[0].strip()
    
    # Try direct JSON parsing
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError as exc:
        logger.warning(f"[ai_utils] JSON extraction failed: {exc}")
        
        # Try to find JSON block using regex
        try:
            # Try object first
            match = re.search(r"\{.*\}", cleaned, re.DOTALL)
            if match:
                return json.loads(match.group(0))
            
            # Then try array
            match = re.search(r"\[.*\]", cleaned, re.DOTALL)
            if match:
                return json.loads(match.group(0))
        except (json.JSONDecodeError, Exception) as inner_exc:
            logger.warning(f"[ai_utils] Regex-based JSON extraction also failed: {inner_exc}")
        
        # All parsing failed - raise with snippet for debugging
        snippet = cleaned[:200] if len(cleaned) > 200 else cleaned
        raise ValueError(f"Failed to extract JSON from response: {snippet}") from exc


async def safe_generate_json(
    model: str,
    prompt: str,
    config,
    fallback: Any,
    timeout: float = 25.0
) -> Any:
    """Generate content and return parsed JSON, with fallback on error.
    
    Args:
        model: The Gemini model name
        prompt: The prompt string
        config: The GenerateContentConfig object
        fallback: Value to return if generation or parsing fails
        timeout: Request timeout in seconds
    
    Returns:
        Parsed JSON or the fallback value
    """
    try:
        text = await async_generate(model, prompt, config, timeout)
        return extract_json(text)
    except Exception as exc:
        logger.warning(f"[ai_utils] safe_generate_json returning fallback due to: {exc}")
        return fallback


async def safe_generate_text(
    model: str,
    prompt: str,
    config,
    fallback: str = "",
    timeout: float = 25.0
) -> str:
    """Generate content and return text, with fallback on error.
    
    Args:
        model: The Gemini model name
        prompt: The prompt string
        config: The GenerateContentConfig object
        fallback: String to return if generation fails
        timeout: Request timeout in seconds
    
    Returns:
        Response text or the fallback string
    """
    try:
        return await async_generate(model, prompt, config, timeout)
    except Exception as exc:
        logger.warning(f"[ai_utils] safe_generate_text returning fallback due to: {exc}")
        return fallback