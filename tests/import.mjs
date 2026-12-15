// Own media (tools/own-media.mjs): the recording list numbers every voiced line, and import turns numbered recordings
// and slot-named pictures into public/media files + manifest entries the game already reads (test:media covers playback).
// Runs in Node in a temp folder; never touches media-inbox/ or public/media/.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';
import { LEVELS, TUTORIAL, SECRET, CLOTH_MESSAGE } from '../src/levels.js';
import { voiceKey, voiceLines } from '../src/media-catalog.js';

let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) fails++; };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'own-media-')), inbox = path.join(tmp, 'inbox'), out = path.join(tmp, 'out');
const run = (...a) => spawnSync(process.execPath, ['tools/own-media.mjs', ...a, `--inbox=${inbox}`, `--out=${out}`], { encoding: 'utf8' });
const wav = (sec) => { const sr = 8000, n = sr * sec, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; };

try {
  // the list
  const r1 = run('list');
  check(r1.status === 0, 'media:list runs');
  const md = fs.readFileSync(path.join(inbox, 'RECORDING-LIST.md'), 'utf8'), map = JSON.parse(fs.readFileSync(path.join(inbox, 'lines.json'), 'utf8'));
  const live = voiceLines(LEVELS, TUTORIAL, { SECRET, CLOTH_MESSAGE });
  check(Object.keys(map).length === live.length && live.every((l) => Object.values(map).some((m) => m.id === l.id)), `every voiced line is numbered once (${live.length})`);
  check(map['001'].text === 'WISE-ONE!' && map['002'].id === voiceKey('me', LEVELS[0].story[0]), 'the boot chant comes first, then the first story card');
  check(md.includes('[say: ') && md.includes('`nft-1-0`') && md.includes('`title`'), 'the list spells out symbols and names every artwork slot');
  check(!/\b(nfts?|crypto|bitcoin|wallets?|airdrops?|tokens?|blockchains?)\b/i.test(md.replace(/nft-\d-\d/g, '')), 'no banned words in the recording list');

  // recordings and pictures
  fs.writeFileSync(path.join(inbox, 'voice', '001.wav'), wav(0.5));
  fs.writeFileSync(path.join(inbox, 'voice', '2.m4a'), wav(0.5));            // unpadded number, any audio extension
  fs.writeFileSync(path.join(inbox, 'voice', '003.opus'), wav(0.5));         // plays, with an iPhone warning
  fs.writeFileSync(path.join(inbox, 'voice', '004.wav'), Buffer.alloc(100)); // empty take
  fs.writeFileSync(path.join(inbox, 'voice', '999.wav'), wav(0.5));          // no such line
  fs.writeFileSync(path.join(inbox, 'voice', 'notes.txt'), 'x');
  const stale = JSON.parse(JSON.stringify(map)); stale['005'].id = 'me-00000000'; fs.writeFileSync(path.join(inbox, 'lines.json'), JSON.stringify(stale));
  fs.writeFileSync(path.join(inbox, 'voice', '005.wav'), wav(0.5));          // the line's text changed since the list
  await sharp({ create: { width: 600, height: 400, channels: 3, background: '#d04020' } }).png().toFile(path.join(inbox, 'art', 'nft-1-0.png'));
  await sharp({ create: { width: 1280, height: 720, channels: 3, background: '#2050c0' } }).jpeg().toFile(path.join(inbox, 'art', 'STORY-2.jpg'));
  await sharp({ create: { width: 50, height: 50, channels: 3, background: '#000' } }).png().toFile(path.join(inbox, 'art', 'my-cat.png'));
  const r2 = run('import'), log = r2.stdout + r2.stderr;
  check(r2.status === 0, 'media:import runs');
  const man = JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8'));
  check(man.voice[map['001'].id] === `voice/${map['001'].id}.wav` && fs.existsSync(path.join(out, man.voice[map['001'].id])), 'a numbered recording lands under its line\'s key');
  check(man.voice[map['002'].id]?.endsWith('.m4a') && man.voice[map['003'].id]?.endsWith('.opus'), 'unpadded numbers and other audio formats import');
  check(/003\.opus: .*older iPhones/.test(log), 'opus/ogg recordings get an iPhone warning');
  check(!man.voice[map['004'].id] && /004\.wav: looks empty/.test(log), 'an empty take is skipped');
  check(/999\.wav: no line 999/.test(log) && /notes\.txt: not an audio file/.test(log), 'unknown numbers and non-audio files are reported');
  check(!Object.values(man.voice).some((v) => v.includes('00000000')) && /005\.wav: line 005 has changed/.test(log), 'a recording of a line that changed since the list is not used');
  const a = await sharp(path.join(out, man.images['nft-1-0'])).metadata(), s = await sharp(path.join(out, man.images['story-2'])).metadata();
  check(a.width === 48 && a.height === 48 && s.width === 320 && s.height === 180, 'pictures are cropped and pixelated to the slot size (48×48, 320×180)');
  check(/my-cat\.png: no artwork slot/.test(log), 'a picture with no matching slot is reported');
  check(man.credits.ownVoice === true && man.credits.ownArt === true && !man.credits.elevenlabs && !man.credits.fal, 'credits name the creator, not ElevenLabs or fal');
  // re-importing in a new format replaces the old file; --detail doubles the art
  fs.rmSync(path.join(inbox, 'voice', '001.wav')); fs.writeFileSync(path.join(inbox, 'voice', '001.mp3'), wav(0.5));
  run('import', '--detail');
  const man2 = JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8'));
  check(man2.voice[map['001'].id].endsWith('.mp3') && !fs.existsSync(path.join(out, `voice/${map['001'].id}.wav`)), 'a new take in another format replaces the old file');
  check((await sharp(path.join(out, man2.images['nft-1-0'])).metadata()).width === 96, '--detail imports art at twice the size');
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
console.log(fails ? `${fails} check(s) failed` : 'all checks passed');
process.exit(fails ? 1 : 0);
