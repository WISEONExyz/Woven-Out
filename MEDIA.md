# Generated media: ElevenLabs and fal

Woven Out ships with procedural chiptune, synth sounds and pixel art, so it always runs.
When you generate media with the scripts below, the game finds `public/media/manifest.json` and uses
the files instead. Nothing is called at runtime: the files are made on your machine and built into the game,
so API keys never reach players, and the first frame renders offline (an OpenGame review requirement).

## 0. Free: your own voice and your own artwork

No keys, no network. Lines you skip stay silent and slots you skip keep the game's pixel art, so any amount helps.

```bash
npm run media:list      # writes media-inbox/RECORDING-LIST.md: every line, numbered, most important first, + the art slots
# record line 001 as 001.m4a, 002 as 002.m4a ... into media-inbox/voice/ (phone voice memos are perfect; .mp3/.wav too)
# put pictures in media-inbox/art/ named after the slot: nft-1-0.png (Lost Souls #1), story-2.jpg, title.png ...
npm run media:import    # copies the voice files, pixelates the art (--detail = 2x size), updates public/media/manifest.json
npm run build
```

- Section 1 of the list (24 lines: the "WISE-ONE!" boot chant and every story card) is the part players hear most.
- `media-inbox/` is git-ignored; what ships is `public/media/`. `lines.json` there remembers which number is which
  line: if a line's text changes later, import refuses that old recording and says so (run `media:list` again).
- .opus/.ogg (WhatsApp voice notes) import with a warning: older iPhones can't play them.
- The title screen credits "Voice: AOWISEONE" / "Artwork: AOWISEONE" (`credits.ownVoice` / `ownArt`).
- Only use pictures you made or have the rights to. Test: `npm run test:import` (in a temp folder).

## 1. ElevenLabs: voice, sound and a soundtrack that reacts to play

```bash
# put ELEVENLABS_API_KEY and the voice ids in .env (copy .env.example); never commit it
node tools/elevenlabs.mjs voices         # list your voices and their ids
export ELEVEN_VOICE_ME=...               # WiseOne + narrator: best of all, your own cloned voice
export ELEVEN_VOICE_KID=...              # 2021 you (younger, unsure)
export ELEVEN_VOICE_COACH=...            # Trenches Academy coach
export ELEVEN_VOICE_BOSS=...             # THE SPACE
export ELEVEN_VOICE_MARKET=...           # THE MARKET, the 2025 final boss: a hype-man livestreamer (else the BOSS voice)
export ELEVEN_VOICE_ANNOUNCER=...        # 1v1 Hoops announcer (else the COACH voice)
export ELEVEN_VOICE_NPC=...              # everyone else (or ELEVEN_VOICE_NPC_HOST, _DEV, _APE, _LEGEND, _MYSTIC, _GRANDMA)
npm run media:dry                        # see every line / prompt and the character count first
node tools/elevenlabs.mjs all            # voice (149 lines, ~7.7k chars) + the sfx + 12 music loops
npm run build
```

What it changes in the game:
- **Your story, in your voice.** Every story card, sign and finale line is narrated as WiseOne. With your own
  cloned voice (Instant Voice Cloning), the game is literally you telling your journey.
- **2021 you talks back** in the finale, unsure and hopeful, while you clear the scams in his way.
- **The Academy coach** reads each lesson as it comes up (touch wording on phones).
- **THE SPACE goes live** with a voiced accusation; each mic you hit plays your reply.
- **THE MARKET talks the whole fight** ("TRUST ME, FAM. WE'RE GOING TO 30 MILLION." … "SUCKERS!" … "…wait, it's going UP?"),
  the fans answer "We're still here.", and its own hype loop plays (the boss loop if it isn't generated).
- **1v1 Hoops** has an announcer calling each opponent up the ladder.
- **A soundtrack per chapter** (Lagos-sunset Afrobeats chiptune in 2021, tense purple synths for The Setup,
  lo-fi for 2026), plus boss, title and finale loops, all instrumental.
- **The music reacts to play** (works on generated loops; the filters also colour the chiptune):
  - Bear market: the song slows and sinks under a low-pass. Bull run: it speeds up.
  - Hold Revert: the music plays **backwards** while time rewinds.
  - A fall tape-stops the track.
  - Possess a scammer: the music squeezes through a tinny phone speaker (you are inside their account).
  - When 2021 you gets scammed, the world goes muffled and slow for a moment.
  - Voices duck the music while they speak.
- **Signature sounds** replace the synth versions: account takeover, rewind whoosh, wallet drain, NFT
  discovery, THE SPACE stinger, the Emberhold dragon roar.

## 2. fal: the art that the story is about

```bash
npm i -D sharp                           # once: the pixel filter
# put FAL_KEY in .env (copy .env.example)
node tools/fal.mjs all --dry             # check prompts
node tools/fal.mjs all                   # 18 lost artworks + 7 story illustrations + title key art (26 images)
npm run build
```

Model: `FAL_MODEL` (default `fal-ai/flux/schnell`). Each image is pixelated and palette-reduced so it sits
in the game's style, then stored as a tiny PNG and scaled up with nearest-neighbour.

What it changes:
- **The 18 lost artworks become real pieces**, named after your actual collections, in the Gallery
  *and* as the floating pickups you chase in each level.
- **Story cards get an illustration** behind the text for every chapter and the Academy.
- **Title key art**: WiseOne climbing out of the trench at sunrise.

Tip: `--only=nft-1-0,story-3` regenerates single images; `--force` regenerates everything;
`--keep-raw` also saves the full-size originals to `media-raw/` (not shipped).

## 3. Meshy

Meshy's track judges 3D models "under a camera you do not control". This game is a 2D side-scroller, so
Meshy fits **Emberhold** (Three.js, free camera) far better: the knight, the dragon and town props as Meshy
GLB models. Entrants can still get a month of Meshy Pro for $1 with API access.

## How it fits together

| File | Role |
| --- | --- |
| `src/media-catalog.js` | The single list of every line, sound, track and image (shared by the scripts and the game). `voiceKey(speaker, text)` names each voice file |
| `src/media.js` | Loads the manifest, plays voice / sfx / music through the game's audio buses, runs the adaptive music effects each frame, serves images |
| `tools/elevenlabs.mjs`, `tools/fal.mjs` | Generators. Skip files that already exist; merge into `public/media/manifest.json` |
| `tests/media.mjs` | Serves stand-in files and checks every integration point (voice, sfx, loops, reverse, filters, art) |

If you edit any text in `src/levels.js`, re-run `node tools/elevenlabs.mjs voice`: only the changed lines are generated.

## For the jam entry

Select the ElevenLabs and fal sponsor tracks. Suggested description lines:
- *ElevenLabs:* "The whole story is narrated in the creator's own cloned voice; 2021-me speaks back in the finale.
  The soundtrack is generated per chapter and reacts to play: it plays backwards when you rewind time, sinks in a
  bear market, tape-stops when you fall, and squeezes through a phone speaker when you possess a scammer."
- *fal:* "Every lost artwork you hunt is a fal-generated artwork based on my real collections, pixelated to match the
  game, shown in-world and in the Gallery; every chapter's story card is illustrated."
