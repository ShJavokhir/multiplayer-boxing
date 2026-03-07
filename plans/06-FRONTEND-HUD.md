# Phase 6 — Frontend HUD & Effects

**Time estimate:** 2–3 hours (but highly parallelizable with Phase 5)
**Depends on:** Phase 3 (video working), Phase 5 (data channel messages defined)
**Who:** Frontend person — this is your time to shine
**Parallelizable:** YES. Build with mock data while Phase 5 is in progress.

---

## Goal

Turn two raw webcam feeds into something that looks like a AAA fighting game. Health bars, combo counters, action indicators, hit effects, screen shake, KO sequence. This is the layer that makes judges lean forward.

---

## Build With Mock Data First

Don't wait for the Agent to be done. Create a `useMockGameState()` hook that cycles through fake GAME_STATE messages on a timer. Simulate punches landing, HP dropping, combos building, and a KO finish. Build the entire HUD against this fake data. When the real Agent data channel messages start flowing, swap the mock hook for the real `useGameState()` hook — the components don't change at all.

This lets the frontend person move at full speed, completely independent of the backend.

---

## HUD Layout

The fight screen is a full-viewport dark canvas. Layer from bottom to top:

```
Layer 0: Dark background (#0a0a0f)
Layer 1: Two video feeds (left/right split)
Layer 2: Semi-transparent gradient overlays on video edges (blend into dark)
Layer 3: HUD elements (health bars, timer, combos, action indicators)
Layer 4: Hit effects (flash, shake, particles — temporary overlays)
Layer 5: KO sequence (full-screen overlay when match ends)
Layer 6: Faceoff poster (full-screen overlay before match — Phase 4)
```

Everything from Layer 3 up is absolutely positioned over the video.

---

## HUD Components

### Health Bars

Two horizontal bars at the top of the screen, one for each player:

- Player 1's bar starts from the left edge, grows right
- Player 2's bar starts from the right edge, grows left
- They mirror each other, meeting in the center (classic Street Fighter layout)
- Color transitions: green (100-60%) → yellow (60-30%) → red (30-0%)
- When damage is taken, animate the bar with a two-layer effect:
  - The actual HP bar drops immediately (hard edge)
  - A "ghost" bar behind it (lighter color) slowly catches up over 500ms (shows "damage taken")
- Player names below each bar in Orbitron font
- Glassmorphism container behind the bars (subtle dark translucent panel)

### Round Timer

Centered at the top between the two health bars:

- Large countdown number (60 → 0)
- Orbitron font, white with subtle glow
- When timer drops below 10, switch to red and add a pulsing animation
- Optional: soft tick sound each second in the last 10

### Action Indicator

Small floating badge near each player's video showing their detected action:

- Shows an icon + text: fist icon for PUNCH, shield icon for BLOCK, wind/dash icon for DODGE, nothing for IDLE
- Appears on action detection, fades out after 500ms
- Color-coded: red for PUNCH, blue for BLOCK, green for DODGE
- Positioned at the bottom edge of each player's video feed
- Use Framer Motion `AnimatePresence` for smooth enter/exit

### Combo Counter

When a player lands 2+ consecutive hits:

- A "COMBO x3" text appears near the center of the screen, angled toward the attacker's side
- Scales up with each consecutive hit (x3 → x4 → x5)
- Text gets bigger and more intense (add glow, shake) as combo increases
- Combo counter fades after 1.5 seconds of no new hits
- At 5+ combo: add screen-wide golden flash and "DEVASTATING!" text

### Damage Numbers

When damage is dealt, show floating damage numbers:

- "-15" floats up from the defender's side and fades out
- Red text for normal damage
- Orange/gold text for combo damage
- White "BLOCKED" text when an attack is blocked
- Green "DODGED" text when an attack is dodged
- "CLASH!" in the center when both punch simultaneously
- Numbers should drift upward and fade out over ~800ms (standard fighting game juice)

---

## Hit Effects (The Juice)

These are what make the game FEEL impactful. Without them, you just have video feeds and text. With them, you have a game.

### Screen Shake

When damage is dealt, shake the entire viewport:

- Use CSS transform on the fight arena container
- Rapid alternation of `translateX` and `translateY` by 3-5px for 200ms
- Intensity scales with damage (combo hits = bigger shake)
- Don't shake the HUD — only the video container. HUD stays stable.

### Hit Flash

When a player takes damage, flash their video feed:

- Brief white or red overlay at 50% opacity for 100ms
- CSS: absolute-positioned div over the video with `pointer-events: none` and animated opacity
- Red flash for normal damage, white flash for combo hits

