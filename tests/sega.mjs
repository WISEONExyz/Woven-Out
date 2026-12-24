// Sega-style touches: year title card + freeze, stomp combo points, coins scatter + regrab,
// score tally, arcade initials + local high scores, START/SELECT pills, CRT setting, boot logo.
import { start } from './lib.mjs';
const { page, ev, wait, until, check, finish, shot } = await start({ save: { unlocked: 7, best: {}, tutorialDone: true } });

// Boot logo on the first press, PRESS START goes away
check(await ev(() => getComputedStyle(document.getElementById('pressStart')).display !== 'none'), 'PRESS START shows on the title');
await page.mouse.click(5, 5);
check(await ev(() => document.getElementById('boot').classList.contains('on')), 'first press shows the WISE-ONE boot logo');
check(await ev(() => document.getElementById('pressStart').style.visibility === 'hidden'), 'PRESS START hides after the first press (keeping its space, so the menu never moves under a press)');
check(await ev(() => getComputedStyle(document.getElementById('boot')).pointerEvents === 'none'), 'boot logo never blocks clicks');
await wait(1900);

// START on the title starts the game
await page.click('#pauseBtn');
check(await until(() => ['story', 'play'].includes(window.__trenches.state), 3000), 'START on the title starts the game');

// Year title card + freeze
await ev(() => window.__trenches.startLevel(0));
await until(() => window.__trenches.state === 'story', 3000);
for (let i = 0; i < 6 && (await ev(() => window.__trenches.state)) === 'story'; i++) { await ev(() => window.__trenches.advanceStory()); await wait(60); }
await wait(150);
const card = await ev(() => ({ on: document.getElementById('actCard').classList.contains('on'), yr: document.querySelector('#actCard .yr').textContent, act: document.querySelector('#actCard .act').textContent, freeze: window.__trenches.world.freeze }));
check(card.on && card.yr === '2021' && card.act === 'ACT 1', `title card slides in: ${card.yr} · ${card.act}`);
check(card.freeze > 0.5, 'the world holds still under the title card');
await page.keyboard.down('ArrowRight'); await wait(60); await page.keyboard.up('ArrowRight');
check((await ev(() => window.__trenches.world.freeze)) <= 0, 'pressing a direction ends the freeze at once');
await ev(() => window.__trenches.actCard(window.__trenches.world.L));
await shot('sega-card');
// measured inside the page, frame by frame: on a busy machine the screenshot alone can outlast the freeze
const ran = await ev(async () => { const t = window.__trenches, w = t.world; t.actCard(w.L); const t0 = w.time; let n = 0, most = 0; while (w.freeze > 0) { most = Math.max(most, w.time - t0); n++; await new Promise(requestAnimationFrame); } return { n, most }; });
check(ran.n > 3 && ran.most === 0, `the timer does not run during the freeze (${ran.n} frames, ${ran.most} s)`);
await until(() => window.__trenches.world.freeze <= 0, 3000);
check(await ev(() => document.querySelector('#badge #hudYear').textContent.startsWith('2021')), 'the badge shows the year in play');

// Stomp combo points 100 → 200 → 500 → 1000
const pts = await ev(() => {
  const w = window.__trenches.world, out = [];
  for (let i = 0; i < 5; i++) { const s0 = w.score; w.stomp({ x: w.p.x, y: w.p.y, w: 10, h: 10 }, 'TEST', true); out.push(w.score - s0); }
  return out;
});
check(pts.join(',') === '100,200,500,1000,1000', `stomp combo points: ${pts.join(', ')}`);
await ev(() => { window.__trenches.world.combo = 0; });

// Sats scatter on a hit, then regrab
const sc = await ev(() => { const w = window.__trenches.world; w.coins = 10; w.p.hurt = 0; w.p.vibes = 3; w.hurt('test'); return { coins: w.coins, flying: w.ents.filter((e) => e.t === 'scatter' && !e.dead).length, hits: w.hits }; });
check(sc.coins === 0 && sc.flying === 10 && sc.hits === 1, `a hit scatters the coins (${sc.flying} flying, hits=${sc.hits})`);
await wait(700);
const back = await ev(() => { const w = window.__trenches.world; for (const e of w.ents) if (e.t === 'scatter') { e.x = w.p.x; e.y = w.p.y; } return new Promise((r) => setTimeout(() => r(w.coins), 200)); });
check(back >= 8, `touching scattered coins gives them back (${back}/10)`);
await ev(() => { window.__trenches.world.p.hurt = 6; }); // no new hits while we wait
await wait(3300);
check(await ev(() => !window.__trenches.world.ents.some((e) => e.t === 'scatter' && !e.dead)), 'scattered coins vanish after 3 s');

