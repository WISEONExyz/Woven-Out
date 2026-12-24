// THE COURT: lose your last heart to a scammer and you wake up on a Lagos street court at night,
// playing the fake WiseOne 1v1 for your name. Half court, one hoop, first to 3, make-it-take-it, 60 s.
// Same buttons as the platformer: jump to jump, RELEASE jump near the top to shoot, dash to steal / cross over.
import { S, drawGlitch, hash } from './sprites.js';
import { makeScene } from './scenery.js';
import { sfx } from './audio.js';

const G = 1500, BG = 820, RUN = 122, JUMP = 400, PW = 10, PH = 15, FIRST_TO = 3, TIME = 60;
const AX = (img, x) => Math.round(x + PW / 2 - img.width / 2), AY = (img, y) => Math.round(y + PH + 1 - img.height);

export class Court {
  // foe / speed / acc / react / intro / end are for 1v1 Hoops (Modes); story THE COURT uses the defaults
  constructor({ theme, skill = 0.62, touch = false, onEnd, foe = 'FAKE YOU', speed = 1, acc = 0, react = 0, intro = null, end = null }) {
    this.theme = theme; this.skill = skill; this.touch = touch; this.onEnd = onEnd;
    this.foe = foe; this.speed = speed; this.acc = acc; this.react = react; this.intro = intro; this.end = end;
    this.score = [0, 0]; this.time = TIME; this.t = 0; this.phase = 'intro'; this.phaseT = 3.2;
    this.texts = []; this.netT = 0; this.W = 0;
  }
  layout(W) {
    if (this.W === W) return;
    this.W = W;
    this.floor = 206; this.board = W - 24; this.rimB = W - 28; this.rimF = W - 46; this.rimY = 120;
    if (!this.me) this.reset(0);
  }
  // possession to side `who` (0 = you, 1 = the fake): check ball at the top of the key
  reset(who) {
    const W = this.W;
    this.me = { x: W * 0.22, y: this.floor - PH, vx: 0, vy: 0, face: 1, ground: true, dashT: 0, safe: 0, anim: 0, side: 0 };
    this.bot = { x: W * 0.58, y: this.floor - PH, vx: 0, vy: 0, face: -1, ground: true, dashT: 0, safe: 0, anim: 0, side: 1, think: 0, spot: 0, hold: 0 };
    if (who === 1) { [this.me.x, this.bot.x] = [W * 0.58, W * 0.22]; this.me.face = -1; this.bot.face = 1; }
    this.ball = { x: 0, y: 0, vx: 0, vy: 0, r: 3.5, holder: who === 0 ? this.me : this.bot, shooter: null, grace: 0, air: 0 };
    this.bot.spot = W * (0.4 + Math.random() * 0.3); this.bot.hold = 0;
  }
  float(x, y, text, color = '#fff') { this.texts.push({ x, y, text, color, t: 1.1 }); }

