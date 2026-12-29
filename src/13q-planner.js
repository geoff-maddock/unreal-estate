// ---------------------------------------------------------------- a whole town from a few rough wishes
// planTown takes a world, a set of wishes and a number, and gives back a plan like
// any other: the same wishes and number always give the same town. Shares are
// counted out, not left to chance: "a third of the land is water" is a third of the
// land on every plot, because the wettest cells are picked in order until there
// are enough of them.
const LAYS = [
  { id: 'old', name: 'Old town', text: 'A ring road, a high street, and everything else where it fitted.' },
  { id: 'grid', name: 'Grid', text: 'Straight streets and square blocks. Somebody had a ruler.' },
  { id: 'lanes', name: 'Winding lanes', text: 'Streets that follow the ground and take their time.' },
  { id: 'spokes', name: 'Spokes', text: 'Every road leads to the middle, whether you like it or not.' },
  { id: 'villages', name: 'Villages', text: 'A few small places with fields between them.' },
];
/** Each wish runs from 0 to 100, with a word for either end. */
const WISHES = [
  ['size', 'Size', 'Hamlet', 'All of it'], ['crowd', 'Crowding', 'Roomy', 'Packed'], ['tall', 'Height', 'Cottages', 'Towers'], ['water', 'Water', 'Dry', 'Mostly water'],
  ['green', 'Greenery', 'Bare', 'Overgrown'], ['hills', 'Hills', 'Flat', 'Steep'], ['odd', 'Strangeness', 'Ordinary', 'Unwell'], ['stuff', 'Clutter', 'Tidy', 'Everywhere'],
];
const PIECES = 2200;                  // as many storeys as the busiest starting town
const PALS = [['one', 'One colour'], ['few', 'A few colours'], ['all', 'Every colour']];
const WISH0 = { lay: 'old', size: 70, crowd: 65, tall: 35, water: 25, green: 40, hills: 25, odd: 30, stuff: 35, plot: 0, pal: 'few', mixed: false };
/** Ready-made sets of wishes, to start from. */
const IDEAS = [
  { name: 'Fishing village', w: { lay: 'lanes', size: 45, crowd: 60, tall: 8, water: 70, green: 35, hills: 45, odd: 15, stuff: 45, pal: 'all' } },
  { name: 'Megacity', w: { lay: 'grid', size: 100, crowd: 95, tall: 92, water: 8, green: 8, hills: 0, odd: 35, stuff: 55, pal: 'few' } },
  { name: 'Garden suburb', w: { lay: 'spokes', size: 90, crowd: 35, tall: 10, water: 12, green: 90, hills: 15, odd: 10, stuff: 40, pal: 'few' } },
  { name: 'Canal town', w: { lay: 'grid', size: 85, crowd: 85, tall: 34, water: 55, green: 15, hills: 0, odd: 20, stuff: 40, pal: 'all' } },
  { name: 'Hill fort', w: { lay: 'old', size: 60, crowd: 85, tall: 48, water: 15, green: 45, hills: 100, odd: 20, stuff: 25, pal: 'one' } },
  { name: 'Fever dream', w: { lay: 'lanes', size: 85, crowd: 60, tall: 60, water: 35, green: 50, hills: 60, odd: 100, stuff: 80, pal: 'all', mixed: true } },
];
/** Wishes as they should be, whatever was handed in. */
function cleanWish(w) {
  const o = { ...WISH0 }; if (!w || typeof w !== 'object') return o; for (const [k] of WISHES) if (Number.isFinite(+w[k])) o[k] = clamp(Math.round(+w[k]), 0, 100);
  if (LAYS.some(q => q.id === w.lay)) o.lay = w.lay; if (PALS.some(q => q[0] === w.pal)) o.pal = w.pal; if (PLOTS[w.plot]) o.plot = +w.plot; o.mixed = !!w.mixed; return o;
}
/** The first few of a list, lowest score first. */
const firstOf = (list, score, many) => list.map(c => [score(c), c]).sort((a, b) => a[0] - b[0]).slice(0, Math.max(0, Math.round(many))).map(q => q[1]);

