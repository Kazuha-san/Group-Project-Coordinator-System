"""
gemini.py — Shared Gemini client
Everyone imports from here. Models are configured once.

Usage:
    from app.core.gemini import flash, pro

    # Simple call
    response = await flash.generate_content_async("Your prompt here")

    # Streaming (Step Generator uses this)
    async for chunk in pro.generate_content_async("prompt", stream=True):
        print(chunk.text)
"""

import os
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

# Configure the SDK once with the shared API key
genai.configure(api_key=os.environ["GEMINI_API_KEY"])

# Gemini 2.5 Flash — used by: Bottleneck, Conflict, Summary, Deadline, AI Assistant
flash = genai.GenerativeModel(
    model_name="gemini-2.5-flash",
    generation_config={
        "temperature": 0.4,      # Lower = more consistent/factual outputs
        "max_output_tokens": 1024,
    },
    system_instruction=(
        "You are an intelligent project management assistant for a student team. "
        "Be concise, specific, and actionable. Always respond in structured JSON "
        "unless explicitly asked for plain text."
    )
)

# Gemini 2.5 Pro — used by: Step Generator (needs better reasoning)
pro = genai.GenerativeModel(
    model_name="gemini-2.5-pro",
    generation_config={
        "temperature": 0.6,      # Slightly higher for more natural step suggestions
        "max_output_tokens": 2048,
    },
    system_instruction=(
        "You are a personalized project advisor for a student developer. "
        "Give specific, actionable next steps based on the context provided. "
        "Be encouraging but honest about blockers."
    )
)
