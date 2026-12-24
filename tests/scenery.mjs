// The painted worlds (src/scenery.js): every year has its own, they are painted once and reused, they paint quickly,
// the woven logo and the painted chapter cards show up, and the title's demo world never pops level toasts over the logo.
import { start } from './lib.mjs';
const T = await start({ save: { unlocked: 7, best: {} } });
const { ev, wait, until, check, finish, skipStory, shot } = T;
check(await ev(() => { const c = document.getElementById('logoArt'); return c && c.width > 100 && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 0); }), 'the woven logo is drawn on the title');
await wait(2500);
check(await ev(() => document.getElementById('toasts').children.length === 0), 'no level toasts over the title');
const seen = new Set();
for (const i of [0, 1, 2, 3, 4, 5, 100]) {
  await ev((i) => window.__trenches.startLevel(i), i); await skipStory(); await until(() => window.__trenches.state === 'play'); await wait(400);
  const r = await ev(() => { const s = window.__trenches.world.scene, l = s.layers[s.layers.length - 1].img, d = l.getContext('2d').getImageData(0, l.height - 80, 200, 30).data; let h = 0; for (let k = 0; k < d.length; k += 7) h = (h * 31 + d[k]) | 0; window.__s = s; return { h, n: s.layers.length }; });
  check(r.n >= 3 && !seen.has(r.h), `year ${i === 100 ? 2027 : i + 1}: its own painted world (${r.n} layers)`); seen.add(r.h);
}
await ev(() => window.__trenches.startLevel(100)); await skipStory(); await until(() => window.__trenches.state === 'play'); await wait(300);
check(await ev(() => window.__trenches.world.scene === window.__s), 'restarting a year reuses its painting');
await ev(() => window.__trenches.chapters());
check(await until(() => { const c = [...document.querySelectorAll('#chapterGrid .chap.pic')]; return c.length >= 7 && c.every((b) => b.style.getPropertyValue('--card').includes('data:image')); }, 8000), 'every chapter card gets its painting');
await shot('96-chapter-cards');
await finish();
