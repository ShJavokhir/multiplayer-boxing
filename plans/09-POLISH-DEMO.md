# Phase 9 — Polish & Demo Prep

**Time estimate:** 1–2 hours (final stretch)
**Depends on:** Everything else
**Who:** Whole team together

---

## Goal

The game works. Now make the demo unforgettable. Remove rough edges, script the presentation, build fallbacks, rehearse until the 3-minute demo runs like a movie.

---

## Polish Checklist (Pick What Matters)

### Must Fix

- [ ] Loading states everywhere — no blank screens, no layout jumps
- [ ] Error states that don't crash the app — if Overshoot hiccups, degrade gracefully
- [ ] Room cleanup — if a player disconnects, the match ends cleanly
- [ ] Audio mute button works and is visible
- [ ] Agent auto-joins reliably when both players are ready
- [ ] Test the entire flow end-to-end 3 times without touching the terminal

### Nice Polish

- [ ] Landing page entrance animation — staggered fade-in of title, subtitle, buttons
- [ ] Room code has a copy-to-clipboard button with "Copied!" toast
- [ ] Subtle background particles on landing page
- [ ] Calibration overlay feels slick (silhouette guide, green checkmarks)
- [ ] Transition between lobby → calibration → faceoff → fight → recap is buttery smooth
- [ ] Post-match recap text streams in character by character (fake if needed)
- [ ] Victory screen has a "rematch" button

### Skip These

- Responsive design beyond "doesn't break"
- Accessibility
- Error logging / monitoring
- Analytics or input sanitization

---

## Demo Script (3.5 Minutes)

The demo is now longer because of the post-match recap — an extra wow moment. Rehearse this exact sequence.

### 0:00–0:20 — The Hook

**One person talks. One sentence pitch.**

> "SHADOWSTRIKE is a real-time fighting game where your body is the controller. Two players face off over webcam — AI watches every movement and turns your real punches and blocks into game actions. Then an AI referee analyzes the entire fight and delivers commentary."

Landing page on screen. Dark, glowing, SHADOWSTRIKE title. Let it breathe.

### 0:20–0:40 — Room Creation

Person A creates a room. Code appears huge. Person B enters the code from laptop 2. Both land in lobby. Cameras activate. Both click "Ready."

Keep this fast. Pre-practice the code. Don't fumble.

### 0:40–0:55 — Calibration + Faceoff

"RAISE YOUR FISTS" overlay appears. Both players raise fists. Green checkmarks. Quick and clean — 2-3 seconds.

Then the faceoff poster generates. It slams onto screen — both faces stylized into a fighting-game VS poster. 3... 2... 1... FIGHT!

### 0:55–2:10 — The Fight

**75 seconds of actual fighting.** This is the demo.

Script the fight loosely:
- First 20 seconds: feel-out phase. Punches land. Health bars drop. Action indicators show Overshoot detecting moves in real-time.
- Next 20 seconds: one player starts blocking. Defense works. HP gap grows.
- Next 20 seconds: the losing player lands a combo. Combo counter pops. Music shifts intensity tier. Comeback narrative.
- Final 15 seconds: HP is critical. Red vignette. Music is frantic. Final punch — KO!

**Practice the choreography.** Loosely agree on the narrative arc. Make sure KO happens with time left.

**If detection is laggy?** Keep fighting. The HUD, health bars, and music carry the spectacle. Never stop to explain a missed detection.

### 2:10–2:25 — KO Moment

KO sequence plays. Big "K.O.!" text. Winner announcement. Let it land. Don't talk over it.

### 2:25–2:55 — Post-Match Recap (THE SECOND WOW)

The AI Referee recap screen loads. "Analyzing the fight..." loading animation plays for a beat.

Then text streams in: a dramatic headline, play-by-play commentary, analysis of each player's style, coaching tips, and a playful trash talk line. Stats animate alongside.

**This is where judges go from "cool game" to "this is a product."** Let the text stream. Point out the coaching tips. "Gemini analyzed the entire match in real-time and gave us personalized feedback."

### 2:55–3:30 — Tech Breakdown

Quick verbal summary. Hit EVERY sponsor name clearly:

> "Here's how it works: LiveKit handles the real-time multiplayer video and data transport between players. Overshoot.ai watches both video feeds and detects every punch, block, and dodge using its clip-mode action recognition. The game engine resolves combat server-side in a LiveKit Agent. After the match, Gemini 3.1 analyzes the full fight log and generates the AI referee commentary and coaching tips you just saw. NanoBanana 2 generated that faceoff poster from both players' actual faces. And Lyria powers the dynamic soundtrack that shifts intensity as the fight heats up."

**Each sponsor has one clear, non-overlapping role.** Judges love clean sponsor integration.

---

## Fallback Plans

### Overshoot is slow / down

- **Fallback A:** Swap to Gemini Vision fallback (frame capture → Gemini classification). Slower but works.
- **Fallback B:** Hardcode an action sequence. Skip vision entirely. HUD and effects look identical.
- **Fallback C:** Pre-recorded demo video.

### Gemini post-match fails

- Show the stats-only results screen. Quick stats are still a good ending.
- Pre-cache a few impressive commentary outputs from test runs.

### NanoBanana is slow / down

- Cache a good faceoff poster from a test run. Serve it locally.
- Or skip poster and go straight to countdown.

### Lyria is unavailable

- Pre-generated tracks are already local files. Automatic fallback.

### LiveKit connection fails

- This is the critical one. Have a recorded backup video.
- Test venue Wi-Fi beforehand. Use mobile hotspot if flaky.
- Consider running LiveKit locally with `livekit-server` if internet is unreliable.

### One laptop dies

- Two browser tabs on one laptop works in a pinch.
- Landing page and faceoff can be shown from one machine.

### General rule: Every live API call has a cached/local fallback.

---

## Pre-Demo Checklist (Day of)

- [ ] Both laptops charged and plugged in
- [ ] All API keys valid (Overshoot, Gemini, NanoBanana, Lyria, LiveKit)
- [ ] Run the full demo flow once on venue network
- [ ] Clear browser cache on both machines
- [ ] Close all other tabs/apps
- [ ] External webcams connected and tested
- [ ] Room lighting is good for Overshoot detection accuracy
- [ ] Audio tested on venue speakers
- [ ] Mute button accessible and tested
- [ ] Backup video ready to play if needed
- [ ] Demo script rehearsed — everyone knows their role
- [ ] Phones on silent

---

## Presentation Slide (If Required)

3 slides max:

1. **Title:** SHADOWSTRIKE logo, tagline, team name
2. **Architecture:** Frontend ↔ LiveKit ↔ Agent ↔ Overshoot / Gemini / NanoBanana / Lyria
3. **Sponsor usage:** One bullet per sponsor with their specific role

---

## README (5 Minutes)

- Project name and one-line description
- Screenshot or GIF of the fight screen
- How to run locally
- Tech stack with sponsor callouts
- Team member names

---

## Exit Criteria (The Final Check)

- [ ] Full flow: Landing → Create Room → Join → Lobby → Ready → Calibration → Faceoff → Fight → KO → AI Recap
- [ ] Demo takes under 3.5 minutes when rehearsed
- [ ] Every sponsor name is mentioned: LiveKit, Overshoot, Gemini 3.1, NanoBanana 2, Lyria
- [ ] At least one fallback per sponsor is tested and working
- [ ] Both teammates know their exact role
- [ ] You feel ready. Ship it.
