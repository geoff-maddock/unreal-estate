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
let PLOT = 0;            // which of the plots below is in use
let PLOT_R = 14;         // radius of the circle around it
let HALF = 14.4;         // half the width of the square that light, rain and shadows cover
let SPAN = 30;           // width of the square that props are measured in

// Every plot is a distance function: how far a point is outside the edge, negative
// inside. The same functions are given to the shaders, for the sea and the rain.
const len2 = Math.hypot, boxy = (x, z, a, b, r) => { const p = Math.abs(x) - a + r, q = Math.abs(z) - b + r; return len2(Math.max(p, 0), Math.max(q, 0)) + Math.min(Math.max(p, q), 0) - r; };
const ISLES = [0, 1, 2].map(i => [10.2 * Math.cos(i * TAU / 3 + 0.5), 10.2 * Math.sin(i * TAU / 3 + 0.5)]);
const rope = (x, z, a, b, r) => { const ux = b[0] - a[0], uz = b[1] - a[1], t = clamp(((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz)); return len2(x - a[0] - ux * t, z - a[1] - uz * t) - r; };
const FOLD_Z = 6.5;                    // where the folded plot stops being flat
const PLOTS = [
  { name: 'The disc', text: 'Where everybody starts.', r: 14, d: (x, z) => len2(x, z) - 14 },
  { name: 'The big disc', text: 'Two thirds more of the same trouble.', r: 18, d: (x, z) => len2(x, z) - 18 },
  { name: 'The ring', text: 'Good schools, no middle.', r: 17, d: (x, z) => { const l = len2(x, z); return Math.max(l - 17, 5.5 - l); } },
  { name: 'The long street', text: 'One road, and it could not decide.', r: 18, d: (x, z) => boxy(x, z - 2.4 * Math.sin(x * 0.17), 18, 6.5, 3) },
  { name: 'The crescent', text: 'A quiet close around nothing at all.', r: 17.5, d: (x, z) => Math.max(len2(x, z) - 17.5, 10 - len2(x - 8.5, z)) },
  { name: 'Three islands', text: 'Joined by two streets and a grudge.', r: 17.6, d: (x, z) => Math.min(...ISLES.map(p => len2(x - p[0], z - p[1]) - 7.3), rope(x, z, ISLES[0], ISLES[1], 1.9), rope(x, z, ISLES[1], ISLES[2], 1.9)) },
  { name: 'The rooftop', text: 'The top of something very tall. Mind the lower roof.', r: 18, d: (x, z) => Math.max(boxy(x, z, 16, 10.5, 1.2), -boxy(x - 13, z - 8, 8, 6, 1)), sea: -15, under: 'roof' },
  { name: 'The sleeper', text: 'The ground is warm, and it breathes. Build quietly.', r: 17.5, d: (x, z) => { const k = len2(x / 17.4, z / 11.6); return k < 0.05 ? -11 : k * (k - 1) / len2(x / 302.76, z / 134.56); }, sea: -2.7, under: 'beast' },
  { name: 'The fold', text: 'It goes flat, then up. Whatever you build turns up on the wall too.', r: 17, d: (x, z) => Math.max(len2(x, z) - 17, z - FOLD_Z), under: 'fold' },
];
const G2 = v => v.toFixed(3), PLOT_GLSL = `uniform float uPlot,uHalf; float rope(vec2 p,vec2 a,vec2 b,float r){ vec2 u=b-a; return length(p-a-u*clamp(dot(p-a,u)/dot(u,u),0.,1.))-r; }
  float plotD(vec2 q){ float l=length(q); if(uPlot<.5) return l-14.; if(uPlot<1.5) return l-18.; if(uPlot<2.5) return max(l-17.,5.5-l);
   if(uPlot<3.5){ vec2 b=abs(vec2(q.x,q.y-2.4*sin(q.x*.17)))-vec2(15.,3.5); return length(max(b,0.))+min(max(b.x,b.y),0.)-3.; }
   if(uPlot<4.5) return max(l-17.5,10.-length(q-vec2(8.5,0.)));
   if(uPlot>7.5) return max(l-17.,q.y-6.5);
   if(uPlot>6.5){ vec2 e=q/vec2(17.4,11.6); float k=length(e); return k<.05?-11.:k*(k-1.)/length(q/vec2(302.76,134.56)); }
   if(uPlot>5.5){ vec2 b=abs(q)-vec2(14.8,9.3),h=abs(q-vec2(13.,8.))-vec2(7.,5.); return max(length(max(b,0.))+min(max(b.x,b.y),0.)-1.2,1.-length(max(h,0.))-min(max(h.x,h.y),0.)); }
   ${ISLES.map((p, i) => `vec2 i${i}=vec2(${G2(p[0])},${G2(p[1])});`).join('')} return min(min(min(length(q-i0),length(q-i1)),length(q-i2))-7.3,min(rope(q,i0,i1,1.9),rope(q,i1,i2,1.9))); }
`;
/** Distance to the edge of the plot in use, and the way out of it. */
const plotD = (x, z) => PLOTS[PLOT].d(x, z);
function wayOut(x, z, d = PLOTS[PLOT].d) { const h = 0.01, a = d(x + h, z) - d(x - h, z), b = d(x, z + h) - d(x, z - h), l = len2(a, b) || 1; return [a / l, b / l]; }

function makeGrid(seed, plot) {
  const P = PLOTS[plot], n = plot === 0 ? 7 : plot === 1 ? 9 : 11, R = rng(seed), V = [], key = new Map();
  const vid = (x, z) => {
    const k = Math.round(x * 500) + ',' + Math.round(z * 500);
    if (!key.has(k)) { key.set(k, V.length); V.push([x, z]); }
    return key.get(k);
  };
  const S = 2, pt = (q, r) => vid(S * (q + r / 2), S * r * Math.sqrt(3) / 2);
  const inside = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= n;
  let faces = [];
  for (let q = -n; q <= n; q++) for (let r = -n; r <= n; r++) {
    if (inside(q, r) && inside(q + 1, r) && inside(q, r + 1)) faces.push([pt(q, r), pt(q + 1, r), pt(q, r + 1)]);
    if (inside(q + 1, r) && inside(q + 1, r + 1) && inside(q, r + 1)) faces.push([pt(q + 1, r), pt(q + 1, r + 1), pt(q, r + 1)]);
  }
  if (plot > 1) faces = carve(faces, V, P.d);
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
  const side = Math.sqrt((plot > 1 ? areaOf(P) : Math.PI * P.r * P.r) / quads.length) * 0.99, rad = side / Math.SQRT2;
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
      if (!F[i][2]) return;
      v[0] += F[i][0] / F[i][2] * 0.6; v[1] += F[i][1] / F[i][2] * 0.6;
      if (rim.has(i)) { const o = P.d(v[0], v[1]), [x, z] = wayOut(v[0], v[1], P.d); v[0] -= x * o * 0.35; v[1] -= z * o * 0.35; }
    });
  }
  return finishGrid(V, quads);
}
/** Cells, neighbours, and the ring of cells around each vertex. */
function finishGrid(V, quads) {
  const ek = (a, b) => a < b ? a + '_' + b : b + '_' + a, around = V.map(() => []);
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
/** Keeps the triangles inside an outline, without any two parts that only touch at a corner. */
function carve(faces, V, d) {
  let keep = faces.filter(f => d((V[f[0]][0] + V[f[1]][0] + V[f[2]][0]) / 3, (V[f[0]][1] + V[f[1]][1] + V[f[2]][1]) / 3) < -0.35);
  for (let again = true; again;) {
    again = false; const at = new Map(); keep.forEach(f => f.forEach(v => (at.get(v) || at.set(v, []).get(v)).push(f)));
    for (const [v, fs] of at) { const fans = []; for (const f of fs) { const join = fans.filter(q => q.some(o => o.filter(a => f.includes(a)).length > 1)); const one = [f, ...join.flat()]; join.forEach(q => fans.splice(fans.indexOf(q), 1)); fans.push(one); } if (fans.length > 1) { fans.sort((a, b) => b.length - a.length); const drop = new Set(fans.slice(1).flat()); keep = keep.filter(f => !drop.has(f)); again = true; break; } }
  }
  return keep;
}
const areaOf = P => { let n = 0; for (let x = -19; x < 19; x += 0.25) for (let z = -19; z < 19; z += 0.25) if (P.d(x, z) < 0) n++; return n / 16; };
const grids = [];
/** The grid of a plot, made the first time it is wanted. */
const gridOf = p => grids[p] || (grids[p] = findable(makeGrid(20261 + p, p)));
/** Notes which cells are near which spot, so that a point finds its cell quickly. */
function findable(g) {
  const near = g.near = new Map();
  for (const c of g.cells) { const xs = c.p.map(q => q[0]), zs = c.p.map(q => q[1]); for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) for (let z = Math.floor(Math.min(...zs)); z <= Math.max(...zs); z++) { const k = x * 64 + z; (near.get(k) || near.set(k, []).get(k)).push(c); } } return g;
}
let GRID = gridOf(0), CELLS = GRID.cells, N = CELLS.length;
const plotHooks = [];
/** Everything that is kept per cell is made again when the plot changes. */
const onPlot = f => { plotHooks.push(f); f(); };
function usePlot(p) { PLOT = p; GRID = gridOf(p); CELLS = GRID.cells; N = CELLS.length; PLOT_R = PLOTS[p].r; HALF = p ? 18.4 : 14.4; SPAN = p ? 38 : 30; }
function setPlot(p) { usePlot(p); plotHooks.forEach(f => f()); }
/** Runs something as if another plot were in use. Only for work that leaves the town alone. */
function withPlot(p, f) { const was = PLOT; if (p === was) return f(); usePlot(p); try { return f(); } finally { usePlot(was); } }

