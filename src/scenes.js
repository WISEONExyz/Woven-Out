// What makes a year an experience instead of one long run. A level can declare (all optional, x values in tiles):
//   scenes:  [{ x, name, sub, tod, dark, fade, music }]  the place, the hour and the tune change as you walk; `fade` = tiles the hour takes to turn
//   moments: [{ x, kind }]                               one-time events ('prize': the ₦2,000 lands and it rains coins)
//   decor:   [{ k, x, y }]                               big painted things behind the path (S['decor_' + k]), standing on row y
//   crowd:   [{ x, sprite }]                             people in the background who cheer when something good happens
//   traffic: [{ x0, x1, v, fleet }]                      a road of moving buses you can ride (platforms; see trafficAt)
//   canvases:[{ x, y }]                                  blank frames you paint by touching them
//   pads:    [{ x, w }]                                  speakers that throw you up (platforms; PAD_V)
//   lanterns:[{ path: [[x, y]...], v }]                  a paper lantern that carries you along a path (platform; lanternPath)
//   beams:   [{ x0, x1, period }], covers: [{ x0, x1 }]  searchlights that sweep the ground, and the stalls that hide you
//   storm:   { x0, x1, every }                           accusations fall while you are inside; solid roofs stop them
//   clouds:  [{ x, y, w }], vanish: { x, y }             platforms that are all gone the moment you reach x (above row y)
//   live:    { x0, x1 }                                  a stream: chat reacts to how you play
//   shun:    [{ x0, x1 }]                                people there turn their backs; whispers
//   a chase with seal: true (and beams with seal: true) ends when you stand still and scan it with the Kente Seal
//   chase:   { x0, x1 }                                  a swarm that starts behind you at x0 and gives up at x1
// Everything is drawn from sprites baked at boot. Entities never allocate per frame.
import { S, OUTLINE } from './sprites.js';
import { sfx } from './audio.js';

const TS = 16, PW = 10, PH = 15;
export const PAD_V = 590;                                                     // a speaker's throw: about 7 tiles

// ---------- traffic ----------
export const BUS = { danfo: { w: 52, y: 224 }, molue: { w: 84, y: 204 } };   // width, height of the roof (px)
const GAPS = [44, 52, 40, 56];                                                // between bumpers: always an easy jump
// the convoy of one road: offsets of every bus, and the length after which it repeats. It is longer than the road, so buses never pop in.
export function convoy(r) {
  const out = [], road = (r.x1 - r.x0) * TS; let x = 0, i = 0;
  while (x < road + 100 || i % r.fleet.length) { const k = r.fleet[i % r.fleet.length]; out.push({ k, off: x }); x += BUS[k].w + GAPS[i % GAPS.length]; i++; }
  return { list: out, span: x };
}
// where the roofs are after t seconds, cut to the road: [{ k, raw, x, w, y }] (the path solver uses it too)
export function trafficAt(r, t) {
  const C = convoy(r), X0 = r.x0 * TS, X1 = r.x1 * TS;
  return C.list.map(({ k, off }) => { const raw = X0 - 100 + ((off + t * r.v) % C.span), x = Math.max(X0, raw), w = Math.max(0, Math.min(X1, raw + BUS[k].w) - x); return { k, raw, x, w, y: BUS[k].y }; });
}

// every point of a lantern's path, 6 px apart (the path solver walks it)
export function lanternPath(l) {
  const out = []; for (let i = 1; i < l.path.length; i++) { const [ax, ay] = l.path[i - 1], [bx, by] = l.path[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) * TS / 6); for (let k = 0; k < n; k++) out.push([(ax + (bx - ax) * k / n) * TS, (ay + (by - ay) * k / n) * TS]); }
  const e = l.path[l.path.length - 1]; out.push([e[0] * TS, e[1] * TS]); return out;
}
export const LANTERN_W = 48;

