// ---------------------------------------------------------------- the ground a town stands on
// Nine plots. Each has a grid of its own, so a town that moves is laid out again:
// every new cell takes what stood at the same spot on the old plot.
/** The best place to put the old town down on a plot: the shift that keeps the most houses. */
function bestShift(p, old) {
  const G = gridOf(p), at = [[0, 0]]; for (const r of [2.5, 5, 7.5, 10]) for (let i = 0; i < 12; i++) at.push([r * Math.cos(i * TAU / 12), r * Math.sin(i * TAU / 12)]);
  let best = at[0], most = -1; for (const s of at) { let n = -len2(...s) * 0.4; for (const c of G.cells) { const o = cellAt(c.x + s[0], c.z + s[1]); if (o >= 0 && old.b[o].length) n++; } if (n > most) { most = n; best = s; } } return best;
}
/** The town as it is, moved to another plot. Says how many buildings stayed behind. */
function movedTown(p) {
  const old = { b: blocks, l: land, g: ground }, s = p === PLOT ? [0, 0] : bestShift(p, old), G = gridOf(p), used = new Set(), g = [], b = [], l = new Uint8Array(G.cells.length), f = new Uint8Array(G.cells.length);
  for (const c of G.cells) { const o = cellAt(c.x + s[0], c.z + s[1]); if (o < 0) { g.push(BARE); b.push([]); continue; } const again = used.has(o); used.add(o); g.push(ground[o]); f[c.id] = kindAt(o); l[c.id] = land[o]; const col = blocks[o].map(q => { if (!q || q.x !== undefined && again) return null; const n = { ...q }; delete n.p; return n; }); while (col.length && !col[col.length - 1]) col.pop(); b.push(col); }
  const lost = CELLS.filter(c => housed(c.id) && !used.has(c.id)).length, d = withPlot(p, () => props.filter(q => q.i === undefined).map(q => { const x = snapX(q.x - s[0]), z = snapX(q.z - s[1]), c = cellAt(x, z); return c >= 0 && !b[c][l[c]] && g[c] !== LIQUID ? { ...q, c, x, z } : null; }).filter(Boolean));
  return { plan: { env, plot: p, g, b, l, f, d }, lost };
}
/** A small drawing of a plot, from its outline. */
function drawPlotIcon(cv, p) {
  const S = 112, x = cv.getContext('2d'), I = x.createImageData(S, S), C = new THREE.Color(KITS[env].groundCol.floor || KITS[env].groundCol.cliff), k = [C.r, C.g, C.b].map(v => 255 * Math.pow(v, 1 / 2.2)); cv.width = cv.height = S;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const X = (i / S - 0.5) * 39, Z = (j / S - 0.5) * 39, d = PLOTS[p].d(X, Z), up = PLOTS[p].d(X, Z - 1.6), o = (j * S + i) * 4, a = clamp(0.5 - d / 0.35), cliff = clamp(0.5 - up / 0.35), v = 0.95 + 0.25 * noise2(X * 0.8, Z * 0.8, 4); for (let q = 0; q < 3; q++) I.data[o + q] = Math.min(255, a > 0.02 ? 60 + k[q] * 0.75 * v : k[q] * 0.4); I.data[o + 3] = 255 * Math.max(a, cliff); }
  x.putImageData(I, 0, 0);
}
function drawPlots() { $('plotlist').innerHTML = PLOTS.map((p, i) => `<button role="radio" data-plot="${i}" aria-checked="${i === PLOT}"><canvas aria-hidden="true"></canvas><b>${p.name}</b><span>${p.text}</span></button>`).join(''); $('plotlist').querySelectorAll('canvas').forEach(drawPlotIcon); }
function wirePlots(swap) {
  $('plotbtn').onclick = () => { openSheet('plots'); drawPlots(); };
  $('plotlist').onclick = e => { const b = e.target.closest('[data-plot]'); if (!b) return; const p = +b.dataset.plot; if (p === PLOT) return closeSheets(); const { plan, lost } = movedTown(p); quietOdd = true; swap({ ...plan, about: { ...aboutNow() } }); toast(PLOTS[p].name, lost ? `${lost} ${lost === 1 ? 'piece of ground' : 'pieces of ground'} with houses did not fit. Your last town is under More.` : 'The whole town came along.'); };
}
