# ShadowStrike - Project Notes

## Key Documentation Links
- Gemini Music Generation (Lyria): https://ai.google.dev/gemini-api/docs/music-generation
- Vertex AI Music Generation: https://docs.cloud.google.com/vertex-ai/generative-ai/docs/music/generate-music
- LiveKit Docs: https://docs.livekit.io/llms.txt

## Project Structure
- Next.js app at root (not in web/ subfolder)
- `agent/` directory for Python LiveKit Agent
- SQLite DB at `rooms.db` (gitignored)

## Tech Stack
- Frontend: Next.js (App Router) + Tailwind + motion (framer-motion)
- Backend: Next.js API Routes + LiveKit Python Agent
- Database: SQLite via better-sqlite3
- Real-time: LiveKit Rooms + Data Channels
- Action Detection: Overshoot.ai (clip mode)
- AI Intelligence: Gemini API
- Image Gen: NanoBanana 2 API
- Audio: Lyria (via Gemini API)

## Fonts
- Space Grotesk (display), JetBrains Mono (mono)

## Theme Colors
- Neon Blue: #00f0ff
- Neon Red: #ff2a2a
