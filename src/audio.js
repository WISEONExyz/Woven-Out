// Procedural chiptune: square/triangle/noise voices, no audio files.
let ctx = null, master, sfxBus, musicBus, noiseBuf, voiceBus, lp, hp, proceduralOn = true;
let hostMuted = false, paused = false;
const vol = { music: 0.5, sfx: 0.8 };
let song = null, nextT = 0, beat = 0, mode = 'level';

export function initAudio() {
  if (ctx) { if (ctx.state !== 'running' && !paused) ctx.resume();   // 'suspended', or 'interrupted' on an iPhone after a call or a lock
    return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.connect(master);
  // music runs through a filter chain so the game can colour it (bear market, possession, the finale)
  lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = 0.8;
  hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 10;
  musicBus = ctx.createGain(); musicBus.connect(lp); lp.connect(hp); hp.connect(master);
  voiceBus = ctx.createGain(); voiceBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  apply();
}
function apply() {
  if (!ctx) return;
  master.gain.value = hostMuted ? 0 : 0.9;
  musicBus.gain.value = vol.music * 0.32;
  sfxBus.gain.value = vol.sfx * 0.55;
  voiceBus.gain.value = Math.min(1, vol.sfx * 1.25);
}
export function setVolumes(v) { for (const k of ['music', 'sfx']) if (Number.isFinite(+v[k])) vol[k] = +v[k]; apply(); }   // ignore missing / bad values
// for src/media.js (generated audio plugs into the same buses)
export function audioParts() { return { ctx, master, sfxBus, musicBus, voiceBus, lp, hp, vol }; }
export function setProcedural(on) { proceduralOn = on; }
export function setHostMuted(m) { hostMuted = m; apply(); }
export function setPaused(p) { paused = p; if (ctx) (p ? ctx.suspend() : ctx.resume()); }

function tone(f, type, dur, peak, when = 0, slide = 0, bus = sfxBus) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + dur);
  g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, peak, freq = 2000, when = 0, bus = sfxBus) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
const arp = (base, steps, type = 'square', gap = 0.055, peak = 0.2, dur = 0.09) => steps.forEach((s, i) => tone(base * Math.pow(2, s / 12), type, dur, peak, i * gap));

