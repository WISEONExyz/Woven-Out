// The 30-second jam clip (DESIGN.md piece 5): plays the real build with real key presses, records only the scenes
// (set-up happens off camera), and encodes them back to back. No logos, no audio (sites autoplay clips muted).
//   npm run build && node tools/clip.mjs [--out clip-out] [--fps 30]
// Scenes: the 2021 story card → possessing a scam DM over the 2023 canyon → a fall undone with Rewind, then the jump
// made → THE MARKET's candles, then the pulled rug rewound → THE COURT → the title. Writes clip-out/woven-out-clip.webm
// (VP9, 1280×720) and one still per scene. Uses Playwright's own ffmpeg (WebM only); for an MP4, convert it with any
// full ffmpeg:  ffmpeg -i clip-out/woven-out-clip.webm -c:v libx264 -pix_fmt yuv420p -movflags +faststart woven-out-clip.mp4
import { spawn } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readdirSync, rmSync, writeFileSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import { start } from '../tests/lib.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = arg('--out', 'clip-out'), FPS = +arg('--fps', 30);
mkdirSync(OUT, { recursive: true });

function findFfmpeg() {
  if (process.env.FFMPEG) return process.env.FFMPEG;
  const base = join(process.env.LOCALAPPDATA || join(process.env.HOME || '', '.cache'), 'ms-playwright');
  const dirs = existsSync(base) ? readdirSync(base).filter((d) => d.startsWith('ffmpeg')).sort().reverse() : [];
  for (const d of dirs) for (const f of ['ffmpeg-win64.exe', 'ffmpeg-linux', 'ffmpeg-mac']) if (existsSync(join(base, d, f))) return join(base, d, f);
  throw new Error('No ffmpeg found: run `npx playwright install ffmpeg` or set FFMPEG');
}

const T = await start({ gpu: true, save: { unlocked: 7, best: {}, tutorialDone: true, academyHint: true } });
const { page, ev, wait, until, check, finish } = T;   // check(): a scene that didn't happen fails the run, so a bad take never ships
const key = page.keyboard;

// ---- recorder: CDP screencast frames, kept only while a scene is rolling ----
const cdp = await page.context().newCDPSession(page);
const segs = []; let seg = null;
cdp.on('Page.screencastFrame', (f) => {
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  if (seg) seg.frames.push({ t: f.metadata.timestamp, data: f.data });
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 1280, maxHeight: 720 });
const roll = (name) => { seg = { name, t0: Date.now() / 1000, frames: [] }; };
const cut = () => { if (!seg) return; seg.t1 = Date.now() / 1000; segs.push(seg); console.log(`  ${seg.name}: ${(seg.t1 - seg.t0).toFixed(1)} s, ${seg.frames.length} frames`); seg = null; };

const T16 = 16;
const W = (fn, a) => ev(fn, a);
const go = async (i, story = false) => {
  await ev(([i, story]) => window.__trenches.startLevel(i, story ? {} : { skipStory: true }), [i, story]);
  await until((story) => window.__trenches.state === (story ? 'story' : 'play'), 6000, story);
};
const groundY = (col) => W((col) => { const w = window.__trenches.world; for (let r = 4; r < 17; r++) if (w.tileAt(col * 16 + 8, r * 16 + 1) === 1) return r * 16 - 15; return null; }, col);
const place = (x, y) => W(([x, y]) => { const w = window.__trenches.world, p = w.p; p.x = x; p.y = y; p.vx = p.vy = 0; p.hurt = 0; p.dead = 0; p.possess = null; p.canDash = true; p.vibes = w.maxVibes; w.recN = 0; w.cp = { x, y }; w.freeze = 0; }, [x, y]);
const settle = () => wait(900);   // let the camera catch up off camera
// waits in the page for the first frame where src (an expression of w, the world) is true; with code, presses that key on
// that very frame (a 100 ms poll from here is too coarse for a dash into a moving DM or a jump at a ledge)
const onFrame = (src, ms = 4000, code = null) => page.evaluate(([src, ms, code]) => new Promise((ok) => {
  const f = new Function('w', 'return (' + src + ')'), t0 = performance.now();
  const tick = () => {
    const w = window.__trenches.world;
    if (f(w)) { if (code) { dispatchEvent(new KeyboardEvent('keydown', { code, key: code })); setTimeout(() => dispatchEvent(new KeyboardEvent('keyup', { code, key: code })), 80); } ok(true); }
    else if (performance.now() - t0 > ms) ok(false); else requestAnimationFrame(tick);
  };
  tick();
}), [src, ms, code]);

