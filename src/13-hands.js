// ---------------------------------------------------------------- pointing, painting, moving the camera
const cam = { yaw: 0.75, pitch: 0.36, dist: 34, x: 0, y: 2.2, z: 0, tyaw: 0.75, tpitch: 0.36, tdist: 34, tx: 0, ty: 2.2, tz: 0, drift: 0 };
let tool = 'build', color = 0, kit = 0, hover = null, painting = false, drag = null, blockedNote = 0;
const TOOLS = { build: 1, repaint: 1, erase: 1, street: STREET, liquid: LIQUID, garden: GARDEN, secret: 1, swap: 1, prop: 1, copy: 1, land: 1 };
const ring_ = note;
let secret = -1;                   // which secret piece is in hand
function stepCamera(dt) {
  if (cam.drift) cam.tyaw += dt * 0.05; const k = 1 - Math.exp(-dt * 9); for (const q of ['yaw', 'pitch', 'dist', 'x', 'y', 'z']) cam[q] += (cam['t' + q] - cam[q]) * k;
  const cp = Math.cos(cam.pitch); camera.position.set(cam.x + Math.sin(cam.yaw) * cp * cam.dist, cam.y + Math.sin(cam.pitch) * cam.dist, cam.z + Math.cos(cam.yaw) * cp * cam.dist); if (camera.position.y < 0.3) camera.position.y = 0.3; camera.lookAt(cam.x, cam.y, cam.z);
  camera.updateMatrixWorld(); sky.position.copy(camera.position);
}
const ndc = new THREE.Vector3(), ro = new THREE.Vector3(), rd = new THREE.Vector3();
function rayFrom(px, py) { ndc.set(px / W * 2 - 1, 1 - py / HH * 2, 0.5).unproject(camera); ro.copy(camera.position); rd.copy(ndc).sub(ro).normalize(); }
/** First cell, storey and face a screen point touches. Each cell is a simple prism, so this is exact and quick. */
function pick(px, py) {
  rayFrom(px, py); let best = null, bt = 1e9;
  for (const c of CELLS) {
    const out = grown[c.id] && grown[c.id].trip, G = land[c.id], up = out ? 0 : liftOf(c.id), top = out ? G * H : topOf(c.id) * H + up; let t0 = 0, t1 = 1e9, side = -1;
    for (let i = 0; i < 4 && t0 < t1; i++) { const e = c.e[i], dn = rd.x * e.nx + rd.z * e.nz, d = (e.mx - ro.x) * e.nx + (e.mz - ro.z) * e.nz; if (Math.abs(dn) < 1e-9) { if (d < 0) t1 = -1; } else { const t = d / dn; if (dn < 0) { if (t > t0) { t0 = t; side = i; } } else if (t < t1) t1 = t; } }
    if (t0 >= t1 || t0 >= bt) continue;
    const gt = (G * H - ro.y) / rd.y; if (rd.y < 0 && gt >= t0 && gt <= t1 && gt < bt && !up) { bt = gt; best = { c: c.id, L: -1, face: 'floor', t: gt }; }
    if (!top) continue; if (G && side >= 0) { const y = ro.y + rd.y * t0; if (y < G * H && y > 0 && t0 < bt) { bt = t0; best = { c: c.id, L: Math.floor(y / H), t: t0, face: side, earth: true }; } }
    if (!out) for (let L = 0; L < blocks[c.id].length; L++) if (blocks[c.id][L]) { const a = (L * H + up - ro.y) / rd.y, b = ((L + 1) * H + up - ro.y) / rd.y, lo = Math.min(a, b), hi = Math.max(a, b), en = Math.max(lo, t0), ex = Math.min(hi, t1); if (en < ex && en < bt) { bt = en; best = { c: c.id, L, t: en, face: en === t0 && en > lo ? side : rd.y < 0 ? 'top' : 'under' }; } }
  }
  return best;
}
/** Where the current tool would act for a hit. */
function aim(h) {
  if (!h || tool === 'prop' || tool === 'copy' || grown[h.c] && grown[h.c].trip) return null; if (tool === 'land') { const to = shapeGoal(h.c); return to === land[h.c] && shaping !== 'level' ? null : { c: h.c, L: -1, to }; } if (h.earth && tool !== 'build' && tool !== 'secret') return null; const f = TOOLS[tool];
  if (tool === 'build' || tool === 'secret') { if (h.face === 'floor') return { c: h.c, L: land[h.c] }; if (h.face === 'top') return h.L + 1 < MAXL ? { c: h.c, L: h.L + 1 } : null; if (h.face === 'under') return h.L > land[h.c] ? { c: h.c, L: h.L - 1 } : null; const n = CELLS[h.c].n[h.face]; return n >= 0 && !filled(n, h.L) ? { c: n, L: h.L } : null; }
  if (tool === 'swap') return h.face === 'floor' || h.face === 'under' || blocks[h.c][h.L].x !== undefined ? null : { c: h.c, L: h.L, face: h.face === 'top' ? 4 : h.face };
  if (tool === 'repaint') return h.face === 'floor' ? null : { c: h.c, L: h.L };
  if (tool === 'erase') return h.face === 'floor' ? (ground[h.c] ? { c: h.c, L: -1 } : null) : { c: h.c, L: h.L };
  if (f === STREET && h.L === land[h.c] && typeof h.face === 'number' && rooted(h.c)) return { c: h.c, L: -1, f, open: true };
  return h.face === 'floor' ? { c: h.c, L: -1, f } : null;
}
/** Does what the tool in hand does, and does it to the neighbours too when the brush is wide. */
function act(a, as = tool) {
  if (painting && as === tool && wayNow() !== 'as' && (tool === 'build' || tool === 'repaint')) { wayAt = { c: a.c, L: a.L }; if (tool === 'repaint') return; }
  if (as !== tool) { const t = tool; tool = as; actOne(a); tool = t; return; } actOne(a); if (!wideOn || !hasKinds(tool) || a.open) return;
  for (const n of CELLS[a.c].ring) { if (n === a.c) continue; if (tool === 'build') { if (land[n] <= a.L && !filled(n, a.L) && (a.L === land[n] || filled(n, a.L - 1))) actOne({ c: n, L: a.L }, true); } else if (tool === 'repaint') { if (blocks[n][a.L]) actOne({ c: n, L: a.L }, true); } else if (!housed(n) && land[n] === land[a.c]) actOne({ c: n, L: -1, f: a.f }, true); }
}
function actOne(a, hush = false) {
  const note = hush ? () => {} : ring_;
  const c = CELLS[a.c], y = Math.max(land[a.c], a.L) * H + (a.L >= 0 ? liftOf(a.c) : 0); if (tool === 'land') return shapeAt(a.c, a.to);
  if (tool === 'build') { if (filled(a.c, a.L)) return; setAt(a.c, a.L, hitchOn(a.c, a.L, brushBlock())); note(a.L + (a.c % 3) * 2, { len: 0.55 }); burst(c.x, y + 0.05, c.z, hands().colours[color].trim, 9); startle(c.x, c.z); }
  else if (tool === 'secret') { if (filled(a.c, a.L) || secret < 0) return; setAt(a.c, a.L, newBlock(SECRETS[secret].s, color, secret)); [0, 4, 7].forEach((n, i) => note(a.L + n, { len: 0.8, when: i * 0.07, vol: 0.12 })); burst(c.x, y + 0.1, c.z, KITS[SECRETS[secret].s].colours[color].glow, 18, 1.2); }
  else if (tool === 'swap') swapAt(a);
  else if (tool === 'repaint') { const b = blocks[a.c][a.L]; if (!b) return; const w = b.x === undefined ? dressed(b) : { ...b, c: color }; if (['s', 'c', 'k', 't'].every(k => (w[k] || 0) === (b[k] || 0))) return; setAt(a.c, a.L, { ...w, b: now() }); note(7 + a.L, { len: 0.3, vol: 0.09 }); burst(c.x, y + 0.4, c.z, hands().colours[color].wall, 6); }
  else if (tool === 'erase') { if (a.L < 0) setAt(a.c, -1, BARE); else { const b = blocks[a.c][a.L]; if (!b) return; burst(c.x, y + 0.4, c.z, kitOf(b).colours[b.c].wall, 16, 1.4); setAt(a.c, a.L, null); } note(-3 + Math.max(0, a.L), { len: 0.22, vol: 0.12 }); }
  else if (a.open) openUp(a.c); else { let v = a.f; const g = ground[a.c]; if (v === STREET && (g === LIQUID || g === BRIDGE)) v = BRIDGE; const k = v === BRIDGE ? -1 : kindIn(tool); if (v === LIQUID && g === BRIDGE || g === v && (k < 0 || kindAt(a.c) === k)) return; if (k < 0) setAt(a.c, -1, v); else pave(a.c, v, k); note((v === STREET || v === BRIDGE ? 2 : v === LIQUID ? 0 : 4) + (a.c % 4), { len: 0.32, vol: 0.09, oct: 1 }); }
}
/** A street painted at a house: the ground floor opens. Painted at an open one, it closes again. */
function openUp(c) { const G = land[c], b = blocks[c][G], q = CELLS[c]; if (b.o) { const k = { ...b }; delete k.o; setAt(c, G, k); setAt(c, -1, BARE); note(1, { len: 0.3, vol: 0.12 }); return; } setAt(c, G, { ...b, o: 1 }); setAt(c, -1, STREET); [0, 2, 4].forEach((n, i) => note(n, { len: 0.4, when: i * 0.06, vol: 0.12 })); burst(q.x, G * H + 0.25, q.z, kitOf(b).colours[b.c].wall, 16, 1); }
/** Points on the flat level a stroke started on, so dragging lays a row and never climbs its own wall. */
function planeCell(px, py, y) { rayFrom(px, py); const t = (y - ro.y) / rd.y; return t > 0 && t < 200 ? cellAt(ro.x + rd.x * t, ro.z + rd.z * t) : -1; }
function beginPaint(px, py) { stroke = []; painting = true; if (tool === 'prop') { drag = null; beginProp(px, py); return; } if (tool === 'copy') { drag = null; copyAt(pick(px, py)); return; } if (tool === 'erase') { const p = pickProp(px, py); if (p) { drag = null; takeAway(p); return; } } const h = pick(px, py), a = aim(h); drag = null; if (a) { drag = { L: a.L, G: land[a.c], to: a.to, y: tool === 'build' ? a.L * H + liftOf(typeof h.face === 'number' ? h.c : a.c) : Math.max(land[a.c], a.L + (tool === 'repaint' || tool === 'erase' ? 0.5 : 0)) * H, f: a.f, side: typeof h.face === 'number', last: [px, py], free: tool === 'build' && a.L > land[a.c] && !filled(a.c, a.L - 1) }; act(a); } }
function movePaint(px, py) {
  if (tool === 'prop') { moveProp(px, py); return; } if (tool === 'copy') { if (copying === 'look' && look) copyAt(pick(px, py), true); return; }
  if (!drag || tool === 'secret' || tool === 'swap') return; const [x0, y0] = drag.last, n = Math.max(1, Math.ceil(Math.hypot(px - x0, py - y0) / 7)); drag.last = [px, py];
  for (let i = 1; i <= n; i++) {
    const x = mix(x0, px, i / n), y = mix(y0, py, i / n);
    if (tool === 'repaint' || tool === 'erase' && drag.L >= 0) { const a = aim(pick(x, y)); if (a && (tool === 'repaint' || a.L === drag.L)) act(a); continue; }
    if (tool === 'land') { const h = pick(x, y); if (h) shapeAt(h.c, drag.to); continue; }
    let c = planeCell(x, y, drag.y); if (tool !== 'build' && (c < 0 || land[c] !== drag.G)) { const h = pick(x, y); c = h && h.face === 'floor' ? h.c : -1; } if (c < 0) continue;
    if (tool === 'build') { if (!filled(c, drag.L) && (drag.L === land[c] || drag.free || filled(c, drag.L - 1))) act({ c, L: drag.L }); } else if (!housed(c)) act({ c, L: -1, f: drag.f }); else if (drag.f === STREET && !opened(c) && rooted(c)) { const h = pick(x, y); if (h && h.c === c && h.L === land[c] && typeof h.face === 'number') openUp(c); }
  }
}
function endPaint() { finishWay(); painting = false; drag = null; carry = null; endStroke(); }

