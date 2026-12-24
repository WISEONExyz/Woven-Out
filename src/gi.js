// Radiance-cascade 2D global illumination (DESIGN.md piece 4), WebGL2, visual only.
// The world still renders exactly as before into its low-res 2D buffer; this module re-lights that frame:
//   1. emitters + occluders at half the buffer size: occluders from the level's tile grid (uploaded once per level,
//      eroded by 3 px so lit tile edges catch light), emitters from the world's own light list (world._L), drawn as points
//   2. a jump-flood distance field (seed coordinates packed in RGBA8, so it needs no float textures)
//   3. four radiance cascades (probe spacing x2, rays x4 per level, direction-first layout), ray-marched over the field
//      and merged from the top cascade down (bilinear over the upper probes)
//   4. irradiance = cascade 0 averaged per probe; composite: scene * (ambient + gain * irradiance)
// Cascades are RGBA16F when the GPU can render to float, else RGBA8. Nothing is allocated per frame.
// If WebGL2 is missing, or anything fails, `ok` stays false and the game keeps its Canvas 2D lighting.

const VS = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`;
const OCC = `#version 300 es
precision highp float; uniform highp sampler2D tiles; uniform vec2 tileN, cam, view, gi; out vec4 o;
float solid(vec2 w) { vec2 t = floor(w / 16.); if (t.x < 0. || t.y < 0. || t.x >= tileN.x || t.y >= tileN.y) return 0.; return texelFetch(tiles, ivec2(t), 0).r > .5 ? 1. : 0.; }
void main() {
  vec2 w = cam + vec2(gl_FragCoord.x, gi.y - gl_FragCoord.y) * (view / gi);
  float e = 3.;
  o = vec4(0., 0., 0., solid(w) * solid(w + vec2(e, 0.)) * solid(w - vec2(e, 0.)) * solid(w + vec2(0., e)) * solid(w - vec2(0., e)));
}`;
const PVS = `#version 300 es
in vec4 p; in vec3 c; out vec3 vc; uniform vec2 view;
void main() { gl_Position = vec4(p.x / view.x * 2. - 1., 1. - p.y / view.y * 2., 0., 1.); gl_PointSize = p.z; vc = c; }`;
const PFS = `#version 300 es
precision highp float; in vec3 vc; out vec4 o;
void main() { vec2 d = gl_PointCoord - .5; if (dot(d, d) > .25) discard; o = vec4(vc, 1.); }`;
const SEED = `#version 300 es
precision highp float; uniform highp sampler2D E; out vec4 o;
void main() { ivec2 f = ivec2(gl_FragCoord.xy); o = texelFetch(E, f, 0).a > .5 ? vec4(vec2(f) / 255., 1., 1.) : vec4(0.); }`;
const JFA = `#version 300 es
precision highp float; uniform highp sampler2D J; uniform float k; uniform vec2 gi; out vec4 o;
void main() {
  vec2 f = floor(gl_FragCoord.xy); vec4 best = vec4(0.); float bd = 1e9;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 q = f + vec2(x, y) * k;
    if (q.x < 0. || q.y < 0. || q.x >= gi.x || q.y >= gi.y) continue;
    vec4 s = texelFetch(J, ivec2(q), 0); if (s.b < .5) continue;
    vec2 sp = floor(s.xy * 255. + .5); float d = dot(sp - f, sp - f);
    if (d < bd) { bd = d; best = s; }
  }
  o = best;
}`;
const CASCADE = `#version 300 es
precision highp float; uniform highp sampler2D E, J, U; uniform vec2 gi, P, PU, CS; uniform float n, N, cols, colsU, L0; out vec4 o;
float sdf(vec2 p) { vec4 s = texelFetch(J, ivec2(clamp(p, vec2(0.), gi - 1.)), 0); if (s.b < .5) return 1e3; return max(0., length(floor(s.xy * 255. + .5) + .5 - p) - .5); }
void main() {
  vec2 f = floor(gl_FragCoord.xy), blk = floor(f / P), pi = f - blk * P;
  if (blk.x >= cols || blk.y >= cols) { o = vec4(0.); return; }
  float d = blk.x + blk.y * cols, R = cols * cols, sp = exp2(n);
  vec2 origin = (pi + .5) * sp;
  float ang = (d + .5) * 6.2831853 / R; vec2 dir = vec2(cos(ang), sin(ang));
  float t0 = n == 0. ? 0. : L0 * (pow(4., n) - 1.) / 3.;
  float t1 = n == N - 1. ? 1e3 : L0 * (pow(4., n + 1.) - 1.) / 3.;
  vec4 rad = vec4(0.); float t = t0;
  for (int i = 0; i < 28; i++) {
    vec2 p = origin + dir * t;
    if (p.x < 0. || p.y < 0. || p.x >= gi.x || p.y >= gi.y) break;
    float s = sdf(p);
    if (s < .5) { rad = vec4(texelFetch(E, ivec2(p), 0).rgb, 1.); break; }
    t += max(s, .75); if (t >= t1) break;
  }
  if (rad.a < .5 && n < N - 1.) {
    vec2 tc = clamp((pi + .5) * .5, vec2(.5), PU - .5);
    vec4 acc = vec4(0.);
    for (int k = 0; k < 4; k++) { float du = d * 4. + float(k); vec2 b = vec2(mod(du, colsU), floor(du / colsU)); acc += texture(U, (b * PU + tc) / CS); }
    rad = acc * .25;
  }
  o = rad;
}`;
const IRR = `#version 300 es
precision highp float; uniform highp sampler2D C; uniform vec2 P; out vec4 o;
void main() { ivec2 f = ivec2(gl_FragCoord.xy), p = ivec2(P); vec4 a = texelFetch(C, f, 0) + texelFetch(C, f + ivec2(p.x, 0), 0) + texelFetch(C, f + ivec2(0, p.y), 0) + texelFetch(C, f + p, 0); o = vec4(a.rgb * .25, 1.); }`;
const COMP = `#version 300 es
precision highp float; uniform sampler2D S, I; uniform vec2 view; uniform float amb, gain; out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / view; vec3 c = texture(S, uv).rgb, l = texture(I, uv).rgb * gain;
  vec3 lit = 1.2 * (1. - exp(-l));                 // soft exposure: bright near lights, never blown out
  // in a bright scene light only warms and tints; the darker the scene, the more it reveals
  o = vec4(c * (amb + lit * (1.18 - amb)) + lit * .035, 1.);
}`;

// light colours by the world's glow index (0 neutral, 1 warm, 2 gold, 3 red, 4 purple, 5 green, 6 blue)
const COL = [[1, 0.94, 0.85], [1, 0.62, 0.3], [1, 0.82, 0.3], [1, 0.25, 0.3], [0.72, 0.38, 1], [0.35, 1, 0.55], [0.4, 0.7, 1]];
const N = 4, MAXL = 256;

export class GI {
  constructor() {
    this.ok = false; this.reason = '';
    try { this.init(); } catch (e) { this.ok = false; this.reason = String(e && e.message || e); }
  }
  init() {
    const c = (this.canvas = document.createElement('canvas'));
    const gl = (this.gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: true }));
    if (!gl) { this.reason = 'no WebGL2'; return; }
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    this.renderer = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    this.software = /swiftshader|llvmpipe|software|basic render/i.test(this.renderer);
    this.float = !!gl.getExtension('EXT_color_buffer_float');
    const prog = (fs, vs = VS) => {
      const p = gl.createProgram();
      for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.bindAttribLocation(p, 0, vs === VS ? 'a' : 'p'); if (vs !== VS) gl.bindAttribLocation(p, 1, 'c');
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
      return { p, u };
    };
    this.P = { occ: prog(OCC), pts: prog(PFS, PVS), seed: prog(SEED), jfa: prog(JFA), cas: prog(CASCADE), irr: prog(IRR), comp: prog(COMP) };
    // fullscreen triangle
    this.tri = gl.createVertexArray(); gl.bindVertexArray(this.tri);
    const tb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    // emitter points: x, y, size, r, g, b
    this.pd = new Float32Array(MAXL * 6);
    this.pvao = gl.createVertexArray(); gl.bindVertexArray(this.pvao);
    this.pbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.pbuf); gl.bufferData(gl.ARRAY_BUFFER, this.pd.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindVertexArray(null);
    this.scene = this.tex(1, 1, gl.RGBA8, gl.LINEAR);
    this.tiles = this.tex(1, 1, gl.R8, gl.NEAREST);
    this.W = 0; this.H = 0; this.world = null;
    this.ok = true;
  }
  tex(w, h, fmt, filter) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const ty = fmt === gl.RGBA16F ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, f = fmt === gl.R8 ? gl.RED : gl.RGBA;
    gl.texImage2D(gl.TEXTURE_2D, 0, fmt, w, h, 0, f, ty, null);
    return t;
  }
  target(w, h, fmt, filter) {
    const gl = this.gl, t = this.tex(w, h, fmt, filter), fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, fb, w, h };
  }
  free(r) { if (r) { this.gl.deleteTexture(r.t); this.gl.deleteFramebuffer(r.fb); } }
  size(vw, vh) {
    const W = Math.min(255, Math.ceil(vw / 2)), H = Math.min(255, Math.ceil(vh / 2));
    if (W === this.W && H === this.H && this.vw === vw && this.vh === vh) return;
    const gl = this.gl, F = this.float ? gl.RGBA16F : gl.RGBA8;
    for (const r of [this.E, this.J0, this.J1, this.C0, this.C1, this.I]) this.free(r);
    this.W = W; this.H = H; this.vw = vw; this.vh = vh;
    this.canvas.width = vw; this.canvas.height = vh;
    this.E = this.target(W, H, F, gl.NEAREST);
    this.J0 = this.target(W, H, gl.RGBA8, gl.NEAREST); this.J1 = this.target(W, H, gl.RGBA8, gl.NEAREST);
    const cw = 2 * W + 16, ch = 2 * H + 16;
    this.C0 = this.target(cw, ch, F, gl.LINEAR); this.C1 = this.target(cw, ch, F, gl.LINEAR);
    this.I = this.target(W, H, F, gl.LINEAR);
  }
  setLevel(world) {
    const gl = this.gl, w = world.w, h = world.h, d = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = world.solid[y * w + x] === 1 ? 255 : 0;
    gl.bindTexture(gl.TEXTURE_2D, this.tiles); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, d);
    this.tileN = [w, h]; this.world = world; this.solidRef = world.solid;
  }
  pass(r, prog) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.fb : null); gl.viewport(0, 0, r ? r.w : this.vw, r ? r.h : this.vh); gl.useProgram(prog.p); return prog.u; }
  bind(unit, t, loc) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); }
  draw() { const gl = this.gl; gl.bindVertexArray(this.tri); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  // light the finished low-res frame `src` (the 2D buffer) of `world`; returns the canvas to draw instead of it
  render(src, world, vw, vh, cx, cy) {
    const gl = this.gl;
    if (world !== this.world || world.solid !== this.solidRef) this.setLevel(world);
    this.size(vw, vh);
    const W = this.W, H = this.H, th = world.L.theme, dark = Math.min(0.85, (th.dark || 0) + (world.rainK || 0) * 0.25);
    gl.disable(gl.BLEND);
    // 1. occluders, then emitters on top
    let u = this.pass(this.E, this.P.occ);
    this.bind(0, this.tiles, u.tiles); gl.uniform2f(u.tileN, this.tileN[0], this.tileN[1]); gl.uniform2f(u.cam, cx, cy); gl.uniform2f(u.view, vw, vh); gl.uniform2f(u.gi, W, H);
    this.draw();
    const L = world._L || [], pd = this.pd, k = this.float ? 6 : 1, sc = W / vw;
    let n = 0;
    for (let i = 0; i < L.length && n < MAXL; i += 5, n++) {
      const c = COL[L[i + 3]] || COL[0], a = L[i + 4] * k * (L[i + 3] === 0 ? 0.55 : 1);
      pd[n * 6] = L[i]; pd[n * 6 + 1] = L[i + 1]; pd[n * 6 + 2] = Math.max(1.5, Math.min(9, L[i + 2] * sc / 6));
      pd[n * 6 + 3] = c[0] * a; pd[n * 6 + 4] = c[1] * a; pd[n * 6 + 5] = c[2] * a;
    }
    if (n) {
      u = this.pass(this.E, this.P.pts); gl.uniform2f(u.view, vw, vh);
      gl.bindVertexArray(this.pvao); gl.bindBuffer(gl.ARRAY_BUFFER, this.pbuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pd, 0, n * 6);
      gl.drawArrays(gl.POINTS, 0, n);
    }
    // 2. jump flood
    u = this.pass(this.J0, this.P.seed); this.bind(0, this.E.t, u.E); this.draw();
    let a = this.J0, b = this.J1;
    for (let s = 1 << Math.ceil(Math.log2(Math.max(W, H))); s >= 1; s >>= 1) {
      u = this.pass(b, this.P.jfa); this.bind(0, a.t, u.J); gl.uniform1f(u.k, s); gl.uniform2f(u.gi, W, H); this.draw();
      [a, b] = [b, a];
    }
    const J = a;
    // 3. cascades, top down
    let up = this.C1, cur = this.C0;
    for (let c = N - 1; c >= 0; c--) {
      const sp = 1 << c, cols = 2 << c, P = [Math.ceil(W / sp), Math.ceil(H / sp)], PU = [Math.ceil(W / (sp * 2)), Math.ceil(H / (sp * 2))];
      u = this.pass(cur, this.P.cas);
      this.bind(0, this.E.t, u.E); this.bind(1, J.t, u.J); this.bind(2, up.t, u.U);
      gl.uniform2f(u.gi, W, H); gl.uniform2f(u.P, P[0], P[1]); gl.uniform2f(u.PU, PU[0], PU[1]); gl.uniform2f(u.CS, cur.w, cur.h);
      gl.uniform1f(u.n, c); gl.uniform1f(u.N, N); gl.uniform1f(u.cols, cols); gl.uniform1f(u.colsU, cols * 2); gl.uniform1f(u.L0, 1.5);
      this.draw();
      [up, cur] = [cur, up];
    }
    // 4. irradiance, then composite over the scene
    u = this.pass(this.I, this.P.irr); this.bind(0, up.t, u.C); gl.uniform2f(u.P, W, H); this.draw();
    gl.bindTexture(gl.TEXTURE_2D, this.scene); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    // the 2D buffer is exactly vw x vh: allocate on resize, then update in place
    if (this.sw !== src.width || this.sh !== src.height) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); this.sw = src.width; this.sh = src.height; }
    else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    u = this.pass(null, this.P.comp);
    this.bind(0, this.scene, u.S); this.bind(1, this.I.t, u.I); gl.uniform2f(u.view, vw, vh);
    gl.uniform1f(u.amb, 1 - dark * 0.95); gl.uniform1f(u.gain, (this.float ? 1 : 4) * (0.35 + dark * 1.6));
    this.draw();
    return this.canvas;
  }
}