### Particles (Optional but Impressive)

On hit, emit a small burst of particles from the impact area (center of the screen):

- Use a lightweight canvas overlay or CSS-animated divs
- 10-15 small particles that scatter outward and fade
- Color matches the hit type (red for damage, blue for block)
- Don't overdo it — subtle > flashy here
- `tsparticles` is overkill for this. A custom 20-line canvas particle burst function is enough.

### Low HP Warning

When a player drops below 25% HP:

- Their side of the screen gets a subtle red vignette (darkened edges with red tint)
- Their health bar pulses
- Optional: slight desaturation of their video feed
- This builds tension — both players and spectators can see who's on the ropes

---

## KO Sequence

The grand finale. When the Agent sends `FIGHT_END`:

### Slow Motion Effect (CSS trick)

- Briefly pause the game state updates (stop applying new states for 1.5 seconds)
- Apply a `filter: contrast(1.2) saturate(0.5)` to the video feeds
- Overlay a radial gradient pulse emanating from the center
- This creates a "time freeze" feeling even though video keeps playing

### KO Text

- "K.O.!" slams onto the screen (scale from 3x to 1x in 300ms with a bounce easing)
- Red text with heavy glow and drop shadow
- Orbitron font, massive (150px+)
- Holds for 2 seconds

### Winner Announcement

After KO text fades:

- "WINNER" text with the player's name below it
- Winning player's video feed scales up slightly, losing player's desaturates
- Optional: confetti particles on the winner's side
- Show final HP of both players
- "Play Again" and "New Opponent" buttons appear after 3 seconds

### Timeout Win (less dramatic)

If the timer expired:

- Skip the KO effect
- Show "TIME'S UP!" text
- Then "WINNER: [name] — [remaining HP] HP" 
- Same buttons appear

---

## Custom Components Checklist

Build these as isolated, reusable React components. Each one should be independently testable with mock props.

| Component | Props | Notes |
|---|---|---|
| `HealthBar` | `hp`, `maxHp`, `playerName`, `side` (left/right) | Animated, color transitions, ghost bar |
| `RoundTimer` | `seconds` | Pulsing when low |
| `ActionIndicator` | `action`, `side` | Animated enter/exit |
| `ComboCounter` | `count`, `side` | Scales up, glow intensifies |
| `DamageNumber` | `amount`, `type` (hit/blocked/dodged/clash), `position` | Floats up and fades |
| `ScreenShake` | `intensity`, `active` | Wraps the video container |
| `HitFlash` | `side`, `active` | Overlay on video feed |
| `LowHPWarning` | `side`, `active` | Red vignette overlay |
| `KOScreen` | `winner`, `reason`, `finalHP` | Full sequence animation |
| `FaceoffOverlay` | `image`, `countdown`, `state` | Poster + countdown (Phase 4) |
| `FightHUD` | `gameState` | Orchestrator — composes all above components |

---

## Styling Notes

- **Everything uses absolute positioning over the video.** The HUD is a `position: relative` container with components absolutely placed.
- **Use Tailwind for layout, custom CSS for glow/effects.** Tailwind doesn't have glow utilities — write a few custom classes for `text-shadow` and `box-shadow` with your accent color.
- **Accent color: electric cyan (#00f0ff) or hot red (#ff2d55).** Pick one. Cyan feels more sci-fi, red feels more fighting game. Cyan is the safer hackathon choice.
- **Font stack:** Orbitron for display text (HP, timer, COMBO, KO), Inter for body text (player names, smaller labels).
- **Don't forget `pointer-events: none`** on all overlay effects. You don't want invisible divs blocking clicks.

---

## Performance Considerations

All this layered rendering needs to stay smooth:

- Use CSS transforms and opacity for animations (GPU-accelerated), not top/left/width
- Use `will-change: transform` on the video containers and shake wrapper
- Particle effects should use `requestAnimationFrame`, not `setInterval`
- Test on the actual demo machine. A MacBook Pro handles this fine. A 5-year-old Thinkpad might not.
- If you see jank, cut particles first — they're the most expensive and least essential

---

## Exit Criteria

- HUD renders over video feeds with correct layout
- Health bars animate smoothly when HP changes
- Action indicators appear and disappear on detection
- Combo counter escalates visually
- Damage numbers float and fade
- Screen shake and hit flash fire on damage events
- KO sequence plays through fully when a match ends
- Everything works with mock data (doesn't depend on the Agent being done)
- Swapping from mock to real game state data is a one-line change
