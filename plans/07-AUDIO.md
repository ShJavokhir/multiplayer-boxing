# Phase 7 — Audio (Lyria Dynamic Music + SFX)

**Time estimate:** 1–1.5 hours
**Depends on:** Phase 5 (game state flowing)
**Who:** Whoever finishes their phase first, or the creative/infra person
**Priority:** P1 — not critical path, but makes the demo 3x more memorable

---

## Goal

The fight has a dynamic soundtrack that reacts to what's happening in the match. Music intensifies as HP drops, sound effects punctuate every punch, block, and KO. When you mute the audio, the demo loses half its energy. That's how you know the audio is working.

---

## Strategy: Pre-generate + Crossfade

Let's be realistic about hackathon timing. True real-time Lyria generation on every game event is aspirational. The practical approach:

### Before the hackathon (or during Phase 1 setup):

Use Lyria to pre-generate a set of music tracks and sound effects. You need:

**Music Tracks (3 tiers):**

1. **Calm tier** — Ambient, anticipatory. Low tempo, atmospheric. Think character select screen. Used during lobby and early fight when both players are above 70% HP.
2. **Intense tier** — Driving beat, higher energy. Used when either player drops below 70% HP. The fight is heating up.
3. **Critical tier** — Maximum intensity. Fast tempo, aggressive. Used when either player drops below 30% HP. This is the "someone's about to die" music.

Prompt Lyria with something like:
- Tier 1: "Atmospheric electronic ambient track, dark sci-fi fighting game menu, 90 BPM, loopable"
- Tier 2: "Driving electronic battle music, cyberpunk fighting game, 130 BPM, loopable"  
- Tier 3: "Intense aggressive electronic combat music, fast tempo, urgent, cyberpunk fighting game, 160 BPM, loopable"

Generate each as a 30-60 second loop. If Lyria supports loopable output, use that. Otherwise, carefully pick a loop point or use a long enough clip that it won't repeat during a 60-second match.

**Sound Effects (6 clips):**

1. **Punch land** — Sharp impact hit sound
2. **Block** — Metallic clang / shield deflect  
3. **Dodge** — Whoosh / wind dash
4. **Clash** — Both fists colliding, electric crackle
5. **Combo** — Escalating hit sound with sparkle/flash
6. **KO** — Heavy cinematic slam, bass drop

Prompt Lyria for these as short (0.5-2 second) one-shot sound effects. Generate a few variations of each and pick the best.

---

## Runtime Audio System (Frontend)

All audio logic lives in the frontend. The Agent doesn't deal with audio at all — it just sends game state, and the frontend decides what to play.

### Music Crossfade Controller

A simple audio manager that:

1. Loads all three music tiers as `Audio` objects (or via Web Audio API / Howler.js for better control)
2. All three tracks play simultaneously, but only one has volume > 0
3. When game state indicates a tier change (based on HP thresholds), crossfade:
   - Current tier fades from 1.0 to 0.0 over 1 second
   - New tier fades from 0.0 to 1.0 over 1 second
   - Tracks stay in sync because they're always playing (just muted)
4. Tier selection logic:
   - Both players above 70% HP → Tier 1 (calm)
   - Any player between 30-70% HP → Tier 2 (intense)
   - Any player below 30% HP → Tier 3 (critical)

Keep the tier check simple. Evaluate on each `GAME_STATE` message and only trigger a crossfade if the tier actually changed.

### SFX Triggers

On each `GAME_STATE` message, check the `last_event` field:

- `type: "hit"` → Play punch sound
- `type: "blocked"` → Play block sound
- `type: "dodged"` → Play dodge sound
- `type: "clash"` → Play clash sound
- `is_combo && combo_count >= 3` → Play combo sound instead of regular punch
- On `FIGHT_END` → Play KO sound, fade music to silence over 2 seconds

SFX should be fire-and-forget. Create a new `Audio` instance (or use object pooling), set volume, play, let it finish. Don't worry about overlapping sounds — brief clips won't clash audibly.

### Volume and Mute

- Global volume slider somewhere in the corner (small, unobtrusive)
- Mute toggle button (speaker icon) — MANDATORY. If audio feedback hits during the demo, you need an instant kill switch.
- Default volume: 30%. Low enough to not blast the audience, high enough to hear.
- Store volume in React state, apply to all audio objects.

---

## Web Audio API vs HTML Audio

For a hackathon, use `Howler.js` — it wraps the Web Audio API with a dead-simple API and handles browser autoplay restrictions.

Why not raw `new Audio()`?
- Crossfading is annoying to implement correctly with HTML Audio
- Some browsers block autoplay of audio elements
- Howler handles both problems out of the box

If you don't want a dependency, the Web Audio API with `AudioContext` + `GainNode` works great for crossfading but takes more setup code.

---

## Autoplay Restriction Workaround

Browsers block audio autoplay until the user interacts with the page. The fix:

- Don't try to play music on page load
- Initialize audio on the "Ready" button click (this counts as user interaction)
- Start Tier 1 music at this point (during the faceoff sequence)
- All subsequent audio (tier changes, SFX) works because the context was unlocked

---

## If Lyria Integration Is Rough

Fallbacks in order of preference:

1. **Pre-generated Lyria clips (best)** — Generate them offline, save as .mp3/.wav in `public/sounds/`. This is the recommended approach regardless — it's the most reliable.
2. **Royalty-free game music** — Sites like freesound.org or opengameart.org have fighting game tracks. Less impressive for sponsor judging but sounds fine.
3. **Tone.js procedural audio** — Generate simple beats and hit sounds programmatically with Tone.js. This is actually a cool tech demo in itself, but it won't sound as good as Lyria output.
4. **No music, just SFX** — Strip the music, keep the punch/block/KO sounds. Still adds a ton to the experience.

---

## Exit Criteria

- Music plays during the match and transitions between intensity tiers based on HP
- Sound effects fire on punches, blocks, dodges, clashes, and KO
- Crossfades are smooth (no jarring cuts)
- Mute button works instantly
- Audio starts on user interaction (no autoplay issues)
- If audio completely fails, the game still works perfectly (audio is additive, not required)
