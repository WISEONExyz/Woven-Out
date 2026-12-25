import { postcard } from './scenery.js';
import { og } from '@opengamehq/sdk';
import { buildSprites, buildHero, SKINS, S, wovenLogo } from './sprites.js';
import { LEVELS, ENDING, TUTORIAL, SECRET, CLOTH_MESSAGE } from './levels.js';
import { drawStrip, horizontal, stitch, encode, decode } from './weave.js';
import { Court } from './court.js';
import CREATOR from './creator-ghosts.json';
import { HOOPS_FOES, hoopsCall, HOOPS_OVER } from './media-catalog.js';   // AOWISEONE's own runs per chapter id: { time, track } (see AGENTS.md, Modes)
import { World } from './world.js';
import { GI } from './gi.js';
import { initAudio, sfx, setVolumes, setHostMuted, setPaused, playSong, setTune, musicMode, musicTick } from './audio.js';
import { loadMedia, say as mediaSay, stopVoice, voiceOn, music as mediaMusic, stopMusic, updateAudioFx, imgUrl, img as mediaImg, credits as mediaCredits, count as mediaCount, mediaState } from './media.js';

const started = og.init();
const $ = (id) => document.getElementById(id);
const VH = 240;
const KEY = 'trenches-save';

// ---------- save ----------
const save = Object.assign({ unlocked: 1, best: {}, music: 0.5, sfx: 0.8, tutorialDone: false, nfts: {}, badges: {}, skin: 'classic', bear: {}, bearOn: false, airdrop: {}, dragon: false, cloth: {}, vaults: {}, habits: { double: 0, dash: 0, pound: 0, wall: 0 }, secret: false, daily: {}, court: { winStreak: 0, lossStreak: 0, wins: 0, losses: 0 } }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
const ghosts = (() => { try { return JSON.parse(localStorage.getItem(KEY + '-ghosts')) || {}; } catch { return {}; } })();
const saveGhosts = () => { try { localStorage.setItem(KEY + '-ghosts', JSON.stringify(ghosts)); } catch { } };
if (save.ghost === undefined) save.ghost = true;
if (save.crt === undefined) save.crt = true;
save.scores ||= {}; save.hiscores ||= {}; save.initials ||= 'WIS';
save.hoops ||= { best: 0, runs: 0 };
// a rebuilt year: times and ghosts from its old, shorter layout can't be compared, so they go (clears, art, badges, scores and coins stay)
save.layout ||= {};
for (const L of LEVELS) if (L.layout && save.layout[L.id] !== L.layout) {
  const b = save.best[L.id]; if (b) { b.time = undefined; b.fastest = undefined; } delete ghosts[L.id];
  save.layout[L.id] = L.layout; saveGhosts();
}
save.light ||= 'auto';                       // Lighting: auto | on | off (radiance cascades, gi.js)
// a player who already cleared a chapter before the Academy existed doesn't get forced into it
if (save.unlocked > 1 && !save.tutorialDone) save.tutorialDone = 'skipped';

// ---------- progression: badges, NFTs, skins ----------
const BADGES = [
  { k: 'diamond', name: 'Steady Hands', icon: '◆', how: 'Clear the chapter without a single fall' },
  { k: 'speed', name: 'Speedrunner', icon: '⚡', how: 'Beat the par time' },
  { k: 'collector', name: 'Collector', icon: '▣', how: 'Recover all 3 lost artworks' },
];
const badgeCount = () => Object.values(save.badges).reduce((n, b) => n + BADGES.filter((x) => b[x.k]).length, 0);
const nftCount = () => Object.values(save.nfts).reduce((n, a) => n + a.length, 0);
const storyDone = () => save.unlocked > LEVELS.length;
// jam build (DESIGN D1): every year, the daily twist and Bear Market are open from the first boot.
// Badges, artworks, records and story progress are still earned; 2027 stays a secret you earn.
const JAM_OPEN = true;
const isOpen = (i) => JAM_OPEN || i + 1 <= save.unlocked;
const modesOpen = () => JAM_OPEN || save.unlocked > 1;
const bearOpen = () => JAM_OPEN || storyDone();
const storyIdx = () => Math.min(save.unlocked, 6) - 1;   // the year Play / Continue starts
const NFT_STYLE = ['souls', 'seun', 'holo', 'fixx', 'gold', 'chain'];
const nftCanvas = (L, i) => S.nftArt(L.id * 3 + i + 1, NFT_STYLE[(L.id - 1 + i) % 6]);
function skinOk(v) { return v.need === 'vaults' ? allVaults() : badgeCount() >= v.need; }
function setSkin(k) {
  if (!SKINS[k] || !skinOk(SKINS[k])) k = 'classic';
  save.skin = k; buildHero(k); persist();
}

// ---------- canvas ----------
const canvas = $('game');
const ctx = canvas.getContext('2d', { alpha: false });
const buf = document.createElement('canvas');
const bctx = buf.getContext('2d', { alpha: false });
let scale = 1, vw = 480, ox = 0, oy = 0, gh = 0;
// Touch devices get a layout with a dedicated control area, so thumbs never cover the level.
const isTouch = matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches);
document.body.classList.toggle('touch', isTouch);
// ---------- the handheld: layout for portrait phones (tall), landscape phones (short) and desktop (wide) ----------
const GLOW = { btc: '#BF4000', tezos: '#E3B075', setup: '#20408D', air: '#D1D1DF', chains: '#8053C4', cyber: '#7848C0', future: '#CAC2AF' }; // Charred, Desert Sand, Cobalt, Lavender Mist, Iris focus, Iris accent, bone
function setGlow(key) { document.documentElement.style.setProperty('--glow', GLOW[key] || '#7848C0'); }
let shellRect = { sx: 0, sy: 0, sw: 0, sh: 0 };
function resize() {
  const W = innerWidth, H = innerHeight, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const dpr = Math.min(window.devicePixelRatio || 1, Math.sqrt((1920 * 1080) / (W * H)), 2);
  const mode = H > W * 1.1 ? 'tall' : H < 520 ? 'short' : 'wide';
  const v = {};
  if (mode === 'tall') {
    const m = 8; Object.assign(v, { bx: m, by: m, bw: W - 2 * m, bh: H - 2 * m, br: 34, badgeY: m + 12 });
    v.lx = m + 14; v.lw = W - 2 * m - 28; v.ly = v.badgeY + 44; v.lh = 54;
    v.sx = m + 26; v.sw = W - 2 * m - 52; v.sy = v.ly + v.lh + 26;
    v.sh = Math.round(Math.min(v.sw * 0.75, H - v.sy - 300));
    const ct = v.sy + v.sh + 26, py = H - m - 52, ah = py - 10 - ct;
    v.ds = Math.round(cl(Math.min(ah, W * 0.4), 110, 180)); v.dx = m + 18; v.dy = Math.round(ct + (ah - v.ds) / 2);
    // A/B/R sit in the space right of the D-pad and never overlap it
    const rx0 = v.dx + v.ds + 14, rx1 = W - m - 16;
    v.bs = Math.round(cl(Math.min(v.ds * 0.52, (rx1 - rx0) / 2.1), 56, 96));
    v.ax = rx1 - v.bs; v.ay = Math.round(v.dy + v.ds * 0.08); v.bbx = Math.round(v.ax - v.bs * 1.08); v.bby = Math.round(v.ay + v.bs * 0.8);
    v.rx = Math.round(v.bbx + v.bs * 0.19); v.ry = Math.round(v.bby - v.bs * 0.62 - 10); v.px = W / 2; v.py = py;
  } else {
    const short = mode === 'short', m = short ? 4 : 14;
    Object.assign(v, { bx: m, by: m, bw: W - 2 * m, bh: H - 2 * m, br: short ? 26 : 48, badgeY: m + 18 });
    const cw = Math.round(short ? cl(H * 0.42, 120, 210) : cl(W * 0.17, 150, 260));
    const x0 = m + cw, x1 = W - m - cw;
    if (short) { v.lw = Math.round(Math.min(W * 0.56, 560)); v.lx = Math.round((W - v.lw) / 2); v.ly = m + 6; v.lh = 30; }
    else { v.lx = x0 + 10; v.lw = x1 - x0 - 20; v.ly = m + 70; v.lh = 66; }
    v.sy = v.ly + v.lh + (short ? 12 : 26);
    const py = short ? H - m - 40 : H - m - 58;
    const shMax = (short ? H - m - 14 : py - 22) - v.sy, swMax = x1 - x0 - (short ? 24 : 40);
    v.sh = shMax; v.sw = Math.min(swMax, Math.round(v.sh * 2));
    if (v.sw < v.sh * 4 / 3) v.sh = Math.round(v.sw * 0.75);
    v.sx = Math.round((W - v.sw) / 2);
    v.ds = Math.round(Math.min(cw * (short ? 0.86 : 0.8), short ? H * 0.5 : 190)); v.dx = Math.round(m + (cw - v.ds) / 2 + 6); v.dy = Math.round(v.sy + v.sh / 2 - v.ds / 2 - (short ? 14 : 0));
    v.bs = Math.round(Math.min(cw * 0.42, short ? H * 0.24 : 100));
    const gx = W - m - cw / 2 - v.bs * 1.05, cy = v.sy + v.sh / 2 - v.bs / 2 + v.bs * 0.25;
    v.bbx = Math.round(gx); v.bby = Math.round(cy); v.ax = Math.round(gx + v.bs * 1.1); v.ay = Math.round(cy - v.bs * 0.55);
    v.rx = Math.round(gx + v.bs * 0.12); v.ry = Math.round(cy - v.bs * 0.95);
    v.px = short ? m + cw / 2 : W / 2; v.py = py; v.cw = cw;
  }
  const root = document.documentElement.style;
  for (const [k, val] of Object.entries(v)) root.setProperty('--' + k, val + 'px');
  document.body.classList.remove('shell-tall', 'shell-wide', 'shell-short'); document.body.classList.add('shell-' + mode);
  document.body.classList.toggle('roomy', v.sw >= 560 && v.sh >= 330);
  document.body.classList.toggle('portrait', isTouch && mode === 'tall');
  document.body.classList.toggle('landscape', isTouch && mode !== 'tall');
  shellRect = v; shellDpr = dpr; shellMode = mode;
  // menus: inside the screen on desktop; over the screen + controls on phones (they don't need the buttons)
  const mw = mode === 'tall' ? { x: v.sx - 12, y: v.sy - 12, w: v.sw + 24, h: v.py - 14 - (v.sy - 12) }
    : mode === 'short' ? { x: v.bx + 10, y: v.by + 8, w: v.bw - 20, h: v.bh - 16 }
    : { x: v.sx, y: v.sy, w: v.sw, h: v.sh };
  const mz = mode === 'tall' ? Math.min(1, mw.w / 360, mw.h / 600) : mode === 'short' ? Math.min(1, mw.h / 400) : Math.min(1, mw.w / 560, mw.h / 480);
  for (const [k, val] of Object.entries({ mx: mw.x, my: mw.y, mw: mw.w, mh: mw.h })) root.setProperty('--' + k, Math.round(val) + 'px');
  root.setProperty('--mz', mz.toFixed(3));
  // the canvas covers only the screen window (less to fill and composite every frame)
  canvas.width = Math.round(v.sw * dpr); canvas.height = Math.round(v.sh * dpr);
  Object.assign(canvas.style, { left: v.sx + 'px', top: v.sy + 'px', width: v.sw + 'px', height: v.sh + 'px' });
  fitFor = null; fitView(state === 'gulag' ? 'court' : 'world');
  document.body.classList.add('laid');
}
// How many world pixels the screen shows. The world zooms in so WiseOne stays big inside the
// handheld (about 2.8 screen px per world px on desktop, 1.8 on phones), between 176 and 240
// world px tall and 240-480 wide. THE COURT is drawn for a fixed 240 px view.
let shellDpr = 1, shellMode = 'wide', fitFor = null, vh = VH;
function fitView(kind) {
  if (fitFor === kind || !shellRect) return;
  fitFor = kind;
  const v = shellRect, dpr = shellDpr; let s;
  if (kind === 'court') {
    vh = VH; vw = Math.max(300, Math.min(480, Math.round((v.sw / v.sh) * VH)));
    s = Math.min(v.sh / VH, v.sw / vw);
  } else {
    const target = shellMode === 'wide' ? 2.8 : 1.8;
    s = Math.max(v.sh / VH, Math.min(target, v.sw / 240));
    s = Math.min(s, v.sh / 176);
    vh = Math.max(176, Math.min(VH, Math.round(v.sh / s)));
    vw = Math.max(240, Math.min(480, Math.round(v.sw / s)));
    s = Math.min(v.sh / vh, v.sw / vw);
  }
  scale = s * dpr; gh = Math.round(vh * scale);
  ox = Math.round((v.sw * dpr - vw * scale) / 2);
  oy = Math.round((v.sh * dpr - gh) / 2);
  const root = document.documentElement.style;
  root.setProperty('--game-top', `${v.sy + oy / dpr}px`);
  root.setProperty('--game-h', `${gh / dpr}px`);
  if (buf.width !== vw || buf.height !== vh) { buf.width = vw; buf.height = vh; }
  ctx.imageSmoothingEnabled = false; bctx.imageSmoothingEnabled = false;
}

