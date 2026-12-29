// ---------------------------------------------------------------- streets that open walls
// Paint a street at a house and the ground floor makes way. An opened block
// (block.o) still holds up everything above it, but has a way through on every
// side that meets a street, another opened block or a courtyard.
const opened = c => c >= 0 && housed(c) && !!blocks[c][land[c]].o;
const streety = c => c >= 0 && (floor[c] === STREET || floor[c] === BRIDGE || court[c] > 0);
/** Can someone on foot get from one cell to its neighbour? */
const canGo = (a, b) => a >= 0 && b >= 0 && walkable(a) && walkable(b) && meets(a, b) && (!opened(a) && !opened(b) || streety(a) && streety(b));
const GATE_H = 0.68;
/** A wall with a hole in it: the skin around the hole, then the thickness you walk past. */
function portal(g, k, w, hole, mat, depth = 0.13) {
  const { P } = k, n = hole.length, cx = 0, cy = 0.3, edge = hole.map(([x, y]) => { const dx = x - cx, dy = y - cy, t = Math.min(Math.abs(dx) > 1e-4 ? w / Math.abs(dx) : 99, dy > 1e-4 ? (H - cy) / dy : dy < -1e-4 ? -cy / dy : 99); return [cx + dx * t, cy + dy * t]; });
  for (const s of [-1, 1]) { let b = 0; hole.forEach(([x, y], i) => { const q = i => Math.abs(Math.atan2(hole[i][1] - cy, s * hole[i][0]) - Math.atan2(H - cy, w)); if (q(i) < q(b)) b = i; }); edge[b] = [s * w, H]; }
  g.paint(P.wall, mat, k.cr(2)); g.patch([edge.map(p => [p[0], p[1], 0]), hole.map(p => [p[0], p[1], 0])], [0, 0.3, -1]);
  g.paint(shade(P.wall, 0.62), mat, k.cr(2)); g.patch([hole.map(p => [p[0], p[1], 0]), hole.map(p => [p[0] * 0.97, p[1], -depth])], [0, -4, -0.05]);
}
/** Arch from the floor on the right, over the top, to the floor on the left. */
const archway = (a, h, n = 14, flat = 0) => [[a, 0.0], [a, h * 0.45], ...Array.from({ length: n - 1 }, (_, i) => { const t = (i + 1) / n * Math.PI, c = Math.cos(t), s = Math.sin(t); return [Math.sign(c) * Math.abs(c) ** (1 - flat) * a, h * 0.45 + h * 0.55 * s ** (1 - flat)]; }), [-a, h * 0.45], [-a, 0.0]];
const GATES = [
  (g, k, w) => { // a jaw, propped open
    const a = Math.min(0.36, w - 0.07), A = archway(a, GATE_H); portal(g, k, w, A, M_.BASALT); g.paint(k.P.trim, M_.BONE); const m = A.slice(1, -1); g.tube(m.map(([x, y]) => [x * 1.06, y * 1.03, 0.045]), 0.052, 7);
    for (let i = 1; i < m.length - 1; i++) { const [x, y] = m[i], l = Math.hypot(x, y - 0.28) || 1, s = i % 2 ? 0.13 : 0.085; g.tube([[x, y, 0.05], [x - x / l * s * 0.6, y - (y - 0.28) / l * s * 0.6, 0.075], [x - x / l * s, y - (y - 0.28) / l * s, 0.05]], t => 0.026 * (1 - t) + 0.002, 5); }
    for (const s of [-1, 1]) { g.tube([[s * a, 0, 0.06], [s * (a + 0.02), 0.14, 0.15], [s * (a - 0.06), 0.33, 0.17]], t => 0.05 * (1 - t) + 0.004, 7); g.paint(k.P.trim, M_.BONE); g.tube([[s * 0.2, 0.7, 0.03], [s * 0.3, 0.76, 0.1], [s * 0.33, 0.81, 0.2]], t => 0.03 * (1 - t) + 0.003, 6); }
  },
  (g, k, w) => { // the underpass, with a counter you can eat at
    const a = Math.min(0.38, w - 0.06), A = archway(a, GATE_H, 14, 0.72); portal(g, k, w, A, M_.PANEL); g.paint(k.P.glow, M_.NEON, 0.6); g.tube(A.map(([x, y]) => [x * 1.05, y * 1.03 + 0.005, 0.02]), 0.013, 5);
    g.paint('#14151e'); g.box(-0.3, 0.3, 0.71, 0.82, 0, 0.05); g.paint(k.P.glow, M_.SIGN, k.r(5)).frame(-0.28, 0.715, 0.28, 0.815); g.slab(rect(0, 0.715, 0.56, 0.1), 0.05, 0.062);
    g.paint('#c8283c', M_.STRIPE); g.box(-a, a, 0.6, 0.65, 0.01, 0.13, 0, 0.6); const s = k.r(6) < 0.5 ? -1 : 1; g.paint('#7a4a2a', M_.PLANK); g.box(s > 0 ? a - 0.09 : -a, s > 0 ? a : -a + 0.09, 0, 0.22, -0.34, -0.02); g.paint('#ffb04a', M_.NEON, 0.6); g.ball(s * (a - 0.05), 0.52, -0.08, 0.036, 8, 1.2);
    for (const z of [-0.26, -0.12]) { g.paint('#c8283c'); g.cyl(s * (a - 0.15), 0.12, z, 0.032, 0.02, 8); g.paint('#8d93a0'); g.cyl(s * (a - 0.15), 0, z, 0.008, 0.12, 5); g.paint('#f4efe4'); g.lathe(s * (a - 0.045), 0.22, z, [[0.012, 0], [0.032, 0.025]], 8); }
  },
  (g, k, w) => { // a throat. It swallows politely
    const a = Math.min(0.35, w - 0.1), A = archway(a, GATE_H, 14); portal(g, k, w, A, M_.SKIN); const m = A; for (const [r, z, f, c] of [[0.075, 0.03, 1.12, k.P.roof], [0.05, -0.1, 0.98, k.P.trim], [0.045, -0.24, 0.93, '#d85a78']]) { g.paint(c, M_.SKIN, 0.4); g.tube(m.map(([x, y]) => [x * f, y * (f * 0.5 + 0.5), z]), r, 8); }
    g.paint('#ff7f9a', M_.SKIN, 0.3); g.tube([[0, GATE_H - 0.02, -0.12], [0, GATE_H - 0.13, -0.12]], 0.02, 6); g.ball(0, GATE_H - 0.17, -0.12, 0.042, 9, 1.2); for (let t = 0; t < 4; t++) { const x = (t / 3 - 0.5) * a * 1.4, y = 0.3 + 0.36 * Math.sqrt(1 - (x / a) ** 2); g.paint(k.P.glow, M_.NEON, 0.3); g.ball(x, y + 0.075, 0.1, 0.02, 6); }
  },
  (g, k, w) => { // a door in a door in a door
    const a = Math.min(0.35, w - 0.06), A = archway(a, GATE_H); portal(g, k, w, A, M_.PAPER); [[1, 0.03, k.P.trim], [0.93, -0.12, '#ffffff'], [0.86, -0.27, k.P.trim]].forEach(([f, z, c]) => { const o = A.map(([x, y]) => [x * f, y * f]), q = A.map(([x, y]) => [x * (f + 0.13), y * (f + 0.07)]); g.paint(c); g.patch([o.map(p => [p[0], p[1], z]), q.map(p => [p[0], p[1], z])], [0, 0.2, z - 1]); g.patch([o.map(p => [p[0], p[1], z]), o.map(p => [p[0], p[1], z - 0.05])], [0, -3, z]); });
    const s = k.r(5) < 0.5 ? -1 : 1, leaf = (hx, z, h, c, a0) => { const co = Math.cos(a0), si = Math.sin(a0), L = (u, y, d) => [hx - s * u * co + d * si * s, y, z + u * si + d * co]; for (const d of [0, 0.022]) { g.paint(c, M_.PLANK); g.patch([[L(0, 0.02, d), L(0.27, 0.02, d)], [L(0, h, d), L(0.27, h, d)]], [hx, h / 2, z + (d ? -0.5 : 0.5)]); } g.paint('#ffd46a', M_.PANEL); const p = L(0.23, h * 0.45, 0.04); g.ball(p[0], p[1], p[2], 0.016, 7); };
    leaf(s * a, 0.03, 0.52, k.P.roof, 1.75); leaf(s * a * 0.93, -0.13, 0.48, '#2f7f8c', 1.2);
  },
  (g, k, w) => { // a corridor with opinions about trespassers
    const a = Math.min(0.35, w - 0.09), A = archway(a, GATE_H, 14, 0.35); portal(g, k, w, A, M_.STONE); g.paint(k.P.trim, M_.BONE); g.tube(A.map(([x, y]) => [x * 1.09, y * 1.05, 0.03]), 0.036, 6); g.paint('#6a7288', M_.PANEL); const b = 5; for (let t = 0; t < b; t++) { const x = (t / (b - 1) - 0.5) * a * 1.7; g.box(x - 0.014, x + 0.014, 0.42, GATE_H, -0.09, -0.06); g.lathe(x, 0.43, -0.075, [[0.02, 0], [0.001, -0.08]], 5, { smooth: false }); } g.box(-a, a, 0.5, 0.53, -0.095, -0.055);
    g.paint('#b4bccc', M_.PANEL); for (const s of [-1, 1]) for (let t = 0; t < 3; t++) { const y = 0.1 + t * 0.13; g.tube([[s * a, y, -0.24], [s * (a - 0.13), y, -0.24]], q => 0.02 * (1 - q) + 0.001, 5); } g.paint(k.P.glow, M_.NEON, 0.1); for (const s of [-1, 1]) g.ball(s * (a + 0.03), 0.5, 0.08, 0.035, 8, 1.3); g.paint('#8dff3a', M_.NEON, 0.1); g.box(-0.05, 0.05, 0.725, 0.785, 0.05, 0.075);
  },
];
/** The inside of an opened block: a ceiling, and plain walls where a neighbour is not open. */
function buildPassage(g, c, o, P, s) {
  const Y = land[c.id] * H, mat = [M_.BASALT, M_.PANEL, M_.SKIN, M_.PAPER, M_.STONE][s]; g.M = null; g.edge = false; g.paint(shade(P.wall, 0.5), mat); g.patch([[[...c.p[0]], [...c.p[1]]], [[...c.p[3]], [...c.p[2]]]].map(r => r.map(p => [p[0], Y + H - 0.03, p[1]])), [c.x, Y + H + 3, c.z]);
  g.paint(P.glow, M_.NEON, s === 0 ? 0.1 : 0.6); g.ball(c.x, Y + H - 0.1, c.z, 0.045, 8);
  c.n.forEach((n, i) => { if (o.open[i] || opened(n)) return; const a = c.p[i], b = c.p[(i + 1) % 4], e = c.e[i], q = ([x, z], y) => [x - e.nx * 0.02, Y + y, z - e.nz * 0.02]; g.paint(shade(P.wall, 0.75), mat); g.patch([[q(a, 0), q(b, 0)], [q(a, H), q(b, H)]], [c.x + e.nx * 9, Y + H / 2, c.z + e.nz * 9]); });
}
