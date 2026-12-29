// ---------------------------------------------------------------- putting a cell together
const KITS = [PIT, SPRAWL, BLOOM, WRONG, GAMMA];
let env = 0;                       // which world we are standing in
let oddities = new Set();          // discoveries found while building the last batch
const TOWN_HOOKS = plotHooks.length; // the hooks so far only make empty lists, so they can be run for a grid that is not the town's
/** Builds something on another grid with all the rules of a town, then puts the town back as it was. Hand it a place it gave you before to carry on there. */
function elsewhere(g, half, f, place) {
  const look = () => [GRID, CELLS, N, PLOT, PLOT_R, HALF, SPAN, wards, grown, ground, blocks, gBorn, gSeq, floor, court, land, stairs, creepK, creepS, bends, nextSide, prevSide, merged, props, kinds, moodK, moodS, turf, oddities, fires, cellGeo, VS];
  const go = q => { [GRID, CELLS, N, PLOT, PLOT_R, HALF, SPAN, wards, grown, ground, blocks, gBorn, gSeq, floor, court, land, stairs, creepK, creepS, bends, nextSide, prevSide, merged, props, kinds, moodK, moodS, turf, oddities, fires, cellGeo, VS] = q; rimMemo.clear(); indexProps(); }, was = look();
  try { if (place) go(place); else { GRID = g; CELLS = g.cells; N = CELLS.length; PLOT = 0; HALF = PLOT_R = half; SPAN = half * 2; bends = []; props = []; oddities = new Set(); fires = []; cellGeo = []; VS = HALF * 2 / VX; for (let i = 0; i < TOWN_HOOKS; i++) plotHooks[i](); } f(); return look(); } finally { go(was); }
}
/** Everything standing on one cell, as raw geometry. */
function buildCell(id) {
  const c = CELLS[id], g = new Geo(), hgt = heightOf(id), away = !carving && grown[id] && grown[id].trip; let strings = 0;
  const G = land[id]; fireLog = []; buildFloor(g, c); if (!housed(id) && !(wet(floor[id]))) spill(g, c); buildCliffs(g, c, KITS[env].groundCol); if (stairs[id] >= 0) buildStair(g, c, KITS[env].groundCol); g.M = null; g.edge = false;
  if (G) { for (let i = 1; i < g.p.length; i += 3) g.p[i] += G * H; for (let i = 1; i < g.o.length; i += 4) g.o[i] += G * H; for (let i = 1; i < g.lights.length; i += 7) g.lights[i] += G * H; for (const f of fireLog) f[1] += G * H; }
  const feet = g.p.length / 3, dim = g.lights.length / 7;
  if (away) nestOn(g, c, grown[id]); else for (let L = G; L < Math.max(hgt, G + 1) || L < MAXL && strings < 1 && L < hgt + 6; L++) {
    const b = blocks[id][L];
    if (!b) { if (L > G) buildStrings(g, c, L); continue; }
    if (b.x !== undefined) { buildSecret(g, c, L, b); continue; }
    const kit = kitOf(b), P = kit.colours[b.c], o = outline(c, L, kit.R), cr = n => rand(id, b.s * 7 + n, 5), top = !solid(id, L + 1), bottom = L > G && !solid(id, L - 1);
    g.pop = [c.x, L * H, c.z, b.b]; g.rnd = 0;
    const chief = top && depthOf(id, L) === 2 && c.ring.every(n => n === id || !solid(n, L) || solid(n, L + 1) || depthOf(n, L) < 2 || rand(n, 8) < rand(id, 8)), base = { low: L === G, chief, c, o, L, P, b, top, bottom, cr, odd: k => oddities.add(b.s + k) };
    for (let i = 0; i < 4; i++) if (o.open[i]) {
      let lo = L, hi = L; const bare = l => solid(id, l) && !solid(c.n[i], l); while (bare(lo - 1)) lo--; while (bare(hi + 1)) hi++;
      if (L === G && b.o && streety(c.n[i]) && land[c.n[i]] === G) { const len = onWall(g, c, o, i, L); GATES[b.s](g, { ...base, r: n => rand(id * 31 + i, L, n, b.s) }, len / 2); offWall(g); continue; }
      const kind = b.k && HOUSES[b.k], wide = mergeOf(id, i, L), k_ = { ...base, plain: !!wide || !!(kind && kind.wall), i, gnd: L === G && c.n[i] >= 0 && land[c.n[i]] === G ? ground[c.n[i]] : -1, r: n => rand(id * 31 + i, L, n, b.s), blank: hi - lo + 1, blankL: L - lo, ...(b.p && b.p[i] !== undefined && !(kind && kind.wall) ? pinned(base, b, id, i, L) : {}) }; kit.wall(g, k_); if (kind && kind.wall) { const len = onWall(g, c, o, i, L); g.rnd = 0; kind.wall(g, k_, len / 2); offWall(g); } if (wide) { if (wide.m === id * 4 + i && wide.lo === L) buildWide(g, wide); continue; }
      const F = creepK[id]; if (F >= 0 && F !== b.s && L - G < 3) { const s = creepS[id] - (L - G) * 0.22; if (s > 0.12) { const len = onWall(g, c, o, i, L); g.rnd = 0; CREEPS[F].wall(g, len / 2, s, n => rand(id * 13 + i, L, n, F + 90), P); offWall(g); } }
      else if (moodK[id] && L - G < 3 && !(b.k && HOUSES[b.k].does === moodK[id])) { const m = MOODS[moodK[id]], s = moodS[id] * 1.25 - (L - G) * 0.12; if (m.wall && s > 0.1) { const len = onWall(g, c, o, i, L); g.rnd = 0; m.wall(g, len / 2, Math.min(1, s), n => rand(id * 17 + i, L, n, 93), P, b.s); offWall(g); } }
    }
    if (L === G && b.o) buildPassage(g, c, o, P, b.s);
    if (top && (filled(id, L + 1) || L === hgt - 1 && crowned(id))) flatSlab(g, c, o, L, P, 1); else if (top && b.k && HOUSES[b.k].roof) { g.rnd = 0; HOUSES[b.k].roof(g, { ...base, r: n => rand(id, L, n, 77) }, (L + 1) * H); g.M = null; g.edge = false; if (o.open.every(Boolean) && L - G >= 5) oddities.add(b.s + 'tower'); if (chief) oddities.add(b.s + 'plateau'); } else if (top) kit.roof(g, { ...base, r: n => rand(id, L, Math.round(n * 100), 77 + (b.p && b.p[4] !== undefined ? 1 + b.p[4] : 0)) });
    if (bottom && filled(id, L - 1)) flatSlab(g, c, o, L, P, -1); else if (bottom) {
      let drop = 1; while (L - drop > G && !filled(id, L - drop - 1)) drop++;
      kit.under(g, { ...base, drop, r: n => rand(id, L, n, 78) });
      for (let i = 0; i < 4; i++) if (solid(c.n[i], L - 1)) { const len = c.e[i].len, e = c.e[i]; g.M = (x, y, z) => { const t = 0.5 - x / len, a = c.p[i], q = c.p[(i + 1) % 4]; return [mix(a[0], q[0], t) - e.nx * z, L * H + y, mix(a[1], q[1], t) - e.nz * z]; }; g.edge = true; g.ub = 0; g.vb = 0; kit.corbel(g, len, P); offWall(g); }
      if (c.n.filter(n => solid(n, L - 1)).length >= 2 || c.n.every(n => !solid(n, L - 1))) oddities.add(b.s + (c.n.every(n => !solid(n, L - 1) && !solid(n, L)) ? 'float' : 'arch'));
    }
  }
  if (!carving) { buildProps(g, id); wardOn(g, id); } const own = [g.p.length / 3, 0, feet, dim]; if (!away) growOn(g, id); own[1] = g.p.length / 3; if (!away) morphCell(g, id, own); if (carving) carving.feet = feet; else { bend(g); tiesOn(g, id); } fires[id] = fireLog; fireLog = null; return g.done();
}
/** Chains, cables and vines between two walls that face each other over a gap. */
function buildStrings(g, c, L) {
  for (let i = 0; i < 2; i++) {
    const a = c.n[i], b = c.n[i + 2]; if (!solid(a, L) || !solid(b, L) || liftOf(a) || liftOf(b)) continue;
    const r = rand(c.id, L, i, 9); if (r > 0.62) continue; const k = blocks[a][L], K = kitOf(k), A = c.e[i], B = c.e[i + 2], y = L * H + H * 0.86;
    g.pop = [c.x, y, c.z, Math.max(k.b, blocks[b][L].b)]; g.rnd = 0; K.string(g, [A.mx, y, A.mz], [B.mx, y, B.mz], r / 0.62, K.colours[k.c]); oddities.add(k.s + 'string');
  }
}
/** A plain slab between an ordinary storey and a secret piece above or below it. */
function flatSlab(g, c, o, L, P, sign) { g.paint(P.trim, M_.STONE); roofSheet(g, c, o, L, () => 0.01, { sign, y: L * H + (sign > 0 ? H : 0), over: 0.05, drop: 0.05, rings: 1 }); }
const wet = t => t === LIQUID || t === BRIDGE;
function buildFloor(g, c) {
  const id = c.id, kit = turf[id] ? FACTIONS[turf[id]] : KITS[env], K = kit.groundCol, t = floor[id], r = n => rand(id, n, env, 41), G = land[id], built = rooted(id) && !opened(id), taken = housed(id); g.M = null; g.edge = false; g.pop = [c.x, -0.2, c.z, gBorn[id]]; g.rnd = r(99);
  const type = n => n < 0 ? -1 : land[n] !== G && !(wet(t) && wet(floor[n])) ? BARE : floor[n], wetV = v => GRID.around[v].some(k => !wet(floor[k])) || isRim(v);
  // the rim drops away into whatever is out there
  const lip = PLOTS[PLOT].under === 'roof' ? 0 : 1; for (let i = 0; i < 4; i++) if (c.n[i] < 0) {
    const a = c.p[i], b = c.p[(i + 1) % 4], e = c.e[i], j = (x, y, z) => [x + (rand(Math.round(x * 90), Math.round(z * 90), Math.round(y * 9)) - 0.5) * 0.22, y, z + (rand(Math.round(z * 90), Math.round(x * 90), Math.round(y * 9)) - 0.5) * 0.22], w = wet(t) ? -0.12 : 0;
    const row = (y, f) => [0, 0.5, 1].map(q => { const x = mix(a[0], b[0], q), z = mix(a[1], b[1], q), [ox, oz] = wayOut(x, z); return j(x + ox * f * lip, lip ? y : Math.max(y, -0.86), z + oz * f * lip); });
    const top = [0, 0.5, 1].map(q => [mix(a[0], b[0], q), w, mix(a[1], b[1], q)]); g.paint(K.cliff, env === 1 ? M_.PANEL : env === 3 ? M_.STRIPE : M_.BASALT); const down = [row(-0.35, 0.18), row(-0.9, 0.1)]; for (let k = 1; k <= G; k++) down.push(row(-0.9 - k * H, 0.1 + 0.1 * (k % 2))); down.push(row(-1.7 - G * H, 0.42)); g.patch([top, ...down], [c.x - e.nx, -0.6, c.z - e.nz]);
    if (wet(t)) { g.paint(...fluidOf(id)); g.patch(lip ? [top, row(-0.4, 0.3), row(-1.7 - G * H, 0.5)] : [[-0.12, 0.28], [-0.3, 0.42], [-1.2, 0.5], [-4, 0.6], [-9, 0.75], [-15.2, 0.95]].reduce((q, [y, f]) => [...q, [0, 0.5, 1].map(k => { const x = mix(a[0], b[0], k), z = mix(a[1], b[1], k), [ox, oz] = wayOut(x, z); return [x + ox * f, y, z + oz * f]; })], [top]), [c.x - e.nx, -0.6, c.z - e.nz], { smooth: true }); }
  }
  if (wet(t)) {
    const F_ = kindOn(id); g.paint(K.bank, M_.STONE); // a hole has banks but no bed
    if (F_ && F_.open) c.n.forEach((n, i) => { if (wet(type(n))) return; const e = c.e[i], p = c.p[i], q = c.p[(i + 1) % 4], row = (y, o) => [p, q].map(([x, z]) => [x - e.nx * o, y, z - e.nz * o]); g.patch([row(0, 0), row(-0.13, 0.02)], [c.x + e.nx * 9, 0, c.z + e.nz * 9]); }); else floorSheet(g, c, d => -0.34 * smooth(0, 0.5, d), 4, i => !wet(type(c.n[i])), wetV);
    if (!(F_ && F_.open)) { g.paint(...fluidOf(id)); floorSheet(g, c, () => -0.115, 1, () => false, () => false); } else { g.paint(...fluidOf(id)); const R = c.r * 0.86, ring = [...Array.from({ length: 24 }, (_, i) => i / 24 * TAU), ...c.p.map(p => (Math.atan2(p[1] - c.z, p[0] - c.x) + TAU) % TAU)].sort((a, b) => a - b).map(a => { const u = Math.cos(a), v = Math.sin(a); let d = 9; for (const e of c.e) { const q = u * e.nx + v * e.nz; if (q > 1e-4) d = Math.min(d, ((e.mx - c.x) * e.nx + (e.mz - c.z) * e.nz) / q); } return [u, v, d]; }); g.patch([ring.map(([u, v, d]) => [c.x + u * Math.max(d, R), -0.115, c.z + v * Math.max(d, R)]), ring.map(([u, v, d]) => [c.x + u * Math.min(d, R), -0.115, c.z + v * Math.min(d, R)])], [c.x, -9, c.z], { wrap: true }); }
    if (F_ && t !== BRIDGE) { g.rnd = 0; F_.draw(g, c, K, n => rand(id, n, env, 47), env); g.M = null; g.edge = false; }
    if (t === BRIDGE && !built) {
      const link = c.n.map(n => n >= 0 && (floor[n] === STREET || floor[n] === BRIDGE || floor[n] !== LIQUID)), hump = d => 0.07 + 0.17 * d;
      g.paint(K.deck, env === 0 ? M_.STONE : env === 1 ? M_.PANEL : env === 2 ? M_.SKIN : env === 3 ? M_.STRIPE : M_.PANEL); floorSheet(g, c, hump, 3, i => type(c.n[i]) !== BRIDGE, v => GRID.around[v].some(k => floor[k] !== BRIDGE));
      for (let i = 0; i < 4; i++) { const e = c.e[i], a = c.p[i], b = c.p[(i + 1) % 4]; if (type(c.n[i]) !== LIQUID && c.n[i] >= 0) continue; g.M = null; g.paint(shade(K.deck, 0.7), M_.STONE); g.patch([[[a[0], 0.05, a[1]], [e.mx, 0.05, e.mz], [b[0], 0.05, b[1]]], [[a[0], -0.3, a[1]], [e.mx, -0.02, e.mz], [b[0], -0.3, b[1]]]], [c.x, 0, c.z]); onWall(g, c, { at: (i, x) => [mix(a[0], b[0], x), mix(a[1], b[1], x), e.nx, e.nz] }, i, 0); kit.rail(g, e.len); offWall(g); }
      if (link.filter(Boolean).length) oddities.add(env + 'bridge');
    }
    return;
  }
  const kind = taken ? null : kindOn(id); let [col, mat] = kind && kind.surf ? kind.surf(env, c) : t === STREET ? K.street : t === GARDEN ? K.garden : K.bare; if (moodK[id] && t !== STREET && MOODS[moodK[id]].floor) col = blend(col, MOODS[moodK[id]].floor(env), moodS[id] * 0.75); const F = creepK[id], S = creepS[id]; if (F >= 0 && t !== STREET) { const [c2, m2] = CREEPS[F].floor; col = blend(col, c2, clamp(S * 1.5)); if (t === BARE && S + r(7) * 0.25 > 0.5) mat = m2; } else if (F >= 0) col = blend(col, KITS[F].groundCol.street[0], S * 0.8); const odd = F >= 0 && r(8) < S * 1.25 ? KITS[F] : kit; g.paint(shade(col, 0.94 + 0.12 * r(0)), mat);
  const h = built ? () => 0 : t === GARDEN ? (d, x, z) => 0.02 + 0.09 * smooth(0, 1, d) * (0.5 + noise2(x * 1.5, z * 1.5, 3)) : t === STREET ? () => 0.012 : (d, x, z) => 0;
  floorSheet(g, c, h, t === GARDEN && !built ? 3 : 1, i => type(c.n[i]) !== GARDEN, v => GRID.around[v].some(k => floor[k] !== GARDEN || land[k] !== G));
  if (taken) return; if (kind) { g.rnd = 0; kind.draw(g, c, K, n => rand(id, n, env, 47), env); g.M = null; g.edge = false; }
  if (t === STREET) {
    for (let i = 0; i < 4; i++) { const n = c.n[i], q = type(n); if (q === STREET || q === BRIDGE || rooted(n) && land[n] === G || n >= 0 && land[n] > G || n >= 0 && stairs[n] >= 0 && CELLS[n].n[stairs[n]] === id) continue; if (kind && kind.kerb === 0) continue; const e = c.e[i], len = onWall(g, c, { at: (_, x) => { const a = c.p[i], b = c.p[(i + 1) % 4]; return [mix(a[0], b[0], x), mix(a[1], b[1], x), e.nx, e.nz]; } }, i, 0); g.paint(K.kerb, env === 2 ? M_.SKIN : M_.STONE); g.box(-len / 2, len / 2, 0, 0.055, -0.07, 0.005); offWall(g); if (!kind && stairs[id] < 0 && rand(id, i, 12) < 0.3) kit.lamp(g, mix(c.x, e.mx, 0.86), mix(c.z, e.mz, 0.86), r); }
    if (court[id] === 2) { if (!kind) kit.court(g, c, r); oddities.add(env + 'court'); }
  } else if (t === GARDEN) {
    if (court[id] === 2) { if (!kind) kit.court(g, c, r); oddities.add(env + 'court'); }
    else if (!kind) { const n = 2 + Math.floor(r(3) * 3), a0 = r(4) * TAU; for (let k = 0; k < n; k++) { const a = a0 + k / n * TAU, d = 0.12 + 0.15 * r(5 + k); odd.plant(g, c.x + Math.cos(a) * d, c.z + Math.sin(a) * d, q => rand(id, q, k, 60 + env), c); } g.M = null; }
  } else { odd.scatter(g, c, q => rand(id, q, env, 88)); if (odd !== kit && r(9) < S * 0.7) { g.M = null; odd.plant(g, c.x + (r(10) - 0.5) * 0.4, c.z + (r(11) - 0.5) * 0.4, q => rand(id, q, 5, 61), c); g.M = null; } }
}
