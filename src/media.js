// Generated media (ElevenLabs voice / sound / music, fal images), loaded from public/media/manifest.json.
// Everything is optional: with no manifest the game uses its procedural chiptune, synth sfx and pixel art.
// The game never calls an API at runtime: files are generated offline by tools/*.mjs and shipped in the build.
import { audioParts, sfx, setProcedural } from './audio.js';
import { voiceKey } from './media-catalog.js';

const M = { manifest: null, bufs: {}, imgs: {}, track: null, want: null, lastVoice: null, voiceSrc: null, sfxWrapped: false, rev: {} };
export const mediaState = M;               // exposed for tests / debugging
const url = (rel) => 'media/' + rel;

export async function loadMedia() {
  try {
    const r = await fetch(url('manifest.json'), { cache: 'no-cache' });
    if (!r.ok) return false;
    const j = await r.json();
    if (!j || typeof j !== 'object') return false;
    M.manifest = { voice: {}, sfx: {}, music: {}, images: {}, credits: {}, ...j };
  } catch { return false; }
  for (const [id, rel] of Object.entries(M.manifest.images)) { const im = new Image(); im.decoding = 'async'; im.src = url(rel); M.imgs[id] = im; }
  return true;
}
export const has = (kind, id) => !!(M.manifest && M.manifest[kind] && M.manifest[kind][id]);
export const credits = () => (M.manifest && M.manifest.credits) || {};
export const count = (kind) => Object.keys((M.manifest && M.manifest[kind]) || {}).length;   // how many generated files of a kind
export function img(id) { const im = M.imgs[id]; return im && im.complete && im.naturalWidth ? im : null; }
export function imgUrl(id) { return has('images', id) ? url(M.manifest.images[id]) : null; }

function buffer(rel) {
  const { ctx } = audioParts();
  if (!ctx) return Promise.resolve(null);
  if (!M.bufs[rel]) M.bufs[rel] = fetch(url(rel)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((a) => ctx.decodeAudioData(a)).catch(() => null);
  return M.bufs[rel];
}
function reversed(buf) {
  if (M.rev[buf.length]?.src === buf) return M.rev[buf.length].buf;
  const { ctx } = audioParts(), r = ctx.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate);
  for (let c = 0; c < buf.numberOfChannels; c++) { const s = buf.getChannelData(c), d = r.getChannelData(c); for (let i = 0, n = s.length; i < n; i++) d[i] = s[n - 1 - i]; }
  M.rev[buf.length] = { src: buf, buf: r };
  return r;
}

// ---------- voice ----------
// → how many seconds the clip lasts, 0 when there is none. A newer line (or stopVoice) wins over one still loading.
export async function say(speaker, text) {
  if (!M.manifest || !text) return 0;
  const id = voiceKey(speaker, text);
  if (!has('voice', id)) return 0;
  const { ctx, voiceBus, musicBus } = audioParts();
  if (!ctx) return 0;
  const n = M.sayN = (M.sayN || 0) + 1, b = await buffer(M.manifest.voice[id]);
  if (!b || n !== M.sayN) return 0;
  if (M.voiceSrc) { try { M.voiceSrc.stop(); } catch {} }
  const s = ctx.createBufferSource(); s.buffer = b; s.connect(voiceBus); s.start();
  M.voiceSrc = s; M.lastVoice = id; M.voiceUntil = ctx.currentTime + b.duration;
  // duck the music under the voice
  const g = musicBus.gain, t = ctx.currentTime;
  M.musicVol = musicLevel();              // a voice can play before the first updateAudioFx frame (e.g. the boot chant)
  g.cancelScheduledValues(t); g.setTargetAtTime(M.musicVol * 0.35, t, 0.05); g.setTargetAtTime(M.musicVol, t + b.duration, 0.25);
  s.onended = () => { if (M.voiceSrc === s) M.voiceSrc = null; };
  return b.duration;
}
export const voiceOn = () => !!M.voiceSrc;
export function stopVoice() { M.sayN = (M.sayN || 0) + 1; if (M.voiceSrc) { try { M.voiceSrc.stop(); } catch {} M.voiceSrc = null; } }

