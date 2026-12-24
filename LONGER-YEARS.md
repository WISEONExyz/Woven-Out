# LONGER-YEARS.md: scammers-only doors in every year, and longer years

For the local AI agent working on Woven Out. Read AGENTS.md, CLAUDE.md and UPDATE.md first; their rules still hold. Deadline: 18 Dec 2026, 23:59 PT (19 Dec 08:59 Lagos). Finish and test well before it.

## Goal

AOWISEONE's call:
- every year from 2023 to 2026 gets **two new sections**, each ending in a **SCAMMERS ONLY door** that only a possessed scammer can pass;
- every section has real obstacles before its door, so a year takes noticeably longer than today (par 41–73 s, about 2–3 min for a first-timer);
- the door itself gets louder, so a judge never mistakes it for a wall.

2021 keeps its single door at column 118; it's the introduction.

## Hard rules

- No crypto words in anything a player sees (AGENTS.md, Content rules). `npm run test:submission` and the content tests check this.
- Never publish, deploy or enter the jam. AOWISEONE does that.
- Keys stay in `.env`.
- No new ElevenLabs generation without his yes.
- Commit before each part. If a part fails its tests and you can't fix it quickly, revert that part and move on. A shorter year that works beats a longer one that breaks.
- **Order:** Part A (engine), then Part B (door look), then Part C one year at a time (2023, Feb 2024, 2024 AIR, 2025, 2026), running the tests after each year.
- If time runs short, stop after any finished year.

## How doors work now (don't change this)

All in `src/world.js`, after `door-no-climb.patch`:

- `'V'` in a level map is a scam door: a 12 px wide, 4-tile-tall box standing on the tile below it. The door occupies rows `y-3 … y` when placed at row `y`. Its column goes into `this.doorCols`.
- A wall above a door, `block(x, 0, x, y-4)`, stops jumps. In a door's column:
  - walls are slick: no wall slide or wall jump;
  - a solid tile in row 0 continues above the top of the map.
- Any possessed body passes (`p.possess`: kinds `dm`, `egg`, `tg`). In a nerfed year (lost THE COURT: no dash or possession), every scam door stands open.
- A DM (`'E'`) up to 12 tiles before a door respawns at its post 2.5 s after it's blocked or used.

**Possession budgets** (keep every door reachable inside them, with slack):

| Scammer | Map letter | Possession lasts | Moves | Keep door within |
|---|---|---|---|---|
| Scam DM | `E` | 5 s | flies at 125 px/s | 24 tiles |
| Fake handle (walks in disguise) | `F` | 6 s | walks 118 px/s, jump ×0.82 | 26 tiles |
| Fee dealer | `T` | 6 s | walks 82 px/s, jump ×0.78, fires fees forward | 18 tiles |

Measure from where the player can first possess the scammer to the door.

## Part A: engine (small)

**A1. Every possessable scammer near a door respawns.** In the `World` constructor, the line that sets `e.respawn` only marks `dm`. Extend it to `egg` (`'F'`) and `tg` (`'T'`) within 12 tiles before a door.
- Respawn position: `dm` uses `hx`/`hy`; `egg` uses `home` plus its spawn `y`; `tg` uses its spawn `x`/`y`. Store `sx`/`sy` on creation for egg and tg.
- Keep the 2.5 s delay and the "not while the player is possessed" rule.
- **Why:** otherwise stomping the only fake handle or fee dealer locks the player out for good.

**A2. Reach test knows every scammer.** In `tests/reach.mjs`, `dmNear(x)` only looks for `'E'`. Make it accept `'E'`, `'F'` or `'T'` within 12 columns before the door. Don't change anything else in the solver.

**A3. Test:** in `tests/scamdoor.mjs`, add the same respawn check for a fake handle and a fee dealer: put one next to a door in a test level or in Part C's first section, kill it, and check it's back within 4 s.

## Part B: the door gets louder (small)

All drawing and feel, in `src/world.js` (the vdoor draw code, where `const ok = this.p.possess || this.nerf;` picks the colour) and `src/audio.js`.

**B1. ACCESS DENIED.** When the player, not possessed, bumps a scam door (the box-collision push-back in the player update):
- the door flashes bright red for 0.25 s;
- a float "ACCESS DENIED" in `#ff7a88`;
- a short low buzzer sound, new in `audio.js`: two square-wave notes, about 150 Hz;
- a small knock-back of about 60 px/s away from the door.
- At most once per 0.8 s, so holding against it doesn't spam.

**B2. Neon sign.** Replace the small "SCAMMERS ONLY" text above each door with a neon sign:
- red text with a 1–2 px glow;
- flickers for 0.1 s at random every 2–4 s;
- turns green and says "WELCOME" while the player is possessed within 6 tiles.
- Keep it readable at the handheld size (check at 1280×800 and phone sizes).

**B3. ACCESS GRANTED.** The first time per door that a possessed player passes it (the `scamdoor` flag line):
- a float "ACCESS GRANTED · WELCOME BACK, SCAMMER" in `#7dffb0`;
- a short rising two-note chime;
- the door's light blinks green twice.

