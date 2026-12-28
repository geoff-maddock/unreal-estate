// ---------------------------------------------------------------- helpers
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Repeatable random number in 0..1 from a few integers. */
function rand(a, b = 0, c = 0, d = 0) {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647 + d * 1274126177 + 1013904223) | 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function rng(seed) { let i = 0; return () => rand(seed, ++i); }
/** Smooth 2D value noise in 0..1. */
function noise2(x, y, s = 0) {
  const X = Math.floor(x), Y = Math.floor(y), f = x - X, g = y - Y;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return mix(mix(rand(X, Y, s), rand(X + 1, Y, s), u), mix(rand(X, Y + 1, s), rand(X + 1, Y + 1, s), u), v);
}

// ---------------------------------------------------------------- the plot
// The plot is an irregular quad grid, the trick that makes a town look grown
// and not stamped: a hexagon of triangles, randomly paired into quads, each
// split into smaller quads, then relaxed until every cell is roughly square.
const H = 0.82;          // height of one storey
const MAXL = 14;         // storeys allowed
const PLOT_R = 14;       // radius of the plot

function makeGrid(seed, n = 7) {
  const R = rng(seed), V = [], key = new Map();
  const vid = (x, z) => {
    const k = Math.round(x * 500) + ',' + Math.round(z * 500);
    if (!key.has(k)) { key.set(k, V.length); V.push([x, z]); }
    return key.get(k);
  };
  const S = PLOT_R / n, pt = (q, r) => vid(S * (q + r / 2), S * r * Math.sqrt(3) / 2);
  const inside = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= n;
  let faces = [];
  for (let q = -n; q <= n; q++) for (let r = -n; r <= n; r++) {
    if (inside(q, r) && inside(q + 1, r) && inside(q, r + 1)) faces.push([pt(q, r), pt(q + 1, r), pt(q, r + 1)]);
    if (inside(q + 1, r) && inside(q + 1, r + 1) && inside(q, r + 1)) faces.push([pt(q + 1, r), pt(q + 1, r + 1), pt(q, r + 1)]);
  }
  // pair triangles into quads at random
  const ek = (a, b) => a < b ? a + '_' + b : b + '_' + a, byEdge = new Map();
  faces.forEach((f, i) => f.forEach((a, k) => { const e = ek(a, f[(k + 1) % 3]); (byEdge.get(e) || byEdge.set(e, []).get(e)).push(i); }));
  const edges = [...byEdge.values()].filter(e => e.length === 2);
  for (let i = edges.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [edges[i], edges[j]] = [edges[j], edges[i]]; }
  const used = new Set(), polys = [];
  for (const [a, b] of edges) {
    if (used.has(a) || used.has(b)) continue;
    used.add(a); used.add(b);
    const A = faces[a], B = faces[b], k = A.findIndex(v => !B.includes(v)), o = B.find(v => !A.includes(v));
    polys.push([A[k], A[(k + 1) % 3], o, A[(k + 2) % 3]]);
  }
  faces.forEach((f, i) => used.has(i) || polys.push(f));
  // split every polygon into quads around its middle
  const quads = [], mid = (a, b) => vid((V[a][0] + V[b][0]) / 2, (V[a][1] + V[b][1]) / 2);
  for (const p of polys) {
    const m = p.length, c = V.push([p.reduce((s, v) => s + V[v][0], 0) / m, p.reduce((s, v) => s + V[v][1], 0) / m]) - 1;
    for (let i = 0; i < m; i++) quads.push([p[i], mid(p[i], p[(i + 1) % m]), c, mid(p[(i + m - 1) % m], p[i])]);
  }
  // which vertices are on the rim
  const count = new Map();
  quads.forEach(q => q.forEach((a, k) => { const e = ek(a, q[(k + 1) % 4]); count.set(e, (count.get(e) || 0) + 1); }));
  const rim = new Set();
  for (const [e, c] of count) if (c === 1) e.split('_').forEach(v => rim.add(+v));
  // relax: pull each cell towards the square that fits it best
  const side = Math.sqrt(Math.PI * PLOT_R * PLOT_R / quads.length) * 0.99, rad = side / Math.SQRT2;
  for (let it = 0; it < 120; it++) {
    const F = V.map(() => [0, 0, 0]);
    for (const q of quads) {
      const cx = q.reduce((s, v) => s + V[v][0], 0) / 4, cz = q.reduce((s, v) => s + V[v][1], 0) / 4;
      let ax = 0, az = 0;
      q.forEach((v, k) => { let x = V[v][0] - cx, z = V[v][1] - cz; for (let r = 0; r < k; r++) [x, z] = [z, -x]; ax += x; az += z; });
      const l = Math.hypot(ax, az) || 1; ax *= rad / l; az *= rad / l;
      q.forEach((v, k) => { let x = ax, z = az; for (let r = 0; r < k; r++) [x, z] = [-z, x]; F[v][0] += cx + x - V[v][0]; F[v][1] += cz + z - V[v][1]; F[v][2]++; });
    }
    V.forEach((v, i) => {
      v[0] += F[i][0] / F[i][2] * 0.6; v[1] += F[i][1] / F[i][2] * 0.6;
      if (rim.has(i)) { const l = Math.hypot(v[0], v[1]); v[0] += v[0] / l * (PLOT_R - l) * 0.35; v[1] += v[1] / l * (PLOT_R - l) * 0.35; }
    });
  }
  // cells, neighbours, and the ring of cells around each vertex
  const around = V.map(() => []);
  const cells = quads.map((q, id) => {
    let v = q.slice(), area = 0;
    for (let i = 0; i < 4; i++) { const a = V[v[i]], b = V[v[(i + 1) % 4]]; area += a[0] * b[1] - b[0] * a[1]; }
    if (area < 0) v.reverse();
    v.forEach(x => around[x].push(id));
    return { id, v, p: v.map(i => V[i]), x: q.reduce((s, i) => s + V[i][0], 0) / 4, z: q.reduce((s, i) => s + V[i][1], 0) / 4, n: [-1, -1, -1, -1] };
  });
  const own = new Map();
  cells.forEach(c => c.v.forEach((a, i) => {
    const e = ek(a, c.v[(i + 1) % 4]), o = own.get(e);
    if (o) { c.n[i] = o[0]; cells[o[0]].n[o[1]] = c.id; } else own.set(e, [c.id, i]);
  }));
  cells.forEach(c => { c.ring = [...new Set(c.v.flatMap(v => around[v]))]; });
  cells.forEach(c => { c.ring2 = [...new Set(c.ring.flatMap(i => cells[i].ring))]; });
  cells.forEach(c => { // outward normal and length of every side
    c.e = c.p.map((a, i) => { const b = c.p[(i + 1) % 4], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return { len: l, nx: dz / l, nz: -dx / l, mx: (a[0] + b[0]) / 2, mz: (a[1] + b[1]) / 2 }; });
    c.r = Math.min(...c.e.map(e => Math.hypot(e.mx - c.x, e.mz - c.z)));
  });
  return { V, cells, around };
}
const GRID = makeGrid(20261), CELLS = GRID.cells, N = CELLS.length;