export const sfx = {
  boot: () => { arp(392, [0, 4, 7, 12, 16, 19, 24], 'square', 0.07, 0.15, 0.13); arp(784, [0, 7, 12], 'triangle', 0.12, 0.25, 0.9); },
  card: () => { noise(0.35, 0.12, 2400); tone(220, 'triangle', 0.3, 0.08, 0, 440); },
  dragon: () => { noise(0.9, 0.35, 180); tone(110, 'sawtooth', 0.8, 0.12, 0, -60); },
  jump: () => tone(330, 'square', 0.12, 0.18, 0, 620),
  land: () => noise(0.06, 0.25, 500),
  coin: () => { tone(988, 'square', 0.05, 0.15); tone(1319, 'square', 0.12, 0.15, 0.05); },
  big: () => arp(784, [0, 4, 7, 12, 16], 'square', 0.045, 0.16),
  note: (n) => tone(523 * Math.pow(2, ([0, 2, 4, 7, 9, 12][n % 6]) / 12), 'triangle', 0.25, 0.3),
  heart: () => arp(523, [0, 7, 12], 'triangle', 0.07, 0.3, 0.15),
  scam: () => { tone(600, 'sawtooth', 0.4, 0.2, 0, 90); arp(300, [0, -1, -3, -6], 'square', 0.08, 0.12); },
  check: () => arp(659, [0, 5, 9, 12], 'square', 0.06, 0.15),
  stomp: () => { tone(220, 'square', 0.1, 0.25, 0, 110); noise(0.06, 0.3, 1200); },
  hurt: () => { tone(440, 'sawtooth', 0.25, 0.2, 0, 110); noise(0.15, 0.2, 800); },
  die: () => arp(392, [0, -2, -4, -7, -12], 'square', 0.1, 0.18, 0.14),
  creak: () => tone(180, 'sawtooth', 0.3, 0.12, 0, 120),
  pump: () => tone(200, 'square', 0.9, 0.12, 0, 900),
  dump: () => { tone(900, 'sawtooth', 0.5, 0.15, 0, 80); noise(0.4, 0.2, 400); },
  pop: () => { noise(0.08, 0.4, 3000); tone(800, 'square', 0.05, 0.15, 0, 200); },
  throw: () => tone(700, 'triangle', 0.12, 0.15, 0, 400),
  pay: () => { arp(1047, [0, 0, 0, 0], 'square', 0.04, 0.12, 0.04); tone(400, 'triangle', 0.3, 0.2, 0.18, 200); },
  boss: () => arp(147, [0, 1, 0, 1, 6], 'sawtooth', 0.12, 0.2, 0.2),
  mic: () => { arp(523, [0, 4, 7, 12], 'square', 0.04, 0.2); noise(0.2, 0.2, 600); },
  win: () => arp(523, [0, 4, 7, 12, 7, 12, 16, 19], 'square', 0.09, 0.18, 0.16),
  ui: () => tone(880, 'square', 0.05, 0.12),
  dash: () => { noise(0.12, 0.35, 2500); tone(500, 'square', 0.1, 0.12, 0, 1200); },
  walljump: () => { tone(420, 'square', 0.1, 0.16, 0, 700); noise(0.05, 0.2, 1500); },
  poundStart: () => tone(900, 'triangle', 0.08, 0.15, 0, 300),
  pound: () => { tone(110, 'sine', 0.25, 0.6, 0, 40); noise(0.2, 0.35, 300); },
  smash: () => { noise(0.25, 0.45, 700); tone(160, 'square', 0.15, 0.2, 0, 60); },
  tick: () => { tone(1760, 'square', 0.03, 0.06); tone(880, 'square', 0.03, 0.05, 0.03); },
  bull: () => arp(392, [0, 4, 7, 12, 16], 'square', 0.06, 0.16),
  bear: () => arp(392, [0, -3, -6, -9], 'sawtooth', 0.08, 0.14, 0.12),
  revertStart: () => { tone(1200, 'sine', 0.35, 0.2, 0, 300); noise(0.3, 0.15, 5000); },
  revertEnd: () => tone(300, 'sine', 0.2, 0.2, 0, 900),
  possess: () => { tone(200, 'sawtooth', 0.35, 0.18, 0, 700); arp(330, [0, 6, 12], 'square', 0.05, 0.12); },
  // the first takeover of a session: a low hit, then a glitch that climbs (noise stutters rising in pitch over a sawtooth sweep)
  takeover: () => {
    tone(80, 'sine', 0.55, 0.7, 0, 32); noise(0.28, 0.4, 260);
    tone(140, 'sawtooth', 0.7, 0.14, 0.06, 1600);
    for (let i = 0; i < 7; i++) noise(0.035, 0.2, 1200 + i * 650, 0.1 + i * 0.065);
    arp(330, [0, 6, 12, 18, 24], 'square', 0.07, 0.1, 0.08);
  },
  // a short burst of static (the rooftop fake you vanishing, your name snapping back in the badge)
  // a scammers-only door: a low two-note buzzer when it refuses you, a rising two-note chime when it lets you in
  denied: () => { tone(150, 'square', 0.09, 0.22); tone(150, 'square', 0.12, 0.22, 0.12); },
  granted: () => { tone(660, 'square', 0.08, 0.14); tone(990, 'square', 0.14, 0.14, 0.09); },
  static: () => { for (let i = 0; i < 4; i++) noise(0.03, 0.22, 2500 + i * 900, i * 0.045); tone(1800, 'square', 0.04, 0.05, 0.02, 600); },
  unpossess: () => { tone(700, 'sawtooth', 0.25, 0.15, 0, 180); noise(0.12, 0.2, 2500); },
  place: (bell) => { if (bell) { for (let i = 0; i < 3; i++) { tone(523, 'sine', 1.3, 0.2, i * 0.62); tone(1318, 'sine', 0.7, 0.07, i * 0.62); } } else arp(392, [0, 4, 7], 'triangle', 0.09, 0.14); },
  prize: () => { arp(523, [0, 4, 7, 12, 16, 19, 24], 'square', 0.07, 0.14); arp(262, [0, 7, 12, 19], 'triangle', 0.12, 0.25); noise(0.6, 0.12, 5200, 0.1); },
  nft: () => { arp(523, [0, 7, 12, 19, 24], 'triangle', 0.06, 0.2); arp(1047, [0, 12], 'square', 0.08, 0.06); },
};

