// ---------------------------------------------------------------- kit: The Wrong Side
// A dimension that was told about houses once. Doors at every height, stairs
// for roofs, windows that look back.
const WRONG = {
  R: 0.12,
  colours: [
    { name: 'Rose', wall: '#f2a3b6', roof: '#c23a5e', trim: '#fff1ea', glow: '#ffe08a' },
    { name: 'Butter', wall: '#f6d678', roof: '#2f7f8c', trim: '#fffbe6', glow: '#ff9a5a' },
    { name: 'Sky', wall: '#86c0e4', roof: '#e0613f', trim: '#f4fbff', glow: '#fff0a0' },
    { name: 'Cream', wall: '#f5ead0', roof: '#3a3358', trim: '#ffffff', glow: '#ffc46a' },
    { name: 'Mint', wall: '#9fdcc2', roof: '#d9477a', trim: '#f4fff8', glow: '#ffe08a' },
    { name: 'Tomato', wall: '#e4583f', roof: '#f0cf78', trim: '#fff0dc', glow: '#a8f0ff' },
    { name: 'Midnight', wall: '#352f5c', roof: '#f2e4c4', trim: '#d9ccff', glow: '#ffd46a' },
    { name: 'Lavender', wall: '#bba8e6', roof: '#2f5f58', trim: '#fbf6ff', glow: '#ffb0d0' },
  ],
  door(g, P, x, y, s, col, a = 0) {
    const d = spin([...rect(x, y, 0.24 * s, 0.34 * s).slice(0, 2), ...ngon(x, y + 0.34 * s, 0.12 * s, 12).slice(0, 7)], a);
    g.paint(P.trim); g.hoop(d, grow(d, 0.04 * s), 0, 0.05); g.paint(col, M_.PLANK); g.slab(d, 0, 0.025, false);
    g.paint('#ffd46a'); const kx = x + 0.07 * s * Math.cos(a), ky = y + 0.2 * s; g.slab(ngon(kx, ky, 0.018 * s, 6), 0.025, 0.05);
  },
  wall(g, k) {
    const { c, o, i, L, P, r } = k, len = onWall(g, c, o, i, L), w = len / 2, m = [M_.PAPER, M_.PLANK, M_.STRIPE, M_.PAPER][Math.floor(k.cr(3) * 4)];
    g.paint(shade(P.wall, 0.96 + 0.08 * k.cr(1)), m, k.cr(2)); wallSkin(g, c, o, i, L);
    g.paint(P.trim); g.box(-w, w, 0, 0.045, 0, 0.035); if (o.convex[i]) g.box(-w, -w + 0.05, 0, H, 0, 0.03); if (o.convex[(i + 1) % 4]) g.box(w - 0.05, w, 0, H, 0, 0.03);
    if (k.plain) return offWall(g);
    const q = r(1), dc = [P.roof, '#2f7f8c', '#e0613f', '#3a3358', '#d9477a'][Math.floor(r(2) * 5)], turn = Math.floor(r(3) * 4) * Math.PI / 2;
    if (k.low && (k.gnd === STREET || k.gnd === BRIDGE)) { this.door(g, P, 0, 0.045, 1.05, dc); g.paint(P.trim); g.box(-0.2, 0.2, 0, 0.04, 0, 0.16); }
    else if (q < 0.2) { this.door(g, P, 0, 0.2, 0.95, dc); g.paint(P.trim); g.box(-0.16, 0.16, 0.15, 0.2, 0, 0.16); if (r(4) < 0.5) { g.box(-0.16, 0.16, 0.07, 0.11, 0, 0.09); } }
    else if (q < 0.28) this.door(g, P, 0, 0.2, 0.85, dc, turn);
    else if (q < 0.46) { const s = rect(0, 0.22, 0.32, 0.36), a = r(5) < 0.3 ? 0.35 : 0; g.paint(P.trim); g.hoop(spin(s, a), spin(grow(s, 0.05), a), 0, 0.055); g.paint(P.glow, M_.ELSE, r(6)).frame(-0.16, 0.22, 0.16, 0.58); g.slab(spin(s, a), 0, 0.012, false); g.paint(P.trim); g.slab(spin(rect(0, 0.39, 0.32, 0.022), a), 0, 0.035); g.slab(spin(rect(0, 0.39, 0.36, 0.022), a + Math.PI / 2), 0, 0.035); }
    else if (q < 0.6) { const e = ngon(0, 0.42, 0.2, 16, 0.13); g.paint(P.trim); g.hoop(e, ngon(0, 0.42, 0.255, 16, 0.185), 0, 0.06); g.paint(P.glow, M_.EYE, r(6)).frame(-0.2, 0.29, 0.2, 0.55); g.slab(e, 0, 0.02, false); g.paint(P.roof); for (let t = -2; t <= 2; t++) g.box(t * 0.075 - 0.01, t * 0.075 + 0.01, 0.6 - Math.abs(t) * 0.022, 0.66 - Math.abs(t) * 0.03, 0.02, 0.09); }
    else if (q < 0.76) { // stairs up the outside, to nowhere in particular
      const d = r(7) < 0.5 ? -1 : 1; g.paint(P.trim); for (let t = 0; t < 7; t++) { const x = d * (t / 6 - 0.5) * len * 0.84; g.box(x - 0.055, x + 0.055, t * H / 7, t * H / 7 + 0.05, 0, 0.17); } g.paint(P.roof, M_.PLAIN); const a = d * -len * 0.42, b = -a; g.tube([[a, 0.24, 0.15], [b, H + 0.12, 0.15]], 0.012, 4);
    } else if (q < 0.88) { const f = rect(0, 0.18, 0.42, 0.46); g.paint('#d9a441'); g.hoop(f, grow(f, 0.055), 0, 0.06); g.paint(P.roof, M_.VOID, r(6)); g.slab(f, 0, 0.012, false); }
    else { const k0 = [[-0.05, 0.2], [0.05, 0.2], [0.03, 0.38], ...ngon(0, 0.46, 0.09, 12).slice(0, 7).map(p => p), [-0.03, 0.38]]; g.paint(P.trim); g.slab(ngon(0, 0.4, 0.23, 18), 0, 0.03); g.paint('#241d3a', M_.VOID, 0.3); g.slab(k0, 0, 0.04, false); }
    offWall(g);
  },
  roof(g, k) {
    const { c, o, L, P } = k, y = (L + 1) * H, solo = o.open.every(Boolean), D = depthOf(c.id, L), q = k.cr(6), n = 5;
    if (solo && q < 0.55) { // striped cone with a curl
      const h = 1 + 0.5 * k.cr(5) + (L >= 5 ? 0.3 : 0), a = k.cr(7) * TAU, R = c.r * 1.25, rows = [];
      for (let t = 0; t <= 9; t++) { const u = t / 9, rr = R * (1 - u) ** 0.85 + 0.012, off = 0.45 * u ** 3, yy = h * (u - 0.35 * Math.max(0, u - 0.75) * 3); rows.push(Array.from({ length: 12 }, (_, j) => [c.x + Math.cos(j / 12 * TAU) * rr + Math.cos(a) * off, y + yy, c.z + Math.sin(j / 12 * TAU) * rr + Math.sin(a) * off])); }
      g.M = null; g.paint(P.trim); g.cyl(c.x, y - 0.04, c.z, R * 1.03, 0.05, 14); for (let t = 0; t < 9; t++) { g.paint(t % 2 ? P.trim : P.roof); g.patch([rows[t], rows[t + 1]], [c.x + Math.cos(a) * 0.3 * (t / 9) ** 3, y + h * t / 9, c.z + Math.sin(a) * 0.3 * (t / 9) ** 3], { wrap: true, smooth: true }); }
      const e = rows[9][0]; g.paint(P.glow, M_.NEON, 0.6); g.ball(c.x + Math.cos(a) * 0.45, e[1] - 0.04, c.z + Math.sin(a) * 0.45, 0.06, 7);
      if (L >= 5) { k.odd('tower'); this.moon(g, c.x, y + h + 0.9, c.z, P); } return;
    }
    // stepped roofs: staircases on every side that all arrive at the same place
    const h = solo ? 0.8 : 0.6; stairSheet(g, c, o, L, h, n, { tread: [P.roof, k.cr(12) < .5 ? M_.CUBES : M_.CHECK, k.cr(2)], riser: [P.trim] });
    if (k.chief) { g.M = null; g.paint(P.trim); g.ring(c.x, y + h, c.z, c.r * 0.72, c.r * 0.86, 0.1, 20); g.paint('#241d3a', M_.VOID, 0.8); g.cyl(c.x, y + h - 0.02, c.z, c.r * 0.74, 0.07, 18); g.place(c.x, y + h + 0.1, c.z, k.cr(8) * 6); g.paint(P.trim); g.lathe(0, 0, 0, [[0.05, 0], [0.11, 0.05], [0.13, 0.12], [0.1, 0.12], [0.03, 0.04]], 10, { sx: 1.8 }); g.paint(P.roof); g.cyl(0, 0.05, 0, 0.01, 0.36, 4); g.patch([[[0, 0.14, 0.012], [0.2, 0.14, 0.012]], [[0, 0.4, 0.012], [0.01, 0.4, 0.012]]], [0, 0.2, -1]); g.patch([[[0, 0.14, 0], [0.2, 0.14, 0]], [[0, 0.4, 0], [0.01, 0.4, 0]]], [0, 0.2, 1]); g.M = null; k.odd('plateau'); return; }
    if (solo && L >= 5) { k.odd('tower'); this.moon(g, c.x, y + h + 0.95, c.z, P); return; }
    g.place(c.x, y + h, c.z, k.cr(7) * TAU);
    if (q < 0.25) { g.paint(P.trim); g.box(-0.13, 0.13, 0, 0.4, -0.04, 0.04); g.paint(P.wall); g.slab([...rect(0, 0.02, 0.18, 0.24).slice(0, 2), ...ngon(0, 0.26, 0.09, 12).slice(0, 7)], 0, 0.045, false); g.paint('#241d3a', M_.VOID, 0.2); g.patch([[[-0.09, 0.02, -0.045], [0.09, 0.02, -0.045]], [[-0.09, 0.34, -0.045], [0.09, 0.34, -0.045]]], [0, 0.2, 1]); }
    else if (q < 0.45) { g.paint(['#e0613f', '#f0cf78', '#2f7f8c'][Math.floor(k.cr(9) * 3)]); g.ball(0, 0.42, 0, 0.17, 12); g.paint(P.trim); g.lathe(0, 0.42, 0, [[0.23, 0], [0.27, 0.012], [0.23, 0.02]], 18); }
    else if (q < 0.6) { g.paint(P.trim); g.ball(0, 0.16, 0, 0.16, 12); g.paint(P.glow, M_.EYE, 0.4).frame(-0.115, 0.05, 0.115, 0.28); g.slab(ngon(0, 0.165, 0.115, 14), 0.1, 0.125, false); }
    else if (q < 0.72) { g.paint(P.wall); g.cube(0, 0.25, 0, 0.18, 0.18, 0.18); g.cube(0.14, 0.48, 0.05, 0.12, 0.12, 0.12); g.cube(-0.08, 0.66, -0.04, 0.08, 0.08, 0.08); }
    g.M = null;
  },
  under(g, k) { const { c, o, L, P } = k; stairSheet(g, c, o, L, 0.55, 5, { sign: -1, y: L * H, over: 0, tread: [P.roof, k.cr(12) < .5 ? M_.CUBES : M_.CHECK, k.cr(2)], riser: [P.trim] }); g.M = null; if (o.open.every(Boolean) || k.cr(9) < 0.3) { g.paint(P.trim); g.cube(c.x, L * H - 0.78, c.z, 0.2, 0.24, 0.2); g.paint(P.roof); g.lathe(c.x, L * H - 1.0, c.z, [[0.001, 0], [0.17, 0.22]], 4, { smooth: false }); } },
  corbel(g, len, P) { g.paint(P.trim); for (let s = 0; s < 4; s++) g.box(-len * 0.3, len * 0.3, -0.12 - s * 0.1, -0.05 - s * 0.1, 0, 0.34 - s * 0.08); },
  string(g, a, b, r, P) {
    const n = 9, pts = Array.from({ length: n }, (_, t) => [mix(a[0], b[0], t / (n - 1)), a[1] - Math.sin(t / (n - 1) * Math.PI) * 0.12, mix(a[2], b[2], t / (n - 1))]); g.M = null; g.paint('#4a4266'); g.tube(pts, 0.009, 3);
    const cs = ['#e0613f', '#f0cf78', '#2f7f8c', '#d9477a']; for (let t = 1; t < 8; t++) { const p = pts[t], q = rand(t, r * 77); g.paint(cs[(t + Math.floor(r * 9)) % 4]); if (q < 0.4) g.cube(p[0], p[1] - 0.17, p[2], 0.08, 0.16, 0.08, 0.3); else if (q < 0.7) { g.paint('#ffffff'); g.ball(p[0], p[1] - 0.08, p[2], 0.05, 7); g.paint('#241d3a'); g.ball(p[0], p[1] - 0.09, p[2] + 0.035, 0.025, 5); g.ball(p[0], p[1] - 0.09, p[2] - 0.035, 0.025, 5); } else g.cone(p[0], p[1] - 0.17, p[2], 0.002, 0.16, 4, 0.06); }
  },
  moon(g, x, y, z, P) {
    g.place(x, y, z, 0.6); g.paint('#ffe6a0', M_.NEON, 0.6); const o = [], R = 0.42; for (let t = 0; t <= 12; t++) { const a = -2.2 + t / 12 * 4.4; o.push([[Math.cos(a + Math.PI) * R, Math.sin(a + Math.PI) * R], [Math.cos(a + Math.PI) * R * 0.86 + 0.16 * Math.cos(a * 0.71) ** 2, Math.sin(a + Math.PI) * R * 0.94]]); }
    for (const s of [-1, 1]) g.patch([o.map(q => [...q[0], 0]), o.map(q => [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2, 0.08 * s]), o.map(q => [...q[1], 0])], [0, 0, -s], { smooth: true }); g.M = null;
    g.paint(P.trim); for (const s of [-0.06, 0.06]) g.cube(x + s, y - 1.1, z, 0.015, 0.95, 0.015); for (let t = 0; t < 8; t++) g.cube(x, y - 1.05 + t * 0.115, z, 0.12, 0.014, 0.014);
  },
  groundCol: { bare: ['#d9b9a6', M_.DIRT], street: ['#cbb6b6', M_.CUBES], garden: ['#7fc9a0', M_.TURF], bank: '#b9a0d0', fluid: '#5a48a8', cliff: '#d9879c', kerb: '#d9879c', deck: '#f2a3b6' },
  scatter(g, c, r) {
    g.M = null; const q = r(1); if (q < 0.07) { g.paint(['#e0613f', '#2f7f8c', '#f0cf78'][Math.floor(r(2) * 3)]); g.ball(c.x, 0.12, c.z, 0.13, 10); } else if (q < 0.12) { g.paint('#d9477a'); g.cube(c.x, 0, c.z, 0.2, 0.2, 0.2); } else if (q < 0.16) { g.place(c.x, 0, c.z, r(3) * 6); g.paint('#ffffff'); g.box(-0.12, 0.12, 0, 0.42, -0.03, 0.03); g.paint('#2f7f8c'); g.box(-0.09, 0.09, 0, 0.38, -0.036, 0.036); g.M = null; }
  },
  plant(g, x, z, r) {
    g.M = null; const q = r(1), cs = ['#e0613f', '#f0cf78', '#d9477a', '#2f7f8c', '#bba8e6'], a = cs[Math.floor(r(2) * 5)];
    if (q < 0.4) { const h = 0.4 + r(3) * 0.5; for (let t = 0; t < 5; t++) { g.paint(t % 2 ? '#ffffff' : '#e0613f'); g.cyl(x, h * t / 5, z, 0.025, h / 5, 6); } g.paint(a, M_.STRIPE); g.ball(x, h + 0.13, z, 0.19, 12); }
    else if (q < 0.62) { const h = 0.4 + r(3) * 0.4; g.paint('#4a4266'); g.cyl(x, 0, z, 0.02, h, 5); g.paint(a); for (let t = 0; t < 3; t++) g.cube(x, h - 0.12 + t * 0.13, z, 0.3 - t * 0.09, 0.12, 0.3 - t * 0.09); }
    else if (q < 0.82) { g.paint('#5aa886'); g.cyl(x, 0, z, 0.016, 0.3, 5); g.paint('#ffffff'); g.ball(x, 0.36, z, 0.085, 9); g.paint('#241d3a'); const t = r(5) * 6; g.ball(x + Math.cos(t) * 0.055, 0.37, z + Math.sin(t) * 0.055, 0.042, 7); }
    else { g.paint('#5aa886'); g.ball(x, 0.09, z, 0.14, 8); g.ball(x + 0.12, 0.06, z + 0.05, 0.09, 7); }
  },
  lamp(g, x, z, r) { g.M = null; g.paint('#3a3358'); g.cyl(x, 0, z, 0.02, 0.42, 5); g.cyl(x, 0, z, 0.06, 0.03, 8); g.paint('#fff1c4', M_.ELSE, 1).frame(-99, -99, 99, 99); g.lathe(x, 0.4, z, [[0.12, 0], [0.06, 0.14], [0.001, 0.14]], 9, { smooth: false }); },
  rail(g, len) { for (let t = 0; t < 5; t++) { const x = (t / 4 - 0.5) * len * 0.9; g.paint(t % 2 ? '#3a3358' : '#ffffff'); g.lathe(x, 0.05, -0.04, [[0.035, 0], [0.02, 0.05], [0.02, 0.15], [0.04, 0.17], [0.001, 0.22]], 6); } },
  court(g, c) { // a stair that goes up to a door
    g.M = null; g.paint('#ffffff'); g.cyl(c.x, 0, c.z, 0.04, 1.5, 8); for (let t = 0; t < 15; t++) { const a = t * 0.5; g.paint(t % 2 ? '#3a3358' : '#ffffff'); g.place(c.x, t * 0.085 + 0.03, c.z, -a); g.box(0.02, 0.33, 0, 0.035, -0.07, 0.07); } g.place(c.x, 1.32, c.z, 0.3); g.paint('#ffffff'); g.cube(0, -0.04, 0, 0.36, 0.04, 0.3); g.box(-0.12, 0.12, 0, 0.42, -0.035, 0.035); g.paint('#e0613f'); g.box(-0.09, 0.09, 0, 0.38, -0.045, 0.045); g.paint('#ffd46a'); g.ball(0.06, 0.19, 0.05, 0.016, 5); g.M = null;
  },
  folk(g) { g.paint('#241d3a'); g.lathe(0, 0, 0, [[0.045, 0], [0.06, 0.1], [0.045, 0.2], [0.001, 0.21]], 8); g.paint('#fff1ea'); g.cyl(0, 0.2, 0, 0.022, 0.03, 6); g.paint('#241d3a'); g.cyl(0, 0.29, 0, 0.07, 0.012, 10); g.lathe(0, 0.3, 0, [[0.045, 0], [0.045, 0.04], [0.001, 0.065]], 9); g.paint('#e0613f'); g.box(-0.012, 0.012, 0.12, 0.19, 0.045, 0.06); },
  flyer(g) { g.paint('#e0613f', M_.STRIPE); g.lathe(0, 0, 0, [[0.001, -0.075], [0.09, 0], [0.001, 0.075]], 10, { sx: 0.4, sz: 1.5 }); for (const s of [-1, 1]) g.patch([[[0, 0, -0.11], [0, 0, -0.11]], [[0, 0.09, -0.22], [0, -0.09, -0.22]]], [-s, 0, -0.16]); g.paint('#ffffff'); for (const s of [-1, 1]) g.ball(s * 0.03, 0.02, 0.07, 0.022, 6); g.paint('#241d3a'); for (const s of [-1, 1]) g.ball(s * 0.045, 0.02, 0.075, 0.011, 5); },
};
