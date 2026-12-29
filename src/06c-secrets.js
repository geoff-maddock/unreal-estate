// ---------------------------------------------------------------- secret pieces
// Ten pieces nobody mentions. Each is earned by building one odd thing, and
// once earned it can be placed in any world. A secret piece fills one storey of
// one cell, but its neighbours keep their own walls and roofs around it.
// draw() makes the part that stands still, part() the part that moves.
const CHROME = '#c9d3de', DARK = '#1b1416';
/** Four posts and a floor, for pieces that can carry a storey on top. */
function posts(g, r, P, mat, seg = 6) { for (const [u, v] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { g.paint(P.trim, mat); g.lathe(u * r, 0, v * r, [[0.065, 0], [0.045, 0.06], [0.035, H * 0.5], [0.045, H - 0.07], [0.07, H]], seg); } }
const SECRETS = [
  { s: 0, name: 'The Backwards Bell', hint: 'A tower, five storeys or more, with lava on every side.', note: 'It rings before it is struck.',
    draw(g, P, k) {
      g.paint(shade(P.wall, 0.8), M_.STONE); g.box(-0.4, 0.4, 0, 0.07, -0.4, 0.4); posts(g, 0.33, P, M_.BONE); g.paint(P.trim, M_.BONE);
      for (const s of [-1, 1]) { g.tube([[-0.33, H - 0.1, s * 0.33], [0, H - 0.01, s * 0.33], [0.33, H - 0.1, s * 0.33]], 0.03, 5); g.tube([[s * 0.33, H - 0.1, -0.33], [s * 0.33, H - 0.01, 0], [s * 0.33, H - 0.1, 0.33]], 0.03, 5); }
      g.paint(DARK, M_.PANEL); g.tube([[-0.34, H - 0.09, 0], [0.34, H - 0.09, 0]], 0.028, 6);
      g.paint(P.glow, M_.NEON, 0.1); for (const [u, v] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) g.ball(u * 0.33, 0.12, v * 0.33, 0.035, 6, 1.4);
      if (k.top) { g.paint(P.roof, M_.SCALE); g.lathe(0, H, 0, [[0.56, -0.05], [0.3, 0.16], [0.13, 0.48], [0.001, 0.95]], 4, { smooth: false, twist: 0 }); g.paint(P.trim, M_.BONE); g.ball(0, H + 0.93, 0, 0.045, 6); for (const s of [-1, 1]) g.tube([[0, H + 0.93, 0], [s * 0.13, H + 1, 0], [s * 0.16, H + 1.16, 0]], t => 0.03 * (1 - t) + 0.003, 5); }
    },
    part(g) { g.paint('#a8692c', M_.PANEL, 0.4); g.lathe(0, 0, 0, [[0.001, 0], [0.08, -0.01], [0.12, -0.06], [0.135, -0.2], [0.17, -0.31], [0.225, -0.38], [0.2, -0.385], [0.12, -0.2]], 16); g.paint('#5a3414', M_.PANEL); g.ring(0, -0.3, 0, 0.165, 0.182, 0.02, 16); g.paint('#ffb03a', M_.NEON, 0.1); g.ball(0, -0.37, 0, 0.055, 7, 1.2); },
    move(m, t) { m.y = H - 0.1; m.rx = Math.sin(t * 1.7 + m.ph) * 0.5; const n = Math.floor((t * 1.7 + m.ph) / TAU / 3); if (m.n !== undefined && n !== m.n) backwards(n % 3, 0.035); m.n = n; } },
  { s: 0, name: 'The Bone Organ', hint: 'Wall in a pool of lava so there is no way out of it.', note: 'Nobody has asked for an encore.',
    draw(g, P, k) {
      g.paint(shade(P.wall, 0.75), M_.BASALT); g.box(-0.42, 0.42, 0, 0.1, -0.36, 0.36); g.paint(P.roof, M_.PLANK); g.box(-0.36, 0.36, 0.1, 0.34, -0.16, 0.1); g.paint(P.trim, M_.BONE); g.box(-0.34, 0.34, 0.3, 0.34, 0.08, 0.22); g.paint(DARK); for (let t = 0; t < 9; t++) if (t % 4 !== 2) g.box(-0.3 + t * 0.07, -0.275 + t * 0.07, 0.34, 0.355, 0.09, 0.16);
      const n = 9; for (let t = 0; t < n; t++) { const u = t / (n - 1) * 2 - 1, h = 0.55 + 0.75 * Math.abs(u) ** 1.4 + (k.top ? 0 : -0.45 * Math.abs(u)), x = u * 0.36, z = -0.22 - 0.03 * Math.cos(u * 3); g.paint(P.trim, M_.BONE); g.cyl(x, 0.3, z, 0.034, h - 0.3, 7, 0.042); g.paint(DARK); g.cube(x, 0.42, z + 0.034, 0.03, 0.05, 0.02); g.paint(P.glow, M_.NEON, 0.1); g.cyl(x, h, z, 0.03, 0.02, 7); }
      g.paint(P.trim, M_.BONE); for (const s of [-1, 1]) for (let t = 0; t < 3; t++) g.tube([[s * 0.4, 0.08, -0.2 + t * 0.16], [s * 0.5, 0.35, -0.2 + t * 0.14], [s * 0.4, 0.62, -0.22 + t * 0.08]], q => 0.026 * (1 - q) + 0.006, 5);
      g.paint(P.trim, M_.BONE); g.ball(0, 0.5, -0.08, 0.1, 9); g.paint(DARK); for (const s of [-1, 1]) g.ball(s * 0.036, 0.51, 0.005, 0.027, 6); g.box(-0.035, 0.035, 0.42, 0.45, -0.02, 0.02);
    },
    part(g) { for (let t = 0; t < 9; t++) { const u = t / 4 - 1; g.paint(t % 2 ? '#ff7a24' : '#ffc04a', M_.NEON, 0.1); g.lathe(u * 0.36, 0, -0.03 * Math.cos(u * 3), [[0.028, 0], [0.036, 0.05], [0.001, 0.15 + 0.06 * (t % 3)]], 6); } },
    move(m, t) { m.y = m.top ? 0.62 : 0.5; m.z = -0.22; m.sy = 0.8 + 0.5 * Math.abs(Math.sin(t * 3.1 + m.ph) * Math.sin(t * 1.3)); } },
  { s: 1, name: 'The Noodle Cart', hint: 'Build over a crossroads and leave the streets underneath.', note: 'Open until the end of the world, then until two.',
    draw(g, P, k) {
      g.paint('#7a4a2a', M_.PLANK); g.box(-0.34, 0.34, 0.12, 0.38, -0.18, 0.16); g.paint(P.wall, M_.PANEL); g.box(-0.37, 0.37, 0.36, 0.4, -0.2, 0.26); for (const s of [-1, 1]) { g.paint(DARK); g.slab(ngon(s * 0.24, 0.1, 0.1, 14), 0.16, 0.19); g.paint(P.trim); g.slab(ngon(s * 0.24, 0.1, 0.04, 8), 0.19, 0.2, false); }
      g.paint('#8d93a0', M_.PANEL); g.cyl(-0.16, 0.4, -0.05, 0.1, 0.1, 12); g.paint('#ffb04a', M_.NEON, 0.6); g.cyl(-0.16, 0.495, -0.05, 0.085, 0.012, 12); for (let t = 0; t < 3; t++) { g.paint('#f4efe4'); g.lathe(0.06 + t * 0.11, 0.4, 0.17, [[0.015, 0], [0.045, 0.035], [0.035, 0.035]], 9); g.paint('#d8482e'); g.ball(0.06 + t * 0.11, 0.432, 0.17, 0.02, 5); }
      g.paint('#5b3a24'); for (const s of [-1, 1]) for (const z of [-0.18, 0.24]) g.cube(s * 0.35, 0.38, z, 0.025, 0.42, 0.025);
      g.paint('#c8283c', M_.STRIPE); g.box(-0.46, 0.46, 0.78, 0.84, -0.27, 0.36, 0.06, 0.1); g.paint(P.glow, M_.SIGN, 0.37).frame(-0.4, 0.62, 0.4, 0.78); g.slab(rect(0, 0.62, 0.8, 0.16), 0.3, 0.33); g.loc = null;
      for (const s of [-1, 1]) { g.paint(DARK); g.cube(s * 0.43, 0.7, 0.32, 0.008, 0.08, 0.008); g.paint('#ff5a3c', M_.NEON, 0.6); g.ball(s * 0.43, 0.63, 0.32, 0.062, 9, 1.15); } for (const x of [-0.22, 0.02, 0.26]) { g.paint(P.trim, M_.PANEL); g.cyl(x, 0, 0.44, 0.015, 0.16, 5); g.paint('#c8283c'); g.cyl(x, 0.16, 0.44, 0.055, 0.03, 9); }
    },
    fumes: [-0.16, 0.6, -0.05, '#dfe8f0'] },
  { s: 1, name: 'The Sleeping Chrome', hint: 'A wide flat roof, at least six storeys up.', note: 'Do not read it its own serial number.',
    draw(g, P) { g.paint(shade(P.wall, 0.6), M_.PANEL); g.cyl(0, 0, 0, 0.46, 0.05, 18); g.paint(P.glow, M_.NEON, 0.6); g.ring(0, 0.03, 0, 0.43, 0.455, 0.03, 26); },
    part(g) { // one long coil, tail tucked in the middle, head laid down on the outside
      const S = q => { const a = q * TAU * 1.45 + 2.75, r = 0.1 + 0.27 * smooth(0, 0.6, q); return [Math.sin(a) * r, 0.1 + 0.13 * Math.sin(q * Math.PI) ** 0.7 + (q < 0.35 ? 0.06 : 0), Math.cos(a) * r]; }, n = 34, pts = Array.from({ length: n + 1 }, (_, i) => S(i / n)), rad = t => 0.02 + 0.095 * Math.sin(clamp(t * 0.93 + 0.04) * Math.PI) ** 0.8;
      g.paint(CHROME, M_.PANEL, 0.3); g.tube(pts, rad, 12);
      for (let i = 1; i < n; i++) { const p = pts[i], r = rad(i / n), q = pts[i + 1], a = Math.atan2(q[0] - p[0], q[2] - p[2]); g.place(p[0], p[1] + r * 0.8, p[2], a); g.paint(i % 2 ? '#6b7890' : '#9aa8bc', M_.PANEL); g.patch([[[-0.035, 0, -0.03], [0.035, 0, -0.03]], [[-0.002, 0.075 + r * 0.3, 0.035], [0.002, 0.075 + r * 0.3, 0.035]], [[-0.02, 0, 0.05], [0.02, 0, 0.05]]], [0, -0.1, 0]); if (i % 4 === 2) { g.paint('#7fe9ff', M_.NEON, 0.1); for (const s of [-1, 1]) g.ball(s * r * 0.72, -r * 0.22, 0, 0.014, 5); } }
      const e = pts[n], a = Math.atan2(e[0] - pts[n - 1][0], e[2] - pts[n - 1][2]); g.place(e[0] * 1.02, e[1] + 0.02, e[2] * 1.02, a - 0.25, 1.35); g.paint(CHROME, M_.PANEL, 0.3); g.ball(0, 0, 0.02, 0.085, 12, 0.85); g.tube([[0, -0.004, 0.05], [0, -0.008, 0.15], [0, -0.018, 0.22], [0, -0.024, 0.262]], t => 0.068 - 0.034 * t ** 2, 10); g.paint('#6b7890', M_.PANEL); g.tube([[0, -0.05, 0.03], [0, -0.062, 0.14], [0, -0.062, 0.235]], t => 0.05 - 0.024 * t, 8); g.paint('#ffffff'); for (const s of [-1, 1]) for (let t = 0; t < 3; t++) g.cone(s * 0.05, -0.055, 0.12 + t * 0.045, 0.008, -0.022, 4);
      for (const s of [-1, 1]) { g.paint('#7fe9ff', M_.NEON, 0.1); g.tube([[s * 0.05, 0.04, 0.09], [s * 0.074, 0.03, 0.06], [s * 0.082, 0.036, 0.025]], 0.009, 5); g.paint('#e8eef4', M_.PANEL); g.tube([[s * 0.045, 0.06, -0.01], [s * 0.09, 0.13, -0.07], [s * 0.08, 0.17, -0.16]], t => 0.024 * (1 - t) + 0.003, 6); g.paint('#ff4fa0', M_.NEON, 0.3); g.ball(s * 0.026, 0.012, 0.25, 0.011, 5); } g.M = null;
      for (const s of [-1, 1]) { g.place(-0.05 + s * 0.12, 0.2, -0.05 - s * 0.1, 2.4 + s * 0.6); g.paint('#8fa0b8', M_.PANEL); for (const d of [-1, 1]) g.patch([[[0, 0, 0], [0, 0.05, 0.05]], [[0.1, 0.22, -0.05], [0.12, 0.1, 0.12]], [[0.27, 0.12, -0.12], [0.24, -0.04, 0.09]]], [0, -d, 0]); g.paint('#e8eef4', M_.PANEL); g.tube([[0, 0.02, 0], [0.1, 0.225, -0.05], [0.28, 0.12, -0.12]], 0.012, 5); } g.M = null;
    },
    move(m, t) { const b = Math.sin(t * 0.9 + m.ph); m.y = 0.03; m.sy = 1.02 + 0.07 * b; m.s = 1.12 + 0.012 * b; } },
  { s: 2, name: 'The Landlord', hint: 'A walled garden with every wall three storeys or taller.', note: 'Rent is due with every beat.',
    draw(g, P, k) { g.paint(P.trim, M_.SKIN, 0.3); g.lathe(0, 0, 0, [[0.44, 0], [0.36, 0.05], [0.2, 0.06], [0.1, 0.16]], 12); const hi = k.top ? 0.98 : H; for (let a = 0; a < 5; a++) { const t = a / 5 * TAU + 0.3, u = Math.cos(t), v = Math.sin(t); g.paint(a % 2 ? P.wall : P.roof, M_.SKIN, 0.3); g.tube([[u * 0.42, 0, v * 0.42], [u * 0.47, 0.35, v * 0.47], [u * 0.34, 0.72, v * 0.34], [u * 0.05, hi, v * 0.05]], q => 0.05 - 0.022 * q, 6); g.paint(P.glow, M_.NEON, 0.3); g.ball(u * 0.465, 0.36, v * 0.465, 0.03, 6); } },
    part(g) { const n = 9, rows = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI, r = Math.sin(a) ** 0.8 * (0.21 - 0.05 * Math.cos(a) * -1), y = 0.24 * Math.cos(a); rows.push(Array.from({ length: 14 }, (_, j) => { const b = j / 14 * TAU, l = 1 + 0.16 * Math.cos(b * 2) * Math.max(0, Math.cos(a)); return [Math.cos(b) * r * l * (0.75 + 0.35 * i / n * 0 + 0.3 * (1 - i / n)), y - 0.05 * (i / n) ** 2, Math.sin(b) * r * 0.85]; })); } g.paint('#d8304c', M_.MEAT, 0.3); g.patch(rows, [0, 0, 0], { smooth: true, wrap: true }); g.paint('#f0788a', M_.MEAT, 0.3); g.tube([[0.03, 0.18, 0], [0.04, 0.32, 0], [-0.08, 0.36, 0.02], [-0.16, 0.28, 0.03]], 0.045, 7); g.paint('#7a5ad0', M_.SKIN, 0.3); g.tube([[-0.06, 0.18, 0], [-0.08, 0.3, -0.02], [-0.1, 0.4, -0.04]], 0.035, 6); g.tube([[0.12, 0.14, 0], [0.18, 0.26, 0], [0.2, 0.36, 0]], 0.03, 6); g.paint('#8affea', M_.NEON, 0.3); g.tube([[-0.13, 0.1, 0.12], [-0.03, 0, 0.185], [0.03, -0.14, 0.12]], 0.009, 4); },
    move(m, t) { const p = (t * 1.05 + m.ph) % 1, b = Math.exp(-((p - 0.1) ** 2) * 220) + 0.7 * Math.exp(-((p - 0.32) ** 2) * 260); m.y = 0.46; m.s = 1.02 + 0.13 * b; m.sy = 1 - 0.05 * b; } },
  { s: 2, name: 'The Early Riser', hint: 'Hang a house over a pool with nothing holding it up.', note: 'One of them is always awake.',
    draw(g, P) { for (let a = 0; a < 16; a++) { const t = a * 2.4, r = 0.36 + 0.05 * Math.sin(a * 5); g.paint([P.wall, P.roof, P.trim][a % 3], M_.SKIN, 0.3); g.tube([-0.5, 0, 0.5].map(q => [Math.cos(t + q) * r, 0.04 + 0.018 * (a % 5) + 0.03 * Math.abs(q), Math.sin(t + q) * r]), 0.035, 5); } for (const [x, z, s, r] of [[-0.18, -0.1, 0.17, 0.2], [0.14, -0.18, 0.15, 0.6], [-0.1, 0.18, 0.12, 0.8]]) { g.paint(shade(P.glow, 0.62), M_.PORE, r).frame(-0.2, 0, 0.2, 0.5); g.ball(x, 0.06 + s * 1.2, z, s, 12, 1.35); g.paint(P.trim, M_.SHELL, r); g.lathe(x, 0.05, z, [[s * 0.75, 0], [s * 0.98, s * 0.75], [s * 0.93, s * 0.78]], 12); } g.paint(P.trim, M_.SHELL, 0.4); const s = 0.15; g.lathe(0.17, 0.05, 0.15, [[s * 0.6, 0], [s * 1.02, s * 0.8], [s * 0.95, s * 1.3], [s * 0.8, s * 1.1], [s * 0.7, s * 0.4]], 9, { smooth: false }); },
    part(g) { g.paint('#ffb45a', M_.SKIN, 0.3); g.ball(0, 0, 0, 0.115, 10, 0.95); g.tube([[0, 0.08, 0], [0.01, 0.2, 0.02]], 0.02, 5); g.paint('#ffffff'); g.ball(0.01, 0.24, 0.03, 0.066, 10); g.paint('#1a1030'); g.ball(0.01, 0.245, 0.074, 0.032, 7); g.paint('#d8a8ff', M_.SHELL, 0.4); g.lathe(0.01, 0.285, 0.02, [[0.085, 0], [0.06, 0.05], [0.001, 0.07]], 7, { smooth: false }); },
    move(m, t) { const q = Math.sin(t * 0.55 + m.ph); m.x = 0.17; m.z = 0.15; m.y = 0.13 + 0.12 * smooth(-0.35, 0.25, q); m.ry = Math.sin(t * 0.8 + m.ph) * 0.9 * smooth(0, 0.5, q); } },
  { s: 3, name: 'The Door With Legs', hint: 'Leave a house hanging three storeys up with nothing below.', note: 'It is only waiting to be asked.',
    draw(g, P) { g.paint(P.roof, M_.CHECK); g.cyl(0, 0, 0, 0.4, 0.035, 20); g.paint(P.trim); g.ring(0, 0, 0, 0.4, 0.43, 0.05, 20); },
    part(g) { for (const s of [-1, 1]) { g.paint('#fff1ea'); g.tube([[s * 0.1, 0.28, 0], [s * 0.115, 0.15, 0.02], [s * 0.1, 0.03, 0]], 0.022, 6); g.paint('#e0613f', M_.STRIPE); g.tube([[s * 0.112, 0.13, 0.017], [s * 0.1, 0.04, 0]], 0.027, 6); g.paint('#241d3a'); g.lathe(s * 0.1, 0, 0.03, [[0.045, 0], [0.045, 0.02], [0.03, 0.045], [0.001, 0.05]], 8, { sz: 1.6 }); } g.M = (x, y, z) => [x, y + 0.27, z]; g.paint('#fff1ea'); g.box(-0.21, 0.21, 0, 0.66, -0.05, 0.05); g.paint('#fff1ea'); g.lathe(0, 0.66, 0, [[0.21, 0], [0.18, 0.06], [0.001, 0.09]], 12, { sz: 0.3 }); for (const z of [1, -1]) { g.paint('#c23a5e', M_.PLANK); g.box(-0.165, 0.165, 0.03, 0.6, z > 0 ? 0.045 : -0.065, z > 0 ? 0.065 : -0.045); } g.paint('#8a2444', M_.PLANK); for (const [y0, y1] of [[0.07, 0.26], [0.31, 0.44]]) for (const s of [-1, 1]) g.box(s * 0.08 - 0.055, s * 0.08 + 0.055, y0, y1, 0.06, 0.075); g.paint('#ffd46a', M_.PANEL); g.ball(0.125, 0.29, 0.085, 0.024, 7); g.paint('#ffe08a', M_.EYE, 0.4).frame(-0.05, 0.47, 0.05, 0.57); g.slab(ngon(0, 0.52, 0.05, 12), 0.06, 0.075, false); g.M = null; },
    move(m, t) { const w = (t * 0.22 + m.ph) % 1, go = smooth(0.55, 0.6, w) * (1 - smooth(0.95, 1, w)), st = t * 9; m.y = 0.035 + Math.abs(Math.sin(st)) * 0.07 * go; m.rz = Math.sin(st) * 0.13 * go; m.ry = go * Math.sin(t * 1.2) * 0.8; } },
  { s: 3, name: 'The Long Way Up', hint: 'One tower in all eight colours.', note: 'Still going.',
    draw(g, P, k) { const R = 0.3, n = 7; for (let i = 0; i < 4; i++) for (let t = 0; t < n; t++) { const u = t / n, y = 0.1 + 0.12 * u + 0.12 * i * 0.9; g.place(0, 0, 0, i * Math.PI / 2); g.paint((t + i) % 2 ? P.trim : P.roof); g.box(-R + u * R * 2, -R + (u + 1 / n) * R * 2, y, y + 0.05, R - 0.09, R + 0.09); g.paint(P.wall, M_.CUBES); g.box(-R + u * R * 2, -R + (u + 1 / n) * R * 2, 0, y, R - 0.07, R + 0.07); }
      for (let i = 0; i < 4; i++) { g.place(0, 0, 0, i * Math.PI / 2); g.paint(P.trim); g.cube(R, 0, R, 0.19, 0.14 + 0.108 * (i + 1), 0.19); g.paint(P.glow, M_.NEON, 0.6); g.ball(R, 0.18 + 0.108 * (i + 1), R, 0.035, 7); } g.M = null; g.paint(P.wall, M_.CHECK); g.cube(0, 0, 0, 0.3, k.top ? 0.62 : H, 0.3); g.paint(P.roof); if (k.top) { g.lathe(0, 0.62, 0, [[0.24, 0], [0.001, 0.32]], 4, { smooth: false }); g.paint(P.glow, M_.NEON, 0.6); g.ball(0, 0.96, 0, 0.045, 7); } WRONG.doorAt(g, P, 0.155); },
    part(g) { g.paint('#e0613f', M_.STRIPE); g.ball(0, 0, 0, 0.07, 12); },
    move(m, t) { const q = (t * 0.45 + m.ph) % 4, i = Math.floor(q), u = q - i, a = i * Math.PI / 2, x = mix(-0.3, 0.3, u), z = 0.3; m.x = x * Math.cos(a) + z * Math.sin(a); m.z = -x * Math.sin(a) + z * Math.cos(a); m.y = 0.23 + 0.12 * u + 0.108 * i + Math.abs(Math.sin(u * 7 * Math.PI)) * 0.08; m.rz = -t * 5; } },
  { s: 4, name: 'The Honest Chest', hint: 'A cottage one storey high with a street on every side.', note: 'Contents may vary. So may you.',
    draw(g, P) {
      g.paint('#8a5a30', M_.PLANK); g.box(-0.4, 0.4, 0, 0.36, -0.27, 0.27); g.paint('#d9a441', M_.PANEL); for (const x of [-0.36, 0, 0.36]) g.box(x - 0.035, x + 0.035, 0, 0.37, -0.285, 0.285); g.box(-0.42, 0.42, 0.33, 0.375, -0.29, 0.29); g.paint('#4a0f1c', M_.MEAT); g.box(-0.36, 0.36, 0.372, 0.38, -0.24, 0.24);
      g.paint('#fff4dc', M_.BONE); for (let t = 0; t < 9; t++) for (const s of [-1, 1]) g.cone(-0.32 + t * 0.08, 0.375, s * 0.25, 0.028, 0.1 + 0.03 * (t % 2), 5); g.paint('#e0506a', M_.MEAT, 0.4); g.tube([[0.05, 0.38, 0], [0.06, 0.42, 0.18], [0.1, 0.36, 0.34], [0.14, 0.2, 0.41], [0.2, 0.06, 0.46], [0.3, 0.05, 0.5]], t => 0.075 - 0.035 * t, 8);
      g.paint(P.trim, M_.CRYSTAL, 0.3); for (let t = 0; t < 6; t++) g.lathe(-0.44 + rand(t, 5) * 0.1 + (t % 2) * 0.8, 0, -0.25 + t * 0.1, [[0.02, 0], [0.028, 0.03], [0.001, 0.06]], 5, { smooth: false }); g.paint('#ffd23d', M_.PANEL); for (let t = 0; t < 12; t++) g.cyl(-0.3 + rand(t, 1) * 0.6, 0.004 * t, 0.34 + rand(t, 2) * 0.13, 0.032, 0.01, 8); },
    part(g) { g.paint('#8a5a30', M_.PLANK); const n = 7, A = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI; return [0.27 + Math.cos(Math.PI - a) * 0.27, Math.sin(a) * 0.23]; }); g.patch(A.map(([z, y]) => [[-0.4, y, z], [0.4, y, z]]), [0, 0, 0.27]); for (const s of [-1, 1]) g.patch([A.map(([z, y]) => [s * 0.4, y, z]), A.map(() => [s * 0.4, 0, 0.27])], [0, 0, 0.27]); g.paint('#d9a441', M_.PANEL); for (const x of [-0.36, 0, 0.36]) g.patch(A.map(([z, y]) => [[x - 0.035, y * 1.05 + 0.004, z], [x + 0.035, y * 1.05 + 0.004, z]]), [0, -0.1, 0.27]); g.box(-0.42, 0.42, -0.02, 0.03, -0.01, 0.56); g.box(-0.05, 0.05, -0.08, 0.06, 0.55, 0.58); g.paint('#fff4dc', M_.BONE); for (let t = 0; t < 8; t++) g.lathe(-0.28 + t * 0.08, -0.01, 0.52, [[0.026, 0], [0.001, -0.1]], 5); for (const s of [-1, 1]) { g.paint('#b4f53a', M_.EYE, 0.3 + s * 0.1).frame(s * 0.16 - 0.06, 0.05, s * 0.16 + 0.06, 0.17); g.slab(ngon(s * 0.16, 0.11, 0.06, 12), 0.52, 0.55); } },
    move(m, t) { const w = (t * 0.3 + m.ph) % 1; m.y = 0.375; m.z = -0.27; m.rx = -0.32 - 0.14 * Math.sin(t * 1.3 + m.ph) + 0.4 * Math.exp(-((w - 0.5) ** 2) * 900) + 0.4 * Math.exp(-((w - 0.56) ** 2) * 900); } },
  { s: 4, name: 'The Commuter', hint: 'One tower with a storey from all five worlds.', note: 'Third stage has a cauldron.',
    draw(g, P) { g.paint(shade(P.wall, 0.7), M_.STONE); g.cyl(0, 0, 0, 0.46, 0.07, 12); g.paint(P.glow, M_.RUNE); g.ring(0, 0.05, 0, 0.26, 0.42, 0.03, 20); g.paint('#8c96aa', M_.PANEL); for (let t = 0; t < 7; t++) { g.cube(-0.38, 0.1 * t + 0.07, -0.06, 0.03, 0.1, 0.03); g.cube(-0.38, 0.1 * t + 0.07, 0.06, 0.03, 0.1, 0.03); g.cube(-0.38, 0.1 * t + 0.1, 0, 0.02, 0.015, 0.12); } },
    part(g) { g.paint('#8d8698', M_.STONE); g.lathe(0, 0.2, 0, [[0.14, 0], [0.2, 0.14], [0.21, 0.4], [0.17, 0.62]], 14); g.paint('#7c8498', M_.PANEL); g.lathe(0, 0.07, 0, [[0.17, 0], [0.1, 0.1], [0.13, 0.15]], 12); for (const y of [0.3, 0.6]) g.ring(0, y, 0, 0.2, 0.225, 0.03, 16); g.paint('#6a3fb0', M_.SCALE); g.lathe(0, 0.8, 0, [[0.29, 0], [0.18, 0.05], [0.12, 0.28], [0.06, 0.5]], 14); g.tube([[0, 1.28, 0], [0.03, 1.42, 0], [0.12, 1.5, 0], [0.2, 1.47, 0]], t => 0.06 * (1 - t) + 0.008, 7); g.paint('#ffd23d', M_.NEON, 0.6); g.ball(0.21, 1.46, 0, 0.03, 6); g.ring(0, 0.84, 0, 0.17, 0.185, 0.035, 16); for (let a = 0; a < 3; a++) { g.place(0, 0, 0, a / 3 * TAU); g.paint('#c23a7a', M_.PANEL); g.slab([[0.15, 0.3], [0.42, 0.02], [0.42, 0.2], [0.2, 0.56]], -0.02, 0.02); g.slab([[0.15, 0.3], [0.42, 0.02], [0.42, 0.2], [0.2, 0.56]].reverse(), 0.02, -0.02); g.paint('#8c96aa', M_.PANEL); g.place(0, 0, 0, a / 3 * TAU + 1); g.slab(ngon(0, 0.52, 0.09, 12), 0.17, 0.225); g.paint('#b4f53a', M_.TANK, 0.4).frame(-0.07, 0.45, 0.07, 0.59); g.slab(ngon(0, 0.52, 0.07, 12), 0.22, 0.232, false); } g.M = null; g.paint('#b4f53a', M_.NEON, 0.1); g.lathe(0, 0.06, 0, [[0.1, 0], [0.12, -0.02], [0.001, -0.06]], 10); },
    move(m, t) { m.y = 0.1 + 0.025 * Math.sin(t * 1.1 + m.ph); m.ry = 0.05 * Math.sin(t * 0.5 + m.ph); m.s = 1.05; } },
];
WRONG.doorAt = function (g, P, z) { g.M = (x, y, d) => [x, y + 0.02, d + z]; g.paint(P.trim); g.box(-0.08, 0.08, 0, 0.27, -0.01, 0.02); g.paint('#2f7f8c', M_.PLANK); g.box(-0.06, 0.06, 0, 0.25, 0, 0.028); g.paint('#ffd46a'); g.ball(0.035, 0.12, 0.034, 0.012, 5); g.M = null; };