  update(dt, input) {
    if (!this.W) return;
    this.t += dt; this.netT = Math.max(0, this.netT - dt);
    for (let i = this.texts.length - 1; i >= 0; i--) { const q = this.texts[i]; q.t -= dt; q.y -= 14 * dt; if (q.t <= 0) this.texts.splice(i, 1); }
    if (this.phase === 'intro') { this.phaseT -= dt; if (this.phaseT <= 0) { this.phase = 'play'; sfx.check(); } this.placeBall(); return; }
    if (this.phase === 'pause') { this.phaseT -= dt; if (this.phaseT <= 0) { this.reset(this.next); this.phase = 'play'; } this.placeBall(); return; }
    if (this.phase === 'end') { this.phaseT -= dt; if (this.phaseT <= 0 && !this.ended) { this.ended = true; this.onEnd(this.won); } return; }
    this.time -= dt;
    if (this.time <= 0) return this.finish(this.score[0] >= this.score[1]);       // tie goes to you
    const steps = Math.ceil(dt / (1 / 240));
    for (let i = 0; i < steps; i++) this.step(dt / steps, input, i === 0);
  }
  step(dt, input, first) {
    const me = this.me, bot = this.bot, b = this.ball;
    // ---- you ----
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    this.moveBody(me, dir, first && input.jumpPressed, dt);
    if (first && input.dashPressed) this.dash(me, dir || me.face);
    if (b.holder === me && !me.ground && me.jumping && !input.jump) this.shoot(me);
    if (me.ground) me.jumping = false;
    // ---- the fake ----
    this.botThink(dt);
    // ---- ball ----
    b.grace = Math.max(0, b.grace - dt);
    if (b.holder) this.placeBall(); else this.ballPhysics(dt);
    // steals happen on dash contact; pickups on touch
    for (const p of [me, bot]) {
      if (!b.holder && b.grace <= 0 && this.touchBall(p)) { b.holder = p; b.shooter = null; sfx.coin(); }
      p.safe = Math.max(0, p.safe - dt); p.dashT = Math.max(0, p.dashT - dt); p.anim += dt;
    }
    const h = b.holder;
    if (h) { const o = h === me ? bot : me; if (o.dashT > 0 && h.safe <= 0 && Math.abs(o.x - h.x) < 15 && Math.abs(o.y - h.y) < 14) { if (Math.random() < (o === bot ? 0.35 + this.skill * 0.4 : 0.6)) { b.holder = o; o.dashT = 0; this.float(o.x - 10, o.y - 12, 'STOLEN!', o === me ? '#7dffb0' : '#ff7a88'); sfx.stomp(); } o.dashT = 0; } }
  }
  moveBody(p, dir, jumpPressed, dt) {
    const sp = p === this.bot ? RUN * (0.86 + this.skill * 0.28) * this.speed : RUN;
    if (p.dashT > 0) p.vx = p.face * 230;
    else if (dir) { p.vx += dir * 1400 * dt; if (Math.abs(p.vx) > sp) p.vx = Math.sign(p.vx) * sp; p.face = dir; }
    else if (p.ground) { const f = 1800 * dt; p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f; }
    if (jumpPressed && p.ground) { p.vy = -JUMP; p.ground = false; p.jumping = true; sfx.jump(); }
    p.vy += G * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.y + PH >= this.floor) { if (!p.ground && p.vy > 200) sfx.land(); p.y = this.floor - PH; p.vy = 0; p.ground = true; }
    p.x = Math.max(6, Math.min(this.board - PW - 4, p.x));
  }
  dash(p, dir) {
    if (p.dashT > 0 || p.dashCd > this.t) return;
    p.face = dir; p.dashT = 0.13; p.dashCd = this.t + 0.5; sfx.dash();
    if (this.ball.holder === p) { p.safe = 0.45; this.float(p.x - 14, p.y - 12, 'CROSSOVER', '#ffd34a'); }
  }
  placeBall() {
    const b = this.ball, h = b.holder; if (!h) return;
    if (h.ground) { b.x = h.x + PW / 2 + h.face * 7; b.y = h.y + 10 + Math.abs(Math.sin(this.t * 9)) * 4; }
    else { b.x = h.x + PW / 2 + h.face * 3; b.y = h.y - 3; }
    b.vx = 0; b.vy = 0;
  }
  // a release at the top of the jump is a good shot; close to the rim is a layup
  shoot(p, qOverride) {
    const b = this.ball, o = p === this.me ? this.bot : this.me;
    const tx = (this.rimF + this.rimB) / 2, ty = this.rimY - 2;
    let q = qOverride ?? Math.max(0, 1 - Math.abs(p.vy) / 260);
    const dx = tx - b.x, dist = Math.abs(dx);
    if (dist < 40) q = Math.min(1, q + 0.3);                                   // layup
    const contested = Math.abs(o.x - p.x) < 20 && !o.ground;
    if (contested) q -= 0.3;
    if (p === this.me) this.lastQ = q;
    const T = Math.max(0.42, Math.min(1.05, 0.42 + dist / 430));
    const err = (1 - Math.max(0, q)) * (16 + dist * 0.06) * (Math.random() * 2 - 1) + (Math.random() - 0.5) * 2;
    b.vx = (dx + err) / T; b.vy = (ty - b.y - 0.5 * BG * T * T) / T;
    b.holder = null; b.shooter = p; b.grace = 0.25; b.air = 0; b.blockable = contested ? o : null;
    p.jumping = false; sfx.dash();
    this.float(p.x - 8, p.y - 14, q > 0.85 ? 'PERFECT' : q > 0.6 ? 'GOOD' : q > 0.3 ? 'EARLY' : 'BRICK', q > 0.6 ? '#7dffb0' : '#ffd34a');
  }
  ballPhysics(dt) {
    const b = this.ball, py = b.y;
    b.air += dt;
    b.vy += BG * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    // block: the defender's hand in the first moments of the shot
    if (b.blockable && b.air < 0.2) { const o = b.blockable; if (Math.abs(b.x - (o.x + PW / 2)) < 9 && b.y > o.y - 10 && b.y < o.y + 4) { b.vx = -b.vx * 0.4 - 30 * Math.sign(b.vx || 1); b.vy = -90; b.blockable = null; b.shooter = null; this.float(o.x - 10, o.y - 14, 'BLOCKED', o === this.me ? '#7dffb0' : '#ff7a88'); sfx.pound(); } }
    // rim (two points), backboard, floor, fence
    for (const rx of [this.rimF, this.rimB]) {
      const dx = b.x - rx, dy = b.y - this.rimY, d = Math.hypot(dx, dy);
      if (d < b.r + 1.5 && d > 0) { const nx = dx / d, ny = dy / d, dot = b.vx * nx + b.vy * ny; if (dot < 0) { b.vx -= 1.55 * dot * nx; b.vy -= 1.55 * dot * ny; sfx.tick(); } b.x = rx + nx * (b.r + 1.6); b.y = this.rimY + ny * (b.r + 1.6); if (ny < -0.8) b.vx += (dx > 0 ? 1 : -1) * 10; }   // a ball sitting on top of the rim rolls off
    }
    if (b.x + b.r > this.board && b.y > this.rimY - 30 && b.y < this.rimY + 8) { b.x = this.board - b.r; b.vx = -Math.abs(b.vx) * 0.6; sfx.tick(); }
    if (b.x + b.r > this.W - 2) { b.x = this.W - 2 - b.r; b.vx = -Math.abs(b.vx) * 0.5; }
    if (b.x - b.r < 3) { b.x = 3 + b.r; b.vx = Math.abs(b.vx) * 0.6; }
    if (b.y + b.r > this.floor) { b.y = this.floor - b.r; if (Math.abs(b.vy) > 60) sfx.land(); b.vy = -Math.abs(b.vy) * 0.62; b.vx *= 0.88; if (Math.abs(b.vy) < 40) b.vy = 0; b.shooter = null; }
    // behind the backboard (pole, fence) no one can reach: it bounces off the pole back into play
    const out = this.board - 3;
    if (b.x > out && b.y + b.r >= this.floor - 1) { b.vx = -(70 + Math.random() * 30); b.vy = -120; sfx.tick(); }
    // safety net: a loose ball that stops anywhere out of reach gets kicked back toward the court
    // (measured by how far it has moved, so a ball jittering on the rim counts as stopped)
    if (b.ax === undefined || Math.hypot(b.x - b.ax, b.y - b.ay) > 4) { b.ax = b.x; b.ay = b.y; b.still = 0; } else b.still = (b.still || 0) + dt;
    if (b.still > 1.2 && (b.x > out || b.x < 8 || b.y + b.r < this.floor - 40)) { b.vx = b.x > this.W / 2 ? -90 : 90; b.vy = -110; b.still = 0; b.ax = undefined; }
    // through the hoop, going down
    if (py < this.rimY && b.y >= this.rimY && b.vy > 0 && b.x > this.rimF + 1.5 && b.x < this.rimB - 1.5 && b.shooter) this.basket(b.shooter);
  }
  touchBall(p) { const b = this.ball; return b.x > p.x - 3 && b.x < p.x + PW + 3 && b.y > p.y - 4 && b.y < p.y + PH + 2; }
  basket(p) {
    const side = p.side; this.score[side]++; this.netT = 0.5; this.ball.shooter = null;
    sfx.big(); this.float((this.rimF + this.rimB) / 2 - 6, this.rimY - 14, '+1', side ? '#ff7a88' : '#7dffb0');
    if (this.score[side] >= FIRST_TO) return this.finish(side === 0);
    this.phase = 'pause'; this.phaseT = 0.9; this.next = side;           // make it, take it
  }
  finish(won) { this.phase = 'end'; this.phaseT = 2.4; this.won = won; won ? sfx.win() : sfx.die(); }

  // ---------- the fake WiseOne ----------
  botThink(dt) {
    const bot = this.bot, me = this.me, b = this.ball, s = this.skill, W = this.W;
    let dir = 0, jump = false;
    bot.think -= dt;
    if (b.holder === bot) {
      bot.hold += dt;
      const close = this.rimF - bot.x < 42;
      const target = close ? this.rimF - 30 : bot.spot;
      if (Math.abs(target - bot.x) > 5) dir = Math.sign(target - bot.x);
      // a defender right in front: cross over sometimes
      if (me.x > bot.x && me.x - bot.x < 18 && me.ground && Math.random() < s * dt * 2.2) this.dash(bot, 1);
      if (bot.ground && (Math.abs(target - bot.x) <= 5 || bot.hold > 2.6) && bot.think <= 0) { jump = true; bot.think = 0.4 + this.react; bot.wantShot = true; }
      if (!bot.ground && bot.wantShot && bot.vy > -40) { bot.wantShot = false; this.shoot(bot, Math.max(0, Math.min(1, s * 0.85 + Math.random() * 0.25 + this.acc))); bot.spot = W * (0.4 + Math.random() * 0.3); bot.hold = 0; }
    } else if (b.holder === me) {
      const guard = me.x + 20 + (1 - s) * 8;                                  // stay between you and the hoop
      if (Math.abs(guard - bot.x) > 3) dir = Math.sign(guard - bot.x);
      if (!me.ground && me.jumping && Math.abs(me.x - bot.x) < 30 && bot.ground && Math.random() < s * 0.9 * dt * 8) jump = true;
      if (Math.abs(me.x - bot.x) < 14 && me.ground && Math.random() < s * 0.5 * dt) this.dash(bot, Math.sign(me.x - bot.x) || -1);
    } else {
      if (Math.abs(b.x - (bot.x + PW / 2)) > 3) dir = Math.sign(b.x - (bot.x + PW / 2));
      if (b.y < bot.y - 10 && Math.abs(b.x - bot.x) < 26 && bot.ground && Math.random() < s * dt * 6) jump = true;
    }
    this.moveBody(bot, dir, jump, dt);
    if (b.holder === bot && bot.ground) bot.face = 1;
  }

  // ---------- drawing ----------
  // static scenery (sky, city, fence, floodlight, asphalt, lines) is baked once per size
  bakeScene(W, H) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const sc = makeScene(this.theme, W, H, 240 - this.floor + 14); sc.drawSky(g); sc.draw(g, W, 300, 0, 3);
    g.fillStyle = 'rgba(16,8,34,0.42)'; g.fillRect(0, 0, W, H);                       // night falls over the court
    // chain-link fence and floodlight
    g.fillStyle = 'rgba(20,16,26,0.55)'; g.fillRect(0, 96, W, this.floor - 96);
    g.fillStyle = 'rgba(160,170,190,0.18)';
    for (let x = -200; x < W; x += 8) for (let y = 96; y < this.floor; y += 2) { g.fillRect(x + (y - 96), y, 1, 1); g.fillRect(x + 200 - (y - 96), y, 1, 1); }
    g.fillStyle = '#5a5f6e'; for (let x = 10; x < W; x += 70) g.fillRect(x, 92, 2, this.floor - 92);
    g.fillRect(0, 94, W, 2);
    const lx = W * 0.42, lg = g.createRadialGradient(lx, 60, 4, lx, 150, 190); lg.addColorStop(0, 'rgba(255,240,190,0.38)'); lg.addColorStop(1, 'rgba(255,240,190,0)');
    g.fillStyle = lg; g.fillRect(0, 40, W, this.floor - 40);
    g.fillStyle = '#3a3e4a'; g.fillRect(lx - 1, 50, 2, 50); g.fillStyle = '#fff6d8'; g.fillRect(lx - 6, 46, 12, 4);
    // asphalt + painted lines
    g.fillStyle = '#2a2a33'; g.fillRect(0, this.floor, W, H - this.floor);
    for (let i = 0; i < 90; i++) { g.fillStyle = hash(i, 3) > 0.5 ? '#33333d' : '#24242c'; g.fillRect((hash(i, 1) * W) | 0, this.floor + 2 + ((hash(i, 2) * (H - this.floor - 3)) | 0), 2, 1); }
    g.fillStyle = 'rgba(232,140,60,0.28)'; g.fillRect(this.rimF - 44, this.floor, this.board - this.rimF + 44, 6);
    g.fillStyle = '#e8e2d0'; g.fillRect(0, this.floor, W, 1); g.fillRect(this.rimF - 44, this.floor, 1, 6); g.fillRect(W * 0.38, this.floor, 1, 6);
    return c;
  }
  render(g, W, H) {
    this.layout(W);
    if (!this.scene || this.scene.width !== W) this.scene = this.bakeScene(W, H);
    g.drawImage(this.scene, 0, 0);
    // hoop: pole, board, rim, net
    g.fillStyle = '#14100c'; g.fillRect(this.board + 6, this.rimY - 26, 4, this.floor - this.rimY + 26); g.fillRect(this.board + 1, this.rimY - 14, 6, 2);
    g.fillStyle = '#14100c'; g.fillRect(this.board - 1, this.rimY - 32, 5, 40);
    g.fillStyle = '#f2f2f2'; g.fillRect(this.board, this.rimY - 31, 3, 38); g.fillStyle = '#e8473b'; g.fillRect(this.board, this.rimY - 10, 3, 9);
    const wob = this.netT > 0 ? Math.sin(this.netT * 40) * 2 : 0;
    g.fillStyle = '#d8d8e0';
    for (let k = 0; k <= 4; k++) { const x0 = this.rimF + k * ((this.rimB - this.rimF) / 4), x1 = this.rimF + 4 + k * ((this.rimB - this.rimF - 8) / 4) + wob; for (let y = 0; y < 11; y++) g.fillRect(Math.round(x0 + (x1 - x0) * (y / 11)), this.rimY + 1 + y, 1, 1); }
    g.fillStyle = '#ff7a2a'; g.fillRect(this.rimF, this.rimY - 1, this.rimB - this.rimF, 2); g.fillRect(this.rimB, this.rimY - 2, this.board - this.rimB, 1);
    // players
    for (const p of [this.bot, this.me]) {
      const fake = p === this.bot, pose = p.dashT > 0 ? 'dash' : !p.ground ? (p.vy < 0 ? 'jump' : 'fall') : Math.abs(p.vx) > 10 ? ['runA', 'runB', 'runC', 'runD'][Math.floor(p.anim * 9) % 4] : 'stand';
      const sp = (fake ? S['fake_' + pose] : S['hero_' + pose]) || S.hero_stand, im = sp[p.face > 0 ? 'r' : 'l'];
      if (fake) drawGlitch(g, im, AX(im, p.x), AY(im, p.y), performance.now() / 1000); else g.drawImage(im, AX(im, p.x), AY(im, p.y));
    }
    // ball
    const b = this.ball, bx = Math.round(b.x), by = Math.round(b.y);
    g.fillStyle = '#14100c'; g.fillRect(bx - 4, by - 3, 8, 6); g.fillRect(bx - 3, by - 4, 6, 8);
    g.fillStyle = '#e8742a'; g.fillRect(bx - 3, by - 2, 6, 4); g.fillRect(bx - 2, by - 3, 4, 6);
    g.fillStyle = '#7a3010'; g.fillRect(bx - 3, by, 6, 1); g.fillRect(bx, by - 3, 1, 6);
    g.fillStyle = '#ffb070'; g.fillRect(bx - 2, by - 2, 1, 1);
    // shot timing ring above you while you hold the ball in the air
    const me = this.me;
    if (b.holder === me && !me.ground) {
      const q = Math.max(0, 1 - Math.abs(me.vy) / 260), col = q > 0.85 ? '#7dffb0' : q > 0.6 ? '#ffd34a' : '#ff7a88';
      g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.arc(me.x + PW / 2, me.y - 9, 3 + (1 - q) * 6, 0, Math.PI * 2); g.stroke();
    }
  }
  renderText(g, scale, ox, oy) {
    const sx = (x) => ox + x * scale, sy = (y) => oy + y * scale, W = this.W;
    const text = (t, x, y, size, col, align = 'center') => { g.font = `800 ${Math.round(size * scale)}px system-ui, sans-serif`; const mw = g.measureText(t).width, room = (W - 12) * scale; if (mw > room) g.font = `800 ${Math.floor(size * scale * room / mw)}px system-ui, sans-serif`; /* never wider than the court */ g.textAlign = align; g.textBaseline = 'middle'; g.lineWidth = scale; g.strokeStyle = '#14101a'; g.strokeText(t, sx(x), sy(y)); g.fillStyle = col; g.fillText(t, sx(x), sy(y)); };
    text(`YOU ${this.score[0]} — ${this.score[1]} ${this.foe}`, W / 2, 14, 7, '#fff6d8');
    text(`${Math.max(0, Math.ceil(this.time))}s · first to ${FIRST_TO}`, W / 2, 25, 4.2, '#c8c0d8');
    for (const q of this.texts) { g.globalAlpha = Math.min(1, q.t * 2); text(q.text, q.x + 8, q.y, 4.6, q.color); }
    g.globalAlpha = 1;
    if (this.phase === 'intro') {
      g.fillStyle = 'rgba(10,6,16,0.72)'; g.fillRect(ox, sy(56), W * scale, 98 * scale);
      const I = this.intro || ['THE COURT', 'They set you up while you were out playing ball.', 'Beat the fake you to win your name back. First to 3.'];
      text(I[0], W / 2, 70, 11, '#ffd34a');
      text(I[1], W / 2, 88, 6, '#fff6d8');
      text(I[2], W / 2, 99, 6, '#fff6d8');
      text(this.touch ? 'Hold ▲ to jump, let go at the top to shoot' : 'Hold jump, let go at the top to shoot', W / 2, 113, 5, '#c8c0d8');
      text(this.touch ? '⚡ steal / crossover' : 'Dash: steal / crossover', W / 2, 122, 5, '#c8c0d8');
      text(String(Math.ceil(this.phaseT)), W / 2, 140, 9, '#7dffb0');
    }
    if (this.phase === 'end') {
      g.fillStyle = 'rgba(10,6,16,0.72)'; g.fillRect(ox, sy(70), W * scale, 56 * scale);
      const E = this.end ? this.end[this.won ? 0 : 1] : this.won ? ['NAME RECOVERED', 'Back to the trenches with 1 vibe.'] : ['THE FAKE KEEPS YOUR NAME', 'Start the year over. No dash, no possession until you finish it.'];
      text(E[0], W / 2, 88, 9, this.won ? '#7dffb0' : '#ff7a88');
      text(E[1], W / 2, 110, 6, '#fff6d8');
    }
  }
}
