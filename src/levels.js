// The six chapters of WiseOne's crypto journey, 2021 → 2026.
// Tiles: '#' ground, '=' one-way plank, '^' red candles (spikes).
// Entities (picked up in x order): S start, o coin, O big coin, f phishing link (fake FREE GIFT), H vibe (heart), C checkpoint,
// F fake handle, E scam DM, T Telegram trader, N npc, ! sign, D drop stall, R rug tile, P pump rocket,
// b AIR balloon, g grandma token, n music note, G gas gate, M moving plank, B boss trigger,
// X FUD block, K/k block-time platform, I Impersonator start, V scammers-only door, U lesson door, Y lost artwork,
// Z the real gift, Q finale trigger, W sealed .seun vault, J scam message (Seal decrypts), L fake golden plank, h hidden plank (Seal reveals).

export const H = 17;

class Builder {
  constructor(w) { this.w = w; this.ins = []; this.meta = {}; this.g = Array.from({ length: H }, () => Array(w).fill(' ')); }
  set(x, y, c) { if (x >= 0 && x < this.w && y >= 0 && y < H) this.g[y][x] = c; return this; }
  ground(x0, x1, h = 3) { for (let x = x0; x <= x1; x++) for (let y = H - h; y < H; y++) this.set(x, y, '#'); return this; }
  plat(x, y, w, c = '=') { for (let i = 0; i < w; i++) this.set(x + i, y, c); return this; }
  coins(x, y, n, c = 'o') { for (let i = 0; i < n; i++) this.set(x + i, y, c); return this; }
  arc(x, y, n) { for (let i = 0; i < n; i++) this.set(x + i, y - Math.round(Math.sin((i / (n - 1)) * Math.PI) * 2), 'o'); return this; }
  put(x, y, c) { return this.set(x, y, c); }
  block(x0, y0, x1, y1, c = '#') { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) this.set(x, y, c); return this; }
  // open n empty columns at x (everything from x on moves right): new sections go in without renumbering the old layout
  // anything added with add() / say() / gate() before moves along with it
  insert(x, n) {
    for (const r of this.g) r.splice(x, 0, ...Array(n).fill(' ')); this.w += n; if (this.kept) this.ins.push([x, n]);
    const mv = (v) => (v >= x ? v + n : v);
    for (const list of Object.values(this.meta)) for (const o of list) { for (const k of ['x', 'x0', 'x1']) if (o[k] !== undefined) o[k] = mv(o[k]); if (o.path) o.path = o.path.map(([a, y]) => [mv(a), y]); }
    return this;
  }
  // from here on insert() is remembered: at(old column) = new column (insert right to left, in old columns)
  keep() { this.kept = true; return this; }
  at(x) { return x + this.ins.reduce((s, [q, n]) => s + (x >= q ? n : 0), 0); }
  add(kind, ...list) { (this.meta[kind] ||= []).push(...list); return this; }           // canvases, beams, scenes, decor… (see scenes.js)
  say(x, y, text) { return this.set(x, y, '!').add('_signs', { x, y, text }); }              // a sign that carries its own text
  toll(x, y, fee) { return this.set(x, y, 'G').add('_gates', { x, y, fee }); }
  // the texts of every sign (or fee of every gate) in map order: new ones carry theirs, the others come from the old list
  _merge(ch, key, val, old) { const out = [], q = [...old]; for (let x = 0; x < this.w; x++) for (let y = 0; y < H; y++) if (this.g[y][x] === ch) { const m = (this.meta[key] || []).find((o) => o.x === x && o.y === y); out.push(m ? m[val] : q.shift()); } return out; }
  signs(old) { return this._merge('!', '_signs', 'text', old); }
  gates(old) { return this._merge('G', '_gates', 'fee', old); }
  // everything declared with add(), scenes sorted, ready to spread into a level
  extras() { const { _signs, _gates, ...m } = this.meta; if (m.scenes) m.scenes.sort((a, b) => a.x - b.x); for (const k of ['storm', 'chase', 'live']) if (m[k]) m[k] = m[k][0]; return m; }
  rows() { return this.g.map((r) => r.join('')); }
}

const THEMES = {
  btc: { dark: 0.1, darkCol: '#1a0826', dust: '#ffd8a0', amb: 'fire', props: ['palm', 'lamp', 'bus', 'bush', 'umbrella'], ground: { body: '#54283a', edge: '#ffc24a', edge2: '#d8562c', accent: '#2fae8a', plank: '#d08a4a', plank2: '#8a4a2a' }, music: { root: 220, tempo: 0.16, scale: [0, 2, 4, 7, 9] } },
  tezos: { dark: 0.18, darkCol: '#041030', dust: '#c8f0ff', amb: 'confetti', props: ['lamp', 'bush', 'bus'], ground: { body: '#1c3a72', edge: '#8ae8ff', edge2: '#2c7be5', accent: '#ffd34a', plank: '#9ad0f8', plank2: '#3a78c0' }, music: { root: 247, tempo: 0.15, scale: [0, 2, 4, 5, 7, 9, 11] } },
  setup: { dark: 0.24, darkCol: '#0c0424', dust: '#f0c0ff', amb: 'sparks', props: ['lamp', 'bush'], ground: { body: '#361a5e', edge: '#d884ff', edge2: '#8030d8', accent: '#ff5fa2', plank: '#b07ae8', plank2: '#5a2a9a' }, music: { root: 196, tempo: 0.13, scale: [0, 3, 5, 6, 7, 10] } },
  air: { dark: 0, darkCol: '#1a3a5a', pit: '#0c3040', dust: '#fff6d8', amb: 'pollen', props: ['palm', 'bush', 'umbrella'], ground: { body: '#6a4438', edge: '#f0c868', edge2: '#a8622e', accent: '#2f9a8a', plank: '#d8b890', plank2: '#8a6448' }, music: { root: 262, tempo: 0.17, scale: [0, 2, 4, 7, 9] } },
  chains: { dark: 0.2, darkCol: '#04082a', dust: '#d0e0ff', amb: 'blocks', props: ['lamp', 'server', 'bush'], ground: { body: '#202e66', edge: '#84b0ff', edge2: '#3a5ad8', accent: '#ffd66a', plank: '#a8bcf0', plank2: '#5468b0' }, music: { root: 233, tempo: 0.14, scale: [0, 2, 3, 5, 7, 10] } },
  cyber: { dark: 0.26, darkCol: '#010f0a', dust: '#c8ffe0', amb: 'matrix', props: ['server', 'lamp'], ground: { body: '#0f4030', edge: '#5affa0', edge2: '#1f9a5c', accent: '#f2b705', plank: '#6af0b0', plank2: '#1a8a5c' }, music: { root: 208, tempo: 0.13, scale: [0, 3, 5, 7, 10] } },
};
THEMES.future = { ...THEMES.cyber, dark: 0.08, darkCol: '#1a0820', dust: '#ffe8b0', amb: 'sparks', props: ['lamp'],
  ground: { body: '#4a2030', edge: '#ffcf2e', edge2: '#1f8a48', accent: '#e02a38', plank: '#f2b705', plank2: '#c8102e' } };
for (const [k, t] of Object.entries(THEMES)) t.key = k;   // used to pick the generated music loop
// each theme's painted world (sky, skyline, live details) is in scenery.js, by key