export function initScenes(w, opts) {
  const L = w.L;
  for (const c of L.canvases || []) w.ents.push({ t: 'canvas', x: c.x * TS, y: c.y * TS, w: 16, h: 16, on: false, i: w.ents.length });
  for (const h of L.hoops || []) w.ents.push({ t: 'hoop', x: h.x * TS, y: h.y * TS, w: 18, h: 6, net: 0 });
  for (const c of L.blimps || []) w.ents.push({ t: 'blimp', x: c.x * TS, y: c.y * TS, w: 96, h: 40, up: 0 });
  for (const c of L.bait || []) w.ents.push({ t: 'big', bait: true, x: c.x * TS + 2, y: c.y * TS + 2, w: 12, h: 12 });
  for (const c of L.pads || []) w.plats.push({ t: 'pad', x: c.x * TS, y: (c.y || 14) * TS - 9, w: (c.w || 2) * TS, h: 9, hit: 0, dx: 0, dy: 0 });
  for (const c of L.clouds || []) w.plats.push({ t: 'cloud', x: c.x * TS, y: c.y * TS, w: c.w * TS, h: 8, st: 'idle', dx: 0, dy: 0 });
  for (const l of L.lanterns || []) { const pts = lanternPath(l); w.plats.push({ t: 'lantern', pts, v: l.v || 58, k: 0, st: 'wait', tm: 0, x: pts[0][0], y: pts[0][1], w: LANTERN_W, h: 8, dx: 0, dy: 0 }); }
  w.lanterns = w.plats.filter((q) => q.t === 'lantern'); w.pads = w.plats.filter((q) => q.t === 'pad');
  w.beams = (L.beams || []).map((b, i) => ({ ...b, X0: b.x0 * TS, X1: b.x1 * TS, t: i * 1.3, x: b.x0 * TS, dead: false })); w.covers = (L.covers || []).map((c) => [c.x0 * TS, c.x1 * TS]); w.seen = 0;
  w.painted = 0; w.band = 0; w.grey = L.grey ? 1 : 0; w.greyOut = false; w.glitchT = 0; w.stormT = 0; w.vanished = false;
  w.chat = L.live ? { X0: L.live.x0 * TS, X1: L.live.x1 * TS, on: false, viewers: 3, lines: [], n: 0, cd: 0, gift: 40, idle: 0, was: null } : null;
  w.scenes = L.scenes || null; w.sceneI = -1; w.place = null; w.cheer = 0;
  w.moments = (L.moments || []).map((m) => ({ ...m, done: false }));
  w.crowd = (L.crowd || []).map((c, i) => ({ ...c, x: c.x * TS, ph: i * 1.7 }));
  w.roads = (L.traffic || []).map((r) => {
    const C = convoy(r), R = { ...r, X0: r.x0 * TS, X1: r.x1 * TS, span: C.span, t: 0, buses: [] };
    for (const { k, off } of C.list) { const pl = { t: 'bus', k, off, raw: 0, x: 0, y: BUS[k].y, w: 0, h: 8, dx: 0, dy: 0 }; R.buses.push(pl); w.plats.push(pl); }
    moveRoad(R, 0); return R;
  });
  w.chase = L.chase ? { X0: L.chase.x0 * TS, X1: L.chase.x1 * TS, seal: !!L.chase.seal, on: false, done: false, x: 0, t: 0 } : null;
  w.quiet = !!opts.ta;                          // Time Attack: no stamps or captions over the run
}
function moveRoad(R, dt) {
  R.t += dt;
  for (const b of R.buses) {
    const was = b.raw; b.raw = R.X0 - 100 + ((b.off + R.t * R.v) % R.span);
    b.x = Math.max(R.X0, b.raw); b.w = Math.max(0, Math.min(R.X1, b.raw + BUS[b.k].w) - b.x);
    b.dx = b.raw >= was ? R.v * dt : 0;         // riders move with the bus even while its nose is still under the bridge ramp
  }
}

// fixed step, before the player moves (riders are carried by dx)
export function stepRoads(w, dt) {
  for (const R of w.roads) moveRoad(R, dt);
  const p = w.p;
  if (p.ride && p.ride.t === 'pad' && p.dead <= 0) { p.ride.hit = 1; p.vy = -PAD_V; p.onGround = false; p.ride = null; p.canDash = true; p.airJump = 1; p.sq = 1.5; sfx.note(1 + ((w.time * 3) | 0) % 5); w.burst(p.x + PW / 2, p.y + PH, 8, '#ff5fa2', 70, 0.4, 40); }
  for (const q of w.pads) if (q.hit > 0) q.hit = Math.max(0, q.hit - dt * 3);
  for (const l of w.lanterns) {
    const x0 = l.x, y0 = l.y, n = l.pts.length - 1;
    if (p.dead > 0) { l.st = 'wait'; l.k = 0; }                                             // you fell: it goes back for you
    if (l.st === 'wait' && p.ride === l) { l.st = 'go'; sfx.place(); }
    if (l.st === 'go') { l.k = Math.min(n, l.k + l.v / 6 * dt); if (l.k >= n) { l.st = 'end'; l.tm = 0; } }
    if (l.st === 'end' && p.ride !== l && (l.tm += dt) > 4) { l.st = 'wait'; l.k = 0; }
    const i = Math.min(n - 1, l.k | 0), f = l.k - i, a = l.pts[i], b = l.pts[i + 1];
    l.x = a[0] + (b[0] - a[0]) * f; l.y = a[1] + (b[1] - a[1]) * f; l.dx = l.x - x0; l.dy = l.y - y0;
    if (Math.abs(l.dx) > 20 || Math.abs(l.dy) > 20) { l.dx = l.dy = 0; if (p.ride === l) p.ride = null; }
  }
}

