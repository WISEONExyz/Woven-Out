// Kente update: woven cloth, .seun vaults, the Kente Seal, unlearning, learning scammers, daily twist,
// the stitched cloth + 2027.
import { start } from './lib.mjs';
import { LEVELS as LV } from '../src/levels.js';
const at = (i, x) => (LV[i].at ? LV[i].at(x) : x);   // columns below are from the older, shorter layouts
const T = await start({ save: { unlocked: 7, best: {}, tutorialDone: true, habits: { double: 3, dash: 40, pound: 2, wall: 1 } } });
const { page, ev, wait, until, check, finish, skipStory, shot } = T;
const TS = 16, floor = 13 * TS + 1;
const tp = (x, y = floor) => ev(([x, y]) => { const w = window.__trenches.world, p = w.p; p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.dead = 0; w.recN = 0; }, [x, y]);
const play = async (i) => { await ev((i) => window.__trenches.startLevel(i), i); await skipStory(); await until(() => window.__trenches.state === 'play'); await wait(150); };

// ---- weaving ----
await play(0);
await page.keyboard.down('ArrowRight'); await wait(1600); await page.keyboard.up('ArrowRight');
const rows = await ev(() => window.__trenches.world.weave.rows);
check(rows.length >= 8, `walking weaves a row per tile column (${rows.length} rows)`);
check(rows.some((v) => v & 8), 'picking up sats adds a green thread');
// ---- the vault: denied, then opened by the right motif ----
const v = await ev(() => { const e = window.__trenches.world.ents.find((e) => e.t === 'vault'); return { x: e.x, y: e.y }; });
await tp(v.x + 6, floor); await wait(300);
check(await ev(() => { const e = window.__trenches.world.ents.find((e) => e.t === 'vault'); return !e.open && e.denyT > 0; }), 'the vault refuses a cloth without its motif (the bot keeps guessing)');
await shot('80-vault-denied');
await tp(v.x - 40); await wait(100);
await ev(() => { const W = window.__trenches.world.weave; W.rows.push(4, 8, 8, 8, 8, 8); });
await tp(v.x + 6); await wait(300);
check(await ev(() => window.__trenches.world.ents.find((e) => e.t === 'vault').open), 'weaving "Emaa Da" (an artwork + 5 sats in a row) opens the .seun vault');
await shot('81-vault-open');
await ev(() => { const w = window.__trenches.world, s = w.ents.find((e) => e.t === 'stall'); w.p.x = s.x + 6; w.p.y = s.y; w.p.vy = 0; });
await until(() => window.__trenches.state === 'drop', 4000);
await wait(1900);
check(await ev(() => document.getElementById('clothCv').width > 20 && getComputedStyle(document.getElementById('dropCloth')).display !== 'none'), 'the drop screen shows the cloth your run wove');
check((await page.textContent('#clothInfo')).includes('Emaa Da'), 'it says whether the chapter motif was woven');
check(await ev(() => !!window.__trenches.save.cloth[1] && window.__trenches.save.vaults[1] === true), 'the cloth and the opened seal are saved');
await shot('82-drop-cloth');