// the outline that shows where the next piece will go
const hintGeo = new THREE.BufferGeometry(); hintGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(72), 3)); hintGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(48), 2));
const hint = new THREE.LineSegments(hintGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthTest: false })); hint.frustumCulled = false; hint.visible = false; hint.renderOrder = 5; scene.add(hint);
function showHint(a) {
  hint.visible = !!a && !document.body.classList.contains('quiet'); if (!a) return; if (a.ring) { const [x, y, z, R] = a.ring, o = []; for (let i = 0; i < 12; i++) for (const k of [i, i + 1]) o.push(x + Math.cos(k / 12 * TAU) * R, y, z + Math.sin(k / 12 * TAU) * R); hintGeo.attributes.position.array.set(o); hintGeo.attributes.position.needsUpdate = true; hint.material.color.set(a.col || '#ffffff'); return; } const c = CELLS[a.c], y0 = a.L < 0 ? land[a.c] * H + 0.05 : a.L * H + liftOf(a.c), y1 = a.to !== undefined ? a.to * H + 0.06 : a.L < 0 ? y0 + 0.01 : y0 + H, o = [], q = p => [mix(p[0], c.x, 0.03), mix(p[1], c.z, 0.03)];
  if (a.face >= 0 && a.face < 4) { const e = c.e[a.face], k = p => [p[0] + e.nx * 0.04, p[1] + e.nz * 0.04], [x, z] = k(q(c.p[a.face])), [u, w] = k(q(c.p[(a.face + 1) % 4])); for (const s of [0, 0.02]) o.push(x, y0 + s, z, u, y0 + s, w, x, y1 - s, z, u, y1 - s, w, x, y0 + s, z, x, y1 - s, z, u, y0 + s, w, u, y1 - s, w); while (o.length < 72) o.push(x, y0, z); }
  else for (let i = 0; i < 4; i++) { const [x, z] = q(c.p[i]), [u, w] = q(c.p[(i + 1) % 4]); o.push(x, y0, z, u, y0, w, x, y1, z, u, y1, w, x, y0, z, x, y1, z); } hintGeo.attributes.position.array.set(o); hintGeo.attributes.position.needsUpdate = true;
  hint.material.color.set(tool === 'secret' ? '#ffffff' : tool === 'erase' ? '#ff5a5a' : tool === 'build' || tool === 'repaint' ? hands().colours[color].trim : '#ffffff').multiplyScalar(1.8);
}

