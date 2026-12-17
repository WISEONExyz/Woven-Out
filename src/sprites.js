// Pixel art defined as strings, baked once into canvases (with an automatic dark outline).
const OUTLINE = '#120d14';

function bake(rows, pal, outline = true) {
  const h = rows.length, w = Math.max(...rows.map((r) => r.length));
  const pad = outline ? 1 : 0;
  const c = document.createElement('canvas');
  c.width = w + pad * 2; c.height = h + pad * 2;
  const g = c.getContext('2d');
  const solid = (x, y) => y >= 0 && y < h && x >= 0 && x < w && rows[y][x] && rows[y][x] !== '.' && pal[rows[y][x]];
  if (outline) {
    g.fillStyle = OUTLINE;
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
      if (solid(x, y)) continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) g.fillRect(x + pad, y + pad, 1, 1);
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = rows[y][x];
    if (!ch || ch === '.' || !pal[ch]) continue;
    g.fillStyle = pal[ch]; g.fillRect(x + pad, y + pad, 1, 1);
  }
  return c;
}
function flip(src) {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const g = c.getContext('2d');
  g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0);
  return c;
}
const both = (rows, pal) => { const r = bake(rows, pal); return { r, l: flip(r) }; };

// ---------- WiseOne ----------
// 16×21 pixel hero, composed from a head+torso template, per-pose legs and arm overlays.
// Base palette letters come from the skin; shades (uppercase / extra letters) are derived.
const HERO = { c: '#f7931a', k: '#b8650a', s: '#8a5232', e: '#1a1010', h: '#23262e', o: '#f7931a', j: '#3b5ba5', w: '#f2f2f2', m: '#3a2014' };
function hexMix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (sh) => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t);
  return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
}
const dark = (c, t) => hexMix(c, '#0a0610', t), light = (c, t) => hexMix(c, '#ffffff', t);
function heroPal(P) {
  return {
    ...P,
    C: dark(P.c, 0.35), y: light(P.c, 0.45),            // cap shadow / highlight
    S: dark(P.s, 0.3), t: light(P.s, 0.25),             // skin shadow / highlight
    a: dark(P.m, 0.2),                                   // hair
    H: dark(P.h, 0.45), L: light(P.h, 0.32),             // hoodie shadow / light
    J: dark(P.j, 0.4), i: light(P.j, 0.25),             // jeans shadow / light
    W: dark(P.w, 0.55), q: P.c,                          // soles, shoe accent
  };
}
// rows 0-14: head and torso (facing right). Row 0 is spare headroom for the bob.
const H_TOP = [
  '................',
  '.....cccccc.....',
  '....cyyccccc....',
  '...cyccccccCc...',
  '...cccccccccCkkk',
  '...aaStssaas....',
  '...aStssswes....',
  '...aSSsssssst...',
  '....SsssmmsS....',
  '.....SmmmmS.....',
  '....HHLhhhhH....',
  '...HHhhhhhhhH...',
  '...Hhhhhoohhh...',
  '...HhhhhoohLh...',
  '...HHhhhhhhhH...',
];
const H_LEGS = {
  stand: ['....JJjjjijj....', '....Jjj..jji....', '....Jjj..jji....', '....qWW..wwqW...', '....WWW..WWWW...'],
  runA: ['....JJjjjjij....', '...Jjj...jjji...', '..Jjj.....jjj...', '.JJj.......wwqW.', 'WWW........WWWW.'],
  runB: ['.....Jjjjjj.....', '...JJj..jji.....', '..WWq...jji.....', '........wwqW....', '........WWWW....'],
  runC: ['....JJjjjjij....', '...jjj...JJj....', '..jji.....JJj...', '.wwq.......JJj..', 'WWWW........WWW.'],
  runD: ['.....jjjjJJ.....', '.....jji..JJj...', '.....jji...qWW..', '....wwqW........', '....WWWW........'],
  jump: ['....JJjjjjij....', '....Jjj..jjjj...', '...Jjj....jjjw..', '...WWq....WWWq..', '................'],
  fall: ['....JJjjjjij....', '...Jjj...jjj....', '...Jj.....jji...', '..Jj.......jj...', '.WWq.......wwqW.'],
  wall: ['....JJjjjjij....', '....Jjj..jjj....', '....Jjj...jji...', '....qWW...wwqW..', '....WWW...WWWW..'],
};
// arm overlays: [row, string]; letters drawn over the body ('front') or under it ('back')
const ARM = {
  down: [[11, '........HL......'], [12, '........HL......'], [13, '........HL......'], [14, '........tS......']],
  fwd: [[11, '........HLL.....'], [12, '.........HLL....'], [13, '...........tS...']],
  back: [[11, '......LH........'], [12, '.....LH.........'], [13, '....tS..........']],
  up: [[7, '...........tS...'], [8, '..........LH....'], [9, '.........LH.....'], [10, '........HL......']],
  wall: [[9, '............tS..'], [10, '..........LLH...'], [11, '.........HL.....']],
  flail: [[8, '.tS.........tS..'], [9, '..LH........HL..'], [10, '...HL......LH...']],
};
const BACK_ARM = {
  fwd: [[11, '............HH..'], [12, '.............Ss.']],
  back: [[12, '..HH............'], [13, '.Ss.............']],
};
function grid(h = 20) { return Array.from({ length: h }, () => Array(16).fill('.')); }
function paint(G, rows, y0 = 0, x0 = 0) {
  rows.forEach((r, i) => { const y = y0 + i; if (y < 0 || y >= G.length) return; for (let x = 0; x < r.length; x++) if (r[x] !== '.' && x + x0 >= 0 && x + x0 < 16) G[y][x + x0] = r[x]; });
}
function paintArm(G, arm, dy = 0, dx = 0) { for (const [y, r] of arm) paint(G, [r], y + dy, dx); }
// compose a frame: legs occupy rows 15-19 (soles on row 19 = the ground); `bob` lifts the upper body by 1, `drop` lowers it by n
function frame(legs, arm, opt = {}) {
  const G = grid(), up = opt.bob ? -1 : opt.drop || 0, dx = opt.dx || 0;
  if (opt.back) paintArm(G, opt.back, up, dx);
  paint(G, legs, 15);
  if (opt.bob) paint(G, [legs[0]], 14);             // stretch the hips when the body rises
  paint(G, H_TOP, up, dx);
  if (arm) paintArm(G, arm, up, dx);
  return G.map((r) => r.join(''));
}
const H_FRAMES = {
  stand: frame(H_LEGS.stand, ARM.down),
  stand2: frame(H_LEGS.stand, ARM.down, { drop: 1 }),   // breathing: upper body sinks 1px
  runA: frame(H_LEGS.runA, ARM.back, { back: BACK_ARM.fwd }),
  runB: frame(H_LEGS.runB, ARM.down, { bob: true }),
  runC: frame(H_LEGS.runC, ARM.fwd, { back: BACK_ARM.back }),
  runD: frame(H_LEGS.runD, ARM.down, { bob: true }),
  jump: frame(H_LEGS.jump, ARM.up),
  fall: frame(H_LEGS.fall, ARM.flail),
  wall: frame(H_LEGS.wall, ARM.wall),
  dash: frame(['...JJjjjjjij....', '.Jjjj...jjj.....', 'WWq......jji....', '.........wwqW...', '.........WWWW...'], [[11, '.........HLLLL..'], [12, '..............tS']], { dx: 1, back: [[11, '..HHH...........'], [12, '.Ss.............']] }),
  pound: frame(['................', '................', '...JJjjjjjjij...', '...qWW....wwqW..', '...WWW....WWWW..'], [[3, '..tS........tS..'], [4, '..LH........HL..'], [5, '...HL......LH...']], { drop: 3 }),
};
export const HERO_POSES = Object.keys(H_FRAMES);
// ---------- tiny helpers for UI icons ----------
export const S = {};

