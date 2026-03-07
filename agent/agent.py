import asyncio
import json
import logging
from dotenv import load_dotenv
from livekit import rtc
from livekit.agents import (
    AutoSubscribe,
    JobContext,
    WorkerOptions,
    cli,
)

load_dotenv()

logger = logging.getLogger("shadowstrike-agent")
logger.setLevel(logging.INFO)


async def publish_game_event(room: rtc.Room, event: dict):
    """Publish a game event to all participants via data channel."""
    try:
        payload = json.dumps(event).encode("utf-8")
        await room.local_participant.publish_data(
            payload,
            reliable=True,
            topic="game",
        )
    except Exception as e:
        logger.error(f"Failed to publish game event: {e}")


async def entrypoint(ctx: JobContext):
    logger.info(f"Agent joining room: {ctx.room.name}")

    await ctx.connect(auto_subscribe=AutoSubscribe.VIDEO_ONLY)

    players: dict[str, rtc.RemoteParticipant] = {}

    def get_player_participants():
        """Get non-agent participants."""
        return {
            identity: p
            for identity, p in ctx.room.remote_participants.items()
            if not identity.startswith("agent-")
        }

    @ctx.room.on("participant_connected")
    def on_participant_connected(participant: rtc.RemoteParticipant):
        if participant.identity.startswith("agent-"):
            return
        logger.info(f"Player connected: {participant.identity}")
        players[participant.identity] = participant

    @ctx.room.on("participant_disconnected")
    def on_participant_disconnected(participant: rtc.RemoteParticipant):
        if participant.identity in players:
            del players[participant.identity]
            logger.info(f"Player disconnected: {participant.identity}")

    @ctx.room.on("track_subscribed")
    def on_track_subscribed(
        track: rtc.Track,
        publication: rtc.RemoteTrackPublication,
        participant: rtc.RemoteParticipant,
    ):
        if participant.identity.startswith("agent-"):
            return
        if track.kind == rtc.TrackKind.KIND_VIDEO:
            logger.info(f"Subscribed to video track from: {participant.identity}")

    # Capture existing participants
    for identity, participant in ctx.room.remote_participants.items():
        if not identity.startswith("agent-"):
            players[identity] = participant
            logger.info(f"Found existing player: {identity}")

    logger.info("Agent ready - waiting for participants")

    # Send a test message to verify data channel works
    await asyncio.sleep(2)
    await publish_game_event(ctx.room, {
        "type": "AGENT_READY",
        "message": "ShadowStrike agent is online",
    })

    # Keep agent alive
    while True:
        current_players = get_player_participants()
        if len(current_players) >= 2:
            logger.info(f"Both players present: {list(current_players.keys())}")
        await asyncio.sleep(5)


if __name__ == "__main__":
    cli.run_app(
        WorkerOptions(
            entrypoint_fnc=entrypoint,
        )
    )
