// Pixel art defined as strings, baked once into canvases (with an automatic dark outline).
import { figure, prowler, POSE, softOutline } from './figures.js';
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
// Drawn by figures.js.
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
const FIG = (P, style, name) => { const r = figure(P, style, name), l = flip(r); l.neck = [-r.neck[0], r.neck[1]]; return { r, l }; };
const KENTE = ['#f2b705', '#1f8a48', '#d0202e', '#1a1018'], ME = { head: 'cap', wear: 'jacket', scarf: KENTE };
export const HERO_POSES = Object.keys(POSE);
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
  for (const k of HERO_POSES) S['hero_' + k] = FIG(P, ME, k);
  S.hero_hurt = FIG({ ...P, h: '#ff4a4a', H: '#b02a2a', L: '#ff8a8a', s: '#ffb0a0', S: '#e08070', t: '#ffd0c0' }, ME, 'fall');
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
  for (const k of HERO_POSES) S['fake_' + k] = FIG(FAKE, { ...ME, scarf: ['#ff2f5a', '#1a0a1a', '#b04cff'] }, k);
  for (const k of HERO_POSES) { glitchKit(S['fake_' + k].r); glitchKit(S['fake_' + k].l); }   // glitch tints baked here, never in the frame loop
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
  { const KID = heroPal({ ...HERO, h: '#6a7080', o: '#f7931a', j: '#6a88b8', m: HERO.s }); for (const k of ['stand', 'runA', 'runB', 'runC', 'runD']) S['kid_' + k] = FIG(KID, { head: 'cap', wear: 'jacket' }, k); }
  S.ghost = { r: tinted(S.hero_stand.r, '#bfe6ff'), l: tinted(S.hero_stand.l, '#bfe6ff') };

  // props
  // FUD block (breakable): bevelled stone, cracks, red stencil letters
  {
    const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d');
    g.fillStyle = '#15101e'; g.fillRect(0, 0, 16, 16);
    g.fillStyle = '#4c4862'; g.fillRect(1, 1, 14, 14);
    g.fillStyle = '#736e8e'; g.fillRect(1, 1, 14, 1); g.fillRect(1, 1, 1, 14);
    g.fillStyle = '#302c42'; g.fillRect(1, 14, 14, 1); g.fillRect(14, 1, 1, 14);
    for (let i = 0; i < 18; i++) { g.fillStyle = hash(i, 5) > 0.5 ? '#444058' : '#56526e'; g.fillRect(2 + ((hash(i, 6) * 12) | 0), 2 + ((hash(i, 7) * 12) | 0), 1, 1); }
    g.fillStyle = '#221e30'; [[3, 2], [4, 3], [4, 4], [5, 5], [11, 11], [12, 12], [12, 13], [10, 12]].forEach(([x, y]) => g.fillRect(x, y, 1, 1));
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

  // fake handle: a hooded prowler behind a blank profile mask
  { const f = (n) => { const r = prowler(n); return { r, l: flip(r) }; }; S.egg_a = f(0); S.egg_b = f(1); }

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

  // Telegram "P2P trader": suit, dark shades, gold chain, always on the phone
  S.tg = FIG({ ...heroPal({ c: '#2aa3dd', k: '#1a6a9a', s: '#b87a50', e: '#0a0a12', h: '#4a4a62', o: '#ffd34a', j: '#2c2c3c', w: '#d8d8e4', m: '#2a1a10' }) }, { head: 'shades', wear: 'suit', phone: true }, 'stand');

  // coins
  // two-metal coins seen face on, like the ones in your pocket: gold ring, silver heart. They catch the light; they don't spin
  // the small one is struck with the two bars of the naira sign, the only part that survives at this size
  const coin = (r, rim, rimD, hub, hubL, ink) => {
    const n = r * 2 + 3, m = r + 1, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
    const D = (q, col, up = 0) => { g.fillStyle = col; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= q * q) g.fillRect(m + x, m + y - up, 1, 1); };
    D(r + 0.3, rimD); g.save(); g.beginPath(); g.rect(0, 0, n, m + (r >> 1)); g.clip(); D(r + 0.3, rim); g.restore(); D(r > 5 ? r - 1.9 : r - 1.6, hub);
    g.fillStyle = hubL; g.fillRect(m - 1, m - (r > 5 ? 5 : 2), 3, 1); g.fillStyle = ink;
    if (r > 5) for (let y = -3; y <= 3; y++) { g.fillRect(m - 3, m + y, 1, 1); g.fillRect(m + 3, m + y, 1, 1); g.fillRect(m + y, m + y, 1, 1); if (Math.abs(y) === 1) g.fillRect(m - 4, m + y, 9, 1); }
    else { g.fillRect(m - 1, m - 1, 3, 1); g.fillRect(m - 1, m + 1, 3, 1); }
    return softOutline(c);
  };
  S.coin = coin(4, '#ffc53d', '#c07a10', '#d5dbe8', '#ffffff', '#4a4660');
  S.bigcoin = coin(7, '#ffc53d', '#c07a10', '#d5dbe8', '#ffffff', '#4a4660');
  S.fake = coin(4, '#d060ff', '#7a24a8', '#ffc0f0', '#ffffff', '#5a0a6a');
  S.realdrop = coin(4, '#ffe07a', '#d09a20', '#ffffff', '#ffffff', '#1f8a48');
  S.grandma = bake(['..YYYYYY..', '.YggggggY.', 'YggggggggY', 'YsooossosY', 'YsdssssdsY', 'YsssssssY.', 'YssrrrrsY.', '.YsssssY..', '..YYYYY...'], { Y: '#ffd34a', g: '#d9d9d9', s: '#c98a5a', o: '#333333', d: '#111111', r: '#b03030' });
  S.note = bake(['....kkk', '....kkk', '....k..', '....k..', '....k..', '.kkkk..', 'kkkkk..', 'kkkk...', '.kk....'], { k: '#ff5fa2' });
  S.heart = bake(['.rr.rr.', 'rrrrrrr', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], { r: '#ff3b5c', w: '#ffd0d8' });
  S.mic = bake(['..gggg..', '.gGggGg.', '.gggggg.', '.gGggGg.', '.gggggg.', '..gggg..', '...kk...', '.k.kk.k.', '..kkkk..', '...kk...', '...kk...', '.kkkkkk.'], { g: '#c9ccd6', G: '#8a8e9c', k: '#333844' });
  // friends: the same skeleton in their own hair and clothes (two breathing frames)
  const npc = (head, wear, pal, beard) => {
    const P = heroPal({ c: '#f7931a', k: '#5a3a2a', e: '#1a1010', w: '#e8e4dc', m: '#2a1610', o: pal.h, ...pal }); if (pal.hair) P.a = pal.hair; if (!beard) P.m = P.S; P.r = '#a83a4a';
    const st = { head, wear, scarf: pal.scarf }, a = FIG(P, st, 'stand'), b = FIG(P, st, 'stand2'); return { l: a.l, r: a.r, l2: b.l, r2: b.r };
  };
  S.npc_ape = npc('low', 'kaftan', { s: '#7a4a2e', h: '#ece6da', o: '#c9a24a', j: '#d8d0c0', hair: '#16100e' });
  S.npc_legend = npc('fro', 'jacket', { s: '#7a4428', h: '#2c6ac5', o: '#bfe6ff', j: '#1d2c47', hair: '#2a1a12' }, true);
  S.npc_mystic = npc('tie', 'gown', { s: '#9a6240', h: '#7a34ba', o: '#ffd34a', j: '#4a2274', c: '#c060f0', hair: '#3a1a4a' });
  S.npc_grandma = npc('tie', 'gown', { s: '#a06a48', h: '#b8325e', o: '#ffd34a', j: '#7a2450', c: '#f2b705', hair: '#d9d9d9' });
  S.npc_dev = npc('low', 'jacket', { s: '#6a3e28', h: '#16543c', o: '#5affa0', j: '#1c2a26', hair: '#0e0c0c' }, true);
  S.npc_host = npc('dreads', 'jacket', { s: '#7a4a2e', h: '#d87818', o: '#fff0c8', j: '#2a2e3a', hair: '#2a1a10' });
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
  buildProps();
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
  S.gen = mk(22, 16, (R) => { R(0, 2, 22, 1, '#d8402c'); R(0, 2, 1, 13, '#d8402c'); R(21, 2, 1, 13, '#8a2418'); R(0, 14, 22, 1, '#8a2418'); R(3, 4, 11, 9, '#e8b01e'); R(3, 4, 11, 1, '#ffe08a'); R(3, 10, 11, 3, '#a87410'); R(14, 6, 6, 7, '#3a3a4c'); R(15, 7, 4, 1, '#7a7a90'); R(15, 9, 4, 1, '#7a7a90'); R(5, 6, 4, 2, '#1a1424'); R(10, 6, 2, 2, '#f4f0e8'); R(6, 1, 5, 2, '#3a3a4c'); });
  S.cans = mk(22, 15, (R) => { for (const [x, c, d, l] of [[0, '#e8b01e', '#a87410', '#ffe08a'], [11, '#2c6ac5', '#1a3f7a', '#7ab0f0']]) { R(x, 4, 10, 11, c); R(x, 4, 2, 11, d); R(x + 9, 4, 1, 11, l); R(x + 2, 1, 5, 1, c); R(x + 2, 1, 1, 3, c); R(x + 6, 1, 1, 3, c); R(x + 7, 2, 3, 2, '#d8402c'); for (let k = 0; k < 5; k++) { R(x + 3 + k, 7 + k, 1, 1, d); R(x + 7 - k, 7 + k, 1, 1, d); } } });
  S.chair = mk(15, 19, (R) => { R(1, 0, 2, 11, '#e8e4f0'); R(3, 0, 1, 10, '#b4acc4'); R(1, 0, 8, 1, '#ffffff'); R(1, 10, 13, 2, '#e8e4f0'); R(1, 10, 13, 1, '#ffffff'); R(5, 5, 8, 1, '#d0c8dc'); R(12, 5, 1, 5, '#d0c8dc'); R(1, 12, 2, 7, '#b4acc4'); R(11, 12, 2, 7, '#e8e4f0'); });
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
  S.tank = mk(22, 27, (R) => { for (const x of [3, 17]) R(x, 17, 2, 10, '#5a3a44'); R(1, 16, 20, 2, '#8a5a50'); R(5, 21, 13, 1, '#5a3a44'); R(2, 2, 18, 14, '#2a2434'); R(2, 2, 4, 14, '#5a5470'); R(16, 2, 4, 14, '#1a1624'); for (const y of [5, 9, 13]) R(2, y, 18, 1, '#14101c'); R(5, 0, 12, 2, '#3a3448'); R(5, 0, 12, 1, '#7a7490'); });
  S.dish = mk(18, 18, (R) => { for (let y = -7; y <= 7; y++) { const w = Math.round(Math.sqrt(49 - y * y)); R(8 - w, 8 + y, w * 2, 1, y < 0 ? '#d8d4e4' : '#a8a4bc'); } for (let y = -5; y <= 5; y++) { const w = Math.round(Math.sqrt(25 - y * y)); R(9 - w, 8 + y, w * 2, 1, '#8a86a4'); } R(9, 7, 7, 1, '#3a3448'); R(15, 5, 2, 3, '#d0202e'); R(8, 14, 2, 4, '#3a3448'); });
  // market stalls: an awning you can stand on (its plank sits on top), goods, a cloth over the table
  const goods = [['#ff9a2a', '#f0622a', '#5cb85a'], ['#d0202e', '#ffd34a', '#ff7a5a'], ['#c080ff', '#40c0d8', '#ffe08a']];
  [0, 1, 2].forEach((n) => { S['decor_stall' + n] = mk(64, 48, (R) => {
    const [a, b] = [['#e8453a', '#fff2d8'], ['#1f9a6a', '#fff2d8'], ['#3a78d0', '#ffe08a']][n];
    R(3, 8, 3, 40, '#7a4a2a'); R(58, 8, 3, 40, '#7a4a2a'); R(6, 10, 52, 22, '#3a2434');
    for (let i = 0; i < 8; i++) { const c = i & 1 ? b : a; R(i * 8, 2, 8, 9, c); R(i * 8 + 1, 11, 6, 2, c); R(i * 8 + 2, 13, 4, 1, c); R(i * 8, 9, 8, 1, dark(c, 0.2)); }
    for (let i = 0; i < 4; i++) { R(10 + i * 13, 15, 1, 5, '#c0a070'); R(8 + i * 13, 19, 5, 7, goods[n][i % 3]); R(8 + i * 13, 19, 5, 1, '#ffffff'); }
    R(0, 32, 64, 3, '#c08a50'); R(0, 32, 64, 1, '#f0c080'); for (let i = 0; i < 9; i++) for (let k = 0; k < 2; k++) { R(4 + i * 6.4, 26 + k * 3, 5, 4, goods[n][(i + k) % 3]); R(5 + i * 6.4, 26 + k * 3, 1, 1, '#fff6d8'); }
    for (let x = 0; x < 64; x++) for (let y = 0; y < 13; y++) { const q = (x / 5) | 0; R(x, 35 + y, 1, 1, K[(q + ((y / 3) | 0) * (q & 1 ? 1 : 2) + n) % 4]); }
  }); });
  S.decor_bunting = mk(180, 34, (R) => { for (let x = 0; x < 180; x++) { const y = Math.round(Math.sin((x % 60) / 60 * Math.PI) * 9); R(x, y, 1, 1, '#5a3a44'); if (x % 9 === 2) for (let k = 0; k < 8; k++) R(x + (k >> 1), y + 1 + k, 7 - (k >> 1) * 2, 1, K[((x / 9) | 0) % 3]); } });
  // the church: whitewashed, a blue tin roof, tall windows glazed in cloth colours, a belfry on the right
  S.decor_church = mk(212, 170, (R) => {
    const W1 = '#f4e8d0', W2 = '#d8c6a8', W3 = '#b89c84', B1 = '#3a78c0', B2 = '#285a98', B3 = '#7ab8ea';
    R(4, 74, 146, 96, W1); R(140, 74, 10, 96, W2); R(4, 160, 146, 10, W3); R(4, 74, 146, 2, W2);
    for (let k = 0; k < 40; k++) { R(k * 1.9 - 2, 74 - k, 154 - k * 3.8, 1, k % 4 === 3 ? B2 : B1); } for (let i = 0; i < 15; i++) for (let k = 0; k < 38; k++) { const x = i * 11 - 2; if (x > k * 1.9 && x < 150 - k * 1.9) R(x, 74 - k, 1, 1, B3); } R(-2, 74, 158, 3, B2);
    const win = (x, y, w, h) => { R(x - 2, y - 2, w + 4, h + 4, W3); for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { const arch = yy < w / 2 && (xx - w / 2 + 0.5) ** 2 + (yy - w / 2) ** 2 > (w / 2) ** 2; R(x + xx, y + yy, 1, 1, arch ? W1 : ['#f2b705', '#1f8a48', '#d0202e', '#3a9ad8'][(((xx / 4) | 0) + ((yy / 5) | 0)) % 4]); } for (let yy = 4; yy < h; yy += 5) R(x, y + yy, w, 1, '#4a3040'); R(x + (w >> 1), y, 1, h, '#4a3040'); };
    win(20, 96, 13, 40); win(48, 96, 13, 40); win(108, 96, 13, 40);
    R(72, 112, 26, 58, W3); for (let y = 0; y < 13; y++) R(85 - y, 112 - 13 + y, y * 2, 1, W3); R(75, 116, 20, 54, '#7a4428'); R(84, 116, 2, 54, '#4a2818'); R(75, 116, 20, 2, '#a86a40'); R(81, 142, 2, 3, '#ffd34a'); R(88, 142, 2, 3, '#ffd34a');
    R(152, 46, 52, 124, W1); R(192, 46, 12, 124, W2); R(152, 160, 52, 10, W3); R(148, 44, 60, 4, B2); R(148, 44, 60, 1, B3); win(171, 100, 13, 34);
    R(160, 50, 36, 34, '#4a3a58'); R(160, 50, 36, 5, '#32263e'); R(156, 84, 44, 3, W3);                                              // the open belfry
    for (let k = 0; k < 26; k++) R(152 + k, 44 - k, 52 - k * 2, 1, k % 4 === 3 ? B2 : B1); R(177, 2, 3, 18, '#ffe08a'); R(172, 7, 13, 3, '#ffe08a');
  });
  S.bell = mk(20, 20, (R) => { R(8, 0, 4, 3, '#8a5a1a'); R(6, 2, 8, 4, '#ffd34a'); R(4, 6, 12, 7, '#f2b021'); R(2, 13, 16, 3, '#ffd34a'); R(4, 4, 3, 9, '#fff0a8'); R(14, 6, 2, 7, '#b87a14'); R(8, 16, 4, 3, '#8a5a1a'); });
  // buses you can ride. Lamps on the nose, stripes, a slogan strip, people inside
  const bus = (w, h, two) => mk(w, h, (R) => {
    R(1, 2, w - 2, h - 9, '#ffc71f'); R(1, 2, w - 2, 1, '#fff0a0'); R(2, 1, w - 6, 1, '#fff0a0'); R(1, h - 12, w - 2, 5, '#c88a10'); R(1, h - 16, w - 2, 1, '#1a1420'); R(1, h - 14, w - 2, 1, '#1a1420');
    for (let row = 0; row < (two ? 2 : 1); row++) for (let x = 4; x < w - 12; x += 11) { const y = 5 + row * 17; R(x, y, 9, 8, '#1f3a5a'); R(x, y, 9, 2, '#8ad0f0'); if ((x + row) % 3) { R(x + 3, y + 3, 4, 5, ['#6a3e28', '#8a5232', '#4a2a1a'][(x + row) % 3]); R(x + 2, y + 2, 5, 2, ['#1a1010', '#d0202e', '#1f8a48'][(x >> 1) % 3]); } }
    R(w - 11, 5, 9, 10, '#1f3a5a'); R(w - 10, 5, 8, 4, '#a8e4ff'); R(w - 3, h - 15, 3, 3, '#fffbe0'); R(0, h - 15, 2, 3, '#ff4a3a'); if (two) { R(5, 15, w - 20, 6, '#d0202e'); for (let x = 8; x < w - 20; x += 5) R(x, 17, 3, 2, '#fff0c8'); }
    for (const x of [8, w - 20]) { R(x, h - 9, 11, 9, '#14101a'); R(x + 1, h - 10, 9, 10, '#14101a'); R(x + 3, h - 7, 5, 5, '#8a8ea0'); R(x + 4, h - 6, 3, 3, '#3a3e4a'); }
  });
  S.canoe = mk(38, 13, (R) => { for (let y = 0; y < 7; y++) R(y * 0.7, 3 + y, 38 - y * 1.4, 1, y === 0 ? '#e0a060' : y < 3 ? '#a8683a' : '#7a4628'); R(0, 1, 4, 3, '#a8683a'); R(34, 1, 4, 3, '#a8683a'); R(0, 0, 3, 1, '#e0a060'); R(35, 0, 3, 1, '#e0a060'); for (let i = 0; i < 6; i++) R(6 + i * 5, 5, 3, 1, ['#f2b705', '#1f8a48', '#d0202e'][i % 3]); R(3, 10, 32, 1, '#d8f8f0'); });
  S.bus_danfo = bus(52, 31, false); S.bus_molue = bus(84, 51, true);
  // the swarm: scam DMs drained to purple, and the murk they bring
  for (const k of ['a', 'b']) { const im = S['dm_' + k].r, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const q = c.getContext('2d'); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.55; q.fillStyle = '#8a2ad8'; q.fillRect(0, 0, c.width, c.height); S['swarm_' + k] = c; }
  { const c = document.createElement('canvas'); c.width = 230; c.height = 4; const q = c.getContext('2d'), gr = q.createLinearGradient(0, 0, 230, 0); gr.addColorStop(0, 'rgba(28,4,48,0.94)'); gr.addColorStop(0.6, 'rgba(70,12,110,0.72)'); gr.addColorStop(1, 'rgba(120,30,170,0)'); q.fillStyle = gr; q.fillRect(0, 0, 230, 4); S.swarmFog = c; }
  // background people: the friends' sprites, pushed back into the haze
  for (const n of ['npc_ape', 'npc_legend', 'npc_mystic', 'npc_grandma', 'npc_host']) { const im = S[n].r, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const q = c.getContext('2d'); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.26; q.fillStyle = '#4a2a50'; q.fillRect(0, 0, c.width, c.height); S['shade_' + n] = c; S['shade_' + n + '_l'] = flip(c); }
  // --- 2023: canvases to paint, speakers to jump on, a lantern to ride
  S.canvasBlank = mk(20, 20, (R) => { R(0, 0, 20, 20, '#c89a50'); R(0, 0, 20, 1, '#ffe0a0'); R(2, 2, 16, 16, '#f4f0e4'); R(2, 16, 16, 2, '#d8d2c0'); for (let k = 0; k < 4; k++) { R(5 + k * 3, 6 + k * 2, 1, 1, '#c8c2b0'); R(14 - k * 3, 6 + k * 2, 1, 1, '#c8c2b0'); } });
  const art = [['#2a1a5a', '#ff7a5a', '#ffd34a', '#ff4a8a'], ['#0c3a5a', '#38d0b0', '#f2f6ff', '#ffb040'], ['#5a1a4a', '#b06aff', '#ffb0d8', '#40e0ff'], ['#123a2a', '#f2b705', '#1f9a50', '#e8343a'], ['#7a2418', '#ffd34a', '#ff7a3a', '#fff2c0']];
  S.paintings = art.map(([bg, a, b, c], n) => mk(20, 20, (R) => { R(0, 0, 20, 20, '#ffd34a'); R(0, 0, 20, 1, '#fff6c8'); R(2, 2, 16, 16, bg); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const u = x - 7.5, v = y - 7.5, q = n === 0 ? (Math.hypot(u, v + 2) < 4 ? a : y > 10 + Math.sin(x) ? c : 0) : n === 1 ? (Math.sin(x * 0.7) * 3 + 9 < y ? a : Math.hypot(u - 3, v + 4) < 2.5 ? b : 0) : n === 2 ? (Math.abs(u) + Math.abs(v) < 6 ? (Math.abs(u) + Math.abs(v) < 3 ? b : a) : (x + y) % 5 === 0 ? c : 0) : n === 3 ? ((x >> 2) + (y >> 2)) % 2 ? a : (x >> 1) % 2 ? b : c : (Math.hypot(u, v) % 4 < 2 ? a : b); if (q) R(2 + x, 2 + y, 1, 1, q); } }));
  S.speaker = mk(32, 18, (R) => { R(0, 0, 32, 18, '#2a1c40'); R(0, 0, 32, 2, '#ff8ac8'); R(0, 0, 32, 1, '#ffd0ec'); R(30, 2, 2, 16, '#160c26'); for (const x of [8, 23]) { for (let y = -5; y <= 5; y++) { const w = Math.round(Math.sqrt(25 - y * y)); R(x - w, 10 + y, w * 2 + 1, 1, '#5a4480'); } for (let y = -3; y <= 3; y++) { const w = Math.round(Math.sqrt(9 - y * y)); R(x - w, 10 + y, w * 2 + 1, 1, '#140a24'); } R(x - 1, 9, 2, 2, '#ff5fa2'); } });
  S.lantern = mk(50, 34, (R) => { R(2, 0, 46, 5, '#a8542a'); R(2, 0, 46, 1, '#ffc070'); for (let y = 0; y < 22; y++) { const w = 20 + Math.round(Math.sin((y / 22) * Math.PI) * 3); for (let x = -w; x < w; x++) R(25 + x, 5 + y, 1, 1, Math.abs(x) % 9 === 0 ? '#d8602a' : Math.hypot(x / 1.6, y - 12) < 7 ? '#fff4b8' : Math.hypot(x / 1.6, y - 12) < 11 ? '#ffd060' : '#ff9a3a'); } R(6, 27, 38, 3, '#a8542a'); for (let i = 0; i < 6; i++) R(9 + i * 6, 30, 1, 3, ['#f2b705', '#1f8a48', '#d0202e'][i % 3]); });
  // --- Feb 2024: the court, the kiosks you hide under
  S.hoop = mk(24, 44, (R) => { R(20, 2, 3, 42, '#4a4a66'); R(16, 0, 4, 26, '#f4f0ec'); R(16, 8, 4, 10, '#ff5a3a'); R(17, 10, 2, 6, '#f4f0ec'); R(1, 26, 16, 2, '#ff7a2a'); R(1, 26, 16, 1, '#ffb070'); for (let y = 0; y < 10; y++) for (let x = 0; x < 14; x++) if ((x + y) % 4 === 0 && x > y / 3 && x < 14 - y / 3) R(2 + x, 28 + y, 1, 1, '#e8e4f0'); });
  { const c = document.createElement('canvas'); c.width = 302; c.height = 71; const g = c.getContext('2d'), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };   // (no outline: a fence should stay light)
    R(0, 0, 302, 67, 'rgba(60,40,90,0.28)'); for (let x = -70; x < 302; x += 10) for (let y = 0; y < 66; y++) { g.fillStyle = 'rgba(210,196,236,0.26)'; g.fillRect(x + y, y, 1, 1); g.fillRect(x + 70 - y, y, 1, 1); }
    for (let x = 0; x < 302; x += 60) { R(x, 0, 2, 67, '#7a6a9c'); R(x, 0, 1, 67, '#b8a8d8'); } R(0, 0, 302, 2, '#b8a8d8'); R(0, 66, 302, 5, '#c8683a'); R(0, 66, 302, 1, '#fff0d8');
    for (const x of [76, 206]) { R(x, 46, 34, 3, '#c08a50'); R(x, 46, 34, 1, '#f0c080'); R(x + 3, 49, 3, 18, '#7a4a2a'); R(x + 28, 49, 3, 18, '#7a4a2a'); } S.decor_court = c; }
  S.decor_kiosk = mk(52, 52, (R) => { R(3, 10, 3, 42, '#4a3468'); R(46, 10, 3, 42, '#4a3468'); R(6, 12, 40, 30, '#1a0e30'); R(0, 4, 52, 8, '#8a3ac8'); for (let i = 0; i < 7; i++) R(i * 8, 4, 4, 8, '#e8c8ff'); R(0, 3, 52, 1, '#ffffff'); R(0, 12, 52, 2, '#5a2090'); R(0, 40, 52, 3, '#7a5a98'); R(0, 40, 52, 1, '#c8a8e8'); R(2, 43, 48, 9, '#3a2058'); for (let i = 0; i < 5; i++) R(8 + i * 8, 33, 5, 7, ['#ff5fa2', '#40e8ff', '#ffc23a'][i % 3]); R(18, 18, 16, 9, '#40e8ff'); R(20, 20, 12, 5, '#0c2038'); R(22, 22, 8, 1, '#40e8ff'); });
  S.decor_seats = mk(230, 26, (R) => { for (let i = 0; i < 14; i++) { const x = i * 16 + 3; R(x + 2, 4, 8, 9, '#1c0c30'); R(x + 3, 0, 6, 6, '#1c0c30'); R(x, 13, 13, 13, '#4a1a5a'); R(x, 13, 13, 2, '#8a3a98'); R(x + 5, 3, 1, 1, '#ff5fa2'); R(x + 7, 3, 1, 1, '#ff5fa2'); } });
  // --- 2024: scaffolding of the building he stopped drawing, the studio, AIR
  S.decor_scaffold = mk(120, 110, (R) => { for (const x of [4, 58, 112]) { R(x, 0, 3, 110, '#8a8a98'); R(x, 0, 1, 110, '#c0c0cc'); } for (const y of [14, 62]) { R(0, y, 120, 3, '#a08868'); R(0, y, 120, 1, '#d0b890'); } for (let k = 0; k < 48; k++) { R(6 + k * 1.1, 17 + k * 0.92, 1, 1, '#7a7a88'); R(112 - k * 1.1, 17 + k * 0.92, 1, 1, '#7a7a88'); } R(16, 70, 34, 26, '#e8f0f8'); R(16, 70, 34, 1, '#ffffff'); for (let k = 0; k < 4; k++) { R(20 + k * 7, 74, 1, 18, '#5a88c8'); R(18, 76 + k * 5, 30, 1, '#5a88c8'); } });
  S.decor_studio = mk(110, 60, (R) => { R(0, 0, 110, 60, '#4a3a6a'); R(0, 0, 110, 2, '#8a72b8'); R(4, 6, 60, 30, '#1c1430'); for (let i = 0; i < 14; i++) { const h = 4 + hash(i, 3) * 20; R(7 + i * 4, 33 - h, 3, h, ['#ff5fa2', '#7fdbff', '#ffd34a'][i % 3]); } R(70, 8, 34, 28, '#2a1c44'); for (const y of [15, 29]) for (let q = -5; q <= 5; q++) { const w = Math.round(Math.sqrt(25 - q * q)); R(87 - w, y + q, w * 2, 1, '#6a5490'); } R(0, 42, 110, 4, '#c08a50'); for (let i = 0; i < 20; i++) { R(6 + i * 4, 46, 3, 8, '#fff6e8'); if (i % 7 !== 2 && i % 7 !== 6) R(8 + i * 4, 46, 2, 5, '#1c1430'); } });
  S.cloudlet = mk(48, 14, (R) => { for (let x = 0; x < 48; x++) { const e = Math.min(x, 47 - x), t = Math.max(0, 3 - e * 0.6), b = 9 + Math.sin(x * 0.7) * 2 - Math.max(0, 4 - e); R(x, 1 + t, 1, b, '#ffffff'); R(x, 1 + t + b - 3, 1, 3, '#c0e0f4'); } });
  S.blimp = mk(96, 44, (R) => { for (let y = -15; y <= 15; y++) { const w = Math.round(Math.sqrt(1 - (y / 15.5) ** 2) * 44); R(46 - w, 16 + y, w * 2, 1, y < -6 ? '#ffffff' : y < 5 ? '#e0f2ff' : '#a8d0ee'); } R(86, 6, 9, 20, '#5ab0e8'); R(38, 31, 20, 8, '#5a7a98'); R(40, 33, 16, 3, '#c8f0ff'); const T = { A: ['0110', '1001', '1111', '1001', '1001'], I: ['111', '010', '010', '010', '111'], R: ['1110', '1001', '1110', '1010', '1001'] }; let x = 20; for (const ch of 'AIR') { T[ch].forEach((r, y) => [...r].forEach((v, k) => { if (v === '1') R(x + k * 3, 8 + y * 3, 3, 3, '#2c7be5'); })); x += T[ch][0].length * 3 + 4; } });
  // --- 2025: the stream set
  S.decor_screen = mk(100, 62, (R) => { R(46, 48, 8, 14, '#1c2450'); R(0, 0, 100, 50, '#0c1030'); R(0, 0, 100, 2, '#7aa8ff'); R(3, 4, 94, 42, '#5a1a9a'); for (let y = 0; y < 42; y += 3) R(3, 4 + y, 94, 1, '#6a28b0'); R(32, 12, 36, 30, '#2a0c50'); R(40, 14, 20, 6, '#f7931a'); R(56, 18, 8, 2, '#b8650a'); R(42, 20, 16, 9, '#8a5232'); R(45, 23, 2, 2, '#1a1010'); R(53, 23, 2, 2, '#1a1010'); R(38, 29, 24, 13, '#23262e'); R(6, 7, 16, 7, '#ff2f45'); for (let i = 0; i < 3; i++) R(8 + i * 4, 9, 3, 3, '#ffffff'); for (let i = 0; i < 6; i++) { R(74, 9 + i * 6, 5, 3, ['#ffd34a', '#7fe8ff', '#ff8ad8'][i % 3]); R(80, 9 + i * 6, 8 + (i * 5) % 8, 3, '#d8c8ff'); } });
  S.decor_booth = mk(56, 60, (R) => { R(6, 12, 44, 48, '#24407a'); R(6, 12, 2, 48, '#7aa8ff'); R(0, 4, 56, 9, '#ffd34a'); for (let i = 0; i < 7; i++) R(i * 8 + 2, 4, 4, 9, '#1a1420'); R(0, 3, 56, 1, '#fff6c8'); R(14, 20, 28, 16, '#0c1838'); R(16, 22, 24, 12, '#8ad0ff'); R(24, 24, 8, 10, '#8a5232'); R(22, 22, 12, 3, '#1a1420'); R(12, 40, 32, 10, '#e8f0ff'); R(15, 43, 18, 1, '#24407a'); R(15, 46, 24, 1, '#24407a'); });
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

