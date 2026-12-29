// ---------------------------------------------------------------- piece builder
// Every piece is drawn in its own small space and then bent onto the plot by
// the map M. A wall piece is drawn flat (across, up, out) and M wraps it along
// its cell's crooked, round-cornered edge. That is how one kit fits every cell.
const M_ = { PLAIN: 0, STONE: 1, BASALT: 2, PANEL: 3, TOWER: 4, SKIN: 5, CHECK: 6, STRIPE: 7, SCALE: 8, WINDOW: 9, NEON: 10, HOLO: 11, EYE: 12, VOID: 13, SHELL: 14, SIGN: 15, FLUID: 16, TURF: 17, PAVE: 18, DIRT: 19, BONE: 20, PAPER: 21, PLANK: 22, CUBES: 23, SHEET: 24, GLASS: 26, ROOM: 27, PORE: 28, ELSE: 29, MEAT: 30, RUNE: 31, CRYSTAL: 32, TANK: 33, WIDE: 34, BLOOD: 35, ICE: 36, FLAME: 37, PIC: 38, SCREEN: 39 };
// surfaces that give off light, and how much
const LIT = { 9: 1, 10: 1.5, 11: 0.8, 15: 1.5, 16: 0.75, 26: 1.1, 27: 1, 28: 1.1, 29: 0.8, 31: 0.05, 32: 0.9, 33: 1.1, 34: 1, 37: 1.6, 39: 0.75 };
const hexCache = new Map();
function rgb(h) {
  if (typeof h !== 'string') return h;
  if (!hexCache.has(h)) { const n = parseInt(h.slice(1), 16); hexCache.set(h, [n >> 16, n >> 8 & 255, n & 255]); }
  return hexCache.get(h);
}
const shade = (h, f) => rgb(h).map(v => clamp(f < 1 ? v * f : v + (255 - v) * (f - 1), 0, 255));
const blend = (a, b, t) => { a = rgb(a); b = rgb(b); return a.map((v, i) => mix(v, b[i], t)); };

