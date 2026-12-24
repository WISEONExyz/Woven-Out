// Trenches Academy (tutorial) + possession + longevity systems, driven with real key presses.
// Each lesson: teleport to its checkpoint, do the move with the keyboard, check the flag is set,
// the lesson door opens, and WiseOne can walk on through it.
import { start } from './lib.mjs';
import { LEVELS as LV } from '../src/levels.js';
const at = (i, x) => (LV[i].at ? LV[i].at(x) : x);   // columns below are from the older, shorter layouts
const T = await start({ save: null });
const { page, ev, wait, until, check, finish, skipStory, shot } = T;
const TS = 16;
const W = () => ev(() => { const w = window.__trenches.world, p = w.p; return { x: p.x, y: p.y, vx: p.vx, vy: p.vy, dead: p.dead, ground: p.onGround, poss: p.possess && p.possess.kind, flags: [...w.flags], coins: w.coins }; });
const tp = (x, y) => ev(([x, y]) => { const w = window.__trenches.world, p = w.p; p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.dead = 0; p.possess = null; p.canDash = true; w.recN = 0; w.cp = { x, y }; }, [x, y]);
const flag = (f) => ev((f) => window.__trenches.world.flags.has(f), f);
const doorOpen = (i) => ev((i) => { const d = window.__trenches.world.ents.filter((e) => e.t === 'udoor')[i]; return !!(d && d.open); }, i);
const hold = async (key, ms) => { await page.keyboard.down(key); await wait(ms); await page.keyboard.up(key); };
// hold right until past tile x (or timeout); returns whether we got there
const walkPast = async (tx, ms = 4000) => { await setTx(tx); await page.keyboard.down('ArrowRight'); const ok = await until(() => window.__trenches.world.p.x > window.__tx * 16, ms); await page.keyboard.up('ArrowRight'); return ok; };
const setTx = (tx) => ev((tx) => { window.__tx = tx; }, tx);
const floor = 13 * TS + 1;

// ---- the Academy has its own button on the title (Play starts the story, see judge.mjs) ----
await page.click('#btnAcademy');
await until(() => window.__trenches.state === 'story');
check(await ev(() => window.__trenches.world.L.tutorial === true), 'the Academy button opens Trenches Academy');
check(await page.isVisible('#btnSkipTut'), 'the Academy story card offers "Skip training"');
await skipStory();
await until(() => window.__trenches.state === 'play');
await shot('40-academy-start');
check(await ev(() => window.__trenches.world.ents.filter((e) => e.t === 'udoor').length === window.__trenches.TUTORIAL.lessons.length), 'one lesson door per lesson');

