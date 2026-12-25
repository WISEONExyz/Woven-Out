# Woven Out — guide for coding agents

A pixel-art comedy platformer based on AOWISEONE's real online journey, 2021 → 2026 (crypto is the background; the game itself uses no crypto words, see Content rules). Six chapters, one per year. Each opens with a story card in his voice, plays as a short platformer level built around that year's events, and ends at a market stall showing what that year's artwork drop actually sold for. The last chapter ends with his closing message. It's built for OpenGame (opengame.io), Game Jam #1, Platformer track. **Live and public** at https://opengame.io/g/ugwzvfaap4 (1.7, release `18962998-b68a-4fff-9a89-2d5c2c98704b`, 25 Dec 2026, built from `87708d7`: faster start on phones; 1.6 was `2afc7bc0`, built from `ae282d3`, the first to open on phones; 1.5 was `f84b6b10`, built from `38830f9`: the rebuilt years, redrawn characters, readable dialogue and goals; 1.4 was `44bf28d6`, the first part of the new look; 1.3 was `8ba9c215`, the Game Jam #1 entry). **Every deploy can go straight to players**: see "Status and what's left" below.

**Priorities:** smooth 60 fps on any laptop or phone, tight jump feel, and staying true to the story. It's plain JavaScript with a Canvas 2D renderer and no engine. Out of the box there are no image or audio files: all art is pixel strings baked at boot, and all sound is synthesised. Optional generated media (ElevenLabs voice/music/sfx, fal art) loads from `public/media/manifest.json` when it exists; see MEDIA.md.

## Quick start

```bash
npm install
npx playwright install chromium      # once, for the browser tests (or set CHROME_PATH)
npm run dev                          # http://localhost:5173
npm test                             # build + reachability + full flow + perf
```