// ---- 1. the hook: the 2021 story card ----
console.log('recording');
await go(0, true); await wait(700);
roll('story'); await wait(2600); cut();

// ---- 2. possess a scam DM and fly the 2023 canyon (pit 51-70) ----
await go(1); await wait(1600);
let y0 = await groundY(44); await place(44 * T16, y0);
await W(([x, y]) => { const w = window.__trenches.world, d = w.ents.find((e) => e.t === 'dm' && !e.dead); d.x = d.hx = x; d.y = d.hy = y; d.vx = d.vy = 0; }, [50 * T16, y0 - 6]);   // a DM stays near its home spot, so move that too
await settle();
roll('possess');
await key.down('ArrowRight');
await onFrame("(d => d && Math.abs(d.x - w.p.x) < 40 && Math.abs(d.y - w.p.y) < 22)(w.ents.find((e) => e.t === 'dm' && !e.dead))", 3000, 'ShiftLeft');
check(await until(() => window.__trenches.world.p.possess?.kind === 'dm', 1000), 'possess: dashed into the scam DM');
await key.down('ArrowUp'); await wait(380); await key.up('ArrowUp');
check(await until(() => window.__trenches.world.p.x > 72 * 16, 5500), 'possess: flew the canyon');
await key.press('ShiftLeft');                         // log out on the far side
await wait(700); await key.up('ArrowRight'); await wait(300);
cut();

// ---- 3. fall into the 2021 pit (104-109), Rewind undoes it, then make the jump ----
await go(0); await wait(1600);
y0 = await groundY(97); await place(97 * T16, y0); await W(() => { window.__trenches.world.coins = 24; }); await settle();   // rewinding costs coins
roll('rewind');
await key.down('ArrowRight');
await until(() => window.__trenches.world.p.x > 104 * 16, 3000);
await key.up('ArrowRight');
await until(() => { const w = window.__trenches.world; return w.p.dead > 0 || w.p.y > 15 * 16; }, 3000);
await wait(250);
const undone = onFrame('w.reverting && w.p.dead <= 0', 3000);
await key.down('KeyR'); check(await undone, 'rewind: the fall is undone (not a respawn)');
await until(() => window.__trenches.world.p.x < 101 * 16 && window.__trenches.world.p.onGround, 2500); await wait(200); await key.up('KeyR');
await wait(250);
await key.down('ArrowRight');
await onFrame('w.p.x > 102.6 * 16', 3000, 'Space');                       // jump at the ledge
await wait(120); await onFrame('!w.p.onGround && w.p.vy > -40', 1500, 'Space');   // double jump at the top
check(await until(() => window.__trenches.world.p.x > 110 * 16 && window.__trenches.world.p.onGround, 3000), 'rewind: then the jump is made');
await wait(400); await key.up('ArrowRight');
cut();

