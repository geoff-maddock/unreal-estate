// ---------------------------------------------------------------- changing the town, undo, saving
let now = () => U.uTime.value;
let undoStack = [], redoStack = [], stroke = null;
/** One edit. L is a storey, or -1 for the floor. val is a block, null, or a floor type. */
function setAt(c, L, val, log = true) {
  const before = L < 0 ? ground[c] : blocks[c][L] || null; if (before === val) return;
  if (L < 0) { ground[c] = val; gBorn[c] = now(); gSeq[c] = seq++; } else { while (blocks[c].length < L) blocks[c].push(null); blocks[c][L] = val; while (blocks[c].length && !blocks[c][blocks[c].length - 1]) blocks[c].pop(); }
  if (log && stroke) stroke.push([c, L, before, val]); touch(c); findCourts().forEach(i => { touch(i); gBorn[i] = now(); });
}
const newBlock = (s, c) => ({ s, c, q: seq++, b: now() });
function endStroke() { if (stroke && stroke.length) { undoStack.push(stroke); if (undoStack.length > 400) undoStack.shift(); redoStack = []; changed(); } stroke = null; }
function rewind(from, to, k) { const s = from.pop(); if (!s) return; (k === 2 ? s.slice().reverse() : s).forEach(e => { const v = e[k]; setAt(e[0], e[1], v && typeof v === 'object' ? { ...v, b: now() } : v, false); }); to.push(s); changed(); }
const undo = () => rewind(undoStack, redoStack, 2), redo = () => rewind(redoStack, undoStack, 3);

const SAVE = 'unreal-estate-v1:', B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** The whole town as short text: world, then floor and storeys per cell, runs of the same cell folded up. */
function planText(e = env) {
  const seqs = []; const cells = CELLS.map((c, i) => { let s = B64[ground[i]] + B64[blocks[i].length]; blocks[i].forEach(b => { s += b ? B64[b.s * 8 + b.c] + '' : '_'; if (b) seqs.push(b.q); }); return s; });
  let out = 'UE1' + e, i = 0; while (i < cells.length) { let n = 1; while (cells[i + n] === cells[i] && n < 63) n++; out += B64[n] + cells[i]; i += n; } return out;
}
function readPlan(txt) {
  const m = /^UE1([0-3])([A-Za-z0-9_-]*)$/.exec(String(txt).trim()); if (!m) return null; const s = m[2], g = [], b = []; let p = 0;
  while (p < s.length) { const n = B64.indexOf(s[p++]), t = B64.indexOf(s[p++]), h = B64.indexOf(s[p++]); if (n < 1 || t < 0 || t > 4 || h < 0 || h > MAXL) return null; const col = []; for (let k = 0; k < h; k++) { const ch = s[p++]; if (ch === undefined) return null; const v = B64.indexOf(ch); col.push(ch === '_' || v < 0 || v > 31 ? null : { s: v >> 3, c: v & 7 }); } for (let k = 0; k < n; k++) { g.push(t); b.push(col.map(x => x && { ...x })); } }
  return g.length === N ? { env: +m[1], g, b } : null;
}
let saveTimer = 0;
function changed() { census(); clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 500); refreshButtons(); }
function saveNow() { try { localStorage.setItem(SAVE + WORLDS[env].id, planText()); } catch (e) { /* private window: the town lives until the tab closes */ } }
const loadSaved = e => { try { return readPlan(localStorage.getItem(SAVE + WORLDS[e].id) || ''); } catch (x) { return null; } };
/** Puts a plan on the plot. It builds itself up from the middle, storey by storey. */
function setTown(plan, dur = 3.2) {
  ground.set(plan.g); blocks = plan.b; undoStack = []; redoStack = []; seq = 1; const list = [];
  CELLS.forEach(c => { const d = Math.hypot(c.x, c.z); gBorn[c.id] = -99; if (plan.g[c.id]) list.push([d * 0.4, c.id, -1]); blocks[c.id].forEach((b, L) => { if (b) list.push([d + 3 + L * 1.4 + rand(c.id, L) * 2, c.id, L]); }); });
  list.sort((a, b) => a[0] - b[0]).forEach(([, c, L]) => { if (L < 0) gSeq[c] = seq++; else blocks[c][L].q = seq++; }); play(dur); rebuildAll(); census(); refreshButtons();
}
/** Gives every piece a birthday in the order it was placed, so the town grows again. */
function play(dur) { const t0 = now() + 0.15, all = []; for (let i = 0; i < N; i++) { if (ground[i]) all.push([gSeq[i], i, -1]); blocks[i].forEach((b, L) => b && all.push([b.q, i, L])); } all.sort((a, b) => a[0] - b[0]); const k = dur / Math.max(1, all.length); all.forEach(([, i, L], n) => { if (L < 0) gBorn[i] = dur ? t0 + n * k * 0.6 : -99; else blocks[i][L].b = dur ? t0 + n * k : -99; }); shadowUntil = now() + dur + 2.5; for (let i = 0; i < N; i++) dirty.add(i); }

