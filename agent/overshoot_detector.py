"""Overshoot.ai action detection integration.

Provides an ActionDetector interface that can be backed by:
1. Overshoot.ai (real API, when available)
2. Simulated actions (for testing without Overshoot)

Both produce the same event format for the game engine.
"""

import asyncio
import logging
import os
import random
import time
from dataclasses import dataclass
from typing import Callable, Optional

import httpx

logger = logging.getLogger("shadowstrike-agent")

OVERSHOOT_API_KEY = os.getenv("OVERSHOOT_API_KEY", "")

ACTIONS = ["PUNCH", "BLOCK", "DODGE", "IDLE"]


@dataclass
class ActionEvent:
    player_id: str
    action: str  # PUNCH, BLOCK, DODGE, IDLE
    confidence: float
    timestamp: float


class ActionDetector:
    """Base interface for action detection."""

    def __init__(self, on_action: Callable[[ActionEvent], None]):
        self.on_action = on_action
        self._running = False

    async def start(self, player_ids: list[str]):
        raise NotImplementedError

    async def stop(self):
        self._running = False


class SimulatedDetector(ActionDetector):
    """Simulated action detector for testing.

    Generates random actions at configurable intervals.
    Weighted towards IDLE to feel more realistic.
    """

    def __init__(self, on_action: Callable[[ActionEvent], None], interval: float = 1.0):
        super().__init__(on_action)
        self.interval = interval
        self._tasks: list[asyncio.Task] = []
        # Action weights: IDLE is most common, PUNCH next, BLOCK/DODGE rare
        self._weights = [0.35, 0.15, 0.10, 0.40]  # PUNCH, BLOCK, DODGE, IDLE

    async def start(self, player_ids: list[str]):
        self._running = True
        logger.info(f"Starting simulated action detection for: {player_ids}")
        for pid in player_ids:
            task = asyncio.create_task(self._generate_actions(pid))
            self._tasks.append(task)

    async def stop(self):
        self._running = False
        for task in self._tasks:
            task.cancel()
        self._tasks.clear()
        logger.info("Simulated detector stopped")

    async def _generate_actions(self, player_id: str):
        while self._running:
            await asyncio.sleep(self.interval + random.uniform(-0.3, 0.3))
            if not self._running:
                break

            action = random.choices(ACTIONS, weights=self._weights, k=1)[0]
            confidence = random.uniform(0.7, 1.0)

            event = ActionEvent(
                player_id=player_id,
                action=action,
                confidence=confidence,
                timestamp=time.time(),
            )

            if action != "IDLE":  # Only log non-idle actions to reduce noise
                logger.debug(f"Simulated: {player_id} -> {action} ({confidence:.2f})")

            self.on_action(event)


class OvershootDetector(ActionDetector):
    """Overshoot.ai action detection.

    Uses the Overshoot API for real-time action recognition.
    Falls back to simulation if API is unavailable.
    """

    def __init__(self, on_action: Callable[[ActionEvent], None]):
        super().__init__(on_action)
        self._fallback: Optional[SimulatedDetector] = None

    async def start(self, player_ids: list[str]):
        if not OVERSHOOT_API_KEY:
            logger.warning("Overshoot API key not set, falling back to simulation")
            self._fallback = SimulatedDetector(self.on_action, interval=1.2)
            await self._fallback.start(player_ids)
            return

        self._running = True
        logger.info(f"Starting Overshoot detection for: {player_ids}")

        # TODO: Implement real Overshoot.ai integration
        # For now, fall back to simulation
        logger.info("Overshoot real API not yet implemented, using simulation")
        self._fallback = SimulatedDetector(self.on_action, interval=1.2)
        await self._fallback.start(player_ids)

    async def stop(self):
        self._running = False
        if self._fallback:
            await self._fallback.stop()
        logger.info("Overshoot detector stopped")


def create_detector(on_action: Callable[[ActionEvent], None]) -> ActionDetector:
    """Factory: create the best available detector."""
    if OVERSHOOT_API_KEY:
        return OvershootDetector(on_action)
    return SimulatedDetector(on_action, interval=1.2)
