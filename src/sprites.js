// Pixel art defined as strings, baked once into canvases (with an automatic dark outline).
export const OUTLINE = '#120d14';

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
export function hexMix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (sh) => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t);
  return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
}
export const dark = (c, t) => hexMix(c, '#0a0610', t), light = (c, t) => hexMix(c, '#ffffff', t);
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
  buildProps();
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
  // friends: WiseOne's build with their own hair, head ties and clothes (two breathing frames)
  const HAIR = { fro: ['.....aaaaaa.....', '....aaaaaaaa....', '...aaaaaaaaaa...', '...aaaaaaaaaa...'], low: ['................', '.....aaaaaa.....', '....aaaaaaaa....', '...aaaaaaaaa....'], tie: ['...cc.yccc......', '..cccyccccc.....', '...cccyyccccc...', '...CcccccccCC...'], dreads: ['.....aaaaaa.....', '....aaaaaaaa....', '...aaaaaaaaaa...', '..aaaaaaaaaaa...'] };
  const npc = (hair, pal, beard) => {
    const P = heroPal({ c: '#f7931a', k: '#b8650a', e: '#1a1010', w: '#f2f2f2', m: '#2a1610', o: pal.h, ...pal }); if (pal.hair) P.a = pal.hair; if (!beard) P.m = P.s;
    const mk = (rows) => both(rows.map((r) => r.split('')).map((r, y) => { if (y >= 5 && y <= 7 && hair === 'dreads') { r[2] = 'a'; r[3] = 'a'; } return r.join(''); }), P);
    const f = (drop) => { const G = H_FRAMES[drop ? 'stand2' : 'stand'].slice(), o = 1 + (drop ? 1 : 0); for (let i = 0; i < 4; i++) G[o + i] = HAIR[hair][i]; if (drop) G[1] = '................'; return mk(G); };
    const p1 = f(0), p2 = f(1); return { l: p1.l, r: p1.r, l2: p2.l, r2: p2.r };
  };
  S.npc_ape = npc('low', { s: '#7a4a2e', h: '#ece6da', o: '#c9a24a', j: '#3a3a52', hair: '#16100e' });
  S.npc_legend = npc('fro', { s: '#7a4428', h: '#2c7be5', o: '#bfe6ff', j: '#1d3557', hair: '#2a1a12' }, true);
  S.npc_mystic = npc('tie', { s: '#9a6240', h: '#8a3ad0', o: '#ffd34a', j: '#3a1c5a', c: '#d060ff', hair: '#3a1a4a' });
  S.npc_grandma = npc('tie', { s: '#a06a48', h: '#c8386a', o: '#ffd34a', j: '#7a2450', c: '#f2b705', hair: '#d9d9d9' });
  S.npc_dev = npc('low', { s: '#6a3e28', h: '#16543c', o: '#5affa0', j: '#14241e', hair: '#0e0c0c' }, true);
  S.npc_host = npc('dreads', { s: '#7a4a2e', h: '#f7931a', o: '#fff0c8', j: '#2a2e3a', hair: '#2a1a10' });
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
}

