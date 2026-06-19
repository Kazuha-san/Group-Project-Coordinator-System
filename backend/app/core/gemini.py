"""
gemini.py — Shared Gemini client
Everyone imports from here. Models are configured once.

Available models (June 2026):
  FLASH_MODEL      = gemini-2.5-flash       ← primary for JSON agents
  PRO_MODEL        = gemini-3.5-flash       ← primary for streaming/reasoning
  FLASH_LITE_MODEL = gemini-2.5-flash-lite  ← auto-fallback for flash
  PRO_LITE_MODEL   = gemini-2.5-flash-lite  ← auto-fallback for pro

Fallback is handled automatically by the wrapper in ai_utils.py.
Do not add fallback logic inside individual agents.
"""

import os
from google import genai
from google.genai import types
from dotenv import load_dotenv

MEDIATION_SAFETY_SETTINGS = [
    types.SafetySetting(
        category=types.HarmCategory.HARM_CATEGORY_HARASSMENT,
        threshold=types.HarmBlockThreshold.BLOCK_ONLY_HIGH,
    ),
    types.SafetySetting(
        category=types.HarmCategory.HARM_CATEGORY_HATE_SPEECH,
        threshold=types.HarmBlockThreshold.BLOCK_ONLY_HIGH,
    ),
    types.SafetySetting(
        category=types.HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
        threshold=types.HarmBlockThreshold.BLOCK_ONLY_HIGH,
    ),
    types.SafetySetting(
        category=types.HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
        threshold=types.HarmBlockThreshold.BLOCK_ONLY_HIGH,
    ),
]

load_dotenv()

# Configure the SDK once with the shared API key
client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))

# ─── GEMINI MODEL CONFIGURATION ───────────────────────────
# Primary models (confirmed working as of June 2026)
FLASH_MODEL = "gemini-2.5-flash"       # Bottleneck, Summary, Conflict, Deadline
PRO_MODEL = "gemini-2.5-flash"         # Step Generator, AI Assistant

# Lite fallbacks — used automatically if primary quota is exhausted
FLASH_LITE_MODEL = "gemini-2.5-flash-lite"
PRO_LITE_MODEL = "gemini-2.5-flash-lite"
# ───────────────────────────────────────────────────────────


def get_fallback_model(primary_model: str) -> str:
    """Return the lite fallback for a given primary model.
    Called by the wrapper in ai_utils.py when the primary model hits quota or rate limits.
    """
    fallbacks = {
        FLASH_MODEL: FLASH_LITE_MODEL,
        PRO_MODEL: PRO_LITE_MODEL,
    }
    return fallbacks.get(primary_model, FLASH_LITE_MODEL)


def is_quota_error(exc: Exception) -> bool:
    """Return True if the exception is a quota or rate limit error from Gemini."""
    msg = str(exc).lower()
    return any(kw in msg for kw in [
        "quota", "rate limit", "resource_exhausted",
        "429", "too many requests", "exceeded"
    ])

# Gemini 2.0 Flash — used by: Bottleneck, Conflict, Summary, Deadline, AI Assistant
flash_config = types.GenerateContentConfig(
    temperature=0.4,      # Lower = more consistent/factual outputs
    max_output_tokens=4096,
    response_mime_type="application/json",   # forces clean JSON, no markdown fences
    safety_settings=MEDIATION_SAFETY_SETTINGS,
    system_instruction=(
        "You are an intelligent project management assistant for a student team. "
        "Be concise, specific, and actionable. Always respond in structured JSON "
        "unless explicitly asked for plain text."
    )
)

plain_text_config = types.GenerateContentConfig(
    temperature=0.6,
    max_output_tokens=4096,
    system_instruction=(
        "You are a helpful project assistant. Respond in plain text unless the prompt specifies otherwise."
    )
)

# Gemini 2.0 Flash fallback — used by: Step Generator (needs better reasoning)
pro_config = types.GenerateContentConfig(
    temperature=0.6,      # Slightly higher for more natural step suggestions
    max_output_tokens=4096,
    system_instruction=(
        "You are a personalized project advisor for a student developer. "
        "Give specific, actionable next steps based on the context provided. "
        "Be encouraging but honest about blockers."
    )
)