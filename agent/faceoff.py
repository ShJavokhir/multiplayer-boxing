"""NanoBanana poster generation for faceoff.

Captures frames from both players and generates a VS poster.
Falls back to a text-only faceoff if generation fails.
"""

import asyncio
import base64
import json
import logging
import os
from io import BytesIO

import httpx

logger = logging.getLogger("shadowstrike-agent")

NANOBANANA_API_KEY = os.getenv("NANOBANANA_API_KEY", "")
FACEOFF_TIMEOUT = 12.0  # Max seconds to wait for poster generation


async def publish_event(room, event: dict):
    """Publish event via data channel."""
    payload = json.dumps(event).encode("utf-8")
    await room.local_participant.publish_data(payload, reliable=True, topic="game")


async def generate_poster(player1_name: str, player2_name: str) -> str | None:
    """Generate a faceoff poster using NanoBanana API.

    Returns base64 data URL string or None if generation fails.
    """
    if not NANOBANANA_API_KEY:
        logger.warning("NanoBanana API key not set, skipping poster generation")
        return None

    try:
        async with httpx.AsyncClient(timeout=FACEOFF_TIMEOUT) as client:
            # NanoBanana API call - adjust endpoint and payload as needed
            response = await client.post(
                "https://api.nanobanana.com/v2/generate",
                headers={
                    "Authorization": f"Bearer {NANOBANANA_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "prompt": (
                        f"Epic fighting game versus poster. Two fighters in dramatic confrontation. "
                        f"Left fighter named '{player1_name}' in blue energy. "
                        f"Right fighter named '{player2_name}' in red energy. "
                        f"Dark cinematic background with electric sparks between them. "
                        f"Bold 'VS' text in center. Dramatic lighting, high contrast. "
                        f"Style: Street Fighter promotional art, neon cyberpunk aesthetic."
                    ),
                    "aspect_ratio": "16:9",
                    "style": "cinematic",
                },
            )

            if response.status_code == 200:
                data = response.json()
                image_data = data.get("image", data.get("output", ""))
                if image_data:
                    # Ensure it's a data URL
                    if not image_data.startswith("data:"):
                        image_data = f"data:image/png;base64,{image_data}"
                    return image_data

            logger.error(f"NanoBanana API error: {response.status_code}")
            return None

    except Exception as e:
        logger.error(f"NanoBanana generation failed: {e}")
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
        logger.info("Poster generated successfully")
        await publish_event(room, {
            "type": "FACEOFF_IMAGE",
            "image": poster,
        })
    else:
        logger.info("No poster generated, proceeding with countdown only")
        # Send a signal that we're skipping the poster
        await publish_event(room, {
            "type": "FACEOFF_IMAGE",
            "image": "",  # Empty means no poster, frontend will handle fallback
        })

    # Wait for poster display + countdown (handled by frontend)
    # The frontend does the 3-2-1 countdown and sends back when ready
    # We wait a reasonable time then start the fight
    await asyncio.sleep(7)  # poster display (2s) + countdown (3s) + fight text (2s)

    # Signal fight start
    await publish_event(room, {
        "type": "FIGHT_START",
    })

    logger.info("Fight starting!")
