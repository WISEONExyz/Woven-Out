// 2026 finale (walk 2021 you to the stall) + the real airdrop twist.
import { start } from './lib.mjs';
const T = await start({ save: { unlocked: 6, best: {}, tutorialDone: true } });
const { ev, wait, until, check, finish, skipStory, shot } = T;
const TS = 16, floor = 13 * TS + 1;
const tp = (x, y = floor) => ev(([x, y]) => { const w = window.__trenches.world, p = w.p; p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.dead = 0; p.hurt = 0; w.recN = 0; }, [x, y]);
const play = async () => { await ev(() => window.__trenches.startLevel(5)); await skipStory(); await until(() => window.__trenches.state === 'play'); await wait(200); };

// ---- real airdrop: walking past it ----
await play();
check(await ev(() => window.__trenches.world.ents.some((e) => e.t === 'real')), 'a golden CLAIM airdrop sits on a ledge in 2026');
await tp(await ev(() => window.__trenches.world.ents.find((e) => e.t === 'real').x - 8 * 16)); await ev(() => { window.__trenches.world.p.hurt = 999; });
await ev(() => { const w = window.__trenches.world; w.p.x = w.ents.find((e) => e.t === 'real').x + 8 * 16; });
await wait(300);
check(await ev(() => window.__trenches.world.realDrop === 'resisted'), 'walking past it earns Never Fell For It');
// ---- claiming it ----
await play();
const r = await ev(() => { const e = window.__trenches.world.ents.find((e) => e.t === 'real'); return { x: e.x, y: e.y }; });
const c0 = await ev(() => window.__trenches.world.coins);
await tp(r.x - 2, r.y - 4); await wait(300);
check(await ev(() => window.__trenches.world.realDrop === 'claimed'), 'grabbing it: IT WAS REAL');
check((await ev(() => window.__trenches.world.coins)) >= c0 + 50, 'the real airdrop pays +50 sats instead of draining');
await shot('50-real-airdrop');

// ---- finale ----
await play();
await ev(() => { window.__trenches.world.p.hurt = 1e9; });
await tp(await ev(() => window.__trenches.world.escort.trig + 16));
check(await until(() => window.__trenches.world.escort.active && !!window.__trenches.world.kid, 2000), 'entering the arena brings out 2021 you and closes the walls');
check(await ev(() => window.__trenches.world.ents.find((e) => e.t === 'stall').hidden), 'the stall is hidden until he gets there');
// falling inside the closed arena respawns you inside it (never locked out behind the wall)
await ev(() => window.__trenches.world.fall());
await until(() => window.__trenches.world.p.dead <= 0, 4000); await wait(200);
check(await ev(() => { const w = window.__trenches.world; return w.p.x > w.walls[0].x + 16; }), 'a fall inside the finale arena respawns you inside, not behind the wall');
await ev(() => { window.__trenches.world.p.hurt = 1e9; });
// leave the scams up: he walks into the first one and gets scammed, then retries
check(await until(() => window.__trenches.world.kid.st === 'scammed', 15000), 'if you leave a scam in his path he falls for it');
await shot('51-kid-scammed');
check(await until(() => window.__trenches.world.kid.st === 'walk' && window.__trenches.world.kid.x < window.__trenches.world.escort.trig + 2 * 16, 4000), '…and he starts over');
// now clear the path the way a player would: stomp/possess/take the hits (simulated)
await ev(() => { const w = window.__trenches.world; for (const e of w.ents) if (['egg', 'tg', 'dm', 'fake'].includes(e.t) && e.x > w.escort.trig) { e.dead = true; e.alive = false; } });
await wait(400);
await shot('52-kid-walking');
check(await until(() => window.__trenches.world.kid.st === 'wait', 40000), 'with the path clear he reaches the stall and waits for you');
await ev(() => { const w = window.__trenches.world; w.p.x = w.kid.x - 40; });
check(await until(() => window.__trenches.world.kid.st === 'talk', 3000), 'when you catch up, the conversation starts');
await wait(1500);
await shot('53-finale-talk');
check(await until(() => window.__trenches.world.escort.done, 20000), 'the conversation plays out and he fades into light');
check(await ev(() => !window.__trenches.world.ents.find((e) => e.t === 'stall').hidden && window.__trenches.world.walls.every((w) => w.open)), 'the stall appears and the walls open');
await ev(() => { const w = window.__trenches.world, s = w.ents.find((e) => e.t === 'stall'); w.p.x = s.x + 6; w.p.y = s.y; });
check(await until(() => window.__trenches.state === 'drop', 4000), 'walking to the stall finishes the story');
await finish();