// Unlockable outfits (palette swaps of WiseOne)
export const SKINS = {
  classic: { name: 'Classic', need: 0, pal: {} },
  tezos: { name: 'Lagoon Blue', need: 3, pal: { c: '#2c7be5', k: '#1d3557', o: '#7fdbff', h: '#14284a' } },
  laser: { name: 'Red Eyes', need: 6, pal: { e: '#ff2f45', c: '#1a1a1a', k: '#444444', o: '#ff2f45' } },
  gold: { name: 'Gold Hoodie', need: 9, pal: { h: '#a8781a', o: '#fff6d8', c: '#ffd34a', k: '#b8860b' } },
  matrix: { name: 'Matrix', need: 12, pal: { h: '#0c241c', o: '#39ff88', c: '#39ff88', k: '#0a8a50', j: '#123426' } },
  kente: { name: 'Kente', need: 'vaults', pal: { h: '#1f7a3a', o: '#f2b705', c: '#f2b705', k: '#c8102e', j: '#14100c', w: '#f2b705' } },
  diamond: { name: 'Steady Hands', need: 15, pal: { h: '#6ab0e0', o: '#ffffff', c: '#e0f7ff', k: '#9ad8ff', j: '#3a5a8a', w: '#9ad8ff' } },
};
export function buildHero(skin = 'classic') {
  const P = heroPal({ ...HERO, ...(SKINS[skin] || SKINS.classic).pal });
  for (const [k, rows] of Object.entries(H_FRAMES)) S['hero_' + k] = both(rows, P);
  S.hero_hurt = both(H_FRAMES.fall, { ...P, h: '#ff4a4a', H: '#b02a2a', L: '#ff8a8a', s: '#ffb0a0', S: '#e08070', t: '#ffd0c0' });
}

// Tiny pieces of "lost NFT" art in the styles of the real collections
function nftArt(seed, style) {
  const c = document.createElement('canvas'); c.width = c.height = 12;
  const g = c.getContext('2d');
  const R = (i) => hash(seed * 31 + i, seed + 7);
  const pals = {
    souls: ['#1a0a2a', '#6a3a9a', '#d9c0ff'], seun: ['#3a1a0a', '#f7931a', '#ffe0a0'], holo: ['#0a2a3a', '#ff5fa2', '#7fe8ff'],
    fixx: ['#14101a', '#39ff88', '#ffd34a'], gold: ['#2a1a0a', '#ffd34a', '#ffffff'], chain: ['#06102a', '#5b8cff', '#ff5a5a'],
  }[style];
  g.fillStyle = pals[0]; g.fillRect(0, 0, 12, 12);
  for (let i = 0; i < 26; i++) { g.fillStyle = pals[1 + (R(i) > 0.7 ? 1 : 0)]; g.fillRect((R(i + 50) * 12) | 0, (R(i + 99) * 12) | 0, 1 + ((R(i + 3) * 2) | 0), 1); }
  // a little head silhouette, like the collections' portraits
  g.fillStyle = pals[2]; g.fillRect(4, 3, 4, 4); g.fillRect(3, 7, 6, 4);
  g.fillStyle = pals[0]; g.fillRect(5, 5, 1, 1); g.fillRect(7, 5, 1, 1);
  return c;
}