// 2021, morning to night: the market where the ₦2,000 lands, church that Sunday, the rooftops at sunset, the bridge, then a quiet stall.
const PEOPLE = ['npc_host', 'npc_grandma', 'npc_mystic', 'npc_legend', 'npc_ape'];   // background crowd
const MEM = (k) => ({ ...THEMES[k].music, tempo: THEMES[k].music.tempo * 1.05 });            // a year's own tune, remembered
function L1() {
  const b = new Builder(356);
  // THE MARKET (morning): awnings to climb, the prize at column 15, the first fake handles
  b.ground(0, 44).put(2, 13, 'S').put(5, 13, '!').coins(8, 13, 4).put(19, 13, '!').plat(23, 11, 4).coins(23, 10, 4).plat(29, 9, 4).coins(29, 8, 4).plat(35, 11, 4).coins(35, 10, 4).put(33, 13, 'N');
  b.ground(48, 78).coins(45, 11, 3).put(50, 13, '!').put(56, 13, 'F').put(61, 13, 'F').ground(65, 68, 5).coins(65, 11, 4).put(71, 13, 'C').put(74, 13, '!');
  // CHURCH (Sunday, bright): up the front to the bell
  b.ground(82, 128).coins(79, 11, 3).put(86, 13, 'N').plat(93, 11, 3).plat(97, 8, 4).coins(97, 7, 4).plat(102, 8, 5).plat(109, 6, 3).put(110, 4, 'Y');
  b.put(112, 13, '!').plat(118, 13, 2, '^').put(121, 13, 'H').put(122, 13, '!').block(125, 11, 126, 13, 'X').put(128, 13, 'C');
  // THE ROOFTOPS (sunset): up a scaffold, then roof to roof with washing lines between
  b.ground(129, 137).plat(133, 11, 3).ground(138, 149, 8).coins(141, 8, 4).put(146, 8, 'F');
  b.ground(153, 163, 10).coins(150, 5, 3).put(155, 6, 'C').plat(158, 6, 2, '^').put(161, 6, '!');
  b.ground(169, 179, 9).coins(165, 4, 3).block(173, 6, 174, 7).put(177, 7, 'F');
  b.plat(181, 7, 3).coins(181, 6, 3).plat(186, 5, 3).put(187, 2, 'Y').put(182, 3, 'O').plat(191, 7, 3);
  b.ground(196, 208, 11).coins(198, 5, 3).put(201, 5, 'F').put(205, 5, 'F');
  // the first scammers-only door, on the last roof: a wall to the sky with a red door in it
  b.ground(212, 232, 9).put(213, 7, 'C').put(214, 7, '!').put(217, 4, 'E').coins(215, 6, 2).block(221, 0, 221, 3).put(221, 7, 'V').coins(223, 6, 3).put(228, 7, 'F');
  // THE BRIDGE (dusk): two stretches of moving traffic with the toll plaza between them; the whole internet is behind you
  b.ground(233, 243).put(235, 13, 'C').put(238, 13, '!');
  b.coins(247, 11, 4).coins(255, 10, 4).coins(263, 11, 4);
  b.ground(272, 277).put(274, 13, 'C').coins(273, 11, 3);
  b.coins(281, 11, 4).coins(289, 10, 4).coins(297, 11, 4);
  // NIGHT: nobody chasing, nobody buying
  b.ground(306, 355).put(309, 13, 'C').put(312, 13, 'H').plat(319, 11, 3).plat(323, 8, 3).put(324, 6, 'Y').coins(329, 13, 5).put(338, 13, '!').put(342, 13, 'W').put(347, 13, 'D');
  // four more stretches, inserted right to left so the columns above keep their old numbers (Y21 maps old to new)
  let X = 306; b.insert(X, 46);  // "Rush hour": one more plaza, then the longest and fastest road, with gantries overhead and DMs in the lane
  b.ground(X, X + 5).put(X + 2, 13, 'C').put(X + 4, 13, 'H');
  b.coins(X + 10, 11, 3).block(X + 16, 6, X + 17, 9).put(X + 22, 8, 'E').coins(X + 24, 10, 4).block(X + 29, 6, X + 30, 9).put(X + 36, 8, 'E').coins(X + 38, 11, 4);
  X = 196; b.insert(X, 44);      // "Top of the city": the highest roof of the year, a long fall through coins, then chimney tops
  b.ground(X + 1, X + 9, 12).put(X + 4, 4, 'F').put(X + 7, 4, 'F').ground(X + 13, X + 19, 13).coins(X + 10, 2, 3).put(X + 16, 2, 'O');
  for (let y = 4; y < 10; y++) b.put(X + 21, y, 'o');
  b.ground(X + 20, X + 28, 6).put(X + 23, 10, 'C').put(X + 26, 10, 'F').ground(X + 31, X + 32, 7).ground(X + 35, X + 36, 9).ground(X + 39, X + 40, 10).coins(X + 31, 8, 2).coins(X + 35, 6, 2).coins(X + 39, 5, 2);
  X = 129; b.insert(X, 30);      // "Canoes": the quiet way across the lagoon, all timing and no enemies
  b.ground(X, X + 2).put(X + 5, 14, 'M').put(X + 10, 13, 'M').coins(X + 5, 11, 2).coins(X + 10, 10, 2).plat(X + 14, 12, 3).coins(X + 14, 11, 3).put(X + 20, 14, 'M').put(X + 25, 13, 'M').coins(X + 20, 11, 2).coins(X + 25, 10, 2).ground(X + 29, X + 29);
  X = 76; b.insert(X, 34);       // "The busy end": more stalls, handles working the crowd, carts over the gutter
  b.ground(X, X + 5).put(X + 3, 13, 'F').coins(X + 6, 11, 3).ground(X + 9, X + 18).plat(X + 9, 11, 4).plat(X + 14, 8, 4).coins(X + 14, 7, 4).put(X + 13, 13, 'F').put(X + 16, 13, 'F');
  b.put(X + 20, 12, 'M').put(X + 25, 11, 'M').coins(X + 20, 9, 2).coins(X + 25, 8, 2).ground(X + 28, X + 33).coins(X + 29, 13, 4);
  return b;
}
// old column of 2021 → new column, after the four inserts
const Y21 = (x) => x + (x >= 306 ? 154 : x >= 196 ? 108 : x >= 129 ? 64 : x >= 76 ? 34 : 0);
function L2() {
  const b = new Builder(165);   // + 54 columns of new sections, below
  b.ground(0, 20).put(2, 13, 'S').put(3, 13, '!').put(11, 13, 'N').put(20, 13, '!').plat(21, 14, 5, 'R');
  b.ground(26, 50).put(27, 13, 'C').coins(28, 13, 6).put(31, 13, '!').put(36, 10, 'E').ground(44, 46, 6).put(48, 13, 'F');
  b.plat(52, 12, 3, 'R').coins(52, 11, 3).plat(57, 11, 3, 'R').coins(57, 10, 3).put(60, 8, 'Y').plat(62, 12, 3, 'R').coins(62, 11, 3).plat(67, 11, 3, 'R').coins(67, 10, 3);
  b.ground(71, 95).put(73, 13, 'C').put(82, 13, '!').block(84, 2, 84, 10).block(88, 2, 88, 10).put(86, 1, 'O').put(87, 3, 'Y').coins(86, 5, 1).coins(86, 8, 1).put(92, 13, 'F');
  b.plat(97, 12, 2);
  b.ground(100, 164).put(101, 13, 'C').plat(105, 11, 3).coins(105, 10, 3).plat(110, 9, 3).coins(110, 8, 3).plat(115, 7, 3).put(116, 5, 'O').put(118, 3, 'Y');
  b.plat(121, 13, 3, '^').put(127, 12, 'H').put(131, 13, 'N').put(136, 10, 'E').put(141, 13, 'F').put(146, 9, 'E').coins(148, 13, 4).put(154, 13, 'W').put(156, 13, 'D');
  // LONGER-YEARS: two scammers-only sections, inserted right to left so the old columns above stay as they were
  let X = 96; b.insert(X, 24);   // "The inbox upstairs": the only gap in a wall to the sky is a door high up
  b.ground(X, X + 23).put(X + 1, 13, 'C').put(X + 2, 13, '!');
  b.plat(X + 4, 10, 3).coins(X + 4, 9, 3).plat(X + 7, 7, 3).put(X + 9, 5, 'E').coins(X + 10, 3, 2);
  b.block(X + 13, 5, X + 13, 13).put(X + 13, 4, 'V').block(X + 13, 0, X + 13, 0);
  b.coins(X + 16, 12, 3);
  X = 51; b.insert(X, 30);       // "Inbox canyon": too far to jump; fly the DM across and through the door
  b.ground(X, X + 5).put(X + 1, 13, 'C').put(X + 3, 13, '!').put(X + 5, 10, 'E');
  b.plat(X + 6, 14, 15, 'j');    // no possession after losing THE COURT: a bridge then
  b.coins(X + 8, 10, 3).coins(X + 13, 10, 3).coins(X + 18, 11, 2);
  b.ground(X + 21, X + 29).block(X + 23, 0, X + 23, 9).put(X + 23, 13, 'V').coins(X + 25, 13, 3);
  // ---- the experience pass (scenes.js): inserted right to left, in the columns above ----
  b.keep(); X = 198; b.insert(X, 62);   // "The lanterns": step on, let go, float over the city to the first sale
  b.ground(X, X + 6).put(X + 1, 13, 'C').say(X + 3, 13, 'Step on. Let go. Trust it').ground(X + 57, X + 61).coins(X + 58, 13, 3);
  b.add('lanterns', { path: [[X + 8, 13], [X + 18, 9], [X + 28, 11], [X + 38, 6], [X + 48, 8], [X + 53, 13]], v: 56 });
  b.arc(X + 14, 9, 5).arc(X + 25, 8, 5).arc(X + 35, 4, 6).arc(X + 45, 5, 5).put(X + 39, 1, 'O');
  b.add('scenes', { x: X, name: 'THE LANTERNS', sub: 'Make a wish. List it anyway.', tod: 'night', dark: 0.2, music: { tempo: 0.18 } }, { x: X + 50, name: 'FIRST LIGHT', sub: 'Refresh. Refresh. Refresh.', tod: 'dawn', dark: 0.02, fade: 34, music: { tempo: 0.15 } }).add('moments', { x: X + 58, kind: 'sale' });
  X = 156; b.insert(X, 30);             // "The stage": speakers that throw you up to the lights
  b.ground(X, X + 29).say(X + 1, 13, 'Speakers! Jump on. Let the bass lift you').add('pads', { x: X + 5 }, { x: X + 14 }, { x: X + 23 }).plat(X + 8, 6, 4).coins(X + 8, 5, 4).plat(X + 17, 4, 4).coins(X + 17, 3, 4).plat(X + 26, 7, 3).coins(X + 26, 6, 3).put(X + 11, 13, 'F').put(X + 20, 13, 'F');
  b.coins(X + 5, 8, 2).coins(X + 14, 7, 2).coins(X + 23, 8, 2).add('decor', { k: 'studio', x: X + 8, y: 14 }).add('crowd', ...[1, 4, 8, 12, 17, 19, 22, 27].map((k, i) => ({ x: X + k, sprite: PEOPLE[i % 5] })));
  b.add('scenes', { x: X, name: 'ON STAGE', sub: 'Mic on. Everybody can hear you.', tod: 'night', dark: 0.2, music: { tempo: 0.14 } });
  X = 104; b.insert(X, 42);             // "The blank wall": five canvases waiting for you
  b.ground(X, X + 41).put(X + 40, 13, 'N').say(X + 1, 13, 'Blank canvases. Touch them. Fill the wall').plat(X + 9, 10, 4).plat(X + 15, 7, 4).plat(X + 25, 10, 4).plat(X + 30, 6, 4);
  b.add('canvases', { x: X + 5, y: 12 }, { x: X + 10.5, y: 8 }, { x: X + 16.5, y: 5 }, { x: X + 31.5, y: 4 }, { x: X + 37, y: 12 }).coins(X + 26, 9, 2).put(X + 21, 13, 'F').put(X + 33, 13, 'F').put(X + 24, 5, 'E');
  b.add('crowd', ...[7, 14, 20, 28, 35].map((k, i) => ({ x: X + k, sprite: PEOPLE[(i + 2) % 5] })));
  b.add('scenes', { x: X, name: 'THE BLANK WALL', sub: '"Ain\'t nobody stopping my shine."', tod: 'night', dark: 0.18, fade: 40, music: { tempo: 0.15 } });
  return b;
}
function L3() {
  const b = new Builder(160);   // + 58 columns of new sections, below
  b.ground(0, 24).put(2, 13, 'S').put(1, 13, 'V').block(0, 9, 1, 9).put(0, 13, 'Y').put(4, 13, '!').put(9, 13, 'N').put(16, 13, 'F').put(20, 13, 'F').coins(11, 11, 4);
  b.ground(28, 48).put(32, 13, 'F').put(36, 13, 'F').put(40, 10, 'E').put(43, 13, 'F').ground(45, 47, 6).coins(45, 10, 3);
  b.put(50, 13, 'M').put(51, 8, 'Y');
  b.ground(54, 80).put(56, 13, 'C').put(59, 13, '!').put(60, 2, 'I').plat(64, 11, 3).coins(64, 10, 3).put(62, 9, 'E').put(68, 10, 'E').put(72, 13, 'F').put(76, 13, 'F');
  b.plat(82, 14, 2, 'R');
  b.ground(85, 106).put(90, 13, 'F').put(94, 13, 'F').put(98, 13, 'F').put(101, 12, 'H').coins(91, 11, 6).put(104, 13, 'C');
  b.ground(107, 159).put(112, 13, 'B').put(148, 8, 'Y').put(153, 13, 'W').put(155, 13, 'D');
  // LONGER-YEARS: two scammers-only sections (right to left, so the columns above stay as they were)
  let X = 107; b.insert(X, 30);  // "The setup": a coin trail onto a plank that baits you into the pit (rewind), movers, then a DM door
  b.ground(X, X + 5).put(X + 3, 13, '!');   // the year's own checkpoint stands 3 tiles before it
  b.plat(X + 6, 11, 6).coins(X + 6, 10, 6).put(X + 12, 11, 'o').put(X + 13, 12, 'o').put(X + 14, 13, 'o');   // the bait: the trail runs off the end
  b.plat(X + 15, 10, 1, '^').plat(X + 15, 11, 1, '^');                                            // candles where the trail lands
  b.put(X + 14, 8, 'M').coins(X + 15, 6, 2).put(X + 19, 9, 'M');
  b.ground(X + 23, X + 29).put(X + 24, 10, 'E').block(X + 27, 0, X + 27, 9).put(X + 27, 13, 'V').coins(X + 28, 13, 2);
  X = 81; b.insert(X, 28);       // "Two doors, one login": one takeover must carry you through both doors
  b.ground(X, X + 27).put(X + 1, 13, 'C').put(X + 2, 13, '!').put(X + 5, 10, 'E');
  b.block(X + 8, 0, X + 8, 9).put(X + 8, 13, 'V');
  b.plat(X + 9, 13, 8, '^').plat(X + 9, 12, 8, 'j').coins(X + 10, 10, 6);   // candles between the doors (a bridge over them after losing THE COURT)
  b.block(X + 17, 0, X + 17, 9).put(X + 17, 13, 'V');
  b.coins(X + 20, 13, 3);
  // ---- the experience pass ----
  b.keep(); X = 106; b.insert(X, 38);   // "The replies": accusations rain; hide under what is solid
  b.ground(X, X + 37).put(X, 13, 'C').say(X + 2, 13, 'It is raining accusations. Roofs help').block(X + 7, 9, X + 10, 9).block(X + 16, 9, X + 19, 9).block(X + 26, 9, X + 29, 9).plat(X + 13, 13, 2, '^').plat(X + 22, 13, 2, '^').coins(X + 8, 13, 3).coins(X + 17, 13, 3).coins(X + 27, 13, 3).put(X + 33, 13, 'F');
  b.add('propZones', { x0: X, x1: X + 37, props: [] }).add('storm', { x0: X + 4, x1: X + 35, every: 0.62 }).add('scenes', { x: X, name: 'THE REPLIES', sub: 'Four hundred of them. None are questions.', tod: 'night', dark: 0.28, music: { tempo: 0.12 } });
  X = 30; b.insert(X, 46);              // "The walk home": searchlights, turned backs
  b.ground(X, X + 45).put(X + 1, 13, 'C').say(X + 3, 13, 'They are looking for WISEONE. Wait under a stall until the light passes');
  b.add('propZones', { x0: X, x1: X + 45, props: [] }).add('beams', { x0: X + 7, x1: X + 19, period: 5.2 }, { x0: X + 19, x1: X + 31, period: 4.4 }, { x0: X + 31, x1: X + 43, period: 3.8 }).add('covers', { x0: X + 5, x1: X + 8 }, { x0: X + 17, x1: X + 20.2 }, { x0: X + 29, x1: X + 32.2 }, { x0: X + 41, x1: X + 44.2 });
  b.add('decor', { k: 'kiosk', x: X + 5, y: 14 }, { k: 'kiosk', x: X + 17, y: 14 }, { k: 'kiosk', x: X + 29, y: 14 }, { k: 'kiosk', x: X + 41, y: 14 }).coins(X + 11, 13, 3).coins(X + 23, 13, 3).coins(X + 35, 13, 3).put(X + 26, 13, 'F');
  b.add('crowd', ...[4, 10, 14, 22, 27, 34, 38, 45].map((k, i) => ({ x: X + k, sprite: PEOPLE[i % 5] }))).add('shun', { x0: X - 6, x1: X + 46 });
  b.add('scenes', { x: X - 4, name: 'THE WALK HOME', sub: 'Why is everybody looking at me?', tod: 'night', dark: 0.26, fade: 20, music: { root: 185, tempo: 0.17, scale: [0, 1, 5, 6, 7, 10] } });
  X = 6; b.insert(X, 22).add('propZones', { x0: X, x1: X + 21, props: [] });               // "Playing ball": the last normal evening
  b.ground(X, X + 21).add('decor', { k: 'court', x: X, y: 14 }).say(X + 8, 13, 'Phone in the bag. One more shot').plat(X + 7, 11, 3).add('hoops', { x: X + 12, y: 9.5 }).coins(X + 7, 10, 3).coins(X + 16, 13, 4).add('crowd', { x: X + 4, sprite: 'npc_host' }, { x: X + 10, sprite: 'npc_ape' }, { x: X + 18, sprite: 'npc_legend' });
  return b;
}
function L4() {
  const b = new Builder(175);   // + 58 columns of new sections, below
  b.ground(0, 14).put(2, 13, 'S').put(4, 13, '!').ground(17, 30).coins(22, 13, 2).ground(33, 48).put(44, 13, '!');
  b.coins(24, 8, 3).put(27, 8, 'Y').put(39, 7, 'O');
  b.ground(49, 70).put(50, 13, 'C').coins(51, 12, 1, 'n').coins(53, 11, 1, 'n').coins(55, 12, 1, 'n').coins(57, 11, 1, 'n').put(54, 13, 'N');
  b.put(72, 14, 'P').plat(77, 9, 3).put(78, 7, 'g').coins(77, 8, 1).put(82, 14, 'P');
  b.ground(85, 100, 6).put(86, 10, 'C').put(90, 10, 'F').put(95, 7, 'E').coins(87, 10, 3).put(99, 10, '!');
  b.put(102, 11, 'b').put(106, 10, 'b').put(108, 7, 'g').put(109, 4, 'Y').put(110, 11, 'b').put(114, 10, 'b');
  b.ground(117, 140).put(119, 13, 'C').put(125, 13, 'F').put(130, 10, 'E').put(133, 12, 'g').plat(135, 10, 3).put(136, 8, 'g').coins(122, 13, 3);
  b.coins(142, 7, 4);
  b.ground(141, 174).put(148, 13, 'F').put(150, 12, 'g').put(151, 13, '!').coins(159, 12, 5).put(170, 8, 'Y').put(164, 13, 'W').put(166, 13, 'D');
  // LONGER-YEARS: two scammers-only sections (right to left, so the columns above stay as they were; wind moves with them)
  let X = 117; b.insert(X, 30);  // "Verified only": a low corridor with a fake handle in it; wear its account through the door
  b.ground(X, X + 29).put(X + 1, 13, 'C').put(X + 2, 13, '!');
  b.block(X + 6, 0, X + 24, 10).put(X + 11, 13, 'F').coins(X + 7, 12, 3);
  b.block(X + 20, 10, X + 20, 10, ' ').put(X + 20, 13, 'V');   // the door fills the corridor; the ceiling above it is its wall
  b.coins(X + 26, 13, 3);
  X = 71; b.insert(X, 28);       // "Air drop": balloons up to a high ledge with a DM; the door is high in a wall to the sky
  b.ground(X, X + 3).put(X + 1, 13, 'C').put(X + 2, 13, '!');
  b.put(X + 5, 11, 'b').put(X + 9, 9, 'b').put(X + 13, 7, 'b').coins(X + 6, 9, 1).coins(X + 10, 7, 1).coins(X + 14, 5, 1);
  b.block(X + 16, 7, X + 21, 16).put(X + 19, 4, 'E');
  b.block(X + 22, 5, X + 22, 16).put(X + 22, 4, 'V').block(X + 22, 0, X + 22, 0).coins(X + 23, 2, 2);
  b.ground(X + 23, X + 27).coins(X + 24, 13, 3).put(X + 27, 13, '!');   // the hype rockets' sign, right before them
  // ---- the experience pass ----
  b.keep(); X = 216; b.insert(X, 64);   // "Thin AIR": a climb that only goes up, until all of it is gone
  b.ground(X, X + 7).put(X + 1, 13, 'C').say(X + 3, 13, 'AIR: it only goes up!').put(X + 9, 12, 'b').put(X + 13, 10, 'b').put(X + 17, 8, 'b').put(X + 21, 6, 'b').coins(X + 9, 10, 2).coins(X + 13, 8, 2).coins(X + 17, 6, 2).coins(X + 21, 4, 2);
  b.add('clouds', { x: X + 25, y: 5, w: 4 }, { x: X + 31, y: 4, w: 3 }, { x: X + 36, y: 3, w: 4 }, { x: X + 42, y: 3, w: 12 }).coins(X + 26, 4, 2).coins(X + 31, 3, 3).coins(X + 37, 2, 2);
  b.add('blimps', { x: X + 45, y: 4 }).add('bait', { x: X + 53, y: 1 }).ground(X + 42, X + 63).put(X + 58, 13, 'C').add('moments', { x: X + 50, y: 4, kind: 'vanish' });
  b.add('scenes', { x: X, name: 'THIN AIR', sub: 'Everybody is in. How can it go wrong?', tod: 'gold', dark: 0, fade: 20, music: { root: 294, tempo: 0.125, scale: [0, 2, 4, 7, 9] } }, { x: X + 58, name: 'THE MORNING AFTER', sub: '-$100. Still standing.', tod: 'evening', dark: 0.06, fade: 12, music: { root: 220, tempo: 0.2, scale: [0, 2, 4, 7, 9], sparse: true } });
  X = 61; b.insert(X, 46);              // "The studio": keys that come and go on the beat, speakers, notes
  b.ground(X, X + 8).put(X + 2, 13, 'C').say(X + 3, 13, 'The keys play on the beat. Hop when they flash').add('pads', { x: X + 5 }).coins(X + 4, 7, 4, 'n').add('decor', { k: 'studio', x: X, y: 14 });
  [[10, 12, 'K'], [14, 11, 'k'], [18, 10, '='], [22, 10, 'K'], [26, 11, 'k'], [30, 12, '=']].forEach(([x, y, c]) => b.plat(X + x, y, 3, c).put(X + x + 1, y - 2, 'n'));
  b.ground(X + 34, X + 45).put(X + 35, 13, 'C').add('pads', { x: X + 39 }).coins(X + 38, 7, 4, 'n').put(X + 43, 13, 'F').add('decor', { k: 'studio', x: X + 36, y: 14 });
  b.add('scenes', { x: X, name: 'THE STUDIO', sub: 'Prompt. Listen. Again.', dark: 0, music: { root: 262, tempo: 0.15, mute: false } });
  X = 36; b.insert(X, 26);              // "Rain": the building he stopped drawing. Nothing to beat here. Just walk.
  b.ground(X, X + 25).add('decor', { k: 'scaffold', x: X + 3, y: 14 }, { k: 'scaffold', x: X + 14, y: 14 }).plat(X + 3, 11, 3).plat(X + 7, 8, 3).coins(X + 8, 7, 1).coins(X + 20, 13, 2);
  return b;
}
function L5() {
  const b = new Builder(226);   // + 58 columns of new sections, below
  b.ground(0, 40).put(2, 13, 'S').put(1, 13, 'V').block(0, 9, 1, 9).put(0, 13, 'Y').put(4, 13, '!').coins(6, 13, 8).plat(14, 11, 6).coins(14, 10, 6).put(24, 13, 'F').coins(26, 13, 6).put(32, 10, 'E').put(38, 13, 'G');
  b.ground(41, 60).put(55, 13, '!').put(48, 13, 'F').coins(50, 13, 5);
  b.ground(64, 125).put(65, 13, 'C').put(66, 13, '!').put(72, 13, 'T').coins(74, 13, 2).put(76, 12, 'f').put(77, 12, 'f').coins(78, 13, 2);
  b.plat(84, 11, 3).coins(84, 10, 3).put(90, 13, 'T').put(96, 9, 'E').put(96, 2, 'Y').coins(95, 13, 5).put(101, 13, '!');
  b.block(103, 14, 111, 16, ' ').plat(104, 12, 2, 'K').plat(107, 11, 2, 'k').plat(110, 12, 1, 'K').coins(107, 10, 2);
  b.put(114, 13, 'C').put(118, 13, 'G');
  b.ground(126, 189).put(128, 13, '!').coins(131, 13, 8).plat(140, 11, 4).coins(140, 10, 4).plat(146, 9, 4).coins(146, 8, 4).put(152, 6, 'O').put(152, 3, 'Y');
  b.block(156, 14, 161, 16, ' ').plat(157, 12, 2, 'K').plat(160, 11, 1, 'k').put(152, 13, 'F').put(163, 10, 'E').put(166, 13, 'C').put(168, 13, 'G').put(176, 13, 'N').put(180, 13, 'W');
  // THE MARKET (final boss): a 15-tile arena (240 px: the narrowest view on any device, so the whole fight is always in frame). Its floor is 'm' (sinkable boxes in the game, solid ground for the reach test)
  // two tiles above the street, with a pit and a real floor (row 16) under it so phases 3-4 can't kill you by falling.
  b.plat(191, 12, 15, 'm').block(190, 16, 206, 16).put(193, 11, 'A');
  b.ground(207, 225).put(216, 13, 'D');
  // LONGER-YEARS: two scammers-only sections before THE MARKET (right to left; the arena is found from its own markers)
  let X = 165; b.insert(X, 32);  // "Platform run": movers and a hype rocket over a long pit, a fee dealer firing from a plank, then a DM door
  b.ground(X, X + 3).put(X + 1, 13, 'C').put(X + 2, 13, '!');
  b.put(X + 5, 11, 'M').coins(X + 5, 9, 2).put(X + 10, 14, 'P').coins(X + 10, 8, 2).put(X + 14, 9, 'M').coins(X + 14, 7, 2);
  b.plat(X + 18, 10, 3).put(X + 19, 9, 'T').put(X + 22, 11, 'M');
  b.ground(X + 24, X + 31).put(X + 25, 10, 'E').block(X + 28, 0, X + 28, 9).put(X + 28, 13, 'V').coins(X + 29, 13, 2);
  X = 126; b.insert(X, 26);      // "Dealer's entrance": take over the fee dealer, walk it through the door; its fees knock out the fake handles
  b.ground(X, X + 25).put(X + 1, 13, 'C').put(X + 2, 13, '!');
  b.block(X + 5, 12, X + 7, 13).put(X + 6, 11, 'T');
  b.put(X + 11, 13, 'F').put(X + 15, 13, 'F').coins(X + 10, 11, 8);
  b.block(X + 20, 0, X + 20, 9).put(X + 20, 13, 'V').coins(X + 22, 13, 3);
  // ---- the experience pass ----
  b.keep(); X = 246; b.insert(X, 54);   // "Live": chat is watching how you play
  b.ground(X, X + 10).put(X + 1, 13, 'C').say(X + 3, 13, 'You are live. Chat likes style. Chat hates waiting').put(X + 8, 13, 'F').ground(X + 15, X + 22, 5).put(X + 19, 11, 'F').coins(X + 11, 10, 4).coins(X + 16, 11, 2).put(X + 25, 11, 'M').coins(X + 24, 8, 3);
  b.ground(X + 29, X + 39).add('pads', { x: X + 32 }).plat(X + 35, 6, 3).coins(X + 35, 5, 3).put(X + 37, 13, 'F').coins(X + 32, 8, 2).put(X + 42, 9, 'E').coins(X + 40, 11, 4).ground(X + 44, X + 53).coins(X + 46, 13, 4);
  b.add('propZones', { x0: X, x1: X + 53, props: [] }).add('live', { x0: X, x1: X + 53 }).add('decor', { k: 'screen', x: X + 2, y: 14 }, { k: 'screen', x: X + 31, y: 14 }, { k: 'screen', x: X + 46, y: 14 }).add('crowd', ...[1, 6, 10, 30, 38, 45, 49, 52].map((k, i) => ({ x: X + k, sprite: PEOPLE[(i + 1) % 5] })));
  b.add('scenes', { x: X, name: 'LIVE', sub: 'Chat3one. Be nice in the chat.', tod: 'live', dark: 0.2, fade: 14, music: { root: 262, tempo: 0.12, scale: [0, 2, 4, 7, 9] } });
  X = 100; b.insert(X, 36);             // "Fee street": every stall wants a little something
  b.ground(X, X + 8).put(X + 1, 13, 'C').say(X + 2, 13, 'Fee street. Everybody wants a cut').block(X + 5, 12, X + 6, 13).put(X + 6, 11, 'T').plat(X + 11, 12, 2, 'K').plat(X + 15, 11, 2, 'k').plat(X + 19, 10, 3).put(X + 21, 9, 'T').plat(X + 24, 12, 2, 'K').coins(X + 11, 10, 2).coins(X + 15, 9, 2).coins(X + 24, 10, 2);
  b.ground(X + 28, X + 35).block(X + 31, 11, X + 31, 13, 'X').put(X + 34, 13, 'T').coins(X + 29, 13, 2);
  X = 44; b.insert(X, 42);              // "Pay or climb": the toll road below, the free way over the roofs
  b.ground(X, X + 41).say(X + 1, 13, 'Pay the toll and walk. Or climb. The roof is free, and it bites').toll(X + 9, 13, 8).block(X + 9, 5, X + 9, 9);
  b.plat(X + 2, 11, 3).plat(X + 5, 8, 3).put(X + 7, 7, '^').coins(X + 13, 13, 8).put(X + 24, 13, 'H').coins(X + 27, 13, 5).put(X + 19, 13, 'F');
  b.plat(X + 12, 5, 4).put(X + 13, 4, '^').put(X + 18, 5, 'M').plat(X + 23, 5, 4).put(X + 25, 1, 'E').put(X + 25, 4, 'O').plat(X + 29, 7, 3).coins(X + 29, 6, 3).coins(X + 12, 2, 4).add('decor', { k: 'booth', x: X + 10, y: 14 });
  b.add('scenes', { x: X, name: 'BLUE CITY', sub: 'Cheap tolls. Nobody buying.', tod: 'blue', dark: 0.2, music: { root: 233, tempo: 0.14 } });
  return b;
}
function L6() {
  const b = new Builder(232);   // + 64 columns of new sections, below
  b.ground(0, 22).put(2, 13, 'S').put(1, 13, 'V').block(0, 9, 1, 9).put(0, 13, 'Y').put(19, 13, 'F').put(3, 13, '!').put(53, 13, 'N').coins(12, 13, 3).put(15, 13, 'f').coins(16, 13, 3).put(11, 13, '!').put(21, 13, '!');
  b.put(29, 11, 'J').put(76, 11, 'J').put(118, 11, 'J').put(62, 10, 'L').put(63, 10, 'L').put(131, 9, 'L').put(132, 9, 'L');
  b.ground(26, 55).put(27, 13, 'C').put(34, 13, 'T').put(40, 10, 'E').put(44, 12, 'f').put(48, 13, 'F').plat(50, 11, 3).coins(50, 10, 3);
  b.plat(57, 13, 3, 'R').plat(62, 12, 3, 'R').put(63, 8, 'Y').plat(67, 13, 3, 'R').coins(62, 11, 3);
  b.ground(71, 100).put(73, 13, 'C').put(80, 9, 'E').put(86, 11, 'E').put(94, 13, 'T').put(98, 12, 'H').coins(76, 13, 4);
  b.put(102, 14, 'P').plat(106, 9, 3).coins(106, 8, 3).put(110, 11, 'M');
  b.ground(113, 179).put(114, 13, 'C').put(116, 13, 'F').block(120, 11, 121, 13, 'X').block(141, 14, 148, 16, ' ').plat(142, 12, 2, 'K').plat(145, 11, 2, 'k').put(125, 13, 'T').put(130, 10, 'E').put(134, 13, 'f').plat(138, 11, 3).put(139, 8, 'O').put(139, 5, 'Y');
  b.put(150, 13, 'N').put(152, 13, 'C').put(155, 10, 'E').plat(157, 11, 3).put(158, 9, 'Z').put(162, 9, 'E').put(165, 13, '!').coins(167, 13, 3);
  // the finale: walk 2021 you to the stall. Q closes the arena; he walks right; clear every scam before he reaches it
  b.ground(180, 231).put(176, 13, 'Q').put(186, 13, 'F').put(193, 13, 'f').put(199, 13, 'F').put(206, 13, 'T').put(211, 10, 'E').put(216, 13, 'f').put(221, 13, 'W').put(224, 13, 'D');
  // LONGER-YEARS: two scammers-only sections (right to left, so the columns above stay as they were)
  let X = 164; b.insert(X, 34);  // "Final exam": a fake gift over a candle pit, planks over a fee dealer's fire, a DM door, then a dealer's door
  b.ground(X, X + 33).put(X + 1, 13, 'C').put(X + 2, 13, '!');
  b.block(X + 5, 14, X + 8, 15, ' ').plat(X + 5, 15, 4, '^').put(X + 6, 11, 'f').coins(X + 4, 12, 1);   // the gift hangs over the pit
  b.plat(X + 11, 10, 2).put(X + 13, 13, 'T').plat(X + 15, 10, 2).coins(X + 11, 9, 2).coins(X + 15, 9, 2);
  b.put(X + 19, 7, 'E').block(X + 22, 0, X + 22, 9).put(X + 22, 13, 'V');
  b.coins(X + 24, 13, 3).put(X + 29, 13, 'T').block(X + 32, 0, X + 32, 9).put(X + 32, 13, 'V');
  X = 101; b.insert(X, 30);      // "The long login": one DM flight through a winding tunnel lined with candles
  b.ground(X, X + 6).put(X + 1, 13, 'C').put(X + 2, 13, '!').put(X + 4, 10, 'E');
  b.block(X + 7, 0, X + 25, 16);
  const tops = [11, 11, 10, 10, 9, 9, 8, 8, 8, 8, 9, 9, 10, 10, 11, 11, 11, 11];   // the tunnel's top free row, column by column (candles above it and under its 3 free rows)
  tops.forEach((t, i) => { const x = X + 7 + i; b.put(x, t - 1, '^').block(x, t, x, t + 2, ' ').put(x, t + 3, 'v').put(x, t + 1, i % 3 === 1 ? 'o' : ' '); });   // 3 free rows: a flyer drifts ~14 px after letting go
  b.block(X + 25, 10, X + 25, 12, ' ').put(X + 25, 13, 'V');   // the door at the tunnel's end; the mass above it is its wall
  b.ground(X + 26, X + 29).coins(X + 27, 13, 2);
  // ---- the experience pass: the years come back, and this time you have the Seal ----
  b.keep(); X = 184; b.insert(X, 186);
  let E = X;                            // 2021: they chased you over the bridge. Stand still and look at them
  b.ground(E, E + 11).put(E + 1, 13, 'C').say(E + 4, 13, 'You know this bridge. This time, stand still and scan them').add('traffic', { x0: E + 12, x1: E + 42, v: 56, fleet: ['danfo', 'danfo', 'molue'] }).ground(E + 42, E + 51).coins(E + 16, 11, 4).coins(E + 26, 10, 4).coins(E + 36, 11, 4);
  b.add('chase', { x0: E + 5, x1: E + 46, seal: true }).add('scenes', { x: E, name: '2021, AGAIN', sub: 'Same bridge. Different you.', world: 'btc', tod: 'sunset', dark: 0.1, fade: 0, music: MEM('btc') }).add('moments', { x: E, kind: 'glitch' });
  E = X + 52;                           // 2023: one more lantern, no wish this time
  b.ground(E, E + 4).put(E + 1, 13, 'C').add('lanterns', { path: [[E + 6, 13], [E + 14, 8], [E + 21, 9], [E + 26, 13]], v: 60 }).ground(E + 30, E + 35).arc(E + 11, 7, 5).arc(E + 19, 6, 5).add('canvases', { x: E + 32, y: 12 });
  b.add('scenes', { x: E, name: '2023, AGAIN', sub: 'The first fifty cents never left.', world: 'tezos', tod: 'night', dark: 0.18, fade: 0, music: MEM('tezos') }).add('moments', { x: E, kind: 'glitch' });
  b.add('propZones', { x0: X, x1: X + 185, props: ['lamp'] });
  E = X + 88;                           // Feb 2024: the searchlights. Scan, and the crowd turns round
  b.ground(E, E + 33).put(E + 1, 13, 'C').say(E + 3, 13, 'They are still looking. Under a stall, stand still and scan').add('beams', { x0: E + 7, x1: E + 19, period: 4.6, seal: true }, { x0: E + 19, x1: E + 31, period: 3.8, seal: true }).add('covers', { x0: E + 5, x1: E + 8 }, { x0: E + 17, x1: E + 20.2 }, { x0: E + 29, x1: E + 32.2 });
  b.add('decor', { k: 'kiosk', x: E + 5, y: 14 }, { k: 'kiosk', x: E + 17, y: 14 }, { k: 'kiosk', x: E + 29, y: 14 }).add('crowd', ...[4, 10, 14, 22, 26, 33].map((k, i) => ({ x: E + k, sprite: PEOPLE[i % 5] }))).add('shun', { x0: E, x1: E + 34 }).coins(E + 11, 13, 3).coins(E + 23, 13, 3);
  b.add('scenes', { x: E, name: 'FEB 2024, AGAIN', sub: 'Say it plainly. Show the receipts.', world: 'setup', tod: 'red', dark: 0.24, fade: 0, music: MEM('setup') }).add('moments', { x: E, kind: 'glitch' });
  E = X + 122;                          // 2024: AIR is back with a new name. Gold planks lie; the real path is hidden
  b.ground(E, E + 5).put(E + 1, 13, 'C').say(E + 3, 13, 'AIR 2.0: guaranteed returns! (Scan before you step)').put(E + 7, 12, 'L').put(E + 8, 12, 'L').put(E + 12, 11, 'L').put(E + 13, 11, 'L').put(E + 18, 12, 'L').put(E + 19, 12, 'L');
  for (const [x, y] of [[7, 9], [8, 9], [12, 8], [13, 8], [17, 9], [18, 9], [22, 11], [23, 11]]) b.put(E + x, y, 'h');
  b.ground(E + 26, E + 33).add('blimps', { x: E + 12, y: 1 }).coins(E + 12, 6, 2).coins(E + 22, 9, 2);
  b.add('scenes', { x: E, name: '2024, AGAIN', sub: 'New name. Same air.', world: 'air', tod: 'gold', dark: 0, fade: 0, music: MEM('air') }).add('moments', { x: E, kind: 'glitch' });
  E = X + 156;                          // 2025: pay what is fair, turn the rest around
  b.ground(E, E + 29).put(E + 1, 13, 'C').toll(E + 8, 13, 5).block(E + 14, 12, E + 15, 13).put(E + 15, 11, 'T').put(E + 21, 13, 'F').put(E + 24, 13, 'F').coins(E + 10, 13, 3).coins(E + 18, 11, 6).add('decor', { k: 'booth', x: E + 9, y: 14 });
  b.add('scenes', { x: E, name: '2025, AGAIN', sub: 'You know what it costs now.', world: 'chains', tod: 'live', dark: 0.2, fade: 0, music: MEM('chains') }, { x: E + 30, name: 'NOW', sub: 'All of it, at once. One more time.', tod: '', dark: 0.24, fade: 0, music: { root: 208, tempo: 0.13, scale: [0, 3, 5, 7, 10] } }).add('moments', { x: E, kind: 'glitch' }, { x: E + 30, kind: 'glitch' });
  return b;
}