/** The cell under a point on the ground, or -1. */
function cellAt(x, z) {
  for (const c of GRID.near.get(Math.floor(x) * 64 + Math.floor(z)) || []) {
    if (c.e.every(e => (x - e.mx) * e.nx + (z - e.mz) * e.nz <= 0)) return c.id;
  }
  return -1;
}

// ---------------------------------------------------------------- town state
const BARE = 0, STREET = 1, LIQUID = 2, GARDEN = 3, BRIDGE = 4;
let ground;                                             // what is painted on the floor
let blocks;                                             // blocks[cell][storey] = {s: kit, c: colour, q: order, b: born}
let gBorn, gSeq;                                        // when each floor was painted, and in what order
let floor;                                              // ground plus the gardens that courtyards grow by themselves
let court;                                              // 2 = the middle of a courtyard, 1 = the rest of it
let seq = 1;
const MAXLAND = 4;
let land;                                               // storeys of earth under each cell
let stairs;                                             // the side a street climbs, or -1
onPlot(() => { ground = new Uint8Array(N); blocks = Array.from({ length: N }, () => []); gBorn = new Float32Array(N).fill(-99); gSeq = new Int32Array(N); floor = new Uint8Array(N); court = new Uint8Array(N); land = new Uint8Array(N); stairs = new Int8Array(N).fill(-1); });
const earth = (c, L) => c >= 0 && L >= 0 && L < land[c];
/** Is there a piece standing on the ground here? */
const housed = c => c >= 0 && !!blocks[c][land[c]];
const filled = (c, L) => c >= 0 && L >= 0 && (L < land[c] || !!blocks[c][L]);
/** Filled by an ordinary piece. Secret pieces take up room but do not join on to anything. */
const solid = (c, L) => c >= 0 && L >= 0 && !!blocks[c][L] && blocks[c][L].x === undefined;
const rooted = c => c >= 0 && solid(c, land[c]);
const topOf = c => Math.max(blocks[c].length, land[c]);
const heightOf = c => { let h = blocks[c].length; while (h && !blocks[c][h - 1]) h--; return h; }, tallOf = c => Math.max(0, heightOf(c) - land[c]);