export function buildSprites(skin) {
  buildHero(skin);
  // the Impersonator: a glitched fake WiseOne
  const FAKE = heroPal({ ...HERO, c: '#b04cff', k: '#6a1fb0', h: '#3a0a2a', o: '#ff2f5a', j: '#2a1838', s: '#4a2a3a', w: '#ff7ad9', m: '#1a0a1a' });
  for (const [k, rows] of Object.entries(H_FRAMES)) S['fake_' + k] = both(rows, FAKE);
  for (const k of Object.keys(H_FRAMES)) { glitchKit(S['fake_' + k].r); glitchKit(S['fake_' + k].l); }   // glitch tints baked here, never in the frame loop
  // ghost (copy-trade replay of your best run): a single pale frame
  // the Emberhold dragon (cameo + ride mode): ember-red scales, gold belly, two wing frames
  {
    const DR = { r: '#c8321e', R: '#8a1e14', o: '#ff7a2a', y: '#ffd34a', Y: '#e0a020', w: '#5a1410', W: '#9a2a1a', e: '#fff2a0', k: '#2a0a08', h: '#f2e2c0' };
    const body = [
      '..........................',
      '..........................',
      '..........................',
      '..........................',
      '..........................',
      '.....................rr...',
      '...................rrrrrh.',
      '..h...............rrerrrr.',
      '.rr..............rrrrrkrrr',
      'rrRr.....rrrrrrrrrrrRr....',
      '.rRrrrrrrrrrrrrrrrrrR.....',
      '...RRrrrryyyyyyyyyrrR.....',
      '.....RRryYyYyYyYyrR.......',
      '.......Rrr.....rrR........',
      '.......kk......kk.........',
    ];
    const wingUp = [[0, '.......W..................'], [1, '......WwW.................'], [2, '.....WwwwW................'], [3, '....WwwwwwWW..............'], [4, '...WwwwwwwwwWW............'], [5, '...WwwwwwwwwwwWW..........'], [6, '....WWwwwwwwwwwwW.........'], [7, '......WWWwwwwwwW..........'], [8, '.........WWWWWW...........']];
    const wingDn = [[9, '..........WWWWWW..........'], [10, '..........WwwwwwWW........'], [11, '..........WwwwwwwwW.......'], [12, '...........WwwwwwwW.......'], [13, '............WwwwwW........'], [14, '.............WWWW.........']];
    const mk = (wing, over) => { const G = body.map((r) => r.split('')); const put = () => wing.forEach(([y, r]) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.' && (over || G[y][x] === '.')) G[y][x] = r[x]; }); put(); return G.map((r) => r.join('')); };
    S.dragon_up = both(mk(wingUp, false), DR); S.dragon_dn = both(mk(wingDn, true), DR);
    const FB = { y: '#fff2a0', o: '#ffb040', r: '#ff5a1a', R: '#c8321e' };
    S.fire0 = both(['....RRrr....', '..RRrroooy..', '.RRrrooyyyy.', 'RRrroooyyyyy', '.RRrrooyyyy.', '..RRrroooy..', '....RRrr....'], FB);
    S.fire1 = both(['.....Rrr....', '..RRrrooy...', 'RRRrrooyyyy.', '.Rrroooyyyyy', 'RRRrrooyyyy.', '..RRrrooy...', '.....Rrr....'], FB);
  }
  // .seun vault: steel chest wrapped in a Kente band, gold lock; the brute-force bot; scam messages
  {
    const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };
    const K = ['#f2b705', '#1f7a3a', '#c8102e', '#14100c'];
    const body = (g, open) => {
      g.fillStyle = OUTLINE; g.fillRect(0, 2, 26, 28);
      g.fillStyle = open ? '#3a3e4a' : '#5a5f6e'; g.fillRect(1, 3, 24, 26);
      g.fillStyle = '#8a90a0'; g.fillRect(1, 3, 24, 1); g.fillRect(1, 3, 1, 26);
      g.fillStyle = '#3a3e4a'; g.fillRect(24, 3, 1, 26); g.fillRect(1, 28, 24, 1);
      for (let i = 0; i < 8; i++) { g.fillStyle = K[i % 4]; g.fillRect(1 + i * 3, 12, 3, 6); g.fillStyle = K[(i + 2) % 4]; g.fillRect(2 + i * 3, 14, 1, 2); }
      g.fillStyle = OUTLINE; g.fillRect(1, 11, 24, 1); g.fillRect(1, 18, 24, 1);
      for (const [x, y] of [[3, 5], [21, 5], [3, 25], [21, 25]]) { g.fillStyle = '#c9ccd6'; g.fillRect(x, y, 2, 2); }
    };
    S.vault = mk(26, 30, (g) => {
      body(g, false);
      g.fillStyle = OUTLINE; g.fillRect(9, 6, 8, 5); g.fillStyle = '#f2b705'; g.fillRect(10, 7, 6, 3); g.fillStyle = '#14100c'; g.fillRect(12, 8, 2, 1);
      g.fillStyle = OUTLINE; g.fillRect(9, 20, 8, 7); g.fillStyle = '#f2b705'; g.fillRect(10, 21, 6, 5); g.fillStyle = OUTLINE; g.fillRect(12, 22, 2, 3);
      g.fillStyle = '#c9ccd6'; g.fillRect(11, 18, 1, 2); g.fillRect(14, 18, 1, 2);
    });
    S.vault_open = mk(26, 30, (g) => {
      body(g, true);
      const gr = g.createLinearGradient(0, 4, 0, 28); gr.addColorStop(0, '#fff2a0'); gr.addColorStop(1, '#f2b705');
      g.fillStyle = gr; g.fillRect(4, 5, 18, 5); g.fillRect(4, 20, 18, 7);
      g.fillStyle = '#ffffff'; g.fillRect(8, 22, 2, 2); g.fillRect(15, 6, 2, 2);
    });
    S.bot = mk(10, 14, (g) => {
      g.fillStyle = OUTLINE; g.fillRect(0, 0, 10, 8); g.fillRect(2, 8, 6, 5); g.fillRect(4, -1, 2, 2);
      g.fillStyle = '#3a4a5a'; g.fillRect(1, 1, 8, 6); g.fillStyle = '#6a7a8a'; g.fillRect(3, 9, 4, 3);
      g.fillStyle = '#ff2f45'; g.fillRect(4, 0, 2, 1);
    });
    const bubble = (fill, ink, glyph) => mk(16, 14, (g) => {
      g.fillStyle = OUTLINE; g.fillRect(0, 0, 16, 11); g.fillRect(3, 11, 3, 2);
      g.fillStyle = fill; g.fillRect(1, 1, 14, 9); g.fillRect(4, 10, 1, 2);
      g.fillStyle = ink; glyph.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '1') g.fillRect(3 + x, 2 + y, 1, 1); });
    });
    S.msg = bubble('#ffd0e8', '#b0206a', ['1011011101', '0110101011', '1101110110', '0101011010', '1011101101', '0110110011', '1011011011']);
    S.msg_ok = bubble('#c8ffd8', '#127a3a', ['0000000011', '0000000110', '0000001100', '1000011000', '1100110000', '0111100000', '0011000000']);
  }
  // 2021 WiseOne: younger (no beard), plain grey hoodie, faded jeans
  { const KID = heroPal({ ...HERO, h: '#6a7080', o: '#f7931a', j: '#6a88b8', m: HERO.s }); for (const k of ['stand', 'runA', 'runB', 'runC', 'runD']) S['kid_' + k] = both(H_FRAMES[k], KID); }
  const GH = {}; for (const ch of 'cCykseStamhHLojJiwWq') GH[ch] = '#9ad8ff'; GH.o = GH.y = GH.t = GH.L = '#ffffff';
  S.ghost = both(H_FRAMES.stand, GH);

  // props
  S.lamp = bake(['.kkkk.', 'kyyyyk', '.kyyk.', '..kk..', '..kk..', '..kk..', '..kk..', '..kk..', '..kk..', '..kk..', '..kk..', '..kk..', '..kk..', '..kk..', '..kk..', '..kk..', '..kk..', '..kk..', '.kkkk.', 'kkkkkk'], { k: '#2a2a34', y: '#fff2b0' });
  S.bush = bake(['....gggg......', '..ggGggggg....', '.gggggGgggggg.', 'ggGgggggggGggg', 'gggggggggggggg', '.gggGggggggggg'], { g: '#3f8a3a', G: '#5fb04a' });
  S.palm = bake([
    '..gg......gg....', '...ggg..ggg.....', 'gggggggggggggg..', '.gg..gggg...gg..', 'g....gtg.....g..', '......tt........', '......tt........', '.....tt.........',
    '.....tt.........', '.....tt.........', '......tt........', '......tt........', '......tt........', '.....tt.........', '.....tt.........', '.....tt.........', '......tt........', '......tt........', '.....tttt.......',
  ], { g: '#3f9a4a', t: '#8a5a32' });
  S.bus = bake([
    '..yyyyyyyyyyyyyyyyyyyyyyyy...', '.yywwwwywwwwywwwwywwwwywwwy..', '.yywwwwywwwwywwwwywwwwywwwyy.', '.yywwwwywwwwywwwwywwwwywwwyyy',
    '.yyyyyyyyyyyyyyyyyyyyyyyyyyyy', '.ykkkkkkkkkkkkkkkkkkkkkkkkkky', '.yyyyyyyyyyyyyyyyyyyyyyyyyyyy', '.yyyyrryyyyyyyyyyyyyyyyyrryyy', '..yy.bb.yyyyyyyyyyyyyyy.bb.yy', '.....bb.................bb...',
  ], { y: '#ffd21a', w: '#9ad8ff', k: '#1a1a1a', r: '#ff4a2a', b: '#222222' });
  S.umbrella = bake(['....rrrwwwrrr....', '..rrrwwwrrrwwwr..', '.rrwwwrrrwwwrrrw.', 'rrwwwrrrwwwrrrwww', '........k........', '........k........', '........k........', '........k........', '........k........', '........k........', '.......kkk.......'], { r: '#e8473b', w: '#fff3dc', k: '#3a2a1a' });
  S.server = bake(['kkkkkkkkkk', 'kggkkkkrkk', 'kkkkkkkkkk', 'kgkkgkkgkk', 'kkkkkkkkkk', 'kggkkkkgkk', 'kkkkkkkkkk', 'kgkkgkkrkk', 'kkkkkkkkkk', 'kkkkkkkkkk'], { k: '#16201c', g: '#39ff88', r: '#ff4a4a' });
  // FUD block (breakable): bevelled stone, cracks, red stencil letters
  {
    const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d');
    g.fillStyle = '#2a1a10'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = '#8a6440'; g.fillRect(1, 1, 14, 14);
    g.fillStyle = '#b08458'; g.fillRect(1, 1, 14, 1); g.fillRect(1, 1, 1, 14);
    g.fillStyle = '#5e4028'; g.fillRect(1, 14, 14, 1); g.fillRect(14, 1, 1, 14);
    for (let i = 0; i < 18; i++) { g.fillStyle = hash(i, 5) > 0.5 ? '#7a5636' : '#9a7048'; g.fillRect(2 + ((hash(i, 6) * 12) | 0), 2 + ((hash(i, 7) * 12) | 0), 1, 1); }
    g.fillStyle = '#3a2614'; [[3, 2], [4, 3], [4, 4], [5, 5], [11, 11], [12, 12], [12, 13], [10, 12]].forEach(([x, y]) => g.fillRect(x, y, 1, 1));
    const L = { L: ['100', '100', '100', '100', '111'], I: ['111', '010', '010', '010', '111'], E: ['111', '100', '110', '100', '111'] };
    ['L', 'I', 'E'].forEach((ch, k) => L[ch].forEach((r, y) => { for (let x = 0; x < 3; x++) if (r[x] === '1') { g.fillStyle = '#5a0a14'; g.fillRect(2 + k * 4 + x, 6 + y + 1, 1, 1); g.fillStyle = '#ff2f45'; g.fillRect(2 + k * 4 + x, 6 + y, 1, 1); } }));
    S.fud = c;
  }
  // radial light sprite (white → transparent)
  const L = document.createElement('canvas'); L.width = L.height = 64;
  const lg = L.getContext('2d'), grd = lg.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.45, 'rgba(255,255,255,0.55)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  lg.fillStyle = grd; lg.fillRect(0, 0, 64, 64);
  S.light = L;
  ['souls', 'seun', 'holo', 'fixx', 'gold', 'chain'].forEach((st, i) => { S['nft' + i] = nftArt(i + 1, st); });
  S.nftArt = nftArt;
  const tint = (col) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.drawImage(L, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, 64, 64); return c; };
  S.glowWarm = tint('#ffb040'); S.glowGold = tint('#ffd34a'); S.glowRed = tint('#ff3050'); S.glowPurple = tint('#b04cff'); S.glowGreen = tint('#39ff88'); S.glowBlue = tint('#5fb0ff');

  // fake handle: an angry default-avatar egg on little legs (V brows, red eyes, frown)
  const EGG = { w: '#f2efe6', h: '#ffffff', W: '#b8b2a2', d: '#1a1010', r: '#e02f45', k: '#2a2a38' };
  const eggTop = ['....wwww....', '..wwhwwwww..', '.wwhwwwwwww.', '.wdwwwwwwdw.', '.wwddwwddww.', '.wwrdwwdrww.', '.wwwwwwwwww.', '.Wwwwddwwww.', '.WWwdwwdwWW.', '..WWWWWWWW..', '...WWWWWW...'];
  S.egg_a = both([...eggTop, '...kk..kk...', '..kkk..kkk..'], EGG);
  S.egg_b = both([...eggTop, '....kk.kk...', '...kkk.kkk..'], EGG);

  // scam DM: a shaded envelope on bat wings, red wax seal, angry eyes and a notification badge
  {
    const ENV = { p: '#f4f1ea', P: '#c9c2b4', f: '#a89e8c', r: '#c4203a', t: '#ff6a7a', v: '#2a1640', V: '#6a3a8a', u: '#9a5ac0', R: '#ff2f45', w: '#ffffff', e: '#1a0a14', y: '#ffd34a' };
    const envelope = ['PPPPPPPPPPPPPP', 'pfppppppppppfP', 'ppfpyeppeyfppP', 'pppfpptrpfpppP', 'ppppffrrffpppP', 'ppppppppppppPP', 'PPPPPPPPPPPPPP'];
    const wingsUp = { L: ['v...', 'Vv..', 'uVv.', '.uVv', '..vv'], R: ['...v', '..vV', '.vVu', 'vVu.', 'vv..'], y: 0 };
    const wingsDn = { L: ['..vv', '.uVv', 'uVv.', 'Vv..', 'v...'], R: ['vv..', 'vVu.', '.vVu', '..vV', '...v'], y: 3 };
    const badge = ['.RRR.', 'RRwRR', 'RRwRR', 'RRRRR', 'RRwRR', '.RRR.'];
    const mk = (W) => {
      const G = Array.from({ length: 11 }, () => Array(22).fill('.'));
      const put = (rows, x0, y0) => rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') G[y0 + y][x0 + x] = r[x]; });
      put(W.L, 0, W.y + 1); put(W.R, 18, W.y + 1); put(envelope, 4, 3); put(badge, 15, 0);
      return G.map((r) => r.join(''));
    };
    S.dm_a = both(mk(wingsUp), ENV); S.dm_b = both(mk(wingsDn), ENV);
  }

  // Telegram "P2P trader": same build as WiseOne, in a suit with dark shades (eye white = shoe colour) and a gold chain
  {
    const rows = H_FRAMES.stand.map((r) => r.split(''));
    for (let y = 11; y <= 14; y++) for (let x = 8; x <= 9; x++) rows[y][x] = 'h';                  // clear the hanging arm
    [[11, 8, 'H'], [11, 9, 'L'], [12, 10, 'H'], [12, 11, 'L'], [12, 12, 't']].forEach(([y, x, c]) => { rows[y][x] = c; });
    [[9, 12], [10, 12], [11, 12], [9, 13], [10, 13], [11, 13]].forEach(([y, x]) => { rows[y][x] = 'x'; }); rows[10][13] = 'X'; // phone
    rows[2][6] = 'z'; rows[2][7] = 'z'; rows[3][6] = 'z';                                                  // paper-plane logo on the cap
    S.tg = both(rows.map((r) => r.join('')), { ...heroPal({ c: '#2aa3dd', k: '#1a6a9a', s: '#c98a5a', e: '#000000', h: '#4a4a5c', o: '#ffd34a', j: '#23232e', w: '#141418', m: '#2a1a10' }), x: '#9ff0ff', X: '#2aa3dd', z: '#ffffff' });
  }

  // coins
  const COIN = { Y: '#ffd34a', O: '#f7931a', W: '#fff6d8', K: '#b8650a' };
  const coinRows = ['..YYYY..', '.YOOOOY.', 'YOOWOOOY', 'YOWOOOOY', 'YOOOOOOY', 'YOOOOOKY', '.YOOOKY.', '..YYYY..'];
  S.coin = bake(coinRows, COIN);
  S.bigcoin = bake(['...YYYYYY...', '..YOOOOOOY..', '.YOOWWOOOOY.', 'YOOWOOOOOOOY', 'YOWOOYYOOOOY', 'YOOOYYYYOOOY', 'YOOYYYYYYOOY', 'YOOOYYYYOOKY', 'YOOOOYYOOOKY', '.YOOOOOOOKY.', '..YOOOOOKY..', '...YYYYYY...'], COIN);
  S.fake = bake(coinRows, { Y: '#ff7ad9', O: '#b04cff', W: '#ffffff', K: '#6a1fb0' });
  S.realdrop = bake(coinRows, { Y: '#fff2a0', O: '#ffcc30', W: '#ffffff', K: '#c08a10' });
  S.grandma = bake(['..YYYYYY..', '.YggggggY.', 'YggggggggY', 'YsooossosY', 'YsdssssdsY', 'YsssssssY.', 'YssrrrrsY.', '.YsssssY..', '..YYYYY...'], { Y: '#ffd34a', g: '#d9d9d9', s: '#c98a5a', o: '#333333', d: '#111111', r: '#b03030' });
  S.note = bake(['....kkk', '....kkk', '....k..', '....k..', '....k..', '.kkkk..', 'kkkkk..', 'kkkk...', '.kk....'], { k: '#ff5fa2' });
  S.heart = bake(['.rr.rr.', 'rrrrrrr', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], { r: '#ff3b5c', w: '#ffd0d8' });
  S.mic = bake(['..gggg..', '.gGggGg.', '.gggggg.', '.gGggGg.', '.gggggg.', '..gggg..', '...kk...', '.k.kk.k.', '..kkkk..', '...kk...', '...kk...', '.kkkkkk.'], { g: '#c9ccd6', G: '#8a8e9c', k: '#333844' });
  S.sign = bake(['bbbbbbbbbbbb', 'bwwwwwwwwwwb', 'bwkkkwkkkkwb', 'bwwwwwwwwwwb', 'bwkkkkwkkkwb', 'bwwwwwwwwwwb', 'bbbbbbbbbbbb', '.....pp.....', '.....pp.....', '.....pp.....'], { b: '#8a5a32', w: '#e8d4a8', k: '#8a5a32', p: '#6a4422' });
  const FLAG = (f) => bake(['pp.........', 'ppfffffff..', 'ppffffffff.', 'ppfffffff..', 'ppffff.....', 'pp.........', 'pp.........', 'pp.........', 'pp.........', 'pp.........', 'pp.........', 'pp.........', 'pp.........', 'bbbb.......'], { p: '#d0d0d0', f, b: '#555555' });
  S.flag_off = FLAG('#6a6a7a'); S.flag_on = FLAG('#f7931a');

  // NPCs: same body, different palettes
  const PERSON = ['...hhhhh....', '..hhhhhhh...', '..sssssss...', '..ssesses...', '..sssssss...', '...sssss....', '..ttttttt...', '.ttttttttt..', '.sttttttts..', '.sttttttts..', '..ttttttt...', '..ppp.ppp...', '..ppp.ppp...', '..pp...pp...', '.ddd...ddd..'];
  const npc = (h, t, p, s = '#6b3e26') => both(PERSON, { h, s, e: '#111111', t, p, d: '#222222' });
  S.npc_ape = npc('#1a1a1a', '#e0e0e0', '#2b2b3a');
  S.npc_legend = npc('#3a2a1a', '#2c7be5', '#1d3557');
  S.npc_mystic = npc('#5a1a6a', '#b05cff', '#2a1838', '#8a5a3a');
  S.npc_grandma = npc('#d9d9d9', '#d96aa7', '#6a3a5a', '#c98a5a');
  S.npc_dev = npc('#111111', '#39ff88', '#0c241c');
  S.npc_host = npc('#2a1a0a', '#f7931a', '#23262e');
  // the ape picture the church guy shows
  S.ape = bake(['bbbbbbbbbb', 'byyyyyyyyb', 'byffffffyb', 'byfaaaffyb', 'byaeaeafyb', 'byaaaaafyb', 'byammaafyb', 'byfaaaffyb', 'byyyyyyyyb', 'bbbbbbbbbb'], { b: '#6b4a2a', y: '#f2e2a0', f: '#4ac0d0', a: '#8a6a3a', e: '#111111', m: '#d9b07a' }, false);

  // boss: THE SPACE, a shaded purple audio orb with a LIVE badge, angry eyes and a waveform mouth (2 frames)
  const space = (talk) => {
    const c = document.createElement('canvas'); c.width = 34; c.height = 31; const g = c.getContext('2d');
    const cx = 17, cy = 17, R = 13;
    disc(g, cx, cy, R + 1, OUTLINE);
    for (let r = R; r > 0; r--) { const t = r / R; disc(g, cx - (1 - t) * 4, cy - (1 - t) * 4, r, hexMix('#d8a8ff', '#4a1a7a', t * t)); }
    g.fillStyle = '#e8d0ff'; g.fillRect(cx - 8, cy - 9, 3, 1); g.fillRect(cx - 9, cy - 8, 1, 2);    // specular
    g.fillStyle = '#2a0a44'; for (let y = -R; y <= R; y++) { const w = Math.round(Math.sqrt(R * R - y * y)); g.fillRect(cx + w - 1, cy + y, 1, 1); }  // rim shade
    // eyes with angry brows
    for (const s2 of [-1, 1]) {
      const ex = cx + s2 * 5 - 2, ey = cy - 4;
      g.fillStyle = OUTLINE; g.fillRect(ex - 1, ey - 1, 6, 5);
      g.fillStyle = '#ffffff'; g.fillRect(ex, ey, 4, 3);
      g.fillStyle = '#ff2f5a'; g.fillRect(ex + (s2 < 0 ? 2 : 0), ey + 1, 2, 2);
      g.fillStyle = OUTLINE; for (let k = 0; k < 5; k++) g.fillRect(ex - 1 + k, ey - 3 + (s2 < 0 ? k >> 1 : (4 - k) >> 1), 1, 1);
    }
    // waveform mouth
    g.fillStyle = OUTLINE; g.fillRect(cx - 8, cy + 3, 17, 7);
    const bars = talk ? [2, 4, 6, 3, 5, 6, 2, 4] : [1, 2, 3, 2, 3, 2, 1, 2];
    bars.forEach((h, i) => { g.fillStyle = i % 2 ? '#ff5fa2' : '#ffffff'; g.fillRect(cx - 7 + i * 2, cy + 6 - (h >> 1), 1, h); });
    // LIVE badge
    g.fillStyle = OUTLINE; g.fillRect(cx - 7, 0, 15, 7);
    g.fillStyle = '#ff2f45'; g.fillRect(cx - 6, 1, 13, 5);
    const LIVE = ['1000101010111', '1000100010100', '1000101010110', '1000101010100', '1110100100111'];
    g.fillStyle = '#ffffff'; LIVE.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '1') g.fillRect(cx - 6 + x, 1 + y, 1, 1); });
    return c;
  };
  S.space = space(false); S.space2 = space(true);
  S.bubble = bake(['.wwwwwwwwwwww.', 'wwwwwwwwwwwwww', 'wwrrwrrwrrwrrw', 'wwrrwrrwrrwrrw', 'wwrrwrrwrrwrrw', 'wwwwwwwwwwwwww', 'wwrrwrrwrrwrrw', '.wwwwwwwwwwww.', '...ww.........', '..w...........'], { w: '#ffffff', r: '#ff2f5a' });
  S.fee = bake(['.yyyyyyyyyy.', 'yykkkykkkkyy', 'yykyykyykyyy', 'yykkkykkyyyy', 'yykyykyykyyy', 'yykyykkkkkyy', '.yyyyyyyyyy.'], { y: '#ffd34a', k: '#b02020' });

  // drop stall: awning + easel
  S.stall = bake([
    'rrwwrrwwrrwwrrwwrrwwrrwwrrwwrrww', 'rrwwrrwwrrwwrrwwrrwwrrwwrrwwrrww', 'rrwwrrwwrrwwrrwwrrwwrrwwrrwwrrww', '.rw.rw.rw.rw.rw.rw.rw.rw.rw.rw.r',
    '.p............................p.', '.p............................p.', '.p.......ffffffffff...........p.', '.p.......fccccccccf...........p.',
    '.p.......fcyyccyycf...........p.', '.p.......fccyyyyccf...........p.', '.p.......fcyccccycf...........p.', '.p.......fccccccccf...........p.',
    '.p.......ffffffffff...........p.', '.p.........p....p.............p.', 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', 'bkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkb',
    'bkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkb', 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', '.b............................b.', '.b............................b.',
  ], { r: '#e8473b', w: '#fff3dc', p: '#8a5a32', f: '#6b4a2a', c: '#1d2b4a', y: '#f7931a', b: '#8a5a32', k: '#c9925a' });
}

