// ---------------------------------------------------------------- mutated buildings, the parts that move
// Walkers get up after dark and go for a walk: the house is lifted out of its cell
// as one mesh and a mesh for each leg, follows a path through the streets, looks in
// on a friend or squares up to a rival, and comes home. Feuding buildings throw
// things at each other. Light runs along whatever ties them together.
let trips = [], shots = [], napUntil = new Map(), feudAt = new Map(), feudTold = new Set(), beadMesh = null, shotMesh = null, editsSeen = 0, stillSince = 0;
const OUT_MOST = 3, dark = () => U.uNight.value > 0.42;

// ---- lifting a house off the ground
/** Cuts runs of points out of a finished cell and puts them round a middle of their own. */
function cutOut(list, x, y, z) {
  const n = list.reduce((s, [, a, b]) => s + b - a, 0), o = { p: new Float32Array(n * 3), n: new Int8Array(n * 3), c: new Uint8Array(n * 3), f: new Float32Array(n * 4), o: new Float32Array(n * 4) }; let at = 0;
  for (const [g, a, b] of list) { for (const [k, w] of [['p', 3], ['n', 3], ['c', 3], ['f', 4]]) o[k].set(g[k].subarray(a * w, b * w), at * w); at += b - a; } for (let i = 0; i < n; i++) { o.p[i * 3] -= x; o.p[i * 3 + 1] -= y; o.p[i * 3 + 2] -= z; o.o[i * 4 + 3] = -99; } return o;
}
const oneMesh = part => { const m = new THREE.InstancedMesh(toGeometry([part]), townMat, 1); m.frustumCulled = false; m.receiveShadow = true; scene.add(m); return m; };
function liftOut(B) {
  const body = [], legs = []; for (const c of B.cells) { carving = { legs: [], feet: 0 }; let g, cut; try { g = buildCell(c); cut = carving; } finally { carving = null; } let a = cut.feet; for (const [s, e, hip, foot] of cut.legs) { body.push([g, a, s]); a = e; legs.push({ hip, foot, part: [g, s, e] }); } body.push([g, a, g.p.length / 3]); }
  const y = B.G * H; return { m: oneMesh(cutOut(body, B.cx, y, B.cz)), legs: legs.map((l, i) => ({ m: oneMesh(cutOut([l.part], ...l.hip)), hip: [l.hip[0] - B.cx, l.hip[1] - y, l.hip[2] - B.cz], long: Math.max(0.3, l.hip[1] - l.foot[1]), i })) };
}
const dropMesh = m => { scene.remove(m); m.geometry.dispose(); m.dispose(); };
/** Puts a walker straight back in its cell. */
function putHome(T, redraw = true) { trips = trips.filter(q => q !== T); dropMesh(T.m); T.legs.forEach(l => dropMesh(l.m)); T.B.trip = null; napUntil.set(T.root, now() + 14 + Math.random() * 26); if (redraw) T.B.cells.forEach(c => dirty.add(c)); }
const allHome = () => { [...trips].forEach(T => putHome(T)); };
onPlot(() => { trips.forEach(T => { dropMesh(T.m); T.legs.forEach(l => dropMesh(l.m)); }); trips = []; shots = []; napUntil.clear(); feudAt.clear(); });
/** After an edit: a walker whose house is just as it was stays out. Any other is back in its cell. */
function keepTrips() { for (const T of [...trips]) { const B = grown[T.root]; if (kinOn && B && B.sig === T.B.sig && !B.quiet) { B.trip = T; T.B = B; } else { T.B.cells.forEach(c => { if (grown[c]) grown[c].trip = null; }); putHome(T); } } }

