import asyncio
import os
import json
import logging
from dotenv import load_dotenv
from groq import AsyncGroq

load_dotenv()

logger = logging.getLogger(__name__)

groq_client = AsyncGroq(api_key=os.environ.get("GROQ_API_KEY"))

GROQ_FAST_MODEL = "llama-3.1-8b-instant"
GROQ_STRONG_MODEL = "llama-3.3-70b-versatile"
GROQ_BACKUP_MODEL = "openai/gpt-oss-120b"


async def groq_generate_json_with_backup(
    primary_model: str,
    system: str,
    user: str,
    fallback: dict | list,
    backup_model: str | None = None,
    max_retries: int = 3,
    base_delay: float = 1.0
) -> dict | list:
    """
    Try primary Groq model, then backup model on failure.
    
    Empty/falsy responses (like [] or {}) are valid and returned immediately.
    Only on actual exceptions (API error, timeout, JSON parse failure) is the backup model tried.
    If both models fail, the fallback is returned.
    
    Implements exponential backoff for 429 (rate limit) and 5xx errors.
    """
    if backup_model is None:
        # Default backup model based on primary model
        if primary_model == GROQ_FAST_MODEL:
            backup_model = GROQ_STRONG_MODEL
        elif primary_model == GROQ_STRONG_MODEL:
            backup_model = GROQ_BACKUP_MODEL
        else:
            backup_model = GROQ_BACKUP_MODEL

    async def try_model(model: str, attempt: int = 0) -> dict | list | None:
        """Try a single model with exponential backoff for 429 errors."""
        try:
            response = await groq_client.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": system},
                    {"role": "user", "content": user}
                ],
                temperature=0.3,
                max_tokens=2048,
                response_format={"type": "json_object"}
            )
            text = response.choices[0].message.content
            return json.loads(text)
        except Exception as e:
            logger.warning(f"Groq call failed ({model}, attempt {attempt + 1}): {type(e).__name__}: {e}")
            
            # Check if this is a rate limit error (429) or server error (5xx)
            error_msg = str(e).lower()
            status_code = None
            
            # Try to extract status code from error message
            if "429" in error_msg:
                status_code = 429
            elif "50" in error_msg:
                # 500, 502, 503, 504, etc.
                try:
                    status_code = int(error_msg.split("status code ")[-1].split()[0])
                except (IndexError, ValueError):
                    status_code = 500
            
            # If rate limit or server error, retry with backoff
            if status_code and attempt < max_retries:
                delay = base_delay * (2 ** attempt)  # Exponential backoff: 1s, 2s, 4s
                logger.info(f"Rate limit hit (status {status_code}), retrying in {delay}s...")
                await asyncio.sleep(delay)
                return await try_model(model, attempt + 1)
            
            return None

    # Try primary model
    result = await try_model(primary_model)
    if result is not None:
        return result

    # Primary failed, try backup model
    logger.info(f"Primary model {primary_model} failed, trying backup {backup_model}")
    result = await try_model(backup_model)
    if result is not None:
        logger.info(f"Groq backup model used: {primary_model} failed, {backup_model} succeeded")
        return result

    # Both failed, return fallback
    logger.warning(f"All Groq models failed, returning fallback")
    return fallback