function L0() {
  const b = new Builder(244);
  b.ground(0, 14).put(2, 13, 'S').put(12, 13, 'U');                                             // 1 move
  b.ground(15, 30).put(16, 13, 'C').ground(19, 21, 5).coins(19, 11, 3).put(28, 13, 'U');          // 2 jump
  b.ground(31, 46).put(32, 13, 'C').ground(36, 38, 8).coins(36, 8, 3).put(44, 13, 'U');          // 3 double jump (too tall for one jump)
  b.ground(47, 62).put(48, 13, 'C').block(51, 12, 51, 13).block(58, 12, 58, 13).put(53, 13, 'F').put(56, 13, 'F').put(60, 13, 'U'); // 4 stomp
  b.ground(63, 72).put(64, 13, 'C').coins(74, 11, 4).ground(79, 88).put(86, 13, 'U');           // 5 dash (gap 73-78)
  b.ground(89, 104).put(90, 13, 'C').block(95, 0, 95, 10).block(98, 3, 98, 13).coins(96, 6, 2).put(102, 13, 'U'); // 6 wall-jump chimney
  b.ground(105, 118).put(106, 13, 'C').block(109, 13, 111, 13, 'X').put(116, 13, 'U');           // 7 pound
  b.ground(119, 124).put(120, 13, 'C').ground(128, 134).put(132, 13, 'U');                       // 8 revert (pit 125-127)
  b.ground(135, 152).put(136, 13, 'C').block(138, 12, 138, 13).block(145, 13, 145, 13).put(140, 13, 'F').put(143, 13, 'F').put(147, 13, 'V').put(150, 13, 'U'); // 9 possess + scam door
  b.ground(153, 160).put(154, 13, 'C').put(158, 10, 'E').coins(163, 9, 10).ground(175, 184).put(182, 13, 'U'); // 10 fly as a DM (canyon 161-174)
  b.ground(185, 204).put(186, 13, 'C').put(190, 13, 'T').block(196, 10, 197, 13, 'X').put(199, 13, 'F').put(202, 13, 'U'); // 11 trader fees
  b.ground(205, 243).put(206, 13, 'C').put(208, 13, '!').plat(211, 14, 3, 'R').put(216, 13, '!').put(218, 12, 'f').coins(219, 13, 3).put(223, 13, '!').put(226, 13, 'G');
  b.put(229, 13, '!').block(231, 14, 234, 16, ' ').plat(231, 12, 2, 'K').plat(233, 11, 2, 'k').put(239, 13, 'D');
  return b;
}

