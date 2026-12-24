// 2021's scammers-only door: a wall you can't jump, a red door only a possessed DM flies through.
// Played with real keys: walk up, dash into the DM, fly right through the door. Plus: lost THE COURT (no dash) opens it.
import { start } from './lib.mjs';
import { LEVELS as LV } from '../src/levels.js';
const at = (i, x) => (LV[i].at ? LV[i].at(x) : x);   // columns below are from the older, shorter layouts
const T = await start({ save: { unlocked: 7, best: {}, tutorialDone: true } });
const { page, ev, wait, until, check, finish, skipStory, shot } = T;
const S = () => ev(() => { const w = window.__trenches.world, p = w.p, d = w.ents.find((e) => e.t === 'dm' && e.alive !== false); return { x: p.x, y: p.y, poss: !!p.possess, dead: p.dead, dx: d ? d.x : null, dy: d ? d.y : null, door: w.flags.has('scamdoor') }; });
const play = async (i, opts) => { await ev(([i, o]) => window.__trenches.startLevel(i, o), [i, opts || {}]); await skipStory(); await until(() => window.__trenches.state === 'play'); await wait(200); };
const tp = (x, y) => ev(([x, y]) => { const w = window.__trenches.world, p = w.p; p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.dead = 0; w.recN = 0; }, [x, y]);
const DOOR = 329 * 16;
const window_year = (i) => ['2021', '2023', 'Feb 2024', '2024', '2025', '2026'][i];

