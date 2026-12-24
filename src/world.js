import { BOSS_LINES } from './media-catalog.js';
import { img as mediaImg } from './media.js';
import { S, drawGlitch, drawGroundTile, drawPlank, drawRug, drawCandles, drawWallTile, drawSupports, hash } from './sprites.js';
import { makeScene } from './scenery.js';
import { Talk } from './talk.js';
import { STORY_SIGNS } from './levels.js';
import { initScenes, stepRoads, stepScenes, chaseRewound, hourAt, bakeDecor, drawCrowd, drawBus, drawChase, drawPlace, lightScenes, drawRide, drawBeams, drawGlitchCut, drawSceneEnt, stepSceneEnt, drawChat, sealScenes, hourKey } from './scenes.js';
import { H } from './levels.js';
import { sfx } from './audio.js';
import { MarketBoss } from './marketboss.js';

export const TS = 16;
const STEP = 1 / 240;
// feel
const RUN = 132, ACC = 1500, AIR_ACC = 1050, FRIC = 1900, GRAV = 1500, FALL_MAX = 520, JUMP = 418, CUT_GRAV = 2.7, DJUMP = 0.82; // DJUMP: double-jump strength (× JUMP). CUT_GRAV only for possessed bodies now
const COYOTE = 0.1, BUFFER = 0.13, STOMP = 300, STOMP_HELD = 400;
const PW = 10, PH = 15;
const DASH_V = 330, DASH_T = 0.14, WALL_SLIDE = 70, WALLJUMP_X = 190, WALL_LOCK = 0.14, POUND_V = 640;
const REC_HZ = 60, REC_N = REC_HZ * 4, IMP_DELAY = 84;
export const PHYS = { STEP, RUN, ACC, AIR_ACC, FRIC, GRAV, FALL_MAX, JUMP, DJUMP, CUT_GRAV, PW, PH, DASH_V, DASH_T };
// woven-cloth thread bits (see src/weave.js)
export const TH = { GOLD: 4, COIN: 8, RED: 16, PURPLE: 32, BLUE: 64, ORANGE: 128 };
const POSES = ['stand', 'stand2', 'runA', 'runB', 'runC', 'runD', 'jump', 'fall', 'dash', 'wall', 'pound', 'runA2', 'runB2', 'runC2', 'runD2'];   // append only: ghosts and the Impersonator store indexes
const RUN8 = ['runA', 'runA2', 'runB', 'runB2', 'runC', 'runC2', 'runD', 'runD2'];
// hero-sized sprites are drawn bottom-centred on the 10×15 hitbox
const AX = (img, x) => Math.round(x + PW / 2 - img.width / 2), AY = (img, y) => Math.round(y + PH + 1 - img.height);
// "first time" beats fire once per play session (until the page reloads), not once per level (UPDATE.md tasks 1-2)
const SESSION = { possess: false, rewind: false };
const TAKEOVER_LINE = 'They can borrow your name. They cannot borrow your history.';   // an existing voice line (me-1b2e12d3)
const SLOWMO = 0.5, SLOWMO_K = 0.25;                                                      // first takeover: 0.5 s of real time at 0.25×
const RESPAWNS = new Set(['dm', 'egg', 'tg']);                                             // scammers that come back at a scammers-only door
const RESPAWN_RANGE = { dm: 24, egg: 24, tg: 18 };                                        // ...if they stand this many tiles before it (inside each possession's budget)
const REWIND_LINE = 'You will lose some. You will learn more.';                           // an existing voice line (me-60766dab)
const VHS_T = 1;                                                                          // first rewind: seconds of the heavier VHS look
const SHADOW = { egg: 7, dm: 7, tg: 7, npc: 7, stall: 24, vault: 13, flag: 5, sign: 6 };   // contact shadow half-widths
const SCAM_NEAR = 10 * 16;                                                                // scammers this close notice a takeover (task 4)

// the "?" that scammers show while you wear one of their accounts: 6×8 white pixels with a dark outline, baked once
let QM = null;
function bakeQuestion() {
  const rows = ['.XXXX.', 'XX..XX', '....XX', '...XX.', '..XX..', '..XX..', '......', '..XX..'];
  const c = document.createElement('canvas'); c.width = 8; c.height = 10;
  const g = c.getContext('2d');
  const paint = (col, ox, oy) => { g.fillStyle = col; rows.forEach((r, y) => { for (let x = 0; x < 6; x++) if (r[x] === 'X') g.fillRect(x + 1 + ox, y + 1 + oy, 1, 1); }); };
  for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) paint('#14101a', ox, oy);
  paint('#ffffff', 0, 0);
  return c;
}
const isScammer = (e) => !e.dead && (e.t === 'egg' || e.t === 'dm' || e.t === 'tg');

// Signs teach keyboard keys; on phones, name the on-screen buttons instead.
function touchText(t) {
  return t
    .replace('← → or A / D to move  ·  Space to jump', '◀ ▶ to move  ·  ▲ to jump')
    .replace('Press jump again in the air', 'Tap ▲ again in the air')
    .replace('HOLD R', 'HOLD ⟲').replace('Shift / X: DASH', '⚡ DASH').replace('press ↓', 'press ▼');
}

export class World {
  constructor(level, ui, opts = {}) {
    this.L = level; this.ui = ui; this.talk = new Talk(ui);
    this.ghost = opts.ghost || null; this.track = [];
    this.fud = new Set(); this.lamps = []; this.trail = []; this.rings = []; this.amb = [];
    // time-travel recording: [x, y, vx, vy, face, vibes, pose] per sample
    this.rec = new Float32Array(REC_N * 7); this.recN = 0; this.recHead = 0; this.recT = 0;
    this.reverting = false; this.revertCost = 0;
    this.imp = null;
    this.flags = new Set(); this.nfts = []; this.bear = !!opts.bear; this.dragon = !!opts.dragon && !level.lessons; this.cameo = level.cameo ? { t: 6 } : null;
    this.twist = opts.twist || null;
    this.freeRevert = !!level.freeRevert || this.twist === 'free';
    this.weave = { rows: [], max: -1, pend: 0 };
    this.habit = { double: 0, dash: 0, pound: 0, wall: 0 };
    this.habits = opts.habits || null;
    this.scanCd = 0; this.scanFx = null;
    this.nerf = !!opts.nerf && !level.lessons;              // lost THE COURT: no dash or possession this year
    this.gulagUsed = false; this.lastSafe = null;
    this.score = 0; this.combo = 0; this.hits = 0; this.freeze = 0;
    this.market = level.market ? { t: 0, bull: false, phase: 0, candles: [], candleT: 0, price: 50, dropT: 1 } : null;
    if (this.market) { let pr = 40; for (let i = 0; i < 26; i++) { const o = pr; pr = Math.max(8, Math.min(92, pr + (Math.random() - 0.48) * 12)); this.market.candles.push({ o, c: pr }); } this.market.price = pr; }
    this.rows = level.rows; this.w = this.rows[0].length; this.h = H;
    this.pxW = this.w * TS; this.pxH = this.h * TS;
    this.solid = new Uint8Array(this.w * this.h);       // 1 solid, 2 one-way, 3 spike
    this.ents = []; this.plats = []; this.boxes = []; this.doorCols = new Set(); this.parts = []; this.texts = [];
    this.coins = 0; this.time = 0; this.deaths = 0; this.tokens = 0; this.notes = 0; this.done = false;
    this.shake = 0; this.hitstop = 0; this.slowmo = 0; this.stamp = null; this.session = SESSION; this.windOn = false;
    const P = (this.p = { x: 0, y: 0, vx: 0, vy: 0, onGround: false, carry: 0, coyote: 0, buf: 0, face: 1, hurt: 0, vibes: 3, anim: 0, sq: 1, ride: null, dead: 0, wasGround: false,
      canDash: true, dashT: 0, dx: 0, dy: 0, wall: 0, wallCoyote: 0, lock: 0, pound: 0, poundT: 0, pose: 0 });
    let si = 0, ni = 0, gi = 0, mi = 0;
    for (let x = 0; x < this.w; x++) for (let y = 0; y < this.h; y++) {
      const c = this.rows[y][x], px = x * TS, py = y * TS;
      const k = y * this.w + x;
      switch (c) {
        case '#': this.solid[k] = 1; break;
        case 'X': this.solid[k] = 1; this.fud.add(k); break;
        case 'K': case 'k': this.plats.push({ t: 'block', x: px, y: py, ox: px, oy: py, w: TS, h: 10, phase: c === 'K' ? 0 : 1, dx: 0, dy: 0, on: true }); break;
        case 'I': this.impTrig = px; break;
        case '=': this.solid[k] = 2; break;
        case 'j': if (this.nerf) this.solid[k] = 2; break;    // a bridge plank that is only there after losing THE COURT (no possession to fly a gap)
        case '^': this.solid[k] = 3; break;
        case 'v': if (!this.nerf) this.solid[k] = 3; break;    // red candles that are gone after losing THE COURT (a floor you walk once you can't fly)
        case 'S': P.x = px + 3; P.y = py + TS - PH; this.spawn = { x: P.x, y: P.y }; break;
        case 'o': this.ents.push({ t: 'coin', x: px + 4, y: py + 4, w: 8, h: 8 }); break;
        case 'O': this.ents.push({ t: 'big', x: px + 2, y: py + 2, w: 12, h: 12 }); break;
        case 'f': this.ents.push({ t: 'fake', x: px + 4, y: py + 4, w: 8, h: 8 }); break;
        case 'H': this.ents.push({ t: 'heart', x: px + 4, y: py + 5, w: 8, h: 7 }); break;
        case 'n': this.ents.push({ t: 'note', x: px + 4, y: py + 3, w: 8, h: 10 }); break;
        case 'g': this.ents.push({ t: 'token', x: px + 3, y: py + 3, w: 10, h: 10 }); break;
        case 'C': this.ents.push({ t: 'flag', x: px + 2, y: py + 1, w: 12, h: 15, on: false }); break;
        case 'F': this.ents.push({ t: 'egg', x: px + 2, y: py + 5, w: 12, h: 11, vx: -28, alive: true, home: px, sx: px + 2, sy: py + 5 }); break;
        case 'E': this.ents.push({ t: 'dm', x: px, y: py + 3, w: 18, h: 10, hx: px, hy: py + 3, sx: px, sy: py + 3, alive: true }); break;
        case 'T': this.ents.push({ t: 'tg', x: px + 2, y: py, w: 12, h: 16, cd: 1.5, alive: true, sx: px + 2, sy: py }); break;
        case 'N': this.ents.push({ t: 'npc', x: px + 2, y: py, w: 12, h: 16, d: level.npcs[ni++], line: -1, gifted: false }); break;
        case '!': { const raw = level.signs[si++]; this.ents.push({ t: 'sign', x: px + 2, y: py + 5, w: 12, h: 11, text: opts.touch ? touchText(raw) : raw, raw, story: STORY_SIGNS.has(raw) }); break; }
        case 'D': this.ents.push({ t: 'stall', x: px - 8, y: py + TS - 20, w: 32, h: 20, hidden: !!(level.boss || level.escort || level.marketBoss) }); break;
        case 'Z': this.ents.push({ t: 'real', x: px + 3, y: py + 3, w: 10, h: 10 }); break;
        case 'W': this.ents.push({ t: 'vault', x: px - 4, y: py - 12, w: 24, h: 28, open: false, denyT: 0, anim: 0 }); break;
        case 'J': this.ents.push({ t: 'msg', x: px + 1, y: py + 2, w: 14, h: 12, m: (level.msgs || [])[mi++] || { fake: '?', truth: '?' }, revealed: false }); break;
        case 'L': this.plats.push({ t: 'rug', lie: true, x: px, y: py, ox: px, oy: py, w: TS, h: 6, st: 'idle', tm: 0, vy: 0, dx: 0, dy: 0 }); break;
        case 'h': this.plats.push({ t: 'ghost', x: px, y: py, w: TS, h: 6, reveal: 0, dx: 0, dy: 0 }); break;
        case 'Q': this.escort = { trig: px, active: false, done: false, said: new Set() }; break;
        case 'R': this.plats.push({ t: 'rug', x: px, y: py, ox: px, oy: py, w: TS, h: 8, st: 'idle', tm: 0, vy: 0, dx: 0, dy: 0 }); break;
        case 'P': this.plats.push({ t: 'pump', x: px, y: py, ox: px, oy: py, w: 32, h: 8, st: 'idle', tm: 0, dx: 0, dy: 0 }); break;
        case 'b': this.plats.push({ t: 'balloon', x: px, y: py + 4, ox: px, oy: py + 4, w: 32, h: 8, st: 'idle', tm: 0, dx: 0, dy: 0 }); break;
        case 'M': this.plats.push({ t: 'mover', x: px, y: py, ox: px, oy: py, w: 32, h: 6, ph: 0, dx: 0, dy: 0 }); break;
        case 'V': { this.doorCols.add(x); const d = { t: 'vdoor', x: px + 2, y: py - 3 * TS, w: 12, h: 4 * TS, scam: true }; this.ents.push(d); this.boxes.push(d); break; }
        case 'U': { const d = { t: 'udoor', x: px + 2, y: py - 3 * TS, w: 12, h: 4 * TS, lesson: this.lessonN = (this.lessonN ?? -1) + 1 }; this.ents.push(d); this.boxes.push(d); break; }
        case 'Y': this.ents.push({ t: 'nft', x: px + 2, y: py + 2, w: 12, h: 12, idx: this.nftN = (this.nftN ?? -1) + 1 }); break;
        case 'G': { const g = { t: 'gate', x: px + 2, y: py - 3 * TS, w: 12, h: 4 * TS, fee: level.gates[gi++] * (opts.twist === 'gas' ? 2 : 1), open: false, wait: 0, msgT: 0 }; this.ents.push(g); this.boxes.push(g); break; }
        case 'B': this.boss = { trig: px, active: false, beaten: false, hp: 3, x: px + 18 * TS, y: 40, t: 0, cd: 1.2, mic: null, micI: 0, flash: 0 }; break;
        case 'A': this._mtrig = px; break;                                  // THE MARKET trigger
        case 'm': (this._mx ||= new Set()).add(x); break;                    // THE MARKET floor (boxes, not tiles)
      }
    }
    if (this._mtrig !== undefined && this._mx) this.mboss = new MarketBoss(this, this._mtrig, [...this._mx]);
    for (const q of level.bells || []) this.ents.push({ t: 'bell', x: q.x * TS, y: q.y * TS, w: 18, h: 18, swing: 0 });
    this.cp = { ...this.spawn };
    this.maxVibes = this.bear || this.twist === 'onehp' ? 1 : 3;
    this.fast = this.bear || this.twist === 'fast';
    P.vibes = this.maxVibes;
    // a scammer (DM, fake handle up to 24 tiles, fee dealer up to 18) before a scammers-only door comes back at its post after it is
    // blocked or used, so the door can never lock you out
    for (const d of this.ents) if (d.t === 'vdoor') for (const e of this.ents) if (RESPAWNS.has(e.t) && e.sx < d.x && d.x - e.sx <= RESPAWN_RANGE[e.t] * TS) e.respawn = true;
    if (this.fast) for (const e of this.ents) { if (e.t === 'egg') e.vx *= this.bear ? 1.4 : 1.5; if (e.t === 'tg') e.cd *= 0.7; }
    this.weave.max = Math.floor((this.spawn.x + PW / 2) / TS) - 1;
    if (level.learn) {
      const H = this.habits || {}, top = Object.keys(H).sort((a, b) => H[b] - H[a])[0];
      this.topHabit = top && H[top] > 0 ? top : 'double';
      this.learnMsg = { double: 'You double jump a lot.', dash: 'You dash out of every jump.', pound: 'You love a ground pound.', wall: 'You live on the walls.' }[this.topHabit];
    }
    this.totalCoins = this.ents.reduce((s, e) => s + (e.t === 'coin' ? 1 : e.t === 'big' ? 10 : 0), 0);
    this.blockPeriod = (level.theme.music.tempo || 0.14) * 8;
    // 2021 (story only): the fake you watches from a rooftop in the background, then glitches away when you get close (task 3)
    this.psstOn = !opts.ta;   // "psst… want in?" from a scammer that guards a door (not in Time Attack)
    this.watcher = level.watch && !opts.ta && !this.twist ? { x: level.watch.x * TS, roof: level.watch.roof, st: 'watch', t: 0 } : null;
    if (this.watcher) {
      const im = S.fake_stand.l, c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const cg = c.getContext('2d'); cg.drawImage(im, 0, 0); cg.globalCompositeOperation = 'source-in'; cg.fillStyle = '#0c0814'; cg.fillRect(0, 0, c.width, c.height);
      this.watchDark = c;                                     // a dark copy laid over him: a silhouette, not a character
    }
    if (!QM) QM = bakeQuestion();
    this.qN = 0; this.hour = { a: null, b: null, k: 1, dark: 0 };
    initScenes(this, opts);
    this.bake();
    this.cam = { x: 0, y: 0 };
  }