const fingers = new Map(); let mode = null, start = null, pinch = null, lastPt = [0, 0], over = false;
function panBy(dx, dy) { const s = cam.dist / HH * 0.75 / (photo.on ? reach(photo.mm) : 1), a = cam.yaw; if (photo.on && !keys.size) cam.ty = clamp(cam.ty + dy * s * Math.cos(cam.pitch), 0.2, 9), dy *= Math.sin(cam.pitch); cam.tx -= (Math.cos(a) * dx + Math.sin(a) * dy) * s; cam.tz -= (-Math.sin(a) * dx + Math.cos(a) * dy) * s; const l = Math.hypot(cam.tx, cam.tz); if (l > PLOT_R - 1) { cam.tx *= (PLOT_R - 1) / l; cam.tz *= (PLOT_R - 1) / l; } }
function orbitBy(dx, dy) { cam.tyaw -= dx * 0.0055; cam.tpitch = clamp(cam.tpitch + dy * 0.0045, photo.on ? -0.35 : 0.05, 1.5); }
const zoomBy = f => { const k = photo.on ? reach(photo.mm) : 1; cam.tdist = clamp(cam.tdist * f, (photo.on ? 1.6 : 5) * k, 58 * HALF / 14.4 * k); };
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  wake(); if (pop) { closePop(); if (e.button === 0) { mode = 'held'; return; } } if (watch.on) { if (performance.now() - watch.since > 400) stopWatch(); return; } closeSheets(); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* synthetic pointer */ } fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (walk.on) { if (mode === 'look') return; mode = 'look'; start = { x: e.clientX, y: e.clientY, t: performance.now(), b: e.button, id: e.pointerId }; lastPt = [e.clientX, e.clientY]; return; } cam.drift = 0; refreshButtons();
  if (e.pointerType === 'touch' && fingers.size === 2) { holdOff(); if (painting) { const s = stroke; stroke = null; wayAt = null; if (s && start && performance.now() - start.t < 260) { s.reverse().forEach(q => setAt(q[0], q[1], q[2], false)); } else { stroke = s; endStroke(); } painting = false; drag = null; } mode = 'pinch'; const p = [...fingers.values()]; pinch = { d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), x: (p[0][0] + p[1][0]) / 2, y: (p[0][1] + p[1][1]) / 2, a: Math.atan2(p[0][1] - p[1][1], p[0][0] - p[1][0]) }; return; }
  start = { x: e.clientX, y: e.clientY, t: performance.now(), b: e.button }; lastPt = [e.clientX, e.clientY];
  if (lapse.on || introShow()) { mode = e.button === 1 || e.button === 2 || e.shiftKey ? 'pan' : 'orbit'; return; }
  if (photo.on) { mode = e.button === 1 || e.button === 2 || e.shiftKey || keys.has(' ') ? 'pan' : onSun(e.clientX, e.clientY) ? 'sun' : 'orbit'; return; }
  if (e.button === 0 && !e.altKey && !keys.has(' ')) { const p = tool === 'build' && pokeable(e.clientX, e.clientY, e.pointerType === 'touch' ? 1.3 : 1); if (p) { mode = 'poke'; start.poke = p; } else { mode = 'paint'; beginPaint(e.clientX, e.clientY); } if (e.pointerType === 'touch') holdOn(e.clientX, e.clientY); } else mode = e.button === 1 || e.shiftKey || keys.has(' ') ? 'pan' : 'orbit';
});
canvas.addEventListener('pointermove', e => {
  over = true; const x = e.clientX, y = e.clientY; if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [x, y]);
  if (walk.on) { if (mode === 'look' && start.id === e.pointerId) { walk.yaw -= (x - lastPt[0]) * 0.006; walk.pitch = clamp(walk.pitch + (y - lastPt[1]) * 0.0045, -0.95, 0.95); lastPt = [x, y]; } return; }
  if (mode === 'pinch' && fingers.size >= 2) { const p = [...fingers.values()], d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), mx = (p[0][0] + p[1][0]) / 2, my = (p[0][1] + p[1][1]) / 2, a = Math.atan2(p[0][1] - p[1][1], p[0][0] - p[1][0]); zoomBy(pinch.d / d); let da = a - pinch.a; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU; cam.tyaw += da; orbitBy((mx - pinch.x) * 0.8, (my - pinch.y) * 0.8); pinch = { d, x: mx, y: my, a }; return; }
  const dx = x - lastPt[0], dy = y - lastPt[1]; lastPt = [x, y]; if (press && Math.hypot(x - start.x, y - start.y) > 9) holdOff(); if (mode === 'held') return;
  if (mode === 'poke' && Math.hypot(x - start.x, y - start.y) > 7) { mode = 'paint'; beginPaint(start.x, start.y); }
  if (mode === 'sun') dragSun(x, y); else if (mode === 'paint') movePaint(x, y); else if (mode === 'orbit') orbitBy(dx, dy); else if (mode === 'pan') panBy(dx, dy);
  if (e.pointerType !== 'touch') hover = photo.on || watch.on || lapse.on || introShow() ? null : mode === 'orbit' || mode === 'pan' ? null : [x, y];
});
function lift(e) {
  holdOff(); if (mode === 'held') { fingers.delete(e.pointerId); mode = null; return; }
  fingers.delete(e.pointerId); if (walk.on || mode === 'look') { if (mode === 'look' && start.id === e.pointerId) { mode = null; if (walk.on && e.type === 'pointerup' && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6 && performance.now() - start.t < 350) walkTap(e.clientX, e.clientY); } return; }
  if (mode === 'pinch') { if (!fingers.size) mode = null; return; }
  if (lapse.on || introShow()) { mode = null; return; }
  if (photo.on) { if (mode === 'orbit' && e.type === 'pointerup' && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 5 && performance.now() - start.t < 400) focusOn(e.clientX, e.clientY); mode = null; return; }
  if (mode === 'poke') { if (e.type === 'pointerup') start.poke(); } else if (mode === 'paint') endPaint(); else if (mode === 'orbit' && start && start.b === 2 && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 5 && performance.now() - start.t < 400) openPop(e.clientX, e.clientY); // right-click says what can be done
  mode = null;
}
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('pointerleave', () => { hover = null; });
canvas.addEventListener('wheel', e => { e.preventDefault(); if (walk.on) { walk.back = clamp(walk.back + clamp(e.deltaY, -120, 120) * 0.003, 0, 2.4); return; } zoomBy(Math.exp(clamp(e.deltaY, -120, 120) * 0.0016)); }, { passive: false });
const keys = new Set();
