# Phase 5 — Fight Engine (Overshoot Action Detection + Game Logic)

**Time estimate:** 2–3 hours (this is the meatiest phase)
**Depends on:** Phase 3 (Agent in the LiveKit room with video tracks)
**Who:** Backend / AI person — this is the critical path
**Critical path:** YES. No fight engine = no game.

---

## Goal

The Agent feeds both players' video tracks into Overshoot.ai for real-time action classification. Overshoot fires back action events (PUNCH, BLOCK, DODGE, IDLE). The Agent's game logic resolves combat and publishes state updates through LiveKit data channels. This is where the game comes alive.

---

## Why Overshoot Instead of Gemini for Detection

The old plan was: capture frames → encode JPEG → call Gemini API → parse JSON → resolve. That works but has 500-900ms per cycle and is fragile.

Overshoot is purpose-built for this:

- **Clip mode** is designed for motion/action understanding from video, not just single-frame classification
- **LiveKit-aware** — their docs mention LiveKit as a source/transport path, so the integration may be nearly native
- **Lower latency** — a specialized video inference service vs a general-purpose LLM doing vision
- **Better accuracy on motion** — it understands temporal sequences (a punch is a motion, not a pose), reducing false positives

This means the Agent doesn't do the janky "screenshot every 300ms and ask an LLM what it sees" loop. Instead, Overshoot watches the video stream and tells you when actions happen.

---

## Overshoot.ai Integration

### Step 1: Read Their Docs (Seriously)

Before writing any code, spend 20 minutes reading the Overshoot docs cover-to-cover. Specifically look for:

- **How to connect a LiveKit video track as input** — if they have a direct LiveKit integration, use it. This is the dream path.
- **Clip mode configuration** — how to define your action vocabulary, set temporal windows, configure confidence thresholds
- **Output format** — what does an action event look like? JSON? Webhook? Streaming?
- **Latency specs** — what's the expected detection-to-event time?

### Step 2: Define the Action Vocabulary

Tell Overshoot to recognize these actions:

| Action | Physical Description | Game Effect |
|--------|---------------------|-------------|
| `PUNCH` | Arm extends forward rapidly (jab or straight) | Deals damage |
| `BLOCK` | Both arms raised, fists near face, guard stance | Negates incoming punch |
| `DODGE` | Upper body leans significantly left or right | Avoids incoming punch |
| `IDLE` | Neutral stance, no significant motion | Default / no action |

Four actions. That's it. Resist adding more until these four work reliably.

If Overshoot supports custom action definitions or prompt-based configuration, describe each action in terms of the motion pattern, not just the end pose. "Arm rapidly extending from guard position toward camera" is better than "arm extended."

### Step 3: Integration Architecture (Two Possible Paths)

**Path A: Overshoot watches LiveKit tracks directly (ideal)**

If Overshoot can subscribe to a LiveKit room and watch video tracks natively:

```
Player cameras → LiveKit Room → Overshoot subscribes to tracks
                                     ↓
                              Action events fire
                                     ↓
                              Agent receives events
                                     ↓
                              Game logic resolves
```

In this path, the Agent doesn't touch video frames at all. It just listens for Overshoot action events and runs game logic. Cleanest architecture, lowest latency.

**Path B: Agent proxies frames to Overshoot API (fallback)**

If Overshoot requires you to send frames or video segments via API:

```
Player cameras → LiveKit Room → Agent captures frames
                                     ↓
                              Agent sends to Overshoot API
                                     ↓
                              Overshoot returns classification
                                     ↓
                              Game logic resolves
```

Still better than Gemini for latency and accuracy on motion.

**Recommendation:** Try Path A first. If Overshoot's LiveKit integration exists, it saves you a ton of plumbing. Fall back to Path B if needed.

### Step 4: Handling Overshoot Output

Regardless of path, normalize action events to:

- `player_id` — which player performed the action
- `action` — PUNCH, BLOCK, DODGE, or IDLE
- `confidence` — 0.0 to 1.0
- `timestamp` — when the action was detected

Feed these into the game logic engine.

---

## Confidence Threshold & Filtering

Don't act on every event Overshoot fires:

- **Confidence threshold:** Ignore events below 0.6. Start here, tune during testing. Lower if unresponsive; raise if too many phantom punches.
- **Cooldown:** After registering an action for a player, ignore their events for 500ms. Prevents spam and gives the game natural rhythm.
- **Debounce identical actions:** If Overshoot fires PUNCH, PUNCH, PUNCH in rapid succession, treat it as one punch. Only register a new action when it differs from previous OR after cooldown expires.

---

## Game Logic Engine

Pure Python module — no AI, no network, just math. Completely separate from Overshoot and LiveKit code.

### Game State Object

Maintain a single game state object in the Agent's memory:

- `player1`: `{ name, hp, current_action, combo_count, last_action_time, cooldown_until }`
- `player2`: same structure
- `round_timer`: countdown from 60 seconds
- `status`: `fighting` or `finished`
- `winner`: null until someone wins
- `action_log`: list of all events with timestamps (used for Gemini post-match in Phase 8)

### Action Resolution

When both players' actions are known for a given tick:

