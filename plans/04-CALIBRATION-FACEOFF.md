# Phase 4 — Calibration & Faceoff

**Time estimate:** 1.5–2 hours
**Depends on:** Phase 3 (cameras working)
**Who:** Can be built independently once video capture works
**Parallelizable:** YES — great task for a third teammate

---

## Goal

Two things happen between "both players Ready" and "FIGHT!":

1. **Calibration (2-3 seconds)** — Each player does a "raise your fists" pose. The system verifies framing, confirms Overshoot can see their upper body, and establishes a detection baseline.
2. **Faceoff (5-8 seconds)** — Camera captures go to NanoBanana 2, which generates a dramatic VS poster. Poster is displayed with a 3-2-1 countdown.

Calibration ensures the fight will actually work. Faceoff ensures the fight feels like an event.

---

## Part 1: Calibration

### Why This Matters

Without calibration, you'll demo the game and one player's punches won't register because their hands are out of frame, or the camera angle is weird, or they're sitting too close. Calibration catches these issues BEFORE the fight starts, not during.

It also gives Overshoot an initial baseline of each player's neutral and ready states, which improves action detection accuracy.

### The Flow

```
Both players click "Ready"
        ↓
Agent publishes "CALIBRATION_START" via data channel
        ↓
Frontend shows a full-screen overlay: "RAISE YOUR FISTS"
  with a silhouette guide showing the ideal pose
        ↓
Each player raises their fists in a fighting stance
        ↓
Agent captures frames and runs a quick Overshoot check:
  - Can it see the player's face? ✓
  - Can it see both hands/fists? ✓
  - Is the player framed from roughly chest-up? ✓
        ↓
If both pass → Agent publishes "CALIBRATION_PASSED"
If one fails → Agent publishes "CALIBRATION_RETRY" with reason
        ↓
On pass → transition to faceoff
```

### Keep It Fast

This is NOT a 10-second tutorial. It's a 2-3 second sanity check:

- Show "RAISE YOUR FISTS" with a pose silhouette for 1.5 seconds
- Agent runs one detection pass on each player (~500ms with Overshoot)
- If both pass, immediately transition. Total time: ~2-3 seconds.
- If a player fails, show a quick hint ("Step back a bit" or "Make sure your hands are visible") and auto-retry once. If they fail twice, skip calibration and proceed anyway — don't block the demo over it.

### What Overshoot Checks

You're asking Overshoot to classify the "GUARD" / "BLOCK" pose — fists raised, arms up. If it can detect that pose for both players, you know:

- The camera can see the player's upper body and hands
- Overshoot's detection pipeline is working for this player
- You have a baseline "guard" reference for this specific player's body proportions and camera angle

You don't need a separate calibration model. You're just using the same action detection that the fight will use, running it once before the match to verify it works.

### Frontend — Calibration Overlay

A full-screen overlay on top of the video feeds:

- Dark translucent background
- Large text: "RAISE YOUR FISTS" in Orbitron font
- A semi-transparent silhouette/outline of a person in fighting stance (SVG or PNG) — shows the ideal pose
- Two status indicators, one per player: pulsing circle that turns from yellow ("Checking...") to green ("Ready!") when calibration passes
- If retry: brief red flash + hint text ("Move back a step" / "Raise your hands higher")
- When both are green → overlay fades out → faceoff begins

Keep the design aggressive and fighting-game-themed. This is the "fighters entering the ring" moment.

### Data Channel Messages

- `CALIBRATION_START` — Frontend shows the overlay
- `CALIBRATION_STATUS` — `{ player1: "passed" | "checking" | "failed", player2: "passed" | "checking" | "failed", hint?: string }`
- `CALIBRATION_PASSED` — Both players verified, transition to faceoff

---

## Part 2: Faceoff (NanoBanana 2 Poster)

### The Flow

