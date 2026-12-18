// THE MARKET, the final boss of 2025 (DESIGN.md piece 2): all four phases, the never-possess route through phase 2,
// a real held R in phase 3, the failed second rewind, phases 3-4 can't kill you, the staircase, the stall, frame time.
import { start } from './lib.mjs';
const { page, ev, wait, until, check, finish, shot, skipStory } = await start({ save: { unlocked: 7, best: {}, tutorialDone: true } });
const MB = (f) => ev(f);
const TS = 16, PH = 15;

await ev(() => window.__trenches.startLevel(4)); await until(() => window.__trenches.state === 'story', 4000); await skipStory();
await until(() => window.__trenches.state === 'play', 6000); await wait(400);
check(await MB(() => !!window.__trenches.world.mboss && window.__trenches.world.ents.find((e) => e.t === 'stall').hidden), '2025 has THE MARKET and its stall starts hidden');
await ev(() => { const w = window.__trenches.world; w.p.hurt = 1e9; w.freeze = 0; w.p.x = w._mtrig + 3 * 16; w.p.y = 12 * 16 - 15; w.p.vx = 0; w.p.vy = 0; });
check(await until(() => window.__trenches.world.mboss.active, 4000), 'entering the arena opens THE MARKET');
check(await MB(() => { const w = window.__trenches.world; return w.walls && !w.walls[0].open && w.walls[0].label.includes('MARKET'); }), 'the walls close and say why');
// one message at a time: no toast, the banner (with the instruction) waits for the year card, his first line waits for the banner
const open = await MB(() => { const m = window.__trenches.world.mboss; return { toast: [...document.querySelectorAll('.toast')].some((t) => /MARKET|mics/i.test(t.textContent)), sub: m.banner && m.banner.sub, wait: m.banner && m.banner.wait, say: !!m.say, card: window.__trenches.world.ui.cardLeft() }; });
check(!open.toast && /Stomp the mics/.test(open.sub || ''), `no toast at the start; the instruction rides under the banner ("${open.sub}")`);
check(open.card <= 0 || open.wait > 0, `the banner waits while the year card is up (card ${open.card.toFixed(1)} s, banner waits ${(open.wait || 0).toFixed(1)} s)`);
check(!open.say, 'his first line waits for the banner');
check(await until(() => { const m = window.__trenches.world.mboss; return !m.banner && !!m.say; }, 7000), 'once the banner fades, he speaks');
await wait(1500); await shot('market-1');

// ---- phase 1: stomp the three autograph mics on the green candles ----
for (let k = 0; k < 3; k++) {
  check(await until(() => { const m = window.__trenches.world.mboss.mic; return m && m.on && Math.abs(m.on.y - m.on.ty) < 2; }, 7000), `phase 1: mic ${k + 1} rides a green candle`);
  await ev(() => { const w = window.__trenches.world, m = w.mboss.mic; w.p.x = m.x - 1; w.p.y = m.y - 22; w.p.vx = 0; w.p.vy = 140; });
  await until((k) => window.__trenches.world.mboss.hp <= 11 - k, 1500, k);
}
check(await MB(() => window.__trenches.world.mboss.phase === 1 && window.__trenches.world.mboss.hp === 9), 'three mics end phase 1 (9 pips left)');

// ---- phase 2: invisible; dash through its shadow (never possessing) three times ----
await wait(2600); await shot('market-2');
const light = await ev(() => window.__trenches.save.light); await ev(() => { window.__trenches.save.light = 'off'; });   // the shadow must read with the lighting off too
await wait(300); await shot('market-2-light-off');
check(await ev(() => window.__trenches.world.parts.some((q) => q.color === '#9aa6c8')), 'phase 2: the hidden boss kicks up dust at its shadow');
await ev((l) => { window.__trenches.save.light = l; }, light);
for (let k = 0; k < 3; k++) {
  await until(() => window.__trenches.world.mboss.hitCd <= 0, 2000);
  const dir = await ev(() => { const w = window.__trenches.world, mb = w.mboss; const left = mb.shadowX > (mb.x0 + mb.x1) / 2; w.p.x = mb.shadowX + (left ? 40 : -50); w.p.y = mb.fy - 15; w.p.vy = 0; w.p.canDash = true; w.p.dashT = 0; return left ? 'ArrowLeft' : 'ArrowRight'; });
  await page.keyboard.down(dir); await wait(40); await page.keyboard.press('Shift'); await wait(260); await page.keyboard.up(dir);
  await wait(300);
}
for (let k = 0; k < 4 && (await ev(() => window.__trenches.world.mboss.phase)) === 1; k++) {     // if a dash missed the moving shadow, try again
  await until(() => window.__trenches.world.mboss.hitCd <= 0, 2000);
  const dir = await ev(() => { const w = window.__trenches.world, mb = w.mboss; const left = mb.shadowX > (mb.x0 + mb.x1) / 2; w.p.x = mb.shadowX + (left ? 30 : -40); w.p.y = mb.fy - 15; w.p.vy = 0; w.p.canDash = true; return left ? 'ArrowLeft' : 'ArrowRight'; });
  await page.keyboard.down(dir); await wait(30); await page.keyboard.press('Shift'); await wait(250); await page.keyboard.up(dir); await wait(300);
}
check(await MB(() => window.__trenches.world.mboss.phase === 2 && window.__trenches.world.mboss.hp === 6), 'dashing through the shadow wins phase 2 without possessing anyone (6 pips left)');

