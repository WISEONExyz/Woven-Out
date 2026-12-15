#!/usr/bin/env node
// Generate the game's voice lines, sound effects and music with the ElevenLabs API.
// Files go to public/media/ and are listed in public/media/manifest.json; the game picks them up automatically.
// Your API key stays on your machine: it is read from the environment and never written into the build.
//
//   node tools/elevenlabs.mjs voices      # list your voices (to pick voice ids)
//   node tools/elevenlabs.mjs voice      # every spoken line
//   node tools/elevenlabs.mjs sfx        # signature sound effects
//   node tools/elevenlabs.mjs music      # one loop per chapter + boss/title/finale
//   node tools/elevenlabs.mjs all
// Flags: --dry (show the plan and character count, call nothing)  --force (regenerate existing files)  --only=<id,id>
// Voice ids: ELEVEN_VOICE_ME (WiseOne / narrator: ideally your own cloned voice), ELEVEN_VOICE_KID, ELEVEN_VOICE_COACH,
//            ELEVEN_VOICE_BOSS, ELEVEN_VOICE_NPC (optional per NPC: ELEVEN_VOICE_NPC_HOST, ELEVEN_VOICE_NPC_DEV, ...)
// Models: ELEVEN_TTS_MODEL (default eleven_multilingual_v2), ELEVEN_MUSIC_MODEL (default music_v1)
import './env.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { LEVELS, TUTORIAL, SECRET, CLOTH_MESSAGE } from '../src/levels.js';
import { voiceLines, SPEAKERS, SFX, MUSIC, MUSIC_MS } from '../src/media-catalog.js';

const API = process.env.ELEVENLABS_BASE || 'https://api.elevenlabs.io';
const KEY = process.env.ELEVENLABS_API_KEY;
const args = process.argv.slice(2), what = args.find((a) => !a.startsWith('--')) || 'all';
const DRY = args.includes('--dry'), FORCE = args.includes('--force');
const ONLY = (args.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), OUT = path.join(ROOT, 'public', 'media');
const MAN = path.join(OUT, 'manifest.json');
const manifest = fs.existsSync(MAN) ? JSON.parse(fs.readFileSync(MAN, 'utf8')) : {};
for (const k of ['voice', 'sfx', 'music', 'images', 'credits']) manifest[k] ||= {};
const save = () => { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(MAN, JSON.stringify(manifest, null, 2)); };
const want = (id) => !ONLY.length || ONLY.includes(id);
const exists = (rel) => !FORCE && fs.existsSync(path.join(OUT, rel));

if (!KEY && !DRY) { console.error('Set ELEVENLABS_API_KEY (or run with --dry to see the plan).'); process.exit(1); }

async function post(route, body, query = '') {
  for (let attempt = 1; ; attempt++) {
    const r = await fetch(`${API}${route}${query}`, { method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' }, body: JSON.stringify(body) });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    const msg = await r.text();
    if ((r.status === 429 || r.status >= 500) && attempt < 4) { console.warn(`  ${r.status}, retrying in ${attempt * 4}s…`); await new Promise((f) => setTimeout(f, attempt * 4000)); continue; }
    throw new Error(`${route} → HTTP ${r.status}: ${msg.slice(0, 300)}`);
  }
}
const write = (rel, buf) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, buf); };
// read currency and handles the way a person would say them
const speakable = (t) => t.replace(/₦\s?([\d,]+)/g, '$1 naira').replace(/\bNFTs?\b/g, (m) => (m.endsWith('s') ? 'N F Ts' : 'N F T')).replace(/\bDM\b/g, 'D M').replace(/\bTEZ\b/g, 'tez').replace(/← → or A \/ D/g, 'the arrow keys or A and D').replace(/\(or ↑ \/ W\)/g, '(or up, or W)').replace(/◀ ▶ ▲ ▼/g, 'the arrow buttons')
  .replace(/◀ ▶/g, 'left and right').replace(/↓/g, 'down').replace(/▲/g, 'the jump button').replace(/▼/g, 'the down button').replace(/⚡/g, 'the dash button').replace(/⟲/g, 'the rewind button').replace(/[←→↑]/g, '');

