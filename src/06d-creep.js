// ---------------------------------------------------------------- worlds that creep
// A house from another world does not keep to itself. The ground around it
// turns, things climb the neighbours' walls, and it spreads a cell further
// every few seconds until it has gone as far as it can.
const REACH = 3.3, CREEP_EVERY = 4;
let creepOn = true;
let creepK, creepS; onPlot(() => { creepK = new Int8Array(N).fill(-1); creepS = new Float32Array(N); });
let bends = [];                                  // where things are bent: [x, z, strength, 0 twist or 1 lean in, ground height]
const reachOf = (c, t) => { let b0 = 1e9; for (const b of blocks[c]) if (b && b.s !== env && b.b < b0) b0 = b.b; return clamp(1.1 + Math.floor((t - b0) / CREEP_EVERY) * 0.75, 0, REACH); };
/** Works out who has spread where. Returns the cells that changed. */
function spread(t) {
  const K = new Int8Array(N).fill(-1), S = new Float32Array(N), nb = [];
  if (creepOn) for (const c of CELLS) { const b = blocks[c.id].find(x => x && x.s !== env); if (!b || t < b.b) continue; const R = reachOf(c.id, t); if (b.s === 3) nb.push([c.x, c.z, R / REACH, 0, 0]); for (const o of CELLS) { const d = Math.hypot(o.x - c.x, o.z - c.z); if (d > R) continue; const s = 1 - d / (REACH + 0.6); if (s > S[o.id]) { S[o.id] = s; K[o.id] = b.s; } } }
  // a loose spire draws everything round it towards itself
  for (const B of beasts) if (B.form === 2 && B.stage > 0) nb.push([B.cx, B.cz, Math.ceil(B.stage / 2) * 2 / KIN_STEPS * (0.45 + 0.18 * B.gen), 1, B.G * H]);
  const out = spreadMoods(t, nb).concat(claim()); const moved = nb.length !== bends.length || nb.some((q, i) => q.some((v, j) => v !== bends[i][j])); for (let i = 0; i < N; i++) { if (K[i] !== creepK[i] || Math.abs(S[i] - creepS[i]) > 0.02 || moved && (K[i] === 3 || creepK[i] === 3)) out.push(i); creepK[i] = K[i]; creepS[i] = S[i]; }
  if (moved) { const near = q => c => Math.hypot(c.x - q[0], c.z - q[1]) < REACH + 1.6; for (const q of [...bends, ...nb]) CELLS.filter(near(q)).forEach(c => out.push(c.id)); } bends = nb; return [...new Set(out)];
}
let creepAt = 0, later = []; onPlot(() => { later = []; });   // cells that can wait a few frames, so a big change does not hold up the picture
function stepCreep(t) { if (t < creepAt) return; creepAt = t + 1; const ch = kinTurn(t).concat(spread(t)); if (ch.length < 36) for (const i of ch) dirty.add(i); else later = [...new Set([...later, ...ch])].sort((a, b) => sectorOf[a] - sectorOf[b]); if (ch.length) survey.due = true; }
const catchUp = (n = 20) => { if (!dirty.size) later.splice(0, n).forEach(i => dirty.add(i)); };
/** How strongly a point is bent, smooth across cells so walls never tear. */
function bendAt(x, z) { let s = 0; for (const q of bends) { if (q[3]) continue; const d = Math.hypot(x - q[0], z - q[1]) / (REACH + 0.8); if (d < 1) s = Math.max(s, q[2] * (1 - d * d) ** 2); } return s; }
/** How far a point is drawn towards whatever leans things in. Dies away at the middle and at the rim. */
function pullAt(x, y, z) { let X = 0, Z = 0; for (const q of bends) { if (!q[3]) continue; const dx = q[0] - x, dz = q[1] - z, r = Math.hypot(dx, dz), d = r / (REACH + 0.6); if (d >= 1 || r < 0.01) continue; const u = q[2] * 0.3 * (1 - d * d) ** 2 * Math.min(1, r / 0.9) * smooth(0, 3.2, y - q[4]) / r; X += dx * u; Z += dz * u; } const l = Math.hypot(X, Z); if (l > 0.3) { const k = (0.3 + 0.12 * (1 - Math.exp(-(l - 0.3) * 4))) / l; X *= k; Z *= k; } return [X, Z]; }
/** Leans and twists everything above the ground near whatever does that. */
function bend(g) {
  if (!bends.length) return; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < g.p.length; i += 3) { const x = g.p[i], z = g.p[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } const all = bends, far = REACH + 0.8; bends = all.filter(q => q[0] > x0 - far && q[0] < x1 + far && q[1] > z0 - far && q[1] < z1 + far); try { bendAll(g); } finally { bends = all; }
}
function bendAll(g) {
  if (!bends.length) return; if (bends.some(q => q[3])) for (let i = 0; i < g.p.length; i += 3) { if (g.p[i + 1] < 0.03) continue; const [X, Z] = pullAt(g.p[i], g.p[i + 1], g.p[i + 2]); g.p[i] += X; g.p[i + 2] += Z; }
  if (bends.every(q => q[3])) return; const memo = new Map(); for (let i = 0; i < g.p.length; i += 3) { const x = g.p[i], y = g.p[i + 1], z = g.p[i + 2]; if (y < 0.03) continue; const k = Math.round(x * 50) * 8192 + Math.round(z * 50); let s = memo.get(k); if (s === undefined) memo.set(k, s = bendAt(x, z)); if (s < 0.01) continue; const u = s * 0.17 * smooth(0, 1.4, y); g.p[i] += Math.sin(y * 1.55 + z * 0.5) * u; g.p[i + 2] += Math.cos(y * 1.35 + x * 0.5) * u; }
}
// what climbs a wall that belongs to somebody else: g is already in wall space
const CREEPS = [
  { floor: ['#3a2424', M_.BASALT], wall(g, w, s, r) { // scorch, cracked through to the heat
      const n = 8, top = Array.from({ length: n + 1 }, (_, i) => 0.06 + s * (0.2 + 0.5 * r(20 + i))); g.paint('#241416', M_.BASALT, r(1)); g.patch([Array.from({ length: n + 1 }, (_, i) => [(i / n * 2 - 1) * w, 0, 0.016]), top.map((y, i) => [(i / n * 2 - 1) * w, Math.min(y, H), 0.012])], [0, 0, -1]);
      if (r(2) < s) for (let t = 0; t < 2; t++) { const x = (r(3 + t) - 0.5) * w * 1.5, y = 0.05 + r(5 + t) * 0.3; g.paint('#d8c8a6', M_.BONE); g.tube([[x, y, 0], [x + 0.04, y + 0.06, 0.09], [x + 0.02, y + 0.17, 0.11]], q => 0.028 * (1 - q) + 0.003, 5); } } },
  { floor: ['#4a5268', M_.PANEL], wall(g, w, s, r) { // cables, boxes and a light that means something to somebody
      const n = 1 + Math.floor(s * 3); for (let t = 0; t < n; t++) { const x = (r(3 + t) - 0.5) * w * 1.6, d = (r(8 + t) - 0.5) * 0.3; g.paint(['#1b1d29', '#c8283c', '#2f4a6a'][t % 3], M_.PLAIN); g.tube([[x, 0, 0.03], [x + d * 0.3, H * 0.4, 0.045], [x + d, H, 0.03]], 0.014, 5); } const x = (r(1) - 0.5) * w; g.paint('#8d93a0', M_.PANEL); g.box(x - 0.08, x + 0.08, 0.08, 0.27, 0, 0.07); g.paint(r(2) < 0.5 ? '#2fe6ff' : '#ff4fa0', M_.NEON, 0.95); g.box(x - 0.05, x - 0.02, 0.2, 0.23, 0.07, 0.078); if (r(4) < s) { g.paint('#ff4fa0', M_.SIGN, r(5)).frame(-0.14, 0.62, 0.14, 0.72); g.slab(rect(0, 0.62, 0.28, 0.1), 0.02, 0.045); } } },
  { floor: ['#c07a9a', M_.SKIN], wall(g, w, s, r) { // vines with something breathing in the pods
      const n = 2 + Math.floor(s * 3); for (let t = 0; t < n; t++) { const x = (r(3 + t) - 0.5) * w * 1.7, h = Math.min(H, 0.2 + s * (0.3 + 0.7 * r(9 + t))), a = (r(15 + t) - 0.5) * 0.3; g.paint(t % 2 ? '#2f8f86' : '#8f6ae0', M_.SKIN, 0.3); g.tube([[x, -0.01, 0.05], [x + a * 0.6, h * 0.35, 0.03], [x - a * 0.3, h * 0.7, 0.05], [x + a, h, 0.025]], q => 0.032 * (1 - q) + 0.007, 6); if (r(21 + t) < 0.7) { g.paint(t % 2 ? '#ff9ad0' : '#8affea', M_.PORE, r(25 + t) * 0.5).frame(-99, -99, 99, 99); g.ball(x - a * 0.3, h * 0.7, 0.07, 0.04, 8, 1.2); } if (r(31 + t) < 0.4) { g.paint('#ff7fa8', M_.SHELL, 0.4); g.lathe(x + a, h - 0.01, 0.05, [[0.075, 0], [0.05, 0.035], [0.001, 0.045]], 9); } } } },
  { floor: ['#d9a9b8', M_.CHECK], wall(g, w, s, r, P) { // doors, wherever there was room for one
      if (r(1) < s * 0.9) WRONG.door(g, WRONG.colours[Math.floor(r(2) * 8)], (r(3) - 0.5) * w * 0.9, 0.05 + r(4) * 0.25, 0.42 + 0.2 * r(5), ['#c23a5e', '#2f7f8c', '#e0613f'][Math.floor(r(6) * 3)], Math.floor(r(7) * 4) * Math.PI / 2); } },
  { floor: ['#7a4a5e', M_.MEAT], wall(g, w, s, r) { // crystals, and an eye where the wall had been minding its own business
      const n = 1 + Math.floor(s * 3); for (let t = 0; t < n; t++) { const x = (r(3 + t) - 0.5) * w * 1.6, h = 0.12 + 0.28 * s * r(9 + t); g.paint(['#8dff3a', '#ff4fd0', '#2fe6ff'][Math.floor(r(14 + t) * 3)], M_.CRYSTAL, r(18 + t)); g.tube([[x, -0.01, 0.03], [x + (r(22 + t) - 0.5) * 0.12, h * 0.7, 0.1], [x + (r(22 + t) - 0.5) * 0.18, h, 0.13]], q => q > 0.9 ? 0.002 : 0.04, 5); } if (r(1) < s * 0.7) { const x = (r(2) - 0.5) * w, y = 0.42 + r(30) * 0.2; g.paint(MEATY, M_.MEAT, 0.4); g.hoop(ngon(x, y, 0.075, 12), ngon(x, y, 0.12, 12), 0, 0.045); g.paint('#b4f53a', M_.EYE, r(31)).frame(x - 0.08, y - 0.08, x + 0.08, y + 0.08); g.slab(ngon(x, y, 0.08, 12), 0, 0.03, false); } } },
];