/** Draws up a starting town: a river, a ring road, a high street, then houses. */
function growTown(e, seed) {
  const g = new Array(N).fill(0), b = CELLS.map(() => []), R = rng(seed * 97 + e), a = R() * TAU, off = (R() - 0.5) * 5, w1 = 0.28 + R() * 0.15, amp = 1.4 + R() * 1.6, ca = Math.cos(a), sa = Math.sin(a), ring = 5.6 + R() * 1.6, b2 = a + Math.PI / 2 + (R() - 0.5) * 0.7, cx = (R() - 0.5) * 2.5, cz = (R() - 0.5) * 2.5, main = Math.floor(R() * 8);
  const pals = [main, (main + 1 + Math.floor(R() * 3)) % 8, (main + 4) % 8, (main + 6) % 8], line = (c, an, o, k) => Math.abs(-Math.sin(an) * (c.x - cx) + Math.cos(an) * (c.z - cz) + Math.sin((Math.cos(an) * c.x + Math.sin(an) * c.z) * 0.5 + seed) * k - o);
  const sq = [cx + Math.cos(b2 + 2) * 2.4, cz + Math.sin(b2 + 2) * 2.4], spires = new Set();
  for (const c of CELLS) {
    const u = c.x * ca + c.z * sa, v = -c.x * sa + c.z * ca, bank = Math.abs(v - off - Math.sin(u * w1 + seed) * amp), river = bank < 0.95, d = Math.hypot(c.x - cx, c.z - cz), out = Math.hypot(c.x, c.z);
    const square = Math.hypot(c.x - sq[0], c.z - sq[1]) < 1.5, street = square || Math.abs(d - ring) < 0.62 || line(c, b2, 0.4, 0.7) < 0.62 || (d > ring && line(c, b2 + 1.25, 0, 0.6) < 0.58);
    const n = noise2(c.x * 0.34 + seed, c.z * 0.34, 5), n2 = noise2(c.x * 0.62, c.z * 0.62 + seed, 6);
    if (river) { g[c.id] = street && out < 11 ? BRIDGE : LIQUID; continue; }
    if (street && out < 11) { g[c.id] = STREET; continue; }
    if (out > 10.4 - n * 3.4) { if (n2 > 0.68) g[c.id] = GARDEN; continue; }
    if (n2 < 0.34) { g[c.id] = GARDEN; continue; } if (n2 < 0.4) continue;
    let h = 1 + Math.floor(n * 2.2 + (1 - out / 11) * 1.3 + rand(c.id, seed, 2) * 0.7);
    // a few tall ones, kept well apart so each gets its own piece of sky
    if (spires.size < 6 && rand(c.id, seed, 3) < 0.12 && ![...spires].some(i => Math.hypot(CELLS[i].x - c.x, CELLS[i].z - c.z) < 4.2)) { spires.add(c.id); h += 3 + Math.floor(rand(c.id, seed, 4) * 3); }
    if (e === 1) h = Math.ceil(h * 1.5); h = clamp(h, 1, 10);
    const p = pals[Math.min(3, Math.floor(noise2(c.x * 0.2 + 9 + seed, c.z * 0.2 + seed, 7) * 4.6))], hollow = h > 2 && !spires.has(c.id) && rand(c.id, seed, 5) < 0.14; for (let L = 0; L < h; L++) b[c.id].push(hollow && L < 1 ? null : { s: e, c: p });
  }
  return { env: e, g, b };
}