// ---------- input ----------
const input = { left: false, right: false, up: false, down: false, jump: false, jumpPressed: false, dash: false, dashPressed: false, downPressed: false, revert: false };
const held = new Set();
const K = { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], jump: ['Space', 'ArrowUp', 'KeyW', 'KeyZ'], dash: ['ShiftLeft', 'ShiftRight', 'KeyX', 'KeyK'], revert: ['KeyR'] };
addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code) || (state === 'drop' && e.code === 'Enter')) e.preventDefault();   // the drop screen handles Enter itself (it must not also click the next screen's focused button)
  if (e.repeat) return;
  held.add(e.code);
  if (K.jump.includes(e.code)) input.jumpPressed = true;
  if (K.dash.includes(e.code)) input.dashPressed = true;
  if (K.down.includes(e.code)) input.downPressed = true;
  onKey(e.code);
});
addEventListener('keyup', (e) => { held.delete(e.code); pressFx(e.code, false); });
// the handheld's buttons light up with the keyboard too
function pressFx(code, on) {
  for (const [name, codes] of Object.entries(K)) if (codes.includes(code)) for (const b of document.querySelectorAll(`#touch [data-touch=${name}]`)) b.classList.toggle('press', on);
  if (code === 'Escape' || code === 'KeyP') $('pauseBtn').classList.toggle('press', on);
}
addEventListener('keydown', (e) => pressFx(e.code, true));
addEventListener('blur', () => { held.clear(); touch.clear(); });
const touch = new Set();
for (const b of document.querySelectorAll('[data-touch]')) {
  const k = b.dataset.touch;
  const on = (e) => { e.preventDefault(); initAudio(); touch.add(k); if (k === 'jump') input.jumpPressed = true; if (k === 'dash') input.dashPressed = true; if (k === 'down') input.downPressed = true; if (state !== 'play') onKey(k === 'jump' ? 'Space' : ''); };
  const off = (e) => { e.preventDefault(); touch.delete(k); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
}
let padJump = false, padDash = false, padDown = false;
function pollInput() {
  let gl = false, gr = false, gj = false, gu = false, gd = false, gx = false, gv = false;
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) {
    if (!p) continue;
    gl ||= p.axes[0] < -0.4 || p.buttons[14]?.pressed; gr ||= p.axes[0] > 0.4 || p.buttons[15]?.pressed; gj ||= p.buttons[0]?.pressed;
    gu ||= p.axes[1] < -0.5 || p.buttons[12]?.pressed; gd ||= p.axes[1] > 0.5 || p.buttons[13]?.pressed;
    gx ||= p.buttons[1]?.pressed || p.buttons[2]?.pressed || p.buttons[7]?.pressed; gv ||= p.buttons[4]?.pressed || p.buttons[5]?.pressed || p.buttons[6]?.pressed;
  }
  if (gj && !padJump) { input.jumpPressed = true; if (state !== 'play') onKey('Space'); }
  if (gx && !padDash) input.dashPressed = true;
  if (gd && !padDown) input.downPressed = true;
  padJump = gj; padDash = gx; padDown = gd;
  const k = (name) => K[name].some((c) => held.has(c)) || touch.has(name);
  input.left = k('left') || gl; input.right = k('right') || gr;
  input.up = k('up') || gu; input.down = k('down') || gd;
  input.jump = k('jump') || gj; input.dash = k('dash') || gx; input.revert = k('revert') || gv;
}

// ---------- UI ----------
let state = 'loading', world = null, levelIdx = 0, storyI = 0, storyT = 0, bearRun = false, dragonRun = false;
const cur = () => (levelIdx < 0 ? TUTORIAL : levelIdx === 100 ? SECRET : LEVELS[levelIdx]);
let dailyRun = null, court = null, nerfRun = false;
let noGoals = false;                       // Restart chapter: you have seen the goals card
let taRun = null, hoops = null;            // Modes: Time Attack run { idx, go, ghostBy, reach, prevBest }, 1v1 Hoops ladder { rung, streak }
const boardLog = [];                        // every leaderboard key submitted (tests read it)
// ---------- daily twist: same rules for everyone today, seeded by the date ----------
const TWISTS = [
  { key: 'gas', name: 'Tolls doubled', icon: '💸' }, { key: 'fast', name: 'Scammers on speed', icon: '💨' },
  { key: 'moon', name: 'Low gravity all day', icon: '🌙' },
  { key: 'candles', name: 'Candle storm', icon: '🕯' }, { key: 'onehp', name: 'One vibe only', icon: '♥' },
];
function today() {
  const d = Math.floor(Date.now() / 864e5), key = new Date(d * 864e5).toISOString().slice(0, 10);
  const n = JAM_OPEN ? 6 : Math.max(1, Math.min(save.unlocked - 1, 6));   // chapters you have cleared (all six in the jam build)
  return { key, twist: TWISTS[d % TWISTS.length], idx: (d * 5 + 2) % n };
}
const allVaults = () => LEVELS.every((L) => save.vaults[L.id]);
const vaultCount = () => LEVELS.filter((L) => save.vaults[L.id]).length;
// ---------- leaderboards (OpenGame): chapter speedruns + the daily twist ----------
async function board(key, value, tags) {
  boardLog.push(key);
  try {
    const b = og.leaderboard && og.leaderboard(key); if (!b) return null;
    const sent = await (tags ? b.submitRun({ value, tags }) : b.submit(value));
    const top = await b.top(tags ? { limit: 5, filter: tags } : { limit: 5 });
    return top && top.ok ? { top: top.value, sent: sent && sent.ok ? sent.value : null } : null;
  } catch { return null; }
}
function showBoard(res) {
  const el = $('dropBoard');
  if (!res || !res.top || !res.top.entries || !res.top.entries.length) { el.textContent = ''; return; }
  el.innerHTML = '<b>Fastest today</b>' + res.top.entries.map((e) => `<span class="${e.isMe ? 'me' : ''}">${e.rank}. ${(e.name || 'Guest').replace(/[<>&]/g, '')} · ${fmt(e.score)}</span>`).join('');
}
// ---------- your woven cloth ----------
function showCloth(w, L) {
  const strip = drawStrip(w.weave.rows, L.theme.key, 24, 2), hz = horizontal(strip), cv = $('clothCv');
  cv.width = hz.width; cv.height = hz.height; cv.getContext('2d').drawImage(hz, 0, 0);
  cv.classList.remove('weave'); void cv.offsetWidth; cv.classList.add('weave');
  const V = L.vault;
  $('clothInfo').textContent = V ? (w.vaultOpened ? `✓ "${V.name}" woven: the .seun vault opened${V.meaning ? ' · ' + V.meaning : ''}` : save.vaults[L.id] ? `"${V.name}": opened on an earlier run` : `✗ "${V.name}" not woven. The vault needs ${V.need}`) : '';
  $('dropCloth').style.display = '';
}
const ui = {
  touch: isTouch,
  cardLeft: () => Math.max(0, (actCard.until || 0) - performance.now()) / 1000,   // seconds the year card stays up (THE MARKET's banner waits for it)
  toast(msg) {
    const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg;
    $('toasts').appendChild(d);
    while ($('toasts').children.length > (world && world.caption() ? 1 : 2)) $('toasts').firstChild.remove();
    setTimeout(() => d.classList.add('out'), 2600); setTimeout(() => d.remove(), 3100);
  },
  levelDone(w) { setTimeout(() => showDrop(w), 700); },
  gulag(w) { w.talk.clear(); enterCourt(w); },
  music(m) { musicMode(m === 'market' ? 'boss' : m); mediaMusic(m === 'level' ? cur().theme.key : m); },   // 'market': THE MARKET's loop (boss loop / chiptune boss mode if absent)
  tune(m) { setTune(m); },
  say(speaker, text) { return mediaSay(speaker, text); },
  voiceOn, hush: stopVoice,
};
function show(id) { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === id); }
function setState(s, screen) {
  if (state === 'drop' && s !== 'drop') settleTally();   // leaving the drop screen early never loses a high score
  state = s;
  show(screen || '');
  $('hud').classList.toggle('on', s === 'play' || s === 'pause');
  document.body.classList.toggle('playing', s === 'play' || s === 'gulag');
}

