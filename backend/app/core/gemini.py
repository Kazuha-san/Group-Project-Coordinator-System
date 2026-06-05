"""
gemini.py — Shared Gemini client
Everyone imports from here. Models are configured once.

Usage:
    from app.core.gemini import client, flash_config, pro_config

    # Simple call
    response = await client.aio.models.generate_content(
        model='gemini-2.0-flash',
        contents="Your prompt here",
        config=flash_config
    )

    # Streaming (Step Generator uses this)
    async for chunk in await client.aio.models.generate_content_stream(
        model='gemini-2.0-flash',
        contents="prompt",
        config=pro_config
    ):
        print(chunk.text)
"""

import os
from google import genai
from google.genai import types
from dotenv import load_dotenv

load_dotenv()

# Configure the SDK once with the shared API key
client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))

# ─── GEMINI MODEL CONFIGURATION ───────────────────────────
# To switch models (e.g. when quota resets or changes):
# Change FLASH_MODEL and PRO_MODEL strings here only.
#
# Available free-tier models (as of June 2026):
#   gemini-2.5-flash  ← preferred, highest quality (check quota first)
#   gemini-2.0-flash  ← current fallback, nearly identical quality
#   gemini-2.0-flash-lite ← use if 2.0-flash quota also runs low
#   gemini-1.5-flash  ← last resort fallback
#
# Quota resets every 24 hours on the free tier.
# Production should use a paid tier to avoid this entirely.
# ───────────────────────────────────────────────────────────
FLASH_MODEL = "gemini-2.0-flash"
PRO_MODEL = "gemini-2.0-flash"  # temporary, swap to 2.5-pro when available

# Gemini 2.0 Flash — used by: Bottleneck, Conflict, Summary, Deadline, AI Assistant
flash_config = types.GenerateContentConfig(
    temperature=0.4,      # Lower = more consistent/factual outputs
    max_output_tokens=1024,
    system_instruction=(
        "You are an intelligent project management assistant for a student team. "
        "Be concise, specific, and actionable. Always respond in structured JSON "
        "unless explicitly asked for plain text."
    )
)

# Gemini 2.0 Flash fallback — used by: Step Generator (needs better reasoning)
pro_config = types.GenerateContentConfig(
    temperature=0.6,      # Slightly higher for more natural step suggestions
    max_output_tokens=2048,
    system_instruction=(
        "You are a personalized project advisor for a student developer. "
        "Give specific, actionable next steps based on the context provided. "
        "Be encouraging but honest about blockers."
    )
)