/** Says how far a cell is from the nearest street of a layout, in cells and a bit. The middle of the street is 0. */
function streetPlan(lay, seed, R, home, reach) {
  const W = (x, z) => [x + (noise2(x * 0.2 + seed, z * 0.2, 41) - 0.5) * 2.2, z + (noise2(x * 0.2, z * 0.2 + seed, 42) - 0.5) * 2.2], a = R() * TAU, big = PLOT_R > 14.5 ? 1.2 : 1;
  const line = (x, z, X, Z, an) => Math.abs(-Math.sin(an) * (x - X) + Math.cos(an) * (z - Z));
  const loop = (x, z) => PLOT > 1 ? Math.abs(-plotD(x, z) - LOOPS[PLOT]) : 99;
  if (lay === 'grid') {
    // blocks are three cells deep and four or five long, and now and then two of them are one
    const p = 4.3, q = 4.3 + 1.1 * Math.floor(R() * 3), o1 = R() * p, o2 = R() * q, U = (x, z) => (x - home.x) * Math.cos(a) + (z - home.z) * Math.sin(a) + o1, way = (x, z) => { const u = U(x, z), v = -(x - home.x) * Math.sin(a) + (z - home.z) * Math.cos(a) + o2, i = Math.round(u / p), j = Math.round(v / q), k = Math.floor(v / q); return Math.min(rand(i, k, seed, 43) < 0.16 ? 9 : Math.abs(u - i * p), Math.abs(v - j * q)); };
    // canals run behind the houses, so every other row has a back door on the water
    way.canal = (x, z) => { const t = U(x, z) / p, k = Math.floor(t); return Math.abs(t - k - 0.5) * p + (k & 1 ? 0.5 : 0); }; return way;
  }
  if (lay === 'lanes') {
    // the lines where a smooth field crosses a few heights, like the contours on a map
    const f = (x, z) => (noise2(x * 0.115 + seed * 1.7, z * 0.115, 44) + 0.32 * noise2(x * 0.27, z * 0.27 + seed, 45)) * 4.4; return (x, z) => { const v = f(x, z), e = 0.2, s = Math.hypot(f(x + e, z) - v, f(x, z + e) - v) / e, [X, Z] = W(x, z); return Math.min(Math.abs(v - Math.round(v)) / Math.max(0.3, s), line(X, Z, home.x, home.z, a)); };
  }
  if (lay === 'spokes') {
    const n = 5 + Math.floor(R() * 3), X0 = PLOT === 2 ? 0 : home.x, Z0 = PLOT === 2 ? 0 : home.z, r1 = 3.2 * big; return (x, z) => { const d = Math.hypot(x - X0, z - Z0), t = (Math.atan2(z - Z0, x - X0) - a) / TAU * n, off = Math.abs(t - Math.round(t)) / n * TAU, ray = d < 1.6 ? 0 : off < 1.2 ? d * Math.sin(off) : 9; return Math.min(ray, loop(x, z), ...[1, 2.15, 3.4].map(k => Math.abs(d - r1 * k))); };
  }
  if (lay === 'villages') {
    // each has a green with a lane round it, and the nearest ones are joined by a road
    const at = [home], most = 3 + Math.floor(R() * 2) + (PLOT ? 1 : 0); const free = CELLS.filter(c => -plotD(c.x, c.z) > 2.6 && reach.has(c.id)).sort((p, q) => rand(p.id, seed, 46) - rand(q.id, seed, 46)); for (const c of free) if (at.length < most && at.every(o => Math.hypot(o.x - c.x, o.z - c.z) > 7.4)) at.push(c);
    const roads = at.slice(1).map((c, i) => [c, at.slice(0, i + 1).reduce((p, q) => Math.hypot(p.x - c.x, p.z - c.z) <= Math.hypot(q.x - c.x, q.z - c.z) ? p : q)]), way = (x, z) => { const near_ = Math.min(...at.map(c => Math.hypot(x - c.x, z - c.z))), [X, Z] = W(x, z); let d = Math.abs(near_ - 1.75); for (const [p, q] of roads) if (near_ > 1.75) d = Math.min(d, rope(X, Z, [p.x, p.z], [q.x, q.z], 0)); return d; }; way.at = at; return way;
  }
  const r = (5.4 + R() * 1.8) * (PLOT === 1 ? 1.25 : 1), b = a + 1.25 + R() * 0.4; return (x, z) => { const [X, Z] = W(x, z), d = Math.hypot(x - home.x, z - home.z); return Math.min(PLOT > 1 ? loop(x, z) : Math.abs(d - r), line(X, Z, home.x, home.z, a), d > r * 0.9 ? line(X, Z, home.x, home.z, b) : 9, d < 1.3 ? 0 : 9); };
}

