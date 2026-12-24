// Node: the dialogue queue (src/talk.js): lines finish, one at a time, warnings first, stale ones dropped.
import { Talk, readTime } from '../src/talk.js';
let failed = 0; const check = (ok, l) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${l}`); if (!ok) failed++; };
const tick = () => new Promise((r) => setTimeout(r, 0));
const make = (dur = () => 0) => { const said = []; let on = false; const ui = { say: (w, t) => { said.push(t); return Promise.resolve(dur(t)); }, voiceOn: () => on, hush: () => { ui.hushed = (ui.hushed || 0) + 1; } }; return { T: new Talk(ui), said, ui, ext: (v) => { on = v; } }; };
const run = (T, s, x = 0) => { for (let i = 0; i < Math.round(s * 60); i++) T.update(1 / 60, x); };

check(readTime('Hi') === 2 && Math.abs(readTime('x'.repeat(50)) - 4.2) < 1e-9, 'reading time: at least 2 s, then 1.2 s + 0.06 s a letter');
{ const { T, said } = make(); T.add({ who: 'me', text: 'one', x: 0 }); T.add({ who: 'me', text: 'two', x: 0 });
  check(said.length === 1 && T.cur.text === 'one', 'the first line starts at once, the second waits');
  await tick(); run(T, 1.9); check(T.cur && T.cur.text === 'one', 'it is still there just before its reading time ends'); run(T, 0.6); check(T.cur.text === 'two', 'then the next one starts'); }
{ const { T } = make(() => 6); T.add({ who: 'me', text: 'long voice', x: 0 }); await tick(); run(T, 5.8); check(!!T.cur, 'a line stays as long as its voice clip'); run(T, 0.4); check(!T.cur, '…and leaves when the clip ends'); }
{ const { T, said } = make(); T.add({ who: 'a', text: 'now', x: 0 }); T.add({ who: 'a', text: 'story', x: 0 }); T.add({ who: 'me', text: 'warning', x: 0, first: true }); await tick();
  check(T.cur.text === 'now', 'a warning never cuts off the line being spoken'); run(T, 2.5); check(said[1] === 'warning', 'but it goes ahead of waiting story lines'); }
{ const { T, said } = make(), src = {}; let dropped = 0; T.add({ who: 'a', text: 'now', x: 0 }); T.add({ who: 'b', text: 'stale', x: 0, src, dropped: () => dropped++ }); await tick(); run(T, 3, 26 * 16);
  check(said.length === 1 && dropped === 1, 'a waiting line is dropped once you are 25+ tiles away'); }
{ const { T, said } = make(); T.talk(['l1', 'l2'].map((text) => ({ who: 'a', text, x: 0 }))); await tick(); run(T, 5, 60 * 16); check(said.join() === 'l1,l2', 'a conversation that has started is finished, however far you run'); }
{ const { T, said, ext } = make(); ext(true); T.add({ who: 'me', text: 'wait', x: 0 }); run(T, 1); check(!said.length, 'a voice from elsewhere is not cut off'); ext(false); run(T, 0.3); check(said.length === 1, 'the line starts once it ends'); }
{ const { T, ui } = make(); T.add({ who: 'me', text: 'one', x: 0 }); T.add({ who: 'me', text: 'two', x: 0 }); T.clear(); check(!T.cur && !T.q.length && ui.hushed === 1, 'an arena clears the queue and stops the voice'); }
{ const { T } = make(); let again = 0; T.add({ who: "me", text: "one", x: 0 }); T.talk([1, 2].map((i) => ({ who: "a", text: "w" + i, x: 0, dropped: () => again++ }))); T.clear(); check(again === 1, "someone cleared before speaking may start again later"); }
{ const { T } = make(); let started = 0; T.add({ who: 'a', text: 'gift', x: 0, start: () => started++ }); check(started === 1, 'a line can do something as it starts (the gift)'); }
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed'); process.exit(failed ? 1 : 0);
