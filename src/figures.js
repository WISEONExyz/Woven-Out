// People. Every character is posed on one small skeleton and baked to pixels at boot, so proportions, run cycle and
// clothes stay consistent. About 26 px tall: small head, long legs. The hitbox (10 x 15) is unchanged: heads and hats are air.
// figure(style, pose) → canvas facing right, soles on the second-last row, outline on the last.
const W = 36, H = 32, FOOT = H - 1, CX = 18;
const rad = (a) => (a * Math.PI) / 180;

// legs: [front hip, front knee, back hip, back knee]; arms: [front shoulder, front elbow, back shoulder, back elbow]; degrees from
// straight down, forward positive. A knee folds the shin back, an elbow folds the forearm forward.
const RUN = [[32, 8], [22, 24], [2, 16], [-18, 8], [-32, 22], [-14, 76], [16, 88], [35, 46]];
const runPose = (i) => { const f = RUN[i], b = RUN[(i + 4) % 8]; return { legs: [...f, ...b], arms: [-f[0] * 1.15, 72, -b[0] * 1.15, 72], lean: 13 }; };
export const POSE = {
  stand: { legs: [5, 2, -7, 2], arms: [2, 14, -8, 16], lean: 1 },
  stand2: { legs: [5, 2, -7, 2], arms: [4, 16, -6, 18], lean: 1, sink: 1 },
  runA: runPose(0), runB: runPose(2), runC: runPose(4), runD: runPose(6),
  jump: { legs: [66, 84, -16, 34], arms: [128, 26, -52, 30], lean: 7 },
  fall: { legs: [30, 40, -24, 46], arms: [112, 14, -104, -8], lean: 3 },
  dash: { legs: [-62, 6, -38, 46], arms: [-84, 4, -66, 4], lean: 46 },
  wall: { legs: [52, 88, 14, 60], arms: [132, 10, 96, 20], lean: -7 },
  pound: { legs: [78, 122, 62, 118], arms: [150, 10, -148, -8], lean: 4 },
  ride: { legs: [62, 78, 48, 70], arms: [48, 34, 60, 30], lean: 12 },                                          // astride the dragon, hands on the reins
  runA2: runPose(1), runB2: runPose(3), runC2: runPose(5), runD2: runPose(7),
};

// heads, 8 rows, facing right; the last row sits on the neck. c/C/y hat, k brim, a hair, s/S/t skin, e eye, m beard
const HEAD = {
  cap: ['...cccc...', '..cyycccc.', '..Cccccckkk', '..aSsssS..', '..aSsses..', '...Ssssst.', '...mSsmm..', '....mmm...'],
  low: ['...aaaa...', '..aaaaaaa.', '..aaaSsss.', '..aSsssss.', '..aSsses..', '...Ssssst.', '...mSsmm..', '....mmm...'],
  fro: ['..aaaaaa..', '.aaaaaaaa.', '.aaaaaaaa.', '.aaaSsssa.', '.aaSsses..', '...Ssssst.', '...mSsmm..', '....mmm...'],
  tie: ['.cc.yccc..', '.cccyycccc', '..Cccyycc.', '..CCccccC.', '..aSsses..', '...Ssssst.', '...SSsrs..', '....SSS...'],
  dreads: ['...aaaa...', '..aaaaaaa.', '.aaaaSsss.', '.aaSsssss.', '.aaSsses..', '.aaSsssst.', '.aamSsmm..', '.aa.mmm...'],
  shades: ['...cccc...', '..cyycccc.', '..Cccccckkk', '..aSsssS..', '..aeeeeee.', '...Ssssst.', '...SSsss..', '....SSS...'],
};