/** The cell under a point on the ground, or -1. */
function cellAt(x, z) {
  for (const c of CELLS) {
    if (Math.abs(c.x - x) > 1.3 || Math.abs(c.z - z) > 1.3) continue;
    if (c.e.every(e => (x - e.mx) * e.nx + (z - e.mz) * e.nz <= 0)) return c.id;
  }
  return -1;
}

// ---------------------------------------------------------------- town state
const BARE = 0, STREET = 1, LIQUID = 2, GARDEN = 3, BRIDGE = 4;
let ground = new Uint8Array(N);                         // what is painted on the floor
let blocks = Array.from({ length: N }, () => []);       // blocks[cell][storey] = {s: kit, c: colour, q: order, b: born}
let gBorn = new Float32Array(N).fill(-99), gSeq = new Int32Array(N);
let floor = new Uint8Array(N);                          // ground plus the gardens that courtyards grow by themselves
let court = new Uint8Array(N);                          // 2 = the middle of a courtyard, 1 = the rest of it
let seq = 1;
const filled = (c, L) => c >= 0 && L >= 0 && !!blocks[c][L];
const heightOf = c => { let h = blocks[c].length; while (h && !blocks[c][h - 1]) h--; return h; };

/** Finds pockets of floor walled in on all sides. They turn into courtyards. */
function findCourts() {
  const seen = new Uint8Array(N), changed = [], of = floor.slice(), oc = court.slice();
  floor.set(ground); court.fill(0);
  for (let i = 0; i < N; i++) {
    if (seen[i] || filled(i, 0)) continue;
    const area = [i]; let open = false; seen[i] = 1;
    for (let k = 0; k < area.length; k++) for (const n of CELLS[area[k]].n) {
      if (n < 0) { open = true; continue; }
      if (!seen[n] && !filled(n, 0)) { seen[n] = 1; area.push(n); }
    }
    if (open || area.length > 9) continue;
    const mx = area.reduce((s, a) => s + CELLS[a].x, 0) / area.length, mz = area.reduce((s, a) => s + CELLS[a].z, 0) / area.length;
    const dry = area.filter(a => ground[a] === BARE || ground[a] === GARDEN || ground[a] === STREET);
    dry.forEach(a => { court[a] = 1; if (ground[a] === BARE) floor[a] = GARDEN; });
    if (dry.length) court[dry.reduce((b, a) => Math.hypot(CELLS[a].x - mx, CELLS[a].z - mz) < Math.hypot(CELLS[b].x - mx, CELLS[b].z - mz) ? a : b)] = 2;
  }
  for (let i = 0; i < N; i++) if (of[i] !== floor[i] || oc[i] !== court[i]) changed.push(i);
  return changed;
}