// ---- phase 3: the floor drops; HOLD R rewinds it (free) and his sell order hits him ----
await ev(() => { const w = window.__trenches.world; w.coins = 0; w.p.x = w._mtrig + 6 * 16; w.p.y = w.mboss.fy - 15; w.p.vy = 0; });
check(await until(() => window.__trenches.world.mboss.st === 'drop', 6000), 'phase 3: he pulls the rug');
check(await until(() => { const w = window.__trenches.world; return w.p.y + 15 > w.mboss.fy + 20; }, 3000), 'the floor drops and you fall');
await wait(700); await shot('market-3-prompt');
await page.keyboard.down('KeyR');
await until(() => { const w = window.__trenches.world; return !w.mboss.floor.some((b) => b.open); }, 4000);
await wait(300); await page.keyboard.up('KeyR');
check(await until(() => window.__trenches.world.mboss.hp <= 3, 3000), 'holding R with no coins still rewinds (free here) and his own sell order hits him (3 pips left)');
check(await until(() => window.__trenches.world.mboss.st === 'fall', 5000), 'he pulls the rug again');
await wait(400);
await page.keyboard.down('KeyR'); await wait(400);
check(await ev(() => !window.__trenches.world.reverting && window.__trenches.world.texts.some((t) => t.text.includes('REWIND FAILED'))), 'the second rewind fails: REWIND FAILED: OUT OF CREDIT');
await page.keyboard.up('KeyR');
check(await until(() => window.__trenches.world.mboss.phase === 3, 5000), 'you land in the pit: phase 4');
check(await ev(() => window.__trenches.world.p.dead <= 0 && window.__trenches.world.deaths === 0), 'phases 3-4: the fall never kills you');

// ---- phase 4: reach the fans, climb the candles they lift, stomp his screen ----
const nf = await ev(() => window.__trenches.world.mboss.fans.length);
for (let i = 0; i < nf; i++) {
  await ev((i) => { const w = window.__trenches.world, f = w.mboss.fans[i]; w.p.x = f.x + 1; w.p.y = f.y + 1; w.p.vy = 0; }, i);
  await until((i) => window.__trenches.world.mboss.steps.length >= i + 1, 1500, i);
}
check(await MB(() => window.__trenches.world.mboss.steps.length === window.__trenches.world.mboss.fans.length), 'each fan you reach lifts a green candle');
await wait(1600); await shot('market-4');
const climb = await ev(() => { const w = window.__trenches.world, s = w.mboss.steps; return s.every((c, i) => i === 0 || (c.ty < s[i - 1].ty && s[i - 1].ty - c.ty <= 48 && c.x - (s[i - 1].x + s[i - 1].w) <= 4 * 16)); });
check(climb, 'the candles form a climbable staircase (each step ≤ 3 tiles up, ≤ 4 across)');
for (let k = 0; k < 3; k++) {
  await until(() => window.__trenches.world.mboss.hitCd <= 0, 2000);
  await ev(() => { const w = window.__trenches.world, mb = w.mboss; w.p.x = mb.bx + 12; w.p.y = mb.by - 24; w.p.vy = 160; w.p.vx = 0; });
  await wait(450);
}
check(await until(() => window.__trenches.world.mboss.beaten, 3000), 'three stomps on his screen: THE MARKET crashes');
check(await MB(() => { const w = window.__trenches.world; return w.walls.every((x) => x.open) && !w.ents.find((e) => e.t === 'stall').hidden && w.score >= 10000; }), 'walls open, the stall appears, BOSS BONUS added');
// (frame time for the fight is measured in perf.mjs, under the same software rendering as the 4 ms budget)
await shot('market-done');
await ev(() => { const w = window.__trenches.world, d = w.ents.find((e) => e.t === 'stall'); w.p.x = d.x + 10; w.p.y = d.y; w.p.vy = 0; });
check(await until(() => window.__trenches.state === 'drop', 5000), '2025 reaches the drop screen after the boss');
const visible = await ev(() => document.body.innerText + ' ' + window.__trenches.world.texts.map((t) => t.text).join(' '));
check(!/\b(crypto|bitcoin|nft|token|wallet|airdrop|blockchain|gas|fud|transaction|telegram|pump|dump|holder)s?\b/i.test(visible), 'no banned words on screen');
await finish();