// scenery you walk past, painted with rects (bigger and more detailed than the string sprites)
function buildProps() {
  const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f((x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), ww, hh); }, g); return outlined(c); };
  // a 1 px dark outline around whatever was painted
  function outlined(src) { const w = src.width, h = src.height, c = document.createElement('canvas'); c.width = w + 2; c.height = h + 1; const g = c.getContext('2d'), t = tinted(src, OUTLINE); for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(t, x, y); g.drawImage(src, 1, 1); return c; }
  const K = ['#f2b705', '#1f8a48', '#d0202e', '#1a1018'];
  S.lamp = mk(16, 36, (R) => {
    R(7, 8, 2, 26, '#3a3a52'); R(7, 8, 1, 26, '#6a6a8a'); R(5, 33, 6, 2, '#2c2c40'); R(4, 35, 8, 1, '#3a3a52'); R(6, 20, 4, 1, '#6a6a8a');
    R(4, 1, 8, 1, '#6a6a8a'); R(3, 2, 10, 1, '#3a3a52'); R(4, 3, 8, 5, '#ffe49a'); R(5, 3, 3, 4, '#fffbe0'); R(4, 3, 1, 5, '#e0a040'); R(11, 3, 1, 5, '#e0a040'); R(5, 8, 6, 1, '#3a3a52');
    R(9, 12, 5, 8, K[0]); for (let i = 0; i < 4; i++) R(9, 12 + i * 2, 5, 1, K[(i + 1) % 4]); R(9, 11, 5, 1, '#6a6a8a');       // a little cloth banner
  });
  S.bush = mk(24, 13, (R) => { const B = (x, y, r, c) => { for (let yy = -r; yy <= r; yy++) { const w = Math.round(Math.sqrt(r * r - yy * yy)); if (y + yy < 13) R(x - w, y + yy, w * 2 + 1, 1, c); } }; B(6, 9, 5, '#22703c'); B(17, 9, 5, '#22703c'); B(12, 6, 6, '#22703c'); B(5, 7, 4, '#36964a'); B(16, 7, 4, '#36964a'); B(11, 4, 4, '#36964a'); B(4, 5, 2, '#74cc5c'); B(10, 2, 2, '#74cc5c'); B(15, 5, 2, '#74cc5c'); for (const [x, y] of [[8, 8], [14, 9], [19, 8], [12, 6]]) R(x, y, 1, 1, '#ffd34a'); });
  S.palm = mk(38, 46, (R) => {
    let bx = 0; for (let i = 0; i < 32; i++) { bx = 15 + Math.round(Math.sin((i / 32) * 1.5) * 5); const w = i < 5 ? 5 : i < 18 ? 4 : 3; R(bx, 45 - i, w, 1, i % 4 === 0 ? '#5e3a24' : '#9a6a40'); R(bx, 45 - i, 1, 1, '#c8945a'); R(bx + w - 1, 45 - i, 1, 1, '#5e3a24'); }
    const tx = bx + 1, ty = 14;
    const frond = (dx, up, len, a, b) => { for (let i = 0; i < len; i++) { const t = i / len, x = tx + dx * i, y = ty - Math.sin(t * 2.1) * 8 * up + t * t * 13; R(x, y, 1, 3 - (t * 2 | 0), a); R(x, y, 1, 1, b); if (i % 2 && i > 3) R(x, y + 2, 1, 3 - (t * 2 | 0), a); } };
    frond(-1, -0.2, 11, '#1a5c38', '#2a7a46'); frond(1, -0.2, 11, '#1a5c38', '#2a7a46'); frond(-1, 0.55, 16, '#2a7a46', '#5cb85a'); frond(1, 0.55, 16, '#2a7a46', '#5cb85a'); frond(-1, 1.25, 13, '#36964a', '#96e070'); frond(1, 1.25, 13, '#36964a', '#96e070');
    R(tx - 1, ty + 1, 3, 3, '#7a4a28'); R(tx + 2, ty + 2, 3, 3, '#9a6030'); R(tx + 2, ty + 2, 1, 1, '#d8a060');
  });
  S.bus = mk(50, 24, (R) => {                                                    // the yellow bus with two black stripes
    R(3, 2, 42, 17, '#ffc71f'); R(2, 5, 46, 12, '#ffc71f'); R(5, 1, 38, 1, '#ffe88a'); R(3, 2, 42, 1, '#ffe88a'); R(2, 16, 46, 3, '#c88a10');
    R(2, 12, 46, 1, '#1a1420'); R(2, 14, 46, 1, '#1a1420');
    for (let i = 0; i < 4; i++) { R(5 + i * 9, 4, 7, 6, '#1f3a5a'); R(5 + i * 9, 4, 7, 2, '#8ad0f0'); R(6 + i * 9, 6, 2, 1, '#8ad0f0'); }
    R(41, 4, 5, 7, '#1f3a5a'); R(42, 4, 4, 3, '#a8e4ff'); R(23, 10, 1, 9, '#c88a10'); R(46, 11, 2, 2, '#fff8d0'); R(2, 10, 1, 3, '#ff4a3a'); R(28, 15, 3, 1, '#1a1420');
    R(8, 0, 12, 2, '#8a4a2a'); R(22, 0, 9, 2, '#3a7a5a'); R(9, 0, 4, 1, '#c87a4a');                                                                                                      // luggage on the roof rack
    for (const x of [8, 35]) { R(x, 17, 8, 6, '#14101a'); R(x + 1, 16, 6, 7, '#14101a'); R(x + 2, 18, 4, 3, '#8a8ea0'); R(x + 3, 19, 2, 1, '#3a3e4a'); }
  });
  S.umbrella = mk(36, 30, (R) => {                                                 // market umbrella over a fruit table
    for (let y = 0; y < 10; y++) { const w = Math.round(Math.sqrt(1 - ((9 - y) / 10) ** 2) * 17) + 1; for (let x = -w; x < w; x++) { const s = Math.floor((x / w) * 3 + 9) % 2; R(17 + x, y + 1, 1, 1, s ? (x > w * 0.5 ? '#c0302a' : '#f0503a') : (x > w * 0.5 ? '#d8cba8' : '#fff2d8')); } }
    for (let i = 0; i < 9; i++) R(i * 4, 11, 2, 1, '#c0302a'); R(17, 0, 1, 30, '#7a5236');
    R(3, 19, 30, 2, '#c08a50'); R(3, 19, 30, 1, '#e8b878'); R(5, 21, 2, 9, '#7a5236'); R(29, 21, 2, 9, '#7a5236'); R(7, 21, 22, 4, K[1]); for (let i = 0; i < 6; i++) R(7 + i * 4, 21, 2, 4, i & 1 ? K[2] : K[0]);
    for (let i = 0; i < 5; i++) { R(5 + i * 3, 16 - (i % 2), 3, 3 + (i % 2), i % 2 ? '#ff9a2a' : '#f0622a'); R(5 + i * 3, 16 - (i % 2), 1, 1, '#ffe0a0'); } for (let i = 0; i < 4; i++) { R(21 + i * 3, 16, 3, 3, '#5cb85a'); R(21 + i * 3, 16, 1, 1, '#c8f0a0'); }
  });
  S.server = mk(16, 30, (R) => { R(0, 0, 16, 30, '#123c30'); R(0, 0, 16, 1, '#4ad890'); R(0, 0, 1, 30, '#2a8a62'); R(13, 0, 3, 30, '#0a2a20'); for (let i = 0; i < 6; i++) { R(2, 3 + i * 4, 10, 3, '#06201a'); for (let k = 0; k < 4; k++) R(3 + k * 2, 4 + i * 4, 1, 1, hash(i, k) > 0.4 ? '#5affa0' : hash(k, i) > 0.7 ? '#ffd66a' : '#1a5a44'); } R(1, 28, 14, 2, '#06201a'); });
  S.sign = mk(16, 14, (R) => { R(7, 8, 2, 6, '#6a4028'); R(7, 8, 1, 6, '#a06a40'); R(0, 0, 16, 9, '#a86a3a'); R(0, 0, 16, 1, '#e0a464'); R(0, 8, 16, 1, '#6a4028'); R(1, 1, 14, 7, '#fff0cc'); R(1, 7, 14, 1, '#dcc496'); R(3, 2, 7, 1, '#7a4a2a'); R(3, 4, 10, 1, '#7a4a2a'); R(3, 6, 5, 1, '#7a4a2a'); R(12, 2, 1, 1, '#d0202e'); });
  const FLAG = (on, f) => mk(18, 27, (R) => {                                      // checkpoint: a strip of cloth that unrolls when you reach it
    R(2, 2, 2, 25, '#8a90a8'); R(2, 2, 1, 25, '#e8ecf6'); R(1, 0, 4, 2, on ? '#ffd34a' : '#8a90a8'); R(0, 26, 7, 1, '#4a4e62');
    if (!on) { R(4, 3, 3, 10, '#6a6a80'); for (let i = 0; i < 5; i++) R(4, 3 + i * 2, 3, 1, '#4a4a60'); return; }
    for (let x = 0; x < 13; x++) { const dy = Math.round(Math.sin((x / 13) * 4 + f * 1.6) * 1.3 * (x / 9)), b = (x / 3) | 0; for (let y = 0; y < 10; y++) R(4 + x, 3 + y + dy, 1, 1, y === 0 ? '#fff2a0' : K[(b + ((y / 3) | 0) * (b & 1 ? 1 : 2)) % 4]); if (x === 12) R(17, 4 + dy, 1, 8, K[0]); }
  });
  S.flag_off = FLAG(false, 0); S.flags = [0, 1, 2, 3].map((f) => FLAG(true, f)); S.flag_on = S.flags[0];
  // the drop stall at the end of every year: striped awning, bulbs, the artwork on its easel, a cloth-covered counter
  S.stall = mk(48, 38, (R) => {
    R(2, 9, 2, 29, '#7a4a2a'); R(44, 9, 2, 29, '#7a4a2a'); R(2, 9, 1, 29, '#c08a50'); R(44, 9, 1, 29, '#c08a50'); R(4, 9, 40, 18, '#2a1838'); R(4, 9, 40, 5, '#1c0f28');
    for (let i = 0; i < 12; i++) { const c = i & 1 ? '#fff4dc' : '#ec4a3a', d = i & 1 ? '#dccba8' : '#b42c2c'; R(i * 4, 1, 4, 7, c); R(i * 4, 7, 4, 2, d); R(i * 4 + 1, 9, 2, 1, d); R(i * 4, 0, 4, 1, i & 1 ? '#ffffff' : '#ff8a70'); }
    for (let i = 0; i < 6; i++) R(7 + i * 7, 11 + (i % 2), 2, 2, i % 2 ? '#fff2a0' : '#ffc850');
    R(16, 12, 16, 14, '#e0b050'); R(17, 13, 14, 12, '#12305a'); R(18, 21, 12, 4, '#1f8a48'); for (let k = 0; k < 4; k++) R(23 - k, 14 + k, 2 + k * 2, 1, '#ff9a3a'); R(22, 18, 4, 3, '#ffd34a'); R(19, 15, 1, 1, '#ffffff'); R(28, 16, 1, 1, '#ffffff');
    R(7, 18, 6, 8, '#d060ff'); R(8, 19, 4, 6, '#2a1040'); R(35, 18, 6, 8, '#40d8e8'); R(36, 19, 4, 6, '#0c3048');
    R(0, 26, 48, 2, '#c08a50'); R(0, 26, 48, 1, '#f0c080'); for (let x = 0; x < 48; x++) for (let y = 0; y < 8; y++) { const b = (x / 4) | 0; R(x, 28 + y, 1, 1, K[(b + ((y / 2) | 0) * (b & 1 ? 1 : 2)) % 4]); } for (let x = 1; x < 48; x += 2) R(x, 36, 1, 1 + (x % 4 === 1 ? 1 : 0), K[0]);
  });
}

