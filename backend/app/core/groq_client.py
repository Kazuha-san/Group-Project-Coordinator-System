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

async def groq_generate_json(model: str, system: str, user: str, fallback: dict | list) -> dict | list:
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
        logger.warning(f"Groq call failed ({model}): {e}")
        return fallback