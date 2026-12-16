# Woven Out: jam-finish design

Status: **draft for AOWISEONE's approval** (15 Dec 2026, updated 18:30 Lagos: parody boss and troll traps added). Nothing in here is built yet.
Read with AGENTS.md (how the game works today) and CLAUDE.md (rules for agents).

---
    
## 1. Why this document exists

The game is built. It went up as a **private preview** on 15 Dec 2026 (titled "Woven Out", crypto words removed from all player text), but it isn't published or entered in the jam yet. Not every test passes on a slower machine: `tests/flow.mjs` never confirms the high-score initials, and several browser tests fail on timing. The creator's feeling: *"this game is missing something… a mechanic or a dope boss fight or something that just says yep, this is a top 3 project."* He also wants modes that bring people back, and an experimental rendering technique (radiance cascades) on top.

This document sets out what gets built between now and the deadline, in what order, and what gets cut if time runs out.

### What a judge does (facts from opengame.io/jam, checked 15 Dec 2026)
- 29 judges (21 community, 5 sponsors, 3 OpenGame). **No public votes**: plays, likes and scores don't count.
- Five criteria, **weighted equally**: creativity & originality, depth, fun, performance, visual fidelity. Every award is judged on all five.
- Best Game Overall: $25,000 / $17,500 / $7,500. Platformer track: $2,500 / $1,500 / $1,000. A game wins at most one cash prize. Sponsor prizes (ElevenLabs, fal, Meshy) are separate.
- **Updates are allowed until close, and the latest published version is the one judged.** Entries close 18 Dec, 11:59 pm PT (19 Dec, 8:59 am Lagos). Nothing after that.
- Entries must be complete, playable games, not demos, and must run in a desktop browser. Only published entries that pass the automated review are judged.

So: **deploy early, then keep republishing.** Every step below ends with a working build that could be the final one.

### The diagnosis: what's missing
1. **No climax.** The only boss (THE SPACE, Feb 2024) has one phase: an orb drifts back and forth dropping speech bubbles, and you stomp 3 mics. It tests jumping and nothing else. Rewind, possession, dash and ground pound never matter in a fight. The story ends on an escort, which is emotional but not a showdown. Great platformers end with a fight that asks for everything you've learned.
2. **The best stuff is hidden.** A fresh save has only the tutorial and 2021. Later years unlock one at a time, the chapter list and daily twist appear only after clearing a year, and THE COURT only appears when you lose all your hearts. A judge with a few minutes sees almost none of the depth.
3. **A slow first minute.** On a new save, Play starts the Academy with "Walk with ← →". The game's hook (a real story, scams you can possess, rewinding time) shows up minutes later.
4. **Visuals are good but flat.** Pixel art with no lighting. Visual fidelity is a fifth of the score.

### Goals
- A judge understands the hook in the first 60 seconds and sees the game's depth within 5 minutes.
- One **signature boss fight** people describe afterwards ("you rewind the pulled rug").
- One **"how is this running in a browser"** visual moment (radiance-cascade lighting), without breaking 60 fps.
- Replay modes that put existing systems on the menu, without new fragile systems.

### Non-goals (for the jam)
- New engine or renderer rewrite. Multiplayer. Level editor. Endless mode. Falling-sand world.

### Anti-goals (failure even if it "works")
- Any frame-rate drop on an average laptop or a mid-range Android. **Performance is still rule #1.**
- A crash or soft-lock anywhere a judge can reach. An unbeatable or confusing boss.
- Menus full of insider slang a judge can't read.
- Missing the deadline, or a deadline-night build that wasn't tested.

---

## 2. The plan at a glance (priority order, with cut lines)

| # | Piece | Effort | Why | Cut if… |
|---|---|---|---|---|
| 0 | **Deploy the current build** to OpenGame, post a score from the hosted page, play it on a real phone | 1–2 h | Everything else is worth zero without a published build | never |
| 1 | **Judge path**: open everything in the jam build, title screen attract mode, Play starts in 2021 with an optional Academy | 3 h | Fixes diagnosis 2 and 3 cheaply | never |
| 2 | **Final boss: THE MARKET**, a shapeshifting parody boss (end of 2025) | 1–1.5 days | Fixes diagnosis 1; the "top 3" moment | phase 2 cut first; whole boss not playable by 17 Dec 15:00 Lagos → ship without it |
| 2b | **Troll traps** (5 scam traps, Scam Encyclopedia) | 0.5 day | Originality, humour, replay; on theme | ship whichever traps are done and tested |
| 3 | **Modes menu**: Story, Time Attack, Daily Challenge, 1v1 Hoops | 0.5–1 day | Replay value, and depth a judge can see | Hoops ladder unfinished by 17 Dec 18:00 Lagos → ship menu without Hoops |
| 4 | **Radiance-cascade lighting** (WebGL2 layer, on/off, auto-off on slow devices) | 0.5–1 day | Visual fidelity, originality | not stable at 60 fps by 18 Dec 12:00 Lagos → ship off by default or cut |
| 5 | Submission page, 30-second gameplay clip, seeded boards | 2–3 h | Judges read the page first | never |
| 6 | ElevenLabs / fal media (sponsor prizes) | 2–4 h | Separate prizes | needs keys and network; last |

