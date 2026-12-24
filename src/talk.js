// The dialogue queue: signs, characters and story lines take turns, and a line that has started always finishes.
// Plain logic (no canvas, no audio), so tests/queue.mjs runs it in Node. World draws the current line: in the speaker's bubble
// while you are near, in the caption strip once you have moved on.
// ui.say(who, text) → seconds of voice (0 = no clip), ui.voiceOn() → a voice is playing, ui.hush() → stop it.
const STALE = 25 * 16, GAP = 0.2, LOAD = 1.5;   // px from the speaker, s between lines, s a clip may take to load
export const readTime = (t) => Math.max(2, 1.2 + t.length * 0.06);

export class Talk {
  constructor(ui) { this.ui = ui; this.cur = null; this.q = []; this.gap = 0; this.px = null; }
  // line: { who, text (what is said), show (what is written; default text), name, src (the entity speaking), x, first (ahead of story lines), start(), dropped() }
  add(line) { this.talk([line]); }
  // lines that belong together: once the first has started, the others are never dropped for distance
  talk(lines) {
    lines.forEach((l, i) => { l.t = 0; l.end = readTime(l.show || l.text); l.group = lines; l.i = i; });
    if (lines[0].first) { let k = 0; while (k < this.q.length && this.q[k].first) k++; this.q.splice(k, 0, ...lines); } else this.q.push(...lines);
    this.next();
  }
  busy() { return !!(this.ui.voiceOn && this.ui.voiceOn()); }
  next() {
    while (!this.cur && this.gap <= 0 && this.q.length && !this.busy()) {
      const l = this.q.shift();
      if (!l.group.on && l.x !== undefined && this.px !== null && Math.abs(this.px - l.x) > STALE) { this.q = this.q.filter((o) => o.group !== l.group); if (l.dropped) l.dropped(); continue; }
      l.group.on = true; this.cur = l; if (l.start) l.start();
      l.loading = true;
      Promise.resolve(this.ui.say && this.ui.say(l.who, l.text)).then((d) => { l.loading = false; if (d > 0) l.end = Math.max(l.end, l.t + d); }, () => { l.loading = false; });
    }
  }
  update(dt, px) {
    this.px = px;
    if (this.gap > 0) this.gap -= dt;
    const c = this.cur;
    if (c) {
      c.t += dt;
      if (c.t >= c.end && (!c.loading || c.t >= c.end + LOAD)) { if (c.loading && this.ui.hush) this.ui.hush(); this.cur = null; this.gap = GAP; }   // a clip that never came must not play later
    }
    this.next();
  }
  // an arena, THE COURT: they have their own timing
  clear() {
    const waiting = new Set(this.q.filter((l) => !l.group.on).map((l) => l.group));
    this.q = [];
    this.cur = null; this.gap = 0; if (this.ui.hush) this.ui.hush();
    for (const g of waiting) if (g[0].dropped) g[0].dropped();      // never spoken: they may start again when you come back
  }
}