function voiceFor(speaker) {
  const base = speaker.startsWith('npc_') ? 'npc' : speaker;
  const spec = SPEAKERS[base] || SPEAKERS.npc;
  const per = speaker.startsWith('npc_') ? process.env['ELEVEN_VOICE_NPC_' + speaker.slice(4).toUpperCase()] : null;
  return { id: per || process.env[spec.env] || (spec.fallback && process.env[spec.fallback]) || process.env.ELEVEN_VOICE_DEFAULT, settings: spec.settings };
}

async function doVoices() {
  const r = await fetch(`${API}/v1/voices`, { headers: { 'xi-api-key': KEY } });
  if (!r.ok) throw new Error(`voices → HTTP ${r.status}`);
  const j = await r.json();
  for (const v of j.voices || []) console.log(`${v.voice_id}  ${v.name}  ${v.category || ''}  ${(v.labels && Object.values(v.labels).join(', ')) || ''}`);
}
async function doVoice() {
  const lines = voiceLines(LEVELS, TUTORIAL, { SECRET, CLOTH_MESSAGE }).filter((l) => want(l.id));
  const chars = lines.reduce((n, l) => n + speakable(l.text).length, 0);
  console.log(`Voice: ${lines.length} lines, ~${chars} characters.`);
  const missing = [...new Set(lines.map((l) => (voiceFor(l.speaker).id ? null : (SPEAKERS[l.speaker.startsWith('npc_') ? 'npc' : l.speaker] || SPEAKERS.npc).env)).filter(Boolean))];
  if (missing.length && !DRY) { console.error(`Set these voice ids first (see "voices"): ${missing.join(', ')} (or ELEVEN_VOICE_DEFAULT for all).`); process.exit(1); }
  for (const l of lines) {
    const rel = `voice/${l.id}.mp3`;
    if (exists(rel)) { manifest.voice[l.id] = rel; continue; }
    console.log(`  ${DRY ? '[dry] ' : ''}${l.speaker.padEnd(12)} ${l.text.slice(0, 70)}`);
    if (DRY) continue;
    const v = voiceFor(l.speaker);
    const buf = await post(`/v1/text-to-speech/${v.id}`, { text: speakable(l.text), model_id: process.env.ELEVEN_TTS_MODEL || 'eleven_multilingual_v2', voice_settings: v.settings }, '?output_format=mp3_44100_64');
    write(rel, buf); manifest.voice[l.id] = rel; save();
  }
}
async function doSfx() {
  for (const s of SFX.filter((x) => want(x.name))) {
    const rel = `sfx/${s.name}.mp3`;
    if (exists(rel)) { manifest.sfx[s.name] = rel; continue; }
    console.log(`  ${DRY ? '[dry] ' : ''}sfx ${s.name}: ${s.text}`);
    if (DRY) continue;
    const buf = await post('/v1/sound-generation', { text: s.text, duration_seconds: s.sec, prompt_influence: 0.5 }, '?output_format=mp3_44100_64');
    write(rel, buf); manifest.sfx[s.name] = rel; save();
  }
}
async function doMusic() {
  for (const m of MUSIC.filter((x) => want(x.key))) {
    const rel = `music/${m.key}.mp3`;
    if (exists(rel)) { manifest.music[m.key] = rel; continue; }
    console.log(`  ${DRY ? '[dry] ' : ''}music ${m.key}: ${m.prompt}`);
    if (DRY) continue;
    const buf = await post('/v1/music', { prompt: m.prompt, music_length_ms: MUSIC_MS, force_instrumental: true, model_id: process.env.ELEVEN_MUSIC_MODEL || 'music_v1' }, '?output_format=mp3_44100_96');
    write(rel, buf); manifest.music[m.key] = rel; save();
  }
}

try {
  if (what === 'voices') await doVoices();
  else {
    if (what === 'voice' || what === 'all') await doVoice();
    if (what === 'sfx' || what === 'all') await doSfx();
    if (what === 'music' || what === 'all') await doMusic();
    if (!DRY) { manifest.credits.elevenlabs = true; save(); console.log(`Done. Manifest: ${path.relative(ROOT, MAN)}. Rebuild (npm run build) to ship it.`); }
  }
} catch (e) { console.error(e.message); process.exit(1); }