const B2 = L2(), B3 = L3(), B4 = L4(), B5 = L5(), B6 = L6();
// merge a year's own lists with what its new stretches declared
const withX = (b, own) => { const m = b.extras(); for (const [k, v] of Object.entries(own)) m[k] = Array.isArray(v) && Array.isArray(m[k]) ? [...v, ...m[k]] : v; if (m.scenes) m.scenes.sort((p, q) => p.x - q.x); return { ...m, at: (x) => b.at(x), layout: 2 }; };
const groundOf = (k) => THEMES[k].ground;
const NFT = (names) => names.map((name) => ({ name }));

// signs that tell the story: they wait their turn. Every other sign teaches or warns, and shows at once.
export const STORY_SIGNS = new Set([
  '1 view. It is you.', 'On Spaces: "HI I AM WISEONE, I AM A TECH ENTHUSIAST"', 'They set you up on a Space while you were out playing ball', 'Phone in the bag. One more shot',
  'Nothing feels right. Keep walking. It passes.', 'A hype project called AIR. Feel that wind?', 'AIR: it only goes up!', 'Blue City: cheap tolls. Never sold a thing here, though',
  'Fee street. Everybody wants a cut', 'Silver City. The tolls remind you that you are broke', 'Almost there. Someone is waiting for you',
]);

