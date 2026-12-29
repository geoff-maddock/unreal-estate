// ---------------------------------------------------------------- kit: Xenobloom
// Nothing here was built. Walls swell, windows are pores, roofs are caps.
const swell = t => 0.09 * Math.sin(t * Math.PI) + 0.012 * Math.sin(t * Math.PI * 3);
const BLOOM = {
  R: 0.92,
  colours: [
    { name: 'Coral', wall: '#ea7a63', roof: '#b3315a', trim: '#ffc9a8', glow: '#ffe66a' },
    { name: 'Lilac', wall: '#ae93de', roof: '#5e3fa6', trim: '#ecd9ff', glow: '#7dffd8' },
    { name: 'Mint', wall: '#84cfae', roof: '#2d7f78', trim: '#dcffe6', glow: '#ff9ad0' },
    { name: 'Ochre', wall: '#dfae55', roof: '#a85426', trim: '#ffeeb8', glow: '#8affea' },
    { name: 'Lagoon', wall: '#37989c', roof: '#1f4f7a', trim: '#a8f2e6', glow: '#ffd36a' },
    { name: 'Plum', wall: '#8a4488', roof: '#4b1f5c', trim: '#f0a6d8', glow: '#a8ff6a' },
    { name: 'Milk', wall: '#ecdfc6', roof: '#d9708a', trim: '#ffffff', glow: '#6ad8ff' },
    { name: 'Ink', wall: '#4f6cc0', roof: '#2a2c78', trim: '#b8ccff', glow: '#ff8ad8' },
  ],
  pore(g, x, y, r, P, rnd, lip = 0.3) { const z = swell(y / H); g.paint(P.trim, M_.SKIN, rnd); g.hoop(ngon(x, y, r, 12), ngon(x, y, r * (1 + lip), 12), z - 0.03, z + 0.045); g.paint(P.glow, M_.PORE, rnd).frame(x - r, y - r, x + r, y + r); const b = [ngon(x, y, r, 12).map(p => [...p, z]), ngon(x, y, r * 0.6, 12).map(p => [...p, z + r * 0.28]), ngon(x, y, 0.001, 12).map(p => [...p, z + r * 0.36])]; g.patch(b, [x, y, z - 0.6], { wrap: true, smooth: true }); },
  wall(g, k) {
    const { c, o, i, L, P, r } = k, len = onWall(g, c, o, i, L), w = len / 2, base = shade(P.wall, 0.94 + 0.12 * k.cr(1));
    g.paint(base, M_.SKIN, k.cr(2)); wallSkin(g, c, o, i, L, k.low ? t => swell(t) + 0.1 * Math.pow(1 - t, 3) : swell, 6);
    g.paint(P.trim, M_.SKIN, 0.2); { const xs = o.xs(i).map(x => (x - 0.5) * len); g.patch([[0, 0.0], [0.035, 0.035], [0.07, 0.0]].map(([y, z]) => xs.map(x => [x, H - 0.05 + y, z + 0.01])), [0, H, -0.5], { smooth: true }); }
    if (k.plain) return offWall(g);
    const q = r(1), mid = !o.convex[i] && !o.convex[(i + 1) % 4];
    if (k.low && (k.gnd === STREET || k.gnd === BRIDGE) && r(0) < 0.8) { // mouth
      const a = ngon(0, 0.27, 0.17, 14, 0.25); g.paint(P.roof, M_.SKIN, 0.4); g.hoop(a, ngon(0, 0.27, 0.25, 14, 0.33), 0.02, 0.17); g.paint(P.glow, M_.PORE, 1).frame(-0.17, 0.02, 0.17, 0.52); g.slab(a, 0, 0.1, false);
      g.paint(P.trim, M_.SKIN, 0.3); for (let t = 0; t < 7; t++) { const b = t / 7 * TAU + 0.2, x = Math.cos(b) * 0.17, y = 0.27 + Math.sin(b) * 0.25; g.slab([[x - Math.sin(b) * 0.05, y + Math.cos(b) * 0.05], [x + Math.sin(b) * 0.05, y - Math.cos(b) * 0.05], [x * 0.42, 0.27 + (y - 0.27) * 0.42]], 0.09, 0.13); }
    } else if (q < 0.34) this.pore(g, 0, 0.42, 0.155, P, r(2));
    else if (q < 0.6) { this.pore(g, -0.12, 0.5, 0.1, P, r(2)); this.pore(g, 0.11, 0.55, 0.065, P, r(3)); this.pore(g, 0.07, 0.3, 0.085, P, r(4)); }
    else if (q < 0.7 && L > 0) { g.paint(P.trim, M_.SKIN, 0.3); g.hoop(ngon(0, 0.42, 0.17, 14, 0.12), ngon(0, 0.42, 0.24, 14, 0.18), 0.05, 0.15); g.paint(P.glow, M_.EYE, r(2)).frame(-0.17, 0.3, 0.17, 0.54); g.slab(ngon(0, 0.42, 0.17, 14, 0.12), 0, 0.12, false); }
    else if (q < 0.84) { for (let t = -1; t <= 1; t++) { g.paint(shade(P.wall, 0.78), M_.SKIN, 0.6); g.tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(y => [t * 0.17, y * H, swell(y) + 0.01]), 0.035, 5); } }
    else { for (let t = 0; t < 5; t++) { const x = (r(5 + t) - 0.5) * len * 0.6, y = 0.2 + r(10 + t) * 0.45, s = 0.03 + r(15 + t) * 0.045, z = swell(y / H); g.paint(t % 2 ? P.trim : P.roof, M_.SHELL, r(20 + t)); g.ball(x, y, z + s * 0.4, s, 7); } }
    if (k.bottom && L > 0) { for (let t = 0; t < 4; t++) { const x = (t / 3 - 0.5) * len * 0.7, l = 0.25 + r(30 + t) * 0.45; g.paint(t % 2 ? P.trim : P.roof, M_.SKIN, 0.3); g.tube([[x, 0.05, 0.02], [x + 0.03, -l * 0.5, 0.05], [x - 0.02, -l, 0.0]], q => 0.028 * (1 - q) + 0.006, 4); if (t % 2) { g.paint(P.glow, M_.NEON, 0.3); g.ball(x - 0.02, -l, 0, 0.026, 5); } } }
    offWall(g);
  },
  roof(g, k) {
    const { c, o, L, P } = k, y = (L + 1) * H, solo = o.open.every(Boolean), D = depthOf(c.id, L), h = solo ? 0.5 + 0.3 * k.cr(5) : 0.42;
    g.paint(P.roof, M_.SHELL, k.cr(2)); const prof = d => d <= 1 ? h * Math.sqrt(clamp(1 - (1 - d) * (1 - d))) : h * (1 + 0.55 * Math.sin((d - 1) * Math.PI / 2));
    roofSheet(g, c, o, L, prof, { over: solo ? 0.2 : 0.13, drop: 0.07, rings: 6, smooth: true });
    g.M = null; for (let i = 0; i < 4; i++) if (o.open[i]) { for (const x of [0.28, 0.72]) { const b = o.at(i, x); if (k.r(40 + i * 2 + x) < 0.6) { g.paint(P.trim, M_.SKIN, 0.2); const px = mix(b[0], c.x, 0.3), pz = mix(b[1], c.z, 0.3); g.ball(px, y + prof(0.3) - 0.005, pz, 0.055 + 0.03 * k.r(50 + i), 6, 0.6); } } }
    if (k.chief) { g.paint(P.trim, M_.SKIN, 0.2); g.lathe(c.x, y + prof(2) - 0.06, c.z, [[0.5, 0], [0.46, 0.13], [0.34, 0.16], [0.3, 0.06]], 16); g.paint(P.glow, M_.EYE, 0.5); g.place(c.x, y + prof(2) - 0.05, c.z); const n = 6, rows = []; for (let t = 0; t <= n; t++) { const a = t / n * Math.PI / 2; rows.push(Array.from({ length: 16 }, (_, j) => [Math.cos(j / 16 * TAU) * Math.cos(a) * 0.34, 0.26 * Math.sin(a), Math.sin(j / 16 * TAU) * Math.cos(a) * 0.34])); } const at = g.f.length, f0 = g.p.length / 3; g.patch(rows, [0, 0, 0], { smooth: true, wrap: true }); for (let q = at, v = f0; q < g.f.length; q += 4, v++) { g.f[q] = (g.p[v * 3] - c.x) / 0.68 + 0.5; g.f[q + 1] = (g.p[v * 3 + 2] - c.z) / 0.68 + 0.5; } g.M = null; k.odd('plateau'); return; }
    if (solo && L >= 5) { k.odd('tower'); return this.bloomHead(g, c.x, y + h, c.z, P); }
    const q = k.cr(6), Y = y + h - 0.03;
    if (q < 0.4) { const l = 0.3 + 0.35 * k.cr(7), s = (k.cr(8) - 0.5) * 0.3; g.paint(P.wall, M_.SKIN, 0.2); g.tube([[c.x, Y, c.z], [c.x + s * 0.4, Y + l * 0.6, c.z], [c.x + s, Y + l, c.z + s * 0.4]], t => 0.035 * (1 - t * 0.6), 5); g.paint(P.glow, M_.NEON, 0.3); g.ball(c.x + s, Y + l + 0.04, c.z + s * 0.4, 0.07, 7); }
    else if (q < 0.6) { g.paint(P.trim, M_.SKIN, 0.2); g.lathe(c.x, Y, c.z, [[0.1, 0], [0.07, 0.12], [0.12, 0.24], [0.08, 0.24], [0.04, 0.1]], 9); }
  },
  bloomHead(g, x, y, z, P) {
    g.M = null; g.paint(P.wall, M_.SKIN, 0.3); g.tube([[x, y - 0.1, z], [x + 0.05, y + 0.4, z], [x - 0.04, y + 0.8, z], [x, y + 1.1, z]], t => 0.1 - 0.04 * t, 7);
    for (let a = 0; a < 8; a++) { const t = a / 8 * TAU, u = Math.cos(t), v = Math.sin(t), s = a % 2 ? 0.62 : 0.5; g.paint(a % 2 ? P.roof : P.trim, M_.SHELL, a / 8); g.tube([[x, y + 1.05, z], [x + u * s * 0.5, y + 1.1, z + v * s * 0.5], [x + u * s * 0.95, y + 1.35, z + v * s * 0.95], [x + u * s, y + 1.62, z + v * s]], q => 0.085 * Math.sin((q * 0.85 + 0.12) * Math.PI) + 0.005, 6); }
    g.paint(P.glow, M_.NEON, 0.3); g.ball(x, y + 1.25, z, 0.19, 10);
  },
  under(g, k) {
    const { c, o, L, P } = k; g.paint(shade(P.wall, 0.75), M_.SKIN, k.cr(2)); roofSheet(g, c, o, L, d => 0.45 * Math.sqrt(clamp(1 - (1 - Math.min(d, 1)) ** 2)), { sign: -1, y: L * H, over: 0, drop: 0, smooth: true });
    if (k.drop) { const y0 = (L - k.drop) * H, y1 = L * H - 0.3, n = 3; for (let a = 0; a < n; a++) { const t = a / n * TAU + k.cr(9) * 6; g.paint(a % 2 ? P.wall : P.roof, M_.SKIN, 0.3); g.tube([0, 0.25, 0.5, 0.75, 1].map(q => [c.x + Math.cos(t + q * 2) * mix(0.3, 0.1, q), mix(y0 - 0.03, y1, q), c.z + Math.sin(t + q * 2) * mix(0.3, 0.1, q)]), q => 0.07 - 0.03 * Math.sin(q * Math.PI), 6); } }
  },
  corbel(g, len, P) { g.paint(P.wall, M_.SKIN, 0.3); for (const s of [-1, 0, 1]) g.tube([[s * len * 0.25, -0.5, 0], [s * len * 0.25, -0.2, 0.12], [s * len * 0.25, 0.02, 0.4]], t => 0.03 + 0.04 * t, 5); },
  string(g, a, b, r, P) {
    const n = 11, pts = Array.from({ length: n }, (_, t) => [mix(a[0], b[0], t / (n - 1)), a[1] - Math.sin(t / (n - 1) * Math.PI) * 0.3, mix(a[2], b[2], t / (n - 1))]);
    g.M = null; g.paint(P.wall, M_.SKIN, 0.2); g.tube(pts, t => 0.02 + 0.03 * Math.abs(t - 0.5) * 2, 5); for (let t = 2; t < 9; t += 2) { const l = 0.1 + 0.12 * rand(t, r * 99); g.paint(P.trim, M_.SKIN, 0.2); g.tube([pts[t], [pts[t][0], pts[t][1] - l, pts[t][2]]], 0.01, 3); g.paint(P.glow, M_.NEON, 0.3); g.ball(pts[t][0], pts[t][1] - l - 0.03, pts[t][2], 0.045, 6, 1.4); }
  },
  groundCol: { bare: ['#b06a92', M_.DIRT], street: ['#d3a888', M_.SKIN], garden: ['#2f8f86', M_.TURF], bank: '#8a4a86', fluid: '#3fe0c0', cliff: '#7a3f78', kerb: '#ffd9c0', deck: '#d98a9a' },
  scatter(g, c, r) {
    g.M = null; const q = r(1), x = c.x + (r(2) - 0.5) * 0.4, z = c.z + (r(3) - 0.5) * 0.4;
    if (q < 0.12) { g.paint('#d98ab0', M_.DIRT); g.ball(x, 0, z, 0.13 + r(4) * 0.12, 7, 0.6); } else if (q < 0.22) { for (let t = 0; t < 3; t++) { const h = 0.12 + r(5 + t) * 0.22; g.paint('#ffd0a8', M_.SKIN, 0.3); g.tube([[x + t * 0.08, -0.02, z], [x + t * 0.1, h, z + t * 0.03]], 0.018, 4); g.paint('#8affea', M_.NEON, 0.3); g.ball(x + t * 0.1, h, z + t * 0.03, 0.032, 5); } }
  },
  plant(g, x, z, r) {
    g.M = null; const q = r(1); const cs = ['#ff7fa8', '#ffb45a', '#8f6ae0', '#4fd0b0'], a = cs[Math.floor(r(2) * 4)], b = cs[Math.floor(r(3) * 4)];
    if (q < 0.45) { const h = 0.35 + r(4) * 0.6, s = (r(5) - 0.5) * 0.2, w = 0.16 + r(6) * 0.14; g.paint('#ffe3cc', M_.SKIN, 0.2); g.tube([[x, -0.02, z], [x + s * 0.3, h * 0.5, z], [x + s, h, z]], t => 0.055 - 0.02 * t, 6); g.paint(a, M_.SHELL, r(7)); g.lathe(x + s, h - 0.05, z, [[0.02, 0.01], [w, 0], [w * 0.9, 0.08], [w * 0.5, 0.17], [0.001, 0.2]], 10); }
    else if (q < 0.75) { for (let t = 0; t < 5; t++) { const u = t / 5 * TAU + r(8) * 6, l = 0.12 + r(9 + t) * 0.1, h = 0.3 + r(15 + t) * 0.4; g.paint(t % 2 ? a : b, M_.SKIN, 0.3); g.tube([[x, -0.02, z], [x + Math.cos(u) * l * 0.5, h * 0.6, z + Math.sin(u) * l * 0.5], [x + Math.cos(u) * l * 1.3, h, z + Math.sin(u) * l * 1.3], [x + Math.cos(u) * l * 1.7, h * 0.86, z + Math.sin(u) * l * 1.7]], t => 0.03 * (1 - t) + 0.006, 5); } }
    else { g.paint(b, M_.SKIN, 0.5); g.lathe(x, 0, z, [[0.09, 0], [0.13, 0.1], [0.08, 0.24], [0.13, 0.32], [0.1, 0.32], [0.05, 0.2]], 9); g.paint('#8affea', M_.NEON, 0.3); g.ball(x, 0.3, z, 0.055, 6); }
  },
  lamp(g, x, z, r) { g.M = null; const h = 0.42 + r(1) * 0.12; g.paint('#ffd9c0', M_.SKIN, 0.2); g.tube([[x, 0, z], [x + 0.02, h * 0.6, z], [x - 0.05, h, z], [x - 0.1, h - 0.05, z]], t => 0.024 * (1 - t * 0.5), 5); g.paint('#ffe66a', M_.NEON, 0.3); g.ball(x - 0.1, h - 0.1, z, 0.055, 7); },
  rail(g, len) { g.paint('#ffd9c0', M_.SKIN, 0.2); g.tube([-1, -0.5, 0, 0.5, 1].map(t => [t * len / 2, 0.1 + 0.13 * (1 - t * t), -0.04]), 0.045, 6); },
  court(g, c, r) {
    g.M = null; for (let a = 0; a < 5; a++) { const t = a / 5 * TAU, d = a ? 0.22 : 0, s = a ? 0.1 + r(a) * 0.04 : 0.17, x = c.x + Math.cos(t) * d, z = c.z + Math.sin(t) * d; g.paint('#ffd9c0', M_.SKIN, 0.4); g.lathe(x, 0, z, [[s * 1.3, 0], [s * 1.1, 0.06], [s * 0.8, 0.05]], 9); g.paint(a % 2 ? '#8affea' : '#ff9ad0', M_.PORE, 1).frame(-99, -99, 99, 99); g.ball(x, s * 1.3, z, s, 9, 1.45); }
  },
  folk(g) { g.paint('#ffb45a', M_.SKIN, 0.3); for (const [u, v] of [[1, 1], [-1, 1], [0, -1.2]]) g.tube([[u * 0.03, 0.13, v * 0.03], [u * 0.08, 0.09, v * 0.07], [u * 0.08, 0, v * 0.075]], 0.012, 4); g.ball(0, 0.17, 0, 0.075, 8, 0.85); g.tube([[0, 0.2, 0], [0.02, 0.32, 0.02]], 0.012, 4); g.paint('#ffffff'); g.ball(0.02, 0.34, 0.03, 0.038, 7); g.paint('#1a1030'); g.ball(0.02, 0.34, 0.058, 0.018, 5); },
  flyer(g) { g.paint('#ff9ad0', M_.NEON, 0.3); g.lathe(0, 0, 0, [[0.09, -0.01], [0.13, 0.02], [0.1, 0.11], [0.001, 0.16]], 10); g.paint('#ffe3f2', M_.SKIN, 0.2); for (let a = 0; a < 5; a++) { const t = a / 5 * TAU; g.tube([[Math.cos(t) * 0.07, 0, Math.sin(t) * 0.07], [Math.cos(t + 0.5) * 0.08, -0.13, Math.sin(t + 0.5) * 0.08], [Math.cos(t) * 0.05, -0.28, Math.sin(t) * 0.05]], q => 0.013 * (1 - q) + 0.002, 4); } },
};