function title() {
  setState('title', 'title');
  stopVoice(); mediaMusic('title'); setGlow(null);
  $('hudYear').textContent = 'WOVEN OUT';
  const tot = Object.values(save.scores).reduce((a, b) => a + b, 0);
  $('hudVibes').textContent = '♥♥♥'; $('hudSats').textContent = String(Object.values(save.best).reduce((a, b) => a + b.coins, 0)); $('hudScore').textContent = String(tot); $('hudTime').textContent = '--:--'; $('hudExtra').textContent = tot ? 'TOTAL BEST' : '';
  world = new World(LEVELS[save.unlocked > 1 ? Math.min(save.unlocked, 6) - 1 : 0], ui);
  world.demo = true;
  $('btnPlay').textContent = save.unlocked > 1 ? `Continue · ${LEVELS[storyIdx()].year}` : 'Play · 2021';
  $('btnAcademy').innerHTML = `Academy<span class="sub"> · ${save.tutorialDone === true ? 'graduated' : 'learn every move'}</span>`;   // the sub-label hides on landscape phones
  $('titleStats').textContent = save.unlocked > 1 || nftCount() ? `${nftCount()}/18 lost artworks · ${badgeCount()}/18 badges` : '';
  $('btnPlay').focus();
}
function chapters() {
  const g = $('chapterGrid');
  g.innerHTML = '';
  const t = document.createElement('button');
  t.className = 'chap academy';
  t.innerHTML = `<span class="yr">Training</span><span class="nm">Trenches Academy</span><span class="st"></span>`;
  t.querySelector('.st').textContent = save.tutorialDone === true ? 'Graduated · every move explained' : 'Every move, explained';
  t.onclick = () => { sfx.ui(); startLevel(-1); };
  paintCard(t, TUTORIAL);
  g.appendChild(t);
  if (save.secret) {
    const sc = document.createElement('button'); sc.className = 'chap secret';
    sc.innerHTML = `<span class="yr">2027</span><span class="nm">Unwritten</span><span class="st">${save.secretDone ? 'Walked' : 'Decrypted from your cloth'}</span>`;
    sc.onclick = () => { sfx.ui(); startLevel(100); }; paintCard(sc, SECRET);
    g.appendChild(sc);
  }
  $('bearRow').style.display = bearOpen() ? '' : 'none';
  $('dragonRow').style.display = save.dragon ? '' : 'none';
  $('dragonToggle').checked = !!save.dragonOn;
  $('bearToggle').checked = !!save.bearOn;
  LEVELS.forEach((L, i) => {
    const b = document.createElement('button');
    const locked = !isOpen(i);
    const best = save.best[L.id];
    b.className = 'chap' + (locked ? ' locked' : '');
    b.disabled = locked;
    b.innerHTML = `<span class="yr"></span><span class="nm"></span><span class="st"></span><span class="bd"></span>`;
    b.querySelector('.yr').textContent = L.year;
    b.querySelector('.nm').textContent = locked ? 'Locked' : L.title;
    b.querySelector('.st').textContent = best ? `${best.coins} coins${best.time ? ' · ' + fmt(best.time) : ' · no time on the new layout yet'}` : locked ? '' : 'Not cleared';
    if (!locked) {
      const bg = save.badges[L.id] || {}, got = (save.nfts[L.id] || []).length;
      b.querySelector('.bd').innerHTML = BADGES.map((x) => `<i class="${bg[x.k] ? 'on' : ''}" title="${x.name}: ${x.how}">${x.icon}</i>`).join('') + `<em>${got}/3 art</em>` + (save.bear[L.id] ? '<em class="bear">🐻 cleared</em>' : '');
    }
    b.onclick = () => { sfx.ui(); startLevel(i); };
    if (!locked) paintCard(b, L);
    g.appendChild(b);
  });
  setState('chapters', 'chapters');
}
const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const fmt2 = (t) => `${fmt(t)}.${Math.floor((t % 1) * 10)}`;

// ---------- Modes (DESIGN.md piece 3): Story, Time Attack, Daily Challenge, 1v1 Hoops ----------
// a small painting of each year behind its card; painted one at a time, after the menu is already up
const cards = {};
function paintCard(b, L) {
  b.classList.add('pic');
  const set = () => b.style.setProperty('--card', `url(${cards[L.theme.key]})`);
  if (cards[L.theme.key]) return set();
  paintCard.n = (paintCard.n || 0) + 1;
  setTimeout(() => { paintCard.n--; cards[L.theme.key] ||= postcard(L.theme, 160, 92).toDataURL(); set(); }, 60 + paintCard.n * 40);
}
function modeCard(g, cls, yr, nm, st, go) {
  const b = document.createElement('button'); b.className = 'chap mode ' + cls;
  b.innerHTML = '<span class="yr"></span><span class="nm"></span><span class="st"></span>';
  b.querySelector('.yr').textContent = yr; b.querySelector('.nm').textContent = nm; b.querySelector('.st').textContent = st;
  b.onclick = () => { sfx.ui(); go(); }; g.appendChild(b); return b;
}
function modes() {
  taRun = null; dailyRun = null; hoops = null; $('toasts').innerHTML = '';   // no toasts left over from a level
  const g = $('modeGrid'); g.innerHTML = '';
  const T = today(), DL = LEVELS[T.idx], db = save.daily[T.key];
  modeCard(g, 'story', 'Story', 'Your 2021–2026 journey, year by year.', save.unlocked > 1 ? `Continue · ${LEVELS[storyIdx()].year}` : 'Start at 2021', () => startLevel(storyIdx()));
  modeCard(g, 'timeattack', 'Time Attack', 'Race any year against the clock and your best ghost.', `${LEVELS.filter((L) => save.best[L.id]?.fastest).length}/6 years timed`, taMenu);
  modeCard(g, 'daily', 'Daily Challenge', "Today's twist on a year. One shared board.", `${T.twist.icon} ${T.twist.name} · ${DL.year}` + (db ? ` · your best ${fmt(db)}` : ''), () => { dailyRun = T; startLevel(T.idx); });
  modeCard(g, 'hoops', '1v1 Hoops', 'THE COURT: beat a ladder of basketball bots. Keep the streak alive.', save.hoops.best ? `Best streak ${save.hoops.best}` : '5 rungs · first to 3', startHoops);
  setGlow(null); setState('modes', 'modes');
  g.querySelector('button').focus();
}
// Time Attack: pick a year; the ghost is your fastest run, else AOWISEONE's creator run
const taGhost = (id) => ghosts[id] ? { track: ghosts[id], by: 'YOU' } : CREATOR[id] ? { track: CREATOR[id].track, by: 'AOWISEONE' } : null;
function taMenu() {
  taRun = null;
  const g = $('taGrid'); g.innerHTML = '';
  LEVELS.forEach((L, i) => {
    const best = save.best[L.id]?.fastest, gh = taGhost(L.id);
    const b = modeCard(g, '', L.year, L.title, best ? `Best ${fmt2(best)}` : 'No time yet', () => { taRun = { idx: i }; startLevel(i); });
    paintCard(b, L);
    b.insertAdjacentHTML('beforeend', `<span class="tag">${gh ? 'GHOST · ' + gh.by : 'NO GHOST YET'}</span>`);
  });
  setState('ta', 'ta');
  g.querySelector('button').focus();
}
// for each tile column, the time the ghost first reached it: split = your time there minus the ghost's
function ghostReach(track, cols) {
  const r = new Float32Array(cols).fill(-1);
  for (let k = 0, far = -1; k < track.length; k += 2) { const c = Math.floor(track[k] / 16); while (far < c && far < cols - 1) r[++far] = k / 2 / 20; }
  return r;
}
// 1v1 Hoops: a ladder of five bots; after the fifth it keeps going at full strength. A loss ends the run.
const RUNGS = [
  { foe: HOOPS_FOES[0], skill: 0.36, speed: 0.92, acc: -0.1, react: 0.35, line: 'Fresh off the bench. Warm up.' },
  { foe: HOOPS_FOES[1], skill: 0.5, speed: 1, acc: 0, react: 0.2, line: 'Plays every night at this court.' },
  { foe: HOOPS_FOES[2], skill: 0.62, speed: 1, acc: 0.12, react: 0.1, line: 'Pulls up from anywhere. Contest everything.' },
  { foe: HOOPS_FOES[3], skill: 0.78, speed: 1.06, acc: 0.05, react: 0, line: 'BOSS: the one who took your name. Again.' },
  { foe: HOOPS_FOES[4], skill: 0.9, speed: 1.12, acc: 0.1, react: 0, line: 'BOSS: it read every move you ever made.' },
];
function startHoops() { $('toasts').innerHTML = ''; hoops = { rung: 0, streak: 0 }; save.hoops.runs++; persist(); og.track?.('hoops_started', {}); hoopsGame(); }
function hoopsGame() {
  const r = RUNGS[Math.min(hoops.rung, RUNGS.length - 1)], extra = Math.max(0, hoops.rung - (RUNGS.length - 1));
  const L = LEVELS[hoops.rung % LEVELS.length], label = hoops.rung < RUNGS.length ? `RUNG ${hoops.rung + 1}/${RUNGS.length}` : `OVERTIME ${extra}`;
  if (!world) world = new World(LEVELS[0], ui);
  initAudio(); sfx.check(); musicMode('boss'); mediaMusic('court'); setGlow(L.theme.key);
  court = new Court({ theme: L.theme, skill: Math.min(0.95, r.skill + extra * 0.02), speed: r.speed, acc: r.acc, react: r.react, foe: r.foe, touch: isTouch,
    intro: [`1v1 HOOPS · ${label}`, `vs ${r.foe}: ${r.line}`, `First to 3. Win to climb. Streak: ${hoops.streak}`],
    end: [['BUCKETS', hoops.rung + 1 < RUNGS.length ? `Next up: ${RUNGS[hoops.rung + 1].foe}` : 'Overtime: they only get better.'], ['RUN OVER', `Streak: ${hoops.streak}`]],
    onEnd: (won) => hoopsEnd(won) });
  $('hudYear').textContent = `1V1 HOOPS · ${label} · VS ${r.foe}`;
  mediaSay('announcer', hoopsCall(r.foe));
  $('hudVibes').textContent = '—'; $('hudSats').textContent = '—'; $('hudScore').textContent = String(hoops.streak); $('hudTime').textContent = '--:--'; $('hudExtra').textContent = 'STREAK'; hudCache = '';
  setState('gulag', '');
}
function hoopsEnd(won) {
  if (!hoops) return;
  if (won) { hoops.streak++; hoops.rung++; ui.toast(hoops.rung === RUNGS.length ? 'Ladder cleared! Overtime: keep the streak alive.' : `Streak ${hoops.streak}. Next: ${RUNGS[Math.min(hoops.rung, RUNGS.length - 1)].foe}`); hoopsGame(); return; }
  hoopsOver();
}
function hoopsOver() {
  const s = hoops ? hoops.streak : 0, prev = save.hoops.best;
  court = null; hoops = null; musicMode('level'); mediaSay('announcer', HOOPS_OVER);
  save.hoops.best = Math.max(prev, s); persist();
  og.track?.('hoops_over', { streak: s });
  $('hoopsHead').textContent = s > prev ? 'New best streak!' : 'Run over';
  $('hoopsStats').textContent = `Streak ${s} · best ${save.hoops.best}`;
  $('hoopsBoard').innerHTML = '';
  board('hoops_streak', s).then((res) => { if (!res || !res.top || !res.top.entries || !res.top.entries.length) return; $('hoopsBoard').innerHTML = '<b>Longest streaks</b>' + res.top.entries.map((e) => `<span class="${e.isMe ? 'me' : ''}">${e.rank}. ${(e.name || 'Guest').replace(/[<>&]/g, '')} · ${e.score}</span>`).join(''); });
  setState('hoopsOver', 'hoopsOver'); $('btnHoopsAgain').focus();
}