// 1 move
await setTx(13); await wait(200);
check(await walkPast(13), 'lesson 1 MOVE: walking opens the first door and you pass it');
// 2 jump onto the ledge
await tp(16 * TS, floor); await wait(150);
await page.keyboard.down('ArrowRight'); await wait(180); await page.keyboard.press('Space'); await wait(500); await page.keyboard.up('ArrowRight');
check(await flag('jump') && (await W()).y < 12 * TS, 'lesson 2 JUMP: a tap-jump lands on the ledge');
await setTx(29); check(await walkPast(29) && await doorOpen(1), 'door 2 opens and you pass it');
// 3 double jump over the tall wall: one jump is not enough, two presses are
await tp(33 * TS, floor); await wait(150);
await page.keyboard.down('ArrowRight'); await wait(100); await page.keyboard.press('Space'); await wait(900);
const single = await W(); await page.keyboard.up('ArrowRight');
check(single.x < 36 * TS, `one jump (even holding) can't clear the 5-tile wall (stopped at x=${(single.x / TS).toFixed(1)})`);
await tp(33 * TS, floor); await wait(150);
await page.keyboard.down('ArrowRight'); await wait(100); await page.keyboard.press('Space'); await wait(260); await page.keyboard.press('Space'); await wait(700);
await setTx(39); await until(() => window.__trenches.world.p.x > 39 * 16, 2500); await page.keyboard.up('ArrowRight');
check(await flag('high'), 'lesson 3 DOUBLE JUMP: pressing jump twice clears the tall wall');
await setTx(45); check(await walkPast(45) && await doorOpen(2), 'door 3 opens and you pass it');
await shot('41-academy-high');
// 4 stomp: drop onto a fake handle
const egg = await ev(() => { const e = window.__trenches.world.ents.find((e) => e.t === 'egg' && e.x > 50 * 16 && e.x < 59 * 16 && !e.dead); return e && { x: e.x, y: e.y }; });
await tp(egg.x, egg.y - 40); await wait(600);
check(await flag('stomp'), 'lesson 4 STOMP: landing on a fake handle blocks it');
await tp(59 * TS, floor); await setTx(61); check(await walkPast(61) && await doorOpen(3), 'door 4 opens and you pass it');
// 5 dash across the gap
await tp(66 * TS, floor); await wait(150);
await page.keyboard.down('ArrowRight'); await setTx(71.6); await until(() => window.__trenches.world.p.x > window.__tx * 16, 3000);
await page.keyboard.down('Space'); await wait(200); await page.keyboard.press('ShiftLeft'); await wait(150); await page.keyboard.up('Space');
await setTx(80); const crossed = await until(() => window.__trenches.world.p.x > 80 * 16 && window.__trenches.world.p.onGround, 2500); await page.keyboard.up('ArrowRight');
check(await flag('dash') && crossed, 'lesson 5 DASH: jump + dash clears the gap');
await setTx(87); check(await walkPast(87) && await doorOpen(4), 'door 5 opens and you pass it');
// 6 wall jump: kick off a chimney wall
await tp(96 * TS + 2, 9 * TS); await wait(30);
await page.keyboard.down('ArrowLeft'); await wait(140); await page.keyboard.press('Space'); await wait(60); await page.keyboard.up('ArrowLeft');
check(await flag('walljump'), 'lesson 6 WALL JUMP: kicking off the chimney wall');
// the chimney itself is climbable: zig-zag up with real presses
await tp(96 * TS + 4, floor); await wait(200);
let dir = 'ArrowRight';
await page.keyboard.down(dir); await page.keyboard.down('Space'); await wait(150); await page.keyboard.up('Space');
let topY = 99;
for (let i = 0; i < 16; i++) {
  const hit = await until(() => window.__trenches.world.p.wall !== 0 && window.__trenches.world.p.vy >= 0, 1200); // wall jumps come from a slide
  topY = Math.min(topY, (await W()).y / TS);
  if (!hit) break;
  await page.keyboard.down('Space'); await wait(150); await page.keyboard.up('Space');
  await page.keyboard.up(dir); dir = dir === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight'; await page.keyboard.down(dir);
}
await page.keyboard.up(dir);
const topOut = (await W()).x > 99 * TS;
check(topOut, `the chimney can be climbed with wall jumps and you drop out the far side (highest wall contact row ${topY.toFixed(1)}, now x=${((await W()).x / TS).toFixed(1)})`);
await shot('42-academy-chimney');
await tp(100 * TS, floor); await setTx(103); check(await walkPast(103) && await doorOpen(5), 'door 6 opens and you pass it');
// 7 ground pound the FUD pile
const fudBefore = await ev(() => window.__trenches.world.fud.size);
await tp(110 * TS, 9 * TS); await wait(60); await page.keyboard.press('ArrowDown'); await wait(800);
check(await flag('pound') && (await ev(() => window.__trenches.world.fud.size)) < fudBefore, 'lesson 7 GROUND POUND: smashes the FUD pile');
await tp(113 * TS, floor); await setTx(117); check(await walkPast(117) && await doorOpen(6), 'door 7 opens and you pass it');
// 8 revert out of the pit (free here)
await tp(122 * TS, floor); await wait(200);
await page.keyboard.down('ArrowRight'); await until(() => window.__trenches.world.p.dead > 0, 3000); await page.keyboard.up('ArrowRight');
await hold('KeyR', 800); await wait(200);
check(await flag('revert') && (await W()).dead <= 0, 'lesson 8 REVERT: holding R rewinds out of the pit, free in the Academy');
await tp(129 * TS, floor); await setTx(133); check(await walkPast(133) && await doorOpen(7), 'door 8 opens and you pass it');
// 9 possess a fake handle and walk through the SCAMMERS ONLY door
await tp(137 * TS, 9 * TS); await wait(500);
check(!(await walkPast(148, 1500)), 'the SCAMMERS ONLY door blocks a normal WiseOne');
// dash into a fake handle in the pen; it keeps walking (and can bump you back first), so look it up again and retry like a player would
for (let i = 0; i < 5 && !(await W()).poss; i++) {
  const egg2 = await ev(() => { const e = window.__trenches.world.ents.find((e) => e.t === 'egg' && e.x > 138 * 16 && e.x < 146 * 16 && !e.dead); return e && { x: e.x, y: e.y }; });
  if (!egg2) break;
  await tp(Math.min(egg2.x + 30, 144 * TS), egg2.y + 1); await ev(() => { window.__trenches.world.p.hurt = 0; }); await wait(60);
  await page.keyboard.down('ArrowLeft'); await page.keyboard.press('ShiftLeft');
  await until(() => !!window.__trenches.world.p.possess, 800); await page.keyboard.up('ArrowLeft');
  if (!(await W()).poss) await wait(400);   // the dash refills on the ground
}
// hop out of the pen and walk through the door, still in disguise
check(await until(() => !!window.__trenches.world.p.possess, 1000), 'lesson 9: dashing INTO a fake handle possesses it');
await shot('43-possessed');
// hold right and hop the pen's 1-tile wall (tile 145) like a player: jump again whenever the body is on the ground and stuck
// before it. One timed press was flaky under load: a press that landed mid-air outlived the jump buffer and left it stuck.
await page.keyboard.down('ArrowRight');
let lastX = -1;
for (let i = 0; i < 60; i++) {
  const s = await W();
  if (!s.poss || s.x > 149 * 16) break;
  if (s.ground && s.x < 145 * 16 && (s.x > 143.4 * 16 || Math.abs(s.x - lastX) < 1)) { await page.keyboard.down('Space'); await wait(200); await page.keyboard.up('Space'); }
  lastX = s.x; await wait(80);
}
await page.keyboard.up('ArrowRight');
check(await flag('scamdoor'), 'possessed, you walk through the SCAMMERS ONLY door');
await wait(150); await page.keyboard.press('ShiftLeft'); await wait(200);
check(!(await W()).poss, 'dash again logs out of the account');
await setTx(151); check(await walkPast(151) && await doorOpen(8), 'door 9 opens and you pass it');
// 10 possess the scam DM and fly the canyon
const dm = await ev(() => { const e = window.__trenches.world.ents.find((e) => e.t === 'dm' && e.x > 150 * 16 && e.x < 175 * 16 && !e.dead); return e && { x: e.x, y: e.y }; });
check(!!dm, 'a scam DM floats at the canyon edge');
await tp(dm.x - 34, dm.y); await wait(20);
await page.keyboard.down('ArrowRight'); await page.keyboard.press('ShiftLeft');
check(await until(() => window.__trenches.world.p.possess?.kind === 'dm', 1000), 'lesson 10: dashing into the DM possesses it');
await page.keyboard.down('ArrowUp'); await wait(250); await page.keyboard.up('ArrowUp');
await setTx(176); const flew = await until(() => window.__trenches.world.p.x > 176 * 16, 5500); await page.keyboard.up('ArrowRight');
await shot('44-flying-dm');
check(flew, 'flying as the DM crosses the canyon');
await until(() => !window.__trenches.world.p.possess, 6000); await wait(600);
await setTx(183); check(await walkPast(183) && await doorOpen(9), 'door 10 opens and you pass it');
// 11 possess the Telegram trader; its fee bubbles break the FUD wall
const tg = await ev(() => { const e = window.__trenches.world.ents.find((e) => e.t === 'tg' && !e.dead && e.x > 185 * 16); return e && { x: e.x, y: e.y }; });
await tp(tg.x - 34, tg.y + 2); await wait(20);
await page.keyboard.down('ArrowRight'); await page.keyboard.press('ShiftLeft'); await wait(150); await page.keyboard.up('ArrowRight');
check(await until(() => window.__trenches.world.p.possess?.kind === 'tg', 1000), 'lesson 11: dashing into the trader possesses it');
check(await until(() => window.__trenches.world.flags.has('tgshot'), 6500), "the trader's fee bubbles fire back and hit (FUD / scammers)");
await shot('45-trader');
await until(() => !window.__trenches.world.p.possess, 7000); await wait(500);
await page.keyboard.down('ArrowRight'); await setTx(203); const through = await until(() => window.__trenches.world.p.x > 203 * 16, 7000); await page.keyboard.up('ArrowRight');
check(through && await doorOpen(10), `door 11 opens and you pass the FUD wall (x=${Math.round((await W()).x / TS)})`);
// final exam to the graduation stall (help with sats for the gas gate)
await ev(() => { window.__trenches.world.coins += 10; });
await tp(227 * TS, floor); await page.keyboard.down('ArrowRight'); await wait(2500); await page.keyboard.up('ArrowRight');
const g = await ev(() => window.__trenches.world.ents.find((e) => e.t === 'stall'));
await tp(g.x - 30, floor); await page.keyboard.down('ArrowRight');
check(await until(() => window.__trenches.state === 'drop', 6000), 'reaching the stall graduates you');
await page.keyboard.up('ArrowRight');
await shot('46-graduated');
check(await ev(() => window.__trenches.save.tutorialDone === true), 'graduation is saved');
check((await page.textContent('#btnNext')).includes('2021'), 'next button starts the story');
await page.click('#btnNext'); await until(() => window.__trenches.state === 'story');
check(await ev(() => window.__trenches.world.L.id === 1), 'after the Academy the story starts at 2021');

