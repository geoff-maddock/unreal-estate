// ---------------------------------------------------------------- changing the town, undo, saving
let now = () => U.uTime.value;
let glowFrom = -99, glowFor = 1;
let byHand = false;                // has the player changed something since the last redraw
let undoStack = [], redoStack = [], stroke = null;
/** One edit. L is a storey, or -1 for the floor. val is a block, null, or a floor type. */
function setAt(c, L, val, log = true) {
  if (L === -2) return setProps(val, false);
  if (L === -3) { const was = land[c], d = val - was; if (!d) return; if (blocks[c].length) blocks[c] = d > 0 ? Array(d).fill(null).concat(blocks[c]) : blocks[c].slice(-d); land[c] = val; if (log && stroke) stroke.push([c, -3, was, val]); touch(c); settleFloor(); return; }
  if (L === -4) { const was = kinds[c]; if (was === val) return; kinds[c] = val; gBorn[c] = now(); if (log && stroke) stroke.push([c, -4, was, val]); touch(c); return; }
  const before = L < 0 ? ground[c] : blocks[c][L] || null; if (before === val) return;
  if (L < 0) { ground[c] = val; gBorn[c] = now(); gSeq[c] = seq++; } else { while (blocks[c].length < L) blocks[c].push(null); blocks[c][L] = val; while (blocks[c].length && !blocks[c][blocks[c].length - 1]) blocks[c].pop(); }
  if (log && stroke) { stroke.push([c, L, before, val]); byHand = true; } touch(c); settleFloor();
}
function settleFloor() { findCourts().forEach(i => { touch(i); gBorn[i] = now(); }); findStairs().forEach(touch); }
/** A block as the brush in hand would make it. */
const brushBlock = (s = kit, c = color) => { const b = newBlock(s, c), k = kindIn('build'); if (s === 4 && tribe) b.t = tribe; if (k) b.k = k; return b; };
/** Paints a floor and says what kind it is. */
const pave = (c, f, k = 0) => { setAt(c, -1, f); setAt(c, -4, k); };
const newBlock = (s, c, x) => x === undefined ? { s, c, q: seq++, b: now() } : { s, c, x, q: seq++, b: now() };
function endStroke() { if (stroke) pruneProps(); if (stroke && stroke.length) { countDeeds(stroke); undoStack.push(stroke); if (undoStack.length > 400) undoStack.shift(); redoStack = []; changed(); } stroke = null; }
function rewind(from, to, k) { const s = from.pop(); if (!s) return; (k === 2 ? s.slice().reverse() : s).forEach(e => { const v = e[k]; setAt(e[0], e[1], v && typeof v === 'object' && e[1] !== -2 ? { ...v, b: now() } : v, false); }); to.push(s); changed(); drawPropBar(); }
const undo = () => rewind(undoStack, redoStack, 2), redo = () => rewind(redoStack, undoStack, 3);

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** The whole town as short text: world, then floor and storeys per cell, runs of the same cell folded up. */
function planText(e = env) {
  const seqs = []; const cells = CELLS.map((c, i) => { let s = B64[ground[i]] + B64[blocks[i].length]; blocks[i].forEach(b => { s += b ? B64[b.s * 8 + b.c] + '' : '_'; if (b) seqs.push(b.q); }); return s; });
  let out = 'UE1' + e, i = 0; while (i < cells.length) { let n = 1; while (cells[i + n] === cells[i] && n < 63) n++; out += B64[n] + cells[i]; i += n; } return out + planExtras();
}
const two = n => B64[n >> 6] + B64[n & 63], untwo = (s, p) => B64.indexOf(s[p]) * 64 + B64.indexOf(s[p + 1]);
/** What a plain grid of letters cannot say goes after it, in parts that start with a dot and a letter. */
function planExtras() { let l = ''; if (land.some(Boolean)) for (let i = 0; i < N;) { let n = 1; while (land[i + n] === land[i] && i + n < N && n < 63) n++; l += B64[n] + B64[land[i]]; i += n; } let x = ''; CELLS.forEach((c, i) => blocks[i].forEach((b, L) => { if (b && b.x !== undefined) x += two(i) + B64[L] + B64[b.x]; })); const o = CELLS.filter(c => opened(c.id)).map(c => two(c.id)).join(''); let p = ''; CELLS.forEach((c, i) => blocks[i].forEach((b, L) => { if (b && b.p) for (const k in b.p) p += two(i) + B64[L] + B64[k] + B64[b.p[k]]; })); const d = propText(), d2 = propText(1); let f = '', k = '', q = '', m = ''; CELLS.forEach((c, i) => { if (kindAt(i)) f += two(i) + B64[kindAt(i)]; blocks[i].forEach((b, L) => { if (b && b.t) q += two(i) + B64[L] + B64[b.t]; if (b && b.m) m += two(i) + B64[L] + B64[b.m]; if (b && b.k) k += two(i) + B64[L] + B64[b.k]; }); }); return (PLOT ? '.g' + B64[PLOT] : '') + (l ? '.l' + l : '') + (d ? '.d' + d : '') + (d2 ? '.b' + d2 : '') + (p ? '.p' + p : '') + (x ? '.x' + x : '') + (o ? '.o' + o : '') + (f ? '.f' + f : '') + (k ? '.k' + k : '') + (q ? '.t' + q : '') + (m ? '.m' + m : ''); }
function readExtras(parts, plan) {
  plan.l = new Uint8Array(N); for (const p of parts) if (p[0] === 'l') { let i = 0; for (let k = 1; k + 1 < p.length; k += 2) { const n = B64.indexOf(p[k]), v = clamp(B64.indexOf(p[k + 1]), 0, MAXLAND); for (let j = 0; j < n && i < N; j++) plan.l[i++] = v; } plan.b.forEach((col, c) => { for (let L = 0; L < plan.l[c] && L < col.length; L++) col[L] = null; while (col.length && !col[col.length - 1]) col.pop(); }); }
  for (const p of parts) { const s = p.slice(1); if (p[0] === 'x') for (let k = 0; k + 3 < s.length; k += 4) { const col = plan.b[untwo(s, k)], b = col && col[B64.indexOf(s[k + 2])], x = B64.indexOf(s[k + 3]); if (b && x >= 0 && x < SECRETS.length) b.x = x; } }
  plan.f = new Uint8Array(N); for (const p of parts) { if (p[0] === 'f') for (let i = 1; i + 2 < p.length; i += 3) { const c = untwo(p, i), v = B64.indexOf(p[i + 2]); if (c < N && FLOORS[v]) plan.f[c] = v; } if (p[0] === 't') for (let i = 1; i + 3 < p.length; i += 4) { const col = plan.b[untwo(p, i)], b = col && col[B64.indexOf(p[i + 2])], v = B64.indexOf(p[i + 3]); if (b && b.x === undefined && b.s === 4 && FACTIONS[v]) b.t = v; } if (p[0] === 'k') for (let i = 1; i + 3 < p.length; i += 4) { const col = plan.b[untwo(p, i)], b = col && col[B64.indexOf(p[i + 2])], v = B64.indexOf(p[i + 3]); if (b && b.x === undefined && HOUSES[v]) b.k = v; } if (p[0] === 'm') for (let i = 1; i + 3 < p.length; i += 4) { const col = plan.b[untwo(p, i)], b = col && col[B64.indexOf(p[i + 2])], v = B64.indexOf(p[i + 3]); if (b && b.x === undefined && FORMS[formOf(v)] && genOf(v) >= 1 && genOf(v) <= GENS) b.m = v; } }
  for (const p of parts) { if (p[0] === 's' && p.length === 3) plan.seed = untwo(p, 1); if (p[0] === 'n') plan.name = cleanTown(unb64(p.slice(1))); }
  for (const p of parts) if (p[0] === 'd' || p[0] === 'b') plan.d = readProps(p.slice(1), plan, p[0] === 'b' ? 1 : 0, plan.d || []);
  for (const p of parts) if (p[0] === 'p') for (let k = 1; k + 4 < p.length; k += 5) { const col = plan.b[untwo(p, k)], b = col && col[B64.indexOf(p[k + 2])], f = B64.indexOf(p[k + 3]), v = B64.indexOf(p[k + 4]); if (b && f >= 0 && f < 5 && v >= 0) b.p = { ...b.p, [f]: v }; }
  for (const p of parts) if (p[0] === 'o') for (let k = 1; k + 1 < p.length; k += 2) { const c = untwo(p, k), b = plan.b[c] && plan.b[c][plan.l[c]]; if (b && b.x === undefined) b.o = 1; }
  return plan;
}
function readPlan(txt) {
  const m = /^UE1([0-4])([A-Za-z0-9_-]*)((?:\.[A-Za-z0-9_-]*)*)$/.exec(String(txt).trim()); if (!m) return null; const s = m[2], g = [], b = []; let p = 0;
  const say_ = m[3].split('.').find(q => q[0] === 'g'), plot = say_ ? B64.indexOf(say_[1]) : 0; if (!PLOTS[plot] || say_ && say_.length !== 2) return null;
  while (p < s.length) { const n = B64.indexOf(s[p++]), t = B64.indexOf(s[p++]), h = B64.indexOf(s[p++]); if (n < 1 || t < 0 || t > 4 || h < 0 || h > MAXL) return null; const col = []; for (let k = 0; k < h; k++) { const ch = s[p++]; if (ch === undefined) return null; const v = B64.indexOf(ch); col.push(ch === '_' || v < 0 || v > 39 ? null : { s: v >> 3, c: v & 7 }); } for (let k = 0; k < n; k++) { g.push(t); b.push(col.map(x => x && { ...x })); } }
  return withPlot(plot, () => g.length === N ? readExtras(m[3].split('.').slice(1), { env: +m[1], plot, g, b }) : null);
}
let saveTimer = 0;
function changed() { if (!visiting && towns[env]) towns[env].mine = true; census(); checkSecrets(); shootFrame(); clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 500); refreshButtons(); }
function saveNow() { clearTimeout(saveTimer); if (visiting || lapse.on) return; keepTowns(); const id = about(env).id, t = planText(), old = id && shelf().find(q => q.id === id); if (old && old.t !== t) onShelf(l => { const q = l.find(v => v.id === id); if (q) { q.t = t; q.at = Date.now(); } }); try { localStorage.setItem(SAVE + WORLDS[env].id, t); } catch (e) { /* private window: the town lives until the tab closes */ } }
const loadSaved = e => { try { return readPlan(localStorage.getItem(SAVE + WORLDS[e].id) || ''); } catch (x) { return null; } };
/** Puts a plan on the plot. It builds itself up from the middle, storey by storey. */
function setTown(plan, dur = 3.2) {
  if ((plan.plot ?? PLOT) !== PLOT) { const k = HALF; setPlot(plan.plot); clip = null; ghost.visible = false; hover = null; carry = null; gates = []; stopWalk(); buildBackdrop(); buildLife(); cam.tx = cam.tz = 0; cam.tdist *= HALF / k; faceFold(); }
  ground.set(plan.g); kinds.set(plan.f || new Uint8Array(N)); land = Uint8Array.from(plan.l || new Uint8Array(N)); blocks = plan.b; props = plan.d || []; fires = []; chosen = null; indexProps(); undoStack = []; redoStack = []; seq = 1; const list = [];
  CELLS.forEach(c => { const d = Math.hypot(c.x, c.z); gBorn[c.id] = -99; if (plan.g[c.id]) list.push([d * 0.4, c.id, -1]); blocks[c.id].forEach((b, L) => { if (b) list.push([d + 3 + L * 1.4 + rand(c.id, L) * 2, c.id, L]); }); });
  list.sort((a, b) => a[0] - b[0]).forEach(([, c, L]) => { if (L < 0) gSeq[c] = seq++; else blocks[c][L].q = seq++; }); play(dur); rebuildAll(); spread(now() + dur + 99); creepAt = now() + dur; census(); tally = RULES.map(f => f()); refreshButtons(); openFilm();
}
/** Gives every piece a birthday in the order it was placed, so the town grows again. */
function play(dur) { const t0 = now() + 0.15, all = []; for (let i = 0; i < N; i++) { if (ground[i]) all.push([gSeq[i], i, -1]); blocks[i].forEach((b, L) => b && all.push([b.q, i, L])); } all.sort((a, b) => a[0] - b[0]); const k = dur / Math.max(1, all.length); all.forEach(([, i, L], n) => { if (L < 0) gBorn[i] = dur ? t0 + n * k * 0.6 : -99; else blocks[i][L].b = dur ? t0 + n * k : -99; }); shadowUntil = now() + dur + 2.5; glowFrom = now(); glowFor = Math.max(dur, 0.01); for (let i = 0; i < N; i++) dirty.add(i); }

