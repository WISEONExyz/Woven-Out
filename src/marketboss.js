// THE MARKET: the final boss of 2025 (DESIGN.md piece 2). A face made of candles that shapeshifts through four phases:
//   1 THE CELEBRITY LAUNCH  stomp the autograph mics on the green candles; dodge the red crash; pound the merch crates
//   2 INTO THIN AIR         the boss vanishes: hit its shadow with the fee dealer's bubbles (or dash through it)
//   3 THE LIVESTREAM SELL-OFF  he pulls the rug: the floor drops. HOLD R. REWIND. (free here) His sell order hits him.
//                              He pulls it again and the rewind fails. You land in the pit.
//   4 THE COMEBACK CLIMB    the fans he called suckers are in the pit with you. Each one you reach lifts a candle:
//                              climb the staircase they build and stomp his screen.
// Archetypes only: no real names, faces or brands. No crypto words in anything the player sees.
// The arena floor is the level char 'm' (solid for the reachability test); here it becomes boxes that can sink.
// Under it is a pit with a real tile floor, so phases 3 and 4 can never kill you by falling.
// Everything draws with fillRect: no canvases, gradients or images are created per frame.
import { sfx } from './audio.js';
import { S } from './sprites.js';
import { MARKET_LINES as LINES } from './media-catalog.js';

const TS = 16, PW = 10, PH = 15, STOMP = 260;
// THE MARKET's headliner: the ring light and his still body are baked once (when the arena is built), not drawn
// rect by rect every frame (that cost ~0.9 ms/frame under SwiftShader; baked it is a few drawImage calls).
let STAR = null;
function bakeStar() {
  if (STAR) return STAR;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const [ring, rg] = mk(74, 74), bulbs = [];   // origin (ox - 36, oy - 46)
  rg.fillStyle = 'rgba(255,236,170,0.10)'; rg.fillRect(6, 6, 60, 60);
  rg.fillStyle = '#fff1b8';
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2, bx = Math.round(Math.cos(a) * 34 - 1), by = Math.round(-10 + Math.sin(a) * 34 - 1);
    bulbs.push([bx, by]); rg.fillRect(bx + 36, by + 46, 3, 3);
  }
  const [body, bg] = mk(68, 70), D = (px, py, w, h, c) => { bg.fillStyle = c; bg.fillRect(px * 2, py * 2, w * 2, h * 2); };   // origin (ox - 34, oy - 36)
  D(7, 0, 20, 6, '#14101a'); D(5, 4, 24, 2, '#14101a');
  D(6, 6, 22, 14, '#8a5a3a'); D(6, 6, 22, 2, '#a8704a');
  D(5, 10, 24, 4, '#14101a'); D(7, 11, 8, 2, '#5fa8ff'); D(19, 11, 8, 2, '#5fa8ff');
  D(12, 16, 10, 1, '#3a2010'); D(13, 17, 8, 1, '#f2f2f2');  // the grin, one gold tooth
  D(18, 17, 1, 1, '#ffd34a');
  D(3, 20, 28, 14, '#2a2a3a'); D(3, 20, 4, 14, '#3a3a52'); D(27, 20, 4, 14, '#1c1c28');   // jacket, thick chain with a medallion
  D(8, 20, 18, 2, '#ffd34a'); D(9, 22, 2, 2, '#ffd34a'); D(23, 22, 2, 2, '#ffd34a'); D(11, 24, 12, 2, '#ffd34a');
  D(14, 26, 6, 5, '#ffd34a'); D(15, 27, 4, 3, '#b8860b'); D(16, 28, 2, 1, '#fff6d8');
  return (STAR = { ring, body, bulbs });
}

export const PHASES = ['THE CELEBRITY LAUNCH', 'INTO THIN AIR', 'THE LIVESTREAM SELL-OFF', 'THE COMEBACK CLIMB'];
const FANS = ['npc_host', 'npc_legend', 'npc_mystic', 'npc_grandma', 'npc_dev'];

