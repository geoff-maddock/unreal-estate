// ---------------------------------------------------------------- copying a house, or only its look
// A house is every joined cell that starts in the same colour. It is picked up as
// positions, not cells, because no two cells of the plot are the same shape: the
// copy asks each cell where it would have been in the original.
let copying = 'house', clip = null, look = null, clipTurn = 0;
const COPY_MAX = 90;
/** The cells of the house a cell belongs to. */
function houseOf(id) {
  const base = c => blocks[c].find(b => b), b0 = base(id); if (!b0) return []; const same = c => { const b = c >= 0 && base(c); return b && b.s === b0.s && b.c === b0.c; }, seen = new Set([id]), q = [id]; for (let i = 0; i < q.length && q.length < COPY_MAX; i++) for (const n of CELLS[q[i]].n) if (same(n) && !seen.has(n) && q.length < COPY_MAX) { seen.add(n); q.push(n); } return q;
}
function pickHouse(id) {
  const cells = houseOf(id); if (!cells.length) return false; const mx = cells.reduce((s, c) => s + CELLS[c].x, 0) / cells.length, mz = cells.reduce((s, c) => s + CELLS[c].z, 0) / cells.length, a = cells.reduce((b, c) => Math.hypot(CELLS[c].x - mx, CELLS[c].z - mz) < Math.hypot(CELLS[b].x - mx, CELLS[b].z - mz) ? c : b);
  clip = { x: CELLS[a].x, z: CELLS[a].z, col: new Map(cells.map(c => [c, blocks[c].slice(land[c]).map(b => b && { ...b })])), pts: cells.map(c => [CELLS[c].x - CELLS[a].x, CELLS[c].z - CELLS[a].z]) }; clipTurn = 0; return true;
}
/** What the copy would put where, with its middle on a cell. Null when it runs off the plot. */
function layOut(at) {
  const A = CELLS[at], a = clipTurn * Math.PI / 4, c = Math.cos(a), s = Math.sin(a), out = [], R = Math.max(...clip.pts.map(p => Math.hypot(...p))) + 1.2;
  if (clip.pts.some(([x, z]) => { const t = cellAt(A.x + x * c + z * s, A.z - x * s + z * c); return t < 0; })) return null;
  for (const t of CELLS) { const dx = t.x - A.x, dz = t.z - A.z; if (dx * dx + dz * dz > R * R) continue; const from = cellAt(clip.x + dx * c - dz * s, clip.z + dx * s + dz * c), col = from >= 0 && clip.col.get(from); if (col) out.push([t.id, col]); } return out.length ? out : null;
}
const fits = plan => !!plan && plan.every(([c, col]) => !blocks[c].length && land[c] + col.length <= MAXL);
/** The Wrong Side has its own idea of a copy. */
function misremember(plan) {
  const R = Math.random, i = Math.floor(R() * plan.length), [c, col] = plan[i], b = col.map(x => x && { ...x }), top = b[b.length - 1], w = Math.floor(R() * 4); if (!top || top.x !== undefined) return plan;
  if (w === 0 && b.length + 1 < MAXL) b.push({ s: top.s, c: (top.c + 3) % 8 }, { s: top.s, c: top.c }); else if (w === 1 && b.length > 1) b[b.length - 1] = { s: Math.floor(R() * 5), c: top.c }; else if (w === 2) { const L = Math.floor(R() * b.length); if (b[L] && b[L].x === undefined) b[L] = { ...b[L], c: (b[L].c + 1 + Math.floor(R() * 7)) % 8 }; } else if (b.length + 1 < MAXL) b.push(null, { s: 3, c: top.c }); return plan.map((q, k) => k === i ? [c, b] : q);
}
function stamp(at) {
  let plan = layOut(at); if (!fits(plan)) { toast('It does not fit there', plan ? 'Something is in the way.' : 'It would hang off the edge.'); return false; } const odd_ = env === 3; if (odd_) plan = misremember(plan);
  for (const [c, col] of plan) col.forEach((b, L) => { if (!b) return; const n = { ...newBlock(b.s, b.c, b.x), ...(b.p ? { p: b.p } : {}), ...(b.o ? { o: 1 } : {}), ...(b.k ? { k: b.k } : {}), ...(b.t ? { t: b.t } : {}), ...(b.m ? { m: b.m } : {}) }; n.b = now() + L * 0.08; setAt(c, L + land[c], n); if (L === 0 && b.o) setAt(c, -1, STREET); }); [0, 2, 4, 7].forEach((n, i) => note(n, { len: 0.4, when: i * 0.06, vol: 0.1 })); if (wayNow() !== 'as') applyWay(plan.map(q => q[0])); if (odd_) toast('Near enough', 'Copies made on this side come out slightly wrong.'); return true;
}
/** A look is one column of kits and colours, spread over whatever height it is given. */
function pickLook(id) { const col = blocks[id].filter(b => b && b.x === undefined); if (!col.length) return false; look = col.map(b => ({ s: b.s, c: b.c, k: b.k, t: b.t })); return true; }
function wearLook(id) {
  const G = land[id], n = blocks[id].length - G; let done = 0; for (let L = 0; L < n; L++) { const b = blocks[id][L + G]; if (!b || b.x !== undefined) continue; const q = L === n - 1 && n > 1 ? look[look.length - 1] : look[Math.min(L, Math.max(0, look.length - (n > look.length ? 2 : 1)))]; if (q.s === b.s && q.c === b.c && q.k === b.k && q.t === b.t) continue; setAt(id, L + G, { ...newBlock(q.s, env === 3 && Math.random() < 0.12 ? (q.c + 1) % 8 : q.c), q: b.q, ...(q.k ? { k: q.k } : {}), ...(q.t ? { t: q.t } : {}), ...(b.o ? { o: 1 } : {}), ...(b.m ? { m: b.m } : {}), ...(b.p && q.s === b.s ? { p: b.p } : {}) }); done++; }
  if (done) { note(7 + id % 5, { len: 0.3, vol: 0.09 }); burst(CELLS[id].x, (G + n * 0.6) * H, CELLS[id].z, kitOf(look[0]).colours[look[0].c].wall, 8); } return done > 0;
}
/** One click with the copy tool: take something first, then put it down as often as you like. */
function copyAt(h, dragging) {
  if (!h) return; const holding = copying === 'house' ? clip : look;
  if (!holding) { if (dragging || h.face === 'floor') { if (!dragging) toast('Click a building first', 'That is the one that gets copied.'); return; } const ok_ = copying === 'house' ? pickHouse(h.c) : pickLook(h.c); if (ok_) { note(4, { len: 0.2 }); note(9, { len: 0.3, when: 0.07 }); const c = CELLS[h.c]; burst(c.x, blocks[h.c].length * H, c.z, '#ffffff', 14); drawTray(); } return; }
  if (copying === 'look') { if (h.face !== 'floor') wearLook(h.c); } else if (!dragging) stamp(h.c);
}
const dropCopy = () => { clip = null; look = null; ghost.visible = false; drawTray(); };
const turnCopy = d => { if (clip) { clipTurn = (clipTurn + d + 8) % 8; ghostAt = ''; note(clipTurn, { len: 0.12, vol: 0.05 }); } };
// the outline of the copy that hangs under the pointer
const ghost = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthTest: false })); ghost.frustumCulled = false; ghost.visible = false; ghost.renderOrder = 5; scene.add(ghost); let ghostAt = '';
function showGhost(h) {
  const on = tool === 'copy' && copying === 'house' && clip && h && !document.body.classList.contains('quiet'); ghost.visible = !!on; if (!on) { ghostAt = ''; return; } const key = [h.c, clipTurn, undoStack.length, redoStack.length].join(); if (key === ghostAt) return; ghostAt = key; const plan = layOut(h.c), o = [], put = new Map((plan || [[h.c, [1]]]).map(([c, col]) => [c, col.length]));
  for (const [id, n] of put) { const c = CELLS[id], g = land[id] * H, y = g + n * H; for (let i = 0; i < 4; i++) { const m = put.get(c.n[i]) || 0, [x, z] = c.p[i], [u, w] = c.p[(i + 1) % 4]; if (!m) o.push(x, g + 0.05, z, u, g + 0.05, w, x, g + 0.05, z, x, y, z); if (m !== n) o.push(x, y, z, u, y, w); } } ghost.geometry.dispose(); ghost.geometry = new THREE.BufferGeometry(); ghost.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o), 3)); ghost.material.color.set(fits(plan) ? '#ffffff' : '#ff4a4a').multiplyScalar(1.8);
}