class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.f = []; this.o = []; this.M = null; this.col = [128, 128, 128]; this.mat = 0; this.rnd = 0; this.loc = null; this.ub = 0; this.vb = 0; this.pop = [0, 0, 0, -99]; this.lights = []; this.fine = 1; }
  paint(col, mat = 0, rnd = this.rnd) { this.col = rgb(col); this.mat = mat; this.rnd = rnd; this.loc = null; return this; }
  /** Local 0..1 texture space, for windows, eyes and signs. */
  frame(x0, y0, x1, y1) { this.loc = [x0, y0, x1, y1]; return this; }
  at(M) { this.M = M; return this; }
  /** Moves, turns and scales what is drawn next in world space. */
  place(x, y, z, yaw = 0, s = 1) { const c = Math.cos(yaw) * s, k = Math.sin(yaw) * s; this.M = (a, b, d) => [x + a * c + d * k, y + b * s, z - a * k + d * c]; this.edge = false; return this; }
  v(P, n, u, v) {
    this.p.push(P[0], P[1], P[2]); this.n.push(n[0] * 127, n[1] * 127, n[2] * 127);
    this.c.push(this.col[0], this.col[1], this.col[2]); this.f.push(u, v, this.mat, this.rnd);
    this.o.push(this.pop[0], this.pop[1], this.pop[2], this.pop[3]);
  }
  /** A sheet of points, faces turned away from ref. */
  patch(rows, ref, { smooth = false, wrap = false } = {}) {
    const M = this.M, W = rows.map(r => r.map(q => M ? M(q[0], q[1], q[2]) : q)), rf = M ? M(ref[0], ref[1], ref[2]) : ref;
    const m = rows[0].length, cols = wrap ? m : m - 1, T = [], acc = smooth ? W.map(r => r.map(() => [0, 0, 0])) : null;
    const add = (i0, j0, i1, j1, i2, j2) => {
      const a = W[i0][j0]; let b = W[i1][j1], c = W[i2][j2];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz);
      if (l < 1e-7) return;
      const mx = (a[0] + b[0] + c[0]) / 3 - rf[0], my = (a[1] + b[1] + c[1]) / 3 - rf[1], mz = (a[2] + b[2] + c[2]) / 3 - rf[2];
      const flip = nx * mx + ny * my + nz * mz < 0; if (flip) { nx = -nx; ny = -ny; nz = -nz; }
      if (acc) for (const [i, j] of [[i0, j0], [i1, j1], [i2, j2]]) { const t = acc[i][j]; t[0] += nx; t[1] += ny; t[2] += nz; }
      T.push(flip ? [i0, j0, i2, j2, i1, j1, nx / l, ny / l, nz / l] : [i0, j0, i1, j1, i2, j2, nx / l, ny / l, nz / l]);
    };
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < cols; j++) { const k = (j + 1) % m; add(i, j, i, k, i + 1, k); add(i, j, i + 1, k, i + 1, j); }
    const lit = LIT[this.mat];
    if (lit) { // remember where the light comes from, so the walls and streets around it can catch it
      let s = 0, x = 0, y = 0, z = 0, nx = 0, ny = 0, nz = 0;
      for (const t of T) { const a = W[t[0]][t[1]], b = W[t[2]][t[3]], c = W[t[4]][t[5]], w = Math.hypot((b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; s += w; x += w * (a[0] + b[0] + c[0]) / 3; y += w * (a[1] + b[1] + c[1]) / 3; z += w * (a[2] + b[2] + c[2]) / 3; nx += w * t[6]; ny += w * t[7]; nz += w * t[8]; }
      const dim = this.mat === M_.WINDOW || this.mat >= 26 && this.mat < 30 ? 1 - this.rnd * 0.65 : 1; if (s > 1e-4) this.lights.push(x / s + nx / s * 0.3, y / s + ny / s * 0.3, z / s + nz / s * 0.3, (this.col[0] / 255) ** 2.2, (this.col[1] / 255) ** 2.2, (this.col[2] / 255) ** 2.2, Math.min(s, 0.6) * lit * dim);
    }
    for (const t of T) for (let k = 0; k < 6; k += 2) {
      const i = t[k], j = t[k + 1], P = W[i][j], q = rows[i][j]; let n = [t[6], t[7], t[8]], u, v;
      if (acc) { const a = acc[i][j], l = Math.hypot(a[0], a[1], a[2]) || 1; n = [a[0] / l, a[1] / l, a[2] / l]; }
      if (this.loc) { u = (q[0] - this.loc[0]) / (this.loc[2] - this.loc[0]); v = (q[1] - this.loc[1]) / (this.loc[3] - this.loc[1]); }
      else if (this.edge) { u = q[0] + this.ub; v = q[1] + this.vb; }
      else if (Math.abs(t[7]) > 0.75) { u = P[0]; v = P[2]; }
      else { u = Math.abs(t[6]) > Math.abs(t[8]) ? P[2] : P[0]; v = P[1]; }
      this.v(P, n, u, v);
    }
  }
  /** Box given by its corners. taper pinches the top, tz pulls its front in. */
  box(x0, x1, y0, y1, z0, z1, taper = 0, tz = 0) {
    const a = x0 + (x1 - x0) * taper / 2, b = x1 - (x1 - x0) * taper / 2, zt = z1 - (z1 - z0) * tz, r = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    this.patch([[[x0, y0, z1], [x1, y0, z1]], [[a, y1, zt], [b, y1, zt]]], r);
    this.patch([[[x0, y0, z0], [x0, y0, z1]], [[a, y1, z0], [a, y1, zt]]], r);
    this.patch([[[x1, y0, z0], [x1, y0, z1]], [[b, y1, z0], [b, y1, zt]]], r);
    this.patch([[[a, y1, z0], [b, y1, z0]], [[a, y1, zt], [b, y1, zt]]], r);
    if (y0 > 0.01) this.patch([[[x0, y0, z0], [x1, y0, z0]], [[x0, y0, z1], [x1, y0, z1]]], r);
    if (!this.edge) this.patch([[[x0, y0, z0], [x1, y0, z0]], [[a, y1, z0], [b, y1, z0]]], r);
  }
  /** Upright box around a middle point, for things that stand on the floor. */
  cube(x, y, z, w, h, d, taper = 0) { this.box(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, taper, 0); }
  /** Flat outline (list of [x,y]) pushed out from z0 to z1. */
  slab(pts, z0, z1, side = true) {
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length, r = [cx, cy, z0 - 0.5];
    this.patch([pts.map(p => [p[0], p[1], z1]), pts.map(() => [cx, cy, z1])], r, { wrap: true });
    if (side) this.patch([pts.map(p => [p[0], p[1], z0]), pts.map(p => [p[0], p[1], z1])], [cx, cy, (z0 + z1) / 2], { wrap: true });
  }
  /** The ring between two outlines, as a raised frame. */
  hoop(a, b, z0, z1) {
    const n = a.length, cx = a.reduce((s, p) => s + p[0], 0) / n, cy = a.reduce((s, p) => s + p[1], 0) / n;
    this.patch([a.map(p => [p[0], p[1], z1]), b.map(p => [p[0], p[1], z1])], [cx, cy, z0 - 1], { wrap: true });
    this.patch([b.map(p => [p[0], p[1], z0]), b.map(p => [p[0], p[1], z1])], [cx, cy, z0], { wrap: true });
  }
  /** Surface of revolution from [radius, height] pairs. */
  lathe(x, y, z, prof, seg = 8, opt = {}) {
    const { smooth = true, sx = 1, sz = 1, twist = 0 } = opt; if (this.fine === 1 && seg > 7 && prof.every(q => q[0] < 0.075)) seg = 7; if (smooth && seg > 5) seg = Math.round(seg * this.fine); const ym = (prof[0][1] + prof[prof.length - 1][1]) / 2;
    const rows = prof.map(([r, h], i) => Array.from({ length: seg }, (_, k) => { const a = k / seg * TAU + twist * i; return [x + Math.cos(a) * r * sx, y + h, z + Math.sin(a) * r * sz]; }));
    this.patch(rows, [x, y + ym, z], { smooth, wrap: true });
  }
  ball(x, y, z, r, seg = 8, sy = 1) { seg = this.fine === 1 ? (r > 0.12 ? Math.max(seg, 10) : r > 0.05 ? 8 : r > 0.026 ? 6 : 5) : Math.round(Math.max(seg, r > 0.035 ? 10 : r > 0.025 ? 8 : 7) * this.fine); const n = Math.max(3, seg >> 1), p = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; p.push([Math.sin(a) * r + 1e-4, -Math.cos(a) * r * sy]); } const f = this.fine; this.fine = 1; this.lathe(x, y, z, p, seg); this.fine = f; }
  cone(x, y, z, r, h, seg = 6, r2 = 0.002) { this.lathe(x, y, z, [[r, 0], [r2, h]], seg, { smooth: seg > 6 }); }
  cyl(x, y, z, r, h, seg = 8, r2 = r) { this.lathe(x, y, z, [[0.001, 0], [r, 0], [r2, h], [0.001, h]], seg, { smooth: false }); }
  /** Bent tube through points, radius by position along it. */
  tube(pts, rad, seg = 6) {
    // nobody can count the sides of a thing as thin as a stalk
    const thick = typeof rad === 'function' ? Math.max(rad(0), rad(0.5)) : rad; if (this.fine === 1) seg = Math.min(seg, thick < 0.0125 ? 3 : thick < 0.022 ? 4 : thick < 0.036 ? 5 : seg);
    seg = Math.round(seg * this.fine);
    const rows = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...d) || 1; d = d.map(v => v / l);
      const h = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let u = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]]; const m = Math.hypot(...u); u = u.map(v => v / m);
      const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], r = typeof rad === 'function' ? rad(i / (pts.length - 1)) : rad;
      return Array.from({ length: seg }, (_, k) => { const t = k / seg * TAU, c = Math.cos(t) * r, s = Math.sin(t) * r; return [p[0] + u[0] * c + w[0] * s, p[1] + u[1] * c + w[1] * s, p[2] + u[2] * c + w[2] * s]; });
    });
    for (let i = 0; i < rows.length - 1; i++) this.patch([rows[i], rows[i + 1]], pts[i].map((v, k) => (v + pts[i + 1][k]) / 2), { smooth: true, wrap: true });
  }
  /** Flat ring lying on the floor or roof. */
  ring(x, y, z, r0, r1, h, seg = 20) { this.lathe(x, y, z, [[r0, 0], [r0, h], [r1, h], [r1, 0]], seg, { smooth: false }); }
  done() { const g = { p: new Float32Array(this.p), n: new Int8Array(this.n), c: new Uint8Array(this.c), f: new Float32Array(this.f), o: new Float32Array(this.o), l: this.lights }; return g; }
}
// outlines, in metres
const ngon = (x, y, r, n = 14, ry = r) => Array.from({ length: n }, (_, k) => [x + Math.cos(k / n * TAU) * r, y + Math.sin(k / n * TAU) * ry]);
const rect = (x, y, w, h) => [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]];
/** Pointed arch standing on y. */
function lancet(x, y, w, h) { const s = h * 0.55, o = [[x - w / 2, y], [x + w / 2, y]]; for (let i = 0; i <= 4; i++) { const t = i / 4; o.push([x + w / 2 * (1 - t * t), y + s + (h - s) * Math.sin(t * Math.PI / 2)]); } for (let i = 3; i >= 0; i--) { const t = i / 4; o.push([x - w / 2 * (1 - t * t), y + s + (h - s) * Math.sin(t * Math.PI / 2)]); } return o; }
const grow = (pts, d) => { const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length; return pts.map(p => { const l = Math.hypot(p[0] - cx, p[1] - cy) || 1; return [p[0] + (p[0] - cx) / l * d, p[1] + (p[1] - cy) / l * d]; }); };
const spin = (pts, a) => { const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length, c = Math.cos(a), k = Math.sin(a); return pts.map(p => [cx + (p[0] - cx) * c - (p[1] - cy) * k, cy + (p[0] - cx) * k + (p[1] - cy) * c]); };

