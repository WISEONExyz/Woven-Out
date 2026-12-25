// Startup on a slow phone. OpenGame says "Woven Out is not answering" when the page's load event takes over 20 s, so the
// page must finish loading before the game's code arrives, and the drawing prep must run in short steps.
import { preview } from 'vite';
import { chromium, devices } from 'playwright';
const server = await preview({ preview: { port: 0, open: false }, logLevel: 'silent' }), url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
let failed = 0; const check = (ok, label) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`); if (!ok) failed++; };
const ctx = await browser.newContext({ ...devices['iPhone 13'] }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.addInitScript(() => { window.__long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push(Math.round(e.duration)); }).observe({ entryTypes: ['longtask'] }); });
let held = 0;
await page.route(/assets\/.*\.js$/, async (r) => { const res = await r.fetch(), body = await res.body(); if (body.length > 100000) { held++; await new Promise((f) => setTimeout(f, 4000)); } await r.fulfill({ response: res, body }); });
await page.goto(url, { waitUntil: 'commit' });
await page.waitForSelector('#title.on', { timeout: 60000 }); await page.waitForTimeout(500);
const t = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { load: Math.round(n.loadEventEnd), long: window.__long }; });
check(held === 1, `the game's code was held back 4 s (${held} file)`);
check(t.load > 0 && t.load < 3500, `the page finishes loading without waiting for it (${t.load} ms)`);
const sum = t.long.reduce((a, b) => a + b, 0), max = Math.max(0, ...t.long);
check(max < sum * 0.6, `no single step holds the page for most of the startup (longest ${max} of ${sum} ms)`);
check(!errors.length, `no page errors ${errors[0] || ''}`);
await browser.close(); await server.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed'); process.exit(failed ? 1 : 0);