// ---- where it goes
const stepOn = (B, c) => c >= 0 && (B.set.has(c) || !housed(c) && floor[c] !== LIQUID);
/** The cheapest ways from a cell, for something as wide as a house. */
function waysFor(B, from, far = 15) {
  const cost = new Map([[from, 0]]), prev = new Map(), open = [from]; while (open.length) { let k = 0; for (let i = 1; i < open.length; i++) if (cost.get(open[i]) < cost.get(open[k])) k = i; const c = open.splice(k, 1)[0], d = cost.get(c); if (d > far) continue;
    for (const n of CELLS[c].n) { if (!stepOn(B, n) || Math.abs(land[n] - land[c]) > 1) continue; const tight = CELLS[n].n.filter(m => m < 0 || housed(m) && !B.set.has(m)).length, e = d + 1 + tight * 0.9 + (propsOn.get(n) ? 1.6 : 0) + (wards[n] && wards[n].items.some(w => w.r) ? 1.4 : 0) + (land[n] !== land[c] ? 1 : 0) + (trips.some(q => q.B !== B && Math.hypot(q.x - CELLS[n].x, q.z - CELLS[n].z) < 1.7) ? 5 : 0); if (e < (cost.get(n) ?? 1e9)) { cost.set(n, e); prev.set(n, c); if (!open.includes(n)) open.push(n); } } }
  return { cost, prev };
}
/** Sends a walker to a cell, or home. */
function routeTo(T, goal) { const at = cellAt(T.x, T.z), W_ = waysFor(T.B, at < 0 ? T.root : at, 60); if (!W_.cost.has(goal)) return false; const p = [goal]; while (W_.prev.has(p[0])) p.unshift(W_.prev.get(p[0])); const pts = p.map(c => [CELLS[c].x, 0, CELLS[c].z]); if (goal === T.root) pts[pts.length - 1] = [T.B.cx, 0, T.B.cz]; pts[0] = [T.x, 0, T.z]; if (pts.length < 2) pts.push([pts[0][0] + 0.01, 0, pts[0][2]]); T.path = curve(pts, (pts.length - 1) * 6); T.k = 0; T.rest = 0; return true; }
/** Somewhere worth going: to look at a rival, to stand by a friend, or nowhere much. */
function nextStop(T) {
  const B = T.B, W_ = waysFor(B, cellAt(T.x, T.z), 14), all = [...W_.cost].filter(([c, d]) => !B.set.has(c) && d > 2).map(q => q[0]); if (!all.length) return false; const near = beasts.filter(C => C !== B && !C.trip && !T.seen.has(C.root)), by = C => all.reduce((a, c) => { const d = Math.min(...C.cells.map(k => Math.hypot(CELLS[k].x - CELLS[c].x, CELLS[k].z - CELLS[c].z))); return d < a[1] ? [c, d] : a; }, [-1, 4.2]), foes = near.filter(C => rivals(B, C)), kin = near.filter(C => !rivals(B, C)), list = Math.random() < 0.65 && foes.length ? foes : Math.random() < 0.5 && kin.length ? kin : null;
  if (list) { const C = list[Math.floor(Math.random() * list.length)], [c] = by(C); T.seen.add(C.root); if (c >= 0 && routeTo(T, c)) { T.look = C; return true; } } T.look = null; return routeTo(T, all[Math.floor(Math.random() * all.length)]);
}
function setOut(B) {
  if (!B.lift || B.trip || B.quiet || !kinOn) return null; const T = { B, root: B.root, x: B.cx, z: B.cz, y: B.G * H, yaw: 0, face: facing(B.root, land[B.root]), stops: 2 + Math.floor(Math.random() * 3), seen: new Set(), go: 0, gait: 0, k: 0, rest: 0, path: null, home: false, born: now(), late: now() + 80 }; if (!nextStop(T)) { napUntil.set(B.root, now() + 20); return null; }
  Object.assign(T, liftOut(B)); trips.push(T); B.trip = T; B.cells.forEach(c => dirty.add(c)); burst(B.cx, B.G * H + 0.1, B.cz, KITS[env].groundCol.cliff, 14, 0.7); [0, 2, 4].forEach((k, i) => note(k - 7, { len: 0.35, vol: 0.05, when: i * 0.16 })); return T;
}
function callHome(T) { if (!T || T.home) return; T.home = true; T.look = null; T.hurry = 1.9; if (!routeTo(T, T.root)) putHome(T); note(2, { len: 0.2, vol: 0.08 }); note(-1, { len: 0.3, vol: 0.08, when: 0.12 }); say(() => trips.includes(T) && [T.x, T.y + T.B.lift + T.B.h * H + 0.7, T.z], 'Walker', T.B.gen > 1 ? 'It heard you. It is going home, and it is not hurrying.' : 'It heard you. It is coming home.'); }
/** The walker under a point, if one is out and in the way. */
function tripAt(px, py) { rayFrom(px, py); let best = null, bt = 1e9; for (const T of trips) for (let L = 0; L < T.B.h; L++) { const dx = T.x - ro.x, dy = T.y + T.B.lift + (L + 0.5) * H - ro.y, dz = T.z - ro.z, t = dx * rd.x + dy * rd.y + dz * rd.z; if (t > 0 && t < bt && dx * dx + dy * dy + dz * dz - t * t < 0.52) { bt = t; best = T; } } return best; }
const qW = new THREE.Quaternion(), qL = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), aX = new THREE.Vector3(), bV = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
function stepTrip(T, dt, t) {
  const B = T.B, big = B.lift, pace = (0.42 + 0.3 * big) * (T.hurry || 1), n = T.path.length - 1; let want = 0, aimAt = null;
  if (t > T.late && !T.home) { T.home = true; T.look = null; if (!routeTo(T, T.root)) return putHome(T); }
  if (T.rest > 0) { T.rest -= dt; if (T.look) { aimAt = Math.atan2(T.look.cx - T.x, T.look.cz - T.z); if (T.rest < T.fire) { T.fire = -1; if (rivals(B, T.look) && T.look.stage >= 0) throwAt(B, T.look); } } if (T.rest <= 0) { if (--T.stops <= 0 || !nextStop(T)) { T.home = true; T.look = null; if (!routeTo(T, T.root)) return putHome(T); } } }
  else if (T.k < n) { const i = Math.min(n - 1, Math.floor(T.k)), a = T.path[i], b = T.path[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 0.01, j = Math.min(n, i + 4), to = Math.atan2(T.path[j][0] - T.x, T.path[j][2] - T.z), off = Math.abs(Math.atan2(Math.sin(to - T.face - T.yaw), Math.cos(to - T.face - T.yaw))); aimAt = to; want = off > 0.9 ? 0.25 : 1; T.k = Math.min(n, T.k + pace * T.go * dt / l); const f = T.k - i, k = Math.min(1, f); T.x = mix(a[0], b[0], k); T.z = mix(a[2], b[2], k); if (off > 0.9) want = Math.max(want, 0.3); if (trips.some(q => q !== T && trips.indexOf(q) < trips.indexOf(T) && q.go > 0.1 && Math.hypot(q.x - T.x, q.z - T.z) < 2.1 && Math.cos(Math.atan2(q.x - T.x, q.z - T.z) - to) > 0.2)) want = 0; }
  else if (T.home) { T.yaw = turnTo(T.yaw, 0, Math.min(1, dt * 3)); T.x += (B.cx - T.x) * Math.min(1, dt * 4); T.z += (B.cz - T.z) * Math.min(1, dt * 4); want = Math.abs(Math.sin(T.yaw / 2)) > 0.05 ? 0.4 : 0; if (Math.abs(Math.atan2(Math.sin(T.yaw), Math.cos(T.yaw))) < 0.02 && T.go < 0.1) { burst(B.cx, B.G * H + 0.1, B.cz, KITS[env].groundCol.cliff, 10, 0.5); note(-7, { len: 0.4, vol: 0.06 }); return putHome(T); } }
  else { T.rest = T.look ? 6 + Math.random() * 5 : 2 + Math.random() * 4; T.fire = T.look ? T.rest * 0.55 : -1; }
  T.go += (want - T.go) * Math.min(1, dt * 3); if (aimAt !== null) T.yaw = turnTo(T.yaw, aimAt - T.face, Math.min(1, dt * (T.hurry ? 3.2 : 2))); const long = T.legs.length ? T.legs[0].long : 0.6; T.gait += dt * pace * Math.max(T.go, 0) * Math.PI / (0.62 * long);
  const gy = groundY(T.x, T.z); T.y += (gy - T.y) * Math.min(1, dt * 5); const bob = 0.05 * T.go * Math.abs(Math.sin(T.gait)) * big, glare = T.rest > 0 && T.look && rivals(B, T.look) ? 0.05 * Math.sin(t * 9) * smooth(0, 1, 1 - Math.abs(T.rest - T.fire - 0.6)) : 0, breathe = 0.018 * Math.sin(t * 1.7 + T.root);
  qW.setFromAxisAngle(UP, T.yaw); qL.setFromAxisAngle(aX.set(Math.sin(T.face), 0, Math.cos(T.face)), 0.045 * T.go * Math.sin(T.gait)); const rock = qR.copy(qW).multiply(qL); vP.set(T.x, T.y + bob + breathe + glare, T.z); T.m.setMatrixAt(0, mtx.compose(vP, rock, ONE)); T.m.instanceMatrix.needsUpdate = true;
  aX.set(Math.cos(T.face), 0, -Math.sin(T.face)); const two = T.legs.length === 2; for (const l of T.legs) { const p = T.gait + (l.i % 2 ? Math.PI : 0) + (two ? 0 : (l.i >> 1) * 0.5), s = Math.sin(p) * 0.34 * T.go, up = Math.max(0, Math.cos(p)) * 0.16 * long * T.go; bV.set(...l.hip).applyQuaternion(qW); vP.set(T.x + bV.x, T.y + bV.y + bob * 0.5 + breathe * 0.5 + up, T.z + bV.z); qL.setFromAxisAngle(aX, -s); l.m.setMatrixAt(0, mtx.compose(vP, eQ.copy(qW).multiply(qL), ONE)); l.m.instanceMatrix.needsUpdate = true; }
  shadeAt(T.x, gy, T.z, 0.85 + 0.25 * B.n); const beat = Math.floor(T.gait / Math.PI); if (beat !== T.beat) { T.beat = beat; if (T.go > 0.4 && dt < 0.2) { startle(T.x, T.z); note(-14 + (beat % 2) * 2, { len: 0.16, vol: 0.022 * (0.6 + big), wave: 'sine' }); if (Math.random() < 0.6) wisp(T.x + (Math.random() - 0.5), gy + 0.05, T.z + (Math.random() - 0.5), '#8a7a86'); } }
}
const eQ = new THREE.Quaternion();
/** What is left in the cell while its house is out. */
function nestOn(g, c, B) {
  const { e, P } = limbInk(B.mix[0]), r = n => rand(c.id, n, 361), y = land[c.id] * H, R = c.r * 0.8; g.pop = [c.x, y, c.z, -99]; g.rnd = 0; g.M = null; g.paint(shade(KITS[env].groundCol.cliff, 0.8), M_.DIRT, 0.4); g.lathe(c.x, y, c.z, [[R * 1.12, 0], [R * 0.95, 0.07], [R * 0.72, 0.045], [R * 0.4, 0.012], [0.001, 0.01]], 18);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r(i) * 0.4, b = a + 0.75 + 0.3 * r(20 + i), q = R * (0.86 + 0.16 * r(40 + i)), at = (k, h) => [c.x + Math.cos(k) * q, y + h, c.z + Math.sin(k) * q]; limb(g, e, P, [at(a, 0.04), at((a + b) / 2, 0.1 + 0.05 * r(50 + i)), at(b, 0.05)], 0.032, 0.012, n => r(n + 60 + i * 11), 5); }
  if (c.id !== B.root) return; g.M = null; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + r(70); footPrint(g, c.x + Math.cos(a) * R * 0.45, y + 0.018, c.z + Math.sin(a) * R * 0.45, a, P); } }
