// Modes (DESIGN.md piece 3): the menu, Time Attack (no story, clock waits for the first move, ghost + live split,
// speedrun board, back to the picker), Daily Challenge from Modes, 1v1 Hoops (ladder, streak, board, leaving),
// and that story THE COURT and saves are unchanged.
import { start } from './lib.mjs';
const { page, ev, wait, until, check, finish, shot } = await start({ save: { unlocked: 1, best: {}, tutorialDone: true } });
const st = () => ev(() => window.__trenches.state);

// ---- the menu ----
await page.click('#btnPlay', { trial: true });   // (title is up)
await page.click('#btnModes');
check(await until(() => window.__trenches.state === 'modes', 3000), 'the Modes button opens the Modes menu');
const cards = await ev(() => [...document.querySelectorAll('#modeGrid .chap')].map((b) => b.querySelector('.yr').textContent));
check(JSON.stringify(cards) === JSON.stringify(['Story', 'Time Attack', 'Daily Challenge', '1v1 Hoops']), `four modes in order (${cards.join(', ')})`);
check(await ev(() => !document.querySelector('#chapterGrid .chap.daily')), 'the daily twist moved out of Chapters');
await shot('90-modes');

// ---- Time Attack ----
await page.click('#modeGrid .timeattack');
check(await until(() => window.__trenches.state === 'ta', 3000), 'Time Attack opens the year picker');
check(await ev(() => document.querySelectorAll('#taGrid .chap').length === 6), 'every year is listed');
check(await ev(() => document.querySelector('#taGrid .chap .tag').textContent.includes('NO GHOST')), 'a year with no ghost says so (creator ghosts ship in src/creator-ghosts.json)');
await page.click('#taGrid .chap >> nth=0');
check(await until(() => window.__trenches.state === 'play', 3000), 'picking a year goes straight into play (no story cards)');
await wait(900);
check(await ev(() => window.__trenches.world.time === 0 && !window.__trenches.taRun.go), 'the clock waits for the first move');
check((await page.textContent('#hudYear')).startsWith('TIME ATTACK'), 'the HUD says TIME ATTACK');
await page.keyboard.down('ArrowRight'); await wait(1200); await page.keyboard.up('ArrowRight');
check(await ev(() => window.__trenches.taRun.go && window.__trenches.world.time > 0.8), 'moving starts the clock');
await ev(() => { const w = window.__trenches.world; w.p.hurt = 1e9; const d = w.ents.find((e) => e.t === 'stall'); w.p.x = d.x + 10; w.p.y = d.y; w.p.vy = 0; });
check(await until(() => window.__trenches.state === 'drop', 5000), 'the run ends at the stall');
check((await page.textContent('#dropK')) === 'TIME ATTACK' && /First time/.test(await page.textContent('#dropResult')), 'the drop screen is the Time Attack result');
check(await ev(() => window.__trenches.boardLog.includes('chapter_1')), 'the time goes to that year\'s speedrun board (chapter_1)');
const t1 = await ev(() => window.__trenches.save.best[1].fastest);
await until(() => !window.__trenches.tallyPending, 6000); await ev(() => { if (window.__trenches.initialsOn) window.__trenches.confirmInitials(); }); await wait(150);
await page.keyboard.press('Enter');
check(await until(() => window.__trenches.state === 'ta', 3000), 'NEXT goes back to the Time Attack picker');
check(await ev(() => document.querySelector('#taGrid .chap .tag').textContent.includes('GHOST · YOU')), 'that run is now your ghost');
// race it: the split shows on the LCD
await page.click('#taGrid .chap >> nth=0'); await until(() => window.__trenches.state === 'play', 3000); await wait(300);
check(await ev(() => window.__trenches.taRun.ghostBy === 'YOU' && !!window.__trenches.world.ghost), 'the second run races your ghost');
await until(() => window.__trenches.world.freeze <= 0, 2000);   // the world runs again, the year card is still up
await ev(() => { const w = window.__trenches.world, n = w.ents.find((e) => e.t === 'npc'); w.p.x = n.x - 20; w.p.y = n.y + 1; w.p.vx = w.p.vy = 0; }); await wait(250);   // stand by the Church guy
const npcNear = () => ev(() => { const w = window.__trenches.world, p = w.p, close = w.ents.filter((e) => e.t === 'npc' && Math.abs(p.x - e.x) < 46 && Math.abs(p.y - e.y) < 30); return { card: w.ui.cardLeft(), close: close.length, talking: close.filter((e) => e.near).length }; });
const under = await npcNear(); await shot('91-time-attack-card');
check(under.card > 0 && under.close > 0 && under.talking === 0, `no NPC speech under the year card (card ${under.card.toFixed(1)} s, ${under.close} NPC close, ${under.talking} talking)`);
await until(() => window.__trenches.world.ui.cardLeft() <= 0, 3000); await wait(200);
const after = await npcNear();
check(after.close > 0 && after.talking === after.close, `once the card leaves, a nearby NPC talks (${after.talking}/${after.close})`);
await page.keyboard.down('ArrowRight'); await wait(1500);
const hudT = await page.textContent('#hudTime'); await page.keyboard.up('ArrowRight');
check(/[−+]\d+\.\d/.test(hudT) && await ev(() => /ahead|behind/.test(document.getElementById('hudTime').className)), `the TIME cell shows the live split, coloured (${hudT})`);
check((await page.textContent('#hudExtra')).includes('GHOST · YOU'), 'the LCD names the ghost');
await shot('91-time-attack');
await ev(() => window.__trenches.startLevel(0)); await until(() => window.__trenches.state === 'play', 3000);   // restart keeps the mode
check(await ev(() => !!window.__trenches.taRun && window.__trenches.world.time === 0), 'restarting stays in Time Attack, straight into play');
await page.keyboard.press('Escape'); await wait(200); await page.click('#btnQuit');
check(await until(() => window.__trenches.state === 'ta', 3000), 'quitting from pause goes back to the picker');
check(await ev((t) => window.__trenches.save.best[1].fastest === t, t1), 'a quit run changes no record');
await page.click('#btnTaBack'); check(await until(() => window.__trenches.state === 'modes', 3000), 'Back returns to Modes');

