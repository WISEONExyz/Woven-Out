// Your run, woven. Each weft row is one tile column of progress: bits 0-1 = how high you were (band 0-3),
// then the threads you picked up on that stretch (see TH in world.js): gold = a lost artwork, green = coins,
// red = a hit or a fall, purple = a possessed scammer, blue = a Kente Seal scan, orange = a comeback on THE COURT.
// Rendered as a Kente-style strip: alternating warp-stripe blocks and motif blocks, with event wefts on top.
// Patterns are original, inspired by Kente's structure; not a copy of any named cloth.
export const KC = { gold: '#f2b705', green: '#1f7a3a', red: '#c8102e', black: '#14100c', purple: '#7a2ab0', blue: '#2c7be5', white: '#f2e8d0', orange: '#ff7a2a' };
const ACCENT = { btc: '#f7931a', tezos: '#2c7be5', setup: '#7a2ab0', air: '#5fb0ff', chains: '#3a5bd9', cyber: '#39ff88', future: '#f2e8d0' };

export const encode = (rows) => rows.map((v) => String.fromCharCode(48 + v)).join('');
export const decode = (str) => Array.from(str || '', (c) => c.charCodeAt(0) - 48);

// one strip, vertical: width W, one row = rh pixels tall
export function drawStrip(rows, themeKey = 'btc', W = 24, rh = 2) {
  const c = document.createElement('canvas');
  c.width = W; c.height = Math.max(rh, rows.length * rh);
  const g = c.getContext('2d'), A = ACCENT[themeKey] || KC.gold;
  const warp = [KC.black, KC.gold, KC.gold, KC.green, A, KC.green, KC.gold, KC.gold];
  rows.forEach((v, r) => {
    const band = v & 3, y = r * rh, block = Math.floor(r / 8), inB = r % 8;
    if (block % 2 === 0) {                                          // warp-faced block: vertical stripes
      for (let x = 0; x < W; x++) { g.fillStyle = warp[(x >> 1) % warp.length]; g.fillRect(x, y, 1, rh); }
    } else {                                                         // weft-faced block: motif by height
      g.fillStyle = band >= 2 ? KC.gold : KC.green; g.fillRect(0, y, W, rh);
      g.fillStyle = band === 3 ? KC.red : band === 2 ? KC.black : band === 1 ? KC.gold : A;
      for (let x = 0; x < W; x++) {
        const on = band === 0 ? ((x >> 1) + (inB >> 1)) % 2 === 0                       // checker
          : band === 1 ? Math.abs(((x + inB * 2) % 8) - 4) < 1.5                        // zigzag
            : band === 2 ? Math.abs((x % 8) - 4) + Math.abs(inB - 3.5) < 4               // diamond
              : x % 4 === 0 || inB % 4 === 0;                                           // ladder
        if (on) g.fillRect(x, y, 1, rh);
      }
    }
    // event wefts across the whole width
    const th = [[4, KC.gold, 'full'], [16, KC.red, 'full'], [32, KC.purple, 'full'], [128, KC.orange, 'full'], [64, KC.blue, 'mid'], [8, KC.white, 'ticks']];
    for (const [bit, col, kind] of th) {
      if (!(v & bit)) continue;
      g.fillStyle = col;
      if (kind === 'full') g.fillRect(0, y, W, Math.max(1, rh - 1));
      else if (kind === 'mid') g.fillRect(W / 2 - 3, y, 6, rh);
      else for (let x = 2; x < W; x += 6) g.fillRect(x, y, 2, Math.max(1, rh - 1));
    }
  });
  g.fillStyle = KC.black; g.fillRect(0, 0, 1, c.height); g.fillRect(W - 1, 0, 1, c.height);   // selvedges
  return c;
}
// lay a vertical strip on its side (progress runs left to right), for the drop screen
export function horizontal(strip) {
  const c = document.createElement('canvas'); c.width = strip.height; c.height = strip.width;
  const g = c.getContext('2d'); g.translate(0, strip.width); g.rotate(-Math.PI / 2); g.drawImage(strip, 0, 0);
  return c;
}
// stitch strips side by side into one cloth (missing chapters stay as plain loom threads)
export function stitch(list, W = 24, rh = 2, len = 180) {
  const c = document.createElement('canvas'); c.width = list.length * (W + 2); c.height = len * rh;
  const g = c.getContext('2d');
  g.fillStyle = '#2a1a10'; g.fillRect(0, 0, c.width, c.height);
  list.forEach((it, i) => {
    const x = i * (W + 2) + 1;
    if (!it || !it.rows || !it.rows.length) { g.fillStyle = '#4a3a2a'; for (let k = 2; k < W; k += 4) g.fillRect(x + k, 0, 1, c.height); return; }
    const s = drawStrip(it.rows, it.theme, W, rh);
    g.drawImage(s, 0, 0, W, s.height, x, 0, W, Math.min(s.height, c.height));
    if (s.height < c.height) g.drawImage(s, 0, 0, W, s.height, x, s.height, W, s.height);   // repeat to fill
  });
  return c;
}
