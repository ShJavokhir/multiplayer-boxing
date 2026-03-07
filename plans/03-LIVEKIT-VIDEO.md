# Phase 3 — LiveKit Video (Cameras Live in Room)

**Time estimate:** 1–1.5 hours
**Depends on:** Phase 2
**Who:** Frontend person (React components) + Backend person (Agent skeleton)

---

## Goal

Both players are connected to a LiveKit room. Their webcam feeds are streaming to each other in real-time. The Agent is silently in the room, subscribed to both video tracks. No game logic yet — just video flowing between three participants (Player 1, Player 2, Agent).

---

## Frontend — LiveKit React SDK

### Connection Flow

When a player lands on `/room/[code]`, the page already has a LiveKit token from the create/join API call (stored in React state or URL params). The flow:

1. Initialize `LiveKitRoom` provider component with the token and LiveKit URL
2. Request camera permissions (this should happen on the lobby "Ready" button click, not on page load — don't scare users with an instant permission prompt)
3. Publish local video track once camera is granted
4. Subscribe to remote participant's video track automatically (LiveKit SDK handles this)

### Video Layout (Fight Screen)

The fight screen is a full-viewport dark canvas with two video feeds:

- **Split screen layout** — Player 1's camera on the left half, Player 2's on the right
- Each video feed takes roughly 45% width with a gap in the middle for the VS divider
- Video should be mirrored horizontally (like a mirror/selfie view) for the local player — this feels more natural when throwing punches
- Remote player's video is NOT mirrored
- Overlay the HUD on top of this (Phase 6), but for now just get the raw video feeds rendering

### Components to Build

- **`VideoFeed`** — Wraps a single participant's video track. Handles the mirroring for local vs remote. Dark placeholder with pulsing border when no video yet.
- **`FightArena`** — The container that positions two `VideoFeed` components side by side. Full viewport. Dark background. This is the "stage" that everything else overlays on.
- **`ParticipantFilter`** — Utility to filter out the Agent participant from the rendered list. The agent connects as a participant too, but should never be shown. Filter by identity prefix (e.g., any identity starting with `agent-` is hidden).

### Handling Camera States

- Camera not yet enabled → Show player name + "Enabling camera..." in the video slot
- Camera denied → Show error message, offer retry
- Camera active → Show live feed
- Player disconnected → Show "Opponent disconnected" message, offer to return to lobby

---

## Agent — LiveKit Python Agent

### Agent Setup

The agent uses the `livekit-agents` Python framework. The key behavior for this phase:

1. Agent process starts and registers with LiveKit Cloud
2. When a room transitions to `ready` status (both players in), the agent is dispatched to that room (or auto-joins — see Phase 2 for the two approaches)
3. Agent joins the room as an invisible participant with identity `agent-shadowstrike`
4. Agent subscribes to both players' video tracks
5. Agent starts preparing the Overshoot.ai connection — in Phase 5 this becomes the live action detection pipeline, but for now just verify the agent can access the video tracks
6. For now, just log "Subscribed to Player 1 video" / "Subscribed to Player 2 video" to verify it works
7. The actual Overshoot action detection comes in Phase 5

### Frame Capture & Overshoot Preparation

LiveKit's Python Agent SDK gives you access to `VideoFrameEvent` on subscribed tracks. For this phase:

- Subscribe to both video tracks
- Set up a frame callback that fires on new frames
- Capture a frame from each player and save to disk as a test — verify the pipeline works
- In Phase 5, these video tracks will be fed to Overshoot.ai (either directly via LiveKit integration, or by proxying frames). For now, just confirm the Agent can access the raw video.

### Data Channel Setup

The Agent should also set up the data channel for publishing game state updates (used in Phase 5+):

- Define a simple JSON message schema for game events
- Message types: `GAME_STATE` (HP, actions, combos), `FACEOFF_START`, `FACEOFF_IMAGE`, `FIGHT_START`, `FIGHT_END`
- For this phase, just verify you can publish a test message and the frontend receives it

### Frontend Data Channel Listener

On the frontend, set up a listener for data channel messages from the agent:

- Use LiveKit SDK's `room.on('dataReceived', ...)` handler
- Parse JSON messages
- For now, just log received messages to console to verify the pipeline works
- In Phase 6, these messages will drive the HUD state

---

## Network Topology

Worth understanding what's happening:

```
Player 1 Browser ←→ LiveKit Cloud SFU ←→ Player 2 Browser
                          ↕
                    Agent (Python)
```

- Video goes through LiveKit's SFU (Selective Forwarding Unit) — it's NOT peer-to-peer
- The Agent is a server-side participant that receives the same video streams
- Data channel messages from the Agent are broadcast to both players via LiveKit
- This means the Agent doesn't need its own WebSocket server — LiveKit IS the transport

---

## Camera Tips for Demo

- Use decent webcams, not potato laptop cameras. Borrow external ones if possible.
- Good lighting matters enormously for Gemini's vision accuracy. Face a window or set up a desk lamp pointing at your face/body.
- Frame yourself from chest up with room to extend your arms. If you're too close, punches go off-screen.
- Wear solid, contrasting colors against your background. Avoid patterns and busy backgrounds.

---

## Exit Criteria

- Both players can see each other's live video on the fight screen
- Video feeds are positioned correctly (left/right split)
- Agent is connected to the room and logging frame captures
- Data channel test messages flow from Agent → both frontends
- Agent is invisible in the UI (not rendered as a video feed)
- Camera permission handling works cleanly (prompt on ready, graceful error)