// ---------------------------------------------------------------- fitting pieces to a cell
/** Outline of a cell at one storey: rounds a corner when both its sides are open. */
function outline(c, L, R) {
  const open = c.n.map(n => !solid(n, L) && !earth(n, L)), convex = c.v.map((_, i) => open[i] && open[(i + 3) % 4]);
  const P = c.p, mids = c.e.map(e => [e.mx, e.mz]);
  const bez = (A, Q, B, s) => { const t = 1 - s; const x = t * t * A[0] + 2 * t * s * Q[0] + s * s * B[0], z = t * t * A[1] + 2 * t * s * Q[1] + s * s * B[1]; const dx = 2 * t * (Q[0] - A[0]) + 2 * s * (B[0] - Q[0]), dz = 2 * t * (Q[1] - A[1]) + 2 * s * (B[1] - Q[1]), l = Math.hypot(dx, dz) || 1; return [x, z, dz / l, -dx / l]; };
  const at = (i, x) => {
    const j = (i + 1) % 4, e = c.e[i];
    if (x < 0.5 && convex[i]) { const k = x * 2; if (k < R) { const Q = P[i], m0 = mids[(i + 3) % 4], m1 = mids[i]; return bez([mix(Q[0], m0[0], R), mix(Q[1], m0[1], R)], Q, [mix(Q[0], m1[0], R), mix(Q[1], m1[1], R)], 0.5 + 0.5 * k / R); } }
    if (x > 0.5 && convex[j]) { const k = (1 - x) * 2; if (k < R) { const Q = P[j], m0 = mids[i], m1 = mids[j]; return bez([mix(Q[0], m0[0], R), mix(Q[1], m0[1], R)], Q, [mix(Q[0], m1[0], R), mix(Q[1], m1[1], R)], 0.5 - 0.5 * k / R); } }
    return [mix(P[i][0], P[j][0], x), mix(P[i][1], P[j][1], x), e.nx, e.nz];
  };
  const xs = i => { const h = R / 2, a = convex[i] ? [0, h * 0.33, h * 0.66, h] : [0], b = convex[(i + 1) % 4] ? [1 - h, 1 - h * 0.66, 1 - h * 0.33, 1] : [1]; const o = [...a, 0.5, ...b]; return o.filter((v, k) => !k || v - o[k - 1] > 1e-4); };
  return { open, convex, at, xs };
}
/** Points the builder at one wall: x runs from the middle, y up, z out. */
function onWall(g, c, o, i, L) {
  const len = c.e[i].len, y0 = L * H;
  g.M = (x, y, z) => { const b = o.at(i, clamp(0.5 + x / len)); return [b[0] + b[2] * z, y0 + y, b[1] + b[3] * z]; };
  g.edge = true; g.ub = c.id * 1.37 + i; g.vb = y0; return len;
}
const offWall = g => { g.M = null; g.edge = false; };
/** The wall surface itself. bulge(y 0..1) swells it. */
function wallSkin(g, c, o, i, L, bulge, rows = 1, y1 = H) {
  const len = c.e[i].len, xs = o.xs(i).map(x => (x - 0.5) * len), out = [];
  for (let r = 0; r <= rows; r++) { const t = r / rows; out.push(xs.map(x => [x, t * y1, bulge ? bulge(t) : 0])); }
  g.patch(out, [0, H / 2, -0.4], { smooth: true });
}

