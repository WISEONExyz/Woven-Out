// UPDATE.md "make the mechanics speak loudly": the first takeover (and later the first rewind, the rooftop fake you,
// scammers noticing you, the stolen name) are events. Task 1: the first takeover of a play session gets slow motion,
// a full-width stamp, a heavier sting and one existing voice line; later takeovers, in any year, stay as they were.
import { start } from './lib.mjs';
const T = await start({ save: { unlocked: 7, best: {}, tutorialDone: true } });
const { ev, wait, until, check, finish, skipStory, shot } = T;
const play = async (i) => { await ev((i) => window.__trenches.startLevel(i), i); await skipStory(); await until(() => window.__trenches.state === 'play'); await wait(1300); };
// take over the nearest scammer the way contact() does when a dash hits one
const possess = () => ev(() => {
  const w = window.__trenches.world, p = w.p, e = w.ents.find((q) => !q.dead && (q.t === 'dm' || q.t === 'egg' || q.t === 'tg'));
  p.x = e.x; p.y = e.y; p.vx = 0; p.vy = 0; p.hurt = 999; p.dashT = 0.1; w.contact(e, 'BLOCKED', 'x'); return { kind: e.t, poss: !!p.possess };
});
const S = () => ev(() => { const w = window.__trenches.world; return { poss: !!w.p.possess, stamp: w.stamp && w.stamp.text, slowmo: w.slowmo, time: w.time, first: w.session.possess }; });
// every voice line the world asks for (the ui object is shared by every World)
const spy = () => ev(() => { const u = window.__trenches.world.ui; if (!u.__spied) { const o = u.say; u.__said = []; u.say = (s, t) => { u.__said.push(s + ': ' + t); return o.call(u, s, t); }; u.__spied = true; } u.__said.length = 0; });
const said = () => ev(() => window.__trenches.world.ui.__said.slice());
const LINE = 'me: They can borrow your name. They cannot borrow your history.';

// --- task 1: the first takeover is an event ---
await play(0);
await spy();
check((await S()).first === false, 'a fresh session has not seen a takeover yet');
const a = await possess();
let s = await S();
check(a.poss, `dashing into a ${a.kind} takes it over`);
check(s.stamp === 'ACCOUNT TAKEN OVER', 'the first takeover shows the full-width ACCOUNT TAKEN OVER stamp');
check(s.slowmo > 0.3, `the first takeover starts slow motion (${s.slowmo.toFixed(2)} s)`);
check((await said()).includes(LINE), 'the first takeover plays one existing voice line');
// world time crawls while it lasts (0.08 s hitstop, then 0.25×): far less than the real time that passed
const t0 = (await S()).time; await wait(250); const t1 = (await S()).time;
check(t1 - t0 < 0.12, `world time slows down (${(t1 - t0).toFixed(3)} s of game time in 0.25 s)`);
await shot('loud-1-takeover');
check(await until(() => { const w = window.__trenches.world; return !w.stamp && w.slowmo <= 0; }, 2500), 'the stamp and slow motion clear by themselves');
const t2 = (await S()).time; await wait(300); const t3 = (await S()).time;
check(t3 - t2 > 0.2, `then time runs at full speed again (${(t3 - t2).toFixed(3)} s in 0.3 s)`);
check(await until(() => !window.__trenches.world.p.possess, 8000), 'the possession still ends after its time');

// later takeovers stay exactly as they were: same level, then another year
await spy(); await wait(300);
await possess(); s = await S();
check(s.poss && !s.stamp && !(s.slowmo > 0), 'a second takeover in the same session: no stamp, no slow motion');
check(!(await said()).includes(LINE), 'a second takeover: no voice line');
await play(1);
await spy();
await possess(); s = await S();
check(s.poss && !s.stamp && !(s.slowmo > 0), 'a takeover in another year, same session: still no stamp');

// a reload is a new play session: the event fires again
await T.page.reload(); await T.page.waitForSelector('#title.on', { timeout: 30000 });
await play(0); await spy();
await possess(); s = await S();
check(s.stamp === 'ACCOUNT TAKEN OVER' && s.slowmo > 0, 'after a reload (a new session) the first takeover is an event again');

