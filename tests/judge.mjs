// The judge path (DESIGN piece 1): a fresh save has every year and mode open, Play starts 2021 (not the Academy),
// first-timers get one Academy hint, and the idle title runs an attract mode that any press ends without clicking anything.
import { start } from './lib.mjs';
const { page, ev, wait, until, check, finish, shot } = await start({ attract: true });   // brand-new player, empty save

// everything open from the first boot
await page.keyboard.press('Escape'); await wait(300);                    // first key only boots the handheld
await page.click('#btnChapters'); await wait(300);
await ev(() => window.__trenches.modes()); await ev(() => window.__trenches.chapters());
const ch = await ev(() => ({ open: document.querySelectorAll('#chapterGrid .chap:not(.locked):not(.academy):not(.secret)').length, locked: document.querySelectorAll('#chapterGrid .chap.locked').length, daily: !!document.querySelector('#modeGrid .chap.daily'), bear: getComputedStyle(document.getElementById('bearRow')).display !== 'none' }));
check(ch.open === 6 && ch.locked === 0, `a fresh save opens all six years (${ch.open} open, ${ch.locked} locked)`);
check(ch.daily, 'the Daily Challenge is in Modes from the start');
check(ch.bear, 'Bear Market mode is offered from the start');
check(await ev(() => !document.querySelector('.chap.secret')), '2027 stays a secret you earn');
await shot('judge-chapters');
await ev(() => window.__trenches.title()); await wait(300);

// Play starts the story in 2021; the Academy has its own button
check((await page.textContent('#btnPlay')).includes('2021'), 'Play says it starts 2021');
check(await page.isVisible('#btnAcademy'), 'the title has an Academy button');
await page.click('#btnPlay');
await until(() => window.__trenches.state === 'story');
check(await ev(() => window.__trenches.world.L.id === 1 && !window.__trenches.world.L.tutorial), 'Play opens the 2021 story, not the Academy');
check(await ev(() => { const a = document.querySelector('#story .hint .abtn'); return !!a && a.textContent === 'A' && a.getBoundingClientRect().width > 10 && /continue/i.test(document.querySelector('#story .hint').textContent); }), 'the story card shows the A button and "continue", not a line of instructions');
for (let i = 0; i < 10 && (await ev(() => window.__trenches.state)) === 'story'; i++) { await page.keyboard.press('Space'); await wait(320); }
await until(() => window.__trenches.state === 'play');
check(await until(() => [...document.querySelectorAll('.toast')].some((t) => t.textContent.includes('Academy')), 4000), 'first-timers get one hint about the Academy');
check(await ev(() => window.__trenches.save.academyHint === true), 'the hint is remembered (shown once)');

// attract mode
await ev(() => window.__trenches.title()); await wait(200);
check(await ev(() => window.__trenches.attract === -1), 'no attract mode right after the title opens');
check(await until(() => window.__trenches.attract >= 0, 9000), 'idling on the title starts the attract mode');
await wait(800);                                                         // let the menu finish fading out
const a1 = await ev(() => ({ i: window.__trenches.attract, cap: document.getElementById('attractCap').textContent, cls: document.body.classList.contains('attract'), menu: getComputedStyle(document.querySelector('#title .col')).visibility }));
check(a1.cls && a1.cap.length > 20 && a1.menu === 'hidden', `attract shows a caption and hides the menu ("${a1.cap.slice(0, 40)}…")`);
await shot('judge-attract');
check(await until((i) => window.__trenches.attract !== i, 8000, a1.i), 'the attract mode moves on to another year');
check(await ev(() => /^(2021|2023|Feb 2024|2024|2025|2026) · /.test(document.getElementById('attractYr').textContent)), 'each scene names its year');
await page.keyboard.press('Enter');                                   // Play has focus: Enter must only wake the title
await wait(500);
const woke = await ev(() => ({ a: window.__trenches.attract, st: window.__trenches.state, cls: document.body.classList.contains('attract') }));
check(woke.a === -1 && !woke.cls && woke.st === 'title', `any press ends the attract mode and clicks nothing (state ${woke.st})`);
check(await page.isVisible('#btnPlay'), 'the menu is back');

// the Academy button still works
await page.click('#btnAcademy');
await until(() => window.__trenches.state === 'story');
check(await ev(() => window.__trenches.world.L.tutorial === true), 'the Academy button opens Trenches Academy');

// first paint: while the game's script is still loading, only the full-window loading screen shows (nothing piled in the top-left)
const ctx2 = await page.context().browser().newContext({ viewport: page.viewportSize() }), p2 = await ctx2.newPage();
let release; const gate = new Promise((r) => { release = r; });
await p2.route(/\.js(\?|$)/, async (route) => { await gate; await route.continue(); });
p2.goto(page.url()).catch(() => {});
await p2.waitForSelector('#loading', { state: 'attached' }); await p2.waitForTimeout(400);
const early = await p2.evaluate(() => {
  const r = document.getElementById('loading').getBoundingClientRect(), vis = (id) => getComputedStyle(document.getElementById(id)).visibility;
  return { full: r.left === 0 && r.top === 0 && r.width === innerWidth && r.height === innerHeight, shell: vis('shell'), canvas: vis('game'), title: vis('title') };
});
check(early.full, 'before the script runs, the loading screen fills the window');
check(early.shell === 'hidden' && early.canvas === 'hidden' && early.title === 'hidden', `before the layout, the handheld and canvas stay hidden (${early.shell}/${early.canvas}/${early.title})`);
release();
await p2.waitForSelector('#title.on', { timeout: 30000 });
const late = await p2.evaluate(() => ({ laid: document.body.classList.contains('laid'), shell: getComputedStyle(document.getElementById('shell')).visibility, loading: getComputedStyle(document.getElementById('loading')).display }));
check(late.laid && late.shell === 'visible' && late.loading === 'none', 'once laid out, the handheld shows and the loading screen goes');
await ctx2.close();

// the title menu fits the handheld on common desktop windows: every button visible, nothing to scroll
for (const [width, height] of [[1280, 800], [1366, 768], [1920, 1080]]) {
  const c = await page.context().browser().newContext({ viewport: { width, height } }), p = await c.newPage();
  await p.addInitScript(() => { window.__noAttract = true; });
  await p.goto(page.url()); await p.waitForSelector('#title.on'); await p.keyboard.press('Escape'); await p.waitForTimeout(3500);
  const f = await p.evaluate(() => { const t = document.getElementById('title'), r = t.getBoundingClientRect(); return { scroll: t.scrollHeight - t.clientHeight, cut: [...t.querySelectorAll('.col button')].filter((b) => { const q = b.getBoundingClientRect(); return q.top < r.top - 1 || q.bottom > r.bottom + 1; }).map((b) => b.textContent.trim()) }; });
  check(!f.cut.length && f.scroll <= 8, `at ${width}×${height} every title button fits (${f.cut.length ? 'cut: ' + f.cut.join(', ') : 'all in'}, scroll ${f.scroll} px)`);
  if (width === 1280) await p.screenshot({ path: 'tests/shots/f0-title.png' });
  await c.close();
}
await finish();
