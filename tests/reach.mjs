const NODASH = !!process.env.NODASH || process.argv.includes('--nodash');
// Static completability check: simulates the real jump physics from every surface and
// confirms a path exists from S to the drop stall D in every level. Enemies ignored; rugs,
// balloons, movers and pumps count as platforms at their resting spot (pumps also at their peak).
// Gas gates are treated as paid. Spikes and pits are fatal.
import { LEVELS, SECRET, H, NFT_NEEDS } from '../src/levels.js';
import { PHYS } from '../src/world.js';
import { trafficAt, lanternPath, LANTERN_W, PAD_V } from '../src/scenes.js';
const { STEP, RUN, ACC, AIR_ACC, GRAV, FALL_MAX, JUMP, DJUMP, PW, PH, DASH_V, DASH_T } = PHYS;
const TS = 16;
let failed = 0;
for (const L of [...LEVELS, SECRET]) {   // 2027's hidden planks (h) count: the Seal shows them, and they are solid either way
  const W = L.rows[0].length;
  const at = (x, y) => (x < 0 || x >= W || y < 0 || y >= H ? ' ' : L.rows[y][x]);
  // scammer-only doors (V) are 4 tiles tall: solid for a normal WiseOne
  // ...unless you can possess a scammer (E DM, F fake handle, T fee dealer) up to 12 columns before it and go through, or dash is off (then the game opens them)
  const RANGE = { E: 24, F: 24, T: 18 };
  const dmNear = (x) => { for (let y = 0; y < H; y++) for (let k = 1; k <= 24; k++) { const c = at(x - k, y); if (RANGE[c] >= k) return true; } return false; };   // a DM, fake handle or fee dealer to possess
  const vdoor = new Set(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) === 'V' && !NODASH && !dmNear(x)) for (let k = 0; k < 4; k++) vdoor.add(`${x},${y - k}`);
  const solid = (tx, ty) => tx < 0 || tx >= W ? 1 : (at(tx, ty) === '#' || at(tx, ty) === 'X' || at(tx, ty) === 'm' || vdoor.has(`${tx},${ty}`)) ? 1 : 0;
  const seenPts = [];
  const plats = [];   // one-way surfaces {x0,x1,y}
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = at(x, y);
    if (c === '=' || (c === 'j' && NODASH) || c === 'R' || c === 'K' || c === 'k' || c === 'h') plats.push({ x0: x * TS, x1: x * TS + TS, y: y * TS });
    if (c === 'b') plats.push({ x0: x * TS, x1: x * TS + 32, y: y * TS + 4 });
    if (c === 'M') plats.push({ x0: x * TS - 34, x1: x * TS + 32 + 34, y: y * TS });
    if (c === 'P') { const base = { x0: x * TS, x1: x * TS + 32, y: y * TS, pump: y * TS - 5 * TS }; plats.push(base); plats.push({ x0: x * TS, x1: x * TS + 32, y: y * TS - 5 * TS }); }
  }
  // moving traffic: the convoy as it stands at one instant (the gaps between buses never change, so if you can cross it frozen you can cross it moving)
  for (const r of L.traffic || []) for (const q of trafficAt(r, 2)) if (q.w > PW) plats.push({ x0: q.x, x1: q.x + q.w, y: q.y });
  // clouds hold until they vanish; a lantern can be stepped off anywhere on its path (it always starts at the first point);
  // speakers throw you: a taller jump from their top
  for (const c of L.clouds || []) plats.push({ x0: c.x * TS, x1: (c.x + c.w) * TS, y: c.y * TS });
  for (const l of L.lanterns || []) { const pts = lanternPath(l); plats.push({ x0: pts[0][0], x1: pts[0][0] + LANTERN_W, y: Math.round(pts[0][1]), ride: pts.filter((_, i) => i % 5 === 0 || i === pts.length - 1) }); }
  for (const c of L.pads || []) plats.push({ x0: c.x * TS, x1: (c.x + (c.w || 2)) * TS, y: (c.y || 14) * TS - 9, pad: true });
  const spike = (px, py) => { const c = at(Math.floor(px / TS), Math.floor(py / TS)); return c === '^' || (c === 'v' && !NODASH); };
  let sx = 0, sy = 0, dx0 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (at(x, y) === 'S') { sx = x * TS + 3; sy = y * TS + TS - PH; } if (at(x, y) === 'D') dx0 = x * TS - 8; }
  // simulate one action; returns landing {x,y} or null
  // dj: time after take-off of the double jump (Infinity = none, <0 = walk off the edge instead of jumping)
  function sim(x, y, dir, vx0, dj, air, dash = null, boost = 0) {
    const hold = dj;
    let vx = vx0, vy = -JUMP, t = 0, ground = false, dashT = 0, dashed = false, djDone = false;
    if (hold < 0) vy = 0;          // walk off
    if (boost) vy = -boost;
    for (let i = 0; i < 240 * 3; i++) {
      t += STEP;
      const d = t < 0.05 || hold < 0 ? dir : air;
      if (dash && !dashed && t >= dash.at) { dashed = true; dashT = DASH_T; }
      if (dashT > 0) {
        dashT -= STEP; vx = dash.dx * DASH_V; vy = dash.dy * DASH_V;
        if (dashT <= 0) { vx *= 0.55; vy = dash.dy < 0 ? vy * 0.4 : vy * 0.6; }
      } else {
        if (d) { vx += d * AIR_ACC * STEP; if (Math.abs(vx) > RUN) vx = Math.sign(vx) * RUN; } else vx *= 1 - 1.5 * STEP;
        if (!djDone && hold >= 0 && t >= dj) { djDone = true; vy = -JUMP * DJUMP; }
        vy = Math.min(FALL_MAX, vy + GRAV * STEP);
      }
      x += vx * STEP;
      const top = y + 1, bot = y + PH - 1;
      if (vx > 0 && (solid(Math.floor((x + PW) / TS), Math.floor(top / TS)) || solid(Math.floor((x + PW) / TS), Math.floor(bot / TS)))) { x = Math.floor((x + PW) / TS) * TS - PW; vx = 0; }
      if (vx < 0 && (solid(Math.floor(x / TS), Math.floor(top / TS)) || solid(Math.floor(x / TS), Math.floor(bot / TS)))) { x = (Math.floor(x / TS) + 1) * TS; vx = 0; }
      const prevB = y + PH;
      y += vy * STEP;
      if (vy > 0) {
        const by = y + PH;
        if (solid(Math.floor((x + 1) / TS), Math.floor(by / TS)) || solid(Math.floor((x + PW - 1) / TS), Math.floor(by / TS))) { y = Math.floor(by / TS) * TS - PH; ground = true; }
        else for (const p of plats) if (x + PW - 1 > p.x0 && x + 1 < p.x1 && prevB <= p.y + 1 && by >= p.y) { y = p.y - PH; ground = true; break; }
      } else if (vy < 0 && (solid(Math.floor((x + 1) / TS), Math.floor(y / TS)) || solid(Math.floor((x + PW - 1) / TS), Math.floor(y / TS)))) { y = (Math.floor(y / TS) + 1) * TS; vy = 0; }
      if (spike(x + 2, y + PH - 2) || spike(x + PW - 2, y + PH - 2)) return null;
      if (y > H * TS) return null;
      if ((i & 7) === 0) seenPts.push(x, y);
      if (ground && t > 0.02) return { x, y };
    }
    return null;
  }
  // flying a possessed scam DM (5 s at 125 px/s; we allow 30 tiles of path): from near its post, every free 2-tall spot is in reach
  // (doors open while possessed; candles hurt), and you land wherever there is ground under one. Not with NODASH: no possession then.
  const open = (tx, ty) => tx >= 0 && tx < W && !'#Xm'.includes(at(tx, ty));
  const dms = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) === 'E') dms.push([x, y]);
  const flown = new Set();
  const fly = (ex, ey) => {
    const out = [], q = [[ex, ey, 0]], got = new Set([ex + ',' + ey]);
    while (q.length) {
      const [cx, cy, d] = q.shift();
      const floor = solid(cx, cy + 2) || plats.some((p) => p.y === (cy + 2) * TS && p.x0 <= cx * TS + 3 && p.x1 >= cx * TS + 3 + PW);
      if (floor && !spike(cx * TS + 8, (cy + 1) * TS + 8)) out.push([cx * TS + 3, (cy + 2) * TS - PH]);
      if (d >= 30) continue;
      for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
        const k = nx + ',' + ny; if (got.has(k) || ny < 0 || ny > H - 2) continue;
        if (!open(nx, ny) || !open(nx, ny + 1)) continue;
        got.add(k); q.push([nx, ny, d + 1]);
      }
    }
    return out;
  };
  // walking along a surface: expand to all positions reachable on the same floor without falling
  const key = (x, y) => `${Math.round(x / 4)},${Math.round(y)}`;
  const seen = new Set(), queue = [[sx, sy]];
  let reached = false, furthest = sx;
  const standable = (x, y) => {
    const by = y + PH + 1;
    if (solid(Math.floor((x + 1) / TS), Math.floor(by / TS)) || solid(Math.floor((x + PW - 1) / TS), Math.floor(by / TS))) return true;
    return plats.some((p) => x + PW - 1 > p.x0 && x + 1 < p.x1 && Math.abs(p.y - (y + PH)) < 1);
  };
  while (queue.length) {
    const [x, y] = queue.shift();
    const k = key(x, y); if (seen.has(k)) continue; seen.add(k);
    furthest = Math.max(furthest, x);
    seenPts.push(x, y);
    if (Math.abs(x - dx0) < 30 && Math.abs(y - (sy)) < 6 * TS) reached = true;
    // riding a pump rocket carries you to its peak
    for (const p of plats) if (p.pump !== undefined && x + PW - 1 > p.x0 && x + 1 < p.x1 && Math.abs(p.y - (y + PH)) < 1) queue.push([x, p.pump - PH]);
    if (!NODASH) for (const [ex, ey] of dms) if (!flown.has(ex * 1000 + ey) && Math.abs(x - ex * TS) < 5 * TS && Math.abs(y - ey * TS) < 7 * TS) { flown.add(ex * 1000 + ey); for (const s of fly(ex, ey)) queue.push(s); }
    for (const p of plats) if ((p.ride || p.pad) && x + PW - 1 > p.x0 && x + 1 < p.x1 && Math.abs(p.y - (y + PH)) < 1) {
      if (p.pad) { for (const dir of [-1, 1]) for (const v of [0, 0.5, 1]) for (const air of [dir, 0]) { const r = sim(x, y, dir, dir * RUN * v, Infinity, air, null, PAD_V); if (r) queue.push([r.x, r.y]); } }
      else if (!p.taken) { p.taken = true; for (const [rx, ry] of p.ride) { seenPts.push(rx + 19, ry - PH); for (const dir of [-1, 1]) for (const hold of [Infinity, 0.3]) { const r = sim(rx + 19, ry - PH, dir, dir * RUN, hold, dir); if (r) queue.push([r.x, r.y]); } } }
    }
    // walk ±4px
    for (const dx of [-4, 4]) {
      const nx = x + dx;
      if (nx < 0 || nx > W * TS - PW) continue;
      if (solid(Math.floor((dx > 0 ? nx + PW : nx) / TS), Math.floor((y + PH - 1) / TS))) continue;
      if (spike(nx + 2, y + PH - 2) || spike(nx + PW - 2, y + PH - 2)) continue;
      if (standable(nx, y)) queue.push([nx, y]);
      else { const r = sim(nx, y, Math.sign(dx), Math.sign(dx) * RUN, -1, Math.sign(dx)); if (r) queue.push([r.x, r.y]); const r2 = sim(nx, y, Math.sign(dx), Math.sign(dx) * RUN * 0.3, -1, 0); if (r2) queue.push([r2.x, r2.y]); }
    }
    // jumps
    for (const dir of [-1, 1]) for (const v of [0, 0.5, 1]) for (const hold of [Infinity, 0.15, 0.3, 0.45]) for (const air of [dir, 0]) {
      const r = sim(x, y, dir, dir * RUN * v, hold, air);
      if (r) queue.push([r.x, r.y]);
    }
    // jumps with one dash (horizontal at the apex, or diagonal-up early)
    if (!NODASH) for (const dir of [-1, 1]) for (const dash of [{ at: 0.28, dx: dir, dy: 0 }, { at: 0.18, dx: dir * 0.7071, dy: -0.7071 }, { at: 0.05, dx: 0, dy: -1 }]) {
      const r = sim(x, y, dir, dir * RUN, Infinity, dir, dash);
      if (r) queue.push([r.x, r.y]);
    }
  }
  const ok = reached;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${L.year} ${L.title}: ${ok ? `start → drop stall reachable${NODASH ? ' without dashing' : ''}` : `stuck near tile x=${Math.round(furthest / TS)} (stall at ${Math.round(dx0 / TS)})`}  [${seen.size} positions explored]`);
  // every lost NFT must be collectable (or be documented as needing wall jumps / possession)
  const nfts = [];
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (at(x, y) === 'Y') nfts.push([x, y]);
  nfts.forEach(([tx, ty], i) => {
    const need = (NFT_NEEDS[L.id] || {})[i];
    const nx = tx * TS + 2, ny = ty * TS + 2;
    let hit = false;
    for (let k = 0; k < seenPts.length && !hit; k += 2) { const px = seenPts[k], py = seenPts[k + 1]; if (px < nx + 12 && px + PW > nx && py < ny + 12 && py + PH > ny) hit = true; }
    if (need) console.log(`  ·   NFT ${i + 1} (${L.nfts[i].name}) at x=${tx}: needs ${need}${hit ? ' (also reachable without)' : ''}`);
    else { if (!hit) failed++; console.log(`  ${hit ? 'PASS' : 'FAIL'}  NFT ${i + 1} (${L.nfts[i].name}) at x=${tx} reachable`); }
  });
}
process.exit(failed ? 1 : 0);
