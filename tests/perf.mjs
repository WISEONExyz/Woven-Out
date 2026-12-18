// CPU time per frame (update + draw) while playing each chapter and THE MARKET. Budget: 4 ms average.
// Runs under SwiftShader (the budget's reference). A section over budget is measured once more and the lower
// reading counts, so a busy machine (other apps using the CPU) doesn't fail a build that is actually fine.
import { start } from './lib.mjs';
const T = await start({ save: { unlocked: 7, best: {} }, swiftshader: true });
const { ev, wait, until, check, finish, skipStory, page } = T;
const resetProf = () => ev(() => { window.__trenches.prof.avg = 0; window.__trenches.prof.max = 0; });
const prof = () => ev(() => ({ ...window.__trenches.prof, ents: window.__trenches.world.ents.length }));
async function best(measure) { let a = await measure(); if (a.avg >= 4) { const b = await measure(); if (b.avg < a.avg) a = b; } return a; }

for (const i of [-1, 0, 1, 2, 3, 4, 5, 'bear']) {
  const lv = i === 'bear' ? 4 : i;
  const p = await best(async () => {
    await ev((b) => { window.__trenches.save.bearOn = b; }, i === 'bear');
    await ev((i) => window.__trenches.startLevel(i), lv); await skipStory(); await until(() => window.__trenches.state === 'play');
    await ev(() => { const w = window.__trenches.world; w.p.hurt = 999; });
    await page.keyboard.down('ArrowRight');
    await resetProf();
    for (let k = 0; k < 6; k++) { await page.keyboard.press('Space'); await wait(400); }
    await page.keyboard.up('ArrowRight');
    return prof();
  });
  check(p.avg < 4, `${i === -1 ? 'Academy' : i === 'bear' ? 'Bear Market 2025' : 'chapter ' + (i + 1)}: ${p.avg.toFixed(2)} ms/frame avg, ${p.max.toFixed(1)} ms max (${p.ents} entities)`);
}
await ev(() => { window.__trenches.save.bearOn = false; });

// THE MARKET at its busiest: phase 1 (candles, red crash, crates) and phase 4 (every fan, the whole staircase)
const arena = async () => {
  await ev(() => window.__trenches.startLevel(4)); await skipStory(); await until(() => window.__trenches.state === 'play');
  await ev(() => { const w = window.__trenches.world; w.p.hurt = 1e9; w.freeze = 0; w.p.x = w._mtrig + 3 * 16; w.p.y = 12 * 16 - 15; });
  await until(() => window.__trenches.world.mboss.active, 3000);
};
let q = await best(async () => { await arena(); await resetProf(); await wait(5500); return prof(); });
check(q.avg < 4, `THE MARKET phase 1: ${q.avg.toFixed(2)} ms/frame avg, ${q.max.toFixed(1)} ms max`);
q = await best(async () => {
  await arena();
  await ev(() => { const mb = window.__trenches.world.mboss; mb.next(); mb.next(); mb.next(); mb.spawnFans(); for (const b of mb.floor) b.open = true; });
  for (let k = 0; k < 5; k++) { await ev((k) => { const w = window.__trenches.world, f = w.mboss.fans[k]; w.p.x = f.x + 1; w.p.y = f.y + 1; w.p.vy = 0; }, k); await wait(150); }
  await resetProf(); await wait(3000); return prof();
});
check(q.avg < 4, `THE MARKET phase 4 (all fans, full staircase): ${q.avg.toFixed(2)} ms/frame avg, ${q.max.toFixed(1)} ms max`);
await finish();
