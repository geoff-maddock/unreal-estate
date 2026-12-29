// ---------------------------------------------------------------- hills, cliffs, stairs and waterfalls
// The ground of a cell can stand up to four storeys high. Earth fills the storeys
// below it: nothing can be built there, but houses beside it join on to nothing
// either. A street that meets a higher street grows a flight of stairs by itself,
// and water that meets lower water falls.
const RUN = 0.74, STEPS = 7;
/** How far point x, z is from edge i of a cell, inwards. */
const fromEdge = (c, i, x, z) => { const e = c.e[i]; return (e.mx - x) * e.nx + (e.mz - z) * e.nz; };
const stairW = (c, i) => { const e = c.e[i], x = e.mx - e.nx * RUN, z = e.mz - e.nz * RUN, side = k => { const q = c.e[k]; return ((q.mx - x) * q.nx + (q.mz - z) * q.nz); }; return clamp(Math.min(e.len * 0.45, side((i + 1) % 4), side((i + 3) % 4)) - 0.02, 0.2, 0.55); };
/** Works out which streets climb. Returns the cells where that changed. */
function findStairs() {
  const changed = []; for (const c of CELLS) {
    let best = -1, bs = -1; const id = c.id, foot_ = i => i >= 0 && land[i] === land[id] && walkable(i); if (floor[id] === STREET && !housed(id)) c.n.forEach((n, i) => { if (n < 0 || land[n] !== land[id] + 1 || !walkable(n) || opened(n) || floor[n] !== STREET && floor[n] !== BRIDGE) return; const o = c.n[(i + 2) % 4], s = foot_(o) ? (floor[o] === STREET || floor[o] === BRIDGE ? 3 : 2) : foot_(c.n[(i + 1) % 4]) || foot_(c.n[(i + 3) % 4]) ? 1 : -1; if (s > bs) { bs = s; best = i; } });
    if (best !== stairs[id]) { stairs[id] = best; changed.push(id); }
  } return changed;
}
/** Do the two cells meet on foot: level with each other, or by a stair. */
const meets = (a, b) => land[a] === land[b] || (land[a] < land[b] ? stairs[a] >= 0 && CELLS[a].n[stairs[a]] === b : stairs[b] >= 0 && CELLS[b].n[stairs[b]] === a);
/** How much a stair lifts whoever stands at x, z. */
function stairUp(c, x, z) { const i = stairs[c.id]; if (i < 0) return 0; return H * clamp(1 - fromEdge(c, i, x, z) / RUN); }
/** Where water falls, for the spray at the foot of it. */
let falls = [];
function findFalls() { falls = []; if (hilly) for (const c of CELLS) if (wet(floor[c.id]) && !housed(c.id)) c.n.forEach((n, i) => { if (n >= 0 && land[n] < land[c.id] && wet(floor[n]) && !housed(n)) falls.push([c.e[i].mx + c.e[i].nx * 0.2, land[n] * H - 0.08, c.e[i].mz + c.e[i].nz * 0.2, c.e[i].len]); }); }
function stepFalls(dt) { if (!falls.length) return; let n = Math.min(3, falls.length * dt * 1.6 + Math.random()); while (--n >= 0) { const f = falls[Math.floor(Math.random() * falls.length)], K = KITS[env].groundCol; wisp(f[0] + (Math.random() - 0.5) * f[3] * 0.6, f[1], f[2] + (Math.random() - 0.5) * f[3] * 0.6, env === 0 ? '#ffb060' : blend(K.fluid, '#ffffff', 0.55)); } }
const jag = (x, y, z, k) => [x + (rand(Math.round(x * 90), Math.round(z * 90), Math.round(y * 9)) - 0.5) * k, y, z + (rand(Math.round(z * 90), Math.round(x * 90), Math.round(y * 9) + 3) - 0.5) * k];
/** The sides of raised ground, down to wherever the next cell begins. Drawn with y 0 at this cell's own floor. */
function buildCliffs(g, c, K) {
  const id = c.id, t = floor[id]; for (let i = 0; i < 4; i++) {
    const n = c.n[i]; if (n < 0 || land[n] >= land[id]) continue; const D = (land[id] - land[n]) * H, a = c.p[i], b = c.p[(i + 1) % 4], e = c.e[i], town = housed(id) || t === STREET || t === BRIDGE || housed(n), mat = env === 1 ? M_.PANEL : env === 2 ? M_.SKIN : env === 3 ? M_.STRIPE : town ? M_.STONE : M_.BASALT, col = [0, 0.5, 1], at = q => [mix(a[0], b[0], q), mix(a[1], b[1], q)];
    const rows = [col.map(q => { const [x, z] = at(q); return [x, wet(t) && wet(floor[n]) ? -0.16 : 0, z]; })], n_ = Math.round(D / H) * 2; for (let k = 1; k < n_; k++) rows.push(col.map(q => { const [x, z] = at(q), y = -k / n_ * D; const p = jag(x, y + land[id] * H, z, town ? 0 : 0.16); return [p[0], y, p[2]]; })); rows.push(col.map(q => { const [x, z] = at(q); return [x, -D - (wet(floor[n]) ? 0.3 : 0.02), z]; }));
    g.paint(shade(town ? blend(K.cliff, K.kerb, 0.35) : K.cliff, 0.95 + 0.1 * rand(id, i, 5)), mat); g.M = null; g.edge = false; g.ub = id * 1.37 + i; g.patch(rows, [c.x - e.nx, -D / 2, c.z - e.nz]);
    const len = onWall(g, c, { at: (_, x) => [mix(a[0], b[0], x), mix(a[1], b[1], x), e.nx, e.nz] }, i, 0), w = len / 2, r = k => rand(id * 7 + i, k, env, 71), climbs = stairs[n] >= 0 && CELLS[n].n[stairs[n]] === id;
    if (wet(t) && wet(floor[n])) { // it goes over the edge
      g.paint(...fluidOf(c.id)); const f = [[0.01, -0.115], [0.09, -0.15], [0.13, -0.3], [0.15, -D * 0.6 - 0.1], [0.2, -D - 0.1]]; g.patch(f.map(([z, y]) => [-1, -0.5, 0, 0.5, 1].map(q => [q * w, y, z + 0.03 * Math.cos(q * 5 + r(1) * 9)])), [0, -D / 2, -2], { smooth: true }); g.paint(blend(K.fluid, '#ffffff', 0.6), M_.SKIN, 0.2); for (let k = 0; k < 6; k++) g.ball((r(k + 10) - 0.5) * len * 0.95, -D - 0.1, 0.18 + r(k + 20) * 0.1, 0.035 + 0.035 * r(k + 30), 7, 0.6);
    } else if (!climbs) {
      g.paint(town ? K.kerb : shade(K.cliff, 1.3), town ? M_.STONE : mat); if (town) g.box(-w, w, -0.07, 0.02, -0.03, 0.035); if (town && D > H * 0.9) for (const s of [-1, 1]) g.box(s * w - 0.045, s * w + 0.045, -D, -0.05, 0, 0.045);
      if (!wet(floor[n]) && !housed(n) && r(2) < 0.75) { // something growing on it, or fixed to it
        const x = (r(3) - 0.5) * len * 0.6, y = -D * (0.25 + 0.3 * r(4)); if (env === 0) { g.paint('#ff6a1c', M_.NEON, 0.1); g.tube([[x, y, 0.02], [x + 0.07, y - 0.14, 0.03], [x - 0.02, y - 0.28, 0.02]], q => 0.014 * (1 - q) + 0.003, 5); } else if (env === 1) { g.paint('#1b1d29', M_.PANEL); g.tube([[x, 0, 0.03], [x, -D * 0.5, 0.06], [x + 0.2, -D * 0.6, 0.05], [x + 0.2, -D, 0.04]], 0.022, 6); g.paint(r(5) < 0.5 ? '#2fe6ff' : '#ff4fa0', M_.NEON, 0.6); g.box(-w * 0.8, w * 0.8, -0.12, -0.1, 0.03, 0.045); } else if (env === 3) { g.paint('#fff1ea'); g.box(x - 0.1, x + 0.1, y - 0.12, y + 0.12, 0, 0.03); g.paint('#5a48a8', M_.VOID, 0.4); g.box(x - 0.075, x + 0.075, y - 0.095, y + 0.095, 0.03, 0.036); } else { g.paint(env === 2 ? '#8affea' : '#8dff3a', M_.NEON, 0.3); for (let k = 0; k < 3; k++) { const u = x + (k - 1) * 0.09; g.tube([[u, y, 0], [u + 0.02, y + 0.02, 0.09]], 0.012, 5); g.lathe(u + 0.02, y + 0.02, 0.1, [[0.05, 0], [0.035, 0.025], [0.001, 0.035]], 9); } }
      }
    } offWall(g);
  }
}
/** A flight of steps up edge i, with a rail on each side. */
function buildStair(g, c, K) {
  const i = stairs[c.id], e = c.e[i], w = stairW(c, i); g.edge = false; g.rnd = 0; g.M = (x, y, z) => [e.mx + e.nz * x - e.nx * z, y, e.mz - e.nx * x - e.nz * z];
  const [col, mat] = K.street; for (let k = 0; k < STEPS; k++) { const z0 = k / STEPS * RUN, z1 = (k + 1) / STEPS * RUN, y = H * (STEPS - k) / STEPS; g.paint(shade(blend(col, K.kerb, 0.4), k % 2 ? 1.02 : 0.94), env === 3 ? M_.CHECK : mat === M_.PAVE ? M_.STONE : mat); g.box(-w, w, 0, y - 0.022, z0, z1 + 0.004); g.paint(K.kerb, env === 2 ? M_.SKIN : M_.STONE); g.box(-w, w, y - 0.022, y, z0 - 0.002, z1 + 0.018); }
  for (const s of [-1, 1]) { g.paint(K.kerb, env === 1 ? M_.PANEL : env === 2 ? M_.SKIN : M_.STONE); const x = s * (w + 0.01), up = z => H * (1 - z / RUN); g.tube([[x, up(0) + 0.2, 0.02], [x, up(RUN * 0.5) + 0.2, RUN * 0.5], [x, 0.2, RUN]], 0.02, 6); for (const z of [0.03, RUN * 0.5, RUN]) g.tube([[x, Math.max(0, up(z) - 0.03), z], [x, up(z) + 0.2, z]], 0.015, 5); if (env === 1) { g.paint('#2fe6ff', M_.NEON, 0.5); g.tube([[x, up(0) + 0.05, 0.02], [x, 0.05, RUN]], 0.01, 4); } else { g.paint(KITS[env].colours[1].glow, M_.NEON, 0.1); g.ball(x, 0.25, RUN, 0.034, 8); } } g.M = null;
}
// ---- the tool
let shaping = 'up', broad = false;
/** Sets the ground of some cells to a height, and carries whatever stands on it along. */
function shape(list, want) {
  let stuck = false, hit = 0; const go = list.filter(c => { if (land[c] === want) return false; if (blocks[c].length + want - land[c] > MAXL) { stuck = true; return false; } return true; }), d = new Map(go.map(c => [c, want - land[c]])); for (const c of go) { setAt(c, -3, want); hit++; }
  if (hit && props.some(p => d.has(p.c) && p.i !== undefined)) setProps(props.map(p => d.has(p.c) && p.i !== undefined ? { ...p, L: p.L + d.get(p.c), y: snapY(p.y + d.get(p.c) * H) } : p)); else if (hit) for (const p of props) if (d.has(p.c)) dirty.add(p.c);
  if (stuck && !hit) toast('That is as high as it goes'); return hit;
}
const brush = c => broad ? CELLS[c].ring : [c];
function shapeAt(c, want) { const n = shape(brush(c), want); if (!n) return; const q = CELLS[c]; note(want * 2 + (shaping === 'down' ? -5 : 0), { len: 0.4, vol: 0.13, wave: 'triangle' }); burst(q.x, want * H + 0.05, q.z, KITS[env].groundCol.cliff, broad ? 22 : 10, 0.5); startle(q.x, q.z); }
const shapeGoal = c => clamp(land[c] + (shaping === 'up' ? 1 : shaping === 'down' ? -1 : 0), 0, MAXLAND);
/** A hill or two for a grown town. River cells stay down, so the water cuts a gorge. */
function hills(g, b, seed) {
  const l = new Uint8Array(N), a = rand(seed, 71) * TAU, r = (5 + rand(seed, 72) * 3.5) * PLOT_R / 14, at = CELLS[Math.floor(rand(seed, 76) * N)], [X, Z] = PLOT > 1 ? [at.x, at.z] : [Math.cos(a) * r, Math.sin(a) * r], R = 3.6 + rand(seed, 73) * 2.2, two_ = rand(seed, 74) < 0.6;
  for (const c of CELLS) { const d = Math.hypot(c.x - X, c.z - Z) + (noise2(c.x * 0.5 + seed, c.z * 0.5, 8) - 0.5) * 2.4; if (wet(g[c.id])) continue; const v = d < R * 0.45 && two_ ? 2 : d < R ? 1 : 0; if (v && b[c.id].length + v <= MAXL) { l[c.id] = v; if (b[c.id].length) b[c.id] = Array(v).fill(null).concat(b[c.id]); } } return l;
}
