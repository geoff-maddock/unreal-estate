// ---------------------------------------------------------------- as is, transform or mutate
// Three ways to add to a structure. "As is" only adds the piece. "Transform" adds it
// and makes the whole structure over in the style in hand, keeping its pattern:
// whatever was the second colour stays the second colour. "Mutate" adds it and lets
// the whole thing grow into something, by its size and by what it is made of (06p).
// The same three work on a repainted piece and on a copy as it is put down.
const WAYS = { as: ['Add as is', 'Only the piece you place.'], turn: ['Transform', 'The whole structure takes on the style and colour in your hand.'], mutate: ['Mutate', 'The whole structure grows into something, by its size and what it is made of. Do it again and it goes further.'] };
let way = kept('way', 'as'); if (!WAYS[way]) way = 'as'; let wayAt = null;
/** Which of the tools the three buttons belong to right now. */
const wayOn = () => tool === 'build' || tool === 'repaint' || tool === 'copy' && copying === 'house' && !!clip;
const wayNow = () => wayOn() ? way : 'as';
function setWay(w) { if (w === way) return; way = w; keep('way', w); if (wayOn() && !trayOpen) { trayOpen = true; keep('tray', true); drawPanel(); } else drawWays(); note(Object.keys(WAYS).indexOf(w) * 3 + 2, { len: 0.25, vol: 0.07 }); }
function drawWays() {
  const W_ = $('ways'), on = wayOn(); W_.hidden = !on; if (!on) return; W_.querySelectorAll('[data-way]').forEach(b => { b.setAttribute('aria-checked', b.dataset.way === way); b.textContent = b.dataset.way === 'as' && tool === 'repaint' ? 'Just this piece' : WAYS[b.dataset.way][0]; b.title = WAYS[b.dataset.way][1] + ' (M)'; });
  $('wayline').textContent = wayText || wayHint();
}
let wayText = '';
const wayHint = () => way !== 'as' ? WAYS[way][1] : tool === 'repaint' ? 'Only the piece you click.' : tool === 'copy' ? 'Only the copy you put down.' : WAYS.as[1];
function sayWay(t) { if (t === wayText) return; wayText = t; const l = $('wayline'); if (l) l.textContent = t || wayHint(); }

