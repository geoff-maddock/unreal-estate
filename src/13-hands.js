// ---------------------------------------------------------------- pointing, painting, moving the camera
const cam = { yaw: 0.75, pitch: 0.36, dist: 34, x: 0, y: 2.2, z: 0, tyaw: 0.75, tpitch: 0.36, tdist: 34, tx: 0, ty: 2.2, tz: 0, drift: 0 };
let tool = 'build', color = 0, kit = 0, hover = null, painting = false, drag = null, blockedNote = 0;
const TOOLS = { build: 1, repaint: 1, erase: 1, street: STREET, liquid: LIQUID, garden: GARDEN };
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
    const top = blocks[c.id].length * H; let t0 = 0, t1 = 1e9, side = -1;
    for (let i = 0; i < 4 && t0 < t1; i++) { const e = c.e[i], dn = rd.x * e.nx + rd.z * e.nz, d = (e.mx - ro.x) * e.nx + (e.mz - ro.z) * e.nz; if (Math.abs(dn) < 1e-9) { if (d < 0) t1 = -1; } else { const t = d / dn; if (dn < 0) { if (t > t0) { t0 = t; side = i; } } else if (t < t1) t1 = t; } }
    if (t0 >= t1 || t0 >= bt) continue;
    const gt = -ro.y / rd.y; if (rd.y < 0 && gt >= t0 && gt <= t1 && gt < bt) { bt = gt; best = { c: c.id, L: -1, face: 'floor' }; }
    if (!top) continue;
    for (let L = 0; L < blocks[c.id].length; L++) if (blocks[c.id][L]) { const a = (L * H - ro.y) / rd.y, b = ((L + 1) * H - ro.y) / rd.y, lo = Math.min(a, b), hi = Math.max(a, b), en = Math.max(lo, t0), ex = Math.min(hi, t1); if (en < ex && en < bt) { bt = en; best = { c: c.id, L, face: en === t0 && en > lo ? side : rd.y < 0 ? 'top' : 'under' }; } }
  }
  return best;
}
/** Where the current tool would act for a hit. */
function aim(h) {
  if (!h) return null; const f = TOOLS[tool];
  if (tool === 'build') { if (h.face === 'floor') return { c: h.c, L: 0 }; if (h.face === 'top') return h.L + 1 < MAXL ? { c: h.c, L: h.L + 1 } : null; if (h.face === 'under') return h.L > 0 ? { c: h.c, L: h.L - 1 } : null; const n = CELLS[h.c].n[h.face]; return n >= 0 && !filled(n, h.L) ? { c: n, L: h.L } : null; }
  if (tool === 'repaint') return h.face === 'floor' ? null : { c: h.c, L: h.L };
  if (tool === 'erase') return h.face === 'floor' ? (ground[h.c] ? { c: h.c, L: -1 } : null) : { c: h.c, L: h.L };
  return h.face === 'floor' ? { c: h.c, L: -1, f } : null;
}
function act(a) {
  const c = CELLS[a.c], y = Math.max(0, a.L) * H;
  if (tool === 'build') { if (filled(a.c, a.L)) return; setAt(a.c, a.L, newBlock(kit, color)); note(a.L + (a.c % 3) * 2, { len: 0.55 }); burst(c.x, y + 0.05, c.z, KITS[kit].colours[color].trim, 9); }
  else if (tool === 'repaint') { const b = blocks[a.c][a.L]; if (!b || (b.s === kit && b.c === color)) return; setAt(a.c, a.L, { ...newBlock(kit, color), q: b.q }); note(7 + a.L, { len: 0.3, vol: 0.09 }); burst(c.x, y + 0.4, c.z, KITS[kit].colours[color].wall, 6); }
  else if (tool === 'erase') { if (a.L < 0) setAt(a.c, -1, BARE); else { const b = blocks[a.c][a.L]; if (!b) return; burst(c.x, y + 0.4, c.z, KITS[b.s].colours[b.c].wall, 16, 1.4); setAt(a.c, a.L, null); } note(-3 + Math.max(0, a.L), { len: 0.22, vol: 0.12 }); }
  else { let v = a.f; const g = ground[a.c]; if (v === STREET && (g === LIQUID || g === BRIDGE)) v = BRIDGE; if (v === LIQUID && g === BRIDGE || g === v) return; setAt(a.c, -1, v); note((v === STREET || v === BRIDGE ? 2 : v === LIQUID ? 0 : 4) + (a.c % 4), { len: 0.32, vol: 0.09, oct: 1 }); }
}
/** Points on the flat level a stroke started on, so dragging lays a row and never climbs its own wall. */
function planeCell(px, py, y) { rayFrom(px, py); const t = (y - ro.y) / rd.y; return t > 0 && t < 200 ? cellAt(ro.x + rd.x * t, ro.z + rd.z * t) : -1; }
function beginPaint(px, py) { stroke = []; painting = true; const h = pick(px, py), a = aim(h); drag = null; if (a) { drag = { L: a.L, y: tool === 'build' ? a.L * H : Math.max(0, a.L + (tool === 'repaint' || tool === 'erase' ? 0.5 : 0)) * H, f: a.f, side: typeof h.face === 'number', last: [px, py], free: tool === 'build' && a.L > 0 && !filled(a.c, a.L - 1) }; act(a); } }
function movePaint(px, py) {
  if (!drag) return; const [x0, y0] = drag.last, n = Math.max(1, Math.ceil(Math.hypot(px - x0, py - y0) / 7)); drag.last = [px, py];
  for (let i = 1; i <= n; i++) {
    const x = mix(x0, px, i / n), y = mix(y0, py, i / n);
    if (tool === 'repaint' || tool === 'erase' && drag.L >= 0) { const a = aim(pick(x, y)); if (a && (tool === 'repaint' || a.L === drag.L)) act(a); continue; }
    const c = planeCell(x, y, drag.y); if (c < 0) continue;
    if (tool === 'build') { if (!filled(c, drag.L) && (drag.L === 0 || drag.free || filled(c, drag.L - 1))) act({ c, L: drag.L }); } else if (!filled(c, 0)) act({ c, L: -1, f: drag.f });
  }
}
function endPaint() { painting = false; drag = null; endStroke(); }