// ---- 4. THE MARKET: the candles, then the pulled rug rewound ----
await go(4); await wait(1600);
await W(() => { const w = window.__trenches.world; w.p.x = 196 * 16; w.p.y = 12 * 16 - 15; w.p.vx = w.p.vy = 0; w.freeze = 0; });
await until(() => window.__trenches.world.mboss.active, 4000);
await wait(900);
roll('market-1'); await key.down('ArrowLeft'); await wait(700); await key.up('ArrowLeft'); await key.press('Space'); await wait(900); await key.down('ArrowRight'); await wait(500); await key.up('ArrowRight'); await wait(400); cut();
await W(() => { window.__trenches.world.p.hurt = 1e9; });
for (let k = 0; k < 3; k++) {                       // phase 1 off camera, as test:market does it
  await until(() => { const m = window.__trenches.world.mboss.mic; return m && m.on && Math.abs(m.on.y - m.on.ty) < 2; }, 7000);
  await W(() => { const w = window.__trenches.world, m = w.mboss.mic; w.p.x = m.x - 1; w.p.y = m.y - 22; w.p.vx = 0; w.p.vy = 140; });
  await until((k) => window.__trenches.world.mboss.hp <= 11 - k, 1500, k);
}
await wait(2600);
for (let k = 0; k < 8 && (await W(() => window.__trenches.world.mboss.phase)) === 1; k++) {   // phase 2: dash through the shadow
  await until(() => window.__trenches.world.mboss.hitCd <= 0, 2000);
  const dir = await W(() => { const w = window.__trenches.world, mb = w.mboss; const left = mb.shadowX > (mb.x0 + mb.x1) / 2; w.p.x = mb.shadowX + (left ? 36 : -46); w.p.y = mb.fy - 15; w.p.vy = 0; w.p.canDash = true; w.p.dashT = 0; return left ? 'ArrowLeft' : 'ArrowRight'; });
  await key.down(dir); await wait(35); await key.press('ShiftLeft'); await wait(260); await key.up(dir); await wait(300);
}
await W(() => { const w = window.__trenches.world; w.p.hurt = 0; w.p.x = 199 * 16; w.p.y = w.mboss.fy - 15; w.p.vx = w.p.vy = 0; });
await wait(500);
roll('market-3');
await until(() => window.__trenches.world.mboss.st === 'drop', 6000);
await until(() => { const w = window.__trenches.world; return w.p.y + 15 > w.mboss.fy + 20; }, 3000);
await wait(500);
await key.down('KeyR');
await until(() => !window.__trenches.world.mboss.floor.some((b) => b.open), 4000);
await wait(300); await key.up('KeyR');
check(await until(() => window.__trenches.world.mboss.hp <= 3, 3000), 'market: the rug rewound hits him');
await wait(1300);
cut();

// ---- 5. THE COURT: lose your last heart, win it back at streetball ----
await go(1); await wait(1600);
await W(() => { const w = window.__trenches.world; w.p.vibes = 1; w.p.hurt = 0; w.hurt('test'); });
await until(() => window.__trenches.state === 'gulag' && !!window.__trenches.court, 3000);
roll('court-intro'); await wait(1800); cut();
await until(() => window.__trenches.court.phase === 'play', 5000);
await W(() => { const c = window.__trenches.court; c.me.x = c.rimF - 52; c.bot.x = 24; c.ball.holder = c.me; c.bot.think = 0.6; });
await wait(150);
roll('court');
await key.down('ArrowRight'); await wait(260); await key.up('ArrowRight');
await key.down('Space');
await page.evaluate(() => new Promise((ok) => { const f = () => { const m = window.__trenches.court.me; if (!m.ground && m.vy > -70) ok(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
await key.up('Space');
check(await until(() => window.__trenches.court.score[0] > 0, 3000), 'court: the shot goes in');
await wait(1100);
cut();

// ---- 6. the title ----
await ev(() => window.__trenches.title()); await wait(500);
roll('title'); await wait(2400); cut();
await cdp.send('Page.stopScreencast');

// ---- encode: each scene resampled to a steady FPS (latest frame at each tick), back to back ----
const ff = findFfmpeg(), file = join(OUT, 'woven-out-clip.webm');
const raw = join(OUT, 'frames.mjpeg'), fd = openSync(raw, 'w');   // Playwright's ffmpeg reads no pipes: one concatenated MJPEG file instead
const write = async (buf) => { writeSync(fd, buf); };
let n = 0;
for (const s of segs) {
  if (!s.frames.length) { console.log(`  ${s.name}: no frames`); continue; }
  const t0 = s.frames[0].t, t1 = Math.max(s.t1, s.frames.at(-1).t);
  let j = 0, mid = null;
  for (let t = t0; t < t1; t += 1 / FPS) {
    while (j + 1 < s.frames.length && s.frames[j + 1].t <= t) j++;
    const buf = Buffer.from(s.frames[j].data, 'base64');
    if (!mid && t >= (t0 + t1) / 2) { mid = buf; writeFileSync(join(OUT, `still-${segs.indexOf(s) + 1}-${s.name}.jpg`), buf); }
    await write(buf); n++;
  }
}
closeSync(fd);
const enc = spawn(ff, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', raw,
  '-vf', 'format=yuv420p', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '28', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '3', file], { stdio: 'inherit' });
await new Promise((ok, no) => enc.on('close', (c) => (c ? no(new Error('ffmpeg exited ' + c)) : ok())));
rmSync(raw);
console.log(`\n${file}: ${(n / FPS).toFixed(1)} s at ${FPS} fps, ${segs.length} scenes`);
await finish();
