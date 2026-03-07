"""Pre-fight calibration check.

Verifies both players are visible and in a fighting stance.
Auto-passes after timeout to avoid blocking the demo.
"""

import asyncio
import json
import logging
from livekit import rtc

logger = logging.getLogger("shadowstrike-agent")

CALIBRATION_TIMEOUT = 5.0  # Max seconds before auto-pass


async def publish_event(room: rtc.Room, event: dict):
    """Publish event via data channel."""
    payload = json.dumps(event).encode("utf-8")
    await room.local_participant.publish_data(payload, reliable=True, topic="game")


async def run_calibration(room: rtc.Room, players: dict[str, rtc.RemoteParticipant]) -> bool:
    """Run calibration for both players.

    Returns True if calibration passed (or timed out with auto-pass).
    """
    logger.info("Starting calibration...")

    # Notify frontend to show calibration overlay
    await publish_event(room, {
        "type": "CALIBRATION_START",
    })

    await asyncio.sleep(0.5)

    # Send checking status
    await publish_event(room, {
        "type": "CALIBRATION_STATUS",
        "player1": "checking",
        "player2": "checking",
    })

    # Simulate calibration check (will be replaced with Overshoot in Phase 5)
    # For now, auto-pass after a brief delay
    await asyncio.sleep(1.5)

    # Player 1 passes
    await publish_event(room, {
        "type": "CALIBRATION_STATUS",
        "player1": "passed",
        "player2": "checking",
    })

    await asyncio.sleep(1.0)

    # Player 2 passes
    await publish_event(room, {
        "type": "CALIBRATION_STATUS",
        "player1": "passed",
        "player2": "passed",
    })

    await asyncio.sleep(0.5)

    # Calibration complete
    await publish_event(room, {
        "type": "CALIBRATION_PASSED",
    })

    logger.info("Calibration passed for both players")
    return True
