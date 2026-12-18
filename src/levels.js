// The six chapters of WiseOne's crypto journey, 2021 → 2026.
// Tiles: '#' ground, '=' one-way plank, '^' red candles (spikes).
// Entities (picked up in x order): S start, o coin, O big coin, f phishing link (fake FREE GIFT), H vibe (heart), C checkpoint,
// F fake handle, E scam DM, T Telegram trader, N npc, ! sign, D drop stall, R rug tile, P pump rocket,
// b AIR balloon, g grandma token, n music note, G gas gate, M moving plank, B boss trigger,
// X FUD block, K/k block-time platform, I Impersonator start, V scammers-only door, U lesson door, Y lost artwork,
// Z the real gift, Q finale trigger, W sealed .seun vault, J scam message (Seal decrypts), L fake golden plank, h hidden plank (Seal reveals).

export const H = 17;

class Builder {
  constructor(w) { this.w = w; this.g = Array.from({ length: H }, () => Array(w).fill(' ')); }
  set(x, y, c) { if (x >= 0 && x < this.w && y >= 0 && y < H) this.g[y][x] = c; return this; }
  ground(x0, x1, h = 3) { for (let x = x0; x <= x1; x++) for (let y = H - h; y < H; y++) this.set(x, y, '#'); return this; }
  plat(x, y, w, c = '=') { for (let i = 0; i < w; i++) this.set(x + i, y, c); return this; }
  coins(x, y, n, c = 'o') { for (let i = 0; i < n; i++) this.set(x + i, y, c); return this; }
  arc(x, y, n) { for (let i = 0; i < n; i++) this.set(x + i, y - Math.round(Math.sin((i / (n - 1)) * Math.PI) * 2), 'o'); return this; }
  put(x, y, c) { return this.set(x, y, c); }
  block(x0, y0, x1, y1, c = '#') { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) this.set(x, y, c); return this; }
  // open n empty columns at x (everything from x on moves right): new sections go in without renumbering the old layout
  insert(x, n) { for (const r of this.g) r.splice(x, 0, ...Array(n).fill(' ')); this.w += n; return this; }
  rows() { return this.g.map((r) => r.join('')); }
}

const THEMES = {
  btc: { dark: 0.3, amb: 'fire', props: ['palm', 'lamp', 'bus', 'bush', 'umbrella'], sky: ['#1b1030', '#5a2a4a', '#f08a3a'], far: '#3a2040', near: '#24142a', win: '#ffcf7a', winFar: '#a8607a', sun: '#ffd27a', ground: { body: '#3a2a1e', dot: '#4a3828', dot2: '#2a1e14', edge: '#f7b44a', edge2: '#b86a1a', plank: '#c98a4a', plank2: '#8a5a2a' }, music: { root: 220, tempo: 0.16, scale: [0, 2, 4, 7, 9] } },
  tezos: { dark: 0.45, amb: 'confetti', props: ['lamp', 'bush', 'bus'], sky: ['#071a33', '#1d4a8a', '#5fa8ff'], far: '#14325e', near: '#0c2140', win: '#9fe0ff', winFar: '#3f7ac0', stars: true, ground: { body: '#1d3557', dot: '#274770', dot2: '#152842', edge: '#7fdbff', edge2: '#2c7be5', plank: '#8ac8ff', plank2: '#3a78c0' }, music: { root: 247, tempo: 0.15, scale: [0, 2, 4, 5, 7, 9, 11] } },
  setup: { dark: 0.6, darkCol: '#08020f', amb: 'sparks', props: ['lamp', 'bush'], sky: ['#07040f', '#1d0f33', '#3d1f5c'], far: '#2a1645', near: '#160b26', win: '#ff5fa2', winFar: '#6a3a9a', stars: true, ground: { body: '#2a1838', dot: '#3a2250', dot2: '#1c0f28', edge: '#b05cff', edge2: '#6a2ab0', plank: '#9a6ad0', plank2: '#5a2a8a' }, music: { root: 196, tempo: 0.13, scale: [0, 3, 5, 6, 7, 10] } },
  air: { dark: 0, amb: 'pollen', props: ['palm', 'bush', 'umbrella'], sky: ['#7ec8ff', '#b6e2ff', '#ffe8a3'], far: '#a8c8e8', near: '#7aa0c8', win: '#ffffff', winFar: '#d8ecff', sun: '#fff3b0', ground: { body: '#5a4a3a', dot: '#6a5a48', dot2: '#4a3a2c', edge: '#8fe388', edge2: '#4aa04a', plank: '#f2e2c0', plank2: '#b8a080' }, music: { root: 262, tempo: 0.17, scale: [0, 2, 4, 7, 9] } },
  chains: { dark: 0.5, amb: 'blocks', props: ['lamp', 'server', 'bush'], sky: ['#06102a', '#0b2a6a', '#3a5bd9'], far: '#132a5a', near: '#0a1a3a', win: '#8ab4ff', winFar: '#3a5ab0', stars: true, ground: { body: '#1c2440', dot: '#283460', dot2: '#121a30', edge: '#5b8cff', edge2: '#2a4ab0', plank: '#9ab0e0', plank2: '#5a70a0' }, music: { root: 233, tempo: 0.14, scale: [0, 2, 3, 5, 7, 10] } },
  cyber: { dark: 0.62, darkCol: '#010805', amb: 'matrix', props: ['server', 'lamp'], sky: ['#020a07', '#06261b', '#0f3d2e'], far: '#0a2a1e', near: '#05170f', win: '#39ff88', winFar: '#1a8a50', stars: true, ground: { body: '#0c241c', dot: '#123426', dot2: '#081a12', edge: '#39ff88', edge2: '#1a9a50', plank: '#2aff9a', plank2: '#0a8a50' }, music: { root: 208, tempo: 0.13, scale: [0, 3, 5, 7, 10] } },
};
THEMES.future = { ...THEMES.cyber, dark: 0.35, darkCol: '#08040a', amb: 'sparks', props: ['lamp'], sky: ['#140e22', '#3a2a52', '#e8a83a'], far: '#2a1f3f', near: '#1a1228', win: '#f2b705', winFar: '#8a6a2a', stars: true,
  ground: { body: '#2a1a10', dot: '#3a2616', dot2: '#1a0f08', edge: '#f2b705', edge2: '#1f7a3a', plank: '#f2b705', plank2: '#c8102e' } };