function startLevel(i, opt = {}) {
  initAudio();
  levelIdx = i;
  nerfRun = !!opt.nerf; court = null;
  const L = cur();
  if (dailyRun && dailyRun.idx !== i) dailyRun = null;
  if (taRun && taRun.idx !== i) taRun = null;
  hoops = null;
  bearRun = i >= 0 && bearOpen() && !!save.bearOn && !taRun;
  dragonRun = i >= 0 && i !== 100 && !dailyRun && !taRun && !!save.dragon && !!save.dragonOn;
  if (dailyRun || i === 100) bearRun = false;
  if (taRun || dailyRun) opt.skipStory = true;            // arcade modes: straight into play (restarts too)
  let ghost = save.ghost && !bearRun && !dragonRun && !dailyRun ? ghosts[L.id] : null;
  if (taRun) {                                            // Time Attack always races a ghost when there is one
    const gh = taGhost(L.id);
    ghost = gh ? gh.track : null;
    Object.assign(taRun, { go: false, ghostBy: gh ? gh.by : null, reach: gh ? ghostReach(gh.track, L.rows[0].length) : null, prevBest: save.best[L.id]?.fastest || null });
  }
  world = new World(L, ui, { ghost, touch: isTouch, bear: bearRun, dragon: dragonRun, twist: dailyRun ? dailyRun.twist.key : null, habits: save.habits, nerf: nerfRun, ta: !!taRun });
  // the fake you steals your name in the badge once per story year from 2023 on, somewhere in the middle (UPDATE.md task 5)
  world.nameAt = !taRun && !dailyRun && !L.tutorial && L.id >= 2 ? Math.round(L.rows[0].length * 16 * (0.35 + Math.random() * 0.25)) : null;
  setGlow(L.theme.key);
  stopVoice();
  noGoals = !!opt.noGoals;
  if (opt.skipStory) { playSong(L.theme); mediaMusic(L.theme.key); storyI = L.story.length; setState('play'); hudLabel(L); actCard(L); og.track?.('level_restarted', { level: L.id }); return; }
  storyI = 0; storyT = 0; $('story').classList.remove('asks');
  $('storyYear').textContent = L.year;
  $('storyTitle').textContent = L.title;
  $('storyText').textContent = L.story[0];
  mediaSay('me', L.story[0]);
  $('storyStep').textContent = `1 / ${L.story.length}`;
  $('btnSkipTut').style.display = i < 0 ? '' : 'none';
  setState('story', 'story');
  playSong(L.theme);
  mediaMusic(L.theme.key);
  const art = imgUrl('story-' + L.id);
  $('story').style.setProperty('--art', art ? `url("${art}")` : 'none');
  og.track?.('level_started', { level: L.id });
}
// Sega-style title card as each year starts (the world holds still under it for a moment)
function actCard(L) {
  const c = $('actCard'), n = LEVELS.indexOf(L);
  c.querySelector('.yr').textContent = L.year; c.querySelector('.nm').textContent = L.title;
  c.querySelector('.act').textContent = L.tutorial ? 'TRAINING' : L.secret ? 'ACT ?' : `ACT ${n + 1}`;
  c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
  if (world) world.freeze = 1.1;
  clearTimeout(actCard.t); actCard.t = setTimeout(() => c.classList.remove('on'), 2400); actCard.until = performance.now() + 2400;
  sfx.card();
}
function hudLabel(L) {
  $('hudYear').textContent = L.tutorial ? '' : `${taRun ? 'TIME ATTACK · ' : ''}${L.year} · ${L.title}${bearRun ? ' · BEAR MARKET' : ''}${dragonRun ? ' · 🐉 DRAGON RIDE' : ''}${dailyRun ? ' · ' + dailyRun.twist.icon + ' ' + dailyRun.twist.name.toUpperCase() : ''}${nerfRun ? ' · NO DASH / POSSESSION' : ''}`;
}
// ---------- THE COURT ----------
function courtSkill() { const c = save.court; return Math.max(0.35, Math.min(0.9, 0.62 + 0.08 * c.winStreak - 0.12 * c.lossStreak)); }
function enterCourt(w) {
  sfx.check(); musicMode('boss'); mediaMusic('court');
  court = new Court({ theme: w.L.theme, skill: courtSkill(), touch: isTouch, onEnd: (won) => leaveCourt(won) });
  setState('gulag', '');
  og.track?.('court_started', { level: w.L.id });
}
function leaveCourt(won) {
  const c = save.court;
  if (won) { c.wins++; c.winStreak++; c.lossStreak = 0; } else { c.losses++; c.lossStreak++; c.winStreak = 0; }
  persist(); og.track?.('court_result', { won: won ? 1 : 0 });
  court = null; musicMode('level'); mediaMusic(cur().theme.key);
  if (won) { world.gulagWin(); ui.music(world.arenaMusic()); setState('play'); ui.toast('Name recovered. Back in with 1 vibe.'); }
  else { const keepDaily = dailyRun; startLevel(levelIdx, { nerf: true, skipStory: true }); dailyRun = keepDaily; ui.toast('The fake kept your name. Start the year over: no dash, no possession until you finish it.'); }
}
// how to finish the year, and the two optional things in it. With a world: how far this run has got (pause menu).
function goalsHtml(L, w) {
  const art = (L.nfts || []).length, V = L.vault, open = w && w.vaultOpened, met = w && !open && V.test(w.weave.rows);
  const row = (k, text, st = '', on = false) => `<div class="g${on ? ' ok' : ''}"><b>${k}</b><span>${text}</span>${st ? `<i>${st}</i>` : ''}</div>`;
  return row('Finish', L.goal)
    + row('Optional', `Find ${art} lost artworks`, w && `${w.nfts.length}/${art}`, w && w.nfts.length === art)
    + row('Optional', `Open the seal by the stall. It needs ${V.need}`, w && (open ? 'open' : met ? 'ready' : 'not yet'), open || met);
}
function advanceStory() {
  const L = cur();
  storyI++; storyT = 0; sfx.ui();
  if (storyI === L.story.length && L.goal && !noGoals) {       // last page: what this year asks of you
    $('story').classList.add('asks'); $('storyGoals').innerHTML = goalsHtml(L); $('storyStep').textContent = ''; return;
  }
  if (storyI >= L.story.length) {
    stopVoice();                                               // a card you skipped doesn't talk over the first sign
    setState('play'); hudLabel(L); actCard(L);
    // Play starts the story; point first-timers at the Academy once
    if (levelIdx === 0 && !save.tutorialDone && !save.academyHint) { save.academyHint = true; persist(); setTimeout(() => ui.toast(isTouch ? 'New here? The Academy (on the title screen) teaches every move.' : 'New here? The Academy (on the title screen) teaches every move. Signs here explain the basics too.'), 1300); }
    return;
  }
  $('storyText').textContent = L.story[storyI];
  mediaSay('me', L.story[storyI]);
  $('storyStep').textContent = `${storyI + 1} / ${L.story.length}`;
}
function showDrop(w) {
  const L = cur();
  const d = L.drop;
  if (levelIdx < 0) return showGraduation(w);
  const ta = taRun;                                        // Time Attack: the normal drop (records, badges, board), plus the split
  $('dropBoard').textContent = ''; $('dropCloth').style.display = 'none';
  $('dropTally').innerHTML = ''; $('hiscores').innerHTML = ''; $('initials').style.display = 'none'; initialsOn = false; clearInterval(tallyT);
  if (levelIdx !== 100) for (const k of Object.keys(save.habits)) save.habits[k] += w.habit[k] || 0;
  if (w.weave.rows.length) showCloth(w, L);
  if (levelIdx === 100 || dailyRun) {
    const T = dailyRun;
    $('dropK').textContent = T ? `DAILY TWIST · ${T.twist.icon} ${T.twist.name.toUpperCase()}` : '2027';
    $('dropTitle').textContent = d.title; $('dropSub').textContent = d.sub; $('dropResult').textContent = T ? `Cleared with today's twist` : d.result;
    $('dropNote').textContent = T ? 'Daily runs keep only your best time for today. New twist tomorrow.' : d.note;
    $('dropStats').textContent = `${w.coins} coins · ${fmt(w.time)}`; $('dropBadges').innerHTML = '';
    if (T) { const prevBest = save.daily[T.key]; save.daily[T.key] = Math.min(prevBest || 1e9, w.time); if (!prevBest || w.time < prevBest) $('dropStats').textContent += ' · NEW daily best'; board('daily', +w.time.toFixed(2), { twist: T.twist.key, chapter: 'c' + L.id }).then(showBoard); }
    else save.secretDone = true;
    persist();
    $('btnNext').textContent = 'Back to chapters'; setState('drop', 'drop'); $('btnNext').focus(); return;
  }
  if (dragonRun) {
    $('dropK').textContent = 'THE DROP · DRAGON RIDE';
    $('dropTitle').textContent = d.title; $('dropSub').textContent = d.sub; $('dropResult').textContent = 'Flew it on a dragon';
    $('dropNote').textContent = 'Dragon rides are just for fun: no records, artworks or badges are saved.';
    $('dropStats').textContent = `${w.coins} coins · ${fmt(w.time)}`; $('dropBadges').innerHTML = '';
    $('btnNext').textContent = 'Back to chapters'; setState('drop', 'drop'); $('btnNext').focus(); return;
  }
  $('dropTitle').textContent = d.title; $('dropSub').textContent = d.sub;
  $('dropResult').textContent = d.result; $('dropNote').textContent = d.note;
  $('dropStats').textContent = `${w.coins} coins · ${fmt(w.time)} · ${w.deaths} ${w.deaths === 1 ? 'fall' : 'falls'}`;
  // badges and NFTs (kept forever, in any mode)
  const had = { ...(save.badges[L.id] || {}) };
  const bg = (save.badges[L.id] = { ...had });
  if (w.deaths === 0) bg.diamond = true;
  if (w.time <= L.par) bg.speed = true;
  const set = new Set(save.nfts[L.id] || []); for (const i of w.nfts) set.add(i);
  save.nfts[L.id] = [...set].sort();
  if (set.size >= (L.nfts || []).length) bg.collector = true;
  const fresh = BADGES.filter((x) => bg[x.k] && !had[x.k]);
  $('dropBadges').innerHTML = BADGES.map((x) => {
    const on = bg[x.k], now = fresh.includes(x);
    const detail = x.k === 'speed' ? `par ${fmt(L.par)}` : x.k === 'collector' ? `${set.size}/3 artworks` : w.deaths ? `${w.deaths} ${w.deaths === 1 ? 'fall' : 'falls'}` : 'no falls';
    return `<span class="badge ${on ? 'on' : ''} ${now ? 'new' : ''}"><b>${x.icon}</b>${x.name}<small>${now ? 'NEW!' : detail}</small></span>`;
  }).join('');
  for (const [k, sk] of Object.entries(SKINS)) if (sk.need && sk.need !== 'vaults' && badgeCount() >= sk.need && badgeCount() - fresh.length < sk.need) setTimeout(() => ui.toast(`Outfit unlocked: ${sk.name}. Wear it from the Gallery`), 900);
  if (bearRun) save.bear[L.id] = Math.min(save.bear[L.id] || 1e9, w.time);
  if (w.realDrop) { const was = !!save.airdrop[w.realDrop]; save.airdrop[w.realDrop] = true; if (!was) $('dropBadges').insertAdjacentHTML('beforeend', w.realDrop === 'claimed' ? '<span class="badge on new"><b>★</b>The Real Gift<small>NEW! it was real</small></span>' : '<span class="badge on new"><b>✋</b>Never Fell For It<small>NEW! walked past a real one</small></span>'); }
  scoreTally(w, L);
  if (w.vaultOpened && !save.vaults[L.id]) { save.vaults[L.id] = true; if (allVaults()) setTimeout(() => ui.toast('All six seals open. Your Kente is complete: decrypt it in the Gallery. (Kente outfit unlocked)'), 1400); }
  if (!bearRun && w.weave.rows.length) save.cloth[L.id] = encode(w.weave.rows);
  if (!bearRun) board('chapter_' + L.id, +w.time.toFixed(2)).then(showBoard);
  const prev = save.best[L.id];
  if (bearRun) { /* bear runs don't overwrite normal-mode records or ghosts */ } else if (!prev || w.coins > prev.coins || (w.coins === prev.coins && w.time < prev.time)) save.best[L.id] = { coins: w.coins, time: w.time, deaths: w.deaths };
  if (!bearRun && (!prev || !prev.fastest || w.time < prev.fastest)) { save.best[L.id].fastest = w.time; ghosts[L.id] = w.track; saveGhosts(); }
  else if (!bearRun) save.best[L.id].fastest = prev.fastest;
  save.unlocked = Math.max(save.unlocked, L.id + 1);
  persist();
  og.track?.('level_complete', { level: L.id, score: w.coins });
  $('btnNext').textContent = ta ? 'Back to Time Attack' : L.final ? 'Finish the story' : `Next: ${LEVELS[levelIdx + 1].year}`;
  $('dropK').textContent = ta ? 'TIME ATTACK' : bearRun ? 'THE DROP · BEAR MARKET' : 'THE DROP';
  if (ta) {
    const pb = ta.prevBest, dlt = pb ? w.time - pb : 0;
    $('dropResult').textContent = pb ? (dlt < 0 ? `New best: ${fmt2(w.time)} (${dlt.toFixed(1)} s)` : `${fmt2(w.time)} · best ${fmt2(pb)} (+${dlt.toFixed(1)} s)`) : `First time: ${fmt2(w.time)}`;
    $('dropNote').textContent = ta.ghostBy === 'AOWISEONE' ? (w.time < (CREATOR[L.id]?.time || 0) ? 'You beat the creator\'s run.' : 'Raced the creator\'s run. Your fastest becomes your ghost.') : 'Your fastest run becomes your ghost.';
  }
  setState('drop', 'drop');
  $('btnNext').focus();
}
// ---------- Sega-style score tally + arcade initials ----------
let tallyT = 0, initialsOn = false, initialsCtx = null, tallyPending = null;
function scoreTally(w, L) {
  const tb = w.time <= L.par ? 5000 : w.time <= L.par * 1.5 ? 2000 : w.time <= L.par * 2 ? 1000 : 0;
  const rows = [['SCORE', w.score], ['COINS BONUS', w.coins * 100], ['TIME BONUS', tb], ['NO-HIT BONUS', w.hits === 0 ? 5000 : 0], ['ART BONUS', w.nfts.length * 1000]];
  const total = rows.reduce((a, r) => a + r[1], 0);
  const el = $('dropTally');
  el.innerHTML = rows.map(([k], i) => `<div class="row"><span>${k}</span><span id="tl${i}">0</span></div>`).join('') + `<div class="row total"><span>TOTAL</span><span id="tlT">0</span></div>`;
  let i = 0, shown = 0, acc = 0;
  clearInterval(tallyT);
  const bear = bearRun;
  tallyPending = { L, total, bear };
  tallyT = setInterval(() => {
    if (i >= rows.length) { clearInterval(tallyT); $('tlT').textContent = total; sfx.big(); afterTally(L, total, bear); return; }
    const target = rows[i][1], step = Math.max(10, Math.ceil(target / 18));
    shown = Math.min(target, shown + step); $('tl' + i).textContent = shown; $('tlT').textContent = acc + shown;
    if (shown % 3 === 0 || shown === target) sfx.tick();
    if (shown >= target) { acc += target; i++; shown = 0; }
  }, 28);
  w.totalScore = total;
}
function afterTally(L, total, bear = bearRun, quiet = false) {
  tallyPending = null;
  const prev = save.scores[L.id] || 0;
  if (!bear) { save.scores[L.id] = Math.max(prev, total); if (total > prev) board('score_' + L.id, total); }
  const table = save.hiscores[L.id] || (save.hiscores[L.id] = []);
  const qualifies = !bear && total > 0 && (table.length < 5 || total > table[table.length - 1].s);
  persist();
  if (!qualifies) return showHiscores(L);
  initialsOn = true; initialsCtx = { L, total, letters: save.initials.split(''), at: 0 };
  $('initials').style.display = ''; drawInitials(); if (!quiet) sfx.win();
}
// the player left the drop screen before the tally or the initials finished: finish both now, silently,
// with their last initials, so the score is still saved and no prompt is left open behind the next screen
function settleTally() {
  if (tallyPending) { clearInterval(tallyT); const p = tallyPending; afterTally(p.L, p.total, p.bear, true); }
  if (initialsOn) confirmInitials(true);
}
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function drawInitials() {
  const C = initialsCtx; [...$('initials').querySelectorAll('.slots button')].forEach((b, i) => { b.textContent = C.letters[i]; b.classList.toggle('cur', i === C.at); });
}
function initialsKey(code) {
  const C = initialsCtx, cyc = (d) => { const i = ABC.indexOf(C.letters[C.at]); C.letters[C.at] = ABC[(i + d + ABC.length) % ABC.length]; sfx.tick(); };
  if (code === 'ArrowUp' || code === 'KeyW') cyc(1);
  else if (code === 'ArrowDown' || code === 'KeyS') cyc(-1);
  else if (code === 'ArrowLeft' || code === 'KeyA') C.at = Math.max(0, C.at - 1);
  else if (code === 'ArrowRight' || code === 'KeyD') C.at = Math.min(2, C.at + 1);
  else if (code === 'Enter' || code === 'Space') { if (C.at < 2) C.at++; else return confirmInitials(); }
  drawInitials();
}
function confirmInitials(quiet = false) {
  const C = initialsCtx, n = C.letters.join(''); save.initials = n;
  const t = save.hiscores[C.L.id]; t.push({ n, s: C.total }); t.sort((a, b) => b.s - a.s); t.length = Math.min(5, t.length);
  persist(); initialsOn = false; $('initials').style.display = 'none'; if (!quiet) sfx.check(); showHiscores(C.L, C.total);
}
function showHiscores(L, mine) {
  const t = save.hiscores[L.id] || [];
  $('hiscores').innerHTML = t.length ? t.map((e, i) => `<span class="${e.s === mine ? 'me' : ''}">${i + 1}.</span><span class="${e.s === mine ? 'me' : ''}">${e.n}</span><span class="${e.s === mine ? 'me' : ''}">${e.s}</span>`).join('') : '';
}
function showGraduation(w) {
  const d = TUTORIAL.drop;
  save.tutorialDone = true; persist();
  $('dropK').textContent = 'TRENCHES ACADEMY';
  $('dropTitle').textContent = d.title; $('dropSub').textContent = d.sub;
  $('dropResult').textContent = d.result; $('dropNote').textContent = d.note;
  $('dropStats').textContent = `${TUTORIAL.lessons.length} moves learned · ${fmt(w.time)}`;
  $('dropBadges').innerHTML = '';
  $('btnNext').textContent = save.unlocked > 1 ? 'Back to the story' : 'Start the story: 2021';
  setState('drop', 'drop');
  og.track?.('tutorial_complete', {});
  $('btnNext').focus();
}
function next() {
  sfx.ui();
  if (taRun) return taMenu();
  if (dailyRun) { dailyRun = null; return modes(); }
  if (dragonRun || levelIdx === 100) return chapters();
  if (levelIdx < 0) return startLevel(Math.min(save.unlocked, 6) - 1);
  if (LEVELS[levelIdx].final) return ending();
  startLevel(levelIdx + 1);
}
function ending() {
  const total = Object.values(save.best).reduce((s, b) => s + b.coins, 0);
  const box = $('endingLines'); box.innerHTML = '';
  ENDING.forEach((l, i) => { const p = document.createElement('p'); p.textContent = l; p.style.animationDelay = `${i * 1.3}s`; box.appendChild(p); });
  $('endingStats').textContent = `${total} coins stacked across six chapters · ${nftCount()}/18 lost artworks · ${badgeCount()}/18 badges` + (save.airdrop.claimed && save.airdrop.resisted ? ' · trusted AND resisted the real gift' : save.airdrop.claimed ? ' · you trusted the real gift (what if you hadn\'t?)' : save.airdrop.resisted ? ' · you never fell for it (but that one was real)' : '') + (Object.keys(save.bear).length ? '' : ' · Bear Market mode unlocked in Chapters') + ` · ${vaultCount()}/6 seals woven` + (allVaults() ? ' · your Kente is complete: decrypt it in the Gallery' : '');
  setState('ending', 'ending');
  og.track?.('story_finished', { score: total });
}
// generated art (fal) and credits, when present
function applyMediaArt() {
  const t = imgUrl('title');
  if (t) $('title').style.setProperty('--art', `url("${t}")`);
  const c = mediaCredits(), parts = [];
  if (c.elevenlabs) {   // name only what was generated (voices alone, or with sound / music)
    const k = [mediaCount('voice') && 'Voices', mediaCount('sfx') && 'sound', mediaCount('music') && 'music'].filter(Boolean);
    if (k.length) parts.push(`${k.length > 1 ? k.slice(0, -1).join(', ') + ' & ' + k.at(-1) : k[0]}: ElevenLabs`);
  }
  if (c.fal) parts.push('Art: fal');
  if (c.ownVoice) parts.push('Voice: AOWISEONE');   // recorded with tools/own-media.mjs
  if (c.ownArt) parts.push('Artwork: AOWISEONE');
  $('mediaCredits').textContent = parts.join(' · ');
  if (state === 'title') mediaMusic('title');
}
function toastOnTitle(msg) {
  let t = document.getElementById('titleToast');
  if (!t) { t = document.createElement('div'); t.id = 'titleToast'; document.getElementById('title').appendChild(t); }
  t.textContent = msg; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
}
function wallet() {
  const g = $('walletGrid'); g.innerHTML = '';
  for (const L of LEVELS) {
    const row = document.createElement('div'); row.className = 'wrow';
    const h = document.createElement('div'); h.className = 'wyr'; h.textContent = L.year; row.appendChild(h);
    L.nfts.forEach((n, i) => {
      const got = (save.nfts[L.id] || []).includes(i);
      const c = document.createElement('div'); c.className = 'nft' + (got ? ' got' : '');
      const art = imgUrl(`nft-${L.id}-${i}`);
      if (got && art) { const im = document.createElement('img'); im.src = art; im.alt = n.name; c.appendChild(im); }
      else if (got) { const cv = document.createElement('canvas'); cv.width = cv.height = 12; cv.getContext('2d').drawImage(nftCanvas(L, i), 0, 0); c.appendChild(cv); }
      else { const q = document.createElement('div'); q.className = 'q'; q.textContent = '?'; c.appendChild(q); }
      const t = document.createElement('span'); t.textContent = got ? n.name : 'Still lost'; c.appendChild(t);
      row.appendChild(c);
    });
    g.appendChild(row);
  }
  $('walletStats').textContent = `${nftCount()}/18 recovered · ${badgeCount()}/18 badges` + (save.airdrop.claimed ? ' · ★ The Real Gift' : '') + (save.airdrop.resisted ? ' · ✋ Never Fell For It' : '');
  // your Kente: the six chapter strips stitched together
  const strips = LEVELS.map((L) => (save.cloth[L.id] ? { rows: decode(save.cloth[L.id]), theme: L.theme.key } : null));
  const st = stitch(strips, 24, 2, 170), kc = $('kenteCv');
  kc.width = st.width; kc.height = st.height; kc.getContext('2d').drawImage(st, 0, 0);
  $('kenteLabels').innerHTML = LEVELS.map((L) => `<span class="${save.vaults[L.id] ? 'on' : ''}">${L.year}<br>${save.vaults[L.id] ? '✓ ' + L.vault.name : save.cloth[L.id] ? '✗ ' + L.vault.name : '—'}</span>`).join('');
  $('kenteStatus').textContent = allVaults() ? (save.secret ? 'Decrypted. 2027 is open in Chapters.' : 'All six seals are woven. The cloth is hiding something…') : `${vaultCount()}/6 seals woven. Weave each chapter's motif to open its vault.`;
  $('btnDecrypt').style.display = allVaults() ? '' : 'none';
  $('btnDecrypt').textContent = save.secret ? 'Read the message again' : 'Decrypt the cloth';
  $('kenteMsg').textContent = '';
  const sk = $('skinRow'); sk.innerHTML = '';
  for (const [k, v] of Object.entries(SKINS)) {
    const ok = skinOk(v);
    const b = document.createElement('button');
    b.className = 'skin' + (save.skin === k ? ' on' : '') + (ok ? '' : ' locked');
    b.disabled = !ok;
    const prevSkin = save.skin; buildHero(k);
    const cv = document.createElement('canvas'); const hs = S.hero_stand.r; cv.width = 22; cv.height = 32; cv.getContext('2d').drawImage(hs, -7, 0);
    buildHero(prevSkin);
    b.appendChild(cv);
    const t = document.createElement('span'); t.textContent = ok ? v.name : v.need === 'vaults' ? 'open all 6 seals' : `${v.need} badges`; b.appendChild(t);
    b.onclick = () => { sfx.ui(); setSkin(k); wallet(); };
    sk.appendChild(b);
  }
  setState('wallet', 'wallet');
}
function pause(on) {
  if (on && state === 'play') { const L = cur(); $('pauseGoals').innerHTML = L.goal && !taRun ? goalsHtml(L, world) : ''; setState('pause', 'pause'); setPaused(true); $('btnResume').focus(); }
  else if (!on && state === 'pause') { setState('play'); setPaused(false); }
}