// the outline that shows where the next piece will go
const hintGeo = new THREE.BufferGeometry(); hintGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(72), 3)); hintGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(48), 2));
const hint = new THREE.LineSegments(hintGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthTest: false })); hint.frustumCulled = false; hint.visible = false; hint.renderOrder = 5; scene.add(hint);
function showHint(a) {
  hint.visible = !!a && !document.body.classList.contains('quiet'); if (!a) return; const c = CELLS[a.c], y0 = a.L < 0 ? 0.05 : a.L * H, y1 = a.L < 0 ? 0.06 : y0 + H, o = [], q = p => [mix(p[0], c.x, 0.03), mix(p[1], c.z, 0.03)];
  for (let i = 0; i < 4; i++) { const [x, z] = q(c.p[i]), [u, w] = q(c.p[(i + 1) % 4]); o.push(x, y0, z, u, y0, w, x, y1, z, u, y1, w, x, y0, z, x, y1, z); } hintGeo.attributes.position.array.set(o); hintGeo.attributes.position.needsUpdate = true;
  hint.material.color.set(tool === 'erase' ? '#ff5a5a' : tool === 'build' || tool === 'repaint' ? KITS[kit].colours[color].trim : '#ffffff').multiplyScalar(1.8);
}

const fingers = new Map(); let mode = null, start = null, pinch = null, lastPt = [0, 0], over = false;
function panBy(dx, dy) { const s = cam.dist / HH * 0.75, a = cam.yaw; cam.tx -= (Math.cos(a) * dx + Math.sin(a) * dy) * s; cam.tz -= (-Math.sin(a) * dx + Math.cos(a) * dy) * s; const l = Math.hypot(cam.tx, cam.tz); if (l > 13) { cam.tx *= 13 / l; cam.tz *= 13 / l; } }
function orbitBy(dx, dy) { cam.tyaw -= dx * 0.0055; cam.tpitch = clamp(cam.tpitch + dy * 0.0045, 0.05, 1.5); }
const zoomBy = f => { cam.tdist = clamp(cam.tdist * f, 5, 58); };
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  wake(); closeSheets(); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* synthetic pointer */ } fingers.set(e.pointerId, [e.clientX, e.clientY]); cam.drift = 0; refreshButtons();
  if (e.pointerType === 'touch' && fingers.size === 2) { if (painting) { const s = stroke; stroke = null; if (s && start && performance.now() - start.t < 260) { s.reverse().forEach(q => setAt(q[0], q[1], q[2], false)); } else { stroke = s; endStroke(); } painting = false; drag = null; } mode = 'pinch'; const p = [...fingers.values()]; pinch = { d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), x: (p[0][0] + p[1][0]) / 2, y: (p[0][1] + p[1][1]) / 2, a: Math.atan2(p[0][1] - p[1][1], p[0][0] - p[1][0]) }; return; }
  start = { x: e.clientX, y: e.clientY, t: performance.now(), b: e.button }; lastPt = [e.clientX, e.clientY];
  if (e.button === 0 && !e.altKey && !keys.has(' ')) { mode = 'paint'; beginPaint(e.clientX, e.clientY); } else mode = e.button === 1 || e.shiftKey || keys.has(' ') ? 'pan' : 'orbit';
});
canvas.addEventListener('pointermove', e => {
  over = true; const x = e.clientX, y = e.clientY; if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [x, y]);
  if (mode === 'pinch' && fingers.size >= 2) { const p = [...fingers.values()], d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), mx = (p[0][0] + p[1][0]) / 2, my = (p[0][1] + p[1][1]) / 2, a = Math.atan2(p[0][1] - p[1][1], p[0][0] - p[1][0]); zoomBy(pinch.d / d); let da = a - pinch.a; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU; cam.tyaw += da; orbitBy((mx - pinch.x) * 0.8, (my - pinch.y) * 0.8); pinch = { d, x: mx, y: my, a }; return; }
  const dx = x - lastPt[0], dy = y - lastPt[1]; lastPt = [x, y];
  if (mode === 'paint') movePaint(x, y); else if (mode === 'orbit') orbitBy(dx, dy); else if (mode === 'pan') panBy(dx, dy);
  if (e.pointerType !== 'touch') hover = mode === 'orbit' || mode === 'pan' ? null : [x, y];
});
function lift(e) {
  fingers.delete(e.pointerId); if (mode === 'pinch') { if (!fingers.size) mode = null; return; }
  if (mode === 'paint') endPaint(); else if (mode === 'orbit' && start && start.b === 2 && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 5 && performance.now() - start.t < 400) { const t = tool; tool = 'erase'; stroke = []; const a = aim(pick(e.clientX, e.clientY)); if (a) act(a); endStroke(); tool = t; } // right-click takes a piece away
  mode = null;
}
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('pointerleave', () => { hover = null; });
canvas.addEventListener('wheel', e => { e.preventDefault(); zoomBy(Math.exp(clamp(e.deltaY, -120, 120) * 0.0016)); }, { passive: false });
const keys = new Set();
