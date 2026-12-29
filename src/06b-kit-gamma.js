// ---------------------------------------------------------------- kit: Gamma Zone
// A dungeon that something crashed into, long enough ago for the two to grow
// together. Dressed stone and hull plate, wizards and reactors, and meat in the gaps.
const MEATY = '#c8506e';
const GAMMA = {
  R: 0.3,
  colours: [
    { name: 'Dungeon', wall: '#8f8a78', roof: '#8a3fa8', trim: '#d9b648', glow: '#7dff3a' },
    { name: 'Vermilion', wall: '#cf5a32', roof: '#2a6f8f', trim: '#ffd77a', glow: '#3affd0' },
    { name: 'Verdigris', wall: '#3f9a86', roof: '#c4512c', trim: '#e6c767', glow: '#ff5ad0' },
    { name: 'Chrome', wall: '#a9b4c4', roof: '#d23a62', trim: '#eef3ff', glow: '#48b4ff' },
    { name: 'Wizard', wall: '#5a49a8', roof: '#e0a52c', trim: '#c8b8ff', glow: '#ff6a2a' },
    { name: 'Slime', wall: '#7fa33a', roof: '#4a2b7a', trim: '#e4f59a', glow: '#c8ff3a' },
    { name: 'Meat', wall: '#a84a62', roof: '#5c1f48', trim: '#f0c4a8', glow: '#ffe14a' },
    { name: 'Obsidian', wall: '#3c3850', roof: '#1f7a6a', trim: '#8f86b8', glow: '#ff3a8a' },
  ],
  wall(g, k) {
    const { c, o, i, L, P, r } = k, len = onWall(g, c, o, i, L), w = len / 2, hull = k.cr(20 + (L >> 1)) < 0.36, sick = k.cr(31) < 0.4;
    g.paint(shade(P.wall, 0.92 + 0.16 * k.cr(1)), hull ? M_.PANEL : M_.STONE, k.cr(2)); wallSkin(g, c, o, i, L);
    if (hull) { // riveted ribs and a hazard band
      g.paint(shade(P.wall, 0.75), M_.SHEET); for (const s of [-1, 1]) g.box(s * (w - 0.04) - 0.04, s * (w - 0.04) + 0.04, 0, H, 0, 0.07);
      g.paint(P.trim, M_.STRIPE); g.box(-w, w, H - 0.1, H - 0.02, 0, 0.05);
    } else { // big quoins and a carved string course
      g.paint(shade(P.wall, 0.78), M_.STONE); for (const s of [-1, 1]) for (let q = 0; q < 3; q++) { const d = q % 2 ? 0.1 : 0.16; g.box(s > 0 ? w - d : -w, s > 0 ? w : -w + d, q * H / 3 + 0.012, (q + 1) * H / 3 - 0.012, 0, 0.055); }
      g.paint(P.trim, M_.BONE); g.box(-w, w, H - 0.08, H - 0.02, 0, 0.065);
    }
    if (k.top) { g.paint(shade(P.wall, 1.08), hull ? M_.PANEL : M_.STONE); for (let a = -1; a <= 1; a++) g.box(a * len / 3 - 0.085, a * len / 3 + 0.085, H - 0.02, H + 0.19, -0.07, 0.085); }
    if (k.plain) return offWall(g);
    const door = k.low && (k.gnd === STREET || k.gnd === BRIDGE), q = r(1);
    if (door && r(0) < 0.8) this.maw(g, P, hull);
    else if (hull && q < 0.34) { // a specimen tank, still running
      g.paint(shade(P.wall, 0.55), M_.PANEL); g.box(-0.2, 0.2, 0.08, 0.17, 0, 0.17); g.box(-0.2, 0.2, 0.63, 0.7, 0, 0.17);
      g.paint(P.glow, M_.TANK, r(2)).frame(-0.15, 0.17, 0.15, 0.63); const pr = [-0.15, -0.09, 0, 0.09, 0.15].map(x => [x, Math.sqrt(0.0275 - x * x)]); g.patch([pr.map(p => [p[0], 0.17, p[1]]), pr.map(p => [p[0], 0.63, p[1]])], [0, 0.4, -0.2], { smooth: true });
    } else if (hull && q < 0.66) { // a console nobody can read
      g.paint(shade(P.wall, 0.5), M_.PANEL); g.box(-0.25, 0.25, 0.2, 0.62, 0, 0.07); g.paint(P.glow, M_.SIGN, r(2)).frame(-0.2, 0.32, 0.2, 0.58); g.slab(rect(0, 0.32, 0.4, 0.26), 0, 0.075, false);
      for (let b = 0; b < 5; b++) { g.paint(['#ff3a3a', '#ffd23a', P.glow][b % 3], M_.NEON, 0.95 * (b % 2)); g.box(-0.19 + b * 0.08, -0.15 + b * 0.08, 0.235, 0.275, 0.07, 0.095); }
    } else if (q < 0.42) { // barred cell; whatever is inside has noticed the bars are old
      const a = lancet(0, 0.16, 0.28, 0.42); g.paint(P.trim, M_.STONE); g.hoop(a, grow(a, 0.055), 0, 0.07); g.paint(P.glow, M_.GLASS, r(2)).frame(-0.14, 0.16, 0.14, 0.58); g.slab(a, 0, 0.01, false);
      g.paint('#2b2430', M_.PANEL); for (let b = -1; b <= 1; b++) g.box(b * 0.075 - 0.009, b * 0.075 + 0.009, 0.17, 0.55, 0.02, 0.045);
      if (r(4) < 0.45) for (const s of [-1, 1]) this.arm(g, [[s * 0.05, 0.25, 0.02], [s * 0.1, 0.2, 0.13], [s * 0.2, 0.12, 0.14], [s * 0.24, 0.02, 0.07]], 0.032);
    } else if (q < 0.6) { // glyph window: slit cut as a rune
      g.paint(P.trim, M_.STONE); const a = ngon(0, 0.4, 0.2, 6); g.hoop(a, ngon(0, 0.4, 0.255, 6), 0, 0.07); g.paint(P.glow, M_.CRYSTAL, r(2)); g.slab(a, 0, 0.02, false); g.paint('#241c30', M_.STONE); g.slab(rect(0, 0.21, 0.035, 0.38), 0, 0.05); g.slab(spin(rect(0, 0.385, 0.3, 0.03), 0.9), 0, 0.05); g.slab(spin(rect(0, 0.3, 0.2, 0.03), -0.7), 0, 0.05);
    } else if (q < 0.74 && L > 0) { // an eye, on a wall that did not have one
      g.paint(MEATY, M_.MEAT); const a = ngon(0, 0.4, 0.15, 14, 0.11); g.hoop(a, ngon(0, 0.4, 0.25, 14, 0.19), 0, 0.085); g.paint(P.glow, M_.EYE, r(2)).frame(-0.15, 0.27, 0.15, 0.53); g.slab(a, 0, 0.05, false);
    } else if (q < 0.86) { // pipes that go somewhere
      for (const [x, d] of [[-0.12, 0.035], [0.02, 0.05]]) { g.paint(shade(P.trim, 0.8), M_.PANEL); g.tube([[x, 0, 0.06], [x, H * 0.5, 0.06], [x, H, 0.06]], d, 8); g.paint(P.trim); g.box(x - d - 0.015, x + d + 0.015, 0.36, 0.41, 0, 0.12); } g.paint(P.glow, M_.NEON, 0.2); g.box(0.12, 0.17, 0.3, 0.52, 0, 0.05);
    }
    if (sick && r(6) < 0.6) { // the meat gets in at the corners
      const s = r(7) < 0.5 ? -1 : 1, y = 0.05 + r(9) * 0.2; g.paint(MEATY, M_.MEAT, r(5)); for (let b = 0; b < 4; b++) g.ball(s * (w - 0.05 - r(10 + b) * 0.13), y + b * 0.14, 0.01, 0.05 + r(14 + b) * 0.055, 9);
      g.paint('#ffe27a', M_.NEON, 0.1); g.ball(s * (w - 0.1), y + 0.2, 0.08, 0.026, 7);
    }
    offWall(g);
  },
  /** The front door: a carved face with its mouth open. */
  maw(g, P, hull) {
    const col = hull ? shade(P.wall, 0.8) : shade(P.trim, 0.72), mat = hull ? M_.PANEL : M_.BASALT; g.paint(col, mat);
    const m = ngon(0, 0.27, 0.19, 16, 0.25); g.hoop(m, ngon(0, 0.35, 0.33, 16, 0.39), 0, 0.12);
    g.paint(P.glow, M_.CRYSTAL, 0.1); g.slab(m, 0, 0.012, false);
    g.paint('#f3e6c8', M_.BONE); for (let t = 0; t < 6; t++) { const x = (t - 2.5) * 0.058, y = 0.27 + 0.25 * Math.sqrt(Math.max(0, 1 - (x / 0.19) ** 2)); g.patch([[[x - 0.026, y, 0.06], [x + 0.026, y, 0.06]], [[x - 0.003, y - 0.1 - (t % 2) * 0.03, 0.1], [x + 0.003, y - 0.1 - (t % 2) * 0.03, 0.1]]], [x, y, 0]); }
    for (const s of [-1, 1]) { g.paint(col, mat); g.ball(s * 0.15, 0.6, 0.09, 0.09, 10); g.paint(P.glow, M_.NEON, 0.1); g.ball(s * 0.145, 0.6, 0.14, 0.055, 9); g.paint('#f3e6c8', M_.BONE); g.tube([[s * 0.22, 0.66, 0.05], [s * 0.34, 0.74, 0.1], [s * 0.34, 0.88, 0.13]], t => 0.04 * (1 - t) + 0.004, 6); }
    g.paint(col, M_.STONE); g.box(-0.3, 0.3, 0, 0.045, 0, 0.22); g.paint(MEATY, M_.MEAT); g.patch([[[-0.1, 0.05, 0.02], [0, 0.065, 0.02], [0.1, 0.05, 0.02]], [[-0.09, 0.05, 0.2], [0, 0.065, 0.22], [0.09, 0.05, 0.2]], [[-0.05, 0.03, 0.31], [0, 0.04, 0.33], [0.05, 0.03, 0.31]]], [0, -1, 0.1]);
  },
  arm(g, pts, r) { g.paint(MEATY, M_.MEAT, 0.4); g.tube(pts, t => r * (1 - t) + 0.006, 8); },
  roof(g, k) {
    const { c, o, L, P } = k, y = (L + 1) * H, solo = o.open.every(Boolean), D = depthOf(c.id, L), n = o.open.filter(Boolean).length;
    if (solo || (n === 3 && k.cr(5) < 0.5)) { // a hat, because a wizard lives here
      g.paint(P.roof, M_.SCALE, k.cr(2)); roofSheet(g, c, o, L, d => 0.05 + 0.34 * d, { over: 0.13, drop: 0.05, rings: 3 }); const h = 1 + k.cr(6) * 0.5 + (L >= 5 ? 0.6 : 0), a = k.cr(7) * TAU, b = 0.12 + 0.2 * k.cr(8), P3 = [0, 0.25, 0.5, 0.75, 1].map(t => [c.x + Math.cos(a) * b * t * t * 1.6, y + 0.2 + h * (t - 0.12 * t * t), c.z + Math.sin(a) * b * t * t * 1.6]);
      g.paint(P.roof, M_.SCALE, k.cr(2)); g.tube(P3, t => 0.31 * (1 - t) ** 0.85 + 0.015, 12); g.paint(P.trim, M_.STRIPE); g.ring(c.x, y + 0.23, c.z, 0.29, 0.36, 0.06, 18);
      const e = P3[4]; g.paint(P.glow, M_.NEON, 0.1); g.ball(e[0], e[1] + 0.05, e[2], 0.075, 10); if (solo && L >= 5) { this.reactor(g, e[0], e[1] + 0.12, e[2], P); k.odd('tower'); } return;
    }
    g.paint(shade(P.roof, 0.95), k.cr(11) < 0.45 ? M_.PANEL : M_.RUNE, k.cr(2)); roofSheet(g, c, o, L, d => 0.03, { over: 0, drop: 0.02, rings: 2 }); g.M = null; const x = c.x, z = c.z;
    if (D === 2) { if (k.chief) { this.vat(g, x, y, z, P); k.odd('plateau'); return; } }
    const q = k.cr(9);
    if (q < 0.2) this.crystals(g, x, y, z, P.glow, i => k.cr(40 + i), 1);
    else if (q < 0.36) { g.paint('#8b93a6', M_.PANEL); g.cyl(x, y, z, 0.13, 0.1, 10); g.cyl(x, y + 0.1, z, 0.05, 0.2, 8); g.paint(P.trim, M_.PANEL); g.lathe(x, y + 0.3, z, [[0.03, 0], [0.2, 0.07], [0.27, 0.19], [0.25, 0.19], [0.17, 0.09], [0.001, 0.04]], 16); g.paint(P.glow, M_.NEON, 0.1); g.ball(x, y + 0.5, z, 0.045, 8); g.cyl(x, y + 0.33, z, 0.01, 0.16, 5); }
    else if (q < 0.52) { const a = k.cr(12) * TAU; g.place(x, y, z, a); g.paint('#59607a', M_.PANEL); g.cube(0, 0, 0, 0.26, 0.09, 0.26); g.ball(0, 0.17, 0, 0.13, 12); g.paint(P.trim, M_.STRIPE); g.tube([[0, 0.19, 0.08], [0, 0.26, 0.4]], 0.045, 8); g.paint(P.glow, M_.NEON, 0.3); g.ball(0, 0.265, 0.42, 0.05, 8); g.M = null; }
    else if (q < 0.7) { g.paint(MEATY, M_.MEAT, 0.3); g.ball(x, y + 0.02, z, 0.24, 14, 0.45); for (let t = 0; t < 4; t++) { const a = t / 4 * TAU + k.cr(13) * 6, l = 0.2 + k.cr(14 + t) * 0.16; this.arm(g, [[x, y + 0.05, z], [x + Math.cos(a) * l * 0.6, y + 0.3, z + Math.sin(a) * l * 0.6], [x + Math.cos(a) * l, y + 0.52, z + Math.sin(a) * l], [x + Math.cos(a + 0.9) * l * 1.2, y + 0.62, z + Math.sin(a + 0.9) * l * 1.2]], 0.055); } }
    else if (q < 0.8) { g.paint('#8a5a34', M_.PLANK); g.cube(x, y, z, 0.32, 0.17, 0.2); g.paint('#ffc93a', M_.PANEL); g.cube(x, y + 0.03, z, 0.05, 0.16, 0.215); g.paint('#ffd24a', M_.NEON, 0.95); g.ball(x, y + 0.17, z, 0.09, 8, 0.4); }
  },
  /** Something from the engine room, held up by nothing. */
  reactor(g, x, y, z, P) { g.M = null; y += 0.3; g.paint(P.glow, M_.CRYSTAL, 0.1); g.ball(x, y, z, 0.17, 12); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3, pts = Array.from({ length: 21 }, (_, t) => { const q = t / 20 * TAU, u = Math.cos(q) * 0.4, v = Math.sin(q) * 0.14; return [x + u * Math.cos(a), y + u * Math.sin(a) * 0.9, z + v]; }); g.paint(P.trim, M_.PANEL); g.tube(pts, 0.016, 5); g.paint('#ffffff', M_.NEON, 0.1); const m = pts[(i * 7 + 2) % 20]; g.ball(m[0], m[1], m[2], 0.045, 8); } },
  /** The brain vat. It has tenure. */
  vat(g, x, y, z, P) {
    g.M = null; g.paint('#6d7488', M_.PANEL); g.lathe(x, y, z, [[0.44, 0], [0.44, 0.12], [0.37, 0.18], [0.001, 0.18]], 18, { smooth: false }); g.paint(P.trim, M_.STRIPE); g.ring(x, y + 0.13, z, 0.36, 0.46, 0.04, 20);
    g.paint('#ff8fae', M_.MEAT, 0.2); for (const s of [-1, 1]) for (let a = 0; a < 5; a++) { const t = a / 4 * Math.PI; g.ball(x + s * 0.085, y + 0.36 + Math.sin(t) * 0.09, z - Math.cos(t) * 0.14, 0.115, 10); } g.tube([[x, y + 0.18, z], [x, y + 0.36, z]], 0.05, 8);
    g.paint(P.glow, M_.NEON, 0.1); for (let a = 0; a < 6; a++) { const t = a / 6 * TAU; g.tube([[x + Math.cos(t) * 0.34, y + 0.18, z + Math.sin(t) * 0.34], [x + Math.cos(t) * 0.35, y + 0.5, z + Math.sin(t) * 0.35], [x + Math.cos(t) * 0.18, y + 0.74, z + Math.sin(t) * 0.18], [x, y + 0.79, z]], 0.011, 5); } g.paint(P.trim, M_.PANEL); g.cone(x, y + 0.76, z, 0.08, 0.3, 8); g.paint(P.glow, M_.NEON, 0.1); g.ball(x, y + 1.08, z, 0.04, 8);
  },
  crystals(g, x, y, z, col, r, s) { g.M = null; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + r(1) * 5, d = i ? 0.1 * s : 0, h = (i ? 0.2 + r(i + 2) * 0.22 : 0.55 + r(2) * 0.25) * s, w = (i ? 0.045 : 0.075) * s, dx = Math.cos(a) * d, dz = Math.sin(a) * d, le = i ? 0.55 : 0.08; const at = (t, q) => Array.from({ length: 6 }, (_, k) => [x + dx * (1 + t * le * 3) + Math.cos(k / 6 * TAU) * q, y - 0.03 + h * t, z + dz * (1 + t * le * 3) + Math.sin(k / 6 * TAU) * q]); g.paint(col, M_.CRYSTAL, r(i + 9)); g.patch([at(0, w * 0.8), at(0.75, w), at(1, 0.002)], [x + dx, y + h * 0.4, z + dz], { wrap: true }); } },
  under(g, k) { // belly of the ship
    const { c, o, L, P } = k; g.paint(shade(P.wall, 0.6), M_.PANEL, k.cr(2)); roofSheet(g, c, o, L, d => 0.34 * Math.sqrt(Math.min(d, 1)), { sign: -1, y: L * H, over: 0.1, drop: 0.06, rings: 4 }); g.M = null; const y = L * H;
    g.paint(P.glow, M_.NEON, 0.1); g.ring(c.x, y - 0.39, c.z, 0.13, 0.2, 0.05, 16); if (k.drop > 1) { for (let a = 0; a < 3; a++) { const t = a / 3 * TAU + k.cr(4) * 6, u = Math.cos(t) * 0.2, v = Math.sin(t) * 0.2, l = Math.min(k.drop * H - 0.3, 0.7 + k.cr(5 + a) * 0.9); this.arm(g, [[c.x + u, y - 0.25, c.z + v], [c.x + u * 1.6, y - 0.25 - l * 0.4, c.z + v * 1.2], [c.x + u * 0.8, y - 0.25 - l * 0.75, c.z + v * 1.8], [c.x + u * 1.6, y - 0.25 - l, c.z + v]], 0.06); } }
  },
  corbel(g, len, P) { g.paint(shade(P.wall, 0.7), M_.STONE); for (const s of [-1, 0, 1]) g.box(s * len * 0.32 - 0.05, s * len * 0.32 + 0.05, -0.3, 0, 0, 0.22, 0, -0.3); },
  string(g, a, b, r, P) {
    const pts = Array.from({ length: 13 }, (_, t) => { const q = t / 12; return [mix(a[0], b[0], q), a[1] - Math.sin(q * Math.PI) * 0.3 + Math.sin(q * 19) * 0.03, mix(a[2], b[2], q)]; }); g.M = null; g.paint(MEATY, M_.MEAT, 0.4); g.tube(pts, t => 0.03 + 0.035 * Math.abs(t - 0.5), 7);
    for (const i of r < 0.5 ? [6] : [4, 6, 8]) { const m = pts[i]; g.paint(MEATY, M_.MEAT, 0.2); g.tube([m, [m[0], m[1] - 0.12, m[2]]], 0.014, 5); g.paint(P.glow, M_.CRYSTAL, 0.2); g.ball(m[0], m[1] - 0.2, m[2], r < 0.5 ? 0.12 : 0.07, 9, 1.35); }
  },
  // ---- floor
  groundCol: { bare: ['#7a5a86', M_.DIRT], street: ['#8c8496', M_.RUNE], garden: ['#8a3f62', M_.TURF], bank: '#4a3560', fluid: '#8dff2a', cliff: '#4a3558', kerb: '#d9b648', deck: '#8a8fa0' },
  scatter(g, c, r) {
    g.M = null; const x = c.x + (r(2) - 0.5) * 0.4, z = c.z + (r(3) - 0.5) * 0.4;
    if (r(1) < 0.09) this.crystals(g, x, 0, z, ['#ff5ad0', '#48e0ff', '#c8ff3a'][Math.floor(r(4) * 3)], i => r(5 + i), 0.9);
    else if (r(1) < 0.12) { g.place(x, 0, z, r(5) * 6); g.paint('#8b93a6', M_.PANEL); g.M && g.box(-0.2, 0.2, -0.05, 0.16, -0.08, 0.08, 0.3); g.paint('#ff7a2a', M_.NEON, 0.95); g.box(0.05, 0.11, 0.05, 0.1, 0.07, 0.09); g.M = null; }
  },
  plant(g, x, z, r, c) {
    g.M = null;
    if (r(1) < 0.36) { const h = 0.4 + r(2) * 0.5, a = r(3) * TAU; this.arm(g, [[x, -0.03, z], [x + Math.cos(a) * 0.08, h * 0.45, z + Math.sin(a) * 0.08], [x - Math.cos(a) * 0.05, h * 0.8, z - Math.sin(a) * 0.05], [x + Math.cos(a) * 0.12, h, z + Math.sin(a) * 0.12]], 0.075); }
    else if (r(1) < 0.6) { const h = 0.3 + r(2) * 0.45; g.paint('#d8a0b0', M_.MEAT); g.tube([[x, -0.02, z], [x + 0.03, h * 0.5, z], [x, h, z]], 0.026, 6); g.paint('#ffffff'); g.ball(x, h + 0.05, z, 0.08, 10); g.place(x, h + 0.05, z, r(4) * TAU); g.paint(['#c8ff3a', '#ff5ad0', '#48e0ff'][Math.floor(r(5) * 3)], M_.EYE, r(6)).frame(-0.075, -0.075, 0.075, 0.075); g.slab(ngon(0, 0, 0.062, 12), 0, 0.066, false); g.M = null; }
    else if (r(1) < 0.84) { const h = 0.3 + r(2) * 0.5, w = 0.15 + r(3) * 0.13; g.paint('#e8d8c0', M_.BONE); g.tube([[x, -0.02, z], [x, h, z]], t => 0.05 - 0.02 * t, 8); g.paint(r(4) < 0.5 ? '#e0a52c' : '#3f9a86', M_.SHELL, r(5)); g.lathe(x, h - 0.03, z, [[0.03, 0.02], [w, 0], [w * 0.95, w * 0.3], [w * 0.5, w * 0.7], [0.001, w * 0.82]], 14); g.paint('#c8ff3a', M_.NEON, 0.1); g.lathe(x, h - 0.035, z, [[w * 0.9, 0], [w * 0.35, 0.012]], 12); }
    else this.crystals(g, x, 0, z, '#48e0ff', i => r(5 + i), 0.75);
  },
  lamp(g, x, z) { g.M = null; g.paint('#6a5a3a', M_.PLANK); g.tube([[x, 0, z], [x, 0.42, z]], 0.022, 6); g.paint('#d9b648', M_.PANEL); g.cone(x, 0.36, z, 0.03, 0.12, 6, 0.075); g.paint('#8dff3a', M_.CRYSTAL, 0.1); g.lathe(x, 0.47, z, [[0.045, 0], [0.06, 0.07], [0.002, 0.2]], 6, { smooth: false }); },
  rail(g, len) { for (let t = 0; t < 4; t++) { const x = (t / 3 - 0.5) * len * 0.92; g.paint('#6d7488', M_.PANEL); g.box(x - 0.03, x + 0.03, 0, 0.3, -0.05, 0.01); g.paint('#8dff3a', M_.NEON, 0.1); g.box(x - 0.022, x + 0.022, 0.3, 0.34, -0.045, 0.005); } g.paint('#48e0ff', M_.NEON, 0.1); g.box(-len / 2, len / 2, 0.2, 0.22, -0.025, -0.015); },
  court(g, c, r) { // the idol: twenty sides, and it has rolled
    g.M = null; const { x, z } = c; g.paint('#6c6480', M_.STONE); g.cyl(x, 0, z, 0.4, 0.07, 6); g.cyl(x, 0.07, z, 0.3, 0.07, 6); g.paint('#ffcf3a', M_.PANEL); for (let i = 0; i < 9; i++) { const a = r(i + 3) * TAU, d = 0.12 + r(i + 13) * 0.2; g.ball(x + Math.cos(a) * d, 0.13, z + Math.sin(a) * d, 0.055 + r(i + 23) * 0.04, 8, 0.6); }
    const f = (1 + Math.sqrt(5)) / 2, V = []; for (const a of [-1, 1]) for (const b of [-f, f]) V.push([0, a, b], [a, b, 0], [b, 0, a]); const R = 0.27 / Math.hypot(1, f), C = [x, 0.72, z], d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2, W = V.map(v => [C[0] + v[0] * R, C[1] + v[1] * R, C[2] + v[2] * R]);
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) if (Math.abs(d2(V[i], V[j]) - 4) < 0.01) { g.paint('#ffe9a0', M_.PANEL); g.tube([W[i], W[j]], 0.011, 5); for (let k = j + 1; k < 12; k++) if (Math.abs(d2(V[i], V[k]) - 4) < 0.01 && Math.abs(d2(V[j], V[k]) - 4) < 0.01) { g.paint('#ff4ac0', M_.CRYSTAL, r(i + k)); g.patch([[W[i], W[j]], [W[k], W[k]]], C); } }
  },
  // a party: one wizard, one robot, one thing that was in the corridor
  folk(g) { g.paint('#5a3fb0'); g.lathe(0, 0, 0, [[0.085, 0], [0.06, 0.12], [0.04, 0.2], [0.001, 0.21]], 9); g.paint('#e0b090'); g.ball(0, 0.225, 0.005, 0.034, 8); g.paint('#f4f0ff'); g.cone(0, 0.13, 0.035, 0.012, 0.085, 6, 0.03); g.paint('#5a3fb0'); g.cyl(0, 0.245, 0, 0.075, 0.01, 12); g.tube([[0, 0.25, 0], [0, 0.34, 0], [0.03, 0.43, -0.02]], t => 0.042 * (1 - t) + 0.003, 8); g.paint('#8a5a34'); g.cyl(0.095, 0, 0.03, 0.009, 0.33, 5); g.paint('#8dff3a', M_.NEON, 0.1); g.ball(0.095, 0.36, 0.03, 0.028, 8); },
  folkB(g) { g.paint('#b4bccc', M_.PANEL); g.cube(0, 0.1, 0, 0.13, 0.14, 0.09); g.cube(0, 0.25, 0, 0.09, 0.07, 0.08); for (const s of [-1, 1]) { g.cube(s * 0.035, 0, 0, 0.035, 0.1, 0.05); g.cube(s * 0.085, 0.09, 0, 0.03, 0.13, 0.04); } g.paint('#ff3a4a', M_.NEON, 0.1); g.cube(0, 0.275, 0.042, 0.065, 0.02, 0.006); g.paint('#ffd23a'); g.cyl(0, 0.32, 0, 0.005, 0.07, 4); },
  folkC(g) { g.paint('#9bff3a', M_.TANK, 0.2).frame(-0.1, 0, 0.1, 0.2); g.cube(0, 0, 0, 0.2, 0.2, 0.2, 0.12); g.paint('#f3e6c8', M_.BONE); g.ball(0, 0.22, 0, 0.045, 8); },
  flyer(g) { g.paint('#ffffff'); g.ball(0, 0, 0, 0.085, 12); g.paint('#ff5ad0', M_.EYE, 0.3).frame(-0.08, -0.08, 0.08, 0.08); g.slab(ngon(0, 0, 0.066, 12), 0, 0.071, false); g.paint(MEATY, M_.MEAT); for (const s of [-1, 1]) for (const n of [-1, 1]) g.patch([[[s * 0.06, 0.02, -0.03], [s * 0.06, 0.02, 0.03]], [[s * 0.17, 0.12, -0.05], [s * 0.17, 0.1, 0.04]], [[s * 0.3, 0.04, -0.09], [s * 0.26, 0.04, 0]]], [0, n, 0]); g.tube([[0, -0.07, 0], [0.02, -0.16, -0.03], [-0.02, -0.25, -0.05]], t => 0.022 * (1 - t) + 0.003, 5); },
};
