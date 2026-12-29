// ---------------------------------------------------------------- windows that merge
// Three walls in a row, one colour, a storey or more up: they stop being three
// walls and share one big window. Two storeys of that share a bigger one.
let nextSide, prevSide, merged = new Map();
onPlot(() => { nextSide = new Int32Array(N * 4).fill(-1); prevSide = new Int32Array(N * 4).fill(-1); merged = new Map(); CELLS.forEach(c => c.n.forEach((_, i) => {
  const v = c.v[(i + 1) % 4], m = c.n[(i + 1) % 4]; if (m < 0) return; const j = CELLS[m].v.indexOf(v), a = c.e[i], b = CELLS[m].e[j];
  if (a.nx * b.nx + a.nz * b.nz > 0.87) { nextSide[c.id * 4 + i] = m * 4 + j; prevSide[m * 4 + j] = c.id * 4 + i; }
})); });
/** Which walls share a window: side * 16 + storey -> { m: middle side, lo, h }. */
const mergeOf = (c, i, L) => merged.get((c * 4 + i) * 16 + L);
const boardOn = (c, i, L) => { const on = propsOn.get(c); return !!on && on.some(p => p.i === i && PROPS[p.k].pic && Math.abs(p.y - (L + 0.5) * H) < H * 0.5 + 0.4 * p.s); };
function findMerges() {
  const out = new Map(), mids = new Map(), can = (s, L) => { const c = s >> 2, b = blocks[c][L]; if (!b || b.x !== undefined || b.t || b.k && HOUSES[b.k].wall || b.p && b.p[s & 3] !== undefined || boardOn(c, s & 3, L)) return -1; const n = CELLS[c].n[s & 3]; return n >= 0 && filled(n, L) ? -1 : b.s * 8 + b.c; };
  for (const c of CELLS) for (let L = land[c.id] + 1; L < blocks[c.id].length; L++) for (let i = 0; i < 4; i++) {
    const s = c.id * 4 + i, k = can(s, L); if (k < 0) continue; const p = prevSide[s]; if (p >= 0 && can(p, L) === k) continue;
    const run = [s]; for (let q = nextSide[s]; q >= 0 && q !== s && can(q, L) === k; q = nextSide[q]) run.push(q); const n = run.length; if (n < 3) continue;
    const parts = Math.max(1, Math.floor(n / 5)); for (let t = 0; t < parts; t++) { const m = run[Math.floor((t + 0.5) * n / parts)]; if (!mids.has(m)) mids.set(m, []); mids.get(m)[L] = k; }
  }
  mids.forEach((col, m) => { for (let L = 1; L < col.length; L++) {
    if (col[L] === undefined) continue; let n = 1; while (col[L + n] === col[L]) n++;
    for (let p = 0; p < n; p += 3) { if (p && p + 1 >= n) break; const h = p + 1 < n ? 2 : 1, w = { m, lo: L + p, h }; for (let q = 0; q < h; q++) for (const s of [prevSide[m], m, nextSide[m]]) out.set(s * 16 + L + p + q, w); } L += n - 1;
  } });
  return out;
}
/** Brings the shared windows up to date and marks the cells they changed. */
function stepMerges() {
  const was = merged, id = w => w ? w.m * 1024 + w.lo * 8 + w.h : -1; merged = findMerges();
  for (const [k, w] of merged) if (id(was.get(k)) !== id(w)) { dirty.add(k >> 6); dirty.add(w.m >> 2); } for (const [k, w] of was) if (!merged.has(k)) { dirty.add(k >> 6); dirty.add(w.m >> 2); }
}
/** Points the builder along three walls at once. x runs from the middle of the middle one. */
function onRun(g, w) {
  const S = [prevSide[w.m], w.m, nextSide[w.m]].map(s => { const c = CELLS[s >> 2], i = s & 3; return { c, i, o: outline(c, w.lo, KITS[blocks[c.id][w.lo].s].R), len: c.e[i].len, e: c.e[i] }; }), h = S[1].len / 2;
  const at = x => { const k = x < -h ? 0 : x > h ? 2 : 1, q = S[k], t = k === 1 ? 0.5 + x / q.len : k ? (x - h) / q.len : 1 + (x + h) / q.len, b = q.o.at(q.i, clamp(t)), near = k === 1 ? (x < 0 ? 0 : 2) : 1, d = Math.abs(Math.abs(x) - h), f = d < 0.2 ? 0.5 * (1 - d / 0.2) : 0, e = S[near].e; let nx = mix(b[2], e.nx, f), nz = mix(b[3], e.nz, f); const l = Math.hypot(nx, nz) || 1; return [b[0], b[1], nx / l, nz / l]; };
  g.M = (x, y, z) => { const b = at(x); return [b[0] + b[2] * z, w.lo * H + y, b[1] + b[3] * z]; }; g.edge = true; g.ub = w.m; g.vb = w.lo * H;
  return h + Math.min(S[0].len, S[2].len);
}
/** A sheet that follows the walls, between two heights that depend on x. */
function band(g, x0, x1, lo, hi, z, n = 12, rows = 1) { const X = Array.from({ length: n + 1 }, (_, i) => mix(x0, x1, i / n)), Z = typeof z === 'function' ? z : () => z; g.patch(Array.from({ length: rows + 1 }, (_, r) => X.map(x => [x, mix(lo(x), hi(x), r / rows), Z(x, r / rows)])), [(x0 + x1) / 2, (lo(0) + hi(0)) / 2, -2], { smooth: rows > 1 }); }
const WIDE = [
  (g, P, W, h, r) => { // lancets climbing to a rose
    const n = h > 1 ? 5 : 7, hw = W * 0.9 / n, Y = h * H, F = [-W * 0.92, 0.12, W * 0.92, Y - 0.08], tall = i => h > 1 ? [1.5, 1.12, 0.76][Math.abs(i)] : 0.71 - Math.abs(i) * 0.05;
    for (let i = -(n >> 1); i <= n >> 1; i++) {
      const x = i * hw * 2, a = hw - 0.035, t = tall(i), sp = Math.min(a * 1.5, 0.34), top = X => t - sp * (Math.abs(X - x) / a) ** 1.7, L = Array.from({ length: 11 }, (_, k) => x + (k / 5 - 1) * a);
      g.paint(P.glow, M_.WIDE, (h - 0.5) / 10).frame(...F); band(g, x - a, x + a, () => 0.13, top, 0.075, 10);
      g.paint(P.trim, M_.STONE); g.tube([[x - a, 0.13, 0.08], ...L.map(X => [X, top(X), 0.08]), [x + a, 0.13, 0.08]], 0.03, 6);
      g.paint(shade(P.wall, 0.6), M_.STONE); if (i < n >> 1) { const q = x + hw, e = Math.max(t, tall(i + 1)) - sp * 0.4; g.box(q - 0.04, q + 0.04, 0.05, e, 0.02, 0.15); g.paint(P.trim, M_.BONE); g.tube([[q, e, 0.09], [q, e + 0.13, 0.09]], u => 0.04 * (1 - u) + 0.003, 5); }
    }
    g.paint(P.trim, M_.STONE); band(g, -W * 0.95, W * 0.95, () => 0.05, () => 0.13, 0.17, 12); g.patch([0.0, 0.17].map(z => Array.from({ length: 13 }, (_, i) => [(i / 6 - 1) * W * 0.95, 0.13, z])), [0, -2, 0.1]);
    if (h > 1) { for (const [q, s] of [[0.27, 0.028], [0.1, 0.018]]) g.tube(Array.from({ length: 19 }, (_, k) => [Math.cos(k / 18 * TAU) * q, 0.98 + Math.sin(k / 18 * TAU) * q, 0.085]), s, 6); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.tube([[Math.cos(a) * 0.1, 0.98 + Math.sin(a) * 0.1, 0.085], [Math.cos(a) * 0.27, 0.98 + Math.sin(a) * 0.27, 0.085]], 0.01, 4); } }
  },
  (g, P, W, h, r) => { // a video wall, with something to sell you
    const Y = h * H - 0.13, w = W * 0.93, x = X => Array.from({ length: 13 }, (_, i) => (i / 6 - 1) * X); g.paint('#0d0e15', M_.PANEL); band(g, -w, w, () => 0.1, () => Y, 0.13); for (const [y, d] of [[Y, -2], [0.1, 3]]) g.patch([0, 0.13].map(z => x(w).map(q => [q, y, z])), [0, y + d * 0.3, 0.05]); for (const s of [-1, 1]) g.patch([[[s * w, 0.1, 0], [s * w, 0.1, 0.13]], [[s * w, Y, 0], [s * w, Y, 0.13]]], [0, 0.4, 0.05]);
    g.paint(P.glow, M_.WIDE, (2 + h - 0.5) / 10).frame(-w + 0.04, 0.2, w - 0.04, Y - 0.03); band(g, -w + 0.04, w - 0.04, () => 0.2, () => Y - 0.03, 0.14);
    g.paint(P.trim, M_.NEON, 0.6); g.tube(x(w).map(q => [q, 0.15, 0.145]), 0.012, 4); g.paint('#2a2d3c', M_.PANEL); for (const s of [-0.62, 0, 0.62]) g.box(s * W - 0.03, s * W + 0.03, Y - 0.02, Y + 0.05, 0, 0.26); g.tube(x(w * 0.98).map(q => [q, Y + 0.045, 0.25]), 0.018, 5); for (let i = 0; i < 6; i++) { const q = (i / 5 - 0.5) * w * 1.8; g.paint('#fff2d0', M_.NEON, 0.6); g.box(q - 0.035, q + 0.035, Y, Y + 0.03, 0.22, 0.27); }
  },
  (g, P, W, h, r) => { // a stretched skin, and things drifting behind it
    const m = h * H * 0.5, a = h * H * 0.4, w = W * 0.93, s = x => Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) ** 0.8, lo = x => m - a * s(x), hi = x => m + a * s(x), B = h > 1 ? 0.2 : 0.16, Z = (x, t) => 0.12 + (B - 0.05) * s(x) * Math.sin(t * Math.PI);
    g.paint(P.glow, M_.WIDE, (4 + h - 0.5) / 10).frame(-w, m - a, w, m + a); band(g, -w, w, lo, hi, Z, 22, 6);
    const ring = f => Array.from({ length: 33 }, (_, k) => { const t = k / 32 * TAU, x = Math.cos(t) * w; return [x * f, m + Math.sign(Math.sin(t)) * a * s(x) * f, 0.1]; }); g.paint(P.roof, M_.SKIN, 0.4); g.tube(ring(1.02), t => 0.065 + 0.016 * Math.sin(t * 60), 8); g.paint(P.trim, M_.SKIN, 0.3); g.tube(ring(0.955).map(p => [p[0], p[1], 0.14]), 0.026, 6);
    for (let k = -2; k <= 2; k++) { const x = k * w * 0.36 + (r(20 + k) - 0.5) * 0.1, d = (r(30 + k) - 0.5) * 0.2; g.paint(P.trim, M_.SKIN, 0.3); g.tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(t => { const X = x + d * Math.sin(t * 3); return [X, mix(lo(X), hi(X), t), Z(X, t) + 0.005]; }), t => 0.014 + 0.022 * (2 * t - 1) ** 2, 5); }
  },
  (g, P, W, h, r) => { // a picture window. The picture is real and the weather gets out
    const Y = h * H - 0.14, w = W * 0.9, X = Array.from({ length: 13 }, (_, i) => (i / 6 - 1)); g.paint(P.glow, M_.WIDE, (6 + h - 0.5) / 10).frame(-w, 0.14, w, Y); band(g, -w, w, () => 0.14, () => Y, 0.075);
    for (const [c, d, R] of [['#d9a441', 0.02, 0.045], ['#8a5a22', 0.07, 0.026], ['#ffd46a', -0.02, 0.018]]) { g.paint(c, M_.PANEL); g.tube([...X.map(x => [x * (w + d), Y + d, 0.09]), ...X.slice().reverse().map(x => [x * (w + d), 0.14 - d, 0.09]), [-w - d, Y + d, 0.09]], R, 6); }
    g.paint('#d9a441', M_.PANEL); for (const s of [-1, 1]) for (const y of [0.14, Y]) { g.ball(s * (w + 0.02), y, 0.1, 0.075, 9); }
    const s = r(3) < 0.5 ? -1 : 1; for (let k = 0; k < 7; k++) { g.paint('#fff6f0', M_.PLAIN); g.ball(s * (w * 0.35 + r(10 + k) * 0.55), 0.16 + r(20 + k) * 0.07 - (k > 4 ? 0.1 : 0), 0.13 + r(30 + k) * 0.08, 0.07 + r(40 + k) * 0.05, 9, 0.75); }
    if (h > 1) { const x = -s * w * 0.45; g.paint(P.roof, M_.PLANK); for (let k = 0; k < 6; k++) g.box(x - 0.13, x + 0.13, 0.2 + k * 0.11, 0.235 + k * 0.11, 0.06, 0.3 - k * 0.035); }
  },
  (g, P, W, h, r) => { // the big tank. Feeding time is posted, nobody signed it
    const Y = h * H - 0.16, w = W * 0.88, y0 = 0.2, X = f => Array.from({ length: 13 }, (_, i) => (i / 6 - 1) * f), Z = (x, t) => 0.09 + 0.12 * Math.sin(t * Math.PI) ** 0.7; g.paint(P.glow, M_.WIDE, (8 + h - 0.5) / 10).frame(-w, y0, w, Y); band(g, -w, w, () => y0, () => Y, Z, 14, 7);
    g.paint(shade(P.wall, 0.55), M_.SHEET); g.tube(X(w + 0.05).map(x => [x, y0 - 0.04, 0.1]), 0.075, 8); g.tube(X(w + 0.05).map(x => [x, Y + 0.03, 0.1]), 0.075, 8); for (const s of [-1, -0.33, 0.33, 1]) g.tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(t => [s * w, mix(y0, Y, t), Z(0, t) + 0.005]), Math.abs(s) === 1 ? 0.045 : 0.02, 6);
    g.paint(P.trim, M_.STRIPE); band(g, -w * 0.3, w * 0.3, () => y0 - 0.09, () => y0 + 0.0, 0.185, 4); for (let k = 0; k < 9; k++) { g.paint('#ffcf5a', M_.PANEL); g.ball((k / 4 - 1) * w, Y + 0.05, 0.17, 0.02, 6); } g.paint('#8dff3a', M_.NEON, 0.95); g.box(w * 0.6, w * 0.6 + 0.05, y0 - 0.06, y0 - 0.02, 0.15, 0.19);
    g.paint(shade(P.trim, 0.8), M_.PANEL); for (const s of [-0.7, 0.55]) g.tube([[s * w, Y + 0.02, 0.1], [s * w, Y + 0.13, 0.13], [s * w + 0.12, Y + 0.16, 0.02]], 0.035, 7);
  },
];
function buildWide(g, w) {
  const c = w.m >> 2, b = blocks[c][w.lo], W = onRun(g, w) - 0.1; WIDE[b.s](g, KITS[b.s].colours[b.c], W, w.h, n => rand(w.m, w.lo, n, 55)); offWall(g); oddities.add(b.s + 'wide');
}
