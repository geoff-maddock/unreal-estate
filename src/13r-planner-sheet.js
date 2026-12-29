// ---------------------------------------------------------------- planning a town: the sheet with the sliders
// The picture at the top is the very plan that "Build it" puts down, drawn from the
// plan and not from the scene, so nothing in town changes until somebody says so.
const planner = { w: cleanWish(kept('wishes', null)), seed: 1 + Math.floor(Math.random() * 9000), turn: 0.6, plan: null, key: '', due: 0 };
const tone = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => clamp(Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k), 0, 255); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
/** What a cell of a planned town is covered with, as one flat colour. */
function planInk(p, c) {
  const t = p.g[c], G = KITS[p.env].groundCol, F = p.f[c] && FLOORS[p.f[c]]; if (F && F.surf) { try { const s = F.surf(p.env, c); if (s && /^#[0-9a-f]{6}$/i.test(s[0])) return s[0]; } catch (e) { /* it wanted to look at the neighbours, and there are none yet */ } }
  return t === LIQUID ? F && F.ink || WETS[p.env] : t === STREET ? G.street[0] : t === BRIDGE ? G.deck : t === GARDEN ? G.garden[0] : G.bare[0];
}
/** Draws a plan from above and to one side. */
function sketchTown(cv, p, turn) { withPlot(p.plot || 0, () => {
  const S = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth || 380, HH = cv.clientHeight || 220, x = cv.getContext('2d'); if (cv.width !== Math.round(W * S) || cv.height !== Math.round(HH * S)) { cv.width = Math.round(W * S); cv.height = Math.round(HH * S); } x.setTransform(S, 0, 0, S, 0, 0); x.clearRect(0, 0, W, HH);
  const ca = Math.cos(turn), sa = Math.sin(turn), tip = 0.56, up = 0.83, X = (a, b) => a * ca - b * sa, D = (a, b) => a * sa + b * ca;
  // it fits the picture from any side, towers and all
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const c of CELLS) { const a = X(c.x, c.z), d = D(c.x, c.z) * tip; x0 = Math.min(x0, a - 0.7); x1 = Math.max(x1, a + 0.7); y0 = Math.min(y0, d - Math.max(p.b[c.id].length + 0.5, p.l[c.id], 1.5) * H * up - 0.4); y1 = Math.max(y1, d + 1.5); }
  const k = Math.min((W - 12) / (x1 - x0), (HH - 10) / (y1 - y0)), ox = W / 2 - (x0 + x1) / 2 * k, oy = HH / 2 - (y0 + y1) / 2 * k, P = (a, b, y) => [ox + X(a, b) * k, oy + (D(a, b) * tip - y * up) * k], fill = (pts, ink) => { x.beginPath(); pts.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); x.fillStyle = ink; x.strokeStyle = ink; x.fill(); x.stroke(); };
  x.lineWidth = 0.7; x.lineJoin = 'round'; const cliff = KITS[p.env].groundCol.cliff, order = CELLS.slice().sort((a, b) => D(a.x, a.z) - D(b.x, b.z)), lit = (nx, nz) => 0.74 + 0.3 * (nx * ca - nz * sa) * -0.8 + 0.12 * (nx * sa + nz * ca), wetAt = i => p.g[i] === LIQUID;
  for (const c of order) {
    const i = c.id, base = p.l[i] * H - (wetAt(i) ? 0.16 : 0), col = p.b[i], ink = planInk(p, i), sides = c.e.map((e, j) => [e, j, c.n[j]]).filter(([e]) => e.nx * sa + e.nz * ca > 0.02), quad = (j, a, b, v) => { const q = c.p[j], r = c.p[(j + 1) % 4]; fill([P(q[0], q[1], a), P(r[0], r[1], a), P(r[0], r[1], b), P(q[0], q[1], b)], v); };
    for (const [e, j, n] of sides) { const low = n < 0 ? -1.5 : p.l[n] * H - (wetAt(n) ? 0.16 : 0); if (low < base - 0.01) quad(j, low, base, tone(cliff, lit(e.nx, e.nz) * (n < 0 ? 0.95 : 1.15))); }
    fill(c.p.map(q => P(q[0], q[1], base)), tone(ink, 0.94 + 0.12 * rand(i, 7, 97))); let L = p.l[i]; if (!col.some(Boolean)) continue;
    while (L < col.length) {
      if (!col[L]) { L++; continue; } let M = L; while (col[M] && col[M].s === col[L].s && col[M].c === col[L].c) M++; const q = kitOf(col[L]).colours[col[L].c], last = !col[M];
      for (const [e, j, n] of sides) {
        const from = n < 0 ? L : Math.max(L, (() => { let t = 0; while (t < p.b[n].length && (p.b[n][t] || t < p.l[n])) t++; return Math.max(t, p.l[n]); })()); if (from >= M) continue; quad(j, from * H, M * H, tone(q.wall, lit(e.nx, e.nz)));
        const s = c.p[j], r = c.p[(j + 1) % 4], w = Math.max(0.8, k * 0.13); for (let t = from; t < M; t++) for (const u of [0.32, 0.68]) if (rand(i * 4 + j, t, Math.round(u * 10), 98) < 0.62) { const y = (t + 0.52) * H, [a, b] = P(mix(s[0], r[0], u), mix(s[1], r[1], u), y); x.fillStyle = q.glow; x.fillRect(a - w / 2, b - w * 0.85, w, w * 1.7); }
      }
      if (last) { const top = P(c.x, c.z, M * H + (M - p.l[i] > 5 ? 0.95 : 0.5)); for (const j of [0, 1, 2, 3].sort((s, t) => c.e[s].nx * sa + c.e[s].nz * ca - c.e[t].nx * sa - c.e[t].nz * ca)) { const s = c.p[j], r = c.p[(j + 1) % 4], e = c.e[j]; fill([P(s[0], s[1], M * H), P(r[0], r[1], M * H), top], tone(q.roof, lit(e.nx, e.nz) + 0.28)); } }
      L = M;
    }
  }
  // props show as small pegs, so that a cluttered town looks like one
  for (const q of p.d) { if (q.i !== undefined) continue; const [a, b] = P(q.x, q.z, p.l[q.c] * H), r = Math.max(1, k * 0.13), K = KITS[PROPS[q.k].s].colours[q.h & 7]; if (order.some(c => p.b[c.id].length > p.l[c.id] && D(c.x, c.z) > D(q.x, q.z) && Math.abs(X(c.x, c.z) - X(q.x, q.z)) < 0.5 && (p.b[c.id].length * H * up - D(c.x, c.z) * tip) > p.l[q.c] * H * up - D(q.x, q.z) * tip)) continue; x.fillStyle = K.trim; x.fillRect(a - r / 2, b - r * 2.6, r, r * 2.6); x.fillStyle = K.glow; x.beginPath(); x.arc(a, b - r * 2.8, r * 0.8, 0, TAU); x.fill(); }
}); }

/** Works the plan out again if the wishes, the number or the world changed. */
function readyPlan() { const key = JSON.stringify([env, planner.w, planner.seed]); if (key !== planner.key) { planner.plan = planTown(env, planner.w, planner.seed); planner.key = key; } return planner.plan; }
function drawPlanner() {
  planner.due = 0; if ($('city').hidden) return; const w = planner.w, p = readyPlan(), n = sumPlan(p); sketchTown($('citypic'), p, planner.turn); const s = (v, one, many) => `${v} ${v === 1 ? one : many}`;
  $('citysum').textContent = `${s(n.plots, 'house plot', 'house plots')}, up to ${s(n.tall, 'storey', 'storeys')}, ${n.wet}% water`;
  $('citylay').querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', b.dataset.lay === w.lay)); $('citylays').textContent = LAYS.find(q => q.id === w.lay).text;
  for (const [k, , lo, hi] of WISHES) { const i = $('w-' + k); if (+i.value !== w[k]) i.value = w[k]; i.style.setProperty('--v', w[k] + '%'); i.setAttribute('aria-valuetext', w[k] < 12 ? lo : w[k] > 88 ? hi : w[k] + ' out of 100'); } $('w-plot').value = w.plot; $('w-pal').value = w.pal; $('w-mixed').checked = w.mixed;
  $('cityidea').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', Object.entries(IDEAS[i].w).every(([k, v]) => w[k] === v)));
}
/** Many slider moves can happen between two frames. One drawing is enough. */
const soonPlan = () => { if (!planner.due) planner.due = requestAnimationFrame(drawPlanner); };
function wishFor(o) { planner.w = cleanWish({ ...planner.w, ...o }); keep('wishes', planner.w); soonPlan(); }
function surpriseWish() { const r = () => Math.round(Math.pow(Math.random(), 0.9) * 100), o = Object.fromEntries(WISHES.map(([k]) => [k, r()])); o.size = 35 + Math.round(Math.random() * 65); o.crowd = Math.max(20, o.crowd); o.water = Math.round(o.water * 0.75); o.lay = LAYS[Math.floor(Math.random() * LAYS.length)].id; o.pal = PALS[Math.floor(Math.random() * 3)][0]; o.mixed = Math.random() < 0.2; planner.seed = 1 + Math.floor(Math.random() * 9000); wishFor(o); }
function openCity() { openSheet('city'); if (!$('city').hidden) { $('city').scrollTop = 0; drawPlanner(); } }
function wirePlanner(swap) {
  $('cityidea').innerHTML = IDEAS.map((q, i) => `<button data-idea="${i}" aria-pressed="false">${q.name}</button>`).join(''); $('citylay').innerHTML = LAYS.map(q => `<button role="radio" data-lay="${q.id}">${q.name}</button>`).join('');
  $('citydials').innerHTML = WISHES.map(([k, name, lo, hi]) => `<label><b>${name}</b><input id="w-${k}" type="range" min="0" max="100"><span><i>${lo}</i><i>${hi}</i></span></label>`).join('');
  $('w-plot').innerHTML = PLOTS.map((p, i) => `<option value="${i}">${p.name}</option>`).join(''); $('w-pal').innerHTML = PALS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
  $('citybtn').onclick = openCity; $('cityidea').onclick = e => { const b = e.target.closest('[data-idea]'); if (b) wishFor({ mixed: false, ...IDEAS[+b.dataset.idea].w }); }; $('citylay').onclick = e => { const b = e.target.closest('[data-lay]'); if (b) wishFor({ lay: b.dataset.lay }); };
  for (const [k] of WISHES) $('w-' + k).oninput = e => wishFor({ [k]: +e.target.value }); $('w-plot').onchange = e => wishFor({ plot: +e.target.value }); $('w-pal').onchange = e => wishFor({ pal: e.target.value }); $('w-mixed').onchange = e => wishFor({ mixed: e.target.checked });
  $('c-again').onclick = () => { planner.seed = 1 + Math.floor(Math.random() * 9000); soonPlan(); }; $('c-any').onclick = surpriseWish;
  $('c-build').onclick = () => { wake(); const p = readyPlan(), copy = { ...p, g: [...p.g], b: p.b.map(c => c.map(q => q && { ...q })), l: p.l.slice(), f: p.f.slice(), d: p.d.map(q => ({ ...q })) }; quietOdd = true; swap(copy); toast(`${sumPlan(p).plots} house plots, going up`, 'Paint over anything you like. Your last town is under More.'); };
  const cv = $('citypic'); let at = null; cv.onpointerdown = e => { at = e.clientX; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = e => { if (at === null) return; planner.turn += (e.clientX - at) * 0.011; at = e.clientX; soonPlan(); }; cv.onpointerup = cv.onpointercancel = () => { at = null; };
  cv.onkeydown = e => { const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (d) { e.preventDefault(); e.stopPropagation(); planner.turn += d * 0.2; soonPlan(); } }; addEventListener('resize', soonPlan);
}
