# Phase 8 — Post-Match Intelligence (Gemini 3.1 AI Referee)

**Time estimate:** 1–1.5 hours
**Depends on:** Phase 5 (action log exists), Phase 6 (results screen exists)
**Who:** Backend person or whoever finishes first
**Parallelizable:** YES — build the Gemini prompt and test it independently with fake action logs

---

## Goal

The match ends. Instead of just "WINNER: Player 1" and a rematch button, you get a full AI breakdown: a dramatic play-by-play commentary, coaching tips for both players, and fun stats. This is where Gemini 3.1 shines — reasoning about a structured data set and generating compelling narrative. It's also a second "wow" moment for judges, right when they thought the demo was over.

---

## Why This Works

Gemini is wasted on frame-by-frame classification (that's Overshoot's job now). But Gemini is *excellent* at:

- Understanding a structured timeline of events
- Generating engaging narrative from dry data
- Producing personalized analysis and advice
- Being creative with tone and personality

A fight log is the perfect input for this. It's structured, it's complete (no ambiguity), and the output is immediately fun and shareable.

---

## The Flow

```
FIGHT_END triggered
        ↓
Agent has the full action_log from Phase 5
        ↓
Agent sends action_log + match metadata to Gemini 3.1
        ↓
Agent publishes "RECAP_GENERATING" via data channel
  (frontend shows "AI Referee analyzing the fight..." with loading animation)
        ↓
Gemini returns structured commentary
        ↓
Agent publishes "RECAP_READY" with the commentary payload
        ↓
Frontend displays the post-match recap screen with streamed-in text
```

---

## What To Send Gemini

### The Prompt

Gemini gets two things: a system prompt establishing its persona, and the match data.

**System prompt (set the vibe):**

> You are the AI Referee for SHADOWSTRIKE, a real-time fighting game. You've just watched an intense match. Your job is to provide entertaining, insightful fight commentary — like a boxing announcer mixed with a sports analyst. Be dramatic, be fun, but also give real tactical analysis. Respond ONLY with valid JSON matching the schema provided.

**User message (the match data):**

Send a structured object:

- `player1`: name, final HP, total punches thrown, total blocks, total dodges, longest combo
- `player2`: same
- `winner`: name
- `win_reason`: "ko" or "timeout"
- `match_duration_seconds`
- `action_log`: the full timestamped event list from Phase 5

**Requested output schema (JSON):**

```json
{
  "headline": "A one-line dramatic headline, e.g. 'DEVASTATING KNOCKOUT IN UNDER 30 SECONDS'",
  "play_by_play": "A 3-4 sentence dramatic recap of the fight's key moments and turning points",
  "player1_analysis": "2-3 sentences analyzing Player 1's strategy and performance",
  "player2_analysis": "2-3 sentences analyzing Player 2's strategy and performance",
  "player1_tip": "One specific coaching tip for Player 1 to improve",
  "player2_tip": "One specific coaching tip for Player 2 to improve",
  "mvp_moment": "The single most impressive thing that happened in the match",
  "trash_talk": "A playful, good-natured taunt from the winner to the loser (keep it fun, never mean)"
}
```

Tell Gemini to respond with JSON only, no markdown, no backticks.

---

## Frontend — The Recap Screen

This is where the "Stark Interface" magic kicks in. Don't just dump text — make it an experience.

### Layout

Full-screen overlay after the KO/timeout sequence fades:

- Dark background with subtle particle drift
- Split layout: Player 1 stats on left, Player 2 stats on right (mirroring the fight layout)
- Center column for the headline and play-by-play
- Winner's side has a golden/accent glow, loser's side is slightly dimmer

### Streaming Effect (Non-Negotiable)

Even though the Gemini response arrives all at once, STREAM THE TEXT IN:

- Headline slams in first (scale animation, like the KO text)
- Then play-by-play types out character by character with a blinking cursor
- Player analyses fade in one at a time (left, then right)
- Coaching tips slide up from the bottom
- MVP moment appears with a highlight pulse
- Trash talk fades in last with a playful animation

Fake the streaming if needed. `setInterval` that reveals one character every 20ms looks identical to real streaming and is trivially easy to implement. Judges see text writing itself and assume "live AI generation happening right now." This is theater and it works.

### Quick Stats Bar

Above or below the commentary, show the hard numbers in a clean stat comparison:

```
       Player 1          |          Player 2
  HP: 45 ████████░░      |    HP: 0 ░░░░░░░░░░
  Punches: 12            |    Punches: 8
  Blocks: 5              |    Blocks: 3
  Dodges: 2              |    Dodges: 1
  Best Combo: 4x         |    Best Combo: 2x
```

Animate the stat bars growing from zero. Animate the numbers counting up. The stat bar is simple to build and makes the screen feel data-rich.

### Buttons (After Everything Animates In)

- "Rematch" — creates a new room with both players, sends them back to lobby
- "New Opponent" — returns to landing page
- "Share" (optional) — generate a shareable text summary or screenshot

---

## Timing and Latency

Gemini 3.1 call with this payload should return in 2-4 seconds. That's fine because:

- The KO sequence plays for ~3 seconds (Phase 6)
- The "AI Referee analyzing..." loading animation plays for however long Gemini takes
- The loading screen itself looks cool (pulsing referee icon, scanning animation)
- Total dead time the user sees: zero. They go from KO spectacle → loading spectacle → recap spectacle. No blank screens.

### Optimization: Fire the Gemini Call Early

Don't wait for the KO animation to finish. When `FIGHT_END` is determined in the Agent:

1. Immediately fire the Gemini API call (async)
2. Simultaneously publish `FIGHT_END` to frontend (which starts the KO animation)
3. By the time the 3-second KO animation finishes on the frontend, Gemini has likely already responded
4. Publish `RECAP_READY` and the frontend transitions directly from KO → recap with minimal loading

---

## Fallback: Gemini Is Slow or Down

- **Timeout after 8 seconds.** If Gemini hasn't responded, show the stats screen without commentary. Quick stats alone are still a good results screen.
- **Pre-generate a few generic commentaries.** Have 3-4 canned funny recaps for different scenarios (close match, blowout, timeout). Use one if Gemini fails.
- **Never block the rematch button on Gemini.** Show the buttons immediately. Commentary can type in while the user reads the stats. If they click rematch before commentary loads, that's fine — skip it.

---

## Exit Criteria

- Match ends → action log is sent to Gemini 3.1
- Gemini returns structured commentary within 2-4 seconds
- Recap screen displays with streamed-in text and animated stats
- Both players see the same recap
- Coaching tips are specific and reference actual events from the match (not generic)
- Rematch and exit buttons work
- Fallback shows stats-only screen if Gemini is unavailable
