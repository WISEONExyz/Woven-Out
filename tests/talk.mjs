// Dialogue you can follow while moving, and goals up front: lines finish after you run on, one at a time, stale ones drop;
// the goals card (shown after the story, skipped on Restart and in Time Attack) and its live copy in the pause menu.
import { start } from './lib.mjs';
const T = await start({ save: { unlocked: 7, best: {}, tutorialDone: true } });
const { page, ev, wait, until, check, finish, skipStory, shot } = T;
const G = (fn, a) => ev(fn, a);
const tp = (x, y = 14) => G(([x, y]) => { const w = window.__trenches.world, p = w.p; p.x = x * 16; p.y = y * 16 - 15; p.vx = p.vy = 0; p.dead = 0; p.hurt = 1e6; w.recN = 0; w.freeze = 0; }, [x, y]);
const quiet = () => G(() => { const w = window.__trenches.world; w.talk.clear(); w.ents = w.ents.filter((e) => !['egg', 'dm', 'tg'].includes(e.t)); });

// ---- the goals card ----
await G(() => window.__trenches.startLevel(1));
for (let i = 0; i < 8 && !(await G(() => document.getElementById('story').classList.contains('asks'))); i++) { await page.keyboard.press('Space'); await wait(320); }   // (the very first press only wakes the handheld)
const card = await G(() => ({ st: window.__trenches.state, on: getComputedStyle(document.getElementById('storyGoals')).display, tx: getComputedStyle(document.getElementById('storyText')).display, t: document.getElementById('storyGoals').textContent }));
check(card.st === 'story' && card.on === 'grid' && card.tx === 'none', 'after the three story cards, the goals card shows');
check(/Reach the stall/.test(card.t) && /Find 3 lost artworks/.test(card.t) && /2 lost artworks in this run/.test(card.t) && (card.t.match(/Optional/g) || []).length === 2, `it says how to finish, and what is optional ("${card.t}")`);
await wait(1800); await shot('99-goals');
await wait(300); await page.keyboard.press('Space'); check(await until(() => window.__trenches.state === 'play', 2000) && await G(() => getComputedStyle(document.getElementById('story')).display === 'none'), 'one more press starts the year, and the card is gone');

// ---- a line finishes after you run on ----
await until(() => window.__trenches.world.ui.cardLeft() === 0, 4000); await quiet();
const nx = await G(() => Math.round(window.__trenches.world.ents.find((e) => e.t === 'npc' && e.d.name === 'The Legend').x / 16));
const c0 = await G(() => window.__trenches.world.coins);
await tp(nx - 1); check(await until(() => { const c = window.__trenches.world.talk.cur; return !!c && c.name === 'The Legend'; }, 2000), 'near a friend, their line starts');
check(await G(() => !window.__trenches.world.caption()), '…in their bubble, not in the caption strip');
await tp(nx + 8);
check(await until(() => { const w = window.__trenches.world, c = w.caption(); return !!c && c.name === 'The Legend' && w.capH > 0; }, 1000), 'run on: the same line moves to the caption strip'); await shot('99-caption');
check(await until(() => { const c = window.__trenches.world.caption(); return !!c && c.i === 1; }, 12000), 'the friend finishes: the second line follows');
check((await G(() => window.__trenches.world.coins)) >= c0 + 25, 'and the gift arrives with it');
const end = await G(() => { const c = window.__trenches.world.talk.cur; return c.end - c.t; });
check(end > 1.2, `the second line has its time too (${end.toFixed(1)} s left)`);
check(await until(() => !window.__trenches.world.talk.cur, 12000), 'then the strip empties'); await tp(nx - 1); await wait(500);
check(await G(() => !window.__trenches.world.talk.cur), 'coming back does not start the lines again');

// ---- one at a time; what you have left far behind is dropped ----
await quiet(); await G(() => { const w = window.__trenches.world; w.speak({ who: 'me', name: 'You', text: 'First line, long enough to stay a while', x: w.p.x }); w.speak({ who: 'me', name: 'You', text: 'Second line', x: w.p.x }); });
check(await G(() => { const t = window.__trenches.world.talk; return /First/.test(t.cur.text) && t.q.length === 1; }), 'two lines: the second waits for the first');
await tp(nx + 40); check(await until(() => { const t = window.__trenches.world.talk; return !t.cur && !t.q.length; }, 6000), 'a waiting line from 25+ tiles back is dropped');

// ---- teaching signs show at once ----
await quiet(); const sg = await G(() => { const w = window.__trenches.world, e = w.ents.find((e) => e.t === 'sign' && /Speakers/.test(e.raw)); w.speak({ who: 'me', name: 'You', text: 'A story line that is being told right now', x: e.x }); return Math.round(e.x / 16); });
await tp(sg - 1); await wait(250);
check(await G(() => { const w = window.__trenches.world, e = w.ents.find((e) => e.t === 'sign' && /Speakers/.test(e.raw)); return e.near && !e.story && /story line/.test(w.talk.cur.text) && w.talk.q[0].src === e; }), 'a teaching sign shows its text at once, and its voice waits for the line being told'); await shot('99-sign-and-caption');

// ---- pause: live progress; "Seal ready" once ----
await quiet(); const rows = () => G(() => [...document.querySelectorAll('#pauseGoals .g')].map((e) => e.textContent + (e.classList.contains('ok') ? ' ✓' : '')));
await page.keyboard.press('Escape'); await wait(200); const a = await rows(); await shot('99-pause');
check(a.length === 3 && /0\/3/.test(a[1]) && /not yet/.test(a[2]), `the pause menu lists the goals (${a.join(' | ')})`);
await page.keyboard.press('Escape'); await G(() => { const w = window.__trenches.world; w.nfts.push(0, 1); w.weave.rows.push(4, 4); }); await tp(sg + 6);
check(await until(() => [...document.querySelectorAll('.toast')].some((t) => /Seal ready/.test(t.textContent)), 2000), 'meeting the seal\'s requirement says so');
await page.keyboard.press('Escape'); await wait(200); const b = await rows(); check(/2\/3/.test(b[1]) && /ready ✓/.test(b[2]), `and the pause menu follows (${b.slice(1).join(' | ')})`);

// ---- skipped on Restart and in Time Attack; arenas clear the queue ----
await page.click('#btnRestart'); for (let i = 0; i < 3; i++) { await wait(320); await page.keyboard.press('Space'); }
check(await until(() => window.__trenches.state === 'play', 1000), 'Restart chapter: no goals card again');
await G(() => window.__trenches.startLevel(1, { skipStory: true })); check(await G(() => window.__trenches.state === 'play'), 'straight into play: no goals card');
await G(() => window.__trenches.startLevel(2)); await skipStory(); await until(() => window.__trenches.state === 'play'); await quiet();
await G(() => { const w = window.__trenches.world; w.speak({ who: 'me', name: 'You', text: 'Still talking as the walls close' }); }); await tp((await G(() => window.__trenches.world.boss.trig / 16)) + 1);
check(await until(() => window.__trenches.world.boss.active && !window.__trenches.world.talk.cur, 2000), 'THE SPACE: the walls close and the queue is empty');
await finish();