/** How deep inside its own roof each point of a cell is: 0 at an open edge, 1 or 2 inland. */
const depthOf = (c, L) => { const n = CELLS[c].n; for (let i = 0; i < 4; i++) if (!solid(n[i], L)) return 1; return 2; };
/**
 * A roof (sign 1) or an underside (sign -1) that joins with its neighbours.
 * Height comes only from the depth field, so pieces from two cells always meet.
 */
function roofLoop(c, o, L, over) {
  const D = depthOf(c.id, L), loop = [];
  const cd = v => { if (isRim(v)) return 0; let s = 0; const a = GRID.around[v]; for (const k of a) { if (!solid(k, L)) return 0; s += depthOf(k, L); } return s / a.length; };
  for (let i = 0; i < 4; i++) {
    const shared = solid(c.n[i], L), md = shared ? (D + depthOf(c.n[i], L)) / 2 : 0;
    const a = shared ? cd(c.v[i]) : 0, b = shared ? cd(c.v[(i + 1) % 4]) : 0, xs = o.xs(i);
    xs.forEach((x, k) => { if (k < xs.length - 1) loop.push({ p: o.at(i, x), d: x <= 0.5 ? mix(a, md, x * 2) : mix(md, b, x * 2 - 1), z: shared ? 0 : over }); });
  }
  return { D, loop };
}
function roofSheet(g, c, o, L, prof, { over = 0.07, drop = 0.05, rings = 5, smooth = false, sign = 1, y = (L + 1) * H } = {}) {
  const { D, loop } = roofLoop(c, o, L, over), rows = [], F = d => y + sign * prof(d);
  if (over || drop) { rows.push(loop.map(q => [q.p[0], q.z ? y - sign * drop : F(q.d), q.p[1]])); rows.push(loop.map(q => [q.p[0] + q.p[2] * q.z, q.z ? y - sign * drop : F(q.d), q.p[1] + q.p[3] * q.z])); }
  for (let r = 0; r <= rings; r++) { const t = r / rings; rows.push(loop.map(q => [mix(q.p[0] + q.p[2] * q.z, c.x, t), F(mix(q.d, D, t)), mix(q.p[1] + q.p[3] * q.z, c.z, t)])); }
  g.M = null; g.edge = false; g.patch(rows, [c.x, y - sign * 3, c.z], { smooth, wrap: true });
}
/** A roof made of real steps: the depth field cut into n flat treads with risers between. */
function stairSheet(g, c, o, L, h, n, { over = 0.05, sign = 1, y = (L + 1) * H, tread, riser } = {}) {
  const { D, loop } = roofLoop(c, o, L, over), T = Math.min(D, 1), C = [c.x, c.z, T]; g.M = null; g.edge = false;
  const P = loop.map(q => [q.p[0] + q.p[2] * q.z, q.p[1] + q.p[3] * q.z, Math.min(q.d, 1)]);
  const clip = (poly, lv, keep) => { const out = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], u = (a[2] - lv) * keep, v = (b[2] - lv) * keep; if (u >= 0) out.push(a); if (u * v < 0) { const t = u / (u - v); out.push([mix(a[0], b[0], t), mix(a[1], b[1], t), lv]); } }); return out; };
  for (let i = 0; i < P.length; i++) {
    const tri = [P[i], P[(i + 1) % P.length], C];
    for (let s = 0; s < n; s++) {
      const lo = s / n, hi = (s + 1) / n, Y = y + sign * h * (s + 1) / n; let q = clip(tri, lo - 1e-6, 1); if (q.length > 2) q = clip(q, s === n - 1 ? 9 : hi, -1); if (q.length < 3) continue;
      g.paint(...tread); g.patch([q.map(a => [a[0], Y, a[1]]), q.map(() => [q[0][0], Y, q[0][1]])], [q[0][0], Y - sign, q[0][1]], { wrap: true });
      const e = q.filter(a => Math.abs(a[2] - lo) < 2e-6 + (s ? 0 : 1e-3)); if (e.length > 1) { g.paint(...riser); g.patch([e.slice(0, 2).map(a => [a[0], Y - sign * h / n, a[1]]), e.slice(0, 2).map(a => [a[0], Y, a[1]])], [c.x, Y, c.z]); }
    }
  }
}
const rimMemo = new Map(); onPlot(() => rimMemo.clear());
const isRim = v => { if (rimMemo.has(v)) return rimMemo.get(v); const cs = GRID.around[v]; const r = cs.some(k => { const c = CELLS[k], j = c.v.indexOf(v); return c.n[j] < 0 || c.n[(j + 3) % 4] < 0; }); rimMemo.set(v, r); return r; };
/** Floor sheet of one cell, height from distance to the edges listed in low. */
function floorSheet(g, c, height, rings = 3, soft = i => true, softV = v => true, smooth = true) {
  const loop = [];
  for (let i = 0; i < 4; i++) for (const x of [0, 0.25, 0.5, 0.75]) { const a = c.p[i], b = c.p[(i + 1) % 4]; loop.push([mix(a[0], b[0], x), mix(a[1], b[1], x), i, x]); }
  const cd = i => soft(i) ? 0 : 1, rows = [];
  for (let r = 0; r <= rings; r++) { const t = r / rings; rows.push(loop.map(q => { let e = cd(q[2]); if (q[3] === 0 && softV(c.v[q[2]])) e = 0; const x = mix(q[0], c.x, t), z = mix(q[1], c.z, t); return [x, height(mix(e, 1, t), x, z), z]; })); }
  g.M = null; g.edge = false; g.patch(rows, [c.x, -6, c.z], { smooth, wrap: true });
}
