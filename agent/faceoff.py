"""Gemini-powered faceoff poster generation.

Generates a VS poster using Gemini's image generation capabilities.
Falls back to a text-only faceoff if generation fails.
"""

import asyncio
import base64
import json
import logging
import os

from google import genai
from google.genai import types

logger = logging.getLogger("shadowstrike-agent")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

# Models to try for image generation, in order of preference
IMAGE_MODELS = [
    "gemini-2.0-flash-preview-image-generation",
    "gemini-2.0-flash-exp",
]


async def publish_event(room, event: dict):
    """Publish event via data channel."""
    payload = json.dumps(event).encode("utf-8")
    await room.local_participant.publish_data(payload, reliable=True, topic="game")


def _extract_image_from_response(response) -> str | None:
    """Extract base64 data URL from a Gemini response."""
    try:
        if not response.candidates:
            return None
        content = response.candidates[0].content
        if not content or not content.parts:
            return None
        for part in content.parts:
            if part.inline_data is not None:
                raw = part.inline_data.data
                if isinstance(raw, bytes):
                    b64_data = base64.b64encode(raw).decode("utf-8")
                else:
                    b64_data = str(raw)
                mime_type = part.inline_data.mime_type or "image/png"
                return f"data:{mime_type};base64,{b64_data}"
    except Exception as e:
        logger.error(f"Error extracting image from response: {e}")
    return None


async def generate_poster(player1_name: str, player2_name: str) -> str | None:
    """Generate a faceoff poster using Gemini image generation.

    Tries multiple model names as fallback.
    Returns base64 data URL string or None if generation fails.
    """
    if not GEMINI_API_KEY:
        logger.warning("GEMINI_API_KEY not set, skipping poster generation")
        return None

    client = genai.Client(api_key=GEMINI_API_KEY)

    prompt = (
        f"Generate an image: Epic fighting game VS poster. "
        f"Left side: fighter named '{player1_name}' surrounded by blue neon energy. "
        f"Right side: fighter named '{player2_name}' surrounded by red neon energy. "
        f"Bold 'VS' text in the center. Dark cinematic background with electric sparks. "
        f"Style: Street Fighter promotional art, neon cyberpunk aesthetic, dramatic lighting."
    )

    for model_name in IMAGE_MODELS:
        try:
            logger.info(f"Trying poster generation with model: {model_name}")

            def _call(m=model_name):
                return client.models.generate_content(
                    model=m,
                    contents=[prompt],
                    config=types.GenerateContentConfig(
                        response_modalities=["IMAGE"],
                    ),
                )

            response = await asyncio.to_thread(_call)
            data_url = _extract_image_from_response(response)
            if data_url:
                logger.info(f"Poster generated successfully with model: {model_name}")
                return data_url
            else:
                logger.warning(f"Model {model_name} returned no image data")

        except Exception as e:
            logger.warning(f"Model {model_name} failed: {e}")
            continue

    logger.error("All image generation models failed")
    return None


async def run_faceoff(room, player1_name: str, player2_name: str):
    """Run the faceoff sequence: generate poster and countdown.

    Sends data channel messages for frontend to display.
    """
    logger.info(f"Starting faceoff: {player1_name} vs {player2_name}")

    # Notify frontend that poster is being generated
    await publish_event(room, {
        "type": "FACEOFF_START",
        "player1_name": player1_name,
        "player2_name": player2_name,
    })

    # Try to generate poster
    poster = await generate_poster(player1_name, player2_name)

    if poster:
        logger.info("Poster generated, sending to clients")
        await publish_event(room, {
            "type": "FACEOFF_IMAGE",
            "image": poster,
        })
    else:
        logger.info("No poster generated, proceeding with countdown only")
        await publish_event(room, {
            "type": "FACEOFF_IMAGE",
            "image": "",
        })

    # Wait for poster display + countdown (handled by frontend)
    await asyncio.sleep(7)  # poster display (2s) + countdown (3s) + fight text (2s)

    # Signal fight start
    await publish_event(room, {
        "type": "FIGHT_START",
    })

    logger.info("Fight starting!")
