# Woven Out: jam submission (draft for AOWISEONE)

Draft text for the game's OpenGame page and the Game Jam #1 form. **Nothing here has been sent.** Publishing or entering the jam needs AOWISEONE's clear yes on the build, the title and these words (CLAUDE.md). No crypto words anywhere on the page (AGENTS.md, Content rules): `npm run test:submission` checks the fields below (lengths and banned words).

## Page fields

**Title:** Woven Out

**Tagline:**
A true story. Possess the scammers. Rewind your mistakes.

**Description** (OpenGame takes 40 to 1000 characters):
<!-- description:start -->
Woven Out is a true story. In August 2021, AOWISEONE won ₦2,000 in an online giveaway. The next five years brought fake DMs, a fake version of him and "unlock fees". This is that story, one playable year at a time from 2021 to 2026, each year opening in his own words.

You don't just dodge the scammers. Dash into one and take over the account: walk in disguise, fly a scam DM through doors only scammers can open, fire a fee dealer's fees back at the rest. Fell for it? Hold R to rewind time, even mid-fall. Lose your last heart and you play 1v1 streetball against the fake you to win your name back. Then face THE MARKET, a parody headliner who drops the floor out from under you.

Pixel art lit in real time by radiance cascades, a global illumination technique rarely seen in a browser game. Fully voiced with ElevenLabs. Story, Time Attack, Daily Challenge and a Hoops ladder, at 60 fps on an ordinary laptop or phone.
<!-- description:end -->

**Controls** (for the page, if there is room, or a pinned comment):
- Move: arrows or A/D. Jump: Space, W or ↑ (press again in the air to double jump).
- Dash: Shift or X (8 directions). Dash INTO a scammer to take over their account.
- Ground pound: ↓ in the air. Rewind: hold R.
- Phone: the handheld's own D-pad and A / B / R buttons. Gamepad works too.

**Roadmap** (after the jam; not in the game): One Life (every year, one life), Kente Seed (shareable level remixes), Trench Run (endless), Boss Rush.

## Jam form

| Field | Value | Flag |
| --- | --- | --- |
| Track | Platformer | `--track platformer` |
| Models used | Claude, Claude Code, ElevenLabs (**AOWISEONE: add any other tool you used**, e.g. Cursor) | `--models claude,claude-code,elevenlabs` |
| Gamepad | yes | `--controller yes` |
| Players | single | `--players single` |
| Sponsor track | Best use of the ElevenLabs API | `--sponsor elevenlabs` |
| Sponsor email | the email of **your** ElevenLabs account (only you can give it) | `--sponsor-email elevenlabs=…` |
| fal / Meshy | not entered (no fal art was generated; no 3D) | |

**ElevenLabs evidence** ("What ElevenLabs did", up to 2000 characters):
<!-- evidence:start -->
Every spoken word in Woven Out is ElevenLabs text-to-speech: 149 lines, cast from stock voices so each character keeps one voice for the whole game. The narrator (Chris) reads every year's story cards; 2021 you (Harry) walks beside you in the finale and talks back; the coach (Sarah) runs the training Academy; THE SPACE (Callum) and THE MARKET (Charlie) taunt you through their boss fights; an announcer (Brian) calls every rung of the 1v1 Hoops ladder; and six townsfolk have their own voices (Lily, Will, Roger, Daniel, Eric, River). The boot screen shouts "WISE-ONE!".

The voices are part of how it plays, not only how it sounds. The game's music ducks under every line so no word is lost. THE MARKET's lines announce each phase change, so you hear the pulled rug coming before the floor drops, and in the finale the younger you talks to you as you walk him past the scams he fell for. A true story read aloud lands differently from text on a card: the voices turn the story cards into a story.

The lines are generated at build time from one catalog (src/media-catalog.js, tools/elevenlabs.mjs) into small MP3 files with a manifest. No key ships in the game and nothing calls the API at runtime, so it works offline and loads fast. Without the files the game falls back to its own synthesised sound.
<!-- evidence:end -->

## The 30-second clip

`npm run build && npm run clip` plays the real build with real key presses and writes `clip-out/woven-out-clip.webm` (1280×720, about 27 s, no audio, no logos) plus a still per scene. Scenes: the 2021 story card → dashing into a scam DM and flying the 2023 canyon → a fall undone with Rewind, then the jump made → THE MARKET's green candles, then the pulled rug rewound → THE COURT → the title. Each scene is checked: a take where something didn't happen fails, so rerun it.

The OpenGame page has no video field; the clip is for posts (X and others want MP4: convert with any full ffmpeg, `ffmpeg -i clip-out/woven-out-clip.webm -c:v libx264 -pix_fmt yuv420p -movflags +faststart woven-out-clip.mp4`). OpenGame draws the page banner from the game's own frames (`--banner-style directed` or `classic`).

## Still to do by AOWISEONE

1. **Seeded boards (D2):** play each year in Time Attack on the published game so no board is empty. Your real runs only; nobody may post runs in your name. Then, for the creator ghosts, run `copy(__trenches.exportGhosts())` in the browser console and paste it into `src/creator-ghosts.json` (see AGENTS.md, Modes).
2. **Cold playtest:** someone who has never seen the game plays on a phone for 3 minutes while you watch. Note only where they got stuck.
3. **Say yes** to the build, the title "Woven Out" and these words, then publish as the jam entry (`opengame publish --track platformer --models … --sponsor elevenlabs --sponsor-email elevenlabs=… --evidence-elevenlabs "…" --controller yes --keep-words --json` once review passes).