// ---------- sound effects: generated files replace the synth versions ----------
function wrapSfx() {
  if (M.sfxWrapped || !M.manifest) return;
  M.sfxWrapped = true;
  for (const name of Object.keys(M.manifest.sfx)) {
    const synth = sfx[name]; if (!synth) continue;
    const rel = M.manifest.sfx[name];
    sfx[name] = (...a) => {
      const { ctx, sfxBus } = audioParts();
      const b = M.bufs[rel];
      if (!ctx || !b || !b.done) { buffer(rel).then((x) => { if (M.bufs[rel]) M.bufs[rel].done = x; }); return synth(...a); }
      const s = ctx.createBufferSource(); s.buffer = b.done; s.playbackRate.value = 0.97 + Math.random() * 0.06; s.connect(sfxBus); s.start();
      M.lastSfx = name;
    };
    buffer(rel).then((x) => { if (M.bufs[rel]) M.bufs[rel].done = x; });
  }
}

// ---------- music: generated loops with adaptive colouring ----------
export function music(key) {
  if (key === 'market' && !has('music', 'market') && has('music', 'boss')) key = 'boss';   // THE MARKET falls back to the boss loop
  M.want = key;
  if (!has('music', key)) { if (M.track) stopTrack(); setProcedural(true); return false; }
  if ((M.track && M.track.key === key) || M.pending === key) return true;
  setProcedural(false);
  if (!audioParts().ctx) return true;                 // audio not unlocked yet: updateAudioFx retries after the first input
  M.pending = key;
  buffer(M.manifest.music[key]).then((b) => { if (M.pending === key) M.pending = null; if (!b || M.want !== key) return; stopTrack(); startTrack(key, b, 0, false); });
  return true;
}
function startTrack(key, b, offset, rev) {
  const { ctx, musicBus } = audioParts();
  const s = ctx.createBufferSource(); s.buffer = rev ? reversed(b) : b; s.loop = true;
  s.playbackRate.value = M.track ? M.track.src.playbackRate.value : 1;
  s.connect(musicBus); s.start(0, offset % b.duration);
  M.track = { key, buf: b, src: s, t0: ctx.currentTime - offset, rev, rate: 1 };
}
function stopTrack() { if (M.track) { try { M.track.src.stop(); } catch {} M.track = null; } }
export function stopMusic() { M.want = null; M.pending = null; stopTrack(); setProcedural(true); }
const pos = () => { const { ctx } = audioParts(); const T = M.track; return ((ctx.currentTime - T.t0) * 1) % T.buf.duration; };

// the music bus level (always a finite number, whatever the save holds)
function musicLevel() { const v = +audioParts().vol.music; return (Number.isFinite(v) ? v : 0.5) * 0.32; }

// called every frame with the live world: the soundtrack reacts to what is happening
export function updateAudioFx(world, state) {
  const { ctx, lp, hp, musicBus, vol } = audioParts();
  if (!ctx) return;
  wrapSfx();
  if (M.want && !M.pending && (!M.track || M.track.key !== M.want) && has('music', M.want)) music(M.want);
  M.musicVol = musicLevel();
  let lpf = 20000, hpf = 10, rate = 1, reverse = false;
  if (world && state === 'play') {
    const m = world.market && world.market.on ? world.market : null, p = world.p;
    if ((m && !m.bull) || world.bear) { lpf = 1400; rate = 0.94; }          // bear: the whole song sinks
    if (m && m.bull) { rate = 1.05; }                                        // bull: it lifts
    if (p.possess) { lpf = 2600; hpf = 450; }                                // inside a scammer's account: tinny phone speaker
    if (world.kid && world.kid.st === 'scammed') { lpf = 600; rate = 0.8; }  // 2021 you just got scammed
    if (p.dead > 0) { rate = 0.35; lpf = 900; }                              // tape-stop on a fall
    if (world.reverting) reverse = true;                                     // rewind: the music plays backwards
  } else if (state === 'pause') { lpf = 700; }
  const t = ctx.currentTime;
  lp.frequency.setTargetAtTime(lpf, t, 0.08); hp.frequency.setTargetAtTime(hpf, t, 0.08);
  M.fx = { lpf, hpf, rate, reverse };
  const T = M.track;
  if (!T) return;
  T.src.playbackRate.setTargetAtTime(rate, t, rate < 0.5 ? 0.15 : 0.3);
  if (reverse !== T.rev) {
    const p0 = pos();
    T.src.onended = null; try { T.src.stop(); } catch {}
    M.track = null; startTrack(T.key, T.buf, T.buf.duration - p0, reverse);
    M.track.src.playbackRate.value = rate;
  }
  if (!M.voiceSrc) musicBus.gain.setTargetAtTime(M.musicVol, t, 0.2);
}