export function stepScenes(w, dt) {
  const p = w.p, col = (p.x + PW / 2) / TS;
  if (w.cheer > 0) w.cheer -= dt;
  const P = w.place;                           // a place name waits (up to 4 s) for the line in the caption strip; a warning doesn't
  if (P) { if (P.t >= 0 && P.t < 0.05 && !P.hot && w.caption() && (P.wait = (P.wait || 0) + dt) < 4) P.t = 0; else if ((P.t += dt) > 3.2) w.place = null; }
  if (w.scenes) {
    let i = 0; while (i + 1 < w.scenes.length && col >= w.scenes[i + 1].x) i++;
    if (i > w.sceneI) {                         // only forward: walking back never replays an entrance
      const s = w.scenes[i], first = w.sceneI < 0; w.sceneI = i;
      if (!w.quiet) w.place = { text: s.name, sub: s.sub, t: first ? -2.2 : 0 };       // the first one waits for the year card
      if (s.music && w.ui.tune) w.ui.tune(s.music);
      if (!first) sfx.place(s.bell);
    }
  }
  for (const m of w.moments) if (!m.done && col >= m.x && (m.y === undefined || p.y < m.y * TS)) { m.done = true; if (MOMENTS[m.kind]) MOMENTS[m.kind](w, m); }
  if (w.rain) {                                 // coins falling out of a clear sky
    const r = w.rain; r.t -= dt; r.next -= dt;
    if (r.next <= 0) { r.next = 0.085;  w.ents.push({ t: 'scatter', x: Math.max(4, p.x - 90 + Math.random() * 210), y: w.cam.y - 10, w: 8, h: 8, vx: (Math.random() - 0.5) * 30, vy: 40, life: 5, grace: 0 }); }
    if (r.t <= 0) w.rain = null;
  }
  if (w.chase) stepChase(w, w.chase, dt);
  if (w.grey > 0 && w.greyOut) w.grey = Math.max(0, w.grey - dt / 1.6);
  if (w.glitchT > 0) w.glitchT -= dt;
  if (w.L.band) for (const e of w.ents) if (e.t === 'npc' && e.near && !e.met) {      // every friend adds a part to the song
    e.met = true; w.band++; w.cheer = 2.5; if (w.ui.tune) w.ui.tune({ layers: w.band }); sfx.nft(); w.float(e.x - 22, e.y - 20, ['+ MELODY', '+ DRUMS', '+ HARMONY'][w.band - 1] || '♪', '#ffd34a');
  }
  if (w.beams.length) stepBeams(w, dt);
  const T = w.L.storm;
  if (T && col > T.x0 && col < T.x1 && p.dead <= 0 && (w.stormT -= dt) <= 0) { w.stormT = T.every; w.ents.push({ t: 'shot', kind: 'bubble', x: p.x - 30 + Math.random() * 150, y: Math.max(-10, w.cam.y - 12), w: 14, h: 9, vx: 0, vy: 30, g: 150, life: 5, msg: 'Accused!' }); }
  for (const z of w.L.shun || []) if (col > z.x0 && col < z.x1 && !z.kind) for (const c of w.crowd) if (!c.said && Math.abs(c.x - p.x) < 60) { c.said = true; w.float(c.x - 12, 14 * TS - 34, WHISPERS[(w.whisper = (w.whisper || 0) + 1) % WHISPERS.length], '#d8a8ff'); }
  if (w.chat) stepChat(w, w.chat, dt);
}
const WHISPERS = ['is that him?', "don't look", 'I heard…', 'screenshot it', 'same handle', 'he said what?'];
// may a searchlight see you here?
export function covered(w) { const x = w.p.x + PW / 2; return w.covers.some(([a, b]) => x > a && x < b); }
export function beamsSealed(w) { return w.beams.length > 0 && w.beams.every((b) => b.dead); }
function stepBeams(w, dt) {
  const p = w.p, x = p.x + PW / 2; let lit = false;
  for (const b of w.beams) {
    if (b.dead) continue;
    b.t += dt; b.x = (b.X0 + b.X1) / 2 + Math.sin((b.t / b.period) * Math.PI * 2) * (b.X1 - b.X0) / 2;
    if (Math.abs(x - b.x) < 20 && p.y > 40 && p.dead <= 0 && p.hurt <= 0 && !p.possess && !covered(w)) lit = true;
  }
  w.seen = Math.max(0, Math.min(1, w.seen + (lit ? dt / 0.34 : -dt * 3)));              // a third of a second to get out of the light
  if (lit && !w._lit) sfx.static(); w._lit = lit;
  if (w.seen >= 1) { w.seen = 0; w.hurt('THERE HE IS!'); }
}
// the Kente Seal, turned on the things that used to chase you. Returns true when it did something.
export function sealScenes(w) {
  const C = w.chase, p = w.p; let hit = false;
  if (C && C.seal && C.on && !C.done) {
    if (p.x - C.x > 190) { w.float(p.x - 40, p.y - 26, 'let them come closer…', '#9fd8ff'); hit = true; }
    else {
      C.done = true; C.end = 1; C.sealed = true; hit = true; w.shake = 0.4; w.cheer = 3; if (w.place && w.place.hot) w.place = null; sfx.nft();
      for (let k = 0; k < 6; k++) w.burst(C.x - (k % 3) * 22, 80 + k * 26, 18, ['#f2b705', '#1f8a48', '#d0202e'][k % 3], 150, 0.9, 40);
      w.stamp = { text: 'SEEN THROUGH', color: '#7dffb0', t: 0, max: 1.5 };
    }
  }
  if (w.beams.length && w.beams[0].seal && !beamsSealed(w) && w.beams.some((b) => p.x > b.X0 - 80 && p.x < b.X1 + 80)) {
    for (const b of w.beams) b.dead = true; hit = true; w.cheer = 4; w.seen = 0; w.stamp = { text: 'THE TRUTH IS OUT', color: '#7dffb0', t: 0, max: 1.5 }; sfx.nft();
  }
  return hit;
}
// ---------- live on stream: chat has opinions ----------
const CHAT = {
  start: ['first', 'WE LIVE', 'yo wiseone!!', 'sound good? yes'], idle: ['is he frozen', 'bro is afk', 'mods is he ok', 'loading…'], hurt: ['LMAOOO', 'F', 'clip that', 'pain', 'my grandma cleared this'],
  stomp: ['BLOCKED HIM', 'get em', 'bye scammer', 'W mod'], dash: ['SPEED', 'ok movement', 'smooth'], coin: ['cha ching', 'share it with chat', 'eating good'], jump: ['hops', 'parkour!!', 'up up up'], gift: ['GIVEAWAY', 'chat we eating', 'W streamer', 'love this guy'], fall: ['he fell again', 'NOOO', 'gravity 1, wiseone 0'],
};
const NAMES = ['viewer12', 'chat_4', 'mod', 'night_owl', 'jollof', 'pixelkid', 'lurker', 'femi.exe'];
function chatSay(w, C, kind) { const P = CHAT[kind]; C.n++; C.lines.push({ who: NAMES[(C.n * 5) % NAMES.length], text: P[(C.n * 7 + kind.length) % P.length], t: 0, c: C.n % 4 }); if (C.lines.length > 5) C.lines.shift(); }
function stepChat(w, C, dt) {
  const p = w.p, inside = p.x > C.X0 && p.x < C.X1;
  if (inside && !C.on) { C.on = true; C.was = null; for (let i = 0; i < 2; i++) chatSay(w, C, 'start'); sfx.place(); }
  if (!inside && C.on) { C.on = false; C.lines.length = 0; return; }
  if (!C.on) return;
  C.cd -= dt; for (const l of C.lines) l.t += dt;
  const now = { hits: w.hits, deaths: w.deaths, coins: w.coins, score: w.score, dash: p.dashT > 0, air: !p.onGround }, was = C.was || now; C.was = now;
  C.idle = Math.abs(p.vx) < 5 && p.onGround ? C.idle + dt : 0;
  let k = null, v = 0;
  if (now.deaths > was.deaths) { k = 'fall'; v = 9; } else if (now.hits > was.hits) { k = 'hurt'; v = 12; } else if (now.score >= was.score + 100) { k = 'stomp'; v = 14; } else if (now.dash && !was.dash) { k = 'dash'; v = 3; } else if (now.coins > was.coins && C.cd <= 0) { k = 'coin'; v = 2; } else if (now.air && !was.air && C.cd <= 0) { k = 'jump'; v = 2; } else if (C.idle > 3) { k = 'idle'; v = -3; C.idle = 0; }
  if (k) { C.viewers = Math.max(1, C.viewers + v); if (C.cd <= 0 || v > 8) { chatSay(w, C, k); C.cd = 0.55; } }
  if (C.viewers >= C.gift) { C.gift += 45; chatSay(w, C, 'gift'); w.rain = { t: 1, next: 0 }; sfx.big(); w.float(p.x - 24, p.y - 24, 'CHAT GIFT!', '#ffd34a'); }
}
const MOMENTS = {
  colour(w) { w.greyOut = true; w.cheer = 3; sfx.nft(); w.burst(w.p.x + 5, w.p.y, 40, '#ff5fa2', 170, 1, 20); w.burst(w.p.x + 5, w.p.y, 30, '#7fdbff', 150, 1, 20); if (w.ui.tune) w.ui.tune({ mute: false }); },
  sale(w) { w.cheer = 5; w.rain = { t: 0.7, next: 0 }; w.shake = 0.15; sfx.prize(); if (!w.quiet) w.stamp = { text: 'SOLD · $0.50', color: '#ffd34a', t: 0, max: 1.9 }; },
  glitch(w) { w.glitchT = 0.45; sfx.static(); },
  truth(w) { w.cheer = 6; w.friendly = true; sfx.nft(); },
  vanish(w) {
    w.vanished = true; w.shake = 0.5; sfx.dump(); for (const q of w.plats) if (q.t === 'cloud') { q.st = 'gone'; for (let k = 0; k < 5; k++) w.burst(q.x + (k + 0.5) * q.w / 5, q.y + 4, 5, '#ffffff', 70, 0.7, -20); }
    for (const e of w.ents) { if (e.bait) e.dead = true; if (e.t === 'blimp') e.up = 1; }
    w.p.ride = null; w.scatter(Math.min(w.coins, 10)); if (!w.quiet) w.stamp = { text: 'AIR: GONE', color: '#ff7a88', t: 0, max: 1.8 };
  },
  prize(w) {
    w.rain = { t: 3, next: 0 }; w.cheer = 4.5; w.shake = 0.2; sfx.prize();
    if (!w.quiet) w.stamp = { text: 'YOU WON ₦2,000', color: '#ffd34a', t: 0, max: 1.9 };
  },
};