// --- task 2: the first rewind is an event ---
const { page } = T;
const R = () => ev(() => { const w = window.__trenches.world; return { rev: w.reverting, stamp: w.stamp && w.stamp.text, vhs: w.vhs || 0, coins: w.coins, x: w.p.x, first: w.session.rewind }; });
const rewind = async (snap) => {
  await ev(() => { const w = window.__trenches.world, p = w.p; w.p.possess = null; w.stamp = null; w.coins = 30; p.x = 36 * 16; p.y = 13 * 16 + 1; p.vx = p.vy = 0; p.dead = 0; p.hurt = 999; w.recN = 0; });
  await page.keyboard.down('ArrowRight'); await wait(900); await page.keyboard.up('ArrowRight');
  const a = await R();
  await page.keyboard.down('KeyR'); await wait(300); const mid = await R(); if (snap) await shot(snap); await wait(250); const b = await R(); await page.keyboard.up('KeyR');
  await wait(400);
  return { a, mid, b };
};
await play(0); await spy();
check((await R()).first === false, 'a fresh session has not seen a rewind yet');
let r1 = await rewind('loud-2-rewind');
check(r1.mid.rev && r1.b.x < r1.a.x - 30, `holding R still rewinds (${Math.round(r1.a.x - r1.b.x)} px back)`);
check(r1.mid.stamp === 'REWIND', 'the first rewind shows the full-width REWIND stamp');
check(r1.mid.vhs > 0.3, `the first rewind turns on the heavier VHS look (${r1.mid.vhs.toFixed(2)} s left)`);
check(r1.a.coins - r1.b.coins > 0, `the rewind still costs coins (${r1.a.coins - r1.b.coins})`);
check((await said()).includes('me: You will lose some. You will learn more.'), 'when the first rewind ends, one existing voice line plays');
check(await until(() => !(window.__trenches.world.vhs > 0), 1500), 'the VHS look fades by itself');
await spy();
const r2 = await rewind();
check(r2.mid.rev && !r2.mid.stamp && !(r2.mid.vhs > 0), 'a second rewind keeps today\'s look: no stamp, no VHS');
check(!(await said()).some((l) => l.includes('learn more')), 'a second rewind: no voice line');

// --- task 3: the fake you watches from a 2021 rooftop ---
await play(0);
let wt = await ev(() => { const R = window.__trenches.world.watcher; return R && R.st; });
check(wt === 'watch', 'story 2021: the fake you stands on a rooftop in the background');
await ev(() => { const w = window.__trenches.world; w.cam.x = 298 * 16; w.p.x = 304 * 16; w.p.y = 6 * 16 - 15; }); await wait(250);
await shot('loud-3-rooftop');
await ev(() => { const w = window.__trenches.world, p = w.p; p.x = 307 * 16; p.y = 6 * 16 - 15; p.vx = p.vy = 0; });
check(await until(() => window.__trenches.world.watcher.st === 'glitch', 1500), 'within 8 tiles he glitches hard');
check(await until(() => window.__trenches.world.watcher.st === 'gone', 1500), '…and is gone for the rest of the level');
const otherYears = await ev(async () => { const T = window.__trenches, out = []; for (const i of [1, 2, 3, 4, 5]) { T.startLevel(i, { skipStory: true }); out.push(!!T.world.watcher); } return out; });
check(otherYears.every((v) => !v), 'no rooftop fake you in any other year');
await ev(() => { const T = window.__trenches; T.dailyRun = { ...T.today(), idx: 0 }; T.startLevel(0); });
check(await ev(() => !!window.__trenches.dailyRun && !window.__trenches.world.watcher), 'not in the Daily Challenge on 2021');
await ev(() => { window.__trenches.dailyRun = null; window.__trenches.title(); });

// --- task 4: scammers notice you ---
await play(0);
await ev(() => { const w = window.__trenches.world, e = w.ents.find((q) => q.t === 'egg' && !q.dead), p = w.p; p.x = e.x; p.y = e.y; p.hurt = 999; p.dashT = 0.1; w.contact(e, 'BLOCKED', 'x'); });
await wait(700);
const q = await ev(() => { const w = window.__trenches.world, p = w.p, sc = w.ents.filter((e) => !e.dead && (e.t === 'egg' || e.t === 'dm' || e.t === 'tg') && Math.abs(e.y - p.y) <= 120);
  return { qN: w.qN, near: sc.filter((e) => Math.abs(e.x - p.x) <= 160).length, far: sc.filter((e) => Math.abs(e.x - p.x) > 160).length }; });
