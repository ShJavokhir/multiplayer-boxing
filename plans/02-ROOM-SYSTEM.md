# Phase 2 — Room System (Short Codes + Lobby)

**Time estimate:** 1.5–2 hours
**Depends on:** Phase 1
**Who:** Backend person + Frontend person in parallel

---

## Goal

Player 1 creates a room, gets a 4-character code. Player 2 enters the code to join. Both land in a lobby where they see each other's names, toggle "Ready", and the game flow advances. All of this is backed by SQLite — zero external database setup.

---

## Short Code Design

- 4 uppercase letters, no ambiguous characters (drop O, I, L, 0, 1). Use something like `ABCDEFGHJKMNPQRSTUVWXYZ2345689`.
- Generate randomly, check for uniqueness against the `rooms` table before inserting.
- 4 characters from a 30-char alphabet gives ~810,000 combos. Plenty for a hackathon.
- Display the code huge and bold on the lobby screen. Think "Jackbox-style" — the code IS the join experience.

---

## API Routes (Next.js App Router)

### `POST /api/rooms` — Create Room

- Accepts: `{ playerName: string }`
- Generates a unique 4-char code
- Creates a LiveKit room (via LiveKit Server SDK) using the code as the room name
- Inserts a row into `rooms` table with `status = 'waiting'`, `player1_name` set
- Generates a LiveKit participant token for Player 1 (identity = player name, room = code)
- Returns: `{ code, livekitToken }`

### `GET /api/rooms/[code]` — Room Info

- Returns room status, player names, whether room is full
- Used by the frontend to poll lobby state or show "room not found"

### `POST /api/rooms/[code]/join` — Join Room

- Accepts: `{ playerName: string }`
- Validates: room exists, status is `waiting`, player2 slot is empty
- Updates the room row: set `player2_name`, set `status = 'ready'`
- Generates a LiveKit participant token for Player 2
- Returns: `{ livekitToken }`

### `POST /api/rooms/[code]/status` — Update Status (optional)

- Used by the agent or frontend to transition room status
- Only needed if you want the frontend to drive status transitions rather than the agent

---

## Room Status State Machine

```
waiting → ready → calibrating → faceoff → fighting → finished → recap
```

- **waiting** — Room created, Player 1 is in lobby, waiting for Player 2
- **ready** — Both players joined. Both cameras are on. System is about to run calibration.
- **calibrating** — Both players are doing the "raise your fists" pose check via Overshoot
- **faceoff** — NanoBanana is generating the faceoff poster. Poster displayed to both players with countdown.
- **fighting** — Active match. Overshoot is detecting actions, Agent resolves combat.
- **finished** — Match over. Winner determined. KO sequence playing.
- **recap** — Gemini 3.1 AI referee is generating post-match commentary. Results screen displayed.

The LiveKit Agent is the authority on state transitions from `ready` onward. The API routes handle `waiting → ready` (triggered by Player 2 joining).

---

## Frontend Screens

### Landing Page (`/`)

Two paths, dead simple:

1. **Create Room** — Enter your fighter name → hit "Create" → redirected to `/room/[code]`
2. **Join Room** — Enter your fighter name + 4-character code → hit "Join" → redirected to `/room/[code]`

Design notes:
- Dark background, glow accent. Title "SHADOWSTRIKE" in Orbitron font, big.
- The two options should feel like choosing your side — make them visually distinct panels or a split screen.
- Subtle background animation (floating particles, slow gradient drift).
- No auth. No signup. Name + code. That's it.

### Lobby (`/room/[code]` with status = `waiting` or `ready`)

- Show the room code HUGE (150px+ font) with a "copy" button. This is the primary UI.
- Player 1 sees "Waiting for opponent..." with a pulsing indicator.
- When Player 2 joins, both players see each other's names facing off (like a VS screen).
- Both players need to enable their camera here. Show a camera preview.
- "Ready" button appears once camera is active. Both players must click it.
- When both are ready, transition to faceoff state.

Polling strategy: Poll `GET /api/rooms/[code]` every 2 seconds while in `waiting` state, OR (better) just listen for the LiveKit `participantConnected` event to know when Player 2 arrives. LiveKit already tells you.

---

## SQLite Details

Use `better-sqlite3` — it's synchronous, so it works cleanly in Next.js API routes without async headaches.

- Create the DB file at `web/rooms.db` (add to `.gitignore`)
- On first import/require, run `CREATE TABLE IF NOT EXISTS` to bootstrap
- No need for connection pooling — `better-sqlite3` handles this fine for a single-server hackathon setup
- Use prepared statements for the queries (it's like 4 queries total, not worth an ORM)

Cleanup: Don't bother cleaning up old rooms. It's a hackathon DB. If you want to be slightly tidy, add a `created_at` column and delete rooms older than 1 hour on each create request.

---

## LiveKit Token Generation

When a player creates or joins a room, the API route generates a LiveKit participant token:

- The token grants access to the specific room (room name = the code)
- Identity is set to the player's name
- Grant permissions: publish video, publish data, subscribe to all
- Token is returned to the frontend, which uses it to connect via the LiveKit React SDK

The Agent doesn't use tokens the same way — it authenticates directly with API key/secret and subscribes to rooms based on a dispatch mechanism (or it listens for new rooms globally).

---

## Agent Room Awareness

The LiveKit Agent needs to know when a room is ready for a fight. Two options:

1. **Agent dispatch (preferred):** Use LiveKit's agent dispatch — when a room reaches "ready" status, the backend explicitly requests an agent for that room. Clean separation.
2. **Agent listens globally:** The agent process watches for new rooms and auto-joins any room with 2 participants. Simpler to implement, slightly less clean.

Either way, the agent joins the room as an invisible participant (don't render it in the UI — filter by identity prefix like `agent-`).

---

## Exit Criteria

- You can create a room, get a code, and see it displayed on the lobby screen
- A second person (different browser/tab) can enter the code and join
- Both players see each other's names on the lobby screen
- Both players can enable their cameras and click "Ready"
- The room status transitions correctly in the database
- The LiveKit Agent detects when both players are ready