// ---------- the chase: everyone who heard about the ₦2,000 ----------
function stepChase(w, C, dt) {
  const p = w.p;
  if (C.done) { if (C.end > 0) C.end -= dt; return; }
  if (!C.on) {
    if (p.x > C.X0) { C.on = true; C.x = p.x - 250; sfx.scam(); w.shake = 0.35; if (!w.quiet) w.place = { text: C.seal ? 'THEY ARE BACK' : 'THEY HEARD ABOUT THE MONEY', sub: C.seal ? (w.ui.touch ? 'This time, stand still. ▼ scans.' : 'This time, stand still. ↓ scans.') : 'Run.', t: 0, hot: true }; }
    return;
  }
  C.t += dt;
  if (p.dead > 0) { C.x = Math.min(C.x, p.x - 120); C.lost = true; return; }
  if (C.lost) { C.lost = false; C.x = p.x - 260; }                 // back at a checkpoint: a fresh head start
  if (p.x > C.X1) {                                                 // over the bridge: they are stuck in the go-slow
    C.done = true; C.end = 1.2; if (w.place && w.place.hot) w.place = null; sfx.pop(); w.shake = 0.25; w.cheer = 3;
    for (let k = 0; k < 4; k++) w.burst(C.x - k * 16, 120 + k * 26, 16, k % 2 ? '#d9a0ff' : '#b04cff', 130, 0.8, 60);
    w.float(p.x - 40, p.y - 26, 'STUCK IN THE GO-SLOW!', '#7dffb0'); return;
  }
  const gap = p.x - C.x;
  C.x += (82 + Math.max(0, gap - 100) * 5) * dt;                    // slower than your run, but always at the edge of the screen
  if (gap < 8) { if (p.hurt <= 0) { w.hurt('They want a piece'); C.x = p.x - 170; } else C.x = Math.min(C.x, p.x - 40); }
}
export function chaseRewound(w) { if (w.chase && w.chase.on && !w.chase.done) w.chase.x = Math.min(w.chase.x, w.p.x - 110); }