export class MarketBoss {
  constructor(w, trigX, floorXs) {
    this.w = w; this.trig = trigX;
    if (typeof document !== 'undefined') bakeStar();   // bake the headliner now, not in the first frame of the fight
    this.active = false; this.beaten = false;
    this.phase = 0; this.hp = 12; this.pt = 0; this.cyc = -1; this.flash = 0; this.say = null; this.banner = null;
    this.x0 = Math.min(...floorXs) * TS; this.x1 = (Math.max(...floorXs) + 1) * TS;
    this.fy = 12 * TS; this.pitY = 16 * TS;
    this.floor = [];
    for (let x = this.x0; x < this.x1; x += 5 * TS) {
      const b = { t: 'mfloor', x, y: this.fy, w: Math.min(5 * TS, this.x1 - x), h: this.pitY - this.fy, open: false, sink: 0 };
      this.floor.push(b); w.boxes.push(b);
    }
    this.candles = []; this.reds = []; this.crates = []; this.mic = null; this.fans = []; this.steps = [];
    this.bx = (this.x0 + this.x1) / 2; this.by = 104; this.vis = 1;
    this.shadowX = this.bx; this.hitCd = 0; this.dealerT = 0;
    this.st = ''; this.stT = 0; this.rewound = 0;
    this.tele = w.bear ? 0.4 : 0.6;
    this.p2need = w.bear ? 4 : 3;
  }

  // ---------- helpers ----------
  speak(text, t = 2.2) {   // voiced when the generated line exists
    if (this.phase === 0 && this.banner) { if (!this.queued) this.queued = { text, t }; return; }   // the opening: his first line waits for the banner to fade (lines said meanwhile come round again next cycle)
    this.say = { text, t }; this.w.ui.say && this.w.ui.say('market', text);
  }
  addBox(b) { this.w.boxes.push(b); return b; }
  dropBox(b) { const i = this.w.boxes.indexOf(b); if (i >= 0) this.w.boxes.splice(i, 1); }
  onTop(b) { const p = this.w.p; return p.x + PW > b.x && p.x < b.x + b.w && Math.abs(p.y + PH - b.y) < 2.5; }
  overlapsP(x, y, w, h) { const p = this.w.p; return p.x < x + w && p.x + PW > x && p.y < y + h && p.y + PH > y; }
  stomps(x, y, w, h) { const p = this.w.p; return this.overlapsP(x, y, w, h) && p.vy > 0 && p.y + PH - y < 12; }
  hit(n = 1, label = 'HIT') {
    const w = this.w;
    this.hp = Math.max(0, this.hp - n); this.flash = 0.45; w.shake = 0.3; w.hitstop = 0.06; sfx.mic();
    w.float(this.bx - 10, this.by + 30, label, '#9cff9c');
  }
  clearPhase() {
    for (const c of this.candles) this.dropBox(c);
    for (const c of this.crates) this.dropBox(c);
    this.candles = []; this.reds = []; this.crates = []; this.mic = null;
    for (const e of this.w.ents) if (e.t === 'shot' && !e.friendly) e.dead = true;
  }
  next() {
    this.clearPhase(); this.phase++; this.pt = 0; this.cyc = -1; this.st = ''; this.stT = 0;
    this.banner = { text: `PHASE ${this.phase + 1} · ${PHASES[this.phase]}`, t: 2.4 };
    this.morph = 1.1; sfx.boss();
    if (this.phase === 1) this.speak(LINES.p2[0]);
  }