await play(0);
await tp(321 * 16 + 4, 7 * 16 + 16 - 15);
await ev(() => { window.__trenches.world.p.hurt = 1e9; }); await wait(300);   // the DM homes in during the long climb checks: no trip to THE COURT
// not possessed: walking into it stops at the door
await page.keyboard.down('ArrowRight'); await wait(1500); await page.keyboard.up('ArrowRight');
let s = await S();
check(s.x < DOOR, `the door stops WiseOne (x ${Math.round(s.x)} < ${DOOR})`);
const park = () => ev(() => { const w = window.__trenches.world; window.__parked = w.ents.filter((e) => e.respawn && !e.dead); for (const e of window.__parked) { e.dead = true; e.alive = false; e.respawn = false; } });
const unpark = () => ev(() => { for (const e of window.__parked || []) e.respawn = true; });
await park();   // the DM homes in: a dash that meets it would be a real takeover, not a climb
// jumping can't clear the wall
await page.keyboard.down('ArrowRight'); await page.keyboard.press('Space'); await wait(250); await page.keyboard.press('Space'); await wait(900); await page.keyboard.up('ArrowRight');
check((await S()).x < DOOR, 'a double jump cannot clear the wall');
// the door's column is slick: holding into it in the air never starts a wall slide, and wall-jump / dash-up cycles don't get over
let slid = 0, minY = 1e9;
for (let c = 0; c < 6; c++) {
  await page.keyboard.down('ArrowRight'); await page.keyboard.press('Space'); await wait(200); await page.keyboard.press('Space');
  for (let k = 0; k < 10; k++) { const q = await ev(() => { const p = window.__trenches.world.p; return [p.wall, p.y]; }); if (q[0]) slid++; minY = Math.min(minY, q[1]); await wait(30); }
  await page.keyboard.press('Space'); await page.keyboard.down('ArrowUp'); await page.keyboard.press('ShiftLeft'); await page.keyboard.up('ArrowUp'); await wait(500);
  await page.keyboard.up('ArrowRight'); await wait(300);
}
s = await S();
check(slid === 0 && s.x < DOOR, `the door's wall is slick: no wall slide (${slid}), no way over (x ${Math.round(s.x)}, highest y ${Math.round(minY)})`);
await ev(() => { const w = window.__trenches.world; w.p.vibes = w.maxVibes; }); await unpark();
// stomping the DM can't lock you out: it comes back at its post
await ev(() => { const d = window.__trenches.world.ents.find((e) => e.t === 'dm'); d.dead = true; d.alive = false; });
check(await until(() => window.__trenches.world.ents.find((e) => e.t === 'dm' && !e.dead), 4000), 'a blocked DM comes back, so the door never locks you out');
await shot('scamdoor-1-blocked');
// possess: stand and let the DM come to you, then dash into it (the way a player meets it)
await tp(322 * 16, 7 * 16 + 16 - 15);
// the DM homes in and has hit WiseOne during the checks above: full vibes and invulnerable, so a hit can't send him to THE COURT
// (a dash still possesses: contact() checks the dash before any hurt)
await ev(() => { const w = window.__trenches.world; w.p.vibes = w.maxVibes; w.p.hurt = 999; }); await wait(200);
for (let i = 0; i < 120 && !(s = await S()).poss; i++) {
  if (s.dx != null && Math.hypot(s.dx - s.x, s.dy - s.y) < 40) {
    const dir = s.dx > s.x ? 'ArrowRight' : 'ArrowLeft', up = s.dy < s.y - 10;
    await page.keyboard.down(dir); if (up) await page.keyboard.down('ArrowUp');
    await page.keyboard.press('ShiftLeft'); await wait(140);
    await page.keyboard.up(dir); if (up) await page.keyboard.up('ArrowUp');
  } else await wait(40);
  if (s.dead > 0) { await wait(1500); await tp(322 * 16, 7 * 16 + 16 - 15); }
}
check(s.poss, 'dashing into the DM takes over its account');
await shot('scamdoor-2-possessed');
await page.keyboard.down('ArrowRight'); await wait(2200); await page.keyboard.up('ArrowRight');
s = await S();
check(s.x > DOOR + 16 && s.door, `the possessed DM flies through the red door (x ${Math.round(s.x)})`);
await shot('scamdoor-3-through');
// no dash this year: the door stands open
await play(0, { nerf: true });
await tp(326 * 16, 7 * 16 + 16 - 15); await wait(200);
await page.keyboard.down('ArrowRight'); await wait(1200); await page.keyboard.up('ArrowRight');
check((await S()).x > DOOR + 16, 'with no dash (lost THE COURT) the door is open');
// LONGER-YEARS: every new door, one line each. lvl = LEVELS index; door / scam = columns; row = the door's bottom row;
// stand = where to put WiseOne to meet the scammer [col, row he stands on]; go = keys held while possessed [[keys], ms]
const R = ['ArrowRight'], RU = ['ArrowRight', 'ArrowUp'];
const DOORS = [
  { lvl: 1, door: 74, scam: 56, kind: 'dm', row: 13, stand: [55, 13], go: [[R, 3500]] },
  { lvl: 1, door: 139, scam: 135, kind: 'dm', row: 4, stand: [134, 6], go: [[RU, 500], [R, 1200]] },
  { lvl: 2, door: 89, scam: 86, kind: 'dm', row: 13, stand: [85, 13], go: [[RU, 250], [R, 2000]] },
  { lvl: 2, door: 98, scam: 86, kind: 'dm', row: 13, stand: [85, 13], go: [[RU, 250], [R, 2400]], walk: false },   // the same login carries you through both
  { lvl: 2, door: 162, scam: 159, kind: 'dm', row: 13, stand: [158, 13], go: [[R, 1500]] },
  { lvl: 3, door: 93, scam: 90, kind: 'dm', row: 4, stand: [89, 6], climb: [91, 6], go: [[RU, 400], [R, 1000]] },
  { lvl: 3, door: 165, scam: 156, kind: 'egg', row: 13, stand: [154, 13], go: [[R, 2200]] },
  { lvl: 4, door: 146, scam: 132, kind: 'tg', row: 13, stand: [132, 11], go: [[R, 3800]] },
  { lvl: 4, door: 219, scam: 216, kind: 'dm', row: 13, stand: [215, 13], go: [[R, 1500]] },
  { lvl: 5, door: 126, scam: 105, kind: 'dm', row: 13, walk: false, stand: [104, 13], tunnel: { x0: 108, tops: [11, 11, 10, 10, 9, 9, 8, 8, 8, 8, 9, 9, 10, 10, 11, 11, 11, 11] } },
  { lvl: 5, door: 216, scam: 213, kind: 'dm', row: 13, stand: [212, 13], go: [[R, 1500]] },
  { lvl: 5, door: 226, scam: 223, kind: 'tg', row: 13, stand: [222, 13], go: [[R, 2500]] },
];
for (const D of DOORS) { const m = (x) => at(D.lvl, x); D.door = m(D.door); D.scam = m(D.scam); D.stand[0] = m(D.stand[0]); if (D.climb) D.climb[0] = m(D.climb[0]); if (D.tunnel) D.tunnel.x0 = m(D.tunnel.x0); }
const count = () => ev(() => window.__floats);
for (const D of DOORS) {
  const name = `${window_year(D.lvl)} door at ${D.door}`;
  await play(D.lvl);
  await ev(() => { const w = window.__trenches.world, f = w.float.bind(w); window.__floats = {}; w.float = (x, y, t, c) => { window.__floats[t] = (window.__floats[t] || 0) + 1; return f(x, y, t, c); }; w.p.hurt = 1e9; });
  const DX = D.door * 16;
  await park();
  if (D.walk === false) { /* stands in a candle field: the door before it covers walking in */ }
  else if (D.row === 13) {
    await tp((D.door - 2) * 16, 13 * 16 + 16 - 15); await wait(150);
    await page.keyboard.down('ArrowRight'); await wait(700); await page.keyboard.up('ArrowRight');
    let f = await count();
    check((await S()).x < DX && f['ACCESS DENIED'] === 1, `${name}: walking in is refused, ACCESS DENIED once per 0.8 s (${f['ACCESS DENIED'] || 0})`);
    await page.keyboard.down('ArrowRight'); await page.keyboard.press('Space'); await wait(250); await page.keyboard.press('Space'); await wait(300);
    await page.keyboard.down('ArrowUp'); await page.keyboard.press('ShiftLeft'); await page.keyboard.up('ArrowUp'); await wait(700); await page.keyboard.up('ArrowRight');
    check((await S()).x < DX, `${name}: a double jump and a dash up don't get past`);
  } else {
    const [cx, cy] = D.climb || [D.door - 2, 13];
    await tp(cx * 16, cy * 16 + 16 - 15); await wait(150);
    for (let c = 0; c < 3; c++) { await page.keyboard.down('ArrowRight'); await page.keyboard.press('Space'); await wait(200); await page.keyboard.press('Space'); await wait(250); await page.keyboard.down('ArrowUp'); await page.keyboard.press('ShiftLeft'); await page.keyboard.up('ArrowUp'); await wait(600); await page.keyboard.up('ArrowRight'); await wait(200); }
    check((await S()).x < DX, `${name}: the wall under the high door can't be climbed`);
  }
  await unpark();
  // the guard comes back after it is blocked
  const kill = await ev(([k, c]) => { const w = window.__trenches.world, e = w.ents.find((e) => e.t === k && Math.abs(e.sx - c * 16) < 24); if (!e) return false; e.dead = true; e.alive = false; return e.respawn === true; }, [D.kind, D.scam]);
  check(kill && await until(([k, c]) => window.__trenches.world.ents.find((e) => e.t === k && Math.abs(e.sx - c * 16) < 24 && !e.dead), 4000, [D.kind, D.scam]), `${name}: its ${D.kind} comes back after it is blocked`);
  // take it over next to its post, then go through with real keys
  await tp(D.stand[0] * 16 + 3, D.stand[1] * 16 + 16 - 15); await wait(100);
  await ev(([k, c]) => { const w = window.__trenches.world, e = w.ents.find((e) => e.t === k && Math.abs(e.sx - c * 16) < 24 && !e.dead); w.p.dashT = 0; w.possessStart(e); }, [D.kind, D.scam]);
  if (D.tunnel) {   // fly the winding tunnel with real keys, vulnerable (a candle at the feet blows the disguise): hold right, steer into the
    // overlap of this column's and the next one's safe rows (head may brush the ceiling candles; feet must stay above the floor ones)
    const { x0, tops } = D.tunnel, top = (c) => (c < x0 || c >= x0 + tops.length ? 11 : tops[c - x0]);
    await ev(() => { const w = window.__trenches.world; w.p.hurt = 0; w.p.vibes = w.maxVibes; });
    const held = new Set(), key = async (k, on) => { if (on && !held.has(k)) { held.add(k); await page.keyboard.down(k); } else if (!on && held.has(k)) { held.delete(k); await page.keyboard.up(k); } };
    let left = -1;
    for (let i = 0; i < 400; i++) {
      const q = await ev(() => { const p = window.__trenches.world.p; return { x: p.x, y: p.y + p.vy / 9, t: p.possess ? p.possess.t : -1 }; });   // y where the drift would stop
      if (q.t < 0) break;
      if (q.x > DX + 20) { left = q.t; break; }
      const tc = top(Math.floor((q.x + 5) / 16)), tn = top(Math.floor((q.x + 16) / 16)), want = (Math.max(tc, tn) * 16 - 13 + Math.min(tc, tn) * 16 + 34) / 2;   // middle of the safe band (10x15 body: feet clear of both candle rows)
      await key('ArrowUp', q.y > want + 3); await key('ArrowDown', q.y < want - 3);
      await key('ArrowRight', !(tn < tc && q.y > tn * 16 + 30));   // too low for a higher next column: rise first
      await wait(12);
    }
    for (const k of [...held]) await key(k, false);
    await ev(() => { window.__trenches.world.p.hurt = 1e9; });
    check(left >= 0.6, `${window_year(D.lvl)} tunnel: one DM flight through the candles, ${left.toFixed(2)} s to spare`);
  }
  for (const [keys, ms] of D.go || []) { for (const k of keys) await page.keyboard.down(k); await wait(ms); for (const k of keys) await page.keyboard.up(k); }
  const s2 = await S(), f2 = await count(), passed = await ev((x0) => window.__trenches.world.ents.filter((e) => e.t === 'vdoor' && e.x > x0 && e.x < window.__trenches.world.p.x).length, D.stand[0] * 16);
  check(s2.x > DX + 16 && f2['ACCESS GRANTED · WELCOME BACK, SCAMMER'] === passed, `${name}: possessed, you pass, ACCESS GRANTED once per door (x ${Math.round(s2.x)}, ${passed} door(s))`);
}
await finish();