function px() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h); };
  // a limb: `w` px thick, lit on its front edge
  const limb = (x0, y0, x1, y1, w, col, lit) => {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), flat = Math.abs(x1 - x0) > Math.abs(y1 - y0);
    for (let i = 0; i <= n; i++) { const t = i / n, x = Math.round(x0 + (x1 - x0) * t), y = Math.round(y0 + (y1 - y0) * t); if (flat) { R(x, y - (w >> 1), 1, w, col); if (lit) R(x, y - (w >> 1), 1, 1, lit); } else { R(x - (w >> 1), y, w, 1, col); if (lit) R(x - (w >> 1) + w - 1, y, 1, 1, lit); } }
  };
  return { c, g, R, limb };
}
// outline in a deep shade of whatever it touches, never plain black: softer, and it keeps the light on the edges
export function softOutline(c, k = 0.3) {
  const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), s = im.data, o = new Uint8ClampedArray(s), w = c.width, h = c.height;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (s[i + 3]) continue;
    for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = (Y * w + X) * 4; if (!s[j + 3]) continue; o[i] = s[j] * k + 8; o[i + 1] = s[j + 1] * k + 4; o[i + 2] = s[j + 2] * k + 14; o[i + 3] = 255; break; }
  }
  im.data.set(o); g.putImageData(im, 0, 0); return c;
}

// P: palette from heroPal(). style: { head, wear: 'jacket' | 'kaftan' | 'gown' | 'suit', scarf: [colours], phone }
export function figure(P, style, name) {
  const q = POSE[name], { c, g, R, limb } = px(), TH = 5, SH = 5, UA = 4, FA = 4, TO = 7.5;
  const leg = (hip, knee) => { const a = rad(hip), b = rad(hip - knee); const kx = Math.sin(a) * TH, ky = Math.cos(a) * TH; return { kx, ky, ax: kx + Math.sin(b) * SH, ay: ky + Math.cos(b) * SH, shin: hip - knee }; };
  const lf = leg(q.legs[0], q.legs[1]), lb = leg(q.legs[2], q.legs[3]);
  const hx = CX - Math.sin(rad(q.lean)) * 3, hy = FOOT - 1.6 - Math.max(lf.ay, lb.ay), sink = q.sink || 0;      // the lower foot is always on the ground row
  const sx = hx + Math.sin(rad(q.lean)) * TO, sy = hy - Math.cos(rad(q.lean)) * TO + sink;
  const shoe = (x, y, shin, back) => {
    const m = back ? P.W : P.w, a = back ? P.k : P.q;
    if (shin < -48) { R(x - 2, y - 1, 2, 3, a); R(x - 3, y - 1, 1, 3, m); }                                      // kicked up behind: sole faces back
    else { R(x - 1, y, 4, 1, a); R(x - 1, y + 1, 5, 1, m); }
  };
  const drawLeg = (l, back) => { const col = back ? P.J : P.j, lit = back ? null : P.i; limb(hx + (back ? -1 : 0), hy, hx + l.kx, hy + l.ky, 3, col, lit); limb(hx + l.kx, hy + l.ky, hx + l.ax, hy + l.ay, 3, col, lit); shoe(hx + l.ax, hy + l.ay, l.shin, back); };
  const drawArm = (s, e, back) => {
    const a = rad(s), b = rad(s + e), x0 = sx + (back ? 1 : -1), y0 = sy + 1.5, ex = x0 + Math.sin(a) * UA, ey = y0 + Math.cos(a) * UA, X = ex + Math.sin(b) * FA, Y = ey + Math.cos(b) * FA;
    limb(x0, y0, ex, ey, 2, back ? P.H : P.h, back ? null : P.L); limb(ex, ey, X, Y, 2, back ? P.H : P.h, back ? null : P.L); R(X - 1, Y, 2, 2, back ? P.S : P.t);
    if (!back && style.phone) { R(X + 1, Y - 3, 3, 5, '#1a2434'); R(X + 1, Y - 2, 2, 3, '#9ff0ff'); }
  };
  drawArm(q.arms[2], q.arms[3], true);
  if (style.wear !== 'gown') { drawLeg(lb, true); drawLeg(lf, false); }
  else { R(hx - 2, FOOT - 1, 3, 2, P.W); R(hx + 1, FOOT - 1, 4, 2, P.w); }
  // torso, row by row from shoulders to hem
  const n = Math.round(hy - sy) + 1;
  for (let i = 0; i <= n; i++) { const t = i / n, x = Math.round(sx + (hx - sx) * t), y = Math.round(sy + i), w = i === 0 ? 5 : t > 0.6 ? 6 : 7, x0 = x - 3 - (w === 7 ? 1 : 0) + (i === 0 ? 1 : 0); R(x0, y, w, 1, P.h); R(x0, y, w > 5 ? 2 : 1, 1, P.H); R(x0 + w - 1, y, 1, 1, P.L); if (style.wear === 'jacket' && i > 0) R(x0 + w - 3, y, 1, 1, i < 3 ? P.o : P.H); if (i === n && style.wear === 'jacket') R(x0, y, w, 1, P.H); }
  if (style.wear === 'jacket') R(sx - 1, sy + 3, 2, 1, P.o);
  if (style.wear === 'suit') { R(sx + 1, sy + 1, 2, 3, '#f2f2f2'); R(sx + 1, sy + 2, 1, 1, P.o); R(sx + 2, sy + 3, 1, 1, P.o); }
  if (style.wear === 'kaftan') { for (let i = 0; i < 7; i++) { R(hx - 4, hy + i - 1, 8, 1, P.h); R(hx - 4, hy + i - 1, 2, 1, P.H); R(hx + 3, hy + i - 1, 1, 1, P.L); } R(hx - 4, hy + 5, 8, 1, P.o); for (let i = 1; i < 6; i++) R(sx + 1, sy + i, 1, 1, P.o); }
  if (style.wear === 'gown') for (let i = 0; hy + i < FOOT; i++) { const w = 7 + ((i * 0.34) | 0), x = Math.round(hx - w / 2), y = Math.round(hy + i); R(x, y, w, 1, i % 5 === 1 ? P.o : i % 5 === 3 ? P.j : P.h); R(x, y, 2, 1, i % 5 === 1 ? P.J : P.H); R(x + w - 1, y, 1, 1, P.L); }
  // head
  const nx = Math.round(sx + Math.sin(rad(q.lean)) * 2), ny = Math.round(sy) - 1; R(nx - 1, ny, 3, 2, P.S);
  const hd = HEAD[style.head], tilt = q.lean > 30 ? 1 : 0;
  hd.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const k = r[x]; if (k !== '.' && P[k]) R(nx - 5 + x + tilt, ny - 8 + y, 1, 1, P[k]); } });
  if (style.scarf) { const K = style.scarf; for (let x = 0; x < 6; x++) { R(nx - 3 + x, ny, 1, 1, K[x % K.length]); R(nx - 3 + x, ny + 1, 1, 1, K[(x + 1) % K.length]); } }
  drawArm(q.arms[0], q.arms[1], false);
  softOutline(c); c.neck = [nx - 3 - W / 2, ny - H];                    // where the scarf's tail starts, from the middle of the bottom edge
  return c;
}