const styleName = q => q.t ? FACTIONS[q.t].name : WORLDS[q.s].name;
/** What a structure is made of, in a few words. */
const madeOf = B => B.mix.length === 1 ? `all ${styleName(B.mix[0])}` : `${B.mix[0].n / B.pieces > 0.8 ? 'nearly all' : 'mostly'} ${styleName(B.mix[0])}, some ${styleName(B.mix[1])}`;
/** The pieces of a structure that can take a look or a mutation: [cell, storey, block]. */
const partsOf = cells => cells.flatMap(c => blocks[c].map((b, L) => [c, L, b]).filter(q => q[2] && q[2].x === undefined));
const ripple = (cells, c, L) => { const B = CELLS[cells[0]], q = CELLS[c]; return now() + Math.min(0.7, (L - land[c]) * 0.06 + Math.hypot(q.x - B.x, q.z - B.z) * 0.05); };
/** Makes a whole structure over in the style in hand. Needs an open stroke. */
function transform(cells) {
  const B = sizeUp(cells), k = kindIn(tool === 'repaint' ? 'repaint' : 'build'), rank = new Map(), SHIFT = [0, 4, 2, 6, 1, 5, 3, 7], count_ = new Map(), parts = partsOf(cells); let n = 0;
  for (const [, , b] of parts) { const key = styleOf(b) + ':' + b.c; count_.set(key, (count_.get(key) || 0) + 1); } [...count_].sort((a, b) => b[1] - a[1]).forEach(([key], i) => rank.set(key, i));
  // the piece just placed is the brush itself, so its colour is the first one
  const mine = kit + (kit === 4 && tribe ? '.' + tribe : '') + ':' + color, first = [...rank.keys()].sort((a, b) => rank.get(a) - rank.get(b)).filter(q => q !== mine); first.forEach((q, i) => rank.set(q, i)); rank.set(mine, 0);
  for (const [c, L, b] of parts) { const y = dressed(b, k > 0 ? k : -1); y.c = (color + SHIFT[rank.get(styleOf(b) + ':' + b.c) % 8]) % 8; if (styleOf(y) === styleOf(b) && y.c === b.c && (y.k || 0) === (b.k || 0)) continue; setAt(c, L, { ...y, b: ripple(cells, c, L) }); n++; }
  if (!n) { toast('It looks like that already'); return 0; }
  const q = CELLS[cells[0]]; [0, 3, 7, 10, 12].forEach((k_, i) => note(k_ + 1, { len: 0.6, when: i * 0.07, vol: 0.1 })); burst(q.x, (land[q.id] + 1) * H, q.z, hands().colours[color].glow, 26, 1.8); toast(`Transformed into ${styleName({ s: kit, t: kit === 4 ? tribe : 0 })}`, `${B.pieces} ${B.pieces === 1 ? 'piece' : 'pieces'}, and the pattern is still there.`); return n;
}
/** Lets a structure grow. Needs an open stroke. Returns the form it took. */
function mutate(cells, laid) {
  const B = sizeUp(cells), R = Math.random, was = cells.map(markOf).reduce((a, b) => genOf(b) > genOf(a) ? b : a, 0), gen = Math.min(GENS, genOf(was) + 1), add = [], tall = c => heightOf(c), top_ = c => { const col = blocks[c].filter(b => b && b.x === undefined); return col[col.length - 1]; }; if (!B.pieces || !B.mix.length) return 0;
  // what is in it spreads through it. The ground floor stays as it was, so it is still the same house
  const look_ = [...partsOf(cells)]; for (const [c, L, b] of look_) { if (L <= land[c] || laid && laid.c === c && laid.L === L) continue; const by = [blocks[c][L - 1], blocks[c][L + 1], ...CELLS[c].n.map(n => n >= 0 && blocks[n][L])].filter(q => q && q.x === undefined && (styleOf(q) !== styleOf(b) || q.c !== b.c || q.k !== b.k)); if (!by.length || R() > 0.34) continue; const q = by[Math.floor(R() * by.length)], y = { ...b, s: q.s, c: q.c }; delete y.t; delete y.k; if (q.t) y.t = q.t; if (q.k) y.k = q.k; if (y.s !== b.s) delete y.p; setAt(c, L, y); }
  const grow_ = (c, L, b) => { if (L < MAXL && b && !filled(c, L)) { const y = { ...newBlock(b.s, b.c), ...(b.t ? { t: b.t } : {}), ...(b.k ? { k: b.k } : {}) }; setAt(c, L, y); add.push(c); } }, far = c => Math.hypot(CELLS[c].x - B.cx, CELLS[c].z - B.cz), in_ = new Set(cells);
  if (B.form === 2 || B.form === 6) { const c = cells.reduce((a, b) => tall(b) - far(b) * (B.form === 6 ? 1.4 : 0.1) > tall(a) - far(a) * (B.form === 6 ? 1.4 : 0.1) ? b : a), up = B.form === 6 ? 2 : 1; for (let i = 0; i < up; i++) grow_(c, tall(c), top_(c)); if (B.form === 6) CELLS[c].n.forEach(n => { if (in_.has(n) && tall(n) < tall(c) - 1 && R() < 0.75) grow_(n, tall(n), top_(n)); }); }
  if (B.form === 4) { let left = 1 + gen; for (const c of [...cells].sort(() => R() - 0.5)) for (const n of CELLS[c].n) { const L = tall(c) - 1; if (!left || n < 0 || L <= land[c] || blocks[n].some(Boolean) || in_.has(n) || land[n] >= L || CELLS[n].n.some(m => m >= 0 && !in_.has(m) && blocks[m].some(Boolean))) continue; grow_(n, L, top_(c)); in_.add(n); left--; } }
  if (B.form === 7) { const u = c => (CELLS[c].x - B.cx) * Math.cos(B.a) + (CELLS[c].z - B.cz) * Math.sin(B.a), m = [...cells].sort((a, b) => u(a) - u(b)); m.forEach((c, i) => { if (i % 4 === 2 && tall(c) - land[c] < 5 && (gen === 1 || R() < 0.4)) grow_(c, tall(c), top_(c)); }); }
  const all = [...new Set([...cells, ...add])], m = B.form + gen * 8 + hushOf(was); for (const [c, L, b] of partsOf(all)) setAt(c, L, { ...b, m, b: ripple(cells, c, L) });
  const F = FORMS[B.form], P = inksOf(B.mix[0]); [0, 1, 5, 6, 10, 13].forEach((k, i) => note(k, { len: 0.9, when: i * 0.09, vol: 0.1 })); for (const c of all.slice(0, 8)) burst(CELLS[c].x, (land[c] + 1) * H, CELLS[c].z, i_(c) ? P.glow : P.trim, 8, 1.6);
  const again = formOf(was) === B.form; toast(again ? genOf(was) >= GENS ? `Still a ${F.name}` : `${F.name}, further along` : `It is a ${F.name} now`, again && genOf(was) >= GENS ? 'It has gone as far as it goes. The pieces keep shuffling.' : `${F.text} It is ${madeOf(B)}.`); return B.form;
}
const i_ = c => c % 2;
/** Puts a structure back on the ground, in its own shape. */
function settleDown(cells) { let n = 0; for (const [c, L, b] of partsOf(cells)) if (b.m) { const y = { ...b, b: ripple(cells, c, L) }; delete y.m; setAt(c, L, y); n++; } if (n) { [7, 4, 0].forEach((k, i) => note(k, { len: 0.5, when: i * 0.09, vol: 0.1 })); toast('Settled down', 'It keeps its pieces and gives up the rest.'); } return n; }
/** Does what the buttons say to everything a stroke touched, once, as part of the same stroke. */
function applyWay(cells, laid) { const w = wayNow(); if (w === 'turn') transform(cells); if (w === 'mutate') mutate(cells, laid); }
function finishWay() { const a = wayAt; wayAt = null; if (a && stroke && wayNow() !== 'as') applyWay(structureOf(a.c), a); }
/** A piece added to something that is standing up is carried with it. */
function hitchOn(c, L, b) { if (b.m) return b; for (const n of [c, ...CELLS[c].n]) if (n >= 0 && grown[n] && grown[n].lift && (n === c || blocks[n][L])) return { ...b, m: markOf(n) }; return b; }

