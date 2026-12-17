# FIXES.md: polish pass before the jam (16 Dec 2026)

From a fresh-save review of the build in `out-of-the-trenches_1.zip` (commit `d40ebd7`). The game no longer reads as a demo. These are the last spots that still look unfinished, ordered by how many judges will see them.

**Rules for this pass** (from CLAUDE.md / AGENTS.md):
- No new features. Each fix is visual or text-only and stays small.
- Run `npm test` before and after. Every suite must stay green, and `npm run test:perf` must stay inside budget.
- No crypto vocabulary in any new text (AGENTS.md, Content rules). `npm run test:submission` covers the page; check in-game strings by eye.
- Republish the private preview when done. **Public publish and the jam entry still need AOWISEONE's yes.**

---

## 1. THE MARKET: fill the empty bottom half of the arena (most visible)

**Problem:** in phases 1 and 2 the chart floor sits mid-screen, and everything between the floor and the pit (`fy` → `pitY`) is a flat dark block (`#0d1530`) with faint vertical lines. It reads as an unfinished room, right in the game's signature fight. See `tests/shots/market-1.png` and `market-2.png`.

**Where:** `src/marketboss.js`, `draw()`, the "the chart floor" loop (the `R(b.x, y, b.w, this.pitY - y, '#0d1530')` block).

**Fix:** make the space under the floor look like the inside of a chart or market, drawn once per frame with cheap rects only:
- **Price grid:** 2–3 horizontal lines across the floor blocks (`#1c2b5a`, 1 px), plus the existing vertical lines, so it looks like chart paper.
- **Ticker lights:** a row of tiny squares (2×2) that blink green/red at a slow pseudo-random rate (`(t * 3 + i * 7) % 5 < 1`), like an order book.
- **Crowd silhouettes** along the bottom of the pit area: 8–12 dark heads-and-shoulders shapes (`#0a0f22`). They foreshadow the fans who show up in phase 4.
- **Pit glow:** a faint red band at the very bottom (`rgba(255,47,69,0.15)`, 3–4 px) from phase 1 on, so the drop in phase 3 feels set up.

**Keep:** the floor's top edge colours (`#5b8cff` closed, `#ff5a6a` open) and the sink animation exactly as they are.

**Done when:** `market-1.png` and `market-2.png` show no large empty dark area, `npm run test:market` passes, and perf is unchanged (draw cost under 0.1 ms; no new canvases or images).

## 2. THE MARKET: one message at a time when the fight starts

**Problem:** when the arena opens, five things talk at once: the "ACT 5" act card, the toast "THE MARKET is open. Stomp the mics…", the big phase banner, the star's speech line ("SIGNED MERCH FOR MY REAL FANS!"), and the bottom label with the health pips.

**Where:**
- `src/marketboss.js`, `update()`, the `if (!this.active)` block: it sets `this.banner` and calls `w.ui.toast(...)`.
- `src/main.js`, `actCard()`, which shows the act card for 2.4 s.

**Fix:**
- **Drop the toast.** Put its instruction ("Stomp the mics on the green candles") in the banner as a second line, or have the star say it as his first line.
- **Order:** the banner waits until the act card is gone. If `#actCard` has class `on`, delay the banner by the time it has left, at most 2.4 s.
- **Speech:** the star's first line waits until the banner has faded (`banner.t <= 0`).
- **Stays as is:** the bottom label and pips; they're a quiet HUD.

**Done when:** a screenshot 1 s after entering the arena shows at most two text elements (the banner plus the bottom label), and `npm run test:market` passes. That test looks for the toast text, so update it if needed.

## 3. Title menu cut off at 1280×800

**Problem:** on a 1280×800 desktop window the title menu doesn't fit the handheld screen. GALLERY is half visible and the rest needs scrolling. Every judge sees this screen first. See `tests/shots/f0-title.png` from a fresh-save run.

**Where:** `index.html` CSS: `.col { gap: 10px; width: 280px; }` and the `#title` rules. There's already a two-column grid for `body.shell-short #title .col`.

**Fix (pick one):**
- **Preferred:** use the two-column grid whenever the menu window is short, via a container query: `@container (max-height: 560px) { #title .col { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; width: min(420px, 90cqw); } }`. Keep PLAY on its own full-width row (`grid-column: 1 / -1`).
- **Or** tighten the spacing in that query (`gap: 6px`, button padding 8 px, a slightly smaller logo) until every button fits.

**Done when:** at 1280×800, 1366×768 and 1920×1080 every title button is fully visible without scrolling, `npm run test:judge` and `npm run test:mobile` pass, and phones still look right (portrait and landscape screenshots).

## 4. Time Attack: the "2021" card covers an NPC's speech bubble

**Problem:** starting a Time Attack run, the act card lands on top of the Church guy's speech bubble, which gets cut off at "Church guy: See this ap…". See `tests/shots/91-time-attack.png`.

**Where:** `src/main.js`, `actCard()`. NPC speech bubbles are drawn by the world while the card is on.

