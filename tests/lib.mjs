// Shared harness: serves dist/ with vite preview and drives the game in Chromium.
// Debug handle: window.__trenches { world, state, startLevel, LEVELS, save, advanceStory }.
import { preview } from 'vite';
import { chromium } from 'playwright';
// failures count across every start() block in a file (lighting.mjs runs two), so the summary and exit code never hide one
let totalFailed = 0;
export async function start({ save = null, width = 1280, height = 720, setup = null, swiftshader = false, attract = false, gpu = false } = {}) {
  const server = await preview({ preview: { port: 0, open: false }, logLevel: 'silent' });
  const url = server.resolvedUrls.local[0];
  // keep the game loop running at full rate in headless Chrome (no background or occlusion throttling)
  const noThrottle = ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-features=CalculateNativeWinOcclusion'];
  // real GPU by default (SwiftShader software rendering stalls the game loop on slower CPUs); SWIFTSHADER=1 forces software
  // perf.mjs asks for SwiftShader: its 4 ms budget is CPU time measured under software rendering (stable across machines)
  // gpu: ask headless Chrome for the real graphics card (D3D11 on Windows) so WebGL lighting can be measured; else WebGL is software
  const realGpu = ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : ['--use-angle=default'])];
  const args = [...noThrottle, ...((process.env.SWIFTSHADER || swiftshader) && !process.env.HEADLESS_GPU ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : gpu ? realGpu : [])];
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: !process.env.HEADED, args });
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errors.push(m.text()); });
  if (!attract) await page.addInitScript(() => { window.__noAttract = true; });   // only judge.mjs tests the attract mode
  // seed the save on the first load only, so a test can reload and see what the game kept
  if (save) await page.addInitScript((s) => { if (!sessionStorage.getItem('__seeded')) { localStorage.setItem('trenches-save', JSON.stringify(s)); sessionStorage.setItem('__seeded', '1'); } }, save);
  if (setup) await setup(page);
  await page.goto(url);
  await page.waitForSelector('#title.on', { timeout: 30000 });
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const wait = (ms) => page.waitForTimeout(ms);
  const until = async (pred, ms = 8000, arg) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(pred, arg)) return true; await wait(100); } return false; };
  const check = (ok, label) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`); if (!ok) totalFailed++; };
  // finish({ keep: true }) closes this browser but lets the file go on (a second start() block); failures still count
  const finish = async ({ keep = false } = {}) => {
    check(errors.length === 0, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
    await browser.close(); await server.close();
    if (totalFailed) process.exitCode = 1;
    if (keep) return;
    console.log(totalFailed ? `\n${totalFailed} check(s) failed` : '\nall checks passed');
    process.exit(process.exitCode || 0);
  };
  const skipStory = async () => { for (let i = 0; i < 10 && (await ev(() => window.__trenches.state)) === 'story'; i++) { await wait(300); await page.keyboard.press('Space'); } };
  return { page, ev, wait, until, check, finish, skipStory, shot: (n) => page.screenshot({ path: `tests/shots/${n}.png` }) };
}
