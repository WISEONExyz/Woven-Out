// Node: signs and characters keep their distance, so one line can be read before the next one starts (docs/superpowers/specs/2026-12-24-…).
// 10 tiles between neighbours; where the ground leaves no room, 8, listed here with the reason.
import { LEVELS, STORY_SIGNS } from '../src/levels.js';
const MIN = 10, FLOOR = 8;
const TIGHT = {   // `${year}:${first text}` → why this one and the next may be closer than 10
  '2023:On Spaces: "HI I AM WISEONE, I AM A TECH ENTHUSIAST"': 'three texts before the first rugs at tile 21',
  '2023:Spaces host': 'the rug sign has to stand before the rugs at tile 21',
  '2026:2026: verify everything. Fake gifts look real': 'three signs before rewinds end at tile 24',
  '2026:Streamer': 'the ground starts at tile 180 and the chase at 189',
};
let failed = 0; const check = (ok, l) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${l}`); if (!ok) failed++; };
const used = new Set(), texts = new Set();
for (const L of LEVELS) {
  const all = []; let s = 0, n = 0;
  for (let x = 0; x < L.rows[0].length; x++) for (const r of L.rows) { if (r[x] === '!') { all.push([x, L.signs[s]]); texts.add(L.signs[s++]); } if (r[x] === 'N') all.push([x, L.npcs[n++].name]); }
  const bad = [];
  all.forEach(([x, t], i) => {
    const nx = all[i + 1]; if (!nx || nx[0] - x >= MIN) return;
    const key = `${L.year}:${t}`; used.add(key);
    if (!TIGHT[key] || nx[0] - x < FLOOR) bad.push(`${x} "${t.slice(0, 30)}" → ${nx[0]}`);
  });
  check(!bad.length, `${L.year} ${L.title}: signs and characters are ${MIN}+ tiles apart${bad.length ? ' (' + bad.join('; ') + ')' : ''}`);
  check(s === L.signs.length && n === L.npcs.length, `${L.year} ${L.title}: every sign and character has its text`);
}
check(Object.keys(TIGHT).every((k) => used.has(k)), 'every listed exception is still needed');
check([...STORY_SIGNS].every((t) => texts.has(t)), 'every story sign named in STORY_SIGNS is in a year');
const u = LEVELS[5], signs = []; for (let x = 0; x < u.unlearnAt / 16; x++) for (const r of u.rows) if (r[x] === '!') signs.push(x);
check(signs.length === 3, `2026: its three opening signs stand before rewinds end (${signs.join(', ')})`);
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed'); process.exit(failed ? 1 : 0);
