// ---------------------------------------------------------------- walking your town
// Street level, as somebody who lives there. The camera follows over the
// shoulder and slips inside the head when there is no room behind.
const WHO = [['a penitent'], ['a commuter'], ['something with three legs'], ['a man with no face'], ['a wizard', 'a security robot', 'a gelatinous tenant']];
const walk = { on: false, k: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0.12, face: 0, back: 0.95, cur: 0, who: 0, v: 0, air: 0, vy: 0, go: null, stepAt: 0, stick: null, body: null, hop: 0 };
const BODY_R = 0.13, EYE = 0.44;
const inner = (c, x, z) => c.e.reduce((d, e) => Math.min(d, (e.mx - x) * e.nx + (e.mz - z) * e.nz), 9);
/** Height of the ground under a point: bridges hump, gardens roll. */
function groundY(x, z) {
  const id = cellAt(x, z); if (id < 0) return 0; const c = CELLS[id], t = floor[id], Y = land[id] * H; if (t === BRIDGE) { let d = 9; c.n.forEach((n, i) => { if (n < 0 || floor[n] !== BRIDGE) { const e = c.e[i]; d = Math.min(d, (e.mx - x) * e.nx + (e.mz - z) * e.nz); } }); return Y + 0.08 + 0.17 * clamp(d / c.r); }
  return Y + (t === GARDEN ? 0.02 + 0.09 * smooth(0, 1, clamp(inner(c, x, z) / c.r)) * (0.5 + noise2(x * 1.5, z * 1.5, 3)) : 0.012 + stairUp(c, x, z));
}
/** Keeps a body of radius r out of walls, water and the edge of the world. */
function nudge(x, z, r) {
  for (let pass = 0; pass < 3; pass++) {
    const id = cellAt(x, z); if (id < 0) { const d = Math.max(0, plotD(x, z)) + 0.3, [ox, oz] = wayOut(x, z); x -= ox * d; z -= oz * d; continue; }
    for (const i of CELLS[id].ring) {
      const c = CELLS[i]; c.n.forEach((n, k) => { if (i !== id || n >= 0 && (!walkable(n) || canGo(id, n))) return; const e = c.e[k], d = (e.mx - x) * e.nx + (e.mz - z) * e.nz; if (d < r) { x -= e.nx * (r - d); z -= e.nz * (r - d); } });
      if (walkable(i)) continue; const d = inner(c, x, z);
      if (d > 0) { let b = 0, m = 9; c.e.forEach((e, k) => { const q = (e.mx - x) * e.nx + (e.mz - z) * e.nz; if (q < m && walkable(c.n[k])) { m = q; b = k; } }); const e = c.e[b]; if (m < 9) { x += e.nx * (m + r); z += e.nz * (m + r); } continue; }
      let bx = 0, bz = 0, bd = 9; for (let k = 0; k < 4; k++) { const a = c.p[k], q = c.p[(k + 1) % 4], ux = q[0] - a[0], uz = q[1] - a[1], t = clamp(((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz)), px = a[0] + ux * t, pz = a[1] + uz * t, l = Math.hypot(x - px, z - pz); if (l < bd) { bd = l; bx = px; bz = pz; } }
      if (bd < r && bd > 1e-6) { x = bx + (x - bx) / bd * r; z = bz + (z - bz) / bd * r; }
    }
  }
  return [x, z];
}
/** Shortest way on foot between two cells, as a list of points. */
function route(a, b) {
  if (a < 0 || b < 0) return null; const from = new Map([[a, -1]]), q = [a]; for (let i = 0; i < q.length; i++) { const c = q[i]; if (c === b) break; for (const n of CELLS[c].n) if (n >= 0 && !from.has(n) && canGo(c, n)) { from.set(n, c); q.push(n); } }
  if (!from.has(b)) return null; const out = []; for (let c = b; c !== a && c >= 0; c = from.get(c)) out.unshift([CELLS[c].x, CELLS[c].z]); return out;
}
const lens = { fov: 34, near: 0.8 };
function setLens(fov, near) { if (lens.fov === fov && lens.near === near) return; lens.fov = fov; lens.near = near; camera.fov = fov; camera.near = near; camera.updateProjectionMatrix(); post.nf.value.set(near, camera.far); post.uFocal.value = 0.5 / Math.tan(fov * Math.PI / 360); dustMat.uniforms.uPx.value = HH * quality / Math.tan(fov * Math.PI / 360); }
function startWalk() {
  if (walk.on) return; const ok = CELLS.filter(c => walkable(c.id)); if (!ok.length) return toast('Nowhere to stand', 'Leave a little floor free first.');
  const score = c => Math.hypot(c.x - cam.x, c.z - cam.z) - (floor[c.id] === STREET ? 3 : 0) - (c.n.some(housed) ? 1.5 : 0), at = ok.reduce((a, b) => score(b) < score(a) ? b : a);
  const open = at.n.map((n, i) => [n >= 0 && walkable(n) ? (floor[n] === STREET || floor[n] === BRIDGE ? 2 : 1) : 0, i]).sort((a, b) => b[0] - a[0])[0][1], e = at.e[open];
  closeSheets(); cam.drift = 0; hover = null; hint.visible = false; Object.assign(walk, { on: true, x: at.x, z: at.z, y: groundY(at.x, at.z), yaw: Math.atan2(-e.nx, -e.nz), face: Math.atan2(e.nx, e.nz), pitch: 0.12, go: null, v: 0, air: 0, vy: 0, who: 0 }); suit(); document.body.classList.add('walking'); drawWalk(); refreshButtons();
}
function stopWalk() { if (!walk.on) return; walk.on = false; walk.go = null; walk.stick = null; mode = null; cam.tx = walk.x * 0.7; cam.tz = walk.z * 0.7; const l = Math.hypot(cam.tx, cam.tz); if (l > PLOT_R - 1) { cam.tx *= (PLOT_R - 1) / l; cam.tz *= (PLOT_R - 1) / l; } cam.tyaw = walk.yaw; while (cam.yaw - cam.tyaw > Math.PI) cam.yaw -= TAU; while (cam.tyaw - cam.yaw > Math.PI) cam.yaw += TAU; cam.x = cam.tx; cam.z = cam.tz; document.body.classList.remove('walking'); refreshButtons(); }
/** Puts on the body of whichever resident you are. */
function suit() { if (walk.body) { scene.remove(walk.body); walk.body.geometry.dispose(); walk.body.dispose(); } walk.body = instanced(KITS[env], ['folk', 'folkB', 'folkC'][walk.who % WHO[env].length], 1); }
function drawWalk() { $('whoami').textContent = 'You are ' + WHO[env][walk.who % WHO[env].length]; $('swapme').hidden = WHO[env].length < 2; }
const P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), Q0 = new THREE.Vector3();
/** Underside of whatever hangs over a point, so that a hop below it keeps the eye outside. */
function ceilingAt(x, z) { const c = cellAt(x, z); if (c < 0 || opened(c)) return 99; for (let L = land[c] + 1; L < blocks[c].length; L++) if (blocks[c][L]) return L * H; return 99; }
/** Would a camera here be inside something? */
function inWall(x, y, z) { if (y < groundY(x, z) + 0.07) return true; for (const [u, v] of [[0.09, 0], [-0.09, 0], [0, 0.09], [0, -0.09]]) { const c = cellAt(x + u, z + v); if (c >= 0 && ((solid(c, Math.floor(y / H)) || filled(c, Math.floor(y / H)) && blocks[c][Math.floor(y / H)]) && !(y < (land[c] + 1) * H - 0.1 && opened(c)) || heightOf(c) && !solid(c, Math.floor(y / H)) && y > heightOf(c) * H && y < heightOf(c) * H + 0.55 && solid(c, heightOf(c) - 1))) return true; } return false; }
function stepWalk(dt) {
  walk.k += ((walk.on ? 1 : 0) - walk.k) * (1 - Math.exp(-dt * (walk.on ? 4.5 : 6))); if (!walk.on && walk.k < 0.004) { walk.k = 0; if (walk.body) walk.body.visible = false; setLens(34, 0.8); post.uTilt.value = post.uBrush.value; return; }
  if (walk.on) {
    if (walk.k > 0.985) walk.k = 1; walk.hop = Math.max(0, walk.hop - dt * 0.4); const h = k => keys.has(k) ? 1 : 0; let f = h('w') + h('arrowup') - h('s') - h('arrowdown'), s = h('d') - h('a'); walk.yaw += (h('arrowleft') - h('arrowright') + h('q') - h('e')) * dt * 2.1;
    if (walk.stick) { s += walk.stick[0]; f -= walk.stick[1]; } let mx = -Math.sin(walk.yaw) * f + Math.cos(walk.yaw) * s, mz = -Math.cos(walk.yaw) * f - Math.sin(walk.yaw) * s, l = Math.hypot(mx, mz);
    if (l > 0.05) walk.go = null; else if (walk.go) { const q = walk.go[0], last = walk.go.length === 1; mx = q[0] - walk.x; mz = q[1] - walk.z; l = Math.hypot(mx, mz); if (l < (last ? 0.08 : 0.25)) { walk.go.shift(); if (!walk.go.length) walk.go = null; } if (walk.go) { const y = Math.atan2(-mx, -mz), d = Math.atan2(Math.sin(y - walk.yaw), Math.cos(y - walk.yaw)); if (!mode) walk.yaw += d * Math.min(1, dt * 1.6); } }
    const sp = l > 0.05 ? Math.min(1, l) * (h('shift') ? 2.1 : 1.25) : 0; walk.v += (sp - walk.v) * Math.min(1, dt * 10); if (l > 0.05) { const a = Math.atan2(mx, mz); walk.face += Math.atan2(Math.sin(a - walk.face), Math.cos(a - walk.face)) * Math.min(1, dt * 11); walk.x += mx / l * walk.v * dt; walk.z += mz / l * walk.v * dt; }
    const px = walk.x, pz = walk.z; [walk.x, walk.z] = nudge(walk.x, walk.z, BODY_R); { [walk.x, walk.z] = dodge(walk.x, walk.z); [walk.x, walk.z] = nudge(walk.x, walk.z, BODY_R); } if (walk.go && Math.hypot(px - walk.x, pz - walk.z) > walk.v * dt * 0.9 && (walk.hop += dt) > 1.2) { walk.go = null; walk.hop = 0; }
    const gy = groundY(walk.x, walk.z); if (walk.air > 0 || walk.vy) { walk.vy -= dt * 6.2; walk.air = Math.max(0, walk.air + walk.vy * dt); if (!walk.air) { walk.vy = 0; foot(1.6); } } walk.y += clamp((gy - walk.y) * Math.min(1, dt * 14), -dt * 3, dt * 3);
    walk.stride = (walk.stride || 0) + walk.v * dt; if (walk.stride - walk.stepAt > 0.36 && !walk.air) { walk.stepAt = walk.stride; foot(1); }
  }
  // where the camera wants to be, and how far back it can get
  const cp = Math.cos(walk.pitch), dx = Math.sin(walk.yaw) * cp, dy = Math.sin(walk.pitch), dz = Math.cos(walk.yaw) * cp, ay = Math.min(walk.y + walk.air + EYE + 0.1 * clamp(walk.cur), ceilingAt(walk.x, walk.z) - 0.12), sideAt = d => 0.14 * clamp(d / 0.6); let free = 0; const want = walk.back;
  const blockedAt = d => { const side = sideAt(d); return inWall(walk.x + dx * d + Math.cos(walk.yaw) * side, ay + dy * d, walk.z + dz * d - Math.sin(walk.yaw) * side); };
  while (free < want && !blockedAt(free + 0.05)) free += 0.05; free = Math.min(free, want); walk.cur += (free - walk.cur) * (free < walk.cur ? 1 : 1 - Math.exp(-dt * 5));
  const side = sideAt(walk.cur); P0.set(walk.x + dx * walk.cur + Math.cos(walk.yaw) * side, Math.max(ay + dy * walk.cur, 0.08), walk.z + dz * walk.cur - Math.sin(walk.yaw) * side); P1.set(P0.x - dx, P0.y - dy, P0.z - dz);
  const e = walk.k * walk.k * (3 - 2 * walk.k); setLens(mix(34, 62, e), e > 0.5 ? 0.04 : 0.8); post.uTilt.value = post.uBrush.value * (1 - e);
  camera.position.lerp(P0, e); Q0.set(cam.x, cam.y, cam.z).lerp(P1, e); camera.lookAt(Q0.x, Q0.y, Q0.z); camera.updateMatrixWorld(); sky.position.copy(camera.position); U.uLook.value.set(walk.x, walk.y + 0.4, walk.z);
  const b = walk.body, st = (walk.stride || 0) * 8.7; if (b) { b.visible = walk.cur > 0.33 && e > 0.3; b.count = 1; if (b.visible) shadeAt(walk.x, walk.y, walk.z, 0.2 * (1 - clamp(walk.air * 1.4, 0, 0.6))); vP.set(walk.x, walk.y + walk.air + Math.abs(Math.sin(st)) * 0.03 * Math.min(1, walk.v), walk.z); eR.set(0, walk.face, Math.sin(st) * 0.06 * Math.min(1, walk.v)); vS.setScalar(1.5); mtx.compose(vP, qR.setFromEuler(eR), vS); b.setMatrixAt(0, mtx); b.instanceMatrix.needsUpdate = true; }
}
function hopUp() { if (!walk.air && !walk.vy) { walk.vy = 1.7; walk.air = 0.001; note(5, { len: 0.18, vol: 0.05, oct: 1 }); } }
/** A tap on the ground walks there; a tap on something is left to whoever is listening. */
function walkTap(px, py) { const p = pokeable(px, py, 1.15); if (p) return p(); const h = pick(px, py); if (!h) return; let c = h.c; if (!walkable(c)) { const n = CELLS[c].n.filter(walkable); if (!n.length) return; c = n.reduce((a, b) => Math.hypot(CELLS[a].x - walk.x, CELLS[a].z - walk.z) < Math.hypot(CELLS[b].x - walk.x, CELLS[b].z - walk.z) ? a : b); } const r = route(cellAt(walk.x, walk.z), c); if (r && r.length) { walk.go = r; walk.hop = 0; } }