// ---------- the hour ----------
// which two hours the sky sits between, and how far along: { a, b, k, dark }
export const hourKey = (z) => `${z.world || ''}:${z.tod || ''}`;
export function hourAt(w, out) {
  const Z = w.scenes, col = (w.demo ? w.cam.x + (w.vw || 300) / 2 : w.p.x + PW / 2) / TS;
  let i = 0; while (i + 1 < Z.length && col >= Z[i + 1].x + 3 - (Z[i + 1].fade ?? 14)) i++;     // the hour has fully turned 3 tiles into its scene
  const s = Z[i], q = Z[i - 1], f = s.fade ?? 14; let k = i && f ? Math.max(0, Math.min(1, (col - (s.x + 3 - f)) / f)) : 1; k = k * k * (3 - 2 * k);
  out.a = q && k < 1 ? hourKey(q) : hourKey(s); out.b = q && k < 1 ? hourKey(s) : null; out.k = k;
  const target = q ? q.dark + (s.dark - q.dark) * k : s.dark; out.dark = target;
  return out;
}

// ---------- drawing ----------
export function bakeDecor(w, g) { for (const d of w.L.decor || []) { const im = S['decor_' + d.k]; if (im) g.drawImage(im, d.x * TS - 1, d.y * TS - im.height + 1); }
  for (const [a, z] of w.L.water || []) {       // the lagoon, right under your feet
    for (let y = 236; y < 272; y++) { g.fillStyle = y === 236 ? '#eafcf4' : y < 240 ? '#7ad4d8' : y < 252 ? '#3aa4bc' : '#1f7898'; g.fillRect(a * TS, y, (z - a) * TS, 1); }
    for (let i = 0; i < (z - a) * 2; i++) { g.fillStyle = i % 3 ? '#8ae0e0' : '#d8f8f0'; g.fillRect(a * TS + ((i * 47) % ((z - a) * TS - 10)), 240 + ((i * 13) % 28), 4 + i % 5, 1); }
  }
  for (const r of w.L.traffic || []) {          // the road itself: a deck at the foot of the view, a rail behind the buses, lamp posts
    const x0 = r.x0 * TS, x1 = r.x1 * TS;
    for (let x = x0; x < x1; x += 96) { g.fillStyle = '#2c1838'; g.fillRect(x + 44, 176, 3, 80); g.fillRect(x + 32, 174, 27, 2); g.fillStyle = '#ffe49a'; g.fillRect(x + 32, 176, 6, 2); g.fillRect(x + 53, 176, 6, 2); }
    g.fillStyle = '#2c1838'; g.fillRect(x0, 236, x1 - x0, 3); for (let x = x0; x < x1; x += 12) g.fillRect(x, 236, 2, 20); g.fillStyle = '#c8653f'; g.fillRect(x0, 236, x1 - x0, 1);
    g.fillStyle = '#1c1024'; g.fillRect(x0, 254, x1 - x0, 18); g.fillStyle = '#4a3050'; g.fillRect(x0, 254, x1 - x0, 1); g.fillStyle = '#e0b050'; for (let x = x0; x < x1; x += 20) g.fillRect(x, 262, 9, 1);
  }
}
export function drawCrowd(g, w, cx, cy, vw) {
  for (const c of w.crowd) {
    const x = c.x - cx; if (x < -20 || x > vw + 20) continue;
    const cold = !w.friendly && !beamsSealed(w) && (w.L.shun || []).some((z) => c.x > z.x0 * TS && c.x < z.x1 * TS), left = w.p.x < c.x;
    const im = S['shade_' + c.sprite + ((cold ? !left : left) ? '_l' : '')]; if (!im) continue;           // friends look at you; a cold crowd turns away
    const hop = w.cheer > 0 && !cold ? Math.abs(Math.sin(w.time * 9 + c.ph)) * 4 : Math.sin(w.time * 2 + c.ph) > 0.6 ? 1 : 0;
    if (cold) g.globalAlpha = 0.8;
    g.drawImage(im, Math.round(x), Math.round((c.y || 14) * TS + 1 - im.height - cy - hop)); g.globalAlpha = 1;
  }
}
// the new platforms: speakers, clouds, lanterns
export function drawRide(g, w, pl, x, y) {
  if (pl.t === 'pad') { const im = S.speaker, q = Math.round(pl.hit * 3); g.drawImage(im, x - 1, y - 1 + q, im.width, im.height - q); }
  else if (pl.t === 'cloud') { if (pl.st !== 'gone') { const n = Math.round(pl.w / 16); for (let i = 0; i < n; i++) g.drawImage(S.cloudlet, i === 0 ? 0 : i === n - 1 ? 32 : 16, 0, 16, 14, x + i * 16, y - 3, 16, 14); } }
  else { const sw = Math.round(Math.sin(w.time * 2.4) * 1); g.drawImage(S.lantern, x - 2 + sw, y - 1); }
}
export function drawBeams(g, w, cx, cy, vw, vh) {
  for (const b of w.beams) {
    const x = Math.round(b.x - cx), foot = 14 * TS - cy; if (x < -60 || x > vw + 60) continue;
    g.fillStyle = b.dead ? '#8affc0' : w._lit ? '#ff9ab8' : '#ffe8c0';
    for (let k = 0; k < 3; k++) { g.globalAlpha = b.dead ? 0.05 : 0.09; const r = 21 - k * 5; g.beginPath(); g.moveTo(x - 3, -4); g.lineTo(x + 3, -4); g.lineTo(x + r, foot); g.lineTo(x - r, foot); g.fill(); }
    g.globalAlpha = b.dead ? 0.15 : 0.5; g.fillRect(x - 20, foot, 40, 2); g.globalAlpha = 1;
  }
  if (w.seen > 0.05) { const X = Math.round(w.p.x + 5 - cx), Y = Math.round(w.p.y - 20 - cy); g.fillStyle = OUTLINE; g.fillRect(X - 9, Y, 18, 5); g.fillStyle = '#ff4a6a'; g.fillRect(X - 8, Y + 1, Math.round(16 * w.seen), 3); }
}
// a memory cutting in: torn bands of static
export function drawGlitchCut(g, w, vw, vh) {
  if (w.glitchT <= 0) return;
  for (let i = 0; i < 16; i++) { const y = (Math.random() * vh) | 0, h = 2 + (Math.random() * 9 | 0); g.globalAlpha = 0.25 + w.glitchT; g.fillStyle = ['#eafff0', '#4affa0', '#02120d', '#ff5fa2'][i % 4]; g.fillRect((Math.random() * 60 - 30) | 0, y, vw, h); } g.globalAlpha = 1;
}
export function drawSceneEnt(g, w, e, x, y, t) {
  if (e.t === 'canvas') { g.drawImage(e.on ? S.paintings[e.i % S.paintings.length] : S.canvasBlank, x - 3, y - 3); if (!e.on && (t * 2 + e.i) % 2 < 0.3) { g.fillStyle = '#ffffff'; g.fillRect(x + 12, y - 1, 2, 2); } }
  else if (e.t === 'hoop') g.drawImage(S.hoop, x - 3, y - 28 + (e.net > 0 ? Math.round(Math.sin(e.net * 40)) : 0));
  else if (e.t === 'blimp') g.drawImage(S.blimp, x + Math.round(Math.sin(t) * 3), y + Math.round(Math.sin(t * 1.3) * 3));
}
export function stepSceneEnt(w, e, dt, touch) {
  const p = w.p;
  if (e.t === 'canvas' && touch && !e.on) { e.on = true; w.painted++; const n = (w.L.canvases || []).length; w.coins += 2; w.cheer = 1.6; sfx.note(w.painted + 1); w.burst(e.x + 8, e.y + 8, 22, ['#ff7a5a', '#ffd34a', '#38d0b0', '#b06aff'][w.painted % 4], 120, 0.7, 60); w.float(e.x - 6, e.y - 8, `PAINTED ${w.painted}/${n}`, '#ffd34a'); if (w.painted === n && n > 2) { w.rain = { t: 1.2, next: 0 }; sfx.big(); w.float(p.x - 34, p.y - 26, 'THE WHOLE WALL IS YOURS', '#7dffb0'); } }
  else if (e.t === 'hoop') { if (e.net > 0) e.net -= dt; else if (touch && p.vy > 20) { e.net = 1; w.coins += 3; w.cheer = 2; sfx.big(); w.float(e.x - 8, e.y - 12, 'SWISH! +3', '#ffd34a'); w.burst(e.x + 9, e.y, 12, '#ff9a3a', 90, 0.5, 100); } }
  else if (e.t === 'blimp' && e.up) { e.y -= (30 + e.up * 60) * dt; e.up += dt; if (e.y < -80) e.dead = true; }
}
export function drawBus(g, w, pl, cx, cy) {
  if (pl.w <= 0) return;
  const im = S['bus_' + pl.k], sx = Math.round(pl.x - pl.raw), bob = (w.time * 9 + pl.off) % 2 < 1 ? 0 : 1;
  const ww = Math.min(im.width - sx, Math.round(pl.w)), x = Math.round(pl.x - cx), y = pl.y - 2 - cy;
  g.drawImage(im, sx, 0, ww, im.height - 9, x, y, ww, im.height - 9);                     // the roof never moves: it is what you stand on
  g.drawImage(im, sx, im.height - 9, ww, 9, x, y + im.height - 9 + bob - 1, ww, 9);
}
export function drawChase(g, w, cx, cy, vw, vh) {
  const C = w.chase; if (!C || !C.on || C.done) return;
  const X = C.x - cx; if (X < -70) return;
  g.drawImage(S.swarmFog, Math.round(X - 210), 0, 230, vh);
  for (let i = 0; i < 26; i++) {
    const col = i % 6, x = X - col * 17 - 14 + Math.sin(C.t * 5 + i * 2.1) * 6, y = 34 + ((i * 53) % 200) + Math.sin(C.t * 7 + i) * 8 - cy;
    if (x < -24 || y > vh) continue;
    g.drawImage((C.t * 9 + i) % 2 < 1 ? S.swarm_a : S.swarm_b, Math.round(x), Math.round(y));
  }
}
export function lightScenes(w, add) {
  const C = w.chase; if (C && C.on && !C.done) for (let k = 0; k < 4; k++) add(C.x - 10 - k * 18, 70 + k * 44, 50, 4, 0.8);
  for (const l of w.lanterns) add(l.x + 24, l.y + 18, 60, 1, 1);
  for (const q of w.pads) if (q.hit > 0) add(q.x + 16, q.y, 40, 4, q.hit);
  for (const R of w.roads) for (const b of R.buses) if (b.w > 20) add(b.x + b.w - 3, b.y + 22, 26, 1, 0.7);
}
export function drawChat(g, w, scale, V) {
  const C = w.chat; if (!C || !C.on) return;
  const x = V.x + 5 * scale, fs = Math.round(4.6 * scale); let y = V.y + V.h - 9 * scale;
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = scale * 1.1; g.strokeStyle = '#120820';
  for (let i = C.lines.length - 1; i >= (w.capH ? Math.max(0, C.lines.length - 2) : 0); i--) {   // a caption sits above the newest two
    const l = C.lines[i]; g.globalAlpha = Math.min(1, l.t * 6 + 0.3) * (1 - (C.lines.length - 1 - i) * 0.13);
    g.font = `800 ${fs}px system-ui, sans-serif`; const who = l.who + ' '; g.strokeText(who, x, y); g.fillStyle = ['#ffd34a', '#7fe8ff', '#ff8ad8', '#8affb0'][l.c]; g.fillText(who, x, y); const ww = g.measureText(who).width;
    g.font = `600 ${fs}px system-ui, sans-serif`; g.strokeText(l.text, x + ww, y); g.fillStyle = '#ffffff'; g.fillText(l.text, x + ww, y); y -= 6.6 * scale;
  }
  g.globalAlpha = 1; const bx = V.x + 5 * scale, by = V.y + 6 * scale; g.fillStyle = '#ff2f45'; g.fillRect(bx, by, 15 * scale, 7 * scale); g.fillStyle = '#ffffff'; g.font = `900 ${fs}px system-ui, sans-serif`; g.fillText('LIVE', bx + 2 * scale, by + 3.8 * scale);
  g.font = `800 ${fs}px system-ui, sans-serif`; g.strokeText(`${C.viewers} watching`, bx + 18 * scale, by + 3.8 * scale); g.fillText(`${C.viewers} watching`, bx + 18 * scale, by + 3.8 * scale);
}
// a quiet caption at the foot of the screen: where you are now
export function drawPlace(g, w, scale, V) {
  const P = w.place; if (!P || P.t < 0) return;
  const a = Math.min(1, P.t / 0.35, (3.2 - P.t) / 0.6), x = V.x + V.w / 2, y = V.y + V.h - Math.max((w.chat && w.chat.on ? 46 : 25) * scale, w.capH ? w.capH + 17 * scale : 0), fs = Math.round(Math.min(11 * scale, V.w / P.text.length * 1.35));
  g.globalAlpha = Math.max(0, a); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.font = `900 ${fs}px system-ui, sans-serif`; g.lineWidth = scale * 2; g.strokeStyle = '#14081e'; g.strokeText(P.text, x, y); g.fillStyle = P.hot ? '#ff8ad8' : '#ffd34a'; g.fillText(P.text, x, y);
  if (P.sub) { g.font = `700 ${Math.round(5.6 * scale)}px system-ui, sans-serif`; g.lineWidth = scale * 1.4; g.strokeText(P.sub, x, y + 10.5 * scale); g.fillStyle = '#fff6e0'; g.fillText(P.sub, x, y + 10.5 * scale); }
  g.globalAlpha = 1; g.textAlign = 'left';
}