**Fix:** while the act card is showing (`world.freeze > 0`, or `#actCard.on`), don't start NPC speech bubbles. Queue them and start them when the card leaves. Simplest version: skip the world's speech-bubble text while `world.freeze > 0`, so a bubble starts its timer after the freeze.

**Done when:** `91-time-attack.png` shows the card with no bubble behind it, and the bubble appears in full after the card leaves. `npm run test:modes` passes.

## 5. 1v1 Hoops intro text is too small

**Problem:** on the Hoops intro, the lines under the title are hard to read inside the handheld: "vs THE ROOKIE: Fresh off the bench…", "First to 3. Win to climb…", and especially the controls line. See `tests/shots/92-hoops.png`.

**Where:** `src/court.js`, `draw()`, the `if (this.phase === 'intro')` block. Sizes: title 11, lines 4.6, controls 3.8, countdown 6 (these are world-pixel units × scale).

**Fix:**
- Raise the lines to **6**, the controls line to **5**, and the countdown to **9**.
- Grow the dark panel to fit: the `fillRect(ox, sy(62), W * scale, 78 * scale)` height, about 92, and push the y positions down to match.
- If the controls line gets too wide for 240-px-wide views, split it into two lines.
- Same size bump for the `end` panel lines (4.4 → 6). The story COURT uses the same code, so both get it.

**Done when:** the text is readable on `92-hoops.png`, and on a phone-portrait screenshot, and `npm run test:court` and `npm run test:modes` pass.

## 6. THE MARKET phase 2: the invisible boss must be findable without lighting

**Problem:** in phase 2 you hit the boss by finding its shadow. With radiance-cascade lighting on, the shadow reads well. With lighting off (Auto switches it off on slow or software-graphics machines, which could include some judges' laptops), the only cues are a 3-px dark smear and very faint shimmer streaks (alpha 0.22, at a fixed `y = 104`). See `tests/shots/market-2.png`.

**Where:** `src/marketboss.js`, `drawShadow()`.

**Fix (canvas only, so it works with lighting on or off):**
- **Shimmer:** draw it from the floor up to about 40 px above the shadow, following the shadow, not at the fixed `y = 104`. Raise alpha to about 0.45 and make the streaks 2 px wide.
- **Dust:** every ~0.3 s, kick up 2–3 small dust particles at the shadow's feet (`w.parts.push`, same style as other dust).
- **Shadow:** make it a little darker and wider (alpha 0.6, 36 px), with a soft second layer.
- **Optional:** when the player is within 40 px, a faint outline of the star's sunglasses flickers in for 1 frame in 10, as a hint.

**Done when:** on a lighting-off screenshot (Settings → Lighting: Off) of phase 2, the shadow's position is obvious at a glance. `npm run test:market` and `npm run test:lighting` pass, and perf is unchanged.

## 7. Tests: the summary hides failures from an earlier browser session

**Problem:** a test that runs two `start()` blocks (`finish({ keep: true })`, then a second `start()`, as `tests/lighting.mjs` does) prints **"0 check(s) failed"** even when a check in the first block failed. `process.exitCode` is set, but `failed` is per block and resets. Anyone reading the output thinks the suite is clean.

**Where:** `tests/lib.mjs`: `let failed = 0;` inside `start()`, and the summary line in `finish()`.

**Fix:** move the failure count to module level (`let totalFailed = 0;` outside `start()`, incremented in `check`). The summary prints `totalFailed`, and `process.exitCode = 1` whenever `totalFailed > 0`. Also make `tests/run-all.mjs` report a suite as failed by its exit code, not by the summary text.

**Related:** `tests/lighting.mjs`, "Settings explains why Auto is off", fails on a software renderer (SwiftShader, CI, headless Linux). There the game, correctly, says "Auto: off (software graphics)." instead of "ran slow". Make the check accept either message: `/ran slow|software graphics/`.

**Done when:** deliberately breaking a check in the first block of `lighting.mjs` makes the summary say "1 check(s) failed" and the exit code 1. Then restore it. `npm test` passes on both your machine and a software renderer.

## 8. (Optional, 15 min) Story cards: show the button, not the words

**Problem:** story cards end with small grey text, "Space, click or tap to continue". It works, but it reads like a prototype next to the handheld's own buttons.

**Where:** `index.html`, `<div class="hint">Space, click or tap to continue</div>` (in `#story`).

**Fix:** replace it with a small round **A** badge styled like the shell's A button (charred orange, `--char`) plus "continue", blinking gently like PRESS START. On a keyboard device, keep "Space" in small text next to it.

**Done when:** the story card shows the A badge, and `npm run test:flow` and `npm run test:judge` pass.

---

## After the fixes

1. `npm test`, the full suite, green.
2. Fresh-save look at 1280×800: title → Play → story card → 2021 → Modes → Time Attack → Hoops → Chapters → 2025 THE MARKET (lighting On and Off).
3. Rebuild the clip stills if the boss arena changed (`clip-out/`, SUBMISSION.md).
4. Republish the **private preview** and update its release id in AGENTS.md.
5. Then ask AOWISEONE for the **yes** on the public publish and the jam entry, and for the ElevenLabs account email for the sponsor form.