// ---------- tiles & backgrounds ----------
export function hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

// ground tile: depth-shaded body, stones, exposed edges, a lit grass/edge lip
export function drawGroundTile(g, x, y, top, pal, tx, ty, o = {}) {
  const depth = Math.min(o.depth || 0, 4);
  const body = depth ? dark(pal.body, depth * 0.11) : pal.body;
  g.fillStyle = body; g.fillRect(x, y, 16, 16);
  // speckle texture (ordered, so it never shimmers)
  g.fillStyle = dark(body, 0.25);
  for (let i = 0; i < 16; i += 2) for (let j = (i >> 1) & 1; j < 16; j += 4) if (hash(tx * 16 + i, ty * 16 + j) > 0.72) g.fillRect(x + i, y + j, 1, 1);
  g.fillStyle = light(body, 0.08);
  for (let i = 1; i < 16; i += 3) for (let j = 1; j < 16; j += 3) if (hash(tx * 31 + i, ty * 17 + j) > 0.86) g.fillRect(x + i, y + j, 1, 1);
  // a buried stone now and then
  if (hash(tx, ty * 5) > 0.55) {
    const sx = x + 2 + ((hash(tx * 3, ty) * 9) | 0), sy = y + (top ? 7 : 3) + ((hash(tx, ty * 3) * 5) | 0);
    g.fillStyle = dark(pal.dot, 0.15); g.fillRect(sx, sy + 1, 5, 2); g.fillRect(sx + 1, sy, 3, 4);
    g.fillStyle = light(pal.dot, 0.2); g.fillRect(sx + 1, sy, 2, 1); g.fillRect(sx, sy + 1, 1, 1);
    g.fillStyle = dark(body, 0.35); g.fillRect(sx + 1, sy + 4, 4, 1);
  }
  // exposed sides
  if (o.left) { g.fillStyle = dark(body, 0.45); g.fillRect(x, y, 1, 16); g.fillStyle = light(body, 0.12); g.fillRect(x + 1, y, 1, 16); }
  if (o.right) { g.fillStyle = dark(body, 0.5); g.fillRect(x + 15, y, 1, 16); g.fillStyle = dark(body, 0.2); g.fillRect(x + 14, y, 1, 16); }
  if (o.bottom) { g.fillStyle = dark(body, 0.5); g.fillRect(x, y + 15, 16, 1); }
  if (top) {
    g.fillStyle = dark(pal.edge2, 0.3); g.fillRect(x, y + 4, 16, 1);
    g.fillStyle = pal.edge2; g.fillRect(x, y + 2, 16, 2);
    g.fillStyle = pal.edge; g.fillRect(x, y, 16, 2);
    g.fillStyle = light(pal.edge, 0.4); for (let i = 0; i < 16; i++) if (hash(tx * 16 + i, ty + 7) > 0.45) g.fillRect(x + i, y, 1, 1);
    // drips of the lip hanging over the dirt
    for (let i = 0; i < 16; i++) { const d = hash(tx * 16 + i, ty * 3 + 1); if (d > 0.62) { g.fillStyle = pal.edge2; g.fillRect(x + i, y + 4, 1, 1 + (d > 0.85 ? 2 : 1)); } }
    if (o.left) { g.fillStyle = light(pal.edge, 0.25); g.fillRect(x, y, 1, 4); }
    if (o.right) { g.fillStyle = pal.edge2; g.fillRect(x + 15, y, 1, 5); }
  }
}
export function drawPlank(g, x, y, pal) {
  g.fillStyle = OUTLINE; g.fillRect(x, y - 1, 16, 7);
  g.fillStyle = pal.plank; g.fillRect(x, y, 16, 5);
  g.fillStyle = light(pal.plank, 0.3); g.fillRect(x, y, 16, 1);
  g.fillStyle = pal.plank2; g.fillRect(x, y + 4, 16, 1);
  g.fillStyle = dark(pal.plank, 0.18); g.fillRect(x + 2, y + 2, 5, 1); g.fillRect(x + 9, y + 1, 4, 1); g.fillRect(x + 11, y + 3, 3, 1);
  g.fillStyle = OUTLINE; g.fillRect(x + 7, y, 1, 5);
  g.fillStyle = light(pal.plank, 0.55); g.fillRect(x + 1, y + 2, 1, 1); g.fillRect(x + 14, y + 2, 1, 1);   // nails
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + 6, 16, 2);
}
export function drawRug(g, x, y, shake = 0) {
  x += shake ? ((Math.random() * 3) | 0) - 1 : 0;
  g.fillStyle = OUTLINE; g.fillRect(x, y - 1, 16, 8);
  g.fillStyle = '#7a1424'; g.fillRect(x, y, 16, 6);
  g.fillStyle = '#e0b040'; g.fillRect(x, y, 16, 1); g.fillRect(x, y + 5, 16, 1);
  g.fillStyle = '#1d3a6a'; g.fillRect(x, y + 1, 16, 1); g.fillRect(x, y + 4, 16, 1);
  g.fillStyle = '#e0b040'; g.fillRect(x + 7, y + 2, 2, 2); g.fillRect(x + 6, y + 2, 1, 1); g.fillRect(x + 9, y + 3, 1, 1);
  g.fillStyle = '#f2e2c0'; g.fillRect(x + 2, y + 2, 1, 2); g.fillRect(x + 13, y + 2, 1, 2); g.fillRect(x + 7, y + 2, 1, 1);
  g.fillStyle = '#c9a060'; for (let i = 0; i < 16; i += 2) g.fillRect(x + i, y + 6, 1, 2 + ((i >> 1) & 1));   // fringe
}
// red candlesticks (the spike hazard), drawn into the baked tile layer
export function drawCandles(g, x, y, tx, ty) {
  const glow = g.createLinearGradient(0, y + 6, 0, y + 16);
  glow.addColorStop(0, 'rgba(255,47,69,0)'); glow.addColorStop(1, 'rgba(255,47,69,0.35)');
  g.fillStyle = glow; g.fillRect(x - 2, y + 6, 20, 10);
  for (let i = 0; i < 3; i++) {
    const cx = x + 1 + i * 5, h = 6 + ((hash(tx * 3 + i, ty) * 6) | 0), top = y + 16 - h;
    g.fillStyle = OUTLINE; g.fillRect(cx - 1, top - 1, 6, h + 1); g.fillRect(cx + 1, top - 4, 2, 4);
    g.fillStyle = '#ff9aa6'; g.fillRect(cx + 1.5 | 0, top - 3, 1, 3);           // wick
    g.fillStyle = '#ff2f45'; g.fillRect(cx, top, 4, h);
    g.fillStyle = '#ff7a88'; g.fillRect(cx, top, 1, h); g.fillRect(cx, top, 4, 1);
    g.fillStyle = '#9a1022'; g.fillRect(cx + 3, top + 1, 1, h - 1);
  }
}

