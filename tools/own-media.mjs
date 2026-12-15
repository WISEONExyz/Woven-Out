#!/usr/bin/env node
// Your own voice and your own artwork, no paid services.
//
//   npm run media:list      writes media-inbox/RECORDING-LIST.md (+ lines.json): every line the game can voice,
//                           numbered, most important first, and every artwork slot with its file name
//   npm run media:import    takes media-inbox/voice/<number>.<m4a|mp3|wav|...> and media-inbox/art/<slot>.<png|jpg|...>,
//                           copies the voice files and pixelates the art into public/media/, and updates manifest.json
//
// Flags: --inbox=<dir> (default media-inbox)  --out=<dir> (default public/media)  --detail (art at 2× size, more colours)
// Skipped lines stay silent and skipped slots keep their pixel stand-ins, so any amount helps.
// media-inbox/ is git-ignored. Nothing here talks to the network.
import fs from 'node:fs';
import path from 'node:path';
import { LEVELS, TUTORIAL, SECRET, CLOTH_MESSAGE } from '../src/levels.js';
import { voiceKey, voiceLines, speakable, imageJobs, BOSS_LINES, MARKET_LINES, HOOPS_FOES, hoopsCall, HOOPS_OVER } from '../src/media-catalog.js';

const args = process.argv.slice(2), cmd = args.find((a) => !a.startsWith('--')) || 'help';
const opt = (k, d) => { const a = args.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const INBOX = path.resolve(opt('inbox', 'media-inbox')), OUT = path.resolve(opt('out', path.join('public', 'media')));
const DETAIL = args.includes('--detail');
const AUDIO = ['.m4a', '.mp3', '.wav', '.aac', '.ogg', '.opus', '.webm'], IMAGE = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.tif', '.tiff'];
const SAFARI_RISK = ['.ogg', '.opus', '.webm'];   // older iPhones can't decode these; m4a / mp3 / wav play everywhere

// ---- the recording list: sections in priority order --------------------------------------------------------------
function sections() {
  const S = [], sec = (title, note) => { const s = { title, note, lines: [] }; S.push(s); return s; };
  const add = (s, speaker, text, as) => { if (text) s.lines.push({ speaker, text, as }); };
  const name = (L) => (L.id === 0 ? 'Trenches Academy' : L.id === 100 ? '2027' : L.title || `Chapter ${L.id}`);
  const all = [TUTORIAL, ...LEVELS, SECRET];

  const a = sec('1. Start here (the boot chant and the story cards)', 'Your own voice. This is the part players hear most.');
  add(a, 'me', 'WISE-ONE!', 'the boot chant: shout it, like a console logo');
  for (const L of [...LEVELS, SECRET, TUTORIAL]) (L.story || []).forEach((t, i) => add(a, 'me', t, `${name(L)}, story card ${i + 1}`));

  const b = sec('2. The bosses', 'Play the characters: THE SPACE host and THE MARKET are over-the-top; your replies are calm.');
  add(b, 'boss', BOSS_LINES.live, 'THE SPACE host (2023), accusing you live');
  BOSS_LINES.quotes.forEach((t) => add(b, 'me', t, 'you, answering THE SPACE'));
  for (const v of Object.values(MARKET_LINES)) [v].flat().forEach((t) => add(b, v === MARKET_LINES.fans ? 'npc' : 'market', t, v === MARKET_LINES.fans ? 'the fans in the pit, together' : 'THE MARKET (2025): a cocky hype-man livestreamer'));

  const c = sec('3. The finale (2026): you and 2021 you', '"2021 you" is younger and unsure: a lighter, hopeful voice.');
  add(c, 'kid', 'Hey! Over here. Is this the place?', '2021 you');
  for (const L of all) {
    if (L.kidLines) for (const v of Object.values(L.kidLines)) [v].flat().forEach((t) => add(c, v === L.kidLines.took ? 'me' : 'kid', t, v === L.kidLines.took ? 'you' : '2021 you'));
    if (Array.isArray(L.finale)) L.finale.forEach(([who, t]) => add(c, who, t, who === 'kid' ? '2021 you' : 'you'));
  }
  if (CLOTH_MESSAGE) add(c, 'me', CLOTH_MESSAGE, 'the message hidden in the stitched cloth');

  const d = sec('4. Signs and vaults (your voice)', 'Short tips read as you pass a sign.');
  for (const L of all) { (L.signs || []).forEach((t) => add(d, 'me', t, `sign, ${name(L)}`)); if (L.vault) add(d, 'me', L.vault.lore, `vault, ${name(L)}`); }

  const e = sec('5. People you meet', 'Give each one a slightly different voice, or ask friends to read them.');
  for (const L of all) (L.npcs || []).forEach((n) => n.lines.forEach((t) => add(e, 'npc_' + n.sprite, t, `${n.name || n.sprite}, ${name(L)}`)));

  const f = sec('6. The Academy coach and the 2026 Seal', 'A clear teacher voice. Keyboard and touch versions are separate lines: phones play the touch one.');
  for (const L of all) {
    (L.lessons || []).forEach((l) => { add(f, 'coach', l.text, `lesson: ${l.title} (keyboard)`); add(f, 'coach', l.touch, `lesson: ${l.title} (touch)`); });
    if (L.finale && !Array.isArray(L.finale)) add(f, 'coach', L.finale.text, 'Academy: graduation');
    (L.msgs || []).forEach((m) => add(f, 'coach', m.truth, `the Seal decrypts a scam message, ${name(L)}`));
  }

  const g = sec('7. 1v1 Hoops announcer', 'Arena announcer energy.');
  HOOPS_FOES.forEach((x) => add(g, 'announcer', hoopsCall(x), 'Hoops announcer'));
  add(g, 'announcer', HOOPS_OVER, 'Hoops announcer, end of a run');

  // number every line once (first section wins) and catch anything the game voices that no section listed
  const seen = new Set(), known = new Map(voiceLines(LEVELS, TUTORIAL, { SECRET, CLOTH_MESSAGE }).map((l) => [l.id, l]));
  for (const s of S) s.lines = s.lines.filter((l) => { l.id = voiceKey(l.speaker, l.text); if (seen.has(l.id) || !known.has(l.id)) return false; seen.add(l.id); return true; });
  const rest = [...known.values()].filter((l) => !seen.has(l.id));
  if (rest.length) { const o = sec('8. Other lines', ''); rest.forEach((l) => o.lines.push({ ...l, as: l.speaker })); }
  let n = 0; for (const s of S) for (const l of s.lines) l.n = ++n;
  return S;
}

function list() {
  const S = sections(), pad = (n) => String(n).padStart(3, '0');
  const lines = {}, md = [];
  md.push('# Woven Out: recording list', '',
    'Record each line as its own file and name it with the line number: `001.m4a`, `002.m4a`, ... Put the files in',
    '`media-inbox/voice/`, then run `npm run media:import` and `npm run build`. Lines you skip stay silent, so start with',
    'section 1 and stop whenever you like.', '',
    'Tips: a quiet room, phone 20-30 cm from your mouth, start speaking right after you press record and stop right after',
    'the line (the game plays the whole file). Phone voice memos (.m4a) are perfect; .mp3 and .wav work too. WhatsApp',
    'voice notes (.opus/.ogg) may not play on older iPhones. Where the text shows a symbol, say the words in [brackets].', '');
  for (const s of S) {
    md.push(`## ${s.title}`, '', ...(s.note ? [s.note, ''] : []));
    for (const l of s.lines) {
      const say = speakable(l.text).replace(/\s+/g, ' ').trim(), shown = l.text.replace(/\s+/g, ' ').trim();
      md.push(`- **${pad(l.n)}** (${l.as}): ${shown}${say !== shown ? ` [say: ${say}]` : ''}`);
      lines[pad(l.n)] = { id: l.id, speaker: l.speaker, text: l.text };
    }
    md.push('');
  }
  md.push('## Artwork', '',
    'Put your own pictures in `media-inbox/art/`, named after the slot (`nft-1-0.png`, `story-2.jpg`, `title.png`, ...), then',
    'run `npm run media:import`. Each is cropped to fill and turned into pixel art at the size shown (add `--detail` for',
    'twice the size). Slots you skip keep the game\'s own pixel art. Only use pictures you made or have the rights to.', '');
  for (const j of imageJobs(LEVELS)) {
    const what = j.kind === 'nft' ? `Gallery artwork: ${(([, l, i]) => LEVELS.find((L) => String(L.id) === l).nfts[+i].name)(j.id.split('-'))}` : j.kind === 'story' ? (j.id === 'story-0' ? 'story card picture: Trenches Academy' : `story card picture: ${LEVELS.find((L) => `story-${L.id}` === j.id)?.title || j.id}`) : 'title screen key art';
    md.push(`- \`${j.id}\`: ${what} (${j.out[0]}×${j.out[1]} px)`);
  }
  fs.mkdirSync(path.join(INBOX, 'voice'), { recursive: true }); fs.mkdirSync(path.join(INBOX, 'art'), { recursive: true });
  fs.writeFileSync(path.join(INBOX, 'RECORDING-LIST.md'), md.join('\n') + '\n');
  fs.writeFileSync(path.join(INBOX, 'lines.json'), JSON.stringify(lines, null, 1));
  const total = S.reduce((n, s) => n + s.lines.length, 0);
  console.log(`Wrote ${path.relative(process.cwd(), path.join(INBOX, 'RECORDING-LIST.md'))}: ${total} lines in ${S.length} sections (section 1: ${S[0].lines.length} lines), ${imageJobs(LEVELS).length} artwork slots.`);
}

async function importAll() {
  const MAN = path.join(OUT, 'manifest.json');
  const manifest = fs.existsSync(MAN) ? JSON.parse(fs.readFileSync(MAN, 'utf8')) : {};
  for (const k of ['voice', 'sfx', 'music', 'images', 'credits']) manifest[k] ||= {};
  const warn = [], files = (d, exts) => (fs.existsSync(d) ? fs.readdirSync(d).filter((f) => exts.includes(path.extname(f).toLowerCase())) : []);
  const other = (d, exts) => (fs.existsSync(d) ? fs.readdirSync(d).filter((f) => !f.startsWith('.') && !exts.includes(path.extname(f).toLowerCase())) : []);

  // voice
  const mapFile = path.join(INBOX, 'lines.json');
  const map = fs.existsSync(mapFile) ? JSON.parse(fs.readFileSync(mapFile, 'utf8')) : null;
  const live = new Set(voiceLines(LEVELS, TUTORIAL, { SECRET, CLOTH_MESSAGE }).map((l) => l.id));
  let nv = 0;
  const vfiles = files(path.join(INBOX, 'voice'), AUDIO);
  if (vfiles.length && !map) { console.error('media-inbox/lines.json is missing: run `npm run media:list` first (it numbers the lines).'); process.exit(1); }
  for (const f of vfiles) {
    const num = (path.basename(f, path.extname(f)).match(/^\d+/) || [''])[0].padStart(3, '0'), ext = path.extname(f).toLowerCase();
    const l = map[num];
    if (!l) { warn.push(`${f}: no line ${num} in the list`); continue; }
    if (!live.has(l.id)) { warn.push(`${f}: line ${num} has changed in the game since the list was made ("${l.text.slice(0, 40)}…"); run media:list and check the number`); continue; }
    const src = path.join(INBOX, 'voice', f), size = fs.statSync(src).size;
    if (size < 1000) { warn.push(`${f}: looks empty (${size} bytes)`); continue; }
    if (size > 2e6) warn.push(`${f}: ${(size / 1e6).toFixed(1)} MB is large for one line; .m4a or .mp3 keeps the game small`);
    if (SAFARI_RISK.includes(ext)) warn.push(`${f}: ${ext} may not play on older iPhones; .m4a or .mp3 is safer`);
    for (const e of AUDIO) { const old = path.join(OUT, 'voice', l.id + e); if (e !== ext && fs.existsSync(old)) fs.rmSync(old); }
    const rel = `voice/${l.id}${ext}`;
    fs.mkdirSync(path.join(OUT, 'voice'), { recursive: true }); fs.copyFileSync(src, path.join(OUT, rel));
    manifest.voice[l.id] = rel; nv++;
  }
  other(path.join(INBOX, 'voice'), AUDIO).forEach((f) => warn.push(`${f}: not an audio file the game can play (use .m4a, .mp3 or .wav)`));

  // art
  const jobs = new Map(imageJobs(LEVELS).map((j) => [j.id, j]));
  let na = 0;
  const afiles = files(path.join(INBOX, 'art'), IMAGE);
  const sharp = afiles.length ? (await import('sharp')).default : null;
  for (const f of afiles) {
    const id = path.basename(f, path.extname(f)).toLowerCase(), j = jobs.get(id);
    if (!j) { warn.push(`${f}: no artwork slot "${id}" (see the Artwork list)`); continue; }
    const k = DETAIL ? 2 : 1, [w, h] = j.out;
    try {
      const png = await sharp(path.join(INBOX, 'art', f)).rotate().flatten({ background: '#130B20' }).resize(w * k, h * k, { fit: 'cover', kernel: 'lanczos3' })
        .png({ palette: true, colors: Math.min(256, j.colors * k), dither: 0.6 }).toBuffer();
      fs.mkdirSync(path.join(OUT, 'img'), { recursive: true }); fs.writeFileSync(path.join(OUT, `img/${id}.png`), png);
      manifest.images[id] = `img/${id}.png`; na++;
    } catch (e) { warn.push(`${f}: could not read the image (${e.message.split('\n')[0]})`); }
  }
  other(path.join(INBOX, 'art'), IMAGE).forEach((f) => warn.push(`${f}: not an image file`));

  if (nv) manifest.credits.ownVoice = true;
  if (na) manifest.credits.ownArt = true;
  if (nv || na) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(MAN, JSON.stringify(manifest, null, 2)); }
  warn.forEach((w) => console.log('  ! ' + w));
  const total = Object.keys(manifest.voice).length;
  console.log(`Imported ${nv} voice line(s) and ${na} artwork(s). The game now has ${total} voiced line(s) of ${live.size} and ${Object.keys(manifest.images).length} picture(s).${nv || na ? ' Run npm run build to ship them.' : ''}`);
}

if (cmd === 'list') list();
else if (cmd === 'import') await importAll();
else console.log('Usage: node tools/own-media.mjs list | import  [--inbox=dir] [--out=dir] [--detail]');