/** The side a piece on this cell should look towards: a street if there is one, then open air. */
function facing(id, L) {
  let best = 0, bs = -9; CELLS[id].n.forEach((n, i) => { const s = (n < 0 ? 0.5 : solid(n, L) ? -2 : floor[n] === STREET || floor[n] === BRIDGE ? 2 : 1) + rand(id, i, 31) * 0.4; if (s > bs) { bs = s; best = i; } });
  const e = CELLS[id].e[best]; return Math.atan2(e.nx, e.nz);
}
/** Copies something drawn around its own middle into place on the plot. */
function settle(g, q, x, y, z, a, s = 1) {
  const cs = Math.cos(a), k = Math.sin(a);
  for (let i = 0; i < q.p.length; i += 3) { const u = q.p[i] * s, w = q.p[i + 2] * s, n = q.n[i], m = q.n[i + 2]; g.p.push(x + u * cs + w * k, y + q.p[i + 1] * s, z - u * k + w * cs); g.n.push(n * cs + m * k, q.n[i + 1], -n * k + m * cs); g.c.push(q.c[i], q.c[i + 1], q.c[i + 2]); g.o.push(g.pop[0], g.pop[1], g.pop[2], g.pop[3]); }
  for (const v of q.f) g.f.push(v);
  for (let i = 0; i < q.lights.length; i += 7) { const l = q.lights, u = l[i] * s, w = l[i + 2] * s; g.lights.push(x + u * cs + w * k, y + l[i + 1] * s, z - u * k + w * cs, l[i + 3], l[i + 4], l[i + 5], l[i + 6]); }
}
function buildSecret(g, c, L, b) {
  const S = SECRETS[b.x], q = new Geo(); q.edge = false; q.rnd = rand(c.id, L, 6); g.pop = [c.x, L * H, c.z, b.b];
  S.draw(q, KITS[b.s].colours[b.c], { top: !filled(c.id, L + 1) }); settle(g, q, c.x, L * H + 0.01, c.z, facing(c.id, L));
}

