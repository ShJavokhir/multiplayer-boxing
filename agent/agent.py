import asyncio
import json
import logging
import time
from dotenv import load_dotenv
from livekit import rtc
from livekit.agents import (
    AutoSubscribe,
    JobContext,
    WorkerOptions,
    cli,
)

from calibration import run_calibration
from commentary import generate_commentary
from faceoff import run_faceoff
from game_engine import FightEngine, Action
from overshoot_detector import create_detector, ActionEvent

load_dotenv()

logger = logging.getLogger("shadowstrike-agent")
logger.setLevel(logging.INFO)

STATE_BROADCAST_INTERVAL = 0.25  # 4 times per second
TIMER_TICK_INTERVAL = 1.0  # Timer decrements every second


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

    # Send agent ready message
    await asyncio.sleep(2)
    await publish_game_event(ctx.room, {
        "type": "AGENT_READY",
        "message": "ShadowStrike agent is online",
    })

    # Wait for both players to join
    while len(get_player_participants()) < 2:
        await asyncio.sleep(1)

    current_players = get_player_participants()
    player_names = list(current_players.keys())
    logger.info(f"Both players present: {player_names}")

    # Run calibration
    await run_calibration(ctx.room, current_players)

    # Run faceoff
    p1_name = player_names[0]
    p2_name = player_names[1] if len(player_names) > 1 else "Player 2"
    await run_faceoff(ctx.room, p1_name, p2_name)

    # ============ FIGHT PHASE ============
    logger.info(f"Starting fight: {p1_name} vs {p2_name}")

    engine = FightEngine(p1_name, p2_name)

    # Action handler - called by the detector when an action is detected
    def on_action(event: ActionEvent):
        if engine.is_finished:
            return
        try:
            action = Action(event.action)
        except ValueError:
            return

        damage_event = engine.register_action(event.player_id, action, event.confidence)
        if damage_event:
            logger.info(
                f"Combat: {damage_event.attacker} {damage_event.event_type.value} "
                f"{damage_event.defender} for {damage_event.damage_dealt} damage"
            )

    # Start action detection
    detector = create_detector(on_action)
    await detector.start(player_names)

    # State broadcast loop
    last_timer_tick = time.time()

    while not engine.is_finished:
        now = time.time()

        # Update timer
        if now - last_timer_tick >= TIMER_TICK_INTERVAL:
            engine.update_timer(now - last_timer_tick)
            last_timer_tick = now

        # Broadcast game state
        state = engine.get_state_dict()
        await publish_game_event(ctx.room, state)

        await asyncio.sleep(STATE_BROADCAST_INTERVAL)

    # Fight ended
    await detector.stop()

    # Publish final state and fight end
    final_state = engine.get_state_dict()
    await publish_game_event(ctx.room, final_state)

    fight_end = engine.get_fight_end_dict()
    await publish_game_event(ctx.room, fight_end)
    logger.info(f"Fight ended! Winner: {engine.state.winner} ({engine.state.win_reason})")

    # Publish recap generating status
    await publish_game_event(ctx.room, {
        "type": "RECAP_GENERATING",
    })

    # Generate AI commentary
    action_log = engine.get_action_log()
    commentary = await generate_commentary(fight_end, action_log)

    # Publish recap
    await publish_game_event(ctx.room, {
        "type": "RECAP_READY",
        "commentary": commentary,
        "stats": fight_end,
    })
    logger.info("Post-match recap published")

    # Keep agent alive for a bit
    await asyncio.sleep(30)
    logger.info("Agent shutting down")


if __name__ == "__main__":
    cli.run_app(
        WorkerOptions(
            entrypoint_fnc=entrypoint,
        )
    )
