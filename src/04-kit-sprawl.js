// ---------------------------------------------------------------- kit: Sprawl 2199
// Megacity in miniature. Panels, lit floors, signs nobody can read, wet streets.
const SPRAWL = {
  R: 0.1,
  colours: [
    { name: 'Navy', wall: '#33406a', roof: '#1d2440', trim: '#7f8fc0', glow: '#2fe6ff' },
    { name: 'Concrete', wall: '#9a9ea8', roof: '#4b4f5a', trim: '#d5d8de', glow: '#ff4fa0' },
    { name: 'Teal', wall: '#1f7078', roof: '#143c44', trim: '#74c5c4', glow: '#ffc83d' },
    { name: 'Claret', wall: '#7b2850', roof: '#371529', trim: '#d47aa4', glow: '#ff3d7f' },
    { name: 'Porcelain', wall: '#dfe5ea', roof: '#6b7787', trim: '#ffffff', glow: '#37f0c4' },
    { name: 'Taxi', wall: '#cf9c2e', roof: '#4a3a1a', trim: '#ffdf85', glow: '#ff7a2a' },
    { name: 'Violet', wall: '#573c96', roof: '#271b49', trim: '#a68ae6', glow: '#d45bff' },
    { name: 'Blackout', wall: '#2a2b38', roof: '#15161f', trim: '#5e6178', glow: '#8dff4a' },
  ],
  wall(g, k) {
    const { c, o, i, L, P, r } = k, len = onWall(g, c, o, i, L), w = len / 2, style = k.cr(3);
    g.paint(shade(P.wall, 0.94 + 0.12 * k.cr(1)), style < 0.5 && L > 0 && !k.plain ? M_.TOWER : M_.PANEL, k.cr(2)); wallSkin(g, c, o, i, L);
    g.paint(shade(P.wall, 0.62), M_.PANEL); g.box(-w, w, 0, 0.05, 0, 0.03); g.box(-w, w, H - 0.05, H, 0, 0.045);
    if (o.convex[i]) { g.paint(shade(P.wall, 0.7), M_.PANEL); g.box(-w, -w + 0.05, 0, H, 0, 0.04); } if (o.convex[(i + 1) % 4]) { g.paint(shade(P.wall, 0.7), M_.PANEL); g.box(w - 0.05, w, 0, H, 0, 0.04); }
    if (k.cr(4) < 0.3 && L % 2 === 0) { g.paint(P.glow, M_.NEON, 0.6); g.box(-w, w, H - 0.03, H - 0.01, 0.045, 0.055); }
    if (k.plain) return offWall(g);
    const q = r(1), street = k.low && (k.gnd === STREET || k.gnd === BRIDGE);
    if (street) { // shop front
      const two = shade(r(4) < 0.5 ? P.glow : '#ffd9a0', 1);
      g.paint('#12131b'); g.box(-0.34, 0.34, 0.03, 0.5, 0, 0.03); g.paint(two, M_.ROOM, 1).frame(-0.31, 0.05, 0.31, 0.47); g.slab(rect(0, 0.06, 0.62, 0.4), 0, 0.035, false);
      g.paint('#12131b'); g.box(-0.1, -0.085, 0.05, 0.48, 0.03, 0.045); g.box(0.1, 0.115, 0.05, 0.48, 0.03, 0.045);
      g.paint(P.glow, M_.SIGN, r(5)).frame(-0.3, 0.53, 0.3, 0.68); g.slab(rect(0, 0.53, 0.6, 0.15), 0.02, 0.1);
      if (r(6) < 0.6) { g.paint(r(7) < 0.5 ? '#c8283c' : '#1c8b8f', M_.STRIPE); g.box(-0.36, 0.36, 0.47, 0.51, 0.02, 0.24, 0, 0); }
    } else if (style >= 0.5 || k.low) {
      if (q < 0.4) { g.paint('#12131b'); g.box(-0.32, 0.32, 0.23, 0.61, 0, 0.025); for (let t = -1; t <= 1; t++) { g.paint(t * 1 === Math.floor(r(6) * 3) - 1 ? P.glow : '#ffd9a0', M_.ROOM, r(7 + t)).frame(t * 0.2 - 0.09, 0.26, t * 0.2 + 0.09, 0.58); g.slab(rect(t * 0.2, 0.26, 0.18, 0.32), 0, 0.03, false); } }
      else if (q < 0.62) { g.paint('#12131b'); g.box(-0.2, 0.2, 0.2, 0.64, 0, 0.025); g.paint('#ffe2b8', M_.ROOM, r(7)).frame(-0.18, 0.22, 0.18, 0.62); g.slab(rect(0, 0.22, 0.36, 0.4), 0, 0.03, false); if (L > 0) { g.paint(shade(P.wall, 0.55), M_.PANEL); g.box(-0.27, 0.27, 0.12, 0.17, 0, 0.2); g.paint(P.trim); for (let t = 0; t < 6; t++) g.box(-0.26 + t * 0.102, -0.25 + t * 0.102, 0.17, 0.3, 0.185, 0.197); g.box(-0.27, 0.27, 0.3, 0.315, 0.18, 0.2); if (r(9) < 0.5) { g.paint('#4bb36a'); g.ball(0.18, 0.23, 0.13, 0.06, 5); } } }
      else if (q < 0.8) { for (let t = 0; t < 2; t++) { g.paint('#ffd9a0', M_.ROOM, r(7 + t)).frame(-0.3, 0.2 + t * 0.24, 0.3, 0.36 + t * 0.24); g.slab(rect(0, 0.2 + t * 0.24, 0.62, 0.14), 0, 0.012, false); } }
      else { g.paint(shade(P.wall, 1.15), M_.PANEL); g.box(-0.24, 0.02, 0.3, 0.52, 0, 0.13); g.paint('#1a1b24'); g.slab(ngon(-0.11, 0.41, 0.08, 10), 0.13, 0.135, false); g.paint('#7a4a38'); g.box(0.12, 0.16, 0, H, 0.01, 0.05); g.box(0.2, 0.23, 0, H, 0.01, 0.04); }
    }
    if (L > 0 && !k.top && r(11) < 0.17) { // blade sign, hung off the wall
      const s = r(12) < 0.5 ? -1 : 1, x = s * (w - 0.12); g.paint('#14151e'); g.box(x - 0.02, x + 0.02, 0.05, H + 0.1, 0.02, 0.26);
      g.paint(r(13) < 0.5 ? P.glow : SPRAWL.colours[Math.floor(r(14) * 8)].glow, M_.SIGN, r(15));
      for (const f of [-1, 1]) { const X = x + f * 0.024; g.loc = null; const U = [[[X, 0.08, 0.05], [X, 0.08, 0.24]], [[X, H + 0.07, 0.05], [X, H + 0.07, 0.24]]]; const old = g.edge; g.blade = [0.05, 0.24, 0.08, H + 0.07]; g.patchUV(U, [x, 0.4, 0.15], [[[0, 0], [1, 0]], [[0, 1], [1, 1]]]); g.edge = old; }
    }
    if (k.blank >= 3 && k.blankL === 1 && k.cr(20 + i) < 0.24) { // billboard over three storeys
      g.paint('#0d0e15'); g.box(-w * 0.86, w * 0.86, 0.1, H * 2.2, 0.06, 0.12); g.paint(P.glow, M_.HOLO, r(17)).frame(-w * 0.8, 0.14, w * 0.8, H * 2.15); g.slab(rect(0, 0.14, w * 1.6, H * 2.15 - 0.14), 0.1, 0.125, false);
    }
    offWall(g);
  },
  roof(g, k) {
    const { c, o, L, P } = k, y = (L + 1) * H, solo = o.open.every(Boolean), D = depthOf(c.id, L), q = k.cr(6);
    g.paint(P.roof, k.cr(11) < .5 ? M_.SHEET : M_.PANEL, k.cr(2)); roofSheet(g, c, o, L, d => d < 0.001 ? 0.1 : d < 0.21 ? 0.1 : 0.0, { over: 0.045, drop: 0.03, rings: 5 });
    for (let i = 0; i < 4; i++) if (o.open[i]) { const len = onWall(g, c, o, i, L); g.paint(P.glow, M_.NEON, 0.6); if (k.cr(4) < 0.55) g.patch([o.xs(i).map(x => [(x - 0.5) * len, H + 0.015, 0.05]), o.xs(i).map(x => [(x - 0.5) * len, H + 0.05, 0.05])], [0, H, -0.4]); offWall(g); }
    if (k.chief) { // landing pad
      g.paint('#20222e', M_.PANEL); g.cyl(c.x, y, c.z, c.r * 1.02, 0.07, 16); g.paint('#ffd23d', M_.NEON, 0.6); g.ring(c.x, y + 0.065, c.z, c.r * 0.78, c.r * 0.86, 0.015, 20); g.paint('#f2f4f8'); g.cube(c.x, y + 0.07, c.z, 0.3, 0.01, 0.05); g.cube(c.x - 0.13, y + 0.07, c.z, 0.05, 0.01, 0.3); g.cube(c.x + 0.13, y + 0.07, c.z, 0.05, 0.01, 0.3); k.odd('plateau');
      if (k.cr(8) < 0.6) { g.place(c.x, y + 0.2, c.z, k.cr(9) * 6, 1.5); this.flyer(g); g.M = null; }
      return;
    }
    if (solo && L >= 5) { k.odd('tower'); return this.beacon(g, c.x, y, c.z, P, c.r); }
    g.place(c.x, y, c.z, k.cr(7) * TAU);
    if (q < 0.22) { g.paint('#6b4630', M_.STRIPE); g.cyl(0, 0.18, 0, 0.17, 0.3, 10); g.paint('#3a2a22'); g.cone(0, 0.48, 0, 0.2, 0.12, 10); for (const [u, v] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) g.cube(u * 0.11, 0, v * 0.11, 0.025, 0.2, 0.025); }
    else if (q < 0.45) { g.paint('#8d93a0', M_.PANEL); g.cube(-0.1, 0, 0, 0.24, 0.17, 0.2); g.cube(0.15, 0, 0.08, 0.16, 0.12, 0.16); g.paint('#1a1b24'); g.cyl(-0.1, 0.17, 0, 0.08, 0.02, 9); }
    else if (q < 0.65) { g.paint('#20222e'); g.cyl(0, 0, 0, 0.018, 0.85, 5, 0.008); for (let t = 0; t < 3; t++) g.cube(0, 0.35 + t * 0.15, 0, 0.26 - t * 0.06, 0.014, 0.014); g.paint('#ff3040', M_.NEON, 0.95); g.ball(0, 0.87, 0, 0.025, 6); }
    else if (q < 0.82) { g.paint('#e8edf2'); g.lathe(0, 0.26, 0, [[0.001, 0], [0.12, 0.03], [0.19, 0.11]], 10); g.paint('#5a6070'); g.cyl(0, 0, 0, 0.03, 0.27, 6); g.paint(P.glow, M_.NEON, 0.95); g.ball(0, 0.4, 0, 0.022, 5); }
    else { g.paint('#2f7d4d', M_.TURF); g.cube(0, 0, 0, 0.44, 0.06, 0.34); g.paint('#49b86c'); g.ball(-0.1, 0.14, 0.03, 0.09, 6); g.ball(0.09, 0.12, -0.05, 0.07, 6); }
    g.M = null;
  },
  beacon(g, x, y, z, P, r) {
    g.M = null; g.paint(P.wall, M_.TOWER, 0.3); g.lathe(x, y, z, [[r * 0.75, 0], [r * 0.7, 0.4], [r * 0.45, 0.42], [r * 0.4, 0.85], [0.05, 0.95]], 8, { smooth: false }); g.paint('#20222e'); g.cyl(x, y + 0.9, z, 0.03, 1.1, 6, 0.008);
    g.paint(P.glow, M_.HOLO, 0.5); for (let t = 0; t < 3; t++) g.lathe(x, y + 1.05 + t * 0.26, z, [[0.4 - t * 0.1, 0], [0.4 - t * 0.1, 0.07]], 20); g.paint('#ff3040', M_.NEON, 0.95); g.ball(x, y + 2, z, 0.04, 6);
  },
  under(g, k) {
    const { c, o, L, P } = k; g.paint(shade(P.roof, 0.8), M_.PANEL, k.cr(2)); roofSheet(g, c, o, L, d => d < 0.21 ? 0 : 0.09, { sign: -1, y: L * H, over: 0, drop: 0 });
    g.M = null; g.paint(P.glow, M_.NEON, 0.6); g.ring(c.x, L * H - 0.13, c.z, 0.15, 0.2, 0.05, 14);
    if (k.drop) { const y0 = (L - k.drop) * H; let n = 0; for (let j = 0; j < 4 && n < 2; j++) if (o.convex[j]) { const q = c.p[j], x = mix(q[0], c.x, 0.2), z = mix(q[1], c.z, 0.2); g.paint('#5d6474', M_.PANEL); g.cube(x, y0, z, 0.08, k.drop * H, 0.08); g.paint('#ffb52e', M_.STRIPE); g.cube(x, y0, z, 0.1, 0.22, 0.1); n++; } }
  },
  corbel(g, len, P) { g.paint('#5d6474', M_.PANEL); for (const s of [-1, 1]) g.box(s * len * 0.3 - 0.03, s * len * 0.3 + 0.03, -0.3, 0, 0, 0.3, 0, 0); g.paint(P.glow, M_.NEON, 0.6); g.box(-len * 0.4, len * 0.4, -0.04, -0.02, 0, 0.04); },
  string(g, a, b, r, P) {
    const n = 11, pts = Array.from({ length: n }, (_, t) => [mix(a[0], b[0], t / (n - 1)), a[1] - Math.sin(t / (n - 1) * Math.PI) * 0.17, mix(a[2], b[2], t / (n - 1))]);
    g.M = null; g.paint('#14151e'); g.tube(pts, 0.009, 3); if (r < 0.6) g.tube(pts.map((p, t) => [p[0], p[1] + 0.09 - Math.sin(t / 10 * Math.PI) * 0.08, p[2]]), 0.007, 3);
    const cs = ['#ff4f5e', '#ffc83d', '#2fe6ff', '#ff4fa0']; for (let t = 2; t < 9; t += 2) { g.paint(r < 0.6 ? cs[(t / 2) % 4] : '#ff4030', M_.NEON, 0.6); g.ball(pts[t][0], pts[t][1] - 0.075, pts[t][2], 0.05, 7, 0.85); }
  },
  groundCol: { bare: ['#59617a', M_.DIRT], street: ['#262a38', M_.PAVE], garden: ['#2a6b4a', M_.TURF], bank: '#3b4156', fluid: '#0f5f78', cliff: '#2c3042', kerb: '#8f97ad', deck: '#3a4054' },
  scatter(g, c, r) {
    g.M = null; const q = r(1); if (q < 0.1) { g.place(c.x + (r(2) - 0.5) * 0.3, 0, c.z, r(3) * 6); g.paint(['#c25b2a', '#2a7f8c', '#8c2a4e'][Math.floor(r(4) * 3)], M_.PANEL); g.cube(0, 0, 0, 0.44, 0.2, 0.2); if (r(5) < 0.5) g.cube(0.05, 0.2, 0.02, 0.44, 0.2, 0.2); g.M = null; }
    else if (q < 0.17) { g.paint('#6d7488', M_.PANEL); g.cyl(c.x, 0, c.z, 0.1, 0.16, 8); g.paint('#2fe6ff', M_.NEON, 0.95); g.cyl(c.x, 0.16, c.z, 0.05, 0.02, 8); }
  },
  plant(g, x, z, r) {
    g.M = null; if (r(1) < 0.5) { const h = 0.4 + r(2) * 0.4; g.paint('#2a2d3a'); g.cyl(x, 0, z, 0.02, h, 5); const col = r(3) < 0.5 ? '#ff6fc0' : '#45f0b0'; g.paint(col, M_.HOLO, r(4)); g.lathe(x, h - 0.1, z, [[0.001, 0], [0.2, 0.09], [0.17, 0.2], [0.001, 0.38]], 7, { smooth: false }); }
    else if (r(1) < 0.85) { const h = 0.35 + r(2) * 0.35; g.paint('#5b4334'); g.cyl(x, 0, z, 0.03, h, 5); g.paint(r(3) < 0.35 ? '#ff9cc4' : '#3fae68'); g.ball(x, h + 0.08, z, 0.17, 7, 0.85); g.ball(x + 0.1, h, z + 0.05, 0.11, 6); }
    else { g.paint('#c9d4de'); g.cyl(x, 0, z, 0.13, 0.05, 10); g.paint('#7ff2ff', M_.HOLO, 0.4); g.ball(x, 0.05, z, 0.12, 8); }
  },
  lamp(g, x, z, r) { g.M = null; g.paint('#1b1d29'); g.cube(x, 0, z, 0.03, 0.58, 0.03); g.paint(r(1) < 0.5 ? '#2fe6ff' : '#ff4fa0', M_.NEON, 0.6); g.cube(x, 0.2, z, 0.036, 0.36, 0.036); },
  rail(g, len) { g.paint('#6d7488', M_.PANEL); g.box(-len / 2, len / 2, 0.06, 0.2, -0.05, -0.02); g.paint('#2fe6ff', M_.NEON, 0.6); g.box(-len / 2, len / 2, 0.2, 0.22, -0.05, -0.02); },
  court(g, c) {
    g.M = null; g.paint('#20222e', M_.PANEL); g.cyl(c.x, 0, c.z, 0.27, 0.12, 12, 0.23); g.paint('#2fe6ff', M_.NEON, 0.6); g.ring(c.x, 0.12, c.z, 0.16, 0.2, 0.02, 16);
    g.paint('#5ff4ff', M_.HOLO, 0.7); g.lathe(c.x, 0.2, c.z, [[0.02, 0], [0.05, 0.25], [0.03, 0.5], [0.001, 0.62]], 6); g.ball(c.x, 0.95, c.z, 0.26, 9, 0.7); g.ball(c.x + 0.22, 0.78, c.z, 0.15, 7, 0.7); g.ball(c.x - 0.2, 0.74, c.z + 0.08, 0.13, 7, 0.7);
  },
  folk(g) { g.paint('#20222e'); g.lathe(0, 0, 0, [[0.05, 0], [0.055, 0.12], [0.03, 0.2]], 6); g.paint('#d9a98a'); g.ball(0, 0.225, 0, 0.03, 6); g.paint('#aeb6c6'); g.cyl(0.03, 0.12, 0, 0.005, 0.2, 4); g.paint('#ff4fa0', M_.ROOM, 1).frame(-9, -9, 9, 9); g.cone(0.03, 0.3, 0, 0.13, 0.06, 8); },
  flyer(g) { const b = g.edge; g.paint('#d9dee8', M_.PANEL); g.box(-0.055, 0.055, 0, 0.045, -0.14, 0.14); g.paint('#1b1d29'); g.box(-0.045, 0.045, 0.045, 0.085, -0.08, 0.06, 0.3, 0.3); g.paint('#fff2c8', M_.NEON, 0.6); g.box(-0.05, 0.05, 0.01, 0.03, 0.14, 0.15); g.paint('#ff2a3c', M_.NEON, 0.6); g.box(-0.05, 0.05, 0.015, 0.035, -0.15, -0.14); g.paint('#2fe6ff', M_.NEON, 0.6); g.box(-0.04, 0.04, -0.012, 0, -0.1, 0.1); g.edge = b; },
};
/** Like patch, but with the texture position of every point given. */
Geo.prototype.patchUV = function (rows, ref, uv) {
  const from = this.f.length; this.patch(rows, ref); const M = this.M, flat = rows.flat().map(q => M(q[0], q[1], q[2])), uvs = uv.flat();
  for (let k = from, v = (this.p.length / 3) - (this.f.length - from) / 4; k < this.f.length; k += 4, v++) { let b = 0, bd = 1e9; flat.forEach((q, j) => { const d = Math.abs(q[0] - this.p[v * 3]) + Math.abs(q[1] - this.p[v * 3 + 1]) + Math.abs(q[2] - this.p[v * 3 + 2]); if (d < bd) { bd = d; b = j; } }); this.f[k] = uvs[b][0]; this.f[k + 1] = uvs[b][1]; }
};
