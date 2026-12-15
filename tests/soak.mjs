// Soak test: a bot plays every year, the Academy, 2027 and 1v1 Hoops with real keys (random but sensible inputs:
// run, jump, double jump, dash, pound, rewind, possession by accident), while an in-page monitor checks every frame
// for states that should never happen. Not part of npm test (it is long and random); run it after big changes:
//   node tests/soak.mjs [seconds per level, default 40] [seed]
import { start } from './lib.mjs';

const SECS = +(process.argv[2] || 40), SEED = +(process.argv[3] || 7);
const T = await start({ save: { unlocked: 7, best: {}, tutorialDone: true, secret: true, music: 0, sfx: 0 } });
const { page, ev, wait, until, check, finish, skipStory } = T;
let seed = SEED; const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);

// ---- in-page monitor ----
await ev(() => {
  const S = (window.__soak = { v: [], seen: new Set(), maxParts: 0, maxEnts: 0, hitches: 0, frames: 0, stuck: 0 });
  const bad = (k, info) => { if (S.seen.has(k)) return; S.seen.add(k); S.v.push({ k, info, state: window.__trenches.state, lvl: window.__trenches.world && window.__trenches.world.L.id }); };
  const fin = (...a) => a.every(Number.isFinite);
  let last = performance.now(), emb = 0, ballStill = 0;
  const loop = () => {
    const now = performance.now(), dt = (now - last) / 1000; last = now; S.frames++;
    if (dt > 0.25 && !document.hidden) S.hitches++;
    const t = window.__trenches, w = t.world, st = t.state;
    try {
      if (w && st === 'play') {
        const p = w.p;
        if (!fin(p.x, p.y, p.vx, p.vy)) bad('player-nan', { x: p.x, y: p.y, vx: p.vx, vy: p.vy });
        if (!fin(w.cam.x, w.cam.y)) bad('camera-nan', w.cam);
        if (p.dead <= 0 && !p.ride && !p.possess) {
          const cx = p.x + 5, cy = p.y + 8, solid = w.tileAt(cx, cy) === 1 && w.tileAt(cx, cy - 6) === 1;
          emb = solid ? emb + dt : 0;
          if (emb > 0.4) bad(`embedded@${Math.floor(cx / 16)},${Math.floor(cy / 16)}`, { x: p.x, y: p.y });
          if (p.x < -40 || p.x > w.pxW + 40) bad('out-of-level-x', { x: p.x });
          if (p.y > w.pxH + 400) bad('fell-forever', { y: p.y, dead: p.dead });
        }
        for (const e of w.ents) if (!e.dead && !fin(e.x, e.y)) { bad('entity-nan:' + e.t, { x: e.x, y: e.y }); break; }
        S.maxParts = Math.max(S.maxParts, w.parts.length); S.maxEnts = Math.max(S.maxEnts, w.ents.length);
        if (w.parts.length > 400) bad('particles-over-cap', w.parts.length);
        if (w.mboss && w.mboss.active && !w.mboss.beaten) { const m = w.mboss; if (p.dead <= 0 && (p.x < m.x0 - 20 || p.x > m.x1 + 4)) bad('outside-market-arena', { x: p.x, x0: m.x0, x1: m.x1 }); }
        if (w.boss && w.boss.active && !w.boss.beaten && w.walls.length === 2 && p.dead <= 0) { const [a, b] = w.walls; if (p.x < a.x - 4 || p.x > b.x + 4) bad('outside-space-arena', { x: p.x }); }
      }
      if (st === 'gulag') {
        const c = t.court; if (c && c.ball) {
          const b = c.ball;
          if (!fin(b.x, b.y, b.vx, b.vy)) bad('ball-nan', b);
          if (!b.holder && c.phase === 'play') { ballStill = Math.abs(b.vx) < 4 && Math.abs(b.vy) < 4 ? ballStill + dt : 0; if (ballStill > 3) bad('ball-dead-3s', { x: b.x, y: b.y, board: c.board }); } else ballStill = 0;
          if (b.x < -10 || b.x > c.W + 10 || b.y > c.floor + 10) bad('ball-out-of-court', { x: b.x, y: b.y });
        }
      }
    } catch (e) { bad('monitor-threw:' + e.message, null); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
});

// ---- the bot ----
const KEYS = { right: 'ArrowRight', left: 'ArrowLeft', down: 'ArrowDown', up: 'ArrowUp', jump: 'Space', dash: 'ShiftLeft', rev: 'KeyR' };
const down = new Set();
const press = async (k, on) => { if (on && !down.has(k)) { down.add(k); await page.keyboard.down(KEYS[k]); } else if (!on && down.has(k)) { down.delete(k); await page.keyboard.up(KEYS[k]); } };
const releaseAll = async () => { for (const k of [...down]) await press(k, false); };
async function act() {
  const r = rnd();
  if (r < 0.32) { await press('jump', true); await wait(60 + rnd() * 120); await press('jump', false); if (rnd() < 0.5) { await wait(120 + rnd() * 160); await press('jump', true); await wait(70); await press('jump', false); } }
  else if (r < 0.48) { if (rnd() < 0.4) await press('up', true); await press('dash', true); await wait(50); await press('dash', false); await press('up', false); }
  else if (r < 0.58) { await press('jump', true); await wait(90); await press('jump', false); await wait(180); await press('down', true); await wait(90); await press('down', false); }
  else if (r < 0.63) { await press('rev', true); await wait(300 + rnd() * 500); await press('rev', false); }
  else if (r < 0.70) { await press('right', false); await press('left', true); await wait(150 + rnd() * 250); await press('left', false); }
  else if (r < 0.74) { await press('down', true); await wait(120); await press('down', false); }   // Seal scan in 2026 / 2027
  await press('right', true);
  await wait(80 + rnd() * 260);
}
// a stuck bot hops ahead to the next standable column so the whole year gets explored
const hopAhead = () => ev(() => { const w = window.__trenches.world, p = w.p, tx0 = Math.floor(p.x / 16) + 4;
  for (let tx = tx0; tx < tx0 + 20 && tx < w.w; tx++) for (let ty = 2; ty < w.h - 1; ty++) if (w.tileAt(tx * 16 + 8, ty * 16 + 8) === 1 && w.tileAt(tx * 16 + 8, (ty - 1) * 16 + 8) !== 1 && w.tileAt(tx * 16 + 8, (ty - 2) * 16 + 8) !== 1) { p.x = tx * 16 + 3; p.y = ty * 16 - 15; p.vx = p.vy = 0; return tx; }
  return -1; });

async function playLevel(idx, name) {
  await releaseAll();
  await ev((i) => window.__trenches.startLevel(i), idx);
  await until(() => window.__trenches.state === 'story' || window.__trenches.state === 'play', 4000); await wait(300);
  for (let i = 0; i < 3 && await ev(() => window.__trenches.state === 'story'); i++) await skipStory();
  await until(() => window.__trenches.state === 'play', 4000);
  const t0 = Date.now(); let lastX = -1, sameFor = 0, courts = 0, done = false, deaths0 = await ev(() => window.__trenches.world.deaths);
  while (Date.now() - t0 < SECS * 1000) {
    const st = await ev(() => window.__trenches.state);
    if (st === 'drop' || st === 'ending') { done = true; break; }
    if (st === 'gulag') {   // play a bit of THE COURT for real, then settle it (win or lose)
      courts++; await releaseAll();
      for (let i = 0; i < 12; i++) await act();
      const win = rnd() < 0.6;
      await ev((win) => { const c = window.__trenches.court; if (!c) return; if (win) { c.score = [2, 0]; c.basket(c.me); } else { c.score = [0, 2]; c.basket(c.bot); } }, win);
      await until(() => window.__trenches.state !== 'gulag', 6000); continue;
    }
    if (st === 'story') { await skipStory(); continue; }
    if (st !== 'play') { await page.keyboard.press('Escape').catch(() => {}); await wait(200); if (await ev(() => window.__trenches.state) !== 'play') break; continue; }
    await act();
    const x = await ev(() => Math.round(window.__trenches.world.p.x));
    if (Math.abs(x - lastX) < 6) sameFor++; else { sameFor = 0; lastX = x; }
    if (sameFor > 25) { const inFight = await ev(() => { const w = window.__trenches.world; return !!((w.mboss && w.mboss.active && !w.mboss.beaten) || (w.boss && w.boss.active && !w.boss.beaten) || (w.escort && w.escort.active && !w.escort.done)); });
      if (inFight) { await ev(() => { const w = window.__trenches.world; if (w.mboss && w.mboss.active) { w.mboss.hp = 0.5; } if (w.boss && w.boss.active) w.boss.hp = 0; if (w.escort && w.escort.active && w.kid) w.kid.x += 64; }); }
      else { await ev((x) => { window.__soak.stuck++; window.__soak.stuckAt = (window.__soak.stuckAt || []).concat([[window.__trenches.world.L.id, Math.floor(x / 16)]]); }, x); await hopAhead(); }
      sameFor = 0; }
  }
  await releaseAll();
  const r = await ev((d0) => { const w = window.__trenches.world; return { x: Math.floor(w.p.x / 16), of: w.w, deaths: w.deaths - d0, coins: w.coins, time: +w.time.toFixed(1) }; }, deaths0);
  console.log(`  ${name}: ${done ? 'reached the stall' : `got to tile ${r.x}/${r.of}`} · deaths ${r.deaths} · courts ${courts} · ${r.time}s game time`);
}

const LV = await ev(() => window.__trenches.LEVELS.map((L, i) => [i, `${L.year} ${L.title}`]));
for (const [i, n] of [[-1, 'Academy'], ...LV, [100, '2027']]) await playLevel(i, n);

// 1v1 Hoops: real inputs, the monitor watches the ball
await releaseAll();
await ev(() => window.__trenches.modes()); await wait(200); await page.click('#modeGrid .hoops'); await until(() => window.__trenches.state === 'gulag', 4000);
const h0 = Date.now(); let games = 0;
while (Date.now() - h0 < SECS * 1000) {
  const st = await ev(() => window.__trenches.state);
  if (st === 'hoopsOver') { games++; await page.click('#btnHoopsAgain'); await until(() => window.__trenches.state === 'gulag', 4000); continue; }
  if (st !== 'gulag') break;
  await act(); if (rnd() < 0.3) { await press('right', false); await press('left', true); await wait(200); await press('left', false); }
}
await releaseAll();
const H = await ev(() => ({ rung: window.__trenches.hoops && window.__trenches.hoops.rung, state: window.__trenches.state }));
console.log(`  1v1 Hoops: ${games} runs ended, now ${H.state} at rung ${H.rung}`);

const S = await ev(() => ({ v: window.__soak.v, maxParts: window.__soak.maxParts, maxEnts: window.__soak.maxEnts, hitches: window.__soak.hitches, frames: window.__soak.frames, stuck: window.__soak.stuck, stuckAt: window.__soak.stuckAt }));
console.log(`monitor: ${S.frames} frames, ${S.hitches} hitches > 250 ms, max particles ${S.maxParts}, max entities ${S.maxEnts}, bot stuck ${S.stuck}× ${JSON.stringify(S.stuckAt || [])}`);
for (const v of S.v) console.log('  VIOLATION', JSON.stringify(v).slice(0, 300));
check(S.v.length === 0, `no impossible states in ${S.frames} frames`);
await finish();
