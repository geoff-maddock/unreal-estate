// ---------------------------------------------------------------- choosing a wall yourself
// Walls and roofs pick their own looks. Swapping one pins it: block.p holds a
// number for each side (4 is the roof), and that number says which look it is.
// d a street door, q which window, cr the cell's own choices that go with it.
const LOOKS = [
  [{ d: 1 }, { q: 0.2 }, { q: 0.5 }, { q: 0.7, up: 1 }, { q: 0.8 }, { q: 0.9 }, { plain: 1 }],
  [{ d: 1 }, { q: 0.2, cr: { 3: 0.9 } }, { q: 0.5, cr: { 3: 0.9 } }, { q: 0.7, cr: { 3: 0.9 } }, { q: 0.9, cr: { 3: 0.9 } }, { q: 0.2, cr: { 3: 0.1 }, up: 1 }, { plain: 1 }],
  [{ d: 1 }, { q: 0.2 }, { q: 0.5 }, { q: 0.65, up: 1 }, { q: 0.75 }, { q: 0.9 }, { plain: 1 }],
  [{ d: 1 }, { q: 0.1 }, { q: 0.24 }, { q: 0.4 }, { q: 0.55 }, { q: 0.7 }, { q: 0.8 }, { q: 0.95 }, { plain: 1 }],
  [{ d: 1 }, { q: 0.2, hull: 1 }, { q: 0.5, hull: 1 }, { q: 0.3 }, { q: 0.5 }, { q: 0.7, up: 1 }, { q: 0.8 }, { plain: 1 }],
];
const looksFor = (s, up) => LOOKS[s].filter(k => !(k.d && up) && !(k.up && !up));
/** What a pinned wall tells its kit, on top of the usual. */
function pinned(base, b, id, i, L) {
  const v = b.p[i], O = looksFor(b.s, L - land[id]), k = O[v % O.length], r = n => n === 0 ? (k.d ? 0 : 0.99) : n === 1 && k.q ? k.q : rand(id * 31 + i + v * 577, L, n, b.s), cr = n => k.cr && k.cr[n] !== undefined ? k.cr[n] : b.s === 4 && n === 20 + (L >> 1) ? (k.hull ? 0.1 : 0.9) : base.cr(n);
  return { v, r, cr, gnd: k.d ? STREET : -1, plain: !!k.plain };
}
const shapeOf = id => { const g = buildCell(id); let h = g.p.length * 7 + g.f.length; for (let i = 0; i < g.p.length; i += 5) h = (h * 1.000003 + g.p[i] * (i % 89 + 1)) % 1e9; for (let i = 0; i < g.c.length; i += 7) h = (h + g.c[i] * (i % 61 + 1)) % 1e9; for (let i = 3; i < g.f.length; i += 16) h = (h + g.f[i] * (i % 53 + 1)) % 1e9; return h; };
/** Steps one face on to its next look, and past any that would come out the same. */
function swapFace(c, L, face) {
  const b = blocks[c][L]; if (!b || b.x !== undefined || (b.o && L === land[c] && face !== 4)) return false; const old = shapeOf(c), v0 = b.p && b.p[face] !== undefined ? b.p[face] : -1, odd_ = new Set(oddities);
  let hit = null; for (let k = 1; k <= 12 && !hit; k++) { const n = { ...b, p: { ...b.p, [face]: (v0 + k) % 63 } }; blocks[c][L] = n; if (shapeOf(c) !== old) hit = n; } blocks[c][L] = b; oddities = odd_; if (!hit) return false; setAt(c, L, hit); return true;
}
function letGo(c, L, face) { const b = blocks[c][L]; if (!b || !b.p || b.p[face] === undefined) return false; const p = { ...b.p }; delete p[face]; const n = { ...b, p }; if (!Object.keys(p).length) delete n.p; setAt(c, L, n); return true; }
let swapping = 'next';             // the tray's choice: 'next' or 'free'
function swapAt(a) {
  const c = CELLS[a.c], ok_ = swapping === 'free' ? letGo(a.c, a.L, a.face) : swapFace(a.c, a.L, a.face); if (!ok_) { if (swapping === 'next') toast('That one is staying as it is'); return; }
  const e = c.e[a.face], K = kitOf(blocks[a.c][a.L]).colours[blocks[a.c][a.L].c]; note(a.L + 3, { len: 0.25, vol: 0.1 }); note(a.L + 5, { len: 0.3, vol: 0.08, when: 0.06 }); burst(e ? e.mx + e.nx * 0.1 : c.x, a.L * H + (e ? 0.4 : H + 0.2), e ? e.mz + e.nz * 0.1 : c.z, K.trim, 9);
}
