"""Gemini post-match AI referee + coaching.

Sends the fight action log to Gemini for analysis and commentary.
Returns structured JSON with headline, play-by-play, analysis, and tips.
"""

import asyncio
import json
import logging
import os
from typing import Optional

from google import genai

logger = logging.getLogger("shadowstrike-agent")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

SYSTEM_PROMPT = """You are the AI Referee for SHADOWSTRIKE, a real-time fighting game played over webcam. You've just watched an intense match. Your job is to provide entertaining, insightful fight commentary - like a boxing announcer mixed with a sports analyst. Be dramatic, be fun, but also give real tactical analysis. Respond ONLY with valid JSON matching the schema provided."""

FALLBACK_COMMENTARY = {
    "headline": "AN EPIC BATTLE FOR THE AGES!",
    "play_by_play": "Both fighters gave it their all in an incredible display of skill and determination. The arena was electrified with every punch thrown and every block executed.",
    "player1_analysis": "Player 1 showed great fighting spirit throughout the match.",
    "player2_analysis": "Player 2 brought impressive energy to every exchange.",
    "player1_tip": "Focus on reading your opponent's patterns and timing your blocks.",
    "player2_tip": "Try mixing up your attack patterns to keep your opponent guessing.",
    "mvp_moment": "The decisive moment that turned the tide of battle!",
    "trash_talk": "Great fight! Ready for a rematch?"
}


async def generate_commentary(
    match_data: dict,
    action_log: list[dict],
) -> dict:
    """Generate post-match commentary using Gemini.

    Args:
        match_data: Fight end summary dict (winner, reason, stats, etc.)
        action_log: Full timestamped action log from the fight

    Returns:
        Commentary dict with headline, play_by_play, analysis, tips, etc.
    """
    if not GEMINI_API_KEY:
        logger.warning("Gemini API key not set, using fallback commentary")
        return FALLBACK_COMMENTARY

    try:
        client = genai.Client(api_key=GEMINI_API_KEY)

        user_message = json.dumps({
            "match_summary": match_data,
            "action_log": action_log[-50:],  # Limit to last 50 events to stay within context
        }, indent=2)

        # Run synchronous Gemini SDK call in a thread to avoid blocking asyncio
        def _call_gemini():
            return client.models.generate_content(
                model="gemini-2.5-flash-lite",
                contents=[
                    {
                        "role": "user",
                        "parts": [{"text": f"{SYSTEM_PROMPT}\n\nMatch data:\n{user_message}\n\nRespond with JSON only, no markdown, no backticks. Schema: {{\"headline\": string, \"play_by_play\": string, \"player1_analysis\": string, \"player2_analysis\": string, \"player1_tip\": string, \"player2_tip\": string, \"mvp_moment\": string, \"trash_talk\": string}}"}],
                    }
                ],
            )

        response = await asyncio.to_thread(_call_gemini)

        # Parse the response
        text = response.text.strip()
        # Remove any markdown code fences if present
        if text.startswith("```"):
            text = text.split("\n", 1)[1]
            if text.endswith("```"):
                text = text[:-3]
            text = text.strip()

        commentary = json.loads(text)
        logger.info("Gemini commentary generated successfully")
        return commentary

    except Exception as e:
        logger.error(f"Gemini commentary failed: {e}")
        return FALLBACK_COMMENTARY