// ---------- music: a looping 4-bar tune per year ----------
export function playSong(theme) { song = theme ? theme.music : null; beat = 0; mode = 'level'; if (ctx) nextT = ctx.currentTime + 0.1; }
export function setTune(music) { if (song && music) song = { ...song, ...music }; }   // a new scene: same beat, new mood
export function musicMode(m) { mode = m; }
export function musicTick() {
  if (!ctx || !song || !proceduralOn || ctx.state !== 'running') return;
  if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.02;
  while (nextT < ctx.currentTime + 0.12) {
    const when = nextT - ctx.currentTime;
    const sc = song.scale, root = mode === 'boss' ? song.root * 0.94 : song.root;
    const bar = Math.floor(beat / 8) % 4, b8 = beat % 8;
    const chord = [0, 3, 4, 2][bar];
    const deg = (i) => { const n = sc.length; const o = Math.floor(i / n); return sc[((i % n) + n) % n] + 12 * o; };
    if (song.mute) { if (b8 === 0) tone(root / 2 * Math.pow(2, deg(chord) / 12), 'sine', 1.1, 0.16, when, 0, musicBus); nextT += song.tempo * 1.6; beat++; continue; }   // rain: one low note a bar
    const ly = song.layers ?? 9;                                          // 0 bass, 1 + melody, 2 + drums, 3 + harmony
    // bass on quarters
    if (b8 % 2 === 0) tone(root / 2 * Math.pow(2, deg(chord) / 12), 'triangle', 0.18, 0.5, when, 0, musicBus);
    // lead melody (deterministic pseudo-random walk)
    const pattern = [0, 2, 4, 2, 5, 4, 2, 1];
    if (ly >= 1 && (b8 !== 7 || bar % 2) && !(song.sparse && b8 % 2)) {
      const i = chord + pattern[(b8 + bar * 3) % 8];
      tone(root * Math.pow(2, deg(i) / 12), 'square', song.tempo * 0.9, mode === 'boss' ? 0.14 : 0.11, when, 0, musicBus);
    }
    // drums
    if (song.sparse) { nextT += song.tempo; beat++; continue; }          // night: no drums
    if (ly >= 3 && ly < 9 && b8 % 4 === 0) { tone(root * Math.pow(2, deg(chord + 2) / 12), 'triangle', 0.5, 0.12, when, 0, musicBus); tone(root * Math.pow(2, deg(chord + 4) / 12), 'triangle', 0.5, 0.1, when, 0, musicBus); }
    if (ly < 2) { nextT += song.tempo; beat++; continue; }
    if (b8 % 4 === 0) tone(120, 'sine', 0.12, 0.6, when, 45, musicBus);
    if (b8 % 4 === 2) noise(0.05, mode === 'boss' ? 0.35 : 0.22, 3500, when, musicBus);
    if (mode === 'boss' && b8 % 2 === 1) noise(0.03, 0.15, 6000, when, musicBus);
    nextT += song.tempo * (mode === 'boss' ? 0.85 : 1);
    beat++;
  }
}
