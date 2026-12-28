// ---------------------------------------------------------------- kit: The Pit
// Hell as a parish. Black stone, ribs, lancets with something lit behind them.
// ctx (k) for every piece: c cell, o outline, i side, L storey, P palette, r(n) repeatable random.
const PIT = {
  R: 0.16,
  colours: [
    { name: 'Soot', wall: '#4b3c42', roof: '#443645', trim: '#7b666a', glow: '#ff7a24' },
    { name: 'Oxblood', wall: '#95463c', roof: '#5a2227', trim: '#c4705a', glow: '#ffb03a' },
    { name: 'Bone', wall: '#d3c1a0', roof: '#6d2420', trim: '#f1e4c8', glow: '#ff5a1f' },
    { name: 'Ash', wall: '#8b8488', roof: '#544c58', trim: '#b9b0b0', glow: '#ff8b3d' },
    { name: 'Rust', wall: '#a4532b', roof: '#573630', trim: '#dba070', glow: '#ffd05a' },
    { name: 'Bruise', wall: '#5c3860', roof: '#43294c', trim: '#a07aa0', glow: '#ff4b6a' },
    { name: 'Sulphur', wall: '#b8963c', roof: '#4a3a1c', trim: '#ecd68a', glow: '#ff6a1a' },
    { name: 'Bile', wall: '#4f6248', roof: '#34463c', trim: '#93a67c', glow: '#c8ff4a' },
  ],
  wall(g, k) {
    const { c, o, i, L, P, r } = k, len = onWall(g, c, o, i, L), w = len / 2;
    g.paint(shade(P.wall, 0.92 + 0.16 * k.cr(1)), L === 0 ? M_.BASALT : M_.STONE, k.cr(2)); wallSkin(g, c, o, i, L);
    // ribs run up every seam, so walls of different cells read as one building
    g.paint(shade(P.wall, 0.72), M_.STONE);
    const rib = L === 0 ? 0.1 : 0.055;
    g.box(-w, -w + 0.075, 0, H, 0, rib, 0, L === 0 ? 0.45 : 0); g.box(w - 0.075, w, 0, H, 0, rib, 0, L === 0 ? 0.45 : 0);
    if (L === 0) { g.box(-w, w, 0, 0.09, 0, 0.07, 0, 0.5); }
    g.paint(P.trim, M_.STONE); g.box(-w, w, H - 0.075, H - 0.015, 0, 0.06); g.box(-w, w, H - 0.11, H - 0.075, 0, 0.035);
    if (k.top) for (let a = -2; a <= 2; a++) { g.paint(shade(P.roof, 1.25)); g.box(a * len / 5.4 - 0.025, a * len / 5.4 + 0.025, H - 0.02, H + 0.13 + (a % 2 ? 0 : 0.05), 0.03, 0.08, 0.95, 0.5); }
    const door = L === 0 && (k.gnd === STREET || k.gnd === BRIDGE), q = r(1);
    if (door && r(0) < 0.75) {
      const a = lancet(0, 0.05, 0.3, 0.58);
      g.paint(P.trim, M_.STONE); g.hoop(a, grow(a, 0.06), 0, 0.09);
      g.paint(P.glow, M_.WINDOW, 1).frame(-0.15, 0.05, 0.15, 0.63); g.slab(a, 0, 0.012, false);
      g.paint('#e9dcc0'); for (let t = -2; t <= 2; t++) { g.box(t * 0.055 - 0.02, t * 0.055 + 0.02, 0.50 - Math.abs(t) * 0.05, 0.6 - Math.abs(t) * 0.05, 0.02, 0.06, 0, 0); }
      g.paint(shade(P.wall, 0.6), M_.STONE); g.box(-0.24, 0.24, 0, 0.05, 0, 0.2); g.box(-0.19, 0.19, 0.05, 0.09, 0, 0.12);
    } else if (q < 0.42) {
      const a = lancet(0, 0.17, 0.2, 0.47);
      g.paint(P.trim, M_.STONE); g.hoop(a, grow(a, 0.045), 0, 0.055);
      g.paint(P.glow, M_.WINDOW, r(2)).frame(-0.1, 0.17, 0.1, 0.64); g.slab(a, 0, 0.01, false);
      g.paint('#1d1417'); g.box(-0.01, 0.01, 0.17, 0.6, 0.005, 0.03); g.box(-0.09, 0.09, 0.36, 0.38, 0.005, 0.03);
      g.paint(P.trim, M_.STONE); g.box(-0.16, 0.16, 0.12, 0.17, 0, 0.09);
    } else if (q < 0.62) {
      for (const s of [-1, 1]) { const a = lancet(s * 0.13, 0.2, 0.13, 0.4); g.paint(P.trim, M_.STONE); g.hoop(a, grow(a, 0.03), 0, 0.045); g.paint(P.glow, M_.WINDOW, r(3 + s)).frame(s * 0.13 - 0.065, 0.2, s * 0.13 + 0.065, 0.6); g.slab(a, 0, 0.01, false); }
      g.paint(P.trim, M_.STONE); g.box(-0.23, 0.23, 0.15, 0.2, 0, 0.08);
    } else if (q < 0.76 && L > 0) { // rose window
      const a = ngon(0, 0.4, 0.17, 12); g.paint(P.trim, M_.STONE); g.hoop(a, ngon(0, 0.4, 0.225, 12), 0, 0.06);
      g.paint(P.glow, M_.WINDOW, 1).frame(-0.17, 0.23, 0.17, 0.57); g.slab(a, 0, 0.01, false);
      g.paint('#1d1417'); for (let t = 0; t < 3; t++) g.slab(spin(rect(0, 0.39, 0.34, 0.02), t * Math.PI / 3), 0, 0.03, false);
    } else if (q < 0.87) { // a face in the wall, or what is left of one
      g.paint('#dfd0b0'); g.ball(0, 0.42, 0.02, 0.13, 8, 1.1); g.box(-0.07, 0.07, 0.22, 0.34, 0, 0.1);
      g.paint(P.glow, M_.WINDOW, 1).frame(-0.09, 0.38, 0.09, 0.47); for (const s of [-1, 1]) g.slab(ngon(s * 0.052, 0.43, 0.032, 7), 0.1, 0.14);
      g.paint(P.trim, M_.STONE); const a = lancet(0, 0.14, 0.32, 0.54); g.hoop(a, grow(a, 0.04), 0, 0.06);
    } else if (q < 0.94) { // cracked open
      g.paint(P.glow, M_.NEON, 0.2); g.slab([[-0.02, 0.1], [0.05, 0.22], [0.02, 0.34], [0.1, 0.5], [0.04, 0.68], [0.03, 0.48], [-0.05, 0.36], [0, 0.23]], 0, 0.012, false);
    }
    if (r(8) < 0.1 && L > 0) { // hanging lantern on a hook
      g.paint('#1d1417'); g.box(-w + 0.1, -w + 0.125, 0.6, 0.63, 0, 0.2); g.box(-w + 0.105, -w + 0.12, 0.5, 0.62, 0.17, 0.185);
      g.paint(P.glow, M_.NEON, 0.1); g.box(-w + 0.08, -w + 0.145, 0.4, 0.5, 0.145, 0.21);
    }
    offWall(g);
  },
  roof(g, k) {
    const { c, o, L, P } = k, y = (L + 1) * H, solo = o.open.every(Boolean), D = depthOf(c.id, L);
    const tall = solo ? 1.25 + 0.4 * k.cr(5) + (L >= 5 ? 0.7 : 0) : 0.74;
    g.paint(P.roof, M_.SCALE, k.cr(2));
    const prof = d => d <= 1 ? 0.04 + tall * Math.pow(d, 1.7) : 0.04 + tall * (d < 1.5 ? 1 + (d - 1) * 0.5 : 1.25 - (d - 1.5) * 1.1);
    roofSheet(g, c, o, L, prof, { over: 0.1, drop: 0.045, rings: 5 });
    if (D === 2) { // wide roofs sink into a caldera
      g.paint(P.glow, M_.FLUID, 0.5); g.lathe(c.x, y + prof(2) + 0.09, c.z, [[c.r * 0.95, 0], [0.001, 0.01]], 10); k.odd('plateau');
    } else if (solo && L >= 5) { this.crown(g, c.x, y + tall, c.z, P); k.odd('tower'); }
    else if (solo || k.cr(6) < 0.4) this.spike(g, c.x, y + tall, c.z, P, k.cr(7));
    if (!solo && D < 2) for (let i = 0; i < 4; i++) if (!o.open[i] && i < 2) { const e = c.e[i]; g.paint(shade(P.roof, 1.3)); g.M = null; g.cone((c.x + e.mx) / 2, y + tall * 0.92, (c.z + e.mz) / 2, 0.03, 0.2, 4); }
    if (o.open.filter(Boolean).length === 2 && k.cr(9) < 0.5) { const i = o.open.indexOf(true), e = c.e[i]; this.chimney(g, mix(c.x, e.mx, 0.5), y + 0.12, mix(c.z, e.mz, 0.5), P); }
  },
  spike(g, x, y, z, P, r) {
    g.M = null; g.paint(P.trim); g.ball(x, y + 0.02, z, 0.06, 6);
    if (r < 0.45) for (const s of [-1, 1]) g.tube([[x, y, z], [x + s * 0.12, y + 0.06, z], [x + s * 0.17, y + 0.2, z], [x + s * 0.12, y + 0.34, z]], t => 0.04 * (1 - t) + 0.003, 5);
    else g.cone(x, y, z, 0.035, 0.42, 5);
  },
  chimney(g, x, y, z, P) { g.M = null; g.paint(shade(P.wall, 0.8), M_.STONE); g.cube(x, y, z, 0.16, 0.5, 0.16, 0.2); g.paint(P.glow, M_.NEON, 0.1); g.cube(x, y + 0.48, z, 0.09, 0.05, 0.09); },
  crown(g, x, y, z, P) {
    g.M = null; g.paint(P.trim); g.ball(x, y, z, 0.13, 8);
    for (let a = 0; a < 6; a++) { const t = a / 6 * TAU, u = Math.cos(t), v = Math.sin(t); g.tube([[x + u * 0.08, y, z + v * 0.08], [x + u * 0.32, y + 0.12, z + v * 0.32], [x + u * 0.4, y + 0.42, z + v * 0.4], [x + u * 0.27, y + 0.8, z + v * 0.27]], q => 0.055 * (1 - q) + 0.004, 5); }
    g.paint(P.glow, M_.NEON, 0.1); g.lathe(x, y + 0.72, z, [[0.2, 0], [0.24, 0.03], [0.28, 0], [0.24, -0.03], [0.2, 0]], 18); g.ball(x, y + 0.34, z, 0.11, 8, 1.5);
  },
  under(g, k) {
    const { c, o, L, P } = k; g.paint(shade(P.wall, 0.55), M_.BASALT, k.cr(2));
    roofSheet(g, c, o, L, d => 0.62 * Math.pow(Math.min(d, 1.4), 1.8), { sign: -1, y: L * H, over: 0, drop: 0, rings: 4 });
    if (k.drop > 1) { g.paint('#1b1416'); g.M = null; for (let i = 0; i < 4; i++) if (o.open[i]) { const e = c.e[i], x = mix(c.x, e.mx, 0.75), z = mix(c.z, e.mz, 0.75); this.chain(g, x, L * H - 0.1, z, L * H - 0.1 - Math.min(k.drop * H - 0.1, 2.2)); break; } }
  },
  chain(g, x, y1, z, y0) { for (let y = y1, n = 0; y > y0 && n < 26; y -= 0.09, n++) n % 2 ? g.cube(x, y - 0.09, z, 0.05, 0.1, 0.015) : g.cube(x, y - 0.09, z, 0.015, 0.1, 0.05); },
  corbel(g, len, P) { g.paint(shade(P.wall, 0.7), M_.STONE); for (let s = 0; s < 4; s++) g.box(-len * 0.36, len * 0.36, -0.1 - s * 0.1, -s * 0.1, 0, 0.3 - s * 0.075); },
  string(g, a, b, r, P) {
    const n = 11, pts = Array.from({ length: n }, (_, t) => [mix(a[0], b[0], t / (n - 1)), a[1] - Math.sin(t / (n - 1) * Math.PI) * 0.26, mix(a[2], b[2], t / (n - 1))]);
    g.M = null; g.paint('#1b1416'); g.tube(pts, 0.014, 4); const m = pts[5]; g.cube(m[0], m[1] - 0.12, m[2], 0.015, 0.12, 0.015);
    if (r < 0.5) { g.cube(m[0], m[1] - 0.34, m[2], 0.16, 0.02, 0.16); g.cube(m[0], m[1] - 0.14, m[2], 0.16, 0.02, 0.16); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.cube(m[0] + u * 0.07, m[1] - 0.34, m[2] + v * 0.07, 0.014, 0.22, 0.014); g.paint('#d8c8a6'); g.ball(m[0], m[1] - 0.27, m[2], 0.05, 6); }
    else { g.paint(P.glow, M_.NEON, 0.1); g.ball(m[0], m[1] - 0.19, m[2], 0.07, 7, 1.3); }
  },
  // ---- floor
  groundCol: { bare: ['#5a3f3d', M_.BASALT], street: ['#8d7f78', M_.PAVE], garden: ['#3d2b30', M_.TURF], bank: '#3a2a2c', fluid: '#ff5a12', cliff: '#3a292c', kerb: '#cdbb9b', deck: '#c2ab88' },
  scatter(g, c, r) {
    g.M = null;
    if (r(1) < 0.16) { const x = c.x + (r(2) - 0.5) * 0.4, z = c.z + (r(3) - 0.5) * 0.4; g.paint('#4a3636', M_.BASALT, r(4)); g.lathe(x, -0.03, z, [[0.17, 0], [0.13, 0.1 + r(5) * 0.2], [0.001, 0.2 + r(6) * 0.4]], 5, { smooth: false }); }
    else if (r(1) < 0.2) { g.paint('#d9caa8'); g.tube([[c.x - 0.15, 0, c.z], [c.x - 0.13, 0.22, c.z + 0.02], [c.x + 0.02, 0.32, c.z + 0.04]], t => 0.03 * (1 - t) + 0.006); g.tube([[c.x + 0.04, 0, c.z - 0.1], [c.x + 0.05, 0.2, c.z - 0.08], [c.x + 0.18, 0.27, c.z - 0.06]], t => 0.03 * (1 - t) + 0.006); }
  },
  plant(g, x, z, r, c) {
    g.M = null;
    if (r(1) < 0.55) { // thorn tree
      const h = 0.45 + r(2) * 0.55, lean = (r(3) - 0.5) * 0.3; g.paint('#2b1c22'); const t = [x + lean, h, z + lean * 0.5]; g.tube([[x, -0.02, z], [x + lean * 0.2, h * 0.5, z], t], q => 0.055 * (1 - q * 0.6), 5);
      for (let b = 0; b < 5; b++) { const a = b / 5 * TAU + r(4) * 6, l = 0.17 + r(5 + b) * 0.16; g.paint('#2b1c22'); g.tube([[t[0], t[1] - 0.04 * b, t[2]], [t[0] + Math.cos(a) * l * 0.7, t[1] + 0.06 - 0.03 * b, t[2] + Math.sin(a) * l * 0.7], [t[0] + Math.cos(a) * l, t[1] + 0.22 - 0.03 * b, t[2] + Math.sin(a) * l]], q => 0.028 * (1 - q) + 0.004, 4); if (r(12 + b) < 0.7) { g.paint(b % 2 ? '#ff7a24' : '#c81e2c', b % 2 ? M_.NEON : M_.PLAIN, 0.2); g.ball(t[0] + Math.cos(a) * l, t[1] + 0.2 - 0.03 * b, t[2] + Math.sin(a) * l, 0.045, 6); } }
    } else if (r(1) < 0.8) { g.paint(r(2) < 0.5 ? '#9c1c26' : '#6c1430'); for (let b = 0; b < 6; b++) { const a = b / 6 * TAU + r(3) * 6, l = 0.1 + r(4 + b) * 0.08; g.tube([[x, -0.02, z], [x + Math.cos(a) * l * 0.6, 0.12, z + Math.sin(a) * l * 0.6], [x + Math.cos(a) * l, 0.26 + r(10 + b) * 0.1, z + Math.sin(a) * l]], q => 0.024 * (1 - q) + 0.003, 4); } }
    else { g.paint('#a99e94', M_.STONE); g.place(x, 0, z, r(3) * 6); g.box(-0.07, 0.07, 0, 0.22, -0.025, 0.025); g.slab(ngon(0, 0.22, 0.07, 10), -0.025, 0.025); g.M = null; }
  },
  lamp(g, x, z) { g.M = null; g.paint('#231a1d'); g.tube([[x, 0, z], [x, 0.4, z], [x + 0.03, 0.52, z], [x + 0.12, 0.55, z]], 0.017, 5); g.paint('#ff8a2a', M_.NEON, 0.1); g.ball(x + 0.12, 0.47, z, 0.045, 6, 1.3); },
  rail(g, len) { g.paint('#d3c1a0'); for (let t = 0; t < 5; t++) { const x = (t / 4 - 0.5) * len * 0.96; g.tube([[x, 0.05, -0.04], [x, 0.26, 0.03], [x, 0.4, -0.05]], q => 0.026 * (1 - q) + 0.006, 4); } },
  court(g, c, r) {
    g.M = null; g.paint('#ff5a1c', M_.NEON, 0.15); g.ring(c.x, 0.03, c.z, 0.29, 0.325, 0.02, 24);
    for (let a = 0; a < 5; a++) { const p = t => [c.x + Math.cos(t / 5 * TAU) * 0.3, 0.045, c.z + Math.sin(t / 5 * TAU) * 0.3]; g.tube([p(a), p(a + 2)], 0.011, 3); }
    for (let a = 0; a < 5; a++) { const t = a / 5 * TAU; const x = c.x + Math.cos(t) * 0.36, z = c.z + Math.sin(t) * 0.36; g.paint('#e8dcc0'); g.cyl(x, 0, z, 0.028, 0.1 + r(a) * 0.08, 6); g.paint('#ffc04a', M_.NEON, 0.1); g.ball(x, 0.15 + r(a) * 0.08, z, 0.022, 5, 1.7); }
    g.paint('#33262b', M_.BASALT); g.lathe(c.x, 0.55, c.z, [[0.001, -0.16], [0.13, 0], [0.001, 0.26]], 5, { smooth: false }); g.paint('#ff5a1c', M_.NEON, 0.1); g.ball(c.x, 0.3, c.z, 0.03, 5);
  },
  folk(g) { g.paint('#7c1f22'); g.lathe(0, 0, 0, [[0.085, 0], [0.06, 0.13], [0.045, 0.19], [0.05, 0.24], [0.001, 0.32]], 7); g.paint('#160d10'); g.ball(0, 0.235, 0.03, 0.03, 6); g.paint('#e8dcc0'); for (const s of [-1, 1]) g.tube([[s * 0.03, 0.28, 0], [s * 0.06, 0.33, 0], [s * 0.045, 0.38, 0]], t => 0.012 * (1 - t) + 0.002, 4); g.paint('#ffb03a', M_.NEON, 0.1); g.ball(0.09, 0.16, 0.05, 0.022, 5); },
  flyer(g) { g.paint('#1a1014'); g.ball(0, 0, 0, 0.045, 6, 0.8); for (const s of [-1, 1]) { g.patch([[[0, 0, -0.04], [0, 0, 0.05]], [[s * 0.13, 0.07, -0.05], [s * 0.13, 0.07, 0.05]], [[s * 0.25, 0, -0.09], [s * 0.22, 0.01, 0.01]]], [0, -1, 0]); g.patch([[[0, 0, -0.04], [0, 0, 0.05]], [[s * 0.13, 0.07, -0.05], [s * 0.13, 0.07, 0.05]], [[s * 0.25, 0, -0.09], [s * 0.22, 0.01, 0.01]]], [0, 1, 0]); } },
};