// ---------- backgrounds ----------
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
// banded, ordered-dithered vertical gradient: reads as pixel art instead of a smooth CSS fade
function ditherSky(g, W, H, stops, bands = 18) {
  const img = g.createImageData(W, H), d = img.data, cs = stops.map(rgb);
  const col = (t) => { const f = t * (cs.length - 1), i = Math.min(cs.length - 2, Math.floor(f)), u = f - i; return cs[i].map((v, k) => v + (cs[i + 1][k] - v) * u); };
  const pal = Array.from({ length: bands + 1 }, (_, i) => col(i / bands));
  for (let y = 0; y < H; y++) {
    const f = (y / (H - 1)) * bands, b0 = Math.floor(f), frac = f - b0;
    for (let x = 0; x < W; x++) {
      const c = pal[Math.min(bands, b0 + (frac * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0))], o = (y * W + x) * 4;
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
}
function disc(g, cx, cy, r, col) { g.fillStyle = col; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } }
function halo(g, cx, cy, r, col, a) { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(cx - r, cy - r, r * 2, r * 2); g.globalAlpha = 1; }
// pixel cloud: shaded puffs with a flat, darker underside (drawn on its own canvas, then stamped)
function cloud(g, x, y, w, col, shade, seed) {
  const puffs = 4 + ((hash(seed, 1) * 3) | 0), R = [];
  for (let i = 0; i < puffs; i++) R.push(3 + hash(seed, i) * w * 0.17 * (1 - Math.abs(i / (puffs - 1) - 0.5)));
  const maxR = Math.ceil(Math.max(...R)) + 2, cw = Math.ceil(w) + maxR * 2 + 4, ch = maxR * 2 + 4;
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const q = c.getContext('2d'), base = maxR + 2;
  R.forEach((r, i) => disc(q, maxR + 2 + (i / (puffs - 1)) * w, base - r * 0.35, r, shade));
  R.forEach((r, i) => disc(q, maxR + 1 + (i / (puffs - 1)) * w, base - r * 0.35 - 1.5, r - 0.5, col));
  R.forEach((r, i) => { if (r > 5) disc(q, maxR + (i / (puffs - 1)) * w - r * 0.3, base - r * 0.6 - 2, r * 0.35, light(col, 0.35)); });
  q.clearRect(0, base + 2, cw, ch);                    // flat bottom
  q.fillStyle = shade; q.fillRect(maxR, base, Math.ceil(w) + 4, 2);
  g.drawImage(c, Math.round(x - maxR), Math.round(y - base));
}
export function makeBackground(theme, W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), A = theme.art || {};
  ditherSky(g, W, H, theme.sky);
  const horizon = theme.sky[theme.sky.length - 1];
  if (theme.stars) for (let i = 0; i < 140; i++) {
    const x = (hash(i, 1) * W) | 0, y = (hash(i, 2) * H * 0.62) | 0, b = hash(i, 9);
    g.fillStyle = `rgba(255,255,255,${0.25 + b * 0.7})`; g.fillRect(x, y, 1, 1);
    if (b > 0.93) { g.globalAlpha = 0.5; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.globalAlpha = 1; }
  }
  if (A.aurora) A.aurora.forEach((col, k) => {
    g.globalAlpha = 0.16;
    for (let x = 0; x < W; x++) { const y = H * (0.18 + k * 0.08) + Math.sin(x / 37 + k * 2) * 10 + Math.sin(x / 13 + k) * 3; g.fillStyle = col; g.fillRect(x, y | 0, 1, 18 + Math.sin(x / 21 + k) * 8 | 0); }
    g.globalAlpha = 1;
  });
  if (A.glyphs) for (let i = 0; i < 26; i++) {
    const x = (hash(i, 40) * W) | 0, len = 6 + ((hash(i, 41) * 14) | 0), y0 = (hash(i, 42) * H * 0.5) | 0;
    for (let k = 0; k < len; k++) { g.globalAlpha = (1 - k / len) * 0.35; g.fillStyle = k === 0 ? '#d8ffe8' : A.glyphs; if (hash(i * 7, k) > 0.25) g.fillRect(x, y0 - k * 4, 2, 3); }
    g.globalAlpha = 1;
  }
  if (A.cubes) for (let i = 0; i < 12; i++) {
    const x = hash(i, 50) * W, y = H * 0.08 + hash(i, 51) * H * 0.4, sz = 4 + ((hash(i, 52) * 6) | 0);
    g.globalAlpha = 0.25 + hash(i, 53) * 0.3; g.strokeStyle = A.cubes; g.lineWidth = 1;
    g.strokeRect((x | 0) + 0.5, (y | 0) + 0.5, sz, sz); g.strokeRect((x | 0) + 2.5, (y | 0) - 1.5, sz, sz);
    g.globalAlpha = 1;
  }
  if (A.bubbles) for (let i = 0; i < 7; i++) {
    const x = hash(i, 60) * W, y = H * 0.1 + hash(i, 61) * H * 0.35, r = 5 + hash(i, 62) * 9;
    g.globalAlpha = 0.18; disc(g, x, y, r, '#b05cff'); g.globalAlpha = 0.35; disc(g, x - r * 0.3, y - r * 0.3, Math.max(1, r * 0.25), '#ffd0f0'); g.globalAlpha = 1;
  }
  if (theme.sun) {
    const sx = W * 0.72, sy = H * (A.lowSun ? 0.56 : 0.3), r = A.lowSun ? 30 : 20;
    halo(g, sx, sy, r * 3.2, theme.sun, 0.45); disc(g, sx, sy, r + 2, light(theme.sun, 0.3)); disc(g, sx, sy, r, theme.sun);
    if (A.lowSun) { const sky = theme.sky; for (let k = 0; k < 4; k++) { g.fillStyle = sky[sky.length - 1]; g.fillRect(sx - r - 2, sy + 6 + k * 6, r * 2 + 6, 1 + k); } }
  }
  if (A.moon) {
    const mx0 = W * 0.78, my0 = H * 0.22;
    halo(g, mx0, my0, 50, A.moon, 0.28);
    const mc = document.createElement('canvas'); mc.width = mc.height = 40; const outer = g; { const g = mc.getContext('2d'), mx = 20, my = 20;
    disc(g, mx, my, 13, A.moon);
    g.fillStyle = dark(A.moon, 0.12); g.fillRect(mx - 5, my - 3, 3, 3); g.fillRect(mx + 3, my + 4, 4, 2); g.fillRect(mx - 1, my + 6, 2, 2);
    if (A.crescent) { g.save(); g.globalCompositeOperation = 'destination-out'; disc(g, mx + 6, my - 4, 12, '#000'); g.restore(); } }
    outer.drawImage(mc, Math.round(mx0 - 20), Math.round(my0 - 20));
  }
  if (A.clouds) for (let i = 0; i < 7; i++) {
    const w = 30 + hash(i, 70) * 60, x = hash(i, 71) * (W + 60) - 40, y = H * (0.1 + hash(i, 72) * 0.38);
    g.globalAlpha = 0.55 + hash(i, 73) * 0.4; cloud(g, x, y, w, A.clouds, A.cloudShade || dark(A.clouds, 0.25), i); g.globalAlpha = 1;
  }
  if (A.birds) for (let i = 0; i < 5; i++) { const x = W * 0.3 + hash(i, 80) * W * 0.4, y = H * 0.2 + hash(i, 81) * 30; g.fillStyle = '#4a5a6a'; g.fillRect(x, y, 2, 1); g.fillRect(x + 3, y, 2, 1); g.fillRect(x + 2, y + 1, 1, 1); }
  // haze near the horizon
  const hz = g.createLinearGradient(0, H * 0.55, 0, H);
  hz.addColorStop(0, 'rgba(0,0,0,0)'); hz.addColorStop(1, horizon);
  g.globalAlpha = 0.5; g.fillStyle = hz; g.fillRect(0, H * 0.55, W, H * 0.45); g.globalAlpha = 1;
  return c;
}
// rolling hills / far ridge (seamless over W)
export function makeHills(theme, W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), A = theme.art || {}, col = A.hills || theme.far, horizon = theme.sky[theme.sky.length - 1];
  const ridge = (x, k) => H * (0.62 + k * 0.08) - (Math.sin((x / W) * Math.PI * 2 * 2 + k) * 10 + Math.sin((x / W) * Math.PI * 2 * 5 + k * 3) * 5 + Math.sin((x / W) * Math.PI * 2 * 11) * 2);
  for (const k of [0, 1]) {
    const cc = k ? col : hexMix(col, horizon, 0.45);
    for (let x = 0; x < W; x++) { const y = Math.round(ridge(x, k)); g.fillStyle = cc; g.fillRect(x, y, 1, H - y); g.fillStyle = light(cc, 0.18); g.fillRect(x, y, 1, 1); }
    if (A.trees) for (let i = 0; i < 9; i++) {
      const x = Math.round(hash(i, 90 + k) * W), y = Math.round(ridge(x, k));
      g.fillStyle = cc; g.fillRect(x, y - 9, 1, 9); g.fillRect(x - 3, y - 10, 7, 1); g.fillRect(x - 4, y - 9, 2, 1); g.fillRect(x + 3, y - 9, 2, 1); g.fillRect(x - 1, y - 11, 3, 1);
    }
  }
  if (A.water) {
    const wy = Math.round(H * 0.84);
    g.fillStyle = A.water; g.fillRect(0, wy, W, H - wy);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,220,160,${0.2 + hash(i, 3) * 0.5})`; g.fillRect((hash(i, 1) * W) | 0, wy + 2 + ((hash(i, 2) * (H - wy - 3)) | 0), 2 + ((hash(i, 4) * 8) | 0), 1); }
  }
  const hz = g.createLinearGradient(0, H * 0.5, 0, H);
  hz.addColorStop(0, 'rgba(0,0,0,0)'); hz.addColorStop(1, horizon);
  g.globalAlpha = 0.35; g.fillStyle = hz; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  return c;
}
// city layer: buildings with roof shapes, rim light, lit floors, billboards, fire escapes, haze
export function makeSkyline(theme, W, H, seed, far) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), A = theme.art || {};
  const base = far ? theme.far : theme.near, horizon = theme.sky[theme.sky.length - 1];
  const rim = hexMix(base, A.rim || horizon, far ? 0.35 : 0.5);
  let x = 0, i = 0;
  while (x < W - 10) {
    const bw = Math.min(W - x, 20 + ((hash(seed, i) * (far ? 30 : 40)) | 0));
    const bh = (far ? 54 : 34) + ((hash(i, seed) * (far ? 90 : 76)) | 0);
    const y = H - bh, body = hexMix(base, '#000000', hash(i, seed + 9) * 0.18);
    g.fillStyle = body; g.fillRect(x, y, bw, bh);
    const roof = (hash(i, seed + 2) * 6) | 0;
    if (roof === 0) { g.fillRect(x + 3, y - 6, bw - 6, 6); g.fillRect(x + 6, y - 10, bw - 12, 4); }                 // setbacks
    else if (roof === 1) { g.fillRect(x + bw / 2 - 1 | 0, y - 16, 2, 16); g.fillStyle = '#ff3b3b'; g.fillRect(x + bw / 2 - 1 | 0, y - 17, 2, 1); g.fillStyle = body; }  // antenna + beacon
    else if (roof === 2) { const tx = x + 4; g.fillRect(tx, y - 9, 8, 6); g.fillRect(tx + 1, y - 3, 1, 3); g.fillRect(tx + 6, y - 3, 1, 3); g.fillStyle = rim; g.fillRect(tx, y - 9, 8, 1); g.fillStyle = body; } // water tank
    else if (roof === 3) { for (let k = 0; k < bw / 2; k++) g.fillRect(x + k, y - k * 0.6 | 0, bw - k * 2, 1); }      // pitched
    // rim light on the sun side + roof edge
    g.fillStyle = rim; g.fillRect(x, y, 1, bh); g.fillRect(x, y, bw, 1);
    g.fillStyle = dark(body, 0.3); g.fillRect(x + bw - 1, y, 1, bh);
    // windows: whole floors light up together, a few stragglers
    const win = far ? theme.winFar : theme.win;
    for (let wy = y + 5, fl = 0; wy < H - 6; wy += far ? 6 : 7, fl++) {
      const floorLit = hash(fl + i * 13, seed) > (far ? 0.7 : 0.6);
      for (let wx = x + 3; wx < x + bw - 3; wx += far ? 4 : 5) {
        const on = floorLit ? hash(wx, wy) > 0.15 : hash(wx, wy + seed) > (far ? 0.88 : 0.82);
        g.fillStyle = on ? win : dark(body, 0.25); g.fillRect(wx, wy, far ? 2 : 3, far ? 2 : 3);
        if (on && !far) { g.fillStyle = light(win, 0.4); g.fillRect(wx, wy, 1, 1); }
      }
    }
    if (!far && hash(i, seed + 5) > 0.72 && bh > 50) {                                             // billboard
      const bx = x + 3, by = y + 8, ww = Math.min(bw - 6, 18);
      g.fillStyle = OUTLINE; g.fillRect(bx - 1, by - 1, ww + 2, 10);
      g.fillStyle = A.sign || theme.win; g.fillRect(bx, by, ww, 8);
      g.fillStyle = dark(A.sign || theme.win, 0.6); g.fillRect(bx + 3, by + 2, 2, 4); g.fillRect(bx + 5, by + 2, 2, 1); g.fillRect(bx + 5, by + 4, 2, 1); g.fillRect(bx + 9, by + 2, ww - 12, 1); g.fillRect(bx + 9, by + 5, ww - 14, 1);
    }
    if (!far && hash(i, seed + 6) > 0.6) {                                                         // fire escape
      g.fillStyle = dark(body, 0.45);
      for (let fy = y + 12; fy < H - 10; fy += 12) { g.fillRect(x + bw - 8, fy, 7, 1); for (let k = 0; k < 6; k++) g.fillRect(x + bw - 8 + k, fy + 1 + k * 2, 1, 1); }
    }
    x += bw + (far ? 1 : 2) + ((hash(i, 77) * 5) | 0);
    i++;
  }
  const hz = g.createLinearGradient(0, H * 0.35, 0, H);
  hz.addColorStop(0, 'rgba(0,0,0,0)'); hz.addColorStop(1, horizon);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = far ? 0.55 : 0.3; g.fillStyle = hz; g.fillRect(0, 0, W, H);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  return c;
}

// The fake you's glitch: red and blue ghosts split off him and slices of him jump sideways.
// Tinted silhouettes are baked once per sprite canvas, in buildSprites (glitchKit); the lookup below is only a fallback.
const GLITCH = new WeakMap();
function glitchKit(im) { let k = GLITCH.get(im); if (!k) { k = { r: tinted(im, '#ff2f5a'), b: tinted(im, '#2fd0ff') }; GLITCH.set(im, k); } return k; }
function tinted(src, col) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
  return c;
}
export function drawGlitch(g, im, x, y, t, alpha = 1) {
  const k = glitchKit(im);
  const burst = (t * 7) % 5 < 0.6;                       // a hard glitch every ~0.7 s
  const sep = burst ? 2 : ((t * 3) | 0) % 2;               // the colour split breathes
  g.globalAlpha = 0.55 * alpha; g.drawImage(k.r, x - sep, y); g.drawImage(k.b, x + sep, y);
  g.globalAlpha = alpha; g.drawImage(im, x, y);
  if (burst) {                                              // one horizontal slice of him jumps sideways
    const sy = ((t * 37) | 0) % Math.max(1, im.height - 3), sh = 2 + (((t * 13) | 0) % 3), dx = ((t * 50) | 0) % 2 ? 2 : -2;
    g.drawImage(im, 0, sy, im.width, sh, x + dx, y + sy, im.width, sh);
  }
  g.globalAlpha = 1;
}