  // ---------- baking (once per level) ----------
  bake() {
    const L = this.L, th = L.theme;
    const c = document.createElement('canvas');
    c.width = this.pxW; c.height = this.pxH;
    const g = c.getContext('2d');
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const s = this.solid[y * this.w + x];
      let pal = th.ground;
      if (L.zones) { const z = L.zones.find((q) => x <= q.until); if (z) pal = { ...pal, ...z.ground }; }
      if (s === 1 && !this.fud.has(y * this.w + x)) {
        const isG = (xx, yy) => xx < 0 || xx >= this.w || (yy >= this.h) || (yy >= 0 && this.solid[yy * this.w + xx] === 1 && !this.fud.has(yy * this.w + xx));
        let depth = 0; while (depth < 5 && y - depth - 1 >= 0 && isG(x, y - depth - 1)) depth++;
        const house = depth > 0 && L.facades ? L.facades.findIndex(([a, b]) => x >= a && x <= b) : -1;
        if (house >= 0) drawWallTile(g, x * TS, y * TS, x, y, { house, depth, left: !isG(x - 1, y), right: !isG(x + 1, y) });
        else drawGroundTile(g, x * TS, y * TS, !isG(x, y - 1) || y === 0, pal, x, y, { depth, left: !isG(x - 1, y), right: !isG(x + 1, y), bottom: !isG(x, y + 1) });
      }
      else if (s === 2) drawPlank(g, x * TS, y * TS, pal);
      else if (s === 3) {
        drawCandles(g, x * TS, y * TS, x, y);
      }
    }
    // props: placed on open ground surfaces, away from gameplay things
    const palAt = (x) => { const z = L.zones && L.zones.find((q) => x <= q.until); return z ? { ...th.ground, ...z.ground } : th.ground; };
    const allProps = th.props || ['bush', 'lamp'], propsAt = (x) => { const z = (L.propZones || []).find((q) => x >= q.x0 && x <= q.x1); return z ? z.props : allProps; };
    const free = (x, y) => { for (let dx = -1; dx <= 1; dx++) for (let dy = 1; dy <= 4; dy++) { const ch = (this.rows[y - dy] || '')[x + dx]; if (ch && ch !== ' ') return false; } return true; };
    let lastProp = -6;
    const back = document.createElement('canvas'); back.width = this.pxW; back.height = this.pxH;
    const bg = back.getContext('2d');
    // decks get legs down to the first floor under both ends, or ropes up out of the picture
    for (let y = 1; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.solid[y * this.w + x] !== 2 || (x && this.solid[y * this.w + x - 1] === 2)) continue;
      let x1 = x; while (x1 < this.w && this.solid[y * this.w + x1] === 2) x1++;
      const floor = (c) => { for (let q = y + 1; q < this.h; q++) if (this.solid[q * this.w + c] === 1) return q; return 0; }, a = floor(x), b = floor(x1 - 1);
      drawSupports(bg, x * TS, x1 * TS, y * TS, a && a === b && a - y <= 9 ? a * TS : 0, palAt(x));
    }
    bakeDecor(this, bg);
    for (let x = 1; x < this.w - 2; x++) for (let y = 2; y < this.h; y++) {
      if (this.solid[y * this.w + x] !== 1 || this.solid[(y - 1) * this.w + x] !== 0 || this.fud.has(y * this.w + x)) continue;
      if (x - lastProp < 4 || !free(x, y)) continue;
      const r = hash(x * 13, y * 7);
      if (r > 0.42) continue;
      const props = propsAt(x), pick = props[Math.floor(hash(x, 99) * props.length)], kind = pick === 'bush' ? ['gen', 'cans', 'chair'][(hash(x, 41) * 3) | 0] : pick;
      const img = S[kind]; if (!img) continue;
      const px = x * TS + 8 - Math.floor(img.width / 2), py = y * TS - img.height + 1;
      (kind === 'bus' || kind === 'palm' || kind === 'umbrella' ? bg : g).drawImage(img, px, py);
      if (kind === 'lamp') this.lamps.push({ x: x * TS + 8, y: py + 2 });
      if (kind === 'server') this.lamps.push({ x: x * TS + 8, y: py + 4, col: 'green', r: 30 });
      lastProp = x;
    }
    // front layer: grass blades that overlap the feet a little
    const f = document.createElement('canvas'); f.width = this.pxW; f.height = this.pxH;
    const fg = f.getContext('2d');
    for (let y = 1; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (L.facades && L.facades.some(([a, b]) => x >= a && x <= b)) continue;   // no grass on rooftops
      if (this.solid[y * this.w + x] !== 1 || this.solid[(y - 1) * this.w + x] === 1 || this.fud.has(y * this.w + x)) continue;
      let pal = th.ground; if (L.zones) { const z = L.zones.find((q) => x <= q.until); if (z) pal = { ...pal, ...z.ground }; }
      // a few long threads that came loose, standing up from the weave
      if (hash(x * 3, y + 5) > 0.8) for (let q = 0; q < 2 + (hash(x, y + 9) * 2 | 0); q++) { const h = 4 + (hash(x * 9 + q, y) * 5 | 0), x0 = x * TS + 3 + q * 4, d = hash(x + q, y * 3) > 0.5 ? 1 : -1; fg.fillStyle = [pal.edge, pal.edge2, pal.accent || pal.edge][q % 3]; for (let k = 0; k < h; k++) fg.fillRect(x0 + Math.round((k / h) ** 2 * 3) * d, y * TS - k, 1, 1); }
    }
    this.back = back; this.front = f;
    this.tiles = c;
    this.bgW = 0;
  }
  ensureBg(vw, vh) {
    if (this.bgW === vw && this.bgH === vh) return;
    const th = this.L.theme;
    this.bgW = vw; this.bgH = vh;
    this.scene = this.scenes ? null : makeScene(th, vw, vh);
    if (this.scenes) { this.hours = {}; for (const z of this.scenes) this.hours[hourKey(z)] ||= makeScene(z.world ? { key: z.world } : th, vw, vh, 48, z.tod); this.scene = this.hours[hourKey(this.scenes[0])]; }
    const pc = (this.pit = document.createElement('canvas')); pc.width = 1; pc.height = 46;
    const pg = pc.getContext('2d'), dk = th.pit || '#0a0416';
    for (let y = 0; y < 46; y++) { pg.globalAlpha = Math.min(0.94, 0.3 + y / 36); pg.fillStyle = dk; pg.fillRect(0, y, 1, 1); }
  }

  // ---------- helpers ----------
  tileAt(px, py) {
    const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
    if (tx < 0 || tx >= this.w) return 1;
    if (ty < 0) return this.doorCols.has(tx) && this.solid[tx] === 1 ? 1 : 0;   // a door's wall that reaches row 0 goes on above the map
    if (ty >= this.h) return 0;
    return this.solid[ty * this.w + tx];
  }
  float(x, y, text, color = '#fff') { this.texts.push({ x, y: y - 9, text, color, t: 1.1 }); }
  burst(x, y, n, color, sp = 80, life = 0.5, grav = 200) {
    for (let i = 0; i < n && this.parts.length < 400; i++) {
      const a = Math.random() * 6.283, s = sp * (0.3 + Math.random());
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - sp * 0.4, life: life * (0.6 + Math.random() * 0.6), max: life, color, grav, size: Math.random() < 0.3 ? 2 : 1 });
    }
  }

  // ---------- update ----------
  update(dt, input) {
    if (!this.demo) this.talk.update(dt, this.p.x);        // real time, through freezes and rewinds: a line that started finishes
    if (this.stamp && (this.stamp.t += dt) >= this.stamp.max) this.stamp = null;   // full-width stamp: real time, even through hitstop
    if (this.vhs > 0) this.vhs = Math.max(0, this.vhs - dt);
    if (this.freeze > 0) { if (input && (input.left || input.right || input.jumpPressed || input.dashPressed)) this.freeze = 0; else { this.freeze -= dt; this.frame(dt); return; } }
    if (this.hitstop > 0) { this.hitstop -= dt; return; }
    const p = this.p;
    // Revert Transaction: hold R to rewind your own last seconds (costs gas). Works while falling to your doom too.
    this.unlearned = !!(this.L.unlearnAt && p.x > this.L.unlearnAt);
    if (input.revert && this.unlearned && !this._finalMsg) { this._finalMsg = 1; sfx.scam(); this.float(p.x - 30, p.y - 14, 'WHAT IS DONE IS DONE', '#ff7a88'); this.ui.toast('No more rewinds. In 2026 you live with your moves.'); }
    if (!input.revert) this._finalMsg = 0;
    if (input.revert && this.noRevert && !this._noRevMsg) { this._noRevMsg = 1; sfx.scam(); this.float(p.x - 40, p.y - 14, this.noRevert, '#ff7a88'); }
    if (!input.revert) this._noRevMsg = 0;
    const canRevert = input.revert && this.recN > 2 && !this.done && !this.unlearned && !this.noRevert;
    if (canRevert && !this.reverting && this.coins <= 0 && !this.freeRevert) {
      if (!this._gasMsg) { this._gasMsg = 1; this.ui.toast('Rewinding costs coins: collect some first'); }
    } else if (canRevert) {
      if (!this.reverting) {
        this.reverting = true; sfx.revertStart(); this.revertCost = 0; this.revertT = 0; this.slowmo = 0; if (p.possess) p.possess = null;
        // the first rewind of the session is an event: a REWIND stamp and 1 s of a heavier VHS look; a voice line when it ends
        if (!SESSION.rewind && !this.demo) { SESSION.rewind = true; this.firstRew = true; this.vhs = VHS_T; this.stamp = { text: 'REWIND', color: '#9fd8ff', t: 0, max: 1.2 }; }
      }
      this.revertT += dt; if (this.revertT > 0.4) this.flags.add('revert');
      const n = Math.min(this.recN - 1, Math.max(1, Math.round(dt * REC_HZ * 2)));
      this.recN -= n; this.recHead = (this.recHead - n + REC_N) % REC_N;
      const i = ((this.recHead - 1 + REC_N) % REC_N) * 7, r = this.rec;
      p.x = r[i]; p.y = r[i + 1]; p.vx = r[i + 2]; p.vy = r[i + 3]; p.face = r[i + 4]; p.vibes = r[i + 5]; p.pose = r[i + 6];
      p.dead = 0; p.ride = null; p.pound = 0; p.dashT = 0; p.canDash = true;
      this.revertCost += dt * 2;
      if (this.revertCost >= 0.3) { this.revertCost -= 0.3; if (!this.freeRevert) this.coins = Math.max(0, this.coins - (this.bear ? 2 : 1)); }
      if (this.coins <= 0 && !this.freeRevert) this.reverting = false;
      if (Math.random() < 0.5) this.parts.push({ x: p.x + Math.random() * PW, y: p.y + Math.random() * PH, vx: 0, vy: -20, life: 0.4, max: 0.4, color: '#7fd0ff', grav: 0, size: 1 });
      if (this.mboss) this.mboss.update(dt);          // THE MARKET's phase 3 reacts to the rewind
      this.frame(dt);
      return;
    }
    if (this.reverting) { this.reverting = false; chaseRewound(this); sfx.revertEnd(); this.hitstop = 0.05; }
    if (this.firstRew && !this.reverting) { this.firstRew = false; this.speak({ who: 'me', name: 'You', text: REWIND_LINE, first: true }); }   // (also when it stopped because the coins ran out)
    if (!input.revert) this._gasMsg = 0;
    // first takeover's slow motion: physics and particles run at 0.25× for 0.5 s of real time; the recorder below keeps the real rate
    let sdt = dt;
    if (this.slowmo > 0) { this.slowmo -= dt; sdt = dt * SLOWMO_K; }
    this.acc = (this.acc || 0) + Math.min(sdt, 0.05);
    let n = 0;
    while (this.acc >= STEP && n++ < 14) { this.step(STEP, input); this.acc -= STEP; input.jumpPressed = false; input.dashPressed = false; input.downPressed = false; }
    // record for revert, the Impersonator and the ghost
    this.recT += dt;
    while (this.recT >= 1 / REC_HZ) {
      this.recT -= 1 / REC_HZ;
      if (p.dead > 0) break;
      const i = this.recHead * 7, r = this.rec;
      r[i] = p.x; r[i + 1] = p.y; r[i + 2] = p.vx; r[i + 3] = p.vy; r[i + 4] = p.face; r[i + 5] = p.vibes; r[i + 6] = p.pose;
      this.recHead = (this.recHead + 1) % REC_N; this.recN = Math.min(REC_N, this.recN + 1);
      if (this.track.length < 20000 && (this.recHead % 3 === 0)) this.track.push(Math.round(p.x), Math.round(p.y));
    }
    if (!this.demo && !this.done) stepScenes(this, sdt);
    this.frame(sdt);
  }

  step(dt, input) {
    const p = this.p;
    this.time += dt;
    if (this.market && p.x < (this.L.marketAt || 0) * TS) { this.market.on = false; this.market.bull = false; /* the hype has not started yet */ }
    else if (this.market && this.L.marketTo && p.x > this.L.marketTo * TS) { this.market.on = false; this.market.bull = false; }   // AIR is not a market: nothing falls until all of it does
    else if (this.market) { this.market.on = true; this.updMarket(dt); }
    else if ((this.bear || this.twist === 'candles') && !this.L.lessons) { this.bearT = (this.bearT ?? 2) - dt; if (this.bearT <= 0) { this.bearT = 1.6; this.spawnCandle(); } }
    // platforms move first so riders can be carried
    const bt = this.time % this.blockPeriod, beat = Math.floor(this.time / this.blockPeriod);
    this.blockWarn = bt > this.blockPeriod - 0.35;
    if (beat !== this.lastBeat) { this.lastBeat = beat; if (this.plats.some((q) => q.t === 'block' && Math.abs(q.x - p.x) < 260)) sfx.tick(); }
    for (const pl of this.plats) if (pl.t !== 'bus' && pl.t !== 'lantern') this.updPlat(pl, dt, beat);
    if (this.roads.length || this.lanterns.length || this.pads.length) stepRoads(this, dt);
    if (p.ride) { p.x += p.ride.dx; p.y += p.ride.dy; }
    // jumping off a moving bus keeps its speed until you land, so a gap between two buses is as wide as it looks
    if (p.ride && (p.ride.t === 'bus' || p.ride.t === 'lantern')) p.carry = p.ride.dx; else if (p.onGround || p.dead > 0 || p.possess || this.dragon) p.carry = 0; else if (p.carry) p.x += p.carry;
    if (p.dead > 0) return;
    const grav = GRAV * (this.market && this.market.bull ? 0.68 : 1) * (this.twist === 'moon' ? 0.75 : 1);
    if (Math.abs(p.x - this.spawn.x) > 48) this.flags.add('move');
    if (p.possess) this.possessMove(dt, input, grav);
    else if (this.dragon) this.dragonMove(dt, input, grav);
    else {
    // ---- horizontal ----
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (p.lock > 0) p.lock -= dt;
    if (p.dashT > 0) {
      p.dashT -= dt;
      p.vx = p.dx * DASH_V; p.vy = p.dy * DASH_V;
      this.trailT = (this.trailT || 0) - dt;
      if (this.trailT <= 0) { this.trailT = 0.022; this.trail.push({ x: p.x, y: p.y, face: p.face, life: 0.22 }); }
      if (p.dashT <= 0) { p.vx *= 0.55; p.vy = p.dy < 0 ? p.vy * 0.4 : p.vy * 0.6; }
    } else if (p.pound) {
      p.vx = 0;
      p.poundT -= dt;
      p.vy = p.poundT > 0 ? 0 : POUND_V;
    } else {
      const acc = p.onGround ? ACC : AIR_ACC;
      const run = RUN * (this.market && this.market.bull ? 1.1 : 1);
      if (dir && !(p.lock > 0 && dir === p.wall)) { p.vx += dir * acc * dt; if (Math.abs(p.vx) > run) p.vx = Math.sign(p.vx) * Math.max(run, Math.abs(p.vx) - FRIC * dt); p.face = dir; }
      else if (p.onGround) { const f = FRIC * dt; p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f; }
      else p.vx *= 1 - 1.5 * dt;
    }
    if (this.windOn) p.vx -= 160 * dt;
    // ---- walls ----
    // a scammers-only door's column is slick (door and wall): no wall slide or wall jump, so nobody climbs over it
    const slick = (x) => this.doorCols.has(Math.floor(x / TS));
    const wl = !slick(p.x - 1) && (this.solidAt(p.x - 1, p.y + 4) || this.solidAt(p.x - 1, p.y + PH - 2));
    const wr = !slick(p.x + PW + 1) && (this.solidAt(p.x + PW + 1, p.y + 4) || this.solidAt(p.x + PW + 1, p.y + PH - 2));
    p.wall = !p.onGround && !p.pound ? (wr && dir > 0 ? 1 : wl && dir < 0 ? -1 : 0) : 0;
    if (p.wall && p.vy >= 0) { p.wallCoyote = 0.1; p.lastWall = p.wall; p.canDash = true; p.airJump = 1; } else p.wallCoyote -= dt; // wall jump only from a slide; rising into a wall + jump = double jump
    // ---- jump / wall-jump ----
    if (input.jumpPressed) p.buf = BUFFER; else p.buf -= dt;
    p.coyote = p.onGround ? COYOTE : p.coyote - dt;
    if (p.buf > 0 && !p.pound && p.dashT <= 0) {
      if (p.coyote > 0) {
        p.vy = -JUMP; p.buf = 0; p.coyote = 0; p.onGround = false; p.ride = null; p.sq = 1.35; p.jumpY = p.y;
        this.flags.add('jump');
        sfx.jump(); this.burst(p.x + PW / 2, p.y + PH, 5, '#ffffff', 40, 0.3, 50);
      } else if (p.wallCoyote > 0 && !(this.L.lessons && !this.flags.has('high') && p.airJump > 0)) {   // Academy: the DOUBLE JUMP lesson's wall must not turn its double jump into a wall jump
        const w = p.lastWall;
        p.vy = -JUMP * 0.92; p.vx = -w * WALLJUMP_X; p.lock = WALL_LOCK; p.face = -w; p.buf = 0; p.wallCoyote = 0; p.sq = 1.3;
        sfx.walljump(); this.flags.add('walljump'); this.habit.wall++; this.burst(p.x + (w > 0 ? PW : 0), p.y + PH - 4, 6, '#ffffff', 50, 0.3, 50);
      } else if (p.airJump > 0) {
        // double jump: press jump again in the air for extra height
        p.vy = -JUMP * DJUMP; p.airJump = 0; p.buf = 0; this.habit.double++; p.ride = null; p.sq = 1.3; p.jumpY = undefined;
        this.flags.add('high'); sfx.walljump();
        this.burst(p.x + PW / 2, p.y + PH, 8, '#ffd34a', 60, 0.35, 0);
        this.rings.push({ x: p.x + PW / 2, y: p.y + PH, r: 3, life: 0.25 });
      }
    }
    // ---- dash ----
    if (input.dashPressed && this.nerf && !this._nerfMsg) { this._nerfMsg = 1.2; sfx.scam(); this.float(p.x - 26, p.y - 14, 'NO DASH THIS YEAR', '#ff7a88'); }
    if (input.dashPressed && p.canDash && p.dashT <= 0 && !p.pound && !this.nerf) {
      let dx = dir, dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      if (!dx && !dy) dx = p.face;
      if (p.onGround && dy > 0) dy = 0;
      const l = Math.hypot(dx, dy); p.dx = dx / l; p.dy = dy / l;
      p.dashT = DASH_T; p.canDash = false; p.ride = null; p.sq = 0.75; if (!p.onGround) this.habit.dash++;
      sfx.dash(); this.shake = Math.max(this.shake, 0.06); this.flags.add('dash');
      for (let i = 0; i < 6; i++) this.parts.push({ x: p.x + PW / 2, y: p.y + Math.random() * PH, vx: -p.dx * (80 + Math.random() * 60), vy: -p.dy * 60, life: 0.25, max: 0.25, color: '#ffd34a', grav: 0, size: 1 });
    }
    // ---- ground pound ----
    // Kente Seal: stand on the ground and press down to scan (2026 and 2027)
    if (this.L.seal && input.downPressed && p.onGround && !p.pound) this.scan();
    if (input.downPressed && !p.onGround && !p.pound && p.dashT <= 0) { p.pound = 1; this.habit.pound++; p.poundT = 0.09; p.vx = 0; p.vy = 0; p.sq = 1.25; sfx.poundStart(); }
    // ---- gravity ----
    if (p.dashT <= 0 && !p.pound) {
      p.vy = Math.min(p.wall && p.vy > 0 ? WALL_SLIDE : FALL_MAX, p.vy + grav * dt); // no jump cut: one press = full jump, press again = double jump
    }
    }
    // ---- move ----
    p.x += p.vx * dt;
    this.collideX(p);
    const prevBottom = p.y + PH, vyBefore = p.vy;
    this.inputJump = input.jump;
    p.y += p.vy * dt;
    p.wasGround = p.onGround;
    p.onGround = false; p.ride = null;
    this.collideY(p, prevBottom);
    if (p.onGround) { p.canDash = true; p.airJump = 1; if (!p.ride && this.tileAt(p.x + PW / 2, p.y + PH + 2) === 1 && this.tileAt(p.x + 1, p.y + PH - 2) !== 3 && this.tileAt(p.x + PW - 1, p.y + PH - 2) !== 3) this.lastSafe = { x: p.x, y: p.y }; }
    if (p.onGround && !p.wasGround) {
      p.sq = 0.7; this.combo = 0;
      if (p.pound) this.poundLand();
      else if (vyBefore > 260) { sfx.land(); this.burst(p.x + PW / 2, p.y + PH, 6, '#ffffff', 50, 0.3, 50); }
    }
    if (p.x < 0) { p.x = 0; p.vx = 0; }
    if (p.x > this.pxW - PW) { p.x = this.pxW - PW; p.vx = 0; }
    p.pose = POSES.indexOf(this.poseOf());
    // weave: one weft row per new tile column you reach (height band + threads picked up since the last row)
    if (!this.L.lessons) {
      const W = this.weave, col = Math.floor((p.x + PW / 2) / TS);
      while (W.max < col) { W.max++; const band = Math.max(0, Math.min(3, Math.floor((13 * TS + 1 - p.y) / 36))); W.rows.push(band | W.pend); W.pend = 0; this.sealReady(); }
    }
    if (this.tileAt(p.x + 2, p.y + PH - 2) === 3 || this.tileAt(p.x + PW - 2, p.y + PH - 2) === 3) this.hurt('Red candles!');
    if (p.y > this.pxH + 24) this.fall();
    if (p.hurt > 0) p.hurt -= dt;
    this.updEnts(dt);
    if (this.boss) this.updBoss(dt);
    if (this.mboss) this.mboss.update(dt);
    this.updImp(dt);
    if (this.escort) this.updEscort(dt);
    this.scanCd = Math.max(0, this.scanCd - dt);
    if (this.scanFx) { this.scanFx.t += dt; if (this.scanFx.t > 0.6) this.scanFx = null; }
    if (this.learnMsg && !this.demo && this.time > 1.5 && !this.learnShown) { this.learnShown = true; this.ui.toast(`The scammers studied your last four years. ${this.learnMsg} They will be waiting.`); }
    if (this.L.lessons && this.ui.say) {
      const nd = this.ents.find((e) => e.t === 'udoor' && !e.open), key = nd ? nd.lesson : 'finale';
      if (key !== this.coachKey) { this.coachKey = key; const l = nd ? this.L.lessons[nd.lesson] : this.L.finale; if (l) this.ui.say('coach', this.ui.touch ? l.touch || l.text : l.text); }
    }
  }

  // ---------- Kente Seal: scan to untangle what's real ----------
  scan() {
    if (this.scanCd > 0) return;
    const p = this.p, cx = p.x + PW / 2, cy = p.y + PH / 2, R = 110;
    this.scanCd = 0.8; this.scanFx = { x: cx, y: cy, t: 0 }; this.weave.pend |= TH.BLUE; this.flags.add('scan'); sfx.check();
    let found = 0;
    for (const e of this.ents) {
      if (e.dead || Math.hypot(e.x + e.w / 2 - cx, e.y + e.h / 2 - cy) > R) continue;
      if (e.t === 'msg' && !e.revealed) { e.revealed = true; found++; this.speak({ who: 'coach', name: 'Kente Seal', text: e.m.truth, src: e, x: e.x, first: true }); this.float(e.x - 10, e.y - 10, 'DECRYPTED', '#7dffb0'); }
      if (e.t === 'real' && !e.verified) { e.verified = true; found++; this.float(e.x - 18, e.y - 10, 'SEAL: GENUINE', '#7dffb0'); }
    }
    for (const pl of this.plats) {
      if (Math.abs(pl.x + 8 - cx) > R * 1.4 || Math.abs(pl.y - cy) > R) continue;
      if (pl.lie && !pl.exposed) { pl.exposed = true; found++; this.float(pl.x - 6, pl.y - 10, 'FAKE', '#ff7a88'); }
      if (pl.t === 'ghost') { pl.reveal = 5; found++; }
    }
    if (sealScenes(this)) found++;
    if (!found) this.float(p.x - 14, p.y - 12, 'nothing hidden', '#9fd8ff');
  }
  // the seal's requirement is met for the first time: say so (not where a later hit could undo it: vault.fades)
  sealReady() {
    const V = this.L.vault; if (!V || V.fades || this.sealSaid || this.quiet || this.demo || !V.test(this.weave.rows)) return;
    this.sealSaid = true; this.ui.toast('Seal ready: take it to the vault by the stall');
  }
  updVault(e, dt, touch) {
    const p = this.p, V = this.L.vault;
    e.anim += dt; e.denyT = Math.max(0, e.denyT - dt);
    e.near = Math.abs(p.x - e.x) < 48 && Math.abs(p.y - e.y) < 40;
    if (!touch || e.open || !V) return;
    if (V.test(this.weave.rows)) {
      e.open = true; this.vaultOpened = true; sfx.win(); this.hitstop = 0.08; this.shake = 0.2;
      this.burst(e.x + 12, e.y + 10, 40, '#f2b705', 150, 0.9, 40); this.burst(e.x + 12, e.y + 10, 20, '#1f7a3a', 120, 0.8, 40);
      this.ui.toast(`SEALED .seun DECRYPTED: ${V.name}`);
      this.speak({ who: 'me', name: 'You', text: V.lore, src: e, x: e.x, first: true });
    } else if (!e.denyT) { e.denyT = 2.5; sfx.scam(); }
  }

  // ---------- Emberhold dragon ride: jump flaps, dash breathes fire ----------
  dragonMove(dt, input, grav) {
    const p = this.p, dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir) { p.vx += dir * AIR_ACC * dt; if (Math.abs(p.vx) > RUN * 1.15) p.vx = Math.sign(p.vx) * RUN * 1.15; p.face = dir; }
    else p.vx *= 1 - (p.onGround ? 6 : 1.8) * dt;
    if (input.jumpPressed) { p.vy = Math.min(p.vy, -235); p.onGround = false; p.ride = null; this.flapT = 0.25; sfx.jump(); this.burst(p.x + PW / 2, p.y + PH + 2, 4, '#ffb070', 50, 0.3, 0); }
    p.vy = Math.min(input.down ? 420 : 230, p.vy + grav * 0.48 * dt);
    this.fireCd = (this.fireCd || 0) - dt;
    if (input.dashPressed && this.fireCd <= 0) {
      this.fireCd = 0.28; sfx.dash(); this.flags.add('fire');
      this.ents.push({ t: 'shot', kind: 'fire', friendly: true, x: p.x + (p.face > 0 ? PW + 10 : -22), y: p.y - 2, w: 12, h: 8, vx: 300 * p.face, life: 0.9 });
    }
    this.flapT = Math.max(0, (this.flapT || 0) - dt);
    if (Math.random() < 0.35) this.parts.push({ x: p.x + PW / 2 - p.face * 14, y: p.y + 4, vx: -p.face * 30, vy: 10, life: 0.4, max: 0.4, color: Math.random() < 0.5 ? '#ff7a2a' : '#ffd34a', grav: -30, size: 1 });
  }

  // arenas: once the walls close, falls respawn you inside and rewinds can't carry you back out
  lockArena(trigX) {
    this.talk.clear();
    this.cp = { x: trigX + 6, y: 14 * TS - PH };
    this.recN = 0;
    this.lastSafe = null;   // a court win must not put you back outside the locked walls (THE MARKET's floor never counts as safe ground)
    for (const f of this.ents) if (f.t === 'flag') f.on = false;
  }

  // ---------- the finale: walk 2021 you to the stall ----------
  updEscort(dt) {
    const E = this.escort, p = this.p, KL = this.L.kidLines;
    if (E.done) return;
    if (!E.active) {
      if (p.x <= E.trig) return;
      E.active = true;
      this.walls = [{ x: E.trig - 2 * TS, y: 0, w: TS, h: this.pxH, open: false, wall: true, label: 'STAY WITH 2021 YOU' }, { x: E.trig + 52 * TS, y: 0, w: TS, h: this.pxH, open: false, wall: true }];
      this.boxes.push(...this.walls);
      this.lockArena(E.trig);
      this.kid = { x: E.trig - TS + 2, y: 14 * TS - PH, st: 'walk', t: 0, anim: 0, alpha: 0, start: E.trig - TS + 2, said: new Set(), ln: 0 };
      this.flags.add('escort');
      this.ui.toast('That kid… is you. 2021 you. Get him to the stall without falling for anything.');
      this.ui.music && this.ui.music('finale');
      this.say(this.kid, KL.start[0], 2.6);
      return;
    }
    const K = this.kid;
    K.alpha = Math.min(1, K.alpha + dt * 1.5);
    const threat = (e) => !e.dead && (((e.t === 'egg' || e.t === 'tg' || e.t === 'dm') && e.alive !== false && !(p.possess && p.possess.e === e)) || e.t === 'fake');
    if (K.st === 'walk') {
      K.x += 30 * dt; K.anim += dt;
      K.t += dt; if (K.t > 6 && K.ln < KL.start.length - 1) { K.t = 0; K.ln++; this.say(K, KL.start[K.ln], 2.6); }
      for (const e of this.ents) {
        if (!threat(e) || e.x < K.x - 20) continue;
        const ahead = e.x - (K.x + PW);
        if (ahead < 44 && ahead > -12 && !K.said.has(e)) { K.said.add(e); this.say(K, KL[e.t] || KL.egg, 2.2); }
        if (K.x < e.x + e.w && K.x + PW > e.x && K.y < e.y + e.h + 6 && K.y + PH > e.y - 6) {
          K.st = 'scammed'; K.t = 1.8; sfx.scam(); this.shake = 0.25;
          this.say(K, KL.scammed[(Math.random() * KL.scammed.length) | 0], 1.8);
          this.burst(K.x + 5, K.y + 7, 20, '#b04cff', 120, 0.6, 50);
          break;
        }
      }
      // threats that died while he was looking at them get a thank-you
      for (const e of K.said) if (e.dead && !e.thanked) { e.thanked = true; this.say(K, KL.saved[(Math.random() * KL.saved.length) | 0], 2); }
      const st = this.ents.find((e) => e.t === 'stall');
      if (st && K.x >= st.x - 24) { K.st = 'wait'; this.say(K, 'Hey! Over here. Is this the place?', 3); for (const e of this.ents) if (e.t === 'shot') e.dead = true; }
    } else if (K.st === 'wait') {
      K.anim = 0;
      if (Math.abs(p.x - K.x) < 70) { K.st = 'talk'; K.t = 0.4; K.line = -1; p.face = K.x > p.x ? 1 : -1; }
    } else if (K.st === 'scammed') {
      K.t -= dt; K.alpha = Math.max(0.15, K.t / 1.8);
      if (K.t <= 0) { K.st = 'walk'; K.x = K.start; K.t = 0; K.said.clear(); K.alpha = 0; this.say(K, KL.retry, 2); }
    } else if (K.st === 'talk') {
      K.t -= dt;
      if (K.t <= 0) {
        K.line++;
        const F = this.L.finale;
        if (K.line < F.length) { const [who, txt] = F[K.line]; this.say(who === 'kid' ? K : p, txt, 2.6); K.t = 2.8; }
        else {
          K.st = 'gone'; E.done = true; sfx.win(); this.ui.music && this.ui.music('level');
          this.burst(K.x + 5, K.y + 7, 50, '#ffffff', 160, 1, 0); this.burst(K.x + 5, K.y + 7, 30, '#f7931a', 120, 0.9, 0);
          for (const w of this.walls) w.open = true;
          const st = this.ents.find((e) => e.t === 'stall'); if (st) st.hidden = false;
          this.ui.toast('2021 you made it. So did you.');
        }
      }
    }
  }
  // scammers-only doors: refused (flash, ACCESS DENIED, buzzer, a small knock-back; at most once per 0.8 s) and let in (once per door)
  doorDeny(b, p) {
    if (this.time - (b.denyAt ?? -9) < 0.8) return;
    b.denyAt = this.time; b.flashTo = this.time + 0.25;
    this.float(b.x - 20, b.y + 8, 'ACCESS DENIED', '#ff7a88'); sfx.denied();
    p.vx = p.x + PW / 2 < b.x + b.w / 2 ? -60 : 60;
  }
  doorPass(b) {
    this.flags.add('scamdoor');
    if (b.granted) return;
    b.granted = true; b.blinkTo = this.time + 0.6;
    this.float(b.x - 60, b.y - 4, 'ACCESS GRANTED · WELCOME BACK, SCAMMER', '#7dffb0'); sfx.granted();
  }
  // one line at a time (talk.js). The Academy's coach and the locked arenas keep their own timing: straight to the voice.
  speak(...lines) {
    if (this.demo) return;
    if (this.L.lessons || (this.walls && !this.walls[0].open)) { const l = lines[0]; if (l.start) l.start(); if (this.ui.say) this.ui.say(l.who, l.text); return; }
    this.talk.talk(lines);
  }
  // the line for the caption strip: the current one, once its speaker's bubble is out of range (none in Time Attack)
  caption() { const c = this.talk.cur; return c && !this.quiet && !(c.src && c.src.near && !c.src.dead) ? c : null; }
  say(who, text, t = 2.2) { who.speech = { text, t }; this.ui.say && this.ui.say(who === this.p ? 'me' : 'kid', text); }

  // the loose end of WiseOne's kente scarf: seven links that follow each other, pushed back by speed and down by weight
  drawScarf(g, spr, face, cx, cy) {
    const p = this.p, back = face === 'r' ? -1 : 1, K = ['#f2b705', '#1f8a48', '#d0202e', '#f2b705', '#2a1420'], N = 8;
    const ax = p.x + PW / 2 + (spr.neck ? spr.neck[0] : 0) + (back > 0 ? -1 : 0), ay = p.y + PH + 2 + (spr.neck ? spr.neck[1] : -20), T = (this.scarf ||= Array.from({ length: N }, () => [ax, ay]));
    if (Math.abs(T[0][0] - ax) + Math.abs(T[0][1] - ay) > 48) for (const q of T) { q[0] = ax; q[1] = ay; }
    T[0][0] = ax; T[0][1] = ay;
    const sp = Math.min(1, Math.abs(p.vx) / 130);
    for (let i = 1; i < N; i++) {
      const a = T[i - 1], q = T[i]; q[0] += back * (0.25 + sp * 1.5) + Math.sin(this.time * 6 - i * 0.9) * 0.12; q[1] += 1.15 - sp * 0.5 - Math.max(-1, Math.min(1.6, p.vy / 260));
      const dx = q[0] - a[0], dy = q[1] - a[1], d = Math.hypot(dx, dy) || 1; if (d > 2) { q[0] = a[0] + dx / d * 2; q[1] = a[1] + dy / d * 2; }
    }
    for (let pass = 0; pass < 2; pass++) for (let i = 1; i < N; i++) { const x = Math.round(T[i][0] - cx), y = Math.round(T[i][1] - cy + Math.sin(this.time * (4 + sp * 10) - i * 0.85) * i * (0.16 + sp * 0.2)); if (!pass) { g.fillStyle = '#1c1020'; g.fillRect(x - 1, y - 1, 4, 5); } else { g.fillStyle = K[i % 5]; g.fillRect(x, y, 2, 3); } }
  }
  poseOf() {
    const p = this.p;
    if (p.dashT > 0) return 'dash';
    if (p.pound) return 'pound';
    if (p.wall && p.vy > 0) return 'wall';
    if (!p.onGround) return p.vy < 0 ? 'jump' : 'fall';
    if (Math.abs(p.vx) > 10) return RUN8[Math.floor(p.anim * 3.6) % 8];
    return (this.time * 1.4) % 2 < 1 ? 'stand' : 'stand2';
  }
  solidAt(px, py) { return this.tileAt(px, py) === 1; }
  breakFud(tx, ty) {
    const k = ty * this.w + tx;
    if (!this.fud.has(k)) return false;
    this.fud.delete(k); this.solid[k] = 0;
    sfx.smash(); this.shake = Math.max(this.shake, 0.2);
    for (let i = 0; i < 14; i++) this.parts.push({ x: tx * TS + Math.random() * 16, y: ty * TS + Math.random() * 16, vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 120, life: 0.7, max: 0.7, color: i % 3 ? '#a8743a' : '#ff2f45', grav: 500, size: 2 });
    this.float(tx * TS - 4, ty * TS, 'Lie smashed', '#ffb070');
    return true;
  }
  poundLand() {
    const p = this.p;
    p.pound = 0; this.shake = 0.3; this.hitstop = 0.04; sfx.pound(); this.flags.add('pound');
    if (this.mboss) this.mboss.pound();
    this.rings.push({ x: p.x + PW / 2, y: p.y + PH, r: 4, life: 0.35 });
    this.burst(p.x + PW / 2, p.y + PH, 14, '#ffffff', 120, 0.35, 300);
    for (const e of this.ents) {
      if (e.dead || !(e.t === 'egg' || e.t === 'dm' || e.t === 'tg')) continue;
      if (Math.abs(e.x + e.w / 2 - (p.x + PW / 2)) < 44 && Math.abs(e.y + e.h - (p.y + PH)) < 26) this.stomp(e, 'SHOOK', true);
    }
  }

  collideX(p) {
    const top = p.y + 1, bot = p.y + PH - 1;
    if (p.dashT > 0 && p.vx) {
      const ex = p.vx > 0 ? p.x + PW : p.x - 1, tx = Math.floor(ex / TS);
      let broke = false;
      for (const yy of [top, (top + bot) / 2, bot]) broke = this.breakFud(tx, Math.floor(yy / TS)) || broke;
    }
    if (p.vx > 0) {
      const ex = p.x + PW;
      if (this.tileAt(ex, top) === 1 || this.tileAt(ex, bot) === 1 || this.tileAt(ex, (top + bot) / 2) === 1) { p.x = Math.floor(ex / TS) * TS - PW; p.vx = 0; }
    } else if (p.vx < 0) {
      if (this.tileAt(p.x, top) === 1 || this.tileAt(p.x, bot) === 1 || this.tileAt(p.x, (top + bot) / 2) === 1) { p.x = (Math.floor(p.x / TS) + 1) * TS; p.vx = 0; }
    }
    for (const b of this.boxes) {
      if (b.open) continue;
      if (b.scam && (p.possess || this.nerf)) { if (p.possess && p.x < b.x + b.w && p.x + PW > b.x) this.doorPass(b); continue; }   // no dash this year (lost THE COURT): scam doors stand open
      if (p.x < b.x + b.w && p.x + PW > b.x && p.y < b.y + b.h && p.y + PH > b.y) {
        if (b.scam) this.doorDeny(b, p);
        if (p.x + PW / 2 < b.x + b.w / 2) p.x = b.x - PW; else p.x = b.x + b.w;
        p.vx = 0; b.touch = 0.15;
      }
    }
  }
  collideY(p, prevBottom) {
    const l = p.x + 1, r = p.x + PW - 1;
    if (p.vy > 0) {
      const by = p.y + PH;
      if (p.pound || (p.dashT > 0 && p.dy > 0)) { let b = this.breakFud(Math.floor(l / TS), Math.floor(by / TS)); b = this.breakFud(Math.floor(r / TS), Math.floor(by / TS)) || b; }
      for (const sx of [l, r]) {
        const t = this.tileAt(sx, by);
        if (t === 1 || (t === 2 && prevBottom <= Math.floor(by / TS) * TS + 1)) {
          p.y = Math.floor(by / TS) * TS - PH; p.vy = 0; p.onGround = true; break;
        }
      }
      if (!p.onGround) for (const pl of this.plats) {
        if (pl.st === 'gone' || pl.st === 'popped' || (pl.t === 'block' && !pl.on) || pl.w <= 0) continue;
        if (r > pl.x && l < pl.x + pl.w && prevBottom <= pl.y - pl.dy + 2 && by >= pl.y) {
          p.y = pl.y - PH; p.vy = 0; p.onGround = true; p.ride = pl; this.stoodOn(pl); break;
        }
      }
    } else if (p.vy < 0) {
      // corner correction: a jump that clips a ceiling corner by up to 4 px slides past it instead of bonking
      const hl = this.tileAt(l, p.y) === 1, hr = this.tileAt(r, p.y) === 1;
      if (hl !== hr) for (let k = 1; k <= 4; k++) {
        const nx = p.x + (hl ? k : -k), free = (x) => this.tileAt(x, p.y) !== 1 && this.tileAt(x, p.y + PH / 2) !== 1 && this.tileAt(x, p.y + PH - 1) !== 1;
        if (free(nx + 1) && free(nx + PW - 1)) { p.x = nx; break; }
      }
      for (const sx of [p.x + 1, p.x + PW - 1]) if (this.tileAt(sx, p.y) === 1) { p.y = (Math.floor(p.y / TS) + 1) * TS; p.vy = 0; break; }
    }
    for (const b of this.boxes) {
      if (b.open || (b.scam && (p.possess || this.nerf))) continue;
      if (p.x < b.x + b.w && p.x + PW > b.x && p.y < b.y + b.h && p.y + PH > b.y) {
        if (p.vy >= 0 && prevBottom <= b.y + 2) { p.y = b.y - PH; p.vy = 0; p.onGround = true; }
        else if (p.vy < 0) { p.y = b.y + b.h; p.vy = 0; }
      }
    }
  }

  stoodOn(pl) {
    if (pl.t === 'rug' && pl.st === 'idle' && pl.lie) { pl.st = 'shake'; pl.tm = 0.05; sfx.scam(); this.float(pl.x - 24, pl.y - 12, 'TOO GOOD TO BE TRUE', '#ffd34a'); return; }
    if (pl.t === 'rug' && pl.st === 'idle') { pl.st = 'shake'; pl.tm = 0.42; sfx.creak(); }
    if (pl.t === 'pump' && pl.st === 'idle') { pl.st = 'rise'; sfx.pump(); }
    if (pl.t === 'balloon' && pl.st === 'idle') { pl.st = 'wobble'; pl.tm = 0.55; }
  }
  updPlat(pl, dt, beat) {
    const x0 = pl.x, y0 = pl.y;
    switch (pl.t) {
      case 'ghost': pl.reveal = Math.max(0, pl.reveal - dt); break;
      case 'block': {
        const on = (beat + pl.phase) % 2 === 0;
        if (on !== pl.on) { pl.on = on; if (!on && this.p.ride === pl) this.p.ride = null; }
        break;
      }
      case 'rug':
        if (pl.st === 'shake') { pl.tm -= dt; if (pl.tm <= 0) { pl.st = 'fall'; pl.vy = 0; } }
        else if (pl.st === 'fall') { pl.vy += 900 * dt; pl.y += pl.vy * dt; if (pl.y > this.pxH + 40) { pl.st = 'gone'; pl.tm = 2.4; } }
        else if (pl.st === 'gone') { pl.tm -= dt; if (pl.tm <= 0 && !this.overlapsP(pl.ox, pl.oy - 4, pl.w, pl.h + 8)) { pl.st = 'idle'; pl.x = pl.ox; pl.y = pl.oy; } }
        break;
      case 'pump':
        if (pl.st === 'rise') { pl.y -= 105 * dt; if (pl.y <= pl.oy - 5 * TS) { pl.y = pl.oy - 5 * TS; pl.st = 'top'; pl.tm = 0.45; } }
        else if (pl.st === 'top') { pl.tm -= dt; if (pl.tm <= 0) { pl.st = 'dump'; sfx.dump(); } }
        else if (pl.st === 'dump') { pl.y += 340 * dt; if (pl.y >= pl.oy) { pl.y = pl.oy; pl.st = 'cool'; pl.tm = 0.7; this.shake = Math.max(this.shake, 0.15); } }
        else if (pl.st === 'cool') { pl.tm -= dt; if (pl.tm <= 0) pl.st = 'idle'; }
        break;
      case 'balloon':
        pl.y = pl.oy + Math.sin(this.time * 2 + pl.ox) * 2;
        if (pl.st === 'wobble') { pl.tm -= dt; if (pl.tm <= 0) { pl.st = 'popped'; pl.tm = 3; sfx.pop(); this.burst(pl.x + 16, pl.y, 14, '#ffffff', 90, 0.4, 100); } }
        else if (pl.st === 'popped') { pl.tm -= dt; if (pl.tm <= 0 && !this.overlapsP(pl.ox, pl.oy - 8, pl.w, pl.h + 8)) pl.st = 'idle'; }
        break;
      case 'mover':
        pl.ph += dt; pl.x = pl.ox + Math.sin(pl.ph * 1.6) * 34;
        break;
    }
    pl.dx = pl.x - x0; pl.dy = pl.y - y0;
  }
  overlapsP(x, y, w, h) { const p = this.p; return p.x < x + w && p.x + PW > x && p.y < y + h && p.y + PH > y; }

  updEnts(dt) {
    const p = this.p;
    for (const e of this.ents) {
      if (e.dead && e.respawn && !p.possess && (e.rt = (e.rt || 0) + dt) > 2.5) {   // back at its post
        e.dead = false; e.alive = true; e.rt = 0; e.x = e.sx; e.y = e.sy; if (e.t === 'egg') { e.vx = -28 * (this.fast ? (this.bear ? 1.4 : 1.5) : 1); e.lunge = false; } if (e.t === 'tg') e.cd = 1.5;
        this.burst(e.x + e.w / 2, e.y + e.h / 2, 10, '#ff6a7a', 60, 0.4, 0);
      }
      if (e.dead) continue;
      if (e.respawn && !e.psst && this.psstOn && !this.demo && !p.possess && Math.abs(p.x - e.x) < 5 * TS && Math.abs(p.y - e.y) < 5 * TS) e.psst = this.time + 2.4;
      const touch = this.overlapsP(e.x, e.y, e.w, e.h);
      switch (e.t) {
        case 'coin': if (touch) { e.dead = true; this.coins++; this.weave.pend |= TH.COIN; sfx.coin(); this.burst(e.x + 4, e.y + 4, 4, '#ffd34a', 40, 0.3, 0); } break;
        case 'big': if (touch) { e.dead = true; this.coins += 10; this.weave.pend |= TH.COIN; sfx.big(); this.float(e.x, e.y, '+10 coins', '#ffd34a'); this.burst(e.x + 6, e.y + 6, 12, '#ffd34a', 80, 0.5, 100); } break;
        case 'note': if (touch) { e.dead = true; this.coins++; this.notes++; sfx.note(this.notes); this.float(e.x, e.y, '♪', '#ff5fa2'); } break;
        case 'token': if (touch) {
          e.dead = true; this.tokens++; sfx.big(); this.float(e.x, e.y, `Grandma ${this.tokens}/5`, '#ffd34a');
          if (this.tokens === 5) { this.coins += 15; this.ui.toast('DOPE GRANDMA competition won! +15 coins'); }
        } break;
        case 'heart': if (touch && p.vibes < this.maxVibes) { e.dead = true; p.vibes++; sfx.heart(); this.float(e.x, e.y, '+1 vibe', '#ff5c7a'); } break;
        case 'fake': if (touch) {
          e.dead = true;
          const lost = Math.min(this.coins, Math.max(5, Math.ceil(this.coins * 0.3)));
          this.coins -= lost; sfx.scam(); this.shake = 0.3;
          this.float(e.x - 10, e.y - 6, lost ? `-${lost} coins` : 'nothing to drain', '#ff5fa2');
          const took = this.kid && this.kid.st === 'walk';
          this.ui.toast(took ? this.L.kidLines.took : 'PHISHING LINK! You clicked it… coins drained.');
          if (took && this.ui.say) this.ui.say('me', this.L.kidLines.took);
          this.burst(e.x + 4, e.y + 4, 16, '#b04cff', 120, 0.6, 50);
        } break;
        case 'real':
          if (touch) {
            e.dead = true; this.realDrop = 'claimed'; this.coins += 50; sfx.big(); sfx.nft(); this.hitstop = 0.1; this.shake = 0.2;
            this.float(e.x - 16, e.y - 10, 'IT WAS REAL. +50 coins', '#ffe27a');
            this.ui.toast(e.verified ? 'Verified with the Seal, then claimed. That is the way. THE REAL GIFT card added to your Gallery.' : 'It was a REAL gift. You trusted it… this time. THE REAL GIFT card added to your Gallery.');
            this.burst(e.x + 5, e.y + 5, 40, '#ffd34a', 160, 0.9, 40);
          } else if (!e.passed && p.x > e.x + 6 * TS && !this.realDrop) {
            e.passed = true; this.realDrop = 'resisted'; sfx.check();
            this.ui.toast('That gift was REAL. You walked past anyway. Badge: NEVER FELL FOR IT');
          }
          break;
        case 'flag': if (touch && !e.on) { for (const f of this.ents) if (f.t === 'flag') f.on = false; e.on = true; this.cp = { x: e.x, y: e.y + 15 - PH }; sfx.check(); this.float(e.x - 8, e.y - 8, 'CHECKPOINT', '#f7931a'); } break;
        case 'egg': this.updEgg(e, dt, touch); break;
        case 'dm': this.updDm(e, dt, touch); break;
        case 'tg': this.updTg(e, dt, touch); break;
        case 'shot':
          e.x += e.vx * dt; e.y += (e.vy || 0) * dt; if (e.g) e.vy += e.g * dt; e.life -= dt;
          if (e.friendly) { this.friendlyShot(e); if (!e.dead && (e.life <= 0 || this.tileAt(e.x + e.w / 2, e.y + e.h / 2) === 1)) e.dead = true; break; }
          if (e.life <= 0 || this.tileAt(e.x + e.w / 2, e.y + e.h / 2) === 1) e.dead = true;
          else if (touch) { e.dead = true; this.hurt(e.msg); }
          break;
        case 'npc': {
          const near = Math.abs(p.x - e.x) < 46 && Math.abs(p.y - e.y) < 30 && !(this.ui.cardLeft && this.ui.cardLeft() > 0);   // no speech under the year card: it starts, in full, once the card leaves
          e.near = near;
          if (near && !e.heard) {                  // each line once; then the bubble rests on the last one
            e.heard = true;
            this.speak(...e.d.lines.map((text, i) => ({
              who: 'npc_' + e.d.sprite, name: text.startsWith('WiseOne:') ? '' : e.d.name, text, src: e, x: e.x, dropped: () => { e.heard = false; },
              start: () => { e.line = i; if (e.d.gift && !e.gifted && i === 1) { e.gifted = true; this.coins += e.d.gift; sfx.big(); this.float(p.x - 10, p.y - 10, `A gift! +${e.d.gift} coins`, '#7fdbff'); } },
            })));
          }
          break;
        }
        case 'sign': e.near = Math.abs(p.x - e.x) < 40 && Math.abs(p.y - e.y) < 34; if (e.near && !e.read) { e.read = true; this.speak({ who: 'me', text: e.raw, show: e.text, src: e, x: e.x, first: !e.story, start: () => { e.told = true; }, dropped: () => { e.read = false; } }); } break;
        case 'gate': this.updGate(e, dt); break;
        case 'nft': if (touch) {
          e.dead = true; this.nfts.push(e.idx); sfx.nft(); this.hitstop = 0.06; this.weave.pend |= TH.GOLD;
          const n = (this.L.nfts || [])[e.idx];
          this.float(e.x - 20, e.y - 10, `LOST ARTWORK: ${n ? n.name : '?'}`, '#7fe8ff');
          this.ui.toast(`Lost artwork recovered: ${n ? n.name : ''} (${this.nfts.length}/${(this.L.nfts || []).length})`);
          this.burst(e.x + 6, e.y + 6, 26, '#7fe8ff', 130, 0.7, 60);
        } break;
        case 'canvas': case 'hoop': case 'blimp': stepSceneEnt(this, e, dt, touch); break;
        case 'bell':                                      // ring it: coins the first time, and everyone looks up
          e.swing = Math.max(0, e.swing - dt * 0.6);
          if (touch && e.swing < 0.45) { e.swing = 1; sfx.place(true); this.cheer = 2.2; if (!e.rung) { e.rung = true; for (let i = 0; i < 10; i++) this.ents.push({ t: 'scatter', x: e.x + 5, y: e.y + 4, w: 8, h: 8, vx: (i - 4.5) * 26, vy: -160 - (i % 3) * 30, life: 5, grace: 0.3 }); } }
          break;
        case 'vault': this.updVault(e, dt, touch); break;
        case 'scatter': {
          e.life -= dt; e.grace -= dt; if (e.life <= 0) { e.dead = true; break; }
          e.vy = Math.min(420, e.vy + 700 * dt); e.x += e.vx * dt;
          if (this.tileAt(e.x + (e.vx > 0 ? e.w : 0), e.y + 4) === 1) { e.vx = -e.vx * 0.7; e.x += e.vx * dt * 2; }
          const ny = e.y + e.vy * dt;
          if (e.vy > 0 && this.tileAt(e.x + 4, ny + e.h) === 1) { e.y = Math.floor((ny + e.h) / TS) * TS - e.h; e.vy = -Math.abs(e.vy) * 0.62; e.vx *= 0.85; } else e.y = ny;
          if (touch && e.grace <= 0) { e.dead = true; this.coins++; this.weave.pend |= TH.COIN; sfx.coin(); }
          break;
        }
        case 'msg': e.near = Math.abs(p.x - e.x) < 46 && Math.abs(p.y - e.y) < 40; e.anim = (e.anim || 0) + dt; break;
        case 'udoor': {
          const L = this.L.lessons && this.L.lessons[e.lesson];
          if (!e.open && L && this.flags.has(L.flag)) { e.open = true; sfx.check(); this.float(e.x - 6, e.y + 10, '✓ NICE', '#7dffb0'); this.burst(e.x + 6, e.y + 32, 16, '#7dffb0', 90, 0.5, 0); }
          if (e.open) e.lift = Math.min(1, (e.lift || 0) + dt * 2);
          break;
        }
        case 'stall':
          if (!e.hidden && touch && !this.done) { this.done = true; sfx.win(); this.ui.levelDone(this); }
          break;
      }
    }
    // tidy up now and then (every ~80 new entities, not at a fixed size: long years start with more than 200).
    // Scammers stay even when blocked: one that guards a door has to come back, or the door would lock you out for good.
    if (this.ents.length > (this.entMax ||= this.ents.length + 80)) { this.ents = this.ents.filter((e) => !e.dead || RESPAWNS.has(e.t)); this.entMax = this.ents.length + 80; }
  }

  // ---------- possession ----------
  contact(e, label, msg) {
    const p = this.p;
    if (p.possess || p.dead > 0) return;                       // fellow scammers think you're one of them
    if (p.dashT > 0) { this.possessStart(e); return; }          // dash INTO a scammer: take over their account
    if (this.stompable(e)) this.stomp(e, label); else this.hurt(msg);
  }
  possessStart(e) {
    const p = this.p;
    e.dead = true; e.alive = false; this.weave.pend |= TH.PURPLE;
    p.possess = { kind: e.t, t: e.t === 'dm' ? 5 : 6, max: e.t === 'dm' ? 5 : 6, cd: 0.3 };
    p.dashT = 0; p.pound = 0; p.vx *= 0.3; p.vy = Math.min(p.vy, 0) * 0.3;
    this.flags.add('possess_' + e.t);
    sfx.possess(); this.hitstop = 0.08; this.shake = 0.15;
    this.burst(p.x + PW / 2, p.y + PH / 2, 20, '#b04cff', 110, 0.5, 0);
    this.float(p.x - 18, p.y - 12, ['ACCOUNT TAKEN OVER', e.t === 'egg' ? 'walk in disguise' : e.t === 'dm' ? 'you can fly!' : 'fees fire back'].join(' · '), '#d9a0ff');
    // the first takeover of the session is an event: slow motion, a full-width stamp, a heavier sting, one voice line
    if (!SESSION.possess && !this.demo) {
      SESSION.possess = true;
      this.slowmo = SLOWMO; this.shake = 0.3;
      this.stamp = { text: 'ACCOUNT TAKEN OVER', color: '#d9a0ff', t: 0, max: 1.2 };
      this.burst(p.x + PW / 2, p.y + PH / 2, 40, '#d9a0ff', 170, 0.8, 0);
      sfx.takeover();
      this.speak({ who: 'me', name: 'You', text: TAKEOVER_LINE, first: true });
    }
  }
  possessEnd(blown) {
    const p = this.p, P = p.possess;
    if (!P) return;
    p.possess = null; p.vy = -240; p.canDash = true; p.airJump = 1; p.hurt = Math.max(p.hurt, 0.7);
    sfx.unpossess(); this.shake = 0.12;
    this.burst(p.x + PW / 2, p.y + PH / 2, 18, '#ffffff', 100, 0.4, 150);
    this.float(p.x - 14, p.y - 10, blown ? 'DISGUISE BLOWN' : 'LOGGED OUT', blown ? '#ff8a8a' : '#d9a0ff');
    if (!blown) {                            // a normal log-out: the nearest scammer works it out (task 4)
      let near = null, bd = SCAM_NEAR;
      for (const e of this.ents) if (isScammer(e) && Math.abs(e.y - p.y) < 120 && Math.abs(e.x - p.x) <= bd) { bd = Math.abs(e.x - p.x); near = e; }
      if (near) this.float(near.x - 26, near.y - 16, 'wait… that wasn\'t me', '#ffd0e0');
    }
  }
  possessMove(dt, input, grav) {
    const p = this.p, P = p.possess;
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    P.t -= dt; P.cd -= dt;
    p.dashT = 0; p.wall = 0;
    if (P.t <= 0 || (input.dashPressed && P.max - P.t > 0.2)) { this.possessEnd(false); return; }
    if (dir) p.face = dir;
    if (P.kind === 'dm') {                                     // fly freely
      const dy = (input.down ? 1 : 0) - (input.up || input.jump ? 1 : 0);
      const k = Math.min(1, dt * 9);
      p.vx += (dir * 125 - p.vx) * k; p.vy += (dy * 125 - p.vy) * k;
      return;
    }
    const run = P.kind === 'tg' ? 82 : 118, acc = p.onGround ? ACC : AIR_ACC;
    if (dir) { p.vx += dir * acc * dt; if (Math.abs(p.vx) > run) p.vx = Math.sign(p.vx) * run; }
    else if (p.onGround) { const f = FRIC * dt; p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f; }
    if (input.jumpPressed) p.buf = BUFFER; else p.buf -= dt;
    p.coyote = p.onGround ? COYOTE : p.coyote - dt;
    if (p.buf > 0 && p.coyote > 0) { p.vy = -JUMP * (P.kind === 'egg' ? 0.82 : 0.78); p.buf = 0; p.coyote = 0; p.onGround = false; p.ride = null; sfx.jump(); }
    const g = p.vy < 0 && !input.jump ? grav * CUT_GRAV : grav;
    p.vy = Math.min(FALL_MAX, p.vy + g * dt);
    if (P.kind === 'tg' && P.cd <= 0) {                        // the trader's "unlock fees" now fire at scammers
      P.cd = 0.55;
      this.ents.push({ t: 'shot', kind: 'fee', friendly: true, x: p.x + (p.face > 0 ? PW : -12), y: p.y + 3, w: 12, h: 7, vx: 190 * p.face, life: 1.6 });
      sfx.throw();
    }
  }
  friendlyShot(e) {
    for (const o of this.ents) {
      if (o.dead || !(o.t === 'egg' || o.t === 'dm' || o.t === 'tg')) continue;
      if (e.x < o.x + o.w && e.x + e.w > o.x && e.y < o.y + o.h && e.y + e.h > o.y) { e.dead = true; this.stomp(o, e.kind === 'fire' ? 'TORCHED' : 'RETURN TO SENDER', true); if (e.kind !== 'fire') this.flags.add('tgshot'); return; }
    }
    const tx = Math.floor((e.x + e.w / 2) / TS), ty = Math.floor((e.y + e.h / 2) / TS);
    if (this.breakFud(tx, ty)) { e.dead = true; if (e.kind !== 'fire') this.flags.add('tgshot'); }
  }

  stompable(e) {
    const p = this.p;
    return p.dashT > 0 || (p.vy > 30 && p.y + PH - e.y < 9);
  }
  stomp(e, label, noBounce) {
    const p = this.p;
    e.alive = false; e.dead = true;
    p.canDash = true; p.airJump = 1;
    if (!noBounce && p.dashT <= 0) { p.vy = -(this.inputJump ? STOMP_HELD : STOMP); p.pound = 0; p.sq = 1.3; }
    sfx.stomp(); this.hitstop = 0.035; this.shake = 0.12;
    const pts = [100, 200, 500, 1000][Math.min(3, this.combo)]; this.combo++; this.score += pts;
    this.float(e.x - 6, e.y - 8, label, '#7dffb0');
    this.float(e.x - 2, e.y - 18, this.combo > 1 ? `${pts} ×${this.combo}` : String(pts), this.combo > 2 ? '#ffd34a' : '#ffffff');
    if (label === 'BLOCKED' || label === 'REPORTED') this.flags.add('stomp');
    this.burst(e.x + e.w / 2, e.y + e.h / 2, 12, '#ffffff', 90, 0.4, 150);
  }
  // 2026: the scammers studied how you play and wait where they think you'll land
  predictLand() {
    const p = this.p, top = this.topHabit;
    const bias = top === 'dash' ? p.face * 60 : top === 'double' ? p.face * 34 : top === 'wall' ? -p.face * 20 : 0;
    return p.x + p.vx * (top === 'pound' ? 0.15 : 0.5) + bias;
  }
  updEgg(e, dt, touch) {
    const p = this.p;
    if (this.L.learn && p.dead <= 0 && !p.possess && !p.onGround && Math.abs(p.x - e.x) < 120 && Math.abs(p.y - e.y) < 90) {
      const tx = this.predictLand() - e.w / 2 + PW / 2;
      if (Math.abs(tx - e.x) > 3) e.vx = Math.sign(tx - e.x) * 78; e.lunge = true;
    } else if (e.lunge) { e.lunge = false; e.vx = Math.sign(e.vx || 1) * 28 * (this.fast ? 1.5 : 1); }
    e.x += e.vx * dt;
    const ahead = e.vx > 0 ? e.x + e.w + 1 : e.x - 1;
    if (this.tileAt(ahead, e.y + 4) === 1 || this.tileAt(ahead, e.y + e.h + 3) === 0) e.vx = -e.vx;
    e.anim = (e.anim || 0) + dt;
    if (touch) this.contact(e, 'BLOCKED', 'Fake handle!');
  }
  updDm(e, dt, touch) {
    const p = this.p;
    e.anim = (e.anim || 0) + dt;
    const aimX = this.L.learn ? this.predictLand() : p.x, aimY = this.L.learn ? p.y + p.vy * 0.25 : p.y;
    const dx = aimX - e.x, dy = aimY - e.y, d = Math.hypot(dx, dy) || 1;
    const sp = this.fast ? 50 : 34;
    if (d < 150 && p.dead <= 0 && !p.possess) { e.x += (dx / d) * sp * dt; e.y += (dy / d) * sp * dt; }
    else { e.x += (e.hx - e.x) * dt; e.y += (e.hy - e.y) * dt; }
    e.x = Math.max(e.hx - 110, Math.min(e.hx + 110, e.x));
    e.y += Math.sin(e.anim * 3) * 0.2;
    if (touch) this.contact(e, 'BLOCKED', 'Scam DM!');
  }
  updTg(e, dt, touch) {
    const p = this.p;
    e.face = p.x < e.x ? -1 : 1;
    e.cd -= dt;
    if (e.cd <= 0 && Math.abs(p.x - e.x) < 190 && Math.abs(p.y - e.y) < 60 && !p.possess) {
      e.cd = this.fast ? 1.8 : 2.6;
      this.ents.push({ t: 'shot', kind: 'fee', x: e.x + (e.face > 0 ? 12 : -12), y: e.y + 5, w: 12, h: 7, vx: 85 * e.face, life: 3.5, msg: "Paid an 'unlock fee'. Scammed!" });
      sfx.throw();
    }
    if (touch) this.contact(e, 'REPORTED', 'Fee scammer!');
  }
  updGate(e, dt) {
    if (e.open) { e.lift = Math.min(1, (e.lift || 0) + dt * 2); return; }
    const p = this.p;
    const near = Math.abs(p.x + PW / 2 - (e.x + e.w / 2)) < 18 && p.y + PH > e.y;
    e.msgT -= dt;
    if (near) {
      if (this.coins >= e.fee) {
        this.coins -= e.fee; e.open = true; sfx.pay();
        this.float(e.x - 14, e.y + 24, `-${e.fee} coins toll`, '#ffd34a');
        this.ui.toast(`Paid a ${e.fee}-coin toll`);
        this.burst(e.x + 6, e.y + 40, 14, '#ffd34a', 80, 0.5, 100);
      } else {
        e.wait += dt;
        if (e.msgT <= 0) { e.msgT = 2.2; this.float(e.x - 20, e.y + 10, `Need ${e.fee} coins`, '#ff8a8a'); }
        if (e.wait > 3.5) { e.wait = 0; e.fee = Math.max(1, Math.ceil(e.fee / 2)); this.ui.toast(`Toll dropped! Now ${e.fee} coins`); sfx.check(); }
      }
    } else e.wait = Math.max(0, e.wait - dt);
  }

  updBoss(dt) {
    const B = this.boss, p = this.p;
    if (B.beaten) return;
    if (!B.active) {
      if (p.x > B.trig) {
        B.active = true;
        this.walls = [{ x: B.trig - 3 * TS, y: 0, w: TS, h: this.pxH, open: false, wall: true, label: 'LOCKED IN UNTIL THE SPACE ENDS' }, { x: B.trig + 39 * TS, y: 0, w: TS, h: this.pxH, open: false, wall: true }];
        this.boxes.push(...this.walls);
        this.lockArena(B.trig);
        this.ui.toast('THE SPACE is live. Hit the mics to tell your side!');
        this.ui.say && this.ui.say('boss', BOSS_LINES.live);
        sfx.boss(); this.ui.music('boss');
      }
      return;
    }
    B.t += dt;
    const left = B.trig - 2 * TS + 24, right = B.trig + 38 * TS - 24;
    B.x = (left + right) / 2 + Math.sin(B.t * 0.7) * (right - left) / 2 - 15;
    B.y = 70 + Math.sin(B.t * 1.9) * 6;
    if (B.flash > 0) B.flash -= dt;
    B.cd -= dt;
    if (B.cd <= 0) {
      B.cd = [1.05, 0.85, 0.65][3 - B.hp] || 0.65;
      this.ents.push({ t: 'shot', kind: 'bubble', x: B.x + 8 + Math.random() * 14, y: B.y + 24, w: 14, h: 9, vx: (Math.random() - 0.5) * 40, vy: 40, g: 260, life: 4, msg: 'Accused on a Space!' });
    }
    if (!B.mic) {
      const xs = [6, 18, 30];
      B.mic = { x: B.trig + xs[B.micI % 3] * TS + 4, y: 13 * TS + 2, w: 8, h: 14 };
    } else if (this.overlapsP(B.mic.x, B.mic.y, B.mic.w, B.mic.h)) {
      if (p.vy > 0 && p.y + PH - B.mic.y < 10) {
        B.hp--; B.micI++; B.mic = null; B.flash = 0.4;
        p.vy = -STOMP_HELD; sfx.mic(); this.shake = 0.35; this.hitstop = 0.06;
        const q = BOSS_LINES.quotes[2 - B.hp]; if (q) { this.float(p.x - 20, p.y - 14, `"${q}"`, '#ffffff'); this.ui.say && this.ui.say('me', q); }
        if (B.hp <= 0) {
          B.beaten = true; this.ui.music('level');
          this.burst(B.x + 15, B.y + 12, 60, '#b05cff', 180, 1, 120);
          this.burst(B.x + 15, B.y + 12, 30, '#ffffff', 140, 0.8, 120);
          for (const w of this.walls) w.open = true;
          for (const e of this.ents) if (e.t === 'shot') e.dead = true;
          const st = this.ents.find((e) => e.t === 'stall'); if (st) st.hidden = false;
          this.ui.toast('The Space ended. The real ones knew.');
          sfx.win();
        }
      }
    }
  }

  // The Impersonator: a fake WiseOne replaying your exact path 1.4 s behind you
  updImp(dt) {
    const p = this.p;
    if (this.impTrig !== undefined && !this.imp && p.x > this.impTrig) {
      this.imp = { stun: 0, vis: false };
      this.ui.toast('A fake WiseOne is copying your every move. Keep moving!'); sfx.boss();
    }
    const I = this.imp;
    if (!I) return;
    if (this.boss && this.boss.active) { I.vis = false; return; }
    if (I.stun > 0) { I.stun -= dt; I.vis = false; return; }
    if (this.recN <= IMP_DELAY) { I.vis = false; return; }
    const i = ((this.recHead - 1 - IMP_DELAY + REC_N * 2) % REC_N) * 7, r = this.rec;
    I.x = r[i]; I.y = r[i + 1]; I.face = r[i + 4]; I.pose = r[i + 6]; I.vis = true;
    if (p.dead > 0 || p.hurt > 0) return;
    if (this.overlapsP(I.x + 1, I.y + 2, PW - 2, PH - 3)) {
      if (p.dashT > 0 || (p.vy > 30 && p.y + PH - I.y < 9)) {
        I.stun = 2.5; if (p.dashT <= 0) p.vy = -STOMP_HELD; p.canDash = true;
        sfx.stomp(); this.hitstop = 0.05; this.float(I.x - 14, I.y - 8, 'FAKE BLOCKED', '#ff7ad9');
        this.burst(I.x + 5, I.y + 7, 18, '#b04cff', 110, 0.5, 100);
      } else this.hurt('Your impersonator!');
    }
  }

  // Bull / bear market cycle: bull = low gravity, bear = falling red candles
  updMarket(dt) {
    const M = this.market;
    M.t += dt;
    const bull = Math.floor(M.t / 7) % 2 === 0;
    if (bull !== M.bull || M.t === dt) {
      M.bull = bull;
      this.ui.toast(bull ? 'BULL RUN! Low gravity. Jump for the moon' : 'BEAR MARKET. Red candles falling!');
      bull ? sfx.bull() : sfx.bear();
    }
    M.candleT -= dt;
    if (M.candleT <= 0) {
      M.candleT = 0.45;
      const o = M.price;
      M.price = Math.max(8, Math.min(92, M.price + (M.bull ? 1 : -1) * (2 + Math.random() * 5) + (Math.random() - 0.5) * 6));
      M.candles.push({ o, c: M.price }); if (M.candles.length > 26) M.candles.shift();
    }
    if (!M.bull && M.t % 7 > 1) { M.dropT -= dt; if (M.dropT <= 0) { M.dropT = 0.9; this.spawnCandle(); } }
  }
  spawnCandle() {
    const x = this.p.x + this.p.vx * 0.6 + (Math.random() - 0.4) * 150;
    let gy = this.pxH;
    for (let ty = 0; ty < this.h; ty++) if (this.solid[ty * this.w + Math.floor(x / TS)] === 1) { gy = ty * TS; break; }
    this.ents.push({ t: 'shot', kind: 'candle', x, y: this.cam.y - 20, w: 6, h: 14, vx: 0, vy: 30, g: 420, life: 4, warnY: gy, msg: 'Red candle!' });
  }

  hurt(msg) {
    const p = this.p;
    if (p.hurt > 0 || p.dead > 0) return;
    if (p.possess) { this.possessEnd(true); return; }
    this.weave.pend |= TH.RED; this.hits++;
    if (!this.L.lessons) this.scatter(Math.min(this.coins, 12));
    p.vibes--; p.hurt = 1.2; p.vy = -230; p.vx = -p.face * 120;
    this.shake = 0.3; sfx.hurt();
    this.float(p.x - 14, p.y - 10, msg || 'Ouch', '#ff6a6a');
    if (p.vibes <= 0) this.die('hit');
  }
  scatter(n) {
    if (n <= 0) return;
    const p = this.p; this.coins -= n; sfx.scam();
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (0.15 + 0.7 * (i / Math.max(1, n - 1))) + (Math.random() - 0.5) * 0.3, sp = 120 + Math.random() * 80;
      this.ents.push({ t: 'scatter', x: p.x + PW / 2 - 4, y: p.y + 2, w: 8, h: 8, vx: -Math.cos(a) * sp, vy: -Math.sin(a) * sp, life: 3, grace: 0.45 });
    }
    this.float(p.x - 18, p.y - 24, `-${n} coins! grab them back`, '#ffd34a');
  }
  fall() { this.hits++; this.p.vibes = 0; this.weave.pend |= TH.RED; this.die('fall'); }
  die(cause = 'fall') {
    const p = this.p;
    if (p.dead > 0) return;
    this.deathCause = cause;
    p.dead = 1.3; this.deaths++; sfx.die();
    this.burst(p.x + PW / 2, Math.min(p.y, this.pxH - 10), 24, '#f7931a', 120, 0.7, 200);
  }
  // won THE COURT: back where you fell (last safe ground), 1 vibe, a moment of safety
  // the music the world should be playing right now (after THE COURT, a boss or the finale is still on)
  arenaMusic() {
    const M = this.mboss, B = this.boss, E = this.escort;
    if (M && M.active && !M.beaten) return 'market';
    if (B && B.active && !B.beaten) return 'boss';
    if (E && E.active && !E.done) return 'finale';
    return 'level';
  }
  gulagWin() {
    const p = this.p, s = this.lastSafe || this.cp;
    this.inGulag = false; p.possess = null;
    p.x = s.x; p.y = s.y; p.vx = p.vy = 0; p.vibes = 1; p.hurt = 2; p.dead = 0; p.ride = null; p.pound = 0; p.dashT = 0;
    this.recN = 0; this.weave.pend |= TH.ORANGE; this.flags.add('gulag');
    this.float(p.x - 24, p.y - 16, 'NAME RECOVERED', '#7dffb0');
  }
  respawn() {
    const p = this.p;
    p.possess = null;
    p.x = this.cp.x; p.y = this.cp.y; p.vx = p.vy = 0; p.vibes = this.maxVibes; p.hurt = 1; p.dead = 0; p.ride = null; p.pound = 0; p.dashT = 0;
    this.recN = 0;
    this.coins = Math.floor(this.coins * 0.9);
  }

  // per-frame (not fixed-step) stuff: particles, text, camera, death timer
  frame(dt) {
    const p = this.p;
    if (p.dead > 0) {
      p.dead -= dt;
      if (p.dead <= 0) {
        // THE COURT: your last heart knocked out by a scammer or hazard sends you to streetball, once per attempt
        if (this.deathCause === 'hit' && !this.gulagUsed && !this.L.lessons && !this.dragon && this.ui.gulag) { this.gulagUsed = true; p.dead = 0.0001; this.inGulag = true; this.ui.gulag(this); }
        else this.respawn();
      }
    }
    if (this._nerfMsg) this._nerfMsg = Math.max(0, this._nerfMsg - dt);
    const R = this.watcher;                // the rooftop fake you: within 8 tiles he glitches hard for 0.3 s and is gone for the level
    if (R && R.st === 'watch' && !this.demo && p.x + PW / 2 > R.x - 8 * TS) { R.st = 'glitch'; R.t = 0; sfx.static(); }
    else if (R && R.st === 'glitch' && (R.t += dt) > 0.3) R.st = 'gone';
    p.sq += (1 - p.sq) * Math.min(1, dt * 14);
    p.anim += dt * (Math.abs(p.vx) / 40 + 1);
    if (p.onGround && Math.abs(p.vx) > 90 && !p.possess && (this.dustT = (this.dustT || 0) + dt) > 0.11) { this.dustT = 0; this.burst(p.x + PW / 2 - p.face * 4, p.y + PH, 2, this.L.theme.dust || '#ffffff', 22, 0.35, 20); }
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const q = this.parts[i];
      q.life -= dt; if (q.life <= 0) { this.parts[i] = this.parts[this.parts.length - 1]; this.parts.pop(); continue; }
      q.vy += q.grav * dt; q.x += q.vx * dt; q.y += q.vy * dt;
    }
    for (const w of [this.p, this.kid]) if (w && w.speech) { w.speech.t -= dt; if (w.speech.t <= 0) w.speech = null; }
    for (let i = this.texts.length - 1; i >= 0; i--) { const t = this.texts[i]; t.t -= dt; t.y -= 18 * dt; if (t.t <= 0) this.texts.splice(i, 1); }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);
    for (let i = this.trail.length - 1; i >= 0; i--) { this.trail[i].life -= dt; if (this.trail[i].life <= 0) this.trail.splice(i, 1); }
    for (let i = this.rings.length - 1; i >= 0; i--) { const r = this.rings[i]; r.life -= dt; r.r += dt * 160; if (r.life <= 0) this.rings.splice(i, 1); }
    this.ambient(dt);
    const L = this.L;
    this.windOn = !!(L.wind && p.x > L.wind[0] && p.x < L.wind[1]);
    if (this.windOn && Math.random() < 0.6) this.parts.push({ x: this.cam.x + this.vw + 4, y: Math.random() * 230 + 20, vx: -260 - Math.random() * 80, vy: 0, life: 1.6, max: 1.6, color: Math.random() < 0.3 ? '#ffd34a' : '#ffffff', grav: 0, size: 1, streak: true });
  }

  ambient(dt) {
    const kind = this.L.theme.amb, vw = this.vw || 480;
    if (!kind) return;
    const cx = this.cam.x, cy = this.cam.y;
    for (let i = this.amb.length - 1; i >= 0; i--) {
      const a = this.amb[i];
      a.life -= dt * 0.25; a.x += a.vx * dt; a.y += a.vy * dt;
      if (kind === 'fire') { a.vx += (Math.random() - 0.5) * 40 * dt; a.vy += (Math.random() - 0.5) * 40 * dt; }
      if (a.life <= 0 || a.x < cx - 40 || a.x > cx + vw + 40 || a.y > cy + 280 || a.y < cy - 40) this.amb.splice(i, 1);
    }
    const max = kind === 'matrix' ? 40 : 26;
    while (this.amb.length < max) {
      const a = { x: cx + Math.random() * vw, y: cy + Math.random() * 240, vx: 0, vy: 0, life: 1 + Math.random() * 2, s: 1, c: '#fff' };
      if (kind === 'fire') { a.c = '#ffd27a'; a.glow = true; a.vx = (Math.random() - 0.5) * 10; a.vy = -4; }
      else if (kind === 'confetti') { a.c = ['#7fdbff', '#ffffff', '#2c7be5'][(Math.random() * 3) | 0]; a.vy = 12 + Math.random() * 10; a.vx = 6; a.s = 2; }
      else if (kind === 'sparks') { a.c = '#ff5fa2'; a.vy = -10 - Math.random() * 10; a.glow = Math.random() < 0.3; }
      else if (kind === 'pollen') { a.c = '#fffbe0'; a.vx = 10 + Math.random() * 8; a.vy = 3; }
      else if (kind === 'blocks') { a.c = '#5b8cff'; a.vy = -8 - Math.random() * 6; a.s = 2; }
      else if (kind === 'matrix') { a.c = Math.random() < 0.2 ? '#bfffd8' : '#39ff88'; a.vy = 60 + Math.random() * 60; a.tall = 3; a.y = cy - 10 + Math.random() * 120; }
      this.amb.push(a);
    }
  }

  // ---------- render ----------
  // a flat dark ellipse on the first floor within 5 tiles below; smaller and fainter the higher you are
  shadow(g, x, y, r, cx, cy) {
    let ty = Math.floor((y + 1) / TS), k = 0, tx = Math.floor(x / TS);
    if (tx < 0 || tx >= this.w) return;
    for (; k < 5; k++, ty++) { const s = ty >= 0 && ty < this.h ? this.solid[ty * this.w + tx] : 0; if (s === 1 || s === 2) break; }
    if (k === 5) return;
    const d = Math.min(1, Math.max(0, ty * TS - y) / 80), w = Math.round(r * (1 - d * 0.5)), X = Math.round(x - cx), Y = ty * TS - cy;
    g.fillStyle = '#0a0414'; g.globalAlpha = 0.5 * (1 - d * 0.75);
    g.fillRect(X - w, Y, w * 2, 1); g.fillRect(X - w + 2, Y + 1, w * 2 - 4, 1); g.fillRect(X - w + 2, Y - 1, w * 2 - 4, 1);
    g.globalAlpha = 1;
  }
  render(g, vw, vh) {
    this.vw = vw;
    const p = this.p;
    // camera
    if (this.demo) this.cam.x = this.cam.x % Math.max(1, this.pxW - vw);
    else {
      const look = p.face * 30;
      const tx = Math.max(0, Math.min(this.pxW - vw, p.x + PW / 2 - vw / 2 + look));
      this.cam.x += (tx - this.cam.x) * 0.12;
      if (Math.abs(tx - this.cam.x) > vw) this.cam.x = tx;
    }
    let ty = Math.max(0, Math.min(this.pxH - vh, p.y + PH / 2 - vh * 0.56));
    if (this.mboss && this.mboss.active && !this.mboss.beaten) {   // THE MARKET: the whole arena (walls included) stays in frame
      const m = this.mboss; ty = this.pxH - vh;
      this.cam.x += ((m.x0 + m.x1) / 2 - vw / 2 - this.cam.x) * 0.12;
    }
    this.cam.y += (ty - this.cam.y) * (this.demo ? 1 : 0.1);
    if (this.demo) this.cam.y = this.pxH - vh;
    let cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    if (this.shake > 0) { cx += Math.round((Math.random() - 0.5) * this.shake * 14); cy += Math.round((Math.random() - 0.5) * this.shake * 10); }
    this.cx = cx; this.cy = cy;
    // background
    this.ensureBg(vw, vh);
    let next = null, mix = 0;
    if (this.scenes) { const h = hourAt(this, this.hour); this.scene = this.hours[h.a]; next = h.b ? this.hours[h.b] : null; mix = h.k; }
    this.scene.drawSky(g, next, mix);
    if (this.cameo) {
      // the Emberhold dragon crosses the sky now and then (a nod to the other game)
      const C = this.cameo; C.t -= 1 / 60;
      if (C.t < 0) {
        const k = -C.t / 9;
        if (!C.roared) { C.roared = true; sfx.dragon(); }
        if (k > 1) { C.t = 28 + Math.random() * 10; C.roared = false; }
        else {
          const d = S['dragon_' + ((this.time * 3) % 2 < 1 ? 'up' : 'dn')].l, x = vw + 40 - k * (vw + 80), y = vh * 0.2 + Math.sin(k * 6) * 10;
          g.globalAlpha = 0.85; g.drawImage(d, Math.round(x), Math.round(y)); g.globalAlpha = 1;
          if ((this.time * 20 | 0) % 3 === 0) { g.fillStyle = '#ff9a3a'; g.fillRect(Math.round(x + d.width + Math.random() * 6), Math.round(y + 6 + Math.random() * 3), 1, 1); }
        }
      }
    }
    this.scene.draw(g, vw, cx, Math.max(0, this.pxH - vh - cy), this.time, next, mix);
    const R = this.watcher;
    if (R && R.st !== 'gone') {
      // a rooftop between the skyline and the level (parallax 0.5), the fake you on its edge: dim, dark, glitching
      const im = S.fake_stand.l, sx = Math.round(vw / 2 + (R.x - (cx + vw / 2)) * 0.5), roof = Math.round(R.roof - cy);
      if (sx > -40 && sx < vw + 40) {
        g.fillStyle = '#120c1c'; g.fillRect(sx - 14, roof, 38, vh - roof);
        g.fillStyle = '#261b36'; g.fillRect(sx - 16, roof, 42, 2); g.fillRect(sx + 18, roof - 10, 1, 10); g.fillRect(sx + 16, roof - 10, 5, 1);
        g.fillStyle = '#3a2c1a'; g.fillRect(sx - 8, roof + 8, 3, 4); g.fillRect(sx + 12, roof + 20, 3, 4);
        const x0 = sx - (im.width >> 1) + 5, y0 = roof - im.height + 1;
        if (R.st === 'glitch') {             // the hard glitch: every frame a burst, jumping sideways, flickering
          const j = ((R.t * 60) | 0) % 3 - 1;
          drawGlitch(g, im, x0 + j * 3, y0, (R.t * 0.2) % 0.08, ((R.t * 40) | 0) % 2 ? 0.95 : 0.35);
        } else {
          drawGlitch(g, im, x0, y0, this.time, 0.5);
          g.globalAlpha = 0.5; g.drawImage(this.watchDark, x0, y0); g.globalAlpha = 1;
        }
      }
    }
    // below the walking line everything falls away into the dark: a gap in the ground always reads as a drop
    { const y = this.pxH - 46 - cy; if (y < vh) g.drawImage(this.pit, 0, y, vw, 46); }
    g.drawImage(this.back, cx, cy, vw, vh, 0, 0, vw, vh);
    if (this.crowd.length) drawCrowd(g, this, cx, cy, vw);
    // rain overlay zone
    const rain = this.L.rainUntil ? Math.max(0, Math.min(1, (this.L.rainUntil - p.x) / 120)) : 0;
    if (rain > 0) { g.fillStyle = `rgba(30,40,60,${0.45 * rain})`; g.fillRect(0, 0, vw, vh); }
    // tiles
    g.drawImage(this.tiles, cx, cy, vw, vh, 0, 0, vw, vh);
    // FUD blocks
    const tx0 = Math.floor(cx / TS) - 1, tx1 = tx0 + Math.ceil(vw / TS) + 2;
    for (const k of this.fud) { const tx = k % this.w; if (tx < tx0 || tx > tx1) continue; g.drawImage(S.fud, tx * TS - cx, Math.floor(k / this.w) * TS - cy); }
    // platforms
    for (const pl of this.plats) {
      const x = Math.round(pl.x - cx), y = Math.round(pl.y - cy);
      if (pl.t === 'bus') { if (x < vw && x + pl.w > 0) drawBus(g, this, pl, cx, cy); continue; }
      if (x < -40 - (pl.w || 0) || x > vw + 40) continue;
      if (pl.t === 'rug' && pl.lie) {
        if (pl.st === 'gone') continue;
        const sh = (this.time * 7 + pl.x) % 6 < 1;
        g.fillStyle = '#14100c'; g.fillRect(x, y - 1, 16, 7);
        g.fillStyle = pl.exposed ? '#8a6a2a' : '#f2b705'; g.fillRect(x, y, 16, 5);
        g.fillStyle = pl.exposed ? '#6a4a1a' : '#fff2a0'; g.fillRect(x, y, 16, 1);
        if (!pl.exposed && sh) { g.fillStyle = '#ffffff'; g.fillRect(x + 3 + ((pl.x / 16) % 3) * 4, y + 1, 2, 2); }
        if (pl.exposed) { g.fillStyle = '#ff2f45'; g.fillRect(x + 3, y + 2, 10, 1); g.fillRect(x + 7, y, 1, 5); }
      } else if (pl.t === 'ghost') {
        if (pl.reveal > 0) {
          g.globalAlpha = Math.min(1, pl.reveal * 1.5);
          g.fillStyle = '#14100c'; g.fillRect(x, y - 1, 16, 7);
          for (let i = 0; i < 16; i += 4) { g.fillStyle = ['#f2b705', '#1f7a3a', '#c8102e', '#f2b705'][(i / 4 + (pl.x >> 4)) % 4]; g.fillRect(x + i, y, 4, 5); }
          g.fillStyle = '#fff2a0'; g.fillRect(x, y, 16, 1); g.globalAlpha = 1;
        } else if ((this.time * 2 + pl.x * 0.013) % 3 < 0.12) { g.fillStyle = 'rgba(242,183,5,0.5)'; g.fillRect(x + 7, y + 2, 2, 1); }
      } else if (pl.t === 'rug') { if (pl.st !== 'gone') drawRug(g, x, y, pl.st === 'shake'); }
      else if (pl.t === 'pump') {
        g.fillStyle = '#1a1a1a'; g.fillRect(x + 15, y - 6, 2, 6);
        g.fillStyle = pl.st === 'dump' ? '#ff2f45' : '#2fd36a'; g.fillRect(x, y, 32, 8);
        g.fillStyle = pl.st === 'dump' ? '#8a1020' : '#178a40'; g.fillRect(x, y + 6, 32, 2);
        g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 2, y + 1, 28, 1);
        if (pl.st === 'rise' && Math.random() < 0.7) this.burst(pl.x + 16, pl.y + 10, 1, '#ffb030', 40, 0.25, 150);
        g.fillStyle = pl.st === 'dump' ? '#ff2f45' : '#2fd36a'; g.fillRect(x + 13, y + 8, 6, Math.max(0, pl.oy - pl.y));
      } else if (pl.t === 'balloon') {
        if (pl.st === 'popped') continue;
        const wob = pl.st === 'wobble' ? Math.round(Math.sin(this.time * 40)) : 0;
        g.fillStyle = '#ffffff'; g.fillRect(x + 2 + wob, y, 28, 8); g.fillRect(x + wob, y + 2, 32, 4); g.fillRect(x + 6 + wob, y - 2, 20, 2);
        g.fillStyle = '#9fd0ff'; g.fillRect(x + 2 + wob, y + 7, 28, 1);
        g.fillStyle = '#c0c0c0'; g.fillRect(x + 16, y + 8, 1, 6);
      } else if (pl.t === 'pad' || pl.t === 'cloud' || pl.t === 'lantern') drawRide(g, this, pl, x, y);
      else if (pl.t === 'mover' && this.L.canoes && pl.oy >= 13 * TS) { g.drawImage(S.canoe, x - 4, y - 3); }
      else if (pl.t === 'mover') { drawPlank(g, x, y, this.L.theme.ground); drawPlank(g, x + 16, y, this.L.theme.ground); }
      else if (pl.t === 'block') {
        const warn = this.blockWarn && (this.time * 16) % 2 < 1;
        if (pl.on) {
          g.fillStyle = warn ? '#ffffff' : '#39d0ff'; g.fillRect(x, y, 16, 10);
          g.fillStyle = '#0a3a5a'; g.fillRect(x + 1, y + 1, 14, 8);
          g.fillStyle = warn ? '#ffffff' : '#7fe8ff';
          for (let i = 0; i < 4; i++) g.fillRect(x + 2 + ((hash(pl.ox, i) * 11) | 0), y + 2 + i * 2, 3, 1);
          g.fillStyle = '#39d0ff'; g.fillRect(x, y, 16, 1);
        } else {
          g.fillStyle = warn ? 'rgba(127,232,255,0.8)' : 'rgba(127,232,255,0.35)';
          for (let i = 0; i < 16; i += 3) { g.fillRect(x + i, y, 1, 1); g.fillRect(x + i, y + 9, 1, 1); }
          for (let i = 0; i < 10; i += 3) { g.fillRect(x, y + i, 1, 1); g.fillRect(x + 15, y + i, 1, 1); }
        }
      }
    }
    // entities, each with a soft contact shadow on whatever is under it
    const t = this.time;
    for (const e of this.ents) if (!e.dead && !e.hidden && SHADOW[e.t] && e.x > cx - 40 && e.x < cx + vw + 40) this.shadow(g, e.x + e.w / 2, e.y + e.h, SHADOW[e.t], cx, cy);
    if (this.kid && this.kid.st !== 'gone') this.shadow(g, this.kid.x + PW / 2, this.kid.y + PH, 6, cx, cy);
    if (this.imp && this.imp.vis) this.shadow(g, this.imp.x + PW / 2, this.imp.y + PH, 6, cx, cy);
    if (p.dead <= 0) this.shadow(g, p.x + PW / 2, p.y + PH, 7, cx, cy);
    for (const e of this.ents) {
      if (e.dead) continue;
      const x = Math.round(e.x - cx), y = Math.round(e.y - cy);
      if (x < -110 || x > vw + 60) continue;
      switch (e.t) {
        case 'coin': case 'fake': case 'real': {
          const img = e.t === 'coin' ? S.coin : e.t === 'real' ? S.realdrop : S.fake;
          const X = x + 4 - (img.width >> 1), Y = y + 4 - (img.height >> 1) + Math.round(Math.sin(t * 2.2 + e.x * 0.06));
          g.drawImage(img, X, Y); const k = (t * 14 - e.x * 0.16) % 44; if (k > 0 && k < 7) { g.fillStyle = '#ffffff'; g.fillRect(X + 1 + (k | 0), Y + 8 - (k | 0), 1, 2); }     // a glint that runs along the row
          break;
        }
        case 'big': g.drawImage(S.bigcoin, x - 2, y - 2 + Math.round(Math.sin(t * 3) * 2)); break;
        case 'scatter': if (e.life > 1 || (t * 12 | 0) % 2) g.drawImage(S.coin, x - 1, y - 1); break;
        case 'note': g.drawImage(S.note, x, y + Math.round(Math.sin(t * 4 + e.x) * 2)); break;
        case 'token': g.drawImage(S.grandma, x, y + Math.round(Math.sin(t * 3 + e.x) * 2)); break;
        case 'heart': g.drawImage(S.heart, x, y + Math.round(Math.sin(t * 5) * 1)); break;
        case 'flag': { const im = e.on ? S.flags[(t * 6 | 0) % 4] : S.flag_off; g.drawImage(im, x - 1, y + 16 - im.height); break; }
        case 'egg': { const s = (e.anim * 6) % 2 < 1 ? S.egg_a : S.egg_b, im = e.vx > 0 ? s.r : s.l; g.drawImage(im, Math.round(x + e.w / 2 - im.width / 2), Math.round(y + e.h + 1 - im.height)); break; }
        case 'dm': { const s = (e.anim * 8) % 2 < 1 ? S.dm_a : S.dm_b, im = this.p.x < e.x ? s.l : s.r; g.drawImage(im, Math.round(x + 9 - im.width / 2), Math.round(y + 5 - im.height / 2)); break; }
        case 'tg': { const im = e.face > 0 ? S.tg.r : S.tg.l; g.drawImage(im, Math.round(x + 6 - im.width / 2), Math.round(y + 17 - im.height)); break; }
        case 'npc': { const im = S[e.d.sprite][(this.p.x < e.x ? 'l' : 'r') + ((t * 1.6 + e.x) % 2 < 1 ? '2' : '')]; g.drawImage(im, x + 6 - (im.width >> 1), y + 17 - im.height); } if (e.d.ape && e.near) g.drawImage(S.ape, x + (this.p.x < e.x ? -13 : 15), y - 6); break;
        case 'sign': g.drawImage(S.sign, x - 3, y + 12 - S.sign.height); break;
        case 'stall': if (!e.hidden) g.drawImage(S.stall, x - 5, y + 21 - S.stall.height); break;
        case 'canvas': case 'hoop': case 'blimp': drawSceneEnt(g, this, e, x, y, t); break;
        case 'bell': { const a = Math.sin(t * 9) * e.swing * 0.6; g.save(); g.translate(x + 9, y); g.rotate(a); g.drawImage(S.bell, -11, -1); g.restore(); break; }
        case 'vault': {
          g.drawImage(e.open ? S.vault_open : S.vault, x - 1, y - 1);
          if (!e.open) {                                                           // the brute-force bot, guessing patterns forever
            const bx = x + 26, by = y + 12; g.drawImage(S.bot, bx, by);
            const K = ['#f2b705', '#1f7a3a', '#c8102e', '#14100c', '#ffffff'];
            for (let i = 0; i < 4; i++) { g.fillStyle = K[((this.time * 20 | 0) + i * 3) % 5]; g.fillRect(bx + 2 + (i % 2) * 3, by + 2 + (i >> 1) * 2, 3, 2); }
            if (e.denyT > 0 && (this.time * 10 | 0) % 2) { g.fillStyle = '#ff2f45'; g.fillRect(x + 8, y + 10, 8, 2); }
          }
          break;
        }
        case 'msg': {
          const bob = Math.round(Math.sin((e.anim || 0) * 3) * 1.5);
          g.drawImage(e.revealed ? S.msg_ok : S.msg, x - 1, y - 1 + bob);
          break;
        }
        case 'nft': {
          const bob = Math.round(Math.sin(t * 2.5 + e.idx) * 2);
          g.fillStyle = '#7fe8ff'; g.fillRect(x - 1, y - 1 + bob, 14, 14);
          g.drawImage(mediaImg(`nft-${this.L.id}-${e.idx}`) || S['nft' + (e.idx % 6)] || S.nft0, x, y + bob, 12, 12);   // fal artwork when generated
          if ((t * 4 + e.idx) % 3 < 0.4) { g.fillStyle = '#ffffff'; g.fillRect(x + 10, y - 2 + bob, 2, 2); }
          break;
        }
        case 'vdoor': {
          const ok = this.p.possess || this.nerf, fl = (e.flashTo || 0) > this.time, bl = (e.blinkTo || 0) > this.time;
          g.fillStyle = fl ? '#7a1020' : ok ? '#1a3a2a' : '#3a0a14'; g.fillRect(x, y, e.w, e.h);
          g.fillStyle = fl ? '#ff9aa8' : bl ? (((e.blinkTo - this.time) / 0.15) | 0) % 2 ? '#1a3a2a' : '#c8ffdc' : ok ? '#39ff88' : '#ff2f45';
          for (let k = 2; k < e.h; k += 10) g.fillRect(x + 2, y + k, e.w - 4, 2);
          g.fillStyle = '#14101a'; g.fillRect(x - 1, y - 2, e.w + 2, 2);
          break;
        }
        case 'udoor': {
          const lift = Math.round((e.lift || 0) * e.h);
          if (lift >= e.h) break;
          g.fillStyle = '#23262e'; g.fillRect(x, y - lift, e.w, e.h);
          g.fillStyle = '#f7931a'; for (let k = 4; k < e.h; k += 12) g.fillRect(x + 2, y - lift + k, e.w - 4, 3);
          g.fillStyle = '#14101a'; g.fillRect(x - 1, y - lift - 2, e.w + 2, 2);
          break;
        }
        case 'gate': {
          const lift = Math.round((e.lift || 0) * e.h);
          const gy = y - lift;
          g.fillStyle = '#3a3e4a'; g.fillRect(x, gy, e.w, e.h);
          g.fillStyle = '#ffd34a';
          for (let k = 0; k < e.h; k += 8) g.fillRect(x, gy + k, e.w, 3);
          g.fillStyle = '#121418'; g.fillRect(x - 1, gy - 2, e.w + 2, 2);
          break;
        }
        case 'shot':
          if (e.kind === 'fee') g.drawImage(S.fee, x - 1, y - 1);
          else if (e.kind === 'fire') { const f = S['fire' + ((this.time * 12 | 0) % 2)]; g.drawImage(e.vx > 0 ? f.r : f.l, x - 2, y - 2); }
          else if (e.kind === 'candle') {
            g.fillStyle = '#ff2f45'; g.fillRect(x, y, 6, 14); g.fillStyle = '#8a1020'; g.fillRect(x + 4, y, 2, 14); g.fillStyle = '#ff2f45'; g.fillRect(x + 2, y - 4, 2, 4);
            if ((t * 10) % 2 < 1) { g.fillStyle = '#ff2f45'; g.fillRect(x - 2, Math.round(e.warnY - cy) - 2, 10, 2); }
          } else g.drawImage(S.bubble, x - 1, y - 1);
          break;
      }
    }
    // boss
    const B = this.boss;
    if (B && B.active && !B.beaten) {
      const bx = Math.round(B.x - cx), by = Math.round(B.y - cy);
      if (B.flash > 0 && (B.flash * 20) % 2 < 1) g.globalAlpha = 0.4;
      g.drawImage((this.time * 6) % 2 < 1 ? S.space : S.space2, bx - 2, by - 4);
      g.globalAlpha = 1;
      // sound rings
      g.strokeStyle = 'rgba(176,92,255,0.5)'; g.lineWidth = 1;
      const r = 20 + ((t * 30) % 16);
      g.beginPath(); g.arc(bx + 16, by + 13, r, 0, 7); g.stroke();
      if (B.mic) { g.drawImage(S.mic, Math.round(B.mic.x - cx) - 1, Math.round(B.mic.y - cy) - 1 + Math.round(Math.sin(t * 6))); }
    }
    if (this.mboss) this.mboss.draw(g, cx, cy, t);
    if (this.walls && !this.walls[0].open) for (const w of this.walls) { g.fillStyle = 'rgba(176,92,255,0.55)'; g.fillRect(Math.round(w.x - cx), 0, w.w, vh); }
    // copy-trade ghost of your best run
    if (this.ghost) {
      const gi = Math.floor(this.time * 20) * 2, G = this.ghost;
      if (gi + 1 < G.length) {
        const gx = G[gi], gy = G[gi + 1], face = gi >= 2 && G[gi - 2] > gx ? 'l' : 'r';
        const gs = S.ghost[face]; g.globalAlpha = 0.35; g.drawImage(gs, AX(gs, gx - cx), AY(gs, gy - cy)); g.globalAlpha = 1;
      }
    }
    // the Impersonator
    const I = this.imp;
    if (I && I.vis) {
      const pose = POSES[I.pose] || 'stand';
      const spr = (S['fake_' + pose] || S.fake_stand)[I.face > 0 ? 'r' : 'l'];
      const jit = Math.random() < 0.15 ? (Math.random() < 0.5 ? -1 : 1) : 0;
      drawGlitch(g, spr, AX(spr, I.x - cx) + jit, AY(spr, I.y - cy), this.time, 0.95);
      if (Math.random() < 0.3) { g.fillStyle = '#ff2f5a'; g.fillRect(Math.round(I.x - cx + Math.random() * 10), Math.round(I.y - cy + Math.random() * 15), 3, 1); }
    }
    // Kente Seal scan ring: woven colours spreading out from WiseOne
    if (this.scanFx) {
      const F = this.scanFx, r = 8 + (F.t / 0.6) * 102, K = ['#f2b705', '#1f7a3a', '#c8102e', '#14100c'];
      g.globalAlpha = Math.max(0, 1 - F.t / 0.6); g.lineWidth = 2;
      for (let k = 0; k < 8; k++) { g.strokeStyle = K[k % 4]; g.beginPath(); g.arc(Math.round(F.x - cx), Math.round(F.y - cy), r, (k / 8) * Math.PI * 2, ((k + 1) / 8) * Math.PI * 2); g.stroke(); }
      g.globalAlpha = 1;
    }
    // dash afterimages
    for (const a of this.trail) { const ts = S.hero_dash[a.face > 0 ? 'r' : 'l']; g.globalAlpha = (a.life / 0.22) * 0.45; g.drawImage(ts, AX(ts, a.x - cx), AY(ts, a.y - cy)); }
    g.globalAlpha = 1;
    // player wearing a scammer's body
    if (p.possess && p.dead <= 0) {
      const k = p.possess.kind, a = (this.time * 8) % 2 < 1;
      const spr = k === 'egg' ? (a ? S.egg_a : S.egg_b) : k === 'dm' ? (a ? S.dm_a : S.dm_b) : S.tg;
      const img = spr[p.face > 0 ? 'r' : 'l'];
      const px = Math.round(p.x - cx + PW / 2 - img.width / 2), py = Math.round(p.y - cy + PH + 1 - img.height);
      g.drawImage(img, px, py);
      g.fillStyle = '#f7931a'; g.fillRect(px + Math.floor(img.width / 2) - 3, py - 3, 7, 3); g.fillStyle = '#b8650a'; g.fillRect(px + Math.floor(img.width / 2) + (p.face > 0 ? 3 : -5), py - 1, 3, 1);
      const f = p.possess.t / p.possess.max;
      g.fillStyle = '#14101a'; g.fillRect(px - 1, py - 8, img.width + 2, 4);
      g.fillStyle = f > 0.3 ? '#b04cff' : '#ff2f5a'; g.fillRect(px, py - 7, Math.round(img.width * f), 2);
    }
    // while you wear a scammer's account, the scammers nearby are fooled, then confused: a bobbing "?" over each (task 4)
    let qn = 0;
    if (p.possess) for (const e of this.ents) {
      if (!isScammer(e) || Math.abs(e.x - p.x) > SCAM_NEAR || Math.abs(e.y - p.y) > 120) continue;
      qn++; g.drawImage(QM, Math.round(e.x + e.w / 2 - 4 - cx), Math.round(e.y - 22 - cy + Math.sin(t * 3 + e.x * 0.1) * 1.5));
    }
    this.qN = qn;
    // 2021 you
    const K = this.kid;
    if (K && K.st !== 'gone') {
      const fr = K.st === 'walk' ? ['runA', 'runB', 'runC', 'runD'][Math.floor(K.anim * 6) % 4] : 'stand';
      const ks = S['kid_' + fr][(K.st === 'wait' || K.st === 'talk') && p.x < K.x ? 'l' : 'r'];
      g.globalAlpha = 0.88 * K.alpha; g.drawImage(ks, AX(ks, K.x - cx), AY(ks, K.y - cy)); g.globalAlpha = 1;
    }
    // player
    if (this.dragon && !p.possess && p.dead <= 0 && !(p.hurt > 0 && (p.hurt * 16) % 2 < 1)) {
      const d = S['dragon_' + (this.flapT > 0.1 || (this.time * 4) % 2 < 1 ? 'up' : 'dn')][p.face > 0 ? 'r' : 'l'];
      g.drawImage(d, Math.round(p.x - cx + PW / 2 - d.width / 2), Math.round(p.y - cy + PH + 3 - d.height));
    }
    if (!p.possess && p.dead <= 0 && !(p.hurt > 0 && (p.hurt * 16) % 2 < 1)) {
      const k = this.poseOf();
      const face = k === 'wall' ? (p.wall > 0 ? 'r' : 'l') : p.face > 0 ? 'r' : 'l';
      const spr = (p.hurt > 0.9 ? S.hero_hurt : S['hero_' + k])[face];
      if (!this.dragon) this.drawScarf(g, spr, face, cx, cy);
      const sw = Math.round(spr.width / Math.sqrt(p.sq)), sh = Math.round(spr.height * Math.sqrt(p.sq));
      g.drawImage(this.dragon ? S.hero_ride[face] : spr, Math.round(p.x - cx + PW / 2 - sw / 2), Math.round(p.y - cy + PH + 1 - sh - (this.dragon ? 6 : 0)), sw, sh);
    }
    g.drawImage(this.front, cx, cy, vw, vh, 0, 0, vw, vh);
    // particles
    for (const q of this.parts) {
      g.fillStyle = q.color;
      g.globalAlpha = Math.min(1, q.life / q.max * 1.5);
      if (q.streak) g.fillRect(Math.round(q.x - cx), Math.round(q.y), 8, 1);
      else g.fillRect(Math.round(q.x - cx), Math.round(q.y - cy), q.size, q.size);
    }
    g.globalAlpha = 1;
    // rain
    if (rain > 0) {
      g.fillStyle = `rgba(170,190,230,${0.6 * rain})`;
      for (let i = 0; i < 90; i++) {
        const rx = ((hash(i, 1) * vw + t * 40) % vw) | 0, ry = ((hash(i, 2) * vh + t * 320) % vh) | 0;
        g.fillRect(rx, ry, 1, 5);
      }
    }
    if (this.beams.length) drawBeams(g, this, cx, cy, vw, vh);
    if (this.chase) drawChase(g, this, cx, cy, vw, vh);
    drawGlitchCut(g, this, vw, vh);
    // shockwave rings
    g.strokeStyle = '#ffffff'; g.lineWidth = 1;
    for (const r of this.rings) { g.globalAlpha = r.life / 0.35; g.beginPath(); g.ellipse(Math.round(r.x - cx), Math.round(r.y - cy), r.r, r.r * 0.35, 0, 0, 7); g.stroke(); }
    g.globalAlpha = 1;
    // ambient atmosphere
    for (const a of this.amb) { g.fillStyle = a.c; g.globalAlpha = Math.min(1, a.life, 0.9); g.fillRect(Math.round(a.x - cx), Math.round(a.y - cy), a.s, a.s * (a.tall || 1)); }
    g.globalAlpha = 1;
    this.lighting(g, vw, vh, cx, cy, rain);
    // grades
    if (this.grey > 0) { g.globalCompositeOperation = 'saturation'; g.globalAlpha = this.grey * 0.85; g.fillStyle = '#808080'; g.fillRect(0, 0, vw, vh); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    if (this.market && this.market.on) { g.fillStyle = this.market.bull ? 'rgba(60,255,140,0.06)' : 'rgba(255,40,70,0.08)'; g.fillRect(0, 0, vw, vh); }
    if (this.reverting) {
      g.fillStyle = 'rgba(70,140,255,0.22)'; g.fillRect(0, 0, vw, vh);
      g.fillStyle = 'rgba(255,255,255,0.06)'; for (let y = (t * 120) % 3 | 0; y < vh; y += 3) g.fillRect(0, y, vw, 1);
    }
    if (this.vhs > 0) {                       // first rewind: a heavier VHS look for 1 s (no extra canvas: the frame drawn onto itself + fillRects)
      const k = Math.min(1, this.vhs / 0.3), sep = this.vhs > 0.5 ? 3 : 2, vt = VHS_T - this.vhs;   // (world time stands still while rewinding)
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.22 * k; g.drawImage(g.canvas, 0, 0, vw, vh, sep, 0, vw, vh);              // the colour split: a ghost of the frame…
      g.fillStyle = '#ff2050'; g.globalAlpha = 0.07 * k; g.fillRect(0, 0, vw, vh);                  // …tinted red on one side
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#2fb8ff'; g.globalAlpha = 0.28 * k;
      for (let y = 0; y < vh; y += 6) g.fillRect(0, y, sep, 3);                                      // blue fringe down the left edge
      g.globalAlpha = 0.3 * k; g.fillStyle = '#000';
      for (let y = 0; y < vh; y += 2) g.fillRect(0, y, vw, 1);                                      // scanlines
      const ty = (vt * 260) % (vh + 20) - 10;                                                         // a tracking bar rolling down
      g.globalAlpha = 0.35 * k; g.fillStyle = '#d8ecff'; g.fillRect(0, ty, vw, 2);
      g.globalAlpha = 0.18 * k; g.fillRect(0, ty + 3, vw, 5);
      for (let i = 0; i < 3; i++) { const y = ((vt * 97 * 7 + i * 71) % vh) | 0; g.drawImage(g.canvas, 0, y, vw, 3, (i % 2 ? sep : -sep), y, vw, 3); }   // torn lines
      g.globalAlpha = 1;
    }
    if (p.dead > 0 && this.recN > 2) { g.fillStyle = `rgba(0,0,0,${Math.min(0.5, (1.3 - p.dead))})`; g.fillRect(0, 0, vw, vh); }
    if (!this.vig || this.vig.width !== vw || this.vig.height !== vh) {
      this.vig = document.createElement('canvas'); this.vig.width = vw; this.vig.height = vh;
      const vg = this.vig.getContext('2d'), grd = vg.createRadialGradient(vw / 2, vh / 2, vh * 0.35, vw / 2, vh / 2, vw * 0.62);
      grd.addColorStop(0, 'rgba(12,4,24,0)'); grd.addColorStop(1, 'rgba(12,4,24,0.3)'); vg.fillStyle = grd; vg.fillRect(0, 0, vw, vh);
    }
    g.drawImage(this.vig, 0, 0);
  }

  darkness() { return this.scenes ? this.hour.dark : this.L.theme.dark || 0; }   // the hour of the scene, or the year's own

  // 2D lighting: a darkness layer with holes punched by lights, then additive coloured glows
  lighting(g, vw, vh, cx, cy, rain) {
    const th = this.L.theme, dark = Math.min(0.8, this.darkness() + rain * 0.25);
    const L = this._L || (this._L = []); L.length = 0;
    const add = (x, y, r, glow, a = 1) => { const sx = x - cx, sy = y - cy; if (sx > -r && sx < vw + r && sy > -r && sy < vh + r) L.push(sx, sy, r, glow, a); };
    const p = this.p;
    if (p.dead <= 0) add(p.x + PW / 2, p.y + PH / 2, 78, 0);
    if (this.kid && this.kid.st !== 'gone') add(this.kid.x + PW / 2, this.kid.y + PH / 2, 52, 6, 0.8 * this.kid.alpha);
    for (const l of this.lamps) add(l.x, l.y, l.r || 62, l.col === 'green' ? 5 : 1, 0.9);
    for (const e of this.ents) {
      if (e.dead) continue;
      switch (e.t) {
        case 'coin': add(e.x + 4, e.y + 4, 16, 0, 0.6); break;
        case 'big': case 'token': add(e.x + 6, e.y + 6, 30, 2); break;
        case 'fake': add(e.x + 4, e.y + 4, 20, 4); break;
        case 'real': add(e.x + 5, e.y + 5, 34, 2); break;
        case 'shot': if (e.kind === 'fire') add(e.x + 6, e.y + 4, 40, 1); break;
        case 'dm': add(e.x + 9, e.y + 5, 24, 3); break;
        case 'tg': add(e.x + 6, e.y + 4, 22, 6); break;
        case 'flag': if (e.on) add(e.x + 6, e.y + 4, 40, 1); break;
        case 'stall': if (!e.hidden) add(e.x + 16, e.y + 6, 64, 1); break;
        case 'gate': if (!e.open) add(e.x + 6, e.y, 30, 2); break;
        case 'shot': add(e.x + 4, e.y + 4, 20, e.kind === 'fee' ? 2 : 3); break;
        case 'heart': add(e.x + 4, e.y + 4, 18, 3, 0.7); break;
        case 'npc': case 'sign': add(e.x + 6, e.y + 6, 30, 0, 0.6); break;
        case 'nft': add(e.x + 6, e.y + 6, 36, 6); break;
        case 'vdoor': add(e.x + 6, e.y + 32, 34, this.p.possess ? 5 : 3, 0.8); break;
      }
    }
    for (const pl of this.plats) {
      if (pl.t === 'block' && pl.on) add(pl.x + 8, pl.y + 5, 22, 6, 0.8);
      else if (pl.t === 'pump') add(pl.x + 16, pl.y + 4, 30, pl.st === 'dump' ? 3 : 5);
    }
    if (this.imp && this.imp.vis) add(this.imp.x + 5, this.imp.y + 7, 40, 4);
    if (p.possess) add(p.x + PW / 2, p.y + PH / 2, 46, 4);
    const B = this.boss;
    if (B && B.active && !B.beaten) { add(B.x + 15, B.y + 12, 120, 4); if (B.mic) add(B.mic.x + 4, B.mic.y + 4, 40, 0); }
    for (const a of this.amb) if (a.glow) add(a.x, a.y, 12, 1, 0.8);
    const M = this.mboss;          // THE MARKET: its candles, red crash and face are light sources too
    if (M && M.active) {
      for (const c of M.candles) if (c.h > 2) add(c.x + c.w / 2, c.y + 4, 34, 5, 0.75);
      for (const c of M.steps) if (c.h > 2) add(c.x + c.w / 2, c.y + 4, 30, 5, 0.6);
      for (const r of M.reds) if (r.h > 2) add(r.x + r.w / 2, M.fy - r.h / 2, 40, 3, 0.8);
      if (!M.beaten && M.phase !== 1) add(M.bx + 17, M.by + 15, 46, M.phase === 0 ? 2 : 4, 0.8);
    }
    if (this.scenes || this.roads.length || this.chase) lightScenes(this, add);
    this.rainK = rain;
    if (this.giOn) return;          // radiance cascades (gi.js) light this frame from L instead
    if (dark > 0) {
      // half-resolution light map (it's soft anyway), scaled up with smoothing
      const lw = Math.ceil(vw / 2), lh = Math.ceil(vh / 2);
      if (!this.lc || this.lc.width !== lw || this.lc.height !== lh) { this.lc = document.createElement('canvas'); this.lc.width = lw; this.lc.height = lh; this.lg = this.lc.getContext('2d'); }
      const lg = this.lg;
      lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1;
      lg.clearRect(0, 0, lw, lh);
      lg.fillStyle = th.darkCol || '#05030c'; lg.globalAlpha = dark; lg.fillRect(0, 0, lw, lh);
      lg.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < L.length; i += 5) { lg.globalAlpha = L[i + 4]; const r = L[i + 2] / 2; lg.drawImage(S.light, L[i] / 2 - r, L[i + 1] / 2 - r, r * 2, r * 2); }
      lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1;
      g.imageSmoothingEnabled = true; g.drawImage(this.lc, 0, 0, vw, vh); g.imageSmoothingEnabled = false;
    }
    const GL = [null, S.glowWarm, S.glowGold, S.glowRed, S.glowPurple, S.glowGreen, S.glowBlue];
    g.globalCompositeOperation = 'lighter';
    const k = dark > 0 ? 0.32 : 0.16;
    for (let i = 0; i < L.length; i += 5) {
      const img = GL[L[i + 3]]; if (!img) continue;
      const r = L[i + 2] * 0.8; g.globalAlpha = k * L[i + 4];
      g.drawImage(img, L[i] - r, L[i + 1] - r, r * 2, r * 2);
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  coachPanel(g, scale) {
    const V = this.view || { x: 0, y: 0, w: g.canvas.width, h: g.canvas.height };
    const doors = this.ents.filter((e) => e.t === 'udoor');
    const next = doors.find((d) => !d.open) || null;
    const ls = this.L.lessons;
    const L = next ? ls[next.lesson] : this.L.finale;
    if (!L) return;
    const idx = next ? next.lesson + 1 : ls.length;
    const done = next ? this.flags.has(L.flag) : true;
    let w = Math.min(V.w - 16 * scale / 3, 300 * scale), x = V.x + (V.w - w) / 2;
    const y = V.y + 6 * scale / 2;
    if (this.ui.touch) { const dpr = g.canvas.width / (innerWidth || g.canvas.width); x = V.x + 8 * dpr; w = Math.min(w, V.w - 66 * dpr); } // leave room for the pause button
    const fs = Math.max(11, Math.round(4.4 * scale));
    g.font = `600 ${fs}px system-ui, sans-serif`;
    const words = (this.ui.touch && L.touch ? L.touch : L.text).split(' '), lines = []; let cur = '';
    for (const wd of words) { const tt = cur ? cur + ' ' + wd : wd; if (g.measureText(tt).width > w - fs * 1.6 && cur) { lines.push(cur); cur = wd; } else cur = tt; }
    lines.push(cur);
    const h = fs * 2.2 + lines.length * fs * 1.3;
    g.fillStyle = 'rgba(255,246,230,0.95)'; g.strokeStyle = '#14101a'; g.lineWidth = Math.max(2, scale * 0.8);
    g.beginPath(); g.roundRect(x, y, w, h, 6); g.fill(); g.stroke();
    g.fillStyle = done ? '#1a8a40' : '#e0640a'; g.font = `900 ${fs}px system-ui, sans-serif`; g.textBaseline = 'top';
    g.fillText(next ? `LESSON ${idx}/${ls.length} · ${L.title}${done ? '  ✓' : ''}` : L.title, x + fs * 0.8, y + fs * 0.5);
    g.fillStyle = '#14101a'; g.font = `600 ${fs}px system-ui, sans-serif`;
    lines.forEach((l, i) => g.fillText(l, x + fs * 0.8, y + fs * 1.9 + i * fs * 1.3));
  }

  // the caption strip: a line whose speaker you have left behind, at the foot of the view (over the ground, under the player). Returns its height.
  drawCaption(g, scale, V) {
    const c = this.caption(); if (!c) return 0;
    const text = (c.name ? c.name + ': ' : '') + (c.show || c.text);
    if (!c.cap || c.cap.w !== V.w || c.cap.scale !== scale) {      // measured once per line and size
      const max = Math.min(V.w - 16 * scale, 250 * scale); let fs = this.ui.touch ? 7 : 5.2, lines;   // bigger on a phone
      for (; ; fs -= 0.4) {                                        // at most two lines
        g.font = `700 ${Math.round(fs * scale)}px system-ui, sans-serif`; lines = []; let cur = '';
        for (const w of text.split(' ')) { const t = cur ? cur + ' ' + w : w; if (cur && g.measureText(t).width > max) { lines.push(cur); cur = w; } else cur = t; }
        lines.push(cur); if (lines.length <= 2 || fs <= 3.4) break;
      }
      c.cap = { w: V.w, scale, lines, font: g.font, lh: (fs + 1.4) * scale, bw: Math.max(...lines.map((l) => g.measureText(l).width)) + 8 * scale };
    }
    const K = c.cap, h = K.lines.length * K.lh + 3 * scale, up = this.chat && this.chat.on ? 19 * scale : 4 * scale, x = V.x + V.w / 2, y = V.y + V.h - up - h;
    g.globalAlpha = Math.min(1, c.t * 6 + 0.2); g.fillStyle = 'rgba(16,8,26,0.86)'; g.beginPath(); g.roundRect(x - K.bw / 2, y, K.bw, h, 2 * scale); g.fill();
    g.font = K.font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff6e0';
    K.lines.forEach((l, i) => g.fillText(l, x, y + 1.5 * scale + K.lh * (i + 0.5)));
    g.textAlign = 'left'; g.globalAlpha = 1;
    return up + h;
  }
  // crisp text on the full-resolution canvas (after the pixel buffer is scaled up)
  renderText(g, scale, ox, oy) {
    const sx = (wx) => ox + (wx - this.cx) * scale, sy = (wy) => oy + (wy - this.cy) * scale;
    const bubble = (x, y, text, bg = 'rgba(255,255,255,0.95)', fg = '#14101a', maxW = 230) => {
      g.font = `600 ${Math.round(4.2 * scale)}px system-ui, sans-serif`;
      const words = text.split(' '), lines = []; let cur = '';
      const lim = maxW * scale / 2.2;
      for (const w of words) { const tt = cur ? cur + ' ' + w : w; if (g.measureText(tt).width > lim && cur) { lines.push(cur); cur = w; } else cur = tt; }
      lines.push(cur);
      const lh = 5.4 * scale, pad = 3 * scale;
      const w = Math.max(...lines.map((l) => g.measureText(l).width)) + pad * 2, h = lines.length * lh + pad * 1.4;
      const V = this.view || { x: 0, w: g.canvas.width };
      let bx = Math.max(V.x + 6, Math.min(V.x + V.w - w - 6, x - w / 2)), by = y - h - 3 * scale;
      g.fillStyle = bg; g.strokeStyle = '#14101a'; g.lineWidth = Math.max(1, scale * 0.6);
      g.beginPath(); g.roundRect(bx, by, w, h, 2 * scale); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(x - 2 * scale, by + h); g.lineTo(x, by + h + 3 * scale); g.lineTo(x + 2 * scale, by + h); g.fill();
      g.fillStyle = fg; g.textBaseline = 'top';
      lines.forEach((l, i) => g.fillText(l, bx + pad, by + pad * 0.7 + i * lh));
    };
    for (const e of this.ents) {
      if (e.dead) continue;
      if (e.psst > this.time) bubble(sx(e.x + e.w / 2), sy(e.y - 13), 'psst… want in?', 'rgba(255,214,236,0.97)', '#14101a', 90);
      if (e.t === 'sign' && e.near) bubble(sx(e.x + 6), sy(e.y - 15), e.story && !e.told ? '…' : e.text, 'rgba(232,212,168,0.97)');
      else if (e.t === 'msg' && e.near) bubble(sx(e.x + 7), sy(e.y - 12), e.revealed ? `KENTE SEAL: ${e.m.truth}` : `${e.m.fake}   [${this.ui.touch ? '▼' : '↓'} scan]`, e.revealed ? 'rgba(200,255,220,0.97)' : 'rgba(255,214,236,0.97)');
      else if (e.t === 'vault' && e.near && this.L.vault) {
        const V = this.L.vault;
        bubble(sx(e.x + 12), sy(e.y - 6), e.open ? `${V.name}${V.meaning ? ' (' + V.meaning + ')' : ''} · ${V.lore}` : e.denyT > 0 ? `Your cloth doesn't match. The bot keeps guessing. Needs: ${V.need}` : `SEALED .seun · weave "${V.name}" to open: ${V.need}`, e.open ? 'rgba(255,240,190,0.97)' : 'rgba(220,230,255,0.97)');
      }
      else if (e.t === 'npc' && e.near) bubble(sx(e.x + 6), sy(e.y - 12), `${e.d.name}: ${e.line < 0 ? '…' : e.d.lines[e.line]}`);
      else if (e.t === 'gate' && !e.open) {
        g.font = `800 ${Math.round(5 * scale)}px system-ui, sans-serif`; g.textBaseline = 'bottom'; g.textAlign = 'center';
        const label = `TOLL ${e.fee}`;
        g.lineWidth = scale; g.strokeStyle = '#14101a'; g.strokeText(label, sx(e.x + e.w / 2), sy(e.y - 3)); g.fillStyle = '#ffd34a'; g.fillText(label, sx(e.x + e.w / 2), sy(e.y - 3));
        g.textAlign = 'left';
      } else if (e.t === 'vdoor') {
        // a neon sign: red with a glow, a 0.1 s flicker every 2-4 s; green WELCOME while you are possessed within 6 tiles
        if (this.time > (e.fNext || 0)) { e.fOff = this.time + 0.1; e.fNext = this.time + 2 + Math.random() * 2; }
        const welcome = this.p.possess && Math.abs(this.p.x - e.x) < 6 * TS, off = !welcome && this.time < e.fOff;
        const lbl = welcome ? 'WELCOME' : 'SCAMMERS ONLY', tx = sx(e.x + e.w / 2), ty = sy(e.y - 3);
        g.font = `800 ${Math.round(3.8 * scale)}px system-ui, sans-serif`; g.textBaseline = 'bottom'; g.textAlign = 'center';
        if (!off) { g.lineWidth = scale * 2.2; g.strokeStyle = welcome || this.nerf ? 'rgba(57,255,136,0.35)' : 'rgba(255,47,69,0.4)'; g.strokeText(lbl, tx, ty); }   // the glow
        g.lineWidth = scale * 0.8; g.strokeStyle = '#14101a'; g.strokeText(lbl, tx, ty);
        g.fillStyle = off ? '#5a2030' : welcome || this.nerf ? '#7dffb0' : '#ff6a7a'; g.fillText(lbl, tx, ty); g.textAlign = 'left';
      } else if (e.t === 'fake' || e.t === 'real') {
        g.font = `800 ${Math.round(3.4 * scale)}px system-ui, sans-serif`; g.textBaseline = 'bottom'; g.textAlign = 'center';
        g.fillStyle = e.t === 'real' ? '#ffe27a' : '#ff7ad9'; g.fillText('FREE GIFT!', sx(e.x + 4), sy(e.y - 2 + Math.sin(this.time * 6) * 1.5)); g.textAlign = 'left';
      }
    }
    // arena lock: say why the wall is there
    if (this.walls && !this.walls[0].open && this.walls[0].label) {
      const w0 = this.walls[0]; g.save(); g.translate(sx(w0.x + w0.w / 2), sy(this.cy + 120)); g.rotate(-Math.PI / 2);
      g.font = `800 ${Math.round(3.6 * scale)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = scale; g.strokeStyle = '#14101a'; g.strokeText(w0.label, 0, 0); g.fillStyle = '#e8c8ff'; g.fillText(w0.label, 0, 0); g.restore();
    }
    // dialogue (finale): bubbles that follow the speaker
    const K2 = this.kid;
    if (K2 && K2.speech && K2.st !== 'gone') bubble(sx(K2.x + PW / 2), sy(K2.y - 14), '2021 you: ' + K2.speech.text, 'rgba(214,236,255,0.97)');
    if (this.p.speech) bubble(sx(this.p.x + PW / 2), sy(this.p.y - 14), 'You: ' + this.p.speech.text, 'rgba(255,236,190,0.97)');
    for (const t of this.texts) {
      g.globalAlpha = Math.min(1, t.t * 2);
      g.font = `800 ${Math.round(4.6 * scale)}px system-ui, sans-serif`; g.textBaseline = 'bottom';
      g.lineWidth = scale * 0.9; g.strokeStyle = '#14101a'; g.strokeText(t.text, sx(t.x), sy(t.y)); g.fillStyle = t.color; g.fillText(t.text, sx(t.x), sy(t.y));
    }
    g.globalAlpha = 1;
    // Trenches Academy coach panel
    if (this.L.lessons) this.coachPanel(g, scale);
    // market ticker: a live candle chart
    const M = this.market && this.market.on ? this.market : null;
    if (M) {
      const V = this.view || { x: 0, y: 0, w: g.canvas.width, h: g.canvas.height };
      const cw = 2.6 * scale, ch = 22 * scale, x0 = V.x + V.w / 2 - (26 * cw) / 2, y0 = V.y + V.h * 0.16;
      g.fillStyle = 'rgba(10,8,16,0.55)'; g.fillRect(x0 - 8 * scale / 3, y0 - 4 * scale, 26 * cw + 16 * scale / 3, ch + 12 * scale);
      M.candles.forEach((c, i) => {
        const up = c.c >= c.o, hi = Math.max(c.o, c.c), lo = Math.min(c.o, c.c);
        g.fillStyle = up ? '#2fd36a' : '#ff2f45';
        g.fillRect(x0 + i * cw, y0 + ch * (1 - hi / 100), cw * 0.7, Math.max(scale * 0.8, ch * (hi - lo) / 100));
      });
      g.font = `900 ${Math.round(4.4 * scale)}px system-ui, sans-serif`; g.textBaseline = 'top'; g.textAlign = 'center';
      g.fillStyle = M.bull ? '#5fff9a' : '#ff6a7a';
      g.fillText(M.bull ? `BULL RUN · ${Math.ceil(7 - (M.t % 7))}s` : `BEAR · ${Math.ceil(7 - (M.t % 7))}s`, V.x + V.w / 2, y0 + ch + 2 * scale);
      g.textAlign = 'left';
    }
    const VV = this.view || { x: 0, y: 0, w: g.canvas.width, h: g.canvas.height };
    const big = (text, color, y) => {
      g.font = `900 ${Math.round(Math.min(9 * scale, VV.w / text.length * 1.6))}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = scale * 1.4; g.strokeStyle = '#14101a'; g.strokeText(text, VV.x + VV.w / 2, y); g.fillStyle = color; g.fillText(text, VV.x + VV.w / 2, y);
      g.textAlign = 'left';
    };
    this.capH = this.drawCaption(g, scale, VV);
    if (this.chat) drawChat(g, this, scale, VV);
    if (this.place) drawPlace(g, this, scale, VV);
    // full-width stamp (first takeover / first rewind): a dark band across the middle, the word scales in fast, fades at the end
    const st = this.stamp;
    if (st) {
      const k = Math.min(1, st.t / 0.12), fade = Math.min(1, (st.max - st.t) / 0.25), sc = 1.7 - 0.7 * k * k;
      const fs = Math.round(Math.min(10 * scale, VV.w / st.text.length * 1.7)), cy = VV.y + VV.h * 0.46;
      g.globalAlpha = 0.6 * fade; g.fillStyle = '#14101a'; g.fillRect(VV.x, cy - fs * 0.85, VV.w, fs * 1.7);
      g.globalAlpha = fade; g.fillStyle = st.color; g.fillRect(VV.x, cy - fs * 0.85, VV.w, Math.max(1, scale * 0.6)); g.fillRect(VV.x, cy + fs * 0.85 - Math.max(1, scale * 0.6), VV.w, Math.max(1, scale * 0.6));
      g.save(); g.translate(VV.x + VV.w / 2, cy); g.scale(sc, sc);
      g.font = `900 ${fs}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = scale * 1.6; g.strokeStyle = '#14101a'; g.strokeText(st.text, 0, 0); g.fillStyle = st.color; g.fillText(st.text, 0, 0);
      g.restore(); g.globalAlpha = 1; g.textAlign = 'left';
    }
    if (this.reverting) big('⟲ REWINDING', '#9fd8ff', VV.y + VV.h * 0.3);
    else if (this.p.dead > 0 && this.recN > 2 && this.coins > 0 && !this.unlearned) big(this.ui.touch ? 'HOLD ⟲ TO REWIND' : 'HOLD R TO REWIND', '#ffd34a', VV.y + VV.h * 0.4);
    if (this.mboss) this.mboss.text(g, scale, sx, sy, VV, big, this.ui.touch);
    if (this.boss && this.boss.active && !this.boss.beaten) {
      g.font = `800 ${Math.round(5 * scale)}px system-ui, sans-serif`; g.textBaseline = 'top'; g.textAlign = 'center';
      g.lineWidth = scale; g.strokeStyle = '#14101a'; const bl = `THE SPACE  ·  ${'◆'.repeat(this.boss.hp)}`, V2 = this.view || { x: 0, y: 0, w: g.canvas.width, h: g.canvas.height }, B2 = this.boss, by = sy(B2.y + 29), bx = Math.max(V2.x + 60 * scale / 2, Math.min(V2.x + V2.w - 60 * scale / 2, sx(B2.x + 15))); g.strokeText(bl, bx, by); g.fillStyle = '#e0c0ff'; g.fillText(bl, bx, by); // label rides just under the orb
      g.textAlign = 'left';
    }
  }
}