// ---- how each one is earned. Every rule counts how many times the town does the odd thing.
const RULES = [
  () => count(id => tallOf(id) >= 5 && CELLS[id].n.every(n => n >= 0 && floor[n] === LIQUID && !housed(n))),
  () => pockets().filter(a => a.every(i => ground[i] === LIQUID)).length,
  () => count(id => ground[id] === STREET && !housed(id) && blocks[id].some(Boolean) && CELLS[id].n.filter(n => n >= 0 && (ground[n] === STREET || ground[n] === BRIDGE) && !housed(n)).length >= 4),
  () => count(id => tallOf(id) >= 6 && CELLS[id].ring.every(n => tallOf(n) === tallOf(id)) && CELLS[id].n.every(n => n >= 0)),
  () => pockets().filter(a => a.some(i => ground[i] !== LIQUID) && a.every(i => CELLS[i].n.every(n => a.includes(n) || tallOf(n) >= 3))).length,
  () => count(id => (ground[id] === LIQUID) && !housed(id) && blocks[id].some((b, L) => b && !filled(id, L - 1) && CELLS[id].n.every(n => !filled(n, L) && !filled(n, L - 1)))),
  () => count(id => blocks[id].some((b, L) => b && L >= land[id] + 3 && !blocks[id][L - 1] && !blocks[id][L - 2] && !blocks[id][L - 3] && CELLS[id].n.every(n => !filled(n, L)))),
  () => count(id => new Set(blocks[id].filter(Boolean).map(b => b.c)).size === 8),
  () => count(id => tallOf(id) === 1 && CELLS[id].n.every(n => n >= 0 && (ground[n] === STREET || ground[n] === BRIDGE) && !housed(n))),
  () => count(id => new Set(blocks[id].filter(Boolean).map(b => b.s)).size === 5),
];
const count = f => { let n = 0; for (let i = 0; i < N; i++) if (f(i)) n++; return n; };
/** Small patches of floor walled in on every side. */
function pockets() { const seen = new Uint8Array(N), out = []; for (let i = 0; i < N; i++) { if (seen[i] || rooted(i)) continue; const a = [i]; let open = false; seen[i] = 1; for (let k = 0; k < a.length; k++) for (const n of CELLS[a[k]].n) { if (n < 0) open = true; else if (land[n] !== land[i]) { if (!solid(n, land[i])) open = true; } else if (!seen[n] && !rooted(n)) { seen[n] = 1; a.push(n); } } if (!open && a.length <= 9) out.push(a); } return out; }
let tally = RULES.map(() => 0), earned = new Set();
/** Called after every edit: one more odd thing than before earns its piece, for good. */
function checkSecrets() {
  const t = RULES.map(f => f());
  t.forEach((n, i) => { if (n <= tally[i] || earned.has(i)) return; earned.add(i); keep('secrets', [...earned]); toast(SECRETS[i].name, 'A secret piece. Yours to place, in any world.'); [0, 3, 5, 7, 10, 12].forEach((k, j) => note(k + 5, { when: 0.25 + j * 0.11, len: 1.3, vol: 0.12 })); secret = i; drawPanel(); });
  tally = t;
}