The order matters: 1 is cheap and lifts every judge's session; 2 is the biggest score lever; 3 and 4 are worth having but are the first to shrink.

---

## 3. Piece 1: the judge path

- **Jam build: everything open.** A save setting `jamOpen` (default on for the jam build) unlocks every year, the chapter list, the daily challenge and every mode from the first boot. Story still remembers what you cleared, and badges and artworks are still earned. *(Open decision D1.)*
- **Play starts the story.** On a new save, Play goes to 2021. The Academy moves to its own card ("Learn every move · 3 min") and a one-line prompt appears the first time 2021 starts ("New here? The Academy teaches every move."). Story lessons that already appear in 2021 stay.
- **Attract mode (a Sega touch).** The title screen already plays a demo world behind it. After 6 s of no input it cycles through short scripted clips from later years: a possession flight, a pulled rug, the Kente Seal decrypting a scam, THE COURT, the final boss. Each clip has a one-line caption ("Dash into a scammer to take over their account"). Any input returns to the title. It reuses the recorded ghost-track format for its inputs, so no new playback code is needed.
- **Plain names everywhere a judge looks** (menus, buttons, first-time toasts). No crypto vocabulary anywhere in the game (see the wording rule below).

Tests: a fresh save reaches every year and every mode from the title; the attract mode loops and returns on input; the Play button starts 2021.

---

## 3b. Wording rule (OpenGame safety)

The jam rules forbid crypto wallets, tokens, NFTs, blockchains and mining *in* games. To leave no doubt, **no crypto vocabulary appears anywhere a player can see it**, including new content from this document. AOWISEONE has already renamed the existing game text.
- **Never use:** crypto, Bitcoin or any coin/platform brand, blockchain, chain (as in blockchain), NFT, token, wallet, airdrop, mint, gas, memecoin, Web3, DeFi, degen, HODL, "diamond hands", **FUD**, **revert / transaction**, **rug pull**, **pump / dump**, **holders**, **Telegram / P2P trader**, **block time / confirm**, **sats**.
- **Fine to use (general money and scam words):** coins (the collectible), fees, tolls, the market, charts and candles, bull and bear market, phishing, scam DMs, fake handles, hype project, hype rocket, pulled rug, LIE blocks, rewind, fee dealer, fans, the community, giveaway, platforms. The full wording map is in AGENTS.md, Content rules.
- Code identifiers and save keys (`nfts`, `airdrop`, `btc` theme key…) stay as they are so saves keep working; only player-visible text follows the rule.
- New features (boss lines, trap cards, menu labels, the Scam Encyclopedia) are checked against this list before they ship. A test greps the built game's visible strings for the "never use" words.

## 4. Piece 2: the final boss, THE MARKET (a shapeshifting parody boss)

**Inspiration:** *I Wanna Be the Guy* (Kayin, 2007), whose bosses parody famous games. Ours parodies famous online-money **moments**, two of them AOWISEONE's own.

**Rule: archetypes, not real people.** No real names, faces, logos or product names. The celebrity-launch phase is an unnamed superstar archetype (the real case is still an *allegation*; naming a real person as a scammer in a published game is a defamation risk). The livestream sell-off phase is an unnamed adult streamer-dev archetype (the real case involved a 13-year-old who was later doxxed; a recognizable minor must not be mocked). Players still get the reference; that's how parody works.

**Where:** the end of the **2025** chapter, before the stall. 2026 stays the emotional ending.

**The arena:** a 40-tile room locked like THE SPACE (reuse `lockArena`, the wall labels and the respawn rules). The floor is a giant candlestick chart (reuse `drawCandles`): green candles rise into platforms, red candles sink into pits, and every move is telegraphed 0.6 s ahead with a blinking outline and a sound. THE MARKET is a face made of candles that **shapeshifts** into each phase. A 12-pip health bar (3 per phase) and a phase banner on the LCD ("PHASE 2 · INTO THIN AIR").

