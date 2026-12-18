// Radiance-cascade lighting (DESIGN.md piece 4): every year lit on the real GPU and under budget, a screenshot per year,
// THE MARKET lit, the Settings choice persists, Auto stays off on software rendering, the slow-frame guard turns it off,
// and Off is the classic Canvas 2D lighting. Needs a real GPU for the "on" part (headless Chrome with D3D11 / ANGLE);
// if the machine only offers software WebGL, those checks are reported as skipped.
import { start } from './lib.mjs';
const clip = { x: 252, y: 177, width: 776, height: 448 };

// ---- 1. on the real GPU ----
{
  const { page, ev, wait, until, check, finish, skipStory } = await start({ save: { unlocked: 7, best: {}, tutorialDone: true, light: 'on' }, gpu: true });
  const info = await ev(() => window.__trenches.lighting());
  check(info.ok, `WebGL2 lighting initialises (${info.renderer})`);
  if (info.software) console.log('SKIP  this machine has no hardware WebGL: per-year GPU checks skipped');
  else {
    const years = [];
    for (let i = 0; i < 6; i++) {
      await ev((i) => window.__trenches.startLevel(i), i); await skipStory(); await until(() => window.__trenches.state === 'play');
      await ev(() => { const w = window.__trenches.world; w.p.hurt = 1e9; w.freeze = 0; });
      await page.keyboard.down('ArrowRight');
      await ev(() => { window.__trenches.prof.avg = 0; window.__trenches.prof.max = 0; });
      for (let k = 0; k < 5; k++) { await page.keyboard.press('Space'); await wait(400); }
      await page.keyboard.up('ArrowRight');
      const r = await ev(() => ({ on: window.__trenches.lighting().on && window.__trenches.world.giOn, avg: window.__trenches.prof.avg, year: window.__trenches.world.L.year }));
      years.push(r);
      await page.screenshot({ path: `tests/shots/95-light-${i + 1}.png`, clip });
      check(r.on && r.avg < 4, `${r.year}: lit, ${r.avg.toFixed(2)} ms/frame avg (budget 4)`);
    }
    // THE MARKET with its candles as lights
    await ev(() => window.__trenches.startLevel(4)); await skipStory(); await until(() => window.__trenches.state === 'play');
    await ev(() => { const w = window.__trenches.world; w.p.hurt = 1e9; w.freeze = 0; w.p.x = w._mtrig + 3 * 16; w.p.y = 12 * 16 - 15; });
    await until(() => window.__trenches.world.mboss.active, 3000); await wait(3600);
    check(await ev(() => window.__trenches.world.mboss.candles.some((c) => c.h > 2) && window.__trenches.world.giOn), 'THE MARKET is lit by its green candles');
    await page.screenshot({ path: 'tests/shots/96-light-market.png', clip });
  }
  // the guard: frames over 20 ms for 2 s switch it off once, with a toast
  await ev(() => window.__trenches.startLevel(0)); await skipStory(); await until(() => window.__trenches.state === 'play');
  await ev(() => { window.__trenches.save.light = 'auto'; for (let i = 0; i < 80; i++) window.__trenches.giGuard(0.05); });
  check(await ev(() => !window.__trenches.lighting().on && window.__trenches.save.lightSlow === true), 'slow frames switch Auto lighting off, and Auto remembers');
  check(/Lighting off to keep things smooth/.test(await page.textContent('#toasts')), 'with one toast: "Lighting off to keep things smooth"');
  check(await ev(() => window.__trenches.world.giOn === false), 'the classic Canvas 2D lighting takes over');
  // the Settings choice persists
  await page.keyboard.press('Escape'); await wait(200); await page.click('#btnQuit'); await until(() => window.__trenches.state === 'title', 3000);
  await page.click('[data-open="settings"]'); await wait(200);
  check(/ran slow|software graphics/.test(await page.textContent('#lightInfo')), 'Settings explains why Auto is off');
  await page.selectOption('#setLight', 'off'); await wait(100);
  await page.reload(); await page.waitForSelector('#title.on'); await wait(300);
  check(await ev(() => window.__trenches.save.light === 'off' && document.getElementById('setLight').value === 'off' && !window.__trenches.lighting().on), 'Lighting: Off is saved and kept after a reload');
  await page.click('[data-open="settings"]'); await wait(100); await page.selectOption('#setLight', 'auto'); await wait(100);
  check(await ev(() => window.__trenches.save.light === 'auto' && window.__trenches.save.lightSlow === false), 'choosing Auto again gives the device another try');
  await finish({ keep: true });
}

// ---- 2. Auto on software rendering (SwiftShader) stays off ----
{
  const { ev, check, finish, skipStory, until } = await start({ save: { unlocked: 7, best: {}, tutorialDone: true }, swiftshader: true });
  await ev(() => window.__trenches.startLevel(5)); await skipStory(); await until(() => window.__trenches.state === 'play');
  const s = await ev(() => window.__trenches.lighting());
  check(s.mode === 'auto' && s.software && !s.on, `Auto stays off on software graphics (${s.status})`);
  check(await ev(() => window.__trenches.world.giOn === false), 'and the game keeps its Canvas 2D lighting');
  await finish();
}
