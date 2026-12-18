// 2021's scammers-only door: a wall you can't jump, a red door only a possessed DM flies through.
// Played with real keys: walk up, dash into the DM, fly right through the door. Plus: lost THE COURT (no dash) opens it.
import { start } from './lib.mjs';
const T = await start({ save: { unlocked: 7, best: {}, tutorialDone: true } });
const { page, ev, wait, until, check, finish, skipStory, shot } = T;
const S = () => ev(() => { const w = window.__trenches.world, p = w.p, d = w.ents.find((e) => e.t === 'dm' && e.alive !== false); return { x: p.x, y: p.y, poss: !!p.possess, dead: p.dead, dx: d ? d.x : null, dy: d ? d.y : null, door: w.flags.has('scamdoor') }; });
const play = async (i, opts) => { await ev(([i, o]) => window.__trenches.startLevel(i, o), [i, opts || {}]); await skipStory(); await until(() => window.__trenches.state === 'play'); await wait(200); };
const tp = (x, y) => ev(([x, y]) => { const w = window.__trenches.world, p = w.p; p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.dead = 0; w.recN = 0; }, [x, y]);
const DOOR = 118 * 16;

await play(0);
await tp(110 * 16 + 4, 13 * 16 + 16 - 15); await wait(300);
// not possessed: walking into it stops at the door
await page.keyboard.down('ArrowRight'); await wait(1500); await page.keyboard.up('ArrowRight');
let s = await S();
check(s.x < DOOR, `the door stops WiseOne (x ${Math.round(s.x)} < ${DOOR})`);
// jumping can't clear the wall
await page.keyboard.down('ArrowRight'); await page.keyboard.press('Space'); await wait(250); await page.keyboard.press('Space'); await wait(900); await page.keyboard.up('ArrowRight');
check((await S()).x < DOOR, 'a double jump cannot clear the wall');
// the door's column is slick: holding into it in the air never starts a wall slide, and wall-jump / dash-up cycles don't get over
let slid = 0, minY = 1e9;
for (let c = 0; c < 6; c++) {
  await page.keyboard.down('ArrowRight'); await page.keyboard.press('Space'); await wait(200); await page.keyboard.press('Space');
  for (let k = 0; k < 10; k++) { const q = await ev(() => { const p = window.__trenches.world.p; return [p.wall, p.y]; }); if (q[0]) slid++; minY = Math.min(minY, q[1]); await wait(30); }
  await page.keyboard.press('Space'); await page.keyboard.down('ArrowUp'); await page.keyboard.press('ShiftLeft'); await page.keyboard.up('ArrowUp'); await wait(500);
  await page.keyboard.up('ArrowRight'); await wait(300);
}
s = await S();
check(slid === 0 && s.x < DOOR, `the door's wall is slick: no wall slide (${slid}), no way over (x ${Math.round(s.x)}, highest y ${Math.round(minY)})`);
await ev(() => { const w = window.__trenches.world; w.p.vibes = w.maxVibes; });
// stomping the DM can't lock you out: it comes back at its post
await ev(() => { const d = window.__trenches.world.ents.find((e) => e.t === 'dm'); d.dead = true; d.alive = false; });
check(await until(() => window.__trenches.world.ents.find((e) => e.t === 'dm' && !e.dead), 4000), 'a blocked DM comes back, so the door never locks you out');
await shot('scamdoor-1-blocked');
// possess: stand and let the DM come to you, then dash into it (the way a player meets it)
await tp(111 * 16, 13 * 16 + 16 - 15);
// the DM homes in and has hit WiseOne during the checks above: full vibes and invulnerable, so a hit can't send him to THE COURT
// (a dash still possesses: contact() checks the dash before any hurt)
await ev(() => { const w = window.__trenches.world; w.p.vibes = w.maxVibes; w.p.hurt = 999; }); await wait(200);
for (let i = 0; i < 120 && !(s = await S()).poss; i++) {
  if (s.dx != null && Math.hypot(s.dx - s.x, s.dy - s.y) < 40) {
    const dir = s.dx > s.x ? 'ArrowRight' : 'ArrowLeft', up = s.dy < s.y - 10;
    await page.keyboard.down(dir); if (up) await page.keyboard.down('ArrowUp');
    await page.keyboard.press('ShiftLeft'); await wait(140);
    await page.keyboard.up(dir); if (up) await page.keyboard.up('ArrowUp');
  } else await wait(40);
  if (s.dead > 0) { await wait(1500); await tp(111 * 16, 13 * 16 + 16 - 15); }
}
check(s.poss, 'dashing into the DM takes over its account');
await shot('scamdoor-2-possessed');
await page.keyboard.down('ArrowRight'); await wait(2200); await page.keyboard.up('ArrowRight');
s = await S();
check(s.x > DOOR + 16 && s.door, `the possessed DM flies through the red door (x ${Math.round(s.x)})`);
await shot('scamdoor-3-through');
// no dash this year: the door stands open
await play(0, { nerf: true });
await tp(115 * 16, 13 * 16 + 16 - 15); await wait(200);
await page.keyboard.down('ArrowRight'); await wait(1200); await page.keyboard.up('ArrowRight');
check((await S()).x > DOOR + 16, 'with no dash (lost THE COURT) the door is open');
await finish();
