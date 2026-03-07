# Phase 1 — Project Setup & Infrastructure

**Time estimate:** 30-45 minutes
**Who:** Everyone together (then split)

---

## Goal

Get the skeleton running. By the end of this phase, you have a Next.js app that starts, a Python LiveKit Agent that starts, a SQLite database that exists, and all API keys wired up.

---

## Monorepo Structure

Keep it flat. One repo, two top-level folders. Don't overthink this.

```
shadowstrike/
├── web/                    ← Next.js frontend + API routes
│   ├── app/
│   │   ├── page.tsx                ← Landing page
│   │   ├── room/[code]/page.tsx    ← Lobby + fight screen
│   │   └── api/
│   │       ├── rooms/route.ts      ← Create room
│   │       └── rooms/[code]/route.ts ← Join / get room info
│   ├── components/
│   │   ├── ui/                     ← shadcn components
│   │   ├── lobby/                  ← Lobby-specific components
│   │   ├── fight/                  ← HUD, health bars, effects
│   │   └── faceoff/                ← Faceoff poster display
│   ├── lib/
│   │   ├── db.ts                   ← SQLite connection + queries
│   │   ├── livekit.ts              ← Token generation
│   │   └── utils.ts                ← Short code generator, etc.
│   ├── public/
│   │   └── sounds/                 ← Hit/block/KO audio files
│   ├── rooms.db                    ← SQLite file (gitignored)
│   └── .env.local
│
├── agent/                  ← Python LiveKit Agent
│   ├── agent.py                    ← Main agent entry
│   ├── game_engine.py              ← HP, damage, combo logic
│   ├── overshoot.py                ← Overshoot.ai action detection integration
│   ├── calibration.py              ← Pre-fight calibration check
│   ├── commentary.py               ← Gemini 3.1 post-match AI referee + coaching
│   ├── faceoff.py                  ← NanoBanana poster generation
│   ├── audio.py                    ← Lyria integration
│   ├── requirements.txt
│   └── .env
│
└── README.md
```

---

## SQLite Schema

One database file, two tables, nothing fancy. Use `better-sqlite3` in the Next.js API routes — it's synchronous and zero-config.

### `rooms` table

Stores active game rooms. Fields:

- `id` — auto-increment primary key
- `code` — the 4-character short join code (unique, indexed)
- `livekit_room` — the LiveKit room name (use the code itself, or a prefixed version)
- `player1_name` — name of the player who created the room
- `player2_name` — name of the player who joined (nullable, null until someone joins)
- `status` — enum-like text field: `waiting`, `ready`, `calibrating`, `faceoff`, `fighting`, `finished`, `recap`
- `winner` — nullable, filled when game ends
- `created_at` — timestamp

### `matches` table (optional, skip if pressed for time)

If you want a "recent fights" display on the landing page for flavor:

- `id`, `room_code`, `player1_name`, `player2_name`, `winner`, `duration_seconds`, `played_at`

That's it. No migrations, no ORM. Raw SQL through `better-sqlite3`. Create the tables on app startup if they don't exist.

---

## Environment Variables

### `web/.env.local`

- `LIVEKIT_URL` — Your LiveKit Cloud project URL
- `LIVEKIT_API_KEY` — LiveKit API key
- `LIVEKIT_API_SECRET` — LiveKit API secret
- `NANOBANANA_API_KEY` — For faceoff generation (if called from API routes)

### `agent/.env`

- `LIVEKIT_URL` — Same as above
- `LIVEKIT_API_KEY` — Same
- `LIVEKIT_API_SECRET` — Same
- `OVERSHOOT_API_KEY` — For real-time action detection from video tracks
- `GEMINI_API_KEY` — For post-match commentary and coaching (NOT used in the game loop)
- `NANOBANANA_API_KEY` — If faceoff is handled by the agent
- `LYRIA_API_KEY` — For music generation

---

## LiveKit Cloud Setup

- Create a project on LiveKit Cloud (free tier is fine for hackathon)
- Grab the URL, API Key, and Secret from the dashboard
- Install the LiveKit Server SDK in the Next.js app (for generating participant tokens)
- Install the LiveKit Python Agents SDK in the agent directory

---

## Dependency Highlights

### Next.js (`web/`)

- `livekit-client` + `@livekit/components-react` — React hooks and components for video
- `better-sqlite3` — Synchronous SQLite
- `tailwindcss` + `@shadcn/ui` — Styling
- `framer-motion` — Animations and transitions

### Python Agent (`agent/`)

- `livekit-agents` — LiveKit Agent framework
- `livekit` — LiveKit server SDK
- `overshoot` or `httpx` — Overshoot.ai action detection client (check their SDK docs, may be REST-based)
- `google-genai` or equivalent — Gemini 3.1 API client (for post-match commentary only)
- `Pillow` — Frame image handling (calibration, faceoff frame capture)
- `httpx` or `requests` — API calls to NanoBanana / Lyria

---

## Exit Criteria

You're done with Phase 1 when:

- `cd web && npm run dev` → Next.js running on localhost:3000 with a blank page
- `cd agent && python agent.py` → Agent starts and connects to LiveKit (even if it does nothing yet)
- SQLite DB file gets created with the rooms table on first run
- All env vars are set and you've verified each API key works with a throwaway test call