export const TUTORIAL = {
  id: 0, year: 'Academy', title: 'Trenches Academy', theme: THEMES.air, rows: L0().rows(), freeRevert: true, tutorial: true,
  story: ['Before the trenches: the basics.', 'Every move you will need, one at a time. Each door opens once you have done the move.'],
  signs: ['PULLED RUG: the rug drops a moment after you land. Keep moving', "PHISHING LINK: purple coins that say FREE GIFT steal your coins. Don't touch", 'TOLL GATE: pay coins to pass. Broke? Wait beside it, the toll drops', 'BEAT BLOCKS: blocks appear and vanish on the beat. Hop when they flash'],
  gates: [3], npcs: [],
  lessons: [
    { flag: 'move', title: 'MOVE', text: 'Walk with ← → or A / D.', touch: 'Walk with ◀ ▶.' },
    { flag: 'jump', title: 'JUMP', text: 'Press Space (or ↑ / W) to jump onto the ledge.', touch: 'Tap ▲ to jump onto the ledge.' },
    { flag: 'high', title: 'DOUBLE JUMP', text: 'Press jump again while in the air for a second, higher jump. Double-press Space (or ↑ / W) to clear the tall wall.', touch: 'Tap ▲ again while in the air for a second, higher jump. Double-tap ▲ to clear the tall wall.' },
    { flag: 'stomp', title: 'STOMP', text: 'Hop into the pen and land on top of a fake handle to BLOCK it. Touching it from the side hurts.', touch: 'Hop into the pen and land on top of a fake handle to BLOCK it. Touching it from the side hurts.' },
    { flag: 'dash', title: 'DASH', text: 'Press Shift (or X) to DASH. Hold a direction to aim; works mid-air, once per jump. Jump, then dash across the gap.', touch: 'Tap ⚡ to DASH (hold ◀ ▶ to aim). Works mid-air, once per jump. Jump, then dash across the gap.' },
    { flag: 'walljump', title: 'WALL JUMP', text: 'Walk into the chimney. Jump, hold toward a wall to slide, then jump again to kick off. Zig-zag to the top.', touch: 'Walk into the chimney. Jump, hold toward a wall to slide, tap ▲ to kick off. Zig-zag to the top.' },
    { flag: 'pound', title: 'GROUND POUND', text: 'Jump, then press ↓ (or S) in the air to slam down. Smash the LIE pile.', touch: 'Jump, then tap ▼ in the air to slam down. Smash the LIE pile.' },
    { flag: 'revert', title: 'REWIND', text: 'Hold R to rewind time. Try it: fall into the pit, then hold R before you respawn. (Free here; costs coins in the story.)', touch: 'Hold ⟲ to rewind time. Try it: fall into the pit, then hold ⟲ before you respawn. (Free here; costs coins later.)' },
    { flag: 'scamdoor', title: 'POSSESSION', text: 'DASH INTO a fake handle to take over its account. Scammers ignore you, and SCAMMERS ONLY doors let you in. Walk through. Dash again to log out.', touch: 'DASH (⚡) INTO a fake handle to take over its account. Walk through the SCAMMERS ONLY door. ⚡ again logs out.' },
    { flag: 'possess_dm', title: 'FLY AS A SCAM DM', text: 'Dash into the scam DM to possess it: now you FLY (arrows / WASD) for 5 seconds. Cross the canyon.', touch: 'Dash (⚡) into the scam DM: now you FLY (◀ ▶ ▲ ▼) for 5 seconds. Cross the canyon.' },
    { flag: 'tgshot', title: 'TURN THE FEES AROUND', text: "Possess the fee dealer. Its 'unlock fee' bubbles now fire at scammers and smash lies. Break the wall.", touch: "Possess the fee dealer. Its 'unlock fee' bubbles now fire at scammers and smash lies. Break the wall." },
  ],
  finale: { title: 'FINAL EXAM: THE HAZARDS', text: 'Read the signs: pulled rugs, phishing links, toll gates and beat blocks. Reach the stall to graduate.' },
  drop: { title: 'GRADUATED', sub: 'Trenches Academy', result: 'Ready for the trenches', note: 'Every move, every trick. Now go live the story.' },
};