// OpenGame's own menu or turn-your-phone prompt covers the game: everything stops, THE COURT too, and goes on when it closes.
// After a tab switch the pause menu stays up instead.
let hostHeld = false, hostResume = false;
function hostPause(on) {
  hostHeld = on; held.clear(); touch.clear();
  if (on) { if (state === 'play') { pause(true); hostResume = !document.hidden; } setPaused(true); return; }
  if (hostResume && state === 'pause') pause(false); else setPaused(state === 'pause');
  hostResume = false;
}

function onKey(code) {
  if (state === 'story' && (code === 'Space' || code === 'Enter' || code === 'ArrowUp' || code === 'KeyW' || code === 'KeyZ')) { if (storyT > 0.25) advanceStory(); return; }
  if (state === 'play' && (code === 'Escape' || code === 'KeyP')) { pause(true); return; }
  if (state === 'pause' && (code === 'Escape' || code === 'KeyP')) { pause(false); return; }
  if (state === 'gulag' && hoops && (code === 'Escape' || code === 'KeyP')) { hoopsOver(); return; }   // leave the ladder: the streak still counts
  if (state === 'drop' && initialsOn) { initialsKey(code); return; }
  if (state === 'drop' && (code === 'Enter' || code === 'Space')) { next(); return; }
}

