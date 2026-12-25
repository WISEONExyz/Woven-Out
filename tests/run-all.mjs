// npm test: build, then every test file in order, each as its own Node process (no shell chain, so it behaves the same
// on Windows, macOS and Linux, in a terminal or in the background). Prints one line per file and a summary;
// exits 1 if anything failed. `node tests/run-all.mjs flow market` runs only the named files (the build always runs).
import { spawnSync } from 'node:child_process';
import { appendFileSync, writeFileSync } from 'node:fs';

const ALL = [['reach'], ['reach', '--nodash'], ['import'], ['submission'], ['queue'], ['spacing'], ['talk'], ['flow'], ['mechanics'], ['academy'], ['finale'], ['dragon'], ['media'], ['kente'],
  ['court'], ['edge'], ['startup'], ['mobile'], ['sega'], ['judge'], ['scamdoor'], ['loud'], ['market'], ['modes'], ['scenery'], ['scenes'], ['years'], ['lighting'], ['perf']];
const only = process.argv.slice(2);
const steps = only.length ? ALL.filter(([f]) => only.includes(f)) : ALL;
const LOG = 'tests/shots/last-run.log';
try { writeFileSync(LOG, ''); } catch { }
const log = (s) => { console.log(s); try { appendFileSync(LOG, s + '\n'); } catch { } };

const run = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 << 20, shell: false, env: process.env });
const t0 = Date.now();
const b = run(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--logLevel', 'error']);
if (b.status !== 0) { log('FAIL  build\n' + b.stdout + b.stderr); process.exit(1); }
log('PASS  build');

const failed = [];
for (const [file, ...args] of steps) {
  const s = Date.now(), r = run(process.execPath, [`tests/${file}.mjs`, ...args]);
  const out = (r.stdout || '') + (r.stderr || '');
  const fails = out.split('\n').filter((l) => l.startsWith('FAIL'));
  const ok = r.status === 0;
  log(`${ok ? 'PASS' : 'FAIL'}  ${[file, ...args].join(' ')}  (${((Date.now() - s) / 1000).toFixed(0)} s)${ok ? '' : `: ${fails.length ? fails.join(' · ') : out.trim().split('\n').slice(-3).join(' ')}`}`);
  try { appendFileSync(LOG, out + '\n'); } catch { }
  if (!ok) failed.push(file);
}
log(`\n${failed.length ? `${failed.length} file(s) failed: ${failed.join(', ')}` : 'all test files passed'}  (${((Date.now() - t0) / 60000).toFixed(1)} min; full output in ${LOG})`);
process.exit(failed.length ? 1 : 0);