export const LEVELS = [
  {
    nfts: NFT(["Lost Souls #1", "Lost Souls #7", "Life of Seun #1"]),
    id: 1, year: '2021', title: 'The ₦2,000 Prize', theme: THEMES.btc, rows: L1().rows(), layout: 2, parAdd: 20,   // layout: bump when a rebuild makes old times unfair
    scenes: [
      { x: Y21(0), name: 'THE MARKET', sub: 'August 2021. An ordinary morning.', tod: 'morning', dark: 0, music: { root: 220, tempo: 0.16, scale: [0, 2, 4, 7, 9] } },
      { x: Y21(80), name: 'SUNDAY', sub: 'Church, front row, phone on silent.', tod: 'day', dark: 0, fade: 16, bell: true, music: { root: 262, tempo: 0.17, scale: [0, 2, 4, 5, 7, 9, 11] } },
      { x: Y21(131), name: 'THE ROOFTOPS', sub: '"I could make my own collection."', tod: 'sunset', dark: 0.1, fade: 26, music: { root: 247, tempo: 0.145, scale: [0, 2, 4, 7, 9] } },
      { x: Y21(234), name: 'THE BRIDGE', sub: 'Go-slow. Hop the buses.', tod: 'sunset', dark: 0.14, music: { root: 220, tempo: 0.115, scale: [0, 3, 5, 6, 7, 10] } },
      { x: 459, name: 'NIGHT', sub: 'Posted. Now we wait.', tod: 'night', dark: 0.32, fade: 58, music: { root: 196, tempo: 0.24, scale: [0, 2, 4, 7, 9], sparse: true } },
    ],
    moments: [{ x: 15, kind: 'prize' }],
    decor: [{ k: 'bunting', x: Y21(9), y: 11 }, { k: 'stall0', x: Y21(23), y: 14 }, { k: 'stall1', x: Y21(35), y: 14 }, { k: 'bunting', x: Y21(51), y: 11 }, { k: 'stall2', x: Y21(57), y: 14 }, { k: 'stall1', x: 85, y: 14 }, { k: 'church', x: Y21(93), y: 14 }],
    bells: [{ x: Y21(103.1), y: 6.5 }],
    crowd: [[8, 'npc_grandma'], [11, 'npc_legend'], [17, 'npc_mystic'], [20, 'npc_ape'], [28, 'npc_host'], [31, 'npc_grandma'], [41, 'npc_legend'], [53, 'npc_mystic'], [63, 'npc_host'], [84, 'npc_grandma'], [89, 'npc_mystic'], [91, 'npc_legend'], [113, 'npc_host'], [308, 'npc_ape'], [310, 'npc_mystic']].map(([x, sprite]) => ({ x: Y21(x), sprite })),
    facades: [[138, 149], [153, 163], [169, 179], [196, 208], [212, 232]].map((q) => q.map(Y21)).concat([[261, 269], [273, 279], [280, 288], [291, 292], [295, 296], [299, 300]]), canoes: true, water: [[166, 192]],
    propZones: [{ x0: 12, x1: 44, props: ['bush'] }, { x0: 48, x1: 78, props: ['umbrella', 'palm'] }, { x0: 85, x1: 94, props: [] }, { x0: 124, x1: 146, props: [] }, { x0: 202, x1: 340, props: ['tank', 'dish', 'dish'] }],
    traffic: [{ x0: Y21(244), x1: Y21(272), v: 56, fleet: ['danfo', 'danfo', 'molue'] }, { x0: Y21(278), x1: 414, v: 64, fleet: ['danfo', 'molue', 'danfo', 'danfo'] }, { x0: 420, x1: 460, v: 78, fleet: ['danfo', 'molue', 'danfo'] }],
    chase: { x0: Y21(241), x1: Y21(307) }, watch: { x: Y21(205), roof: 64 },
    story: [
      'August 2021. I won ₦2,000 in a trading app giveaway. About $1.50.',
      'It lit something in me. New tech. New things to learn.',
      'That Sunday, a guy at church showed me a cartoon ape picture worth a fortune. I thought: I could make my own collection.',
    ],
    signs: ['← → or A / D to move  ·  Space to jump', 'Press jump again in the air: DOUBLE JUMP', 'Fake handles! Jump on them to BLOCK', 'Made a mistake? HOLD R to REWIND time. Costs coins. Works even while falling to your doom', 'Red candles hurt. Jump over them', 'In the air, press ↓ to GROUND POUND. Smash LIE blocks', 'Shift / X: DASH (any direction). One per jump. Too far to jump? Dash.', 'SCAMMERS ONLY. DASH into the DM to take over its account, then fly it through the red door.', 'GO-SLOW. Hop the moving buses, and do not look back', '1 view. It is you.'],
    npcs: [{ sprite: 'npc_grandma', name: 'Market auntie', lines: ['₦2,000? Big man! Buy something now.'] }, { sprite: 'npc_ape', name: 'Church guy', lines: ['See this ape? Costs more than a car.', 'WiseOne: …I could make my own collection.'], ape: true }],
    drop: { title: 'LOST SOULS V1', sub: 'posted free online', result: '0 sold', note: "Still floating around online in an account I can't open anymore. LOL." },
  },
  {
    nfts: NFT(["Holographic Daniels #3", "FIXXIES #1", "FIXXIES #12"]),
    cameo: true, // the Emberhold dragon crosses the sky
    id: 2, year: '2023', title: 'Fixxies Season', theme: THEMES.tezos, rows: B2.rows(), parAdd: 8,
    band: true,   // friends add parts to the song
    ...withX(B2, {
      scenes: [{ x: 0, name: 'GOING LIVE', sub: '"Hi, I am WiseOne. I am a tech enthusiast."', tod: 'dusk', dark: 0.06, music: { root: 247, tempo: 0.15, scale: [0, 2, 4, 5, 7, 9, 11], layers: 0 } }],
      crowd: [6, 8, 13, 16, 29, 33].map((x, i) => ({ x: B2.at(x), sprite: PEOPLE[i % 5] })).concat([211, 214, 217].map((x, i) => ({ x: B2.at(x), sprite: PEOPLE[i] }))),
    }),
    story: [
      "2023. Full of energy, new ideas. Ain't nobody stopping my shine.",
      'Holographic Daniels. Then FIXXIES, the collection that would take me out of the trenches.',
      'Then a legend brought me to a new art platform and sent me my first credits.',
    ],
    signs: B2.signs(['On Spaces: "HI I AM WISEONE, I AM A TECH ENTHUSIAST"', 'Pulled rugs ahead. Keep moving!', 'Scam DMs fly at you. Stomp = BLOCK', 'Too far to jump. Take over the DM, fly it across, straight through the door', 'Hold toward a wall to slide. Jump off it to WALL JUMP. Something shiny is up there…', 'The way out is up there. Only a scammer\'s account gets in']),
    npcs: [
      { sprite: 'npc_host', name: 'Spaces host', lines: ['Welcome up! Introduce yourself.', 'Tip: take "tech enthusiast" out of your bio.'] },
      { sprite: 'npc_legend', name: 'The Legend', lines: ['You make art? Come build with us.', 'Here: a little something to get you started.'], gift: 25 },
      { sprite: 'npc_mystic', name: 'The Mystic', lines: ["Love your pieces. Let's collab.", 'Your first big sale is close.'] },
    ],
    drop: { title: 'HOLOGRAPHIC DANIELS', sub: 'brought to a new home', result: 'First sale: $0.50', note: "It wasn't the money. It felt like my path had cleared. (Q4: a $25 sale!)" },
  },
  {
    nfts: NFT(["The Collab (1/1)", "FIXXIES #21", "Holographic Daniels #9"]),
    id: 3, year: 'Feb 2024', title: 'The Setup', theme: THEMES.setup, rows: B3.rows(), parAdd: 8,
    ...withX(B3, {
      scenes: [
        { x: 0, name: 'PLAYING BALL', sub: 'February. An ordinary evening.', tod: 'dusk', dark: 0.04, music: { root: 220, tempo: 0.14, scale: [0, 2, 4, 7, 9] } },
        { x: B3.at(54), name: 'YOUR FACE', sub: 'One of you is not you.', tod: 'night', dark: 0.28, music: { root: 196, tempo: 0.13, scale: [0, 3, 5, 6, 7, 10] } },
        { x: B3.at(158), name: 'THE SPACE', sub: 'The whole room is listening.', tod: 'red', dark: 0.26, fade: 24, music: { root: 185, tempo: 0.12, scale: [0, 1, 5, 6, 7, 10] } },
        { x: B3.at(210), name: 'THE TRUTH', sub: 'The real ones knew.', tod: 'dusk', dark: 0.08, fade: 12, music: { root: 220, tempo: 0.18, scale: [0, 2, 4, 7, 9] } },
      ],
      moments: [{ x: B3.at(211), kind: 'truth' }],
      decor: [{ k: 'seats', x: B3.at(170), y: 14 }, { k: 'seats', x: B3.at(188), y: 14 }],
      crowd: [59, 66, 74, 80, 118, 125, 131, 207, 210, 214, 216].map((x, i) => ({ x: B3.at(x), sprite: PEOPLE[i % 5] })),
      shun: [{ x0: B3.at(54), x1: B3.at(209) }],
    }),
    story: [
      'February 2024. Our collab just listed. We were planning a 3D version.',
      'Some people needed a fall guy to promote their copycat collection.',
      'They made a fake handle and told a whole Space it was me. I was out playing ball.',
    ],
    signs: B3.signs(['They set you up on a Space while you were out playing ball', 'Someone made a fake handle of you. It copies your every move, 1.4 seconds behind. Never stand still. Stomp or dash it to block it', 'Two doors. One login. Don\'t log out in between', 'Fell for it? Hold R. Rewind']),
    npcs: [{ sprite: 'npc_host', name: 'Your homie', lines: ['Bro, your phone has been buzzing nonstop.', "Some Space is talking about you. Go!"] }],
    boss: true,
    drop: { title: 'THE TRUTH', sub: 'set the record straight', result: 'Setup survived', note: 'A fake handle in ONE day? Make it make sense. The real ones knew.' },
  },
  {
    nfts: NFT(["AI Track: Suno #4", "Summer Drop #1", "Dope Grandma Badge"]),
    id: 4, year: '2024', title: 'Thin AIR', theme: THEMES.air, rows: B4.rows(), market: true, rainUntil: B4.at(49) * 16, wind: [B4.at(216) * 16, B4.at(222) * 16], parAdd: 8,
    grey: true, marketAt: B4.at(73), marketTo: B4.at(215),   // no colour until the first note; the hype starts after the studio
    ...withX(B4, {
      scenes: [
        { x: 0, name: 'RAIN', sub: 'Nothing feels right.', tod: 'grey', dark: 0.1, music: { root: 196, tempo: 0.2, scale: [0, 2, 4, 7, 9], mute: true } },
        { x: B4.at(49), name: 'THE FIRST NOTE', sub: 'Wait. Play that again.', tod: '', dark: 0, fade: 14, music: { root: 262, tempo: 0.17 } },
        { x: B4.at(74), name: 'HYPE SEASON', sub: 'Everybody launching. Everybody vanishing.', tod: '', dark: 0, music: { root: 277, tempo: 0.14 } },
        { x: B4.at(170), name: 'GRANDMA SEASON', sub: 'Five badges. One prize.', tod: '', dark: 0, music: { root: 262, tempo: 0.16 } },
      ],
      moments: [{ x: B4.at(51), kind: 'colour' }],
      crowd: [53, 58, 63, 68, 122, 172, 178, 190, 199, 205, 226].map((x, i) => ({ x: B4.at(x), sprite: PEOPLE[i % 5] })),
    }),
    story: [
      "Q2 2024. I'd dropped out of architecture. Nothing felt right.",
      'Then AI music arrived, and I found my groove with prompts.',
      'Hype season online. Everybody launching. Everybody vanishing.',
    ],
    signs: B4.signs(['Nothing feels right. Keep walking. It passes.', 'AI music! Grab the notes', 'Ride up. Log in. Fly through', 'Hype rockets go up… then drop. Jump off at the top!', 'AIR balloons pop. Keep hopping', 'VERIFIED ONLY. Wear a fake handle to get in. Dash into one', 'A hype project called AIR. Feel that wind?']),
    npcs: [{ sprite: 'npc_grandma', name: 'Dope Grandma', lines: ['Competition time, baby!', 'Find my 5 badges, win the prize.'] }],
    drop: { title: 'SOUND, SALES & GRANDMA', sub: 'a strange good year', result: '+$40 music · +$60 sale · +$150 Grandma', note: 'Then a hype project called AIR took $100. It disappeared into thin air.' },
  },
  {
    nfts: NFT(["Blue Drop #1", "Red Peak #2", "Toll Receipt"]),
    id: 5, year: '2025', title: 'Tolls & Platforms', theme: THEMES.chains, rows: B5.rows(), zones: [{ until: B5.at(60), ground: { edge: '#84b0ff', edge2: '#3a5ad8' } }, { until: B5.at(125), ground: { body: '#4a1c34', edge: '#ff7a6a', edge2: '#c02a3a', accent: '#ffd66a' } }, { until: B5.at(244), ground: { body: '#343a4c', edge: '#e4e8f4', edge2: '#7a8298', accent: '#84b0ff' } }, { until: B5.at(249), ground: { body: '#3a1c5e', edge: '#ff8ae0', edge2: '#9a2ad0', accent: '#7fe8ff' } }], marketBoss: true, parAdd: 8,
    ...withX(B5, {
      scenes: [
        { x: 0, name: 'NEW PLATFORMS', sub: 'Same broke pocket.', tod: 'blue', dark: 0.2, music: { root: 233, tempo: 0.15 } },
        { x: B5.at(62), name: 'RED CITY', sub: 'Everything costs extra.', tod: 'red', dark: 0.18, fade: 16, music: { root: 208, tempo: 0.13, scale: [0, 3, 5, 7, 10] } },
        { x: B5.at(126), name: 'SILVER CITY', sub: 'The toll reminds you that you are broke.', tod: 'silver', dark: 0.22, fade: 16, music: { root: 196, tempo: 0.16, scale: [0, 2, 3, 7, 8] } },
      ],
    }),
    story: [
      '2025. New platforms, new marketplaces. Same broke pocket.',
      'Platform fees had strong opinions about my bank balance.',
      'So I started streaming.',
    ],
    signs: B5.signs(['2025: new platforms, same old me. Collect coins for the tolls', 'Blue City: cheap tolls. Never sold a thing here, though', "Fee dealers. Never pay to 'unlock' your own money", 'BEAT BLOCKS: blocks appear and vanish on the beat. Hop when they flash', 'Their fees, your gun. Take over the fee dealer', 'Silver City. The tolls remind you that you are broke', 'Tolls on every platform. Keep moving']),
    gates: B5.gates([10, 15, 40]),
    npcs: [{ sprite: 'npc_host', name: 'Stream host', lines: ['Chat3one is live. Want to stream?', 'Share the love with your chat.'] }],
    drop: { title: 'LIVE ON STREAM', sub: 'Chat3one', result: 'Shared $500+ with viewers', note: 'Earned a little. Made a real follower. Worth it.' },
  },
  {
    nfts: NFT(["Podcast Ticket", "Mod Badge", "Wiser (self-portrait)"]),
    id: 6, year: '2026', title: 'Learning & Unlearning', theme: THEMES.cyber, rows: B6.rows(), parAdd: 8,
    gates: B6.gates([]),
    ...withX(B6, {
      scenes: [
        { x: 0, name: 'LEARNING', sub: '200 level. Front row this time too.', tod: '', dark: 0.24, music: { root: 208, tempo: 0.14 } },
        { x: B6.at(24), name: 'UNLEARNING', sub: 'What is done is done.', tod: '', dark: 0.28, music: { root: 196, tempo: 0.13 } },
        { x: B6.at(243), name: 'HIM', sub: 'He has ₦2,000 and a big idea.', tod: '', dark: 0.22, music: { root: 220, tempo: 0.19, scale: [0, 2, 4, 7, 9] } },
      ],
    }),
    zones: [{ until: 183, ground: {} }, { until: 235, ground: groundOf('btc') }, { until: 271, ground: groundOf('tezos') }, { until: 305, ground: groundOf('setup') }, { until: 339, ground: groundOf('air') }, { until: 369, ground: groundOf('chains') }],
    story: [
      '2026. A tech podcast rewired my brain.',
      '200 level, cybersecurity. Moderating streams.',
      'Learning. Unlearning. Still here.',
    ],
    signs: B6.signs(['2026: verify everything. Fake gifts look real', 'NEW: the KENTE SEAL. Stand still and press ↓ to scan. It untangles lies', 'UNLEARN: from here on, what is done is done. No more rewinds', 'One login. One flight. No mistakes', 'Everything you learned. Use it', 'Almost there. Someone is waiting for you']),
    seal: true, learn: true, unlearnAt: 24 * 16,
    msgs: [
      { fake: 'Support: your account is locked. Send ₦5,000 to unlock it', truth: 'Account made 2 days ago, 0 followers. Support never DMs first' },
      { fake: 'GIVEAWAY! Send 1, get 2 back. Only 10 minutes left!', truth: 'Nobody doubles your money. The timer is there so you do not think' },
      { fake: 'Hey, it is WiseOne. New account, send to this one instead', truth: 'Not you. Same photo, different account, 3 days old' },
    ],
    escort: true,
    kidLines: {
      start: ['Is this online money real? I have ₦2,000…', 'Everyone online says this is easy money'],
      egg: 'This account says it is YOU. It must be legit!',
      fake: 'A free gift! I just have to log in on this link?',
      tg: 'He says he can unlock my funds for a small fee',
      dm: 'Support DM\'d me first. So nice of them',
      scammed: ['…I just sent everything. Again.', 'Wait, where did my ₦2,000 go?', 'I clicked it. Of course I clicked it.'],
      retry: 'Okay. Let me try that again.',
      saved: ['Wait… that was a scam?', 'You saw that coming. How?', 'Thank you. I almost fell for it'],
      took: 'You took the hit so he didn\'t.',
    },
    finale: [
      ['kid', 'Who are you?'],
      ['me', 'Someone who has been where you are going.'],
      ['kid', 'Will I make it?'],
      ['me', 'You will lose some. You will learn more.'],
      ['me', 'Keep going. I am still here.'],
    ],
    npcs: [
      { sprite: 'npc_dev', name: 'Lecturer', lines: ['Lesson one: if they ask you to pay to unlock, it is a scam.', 'Lesson two: verify everything.'] },
      { sprite: 'npc_host', name: 'Streamer', lines: ["You're my mod now. Ban the bots!", 'Good work out there.'] },
    ],
    final: true,
    drop: { title: 'STILL HERE', sub: 'four years later', result: 'Wiser. Better.', note: '' },
  },
];

