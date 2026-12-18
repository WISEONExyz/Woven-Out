// THE COURT: losing your last heart to a scammer sends you to 1v1 streetball against the fake you.
import { start } from './lib.mjs';
const T = await start({ save: { unlocked: 7, best: {}, tutorialDone: true } });
const { page, ev, wait, until, check, finish, skipStory, shot } = T;
const play = async (i) => { await ev((i) => window.__trenches.startLevel(i), i); await skipStory(); await until(() => window.__trenches.state === 'play'); await wait(150); };
const C = (fn) => ev(fn);

await play(1);
// a pit fall never goes to the court
await ev(() => window.__trenches.world.fall());
await wait(1600);
check(await ev(() => window.__trenches.state === 'play'), 'falling into a pit respawns normally (no court)');
// losing the last heart to a scammer does
await ev(() => { const w = window.__trenches.world; w.p.vibes = 1; w.p.hurt = 0; w.hurt('test'); });
check(await until(() => window.__trenches.state === 'gulag' && !!window.__trenches.court, 3000), 'losing your last heart to a scammer sends you to THE COURT');
await wait(400); await shot('95-court-intro');
await until(() => window.__trenches.court.phase === 'play', 5000);
// shoot: hold jump, let go at the top
const s0 = await C(() => window.__trenches.court.score[0]);
await ev(() => { const c = window.__trenches.court; c.me.x = c.rimF - 30; c.bot.x = 20; c.ball.holder = c.me; c.bot.think = 9; });
await page.keyboard.down('Space');
await page.evaluate(() => new Promise((ok) => { const f = () => { const m = window.__trenches.court.me; if (!m.ground && m.vy > -70) ok(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
await page.keyboard.up('Space'); await wait(120);
const q = await C(() => window.__trenches.court.lastQ);
check(q > 0.6, `letting go at the top of the jump is a good shot (q=${q == null ? 'none' : q.toFixed(2)})`);
await shot('96-court-shot');
check(await until((s) => window.__trenches.court.score[0] > s || window.__trenches.court.phase !== 'play', 3000, s0), 'a good close shot goes in');
// the bot plays: it defends, rebounds and shoots
await until(() => window.__trenches.court.phase === 'play', 3000);
// a loose ball behind the backboard (by the pole) bounces back into play instead of sitting out of reach
await ev(() => { const c = window.__trenches.court, b = c.ball; b.holder = null; b.shooter = null; b.grace = 0; b.x = c.board + 9; b.y = c.floor - b.r; b.vx = 0; b.vy = 0; c.bot.think = 9; c.me.x = 20; c.bot.x = 40; });
check(await until(() => { const c = window.__trenches.court; return c.ball.holder || c.ball.x < c.board - 10; }, 3000), 'a ball behind the backboard bounces off the pole back into play');
await ev(() => { const c = window.__trenches.court, b = c.ball; b.holder = null; b.grace = 0; b.x = c.board - 1; b.y = c.floor - b.r; b.vx = 0; b.vy = 0; c.me.x = 20; c.bot.x = 40; c.bot.think = 9; });
check(await until(() => { const c = window.__trenches.court; return c.ball.holder || c.ball.x < c.board - 10; }, 3000), 'a dead ball under the backboard is kicked back too');
await ev(() => { const c = window.__trenches.court; c.reset(1); });
check(await until(() => !window.__trenches.court.ball.holder || window.__trenches.court.score[1] > 0, 6000), 'the fake you takes its own shots');
// property: from 2000 random throws (rim, board, over the board, floor), every loose ball ends where a player can touch it
const stuckBalls = await ev(() => {
  const c = window.__trenches.court, b = c.ball, keep = { ...b }, bad = [];
  let s = 99; const r = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
  for (let n = 0; n < 2000; n++) {
    Object.assign(b, { holder: null, shooter: null, grace: 0, air: 0, blockable: null, still: 0, ax: undefined, x: 5 + r() * (c.W - 10), y: 20 + r() * (c.floor - 30), vx: (r() - 0.5) * 500, vy: (r() - 0.7) * 500 });
    const x0 = b.x, y0 = b.y, vx0 = b.vx, vy0 = b.vy;
    for (let i = 0; i < 6 * 240; i++) c.ballPhysics(1 / 240);
    const reach = b.x > 3 && b.x < c.board - 1 && b.y > c.floor - 15 - 4 - 60;   // a standing or jumping player can touch it
    if (!reach || !Number.isFinite(b.x + b.y)) bad.push([Math.round(x0), Math.round(y0), Math.round(vx0), Math.round(vy0), '→', Math.round(b.x), Math.round(b.y)]);
  }
  Object.assign(b, keep); return bad;
});
check(stuckBalls.length === 0, `2000 random loose balls all end within reach${stuckBalls.length ? ': ' + JSON.stringify(stuckBalls.slice(0, 5)) : ''}`);
// performance: the court stays cheap
await ev(() => { window.__trenches.prof.avg = 0; }); await wait(1500);
const ms = await ev(() => window.__trenches.prof.avg);
check(ms < 4, `THE COURT renders in ${ms.toFixed(2)} ms/frame (budget 4)`);
// win: back where you fell, 1 vibe, orange thread
await ev(() => { const c = window.__trenches.court; c.score = [2, 0]; c.basket(c.me); });
check(await until(() => window.__trenches.state === 'play', 5000), 'winning sends you back into the year');
check(await ev(() => { const w = window.__trenches.world; return w.p.vibes === 1 && w.p.dead <= 0 && w.weave.pend & 128 || w.weave.rows.some((v) => v & 128); }), '…with 1 vibe and an orange comeback thread in your cloth');
// once per attempt
await ev(() => { const w = window.__trenches.world; w.p.hurt = 0; w.hurt('again'); });
await wait(1700);
check(await ev(() => window.__trenches.state === 'play'), 'the court only happens once per attempt');
// lose: the whole year restarts, no dash or possession
await play(1);
await ev(() => { const w = window.__trenches.world; w.p.vibes = 1; w.p.hurt = 0; w.hurt('test'); });
await until(() => window.__trenches.state === 'gulag', 3000);
await until(() => window.__trenches.court.phase === 'play', 5000);
await ev(() => { const c = window.__trenches.court; c.score = [0, 2]; c.basket(c.bot); });
check(await until(() => window.__trenches.state === 'play' && window.__trenches.world.nerf, 5000), 'losing restarts the whole year with no dash or possession');
check(await ev(() => window.__trenches.world.p.x < 6 * 16 && window.__trenches.world.time < 1), 'from the very start');
check((await page.textContent('#hudYear')).includes('NO DASH'), 'the HUD says so');
const vx0 = await ev(() => window.__trenches.world.p.vx);
await page.keyboard.press('ShiftLeft'); await wait(100);
check(await ev(() => window.__trenches.world.p.dashT <= 0 && !window.__trenches.world.flags.has('dash')), 'dash does nothing for the rest of that year');
await shot('97-no-dash');
check(await ev(() => window.__trenches.save.court.losses === 1 && window.__trenches.save.court.wins === 1), 'results are saved (the fake adapts to your streak)');
// winning THE COURT during THE MARKET puts you back inside the locked arena, not outside its wall
await play(4);
await ev(() => { const w = window.__trenches.world; w.freeze = 0; w.p.x = w._mtrig - 7 * 16; w.p.y = 13 * 16 - 15; });   // safe ground before the arena
await wait(400);
await ev(() => { const w = window.__trenches.world; w.p.x = w._mtrig + 3 * 16; w.p.y = 12 * 16 - 15; });
await until(() => window.__trenches.world.mboss.active, 3000); await wait(800);
await ev(() => { const w = window.__trenches.world; w.p.vibes = 1; w.p.hurt = 0; w.hurt('test'); });
await until(() => window.__trenches.state === 'gulag', 4000); await until(() => window.__trenches.court.phase === 'play', 5000);
await ev(() => { const c = window.__trenches.court; c.score = [2, 0]; c.basket(c.me); });
await until(() => window.__trenches.state === 'play', 6000); await wait(1200);
check(await ev(() => { const w = window.__trenches.world, m = w.mboss, x = w.p.x; return m.active && !m.beaten && x > m.x0 && x < m.x1 && w.walls.every((b) => !b.open); }), 'a court win during THE MARKET puts you back inside the locked arena, fight still on');
check(await ev(() => window.__trenches.media.want === 'market'), 'THE MARKET\'s music comes back after the court');
check(await ev(() => window.__trenches.world.arenaMusic() === 'market'), 'the world knows the market fight is still on');
await finish();
