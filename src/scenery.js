// Painted worlds, one place per year. Everything here is baked once per screen size into a few parallax layers;
// scene.live() then adds a handful of fillRects per frame (traffic, lanterns, pulses). Nothing is allocated per frame.
// A layer is drawn at camera.x * f, wraps every LW pixels, and drifts down by fy when you climb.
// Compositions hang off the "ground line" G (3 tiles above the bottom of the view), which is where the level usually starts.
import { hash, hexMix, dark, light, OUTLINE } from './sprites.js';

const LW = 640;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const pick = (a, r) => a[Math.min(a.length - 1, (r * a.length) | 0)];

// ---------- brushes ----------
// every brush is built from one wrapping rect, so a layer is seamless no matter where things land
function layer(H, f, fy, paint) {
  const [c, g] = mk(LW, H);
  const R = (x, y, w, h, col) => {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); if (w <= 0 || h <= 0) return;
    g.fillStyle = col; x = ((x % LW) + LW) % LW; g.fillRect(x, y, w, h); if (x + w > LW) g.fillRect(x - LW, y, w, h);
  };
  const D = (cx, cy, r, col) => { for (let y = -Math.floor(r); y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); R(cx - w, cy + y, w * 2 + 1, 1, col); } };
  const line = (x0, y0, x1, y1, col, sag = 0) => { const n = Math.max(1, Math.round(Math.abs(x1 - x0))); for (let i = 0; i <= n; i++) { const t = i / n; R(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag, 1, 1, col); } };
  // haze: sinks the foot of the layer into the air behind it
  const haze = (col, y0, y1, a) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, col + '00'); q.addColorStop(1, col); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = q; g.fillRect(0, 0, LW, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  const glow = (x, y, r, col, a) => { g.globalCompositeOperation = 'lighter'; for (const dx of [-LW, 0, LW]) { const q = g.createRadialGradient(x + dx, y, 0, x + dx, y, r); q.addColorStop(0, col); q.addColorStop(1, col + '00'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x + dx - r, y - r, r * 2, r * 2); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  paint({ g, R, D, line, haze, glow });
  return { img: c, f, fy };
}
const wave = (x, k, a) => Math.sin((x / LW) * Math.PI * 2 * 2 + k) * a + Math.sin((x / LW) * Math.PI * 2 * 5 + k * 3) * a * 0.45 + Math.sin((x / LW) * Math.PI * 2 * 13 + k) * a * 0.14;
function ridge(P, H, base, amp, k, col, lit) { for (let x = 0; x < LW; x++) { const y = Math.round(base - wave(x, k, amp)); P.R(x, y, 1, H - y, col); P.R(x, y, 1, 1, lit); if ((x + y) & 1) P.R(x, y + 1, 1, 1, lit); } }

// a building with a lit side, a shaded side, floors that light up together, and a roof that says where you are
function block(P, H, x, w, top, c, o = {}) {
  const { R } = P, s = o.seed || 0, h = H - top;
  R(x, top, w, h, c.body);
  R(x + w - Math.max(3, w * 0.28), top, Math.max(3, w * 0.28), h, c.shade);
  R(x, top, w, 1, c.rim); R(x, top, 1, h, c.rim);
  const gx = o.gx || 5, gy = o.gy || 6, ww = o.ww || 2, wh = o.wh || 3;
  for (let y = top + 5, fl = 0; y < H - 4; y += gy, fl++) {
    const party = hash(fl + s * 13, s + 3) > 0.66;
    for (let wx = x + 3; wx + ww < x + w - 2; wx += gx) {
      const r = hash(wx, y + s); const on = party ? r > 0.25 : r > 0.86;
      R(wx, y, ww, wh, on ? (r > 0.9 ? c.win2 || c.win : c.win) : c.off);
    }
  }
}

// ---------- skies ----------
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
// banded, ordered-dithered vertical gradient: reads as pixel art instead of a smooth CSS fade. It ends at y1 (the horizon).
function ditherSky(g, W, H, stops, y1, bands = 22) {
  const img = g.createImageData(W, H), d = img.data, cs = stops.map(rgb);
  const pal = Array.from({ length: bands + 1 }, (_, i) => { const f = (i / bands) * (cs.length - 1), a = Math.min(cs.length - 2, f | 0), u = f - a; return cs[a].map((v, k) => v + (cs[a + 1][k] - v) * u); });
  for (let y = 0; y < H; y++) {
    const f = Math.min(1, y / y1) * bands, b0 = f | 0, fr = f - b0;
    for (let x = 0; x < W; x++) { const c = pal[Math.min(bands, b0 + (fr * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0))], o = (y * W + x) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
  }
  g.putImageData(img, 0, 0);
}
function disc(g, cx, cy, r, col) { g.fillStyle = col; for (let y = -Math.floor(r); y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } }
function halo(g, cx, cy, r, col, a) { const q = g.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, col); q.addColorStop(0.35, col + '66'); q.addColorStop(1, col + '00'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(cx - r, cy - r, r * 2, r * 2); g.globalAlpha = 1; }
function stars(g, W, y1, n, tint = '#ffffff') {
  for (let i = 0; i < n; i++) {
    const x = (hash(i, 1) * W) | 0, y = (hash(i, 2) * y1) | 0, b = hash(i, 9);
    g.globalAlpha = (0.2 + b * 0.75) * (1 - (y / y1) * 0.6); g.fillStyle = b > 0.6 ? '#ffffff' : tint; g.fillRect(x, y, 1, 1);
    if (b > 0.95) { g.globalAlpha *= 0.5; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
  }
  g.globalAlpha = 1;
}
// a heaped cloud: lit crown, body, shaded belly, broken flat base
function cumulus(P, x, y, w, cols, seed) {
  const [hi, mid, lo] = cols, n = 5 + ((hash(seed, 1) * 3) | 0), puffs = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1); puffs.push([x + t * w, w * (0.09 + hash(seed, i + 4) * 0.1) * (1.35 - Math.abs(t - 0.45) * 1.7) + 1.5]); }
  const cut = (cx, r, dy, col) => { for (let yy = -Math.floor(r); yy <= r; yy++) { const Y = y + (yy - r * 0.45 + dy) * 0.55; if (Y > y) break; const ww = Math.round(Math.sqrt(r * r - yy * yy)); P.R(cx - ww, Y, ww * 2 + 1, 1, col); } };
  for (const [cx, r] of puffs) cut(cx, r + 1, 0, lo);
  for (const [cx, r] of puffs) cut(cx - 1, r, -2, mid);
  for (const [cx, r] of puffs) if (r > 3) cut(cx - 2, r * 0.66, -r * 0.42 - 1, hi);
  P.R(x - w * 0.1, y, w * 1.22, 1, lo); P.R(x + w * 0.14, y + 2, w * 0.55, 1, lo);
}
const cloudLayer = (H, f, n, y0, y1, w0, w1, cols, seed) => layer(H, f, 0.03, (P) => { for (let i = 0; i < n; i++) cumulus(P, (i + hash(i, seed)) * (LW / n), y0 + hash(i, seed + 1) * (y1 - y0), w0 + hash(i, seed + 2) * (w1 - w0), cols, seed + i * 7); });

// ---------- things that stand in the worlds ----------
// an umbrella thorn: bare forked trunk, wide flat crown in two or three shelves
function acacia(P, x, y, h, w, trunk, leaf, lit) {
  const { R } = P; for (let i = 0; i < h; i++) { const t = i / h; R(x, y - i, 2, 1, trunk); if (t > 0.45) { const k = (t - 0.45) * w * 0.6; R(x - k, y - i, 1, 1, trunk); R(x + 1 + k, y - i, 1, 1, trunk); } }
  for (const [dx, dy, ww] of [[-w * 0.2, 1, 0.62], [w * 0.22, -2, 0.6], [0, -4, 0.8]]) for (let k = 0; k < 4; k++) { const q = w * ww * [0.55, 0.9, 1, 0.7][k]; R(x + dx - q / 2, y - h + dy + k, q, 1, k === 0 ? lit : leaf); }
}
function palm(P, x, y, h, trunk, leaf, lit) {
  const { R } = P; let bx = x;
  for (let i = 0; i < h; i++) { bx = x + Math.round(Math.sin((i / h) * 1.5) * h * 0.13); R(bx, y - i, i < h * 0.3 ? 3 : 2, 1, i % 4 ? trunk : lit); }
  const ty = y - h;
  for (const [dx, up, len] of [[-1, 0.1, 13], [1, 0.1, 13], [-1, 0.75, 11], [1, 0.75, 11], [-1, -0.45, 9], [1, -0.45, 9]]) for (let i = 0; i < len; i++) {
    const t = i / len, fx = bx + 1 + dx * i, fy = ty - Math.sin(t * 2.2) * 6 * up * 1.3 + t * t * 9;
    R(fx, fy, 1, 2 + (1 - t) * 1.5, leaf); R(fx, fy, 1, 1, lit); if (i % 2 && i > 2) R(fx, fy + 2, 1, 2, leaf);
  }
}
function tank(P, x, y, c) { const { R } = P; R(x + 1, y - 4, 1, 4, c.shade); R(x + 8, y - 4, 1, 4, c.shade); R(x, y - 5, 10, 1, c.shade); R(x + 1, y - 13, 8, 8, c.body2 || c.body); R(x + 1, y - 13, 2, 8, c.rim); R(x + 2, y - 14, 6, 1, c.rim); for (const k of [10, 8]) R(x + 1, y - k, 8, 1, c.shade); }
function dish(P, x, y, c) { P.D(x, y - 5, 3, c.rim); P.D(x + 1, y - 5, 2, c.shade); P.R(x, y - 2, 1, 2, c.shade); P.R(x - 2, y - 7, 2, 1, c.rim); }
function aerial(P, x, y, h, c) { P.R(x, y - h, 1, h, c.shade); P.R(x - 3, y - h + 2, 7, 1, c.shade); P.R(x - 2, y - h + 5, 5, 1, c.shade); }

// 2021 runs from morning to night: the same lagoon in four lights. Geometry never changes, so one hour fades cleanly into the next.
const LAGOON = {
  morning: { sunUp: 34, sunR: 17, sky: ['#4a86cc', '#84b8e0', '#c8dce0', '#ffdcb8', '#ffe6a8', '#fff4d0'], halo: '#fff0b8', sun: ['#ffe08a', '#fff0b0', '#fffbe0'], water: ['#ffe2b0', '#86bcd0', '#3a6a94'], shine: '#fff6d8', ripple: ['#ffffff', '#5a90b0'], glint: '#ffffff',
    far: ['#a8bcd0', '#ffeccc', '#e8f4f8'], boat: '#4a5a78', bridge: ['#7a92b4', '#fff0c8', '#96aec8'], lamps: false,
    near: { body: '#c88a6a', body2: '#6a8aa0', shade: '#a86c58', rim: '#ffe8b8', win: '#5a7a96', win2: '#fff6d8', off: '#7a6070' }, foot: '#7a5a60', palm: ['#7a5a44', '#3a8a5a', '#8ad070'], tin: ['#b05a44', '#d07a58'], wire: '#5a4a5a', haze: '#ffe8c0', cloud: ['#fffaf0', '#ffe4cc', '#d8b8b8'] },
  day: { sunUp: 74, sunR: 14, sky: ['#1f7ad8', '#4aa8ee', '#86d0f8', '#b8e8f6', '#e4f6ee', '#fff6dc'], halo: '#fffbe0', sun: ['#fff0a0', '#fffbd8', '#ffffff'], water: ['#c8f0ee', '#4ab4c8', '#1f6a94'], shine: '#f4ffff', ripple: ['#ffffff', '#2a8aac'], glint: '#ffffff',
    far: ['#90bcd4', '#e4f4f4', '#ffffff'], boat: '#2a5a78', bridge: ['#6a9ab8', '#eafaf4', '#84b4c8'], lamps: false,
    near: { body: '#e8b07a', body2: '#4a86a8', shade: '#c88a5c', rim: '#fff4cc', win: '#4a86a8', win2: '#d0f0ff', off: '#a87a60' }, foot: '#3a8ca4', palm: ['#8a6440', '#2f9454', '#9ae070'], tin: ['#c0583c', '#e07a50'], wire: '#6a5a58', haze: '#e8f8f0', cloud: ['#ffffff', '#f0faff', '#b8dcf0'] },
  sunset: { sunUp: 24, sunR: 28, sky: ['#22124a', '#4d1f66', '#96306f', '#e0534f', '#ff944a', '#ffd587'], halo: '#ffc36a', sun: ['#ffb255', '#ffd98a', '#ffedb8'], water: ['#f08a5a', '#a8456a', '#3a1a50'], shine: '#ffe2a0', ripple: ['#ffb27a', '#5a2060'], glint: '#fff2c0',
    far: ['#a63f63', '#ff9560', '#ffd08a'], boat: '#3a1638', bridge: ['#5e2458', '#ff9a5e', '#7a2f60'], lamps: true,
    near: { body: '#3a1a48', body2: '#4a2152', shade: '#260f36', rim: '#e8703f', win: '#ffc768', win2: '#fff0b0', off: '#2b1240' }, foot: '#1f0c30', palm: ['#2a1036', '#33163c', '#c8553f'], tin: ['#8a3a4a', '#b04c48'], wire: '#1f0c30', haze: '#e0605a', cloud: ['#ffd0a0', '#f07a6a', '#a03c70'] },
  night: { sunUp: 66, sunR: 15, sky: ['#060824', '#0e1240', '#1e1c5c', '#38286e', '#5e3478', '#94486e'], halo: '#c8c0ff', sun: ['#d8d0f0', '#f8f4ff', '#f8f4ff'], water: ['#5a3470', '#2a2058', '#0c0a2a'], shine: '#e0d8ff', ripple: ['#8a80d0', '#1a1444'], glint: '#ffffff',
    far: ['#2c2258', '#6a4a90', '#ffd890'], boat: '#0c0a24', bridge: ['#1c1644', '#6a5aa8', '#342a64'], lamps: true,
    near: { body: '#181236', body2: '#241a48', shade: '#0e0a26', rim: '#5a4a9a', win: '#ffcf70', win2: '#fff4c0', off: '#120e2c' }, foot: '#0a0720', palm: ['#0c0a24', '#120e30', '#4a3c88'], tin: ['#2a2050', '#3a2c66'], wire: '#080618', haze: '#4a3078', cloud: ['#3e3678', '#2c2660', '#1c1848'] },
};

// ---------- the worlds ----------
const WORLDS = {
  // 2021: a lagoon city at sundown. Low sun on the water, the long bridge, low rooftops with tanks and dishes.
  btc(W, H, G, live, tod = 'sunset') {
    const T = LAGOON[tod], hy = G - 36, [sky, g] = mk(W, H), sx = Math.round(W * 0.64), sy = hy - T.sunUp, night = tod === 'night';
    ditherSky(g, W, H, T.sky, hy);
    if (night) stars(g, W, hy, 130, '#c8c0ff');
    halo(g, sx, sy, night ? 70 : 120, T.halo, 0.6);
    if (night) { disc(g, sx, sy, 15, '#d8d0f0'); disc(g, sx - 1, sy - 1, 14, '#f8f4ff'); for (const [x, y, r] of [[-5, -3, 3], [4, 4, 3], [5, -6, 2]]) disc(g, sx + x, sy + y, r, '#d8d0ee'); }
    else { const r = T.sunR; disc(g, sx, sy, r, T.sun[0]); disc(g, sx, sy - 1, r - 2, T.sun[1]); disc(g, sx - 2, sy - r * 0.18, r * 0.68, T.sun[2]); if (tod === 'sunset') for (let k = 0; k < 6; k++) { g.fillStyle = k < 2 ? '#f9894f' : '#ff9f55'; g.fillRect(sx - 28, sy + 4 + k * 4, 57, 1 + (k >> 1)); } }
    const q = g.createLinearGradient(0, hy, 0, H); q.addColorStop(0, T.water[0]); q.addColorStop(0.25, T.water[1]); q.addColorStop(1, T.water[2]); g.fillStyle = q; g.fillRect(0, hy, W, H - hy);
    g.fillStyle = T.shine; g.fillRect(0, hy, W, 1);
    for (let y = hy + 1; y < H; y += 2) { const d = (y - hy) / 46, w = (night ? 13 : 26) * (1 - d * 0.4) * (0.35 + hash(y, 2) * 0.8); if (d < 1.2) { g.globalAlpha = Math.max(0.1, 0.95 - d * 0.7); g.fillStyle = T.shine; g.fillRect(sx - w + (hash(y, 5) - 0.5) * 12 | 0, y, w * 2 | 0, 1); } }
    for (let i = 0; i < 90; i++) { g.globalAlpha = 0.15 + hash(i, 3) * 0.3; g.fillStyle = hash(i, 8) > 0.5 ? T.ripple[0] : T.ripple[1]; g.fillRect((hash(i, 1) * W) | 0, hy + 2 + ((hash(i, 2) * (H - hy)) | 0), 3 + ((hash(i, 4) * 9) | 0), 1); }
    g.globalAlpha = 1;
    const far = layer(H, 0.05, 0.05, (P) => {
      let x = 0, i = 0; const [fc, fr, fw] = T.far, bc = T.boat;
      while (x < LW) { const w = 7 + hash(i, 21) * 15, cl = Math.max(0, Math.sin(x / 74) + 0.35), h = 4 + hash(i, 22) * 12 + cl * 26 * hash(i, 23); P.R(x, hy - h, w, h + 1, fc); P.R(x, hy - h, 1, h, fr); P.R(x, hy - h, w, 1, fr); if (hash(i, 24) > 0.7) P.R(x + w / 2, hy - h - 6, 1, 6, fc); for (let k = 0; k < h / 5; k++) if (hash(i, k + 30) > (night ? 0.2 : 0.5)) P.R(x + 2 + hash(k, i) * (w - 4), hy - h + 3 + k * 4, 1, 1, fw); x += w + (hash(i, 25) > 0.75 ? 14 : 0); i++; }
      for (const [cx, cy] of [[70, 10], [310, 15], [520, 8]]) { P.R(cx, hy + cy, 17, 2, bc); P.R(cx - 2, hy + cy - 1, 3, 1, bc); P.R(cx + 16, hy + cy - 1, 3, 1, bc); P.R(cx + 6, hy + cy - 6, 2, 6, bc); P.D(cx + 7, hy + cy - 7, 1, bc); P.line(cx + 9, hy + cy - 9, cx + 13, hy + cy + 3, bc); P.R(cx, hy + cy + 2, 17, 1, fr); }
    });
    const dy = G - 24;
    const bridge = layer(H, 0.14, 0.09, (P) => {
      const [c, l, m] = T.bridge;
      P.R(0, dy, LW, 4, c); P.R(0, dy, LW, 1, l); P.R(0, dy - 3, LW, 1, m); for (let x = 0; x < LW; x += 5) P.R(x, dy - 3, 1, 3, m);
      for (let x = 0; x < LW; x += 40) { P.R(x + 8, dy + 4, 5, H, c); P.R(x + 8, dy + 4, 1, H, m); P.R(x + 4, dy + 4, 13, 2, c); }
      for (let x = 0; x < LW; x += 80) { P.R(x + 30, dy - 17, 1, 17, c); P.R(x + 26, dy - 18, 9, 1, c); if (T.lamps) { P.R(x + 25, dy - 17, 3, 1, '#fff0b8'); P.R(x + 33, dy - 17, 3, 1, '#fff0b8'); P.glow(x + 30, dy - 15, night ? 18 : 12, '#ffc060', night ? 0.6 : 0.4); } }
    });
    const c = T.near;
    const near = layer(H, 0.33, 0.2, (P) => {
      P.R(0, G - 5, LW, H, T.foot);
      const tops = [22, 36, 18, 48, 0, 27, 0, 16, 40, 24, 0, 30, 52, 0, 20, 34, 0, 26]; let x = 4;
      tops.forEach((h, i) => {
        const w = 24 + ((hash(i, 61) * 18) | 0);
        if (!h) { palm(P, x + 10, G, 38 + (i % 3) * 5, ...T.palm); x += 34; return; }
        const y = G - h; block(P, H, x, w, y, c, { seed: i, gx: 6, gy: 8, ww: 3, wh: 4 });
        if (i % 4 === 0) { for (let k = -2; k < w + 2; k += 2) P.R(x + k, y - 3, 1, 3, k & 2 ? T.tin[0] : T.tin[1]); P.R(x - 2, y - 4, w + 4, 1, c.rim); }      // corrugated roof
        else { P.R(x, y - 3, w, 1, c.shade); for (let k = 0; k < w; k += 3) P.R(x + k, y - 3, 1, 3, c.shade); }                                                    // roof rail
        if (i % 3 === 1) tank(P, x + 3, y, c); if (i % 3 === 0) dish(P, x + w - 6, y - (i % 4 ? 0 : 3), c); if (i % 5 === 2) aerial(P, x + w / 2 | 0, y, 16, c);
        if (i % 4 === 3) { P.R(x + 2, y + 10, w - 8, 9, OUTLINE); P.R(x + 3, y + 11, w - 10, 7, pick(['#ff8a2a', '#1f9a6a', '#e8453f'], hash(i, 5))); P.R(x + 6, y + 13, w - 18, 1, '#fff0c8'); P.R(x + 6, y + 15, w - 22, 1, '#fff0c8'); if (night) P.glow(x + w / 2, y + 14, 22, '#ffb060', 0.35); }
        x += w + 2 + (hash(i, 62) * 6 | 0);
      });
      for (let k = 0; k < 5; k++) P.line(k * 128, G - 54, k * 128 + 128, G - 54, T.wire, 11);
      P.haze(T.haze, G - 60, G + 30, 0.16);
    });
    live.push((g, W, t, ox) => { for (let i = 0; i < 4; i++) { const x = ((((i * 173 + t * (i & 1 ? 15 : 21)) % LW) - ox[1]) % LW + LW) % LW; if (x > W) continue; const y = dy - 6 + ox.y[1]; g.fillStyle = '#ffc31f'; g.fillRect(x | 0, y, 13, 5); g.fillStyle = '#2a1036'; g.fillRect((x | 0) + 1, y + 1, 10, 2); g.fillRect((x | 0) + 2, y + 5, 2, 1); g.fillRect((x | 0) + 9, y + 5, 2, 1); g.fillStyle = '#fff6c8'; g.fillRect((x | 0) + 12, y + 3, 2, 1); } });
    live.push((g, W, t) => { g.fillStyle = T.glint; for (let i = 0; i < 12; i++) { const k = (t * 0.7 + hash(i, 6)) % 1; g.globalAlpha = Math.sin(k * 3.14) * 0.8; g.fillRect((sx - 34 + hash(i, 7) * 68) | 0, hy + 2 + ((hash(i, 8) * 26) | 0), 3, 1); } g.globalAlpha = 1; });
    return [sky, [cloudLayer(H, 0.03, 6, 16, hy - 42, 44, 88, T.cloud, 3), far, bridge, near]];
  },
  // 2023: gallery night. Moon and aurora over snowcapped hills, glass towers, rooftop frames lit like paintings, paper lanterns.
  tezos(W, H, G, live) {
    const [sky, g] = mk(W, H), mx = Math.round(W * 0.74), my = Math.round(G * 0.3);
    ditherSky(g, W, H, ['#06123a', '#0c2c6c', '#1f58ae', '#4f9fe0', '#aee4f2'], G);
    stars(g, W, G * 0.75, 110, '#a8d8ff');
    ['#38f0b8', '#48b8ff', '#9a78ff'].forEach((col, k) => { for (let x = 0; x < W; x++) { const y = G * (0.2 + k * 0.1) + Math.sin(x / 41 + k * 2) * 11 + Math.sin(x / 15 + k) * 3, h = 24 + Math.sin(x / 19 + k * 2) * 9; g.fillStyle = col; for (let s = 0; s < 4; s++) { g.globalAlpha = 0.05 + s * 0.045; g.fillRect(x, (y + s * h * 0.2) | 0, 1, (h * (1 - s * 0.2)) | 0); } } });
    g.globalAlpha = 1; halo(g, mx, my, 74, '#d8f0ff', 0.55); disc(g, mx, my, 16, '#cfe6fa'); disc(g, mx - 1, my - 1, 15, '#f6fcff'); for (const [x, y, r] of [[-6, -4, 3], [5, 3, 4], [-2, 8, 2], [6, -8, 2]]) disc(g, mx + x, my + y, r, '#d4e6f6');
    const hills = layer(H, 0.05, 0.05, (P) => { ridge(P, H, G - 42, 20, 1, '#3a78bc', '#d8f6ff'); ridge(P, H, G - 24, 13, 4, '#2a5f9f', '#7cc4ee'); P.haze('#aee4f2', G - 60, G + 10, 0.55); });
    const towers = layer(H, 0.13, 0.1, (P) => {
      const c = { body: '#1d4a8c', shade: '#163b74', rim: '#6cc0f2', win: '#a6e8ff', win2: '#fff2b8', off: '#1a4280' }; let x = 0, i = 0;
      while (x < LW - 14) { const w = 16 + ((hash(i, 11) * 20) | 0), h = 28 + ((hash(i, 12) * 62) | 0), y = G - h; block(P, H, x, w, y, c, { seed: i + 40, gx: 4, gy: 5, ww: 2, wh: 2 });
        const r = i % 4; if (r === 0) for (let k = 0; k < w / 2; k++) P.R(x + k, y - k * 0.8, w - k * 2, 1, k ? c.body : c.rim); else if (r === 1) { P.R(x + 3, y - 6, w - 6, 6, c.body); P.R(x + 3, y - 6, w - 6, 1, c.rim); P.R(x + w / 2, y - 18, 1, 12, c.rim); } else if (r === 2) { P.D(x + w / 2, y, w / 2 - 1, c.body); P.R(x, y + 1, w, w / 2, c.body); }
        x += w + 3 + (hash(i, 13) > 0.7 ? 12 : 0); i++; }
      P.haze('#7cc4ee', G - 60, G + 26, 0.5);
    });
    const near = layer(H, 0.33, 0.2, (P) => {
      const c = { body: '#0d2450', body2: '#143064', shade: '#081a3e', rim: '#4a96d8', win: '#ffdb8a', win2: '#fff6d0', off: '#0a1e46' };
      P.R(0, G - 5, LW, H, '#07163a'); let x = 2;
      for (let i = 0; i < 15; i++) {
        const w = 30 + ((hash(i, 71) * 14) | 0), h = [28, 44, 22, 52, 34][i % 5], y = G - h; block(P, H, x, w, y, c, { seed: i + 9, gx: 7, gy: 9, ww: 4, wh: 5 });
        if (i % 2 === 0) {                                                       // a painting on the roof, lit from below
          const fw = w - 8, fy = y - 21, a = [['#ff7a5a', '#ffd34a', '#7a2a6a'], ['#38d0b0', '#f2f6ff', '#1d5a9a'], ['#b06aff', '#ffb0d8', '#3a1a6a'], ['#ffd34a', '#2c7be5', '#0c2140']][(i >> 1) % 4];
          P.R(x + 6, y - 4, 1, 4, c.rim); P.R(x + w - 7, y - 4, 1, 4, c.rim); P.R(x + 4, fy, fw, 18, '#e0b25a'); P.R(x + 5, fy + 1, fw - 2, 16, a[2]);
          if (i % 4 === 0) { P.D(x + 4 + fw / 2, fy + 9, 5, a[0]); P.R(x + 6, fy + 12, fw - 4, 4, a[1]); } else { for (let k = 0; k < fw - 4; k++) P.R(x + 6 + k, fy + 9 + Math.sin(k / 3) * 3, 1, 7 - Math.sin(k / 3) * 3, k % 5 < 2 ? a[0] : a[1]); P.D(x + 10, fy + 5, 2, a[1]); }
          P.glow(x + w / 2, fy + 9, 26, '#ffd890', 0.28);
        } else if (i % 4 === 1) tank(P, x + 5, y, c); else dish(P, x + 9, y, c);
        x += w + 5;
      }
      for (let k = 0; k < 8; k++) { P.line(k * 80, G - 56, k * 80 + 80, G - 56, '#0a1e46', 10); for (let j = 1; j < 8; j++) { const t = j / 8, bx = k * 80 + t * 80, by = G - 55 + Math.sin(t * Math.PI) * 10; P.R(bx, by, 2, 2, j % 2 ? '#ffe49a' : '#8ff0ff'); } }
    });
    live.push((g, W, t, ox) => { for (let i = 0; i < 9; i++) { const y = G - 10 - ((t * (4 + hash(i, 3) * 4) + hash(i, 4) * 160) % (G + 6)), x = (((hash(i, 5) * LW + Math.sin(t * 0.5 + i) * 6 - ox[1]) % LW) + LW) % LW; if (x > W) continue; const s = i % 3 ? 0 : 1; g.fillStyle = '#ff9a3a'; g.fillRect(x | 0, y | 0, 4 + s, 5 + s); g.fillStyle = '#ffe9a0'; g.fillRect((x | 0) + 1, (y | 0) + 2, 2 + s, 2 + s); g.fillStyle = '#b84a1a'; g.fillRect((x | 0) + 1, (y | 0) + 5 + s, 2 + s, 1); } });
    return [sky, [hills, towers, near]];
  },
  // Feb 2024: the setup. A tight neon alley, wires everywhere, everybody's talking.
  setup(W, H, G, live) {
    const [sky, g] = mk(W, H), mx = Math.round(W * 0.7), my = Math.round(G * 0.26);
    ditherSky(g, W, H, ['#0c0628', '#26104e', '#561a78', '#a62c8c', '#ff5f92'], G);
    stars(g, W, G * 0.6, 60, '#ffb0f0'); halo(g, mx, my, 60, '#ff9adf', 0.5);
    const [mc, m] = mk(40, 40); disc(m, 20, 20, 14, '#ffd8f2'); m.globalCompositeOperation = 'destination-out'; disc(m, 26, 16, 13, '#000'); g.drawImage(mc, mx - 20, my - 20);
    const far = layer(H, 0.06, 0.06, (P) => { let x = 0, i = 0; while (x < LW) { const w = 12 + hash(i, 31) * 16, h = 40 + hash(i, 32) * 62; P.R(x, G - h, w, H, i % 2 ? '#6a2184' : '#5a1c78'); P.R(x, G - h, 1, H, '#c04aa8'); for (let k = 0; k < h / 5; k++) for (let j = 2; j < w - 2; j += 3) if (hash(i * 9 + j, k) > 0.72) P.R(x + j, G - h + 4 + k * 5, 1, 2, '#ff9ad0'); x += w; i++; } P.haze('#ff5f92', G - 70, G, 0.6); });
    const mid = layer(H, 0.16, 0.11, (P) => {
      const c = { body: '#3a155e', shade: '#2b0f4c', rim: '#a044c8', win: '#ff8ac8', win2: '#ffe0a0', off: '#30114f' }; let x = 0, i = 0;
      while (x < LW - 20) { const w = 24 + ((hash(i, 41) * 16) | 0), h = 36 + ((hash(i, 42) * 58) | 0), y = G - h; block(P, H, x, w, y, c, { seed: i + 70, gx: 5, gy: 7 }); if (i % 3 === 0) tank(P, x + 6, y, c); if (i % 3 === 1) aerial(P, x + 8, y, 14, c); x += w + (i % 4 === 3 ? 16 : 2); i++; }
      P.haze('#d03c98', G - 40, G + 10, 0.4);
    });
    const signs = [];
    const near = layer(H, 0.34, 0.2, (P) => {
      const c = { body: '#1c0a38', body2: '#2a1050', shade: '#12062a', rim: '#7a34b8', win: '#ff6ab8', win2: '#ffd0f0', off: '#160830' };
      P.R(0, G - 5, LW, H, '#0e0422'); let x = 0;
      for (let i = 0; i < 14; i++) {
        const w = 28 + ((hash(i, 81) * 14) | 0), h = [58, 36, 70, 30, 48][i % 5], y = G - h; block(P, H, x, w, y, c, { seed: i + 21, gx: 7, gy: 9, ww: 3, wh: 4 });
        const col = ['#ff4fa0', '#40e8ff', '#ffc23a', '#b86aff'][i % 4];
        if (i % 5 === 0 || i % 5 === 2) {                                         // tall sign bolted to the wall
          const sx = x + w - 8, sy = y + 8, sh = Math.min(36, h - 16); P.R(sx, sy, 10, sh, '#0a0318'); P.R(sx, sy, 10, 1, col); P.R(sx, sy + sh - 1, 10, 1, col); P.R(sx, sy, 1, sh, col); P.R(sx + 9, sy, 1, sh, col);
          for (let k = 0; k < (sh - 6) / 7; k++) { const yy = sy + 4 + k * 7; P.R(sx + 3, yy, 4, 1, col); P.R(sx + 3 + (k % 2) * 3, yy + 1, 1, 3, col); P.R(sx + 3, yy + 4, 4, 1, col); }
          P.glow(sx + 5, sy + sh / 2, 26, col, 0.4); signs.push([sx + 1, sy + 1, 8, sh - 2, col]);
        } else if (i % 5 === 1) {                                                 // a glowing speech bubble: the whole street is talking
          const bx = x + 5, by = y - 17; P.R(bx + 4, by + 12, 1, 5, c.rim); P.R(bx, by, 20, 12, col); P.R(bx + 1, by + 1, 18, 10, '#12062a'); P.R(bx + 4, by + 12, 4, 2, col); for (let k = 0; k < 3; k++) P.R(bx + 4 + k * 5, by + 5, 2, 2, col); P.glow(bx + 10, by + 6, 24, col, 0.4);
        } else if (i % 5 === 3) dish(P, x + 10, y, c);
        for (let k = 0; k < 2; k++) if (hash(i, 90 + k) > 0.4) { P.R(x + 3 + k * 11, y + 15, 7, 5, '#2e1452'); P.R(x + 3 + k * 11, y + 15, 7, 1, c.rim); }
        x += w + (i % 3 === 2 ? 12 : 4);
      }
      for (let k = 0; k < 10; k++) P.line(k * 64, G - 40 - hash(k, 4) * 36, k * 64 + 64, G - 40 - hash((k + 1) % 10, 4) * 36, '#0a0318', 8 + (k % 3) * 3);
      P.haze('#c03c98', G - 26, G + 24, 0.3);
    });
    live.front.push((g, W, t, ox) => { signs.forEach(([x, y, w, h, col], i) => { if ((t * (3 + i % 3) + i * 1.7) % 7 > 0.45) return; const X = (((x - ox[2]) % LW) + LW) % LW; if (X > W) return; g.globalAlpha = 0.7; g.fillStyle = '#0a0318'; g.fillRect(X | 0, y + ox.y[2], w, h); g.globalAlpha = 1; }); });
    return [sky, [cloudLayer(H, 0.03, 5, 22, G * 0.55, 60, 110, ['#8a2f96', '#6a2488', '#441a6c'], 13), far, mid, near]];
  },
  // 2024: Thin AIR. A wide bright day, painted houses on green hills, striped balloons that go up a little too easily.
  air(W, H, G, live) {
    const [sky, g] = mk(W, H), sx = Math.round(W * 0.78), sy = Math.round(G * 0.26);
    ditherSky(g, W, H, ['#2a86e0', '#55b2f2', '#92d8fa', '#d4f2f6', '#fff3cc'], G);
    halo(g, sx, sy, 90, '#fff6c8', 0.9); disc(g, sx, sy, 14, '#fff2b0'); disc(g, sx - 1, sy - 1, 12, '#fffce8');
    const far = layer(H, 0.05, 0.05, (P) => { ridge(P, H, G - 40, 17, 2, '#8fc4dc', '#c8ecf0'); ridge(P, H, G - 26, 11, 5, '#7dbcc0', '#b8ead0'); P.haze('#f2f6dc', G - 60, G, 0.5); });
    const house = (P, x, y, w, h, wall, roof) => { P.R(x, y - h, w, h + 6, wall); P.R(x + w - 3, y - h, 3, h + 6, dark(wall, 0.18)); for (let k = 0; k < 5; k++) P.R(x - 2 + k, y - h - k - 1, w + 4 - k * 2, 1, k === 4 ? light(roof, 0.35) : roof); P.R(x + 2, y - h + 3, 3, 3, '#4a7a9a'); if (w > 13) P.R(x + 8, y - h + 3, 3, 3, '#4a7a9a'); P.R(x + 5, y - 4, 3, 5, dark(wall, 0.45)); };
    const town = layer(H, 0.13, 0.1, (P) => {
      const top = (x) => Math.round(G - 14 - wave(x, 3, 10));
      for (let i = 0; i < 26; i++) { const x = i * 24.6 + hash(i, 5) * 9, y = top(x + 6) + 3; if (i % 5 === 4) { acacia(P, x + 5, y, 17, 24, '#6a5a48', '#5a8a58', '#a8b86a'); continue; } house(P, x, y, 12 + (hash(i, 6) * 7 | 0), 9 + (hash(i, 7) * 11 | 0), pick(['#ffe2b0', '#f7a08a', '#a8dcd8', '#fff4e0', '#f6c65a'], hash(i, 8)), pick(['#c8543f', '#8a5a48', '#3f8a94'], hash(i, 9))); }
      for (let x = 0; x < LW; x++) { const y = top(x); P.R(x, y, 1, H, '#9aa86a'); P.R(x, y, 1, 2, '#d0c884'); if (hash(x, 3) > 0.9) P.R(x, y + 4 + hash(x, 4) * 14, 3, 1, '#8a9a5e'); }
      P.haze('#d8f4d8', G - 50, G + 20, 0.28);
    });
    const near = layer(H, 0.33, 0.2, (P) => {
      const top = (x) => Math.round(G - 3 - wave(x, 6, 7));
      for (let i = 0; i < 11; i++) { const x = i * 58 + hash(i, 15) * 26, y = top(x) + 4; if (i % 3 === 1) { palm(P, x, y, 32 + (i % 4) * 4, '#8a6a4a', '#2f8a58', '#7ad07a'); continue; } acacia(P, x, y, 30 + hash(i, 16) * 10, 46 + hash(i, 17) * 16, '#4a3a34', '#3a6248', '#9aa85a'); }
      for (let x = 0; x < LW; x++) { const y = top(x); P.R(x, y, 1, H, '#5a7450'); P.R(x, y, 1, 1, '#c0b870'); if (x % 3) P.R(x, y + 1, 1, 1, '#7a8e58'); if (hash(x, 23) > 0.93) P.R(x, y + 3 + hash(x, 24) * 18, 2, 1, pick(['#ffffff', '#ffd84a', '#ff9ac4'], hash(x, 25))); }
    });
    const bal = [['#ff6a5a', '#fff2dc'], ['#ffc23a', '#ff7a3a'], ['#3aa8e0', '#ffffff']].map(([a, b]) => { const [c, q] = mk(25, 36); for (let y = 0; y < 25; y++) { const w = y < 14 ? Math.sqrt(144 - (y - 12) * (y - 12)) : 12 - (y - 13) * 0.72; for (let x = -Math.round(w); x <= w; x++) { const s = Math.floor((x / Math.max(1, w)) * 3.4 + 20) & 1; q.fillStyle = x > w * 0.45 ? dark(s ? a : b, 0.18) : x < -w * 0.4 && y < 12 ? light(s ? a : b, 0.3) : s ? a : b; q.fillRect(12 + x, y, 1, 1); } } q.fillStyle = '#7a5a40'; q.fillRect(9, 25, 1, 5); q.fillRect(15, 25, 1, 5); q.fillStyle = '#a8743f'; q.fillRect(9, 30, 7, 5); q.fillStyle = '#d8a060'; q.fillRect(9, 30, 7, 1); return c; });
    live.push((g, W, t, ox) => { for (let i = 0; i < 4; i++) { const x = (((i * 167 + 60 + t * 2.4 - ox[1] * 1.3) % LW) + LW) % LW - 24; if (x > W) continue; g.drawImage(bal[i % 3], x | 0, (14 + (i * 37) % 44 + Math.sin(t * 0.6 + i * 2) * 4) | 0); } });
    return [sky, [cloudLayer(H, 0.03, 5, 26, G * 0.66, 70, 130, ['#ffffff', '#eef8ff', '#b8daf0'], 23), far, town, near]];
  },
  // 2025: platforms in the sky, joined by long cable bridges. Every crossing has a toll.
  chains(W, H, G, live) {
    const [sky, g] = mk(W, H), px = Math.round(W * 0.7), py = Math.round(G * 0.34);
    ditherSky(g, W, H, ['#070b2c', '#101d5c', '#24409c', '#4a7ade', '#9ccaff'], G);
    for (let i = 0; i < 9; i++) halo(g, W * (0.08 + i * 0.09), G * (0.42 - i * 0.035) + hash(i, 2) * 16, 34 + hash(i, 3) * 22, i % 2 ? '#7a5cff' : '#3a8cff', 0.3);
    stars(g, W, G * 0.85, 130, '#b8d0ff');
    halo(g, px, py, 70, '#8ab8ff', 0.5); disc(g, px, py, 22, '#3f66c8'); disc(g, px - 2, py - 2, 20, '#6a96ec'); disc(g, px - 5, py - 5, 14, '#94bcff'); g.fillStyle = '#5580da'; for (const [y, w] of [[-4, 24], [2, 34], [7, 20]]) g.fillRect(px - w / 2 | 0, py + y, w, 2);
    for (let a = 0; a < 200; a++) { const u = (a / 200) * Math.PI * 2, x = px + Math.cos(u) * 38, y = py + 2 + Math.sin(u) * 8 - Math.cos(u) * 9; if (Math.sin(u) < 0 && Math.abs(x - px) < 21) continue; g.fillStyle = a % 5 ? '#c8deff' : '#7aa0f0'; g.fillRect(x | 0, y | 0, 2, 1); }
    const isles = layer(H, 0.09, 0.07, (P) => {
      for (let i = 0; i < 7; i++) {
        const x = i * 92 + hash(i, 1) * 20, w = 46 + hash(i, 2) * 24, y = G - 34 - hash(i, 3) * 34, b = '#2c50a8';
        for (let k = 0; k < 14; k++) P.R(x + k * k * 0.16 + k * 0.6, y + k, w - (k * k * 0.32 + k * 1.2), 1, k < 2 ? '#8ab8ff' : k < 5 ? '#3f68c4' : b);
        for (let k = 0; k < 5; k++) { const tw = 5 + hash(i, k + 5) * 5, th = 7 + hash(i, k + 11) * 22; P.R(x + 3 + k * (w - 10) / 5, y - th, tw, th, '#3a60ba'); P.R(x + 3 + k * (w - 10) / 5, y - th, 1, th, '#8ab8ff'); for (let q = 0; q < th / 4 - 1; q++) if (hash(i + q, k) > 0.4) P.R(x + 5 + k * (w - 10) / 5, y - th + 2 + q * 4, 2, 1, '#e8f4ff'); }
        P.glow(x + w / 2, y + 12, 26, '#6aa8ff', 0.22);
      }
      P.haze('#7aaaf4', G - 80, G + 20, 0.34);
    });
    const span = 160, dk = G - 20;
    const bridge = layer(H, 0.18, 0.12, (P) => {
      const c = '#1c3478', l = '#6a9cff';
      for (let k = 0; k < LW / span; k++) { const x = k * span; P.R(x, G - 84, 7, H, c); P.R(x, G - 84, 1, H, l); P.R(x + 12, G - 84, 5, H, '#162a66'); for (const y of [80, 58, 36]) P.R(x, G - y, 17, 3, c); P.R(x + 6, G - 88, 3, 4, '#ff5a6a'); P.glow(x + 7, G - 86, 12, '#ff4a5a', 0.45);
        P.line(x + 8, G - 82, x + 8 + span, G - 82, l, 54); for (let j = 1; j < 16; j++) { const t = j / 16, y = G - 82 + Math.sin(t * Math.PI) * 54; P.R(x + 8 + t * span, y, 1, dk - y, '#3a5cb0'); } }
      P.R(0, dk, LW, 5, c); P.R(0, dk, LW, 1, l); for (let x = 0; x < LW; x += 10) P.R(x, dk + 5, 1, 3, c); P.haze('#5a8cec', G - 20, G + 30, 0.35);
    });
    const near = layer(H, 0.34, 0.2, (P) => {
      const c = { body: '#0f1c48', body2: '#182a60', shade: '#0a1438', rim: '#4a78e0', win: '#8ad0ff', win2: '#ffd66a', off: '#0c1840' };
      P.R(0, G - 5, LW, H, '#080f2e'); let x = 6;
      for (let i = 0; i < 12; i++) {
        const w = 28 + ((hash(i, 52) * 18) | 0), h = [32, 50, 24, 42][i % 4], y = G - h; block(P, H, x, w, y, c, { seed: i + 33, gx: 6, gy: 8, ww: 4, wh: 2 });
        if (i % 4 === 1) { P.R(x + 4, y - 14, w - 8, 12, OUTLINE); P.R(x + 5, y - 13, w - 10, 10, '#14306a'); for (let k = 0; k < (w - 14) / 3; k++) { const v = 2 + hash(i, k + 60) * 6; P.R(x + 7 + k * 3, y - 4 - v, 2, v, hash(k, i) > 0.4 ? '#4ae8a0' : '#ff5a6a'); } P.glow(x + w / 2, y - 8, 22, '#5aa0ff', 0.35); }
        else if (i % 4 === 2) { P.R(x + w / 2, y - 26, 2, 26, c.rim); P.line(x + 4, y, x + w / 2, y - 24, c.shade); P.line(x + w / 2, y - 24, x + w - 4, y, c.shade); P.R(x + w / 2, y - 27, 2, 1, '#ff5a6a'); } else dish(P, x + 8, y, c);
        x += w + 10 + (i % 3) * 7;
      }
    });
    live.push((g, W, t, ox) => { for (let i = 0; i < 10; i++) { const u = (t * (14 + (i % 3) * 8) + i * 67) % LW, x = (((u - ox[1]) % LW) + LW) % LW; if (x > W) continue; g.fillStyle = i % 3 ? '#d8ecff' : '#ffd66a'; g.fillRect(x | 0, dk - 2 + ox.y[1], 4, 2); } });
    return [sky, [isles, bridge, near]];
  },
  // 2026: the archive. A canyon of machines that remembers everything, light falling through the stacks.
  cyber(W, H, G, live) {
    const [sky, g] = mk(W, H), cx = Math.round(W * 0.6);
    ditherSky(g, W, H, ['#03130f', '#06302a', '#0d5a48', '#23986e', '#96f0b4'], G);
    halo(g, cx, G - 8, 130, '#a8ffc4', 0.55);
    g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 7; k++) { const a = -0.62 + k * 0.2; g.fillStyle = '#5affa8'; g.globalAlpha = 0.045 + (k % 2) * 0.03; g.beginPath(); g.moveTo(cx, G); g.lineTo(cx + Math.sin(a) * 300 - 14, G - 260); g.lineTo(cx + Math.sin(a) * 300 + 18, G - 260); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 34; i++) { const x = (hash(i, 40) * W) | 0, n = 5 + ((hash(i, 41) * 12) | 0), y0 = (hash(i, 42) * G * 0.8) | 0; for (let k = 0; k < n; k++) if (hash(i * 7, k) > 0.25) { g.globalAlpha = (1 - k / n) * 0.42; g.fillStyle = k ? '#4affa0' : '#eafff0'; g.fillRect(x, y0 - k * 4, 2, 3); } } g.globalAlpha = 1;
    const stack = (P, x, w, h, c, seed, d) => {
      const y = G - h; P.R(x, y, w, H, c.body); P.R(x, y, 1, H, c.rim); P.R(x, y, w, 1, c.rim); P.R(x + w - 3, y, 3, H, c.shade);
      for (let q = y + 4, r = 0; q < H - 3; q += d, r++) { P.R(x + 3, q, w - 8, d - 2, c.shade); P.R(x + 3, q + d - 3, w - 8, 1, c.shelf); for (let k = x + 4; k < x + w - 7; k += 3) { const v = hash(k + seed, r); if (v > 0.35) P.R(k, q + (v > 0.8 ? 1 : 0), 2, d - 3 - (v > 0.8 ? 1 : 0), v > 0.93 ? c.hot : v > 0.62 ? c.lit : c.dim); } }
    };
    const far = layer(H, 0.06, 0.06, (P) => { let x = 0, i = 0; while (x < LW - 8) { const w = 18 + ((hash(i, 11) * 14) | 0); stack(P, x, w, 46 + hash(i, 12) * 54, { body: '#1c7058', shade: '#195f4c', rim: '#5ad89a', shelf: '#2a8a68', dim: '#207a5e', lit: '#4ac890', hot: '#d8ffe4' }, i, 6); x += w + 4 + (i % 4 === 3 ? 22 : 0); i++; } P.haze('#6fe0a0', G - 80, G + 6, 0.55); });
    const mid = layer(H, 0.16, 0.12, (P) => {
      const c = { body: '#0d4236', shade: '#0a362c', rim: '#2fae78', shelf: '#17604a', dim: '#125040', lit: '#2f9e70', hot: '#c8ffd8' }; let x = 0, i = 0;
      while (x < LW - 14) { const w = 26 + ((hash(i, 21) * 16) | 0), h = 32 + hash(i, 22) * 64; stack(P, x, w, h, c, i + 50, 8); if (i % 3 === 0) { P.R(x + w, G - h * 0.6, 24, 3, c.body); P.R(x + w, G - h * 0.6, 24, 1, c.rim); for (let k = 2; k < 24; k += 4) P.R(x + w + k, G - h * 0.6 - 4, 1, 4, c.rim); } if (i % 3 === 1) { for (let k = 0; k < h - 6; k += 3) P.R(x - 4, G - h + 4 + k, 4, 1, c.rim); P.R(x - 5, G - h + 2, 1, H, c.rim); } x += w + (i % 3 === 0 ? 24 : 7); i++; }
      P.haze('#2fae78', G - 40, G + 26, 0.32);
    });
    const leds = [];
    const near = layer(H, 0.34, 0.2, (P) => {
      const c = { body: '#04211a', shade: '#021610', rim: '#1f8a5a', shelf: '#0a3a2c', dim: '#07291f', lit: '#11543e', hot: '#4affa0' };
      P.R(0, G - 5, LW, H, '#02120d'); let x = 4;
      for (let i = 0; i < 12; i++) { const w = 30 + ((hash(i, 32) * 14) | 0), h = [44, 26, 60, 34][i % 4]; stack(P, x, w, h, c, i + 90, 10); P.R(x + w - 6, G - h + 5, 2, 2, '#4affa0'); leds.push([x + w - 6, G - h + 5], [x + w - 6, G - h + 9], [x + 5, G - h + 13]); if (i % 4 === 0) dish(P, x + 10, G - h, c); P.line(x + w / 2, G - h, x + w + 34, G - [26, 60, 34, 44][i % 4], '#021610', 14); x += w + 11 + (i % 3) * 6; }
    });
    live.front.push((g, W, t, ox) => { leds.forEach(([x, y], i) => { const X = (((x - ox[2]) % LW) + LW) % LW; if (X > W || (t * (1 + i % 4 * 0.6) + i * 0.37) % 1 > 0.5) return; g.fillStyle = i % 5 ? '#4affa0' : '#ffd66a'; g.fillRect(X | 0, y + ox.y[2], 2, 2); }); });
    return [sky, [far, mid, near]];
  },
  // 2027: unwritten. The land itself is cloth, and the threads run up into the sky.
  future(W, H, G, live) {
    const [sky, g] = mk(W, H), sx = Math.round(W * 0.56), hy = G - 26, K = ['#f2b705', '#1f8a48', '#d0202e', '#2a1420'];
    ditherSky(g, W, H, ['#1c1040', '#4c2260', '#9a3c60', '#ea7a48', '#ffc85a', '#fff0b4'], hy);
    stars(g, W, G * 0.42, 60, '#ffe0a8'); halo(g, sx, hy, 150, '#ffe49a', 0.8); disc(g, sx, hy, 30, '#ffe9a8'); disc(g, sx, hy, 26, '#fffbe6');
    K.slice(0, 3).forEach((col, k) => { for (let j = 0; j < 3; j++) for (let x = 0; x < W; x++) { g.globalAlpha = 0.75 - j * 0.16; g.fillStyle = j ? col : light(col, 0.3); g.fillRect(x, (G * (0.16 + k * 0.1) + Math.sin(x / 52 + k * 1.3) * 12 + Math.sin(x / 17 + k) * 2 + j * 2) | 0, 1, 1); } }); g.globalAlpha = 1;
    // hills woven in strips: warp stripes that follow the slope, and a weft block every few steps
    const cloth = (base, amp, k, f, fy, mix, air) => layer(H, f, fy, (P) => {
      const C = K.map((c) => hexMix(c, air, mix)), D2 = C.map((c) => dark(c, 0.28)), L2 = C.map((c) => light(c, 0.25));
      for (let x = 0; x < LW; x++) { const y0 = Math.round(base - wave(x, k, amp)), s = (x / 20) | 0; for (let d = 0; d < H - y0; d++) { const b = (d / 9) | 0, m = d % 9, u = x % 20; let i = (s + b) % 2 ? [0, 0, 1, 1, 0, 0, 2, 2, 3][m] : (Math.abs(u - 9.5) + Math.abs(m - 4) * 2 < 6 ? 0 : (s + b * 3) % 4 === 0 ? 2 : (s + b) % 4 === 2 ? 1 : 3); P.R(x, y0 + d, 1, 1, u === 0 || m === 8 ? D2[i] : d < 1 ? L2[0] : (x + d) & 1 ? C[i] : hexMix(C[i], D2[i], 0.35)); } }
    });
    const hills = [cloth(G - 32, 14, 1, 0.05, 0.05, 0.62, '#ffb868'), cloth(G - 14, 11, 4, 0.13, 0.1, 0.34, '#c85a58')];
    const near = layer(H, 0.33, 0.2, (P) => {                                      // looms, waiting
      P.R(0, G - 5, LW, H, '#1c0c22');
      for (let i = 0; i < 6; i++) { const x = i * 107 + 14, h = 48 + (i % 3) * 9, w = 46, y = G - h, c = '#2a1228', l = '#d8703f'; for (const q of [0, w - 4]) { P.R(x + q, y - 4, 4, H, c); P.R(x + q, y - 4, 1, H, l); } P.R(x - 5, y, w + 10, 4, c); P.R(x - 5, y, w + 10, 1, l); P.R(x - 2, G - 15, w + 4, 3, c); for (let k = 0; k < 12; k++) P.R(x + 6 + k * 3, y + 4, 1, h - 19, K[k % 3]); const d = 10 + (i % 3) * 7; for (let yy = 0; yy < d; yy++) for (let k = 0; k < 35; k++) P.R(x + 6 + k, y + 5 + yy, 1, 1, K[(((k / 5) | 0) + ((yy / 4) | 0) * (1 + (i % 2))) % 4]); }
      P.haze('#5a2450', G - 130, G - 40, 0.42);
    });
    live.push((g, W, t) => { for (let i = 0; i < 9; i++) { const k = i % 3, x = ((t * (26 + i * 3) + i * 83) % (W + 20)) - 10; g.fillStyle = '#fffbe6'; g.fillRect(x | 0, (G * (0.16 + k * 0.1) + Math.sin(x / 52 + k * 1.3) * 12 + Math.sin(x / 17 + k) * 2) | 0, 3, 1); } });
    return [sky, [...hills, near]];
  },
};

// { sky, layers: [{ img, f, fy }], draw(g, vw, cx, lift, t) }. `lift` = how far the camera is above the bottom of the level.
// live painters see ox[i] (layer i's scroll) and ox.y[i] (its drop), counted without the cloud layer.
const cache = new Map();                       // restarting a year, or the title's demo, never paints twice
export function makeScene(theme, vw, vh, foot = 48, tod = undefined) {
  const id = `${theme.key} ${vw} ${vh} ${foot} ${tod || ''}`, hit = cache.get(id); if (hit) return hit;
  const made = paintScene(theme, vw, vh, foot, tod);
  if (cache.size > 9) cache.delete(cache.keys().next().value);
  cache.set(id, made); return made;
}
// The other years change their hour by grading the same painting: colour laid over luminance, then light screened up from the horizon.
// col / lit are top-to-horizon gradients; sat < 1 drains colour. Every layer keeps its own outline.
const GRADE = {
  'tezos:dusk': { col: ['#4a38a0', '#c8609a', '#ffb070'], a: 0.72, lit: ['#1a1040', '#7a3050', '#d87a48'], b: 0.55 },
  'tezos:dawn': { col: ['#4a88d8', '#ffa8b8', '#ffe0a0'], a: 0.66, lit: ['#284878', '#c87a80', '#f0b880'], b: 0.72 },
  'setup:dusk': { col: ['#3a50c0', '#d86a90', '#ffb468'], a: 0.62, lit: ['#1c2860', '#7a4058', '#e08a50'], b: 0.6 },
  'setup:red': { col: ['#5a0a28', '#c01c40', '#ff5038'], a: 0.78, lit: ['#1a0008', '#3a0410', '#7a1418'], b: 0.4 },
  'air:grey': { sat: 0.8, mul: '#a8b4cc', m: 0.45 },
  'air:gold': { col: ['#5a78d8', '#f0a070', '#ffd890'], a: 0.5, lit: ['#000000', '#482010', '#704818'], b: 0.35 },
  'air:evening': { col: ['#5a50b8', '#e07a88', '#ffc080'], a: 0.6, mul: '#b89ad0', m: 0.55 },
  'chains:red': { col: ['#5a1038', '#c8303c', '#ff9058'], a: 0.76, lit: ['#180410', '#481018', '#a04028'], b: 0.45 },
  'chains:silver': { sat: 0.8, lit: ['#10141c', '#38404c', '#8a94a4'], b: 0.45 },
  'chains:live': { col: ['#2a10a0', '#b020d8', '#ff50b0'], a: 0.72, lit: ['#0c0428', '#401058', '#a02878'], b: 0.45 },
};
function grade(src, G, q) {
  const [c, g] = mk(src.width, src.height), H = src.height; g.drawImage(src, 0, 0);
  const wash = (op, stops, a) => { const r = g.createLinearGradient(0, 0, 0, G); stops.forEach((k, i) => r.addColorStop(i / (stops.length - 1), k)); g.globalCompositeOperation = op; g.globalAlpha = a; g.fillStyle = r; g.fillRect(0, 0, c.width, H); };
  if (q.sat) wash('saturation', ['#808080', '#808080'], q.sat); if (q.col) wash('color', q.col, q.a); if (q.mul) wash('multiply', [q.mul, q.mul], q.m); if (q.lit) wash('screen', q.lit, q.b);
  g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(src, 0, 0); return c;
}
function paintScene(theme, vw, vh, foot, tod) {
  const s = paintBase(theme, vw, vh, foot, tod), q = GRADE[`${theme.key}:${tod}`]; if (!q) return s;
  s.sky = grade(s.sky, vh - foot, q); for (const l of s.layers) l.img = grade(l.img, vh - foot, q); return s;
}
function paintBase(theme, vw, vh, foot, tod) {
  const live = []; live.front = [];
  const G = vh - foot, [sky, layers] = (WORLDS[theme.key] || WORLDS.btc)(vw, vh, G, live, tod);
  const cloudy = layers.length === 4 ? 1 : 0, ox = [0, 0, 0, 0]; ox.y = [0, 0, 0, 0];
  const out = {
    sky, layers,
    live,
    // `next` is the same place at another hour (same shapes, other light), `mix` how far it has come: each layer fades over its twin
    drawSky(g, next, mix) { g.drawImage(out.sky, 0, 0); if (next) { g.globalAlpha = Math.max(0, Math.min(1, mix * 2.4 - 0.7)); g.drawImage(next.sky, 0, 0); g.globalAlpha = 1; } },
    draw(g, W, cx, lift, t, next, mix) {
      layers.forEach((l, i) => {
        const drift = cloudy && i === 0 ? t * 1.6 : 0, o = (((cx * l.f + drift) % LW) + LW) % LW, y = Math.round(lift * l.fy), k = i - cloudy;
        if (k >= 0) { ox[k] = Math.round(o); ox.y[k] = y; }
        for (let x = -Math.round(o); x < W; x += LW) { g.drawImage(l.img, x, y); if (next) { g.globalAlpha = mix; g.drawImage(next.layers[i].img, x, y); g.globalAlpha = 1; } }
        if (i === layers.length - 2) for (const f of live) f(g, W, t, ox);      // moving things live just behind the nearest layer
      });
      for (const f of live.front) f(g, W, t, ox);                               // and lights that belong to the nearest layer
    },
  };
  return out;
}
// a still of a year, for the menus
export function postcard(theme, w = 220, h = 124) { const [c, g] = mk(w, h), s = paintScene(theme, w, h, 14); s.drawSky(g); s.draw(g, w, 40, 0, 5); return c; }