for (const [k, t] of Object.entries(THEMES)) t.key = k;   // used to pick the generated music loop
// painted-background settings per chapter (see makeBackground / makeHills / makeSkyline)
THEMES.btc.art = { lowSun: true, clouds: '#ff9a7a', cloudShade: '#c05a5a', hills: '#4a2040', water: '#8a3a3a', trees: true, rim: '#ffb060', sign: '#f7931a' };
THEMES.btc.flowers = ['#ffd34a', '#ff7a5a'];
THEMES.tezos.art = { moon: '#e8f4ff', aurora: ['#3affc0', '#5fa8ff', '#b05cff'], hills: '#0a2244', rim: '#7fdbff', sign: '#2c7be5' };
THEMES.setup.art = { moon: '#ffd0f0', crescent: true, clouds: '#3a1f5c', cloudShade: '#24123d', hills: '#140a26', bubbles: true, rim: '#b05cff', sign: '#ff5fa2' };
THEMES.air.art = { clouds: '#ffffff', cloudShade: '#cfe4f6', hills: '#7ab87a', trees: true, birds: true, rim: '#fff3b0', sign: '#ff5fa2' };
THEMES.air.flowers = ['#ffffff', '#ffd34a', '#ff8ac0'];
THEMES.chains.art = { cubes: '#8ab4ff', hills: '#0a1838', rim: '#5b8cff', sign: '#5b8cff' };
THEMES.cyber.art = { glyphs: '#39ff88', hills: '#03140c', rim: '#39ff88', sign: '#39ff88' };
THEMES.future.art = { aurora: ['#f2b705', '#1f7a3a', '#c8102e'], hills: '#140a1e', rim: '#f2b705', sign: '#f2b705' };

// zone tints for the 2025 chains level (by tile x)
export const ZONES = [
  { until: 60, name: 'BASE', edge: '#5b8cff', edge2: '#2a4ab0', far: '#132a5a' },
  { until: 125, name: 'AVALANCHE', edge: '#ff5a5a', edge2: '#b02a2a', far: '#4a1a24' },
  { until: 999, name: 'ETHEREUM', edge: '#c9ccd6', edge2: '#7a7e8c', far: '#2a2c3a' },
];