| Command | What it does |
| --- | --- |
| `npm run build` | Production build to `dist/` (what OpenGame uploads) |
| `npm run test:reach` | **Run after every level edit.** Simulates the real jump physics from every surface and proves the start → drop stall path exists in all 6 levels, and that every lost NFT is reachable (or listed in `NFT_NEEDS` as needing a wall jump / possession). A SCAMMERS ONLY door counts as open when a scam DM (`E`) or fake handle (`F`) sits up to 24 columns before it, or a fee dealer (`T`) up to 18 (possess it and go through), and with `--nodash` (the game opens them then). Flying a possessed DM is modelled too: from within 5 tiles of an `E`, every free 2-tall spot up to 30 tiles of path away is reached (doors open, candles at the feet hurt). `j` planks count only with `--nodash`, `v` candles only without. Runs in Node, no browser. |
| `npm run test:import` | Node: the recording list numbers every voiced line once (boot chant, then story cards), import maps numbered recordings and slot-named pictures into `public/media` (temp folder), warns on .opus, empty takes, unknown numbers, stale lines, unknown slots; `--detail` |
| `npm run test:finale` | Browser: the real airdrop (claim and walk past), the 2021-you finale (scammed and retry, waits, talks, stall appears) |
| `npm run test:dragon` | Browser: EMBER unlock, 2023 cameo, flapping, fire breath, no records saved, Academy on foot |
| `npm run test:kente` | Browser: weaving, vault deny/open, cloth on the drop screen, Seal scan (messages, real airdrop, fake planks), no rewinds in 2026, learning scammers, daily twist + records, stitched cloth decrypt, 2027 and its hidden path |
| `npm run test:media` | Browser with stand-in media: manifest, credits, title/story art, narrated cards, per-chapter loops, sfx override, reverse-on-revert, bear/bull/possession/death music effects, boss loop + voice, Wallet artwork, THE MARKET voice + boss-loop fallback, the Hoops announcer |
| `npm run test:academy` | Browser: plays Trenches Academy with real keys (all 11 lessons, every door, the chimney, possession, flying as a DM, trader fees, graduation), then NFTs, badges, the Wallet, outfits, Bear Market, and the possession-only story NFTs |
| `npm run test:mechanics` | Browser: drives every move and experimental mechanic with real keys: dash, pound vs FUD, revert (including undoing a death), wall jump, Impersonator, bull/bear, block time, ghost save |
| `npm run test:edge` | Browser: the locked arenas under stress: THE COURT won mid-fight in THE SPACE and the finale (back inside, music back), rewind right after THE MARKET locks, pause/resume mid-fight, a court loss restarts 2025 cleanly |
| `node tests/soak.mjs [secs] [seed]` | Not in `npm test` (long, random). A bot plays every year, the Academy, 2027 and 1v1 Hoops with real keys while an in-page monitor flags impossible states: NaN positions, stuck in a wall, out of the level, outside a locked arena, particles over the cap, a ball no one can reach. Run after big changes |
| `npm run test:submission` | Node: the draft jam page in `SUBMISSION.md`: title, tagline, description within OpenGame's 40-1000 characters, ElevenLabs evidence within 2000, no crypto words, Platformer track |
| `npm run clip` | Not a test (after `npm run build`). Records the 30-second jam clip from the real build with real keys on the real GPU (`tools/clip.mjs`: CDP screencast, set-up off camera, frame-exact presses via `onFrame()`, each scene checked) and encodes it with Playwright's ffmpeg to `clip-out/woven-out-clip.webm` plus stills. `FFMPEG=` picks another ffmpeg |
| `npm run test:mobile` | iPhone 13 portrait + landscape emulation: the handheld shell shows, no control covers the screen or another control, the pause menu sits inside the handheld, level view ≥ 240 px wide, holding ▶ moves, signs name the touch buttons |
| `npm run test:startup` | Browser as a phone, game code held back 4 s: the page finishes loading without it, and no startup step holds the page for most of the time |
| `npm run test:court` | Browser: THE COURT (basketball gulag): entering on a lost life, bot play, win respawn, loss restarts the year without dash |
| `npm run test:scamdoor` | Browser: 2021's SCAMMERS ONLY door with real keys: the door and the wall stop WiseOne (a double jump can't clear it), a blocked DM comes back at its post, dashing into the DM possesses it, the DM flies through the door; with no dash (lost THE COURT) the door stands open. Then a table `DOORS` (one line per LONGER-YEARS door: year, door and scammer columns, how to go through) checks for each: walking in is refused with one ACCESS DENIED per 0.8 s, jumps and dash-ups don't get past, its scammer comes back after it is blocked, and possessed you pass with one ACCESS GRANTED per door; 2026's tunnel is flown with real keys, vulnerable, with ≥ 0.6 s of the DM's 5 s left |
| `npm run test:loud` | Browser: UPDATE.md's loud first moments: the first takeover of a session (stamp, slow motion, voice line, time back to normal, possession still ends), later takeovers unchanged in the same and another year, a reload starts a new session; the first rewind (stamp, VHS, voice, cost) and plain later ones; the 2021 rooftop fake you (glitches away, absent in other years, Daily, Time Attack); the "?" bubbles near/far and the log-out line; the stolen name (mid-year, no layout shift, restored, once, not in 2021 or Time Attack) |
| `npm run test:market` | Browser: THE MARKET (2025 final boss): all four phases with real keys (dash through the shadow, hold R in the sell-off, the failed second rewind), no death in the pit, the fans' staircase, the stall, no banned words |
| `npm run test:modes` | Browser: the Modes menu; Time Attack (no story, clock waits for the first move, ghost + live split, speedrun board, restart and quit stay in the mode); Daily Challenge from Modes; 1v1 Hoops (ladder, streak on the LCD, `hoops_streak` board, Run it back, Escape); Story unchanged |
| `npm run test:scenes` | Browser: 2021's hours, the prize, the bell, riding and jumping off buses, the chase (catches, falls back, gives up), old times dropped once |
| `npm run test:years` | Browser: 2023-2026's own moments (band, canvases, lantern, first sale, searchlights and cover, replies, colour, speakers, AIR vanishing, chat, the Seal ending the chase and the lights) |
| `npm run test:talk` | Node: the dialogue queue (`queue.mjs`) and the 10-tile spacing of signs and characters (`spacing.mjs`, with its listed exceptions); browser (`talk.mjs`): lines finish after you run on, stale ones drop, the goals card and the pause list, arenas clear the queue |
| `npm run test:scenery` | Browser: the woven logo, no level toasts over the title, a different painted world per year, a restart reuses its painting, every chapter card gets its still |
| `npm run test:lighting` | Browser on the real GPU (`start({ gpu: true })`: headless Chrome with D3D11/ANGLE): every year lit and under 4 ms, a screenshot per year (`tests/shots/95-light-*.png`), THE MARKET lit, the slow-frame guard, Settings persistence across a reload; then SwiftShader: Auto stays off. Machines with only software WebGL skip the per-year GPU part |
| `npm run test:judge` | Browser, fresh save: everything open, Play → 2021 story, the Academy hint, attract mode and waking it without a click, the Academy button; first paint (script held back): only the full-window loading screen shows until `resize()` adds `body.laid`, so nothing flashes in the top-left |
| `node tests/sega.mjs` | Browser: boot logo, PRESS START, START/SELECT, year title card + freeze, stomp combo, coin scatter, LCD, score tally, initials + high scores, CRT toggle, menus inside the screen |
| `npm run test:flow` | Browser: title → each story card → play → drop screen for all 6 chapters, the Spaces boss, the ending, saves and chapter unlocks. Screenshots in `tests/shots/` |
| `npm run test:perf` | Browser, always under SwiftShader (the budget's reference): CPU ms per frame while running through each chapter and THE MARKET's busiest phases (budget 4 ms average; now ~0.8–3.2 ms). A section over budget is measured once more and the lower reading counts, so a busy machine doesn't fail a fine build |

`npm test` is `tests/run-all.mjs`: it builds, then runs each test file as its own process and prints one PASS/FAIL line per file (full output in `tests/shots/last-run.log`). `node tests/run-all.mjs flow market` runs only those files. Test environment variables: `CHROME_PATH` (use an installed Chrome), `HEADED=1` (show the window), `SWIFTSHADER=1` (force software rendering; the default is the real GPU, because SwiftShader stalls the game loop on slower CPUs and makes timing checks flaky). Browser launches also disable background/occlusion throttling (`tests/lib.mjs`). `npm test` works from any shell, Windows included (the no-dash reach run is `node tests/reach.mjs --nodash`; `NODASH=1` still works too). `tests/lib.mjs` counts failed checks across every `start()` block in a file (so a failure in the first block of a two-block test is never hidden), `skipStory()` presses through up to 10 cards, and `tests/flow.mjs` confirms the high-score initials before NEXT.

## Moves and experimental mechanics

| Mechanic | Where | How it works (code) |
| --- | --- | --- |
| **Dash** (Shift / X / pad B) | everywhere | 8-way, 0.14 s at 330 px/s, one per airtime; refills on ground, wall or stomp. Kills enemies, smashes FUD sideways. `step()` |
| **Double jump** (press jump again in the air) | everywhere | Every jump is full height (no hold-to-jump-higher). One extra mid-air jump at `DJUMP` × jump speed; refills on ground, wall contact, stomp and leaving a possessed body. `step()` |
| **Corner correction** | everywhere | A jump that clips a ceiling corner by up to 4 px slides past it instead of bonking. `collideY()` |
| **Wall slide / wall jump** | everywhere | Hold into a wall in the air → slide at 70 px/s; jump kicks off with a 0.14 s input lock. `step()` |
| **Ground pound** (↓ in air) | everywhere | Brief hang, then 640 px/s down; smashes FUD below; shockwave defeats enemies within 44 px. `poundLand()` |
| **Revert Transaction** (hold R / bumpers) | everywhere | Player state recorded at 60 Hz for 4 s in a ring buffer (`rec`). Holding R rewinds at 2×, costs 1 sat per 0.3 s, and can undo a death during the 1.3 s death window. World entities freeze while reverting. `update()` |
| **The Impersonator** | Feb 2024 (`I` marker) | A fake WiseOne replays the *same ring buffer* 84 samples (1.4 s) behind you. Touch = hurt; stomp/dash = stunned 2.5 s. Hidden in the boss arena. Drawn glitching (red/blue split, a slice that jumps sideways: `drawGlitch()` in sprites.js, tints baked in `buildSprites`), also on THE COURT. `updImp()` |
| **Bull / bear market** | 2024 Thin AIR (`market: true`) | 7 s phases. Bull: gravity ×0.68, run ×1.1 (moon coins reachable). Bear: red candles fall near you with a ground warning. Live candle chart in the HUD. `updMarket()` |
| **Block time** | 2025, 2026 (`K` / `k`) | Platforms confirm on alternating beats (period = 8 music steps) and flash white 0.35 s before switching. `updPlat()` |
| **Copy-trade ghost** | everywhere | Your fastest clear per chapter is saved (`trenches-save-ghosts`) and replayed as a pale ghost. Toggle in Settings. |
| **Possession** (dash INTO a scammer) | everywhere | Take over the account: fake handle (6 s, walk in disguise, scammers ignore you), scam DM (5 s, free flight), Telegram trader (6 s, its fee bubbles fire at scammers and smash FUD). Dash again to log out; getting hit blows the disguise (no vibe lost). `contact()`, `possessStart/End/Move()`, `friendlyShot()` |
| **First takeover** (UPDATE.md task 1) | everywhere, once per play session | The first possession since the page loaded (`SESSION.possess` in world.js, shared by every World, reset by a reload; never in the title's demo worlds) adds 0.5 s of real time at 0.25× (`world.slowmo`: physics and particles slow, the rewind recorder keeps the real rate, a rewind cancels it), a full-width stamp ACCOUNT TAKEN OVER (`world.stamp { text, color, t, max }`, drawn in `renderText`, reusable), `sfx.takeover()` and the existing voice line "They can borrow your name…". Later takeovers are unchanged. `npm run test:loud` |
| **First rewind** (task 2) | everywhere, once per play session | The first rewind since the page loaded (`SESSION.rewind`) shows a full-width REWIND stamp and 1 s of a heavier VHS look (`world.vhs`: the low-res frame drawn onto itself 2-3 px over with `lighter` + a red tint, a blue fringe, scanlines, a rolling tracking bar, torn lines; no extra canvas), and when it ends (also when coins run out) the existing line "You will lose some. You will learn more." Rewind cost, the recorder and THE MARKET's rules are unchanged. `npm run test:loud` |
| **Rooftop fake you** (task 3) | 2021 story only | `world.watcher` (not in Time Attack `opts.ta`, the Daily Challenge `twist`, the demo worlds): a dark rooftop at parallax 0.5 around tile 28 with the fake you on it, `drawGlitch` at 0.5 alpha under a baked dark copy (`watchDark`). When you come within 8 tiles: a 0.3 s hard glitch, `sfx.static()`, then gone for the level. No text, no voice |
| **Scammers notice you** (task 4) | everywhere | While possessed, every scammer within 10 tiles (`SCAM_NEAR`) shows a bobbing 6×8 "?" (baked once, `bakeQuestion()`; `world.qN` counts them). A normal log-out (`possessEnd(false)`) makes the nearest one say "wait… that wasn't me"; a blown disguise keeps DISGUISE BLOWN only |
| **Stolen name** (task 5) | story years from 2023 | `world.nameAt` (set in `startLevel()`: a random x between 35% and 60% of the year; null in Time Attack, the Daily Challenge, the Academy and 2021). `nameTick()` in main.js: the badge (`#hudYear`) reads FAKE_WISEONE for 1.5 s (`#badge.stolen`: red/blue split, 2-frame jitter, none with `prefers-reduced-motion`), width pinned, then snaps back with `sfx.static()`. Never during THE SPACE, THE MARKET, the finale or THE COURT. The badge is hidden in phone landscape, so it doesn't show there |
| **SCAMMERS ONLY doors** (`V`) | Academy, every story year | Solid for WiseOne, open while possessed, and open for the whole year after losing THE COURT (`world.nerf`, no dash). Each story chapter hides one NFT in an alcove behind one, just left of the start. **2021's first-minute hook** (tile 329, on the last rooftop): a wall to the sky with the door in it, a scam DM before it and a sign: dash into the DM and fly it through. A DM up to 12 tiles before a door respawns at its post 2.5 s after it is blocked or used (`e.respawn`), so the door can never lock you out. **LONGER-YEARS sections** (18 Dec): two per year from 2023 to 2026, each starting near a checkpoint with one sign: 2023 Inbox canyon (fly a DM over a 15-tile gap) + The inbox upstairs (a door high in a wall to the sky); Feb 2024 Two doors, one login (spikes between two doors) + The setup (a coin trail baits you into a pit, movers, a DM door); 2024 Air drop (balloons to a high DM door) + Verified only (a fake handle in a 3-tall corridor); 2025 Dealer's entrance (walk a possessed fee dealer through) + Platform run (movers, a hype rocket, a dealer firing from a plank, a DM door); 2026 The long login (one DM flight through a winding candle tunnel, ~1.9 s to spare) + Final exam (fake gift over a candle pit, planks over a dealer, a DM door, a dealer door). A DM or fake handle up to 24 tiles before a door, or a fee dealer up to 18, respawns at its post (`RESPAWN_RANGE`). Where only flying crosses a gap, `j` planks appear after losing THE COURT and `v` candles vanish, so `--nodash` stays finishable. The door is loud: ACCESS DENIED (flash, buzzer, knock-back, ≤ 1 per 0.8 s), a flickering neon sign (WELCOME in green while possessed nearby), ACCESS GRANTED once per door, and a guarding scammer's "psst… want in?" (not in Time Attack). Par: `L.parAdd` adds 8 s per year for the sections. |
| **Lost NFTs** (`Y`) | 3 per chapter | Names in each level's `nfts` (matched left to right). Kept forever in `save.nfts`; shown in the Wallet. |
| **Badges** | per chapter | ◆ Steady Hands (no falls), ⚡ Speedrunner (beat `L.par`, ≈ 2.6× the flat-run time), ▣ Collector (all 3 NFTs, across runs). Stored in `save.badges`. Badge totals unlock outfits (`SKINS` in `sprites.js`: 3, 6, 9, 12, 15). |
| **Bear Market mode** | after the story | Toggle in Chapters. 1 vibe, faster fake handles, faster trader fire, faster DMs, red candles all chapter, rewinds cost 2 sats. Best times in `save.bear`; normal records and ghosts untouched. `opts.bear` |

### Story surprises (2026 + crossover)

- **The real gift** (`Z`, 2026): a golden "FREE GIFT!" coin, labelled exactly like the purple phishing links, on an optional ledge that looks like every scam. Grab it: +50 sats and the Genesis Airdrop card (`world.realDrop = 'claimed'`). Walk 6 tiles past: Never Fell For It (`'resisted'`). Internal names (`realDrop`, `save.airdrop`) are unchanged. Both are kept in `save.airdrop` and change the ending line.
- **The finale: walk 2021 you to the stall** (`Q` trigger, `L.escort`, `L.kidLines`, `L.finale`): walls close (like the boss), a pale beardless 2021 WiseOne (`S.kid_*`) walks right at 30 px/s and narrates. If he touches a live fake handle, trader, DM or fake airdrop he gets scammed and starts over; you clear them (stomp, dash, possess, or take a fake airdrop's hit yourself). At the stall he waits for you, they talk (`say()` bubbles), he fades into light, the stall appears. `updEscort()`.
- **Emberhold crossover**: in 2023 (`cameo: true`) the Emberhold dragon crosses the sky every ~30 s (`world.cameo`). Typing EMBER on the title screen (or tapping the logo 5 times) unlocks a Dragon ride toggle in Chapters (`save.dragon`, `save.dragonOn`): jump flaps, dash breathes fire (`kind: 'fire'` friendly shots), `dragonMove()`. Dragon runs save no records, NFTs or badges; the Academy is always on foot.

### Scenes: what makes a year an experience (`src/scenes.js`; 2021 is the first year rebuilt on it)

A level can declare, in tiles: `scenes` (place, caption, hour `tod`, `dark`, `fade`, `music`), `moments` (one-time events; `prize` = the ₦2,000 coin rain), `decor` (big painted things, `S.decor_*`), `bells`, `crowd` (background people who cheer when `world.cheer > 0`), `traffic` (roads of rideable buses), `chase` (a swarm that starts at `x0` and gives up at `x1`), `water`, `canoes`, `facades` (ground drawn as buildings), `propZones`, `watch` (the rooftop fake you).
- **Hours:** a theme's painter in `scenery.js` can take a `tod`; the shapes must be identical in every hour so each layer fades over its twin. 2021's are in `LAGOON` (morning, day, sunset, night). `world.darkness()` follows the hour.
- **Buses:** `trafficAt()` is shared with the solver, which checks the convoy frozen. That is only fair because `p.carry` keeps the bus's speed through a jump. Don't remove one without the other.
- **2021:** market (morning, prize, stalls, carts) → Sunday (church, bell, canoes) → rooftops (sunset, first scammers-only door) → the bridge (three roads, chase) → night (0 sold). `L1()` keeps the older column numbers and inserts four stretches at the end; `Y21()` maps old columns to new.
- **2023:** `band` (each NPC you meet adds a layer to the tune: `song.layers`), `canvases` (touch to paint), `pads` (speakers that throw you, `PAD_V`), `lanterns` (ride a path; it waits for you after a fall), first sale at dawn.
- **Feb 2024:** court with a `hoops` rim, `beams` + `covers` (0.34 s in the light costs a vibe), `shun` (the crowd turns its back until `truth`), `storm` (accusations; solid roofs stop them), then THE SPACE in red.
- **2024:** `grey` until the `colour` moment, `marketAt` / `marketTo` (bull and bear only between them), beat keys, `clouds` + `vanish` (everything goes at once; safe ground below).
- **2025:** toll below or roofs above, three cities (`zones` = ground colours, `tod` = sky), `live` (chat lines in `CHAT`; keep them clean and free of real handles), THE MARKET last.
- **2026:** five short echoes (`scenes[].world` shows another year's sky; `fade: 0` + `glitch` = a hard cut). The Kente Seal ends the chase (`chase.seal`) and puts out the searchlights (`beams.seal`): `sealScenes()`.
- **Old columns:** in L2-L6 everything after `b.keep()` is inserted right to left; `level.at(oldColumn)` gives the new column (tests use it). `b.say()`, `b.toll()` and `b.add()` carry their own sign text, fee and data, and move with later inserts.
- **Hours of the other years** are colour grades of one painting: `GRADE` in scenery.js.
- `tools/clip.mjs` still uses columns from the old layouts: update it before recording a new clip.
- **`layout`:** bump it when a rebuild changes a year. Old times and ghosts for that year are dropped once (`save.layout`); coins, art, badges and scores stay. Online boards are not reset by this.
- Tests: `npm run test:scenes`.

### Dialogue and goals (`src/talk.js`; design in `docs/superpowers/specs/2026-12-24-dialogue-and-goals-design.md`)

- **One line at a time, and a line that started finishes.** Use `world.speak({ who, name, text, show, src, x, first, start, dropped })` for anything spoken in a year, never `ui.say` directly. A line lasts as long as its voice clip or its reading time (`readTime()`), whichever is longer. Several lines in one `speak()` are one conversation: once begun, none is dropped. A waiting line is dropped 25 tiles from its speaker.
- **Where it shows:** the speaker's bubble while you are near, else the caption strip (`drawCaption()`, at most two lines, over the ground). Place names wait up to 4 s for it, the live chat shrinks to two lines, one toast at a time. No captions in Time Attack.
- **Signs** teach or warn by default: text at once, voice next in line. Signs that only tell the story are listed in `STORY_SIGNS` (levels.js) and wait their turn ("…").
- **Direct to the voice, not queued:** the Academy's coach, locked arenas and the finale. `lockArena()` and THE COURT clear the queue.
- **Spacing:** signs and characters 10+ tiles apart; add an exception with its reason to `tests/spacing.mjs` (never under 8).
- **Goals:** `L.goal` (GOALS in levels.js) + the artworks + `L.vault.need` make the goals card, the last page after the story cards (`#story.asks`; not after Restart chapter, nor in Time Attack or the Daily Challenge) and the pause menu's live list (`goalsHtml()`). "Seal ready" shows once, except for vaults with `fades: true` (a later hit can undo them).

### Kente update: cloth, seals, Seal, unlearning, daily, 2027

- **Woven cloth** (`src/weave.js`, `world.weave`): one weft row per new tile column reached. Bits 0-1 = height band (0-3); threads (`TH` in world.js): GOLD 4 = lost artwork, COIN 8 = sats, RED 16 = hit/fall, PURPLE 32 = possession, BLUE 64 = Seal scan. `drawStrip()` renders a Kente-*inspired* strip (alternating warp-stripe and motif blocks, event wefts), `horizontal()` for the drop screen (CSS weave reveal, "Save cloth image"), `stitch()` for the Gallery. Saved per chapter as `save.cloth[id]` (`encode`/`decode`). Not recorded in the Academy.
- **Sealed .seun vaults** (`W`, `L.vault` in levels.js: `name`, `need`, `lore`, `test(rows)`): the vault opens on touch only if the run's rows satisfy the motif; otherwise the brute-force bot keeps guessing. `save.vaults[id]`. All six unlock the Kente outfit (`SKINS.kente`, `need: 'vaults'`) and the cloth decrypt. 2021 **Emaa Da**, 2025 **Sika Fre Mogya** and 2026 **Adwinasa** are real Asante Kente pattern names with their documented meanings (`meaning`, shown when a vault opens); 2023, The Setup and Thin AIR still use original English names. Add a real name only once verified, with its meaning.
- **Kente Seal** (`L.seal`, 2026 and 2027): on the ground, press down to scan (radius 110, 0.8 s cooldown, `world.scan()`): scam messages (`J`, `L.msgs[{fake, truth}]`) decrypt, the real airdrop shows SEAL: GENUINE, fake golden planks (`L`) are exposed, hidden planks (`h`) appear for 5 s.
- **Arenas** (THE SPACE, the finale): when the walls close, `lockArena()` moves the checkpoint inside and clears the rewind buffer, so a fall or a rewind can never leave you locked outside. The wall shows why it is there (`walls[0].label`).
- **Unlearning** (`L.unlearnAt`, px): past it, holding R shows WHAT IS DONE IS DONE and never rewinds (`world.unlearned`). **Fake golden planks** (`L`) give way 0.05 s after landing.
- **Scammers that learn** (`L.learn`): habits (`world.habit`: double, dash, pound, wall) add up in `save.habits` across chapters; in 2026 `topHabit` picks a bias and fake handles lunge (78 px/s) toward `predictLand()`, DMs aim there too. A toast names the habit.
- **Daily twist** (main.js `TWISTS`, `today()`): date-seeded twist (`gas`, `fast`, `moon`, `candles`, `onehp`) on a date-seeded cleared chapter, from Chapters once 2021 is cleared. World `opts.twist`. Keeps only `save.daily[date]`; no story records.
- **Leaderboards** (`opengame.json`): `chapter_1`..`chapter_6` (fastest normal clear) and `daily` (variants `twist` × `chapter`, max 48 combinations). `board()` in main.js submits and shows the top 5 on the drop screen; outside OpenGame the SDK answers `unavailable` and nothing shows.
- **The stitched cloth + 2027**: Gallery stitches `save.cloth`; with all six seals, "Decrypt the cloth" types `CLOTH_MESSAGE` and sets `save.secret`, adding the 2027 card (`SECRET`, `startLevel(100)`): a short chapter whose path is hidden planks the Seal reveals.

### Modes (title → Modes; main.js `modes()`)

- **Story:** the journey (same as Play / Continue). Chapters stays on the title for picking a year with its story cards.
- **Time Attack** (`taMenu()`, `taRun`): pick a year; no story cards (restarts too); `world.time` stays 0 until the first move; races a ghost: your fastest (`ghosts[id]`) or else AOWISEONE's (`src/creator-ghosts.json`, `{ id: { time, track } }`). The LCD TIME cell shows the live split (`ghostReach()`: the time the ghost first reached each tile column; green ahead, red behind) and `hudExtra` names the ghost. Ends on the normal drop (records, badges, `chapter_N` board) titled TIME ATTACK; NEXT goes back to the picker. No Bear Market or dragon in Time Attack.
- **Creator ghosts (D2):** the file ships empty; nobody may invent runs for him. AOWISEONE times each year in Time Attack on the real build, then runs `copy(__trenches.exportGhosts())` in the browser console and pastes the result into `src/creator-ghosts.json` (about 15 KB per year), then rebuilds.
- **Daily Challenge:** the daily twist, moved here from Chapters; straight into play; NEXT returns to Modes.
- **1v1 Hoops** (`RUNGS`, `startHoops()`, `hoopsEnd()`, `hoopsOver()`): THE COURT against a ladder: THE ROOKIE, THE HOOPER, THE SHOOTER, then the bosses FAKE YOU and THE ALGORITHM (per-rung `skill`, `speed`, shot `acc`, `react` delay: new optional `Court` options; story THE COURT uses the defaults). A win climbs; after rung 5 it keeps going (OVERTIME, +0.02 skill each). A loss, Escape or START ends the run: `save.hoops.best`, board `hoops_streak` (desc; 14 boards in all). The LCD shows the streak.
- `__trenches.boardLog` lists every board key submitted (tests).

### THE MARKET (src/marketboss.js): the final boss of 2025

- **Where:** the end of 2025 (`marketBoss: true`), a 15-tile arena (240 px, the narrowest view on any device; the camera centres on it), boss name and pips at the bottom of the view (toasts use the top). Level chars: `m` = arena floor (sinkable boxes in the game, solid ground for `test:reach`), `A` = trigger. The floor sits 2 tiles above a pit with a real tile floor, so phases 3-4 can never kill you by falling. The stall stays hidden until he is beaten. The camera locks to the arena during the fight.
- **12 pips, 4 phases** (`PHASES`): 1 **THE CELEBRITY LAUNCH**: green candles rise, an autograph mic rides one (stomp it, 3×), a telegraphed red crash (0.6 s warning, 0.4 s in Bear Market) covers the floor except under the candles, signed-merch crates (pound or dash for coins). 2 **INTO THIN AIR**: only his shadow shows; a fee dealer keeps logging in: possess it and fire its fee bubbles at the shadow, or dash through the shadow (3 hits, 4 in Bear Market). 3 **THE LIVESTREAM SELL-OFF**: "SUCKERS!", the floor drops; HOLD R. REWIND. (free here, `freeRevert` while it lasts) restores the floor and his own sell order costs him 3 pips; then he drops it again and `world.noRevert` floats "REWIND FAILED: OUT OF CREDIT". 4 **THE COMEBACK CLIMB**: five fans (NPC sprites) in the pit; each one you reach raises a green candle step; climb and stomp his phone 3×.
- **Beaten:** walls open, the stall appears, a coin rain, +10000 BOSS BONUS. Archetypes only (no real names, faces or brands) and no banned words.
- **Presentation (FIXES.md, 16 Dec):** one message at a time when the fight opens: no toast; the banner carries the instruction as a second line (`banner.sub`) and waits for the year card (`banner.wait`, from `ui.cardLeft()`); his first line is queued (`queued`) until the banner fades. Under the chart floor: price grid, blinking ticker lights, a crowd of silhouettes (the fans of phase 4) and a faint red pit glow, all `fillRect`. Phase 2 reads with the lighting off: a darker, wider shadow, shimmer rising from it, dust at its feet every 0.3 s, and his shades flicker in when you are within 40 px.
- **The headliner (phase 1, 17 Dec):** drawn at 2× around his old centre, bouncing at the loop's 146 bpm, a ring light of 40 bulbs (one in ten off, moving), a glint on his shades, a gold tooth and a medallion. The ring and his still body are baked once when the arena is built (`bakeStar()`); per frame only the off bulbs, the glint and the mic are drawn (~0.06 ms).
- Hooks in world.js: `mboss.update()` runs every step (also inside the rewind branch), `mboss.pound()` from `poundLand()`, `mboss.draw()` / `mboss.text()`. Everything draws with `fillRect` (perf: ~0.8 ms/frame in the fight). Test: `npm run test:market`; frame time in `test:perf`.

### THE COURT (src/court.js)

- **When:** your last heart is knocked out by an enemy or hazard (`die('hit')`), once per attempt at a year (`world.gulagUsed`). Pit falls (`die('fall')`), the Academy and dragon rides respawn as normal.
- **What:** 1v1 half-court streetball at night against the fake WiseOne (the story: "they set you up while you were out playing ball"). First to 3, make-it-take-it, 60 s, tie goes to you. Same buttons: jump to jump, **release jump** to shoot (quality = how close to the top of the jump; layups +0.3, contested −0.3; the ring over your head shows it), dash = steal on defence / crossover on offence. The bot drives to a spot, shoots at its apex, crosses over, guards between you and the hoop, contests and blocks. Its skill adapts to your streak (`save.court`, `courtSkill()` in main.js, 0.35 to 0.9).
- **Win:** `world.gulagWin()`: back at your last safe ground (`world.lastSafe`; once an arena locks, `lockArena()` clears it, so a win inside THE SPACE, THE MARKET or the finale puts you back at the arena checkpoint, never outside its walls, and `arenaMusic()` brings the fight's music back), 1 vibe, 2 s of safety, an orange comeback thread (`TH.ORANGE` 128) in your cloth.
- **Lose:** the whole year restarts from the start (`startLevel(i, { nerf: true, skipStory: true })`) with **no dash and no possession** until you finish it (`world.nerf`, HUD says NO DASH / POSSESSION). `npm run test:reach` also proves every year is finishable without dashing (`NODASH=1`), so the penalty never makes a year impossible.
- **The ball never gets stuck:** behind the backboard (by the pole, where no player can go) it bounces back into play, a ball resting on top of the rim rolls off, and any loose ball that stays put out of reach for 1.2 s is kicked back toward the court (`ballPhysics()`; `test:court` throws 2000 random loose balls and checks each ends within reach).
- Intro and end text: lines at size 6, controls at 5 on two lines, countdown 9; every line shrinks to fit the court's width (`renderText` `text()`).
- Main loop state `gulag`; the court's static scenery is baked once per size (~0.3 ms/frame). Music: generated `court` loop if present, else the chiptune boss mode. Test: `npm run test:court`.

### Generated media (ElevenLabs, fal)

See **MEDIA.md**. Free route: `npm run media:list` writes a numbered recording list (`media-inbox/RECORDING-LIST.md`), `npm run media:import` brings in the creator's own recordings and artwork (`tools/own-media.mjs`, credits `ownVoice` / `ownArt`). `src/media-catalog.js` lists every voice line, sfx, music loop and image; `tools/elevenlabs.mjs` and `tools/fal.mjs` generate them into `public/media/` with a `manifest.json`; `src/media.js` uses them if present (voice on story cards, signs, NPCs, lessons, boss and finale; per-chapter loops; adaptive music: reverse on revert, slow/dark in bear markets, tape-stop on falls, phone-speaker filter while possessed). No keys in the build, nothing fetched from an API at runtime. With no manifest the game falls back to the procedural audio and pixel art. `npm run test:media` covers it with stand-in files.

### Trenches Academy (tutorial)

`TUTORIAL` in `levels.js` (id 0, `tutorial: true`, `freeRevert: true`). It has its own title button (`#btnAcademy`); Play starts the 2021 story and shows a one-time hint toast (`save.academyHint`). Until the DOUBLE JUMP lesson is done, a jump against a wall in the Academy uses the double jump, not a wall jump, so its tall wall teaches the right move. Older note: first Play went there (`save.tutorialDone`); the story card has "Skip training"; it's always in Chapters as the first card. It has one `U` lesson door per entry in `lessons` (`{ flag, title, text, touch }`, matched left to right). A door opens when `world.flags` contains its flag; the coach panel at the top shows the next lesson (touch wording on phones) and then `finale`. Flags set by the world: `move jump high stomp dash walljump pound revert possess_egg possess_dm possess_tg scamdoor tgshot`. To add a lesson: add a section + `U` door to `L0()`, add the lesson in the same order, and add it to `tests/academy.mjs`.

Graphics:
- **People** (`figures.js`): one skeleton draws every character about 26 px tall (small head, long legs) and bakes it at boot: `POSE` holds joint angles, `HEAD` the 8-row heads, `figure(palette, style, pose)` the clothes (`jacket`, `kaftan`, `gown`, `suit`). Outlines are a dark shade of the colour they touch, not black. The hitbox is still 10×15, so heads and hats are air. World's `POSES` list is append-only (ghosts and the Impersonator store indexes); the run uses 8 frames (`RUN8`). WiseOne's scarf tail is simulated in `World.drawScarf`. Outfits are palettes (`SKINS`). Fake handles are `prowler()`.
- **Keep it out of plumber territory:** no brick or block ground, grass tufts, round bushes, spinning gold coins, floating planks (every deck gets legs or ropes from `drawSupports`) or egg-with-feet enemies.
- **Lighting:** see Performance rule 8 (radiance cascades, `src/gi.js`) and rule 7 (the classic Canvas 2D fallback).
- **Backgrounds** (`src/scenery.js`): one painted place per year, keyed by `theme.key` in `WORLDS`: 2021 lagoon city at sundown (bridge with buses, rooftops with tanks and dishes), 2023 gallery night (moon, aurora, paintings on the roofs, paper lanterns), Feb 2024 neon alley, 2024 bright hills with painted houses and balloons, 2025 floating platforms and cable bridges, 2026 the archive (a canyon of machine stacks), 2027 woven hills and looms. Each is a sky plus 3-4 seamless parallax layers baked once per view size (`makeScene`, last 4 cached, so a restart never repaints), then `live` painters add a few `fillRect`s per frame. Every brush goes through one wrapping rect `R`, so a layer can't have a seam. Compositions hang off `G`, the usual ground line (3 tiles above the bottom). `world.pit` darkens everything below that line so a gap always reads as a drop. `postcard()` paints the small stills on the chapter and Time Attack cards. `npm run test:scenery`.
- **The ground is cloth** (`drawGroundTile`): quiet twill body that sinks into shadow, a rare stitched motif, a selvedge on exposed sides, and on every standable surface a lit woven band with a thread fringe. Colours: `ground.body / edge / edge2 / accent`. Grass is clumped tufts so the band stays readable; `THEMES.*.flowers` adds flowers.
- **Props, stall, sign, checkpoint cloth** are painted in `buildProps()`; friends (NPCs) are built from the hero frames with their own hair or head tie and breathe (2 frames). Anything that stands gets a contact shadow (`SHADOW`, `world.shadow()`). The title logo is `wovenLogo()`.
- **Tiles and hazards**: planks have grain and cloth lashed around each join; the rug has a Persian pattern; red candlesticks have wicks and a glow (`drawCandles`); the FUD block is bevelled stone with stencil letters; the fake handle is a default-avatar enemy with angry eyes; the scam DM is a shaded envelope on bat wings with a seal, eyes and a red notification badge; the Telegram trader is built from the hero frame (suit, shades, gold chain, glowing phone, paper-plane cap); THE SPACE boss is a shaded orb with a LIVE badge, angry eyes and a 2-frame waveform mouth (`S.space` / `S.space2`), with its HP label riding under it.
- Also: a 2D lighting pass (darkness map at half resolution with lights punched out, then additive coloured glows; `theme.dark`, `theme.darkCol`), baked props per theme (`theme.props`: lamp, bush, palm, bus, umbrella, server; lamps and servers emit light), a front grass layer, ambient particles (`theme.amb`: fire, confetti, sparks, pollen, blocks, matrix), dash afterimages, pound shockwave rings, a vignette, market and revert colour grades.

## Project map

| File | Owns |
| --- | --- |
| `src/levels.js` | **All content.** The level builder, 6 level layouts, themes (palettes and music), story cards, signs, NPC lines, gas-gate fees, drop results, ending text |
| `src/world.js` | Runtime for one level: tile grid, fixed-step physics (240 Hz), player feel, every hazard, enemy and platform type, the boss, particles, camera, rendering, in-world text. Exports `PHYS` (used by the reachability test) |
| `src/sprites.js` | Pixel-art sprites as strings, baked to canvases with auto-outline; tile, rug, plank, prop and logo painters |
| `src/talk.js` | The dialogue queue (see Dialogue and goals) |
| `src/scenes.js` | Scenes, moments, crowds, traffic, the chase (see Scenes above) |
| `src/scenery.js` | The painted world of each year (sky, parallax layers, moving details), the chapter-card stills |
| `src/audio.js` | Synth sound effects and a looping chiptune per chapter (`theme.music`), boss mode |
| `src/start.js` | The page entry: waits for the load event, then imports `main.js`. OpenGame shows "is not answering" when that event takes over 20 s, so never put the game back in front of it |
| `src/main.js` | Boot, low-res buffer scaled to the screen, input (keys, touch, gamepad), screens (title, chapters, story, drop with badges, ending, pause, Wallet), Academy flow, badges, outfits, Bear Market, saves, HUD, OpenGame SDK |
| `index.html` | All menu, HUD and screen markup and CSS |
| `tests/` | `reach.mjs` (Node); `flow.mjs`, `mechanics.mjs`, `academy.mjs`, `mobile.mjs`, `perf.mjs` (Playwright, most via `lib.mjs`) |

### Level grammar (`src/levels.js`)

Levels are 17 tiles tall (16 px tiles) and built with the `Builder`: `ground(x0, x1, h)` (top surface at row `17 - h`; default h = 3 means you stand on row 13), `plat(x, y, w, char)`, `coins(x, y, n, char)`, `arc()`, `put(x, y, char)`.

| Char | Thing | Char | Thing |
| --- | --- | --- | --- |
| `#` | ground | `=` | one-way plank |
| `^` | red candles (spikes) | `S` | start |
| `o` / `O` | sat / big coin (+10) | `f` | fake airdrop (drains 30%) |
| `H` | vibe (heart) | `C` | checkpoint |
| `F` | fake handle (walker) | `E` | scam DM (homing flyer) |
| `T` | Telegram trader (shoots "unlock fee") | `N` | NPC (next entry in `npcs`) |
| `!` | sign (next entry in `signs`) | `D` | drop stall (level end) |
| `R` | rug: crumbles 0.42 s after you land | `P` | pump rocket: rises 5 tiles, then dumps |
| `b` | AIR balloon: pops 0.55 s after you land | `M` | moving plank |
| `G` | gas gate (next fee in `gates`; fee halves if you wait 3.5 s) | `B` | boss trigger (THE SPACE arena) |
| `X` | FUD block: solid, breaks on dash or pound | `K` / `k` | block-time platform, beat phase A / B |
| `I` | Impersonator starts when you pass this x | `V` | SCAMMERS ONLY door (4 tall, open only while possessed) |
| `U` | lesson door (Academy; next entry in `lessons`) | `Y` | lost NFT (next entry in `nfts`) |
| `g` | Dope Grandma token (5 = bonus) | `n` | music note |
| `j` | bridge plank, only after losing THE COURT (no flying then) | `v` | red candles that vanish after losing THE COURT |

`Builder.block(x0, y0, x1, y1, char)` fills a rectangle (use `' '` to carve pits). `Builder.insert(x, n)` opens `n` empty columns at `x` (everything from `x` on moves right): add new sections at the end of a level function, right to left, so the old columns above stay as written. Pixel positions in the level object (`rainUntil`, `wind`, `unlearnAt`) and fixed columns in tests must move with them; tests should find arenas from `world.boss.trig`, `world._mtrig`, `world.escort.trig`.

Signs, NPCs, gate fees, NFTs and lesson doors are matched **left to right by x**. Keep each list in that order. If an NFT needs more than running, jumping and dashing, add it to `NFT_NEEDS` (index by x order) so the reach test reports it instead of failing.

Jump reach: about 3.5 tiles up with one jump, about 6 with a double jump; about 5 tiles across on flat ground, more with a double jump or dash. The reachability test models double jumps and dashes (horizontal at apex, diagonal up, straight up), so a gap that needs a dash still passes. Anything that needs a wall jump, bull gravity or a FUD smash must be optional. Run `npm run test:reach` after every layout change.

### Debug handle

`window.__trenches` exposes `world` (current `World`: `p` player (`p.possess`), `ents`, `plats`, `boss`, `coins`, `imp`, `market`, `fud`, `ghost`, `flags`, `nfts`, `bear`), `state`, `startLevel(i)` (`-1` = Academy), `advanceStory()`, `LEVELS`, `TUTORIAL`, `save`, `wallet()`, `chapters()`, `title()`, `persist()` and `prof` (`avg` and `max` ms per frame). Example: `__trenches.world.p.hurt = 999` makes the player invulnerable.

## Mobile layout

Every device gets the handheld shell (see "Handheld shell + Sega touches" below). `resize()` in `main.js` picks `tall` (portrait), `short` (phone landscape) or `wide`, and touch devices also get `body.touch` plus `body.portrait` or `body.landscape`. The controls are shell buttons around the screen window and never cover it. Text overlays (`renderText`) use `world.view`, the game rectangle inside the canvas. Signs are rewritten for touch by `touchText()` in `world.js`. If you change controls, keep `npm run test:mobile` (tests/mobile.mjs) passing.

**On OpenGame** (https://docs.opengame.io/guides/mobile): phones open the game only because `opengame.json` lists `touch` in `controls` (never auto; up to 1.5 it was missing, so phones got a "needs a keyboard" page). `requires.orientation` is `any`. Their menu button covers the top right 56 × 56 px: keep buttons and LCD cells out of it. When their menu or turn prompt opens, `hostPause()` stops the year and THE COURT and resumes them when it closes. No rotate screen, safe-area padding or fullscreen button of our own.

## Performance rules

1. The world renders to a low-resolution buffer (240 px tall) and is scaled up with nearest-neighbour. Text draws afterwards on the full-resolution canvas, so it stays crisp. Keep the buffer small.
2. Tiles are baked into one canvas per level and backgrounds are baked per screen size. Never draw tiles one by one each frame.
3. Sprites are baked once in `buildSprites()`. Never create canvases, gradients or images in the frame loop.
4. Physics runs at a fixed 240 Hz with at most 14 steps per frame, so feel is identical at 30, 60 or 144 fps.
5. Particles are capped at 400. Dead entities are compacted. The HUD only writes the DOM when a value changes.
6. Budget: `npm run test:perf` must stay under 4 ms average per frame (about 2.5 ms under headless software rendering; a profile shows render 0.85 ms, of which lighting 0.18 ms, and update 0.05 ms).
7. Lighting: one darkness map at half resolution plus one additive glow pass. Lights are a flat reused array. Don't add per-light canvases or gradients in the loop.
8. Radiance-cascade lighting (`src/gi.js`, Settings → Lighting: Auto / On / Off, `save.light`): WebGL2 re-lights the finished 2D frame at half its size: occluders from the level's tile grid (uploaded once per level, eroded 3 px), emitters from the same flat light list (`world._L`, so add new lights there), jump-flood distance field in RGBA8, 4 cascades (RGBA16F when renderable, else RGBA8), irradiance, then `scene * (ambient + light * (1.18 - ambient))` with `light = 1.2(1 - e^-l)`, so bright years are tinted and never blown out. With it on, `world.giOn` skips the darkness and glow passes. Auto is off on software renderers (SwiftShader, llvmpipe) and after this device ran slow (`save.lightSlow`); any frame interval averaging over 20 ms for 2 s turns it off with one toast (`giGuard`). On an Intel UHD 620 the years run 1.3–3.8 ms/frame with it on. `test:perf` runs under SwiftShader, where Auto keeps it off; `test:lighting` measures it on the GPU.

## Content rules (from the author)

- **Player-facing words:** the collectibles are **lost artworks** and the gallery screen is the **Gallery**. Fake-airdrop coins are **phishing links** ("FREE GIFT!"), and the real one is **the real gift**. Never show "NFT", "wallet" or "airdrop" in game text (OpenGame's rules ban NFTs, tokens, wallets and blockchains inside games; crypto as a *story topic* is fine). Internal names (`nfts`, `save.nfts`, `wallet()`, `#wallet`, `t: 'nft'`) stay as they are so saves keep working.
- **No crypto words anywhere players see or hear** (story, signs, menus, toasts, artwork names, voice-line text, `opengame.json`; decided 15 Dec 2026). The story is told as an online journey. Wording map: Bitcoin → "online money" / "the ₦2,000 prize"; Tezos / TEZ → "a new art platform", "The Legend", "credits"; gas → **toll** (toll gates); chains → **platforms** (2025 = "Tolls & Platforms"); FUD → **LIE** blocks; Revert Transaction → **Rewind**; "transactions are final" → "WHAT IS DONE IS DONE"; block time → **beat blocks**; rug pull → **pulled rug**; pump rocket → **hype rocket**; memecoin → **hype project**; Telegram / P2P trader → **fee dealer**; tokens (Grandma) → badges; Diamond Hands → **Steady Hands**; Laser Eyes → Red Eyes; Tezos Blue → Lagoon Blue. Bull run / bear market / red candles stay (general market words). Code names (`btc`, `tezos`, `chains`, `gas`, `fud`, `tg`, `ZONES`) stay internal.

- **No real people's names or handles** without the author confirming their permission. Friends from the story appear as "The Tezos Legend", "The Mystic" and so on. The people who set him up stay unnamed.
- The story's low point (Q2 2024) is a short, gentle rain section, not a drama. Keep it that way.
- Keep the humour aimed at the situations (rugs, gas, scams), never at a nationality.

## OpenGame

CLI: `npm i -g @opengamehq/cli`, then `opengame setup`. Read the `AGENTS.md` in that package and https://opengame.io/for-agents.md. Run `opengame skills add .` once to add the OpenGame skills to this project (`opengame-performance`, `opengame-game-feel`, `opengame-quality-bar`, `opengame-mobile`).

```bash
opengame check . --build --json     # clean today
opengame login --json               # the creator approves the link
opengame deploy . --wait --json     # the game is live: this PUBLISHES by itself once review passes
```

- **Always ask the creator (AOWISEONE) before any `deploy` or `publish`.** Show the build, the title and the player notes (`--update-title`, `--notes`), say that it goes live to all players, and wait for a clear yes. 1.4 to 1.7 went live within minutes of their upload. For a preview that waits, he makes a token with only the `deploy` scope and sets it as `OPENGAME_TOKEN`. Check the live state with `opengame games --json`, not with this file.
- Never put a token in a command, file or reply.
- Saves live in `localStorage` under `trenches-save` (`unlocked, best, music, sfx, ghost, tutorialDone, nfts, badges, skin, bear, bearOn`). Keep the key and shape so players keep progress; new fields need defaults in `main.js`.
- The SDK is bundled: `og.init()` first, `og.ready()` once the title screen is live, plus pause and mute from the host. No in-game fullscreen button.

## Upgrade ideas

- Mechanic ideas not built yet: a "seed phrase" dialogue choice (scammer NPC asks; refusing is right), a Spaces echo chamber where your jumps repeat as sound-wave platforms, a liquidity pool you swim in while price changes water level.
- More drop-stall flavour: pixel versions of the real art pieces from each collection; the Gallery artworks are generated stand-ins (`nftArt`).
- Real friend names, once they say yes.
- Already built (don't re-add): per-chapter speedrun and high-score boards, daily twist board, secret 2027 chapter, Bear Market, Modes (Time Attack, Daily Challenge, 1v1 Hoops).

## Status and what's left (as of 24 Dec 2026)

Everything above is built and `npm test` passes. Remaining, in order:

1. **Jam:** Game Jam #1 closed to entries on 18 Dec 2026, 11:59 pm PT. Release `8ba9c215` (1.3) was submitted that day (SUB-20653: Platformer, Best use of the ElevenLabs API). The 1.4 to 1.7 submissions (SUB-49019, SUB-49715, SUB-51019, SUB-51021) show no jam: AOWISEONE should check on the jam page that the entry still stands.
2. **Sign in:** `opengame login --json` prints a link + code; AOWISEONE approves it in the browser, then `opengame login --continue --json`. The CLI talks to `api.opengame.gg` and `media.opengame.gg` (uploads), not only opengame.io.
3. **Updating the live game:** `npm test`, `opengame check . --build --json`, then (after AOWISEONE says yes) `opengame deploy . --wait --json` with player notes. It publishes once review passes; he then plays it on his phone and laptop (Safari/Firefox too: the menus use CSS `zoom` and container queries).
4. **Local manifest:** pulled from the website on 25 Dec 2026 (`opengame pull`). If details are edited on the website again, pull before changing them here, or the website's values win.
5. **Voices done (15 Dec 2026):** all 149 lines generated with ElevenLabs stock voices (cast in `.env`: you = Chris, 2021 you = Harry, coach = Sarah, THE SPACE = Callum, THE MARKET = Charlie, announcer = Brian, NPCs Lily/Will/Roger/Daniel/Eric/River, others George; AOWISEONE: don't change them). 4.3 MB in `public/media/voice`; title credits "Voices: ElevenLabs". The ElevenLabs free plan is non-commercial. Not generated: ElevenLabs sfx/music, fal art (fal balance empty); `npm run media:import` takes his own artwork.
6. **Optional sponsor-prize media** (ElevenLabs, fal): copy `.env.example` to `.env`, fill the keys and voice ids, `npm run media:dry` to see the plan, then `npm run media:voice`, `media:music`, `media:sfx`, `media:art`. Includes the "WISE-ONE!" boot line. Media is generated at build time into `public/media/`; keys never go into the game. Rerun `npm test` after.
7. **Submission (piece 5, drafted 16 Dec):** `SUBMISSION.md` has the page fields (title, tagline, description), the jam form (Platformer track, models, ElevenLabs sponsor evidence) and what only AOWISEONE can do: the models list, his ElevenLabs account email, seeded boards with his own runs, a cold playtest, and the yes to publish. `npm run test:submission` checks its lengths and banned words. The clip: `npm run build && npm run clip` → `clip-out/` (git-ignored; WebM, about 27 s, silent, a still per scene).
8. **Longer years (LONGER-YEARS.md, 18 Dec):** two scammers-only sections in each year 2023-2026 (see the SCAMMERS ONLY doors row). Pars now 2021 41 s, 2023 77, Feb 2024 77, 2024 81, 2025 98, 2026 101 (width formula + `parAdd` 8 s); set from the formula, not yet from a hand-played run. Live since 1.3 (`8ba9c215`, 18 Dec); creator ghosts should be recorded on these final layouts.

Jam rules to respect: no wallets, tokens, NFTs, blockchains or mining *in* the game (crypto as a story topic is fine; in-game wording is "lost artworks", "Gallery", "coins"); no payments, ads or sign-in walls; API keys stay server-side; the first frame renders offline; at most 25 leaderboards and 48 variant combinations per board.

## Handheld shell + Sega touches
The whole page is a handheld console (no "POCKET EDITION" text, no third-party logos). `resize()` in main.js
lays it out in three modes and writes CSS vars (`--sx/--sy/--sw/--sh` screen window, `--dx/--dy/--ds` D-pad,
`--ax/--bbx/--rx` A/B/R, `--px/--py` pills):
- `wide` (desktop): D-pad left, A/B/R right, LCD above the screen, SELECT/START below.
- `tall` (phone portrait): screen on top, D-pad and A/B/R below; A/B/R always sit right of the D-pad.
- `short` (phone landscape, H < 520): no badge/LED/grille, SELECT under the D-pad column, START under the buttons.
The canvas covers only the screen window (opaque, `alpha:false`) so fill and composite cost stay low.
`fitView()` zooms the world in for the handheld: about 2.8 screen px per world px on desktop, 1.8 on phones,
with the view 176-240 world px tall and 240-480 wide (`vh`, `vw`). THE COURT always uses a 240 px view.

**Colours** come from six reference palettes, as CSS variables at the top of index.html:
Iris Violet dark mode (`--surface #201633`, `--deep #130B20`, `--hover #1A112A`, `--divider #473E58`,
`--text #F6F2FF`, `--body #938CA1`, `--accent #7848C0`, `--focus #8053C4`), Charred Memory (`--bone #CAC2AF`,
`--char #BF4000`), Lavender Mist (`--lav #D1D1DF`), Pinstripe Navy (`--navy #27334B`), Cobalt Blue
(`--cobalt #20408D`), Desert Sand (`--sand #E3B075`). The old roles map onto them (`--y` = sand, `--o` = char,
`--ink` = deep, `--paper` = bone). Body = Iris surface; LCD = Lavender cells in a Navy frame; D-pad = Navy;
A = Charred, B = Cobalt, R = Sand; SELECT/START = bone; menus = Iris, primary buttons Sand, cards bone,
panels/toasts Lavender. Year rim colours (`GLOW`): 2021 Charred, 2023 Sand, Setup Cobalt, AIR Lavender,
2025 Iris focus, 2026 Iris accent, 2027 bone; title = Iris accent.

**Menus live inside the handheld** (`--mx --my --mw --mh`, scaled by `--mz` via CSS `zoom`):
in the screen window on desktop, over the screen + buttons in portrait, over the whole body in landscape.
Every `.screen` / `.panel` is a size container, so menu CSS uses `cqw/cqh` and `@container` queries
(not `vw/vh` or `@media`). Tests check the pause menu stays inside.
Shell buttons ARE the touch controls (`data-touch`), and light up on keyboard presses (`pressFx`).
Glow colour per year: `GLOW` map + `setGlow(theme.key)`.

- Badge: "WOVEN OUT" on the title, the chapter label in play. LCD: VIBES / COINS / SCORE / TIME (+ art count). The collectible is called coins everywhere in player text.
- START: title → play, play ↔ pause, story → next card. SELECT: pause in play, Gallery from menus.
- Boot: first key/tap shows the WISE-ONE logo + procedural jingle (`sfx.boot`, voice line "WISE-ONE!"), hides PRESS START.
- Year title card (`actCard`, `ui.cardLeft()` = seconds it stays up; NPCs stay quiet under it and start talking once it leaves): "2021 / ₦2,000 OF BITCOIN / ACT 1" (Academy = TRAINING, 2027 = ACT ?). World freezes
  `world.freeze = 1.1` s, but any move/jump/dash ends the freeze at once.
- Stomp combo: 100 / 200 / 500 / 1000 per stomp, resets on landing (`world.combo`, `world.score`).
- Hit scatter: a hit throws up to 12 coins out (`scatter` entities, 0.45 s grace, 3 s life, blink in the last second).
  Not in the Academy. `world.hits` counts hits + falls for the no-hit bonus.
- Stall tally (`scoreTally`): score + coins×100 + time bonus (≤ par 5000, ≤ 1.5× 2000, ≤ 2× 1000) + no-hit 5000 + art×1000.
  Best per year in `save.scores`, board `score_<id>` (6 boards, desc). Top-5 table with 3-letter initials in
  `save.hiscores` (↑↓ letter, ←→ slot, Enter/Space next/confirm, tap a slot to cycle). Enter is blocked from
  clicking NEXT while initials are open. Leaving the drop screen before the count-up or initials finish (`setState` → `settleTally()`)
  completes both silently with the last-used initials, so a high score is never lost and no prompt stays open behind the next screen.
  Bear Market runs don't score.
- Settings: CRT scanlines (`save.crt`, default on, `body.crt`).
- Title menu: when the menu window is short (`@container (max-height: 640px)`, e.g. desktops at 1280×800 or 1366×768) the buttons go two columns with Play on its own row; `test:judge` checks every button fits at 1280×800, 1366×768 and 1920×1080.
- Story cards end with the shell's A button + CONTINUE ("Space" beside it on keyboard devices), pulsing gently.
- Test: tests/sega.mjs. tests/mobile.mjs checks no control covers the screen or another control.