// The ground is cloth (the game is called Woven Out): one deep, quiet twill that sinks into shadow, and along every surface you can
// stand on a slim woven selvedge: a lit edge, a plain stripe, and every few tiles a run of kente. Loose threads hang from it.
export function drawGroundTile(g, x, y, top, pal, tx, ty, o = {}) {
  const depth = Math.min(o.depth || 0, 5), base = dark(pal.body, 0.16 + depth * 0.13);
  for (let r = 0; r < 16; r++) { g.fillStyle = dark(base, (r / 16) * 0.13); g.fillRect(x, y + r, 16, 1); }
  const tw = light(base, 0.05), sh = dark(base, 0.16), wx = tx * 16, wy = ty * 16;
  for (let r = 0; r < 16; r++) for (let c = 0; c < 16; c++) { const k = (wx + c + (wy + r) * 1) % 8; if (k === 0) { g.fillStyle = tw; g.fillRect(x + c, y + r, 1, 1); } else if (k === 1 && r & 1) { g.fillStyle = sh; g.fillRect(x + c, y + r, 1, 1); } }
  if (!top && depth < 4 && hash(tx * 131 + ty * 57, ty * 97 + tx * 23) > 0.965) { const a = hexMix(base, pal.accent || pal.edge, 0.32), b = hexMix(base, pal.edge2, 0.42); for (let k = 0; k < 4; k++) { g.fillStyle = k & 1 ? a : b; g.fillRect(x + 7 - k, y + 4 + k, 2 + k * 2, 1); g.fillRect(x + 7 - k, y + 10 - k, 2 + k * 2, 1); } }
  const rim = hexMix(base, pal.edge2, 0.45);
  if (o.left) { g.fillStyle = OUTLINE; g.fillRect(x, y, 1, 16); g.fillStyle = rim; g.fillRect(x + 1, y, 1, 16); }
  if (o.right) { g.fillStyle = OUTLINE; g.fillRect(x + 15, y, 1, 16); g.fillStyle = dark(rim, 0.35); g.fillRect(x + 14, y, 1, 16); }
  if (o.bottom) { g.fillStyle = OUTLINE; g.fillRect(x, y + 15, 16, 1); for (let k = 1; k < 16; k += 3) { g.fillStyle = rim; g.fillRect(x + k, y + 12 + (hash(tx * 16 + k, ty) * 3 | 0), 1, 3); } }
  if (top) {
    const A = pal.edge, B = pal.edge2, C = pal.accent || light(pal.edge, 0.5), N = dark(pal.edge2, 0.66), run = ((tx % 7) + 7) % 7;
    g.fillStyle = light(A, 0.45); g.fillRect(x, y, 16, 1); g.fillStyle = hexMix(A, B, 0.35); g.fillRect(x, y + 1, 16, 1); g.fillStyle = N; g.fillRect(x, y + 2, 16, 3); g.fillStyle = hexMix(N, B, 0.45); g.fillRect(x, y + 3, 16, 1);
    if (run < 2) for (let i = 0; i < 16; i++) { const u = (i + run * 16) % 16, cols = u < 6 ? [B, C, B] : u < 8 ? [N, N, N] : u < 14 ? [A, u & 1 ? N : A, A] : [N, N, N]; cols.forEach((c, k) => { g.fillStyle = c; g.fillRect(x + i, y + 2 + k, 1, 1); }); }
    g.fillStyle = dark(base, 0.5); g.fillRect(x, y + 5, 16, 2);
    for (let i = 0; i < 16; i++) { const d = hash(wx + i, ty * 3 + 1); if (d > 0.7) { const n = 2 + ((d - 0.7) * 26 | 0); g.fillStyle = d > 0.95 ? C : hexMix(base, B, 0.7); g.fillRect(x + i, y + 5, 1, n); } }
    if (o.left) g.clearRect(x, y, 1, 1); if (o.right) g.clearRect(x + 15, y, 1, 1);
  }
}
// a rooftop building seen from the street: plaster, floor lines, shuttered windows with someone home behind a few
export function drawWallTile(g, x, y, tx, ty, o) {
  const wall = ['#6a3450', '#7a4048', '#54305a', '#45365e'][o.house % 4], lo = dark(wall, 0.25), hi = light(wall, 0.12);
  g.fillStyle = wall; g.fillRect(x, y, 16, 16);
  for (let i = 0; i < 5; i++) { g.fillStyle = hash(tx * 9 + i, ty * 7) > 0.5 ? hi : lo; g.fillRect(x + ((hash(tx + i, ty * 5) * 13) | 0), y + ((hash(tx * 3, ty + i * 9) * 15) | 0), 3, 1); }
  if (o.depth % 3 === 1) { g.fillStyle = lo; g.fillRect(x, y + 15, 16, 1); g.fillStyle = hi; g.fillRect(x, y + 14, 16, 1); }
  if (o.depth % 3 !== 0 && tx % 2 === 0 && !o.left && !o.right) {
    const lit = hash(tx * 17, ty * 31) > 0.45;
    if (o.depth % 3 === 1) { g.fillStyle = OUTLINE; g.fillRect(x + 3, y + 3, 10, 10); g.fillStyle = lit ? '#ffc768' : '#2e1a40'; g.fillRect(x + 4, y + 4, 8, 8); g.fillStyle = lit ? '#fff0b0' : '#4a2c5c'; g.fillRect(x + 4, y + 4, 8, 2); g.fillStyle = OUTLINE; g.fillRect(x + 7, y + 4, 1, 8); if (hash(tx, ty * 3) > 0.6) { g.fillStyle = ['#1f8a48', '#d0202e', '#f2b705'][tx % 3]; g.fillRect(x + 4, y + 4, 3, 7); } g.fillStyle = hi; g.fillRect(x + 2, y + 13, 12, 1); }
  }
  if (o.left) { g.fillStyle = OUTLINE; g.fillRect(x, y, 1, 16); g.fillStyle = light(wall, 0.35); g.fillRect(x + 1, y, 1, 16); }
  if (o.right) { g.fillStyle = OUTLINE; g.fillRect(x + 15, y, 1, 16); g.fillStyle = lo; g.fillRect(x + 12, y, 3, 16); }
}
// a thin deck: boards on a steel lip. World.bake() gives every run of them legs or ropes, so nothing just floats
export function drawPlank(g, x, y, pal) {
  const p = hexMix(pal.plank, '#8a7a78', 0.3);
  g.fillStyle = OUTLINE; g.fillRect(x, y, 16, 6);
  g.fillStyle = light(p, 0.4); g.fillRect(x, y, 16, 1); g.fillStyle = p; g.fillRect(x, y + 1, 16, 2);
  g.fillStyle = dark(p, 0.35); g.fillRect(x + 5, y + 1, 1, 2); g.fillRect(x + 13, y + 1, 1, 2);
  g.fillStyle = dark(pal.plank2, 0.35); g.fillRect(x, y + 3, 16, 2);
}
export function drawSupports(g, x0, x1, y, foot, pal) {
  const c = dark(hexMix(pal.plank2, '#5a5468', 0.5), 0.3), l = hexMix(c, pal.edge, 0.3);
  if (foot) { for (const x of [x0 + 2, x1 - 4]) { g.fillStyle = OUTLINE; g.fillRect(x - 1, y + 5, 4, foot - y - 5); g.fillStyle = c; g.fillRect(x, y + 5, 2, foot - y - 5); g.fillStyle = l; g.fillRect(x, y + 5, 1, foot - y - 5); } const a = x0 + 4, b = x1 - 4; g.fillStyle = c; for (let yy = y + 6; yy + 14 < foot; yy += 28) for (let k = 0; k <= b - a; k++) g.fillRect(a + k, Math.round(yy + (k / (b - a)) * Math.min(24, foot - yy - 4)), 1, 1); }
  else for (const [x, d] of [[x0 + 3, -1], [x1 - 4, 1]]) for (let k = 0; y - k > -4; k++) { g.globalAlpha = Math.max(0, 0.95 - k / 150); g.fillStyle = k % 6 < 3 ? '#d8c09a' : '#8a7454'; g.fillRect(Math.round(x + d * k * 0.05), y - k, 1, 1); g.globalAlpha = 1; }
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
