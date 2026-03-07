import logging
from dotenv import load_dotenv
from livekit.agents import (
    AutoSubscribe,
    JobContext,
    WorkerOptions,
    cli,
)

load_dotenv()

logger = logging.getLogger("shadowstrike-agent")
logger.setLevel(logging.INFO)


async def entrypoint(ctx: JobContext):
    logger.info(f"Agent joining room: {ctx.room.name}")

    await ctx.connect(auto_subscribe=AutoSubscribe.VIDEO_ONLY)

    @ctx.room.on("participant_connected")
    def on_participant_connected(participant):
        logger.info(f"Participant connected: {participant.identity}")

    @ctx.room.on("participant_disconnected")
    def on_participant_disconnected(participant):
        logger.info(f"Participant disconnected: {participant.identity}")

    # TODO: Initialize game engine (game_engine.py)
    # TODO: Start Overshoot action detection pipeline (overshoot_detector.py)
    # TODO: Run pre-fight calibration (calibration.py)
    # TODO: Wire up Gemini commentary (commentary.py)
    # TODO: Generate faceoff poster (faceoff.py)
    # TODO: Integrate Lyria audio (audio.py)

    logger.info("Agent ready - waiting for participants")


if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint))