// the fake handle: a hooded prowler behind a blank profile mask. Two steps.
export function prowler(step) {
  const c = document.createElement('canvas'); c.width = 20; c.height = 19; const g = c.getContext('2d'), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const A = '#4a3a6a', B = '#332650', L = '#8a70b8', F = 18;
  R(5 + step, F - 2, 3, 2, B); R(11 - step, F - 2, 3, 2, A);
  for (let i = 0; i < 9; i++) { const w = 6 + Math.round(i * 0.75), x = 9 - (w >> 1) - (i > 5 ? 1 : 0); R(x, F - 11 + i, w, 1, A); R(x, F - 11 + i, 2, 1, B); R(x + w - 1, F - 11 + i, 1, 1, L); }
  R(4, F - 3, 2, 1, B); R(8, F - 3, 1, 1, B); R(12, F - 3, 2, 1, A);                                             // ragged hem
  R(13, F - 8 + step, 3, 2, A); R(15, F - 7 + step, 2, 2, '#d8d0e4');                                           // reaching hand
  R(6, 2, 7, 1, L); R(5, 3, 9, 2, A); R(4, 5, 10, 4, A); R(4, 4, 2, 5, B); R(5, 9, 8, 1, B);                      // hood
  R(8, 4, 6, 6, '#f2eef8'); R(8, 4, 1, 6, '#b8aecb'); R(9, 10, 4, 1, '#d0c8dc');                                 // blank mask
  R(9, 6, 2, 1, '#e0203f'); R(12, 6, 2, 1, '#e0203f'); R(10, 7, 1, 1, '#7a0a20'); R(12, 7, 1, 1, '#7a0a20'); R(10, 9, 3, 1, '#8a809c');
  return softOutline(c);
}