// ---- the outline round everything that would change, and a word on what would happen
const lines_ = () => { const l = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthTest: false })); l.frustumCulled = false; l.visible = false; l.renderOrder = 5; scene.add(l); return l; };
const bodyLines = lines_(); let bodyAt = '';
function outlineOf(line, cells, extra) {
  const o = [], put = new Map(cells.map(c => [c, Math.max(heightOf(c), extra && extra.c === c ? extra.L + 1 : 0)])); for (const [id, n] of put) { const c = CELLS[id], u = liftOf(id), g = land[id] * H + u, y = n * H + u; for (let i = 0; i < 4; i++) { const k = c.n[i], m = put.get(k) || 0, [x, z] = c.p[i], [p, w] = c.p[(i + 1) % 4]; if (!m) o.push(x, g + 0.05, z, p, g + 0.05, w); if (!m || !put.has(c.n[(i + 3) % 4])) o.push(x, g + 0.05, z, x, y, z); if (m !== n && (m < n || !m)) o.push(x, y, z, p, y, w); } }
  line.geometry.dispose(); line.geometry = new THREE.BufferGeometry(); line.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o), 3));
}
/** a is where the tool would act, or null. */
function showWay(a) {
  const w = tool === 'copy' ? 'as' : wayNow(), on = a && w !== 'as' && !painting && !document.body.classList.contains('quiet') && (tool !== 'repaint' || blocks[a.c][a.L]); bodyLines.visible = !!on; if (!on) { bodyAt = ''; if (!painting) sayWay(''); return; }
  const key = [w, a.c, a.L, undoStack.length, redoStack.length, kit, tribe, color, tool].join(); if (key === bodyAt) return; bodyAt = key; const extra = tool === 'build' ? { c: a.c, L: a.L, b: { s: kit, c: color, ...(kit === 4 && tribe ? { t: tribe } : {}) } } : null, cells = structureOf(a.c, extra ? a.L : undefined); outlineOf(bodyLines, cells, extra);
  const B = sizeUp(cells, extra), n = `${B.pieces} ${B.pieces === 1 ? 'piece' : 'pieces'}`; bodyLines.material.color.set(w === 'turn' ? hands().colours[color].trim : B.mix[0] ? inksOf(B.mix[0]).glow : '#ffffff').multiplyScalar(1.6); sayWay(!B.mix[0] ? '' : w === 'turn' ? `${n} into ${styleName({ s: kit, t: kit === 4 ? tribe : 0 })}` : `${n}, ${madeOf(B)}. Becomes a ${FORMS[B.form].name}`);
}

// ---- showing the player where something is
const findLines = lines_(); let findT = 0;
/** Turns the view to a house and draws round it for a moment. */
function showHouse(c, L) {
  if (c < 0 || !blocks[c] || walk.on || photo.on || watch.on || lapse.on) return; wake(); cam.drift = 0; refreshButtons(); const cells = grown[c] ? grown[c].cells : blocks[c].some(Boolean) ? [c] : [], q = CELLS[c]; cam.tx = q.x; cam.tz = q.z; cam.ty = clamp((L ?? tallOf(c) / 2) * H, 0.6, 7); cam.tdist = clamp(cam.tdist, 9 + tallOf(c) * 0.7, 19); cam.tpitch = clamp(cam.tpitch, 0.3, 0.75);
  if (cells.length) { outlineOf(findLines, cells); findLines.material.color.set('#ffffff').multiplyScalar(1.9); findLines.visible = true; } findT = now() + 3.2; note(9, { len: 0.4, vol: 0.09 }); note(12, { len: 0.5, vol: 0.07, when: 0.08 });
}
function stepWays() { if (findLines.visible) { const l = findT - now(); findLines.material.opacity = clamp(l / 0.6); if (l < 0) findLines.visible = false; } }
function wireWays() { $('ways').onclick = e => { const b = e.target.closest('[data-way]'); if (b) { wake(); setWay(b.dataset.way); } }; }