/** How far in from the edge the main street runs, on the plots that are not round. */
const LOOPS = [0, 0, 5.6, 4.6, 4.6, 3.6, 4.4, 4.8, 4.8];
/** Changes g and b: opens up a few houses, and builds over a few streets. */
function yardsAndGates(g, b, e, seed, spires, yards = 2, arches = 3) {
  // a courtyard or two, then gates where a street already squeezes between tall houses
  const spots = (ok, most, apart) => { const out = []; for (const c of CELLS.slice().sort((p, q) => rand(p.id, seed, 11) - rand(q.id, seed, 11))) if (out.length < most && ok(c) && !out.some(o => Math.hypot(o.x - c.x, o.z - c.z) < apart)) out.push(c); return out; }, has = (i, L) => i >= 0 && !!b[i][L];
  for (const c of spots(c => b[c.id].length && !spires.has(c.id) && c.n.every(n => n >= 0 && b[n].length > 0 && b[n][0]), yards, 5)) { b[c.id] = []; g[c.id] = GARDEN; const way = c.n.find(n => CELLS[n].n.some(m => m >= 0 && g[m] === STREET && !b[m].length)); if (way !== undefined) { b[way][0].o = 1; g[way] = STREET; } }
  for (const c of spots(c => g[c.id] === STREET && [0, 1].some(i => has(c.n[i], 1) && has(c.n[i + 2], 1) && [c.n[(i + 1) % 4], c.n[(i + 3) % 4]].every(n => n >= 0 && !b[n].length && g[n] === STREET)), arches, 4)) { const i = has(c.n[0], 1) && has(c.n[2], 1) ? 0 : 1, h = Math.min(b[c.n[i]].length, b[c.n[i + 2]].length, 3); b[c.id] = [null]; for (let L = 1; L < h; L++) b[c.id].push({ s: e, c: b[c.n[i]][1].c }); }
}
/** Draws up a starting town: a river, a ring road, a high street, then houses. */
function growTown(e, seed, plot = PLOT) { return withPlot(plot, () => drawTown(e, seed)); }
function drawTown(e, seed) {
  const g = new Array(N).fill(0), b = CELLS.map(() => []), R = rng(seed * 97 + e), a = R() * TAU, off = (R() - 0.5) * (PLOT > 1 ? 14 : 5), w1 = 0.28 + R() * 0.15, amp = 1.4 + R() * 1.6, ca = Math.cos(a), sa = Math.sin(a), ring = (5.6 + R() * 1.6) * (PLOT === 1 ? 1.25 : 1), b2 = a + Math.PI / 2 + (R() - 0.5) * 0.7, cx = (R() - 0.5) * 2.5, cz = (R() - 0.5) * 2.5, main = Math.floor(R() * 8);
  const pals = [main, (main + 1 + Math.floor(R() * 3)) % 8, (main + 4) % 8, (main + 6) % 8], line = (c, an, o, k) => Math.abs(-Math.sin(an) * (c.x - cx) + Math.cos(an) * (c.z - cz) + Math.sin((Math.cos(an) * c.x + Math.sin(an) * c.z) * 0.5 + seed) * k - o);
  const sq = [cx + Math.cos(b2 + 2) * 2.4, cz + Math.sin(b2 + 2) * 2.4], spires = new Set();
  // in the Gamma Zone, three factions have a corner each and the rest is nobody's
  const camps = [0, 1, 2].map(i => { const q = i / 3 * TAU + R() * 1.2, r = 5 + R() * 4; return [Math.cos(q) * r, Math.sin(q) * r, 1 + Math.floor(rand(seed, i, 14) * 2) + i * 2]; }), turfOf = c => { let d = 5.4, t = 0; for (const [x, z, i] of camps) { const q = Math.hypot(c.x - x, c.z - z); if (q < d) { d = q; t = i; } } return t; };
  const houseMix = (c, p) => { const v = rand(p, seed, 15) + noise2(c.x * 0.5 + 40, c.z * 0.5 + seed, 9); return v > 1.38 ? 1 + Math.floor(rand(p, seed, 16) * 6) : 0; };
  const brink = PLOT > 1 ? 12.6 : 11; for (const c of CELLS) {
    const u = c.x * ca + c.z * sa, v = -c.x * sa + c.z * ca, bank = Math.abs(v - off - Math.sin(u * w1 + seed) * amp), river = bank < 0.95, d = Math.hypot(c.x - cx, c.z - cz), out = PLOT ? Math.max(0, 14 + plotD(c.x, c.z)) : Math.hypot(c.x, c.z), deep = 14 - out;
    const square = Math.hypot(c.x - sq[0], c.z - sq[1]) < 1.5, lane = PLOT === 5 && Math.min(rope(c.x, c.z, ISLES[0], ISLES[1], 0.7), rope(c.x, c.z, ISLES[1], ISLES[2], 0.7)) < 0, street = square || lane || (PLOT > 1 ? Math.abs(deep - LOOPS[PLOT]) < 0.55 : Math.abs(d - ring) < 0.62) || line(c, b2, 0.4, 0.7) < 0.62 || (d > (PLOT > 1 ? 0 : ring) && line(c, b2 + 1.25, 0, 0.6) < 0.58);
    const n = noise2(c.x * 0.34 + seed, c.z * 0.34, 5), n2 = noise2(c.x * 0.62, c.z * 0.62 + seed, 6);
    if (river) { g[c.id] = street && (out < brink || lane) ? BRIDGE : LIQUID; continue; }
    if (street && (out < brink || lane)) { g[c.id] = STREET; continue; }
    if (PLOT > 1 ? out > 12.9 - n * 1.9 : out > 10.4 - n * 3.4) { if (n2 > 0.68) g[c.id] = GARDEN; continue; }
    if (n2 < 0.34) { g[c.id] = GARDEN; continue; } if (n2 < 0.4) continue;
    let h = 1 + Math.floor(n * 2.2 + (1 - out / 11) * 1.3 + rand(c.id, seed, 2) * 0.7);
    // a few tall ones, kept well apart so each gets its own piece of sky
    if (spires.size < (PLOT === 1 ? 10 : 6) && rand(c.id, seed, 3) < 0.12 && ![...spires].some(i => Math.hypot(CELLS[i].x - c.x, CELLS[i].z - c.z) < 4.2)) { spires.add(c.id); h += 3 + Math.floor(rand(c.id, seed, 4) * 3); }
    if (e === 1) h = Math.ceil(h * 1.5); h = clamp(h, 1, 10);
    const p = pals[Math.min(3, Math.floor(noise2(c.x * 0.2 + 9 + seed, c.z * 0.2 + seed, 7) * 4.6))], hollow = h > 2 && !spires.has(c.id) && rand(c.id, seed, 5) < 0.14; const t = e === 4 ? turfOf(c) : 0, hk = houseMix(c, p); for (let L = 0; L < h; L++) b[c.id].push(hollow && L < 1 ? null : { s: e, c: p, ...(t ? { t } : {}), ...(hk ? { k: hk } : {}) });
  }
  yardsAndGates(g, b, e, seed, spires);
  const f = new Uint8Array(N); for (const c of CELLS) { const t = g[c.id], v = noise2(c.x * 0.3 + seed * 2, c.z * 0.3, 10), r = rand(c.id, seed, 17); if (t === GARDEN) f[c.id] = v > 0.62 ? 13 : v > 0.55 ? 15 : v < 0.3 ? 14 : r < 0.05 ? 11 : 0; else if (t === STREET) f[c.id] = v > 0.66 ? 1 : v < 0.3 && r < 0.3 ? 3 : 0; else if (t === LIQUID) f[c.id] = v > 0.6 ? 5 : r < 0.04 ? 7 : 0; if (e === 0) { const z = noise2(c.x * 0.26 + seed * 3 + 40, c.z * 0.26, 12), H_ = HELL; if (t === GARDEN && r < 0.8 && f[c.id] !== 11) f[c.id] = z > 0.68 ? H_.flesh : z > 0.56 ? H_.stakes : z > 0.44 ? H_.suicides : z > 0.33 ? H_.tombs : H_.mire; else if (t === LIQUID) f[c.id] = z > 0.52 ? H_.styx : z > 0.4 ? H_.tar : 0; else if (t === STREET && !f[c.id]) f[c.id] = r < 0.05 ? H_.vents : v < 0.42 ? H_.damned : 0; } else { const z = noise2(c.x * 0.24 + seed * 3 + 40, c.z * 0.24, 12), G = GROUND, own = t && (t === GARDEN ? [[0.7, ['', 'glow', 'spores', 'clocks', 'crystals']], [0.6, ['', 'scrap', 'pitchers', 'sketch', 'hoard']], [0.33, ['', '', 'gas', 'doors', 'wreck']]] : t === LIQUID ? [[0.56, ['', 'flood', 'brine', 'sky', 'mutagen']], [0.36, ['', 'toxic', 'reef', 'mirror', '']]] : [[0.7, ['', 'cables', 'comb', 'board', 'circle']], [0.36, ['', 'holo', 'hide', '', 'dungeon']]]).reduce((q, [k, l], i, all) => q || ((i < all.length - 1 ? z > k : z < k) && l[e]), ''); if (own && r < 0.88 && f[c.id] !== 11) f[c.id] = G[own]; } }
  return { env: e, plot: PLOT, g, b, f, l: rand(seed, e, 75) < 0.6 ? hills(g, b, seed) : new Uint8Array(N) };
}