**B4. Psst.** A possessable scammer within 12 tiles before a door shows a small bubble "psst… want in?" once, when the player first comes within 5 tiles of it. Use the same speech-bubble style the game already uses for NPC lines. Not in Time Attack.

**Test** (add to `tests/scamdoor.mjs`):
- bumping shows "ACCESS DENIED" once per 0.8 s;
- passing possessed shows "ACCESS GRANTED" once;
- no page errors;
- `npm run test:perf` still holds 60 fps.

## Part C: two new sections per year

### Layout rules for every section

- Build with the `Builder` in `src/levels.js`: `ground(x0, x1, h=3)`, `plat(x, y, w, c='=')`, `coins`, `arc`, `put`, `block`.
- The map is 17 rows (0–16). Ground is rows 14–16; things standing on the ground go in row 13.
- **Insert, don't overlap.** Pick a spot between existing checkpoints, where the ground is flat for a few tiles, and shift everything after it right by the section's width. Shifting means every `put`/`ground`/`block` with x ≥ the insert point, the end stall `D`, the year's `W` vault, `Y` artworks, and anything stored as a column elsewhere (the `I` impersonator trigger, boss arena columns, tests that use fixed columns). Search the tests for each year's columns before shifting.
  - Prefer putting new sections in the first two thirds of a year.
  - Never put one inside THE MARKET's arena in 2025 (it's found from its own markers; leave its columns alone).
- **Start each section with a checkpoint** `'C'` on flat ground, so a failed attempt doesn't send the player back too far.
- **Signs:** a `'!'` adds a sign, and signs take their text from the year's `signs` array **in column order** (left to right, top to bottom within a column). Insert each new sign's text at the right index, or every later sign will show the wrong text. Each new section gets exactly one sign, before its door. Use the touch variant if the year's signs have one (see `touchText`).
- **The door:**
  - wall: `block(dx, 0, dx, dy - 4)`;
  - door: `put(dx, dy, 'V')`;
  - below the door: ground, or solid blocks if the door stands on a ledge.
  - The wall must leave no gap: check rows 0 to dy-4 are all `#` in that column.
- **Coins** lead the eye along the intended path (a few `o` along the flight line or walk line). Don't add `Y` artworks or `W` vaults; the year counts are fixed.
- **Par:** raise each year's `par` by 12–16 s per section. Use a real test run: play the new section well, note the time, add a small margin.
- **All new text** is short, in AOWISEONE's voice, and has no crypto words.

The sketches below are starting points with offsets from `X`, the section's first column. Tune distances with the tests; don't fight the engine.

### 2023 · Fixxies Season (scammer: DM)

**2023-A "Inbox canyon"** (about 30 columns). A gap too wide to jump, even with a double jump and a dash. Fly the DM across and straight through the door.
```js
b.ground(X, X + 5).put(X + 1, 13, 'C').put(X + 3, 13, '!').put(X + 5, 10, 'E');
// canyon: no ground from X+6 to X+20 (15 tiles)
b.coins(X + 8, 10, 3).coins(X + 13, 10, 3);
b.ground(X + 21, X + 29).block(X + 23, 0, X + 23, 9).put(X + 23, 13, 'V').coins(X + 25, 13, 3);
```
Sign: "Too far to jump. Take over the DM, fly it across, straight through the door."

Check: a double jump plus dash can't cross 15 tiles. If it can, widen the canyon, keeping the door within 24 tiles of the DM.

**2023-B "The inbox upstairs"** (about 24 columns). The only gap in a wall to the sky is a door high up. Climb platforms to the DM, then fly in.
```js
b.ground(X, X + 23).put(X + 1, 13, 'C').put(X + 2, 13, '!');
b.plat(X + 4, 10, 3).plat(X + 7, 7, 3).put(X + 9, 5, 'E');
b.block(X + 13, 5, X + 13, 13);            // the wall below the door
b.put(X + 13, 4, 'V');                     // the door: rows 1–4
b.block(X + 13, 0, X + 13, 0);             // row 0 solid, so the wall continues above the screen
b.coins(X + 16, 12, 3);
```
Sign: "The way out is up there. Only a scammer's account gets in."

Check: the player can't reach rows 1–4 at the wall and pass without possession (the door blocks), and can't wall-jump the wall (slick).

### Feb 2024 · The Setup (scammer: DM)

**Feb2024-A "Two doors, one login"** (about 28 columns). Two doors with spikes between them. One possession must carry you through both, so don't log out in between.
```js
b.ground(X, X + 27).put(X + 1, 13, 'C').put(X + 2, 13, '!').put(X + 5, 10, 'E');
b.block(X + 8, 0, X + 8, 9).put(X + 8, 13, 'V');
for (let x = X + 9; x <= X + 16; x++) b.put(x, 13, '^');   // spikes on the floor between the doors
b.coins(X + 10, 10, 6);
b.block(X + 17, 0, X + 17, 9).put(X + 17, 13, 'V');
b.coins(X + 20, 13, 3);
```
Sign: "Two doors. One login. Don't log out in between."

Check: from the DM to door 2 is within 24 tiles. If possession runs out over the spikes, the player is hurt and the DM respawns.

