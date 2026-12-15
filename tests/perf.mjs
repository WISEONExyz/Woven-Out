// CPU time per frame (update + draw) while playing each chapter. Budget: 4 ms average.
import { start } from './lib.mjs';
const T = await start({ save: { unlocked: 7, best: {} } });
const { ev, wait, until, check, finish, skipStory, page } = T;
for (const i of [-1, 0, 1, 2, 3, 4, 5, 'bear']) {
  if (i === 'bear') { await ev(() => { window.__trenches.save.bearOn = true; }); }
  const lv = i === 'bear' ? 4 : i;
  await ev((i) => window.__trenches.startLevel(i), lv); await skipStory(); await until(() => window.__trenches.state === 'play');
  await ev(() => { const w = window.__trenches.world; w.p.hurt = 999; });
  await page.keyboard.down('ArrowRight');
  await ev(() => { window.__trenches.prof.avg = 0; window.__trenches.prof.max = 0; });
  for (let k = 0; k < 6; k++) { await page.keyboard.press('Space'); await wait(400); }
  await page.keyboard.up('ArrowRight');
  const p = await ev(() => ({ ...window.__trenches.prof, ents: window.__trenches.world.ents.length, parts: window.__trenches.world.parts.length }));
  check(p.avg < 4, `${i === -1 ? 'Academy' : i === 'bear' ? 'Bear Market 2025' : 'chapter ' + (i + 1)}: ${p.avg.toFixed(2)} ms/frame avg, ${p.max.toFixed(1)} ms max (${p.ents} entities)`);
}
await finish();
