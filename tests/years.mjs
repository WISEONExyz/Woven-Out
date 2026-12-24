// The experience pass on 2023-2026 (src/scenes.js): one signature moment per year, driven for real.
import { start } from './lib.mjs';
const T = await start({ save: { unlocked: 7, best: {}, tutorialDone: true } });
const { page, ev, wait, until, check, finish, skipStory, shot } = T;
const play = async (i, o) => { await ev(([i, o]) => window.__trenches.startLevel(i, o), [i, o || {}]); await skipStory(); await until(() => window.__trenches.state === 'play'); await wait(150); };
const tp = (x, y, hurt = 0) => ev(([x, y, hurt]) => { const w = window.__trenches.world, p = w.p; p.x = x * 16; p.y = y * 16 - 15; p.vx = p.vy = 0; p.dead = 0; p.hurt = hurt; w.recN = 0; w.freeze = 0; }, [x, y, hurt]);
const W = (fn, a) => ev(fn, a);
const sceneX = (n) => W((n) => window.__trenches.world.scenes.find((s) => s.name === n).x, n);

// ---- 2023: friends build the song, the wall gets painted, the lantern carries you to the first sale ----
await play(1);
let c = await W(() => { const e = window.__trenches.world.ents.find((e) => e.t === 'npc'); return Math.round(e.x / 16); });
await until(() => performance.now() && window.__trenches.world.time > 0.2); await wait(2300); await tp(c, 14, 1e6);
check(await until(() => window.__trenches.world.band === 1, 4000), '2023: meeting a friend adds a part to the song');
const cv = await W(() => window.__trenches.world.L.canvases);
for (const q of cv) { await tp(q.x, q.y + 1, 1e6); await wait(120); }
check(await W(() => window.__trenches.world.painted === 5), 'all five blank canvases can be painted');
await W(() => { const w = window.__trenches.world, l = w.lanterns[0]; w.p.x = l.x + 18; w.p.y = l.y - 15; w.p.vx = w.p.vy = 0; w.p.hurt = 1e9; w.recN = 0; });
await wait(300); const l0 = await W(() => window.__trenches.world.p.x); await wait(1500);
check((await W(() => window.__trenches.world.p.x)) > l0 + 50, 'the lantern lifts off with you on it');
check(await until(() => window.__trenches.world.lanterns[0].st === 'end', 20000), '…and reaches the other side'); await shot('98-2023-lantern');
await tp((await sceneX('FIRST LIGHT')) + 9, 14); check(await until(() => window.__trenches.world.moments.find((m) => m.kind === 'sale').done, 1500), 'landing brings the first sale: $0.50');

// ---- Feb 2024: searchlights, cover, replies ----
await play(2);
const bx = await W(() => { const w = window.__trenches.world, b = w.beams[0]; b.t = 0; return Math.round((b.X0 + b.X1) / 32); });
await tp(bx, 14); await W(() => { window.__trenches.world.beams[0].period = 1e6; window.__trenches.world.beams[0].t = 0; });
const v0 = await W(() => window.__trenches.world.p.vibes);
check(await until((v) => window.__trenches.world.p.vibes < v, 3000, v0), 'Feb 2024: standing in the searchlight costs a vibe');
await W(() => { const w = window.__trenches.world, b = w.beams[0], [a, z] = w.covers[0]; b.X0 = b.X1 = (a + z) / 2; w.p.x = (a + z) / 2 - 5; w.p.y = 14 * 16 - 15; w.p.vx = 0; w.p.hurt = 0; w.seen = 0; });
const v1 = await W(() => window.__trenches.world.p.vibes); await wait(1200);
check(await W((v) => window.__trenches.world.p.vibes === v && window.__trenches.world.seen === 0, v1), 'under a stall the same light cannot see you'); await shot('98-feb2024-light');
await tp((await sceneX('THE REPLIES')) + 12, 14, 1e6); check(await until(() => window.__trenches.world.ents.some((e) => e.t === 'shot' && e.msg === 'Accused!'), 3000), 'the replies rain down');

// ---- 2024: no colour until the first note; AIR is gone all at once ----
await play(3);
check(await W(() => window.__trenches.world.grey === 1 && !window.__trenches.world.market.on), '2024 starts without colour, and without hype');
const nx = await W(() => window.__trenches.world.moments.find((m) => m.kind === 'colour').x); await tp(nx + 1, 14);
check(await until(() => window.__trenches.world.grey === 0, 4000), 'the first note brings the colour back');
await tp((await W(() => window.__trenches.world.L.pads[0].x)) + 1, 12); await until(() => window.__trenches.world.p.vy < -300, 1500);
check(await until(() => window.__trenches.world.p.y < 9 * 16, 1500), 'a speaker throws you high');
const cl = await W(() => window.__trenches.world.L.clouds.at(-1)); await tp(cl.x + 1, cl.y); await page.keyboard.down('ArrowRight');
check(await until(() => window.__trenches.world.vanished, 4000), 'AIR: at the very top, it all vanishes'); await shot('98-2024-gone'); await page.keyboard.up('ArrowRight');
check(await until(() => window.__trenches.world.p.onGround && window.__trenches.world.p.y > 200, 4000) && await W(() => window.__trenches.world.p.dead <= 0), 'you land, and you are still standing');

// ---- 2025: two ways past the toll; chat reacts ----
await play(4);
const lv = await sceneX('LIVE'); await tp(lv + 5, 14, 1e6); await until(() => window.__trenches.world.chat.on, 1500);
const n0 = await W(() => window.__trenches.world.chat.n); await page.keyboard.press('Space'); await wait(700); await page.keyboard.press('ShiftLeft'); await wait(500);
check(await W((n) => window.__trenches.world.chat.on && window.__trenches.world.chat.n > n, n0), '2025: chat reacts to a jump and a dash'); await shot('98-2025-live');
await tp(lv - 12, 14); check(await until(() => !window.__trenches.world.chat.on, 1500), 'off stage, the chat closes');

// ---- 2026: the same things, seen through with the Seal ----
await play(5);
await tp((await sceneX('2021, AGAIN')) + 6, 14, 1e6); await until(() => window.__trenches.world.chase.on, 1500);
await until(() => { const w = window.__trenches.world; return w.p.x - w.chase.x < 170; }, 6000); await page.keyboard.press('ArrowDown');
check(await until(() => window.__trenches.world.chase.sealed, 1500), '2026: standing still and scanning ends the chase you once ran from'); await shot('98-2026-seal');
check(await W(() => window.__trenches.world.hour.a === 'btc:sunset'), 'the echo of 2021 looks like 2021');
const fb = await sceneX('FEB 2024, AGAIN'); await tp(fb + 6, 14, 1e6); await wait(400); await wait(700); await page.keyboard.press('ArrowDown');
check(await until(() => window.__trenches.world.beams.every((b) => b.dead), 2000), 'scanning puts the searchlights out');
await finish();
