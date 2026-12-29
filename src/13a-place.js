// ---------------------------------------------------------------- putting props down, and changing your mind
let propPick = [0, 8, 16, 24, 32], propSize = 2, chosen = null, carry = null;
const snapX = v => Math.round((clamp(v, 0.01 - SPAN / 2, SPAN / 2 - 0.01) + SPAN / 2) / SPAN * 4095) / 4095 * SPAN - SPAN / 2, snapY = v => Math.round(clamp(v, 0, 12) / 12 * 4095) / 4095 * 12, TURNS = 16;
/** Where a prop would go for a screen point: on the floor, or flat against a wall if it can hang. */
function spotFor(px, py, k) {
  const h = pick(px, py); if (!h) return null; rayFrom(px, py); const x = ro.x + rd.x * h.t, y = ro.y + rd.y * h.t, z = ro.z + rd.z * h.t;
  if (typeof h.face === 'number') { if (!PROPS[k].wall || !solid(h.c, h.L)) return null; const e = CELLS[h.c].e[h.face], d = 0.05 + (blocks[h.c][h.L].s === 2 ? 0.08 : 0); return { c: h.c, L: h.L, i: h.face, x: snapX(x + e.nx * d), y: snapY(y), z: snapX(z + e.nz * d), a: Math.atan2(e.nx, e.nz) }; }
  if (h.face !== 'floor' || housed(h.c) || floor[h.c] === LIQUID) return null; const X = snapX(x), Z = snapX(z), c = cellAt(X, Z); return c === h.c ? { c, x: X, z: Z } : null;
}
function propHint(px, py) { const p = carry ? chosen : pickProp(px, py); if (p) return { ring: [p.x, propY(p) + 0.03, p.z, PROPS[p.k].r * p.s * 1.1], col: tool === 'erase' ? '#ff5a5a' : KITS[kit].colours[color].glow }; if (tool !== 'prop') return null; const s = spotFor(px, py, propPick[kit]); return s ? { ring: [s.x, s.i === undefined ? groundY(s.x, s.z) + 0.04 : s.y, s.z, PROPS[propPick[kit]].r * SIZES[propSize]] } : null; }
const faceMe = () => Math.round(cam.yaw / TAU * TURNS) / TURNS * TAU;
function placeProp(px, py) {
  const k = propPick[kit], s = spotFor(px, py, k); if (!s) return false; if (props.length >= MAXP) { toast('That is plenty', `${MAXP} is as many as a plot can hold.`); return false; }
  const n = { k, h: color, s: SIZES[propSize], b: now(), ...s }; if (n.i === undefined) n.a = faceMe(); Object.assign(n, firstText(k)); setProps([...props, n]); chosen = n; note(2 + k % 5, { len: 0.35 }); burst(n.x, propY(n) + 0.1, n.z, propColour(n).glow, 9, 0.8); drawPropBar(); return true;
}
/** Changes the chosen prop by putting a new one in its place. */
function alter(d) { if (!chosen || !props.includes(chosen)) return; const n = { ...chosen, ...d }; setProps(props.map(p => p === chosen ? n : p)); chosen = n; }
const alterOnce = d => { stroke = []; alter(d); endStroke(); drawPropBar(); };
function takeAway(p) { setProps(props.filter(q => q !== p)); burst(p.x, propY(p) + 0.2, p.z, propColour(p).wall, 14, 1.1); note(-3, { len: 0.22, vol: 0.12 }); if (chosen === p) chosen = null; drawPropBar(); }
function beginProp(px, py) { const p = pickProp(px, py); if (p) { chosen = p; carry = { px, py, moved: false }; drawPropBar(); note(4, { len: 0.12, vol: 0.05 }); } else if (!placeProp(px, py)) { chosen = null; drawPropBar(); } else carry = { px, py, moved: false }; }
function moveProp(px, py) { if (!carry || !chosen) return; if (!carry.moved && Math.hypot(px - carry.px, py - carry.py) < 6) return; carry.moved = true; const s = spotFor(px, py, chosen.k); if (!s) return; if (s.i === undefined) { if (chosen.i !== undefined) s.a = faceMe(); s.i = s.L = s.y = undefined; } alter(s); }
const SIZE_OF = s => SIZES.reduce((b, v, i) => Math.abs(v - s) < Math.abs(SIZES[b] - s) ? i : b, 0);
function drawPropBar() {
  const B = $('propbar'), p = chosen && props.includes(chosen) && tool === 'prop' ? chosen : null; if (!p) chosen = null; B.hidden = !p; if (!p) return placeSub(); const S = PROPS[p.k], i = SIZE_OF(p.s), w = $('b-words'); $('b-name').textContent = S.name; $('b-small').disabled = !i; $('b-big').disabled = i === SIZES.length - 1; $('b-left').hidden = $('b-right').hidden = p.i !== undefined; w.hidden = !S.words; $('b-pic').hidden = !S.pic; if (S.words && document.activeElement !== w) w.value = p.t || ''; placeSub();
}
function wireProps() {
  const on = (id, f) => { $(id).onclick = () => { if (chosen) f(); }; }; on('b-small', () => { propSize = Math.max(0, SIZE_OF(chosen.s) - 1); alterOnce({ s: SIZES[propSize] }); }); on('b-big', () => { propSize = Math.min(SIZES.length - 1, SIZE_OF(chosen.s) + 1); alterOnce({ s: SIZES[propSize] }); });
  on('b-left', () => alterOnce({ a: turned(chosen.a, -1) })); on('b-right', () => alterOnce({ a: turned(chosen.a, 1) })); on('b-gone', () => { const p = chosen; stroke = []; takeAway(p); endStroke(); }); on('b-done', () => { chosen = null; drawPropBar(); });
  const w = $('b-words'); let from = null; w.onfocus = () => { from = props; stroke = null; }; w.oninput = () => { if (!chosen) return; const t = plainWords(w.value); if (t !== chosen.t) alter({ t }); }; const save = () => { if (from && from !== props) { const now_ = props; stroke = [[-1, -2, from, now_]]; endStroke(); } from = null; }; w.onblur = () => { save(); drawPropBar(); }; w.onkeydown = e => { if (e.key === 'Enter') w.blur(); };
}
const turned = (a, d) => { let v = (Math.round(a / TAU * TURNS) + d) / TURNS % 1; if (v < 0) v += 1; return v * TAU; };
/** Props as plan text, and back. The first 64 kinds are in part d, the next 64 in part b. */
function propText(far = 0) {
  return props.filter(p => (p.k > 63 ? 1 : 0) === far).map(p => { const q = v => two(Math.round((v + SPAN / 2) / SPAN * 4095)), wall = p.i !== undefined; let s = two(p.c) + q(p.x) + q(p.z) + B64[p.k & 63] + B64[(p.h || 0) + (wall ? 8 : 0)] + B64[SIZE_OF(p.s)] + B64[((Math.round(p.a / TAU * TURNS) % TURNS) + TURNS) % TURNS]; if (wall) s += B64[p.i] + B64[p.L] + two(Math.round(p.y / 12 * 4095)); const t = PROPS[p.k].words || PROPS[p.k].pic ? plainWords(p.t) : ''; return s + B64[t.length] + [...t].map(c => B64[FONT.indexOf(c)]).join(''); }).join('');
}
function readProps(s, plan, far = 0, out = []) {
   let o = 0; const ch = () => { const v = B64.indexOf(s[o]); if (o >= s.length || v < 0) throw 0; o++; return v; }, pair = () => ch() * 64 + ch(), q = v => v / 4095 * SPAN - SPAN / 2;
  try { while (o < s.length && out.length < MAXP) { const p = { c: pair(), x: q(pair()), z: q(pair()), k: ch() + far * 64 }, f = ch(); p.h = f & 7; p.s = SIZES[ch()]; p.a = ch() / TURNS * TAU; p.b = -99; if (f & 8) { p.i = ch(); p.L = ch(); p.y = pair() / 4095 * 12; } const n = ch(); let t = ''; for (let i = 0; i < n; i++) t += FONT[ch()] || ' '; if (!PROPS[p.k] || !p.s || p.c >= N || p.i > 3 || cellAt(p.x, p.z) < 0) continue; if (p.i !== undefined) { const e = CELLS[p.c].e[p.i]; p.a = Math.atan2(e.nx, e.nz); const b = plan.b[p.c][p.L]; if (!b || !PROPS[p.k].wall) continue; } else { p.c = cellAt(p.x, p.z); if (plan.b[p.c][plan.l ? plan.l[p.c] : 0] || plan.g[p.c] === LIQUID) continue; } if (PROPS[p.k].words || PROPS[p.k].pic) p.t = plainWords(t); out.push(p); } } catch (e) { /* keep what could be read */ }
  return out;
}