const footPrint = (g, x, y, z, a, P) => { g.place(x, y, z, -a); g.paint('#1c161c', M_.BASALT, 0.3); g.lathe(0, 0, 0, [[0.13, 0], [0.09, 0.006], [0.001, 0.004]], 10, { sz: 1.5 }); g.M = null; };

// ---- what they throw
const SHOTS = {
  s0(g) { g.paint('#2b1512', M_.BASALT, 0.4); g.ball(0, 0, 0, 0.1, 8); g.paint('#ff6a1a', M_.NEON, 0.1); for (let i = 0; i < 5; i++) { const a = i * 1.3; g.tube([[Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.02], [Math.cos(a + 0.8) * 0.108, Math.sin(a + 0.8) * 0.108, -0.02]], 0.014, 4); } g.paint('#ff8a24', M_.FLAME, 0.2); g.M = (x, y, z) => [x, z, -y]; blaze(g, 0, 0, 0, 0.6, 0.13, 0, 10); blaze(g, 0, 0, 0, 0.5, 0.11, Math.PI / 2, 10); g.M = null; },
  s1(g) { g.paint('#c9d2e4', M_.PANEL); g.M = (x, y, z) => [x, z, y]; g.lathe(0, -0.16, 0, [[0.03, 0], [0.045, 0.03], [0.045, 0.22], [0.001, 0.33]], 8); g.M = null; g.paint('#ff3f8a', M_.NEON, 0.1); for (const a of [0, 2.1, 4.2]) g.tube([[Math.cos(a) * 0.04, Math.sin(a) * 0.04, -0.05], [Math.cos(a) * 0.1, Math.sin(a) * 0.1, -0.17]], 0.01, 4); g.paint('#2fe6ff', M_.NEON, 0.1); g.tube([[0, 0, -0.16], [0, 0, -0.5]], t => 0.035 * (1 - t) + 0.004, 6); },
  s2(g) { g.paint('#ff7fc0', M_.SHELL, 0.4); g.ball(0, 0, 0, 0.12, 10); g.paint('#ffe66a', M_.NEON, 0.1); for (let i = 0; i < 12; i++) { const y = 1 - (i + 0.5) / 6, r = Math.sqrt(1 - y * y), a = i * 2.4, u = [Math.cos(a) * r, y, Math.sin(a) * r]; g.tube([u.map(v => v * 0.11), u.map(v => v * 0.19)], 0.008, 4); g.ball(...u.map(v => v * 0.2), 0.022, 5); } },
  s3(g) { g.paint('#c23a5e', M_.CHECK); g.box(-0.13, 0.13, -0.2, 0.2, -0.02, 0.02); g.paint('#f4e3c4'); g.box(-0.155, 0.155, 0.2, 0.235, -0.03, 0.03); for (const s of [-1, 1]) g.box(s * 0.155 - 0.02, s * 0.155 + 0.02, -0.2, 0.2, -0.03, 0.03); g.paint('#ffd46a', M_.NEON, 0.2); g.ball(0.08, -0.01, 0.035, 0.022, 7); g.ball(0.08, -0.01, -0.035, 0.022, 7); },
  s4(g) { g.paint('#8dff3a', M_.CRYSTAL, 0.4); g.M = (x, y, z) => [x, z, y]; g.lathe(0, -0.16, 0, [[0.001, 0], [0.07, 0.12], [0.05, 0.2], [0.001, 0.38]], 6, { smooth: false }); g.M = null; g.paint('#ff4fd0', M_.NEON, 0.1); for (const [R, z] of [[0.13, -0.02], [0.09, -0.14]]) g.tube(Array.from({ length: 15 }, (_, i) => [Math.cos(i / 14 * TAU) * R, Math.sin(i / 14 * TAU) * R, z]), 0.009, 4); },
};
const HITS = [['#ff7a20', '#4a2a24'], ['#2fe6ff', '#ff3f8a'], ['#ff9ad0', '#ffe66a'], ['#f4e3c4', '#c23a5e'], ['#8dff3a', '#ff4fd0']], BEADS = { b0(g) { bead(g, '#ff5a20'); }, b1(g) { bead(g, LAMPS[1]); }, b2(g) { bead(g, '#ff86d0'); }, b3(g) { bead(g, LAMPS[3]); }, b4(g) { bead(g, LAMPS[4]); } }, bead = (g, c) => { g.paint(c, M_.NEON, 0.05); g.ball(0, 0, 0, 0.05, 8); };
/** A point high on a building, wherever it is right now. */
function brow(B) { if (B.trip) return [B.trip.x, B.trip.y + B.lift + B.h * H + 0.2, B.trip.z]; const c = CELLS[B.peak], p = [c.x, B.top * H + B.lift + (B.form === 2 || B.form === 6 ? 0.9 : 0.35), c.z]; morph(B, p, 1); return p; }
function flank(C, from) { if (C.trip) return [C.trip.x, C.trip.y + C.lift + C.h * H * 0.5, C.trip.z]; const near = [...C.cells].sort((a, b) => Math.hypot(CELLS[a].x - from[0], CELLS[a].z - from[2]) - Math.hypot(CELLS[b].x - from[0], CELLS[b].z - from[2])), c = near[Math.floor(Math.random() * Math.min(3, near.length))], q = CELLS[c], d = Math.hypot(from[0] - q.x, from[2] - q.z) || 1, p = [q.x + (from[0] - q.x) / d * q.r, (land[c] + (heightOf(c) - land[c]) * (0.35 + 0.6 * Math.random())) * H + C.lift, q.z + (from[2] - q.z) / d * q.r]; morph(C, p, 1); return p; }
function throwAt(B, C) { if (shots.length >= 24 || !show.fx) return; const e = limbsOf(B.mix[0]), a = brow(B), z = flank(C, a), d = Math.hypot(z[0] - a[0], z[2] - a[2]), n = e === 1 ? 3 : e === 2 ? 2 : 1; for (let i = 0; i < n; i++) shots.push({ e, a, z: z.map(v => v + (i ? (Math.random() - 0.5) * 0.7 : 0)), t: -0.13 * i, d: Math.max(0.5, d / [5.5, 11, 3.6, 5, 6.5][e]), up: [0.42, 0.08, 0.5, 0.35, 0.2][e] * d + 0.25, s: 0.85 + 0.18 * B.gen, B, C }); burst(...a, HITS[e][0], 5, 0.5); note([-4, 6, 3, 1, 8][e], { len: 0.3, vol: 0.035 }); }
const shotAt = (S, k) => [mix(S.a[0], S.z[0], k), mix(S.a[1], S.z[1], k) + S.up * 4 * k * (1 - k), mix(S.a[2], S.z[2], k)];
function stepShots(dt, t) {
  for (const S of [...shots]) { S.t += dt; const k = S.t / S.d; if (k < 0) continue; if (k >= 1) { shots.splice(shots.indexOf(S), 1); if (dt < 0.2) { const [c1, c2] = HITS[S.e]; burst(...S.z, c1, 12, 1.4); burst(...S.z, c2, 7, 0.8); note([-9, 11, 5, 2, 9][S.e], { len: 0.45, vol: 0.04 }); startle(S.z[0], S.z[2]); } continue; }
    const p = shotAt(S, k), q = shotAt(S, Math.min(1, k + 0.02)), dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], yaw = Math.atan2(dx, dz), tilt = -Math.atan2(dy, Math.hypot(dx, dz)); setLive(shotMesh[S.e], p[0], p[1], p[2], S.e === 3 ? t * 9 : tilt, yaw + (S.e === 2 ? t * 3 : 0), S.e === 3 ? t * 4 : t * 5, S.s); if (dt < 0.2 && Math.random() < dt * 26) wisp(p[0], p[1], p[2], HITS[S.e][Math.random() < 0.6 ? 0 : 1]); }
}
/** Light along everything that joins one thing to another. */
function stepBeads(t) {
  const run = (o, pts, e, n, speed, phase, beat) => { if (!o.run) { const m = pts.length * 5; o.run = curve(pts, m); o.len = 0; for (let i = 0; i < m; i++) o.len += Math.hypot(...o.run[i].map((v, j) => v - o.run[i + 1][j])); } const m = o.run.length - 1, N_ = Math.max(1, Math.round(o.len / n)); for (let i = 0; i < N_; i++) { const u = ((t * speed / o.len + i / N_ + phase) % 1 + 1) % 1, x = u * m, k = Math.min(m - 1, Math.floor(x)), a = o.run[k], b = o.run[k + 1], s = Math.sin(Math.min(1, u * 8, (1 - u) * 8) * Math.PI / 2) * beat; if (s > 0.05) setLive(beadMesh[e], mix(a[0], b[0], x - k), mix(a[1], b[1], x - k) + 0.05, mix(a[2], b[2], x - k), 0, 0, 0, s); } };
  for (const B of beasts) if (B.veins && B.veins.length) { const e = limbsOf(B.mix[0]), k = (t * 1.1 + B.root) % 1, beat = 0.75 + 0.9 * Math.exp(-((k - 0.15) ** 2) * 90) + 0.5 * Math.exp(-((k - 0.4) ** 2) * 90); B.veins.forEach((v, i) => run(v, v, e, 1.9, 0.75, i * 0.31, beat)); }
  pacts.forEach((p, i) => { if (p.pts) { run(p.there || (p.there = {}), p.pts, limbsOf(p.a.mix[0]), 3.2, 0.9, i * 0.4, 1.15); run(p.back || (p.back = {}), p.pts, limbsOf(p.b.mix[0]), 3.2, -0.7, i * 0.2 + 0.5, 1.15); } });
}
function stepBeasts(dt, t) {
  if (undoStack.length !== editsSeen || painting) { editsSeen = undoStack.length; stillSince = t; } if (!beasts.length && !trips.length && !shots.length) { if (beadMesh && beadMesh[0].visible) [...beadMesh, ...shotMesh].forEach(m => { m.visible = false; }); return; }
  if (!beadMesh) { beadMesh = [0, 1, 2, 3, 4].map(i => instanced(BEADS, 'b' + i, 90)); shotMesh = [0, 1, 2, 3, 4].map(i => instanced(SHOTS, 's' + i, 24)); } const all = [...beadMesh, ...shotMesh]; for (const m of all) m.count = 0;
  if (dark() && t - stillSince > 6 && trips.length < OUT_MOST) for (const B of beasts) if (B.lift && !B.trip && B.stage >= 1 && dt < 0.2) { const w = napUntil.get(B.root); if (w === undefined) napUntil.set(B.root, t + 2 + Math.random() * 9); else if (t > w) { setOut(B); break; } }
  for (const T of [...trips]) { if (!dark() && !T.home) { T.home = true; T.look = null; if (!routeTo(T, T.root)) { putHome(T); continue; } } stepTrip(T, dt, t); }
  if (show.fx) { for (const p of pacts) { if (!p.foe || Math.min(p.a.stage, p.b.stage) < 2) continue; const k = p.a.root + '-' + p.b.root, w = feudAt.get(k); if (w === undefined) { feudAt.set(k, t + 1.5 + Math.random() * 5); if (!feudTold.has(k)) { feudTold.add(k); if (Math.max(p.a.born, p.b.born) > t - 60) toast('A feud has started', `A ${FORMS[p.a.form].name} of ${styleName(p.a.mix[0])} and a ${FORMS[p.b.form].name} of ${styleName(p.b.mix[0])} both want the ground between them.`); } } else if (t > w) { feudAt.set(k, t + 4 + Math.random() * 7); const [a, b] = Math.random() < 0.5 ? [p.a, p.b] : [p.b, p.a]; throwAt(a, b); } } stepShots(dt, t); stepBeads(t); } else shots = [];
  for (const m of all) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
}
/** Whether mutated buildings may do any of this. */
function setKin(on) { if (kinOn === on) return; kinOn = on; keep('kin', on); allHome(); shots = []; planWards(now()).forEach(i => dirty.add(i)); creepAt = 0; }
kinOn = kept('kin', true) !== false;
