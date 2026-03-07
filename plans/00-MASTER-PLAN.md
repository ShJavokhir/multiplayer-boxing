# SHADOWSTRIKE — Master Plan

**Tagline:** *"Your body is the controller."*

---

## What Is This?

A real-time multiplayer fighting game played over webcam. Two players join a room, the AI watches their bodies through the camera, detects punches/blocks/dodges, and resolves combat with a full fighting-game HUD. Dynamic music reacts to the fight. A faceoff poster is generated before each match from both players' faces.

---

## Sponsor Stack

| Sponsor | Role | Critical? |
|---|---|---|
| **LiveKit** | Multiplayer video rooms, data channels, server-side Agent | YES — backbone |
| **Overshoot.ai** | Real-time action detection from live video (clip mode) | YES — the eyes |
| **Gemini 3.1** | Post-match AI referee, commentary, coaching tips, match recaps | YES — the brain |
| **NanoBanana 2** | Pre-fight faceoff poster from player camera captures | YES — wow moment |
| **Lyria** | Dynamic fight music + hit/KO sound effects | Nice-to-have |

**Sponsor story (one sentence for judges):** *"LiveKit streams the fight. Overshoot reads every punch and block in real-time. Gemini analyzes the match and delivers AI commentary. NanoBanana generates your fight card. Lyria scores the soundtrack."*

---

## Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | Next.js (App Router) + Tailwind + shadcn/ui | Fast, polished, LiveKit React SDK works natively |
| Backend | Next.js API Routes (room management) + LiveKit Python Agent (game server) | API routes for REST, Agent for real-time game loop |
| Database | SQLite via `better-sqlite3` | Zero setup, file-based, perfect for hackathon |
| Real-time | LiveKit Rooms + Data Channels | Already needed for video — reuse for game state |
| Action Detection | Overshoot.ai (clip mode) | Purpose-built for real-time video action recognition, LiveKit-native |
| AI Intelligence | Gemini 3.1 API | Post-match commentary, coaching, match recaps — the "brain" |
| Image Gen | NanoBanana 2 API | Faceoff poster generation |
| Audio | Lyria API or pre-generated tracks | Dynamic music |
| Fonts | Orbitron (display/HUD), Inter (body) | Sci-fi fighting game aesthetic |

---

## Architecture — Three Processes

```
┌─────────────────────────────────────────────────┐
│                  FRONTEND (Next.js)              │
│                                                  │
│  Landing → Join Room → Lobby → Calibration       │
│        → Faceoff → Fight → Post-Match Recap      │
│  LiveKit React SDK for video                     │
│  Renders HUD overlay on top of video feeds       │
│  Receives game state via LiveKit Data Channel    │
│  API calls to Next.js routes for room CRUD       │
└──────────────────┬──────────────────────────────-┘
                   │
        LiveKit Cloud (WebRTC)
                   │
┌──────────────────┴──────────────────────────────-┐
│             LIVEKIT AGENT (Python)                │
│                                                   │
│  Joins room as hidden participant                 │
│  Subscribes to both video tracks                  │
│  Overshoot.ai action detection (clip mode)        │
│  Game logic engine (HP, damage, combos)           │
│  Publishes state updates via Data Channel         │
│  Triggers calibration check                       │
│  Triggers faceoff generation (NanoBanana 2)       │
│  Triggers Lyria music transitions                 │
│  On match end → sends action log to Gemini 3.1    │
│    for AI commentary, coaching, and recap          │
└───────────────────────────────────────────────────┘
                   │
        SQLite (rooms.db)
        Overshoot.ai API (real-time vision)
        Gemini 3.1 API (post-match intelligence)
        NanoBanana 2 API
        Lyria API
```

---

## Phase Roadmap

| Phase | Name | What You Ship | Doc |
|---|---|---|---|
| 1 | Project Setup | Scaffolded Next.js + Python Agent, LiveKit project, SQLite DB, env vars | `01-SETUP.md` |
| 2 | Room System | Create/join rooms with short codes, lobby screen, player readiness | `02-ROOM-SYSTEM.md` |
| 3 | LiveKit Video | Both players' cameras streaming in a shared LiveKit room | `03-LIVEKIT-VIDEO.md` |
| 4 | Calibration & Faceoff | Quick "raise your fists" check, then NanoBanana poster + countdown | `04-CALIBRATION-FACEOFF.md` |
| 5 | Fight Engine | Overshoot action detection + game logic + HP/damage resolution | `05-FIGHT-ENGINE.md` |
| 6 | Frontend HUD | Health bars, action indicators, hit effects, KO screen — the visual layer | `06-FRONTEND-HUD.md` |
| 7 | Audio | Lyria music integration, intensity tiers, hit/block SFX | `07-AUDIO.md` |
| 8 | Post-Match Intelligence | Gemini 3.1 AI referee commentary, coaching tips, match recap screen | `08-POST-MATCH.md` |
| 9 | Polish & Demo | Final tuning, demo script, fallback plans, presentation prep | `09-POLISH-DEMO.md` |

**Critical path:** Phases 1 → 2 → 3 → 5 → 6. That's your minimum playable demo.
**Parallel work:** Phase 4 (calibration + faceoff), Phase 7 (audio), and Phase 8 (post-match) can be done by a separate teammate once Phase 3 is working.

---

## Game Rules (Simple)

- **100 HP** per player
- Actions: `PUNCH`, `BLOCK`, `DODGE`, `IDLE`
- Punch vs Idle = 15 damage
- Punch vs Block = 0 damage (blocked)
- Punch vs Dodge = 0 damage (dodged)
- Punch vs Punch = 8 damage each (clash)
- 3+ unblocked hits in a row = combo multiplier (1.5x)
- 60-second round timer — highest HP wins if timer expires
- ~500ms action cooldown to mask detection latency

---

## Team Split Suggestion (3-person team)

- **Person A (Frontend):** Phases 1 frontend, 2 UI, 3 video components, 6 HUD, 9 polish
- **Person B (Agent/AI):** Phases 1 agent, 3 LiveKit agent, 5 fight engine + Overshoot, 8 Gemini post-match
- **Person C (Creative/Infra):** Phase 2 backend, 4 calibration + faceoff, 7 audio, 9 demo prep

For a 2-person team, Person A does frontend + HUD and Person B does everything server-side. Skip Phase 7 audio and simplify Phase 4 calibration.
