// Edge cases around the locked arenas (THE SPACE, THE MARKET, the 2026 finale): THE COURT in the middle of a fight,
// pausing mid-fight, rewinding right after the walls close. Each must leave you inside the fight, or cleanly restart.
import { start } from './lib.mjs';

const T = await start({ save: { unlocked: 7, best: {}, tutorialDone: true } });
const { ev, wait, until, check, finish, skipStory, page } = T;
const play = async (i) => { await ev((i) => window.__trenches.startLevel(i), i); await until(() => ['story', 'play'].includes(window.__trenches.state), 4000); await wait(200); if (await ev(() => window.__trenches.state === 'story')) await skipStory(); await until(() => window.__trenches.state === 'play', 4000); await ev(() => { window.__trenches.world.freeze = 0; }); };
const court = async (win) => {
  await ev(() => { const w = window.__trenches.world; w.p.vibes = 1; w.p.hurt = 0; w.hurt('test'); });
  await until(() => window.__trenches.state === 'gulag', 4000); await until(() => window.__trenches.court && window.__trenches.court.phase === 'play', 5000);
  await ev((win) => { const c = window.__trenches.court; if (win) { c.score = [2, 0]; c.basket(c.me); } else { c.score = [0, 2]; c.basket(c.bot); } }, win);
  await until(() => window.__trenches.state === 'play', 6000); await wait(1000);
};
const inside = () => ev(() => { const w = window.__trenches.world, [a, b] = w.walls; return !!a && !a.open && !b.open && w.p.x > a.x + a.w - 2 && w.p.x < b.x + 2 && w.p.dead <= 0; });

// THE SPACE (Feb 2024): win the court mid-fight
await play(2);
await ev(() => { const w = window.__trenches.world; w.p.x = w.boss.trig - 40; w.p.y = 13 * 16 - 15; });   // safe ground before the arena
await wait(300);
await ev(() => { const w = window.__trenches.world; w.p.x = w.boss.trig + 20; });
await until(() => window.__trenches.world.boss.active, 3000); await wait(500);
await court(true);
check(await inside() && await ev(() => window.__trenches.world.boss.active && !window.__trenches.world.boss.beaten), 'THE SPACE: a court win puts you back inside the locked arena, fight still on');
check(await ev(() => window.__trenches.world.arenaMusic() === 'boss' && window.__trenches.media.want === 'boss'), 'THE SPACE: the boss music comes back');

// the 2026 finale: win the court while walking 2021 you
await play(5);
await ev(() => { const w = window.__trenches.world; w.p.x = w.escort.trig - 40; w.p.y = 13 * 16 - 15; });
await wait(300);
await ev(() => { const w = window.__trenches.world; w.p.x = w.escort.trig + 8; });
await until(() => window.__trenches.world.escort.active, 3000); await wait(500);
await court(true);
check(await inside() && await ev(() => !!window.__trenches.world.kid && !window.__trenches.world.escort.done), 'the finale: a court win puts you back beside 2021 you, walls still closed');
check(await ev(() => window.__trenches.world.arenaMusic() === 'finale' && window.__trenches.media.want === 'finale'), 'the finale: its music comes back');

// THE MARKET: rewind right after the walls close can't take you outside; pause mid-fight; lose the court → clean restart
await play(4);
await ev(() => { const w = window.__trenches.world; w.p.x = w._mtrig - 7 * 16; w.p.y = 13 * 16 - 15; });
await wait(400);
await ev(() => { const w = window.__trenches.world; w.p.x = w._mtrig + 3 * 16; w.p.y = 12 * 16 - 15; w.p.hurt = 3; });
await until(() => window.__trenches.world.mboss.active, 3000);
await page.keyboard.down('KeyR'); await wait(1500); await page.keyboard.up('KeyR'); await wait(200);
check(await inside(), 'THE MARKET: holding rewind right after the walls close keeps you inside');
await page.keyboard.press('Escape'); await until(() => window.__trenches.state === 'pause', 2000); await wait(400);
await page.keyboard.press('Escape'); await until(() => window.__trenches.state === 'play', 2000); await wait(400);
check(await inside() && await ev(() => window.__trenches.world.mboss.active), 'THE MARKET: pause and resume mid-fight');
await court(false);
check(await ev(() => { const w = window.__trenches.world, m = w.mboss, stall = w.ents.find((e) => e.t === 'stall'); return w.nerf && !m.active && !m.beaten && m.hp === 12 && w.p.x < 6 * 16 && (!stall || stall.hidden); }), 'THE MARKET: losing the court restarts the year cleanly (boss reset, stall hidden, no dash)');
await finish();
