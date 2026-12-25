// Phone layouts (iPhone 13 portrait + landscape): the handheld's controls never cover the screen or each other, touch input works, menus fit.
import { preview } from 'vite';
import { chromium, devices } from 'playwright';
const server = await preview({ preview: { port: 0 }, logLevel: 'silent' });
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: process.env.SWIFTSHADER ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [] });
let failed = 0;
const check = (ok, label) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`); if (!ok) failed++; };
for (const [name, dev] of [['portrait', devices['iPhone 13']], ['landscape', devices['iPhone 13 landscape']]]) {
  const ctx = await browser.newContext({ ...dev });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url); await page.waitForSelector('#title.on');
  const fits = await page.evaluate(() => [...document.querySelectorAll('#title button')].every((b) => { const r = b.getBoundingClientRect(); return r.bottom <= innerHeight && r.right <= innerWidth && r.left >= 0; }));
  check(fits, `${name}: title buttons fit on screen`);
  await page.tap('#btnChapters'); await page.waitForTimeout(200);
  const grid = await page.evaluate(() => { const r = document.getElementById('chapterGrid').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; });
  check(grid, `${name}: chapter grid fits the width`);
  await page.evaluate(() => window.__trenches.startLevel(0));
  for (let i = 0; i < 4; i++) { await page.evaluate(() => window.__trenches.state === 'story' && window.__trenches.advanceStory()); await page.waitForTimeout(80); }
  await page.waitForTimeout(1300); // the year title card holds the world still for ~1 s
  const lay = await page.evaluate(() => {
    const scr = document.getElementById('bezel').getBoundingClientRect();
    const boxes = [...document.querySelectorAll('#dpad, #btnA, #btnB, #btnR, #selectBtn, #pauseBtn')].map((e) => ({ id: e.id, r: e.getBoundingClientRect() }));
    const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    const overScreen = boxes.filter((b) => hit(b.r, scr)).map((b) => b.id);
    const clash = []; for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (hit(boxes[i].r, boxes[j].r)) clash.push(boxes[i].id + '/' + boxes[j].id);
    const outside = boxes.filter((b) => b.r.left < 0 || b.r.top < 0 || b.r.right > innerWidth || b.r.bottom > innerHeight).map((b) => b.id);
    const shown = getComputedStyle(document.getElementById('touch')).display !== 'none' && getComputedStyle(document.getElementById('shell')).display !== 'none';
    return { overScreen, clash, outside, shown, viewW: window.__trenches.world.vw };
  });
  check(lay.shown, `${name}: handheld shell + touch controls shown`);
  await page.evaluate(() => document.getElementById('pauseBtn').click()); await page.waitForTimeout(150);
  check(await page.evaluate(() => { const m = document.getElementById('pause').getBoundingClientRect(), b = document.getElementById('body').getBoundingClientRect(); return m.width > 200 && m.left >= b.left - 1 && m.right <= b.right + 1 && m.top >= b.top - 1 && m.bottom <= b.bottom + 1; }), `${name}: the pause menu sits inside the handheld`);
  await page.evaluate(() => document.getElementById('pauseBtn').click()); await page.waitForTimeout(150);
  check(!lay.overScreen.length, `${name}: no control covers the screen window ${lay.overScreen.join(',')}`);
  check(!lay.clash.length, `${name}: controls don't overlap each other ${lay.clash.join(',')}`);
  check(!lay.outside.length, `${name}: controls stay on screen ${lay.outside.join(',')}`);
  check(lay.viewW >= 240, `${name}: level view is ${lay.viewW} px wide (≥ 240)`);
  const x0 = await page.evaluate(() => window.__trenches.world.p.x);
  const r = await page.locator('[data-touch=right]').boundingBox();
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down(); await page.waitForTimeout(500); await page.mouse.up();
  check((await page.evaluate(() => window.__trenches.world.p.x)) > x0 + 20, `${name}: holding ▶ moves WiseOne`);
  check(await page.evaluate(() => window.__trenches.world.ents.some((e) => e.t === 'sign' && e.text.includes('▲ to jump'))), `${name}: signs name the on-screen buttons`);
  await page.screenshot({ path: `tests/shots/mobile-${name}.png` });
  // Academy coach panel uses touch wording and stays inside the level view
  await page.evaluate(() => window.__trenches.startLevel(-1));
  for (let i = 0; i < 4; i++) { await page.evaluate(() => window.__trenches.state === 'story' && window.__trenches.advanceStory()); await page.waitForTimeout(80); }
  await page.waitForTimeout(400);
  check(await page.evaluate(() => window.__trenches.world.ui.touch && window.__trenches.TUTORIAL.lessons.every((l) => l.touch && !/Shift|Space|\bR\b/.test(l.touch))), `${name}: Academy lessons use touch-button wording`);
  await page.screenshot({ path: `tests/shots/mobile-${name}-academy.png` });
  // the goals card and the pause list fit; the caption strip stays inside the game view, over the ground
  await page.evaluate(() => window.__trenches.startLevel(5));
  for (let i = 0; i < 3; i++) { await page.evaluate(() => window.__trenches.advanceStory()); await page.waitForTimeout(60); }
  const fit = (id, sel) => page.evaluate(([id, sel]) => { const s = document.getElementById(id), r = s.getBoundingClientRect(); return s.scrollHeight - s.clientHeight <= 8 && [...s.querySelectorAll(sel)].every((e) => { const q = e.getBoundingClientRect(); return q.width > 0 && q.top >= r.top - 1 && q.bottom <= r.bottom + 1 && q.left >= r.left - 1 && q.right <= r.right + 1; }); }, [id, sel]);
  check(await fit("story", "#storyGoals .g, .hint"), `${name}: the goals card fits`);
  await page.screenshot({ path: `tests/shots/mobile-${name}-goals.png` });
  await page.evaluate(() => window.__trenches.advanceStory()); await page.waitForTimeout(2600);
  await page.evaluate(() => { const w = window.__trenches.world; w.talk.clear(); w.p.x = 30 * 16; w.speak({ who: "npc", name: "Lecturer", text: "Lesson one: if they ask you to pay to unlock, it is a scam." }); });
  await page.waitForTimeout(400);
  const cap = await page.evaluate(() => { const w = window.__trenches.world, c = w.talk.cur; return { lines: c.cap ? c.cap.lines.length : 0, wide: c.cap && c.cap.bw <= w.view.w, h: w.capH / (w.view.w / w.vw) }; });
  check(cap.lines > 0 && cap.lines <= 2 && cap.wide && cap.h < 48, `${name}: the caption is at most two lines, inside the view and no taller than the ground (${cap.lines} lines, ${Math.round(cap.h)} px)`);
  await page.screenshot({ path: `tests/shots/mobile-${name}-caption.png` });
  await page.evaluate(() => document.getElementById("pauseBtn").click()); await page.waitForTimeout(150);
  check(await fit("pause", "#pauseGoals .g, .col button"), `${name}: the pause menu with its goals fits`);
  await page.screenshot({ path: `tests/shots/mobile-${name}-pause.png` });
  await page.evaluate(() => document.getElementById("pauseBtn").click());
  // OpenGame's menu button (56 x 56, top right) covers no button or LCD cell
  const corner = () => page.evaluate(() => [...document.querySelectorAll('button, #dpad, #hudVibes, #hudSats, #hudScore, #hudTime, #hudExtra')].filter((b) => { const r = b.getBoundingClientRect(); return r.width && r.height && getComputedStyle(b).visibility !== 'hidden' && r.right > innerWidth - 56 && r.left < innerWidth && r.top < 56 && r.bottom > 0; }).map((b) => b.id || b.textContent.trim().slice(0, 20)));
  for (const s of ['title', 'chapters', 'wallet', 'modes', 'play']) { await page.evaluate((s) => { const t = window.__trenches; if (s === 'play') t.startLevel(1, { skipStory: true }); else t[s](); }, s); await page.waitForTimeout(200); const c = await corner(); check(!c.length, `${name}: ${s} leaves OpenGame's menu corner clear ${c.join(', ')}`); }
  // OpenGame's menu opens: play and THE COURT stop, and go on when it closes; a pause the player chose stays
  const st = (f) => page.evaluate(f), hostPause = (p) => page.evaluate((p) => window.__trenches.hostPause(p), p);
  await hostPause(true); check(await st(() => window.__trenches.state) === 'pause', `${name}: OpenGame's menu pauses the year`);
  await hostPause(false); check(await st(() => window.__trenches.state) === 'play', `${name}: closing it resumes`);
  await page.evaluate(() => document.getElementById('pauseBtn').click()); await hostPause(true); await hostPause(false);
  check(await st(() => window.__trenches.state) === 'pause', `${name}: a pause you chose stays after OpenGame's menu`);
  await page.evaluate(() => { document.getElementById('pauseBtn').click(); window.__trenches.enterCourt(window.__trenches.world); }); await page.waitForTimeout(300);
  await page.evaluate(() => { const c = window.__trenches.court, u = c.update; window.__ticks = 0; c.update = function (...a) { window.__ticks++; return u.apply(this, a); }; });
  await hostPause(true); await st(() => { window.__ticks = 0; }); await page.waitForTimeout(400); const stopped = await st(() => window.__ticks); await hostPause(false); await page.waitForTimeout(400);
  check(stopped === 0 && await st(() => window.__ticks) > 0, `${name}: THE COURT stops behind OpenGame's menu and goes on after`);
  // Wallet fits
  await page.evaluate(() => window.__trenches.wallet()); await page.waitForTimeout(200);
  check(await page.evaluate(() => { const r = document.getElementById('walletGrid').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1; }), `${name}: Wallet grid fits the width`);
  await page.screenshot({ path: `tests/shots/mobile-${name}-wallet.png` });
  check(errors.length === 0, `${name}: no page errors`);
  await ctx.close();
}
{ const { default: fs } = await import('node:fs'); const m = JSON.parse(fs.readFileSync('opengame.json', 'utf8')); check(m.controls.includes('touch') && m.controls.includes('keyboard') && m.requires?.orientation === 'any', 'opengame.json lists touch (phones only open the game with it) and any orientation'); }
{ // an iPhone reports 'interrupted' after a call or a lock: the next touch brings the sound back
  const ctx = await browser.newContext(), page = await ctx.newPage();
  await page.addInitScript(() => { window.__resumes = 0; const A = window.AudioContext; window.AudioContext = class extends A { get state() { return window.__st || super.state; } resume() { window.__resumes++; return super.resume(); } }; });
  await page.goto(url); await page.waitForSelector('#title.on'); await page.mouse.click(5, 5); await page.waitForTimeout(200);
  const n = await page.evaluate(() => { window.__st = 'interrupted'; return window.__resumes; }); await page.mouse.click(5, 5);
  check(await page.evaluate(() => window.__resumes) > n, 'sound resumes on a touch after an interruption'); await ctx.close();
}
await browser.close(); await server.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
