# SHADOWSTRIKE

**"Your body is the controller."**

A real-time multiplayer fighting game played over webcam. Two players join a room, AI watches their bodies through the camera, detects punches/blocks/dodges, and resolves combat with a full fighting-game HUD. Dynamic music reacts to the fight. An AI referee delivers post-match commentary.

## Tech Stack

| Sponsor | Role |
|---|---|
| **LiveKit** | Real-time multiplayer video rooms and data channels |
| **Overshoot.ai** | Action detection from live video (punch/block/dodge) |
| **Gemini** | Post-match AI referee commentary and coaching tips |
| **NanoBanana 2** | Pre-fight faceoff poster generation |
| **Lyria** | Dynamic fight music with intensity tiers |

**Frontend:** Next.js (App Router) + Tailwind CSS + Framer Motion
**Backend:** Next.js API Routes + LiveKit Python Agent
**Database:** SQLite via better-sqlite3

## Run Locally

### Prerequisites
- Node.js 18+
- Python 3.10+

### Frontend (Next.js)

```bash
npm install
cp .env.example .env.local
# Edit .env.local with your API keys
npm run dev
```

### Agent (Python)

```bash
cd agent
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your API keys
python agent.py dev
```

### Environment Variables

See `.env.example` and `agent/.env.example` for required keys:
- `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`
- `GEMINI_API_KEY`
- `NANOBANANA_API_KEY`
- `OVERSHOOT_API_KEY`

## Game Flow

1. **Landing** - Create or join a room with a 4-character code
2. **Lobby** - Share the code, wait for opponent
3. **Calibration** - "Raise your fists" pose check
4. **Faceoff** - AI-generated VS poster + 3-2-1 countdown
5. **Fight** - 60-second round with real-time action detection
6. **Recap** - AI referee commentary, stats, coaching tips

## Game Rules

- 100 HP per player, 60-second rounds
- Actions: PUNCH, BLOCK, DODGE, IDLE
- Punch vs Idle = 15 damage
- Punch vs Block = 0 (blocked)
- Punch vs Dodge = 0 (dodged)
- Punch vs Punch = 8 damage each (clash)
- 3+ combo = 1.5x damage, 5+ combo = 2x damage