// sealed .seun vaults: each opens only if this run's woven cloth has the chapter's motif.
// Emaa Da, Sika Fre Mogya and Adwinasa are real Asante Kente pattern names (meanings per the kentecloth.net guide);
// the other three are original English names, kept until real names are chosen.
const count = (rows, f) => rows.filter(f).length;
const streak = (rows, f) => { let b = 0, n = 0; for (const v of rows) { n = f(v) ? n + 1 : 0; b = Math.max(b, n); } return b; };
const lastN = (rows, n) => rows.slice(-n);
const VAULTS = {
  1: { name: 'Emaa Da', meaning: '"It has not happened before": innovation, uniqueness', need: 'a lost artwork, and 5 coins in a row', lore: '2021: the ₦2,000 was never the point. Learning to look was.', test: (r) => count(r, (v) => v & 4) >= 1 && streak(r, (v) => v & 8) >= 5 },
  2: { name: 'Twin Gold', need: '2 lost artworks in this run', lore: 'Make the thing you wish existed. Then keep making it.', test: (r) => count(r, (v) => v & 4) >= 2 },
  3: { name: 'Unbroken', fades: true, need: 'no hits in the last 30 steps (the whole Space)', lore: 'They can borrow your name. They cannot borrow your history.', test: (r) => !lastN(r, 30).some((v) => v & 16) },
  4: { name: 'High Thread', need: '12 steps spent high above the ground', lore: 'Some seasons you build on thin air. Build anyway.', test: (r) => count(r, (v) => (v & 3) >= 2) >= 12 },
  5: { name: 'Sika Fre Mogya', meaning: '"Money attracts blood relations": family, responsibility, sharing', need: 'possess a scammer and recover a lost artwork', lore: 'Every platform charges a fee. Pay attention, not just tolls.', test: (r) => count(r, (v) => v & 32) >= 1 && count(r, (v) => v & 4) >= 1 },
  6: { name: 'Adwinasa', meaning: '"All motifs are used up": excellence, superior craftsmanship', fades: true, need: 'a Kente Seal scan, and no hits in the last 30 steps', lore: 'Verify, then trust. In that order.', test: (r) => count(r, (v) => v & 64) >= 1 && !lastN(r, 30).some((v) => v & 16) },
};
for (const L of LEVELS) L.vault = VAULTS[L.id];   // fades: a later hit can undo it, so nothing says "ready" early
// how each year is finished: the goals card after the story, and the pause menu
const GOALS = {
  1: 'Reach the stall', 2: 'Reach the stall', 3: 'Win back THE SPACE, then reach the stall', 4: 'Reach the stall',
  5: 'Beat THE MARKET, then reach the stall. Keep some coins for the tolls', 6: 'Get 2021 you to the stall. Keep some coins for the toll',
};
for (const L of LEVELS) L.goal = GOALS[L.id];