  // ---------- update (called every physics step, also while rewinding) ----------
  update(dt) {
    const w = this.w, p = w.p;
    if (this.beaten) return;
    if (!this.active) {
      if (p.x <= this.trig) return;
      // one message at a time: the banner (with the instruction under it) waits for the year card to leave, then his first line
      this.active = true; this.banner = { text: `THE MARKET · PHASE 1 · ${PHASES[0]}`, sub: 'Stomp the mics on the green candles!', t: 2.6, wait: Math.min(2.4, w.ui.cardLeft ? w.ui.cardLeft() : 0) };
      w.walls = [{ x: this.x0 - TS, y: 0, w: TS, h: w.pxH, open: false, wall: true, label: 'LOCKED IN UNTIL THE MARKET CLOSES' }, { x: this.x1, y: 0, w: TS, h: w.pxH, open: false, wall: true }];
      w.boxes.push(...w.walls);
      w.lockArena(this.trig); w.cp = { x: this.trig + 6, y: this.fy - PH };
      sfx.boss(); w.ui.music('market');
      return;
    }
    this.pt += dt; this.stT += dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.say && (this.say.t -= dt) <= 0) this.say = null;
    if (this.banner) { if (this.banner.wait > 0) this.banner.wait -= dt; else if ((this.banner.t -= dt) <= 0) this.banner = null; }
    if (this.queued && !this.banner) { const q = this.queued; this.queued = null; this.speak(q.text, q.t); }
    if (this.morph > 0) this.morph -= dt;
    this.hitCd = Math.max(0, this.hitCd - dt);
    // floor sink animation (visual only; solidity is b.open)
    for (const b of this.floor) b.sink += ((b.open ? this.pitY - this.fy : 0) - b.sink) * Math.min(1, dt * 6);
    // rising / sinking candles
    for (const c of [...this.candles, ...this.steps]) {
      const ny = c.y + Math.sign(c.ty - c.y) * Math.min(Math.abs(c.ty - c.y), 110 * dt);
      if (this.onTop(c) && ny < c.y) p.y -= c.y - ny;            // carry the player up
      c.h += c.y - ny; c.y = ny;
    }
    this.candles = this.candles.filter((c) => { if (c.gone && Math.abs(c.y - c.ty) < 1) { this.dropBox(c); return false; } return true; });
    if (this.mic && this.mic.on) { this.mic.y = this.mic.on.y - 14; if (this.mic.on.gone) this.mic.on = null; }
    else if (this.mic) this.mic.y = Math.min(this.fy - 14, this.mic.y + 120 * dt);
    this.updCrates(dt);
    if (this.phase === 0) this.phase1(dt);
    else if (this.phase === 1) this.phase2(dt);
    else if (this.phase === 2) this.phase3(dt);
    else this.phase4(dt);
  }

  // phase 1: green candles pump, an autograph mic rides one; then a telegraphed red crash
  phase1(dt) {
    const w = this.w, p = w.p, CYC = 5.4, c = this.pt % CYC, n = Math.floor(this.pt / CYC);
    this.bx = (this.x0 + this.x1) / 2 + Math.sin(this.pt * 0.6) * 70 - 17; this.by = 104 + Math.sin(this.pt * 2) * 3;
    if (n !== this.cyc) {
      this.cyc = n;
      for (const k of this.candles) { k.ty = this.fy; k.gone = true; }
      const slots = [1, 3, 5, 8, 10, 12].map((s) => s + ((n * 7 + s) % 2));   // every other slot is picked, so candles stay ≥ 4 tiles apart
      const pick = [slots[n % 6], slots[(n + 2) % 6], slots[(n + 4) % 6]];
      pick.forEach((s, i) => this.candles.push(this.addBox({ t: 'mcandle', x: this.x0 + s * TS, y: this.fy, ty: this.fy - (28 + ((n + i) % 3) * 10), w: 2 * TS, h: 0, open: false })));
      const on = this.candles[this.candles.length - 1 - (n % 3)];
      this.mic = { x: on.x + 12, y: on.ty - 14, w: 8, h: 14, on };
      this.speak(LINES.p1[0], 2);
      this.reds = [];
    }
    if (c > 1.6 && c < 1.6 + dt * 1.5 && this.crates.length < 3) { this.throwCrate(); this.speak(LINES.p1[2], 1.6); }
    const warnAt = 3.0, hitAt = warnAt + this.tele;
    if (c >= warnAt && !this.reds.length) {
      this.speak(LINES.p1[1], 1.8);
      // red crash along the whole floor, except under the green candles
      let x = this.x0;
      const safe = this.candles.filter((k) => !k.gone).map((k) => [k.x - 2, k.x + k.w + 2]).sort((a, b) => a[0] - b[0]);
      for (const [a, b] of safe) { if (a - x > 6) this.reds.push({ x, w: a - x, h: 0 }); x = Math.max(x, b); }
      if (this.x1 - x > 6) this.reds.push({ x, w: this.x1 - x, h: 0 });
      sfx.creak();
    }
    const live = c >= hitAt && c < hitAt + 0.9;
    for (const r of this.reds) {
      r.h = live ? Math.min(22, r.h + 160 * dt) : Math.max(0, r.h - 120 * dt);
      if (live && r.h > 4 && this.overlapsP(r.x, this.fy - r.h, r.w, r.h)) w.hurt('Red candle!');
    }
    if (c >= hitAt + 1.2) this.reds = this.reds.filter((r) => r.h > 0);
    if (this.mic && this.stomps(this.mic.x, this.mic.y, this.mic.w, this.mic.h)) {
      p.vy = -STOMP; this.mic = null; this.hit(1, ['"Where is the product?"', '"Show the receipts!"', '"We see you."'][12 - this.hp] || 'HIT');
      if (this.hp <= 9) this.next();
    }
  }
  throwCrate() {
    const k = { t: 'mcrate', x: this.bx + 10, y: this.by + 20, w: 14, h: 12, vx: (this.w.p.x - this.bx) * 0.5, vy: -60, open: true, landed: false };
    this.crates.push(k);
  }
  updCrates(dt) {
    const w = this.w, p = w.p;
    for (const k of this.crates) {
      if (!k.landed) {
        k.vy += 420 * dt; k.x += k.vx * dt; k.y += k.vy * dt;
        k.x = Math.max(this.x0 + 2, Math.min(this.x1 - k.w - 2, k.x));
        const floorY = this.floor.some((b) => !b.open) ? this.fy : this.pitY;
        if (k.y + k.h >= floorY) { k.y = floorY - k.h; k.landed = true; k.open = false; this.addBox(k); }
        if (this.overlapsP(k.x, k.y, k.w, k.h) && p.hurt <= 0) w.hurt('Signed merch!');
      }
      // ground pound nearby or a dash into it smashes it for coins
      const near = Math.abs(k.x + k.w / 2 - (p.x + PW / 2)) < 30 && Math.abs(k.y + k.h - (p.y + PH)) < 20;
      if (k.landed && ((this.poundAt && near) || (p.dashT > 0 && this.overlapsP(k.x - 3, k.y, k.w + 6, k.h)))) {
        k.dead = true; this.dropBox(k); w.coins += 3; w.burst(k.x + 7, k.y + 6, 14, '#c98a4a', 110, 0.6, 220); w.float(k.x - 10, k.y - 6, 'MERCH SMASHED +3', '#ffd34a'); sfx.pound && sfx.pound();
      }
    }
    this.poundAt = false;
    this.crates = this.crates.filter((k) => !k.dead);
  }
  pound() { this.poundAt = true; }

  // phase 2: invisible; only its shadow shows. Fee bubbles from a possessed fee dealer (or a dash) hit it.
  phase2(dt) {
    const w = this.w, p = w.p, left = this.x0 + 3 * TS, right = this.x1 - 3 * TS;
    this.shadowX = (left + right) / 2 + Math.sin(this.pt * 0.55) * (right - left) / 2 * 0.9 + Math.sin(this.pt * 1.7) * 20;
    this.bx = this.shadowX - 15; this.by = 100;
    if ((this.dustT = (this.dustT || 0) + dt) > 0.3) { this.dustT = 0; for (let i = 0; i < 3; i++) w.parts.push({ x: this.shadowX + (Math.random() - 0.5) * 30, y: this.fy - 1, vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 30, life: 0.5, max: 0.5, color: '#9aa6c8', grav: 60, size: 1 }); }
    // keep one fee dealer in the arena
    const dealer = w.ents.find((e) => e.t === 'tg' && e.arena && !e.dead);
    if (!dealer && !(p.possess && p.possess.e && p.possess.e.t === 'tg')) {
      this.dealerT += dt;
      if (this.dealerT > 1.2) { this.dealerT = 0; const side = p.x < (this.x0 + this.x1) / 2 ? this.x1 - 4 * TS : this.x0 + 3 * TS; w.ents.push({ t: 'tg', x: side, y: this.fy - 16, w: 12, h: 16, cd: 2.2, alive: true, arena: true }); w.float(side - 20, this.fy - 30, 'A FEE DEALER LOGS IN', '#ffd34a'); }
    }
    // falling puffs of thin air
    if (Math.floor(this.pt / 2.4) !== this.cyc) {
      this.cyc = Math.floor(this.pt / 2.4);
      w.ents.push({ t: 'shot', kind: 'bubble', x: this.shadowX - 7, y: 100, w: 14, h: 9, vx: 0, vy: 30, g: 200, life: 3, msg: 'Into thin air' });
    }
    const sx0 = this.shadowX - 16, sx1 = this.shadowX + 16;
    let hit = false;
    for (const e of w.ents) if (e.t === 'shot' && e.friendly && !e.dead && e.x + e.w > sx0 && e.x < sx1 && e.y < this.fy) { e.dead = true; hit = true; }
    if (!hit && p.dashT > 0 && p.x + PW > sx0 && p.x < sx1 && p.y + PH > this.fy - 70) hit = true;
    if (hit && this.hitCd <= 0) {
      this.hitCd = 0.7; this.hp = Math.max(6, this.hp - 3 / this.p2need); this.flash = 0.45; w.shake = 0.3; sfx.mic();
      w.float(this.shadowX - 20, this.fy - 40, 'FOUND YOU', '#9cff9c'); this.speak(LINES.p2[1], 1.4);
      if (this.hp <= 6.01) { this.hp = 6; for (const e of w.ents) if (e.arena) { e.dead = true; e.alive = false; } this.next(); this.speak(LINES.p3[0], 2.2); }
    }
  }

  // phase 3: the sell-off. Floor drops; HOLD R rewinds it (free); his sell order hits him; then it drops for good.
  phase3(dt) {
    const w = this.w, p = w.p;
    this.bx = (this.x0 + this.x1) / 2 - 17; this.by = 104 + Math.sin(this.pt * 2.2) * 3;
    if (!this.st) { this.st = 'intro'; this.stT = 0; }
    if (this.st === 'intro' && this.stT > 2.2) { this.st = 'drop'; this.stT = 0; this.speak(LINES.p3[1], 2); this.pullRug(); this.rewound = 0; }
    else if (this.st === 'drop') {
      this.prevFree ??= w.freeRevert; w.freeRevert = true;               // rewinding is free here
      if (w.reverting) {
        this.rewound += dt;
        if (p.y + PH <= this.fy + 2) for (const b of this.floor) b.open = false;   // solid again once you are back above it
      } else for (const b of this.floor) if (p.y + PH > this.fy + 2) b.open = true;
      if (this.rewound > 0.5 && !w.reverting && !this.floor.some((b) => b.open)) {
        this.hit(3, 'HIS OWN SELL ORDER'); this.speak(LINES.hit3, 1.6); this.st = 'laugh'; this.stT = 0;
        w.freeRevert = this.prevFree; this.prevFree = undefined;
      }
      if (this.stT > 10 && !this.hinted) { this.hinted = true; w.ui.toast(w.ui.touch ? 'Hold ⟲ to rewind. It is free here.' : 'Hold R to rewind. It is free here.'); }
    } else if (this.st === 'laugh' && this.stT > 2.4) {
      this.speak(LINES.again, 2.2); this.pullRug(); w.noRevert = 'REWIND FAILED: OUT OF CREDIT'; this.st = 'fall'; this.stT = 0;
    } else if (this.st === 'fall' && p.y + PH >= this.pitY - 2 && p.dead <= 0) {
      this.next(); this.spawnFans(); w.ui.toast('The people he called suckers are down here with you. Reach them.');
    }
  }
  pullRug() {
    for (const b of this.floor) b.open = true;
    this.w.shake = 0.5; sfx.scam();
    for (const c of this.crates) this.dropBox(c); this.crates = [];
  }

  // phase 4: every fan you reach lifts one green candle; climb and stomp his screen
  spawnFans() {
    this.fans = [0, 3, 6, 9, 12].map(   // in the gaps between the steps (tiles 1, 4, 7, 10, 13)
      (s, i) => ({ x: this.x0 + s * TS, y: this.pitY - 16, sprite: FANS[i], joined: false, hop: 0 }));
    this.steps = [];
  }
  phase4(dt) {
    const w = this.w, p = w.p;
    w.noRevert = 'REWIND FAILED: OUT OF CREDIT';
    for (const f of this.fans) {
      f.hop = Math.max(0, f.hop - dt);
      if (!f.joined && this.overlapsP(f.x, f.y, 12, 16)) {
        f.joined = true; f.hop = 0.5; const i = this.steps.length;
        const st = { t: 'mcandle', x: this.x0 + (1 + i * 3) * TS, y: this.pitY, ty: this.pitY - 22 * (i + 1), w: 2 * TS, h: 0, open: false };
        this.steps.push(this.addBox(st)); sfx.pump && sfx.pump();
        w.float(f.x - 24, f.y - 14, "WE'RE STILL HERE", '#9cff9c'); if (i === 0 && w.ui.say) w.ui.say('npc', LINES.fans);
        if (this.steps.length === this.fans.length) { this.speak(LINES.p4, 2.6); this.st = 'open'; }
      }
    }
    const top = this.steps[this.fans.length - 1];
    const tx = top ? top.x - 40 : (this.x0 + this.x1) / 2 - 17, ty = top ? top.ty - 40 : 104;   // hovers up-left of the top step: one jump from it lands on him
    this.bx += (tx - this.bx) * Math.min(1, dt * 2); this.by += (ty + Math.sin(this.pt * 3) * 3 - this.by) * Math.min(1, dt * 2);
    if (this.st === 'open' && this.hitCd <= 0 && this.stomps(this.bx, this.by, 34, 30)) {
      p.vy = -STOMP; this.hitCd = 0.5; this.hit(1, 'BUY!');
      if (this.hp <= 0) this.defeat();
    }
  }
  defeat() {
    const w = this.w;
    this.beaten = true; this.clearPhase(); w.ui.music('level'); w.noRevert = null;
    for (const wl of w.walls) wl.open = true;
    const st = w.ents.find((e) => e.t === 'stall'); if (st) st.hidden = false;
    w.burst(this.bx + 17, this.by + 15, 60, '#2ee86a', 190, 1, 120); w.burst(this.bx + 17, this.by + 15, 30, '#ffffff', 150, 0.8, 120);
    for (let i = 0; i < 16; i++) { const a = Math.PI * (0.15 + 0.7 * Math.random()), sp = 120 + Math.random() * 120; w.ents.push({ t: 'scatter', x: this.bx + 15, y: this.by + 15, w: 8, h: 8, vx: -Math.cos(a) * sp, vy: -Math.sin(a) * sp, life: 6, grace: 0.3 }); }
    w.score += 10000; w.float(this.bx - 20, this.by - 10, 'BOSS BONUS +10000', '#ffd34a');
    w.ui.toast('THE MARKET crashed. The community decides, not the dev.'); sfx.win();
  }

  // ---------- draw (world pixels, low-res buffer) ----------
  draw(g, cx, cy, t) {
    if (!this.active) return;
    const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x - cx), Math.round(y - cy), Math.round(w), Math.round(h)); };
    // the chart floor
    for (const b of this.floor) {
      const y = b.y + b.sink;
      const H = this.pitY - y;
      if (H <= 0) continue;
      R(b.x, y, b.w, H, '#0d1530');
      for (let gx = b.x + 8; gx < b.x + b.w; gx += 16) R(gx, y + 3, 1, H - 3, '#162246');
      for (let gy = y + 18; gy < this.pitY - 14; gy += 14) R(b.x, gy, b.w, 1, '#1c2b5a');                 // price grid: chart paper
      if (H > 12) for (let i = 4; i < b.w; i += 8) { const k = (b.x + i) >> 3;                          // ticker lights, like an order book
        R(b.x + i - 1, y + 7, 2, 2, (t * 3 + k * 7) % 5 < 1 ? '#2ee86a' : (t * 2 + k * 5) % 7 < 1 ? '#ff2f45' : '#22305e'); }
      if (H > 20) for (let i = 2; i < b.w - 8; i += 13) {                                              // the crowd below (the fans of phase 4)
        const hx = b.x + i + ((b.x + i * 7) % 3), hy = this.pitY - 12 - (((b.x + i) / 13 | 0) % 2) * 2;
        R(hx + 2, hy, 5, 5, '#0a0f22'); R(hx, hy + 5, 9, this.pitY - hy - 5, '#0a0f22'); R(hx + 2, hy, 5, 1, '#24346a'); R(hx, hy + 5, 2, 1, '#24346a'); R(hx + 7, hy + 5, 2, 1, '#24346a');   // a faint rim light so they read
      }
      R(b.x, this.pitY - 4, b.w, 4, 'rgba(255,47,69,0.15)');                                            // the pit glows red: the drop is coming
      R(b.x, y, b.w, 2, b.open ? '#ff5a6a' : '#5b8cff');
    }
    // red crash (telegraph outline, then candles)
    for (const r of this.reds) {
      if (r.h <= 0) { if ((t * 10) % 2 < 1) { R(r.x, this.fy - 22, r.w, 1, '#ff2f45'); R(r.x, this.fy - 22, 1, 22, '#ff2f45'); R(r.x + r.w - 1, this.fy - 22, 1, 22, '#ff2f45'); } continue; }
      for (let x = r.x + 2; x < r.x + r.w - 4; x += 7) { R(x + 2, this.fy - r.h - 3, 1, 3, '#ffb0b8'); R(x, this.fy - r.h, 5, r.h, '#ff2f45'); R(x, this.fy - r.h, 1, r.h, '#ff7a88'); }
    }
    // green candles (phase 1 platforms, phase 4 staircase)
    for (const c of [...this.candles, ...this.steps]) {
      if (c.h <= 0) continue;
      R(c.x + c.w / 2 - 1, c.y - 5, 2, 5, '#b8ffcc');
      R(c.x + 2, c.y, c.w - 4, c.h, '#1fae4e'); R(c.x + 2, c.y, 3, c.h, '#5cff8e'); R(c.x + c.w - 5, c.y, 3, c.h, '#127a34'); R(c.x + 2, c.y, c.w - 4, 2, '#b8ffcc');
    }
    for (const k of this.crates) { R(k.x, k.y, k.w, k.h, '#8a5a2a'); R(k.x + 1, k.y + 1, k.w - 2, k.h - 2, '#c98a4a'); R(k.x + 1, k.y + 5, k.w - 2, 1, '#8a5a2a'); R(k.x + 5, k.y + 3, 4, 4, '#ffd34a'); }
    if (this.mic && S.mic) g.drawImage(S.mic, Math.round(this.mic.x - cx) - 1, Math.round(this.mic.y - cy) - 1 + Math.round(Math.sin(t * 6)));
    // fans
    for (const f of this.fans) { const sp = S[f.sprite]; if (sp) g.drawImage(f.x > this.w.p.x ? sp.l : sp.r, Math.round(f.x - cx) - 1, Math.round(f.y - cy - (f.hop > 0 ? Math.abs(Math.sin(f.hop * 12)) * 6 : 0)) - 1); if (!f.joined && (t * 3) % 2 < 1) R(f.x + 4, f.y - 8, 4, 4, '#9cff9c'); }
    // the boss
    if (this.beaten) return;
    if (this.flash > 0 && (this.flash * 20) % 2 < 1) g.globalAlpha = 0.45;
    if (this.morph > 0) this.drawFace(R, this.bx, this.by, t);
    else if (this.phase === 0) this.drawStar(R, this.bx, this.by, t, g, cx, cy);
    else if (this.phase === 1) this.drawShadow(R, t);
    else this.drawPhone(R, this.bx, this.by, t);
    g.globalAlpha = 1;
  }
  drawFace(R, x, y, t) {   // the candle face it shapeshifts through
    const hs = [14, 22, 30, 22, 14];
    hs.forEach((h, i) => { const up = i % 2 === 0; R(x + 2 + i * 7, y + 30 - h, 5, h, up ? '#2ee86a' : '#ff2f45'); R(x + 4 + i * 7, y + 26 - h, 1, 4, '#fff'); });
    R(x + 9, y + 14, 4, 4, '#fff'); R(x + 23, y + 14, 4, 4, '#fff'); R(x + 10, y + 15, 2, 2, '#14101a'); R(x + 24, y + 15, 2, 2, '#14101a');
  }
  drawStar(R, x, y, t, g, cx, cy) {   // the unnamed superstar, headliner size: ring light, shades, gold chain, a mic, bouncing on the beat
    const k = 2, ox = x + 17, oy = y + 18;                 // drawn at 2x around his old centre, so nothing else moves
    const bob = -Math.round(Math.abs(Math.sin(t * Math.PI * 2.43)) * 2);   // 146 bpm, the market loop
    const D = (px, py, w, h, c) => R(ox + (px - 17) * k, oy + (py - 18 + bob) * k, w * k, h * k, c);
    const st = bakeStar();
    // ring light behind him (baked, every bulb lit); then the few bulbs that are off this instant, a broken circle
    g.drawImage(st.ring, Math.round(ox - 36 - cx), Math.round(oy - 46 - cy));
    for (let i = (10 - (((t * 10) | 0) % 10)) % 10; i < 40; i += 10) { const b = st.bulbs[i]; R(ox + b[0], oy + b[1], 3, 3, '#8a7440'); }
    R(ox - 52, oy + 44, 104, 4, 'rgba(255,230,140,0.35)');  // stage light pool
    g.drawImage(st.body, Math.round(ox - 34 - cx), Math.round(oy - 36 + bob * k - cy));   // cap, face, shades, grin, jacket, chain (baked)
    const gl = ((t * 2) % 3) | 0; D(8 + gl * 2, 11, 1, 1, '#ffffff'); D(20 + gl * 2, 11, 1, 1, '#ffffff');   // a moving glint on the shades
    // arm up with the mic
    const mic = Math.round(Math.sin(t * 8));
    D(29, 14 + mic, 3, 8, '#cfcfcf'); D(28, 11 + mic, 5, 4, '#6a6a6a'); D(29, 12 + mic, 1, 1, '#9a9a9a');
  }
  drawShadow(R, t) {   // INTO THIN AIR: only the shadow it casts, plus a heat shimmer
    const x = this.shadowX, y = this.fy, p = this.w.p;
    R(x - 24, y - 2, 48, 2, 'rgba(0,0,0,0.3)'); R(x - 18, y - 4, 36, 4, 'rgba(0,0,0,0.6)'); R(x - 12, y - 5, 24, 1, 'rgba(0,0,0,0.4)');
    // heat shimmer rising from the shadow (follows it, up to 40 px), readable with the lighting off too
    for (let i = 0; i < 6; i++) { const sx = x - 15 + i * 6 + Math.round(Math.sin(t * 9 + i) * 2); R(sx, y - 8 - ((t * 40 + i * 13) % 34), 2, 6, 'rgba(255,255,255,0.45)'); }
    if (Math.abs(p.x + PW / 2 - x) < 40 && (t * 60 | 0) % 10 === 0) { R(x - 10, y - 46, 8, 3, 'rgba(95,168,255,0.7)'); R(x + 2, y - 46, 8, 3, 'rgba(95,168,255,0.7)'); R(x - 2, y - 46, 4, 1, 'rgba(95,168,255,0.7)'); }   // his shades flicker in up close
  }
  drawPhone(R, x, y, t) {   // the livestream: a phone with an unnamed streamer-dev and a LIVE tag
    R(x, y, 34, 30, '#14101a'); R(x + 2, y + 2, 30, 26, '#262a44');
    R(x + 11, y + 6, 12, 12, '#c98a5a'); R(x + 10, y + 4, 14, 4, '#3a2a6a'); R(x + 9, y + 8, 2, 6, '#3a2a6a'); R(x + 23, y + 8, 2, 6, '#3a2a6a');
    R(x + 13, y + 10, 2, 2, '#14101a'); R(x + 19, y + 10, 2, 2, '#14101a'); R(x + 14, y + 14, 6, 1 + ((t * 6) % 2 < 1 ? 1 : 0), '#7a2a2a');
    R(x + 8, y + 18, 18, 10, '#3a2a6a'); R(x + 3, y + 3, 9, 4, '#ff2f45'); R(x + 4, y + 4, 1, 2, '#fff'); R(x + 6, y + 4, 1, 2, '#fff'); R(x + 8, y + 4, 2, 2, '#fff');
  }

  // ---------- crisp text (full-resolution canvas) ----------
  text(g, scale, sx, sy, VV, big, touch) {
    if (!this.active || this.beaten) return;
    const pips = '◆'.repeat(Math.ceil(this.hp)) + '◇'.repeat(12 - Math.ceil(this.hp));
    g.font = `800 ${Math.round(5 * scale)}px system-ui, sans-serif`; g.textBaseline = 'top'; g.textAlign = 'center'; g.lineWidth = scale;
    const label = `THE MARKET · ${PHASES[this.phase]}`;
    const ly = VV.y + VV.h - 17 * scale;   // at the bottom: toasts use the top
    g.strokeStyle = '#14101a'; g.strokeText(label, VV.x + VV.w / 2, ly); g.fillStyle = '#b8ffcc'; g.fillText(label, VV.x + VV.w / 2, ly);
    g.font = `800 ${Math.round(4.4 * scale)}px system-ui, sans-serif`;
    g.strokeText(pips, VV.x + VV.w / 2, ly + 7 * scale); g.fillStyle = '#ff7a88'; g.fillText(pips, VV.x + VV.w / 2, ly + 7 * scale);
    if (this.say) {
      g.font = `800 ${Math.round(4.6 * scale)}px system-ui, sans-serif`;
      const x = Math.max(VV.x + 70 * scale, Math.min(VV.x + VV.w - 70 * scale, sx(this.phase === 1 ? this.shadowX : this.bx + 17))), y = sy((this.phase === 1 ? 108 : this.by + (this.phase === 0 && !(this.morph > 0) ? 58 : 34)));
      g.strokeText(this.say.text, x, y); g.fillStyle = '#ffffff'; g.fillText(this.say.text, x, y);
    }
    g.textAlign = 'left';
    if (this.banner) {
      if (this.banner.wait > 0) return;
      big(this.banner.text, '#b8ffcc', VV.y + VV.h * 0.3);
      if (this.banner.sub) {
        g.font = `800 ${Math.round(Math.min(6 * scale, VV.w / this.banner.sub.length * 1.7))}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = scale * 1.2;
        g.strokeStyle = '#14101a'; g.strokeText(this.banner.sub, VV.x + VV.w / 2, VV.y + VV.h * 0.3 + 10 * scale); g.fillStyle = '#ffffff'; g.fillText(this.banner.sub, VV.x + VV.w / 2, VV.y + VV.h * 0.3 + 10 * scale);
        g.textAlign = 'left';
      }
    }
    else if (this.phase === 2 && this.st === 'drop' && !this.w.reverting && this.stT > 0.6) big(touch ? 'HOLD ⟲. REWIND.' : 'HOLD R. REWIND.', '#ffd34a', VV.y + VV.h * 0.36);
  }
}
