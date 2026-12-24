// Scenes, moments, traffic and the chase (src/scenes.js), on the rebuilt 2021.
import { start } from './lib.mjs';
const old = { 1: { coins: 20, time: 40, deaths: 0, fastest: 33 } };
const T = await start({ save: { unlocked: 7, best: old, badges: { 1: { steady: true } }, tutorialDone: true } });
const { page, ev, wait, until, check, finish, skipStory, shot } = T;
check(await ev(() => { const s = window.__trenches.save; return s.best[1].coins === 20 && !s.best[1].fastest && s.badges[1].steady && s.layout[1] === 2; }), 'a rebuilt year drops its old times but keeps coins and badges');
await ev(() => window.__trenches.chapters());
check(!(await page.textContent('#chapterGrid')).includes('NaN'), 'the chapter card copes with a missing time');
const play = async (o) => { await ev((o) => window.__trenches.startLevel(0, o || {}), o); await skipStory(); await until(() => window.__trenches.state === 'play'); await wait(150); };
const tp = (x, y) => ev(([x, y]) => { const w = window.__trenches.world, p = w.p; p.x = x * 16; p.y = y * 16 - 15; p.vx = p.vy = 0; p.dead = 0; p.hurt = 0; w.recN = 0; w.freeze = 0; }, [x, y]);
await play();
check(await ev(() => window.__trenches.world.hour.a === ':morning'), '2021 opens in the morning');
await tp(16, 14);
check(await until(() => { const w = window.__trenches.world; return w.ents.filter((e) => e.t === 'scatter').length > 6; }, 3000), 'the prize lands: it rains coins');
await shot('97-prize');
await tp(125, 14); check(await until(() => window.__trenches.world.place?.text === 'SUNDAY' && window.__trenches.world.hour.a === ':day'), 'walking on, it is Sunday and the light has changed');
await tp(104 + 34, 8); check(await until(() => window.__trenches.world.ents.find((e) => e.t === 'bell').rung, 2500), 'the church bell rings when you reach it');
// clean-up of spent coins must never delete a blocked scammer that guards a door
await ev(() => { const w = window.__trenches.world, d = w.ents.find((e) => e.t === 'dm' && e.respawn); window.__d = d; d.dead = true; d.alive = false; d.rt = -5; for (let i = 0; i < 200; i++) w.ents.push({ t: 'scatter', dead: true, x: 0, y: 0, w: 8, h: 8 }); });
await wait(400);
check(await ev(() => { const w = window.__trenches.world; return w.ents.includes(window.__d) && w.ents.length < 260; }), 'clean-up drops spent coins but keeps the scammer that opens a door');
// buses: standing on one carries you, jumping keeps its speed
await tp(345, 14); await ev(() => { const w = window.__trenches.world, b = w.roads[0].buses.filter((b) => b.w === 52).sort((a, b) => a.x - b.x)[0]; w.p.x = b.x + 20; w.p.y = b.y - 15; w.p.vx = w.p.vy = 0; w.p.hurt = 1e9; });
await wait(150); const a = await ev(() => ({ x: window.__trenches.world.p.x, on: window.__trenches.world.p.ride?.t })); await wait(600); const b = await ev(() => window.__trenches.world.p.x);
check(a.on === 'bus' && b - a.x > 20, `a bus carries you (${Math.round(b - a.x)} px)`);
await page.keyboard.press('Space'); check(await until(() => { const p = window.__trenches.world.p; return !p.onGround && p.carry > 0; }, 1000), 'a jump off a bus keeps its speed');
// the chase
await play(); await tp(348, 14); await tp(350, 14);
check(await until(() => window.__trenches.world.chase.on, 1500), 'the swarm starts at the bridge');
await tp(382, 14); await wait(300); const v0 = await ev(() => { const w = window.__trenches.world; w.chase.x = w.p.x - 60; return w.p.vibes; });
check(await until((v) => window.__trenches.world.p.vibes < v, 4000, v0), 'standing still, it catches you and costs a vibe');
check(await ev(() => { const w = window.__trenches.world; return w.p.x - w.chase.x > 60; }), '…and falls back, so one mistake is one hit');
await tp(464, 14); check(await until(() => window.__trenches.world.chase.done, 1500), 'past the bridge it gives up');
await tp(470, 14); check(await until(() => window.__trenches.world.hour.a === ':night' && !window.__trenches.world.hour.b), 'night has fallen'); await wait(500); await shot('97-night');
await finish();