// LCD shows score and the number of coins
const lcd = await ev(() => ({ sats: document.getElementById('hudSats').textContent, score: document.getElementById('hudScore').textContent, w: window.__trenches.world }));
check(/^\d+$/.test(lcd.sats) && /^\d+$/.test(lcd.score) && +lcd.score >= 2800, `LCD shows SATS ${lcd.sats} and SCORE ${lcd.score}`);

// START pauses, START resumes; SELECT pauses too
await page.click('#pauseBtn'); check((await ev(() => window.__trenches.state)) === 'pause', 'START pauses');
check(await ev(() => { const m = document.getElementById('pause').getBoundingClientRect(), z = document.getElementById('bezel').getBoundingClientRect(); return m.left >= z.left && m.right <= z.right && m.top >= z.top && m.bottom <= z.bottom; }), 'on desktop the pause menu is inside the screen');
await page.click('#pauseBtn'); check((await ev(() => window.__trenches.state)) === 'play', 'START resumes');
await page.click('#selectBtn'); check((await ev(() => window.__trenches.state)) === 'pause', 'SELECT pauses during play');
await page.click('#pauseBtn');

// Keyboard lights up the shell buttons
await page.keyboard.down('ArrowRight'); await wait(50);
check(await ev(() => document.querySelector('[data-touch=right]').classList.contains('press')), 'keyboard presses light up the D-pad');
await page.keyboard.up('ArrowRight');

// Score tally + initials at the stall
await ev(() => { const w = window.__trenches.world; w.coins = 7; w.hits = 0; w.time = 5; w.ui.levelDone(w); });
await until(() => window.__trenches.state === 'drop', 4000);
check(await ev(() => document.getElementById('dropTally').textContent.includes('NO-HIT BONUS')), 'the tally lists the bonuses');
check(await until(() => window.__trenches.initialsOn, 8000), 'a new high score asks for 3-letter initials');
await shot('sega-tally');
const exp = await ev(() => window.__trenches.world.totalScore);
check(exp === (await ev(() => window.__trenches.world.score)) + 700 + 5000 + 5000 + (await ev(() => window.__trenches.world.nfts.length * 1000)), `tally total adds up (${exp})`);
check((await ev(() => document.getElementById('tlT').textContent)) === String(exp), 'the counted-up total matches');
await page.keyboard.press('ArrowUp'); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
const hs = await ev(() => ({ on: window.__trenches.initialsOn, t: window.__trenches.save.hiscores[1], best: window.__trenches.save.scores[1], txt: document.getElementById('hiscores').textContent }));
check(!hs.on && hs.t?.[0]?.n === 'XIS' && hs.t[0].s === exp, `initials saved: ${hs.t?.[0]?.n} ${hs.t?.[0]?.s}`);
check(hs.best === exp && hs.txt.includes('XIS'), 'high-score table shows the entry');
check((await ev(() => window.__trenches.state)) === 'drop', 'Enter on the last letter confirms, it does not skip the stall');

// Leaving the stall mid-tally still saves the high score, and no initials prompt follows you into the next level
await ev(() => window.__trenches.startLevel(0)); await until(() => ['story', 'play'].includes(window.__trenches.state), 4000);
await ev(() => { window.__trenches.advanceStory(); window.__trenches.advanceStory(); window.__trenches.advanceStory(); });
await until(() => window.__trenches.state === 'play', 4000);
await ev(() => { const w = window.__trenches.world; w.score = 99000; w.coins = 3; w.hits = 0; w.time = 5; w.ui.levelDone(w); });
await until(() => window.__trenches.state === 'drop', 4000);
await ev(() => window.__trenches.startLevel(0));   // straight on, before the count-up finishes
await wait(2500);
const left = await ev(() => ({ on: window.__trenches.initialsOn, top: window.__trenches.save.hiscores[1]?.[0], state: window.__trenches.state }));
check(!left.on && left.top?.s > 99000 && left.top.n === 'XIS', `leaving mid-tally saves the score under your initials (${left.top?.n} ${left.top?.s}) and leaves no prompt open`);

// CRT scanlines setting
check(await ev(() => document.body.classList.contains('crt')), 'CRT scanlines on by default');
await ev(() => { const c = document.getElementById('setCrt'); c.checked = false; c.onchange(); });
check(await ev(() => !document.body.classList.contains('crt') && window.__trenches.save.crt === false), 'CRT toggle turns scanlines off and saves');

await finish();
