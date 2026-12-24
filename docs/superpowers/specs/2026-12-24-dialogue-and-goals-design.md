# Readable dialogue and clear goals

Status: written up for AOWISEONE's review, 24 Dec 2026. Nothing here is built yet.

## Why

AOWISEONE's feedback: signs and dialogue feel crowded, some lines never finish because players can't stop with everything going on, and players should know what each level needs up front rather than having to go back.

Success: a player who never stops running still gets each line they triggered in full, and starts every year knowing how to finish it and what the seal needs.

## How it works today

- A character's bubble shows only within 46 px (about 3 tiles); a sign's within 40 px.
- Characters change line every 2.6 s, whatever the line's length (`world.js`, `case 'npc'`).
- A new voice line stops the one playing (`media.js`, `say()`).
- Twelve neighbouring pairs of signs/characters are under 10 tiles apart; six of those are under 6.
- The vault's requirement (`L.vault.need`) is first shown at the vault, next to the stall. The vault is optional.

## Goals

1. Every line that starts can be read and heard in full while moving.
2. One story line at a time.
3. Finish condition, optional goals and seal requirement are shown before play, and can be checked during play.

## Non-goals

- No changes to level terrain, enemies, jumps, difficulty or the vault rules.
- No rewritten or re-recorded lines: voice files are matched by exact text, and the voice cast is locked.
- Nothing becomes mandatory that is optional today.

## What would make it a failure

- Dialogue that stops play, or a caption that hides the player, a hazard or a touch control.
- Dialogue lagging far behind the place it is about.
- Any drop below the 60 fps budget (4 ms average in `test:perf`).

## Approaches considered

| Approach | Trade-off |
| --- | --- |
| **A. Lines finish in a caption strip, signs spaced out, goals card (chosen)** | Works at running speed; needs a small dialogue queue |
| B. Pause the game for each line | Every line is read, but chases, buses and jumps are broken up |
| C. Only move the signs and lengthen the timers | Smallest change, but lines still vanish when the player runs on |

AOWISEONE was shown A with the game still moving during dialogue, and asked for it to be written up.

## Design

### 1. Lines finish

- One dialogue queue for sign, character and story lines. It decides which line is current; bubble, caption and voice all follow it.
- Near the speaker, the line is in its bubble as now. Once the player leaves range, the same line moves to a caption strip with the speaker's name, until it is done.
- A line is done when its voice clip ends or its reading time has passed, whichever is later. Reading time: 1.2 s + 0.06 s per character, at least 2 s. With no voice or sound off, reading time alone applies.
- A character says each of their lines once per visit, then rests on the last one. No looping.
- A waiting line is dropped if the player is more than 25 tiles past its speaker when its turn comes. A line that has started is never dropped for distance.
- Move and danger signs go ahead of waiting story lines. They show their own bubble at once, but do not cut off a voice that is playing.
- THE SPACE, THE MARKET, THE COURT and the finale keep their own dialogue timing. Entering one clears the queue.
- Rewinding, falling or restarting does not replay finished lines within the same attempt at a year. Restarting the year resets them.
- The Legend's gift, tied today to his second line, is still given when that line starts.

### 2. Caption strip

- Drawn with the other crisp text, near the bottom of the game view, at most two lines, dark backing. It never covers shell controls.
- Place names and live-chat lines share that area: a place name waits for the current caption, and in the 2025 live section the caption sits above the chat.
- At most one pop-up message shows while a caption is up.

### 3. Spacing

- Signs and characters at least 10 tiles apart, away from enemies and jump take-offs where possible.
- Move the signs and characters, not the ground, so saved times and ghosts stay valid (no `layout` bump).
- A sign stays before the thing it explains. If 10 tiles is impossible, 8 is the floor and the test lists the exception with its reason.
- Pairs to fix (tiles): 2021 149/156. 2023 5/10, 10/17, 151/153. Feb 2024 4/7. 2024 86/88, 139/145, 286/291. 2025 42/45. 2026 4/7, 7/9, 180/187.
- 2026's opening is the tight one: rewinds end at tile 24, so its three signs must come before that. The Lecturer moves to after it.

### 4. Goals card

Shown after the story cards, on the same screen style, before play starts. Continue with the usual button.

```
2023 · FIXXIES SEASON
 Finish    Reach the stall
 Optional  Find 3 lost artworks
 Seal      2 lost artworks in this run
```

- "Finish" names the big obstacle where there is one, for example 2025: beat THE MARKET, then reach the stall. 2025 and 2026 also say that tolls cost coins.
- The seal line reuses `L.vault.need`, and says "Optional" in its own words, so nobody thinks it blocks the ending.
- Skipped in Time Attack, the Daily Challenge, the Academy and the title demos. A restart of the same year goes straight to play.

### 5. Progress during play

- The pause menu lists the same goals with live state: artworks found this run, and whether the seal's requirement is met right now (from `L.vault.test`).
- When the requirement is first met: "Seal ready: take it to the vault".
- Feb 2024 and 2026 need no hits in the last 30 steps, so their requirement can be lost again. For those two, no "ready" message; the pause menu shows the current state.

## Constraints

- No crypto words in new text (AGENTS.md, Content rules). Existing palette and container units.
- Saves unchanged; no new save field needed.
- No canvases or gradients created in the frame loop; wrapped caption text is measured once per line.

## Tests

- New browser test: run past a character without stopping and the line still completes; two lines close together do not overlap; a stale line is dropped; the goals card shows, and is skipped where listed; the pause menu's state changes.
- New Node check: the 10-tile spacing rule with its listed exceptions.
- Mobile test: the caption covers no control in portrait or landscape.
- Existing tests that step through story cards need the extra card. Then the full `npm test`, both reach runs included, and AGENTS.md updated.

## Left to the builder

Exact new tile for each sign, caption styling, and where the queue lives in the code. The numbers above (10 tiles, 25 tiles, reading time) are starting values to tune by playing.
