# UPDATE.md: make the mechanics speak loudly (jam build, before 18 Dec 23:59 PT)

For the local AI agent working on Woven Out. Read AGENTS.md and CLAUDE.md first; their rules still hold.

## Why

Judges play each entry for a few minutes. Woven Out's mechanics (possession, rewind, the fake you) already carry the game, but they happen quietly: a small purple burst, small text, a blue tint. In a fast first play they blur into ordinary platforming, and the game reads as "a Mario-like with a story". These five changes make the first five minutes feel different. **All are presentation, not new levels.**

## Before you start

1. Both patches must be applied, in this order: `market-and-fake-you.patch`, then `first-minute-hook.patch`. Check with `git log` / `git diff`: `src/sprites.js` should export `drawGlitch`, and 2021 (`src/levels.js`, L1) should have the SCAMMERS ONLY door at column 118.
2. Commit before each task, so any one can be undone with `git reset --hard`.
3. Hard rules (unchanged):
   - No crypto words in anything a player sees (AGENTS.md, Content rules). `npm run test:submission` and the content tests check this.
   - Real people stay unnamed archetypes.
   - Never publish, deploy or enter the jam. AOWISEONE does that himself after he says yes.
   - Keys stay in `.env`. Never print or commit them.
   - No new ElevenLabs generation unless AOWISEONE says so: it spends his credits. Reuse existing voice lines from `public/media/voice/manifest.json`.
4. Do the tasks in the order below. Each one is independent; if time runs out, stop after any task and the game still works.

## Task 1: the first takeover is an event

**Goal:** the first time a player possesses anything in a run, it feels like a cutscene beat, not a power-up.

**Where:** `possessStart(e)` in `src/world.js` (it already sets `hitstop = 0.08`, `shake = 0.15`, a purple burst and a float "ACCOUNT TAKEN OVER · …").

**Do:**
- Track "first time" per run on the world: `this.firstPossess` (false at level start; carry it across levels in the same session via the save or a session flag, so it fires once per play session, not once per level).
- On the first takeover only:
  - About 0.5 s of slow motion: scale `dt` by 0.25 for 0.5 s of real time. Add a `this.slowmo` timer next to `hitstop` in `update()`. It must not affect the rewind recorder's timing, so record at the real rate.
  - A full-width stamp across the middle of the view: "ACCOUNT TAKEN OVER" in the `big()` style used for "⟲ REWINDING" (draw code near line 1517), purple `#d9a0ff`, held 1.2 s with a quick scale-in.
  - A sound sting: there is `sfx.possess()`. Add a heavier variant in `src/audio.js` (a low hit plus a rising glitch), or play `sfx.possess()` twice, pitched.
  - One existing voice line through `this.ui.say('me', …)`. Pick a fitting `me` line already in the manifest; don't generate a new one.
- Later takeovers stay exactly as they are now.

**Test:** add checks to `tests/mechanics.mjs` (or a new `tests/loud.mjs`, added to `tests/run-all.mjs` and `package.json`):
- the first possession sets the stamp and slow motion;
- the second possession in the same session doesn't;
- possession still ends after its time, and the scam door in 2021 still opens (`npm run test:scamdoor`).

**Cost:** small.

## Task 2: the first rewind is an event

**Goal:** same treatment for rewind.

**Where:** `src/world.js` line ~219, `if (!this.reverting) { this.reverting = true; sfx.revertStart(); … }`. The "⟲ REWINDING" text is drawn near line 1522.

**Do:**
- On the first rewind of the session (`this.firstRewind`):
  - Stronger VHS look for 1 s: horizontal scanlines plus a 2–3 px red/blue split over the view. Draw it in the HUD pass, cheaply, as a few `fillRect` lines; no extra canvas.
  - A full-width stamp "REWIND" in `#9fd8ff`.
  - When the rewind ends (line ~234, `sfx.revertEnd()`), play one existing `me` voice line that fits "not this time".
- Later rewinds keep today's look.
- Must not change rewind cost, the recorder or THE MARKET's rewind rules (`npm run test:market` must still pass).

**Test:**
- the first rewind shows the stamp, later ones don't;
- `npm run test:market` and `npm run test:mechanics` still pass.

**Cost:** small.

## Task 3: the fake you is watching in 2021

**Goal:** plant the villain in the first minute. It pays off at THE COURT.

