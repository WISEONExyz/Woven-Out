// Every new move and experimental mechanic, driven with real key presses.
import { start } from './lib.mjs';
import { LEVELS as LV } from '../src/levels.js';
const at = (i, x) => (LV[i].at ? LV[i].at(x) : x);   // columns below are from the older, shorter layouts
const T = await start({ save: { unlocked: 7, best: {} } });
const { page, ev, wait, until, check, finish, skipStory, shot } = T;
const W = () => ev(() => { const w = window.__trenches.world, p = w.p; return { x: p.x, y: p.y, vx: p.vx, vy: p.vy, dead: p.dead, vibes: p.vibes, coins: w.coins, fud: w.fud.size, dashT: p.dashT, ground: p.onGround, rev: w.reverting }; });
const play = async (i) => { await ev((i) => window.__trenches.startLevel(i), i); await skipStory(); await until(() => window.__trenches.state === 'play'); await wait(200); };
const tp = (x, y) => ev(([x, y]) => { const w = window.__trenches.world, p = w.p; p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.dead = 0; w.recN = 0; }, [x, y]);

// --- dash ---
await play(0);
await ev(() => { window.__trenches.world.moments = []; });   // no coin rain: it would refill what the rewind costs
await tp(40 * 16, 13 * 16 + 1); await wait(300);
let a = await W();
await page.keyboard.press('ShiftLeft'); await wait(120);
let b = await W();
check(b.x - a.x > 30, `Shift dashes forward (${Math.round(b.x - a.x)} px in 0.12 s)`);
await shot('30-dash');
// --- ground pound smashes FUD ---
await tp(159 * 16 + 4, 7 * 16); await wait(80);
const fud0 = (await W()).fud;
await page.keyboard.press('ArrowDown'); await wait(700);
check((await W()).fud < fud0, 'ground pound (↓ in the air) smashes FUD blocks');
// --- revert transaction ---
await ev(() => { window.__trenches.world.coins = 20; });
await tp(36 * 16, 13 * 16 + 1); await wait(300);
await page.keyboard.down('ArrowRight'); await wait(900); await page.keyboard.up('ArrowRight');
a = await W();
await page.keyboard.down('KeyR'); await wait(250); await shot('31-revert'); await wait(250); b = await W(); await page.keyboard.up('KeyR');
check(b.x < a.x - 30 && b.coins < 20, `holding R rewinds time (${Math.round(a.x - b.x)} px back) and costs gas (${20 - b.coins} sats)`);
// revert undoes a death
await tp(27 * 16, 13 * 16 + 1); await wait(400);
await page.keyboard.down('ArrowRight'); await until(() => window.__trenches.world.p.dead > 0, 4000); await page.keyboard.up('ArrowRight');
await until(() => window.__trenches.world.p.dead > 0, 3000);
check((await W()).dead > 0, 'falling into the pit starts the death timer');
await shot('32-revert-prompt');
await page.keyboard.down('KeyR'); await wait(700); await page.keyboard.up('KeyR'); await wait(300);
const r = await W();
check(r.dead <= 0 && r.y < 14 * 16, 'holding R during a fall reverts the death');
// --- wall jump (2023 shaft) ---
await play(1);
await tp(at(1, 115) * 16, 9 * 16); await wait(30);
await page.keyboard.down('ArrowLeft'); await wait(120);
const slide = await ev(() => window.__trenches.world.p.wall);
await page.keyboard.press('Space'); await wait(40);
b = await W(); await page.keyboard.up('ArrowLeft');
check(slide === -1 && b.vx > 50 && b.vy < 0, 'holding into a wall slides; jumping kicks off it');
// --- double jump: second press in the air goes higher; only one per airtime ---
await play(0);
const peak = async (presses) => {
  await tp(10 * 16, 13 * 16 + 1); await wait(200);
  const y0 = (await W()).y;
  await ev(() => { window.__peak = 1e9; window.__pk = setInterval(() => { window.__peak = Math.min(window.__peak, window.__trenches.world.p.y); }, 10); });
  for (let i = 0; i < presses; i++) { await page.keyboard.press('Space'); await wait(250); }
  await wait(900);
  return y0 - (await ev(() => { clearInterval(window.__pk); return window.__peak; }));
};
const h1 = await peak(1), h2 = await peak(2), h3 = await peak(3);
check(h2 > h1 + 25, `double-pressing jump goes higher (${h1.toFixed(0)} px → ${h2.toFixed(0)} px)`);
check(h3 < h2 + 6, `a third press does nothing: one double jump per airtime (${h3.toFixed(0)} px)`);
// --- the Impersonator (Setup) ---
await play(2);
await tp(at(2, 62) * 16, 13 * 16 + 1); await page.keyboard.down('ArrowRight'); await wait(400); await page.keyboard.up('ArrowRight');
check(await until(() => !!window.__trenches.world.imp, 2000), 'passing the sign spawns the Impersonator');
const v0 = (await W()).vibes;
await until(() => window.__trenches.world.imp.vis, 3000); await wait(1800);
await shot('33-impersonator');
check((await W()).vibes < v0, 'standing still lets the Impersonator catch you');
// --- bull / bear market (Thin AIR) ---
await play(3); await tp(at(3, 73) * 16 + 20, 13 * 16 + 1); await wait(200);   // the hype (bull and bear runs) starts after the studio
await ev(() => { window.__trenches.world.p.hurt = 999; });
const bull0 = await ev(() => window.__trenches.world.market.bull);
await shot('34-market');
await ev((b) => { window.__bull0 = b; }, bull0);
await until(() => window.__trenches.world.market.bull !== window.__bull0, 12000);
check((await ev(() => window.__trenches.world.market.bull)) !== bull0, 'the market flips between bull and bear');
await until(() => window.__trenches.world.ents.some((e) => e.kind === 'candle'), 6000);
check(await ev(() => window.__trenches.world.ents.some((e) => e.kind === 'candle')), 'bear market drops red candles');
// --- block time (2025) ---
await play(4);
await tp(at(4, 98) * 16, 13 * 16 + 1); await wait(300);
const on1 = await ev(() => window.__trenches.world.plats.filter((p) => p.t === 'block' && p.on).map((p) => p.x).join());
await wait(1300);
const on2 = await ev(() => window.__trenches.world.plats.filter((p) => p.t === 'block' && p.on).map((p) => p.x).join());
check(on1 !== on2, 'block-time platforms confirm and unconfirm on the beat');
await shot('35-blocks');
// --- ghost of the best run ---
await play(0);
await page.keyboard.down('ArrowRight'); await wait(1500); await page.keyboard.up('ArrowRight');
await ev(() => { const w = window.__trenches.world; const d = w.ents.find((e) => e.t === 'stall'); w.p.x = d.x + 10; w.p.y = d.y; });
await until(() => window.__trenches.state === 'drop', 4000);
await play(0);
check(await ev(() => Array.isArray(window.__trenches.world.ghost) && window.__trenches.world.ghost.length > 10), 'finishing saves a best-run ghost that replays next time');
await page.keyboard.down('ArrowRight'); await wait(600); await shot('36-ghost'); await page.keyboard.up('ArrowRight');
// --- corner correction: a jump that clips a ceiling corner by 3 px slides past it ---
const corner = async (clip) => {
  await play(0);
  const ok = await ev(() => { const w = window.__trenches.world; for (let ty = 5; ty <= 13; ty++) for (const tx of [4, 5, 6, 7]) if (w.solid[ty * w.w + tx] === 1) return false; return w.tileAt(5 * 16 + 8, 14 * 16 + 8) === 1 && w.tileAt(6 * 16 + 8, 14 * 16 + 8) === 1; });
  if (!ok) return null;
  await ev(() => { const w = window.__trenches.world; w.solid[11 * w.w + 6] = 1; });
  await tp(96 - 10 + clip, 13 * 16 - 15); await wait(250);
  await ev(() => { window.__minY = 1e9; const f = () => { window.__minY = Math.min(window.__minY, window.__trenches.world.p.y); if (window.__minY > -1e8) window.__minRaf = requestAnimationFrame(f); }; f(); });
  await page.keyboard.down('Space'); await wait(380); await page.keyboard.up('Space');
  const top = await ev(() => { cancelAnimationFrame(window.__minRaf); return window.__minY; });
  await ev(() => { const w = window.__trenches.world; w.solid[11 * w.w + 6] = 0; });
  return top;
};
const c3 = await corner(3), c8 = await corner(8);
check(c3 !== null && c3 < 11 * 16 - 8, `a jump clipping a ceiling corner by 3 px slides past it (highest y ${c3 && c3.toFixed(0)})`);
check(c8 !== null && c8 >= 12 * 16 - 1, `a jump hitting a ceiling squarely (8 px) still bonks (highest y ${c8 && c8.toFixed(0)}, ceiling at 192)`);
await finish();