// ---- Daily Challenge ----
await page.click('#modeGrid .daily');
check(await until(() => window.__trenches.state === 'play', 3000), 'Daily Challenge goes straight into play with today\'s twist');
check(await ev(() => !!window.__trenches.dailyRun && window.__trenches.world.twist === window.__trenches.dailyRun.twist.key), 'the twist is on');
await ev(() => { const w = window.__trenches.world, d = w.ents.find((e) => e.t === 'stall'); if (w.mboss) w.mboss.beaten = true; d.hidden = false; w.p.hurt = 1e9; w.p.x = d.x + 10; w.p.y = d.y; w.p.vy = 0; });
await until(() => window.__trenches.state === 'drop', 5000);
check(await ev(() => window.__trenches.boardLog.includes('daily')), 'a daily clear goes to the daily board');
await page.click('#btnNext');
check(await until(() => window.__trenches.state === 'modes', 3000), 'it returns to Modes');

// ---- 1v1 Hoops ----
await page.click('#modeGrid .hoops');
check(await until(() => window.__trenches.state === 'gulag' && !!window.__trenches.court, 3000), '1v1 Hoops starts THE COURT');
check(await ev(() => window.__trenches.court.foe === 'THE ROOKIE' && window.__trenches.hoops.rung === 0), 'rung 1 is THE ROOKIE');
await wait(600); await shot('92-hoops');
const winMatch = () => ev(() => { const c = window.__trenches.court; c.won = true; c.phase = 'end'; c.phaseT = 0.05; });
for (let k = 0; k < 4; k++) { await winMatch(); await until((k) => window.__trenches.hoops && window.__trenches.hoops.streak === k + 1, 3000, k); }
check(await ev(() => window.__trenches.hoops.rung === 4 && window.__trenches.court.foe === 'THE ALGORITHM'), 'each win climbs a rung: four wins reach THE ALGORITHM');
check(await ev(() => window.__trenches.court.skill > 0.85 && window.__trenches.court.speed > 1), 'the boss bot is faster and better');
check((await page.textContent('#hudScore')) === '4' && (await page.textContent('#hudExtra')) === 'STREAK', 'the LCD shows the streak');
await ev(() => { const c = window.__trenches.court; c.won = false; c.phase = 'end'; c.phaseT = 0.05; });
check(await until(() => window.__trenches.state === 'hoopsOver', 3000), 'a loss ends the run');
check(await ev(() => window.__trenches.save.hoops.best === 4 && window.__trenches.boardLog.includes('hoops_streak')), 'the streak is saved and sent to the hoops_streak board');
check(/New best streak/.test(await page.textContent('#hoopsHead')), 'a new best is announced');
await page.click('#btnHoopsAgain');
check(await until(() => window.__trenches.state === 'gulag' && window.__trenches.hoops.streak === 0, 3000), 'Run it back starts a new ladder');
await page.keyboard.press('Escape');
check(await until(() => window.__trenches.state === 'hoopsOver', 3000), 'Escape leaves the ladder');
await page.click('#btnHoopsBack');
check(await until(() => window.__trenches.state === 'modes', 3000), 'and Modes is one tap away');

// ---- story is unchanged ----
await page.click('#modeGrid .story');
check(await until(() => window.__trenches.state === 'story', 3000), 'Story starts with its story card');
check(await ev(() => !window.__trenches.taRun && !window.__trenches.dailyRun && !window.__trenches.hoops), 'no mode leaks into the story');
const visible = await ev(() => ['modes', 'ta', 'hoopsOver'].map((id) => document.getElementById(id).innerText).join(' '));
check(!/\b(crypto|bitcoin|nft|token|wallet|airdrop|blockchain|gas|fud|transaction|telegram)s?\b/i.test(visible), 'no banned words on the mode screens');
await finish();