function wire() {
  $('btnPlay').onclick = () => { sfx.ui(); startLevel(storyIdx()); };
  $('btnAcademy').onclick = () => { sfx.ui(); startLevel(-1); };
  $('btnSkipTut').onclick = (e) => { e.stopPropagation(); sfx.ui(); save.tutorialDone = save.tutorialDone || 'skipped'; persist(); startLevel(Math.min(save.unlocked, 6) - 1); };
  $('btnWallet').onclick = () => { sfx.ui(); wallet(); };
  $('btnWalletBack').onclick = () => { sfx.ui(); title(); };
  for (const b of $('initials').querySelectorAll('.slots button')) b.onclick = () => { initialsCtx.at = +b.dataset.i; initialsKey('ArrowUp'); };
  $('initOk').onclick = () => confirmInitials();
  $('btnDecrypt').onclick = () => {
    sfx.win(); save.secret = true; persist();
    const el = $('kenteMsg'); el.textContent = ''; let i = 0;
    const tick = () => { el.textContent = CLOTH_MESSAGE.slice(0, ++i); if (i < CLOTH_MESSAGE.length) setTimeout(tick, 28); else { $('kenteStatus').textContent = 'Decrypted. 2027 is open in Chapters.'; $('btnDecrypt').textContent = 'Read the message again'; } };
    $('kenteCv').classList.remove('decrypt'); void $('kenteCv').offsetWidth; $('kenteCv').classList.add('decrypt'); tick();
    mediaSay('me', CLOTH_MESSAGE); og.track?.('cloth_decrypted', {});
  };
  $('btnClothSave').onclick = () => { const a = document.createElement('a'); a.download = `woven-out-cloth-${cur().year}.png`; a.href = $('clothCv').toDataURL('image/png'); a.click(); };
  $('bearToggle').onchange = () => { save.bearOn = $('bearToggle').checked; persist(); sfx.ui(); };
  $('dragonToggle').onchange = () => { save.dragonOn = $('dragonToggle').checked; persist(); sfx.ui(); };
  // secret: type EMBER on the title screen (or tap the logo 5 times) to unlock the Emberhold dragon
  let code = '', taps = 0, tapT = 0;
  const unlockDragon = () => { if (save.dragon) return; save.dragon = true; save.dragonOn = true; persist(); initAudio(); sfx.dragon(); toastOnTitle('🐉 The Emberhold dragon answers! Ride it from Chapters'); og.track?.('dragon_unlocked', {}); };
  addEventListener('keydown', (e) => { if (state !== 'title' || e.key.length !== 1) return; code = (code + e.key.toUpperCase()).slice(-5); if (code === 'EMBER') unlockDragon(); });
  document.querySelector('#title .logo').addEventListener('pointerdown', () => { const n = performance.now(); taps = n - tapT < 700 ? taps + 1 : 1; tapT = n; if (taps >= 5) unlockDragon(); });
  $('btnChapters').onclick = () => { sfx.ui(); chapters(); };
  $('btnModes').onclick = () => { sfx.ui(); modes(); };
  $('btnModesBack').onclick = () => { sfx.ui(); title(); };
  $('btnTaBack').onclick = () => { sfx.ui(); modes(); };
  $('btnHoopsAgain').onclick = () => { sfx.ui(); startHoops(); };
  $('btnHoopsBack').onclick = () => { sfx.ui(); modes(); };
  $('btnChapBack').onclick = () => { sfx.ui(); title(); };
  $('btnNext').onclick = () => { if (!initialsOn) next(); };
  $('btnRetry').onclick = () => { sfx.ui(); startLevel(levelIdx); };
  $('btnResume').onclick = () => pause(false);
  $('btnRestart').onclick = () => { setPaused(false); startLevel(levelIdx, { noGoals: true }); };
  $('btnQuit').onclick = () => { setPaused(false); playSong(null); if (taRun) taMenu(); else if (dailyRun) modes(); else title(); };
  $('btnEndBack').onclick = () => { sfx.ui(); playSong(null); title(); };
  $('story').onclick = () => { if (storyT > 0.25) advanceStory(); };
  for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => { sfx.ui(); $(b.dataset.open).classList.add('on'); };
  for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => { sfx.ui(); $(b.dataset.close).classList.remove('on'); };
  const m = $('setMusic'), s = $('setSfx'), gh = $('setGhost'), crt = $('setCrt');
  m.value = save.music; s.value = save.sfx; gh.checked = save.ghost; crt.checked = save.crt;
  document.body.classList.toggle('crt', !!save.crt);
  const apply = () => { save.music = +m.value; save.sfx = +s.value; save.ghost = gh.checked; save.crt = crt.checked; document.body.classList.toggle('crt', save.crt); setVolumes({ music: save.music, sfx: save.sfx }); persist(); };
  m.oninput = s.oninput = gh.onchange = crt.onchange = apply;
  const li = $('setLight'), showLight = () => { $('lightInfo').textContent = giStatus(); };
  li.value = save.light; showLight();
  li.onchange = () => { save.light = li.value; giOff = ''; giSlow = 0; if (li.value !== 'off') save.lightSlow = false; persist(); sfx.ui(); showLight(); };
  $('settings').addEventListener('transitionstart', showLight); document.querySelector('[data-open="settings"]').addEventListener('click', showLight);
  // START / SELECT on the handheld
  $('pauseBtn').onclick = () => { sfx.ui(); if (state === 'gulag' && hoops) hoopsOver(); else if (state === 'play') pause(true); else if (state === 'pause') pause(false); else if (state === 'title') $('btnPlay').click(); else if (state === 'story') advanceStory(); else if (state === 'drop' && !initialsOn) next(); };
  $('selectBtn').onclick = () => { sfx.ui(); if (state === 'play') pause(true); else if (state === 'title' || state === 'chapters') wallet(); else if (state === 'wallet') title(); };
  // PRESS START: the first press plays the boot jingle (the browser allows sound only after an input)
  let booted = false;
  const boot = () => { if (booted) return; booted = true; handheldOn = true; initAudio(); $('pressStart').style.visibility = 'hidden';   /* keeps its space: the menu must not move under a press */ const b = $('boot'); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 1850); sfx.boot(); mediaSay('me', 'WISE-ONE!'); };
  addEventListener('keydown', boot, { once: true }); addEventListener('pointerdown', boot, { once: true });
  setVolumes({ music: save.music, sfx: save.sfx });
  document.addEventListener('pointerdown', () => initAudio(), { once: false });
  document.addEventListener('keydown', () => initAudio());
  document.addEventListener('visibilitychange', () => { if (document.hidden) { hostResume = false; pause(true); } });
}