/** Draws up a whole town. */
function planTown(e, wish, seed) { const w = cleanWish(wish); return withPlot(w.plot, () => drawPlan(e, w, seed)); }
function drawPlan(e, w, seed) {
  const R = rng(seed * 193 + e * 7 + 11), T = Object.fromEntries(WISHES.map(([k]) => [k, w[k] / 100])), g = new Uint8Array(N), b = CELLS.map(() => []), l = new Uint8Array(N), f = new Uint8Array(N), inland = CELLS.map(c => -plotD(c.x, c.z)), wob = (c, k, s) => noise2(c.x * s + seed * 1.3, c.z * s - seed * 0.7, 50 + k);
  // where it started: the part of the plot that is furthest from any edge
  const home = CELLS.reduce((p, c) => Math.min(inland[c.id], 10.5) + rand(c.id, seed, 49) * 1.4 > Math.min(inland[p.id], 10.5) + rand(p.id, seed, 49) * 1.4 ? c : p, CELLS[0]);
  // the town reaches as many cells as it should, nearest first
  const far = c => Math.hypot(c.x - home.x, c.z - home.z) + (wob(c, 0, 0.3) - 0.5) * 3.4, order = firstOf(CELLS, far, N), rank = new Float32Array(N); order.forEach((c, i) => { rank[c.id] = i / (N * mix(0.1, 1.02, T.size)); }); const reach = new Set(order.filter(c => rank[c.id] <= 1).map(c => c.id)), town = c => reach.has(c.id);
  const way = streetPlan(w.lay, seed, R, home, reach), lane = CELLS.map(c => PLOT === 5 && Math.min(rope(c.x, c.z, ISLES[0], ISLES[1], 0.7), rope(c.x, c.z, ISLES[1], ISLES[2], 0.7)) < 0 ? 0 : way(c.x, c.z)), centre = c => way.at ? Math.min(...way.at.map(q => Math.hypot(q.x - c.x, q.z - c.z))) : 0;

  // ---- water: a river, a shore, some ponds, or canals between the blocks
  if (w.water > 2) {
    const form = w.lay === 'grid' && T.water > 0.3 ? 3 : Math.floor(R() * 3), a = R() * TAU, off = (R() - 0.5) * PLOT_R * 0.7, ca = Math.cos(a), sa = Math.sin(a), bend = 0.25 + R() * 0.15, amp = 1.2 + R() * 1.6, river = c => Math.abs(-(c.x - home.x) * sa + (c.z - home.z) * ca - off - Math.sin(((c.x - home.x) * ca + (c.z - home.z) * sa) * bend + seed) * amp);
    const wet_ = [river, c => -(c.x * ca + c.z * sa) + (wob(c, 1, 0.22) - 0.5) * 6, c => wob(c, 2, 0.21) * 9 + river(c) * 0.12, c => Math.min(river(c) * 0.55, way.canal ? way.canal(c.x, c.z) : 9)][form];
    for (const c of firstOf(CELLS, c => wet_(c) + rand(c.id, seed, 51) * 0.2, N * 0.5 * T.water)) g[c.id] = LIQUID;
  }
  // ---- streets, and bridges where one gets to the other side
  const kerb = 0.6; for (const c of CELLS) { if (lane[c.id] > kerb || !town(c) && !(way.at && T.size > 0.2) || inland[c.id] < 1.3 && PLOT !== 5) continue; g[c.id] = g[c.id] ? BRIDGE : STREET; }
  // no street is a car park: whatever has street on every side of it goes back to being a plot
  if (w.lay !== 'spokes') for (const c of CELLS.slice().sort((p, q) => rand(p.id, seed, 48) - rand(q.id, seed, 48))) if (g[c.id] === STREET && lane[c.id] > 0.12 && c.ring.length > 8 && c.ring.filter(i => i === c.id || roadOf(i, g)).length >= (w.lay === 'lanes' ? 7 : 9)) g[c.id] = 0;
  const seen = new Set(); for (const c of CELLS) { if (g[c.id] !== BRIDGE || seen.has(c.id)) continue; const run = flood([c.id], (_, n) => g[n] === BRIDGE, N); run.forEach(i => seen.add(i)); const ends = []; for (const i of run) for (const n of CELLS[i].n) if (n >= 0 && g[n] === STREET && ends.every(m => Math.hypot(CELLS[m].x - CELLS[n].x, CELLS[m].z - CELLS[n].z) > 1.8)) ends.push(n); const long = run.length > 9 && T.water > 0.55; if (ends.length < 2 && run.length > 3 || !ends.length || long && rand(c.id, seed, 52) < 0.5) run.forEach(i => { g[i] = LIQUID; }); }
  // a street nobody can get to is a garden path to nowhere, so it goes
  for (let k = 0; k < 2; k++) for (const c of CELLS) if (g[c.id] === STREET && !c.n.some(n => n >= 0 && roadOf(n, g))) g[c.id] = 0;

  // ---- parks, houses and the country round them
  const land_ = CELLS.filter(c => !g[c.id]), inside = land_.filter(town), byStreet = c => c.n.some(n => n >= 0 && g[n] === STREET);
  for (const c of inside) if (way.at && centre(c) < 1.3) g[c.id] = GARDEN;
  for (const c of firstOf(inside.filter(c => !g[c.id]), c => wob(c, 3, 0.42) + rand(c.id, seed, 53) * 0.25 + (byStreet(c) ? 0.12 : 0), inside.length * 0.5 * Math.pow(T.green, 1.3))) g[c.id] = GARDEN;
  const lots = inside.filter(c => !g[c.id]), built = new Set(firstOf(lots, c => wob(c, 4, 0.5) * 0.5 + rand(c.id, seed, 54) * 0.6 + (byStreet(c) ? 0 : 0.45) + Math.min(1, rank[c.id]) * 0.35 + (way.at ? Math.max(0, centre(c) - 3.4) * 0.5 : 0) + (inland[c.id] < 0.8 ? 0.3 : 0), Math.max(3, lots.length * mix(0.16, 1, T.crowd) * (way.at ? 0.72 : 1))).map(c => c.id));
  for (const c of CELLS) if (!g[c.id] && !built.has(c.id) && rand(c.id, seed, 55) * 0.5 + wob(c, 5, 0.3) * 0.7 < T.green * 1.15) g[c.id] = GARDEN;

  // ---- who lives where: colours in patches, other worlds and factions in quarters
  const main = Math.floor(R() * 8), pals = w.pal === 'one' ? [main] : w.pal === 'few' ? [main, (main + 1 + Math.floor(R() * 3)) % 8, (main + 4) % 8, (main + 6) % 8] : [0, 1, 2, 3, 4, 5, 6, 7].map(i => (i * 3 + main) % 8), patch = (c, k, s, n) => Math.min(n - 1, Math.floor(clamp((wob(c, k, s) - 0.5) * 1.5 + 0.5, 0, 0.999) * n));
  const camps = [0, 1, 2, 3].map(i => { const q = i / 4 * TAU + R() * 1.2, r = (4 + R() * 5) * PLOT_R / 14; return [Math.cos(q) * r, Math.sin(q) * r, 1 + (Math.floor(rand(seed, 0, 56) * 6) + i * 2 + (i > 2 ? 1 : 0)) % 6]; }), turf = c => { let d = 4.8, t = 0; for (const [x, z, i] of camps) { const q = Math.hypot(c.x - x, c.z - z); if (q < d) { d = q; t = i; } } return t; };
  const abroad = [1, 2, 3, 4].map(i => (e + i) % 5).sort((p, q) => rand(p, seed, 57) - rand(q, seed, 57)), from = c => { if (!w.mixed) return e; const v = wob(c, 6, 0.21); return v > 0.68 ? abroad[0] : v < 0.33 ? abroad[1] : Math.abs(v - 0.5) < 0.03 ? abroad[2] : e; };
  const look = c => { const s = from(c), p = w.pal === 'all' ? pals[Math.floor(rand(Math.round(c.x / 2.1 + wob(c, 7, 0.6)), Math.round(c.z / 2.1 + wob(c, 8, 0.6)), seed, 58) * 8)] : pals[patch(c, 7, 0.24, pals.length)], t = s === 4 ? turf(c) : 0, v = wob(c, 9, 0.55) + rand(p, seed, 59) * 0.25, k = v > 1.02 - T.odd * 0.42 ? 1 + Math.floor(rand(p, seed + Math.round(c.x / 5) * 9 + Math.round(c.z / 5), 60) * 6) : 0; return { s, c: p, ...(t ? { t } : {}), ...(k ? { k } : {}) }; };

  // ---- how tall: a skyline that rises towards the middle, with a few that went further
  const spires = new Set(firstOf(CELLS.filter(c => built.has(c.id)), c => rand(c.id, seed, 61) + rank[c.id] * 0.5, N).reduce((out, c) => { if (out.length < Math.round(mix(1, 13, T.tall) * mix(0.35, 1, T.size) * PLOT_R / 14) && out.every(o => Math.hypot(o.x - c.x, o.z - c.z) > 3.6)) out.push(c); return out; }, []).map(c => c.id));
  const high = new Map(); for (const c of CELLS) { if (!built.has(c.id)) continue; const mid = 1 - Math.min(1, way.at ? centre(c) / 5 : rank[c.id]), v = clamp((wob(c, 10, 0.34) - 0.5) * 1.5 + 0.5); let h = 1 + (v * v * 1.5 + mid * 0.8 + rand(c.id, seed, 62) * 0.5) * (0.35 + 3.9 * Math.pow(T.tall, 1.5)); if (spires.has(c.id)) h += 1 + T.tall * 7 * (0.6 + 0.4 * rand(c.id, seed, 63)); if (e === 1) h *= 1.15; high.set(c.id, clamp(h, 1, MAXL - 1)); }
  // a computer can only draw so many storeys, so on a big plot the ordinary houses stay lower
  const sum = [...high.values()].reduce((p, q) => p + q - 1, 0), thrift = Math.min(1, Math.max(0.2, (PIECES - high.size) / Math.max(1, sum)));
  for (const [i, v] of high) { const c = CELLS[i], h = Math.floor(1 + (v - 1) * (spires.has(i) ? 1 : thrift)), q = look(c), hollow = h > 2 && !spires.has(i) && rand(i, seed, 64) < T.odd * 0.34; for (let L = 0; L < h; L++) b[i].push(!L && hollow ? null : { ...q }); }
  yardsAndGates(g, b, e, seed, spires, Math.round(mix(1, 4, T.crowd)), Math.round(mix(1, 5, T.tall)));

  // ---- hills: the highest part of a smooth field, a step at a time
  if (w.hills > 2) {
    const a = R() * TAU, rise = c => wob(c, 11, 0.13) + 0.25 * wob(c, 12, 0.3) + 0.012 * (c.x * Math.cos(a) + c.z * Math.sin(a)) - (w.lay === 'old' ? rank[c.id] * 0.22 : 0), dry = CELLS.filter(c => g[c.id] !== LIQUID && g[c.id] !== BRIDGE); for (const share of [0.6, 0.38, 0.2, 0.08].map((v, i) => v * clamp(T.hills * 1.35 - i * 0.24))) for (const c of firstOf(dry, c => -rise(c), dry.length * share)) l[c.id]++;
    for (let i = 0; i < 6; i++) for (const c of CELLS) if (g[c.id] === STREET) for (const n of c.n) if (n >= 0 && roadOf(n, g) && l[c.id] > l[n] + 1) l[c.id] = l[n] + 1;
    for (const c of CELLS) if (l[c.id] && b[c.id].length) b[c.id] = [...Array(l[c.id]).fill(null), ...b[c.id].slice(0, MAXL - l[c.id])];
  }

  // ---- what the ground is made of: two or three sorts of each, in patches
  for (const t of [GARDEN, STREET, LIQUID]) { const own = [], any = []; FLOORS.forEach((F, i) => { if (F && F.f === t) (F.w === undefined ? any : F.w === e || w.mixed && abroad.slice(0, 2).includes(F.w) ? own : []).push(i); }); const pick = (list, k, n) => list.slice().sort((p, q) => rand(p, seed, k) - rand(q, seed, k)).slice(0, n), tame = pick(any.filter(i => !FLOORS[i].does), 65, 2), wild = [...pick(own, 66, 3), ...pick(any.filter(i => FLOORS[i].does), 67, 1)], mostly = t === STREET ? 0.6 : 1;
    for (const c of CELLS) { if (g[c.id] !== t) continue; const v = wob(c, 13 + t, 0.27), r = rand(c.id, seed, 68); if (rank[c.id] < 1.2 && r < 0.92 && v < T.odd * 0.78 * mostly) f[c.id] = wild[Math.floor(wob(c, 20 + t, 0.2) * 1.4 * wild.length) % wild.length]; else if (tame.length && v > 0.66 - T.green * 0.14) f[c.id] = tame[wob(c, 24, 0.3) > 0.5 ? 0 : tame.length - 1]; } }

  // ---- and what gets left lying about
  const d = [], many = Math.round(Math.pow(T.stuff, 1.2) * 62 * clamp(reach.size / 420, 0.3, 1.2)), worlds = w.mixed ? [e, e, abroad[0], abroad[1]] : [e], put = worlds.map(k => putter(k, { g, b, l, f, d }, R, 88)), sorts = worlds.map(k => PROPS.filter(p => p.s === k && !p.wall && !p.pic).sort((p, q) => rand(p.r * 100, seed, p.name.length) - rand(q.r * 100, seed, q.name.length)).slice(0, 4 + Math.round(T.odd * 8))), floor = CELLS.filter(c => rank[c.id] < 1.1 && !b[c.id].length && g[c.id] !== LIQUID && g[c.id] !== BRIDGE);
  for (let i = 0, n = 0; floor.length && i < many * 9 && n < many; i++) { const k = Math.floor(R() * worlds.length), c = floor[Math.floor(R() * floor.length)], p = sorts[k][Math.floor(Math.pow(R(), 1.4) * sorts[k].length)]; if (p && put[k](p.name, c.x + (R() - 0.5) * 0.5, c.z + (R() - 0.5) * 0.5, 0.75 + R() * 0.5, R() * TAU)) n++; }
  const plan = { env: e, plot: PLOT, g: [...g], b, l, f, d: [...d, ...hangPictures(e, seed, { g, b, l }, Math.round(T.stuff * 5))] }; if (T.odd > 0.6) wakeSome(plan, seed, Math.round((T.odd - 0.6) * 9)); return plan;
}
/** Whether a cell of a town that is still a plan can be walked along. */
function roadOf(i, g) { return i >= 0 && (g[i] === STREET || g[i] === BRIDGE); }
/** Mutates a few structures of a plan, the way the Mutate button would. */
function wakeSome({ b, l }, seed, many) {
  const is = (i, k) => b[i][k] && b[i][k].x === undefined, touch_ = (p, q) => { for (let k = Math.min(b[p].length, b[q].length) - 1; k >= 0; k--) if (is(p, k) && is(q, k) && b[p][k].c === b[q][k].c && b[p][k].s === b[q][k].s) return true; return false; }, seen = new Set(), all = []; for (const c of CELLS) { if (seen.has(c.id) || !b[c.id].length) continue; const run = flood([c.id], touch_, 90); run.forEach(i => seen.add(i)); if (run.length < 26) all.push(run); }
  const at = []; for (const run of all.sort((p, q) => rand(p[0], seed, 69) - rand(q[0], seed, 69))) { if (at.length >= many) break; const c = CELLS[run[0]]; if (at.some(q => Math.hypot(q.x - c.x, q.z - c.z) < 6)) continue; at.push(c); const h = Math.max(...run.map(i => b[i].length - l[i])), n = run.length, form = n < 3 && h < 4 ? 1 : h > 3 && n < 8 ? 2 : h < 3 ? 3 : 4, m = form + 8 * (1 + Math.floor(rand(c.id, seed, 70) * 3)); for (const i of run) for (const q of b[i]) if (q) q.m = m; }
}
/** What a plan comes to, in numbers. */
function sumPlan(p) { let homes_ = 0, tall = 0, pieces = 0; const wet_ = p.g.filter(v => v === LIQUID || v === BRIDGE).length; p.b.forEach((c, i) => { const n = c.filter(Boolean).length; if (n) homes_++; pieces += n; tall = Math.max(tall, c.length - (p.l ? p.l[i] : 0)); }); return { plots: homes_, tall, pieces, streets: p.g.filter(v => v === STREET || v === BRIDGE).length, wet: Math.round(wet_ / p.g.length * 100), things: p.d.length, top: p.l ? Math.max(...p.l) : 0 }; }