function L1() {
  const b = new Builder(130);
  b.ground(0, 30).put(2, 13, 'S').put(5, 13, '!').coins(8, 13, 5).put(15, 13, 'N');
  b.ground(19, 22, 5).coins(19, 11, 4).put(27, 13, '!');
  b.ground(34, 60).plat(38, 11, 4).coins(38, 10, 4).put(44, 13, '!').put(48, 13, 'F').put(53, 13, 'F').put(55, 13, '!').put(57, 13, 'C');
  b.ground(63, 90, 4).put(66, 12, '!').plat(70, 12, 2, '^').plat(75, 10, 3).coins(75, 9, 3).put(78, 12, '!').plat(80, 8, 3).coins(80, 7, 3).put(84, 6, 'O').put(81, 4, 'Y').put(86, 12, 'H').block(88, 11, 89, 12, 'X');
  b.ground(94, 103).put(95, 13, 'C').put(98, 13, '!').coins(100, 13, 3);
  b.put(106, 10, 'Y');
  // the first scammers-only door: a wall to the sky with a red door in it; only a possessed DM gets through (a hook in the first minute)
  b.ground(110, 129).put(111, 13, '!').put(114, 10, 'E').coins(112, 12, 2).block(118, 0, 118, 9).put(118, 13, 'V').coins(119, 12, 2);
  b.put(124, 8, 'Y').put(124, 13, 'W').put(121, 13, 'F').coins(122, 13, 2).put(126, 13, 'D');
  return b;
}
function L2() {
  const b = new Builder(165);   // + 54 columns of new sections, below
  b.ground(0, 20).put(2, 13, 'S').put(5, 13, '!').put(10, 13, 'N').put(17, 13, '!').plat(21, 14, 5, 'R');
  b.ground(26, 50).put(27, 13, 'C').coins(28, 13, 6).put(31, 13, '!').put(36, 10, 'E').ground(44, 46, 6).put(48, 13, 'F');
  b.plat(52, 12, 3, 'R').coins(52, 11, 3).plat(57, 11, 3, 'R').coins(57, 10, 3).put(60, 8, 'Y').plat(62, 12, 3, 'R').coins(62, 11, 3).plat(67, 11, 3, 'R').coins(67, 10, 3);
  b.ground(71, 95).put(73, 13, 'C').put(79, 13, 'N').put(81, 13, '!').block(84, 2, 84, 10).block(88, 2, 88, 10).put(86, 1, 'O').put(87, 3, 'Y').coins(86, 5, 1).coins(86, 8, 1).put(92, 13, 'F');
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
  return b;
}
function L4() {
  const b = new Builder(175);   // + 58 columns of new sections, below
  b.ground(0, 14).put(2, 13, 'S').put(4, 13, '!').ground(17, 30).coins(22, 13, 2).ground(33, 48).put(46, 13, '!');
  b.coins(24, 8, 3).put(27, 8, 'Y').put(39, 7, 'O');
  b.ground(49, 70).put(50, 13, 'C').coins(51, 12, 1, 'n').coins(53, 11, 1, 'n').coins(55, 12, 1, 'n').coins(57, 11, 1, 'n').put(60, 13, 'N').put(67, 13, '!');
  b.put(72, 14, 'P').plat(77, 9, 3).put(78, 7, 'g').coins(77, 8, 1).put(82, 14, 'P');
  b.ground(85, 100, 6).put(86, 10, 'C').put(90, 10, 'F').put(95, 7, 'E').coins(87, 10, 3).put(99, 10, '!');
  b.put(102, 11, 'b').put(106, 10, 'b').put(108, 7, 'g').put(109, 4, 'Y').put(110, 11, 'b').put(114, 10, 'b');
  b.ground(117, 140).put(119, 13, 'C').put(125, 13, 'F').put(130, 10, 'E').put(133, 12, 'g').plat(135, 10, 3).put(136, 8, 'g').coins(122, 13, 3);
  b.coins(142, 7, 4);
  b.ground(141, 174).put(148, 13, 'F').put(150, 12, 'g').put(156, 13, '!').coins(159, 12, 5).put(170, 8, 'Y').put(164, 13, 'W').put(166, 13, 'D');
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
  b.ground(X + 23, X + 27).coins(X + 24, 13, 3);
  return b;
}
function L5() {
  const b = new Builder(226);   // + 58 columns of new sections, below
  b.ground(0, 40).put(2, 13, 'S').put(1, 13, 'V').block(0, 9, 1, 9).put(0, 13, 'Y').put(4, 13, '!').coins(6, 13, 8).plat(14, 11, 6).coins(14, 10, 6).put(24, 13, 'F').coins(26, 13, 6).put(32, 10, 'E').put(38, 13, 'G');
  b.ground(41, 60).put(42, 13, '!').put(48, 13, 'F').coins(50, 13, 5);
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
  return b;
}
function L6() {
  const b = new Builder(232);   // + 64 columns of new sections, below
  b.ground(0, 22).put(2, 13, 'S').put(1, 13, 'V').block(0, 9, 1, 9).put(0, 13, 'Y').put(19, 13, 'F').put(4, 13, '!').put(9, 13, 'N').coins(12, 13, 3).put(15, 13, 'f').coins(16, 13, 3).put(7, 13, '!').put(21, 13, '!');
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

const NFT = (names) => names.map((name) => ({ name }));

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
    id: 1, year: '2021', title: 'The ₦2,000 Prize', theme: THEMES.btc, rows: L1().rows(),
    story: [
      'August 2021. I won ₦2,000 in a trading app giveaway. About $1.50.',
      'It lit something in me. New tech. New things to learn.',
      'That Sunday, a guy at church showed me a cartoon ape picture worth a fortune. I thought: I could make my own collection.',
    ],
    signs: ['← → or A / D to move  ·  Space to jump', 'Press jump again in the air: DOUBLE JUMP', 'Fake handles! Jump on them to BLOCK', 'Made a mistake? HOLD R to REWIND time. Costs coins. Works even while falling to your doom', 'Red candles hurt. Jump over them', 'In the air, press ↓ to GROUND POUND. Smash LIE blocks', 'Shift / X: DASH (any direction). One per jump. Too far to jump? Dash.', 'SCAMMERS ONLY. DASH into the DM to take over its account, then fly it through the red door.'],
    npcs: [{ sprite: 'npc_ape', name: 'Church guy', lines: ['See this ape? Costs more than a car.', 'WiseOne: …I could make my own collection.'], ape: true }],
    drop: { title: 'LOST SOULS V1', sub: 'posted free online', result: '0 sold', note: "Still floating around online in an account I can't open anymore. LOL." },
  },
  {
    nfts: NFT(["Holographic Daniels #3", "FIXXIES #1", "FIXXIES #12"]),
    cameo: true, // the Emberhold dragon crosses the sky
    id: 2, year: '2023', title: 'Fixxies Season', theme: THEMES.tezos, rows: L2().rows(), parAdd: 8,
    story: [
      "2023. Full of energy, new ideas. Ain't nobody stopping my shine.",
      'Holographic Daniels. Then FIXXIES, the collection that would take me out of the trenches.',
      'Then a legend brought me to a new art platform and sent me my first credits.',
    ],
    signs: ['On Spaces: "HI I AM WISEONE, I AM A TECH ENTHUSIAST"', 'Pulled rugs ahead. Keep moving!', 'Scam DMs fly at you. Stomp = BLOCK', 'Too far to jump. Take over the DM, fly it across, straight through the door', 'Hold toward a wall to slide. Jump off it to WALL JUMP. Something shiny is up there…', 'The way out is up there. Only a scammer\'s account gets in'],
    npcs: [
      { sprite: 'npc_host', name: 'Spaces host', lines: ['Welcome up! Introduce yourself.', 'Tip: take "tech enthusiast" out of your bio.'] },
      { sprite: 'npc_legend', name: 'The Legend', lines: ['You make art? Come build with us.', 'Here: a little something to get you started.'], gift: 25 },
      { sprite: 'npc_mystic', name: 'The Mystic', lines: ["Love your pieces. Let's collab.", 'Your first big sale is close.'] },
    ],
    drop: { title: 'HOLOGRAPHIC DANIELS', sub: 'brought to a new home', result: 'First sale: $0.50', note: "It wasn't the money. It felt like my path had cleared. (Q4: a $25 sale!)" },
  },
  {
    nfts: NFT(["The Collab (1/1)", "FIXXIES #21", "Holographic Daniels #9"]),
    id: 3, year: 'Feb 2024', title: 'The Setup', theme: THEMES.setup, rows: L3().rows(), parAdd: 8,
    story: [
      'February 2024. Our collab just listed. We were planning a 3D version.',
      'Some people needed a fall guy to promote their copycat collection.',
      'They made a fake handle and told a whole Space it was me. I was out playing ball.',
    ],
    signs: ['They set you up on a Space while you were out playing ball', 'Someone made a fake handle of you. It copies your every move, 1.4 seconds behind. Never stand still. Stomp or dash it to block it', 'Two doors. One login. Don\'t log out in between', 'Fell for it? Hold R. Rewind'],
    npcs: [{ sprite: 'npc_host', name: 'Your homie', lines: ['Bro, your phone has been buzzing nonstop.', "Some Space is talking about you. Go!"] }],
    boss: true,
    drop: { title: 'THE TRUTH', sub: 'set the record straight', result: 'Setup survived', note: 'A fake handle in ONE day? Make it make sense. The real ones knew.' },
  },
  {
    nfts: NFT(["AI Track: Suno #4", "Summer Drop #1", "Dope Grandma Badge"]),
    id: 4, year: '2024', title: 'Thin AIR', theme: THEMES.air, rows: L4().rows(), market: true, rainUntil: 46 * 16, wind: [215 * 16, 223 * 16], parAdd: 8,
    story: [
      "Q2 2024. I'd dropped out of architecture. Nothing felt right.",
      'Then AI music arrived, and I found my groove with prompts.',
      'Hype season online. Everybody launching. Everybody vanishing.',
    ],
    signs: ['Nothing feels right. Keep walking. It passes.', 'AI music! Grab the notes', 'Hype rockets go up… then drop. Jump off at the top!', 'Ride up. Log in. Fly through', 'AIR balloons pop. Keep hopping', 'VERIFIED ONLY. Wear a fake handle to get in. Dash into one', 'A hype project called AIR. Feel that wind?'],
    npcs: [{ sprite: 'npc_grandma', name: 'Dope Grandma', lines: ['Competition time, baby!', 'Find my 5 badges, win the prize.'] }],
    drop: { title: 'SOUND, SALES & GRANDMA', sub: 'a strange good year', result: '+$40 music · +$60 sale · +$150 Grandma', note: 'Then a hype project called AIR took $100. It disappeared into thin air.' },
  },
  {
    nfts: NFT(["Blue Drop #1", "Red Peak #2", "Toll Receipt"]),
    id: 5, year: '2025', title: 'Tolls & Platforms', theme: THEMES.chains, rows: L5().rows(), zones: true, marketBoss: true, parAdd: 8,
    story: [
      '2025. New platforms, new marketplaces. Same broke pocket.',
      'Platform fees had strong opinions about my bank balance.',
      'So I started streaming.',
    ],
    signs: ['2025: new platforms, same old me. Collect coins for the tolls', 'Blue City: cheap tolls. Never sold a thing here, though', "Fee dealers. Never pay to 'unlock' your own money", 'BEAT BLOCKS: blocks appear and vanish on the beat. Hop when they flash', 'Their fees, your gun. Take over the fee dealer', 'Silver City. The tolls remind you that you are broke', 'Tolls on every platform. Keep moving'],
    gates: [10, 15, 40],
    npcs: [{ sprite: 'npc_host', name: 'Stream host', lines: ['Chat3one is live. Want to stream?', 'Share the love with your chat.'] }],
    drop: { title: 'LIVE ON STREAM', sub: 'Chat3one', result: 'Shared $500+ with viewers', note: 'Earned a little. Made a real follower. Worth it.' },
  },
  {
    nfts: NFT(["Podcast Ticket", "Mod Badge", "Wiser (self-portrait)"]),
    id: 6, year: '2026', title: 'Learning & Unlearning', theme: THEMES.cyber, rows: L6().rows(), parAdd: 8,
    story: [
      '2026. A tech podcast rewired my brain.',
      '200 level, cybersecurity. Moderating streams.',
      'Learning. Unlearning. Still here.',
    ],
    signs: ['2026: verify everything. Fake gifts look real', 'NEW: the KENTE SEAL. Stand still and press ↓ to scan. It untangles lies', 'UNLEARN: from here on, what is done is done. No more rewinds', 'One login. One flight. No mistakes', 'Everything you learned. Use it', 'Almost there. Someone is waiting for you'],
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
  3: { name: 'Unbroken', need: 'no hits in the last 30 steps (the whole Space)', lore: 'They can borrow your name. They cannot borrow your history.', test: (r) => !lastN(r, 30).some((v) => v & 16) },
  4: { name: 'High Thread', need: '12 steps spent high above the ground', lore: 'Some seasons you build on thin air. Build anyway.', test: (r) => count(r, (v) => (v & 3) >= 2) >= 12 },
  5: { name: 'Sika Fre Mogya', meaning: '"Money attracts blood relations": family, responsibility, sharing', need: 'possess a scammer and recover a lost artwork', lore: 'Every platform charges a fee. Pay attention, not just tolls.', test: (r) => count(r, (v) => v & 32) >= 1 && count(r, (v) => v & 4) >= 1 },
  6: { name: 'Adwinasa', meaning: '"All motifs are used up": excellence, superior craftsmanship', need: 'a Kente Seal scan, and no hits in the last 30 steps', lore: 'Verify, then trust. In that order.', test: (r) => count(r, (v) => v & 64) >= 1 && !lastN(r, 30).some((v) => v & 16) },
};
for (const L of LEVELS) L.vault = VAULTS[L.id];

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
