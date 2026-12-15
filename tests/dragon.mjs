// Emberhold crossover: the sky cameo in 2023, the secret unlock, and the dragon ride.
import { start } from './lib.mjs';
const T = await start({ save: { unlocked: 3, best: {}, tutorialDone: true } });
const { page, ev, wait, until, check, finish, skipStory, shot } = T;
check(await ev(() => !window.__trenches.save.dragon), 'the dragon starts locked');
for (const k of 'EMBER') await page.keyboard.press(k);
await wait(200);
check(await ev(() => window.__trenches.save.dragon === true), 'typing EMBER on the title screen unlocks the dragon');
await ev(() => window.__trenches.chapters()); await wait(200);
check(await page.isVisible('#dragonRow') && await page.isChecked('#dragonToggle'), 'Chapters shows the dragon ride toggle, switched on');
// 2023 has the cameo
await ev(() => window.__trenches.startLevel(1)); await skipStory(); await until(() => window.__trenches.state === 'play');
check(await ev(() => !!window.__trenches.world.cameo && window.__trenches.world.dragon), '2023 has the dragon cameo; the ride is on');
// flap up
const y0 = await ev(() => window.__trenches.world.p.y);
for (let i = 0; i < 5; i++) { await page.keyboard.press('Space'); await wait(160); }
const y1 = await ev(() => window.__trenches.world.p.y);
check(y1 < y0 - 60, `jump flaps the dragon upward (${Math.round(y0 - y1)} px)`);
await shot('60-dragon-ride');
// fire breath torches a fake handle
const egg = await ev(() => { const w = window.__trenches.world, e = w.ents.find((e) => e.t === 'egg' && !e.dead); w.p.x = 8 * 16; w.p.y = 13 * 16 + 1; w.p.vy = 0; w.p.face = 1; e.x = w.p.x + 50; e.home = e.x; e.y = 13 * 16 + 5; return true; });
await wait(30); await page.keyboard.press('ShiftLeft');
check(await until(() => window.__trenches.world.flags.has('fire'), 800) && await until(() => window.__trenches.world.ents.some((e) => e.t === 'egg' && e.dead), 1500), 'dash breathes fire that torches scammers');
await shot('61-dragon-fire');
// finishing a dragon run saves nothing
await ev(() => { const w = window.__trenches.world, s = w.ents.find((e) => e.t === 'stall'); w.time = 3; w.p.x = s.x + 6; w.p.y = s.y; w.p.vy = 0; });
await until(() => window.__trenches.state === 'drop', 4000);
check(await ev(() => !window.__trenches.save.best[2] && !(window.__trenches.save.badges[2] || {}).speed), 'dragon runs save no records or badges');
check((await page.textContent('#dropNote')).includes('just for fun'), 'the drop screen says it was just for fun');
// the Academy never uses the dragon
await ev(() => window.__trenches.startLevel(-1)); await skipStory(); await until(() => window.__trenches.state === 'play');
check(await ev(() => !window.__trenches.world.dragon), 'the Academy always teaches on foot');
await finish();