check(q.qN >= 1, `while possessed, nearby scammers show a "?" (${q.qN})`);
check(q.qN === q.near && q.far >= 1, `only the ones within 10 tiles (${q.near} near get one, ${q.far} further away do not)`);
await shot('loud-4-question');
await page.keyboard.press('ShiftLeft');          // dash again to log out
check(await until(() => !window.__trenches.world.p.possess, 1500), 'dash logs out');
const lines = await ev(() => window.__trenches.world.texts.filter((t) => t.text === 'wait… that wasn\'t me').length);
check(lines === 1, `on a normal log-out the nearest scammer says "wait… that wasn't me" once (${lines})`);
await wait(200);
check(await ev(() => window.__trenches.world.qN === 0), 'no "?" once you are yourself again');
await ev(() => { const w = window.__trenches.world, e = w.ents.find((q) => (q.t === 'egg' || q.t === 'dm') && !q.dead), p = w.p; w.texts.length = 0; p.x = e.x; p.y = e.y; p.hurt = 0; p.dashT = 0.1; w.contact(e, 'BLOCKED', 'x'); });
await wait(300);
await ev(() => { const w = window.__trenches.world; w.p.hurt = 0; w.hurt('test'); });
const blown = await ev(() => window.__trenches.world.texts.map((t) => t.text));
check(blown.includes('DISGUISE BLOWN') && !blown.includes('wait… that wasn\'t me'), 'a blown disguise says DISGUISE BLOWN only');

// --- task 5: the fake you steals your name in the badge ---
await play(1);
const badge = () => ev(() => { const b = document.querySelector('#badge').getBoundingClientRect(); return { text: document.querySelector('#hudYear').textContent, w: Math.round(b.width), x: Math.round(b.x), y: Math.round(b.y), h: Math.round(b.height) }; });
const nameAt = await ev(() => window.__trenches.world.nameAt);
const n = await ev(() => window.__trenches.LEVELS[1].rows[0].length * 16);
check(nameAt > n * 0.3 && nameAt < n * 0.65, `2023 picks a moment in the middle of the year (x ${nameAt} of ${n})`);
const b0 = await badge();
await ev((x) => { const p = window.__trenches.world.p; p.x = x + 4; p.hurt = 999; }, nameAt);
check(await until(() => document.querySelector('#hudYear').textContent === 'FAKE_WISEONE', 1500), 'the badge glitches to FAKE_WISEONE');
const b1 = await badge(); await shot('loud-5-name');
check(b1.w === b0.w && b1.x === b0.x && b1.y === b0.y && b1.h === b0.h, `no layout shift in the handheld (${b0.w}×${b0.h} → ${b1.w}×${b1.h})`);
check(await ev(() => document.querySelector('#badge').classList.contains('stolen')), 'with the glitch style on');
check(await until((t) => document.querySelector('#hudYear').textContent === t, 2500, b0.text), `then it snaps back to "${b0.text}"`);
check(!(await ev(() => document.querySelector('#badge').classList.contains('stolen'))) && (await badge()).w === b0.w, 'style and width restored');
check(await ev(() => window.__trenches.world.nameStolen === true), 'only once per year');
check(await ev(() => { const T = window.__trenches; T.startLevel(0, { skipStory: true }); return T.world.nameAt === null; }), '2021 has no name theft (it starts in 2023)');

// Time Attack: no rooftop fake you, no name theft
await ev(() => window.__trenches.title()); await wait(300);
await page.click('#btnPlay', { trial: true });
await page.click('#btnModes'); await until(() => window.__trenches.state === 'modes', 3000);
await page.click('#modeGrid .timeattack'); await until(() => window.__trenches.state === 'ta', 3000);
await page.click('#taGrid .chap >> nth=0'); await until(() => window.__trenches.state === 'play', 3000);
check(await ev(() => !!window.__trenches.taRun && !window.__trenches.world.watcher), 'Time Attack 2021: no rooftop fake you');
await ev(() => window.__trenches.taMenu()); await until(() => window.__trenches.state === 'ta', 3000);
await page.click('#taGrid .chap >> nth=1'); await until(() => window.__trenches.state === 'play', 3000);
check(await ev(() => !!window.__trenches.taRun && window.__trenches.world.nameAt === null), 'Time Attack 2023: no name theft');
await finish();
