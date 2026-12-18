// Every chapter: story → play → drop screen; the Spaces boss; the ending; save/unlock.
import { start } from './lib.mjs';
const T = await start({ save: { unlocked: 1, best: {}, tutorialDone: true } }); // first-play → Academy is covered by academy.mjs
const { page, ev, wait, until, check, finish, skipStory, shot } = T;
await shot('00-title');
await page.click('#btnPlay');
check(await until(() => window.__trenches.state === 'story'), 'Play opens the 2021 story card');
await shot('01-story');
await skipStory();
check(await until(() => window.__trenches.state === 'play'), 'story leads into play');
// real input: run and jump
const x0 = await ev(() => window.__trenches.world.p.x);
await page.keyboard.down('ArrowRight'); await wait(700); await page.keyboard.press('Space'); await wait(500); await page.keyboard.up('ArrowRight');
check((await ev(() => window.__trenches.world.p.x)) > x0 + 40, 'arrow keys move WiseOne');
await wait(300); await shot('02-play-2021');

const tp = (tx, ty) => ev(([x, y]) => { const w = window.__trenches.world; w.p.x = x * 16 + 3; w.p.y = y * 16 + 1; w.p.vx = 0; w.p.vy = 0; w.cam.x = Math.max(0, w.p.x - 200); }, [tx, ty]);
const finishLevel = async () => {
  // 2025's stall appears only after THE MARKET (fought in full in market.mjs); here it counts as beaten
  await ev(() => { const w = window.__trenches.world; const d = w.ents.find((e) => e.t === 'stall'); if (w.mboss) { w.mboss.beaten = true; d.hidden = false; } w.p.x = d.x + 10; w.p.y = d.y; w.p.vy = 0; });
  return until(() => window.__trenches.state === 'drop', 5000);
};
// the drop screen opens arcade initials on a new high score; NEXT ignores clicks until they are confirmed
const clickNext = async () => {
  await until(() => !window.__trenches.tallyPending, 6000);          // let the count-up finish: the initials then open and move NEXT down
  await wait(100);
  await ev(() => { if (window.__trenches.initialsOn) window.__trenches.confirmInitials(); }); await wait(150); await page.click('#btnNext');
};
const shots = { 1: [15, 12], 2: [20, 12], 3: [40, 11], 4: [70, 12], 5: [36, 12], 6: [36, 12] };
for (let i = 0; i < 6; i++) {
  if (i > 0) {
    await clickNext();
    check(await until(() => window.__trenches.state === 'story'), `chapter ${i + 1} story card`);
    await skipStory();
    await until(() => window.__trenches.state === 'play');
  }
  const L = await ev(() => { const w = window.__trenches.world; return { id: w.L.id, year: w.L.year, boss: !!w.L.boss, escort: !!w.L.escort }; });
  await tp(...shots[L.id]); await wait(900);
  await shot(`10-level${L.id}`);
  if (L.boss) {
    await tp(await ev(() => Math.floor(window.__trenches.world.boss.trig / 16)) + 3, 12); await wait(600);
    check(await until(() => window.__trenches.world.boss.active, 5000), 'entering the arena starts THE SPACE');
    await wait(1200); await shot('11-boss');
    for (let k = 0; k < 3; k++) {
      await until(() => !!window.__trenches.world.boss.mic, 3000);
      await ev(() => { const w = window.__trenches.world, m = w.boss.mic; w.p.hurt = 2; w.p.x = m.x - 1; w.p.y = m.y - 22; w.p.vy = 120; });
      await wait(400);
    }
    check(await until(() => window.__trenches.world.boss.beaten, 4000), 'three mics defeat THE SPACE');
    await ev(() => window.__trenches.world.fall()); await until(() => window.__trenches.world.p.dead <= 0, 4000); await wait(200);
    check(await ev(() => { const w = window.__trenches.world; return w.p.x > w.boss.trig - 2 * 16; }), 'a fall in THE SPACE respawns you inside the arena');
  }
  if (L.escort) {
    // the finale: clear the path for 2021 you, then catch up with him at the stall
    await ev(() => { window.__trenches.world.p.hurt = 1e9; });
    await tp(await ev(() => Math.floor(window.__trenches.world.escort.trig / 16)) + 2, 12); await until(() => !!window.__trenches.world.kid, 3000);
    await ev(() => { const w = window.__trenches.world; for (const e of w.ents) if (['egg', 'tg', 'dm', 'fake'].includes(e.t) && e.x > w.escort.trig) { e.dead = true; e.alive = false; } w.kid.x = w.escort.trig + 42 * 16; });
    await until(() => window.__trenches.world.kid.st === 'wait', 8000);
    await ev(() => { const w = window.__trenches.world; w.p.x = w.kid.x - 30; });
    check(await until(() => window.__trenches.world.escort.done, 20000), 'the finale with 2021 you plays out');
  }
  check(await finishLevel(), `${L.year} reaches the drop screen`);
  if (L.id === 1 || L.id === 3) await shot(`12-drop${L.id}`);
}
await clickNext();
check(await until(() => window.__trenches.state === 'ending'), 'finishing 2026 shows the ending');
await wait(5500); await shot('20-ending');
const saved = await ev(() => JSON.parse(localStorage.getItem('trenches-save')));
check(saved.unlocked === 7 && Object.keys(saved.best).length === 6, 'all chapters saved as cleared');
await page.click('#btnEndBack'); await wait(400); await page.click('#btnChapters'); await wait(300);
check((await ev(() => document.querySelectorAll('.chap:not(.locked):not(.academy):not(.daily):not(.secret)').length)) === 6 && await page.isVisible('#bearRow'), 'chapter select unlocks all six and offers Bear Market mode');
await shot('21-chapters');
await finish();
