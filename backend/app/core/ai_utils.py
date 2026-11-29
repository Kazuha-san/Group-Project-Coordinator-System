"""Shared Groq generation helpers used by backend agents and API routes."""

import json
import logging
import re
from dataclasses import dataclass, replace
from typing import Any

from app.core.groq_client import GroqBudgetExceeded, groq_generate_text_with_backup

logger = logging.getLogger("nexus.ai")


@dataclass(frozen=True)
class GenerationConfig:
    temperature: float
    max_output_tokens: int
    system_instruction: str
    response_format: str | None = None


GROQ_JSON_CONFIG = GenerationConfig(
    temperature=0.4,
    max_output_tokens=768,
    system_instruction=(
        "You are an intelligent project management assistant for a student team. "
        "Be concise, specific, and actionable. Follow the requested JSON shape exactly."
    ),
    response_format="json_object",
)

GROQ_TEXT_CONFIG = GenerationConfig(
    temperature=0.4,
    max_output_tokens=1024,
    system_instruction=(
        "You are a helpful project assistant. Respond in plain text unless the prompt "
        "specifies otherwise."
    ),
)

GROQ_GUIDANCE_CONFIG = GenerationConfig(
    temperature=0.6,
    max_output_tokens=512,
    system_instruction=(
        "You are a personalized project advisor for a student developer. "
        "Give specific, actionable next steps based on the context provided. "
        "Be encouraging but honest about blockers."
    ),
)


async def async_generate(
    model: str,
    prompt: str,
    config: GenerationConfig,
    timeout: float = 25.0,
) -> str:
    """Generate text through Groq, trying the alternate production model on failure."""
    logger.info("[ai_utils] Calling %s (timeout=%ss)", model, timeout)
    response_format = {"type": config.response_format} if config.response_format else None
    result = await groq_generate_text_with_backup(
        primary_model=model,
        system=config.system_instruction,
        user=prompt,
        temperature=config.temperature,
        max_tokens=config.max_output_tokens,
        response_format=response_format,
        timeout=timeout,
    )
    logger.info("[ai_utils] Response received: %d chars", len(result))
    return result


def extract_json(text: str) -> Any:
    """Extract and parse JSON from a response string.
    
    Strips markdown code fences, then attempts JSON parsing.
    If that fails, searches for the first {..} or [..] block.
    
    Args:
        text: The raw response text from Groq
    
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
    config: GenerationConfig,
    fallback: Any,
    timeout: float = 25.0
) -> Any:
    """Generate content and return parsed JSON, with fallback on error.
    
    Args:
        model: The Groq model name
        prompt: The prompt string
        config: The generation configuration
        fallback: Value to return if generation or parsing fails
        timeout: Request timeout in seconds
    
    Returns:
        Parsed JSON or the fallback value
    """
    try:
        if isinstance(fallback, list):
            config = replace(
                config,
                system_instruction=(
                    f"{config.system_instruction} "
                    "Return only a valid JSON array, not an object or prose."
                ),
                response_format=None,
            )
        else:
            config = replace(config, response_format="json_object")
        text = await async_generate(model, prompt, config, timeout)
        result = extract_json(text)
        if isinstance(fallback, list) and not isinstance(result, list):
            raise ValueError("Groq returned JSON with the wrong top-level type; expected an array.")
        if isinstance(fallback, dict) and not isinstance(result, dict):
            raise ValueError("Groq returned JSON with the wrong top-level type; expected an object.")
        return result
    except GroqBudgetExceeded:
        raise
    except Exception as exc:
        logger.warning(f"[ai_utils] safe_generate_json returning fallback due to: {exc}")
        return fallback


async def safe_generate_text(
    model: str,
    prompt: str,
    config: GenerationConfig,
    fallback: str = "",
    timeout: float = 25.0
) -> str:
    """Generate content and return text, with fallback on error.
    
    Args:
        model: The Groq model name
        prompt: The prompt string
        config: The generation configuration
        fallback: String to return if generation fails
        timeout: Request timeout in seconds
    
    Returns:
        Response text or the fallback string
    """
    try:
        return await async_generate(model, prompt, config, timeout)
    except GroqBudgetExceeded:
        raise
    except Exception as exc:
        logger.warning(f"[ai_utils] safe_generate_text returning fallback due to: {exc}")
        return fallback