// ---- longevity: NFTs, badges, wallet, skins, Bear Market ----
await skipStory(); await until(() => window.__trenches.state === 'play');
const n0 = await ev(() => { const w = window.__trenches.world; return w.ents.filter((e) => e.t === 'nft').length; });
check(n0 === 3, 'each chapter hides 3 lost NFTs');
const nft = await ev(() => { const e = window.__trenches.world.ents.find((e) => e.t === 'nft'); return { x: e.x, y: e.y }; });
await tp(nft.x - 2, nft.y - 2); await wait(300);
check(await ev(() => window.__trenches.world.nfts.length === 1), 'touching an NFT recovers it');
check((await page.textContent('#hudExtra')).includes('ART 1/3'), 'HUD counts NFTs');
// finish the chapter fast with no falls
await ev(() => { const w = window.__trenches.world, s = w.ents.find((e) => e.t === 'stall'); w.time = 5; w.p.x = s.x + 6; w.p.y = s.y; w.p.vy = 0; });
await until(() => window.__trenches.state === 'drop', 4000);
const badges = await page.$$eval('#dropBadges .badge.on', (b) => b.length);
check(badges === 2, `a no-fall run under par earns Steady Hands + Speedrunner (${badges} badges)`);
await shot('47-drop-badges');
check(await ev(() => JSON.stringify(window.__trenches.save.nfts[1]) === '[0]'), 'recovered NFTs are saved to the wallet');
await ev(() => window.__trenches.wallet());
check(await page.isVisible('#wallet'), 'the Wallet screen opens');
check(await page.$$eval('#walletGrid .nft.got', (n) => n.length) === 1 && await page.$$eval('#walletGrid .nft', (n) => n.length) === 18, 'the Wallet shows 1 of 18 NFTs');
check(await page.$$eval('#skinRow .skin:not(.locked)', (n) => n.length) === 1, 'only the Classic outfit is unlocked at 2 badges');
await ev(() => { const s = window.__trenches.save; for (let i = 2; i <= 6; i++) s.badges[i] = { diamond: true, speed: true, collector: true }; window.__trenches.wallet(); });
await page.click('#skinRow .skin:nth-child(3)'); await wait(200);
check(await ev(() => window.__trenches.save.skin === 'laser'), 'earning badges unlocks outfits; choosing one saves it');
await shot('48-wallet');
// Bear Market appears after the story
await ev(() => { window.__trenches.save.unlocked = 7; window.__trenches.chapters(); });
check(await page.isVisible('#bearRow'), 'Bear Market toggle shows once the story is finished');
await page.check('#bearToggle');
await ev(() => window.__trenches.startLevel(0)); await skipStory(); await until(() => window.__trenches.state === 'play');
check(await ev(() => window.__trenches.world.bear && window.__trenches.world.p.vibes === 1), 'Bear Market runs start with 1 vibe');
check((await page.textContent('#hudYear')).includes('BEAR'), 'the HUD marks Bear Market runs');
// ---- the possession-only NFTs in the story can really be reached ----
await ev(() => { window.__trenches.save.bearOn = false; });
for (const [lv, label] of [[2, 'The Setup'], [5, 'Learning & Unlearning']]) {
  await ev((i) => window.__trenches.startLevel(i), lv); await skipStory(); await until(() => window.__trenches.state === 'play');
  for (let tries = 0; tries < 4 && !(await ev(() => !!window.__trenches.world.p.possess)); tries++) {   // the handle keeps walking; re-aim if the dash misses
    const e = await ev(() => { const w = window.__trenches.world; const e = w.ents.filter((e) => e.t === 'egg' && !e.dead).sort((a, b) => a.x - b.x)[0]; return { x: e.x, y: e.y }; });
    await tp(e.x + 26, e.y + 1); await wait(20);
    await page.keyboard.down('ArrowLeft'); await page.keyboard.press('ShiftLeft');
    await until(() => !!window.__trenches.world.p.possess, 500); if (!(await ev(() => !!window.__trenches.world.p.possess))) await page.keyboard.up('ArrowLeft');
  }
  await page.keyboard.down('ArrowLeft');
  const got = await until(() => window.__trenches.world.nfts.includes(0), 6500); await page.keyboard.up('ArrowLeft');
  check(got, `${label}: possess the nearest fake handle, walk back through SCAMMERS ONLY, recover the hidden NFT`);
}
await ev(() => window.__trenches.startLevel(4)); await skipStory(); await until(() => window.__trenches.state === 'play');
const dm5 = await ev((c) => { const e = window.__trenches.world.ents.find((e) => e.t === 'dm' && Math.abs(e.x - c * 16) < 80); return { x: e.x, y: e.y }; }, at(4, 96));
await tp(dm5.x - 34, dm5.y); await wait(20);
await page.keyboard.down('ArrowRight'); await page.keyboard.press('ShiftLeft'); await wait(120); await page.keyboard.up('ArrowRight');
await page.keyboard.down('ArrowUp');
const sky = await until(() => window.__trenches.world.nfts.includes(1), 5000); await page.keyboard.up('ArrowUp');
check(sky, 'Tolls & Platforms: possess the scam DM and fly up to the sky artwork');
await finish();