/** Finds pockets of floor walled in on all sides. They turn into courtyards. */
function findCourts() {
  const seen = new Uint8Array(N), changed = [], of = floor.slice(), oc = court.slice();
  floor.set(ground); court.fill(0);
  for (let i = 0; i < N; i++) {
    if (seen[i] || rooted(i)) continue; const l = land[i];
    const area = [i]; let open = false; seen[i] = 1;
    for (let k = 0; k < area.length; k++) for (const n of CELLS[area[k]].n) {
      if (n < 0) { open = true; continue; }
      if (land[n] !== l) { if (!solid(n, l)) open = true; continue; }
      if (!seen[n] && !rooted(n)) { seen[n] = 1; area.push(n); }
    }
    if (open || area.length > 9) continue;
    const mx = area.reduce((s, a) => s + CELLS[a].x, 0) / area.length, mz = area.reduce((s, a) => s + CELLS[a].z, 0) / area.length;
    const dry = area.filter(a => !housed(a)).filter(a => ground[a] === BARE || ground[a] === GARDEN || ground[a] === STREET);
    dry.forEach(a => { court[a] = 1; if (ground[a] === BARE) floor[a] = GARDEN; });
    if (dry.length) court[dry.reduce((b, a) => Math.hypot(CELLS[a].x - mx, CELLS[a].z - mz) < Math.hypot(CELLS[b].x - mx, CELLS[b].z - mz) ? a : b)] = 2;
  }
  for (let i = 0; i < N; i++) if (of[i] !== floor[i] || oc[i] !== court[i]) changed.push(i);
  return changed;
}