**Feb2024-B "The setup"** (about 30 columns). A rewind trap first, then a door.
- A coin trail leads onto a one-way platform `=` over a pit that ends at a spike wall. The obvious move fails, and the sign before it says "Fell for it? Hold R." Use the existing rewind sign wording style.
- Then moving platforms `M` over a pit carry the player to a ledge with a DM, and a door at the end, built like 2023-A but smaller.
- Keep the pit escapable with rewind, and also with a normal jump back if the player stops early, so it can never trap anyone.

### 2024 · Thin AIR (scammers: DM, fake handle)

**AIR-A "Air drop"** (about 28 columns). Balloons `b` rise over a pit to a high ledge with a DM. The door is high in a wall to the sky, as in 2023-B.
- Balloons first, so it plays differently from 2023.
- Sign: "Ride up. Log in. Fly through."

**AIR-B "Verified only"** (about 30 columns). The first fake-handle door. A low corridor (ceiling at row 11, so you can't jump) with a fake handle `F` walking in it. Dash into it, walk through the door in disguise.
```js
b.ground(X, X + 29).put(X + 1, 13, 'C').put(X + 2, 13, '!');
b.block(X + 6, 0, X + 24, 11);            // a ceiling down to row 11: the corridor is rows 12–13
b.put(X + 10, 13, 'F');                    // the fake handle patrols the corridor
b.put(X + 20, 13, 'V');                    // the door: rows 10–13 overlap the ceiling, so cut the ceiling there:
b.block(X + 20, 10, X + 20, 11, ' ');      // ...the door box blocks; the column above (rows 0–9) stays solid as its wall
b.coins(X + 26, 13, 3);
```
Sign: "VERIFIED ONLY. Wear a fake handle to get in. Dash into one."

Check:
- the corridor's height lets the player stand (PH 21 px fits 2 tiles) and dash;
- the fake handle turns around at the corridor ends (its patrol uses `home`);
- the door is within 26 tiles of where the handle can be possessed.

### 2025 · Tolls & Platforms (scammers: fee dealer, DM)

**2025-A "Dealer's entrance"** (about 26 columns). A fee dealer `T` on a short ledge. Possess it and walk (slowly) through the door, firing fees forward that knock out two fake handles in the corridor for score.
- Fellow scammers don't hurt you while you're possessed, so the fees are for fun and score, not required.
- Door within 18 tiles of the dealer.
- Sign: "Their fees, your gun. Take over the dealer."

**2025-B "Platform run"** (about 32 columns). No possession until the end: moving platforms `M` and pumps `P` over a long pit, with a fee dealer on one platform throwing fees at you (it already does, `updTg`). Then a DM door at the end, as in 2023-A but short.
- This is the "more obstacles" section: it should take 20–30 s on a first try.
- Sign: "Tolls on every platform. Keep moving."

**Keep both 2025 sections before THE MARKET's arena** and don't move the arena's columns.

### 2026 · Learning & Unlearning (scammers: DM, fee dealer)

**2026-A "The long login"** (about 30 columns). A tight flight: a tunnel two tiles high, with spikes on its floor and ceiling (`^` in the row under the ceiling), winding up and down once, about 20 tiles long, ending at a door.
- It must be possible inside the DM's 5 s at 125 px/s, with about 1 s to spare: test it with real keys.
- Coins mark the flight line.
- Sign: "One login. No mistakes. (Rewind if you make one.)"

**2026-B "Final exam"** (about 34 columns). Everything once, just before the end stall:
1. a fake gift that drops you in a spike pit: rewind it;
2. a platform hop over a fee dealer's fire;
3. a door that only the DM above it can open;
4. ten tiles later, a second door with a fee dealer next to it.

Every scammer here respawns (Part A). Sign: "Everything you learned. Use it."

## Testing (after each year, and at the end)

1. `npm run build`.
2. `node tests/reach.mjs` and `node tests/reach.mjs --nodash`. Every year must be finishable both ways (with no dash, the game opens the doors).
3. Extend `tests/scamdoor.mjs` with one block per new door. For each:
   - walking into it stops you;
   - the climb attempts from the existing test (jumps, double jump, dash up, wall-jump cycles) don't get past;
   - possessing the section's scammer and moving through passes;
   - the scammer respawns after it's killed.
   Use a small table of `{ year, doorCol, scammerCol, kind }`, so adding a door is one line.
4. `npm run test:flow`, `test:judge`, `test:mechanics`, `test:academy`, `test:market`, `test:modes`, `test:mobile`, `test:perf`. Then `node tests/run-all.mjs` at the end: every file must say "all checks passed".
5. Play each changed year once by hand, from its start. Note the time and set `par` from it.
6. Check that every sign shows its own text (a shifted sign array is the most likely mistake).

## When you're done

- Tell AOWISEONE:
  - which sections went in;
  - each year's new par;
  - anything skipped, and why.
- Don't touch `src/creator-ghosts.json`. He hasn't recorded his creator runs yet and will record them on the final levels.
- `SUBMISSION.md` already says "fly a scam DM through doors only scammers can open", so it needs no change. If the time-per-year claim changed anywhere, update it.
- Commit. Don't publish.