```
Calibration passed
        ↓
Agent captures one high-quality frame from each player's video track
        ↓
Agent sends both frames + a prompt to NanoBanana 2
        ↓
Agent publishes "FACEOFF_GENERATING" via data channel (frontend shows loading animation)
        ↓
NanoBanana 2 returns a generated fight poster image
        ↓
Agent encodes the image and publishes "FACEOFF_IMAGE" with base64 data via data channel
        ↓
Frontend displays the poster full-screen with dramatic reveal animation
        ↓
3-2-1 countdown overlaid on the poster
        ↓
Agent publishes "FIGHT_START" — transition to fight screen
```

### NanoBanana 2 — The Prompt

The prompt should describe a fighting-game-style promotional poster. Something like:

> "Epic fighting game versus poster. Two fighters facing each other in dramatic confrontation. Left fighter based on [Player 1 frame]. Right fighter based on [Player 2 frame]. Dark cinematic background with electric energy between them. Bold VS text in the center. Dramatic lighting, high contrast. Style: Street Fighter / Tekken promotional art."

Send both player frames as image inputs along with this prompt. NanoBanana 2's character consistency feature should help maintain the players' likenesses while stylizing them.

Key considerations:
- Request a landscape aspect ratio (16:9) since it'll display full-screen
- Keep the prompt focused — the model works better with clear, direct descriptions
- Add player names to the prompt if NanoBanana 2 supports text rendering (the "sub-pixel text rendering" capability suggests it does)

### Frame Capture for Faceoff

Use the frames from the calibration step — the players are already in a fighting pose, which looks way better in a VS poster than a random idle frame. The agent already captured good frames during calibration, so just reuse those.

Convert to JPEG with high quality (90%+). Optionally validate the frame isn't black/blurry before sending.

### Sending the Image to Frontend

Encode the NanoBanana output as base64 and send it as a data channel message: `{ type: "FACEOFF_IMAGE", image: "data:image/png;base64,..." }`

Resize to 1280x720 and compress to JPEG quality 75. It only displays for 5 seconds — doesn't need to be 4K. Well under LiveKit's data channel message size limit.

### Frontend — Faceoff Display

Full-screen overlay on top of the video feeds.

**Loading State (while NanoBanana generates):**
- Dark overlay covers the whole screen
- Pulsing "VS" text in the center, alternating glow
- Player names on left and right with energy particles drifting between them
- Text: "Generating your fight card..." or "Preparing the arena..."
- This buys you 3-8 seconds while NanoBanana processes

**Poster Reveal:**
- Loading animation fades out
- Poster fades/scales in with a dramatic entrance (scale from 1.1 to 1.0 with opacity fade, or a "slam" effect)
- Optional: screen shake effect on reveal + cinematic boom sound
- Display for ~4-5 seconds

**Countdown:**
- 3... 2... 1... FIGHT!
- Each number animates in big (scale up, fade out)
- "FIGHT!" in red/accent color, extra dramatic
- Use Framer Motion's `AnimatePresence` with exit animations
- After "FIGHT!" disappears, the entire overlay unmounts and the fight screen is revealed

### Fallback: NanoBanana Fails or Times Out

- Set a timeout of 10 seconds on the NanoBanana API call
- If it times out, skip the poster and go straight to the countdown
- Have a pre-made generic SHADOWSTRIKE poster as a static fallback (show that instead with player names overlaid in CSS)
- During demo prep, run a few test generations and save the best one. If the live call fails, use the cached result.

---

## Room Status Update

The state machine now has one more step:

```
waiting → ready → calibrating → faceoff → fighting → finished → recap
```

The `calibrating` state is new. Agent drives this transition.

---

## Exit Criteria

- Both players click Ready → calibration overlay appears with "RAISE YOUR FISTS"
- Overshoot verifies both players' poses within 2-3 seconds
- If a player fails calibration, a helpful hint is shown and it retries
- After calibration passes, faceoff poster generation kicks off
- NanoBanana 2 returns a generated poster and it appears on both screens
- 3-2-1 countdown plays over the poster
- After countdown, the fight screen is revealed and the match begins
- Fallback works gracefully if NanoBanana is unavailable
- Calibration can be skipped/forced-passed if Overshoot is having issues (don't block the demo)
