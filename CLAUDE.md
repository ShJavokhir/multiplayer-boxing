# ShadowStrike

Real-time webcam fighting game. Two players join a room via short code, see each other over LiveKit video, and throw punches/blocks/dodges detected by AI. A Python agent runs game logic server-side and broadcasts state to both players.

## How It Works
1. Player creates a room → gets a 4-char code → shares it
2. Second player joins with the code → both see each other's webcam
3. Calibration check → AI-generated faceoff poster → 3-2-1 countdown
4. Fight: Overshoot.ai detects actions from video → Python agent resolves combat → frontend renders HUD, effects, audio
5. Match ends → Gemini generates AI referee commentary with stats and coaching tips

## Project Structure
- `/app` — Next.js App Router pages and API routes
- `/components` — React components (HUD, overlays, video feeds, fight effects)
- `/hooks` — Custom hooks (game data from LiveKit data channel, audio engine)
- `/lib` — Utilities (DB, LiveKit tokens, helpers)
- `/agent` — Python LiveKit Agent (game engine, action detection, calibration, faceoff, commentary)
- `/public/sounds` — Audio files (music tiers + SFX)
- `/plans` — Phase-by-phase build plans (reference only)

## Tech Stack
- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, Framer Motion (`motion/react`)
- **Real-time:** LiveKit Rooms + Data Channels, `@livekit/components-react`
- **Agent:** Python `livekit-agents` framework
- **Database:** SQLite via `better-sqlite3` (lazy init pattern)
- **Action Detection:** Overshoot.ai (with simulated fallback)
- **AI Commentary:** Gemini API (`google-genai`, run in thread to not block asyncio)
- **Faceoff Poster:** NanoBanana 2 API (with skip fallback)
- **Audio:** Web Audio API — 3 music tiers with crossfading + combat SFX

## Key Patterns
- **Inner component pattern:** Hooks needing LiveKit context go in `FightScreenInner`, wrapped by `FightScreen` in `<LiveKitRoom>`
- **Lazy DB init:** `getDb()` avoids SQLite errors at Next.js build time
- **Every external API has a fallback:** Overshoot→simulation, NanoBanana→skip, Gemini→canned commentary, audio→skip missing files
- **Agent is the authority:** Room state from `ready` onward is driven by the Python agent via data channel messages

## Key Documentation Links
- Gemini Music Generation (Lyria): https://ai.google.dev/gemini-api/docs/music-generation
- Vertex AI Music Generation: https://docs.cloud.google.com/vertex-ai/generative-ai/docs/music/generate-music
- LiveKit Docs: https://docs.livekit.io/llms.txt

## Theme
- Fonts: Space Grotesk (display), JetBrains Mono (mono)
- Colors: Neon Blue `#00f0ff`, Neon Red `#ff2a2a`
- Dark cyberpunk aesthetic with glow effects and particle backgrounds


  cd agent && source venv/bin/activate && python agent.py dev