| Player 1 | Player 2 | Result |
|-----------|-----------|--------|
| PUNCH | IDLE | P1 deals 15 damage to P2 |
| PUNCH | BLOCK | Blocked — 0 damage |
| PUNCH | DODGE | Dodged — 0 damage |
| PUNCH | PUNCH | Clash — both take 8 damage |
| BLOCK | anything | Nothing happens (safe) |
| DODGE | anything | Nothing happens (safe) |
| IDLE | IDLE | Nothing happens |

Symmetrical — same table applies with players flipped.

**Timing nuance:** Unlike the old Gemini loop where we got both actions simultaneously every 300ms, Overshoot fires events asynchronously. Player 1 might punch at t=0 and Player 2 might block at t=150ms. The game engine needs a small resolution window (~200-300ms) to collect both players' current state before resolving. Think of it as "what are both players doing right now?" evaluated a few times per second.

### Combo System

- Track consecutive successful (unblocked, undodged) punches per player
- 3+ consecutive hits = 1.5x damage multiplier
- 5+ consecutive hits = 2x damage multiplier
- Any non-PUNCH action from the attacker resets their combo
- Any successful BLOCK or DODGE from the defender resets the attacker's combo

### Win Conditions

- HP reaches 0 → immediate KO, other player wins
- Timer reaches 0 → player with higher HP wins
- Timer reaches 0 and HP is tied → draw

### Damage Events

When anything happens, generate an event:

- `type`: `hit`, `blocked`, `dodged`, `clash`
- `attacker`, `defender`
- `damage_dealt`
- `is_combo` (boolean), `combo_count`
- `is_ko` (boolean)
- `timestamp`

These drive the frontend effects (Phase 6) AND get logged for Gemini post-match (Phase 8).

---

## The Action Log (Critical for Phase 8)

Every action event and damage resolution gets appended to an `action_log` list in memory. Timestamped record of the entire fight:

```
[
  { t: 0.0, player: "P1", action: "PUNCH", result: "hit", damage: 15 },
  { t: 0.8, player: "P2", action: "BLOCK", result: null },
  { t: 1.2, player: "P1", action: "PUNCH", result: "blocked", damage: 0 },
  { t: 2.1, player: "P2", action: "PUNCH", result: "hit", damage: 15 },
  ...
]
```

When the match ends, this entire log gets sent to Gemini 3.1 for AI referee commentary (Phase 8). The richer this log, the better the commentary.

---

## Data Channel Messages (Agent → Frontend)

### `GAME_STATE` (sent ~3-5x per second)

Full snapshot — frontend renders whatever this says:

- `player1`: `{ hp, action, combo_count }`
- `player2`: `{ hp, action, combo_count }`
- `round_timer_seconds`
- `last_event`: the damage event object (if any happened this tick)

With Overshoot's lower latency, push updates more frequently than the old approach. Aim for ~3-5 per second.

### `FIGHT_START`

Sent once when the fight begins. Signals frontend to show HUD.

### `FIGHT_END`

Sent when a win condition is met:

- `winner`: player name
- `reason`: `ko` or `timeout`
- `final_hp`: both players' remaining HP
- `match_duration_seconds`
- `total_punches`, `total_blocks`, `total_dodges` per player (quick stats)

---

## The Game Loop

Structure changes with Overshoot's event-driven model:

```
ON FIGHT_START:
  Start round timer (60s countdown)
  Start state broadcast loop

OVERSHOOT EVENT HANDLER (fires asynchronously):
  1. Receive action event from Overshoot
  2. Apply confidence threshold
  3. Apply cooldown check
  4. Update that player's current_action in game state
  5. Attempt resolution (check both players' current actions)
  6. If resolution produces a damage event → update HP, combos
  7. Append to action_log
  8. Check win conditions

STATE BROADCAST LOOP (every ~200-300ms):
  1. Build GAME_STATE message from current state
  2. Publish via data channel to both players
  3. Decrement round timer
  4. If timer expired → resolve winner → publish FIGHT_END

ON FIGHT_END:
  Stop Overshoot detection
  Send action_log to Gemini for post-match commentary (Phase 8)
```

Key difference: action detection is now event-driven (push from Overshoot) rather than polled (pull via Gemini every 300ms). State broadcast is still on a regular tick, but damage happens anytime between ticks.

---

## Fallback: What If Overshoot Is Down?

- **Fallback to Gemini Vision:** Keep the old frame-capture → Gemini approach as a degraded mode. Slower but works. Wrap the detection layer in an interface so you can swap implementations.
- **Hardcoded action sequence:** Debug mode cycling through pre-scripted actions. Useful for testing HUD and game logic.

Design `overshoot.py` and a potential `gemini_vision_fallback.py` to share the same interface: both produce `{ player, action, confidence, timestamp }` events. The game engine doesn't care where they come from.

---

## Testing Without Two People

- **Two browser tabs, same machine:** Point one at your webcam, the other at a phone playing a punching video.
- **Hardcoded action sequence:** Debug flag that skips Overshoot entirely.
- **Single player mode:** One real player, opponent auto-acts on a timer.

---

## Exit Criteria

- Overshoot is connected and receiving video from both players' LiveKit tracks
- Agent receives action events from Overshoot for both players
- Confidence filtering and cooldowns work correctly
- Game logic resolves combat (punch/block/dodge/clash interactions)
- HP decreases when hits land, combos accumulate
- GAME_STATE messages flow to both frontends at ~3-5 per second
- Match ends when HP hits 0 or timer expires
- Action log is recorded for the entire match (ready for Phase 8)
- Gemini Vision fallback exists as a backup detection path