// ---- 2026: the Kente Seal ----
await play(5);
check(await until(() => /studied/.test(document.getElementById('toasts').textContent), 4000), '2026 opens with the scammers having studied you');
check(await ev(() => window.__trenches.world.topHabit === 'dash'), 'they know your habit (here: dashing out of jumps)');
const m = await ev(() => { const e = window.__trenches.world.ents.find((e) => e.t === 'msg'); return { x: e.x, y: e.y }; });
await tp(m.x - 10); await until(() => window.__trenches.world.p.onGround && window.__trenches.world.scanCd <= 0, 3000); await wait(100);   // the Seal scans only while standing
await shot('83-scam-message');
await page.keyboard.press('ArrowDown'); await until(() => window.__trenches.world.ents.find((e) => e.t === 'msg').revealed, 1500);
check(await ev(() => window.__trenches.world.ents.find((e) => e.t === 'msg').revealed), 'standing still and pressing ↓ scans with the Seal: the scam message decrypts');
await shot('84-seal-scan');
check(await ev(() => window.__trenches.world.weave.pend & 64 || window.__trenches.world.weave.rows.some((v) => v & 64)), 'a scan weaves a blue thread');
// the real airdrop can be verified
const z = await ev(() => { const e = window.__trenches.world.ents.find((e) => e.t === 'real'); return { x: e.x, y: e.y }; });
await tp(z.x); await wait(900); await page.keyboard.press('ArrowDown'); await wait(200);
check(await ev(() => window.__trenches.world.ents.find((e) => e.t === 'real').verified), 'the Seal verifies the real airdrop as genuine');
// the fake golden plank
await tp(at(5, 62) * TS + 2, 10 * TS - 40); await wait(700);
check(await ev(() => window.__trenches.world.plats.some((p) => p.lie && p.st !== 'idle')), 'the too-good golden plank gives way as soon as you land on it');
// unlearning: no rewinds past the sign
await ev(() => { window.__trenches.world.coins = 50; });
await tp(40 * TS); await page.keyboard.press('ArrowRight'); await wait(500);
await page.keyboard.down('KeyR'); await wait(300);
check(await ev(() => !window.__trenches.world.reverting && window.__trenches.world.unlearned), '2026: holding R does nothing, what is done is done');
await page.keyboard.up('KeyR');
// learning scammers: a fake handle heads for where you will land
const e0 = await ev(() => { const w = window.__trenches.world, e = w.ents.find((e) => e.t === 'egg' && !e.dead && e.x > 40 * 16); w.p.x = e.x - 50; w.p.y = e.y - 40; w.p.vy = -50; w.p.vx = 132; w.p.face = 1; w.p.onGround = false; return e.x; });
await wait(120);
check(await ev(() => window.__trenches.world.ents.some((e) => e.t === 'egg' && e.lunge)), 'fake handles lunge toward your predicted landing spot');

// ---- daily twist ----
await ev(() => window.__trenches.modes()); await wait(200);
check(await page.isVisible('#modeGrid .chap.daily'), 'Modes shows today\'s Daily Challenge');
await ev(() => { window.__trenches.dailyRun = { key: 'test', twist: { key: 'gas', name: 'Gas fees doubled', icon: '⛽' }, idx: 4 }; window.__trenches.startLevel(4); });
await skipStory(); await until(() => window.__trenches.state === 'play');
check(await ev(() => { const w = window.__trenches.world, g = w.ents.find((e) => e.t === 'gate'); return w.twist === 'gas' && g.fee === w.L.gates[0] * 2; }), 'the gas twist doubles every gate fee');
check((await page.textContent('#hudYear')).includes('GAS FEES DOUBLED'), 'the HUD names today\'s twist');
await ev(() => { const w = window.__trenches.world, s = w.ents.find((e) => e.t === 'stall'); if (w.mboss) { w.mboss.beaten = true; s.hidden = false; } w.time = 30; w.p.x = s.x + 6; w.p.y = s.y; w.p.vy = 0; });
await until(() => window.__trenches.state === 'drop', 4000);
check(await ev(() => Math.abs(window.__trenches.save.daily.test - 30) < 1), 'a daily run keeps your best time for the day');
check(!(await ev(() => window.__trenches.save.best[5])), 'daily runs do not touch the story records');

// ---- the stitched cloth + 2027 ----
await ev(() => { const s = window.__trenches.save; for (let i = 1; i <= 6; i++) { s.vaults[i] = true; s.cloth[i] = s.cloth[1] || '0123'; } window.__trenches.wallet(); });
await wait(300);
check(await ev(() => document.getElementById('kenteCv').width >= 6 * 24), 'the Gallery stitches six strips into your Kente');
await page.click('#btnDecrypt'); await wait(2500);
check(await ev(() => window.__trenches.save.secret === true) && (await page.textContent('#kenteMsg')).length > 40, 'all six seals: the cloth decrypts a hidden message');
await shot('85-kente-decrypted');
await ev(() => window.__trenches.chapters()); await wait(200);
check(await page.isVisible('.chap.secret'), 'and 2027 appears in Chapters');
await play(100);
check(await ev(() => window.__trenches.world.L.id === 7 && window.__trenches.world.plats.some((p) => p.t === 'ghost')), '2027 loads, with a hidden path');
await tp(14 * TS); await wait(300); await page.keyboard.press('ArrowDown'); await wait(250);
check(await ev(() => window.__trenches.world.plats.filter((p) => p.t === 'ghost' && p.reveal > 0).length >= 4), 'the Seal reveals the hidden planks');
await shot('86-2027-reveal');
await finish();