// ---------- HUD ----------
let hudCache = '';
function hud() {
  const w = world, p = w.p;
  const L = cur();
  // Time Attack: live split against the ghost where you are now (green ahead, red behind)
  let split = null;
  if (taRun && taRun.reach && taRun.go) { const c = Math.max(0, Math.min(taRun.reach.length - 1, Math.floor((p.x + 5) / 16))), gt = taRun.reach[c]; if (gt >= 0) split = Math.round((w.time - gt) * 10) / 10; }
  const s = `${p.vibes}|${w.coins}|${w.tokens}|${w.notes}|${Math.floor(w.time)}|${w.nfts.length}|${w.score}|${split}|${taRun ? Math.floor(w.time * 10) : ''}`;
  if (s === hudCache) return;
  hudCache = s;
  const max = w.bear ? 1 : 3;
  $('hudVibes').textContent = '♥'.repeat(Math.max(0, p.vibes)) + '♡'.repeat(Math.max(0, max - p.vibes));
  $('hudSats').textContent = String(w.coins);
  $('hudScore').textContent = String(w.score);
  const nf = L.nfts ? `ART ${w.nfts.length}/${L.nfts.length}` : '';
  $('hudExtra').textContent = L.id === 4 ? `Grandma ${w.tokens}/5 · ♪ ${w.notes} · ${nf}` : nf;
  $('hudTime').textContent = taRun ? fmt2(w.time) + (split === null ? '' : ` ${split <= 0 ? '−' : '+'}${Math.abs(split).toFixed(1)}`) : fmt(w.time);
  $('hudTime').classList.toggle('ahead', split !== null && split <= 0); $('hudTime').classList.toggle('behind', split !== null && split > 0);
  if (taRun) $('hudExtra').textContent = (taRun.ghostBy ? `GHOST · ${taRun.ghostBy}` : 'NO GHOST YET') + (taRun.go ? '' : ' · MOVE TO START');
}