// the title, woven: block letters filled with kente strips, a few threads still hanging loose off the N
export function wovenLogo() {
  const A = {
    W: ['111.....111', '111.....111', '111.....111', '111.....111', '111..1..111', '111.111.111', '111.111.111', '11111.11111', '1111...1111', '111.....111', '11.......11'],
    O: ['..1111111..', '.111111111.', '1111...1111', '111.....111', '111.....111', '111.....111', '111.....111', '111.....111', '1111...1111', '.111111111.', '..1111111..'],
    V: ['111.....111', '111.....111', '111.....111', '111.....111', '1111...1111', '.111...111.', '.1111.1111.', '..111.111..', '..1111111..', '...11111...', '....111....'],
    E: ['11111111111', '11111111111', '111........', '111........', '111........', '111111111..', '111111111..', '111........', '111........', '11111111111', '11111111111'],
    N: ['1111....111', '11111...111', '11111...111', '111111..111', '111.111.111', '111.111.111', '111..111111', '111...11111', '111...11111', '111....1111', '111.....111'],
  };
  const U = 3, c = document.createElement('canvas'); c.width = 5 * 12 * U + 22; c.height = 11 * U + 26; const g = c.getContext('2d'), G = '#ffc81e', K = ['#ffc81e', '#1f9a50', '#ffc81e', '#d8232e'];
  const mask = document.createElement('canvas'); mask.width = c.width; mask.height = c.height; const m = mask.getContext('2d');
  [...'WOVEN'].forEach((ch, i) => A[ch].forEach((r, y) => { for (let x = 0; x < 11; x++) if (r[x] === '1') m.fillRect(3 + (i * 12 + x) * U, 3 + y * U, U, U); }));
  const cloth = document.createElement('canvas'); cloth.width = c.width; cloth.height = c.height; const q = cloth.getContext('2d');
  // plain gold cloth above and below, one patterned band woven through the middle of the word, so the letters stay easy to read
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const v = y - 14, u = x % 12, X = (x / 12) | 0; let col = y < 12 ? '#ffd23a' : '#ffb01e';
    if (v >= 0 && v < 11) col = v === 0 || v === 10 ? '#fff2b0' : X & 1 ? ['#2aae5c', '#2aae5c', '#ffe27a', '#e8343a', '#e8343a', '#ffd23a', '#ffd23a', '#e8343a', '#e8343a', '#ffe27a', '#2aae5c', '#2aae5c'][u] : Math.abs(u - 5.5) + Math.abs(v - 5) < 3 ? '#fff2b0' : Math.abs(u - 5.5) + Math.abs(v - 5) < 6 ? '#e8343a' : '#2aae5c';
    else if ((x + y) & 1) col = hexMix(col, y < 12 ? '#ffffff' : '#e06a14', 0.18);
    if (y < 5) col = '#fff2b0'; q.fillStyle = col; q.fillRect(x, y, 1, 1);
  }
  q.globalCompositeOperation = 'destination-in'; q.drawImage(mask, 0, 0);
  const thread = (x0, y0, n, col, k) => { for (let i = 0; i < n; i++) { g.fillStyle = OUTLINE; g.fillRect((x0 + Math.sin(i / 5 + k) * 3 + i * 0.35 * k) | 0, y0 + i, 3, 1); } for (let i = 0; i < n; i++) { g.fillStyle = col; g.fillRect(((x0 + Math.sin(i / 5 + k) * 3 + i * 0.35 * k) | 0) + 1, y0 + i, 1, 1); } };
  const ink = tinted(mask, '#1a0a1e'), base = tinted(mask, '#8a2c1a');
  for (let d = 5; d > 0; d--) g.drawImage(d > 3 ? ink : base, 0, d);
  thread(169, 34, 22, '#ffc81e', 0.6); thread(173, 34, 17, '#2fc070', 1.4); thread(177, 34, 13, '#ff4a4a', 2);
  for (const [x, y] of [[-2, 0], [2, 0], [0, -2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) g.drawImage(ink, x, y);
  g.drawImage(cloth, 0, 0);
  return c;
}

// ---------- tiles & backgrounds ----------
export function hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

// The ground is cloth (the game is called Woven Out): a basket-weave body that darkens with depth, stitched motifs buried in it,
// and on every surface you can stand on a bright woven band with a fringe of loose threads.
export function drawGroundTile(g, x, y, top, pal, tx, ty, o = {}) {
  const depth = Math.min(o.depth || 0, 5), body = dark(pal.body, depth * 0.13), hi = light(body, 0.075), lo = dark(body, 0.2), mid = dark(body, 0.08);
  for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) {            // over, under: 4 px cells
    const X = x + cx * 4, Y = y + cy * 4, over = (cx + cy) & 1;
    g.fillStyle = over ? body : mid; g.fillRect(X, Y, 4, 4);
    if (over) { g.fillStyle = hi; g.fillRect(X, Y, 4, 1); g.fillStyle = lo; g.fillRect(X, Y + 3, 4, 1); g.fillStyle = mid; g.fillRect(X, Y + 2, 4, 1); }
    else { g.fillStyle = lo; g.fillRect(X + 3, Y, 1, 4); g.fillStyle = body; g.fillRect(X + 1, Y, 1, 4); }
  }
  // now and then a motif stitched into the cloth: a stepped diamond, or a few loose stitches
  const r = hash(tx * 131 + ty * 57, ty * 97 + tx * 23), ink = hexMix(body, pal.edge2, 0.5 - depth * 0.06), ink2 = hexMix(body, pal.accent || pal.edge, 0.55 - depth * 0.07);
  if (!top && r > 0.89) { for (let k = 0; k < 4; k++) { g.fillStyle = k & 1 ? ink2 : ink; g.fillRect(x + 7 - k, y + 4 + k, 2 + k * 2, 1); g.fillRect(x + 7 - k, y + 10 - k, 2 + k * 2, 1); } g.fillStyle = body; g.fillRect(x + 7, y + 7, 2, 1); }
  else if (r < 0.16) { g.fillStyle = ink; const sy = y + (top ? 11 : 6); for (let k = 0; k < 4; k++) g.fillRect(x + 2 + k * 3, sy + (k & 1), 2, 1); }
  // selvedge down exposed sides, hem along the underside
  const sel = hexMix(body, pal.edge2, 0.6);
  if (o.left) { g.fillStyle = OUTLINE; g.fillRect(x, y, 1, 16); g.fillStyle = sel; for (let k = 0; k < 16; k += 4) g.fillRect(x + 1, y + k, 2, 2); }
  if (o.right) { g.fillStyle = OUTLINE; g.fillRect(x + 15, y, 1, 16); g.fillStyle = dark(sel, 0.3); for (let k = 0; k < 16; k += 4) g.fillRect(x + 13, y + k, 2, 2); }
  if (o.bottom) { g.fillStyle = OUTLINE; g.fillRect(x, y + 15, 16, 1); g.fillStyle = sel; for (let k = 1; k < 16; k += 4) g.fillRect(x + k, y + 13, 2, 1); }
  if (top) {
    // the band: 1 lit thread, 1 edge, 4 rows of pattern (warp stripes and stepped blocks take turns every 8 px), 1 dark thread
    const A = pal.edge, B = pal.edge2, C = pal.accent || light(pal.edge, 0.5), N = dark(pal.edge2, 0.62);
    g.fillStyle = light(A, 0.5); g.fillRect(x, y, 16, 1); g.fillStyle = A; g.fillRect(x, y + 1, 16, 1);
    for (let h = 0; h < 2; h++) {
      const X = x + h * 8, k = (tx * 2 + h) % 4;
      if (k & 1) { for (let i = 0; i < 8; i++) { g.fillStyle = [B, B, N, C, C, N, A, A][i]; g.fillRect(X + i, y + 2, 1, 4); } }
      else {
        g.fillStyle = k ? N : B; g.fillRect(X, y + 2, 8, 4); g.fillStyle = k ? A : C;
        g.fillRect(X + 3, y + 2, 2, 1); g.fillRect(X + 2, y + 3, 4, 1); g.fillRect(X + 1, y + 4, 6, 1); g.fillRect(X + 3, y + 5, 2, 1); g.fillStyle = k ? C : N; g.fillRect(X + 3, y + 4, 2, 1);
      }
    }
    g.fillStyle = N; g.fillRect(x, y + 6, 16, 1); g.fillStyle = dark(body, 0.45); g.fillRect(x, y + 7, 16, 1);
    for (let i = 0; i < 16; i += 2) { const d = hash(tx * 16 + i, ty * 3 + 1), n = 1 + (d * 4 | 0); g.fillStyle = i % 4 ? B : hexMix(A, B, 0.5); g.fillRect(x + i, y + 7, 1, n); if (n === 4) { g.fillStyle = C; g.fillRect(x + i, y + 7 + n, 1, 1); } }
    if (o.left) { g.fillStyle = OUTLINE; g.fillRect(x, y + 1, 1, 6); g.clearRect(x, y, 1, 1); }
    if (o.right) { g.fillStyle = OUTLINE; g.fillRect(x + 15, y + 1, 1, 6); g.clearRect(x + 15, y, 1, 1); }
  }
}
export function drawPlank(g, x, y, pal) {
  const p = pal.plank;
  g.fillStyle = OUTLINE; g.fillRect(x, y - 1, 16, 8);
  g.fillStyle = p; g.fillRect(x, y, 16, 6);
  g.fillStyle = light(p, 0.45); g.fillRect(x, y, 16, 1);
  g.fillStyle = light(p, 0.12); g.fillRect(x, y + 1, 16, 1);
  g.fillStyle = pal.plank2; g.fillRect(x, y + 4, 16, 2);
  g.fillStyle = dark(p, 0.2); g.fillRect(x + 5, y + 2, 5, 1); g.fillRect(x + 9, y + 3, 4, 1);
  // cloth lashed around each join
  g.fillStyle = pal.edge2; g.fillRect(x, y, 3, 6); g.fillStyle = pal.accent || pal.edge; g.fillRect(x + 1, y, 1, 6); g.fillStyle = light(pal.edge2, 0.35); g.fillRect(x, y, 3, 1);
  g.fillStyle = OUTLINE; g.fillRect(x + 3, y, 1, 6);
  g.fillStyle = pal.edge2; g.fillRect(x + 1, y + 7, 1, 2);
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

function disc(g, cx, cy, r, col) { g.fillStyle = col; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } }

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