**Phase 1: THE CELEBRITY LAUNCH (tests stomp and pound, about 30 s).** The face becomes a superstar in shades on a stage: "TRUST ME, FAM. WE'RE GOING TO 30 MILLION." A crowd of fans cheers and green candles climb. Then he sells: "THANKS FOR JOINING MY COMMUNITY" and the candles crash in a telegraphed wave. Stomp his three "autograph" mics as they drop between climbs (stomp combo points apply). Pound breaks the "SIGNED MERCH" crates he throws.

**Phase 2: INTO THIN AIR (tests dash and possession, about 35 s).** AOWISEONE's own AIR hype project, which took his $100 and "disappeared into thin air". The boss literally vanishes. You see it only by **the shadow it casts** (with radiance-cascade lighting on, it blocks the light from the candles; with lighting off, a heat-shimmer outline). Possess the fee dealer and fire its fee bubbles at the shadow, 3 hits. Fallback so it's never a hard lock: dashing through the shadow also counts as a hit.

**Phase 3: THE LIVESTREAM SELL-OFF (tests rewind, about 20 s).** The face becomes a giant phone screen with a streamer-dev on it: "LET'S LAUNCH. LET'S GOOO." He sells everything live, flips off the chat, and shouts **"SUCKERS!"** He pulls the rug: the whole floor drops and you fall. The game prompts **"HOLD R. REWIND."** Rewinding plays the sell-off backwards, the candles fly back up, and his own sell order hits him (3 pips gone in one move; rewind is free and refilled here). He laughs and **pulls the rug again.** This time the rewind fails: "REWIND FAILED: OUT OF CREDIT." You can't undo everything alone.

**Phase 4: THE COMEBACK CLIMB (the finale, about 30 s).** Down in the pit, the fans he called suckers show up: little pixel people from every year (the real ones). Each fan you reach joins in and **buys**: the chart rises under you, candle by candle, into a staircase. Climb the chart the community lifted, reach the top, and stomp his screen while the chat floods with "WE'RE STILL HERE". He gets the last word in the banner: "…wait, it's going UP?" This lands the game's real message: the community, not the dev, decides.

- **Defeat:** the screen shatters into coins that rain down; the stall appears; the 2025 tally adds a BOSS bonus, plus a "RUG SURVIVOR" badge.
- **Failure:** losing all hearts sends you to THE COURT as usual; a win resumes at the current phase. Phases 3 and 4 can't kill you by falling (the fall is the story).
- **Performance:** sprites baked at boot; at most 24 candles, 12 projectiles and 10 fans live. The candle floor is a tile row whose heights change, not new physics.
- **Bear Market / daily twists:** in Bear Market the telegraph drops to 0.4 s and phase 2 needs 4 hits. Under "one heart", phases 3–4 still can't kill.
- **Records and audio:** the 2025 speedrun board covers the fight; Time Attack shows a BOSS split. Boss music loop with rising tempo per phase; the reverse-on-rewind music effect plays in phase 3; the chat chant in phase 4 can be an ElevenLabs crowd sample if media gets generated.
- **Lighting showpiece:** green and red candles flood the arena with colour, and the invisible boss in phase 2 only exists as a shadow. Use it for the submission screenshot and clip.
- **Cut lines inside the boss:** if time runs short, drop phase 2 (INTO THIN AIR) first; phases 1, 3 and 4 still tell the story. Phase 4 is the payoff and is never cut.

Tests: a scripted run through all phases with real keys; never possessing still wins phase 2; phases 3–4 can't kill; THE COURT win resumes at the current phase; perf stays under budget at the busiest moment (phase 4 with every fan); the reachability solver passes 2025 with the arena.

## 4b. Piece 2b: troll traps (the level scams you back)

**Inspiration:** *I Wanna Be the Guy*'s traps (apples that fall up, spikes that jump). Ours are **real scams** people fall for, so each one is a joke *and* a lesson.

| Trap | What happens | The scam it parodies | Way out |
|---|---|---|---|
| **Honeypot platform** | You can land on it but can't jump off it (jump just bounces you in place) | Honeypot scam: "you can buy, but you can't sell" | Dash off it |
| **Runaway coins** | A juicy coin row sprints away as you approach | Too-good-to-be-true yield | Only the last coin is real and stays |
| **Phishing checkpoint** | A flag that reads "CHECKP0INT"; touching it drains 10 coins and sends you back to your real last checkpoint | Look-alike phishing site | Real checkpoints are spelled right |
| **Biting giveaway** | A "FREE GIVEAWAY" chest that bites (a mimic) | Fake giveaway that drains you | Pound it from above to open it for real coins |
| **Fake stall** | A drop stall halfway through a level that collapses when you reach it | A fake exit or "claim" page | Keep going: the real stall is at the end |