// the secret chapter: unlocked by decrypting the stitched cloth (all six seals)
function L7() {
  const b = new Builder(120);
  b.ground(0, 14).put(2, 13, 'S').put(5, 13, '!').put(10, 13, '!');
  b.put(17, 12, 'h').put(18, 12, 'h').put(21, 10, 'h').put(22, 10, 'h').put(25, 11, 'h').put(26, 11, 'h');
  b.ground(29, 44).put(31, 13, 'C').coins(34, 13, 6).put(40, 13, 'N');
  b.put(47, 11, 'h').put(48, 11, 'h').put(51, 9, 'h').put(52, 9, 'h').put(55, 10, 'h').put(56, 10, 'h').put(59, 12, 'h');
  b.ground(61, 80).put(63, 13, 'C').put(70, 13, '!').coins(66, 12, 3);
  b.put(83, 11, 'h').put(84, 11, 'h').put(87, 9, 'h').put(88, 9, 'h').put(91, 10, 'h').put(92, 10, 'h');
  b.ground(96, 119).coins(100, 13, 5).put(112, 13, 'D');
  return b;
}
export const SECRET = {
  id: 7, year: '2027', title: 'Unwritten', theme: THEMES.future, rows: L7().rows(), seal: true, secret: true,
  story: ['2027.', 'I do not know what happens next.', 'But I know how to read the trenches now.'],
  signs: ['2027. I do not know what is out here yet', 'The path is there. Stand still and press ↓: the Seal shows it', 'Thank you for walking my story. See you out here. — WiseOne'],
  npcs: [{ sprite: 'npc_mystic', name: 'Future you?', lines: ['Do not ask me what happens.', 'Just keep reading the trenches.'] }],
  drop: { title: 'TO BE CONTINUED', sub: '2027', result: 'The future, unwritten', note: 'Thanks for walking it with me.' },
};
// the hidden message in the stitched cloth (shown when all six seals open)
export const CLOTH_MESSAGE = 'To whoever wove this: you walked my four years in an afternoon. The trenches do not end. You just get better at reading them. See you in 2027. — WiseOne';

for (const L of LEVELS) L.par = Math.round((L.rows[0].length * 16) / 132 * 2.6) + (L.parAdd || 0);   // parAdd: seconds for scammers-only sections (waiting for a scammer, flying it)
// NFTs that need more than running, jumping and dashing (the reach test skips these and says why)
export const NFT_NEEDS = { 2: { 1: 'wall jump' }, 3: { 0: 'possession' }, 5: { 0: 'possession', 1: 'possession (fly as a DM)' }, 6: { 0: 'possession' } };

export const ENDING = [
  'Four years. Joy and sadness. Scams and first sales.',
  "I wouldn't change any of it. It made me wiser, and better as a person.",
  'Christian, Muslim, atheist, agnostic, whatever you believe:',
  'be a kind human being. You will never regret it.',
];
