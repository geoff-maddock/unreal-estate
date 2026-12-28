// ---------------------------------------------------------------- putting a cell together
const KITS = [PIT, SPRAWL, BLOOM, WRONG];
let env = 0;                       // which world we are standing in
let oddities = new Set();          // discoveries found while building the last batch
/** Everything standing on one cell, as raw geometry. */
function buildCell(id) {
  const c = CELLS[id], g = new Geo(), hgt = heightOf(id); let strings = 0;
  buildFloor(g, c);
  for (let L = 0; L < Math.max(hgt, 1) || L < MAXL && strings < 1 && L < hgt + 6; L++) {
    const b = blocks[id][L];
    if (!b) { if (L > 0) buildStrings(g, c, L); continue; }
    const kit = KITS[b.s], P = kit.colours[b.c], o = outline(c, L, kit.R), cr = n => rand(id, b.s * 7 + n, 5), top = !filled(id, L + 1), bottom = L > 0 && !filled(id, L - 1);
    g.pop = [c.x, L * H, c.z, b.b]; g.rnd = 0;
    const chief = top && depthOf(id, L) === 2 && c.ring.every(n => n === id || !filled(n, L) || filled(n, L + 1) || depthOf(n, L) < 2 || rand(n, 8) < rand(id, 8)), base = { chief, c, o, L, P, b, top, bottom, cr, odd: k => oddities.add(b.s + k) };
    for (let i = 0; i < 4; i++) if (o.open[i]) {
      let lo = L, hi = L; const bare = l => filled(id, l) && !filled(c.n[i], l); while (bare(lo - 1)) lo--; while (bare(hi + 1)) hi++;
      kit.wall(g, { ...base, i, gnd: L === 0 && c.n[i] >= 0 ? ground[c.n[i]] : -1, r: n => rand(id * 31 + i, L, n, b.s), blank: hi - lo + 1, blankL: L - lo });
    }
    if (top) kit.roof(g, { ...base, r: n => rand(id, L, Math.round(n * 100), 77) });
    if (bottom) {
      let drop = 1; while (L - drop > 0 && !filled(id, L - drop - 1)) drop++;
      kit.under(g, { ...base, drop, r: n => rand(id, L, n, 78) });
      for (let i = 0; i < 4; i++) if (filled(c.n[i], L - 1)) { const len = c.e[i].len, e = c.e[i]; g.M = (x, y, z) => { const t = 0.5 - x / len, a = c.p[i], q = c.p[(i + 1) % 4]; return [mix(a[0], q[0], t) - e.nx * z, L * H + y, mix(a[1], q[1], t) - e.nz * z]; }; g.edge = true; g.ub = 0; g.vb = 0; kit.corbel(g, len, P); offWall(g); }
      if (c.n.filter(n => filled(n, L - 1)).length >= 2 || c.n.every(n => !filled(n, L - 1))) oddities.add(b.s + (c.n.every(n => !filled(n, L - 1) && !filled(n, L)) ? 'float' : 'arch'));
    }
  }
  return g.done();
}
/** Chains, cables and vines between two walls that face each other over a gap. */
function buildStrings(g, c, L) {
  for (let i = 0; i < 2; i++) {
    const a = c.n[i], b = c.n[i + 2]; if (!filled(a, L) || !filled(b, L)) continue;
    const r = rand(c.id, L, i, 9); if (r > 0.62) continue; const k = blocks[a][L], K = KITS[k.s], A = c.e[i], B = c.e[i + 2], y = L * H + H * 0.86;
    g.pop = [c.x, y, c.z, Math.max(k.b, blocks[b][L].b)]; g.rnd = 0; K.string(g, [A.mx, y, A.mz], [B.mx, y, B.mz], r / 0.62, K.colours[k.c]); oddities.add(k.s + 'string');
  }
}
const wet = t => t === LIQUID || t === BRIDGE;
function buildFloor(g, c) {
  const id = c.id, kit = KITS[env], K = kit.groundCol, t = floor[id], r = n => rand(id, n, env, 41), built = filled(id, 0); g.M = null; g.edge = false; g.pop = [c.x, -0.2, c.z, gBorn[id]]; g.rnd = r(99);
  const type = n => n < 0 ? -1 : floor[n], wetV = v => GRID.around[v].some(k => !wet(floor[k])) || isRim(v);
  // the rim drops away into whatever is out there
  for (let i = 0; i < 4; i++) if (c.n[i] < 0) {
    const a = c.p[i], b = c.p[(i + 1) % 4], e = c.e[i], j = (x, y, z) => [x + (rand(Math.round(x * 90), Math.round(z * 90), Math.round(y * 9)) - 0.5) * 0.22, y, z + (rand(Math.round(z * 90), Math.round(x * 90), Math.round(y * 9)) - 0.5) * 0.22], w = wet(t) ? -0.12 : 0;
    const row = (y, f) => [0, 0.5, 1].map(q => { const x = mix(a[0], b[0], q), z = mix(a[1], b[1], q), l = Math.hypot(x, z); return j(x + x / l * f, y, z + z / l * f); });
    const top = [0, 0.5, 1].map(q => [mix(a[0], b[0], q), w, mix(a[1], b[1], q)]); g.paint(K.cliff, env === 1 ? M_.PANEL : env === 3 ? M_.STRIPE : M_.BASALT); g.patch([top, row(-0.35, 0.18), row(-0.9, 0.1), row(-1.7, 0.42)], [c.x - e.nx, -0.6, c.z - e.nz]);
    if (wet(t)) { g.paint(K.fluid, M_.FLUID); g.patch([top, row(-0.4, 0.3), row(-1.7, 0.5)], [c.x - e.nx, -0.6, c.z - e.nz], { smooth: true }); }
  }
  if (wet(t)) {
    g.paint(K.bank, M_.STONE); floorSheet(g, c, d => -0.34 * smooth(0, 0.5, d), 4, i => !wet(type(c.n[i])), wetV);
    g.paint(K.fluid, M_.FLUID); floorSheet(g, c, () => -0.115, 1, () => false, () => false);
    if (t === BRIDGE && !built) {
      const link = c.n.map(n => n >= 0 && (floor[n] === STREET || floor[n] === BRIDGE || floor[n] !== LIQUID)), hump = d => 0.07 + 0.17 * d;
      g.paint(K.deck, env === 0 ? M_.STONE : env === 1 ? M_.PANEL : env === 2 ? M_.SKIN : M_.STRIPE); floorSheet(g, c, hump, 3, i => type(c.n[i]) !== BRIDGE, v => GRID.around[v].some(k => floor[k] !== BRIDGE));
      for (let i = 0; i < 4; i++) { const e = c.e[i], a = c.p[i], b = c.p[(i + 1) % 4]; if (type(c.n[i]) !== LIQUID && c.n[i] >= 0) continue; g.M = null; g.paint(shade(K.deck, 0.7), M_.STONE); g.patch([[[a[0], 0.05, a[1]], [e.mx, 0.05, e.mz], [b[0], 0.05, b[1]]], [[a[0], -0.3, a[1]], [e.mx, -0.02, e.mz], [b[0], -0.3, b[1]]]], [c.x, 0, c.z]); onWall(g, c, { at: (i, x) => [mix(a[0], b[0], x), mix(a[1], b[1], x), e.nx, e.nz] }, i, 0); kit.rail(g, e.len); offWall(g); }
      if (link.filter(Boolean).length) oddities.add(env + 'bridge');
    }
    return;
  }
  const [col, mat] = t === STREET ? K.street : t === GARDEN ? K.garden : K.bare; g.paint(shade(col, 0.94 + 0.12 * r(0)), mat);
  const h = built ? () => 0 : t === GARDEN ? (d, x, z) => 0.02 + 0.09 * smooth(0, 1, d) * (0.5 + noise2(x * 1.5, z * 1.5, 3)) : t === STREET ? () => 0.012 : (d, x, z) => 0;
  floorSheet(g, c, h, t === GARDEN && !built ? 3 : 1, i => type(c.n[i]) !== GARDEN, v => GRID.around[v].some(k => floor[k] !== GARDEN));
  if (built) return;
  if (t === STREET) {
    for (let i = 0; i < 4; i++) { const n = c.n[i], q = type(n); if (q === STREET || q === BRIDGE || filled(n, 0)) continue; const e = c.e[i], len = onWall(g, c, { at: (_, x) => { const a = c.p[i], b = c.p[(i + 1) % 4]; return [mix(a[0], b[0], x), mix(a[1], b[1], x), e.nx, e.nz]; } }, i, 0); g.paint(K.kerb, env === 2 ? M_.SKIN : M_.STONE); g.box(-len / 2, len / 2, 0, 0.055, -0.07, 0.005); offWall(g); if (rand(id, i, 12) < 0.3) kit.lamp(g, mix(c.x, e.mx, 0.86), mix(c.z, e.mz, 0.86), r); }
    if (court[id] === 2) { kit.court(g, c, r); oddities.add(env + 'court'); }
  } else if (t === GARDEN) {
    if (court[id] === 2) { kit.court(g, c, r); oddities.add(env + 'court'); }
    else { const n = 2 + Math.floor(r(3) * 3), a0 = r(4) * TAU; for (let k = 0; k < n; k++) { const a = a0 + k / n * TAU, d = 0.12 + 0.15 * r(5 + k); kit.plant(g, c.x + Math.cos(a) * d, c.z + Math.sin(a) * d, q => rand(id, q, k, 60 + env), c); } g.M = null; }
  } else kit.scatter(g, c, q => rand(id, q, env, 88));
}