**Rules, so it's funny and never rage-quit:**
- About 2 traps per year, escalating from 2021 to 2025. **None in the Academy.** None inside the boss arena.
- A trap costs one heart or some coins, **never the run**, and you respawn right next to it.
- Every trap has a subtle tell a careful player can catch the first time (a typo, a wrong shine, a slightly off colour). Fair on the second try.
- The first time a trap gets you, a card pops up: **"SCAMMED: HONEYPOT. Can buy, can't sell."**
- Every trap you fall for is logged in a **Scam Encyclopedia** in the Gallery (a new collectible and replay reason; "Scam-proof": finish a year without falling for any).
- **2026 payoff:** the Kente Seal now *reveals* traps too, so in the year he's finally learned, the lies show up. The story mechanic and the troll mechanic close the loop.
- The reachability solver treats every trap tile as hostile (never part of a required path), so every year stays provably finishable.
- Daily twists and Bear Market keep traps as they are. Time Attack keeps them too (runners learn them).

Tests: each trap triggers and shows its card once; the Encyclopedia saves; the escape works (dash off the honeypot, pound the chest); the solver still passes every year and the no-dash run still passes (a honeypot is never on the only path when dash isn't available); the Seal reveals traps in 2026.

## 5. Piece 3: modes

A **MODES** button on the title (START still plays Story). Plain names and one-line descriptions:

| Mode | Line on the menu | Built from |
|---|---|---|
| **Story** | "Your 2021–2026 journey, year by year." | the current game |
| **Time Attack** | "Race any year against the clock and your best ghost." | ghosts, speedrun boards, LCD splits |
| **Daily Challenge** | "Today's twist on a year. One shared board." | the existing daily twist and board |
| **1v1 Hoops** | "THE COURT: beat a ladder of basketball bots. Keep the streak alive." | THE COURT |

- **Time Attack:** pick a year; no story cards; the timer starts on the first input. The LCD's TIME cell shows the live split against your best (green ahead, red behind) and a "GHOST" chip. Ends on the speedrun board for that year. **Creator ghosts:** each year ships with AOWISEONE's own recorded run as a fixed "creator" ghost, so a first-time player always has someone to race. *(Open decision D2.)*
- **Daily Challenge:** the existing daily mode, moved here and opened from the start.
- **1v1 Hoops:** 5 rungs of bots (speed, shot accuracy, reaction delay, then two "boss" bots with names). A win moves you up; a loss ends the run. Streak shown on the LCD. One new board, `hoops_streak` (14 of 25 boards). *(Open decision D3, the name.)*
- **Not in the jam build:** One Life (all years, one life), Kente Seed (shareable remix: needs real level remixing first, since the daily twists only change rules), Trench Run (endless), Boss Rush. They go on the submission page as the roadmap; no "coming soon" buttons in the game.

Tests: each mode starts from the menu and returns to it; boards submit with the right keys; THE COURT inside Story is unchanged; saves stay compatible.

---

## 6. Piece 4: radiance-cascade lighting

**What it is:** a real-time 2D global illumination technique introduced by Alexander Sannikov (Grinding Gear Games) in 2023. Every emissive pixel lights the scene with soft shadows and bounce colour, with no light sprites and no baking. People have shipped WebGL versions of it, so it doesn't need WebGPU (which still has gaps on Android and Linux).

**Why it fits this game:** the world renders into a buffer of about 300×190 to 480×240 pixels before scaling up. Global illumination costs per pixel, and we have very few pixels.

**How (WebGL2, behind a switch):**
1. Each frame, the world renders as it does now into the low-res buffer, plus a second tiny **emission/occlusion buffer**: solid tiles are occluders; coins, Kente threads, fire, scam messages, the boss's candles and eyes, LEDs and neon signs are emitters with their colour. Emitters are tagged in the sprite bake, not per frame.
2. A distance field from the occluders by jump flooding (log2(size) passes on the tiny buffer).
3. Cascades: about 4 levels. Probe spacing doubles and ray count quadruples per level; each ray marches the distance field over its interval. Merge from the top cascade down.
4. A final pass multiplies the world colour by (ambient + irradiance), adds a little bloom on emitters, and then nearest-neighbour scales to the screen as now.
5. Per-theme ambient: bright years (2021, 2023) stay mostly lit with gentle glow. Night years (2025, 2026, 2027) and the boss arena get dark ambient, so the light really shows.

**Safety rules (performance is rule #1):**
- A Settings toggle "Lighting: Auto / On / Off". Auto turns it on only if WebGL2 is available and a 2-second benchmark at boot keeps the frame under budget.
- At runtime, if the average frame time is over 20 ms for 2 s, it switches off and shows one toast ("Lighting off to keep things smooth"). The Canvas 2D path stays exactly as it is today and is always the fallback.
- No change to gameplay, collision or the solver: lighting is visual only.
- Budget: the lighting passes under 2 ms GPU on an integrated laptop GPU at the jam's typical view size; measured, not guessed.

Tests: the perf test runs with lighting on and off (both under budget in SwiftShader as a worst case, or lighting must auto-disable there); a screenshot test per year with lighting on; the toggle persists.

---

## 7. Piece 5: presentation

- **Submission page:** the first line is the hook ("A platformer about my real four years online: scammed, set up, still here."). Then a 30-second gameplay clip, no logos: possession flight → rewind → the final boss pulling the rug → THE COURT. Then the four modes, the controls, and the roadmap (One Life, Kente Seed, Trench Run).
- **Seeded boards:** AOWISEONE posts real runs on every year's board before the deadline, labelled as the creator's, so no board looks empty. *(D2.)*
- **Cold playtest:** one person who has never seen the game plays on a phone for 3 minutes while someone watches. Fix only what they got stuck on.

---

## 8. Schedule (Lagos time; PT is 9 hours behind)

| When | Work | Ends with |
|---|---|---|
| **15 Dec, evening** | Piece 0: deploy, phone test, post a score | private preview done 15 Dec; publish as the jam entry once AOWISEONE says yes |
| **16 Dec, morning** | Piece 1: judge path (open all, Play → 2021, attract mode) | republish |
| **16 Dec, afternoon → 17 Dec, 15:00** | Piece 2: THE MARKET, phases 1, 3, 4 first, then 2; tests | republish, or cut phase 2, or ship without the boss |
| **17 Dec, 15:00 → 21:00** | Piece 2b: troll traps + Scam Encyclopedia | republish |
| **17 Dec, night** | Piece 3: modes menu, Time Attack, Daily slot (Hoops ladder only if time) | republish |
| **18 Dec, morning** | Piece 4: lighting on the boss arena and the night years first | republish at 18 Dec 14:00 or ship Off |
| **18 Dec, afternoon** | Piece 5: page, clip, seeded boards, cold playtest fixes | republish |
| **18 Dec, 21:00 Lagos (noon PT)** | **Feature freeze.** Only bug fixes | — |
| **19 Dec, 08:59 Lagos** | Entries close | the last published build is judged |

After every piece, run the full `npm test` (plus new tests), check performance, and republish. A piece that isn't green doesn't ship.

---

## 9. Open decisions (AOWISEONE's call)

- **D1. Jam build unlocks:** open every year and mode from the start for everyone (recommended), or keep earned unlocks with a visible "Unlock all" button?
- **D2. Creator ghosts and board runs:** ship your own runs as a "creator" ghost in Time Attack and post real scores on the boards, clearly labelled as yours? (Recommended: yes.)
- **D3. Name:** "1v1 Hoops" with "THE COURT" as subtitle (recommended), or keep "THE COURT" alone?
- **D4. The boss:** decided: THE MARKET as a shapeshifting parody boss (celebrity launch, into thin air, livestream sell-off, comeback climb), archetypes only.
- **D5. Lighting default:** Auto (recommended), or On for everyone that supports it?

---

## 10. Approaches considered

- **More modes first** (the original ask). Rejected as the first move: the council found the depth already exists but judges can't see it, so the judge path comes first and modes put existing systems on the menu.
- **A new engine or WebGPU rewrite.** Rejected: it throws away the tuned jump feel, the solver and the tests three days from the deadline.
- **Falling-sand world** (every pixel simulated, Noita-style). Rejected for the jam: it breaks tile collision, the reachability solver and phone frame rates. A strong post-jam idea (a "liquidation" level that literally crumbles).
- **In-browser AI scammers** (a small local model writing DMs live). Rejected for the jam: hundreds of MB to download on phones.
- **Kente Seed now.** Rejected for the jam: daily twists only change rules, so a seed can't remix a level until a real remix generator exists.
- **Real names in the parody boss** (a named celebrity, the real teen streamer). Rejected: one case is an unproven allegation (defamation risk) and the other is a doxxed minor. Unnamed archetypes keep the joke.
- **Chosen:** judge path → signature parody final boss → troll traps → modes from existing systems → lighting as a switchable layer.

---

## 11. Post-jam roadmap
One Life, Kente Seed (real remixes plus share codes), Trench Run (endless), a falling-sand "liquidation" level, Boss Rush once there are three or more bosses, an in-browser AI scam-DM experiment.