**Where:**
- the glitch effect: `drawGlitch(g, im, x, y, t, alpha)` in `src/sprites.js`;
- the sprite: `S.fake_stand.r` / `.l`;
- the background is drawn from `this.sky` (`src/world.js` ~line 1073); draw world-space props after the far layers and before the tiles.

**Do:**
- In 2021 only (level id of L1): place a silhouette of the fake you on a rooftop in the background, roughly 20–30 tiles after the start, where the camera shows it in the first 20–30 seconds.
  - Draw it with `drawGlitch` at about 0.5 alpha, darker (multiply-like: draw, then a translucent dark rect over it, or pre-bake a dark copy).
- When the player comes within about 8 tiles, it does a hard glitch for 0.3 s and vanishes for the rest of the level, with a short glitch sound (`sfx` has static/glitch sounds in `src/audio.js`; reuse one).
- No text, no voice. It should feel like "did I just see that?"
- Not in Time Attack or the Daily Challenge: check the world's mode flags (`this.ta`, `this.daily` or equivalent) and skip it there.

**Test:**
- it's drawn in story 2021, gone after the player passes, absent in other years and modes;
- 60 fps budget unchanged (`npm run test:perf`).

**Cost:** small.

## Task 4: scammers notice you

**Goal:** possession is a story beat. The other scammers are fooled, then confused.

**Where:** `updDm`, `updTg`, `updEgg` in `src/world.js` (they already skip attacking when `p.possess`); `possessEnd(blown)` (~line 727).

**Do:**
- While the player is possessed, each scammer within about 10 tiles shows a small "?" bubble above its head. Draw a 6×8 px pixel "?" in white with a dark outline, bobbing slowly. They already don't attack; keep that.
- On `possessEnd(false)` (a normal log-out), the scammer nearest the player (within 10 tiles) gets a float: "wait… that wasn't me".
  - Use `this.float()` in `#ffd0e0`, once per log-out.
  - On `possessEnd(true)` (disguise blown), keep today's "DISGUISE BLOWN" only.
- All new text goes through the content rules: no crypto words.

**Test:**
- "?" bubbles appear on nearby scammers only while possessed;
- the log-out line appears once.

**Cost:** small.

## Task 5: the fake you steals your name in the HUD

**Goal:** a creepy two-second moment that sells "they can borrow your name".

**Where:** the HUD lives in `index.html` / `src/main.js` (vibes, coins, score, time) and the level title bar ("2021 · THE ₦2,000 PRIZE"). The player's name appears in the HUD title area or the results card; add a small name tag if none exists.

**Do:**
- Once per story year from 2023 on, at a random moment in the middle of the level:
  - the player name label in the HUD glitches to "FAKE_WISEONE" for about 1.5 s, using a CSS glitch class (text-shadow red/blue split plus a 2-frame jitter);
  - then it snaps back, with one short static sound.
- Never during a boss fight or THE COURT, and never in Time Attack or the Daily Challenge.
- Respect `prefers-reduced-motion`: no jitter, just the text swap and back.

**Test:**
- the label changes and restores;
- it's skipped in Time Attack;
- no layout shift in the handheld HUD at 1280×800 and on phone sizes (`npm run test:mobile`, `npm run test:sega`).

**Cost:** small.

## When you're done

1. `npm run build`, then `node tests/run-all.mjs`. Every file must print "all checks passed". Fix anything red before stopping.
2. Play 2021 by hand from a fresh save:
   - the rooftop fake you;
   - the first takeover at the SCAMMERS ONLY door: slow motion, stamp, voice;
   - the "?" bubbles;
   - the "wait… that wasn't me" on log-out;
   - the first rewind: stamp, VHS look, voice.
3. Update `SUBMISSION.md` only if a change affects the page text (it shouldn't).
4. Commit with a clear message. Don't publish. Tell AOWISEONE what changed and anything you skipped.

## After the jam (not now)

These came up too and are bigger, so they wait:
- you're drawn as the scammer with your cap and "LOGGED IN AS";
- your own scam DMs as a weapon;
- possession-only purple coins;
- a rewind ghost trail;
- coins saved by rewinding;
- a troll gift that needs rewind;
- the fake you copying your last 3 seconds;
- THE MARKET's wrestling-style entrance;
- fans chanting louder in the last phase;
- a move card per year;
- a move-of-the-year bonus;
- an ending montage of your own best moments.