// the fake you borrows your name: the badge reads FAKE_WISEONE for 1.5 s, then snaps back with a burst of static
// never in a boss fight, THE MARKET, the finale or THE COURT (state 'gulag'), never in Time Attack / Daily (nameAt is null there)
function nameTick(w) {
  if (!w.nameAt || w.nameStolen || w.p.x < w.nameAt || w.p.dead > 0 || w.reverting) return;
  if ((w.boss && w.boss.active && !w.boss.beaten) || (w.mboss && w.mboss.active && !w.mboss.beaten) || (w.escort && w.escort.active && !w.escort.done)) return;
  w.nameStolen = true;
  const el = $('hudYear'), b = $('badge'), was = el.textContent;
  b.style.width = getComputedStyle(b).width;              // pinned while the text is swapped: no layout shift
  el.textContent = 'FAKE_WISEONE'; b.classList.add('stolen');
  setTimeout(() => {
    b.classList.remove('stolen'); b.style.width = '';
    if (world !== w) return;                              // a new level or screen already wrote its own label
    el.textContent = was; if (state === 'play') sfx.static();
  }, 1500);
}

// ---------- loop ----------
// ---------- lighting (piece 4): radiance cascades when wanted and safe; the Canvas 2D lighting is always the fallback ----------
let gi = null, giOff = '', giSlow = 0, giDt = 1 / 60;
function giUse() {
  if (save.light === 'off' || giOff) return false;
  if (!gi) gi = new GI();
  if (!gi.ok) return false;
  return save.light === 'on' || (!gi.software && !save.lightSlow);   // Auto: never on a software renderer, or after this device ran it slow
}
function giStatus() {
  if (save.light === 'off') return 'Off: the classic lighting.';
  if (!gi) gi = new GI();
  if (!gi.ok) return `Not available here (${gi.reason || 'no WebGL2'}): the classic lighting.`;
  if (save.light === 'auto' && gi.software) return 'Auto: off (software graphics).';
  if (save.light === 'auto' && save.lightSlow) return 'Auto: off (it ran slow on this device). Choose On to force it.';
  if (giOff) return 'Switched off this session to keep things smooth.';
  return 'On: every light casts soft light and shadows.';
}
// a frame interval over 20 ms on average for 2 s turns it off (Auto remembers; On only for this session)
function giGuard(dt) {
  giDt = giDt * 0.9 + dt * 0.1;
  giSlow = giDt > 0.02 ? giSlow + dt : 0;
  if (giSlow < 2) return;
  giOff = 'slow'; giSlow = 0; if (save.light === 'auto') { save.lightSlow = true; persist(); }
  ui.toast('Lighting off to keep things smooth');
}

let last = performance.now();
const prof = { avg: 0, max: 0 };
const demoInput = { left: false, right: false, jump: false, jumpPressed: false };
// ---------- attract mode: the title idles for 6 s → the years play behind one-line captions (any press returns) ----------
const at = (i, x) => (LEVELS[i].at ? LEVELS[i].at(x) : x);     // old column → column on the rebuilt layout
const ATTRACT = [
  { i: 0, x: at(0, 26), cap: 'A true story, 2021 → 2026. It starts with ₦2,000 and a new obsession.' },
  { i: 2, x: at(2, 104), cap: 'THE SPACE: a whole room is told the fake account is you. Prove them wrong.' },
  { i: 4, x: at(4, 62), cap: 'Dash INTO a scammer to take over their account. Fly as a scam DM. Fire their fees back.' },
  { i: 3, x: at(3, 96), cap: 'Bull runs make you light. Bear markets rain red candles.' },
  { i: 1, x: at(1, 40), cap: 'Made a mistake? Hold R to rewind time. It even undoes a fall.' },
  { i: 5, x: at(5, 22), cap: 'The Kente Seal decrypts scam messages and shows the hidden path.' },
];
let idleT = 0, attract = -1, attractT = 0, wokeAt = -1e9, handheldOn = false;   // handheldOn: the first press booted it
function attractStep() {
  attract = (attract + 1) % ATTRACT.length; attractT = 0;
  const c = ATTRACT[attract], L = LEVELS[c.i];
  world = new World(L, ui); world.demo = true; world.cam.x = c.x * 16; setGlow(L.theme.key);
  $('attractYr').textContent = `${L.year} · ${L.title}`;
  const cap = $('attractCap'); cap.textContent = c.cap; cap.style.animation = 'none'; void cap.offsetWidth; cap.style.animation = '';
}
function endAttract() {
  idleT = 0; if (attract < 0) return;
  attract = -1; wokeAt = performance.now(); document.body.classList.remove('attract');
  if (state === 'title') title();
}
// a press while the attract mode runs only wakes the title (it never also clicks a menu button)
for (const type of ['keydown', 'pointerdown']) addEventListener(type, (e) => { if (attract >= 0) { e.preventDefault(); e.stopImmediatePropagation(); endAttract(); } else idleT = 0; }, true);
addEventListener('click', (e) => { if (performance.now() - wokeAt < 450) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
function tickAttract(dt) {
  if (state !== 'title') { if (attract >= 0) { attract = -1; document.body.classList.remove('attract'); } idleT = 0; return; }
  if (attract >= 0 && (input.jumpPressed || input.dashPressed || input.left || input.right || input.up || input.down)) return endAttract();   // gamepad
  if (window.__noAttract) return;                  // tests that don't test it switch it off
  idleT += dt;
  // longer before the first press, so it never steals a first click
  if (attract < 0 && idleT > (handheldOn ? 6 : 12)) { document.body.classList.add('attract'); attractStep(); }
  else if (attract >= 0 && (attractT += dt) > 5.5) attractStep();
}

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  pollInput();
  musicTick();
  updateAudioFx(world, state);
  if (state === 'story') storyT += dt;
  tickAttract(dt);
  if (!world) return;
  const t0 = performance.now();
  if (state === 'gulag' && court) {
    if (!hostHeld) court.update(dt, input);
    input.jumpPressed = false; input.dashPressed = false; input.downPressed = false;
  }
  fitView(state === 'gulag' && court ? 'court' : 'world');
  if (state === 'gulag' && court) {                // (the match may have just ended inside update)
    const t0g = performance.now();
    court.render(bctx, vw, VH);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(buf, 0, 0, vw, vh, ox, oy, Math.round(vw * scale), gh);
    ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, Math.round(vw * scale), gh); ctx.clip(); court.renderText(ctx, scale, ox, oy); ctx.restore();
    const msg = performance.now() - t0g; prof.avg = prof.avg * 0.97 + msg * 0.03;
    return;
  }
  if (state === 'play') {
    world.update(dt, input);
    if (taRun && !taRun.go) { if (input.left || input.right || input.jump || input.dash || input.up || input.down) taRun.go = true; else world.time = 0; }   // the clock waits for your first move
    hud(); nameTick(world);
  }
  else if (state === 'title' || state === 'chapters') { world.cam.x += dt * 20; world.update(dt, demoInput); }
  input.jumpPressed = false;
  if (state === 'pause') return;           // keep last frame on screen
  const useGI = giUse();
  world.giOn = useGI;
  world.render(bctx, vw, vh);
  let frame = buf;
  if (useGI) {
    try { frame = gi.render(buf, world, vw, vh, world.cx, world.cy); } catch (e) { gi.ok = false; gi.reason = String(e && e.message || e); frame = buf; }
    if (state === 'play') giGuard(dt);
  }
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(frame, 0, 0, vw, vh, ox, oy, Math.round(vw * scale), gh);
  if (state === 'play') { world.view = { x: ox, y: oy, w: Math.round(vw * scale), h: gh }; ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, world.view.w, gh); ctx.clip(); world.renderText(ctx, scale, ox, oy); ctx.restore(); }
  const ms = performance.now() - t0;
  prof.avg = prof.avg * 0.97 + ms * 0.03; prof.max = Math.max(prof.max * 0.999, ms);
}

const breathe = () => new Promise((f) => setTimeout(f));   // lets a slow phone answer between the steps of startup
async function boot() {
  buildSprites(save.skin); await breathe();
  $('logoArt').replaceWith(Object.assign(wovenLogo(), { id: 'logoArt' }));
  setSkin(save.skin); await breathe();
  resize();
  addEventListener('resize', resize);
  wire();
  title(); await breathe();
  loadMedia().then((ok) => { if (ok) applyMediaArt(); });
  // warm: render one frame of every chapter's tiles & backgrounds is cheap; just one now
  world.render(bctx, vw, vh);
  $('loading').classList.remove('on');
  requestAnimationFrame(loop);
  await started;
  og.ready();
  og.onPause(hostPause);
  og.audio.onHostMute((m) => setHostMuted(m));
}
window.__trenches = { hostPause, get attract() { return attract; }, get gi() { return gi; }, lighting: () => ({ mode: save.light, on: giUse(), ok: !!gi && gi.ok, software: !!gi && gi.software, float: !!gi && gi.float, renderer: gi && gi.renderer, reason: gi && gi.reason, off: giOff, status: giStatus() }), giGuard, modes, taMenu, get taRun() { return taRun; }, get hoops() { return hoops; }, hoopsOver, boardLog, CREATOR,
  // AOWISEONE: after timing each year in Time Attack, run copy(__trenches.exportGhosts()) in the console and paste it into src/creator-ghosts.json
  exportGhosts: () => JSON.stringify(Object.fromEntries(LEVELS.filter((L) => ghosts[L.id] && save.best[L.id]?.fastest).map((L) => [L.id, { time: +save.best[L.id].fastest.toFixed(2), track: ghosts[L.id] }]))), get initialsOn() { return initialsOn; }, get tallyPending() { return !!tallyPending; }, confirmInitials, actCard, get court() { return court; }, enterCourt, leaveCourt, today, SECRET, get dailyRun() { return dailyRun; }, set dailyRun(v) { dailyRun = v; }, media: mediaState, prof, get world() { return world; }, get state() { return state; }, startLevel, LEVELS, TUTORIAL, save, advanceStory, wallet, chapters, title, persist };
boot();
