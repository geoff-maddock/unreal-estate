// ---------------------------------------------------------------- residents and things in the air
const SAVE = 'unreal-estate-v1:';
const keep = (k, v) => { try { localStorage.setItem(SAVE + k, JSON.stringify(v)); } catch (e) { /* private window */ } };
const kept = (k, or) => { try { const v = JSON.parse(localStorage.getItem(SAVE + k)); return v === null ? or : v; } catch (e) { return or; } };
creepOn = kept('creep', true) !== false;
earned = new Set([].concat(kept('secrets', [])).filter(i => i >= 0 && i < 10));
let folk = [], folkMeshes = null, flyMesh = null, flyers = [], trail = [];
const MAXF = 150, MAXA = 26, mtx = new THREE.Matrix4(), vP = new THREE.Vector3(), vS = new THREE.Vector3(), qR = new THREE.Quaternion(), eR = new THREE.Euler();
const walkable = i => i >= 0 && (!housed(i) || !!blocks[i][land[i]].o) && floor[i] !== LIQUID;
function instanced(kit, fn, max) { const g = new Geo(); g.edge = false; g.fine = 2; kit[fn](g); const m = new THREE.InstancedMesh(toGeometry([g.done()]), townMat, max); m.frustumCulled = false; m.count = 0; scene.add(m); return m; }
// soft shade under everything that walks, so it stands on the ground and does not hover
const shadeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 vQ; void main(){vQ=position.xz;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vQ; void main(){float a=smoothstep(1.,.15,length(vQ)); gl_FragColor=vec4(.03,.01,.05,a*a*.62);}' });
const shades = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), shadeMat, 340); shades.frustumCulled = false; shades.count = 0; scene.add(shades);
const mShade = new THREE.Matrix4();
function shadeAt(x, y, z, r) { if (shades.count < 340 && r > 0.01) { mShade.makeScale(r, 1, r).setPosition(x, y + 0.022, z); shades.setMatrixAt(shades.count++, mShade); } }
// ---- who lives here. Each world has the same quiet, everyday and visitors settings and one scene of its own.
const OWN = [
  { name: 'The procession', text: 'One long line of penitents, all following the first.', n: 30, line: 1 },
  { name: 'Rush hour', text: 'Everyone is late. Three times the crowd, twice the speed.', n: 130, fast: 2.1 },
  { name: 'The migration', text: 'A herd passes through, three abreast.', n: 48, line: 3 },
  { name: 'Follow the leader', text: 'They have picked a man at random and will not be shaken off.', n: 36, line: 1 },
  { name: 'Wandering monsters', text: 'Fewer wizards. Many more things from the corridor.', n: 70, monsters: true },
];
const scenes = () => [['Nobody home', 'Empty streets and lit windows.'], ['A quiet night', 'Only a few people out.'], ['Everyday life', 'The usual residents, more of them as you build.'], [OWN[env].name, OWN[env].text], ['Visitors', 'Residents of all five worlds, mixed together.']];
let crowd = { m: [2, 2, 2, 2, 2], air: true }; try { const s = JSON.parse(localStorage.getItem(SAVE + 'crowd') || 'null'); if (s && Array.isArray(s.m) && s.m.length === 5) crowd = { m: s.m.map(v => clamp(v | 0, 0, 4)), air: s.air !== false }; } catch (e) { /* first visit */ }
function setCrowd(i) { crowd.m[env] = i; housePets(); folk = []; trail = []; try { localStorage.setItem(SAVE + 'crowd', JSON.stringify(crowd)); } catch (e) { /* fine */ } }
function buildLife() {
  if (!folkMeshes) folkMeshes = KITS.flatMap((K, w) => ['folk', 'folkB', 'folkC'].filter(f => K[f]).map((f, v) => ({ w, v, m: instanced(K, f, MAXF) }))).concat(FACTIONS.slice(1).map((K, i) => ({ w: 4, v: 3 + i, t: i + 1, m: instanced(K, 'folk', 60) })));
  if (flyMesh) { scene.remove(flyMesh); flyMesh.geometry.dispose(); flyMesh.dispose(); } flyMesh = instanced(KITS[env], 'flyer', MAXA); folk = []; flyers = []; trail = []; buildPets(); buildTraffic();
}
const countBlocks = () => blocks.reduce((s, b) => s + b.reduce((t, x) => t + (x ? 1 : 0), 0), 0);
let blockCount = 0, homes = [];
/** Every secret piece in town, for the parts of them that move. */
let movers = [], partMeshes = null;
function buildMovers() {
  if (!partMeshes) partMeshes = SECRETS.map(S => S.part ? instanced(S, 'part', 64) : null); movers = [];
  for (let c = 0; c < N; c++) blocks[c].forEach((b, L) => { if (b && b.x !== undefined) movers.push({ i: b.x, c, L, b, a: facing(c, L), ph: rand(c, L, 12) * 9, top: !filled(c, L + 1), x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, sy: 1, hit: -99 }); });
}
const mBase = new THREE.Matrix4();
function stepMovers(dt, t) {
  if (!partMeshes) return; for (const m of partMeshes) if (m) m.count = 0;
  for (const m of movers) {
    const S = SECRETS[m.i], c = CELLS[m.c], M = partMeshes[m.i], since = t - m.b.b, born = since < 0 ? 0 : 1 - Math.exp(-6 * since) * Math.cos(10 * since);
    if (S.fumes && since > 0.5 && Math.random() < dt * 3) { const [x, y, z, col] = S.fumes, k = Math.cos(m.a), s = Math.sin(m.a); wisp(c.x + x * k + z * s, m.L * H + y, c.z - x * s + z * k, col); }
    if (!M || M.count >= 64) continue; S.move(m, t); if (S.poked) S.poked(m, t - m.hit, t);
    mBase.makeRotationY(m.a); mBase.setPosition(c.x, m.L * H + 0.01, c.z); vP.set(m.x, m.y * Math.min(1, born), m.z); vS.set(m.s * born, m.s * m.sy * born, m.s * born); mtx.compose(vP, qR.setFromEuler(eR.set(m.rx, m.ry, m.rz)), vS); M.setMatrixAt(M.count++, mBase.multiply(mtx));
  }
  for (const m of partMeshes) if (m) { m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = true; }
}
let hilly = false;
function census() { hilly = land.some(Boolean); findFalls(); findPlumes(); findHell(); findStirs(); readHeights(); buildMovers(); blockCount = countBlocks(); homes = CELLS.filter(c => walkable(c.id) && c.n.some(n => housed(n) && land[n] === land[c.id] && !opened(n)) && !opened(c.id)).map(c => c.id); readTown(); if (petMesh) housePets(); st.due = Math.min(st.due, now() + (st.env === env ? 1.2 : 0)); traffic.due = true; traffic.dueAt = now() + 0.35; survey.due = true; }
/** Which body a new arrival gets. */
function casting(own) { let from = env; if (creepOn && Math.random() < 0.75) { const c = homes[Math.floor(Math.random() * homes.length)]; if (c !== undefined && creepK[c] >= 0) from = creepK[c]; } { const c = homes[Math.floor(Math.random() * homes.length)], t = c !== undefined && turf[c]; if (t && Math.random() < 0.85) return folkMeshes.findIndex(q => q.t === t); } const pool = folkMeshes.map((_, i) => i).filter(i => !folkMeshes[i].t && (crowd.m[env] === 4 || folkMeshes[i].w === from)); return own && own.monsters && Math.random() < 0.7 ? pool[pool.length - 1] : pool[Math.floor(Math.random() * pool.length)]; }
function stepLife(dt, t) {
  stepGates(t); stepFalls(dt);
  const mode = crowdNow(), own = mode === 3 ? OWN[env] : null, line = own && own.line, want = !homes.length || !mode ? 0 : own ? Math.min(own.n, homes.length * 2) : Math.min(MAXF, Math.floor(blockCount / (mode === 1 ? 30 : 5)) + (mode === 1 ? 3 : 0)), fast = (own && own.fast || 1) * (1 + ([1, 2, 5].includes(weather.kind) ? 0.35 * weather.amt : 0));
  if (folk.length < want && Math.random() < dt * (own ? 20 : 8)) { const at = homes[Math.floor(Math.random() * homes.length)]; folk.push(newcomer({ a: at, b: at, k: 1, sp: 0.35 + Math.random() * 0.35, age: 0, ph: Math.random() * 9, off: (Math.random() - 0.5) * 0.24, yaw: 0, rest: 0, who: casting(own), s: 1.35 + Math.random() * 0.25 })); }
  if (folk.length > want) folk.length = want;
  if (!line) folk = folk.filter(f => walkable(f.a) || walkable(f.b)); else if (folk[0] && !walkable(folk[0].a) && !walkable(folk[0].b)) { folk = []; trail = []; }
  for (const q of folkMeshes) q.m.count = 0;
  folk.forEach((f, i) => {
    f.age += dt; const kitOf = folkMeshes[f.who].w, step_ = t * 8 * (line ? 0.55 : f.sp * fast) + f.ph; let moving = true, px, py, pz, s = Math.min(1, f.age * 2) * f.s, sway = 0; const habits = mode !== 3 && steps.length > 0; f.gone = false;
    if (line && i) { // everyone behind the first walks where the first has walked
      const q = trail[Math.floor(i / line) * (line > 1 ? 8 : 7) + (line > 1 ? i % 3 : 0)]; if (!q) return; const side = line > 1 ? (i % line - (line - 1) / 2) * 0.2 : 0; px = q[0] + Math.cos(q[3]) * side; py = q[1]; pz = q[2] - Math.sin(q[3]) * side; f.yaw += Math.atan2(Math.sin(q[3] - f.yaw), Math.cos(q[3] - f.yaw)) * Math.min(1, dt * 6);
    } else if (habits && f.stay) { // doing what they came for
      const S = f.stay; moving = false; if (S.queue) { const i = S.queue.q.indexOf(f), q = S.queue.line[i]; if (i < 0 || !q || t > S.until) { leaveQueue(f); f.stay = null; plan(f, t); return; } S.x = q[0] + f.off * 0.25; S.z = q[1]; S.yaw = q[2]; S.near = i === 0 && Math.hypot(f.at[0] - S.x, f.at[2] - S.z) < 0.06; }
      if (t > S.until && !S.queue || S.inside && !stillThere(f.task.s)) { finish(f, t); if (f.stay) return; }
      const x = S.x ?? f.at[0], z = S.z ?? f.at[2], dx = x - f.at[0], dz = z - f.at[2], l = Math.hypot(dx, dz), v = Math.min(l, dt * 0.7), to = l > 0.05 ? Math.atan2(dx, dz) : S.yaw ?? f.yaw; moving = l > 0.03; px = f.at[0] + (l ? dx / l * v : 0); pz = f.at[2] + (l ? dz / l * v : 0); py = groundY(px, pz); f.yaw += Math.atan2(Math.sin(to - f.yaw), Math.cos(to - f.yaw)) * Math.min(1, dt * 6);
      if (S.inside && t > S.knock) { s *= 1 - smooth(0, 0.4, t - S.knock) * (1 - smooth(-0.4, 0, t - S.until)); if (s < 0.02) { f.at = [px, py, pz]; f.gone = true; return; } } if (S.sway && !moving) sway = Math.sin(t * 2.4 + (S.sway > 1 ? 0 : 0.2 * f.ph)) * 0.1;
    } else {
      if (habits && f.rest <= 0 && f.k >= 1) { f.a = f.b; f.k = 1; if (f.path && f.path.length && !walkable(f.path[0])) f.path = null; if (!f.path) plan(f, t); if (f.path && f.path.length) { f.b = f.path.shift(); f.k = 0; } else if (f.path) { arrive(f, t); if (!f.at) f.at = [CELLS[f.a].x, land[f.a] * H, CELLS[f.a].z]; f.gone = !f.stay; if (f.stay) f.k = 1; } }
      if (f.rest > 0) f.rest -= dt; else f.k += dt * (line ? 0.55 : f.sp * fast);
      if (f.k >= 1 && !habits) { const prev = f.a; f.a = f.b; f.k = 0; const o = CELLS[f.a].n.filter(n => canGo(f.a, n)), st = o.filter(i => floor[i] === STREET || floor[i] === BRIDGE), pick = (st.length && Math.random() < 0.9 ? st : o), go = pick.filter(i => i !== prev); f.b = (go.length ? go : pick.length ? pick : [f.a])[Math.floor(Math.random() * Math.max(1, (go.length || pick.length || 1)))]; if (!line && fast < 1.5 && Math.random() < 0.12) f.rest = 1 + Math.random() * 3; }
      const A = CELLS[f.a], B = CELLS[f.b], h = c => floor[c.id] === BRIDGE ? 0.22 : floor[c.id] === GARDEN ? 0.08 : 0.02, dx = B.x - A.x, dz = B.z - A.z, l = Math.hypot(dx, dz) || 1, off = line ? 0 : f.off; moving = f.a !== f.b && f.rest <= 0;
      const to = Math.atan2(dx, dz); if (f.a !== f.b) f.yaw += Math.atan2(Math.sin(to - f.yaw), Math.cos(to - f.yaw)) * Math.min(1, dt * 6 * fast);
      px = mix(A.x, B.x, f.k) + dz / l * off; py = mix(h(A), h(B), f.k); pz = mix(A.z, B.z, f.k) - dx / l * off;
      f.k = Math.min(f.k, 1); if (habits && f.at) { const l = Math.hypot(px - f.at[0], pz - f.at[2]), m = dt * 1.4 * f.sp + 0.004; if (l > m * 1.6 && l < 1.5) { px = f.at[0] + (px - f.at[0]) / l * m * 1.6; pz = f.at[2] + (pz - f.at[2]) / l * m * 1.6; } }
      if (hilly) { const g = groundY(px, pz); py = f.at && Math.abs(f.at[1] - g) < 1.2 ? f.at[1] + (g - f.at[1]) * Math.min(1, dt * 12) : g; }
      if (line) { const q = trail[0]; if (!q || Math.hypot(q[0] - px, q[2] - pz) > 0.06) { trail.unshift([px, py, pz, f.yaw]); if (trail.length > 420) trail.length = 420; } }
    }
    if (walk.on) { const dx = px - walk.x, dz = pz - walk.z, l = Math.hypot(dx, dz) || 1; if (l < 0.42) { px = walk.x + dx / l * 0.42; pz = walk.z + dz / l * 0.42; } }
    [px, pz] = dodge(px, pz, 0.09); [px, pz] = aside(px, pz); f.at = [px, py, pz]; const M = folkMeshes[f.who].m, jump = t - (f.hopAt ?? -9), up = jump > 0 && jump < 0.5 ? Math.sin(jump / 0.5 * Math.PI) * 0.16 : 0, bob = moving ? Math.abs(Math.sin(step_ * 2)) * (kitOf === 2 ? 0.11 : 0.04) : 0; if (M.count >= MAXF) return;
    shadeAt(px, py, pz, 0.13 * s); vP.set(px, py + bob + up, pz); eR.set(0, f.yaw, sway || moving ? sway + (moving ? Math.sin(step_) * 0.07 : 0) : 0); vS.setScalar(s); mtx.compose(vP, qR.setFromEuler(eR), vS); f.slot = M.count; f.walks = moving; f.size = s; M.setMatrixAt(M.count++, mtx);
  });
  for (const q of folkMeshes) { q.m.visible = q.m.count > 0; if (q.m.count) q.m.instanceMatrix.needsUpdate = true; }
  const wantA = !crowd.air || !show.fx ? 0 : Math.min(MAXA, 5 + Math.floor(blockCount / 22)); if (flyers.length > wantA) flyers.length = wantA; while (flyers.length < wantA) { const i = flyers.length; flyers.push({ r: 3.5 + rand(i, 1) * 10, h: 2.5 + rand(i, 2) * 6, sp: (0.1 + rand(i, 3) * 0.16) * (rand(i, 4) < 0.5 ? -1 : 1), a: rand(i, 5) * TAU, cx: (rand(i, 6) - 0.5) * 7, cz: (rand(i, 7) - 0.5) * 7, ph: rand(i, 8) * 9 }); }
  flyers.forEach((f, i) => {
    const k = env === 0 ? 2.6 : env === 1 ? 2 : env === 2 ? 0.45 : env === 4 ? 1.7 : 1; f.a += dt * f.sp * k; const wob = env === 0 ? Math.sin(t * 1.7 + f.ph) * 0.9 : env === 1 ? 0 : Math.sin(t * 0.5 + f.ph) * 0.6;
    vP.set(f.cx + Math.cos(f.a) * f.r, f.h + wob, f.cz + Math.sin(f.a) * f.r); const dir = Math.sign(f.sp); eR.set(0, Math.atan2(-Math.sin(f.a) * dir, Math.cos(f.a) * dir), env === 1 ? dir * 0.18 : 0);
    if (env === 0 || env === 4) vS.set(1.2, env === 4 ? 1.25 + 0.2 * Math.sin(t * 9 + f.ph) : 1.2 * Math.sin(t * 13 + f.ph) + 0.25, 1.2); else if (env === 2) { const p = Math.sin(t * 2.2 + f.ph); vS.set(1.5 - p * 0.2, 1.5 + p * 0.25, 1.5 - p * 0.2); } else if (env === 3) { eR.y += Math.sin(t * 5 + f.ph) * 0.22; vS.setScalar(1.7); } else vS.setScalar(1.25);
    mtx.compose(vP, qR.setFromEuler(eR), vS); flyMesh.setMatrixAt(i, mtx);
  });
  flyMesh.count = flyers.length; flyMesh.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- puffs, when something lands or goes
const PN = 260, puff = { p: new Float32Array(PN * 3), v: new Float32Array(PN * 3), l: new Float32Array(PN), c: new Float32Array(PN * 3), i: 0 };
const puffGeo = new THREE.BufferGeometry(); puffGeo.setAttribute('position', new THREE.BufferAttribute(puff.p, 3)); puffGeo.setAttribute('life', new THREE.BufferAttribute(puff.l, 1)); puffGeo.setAttribute('col', new THREE.BufferAttribute(puff.c, 3));
const puffMat = new THREE.ShaderMaterial({ uniforms: { uPx: dustMat.uniforms.uPx }, transparent: true, depthWrite: false, vertexShader: 'attribute float life; attribute vec3 col; varying float vL; varying vec3 vC; uniform float uPx; void main(){vL=life;vC=col;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=life>0.?uPx*(.07+.16*(1.-life))/-v.z:0.;}', fragmentShader: 'varying float vL; varying vec3 vC; void main(){float d=length(gl_PointCoord-.5); if(d>.5||vL<=0.)discard; gl_FragColor=vec4(vC,smoothstep(.5,.3,d)*vL*.75);}' });
const puffs = new THREE.Points(puffGeo, puffMat); puffs.frustumCulled = false; scene.add(puffs);
function burst(x, y, z, col, n = 10, up = 0.6) { const c = new THREE.Color(col); for (let k = 0; k < n; k++) { const i = puff.i = (puff.i + 1) % PN, a = Math.random() * TAU, s = 0.5 + Math.random(); puff.p.set([x + Math.cos(a) * 0.35, y + Math.random() * 0.15, z + Math.sin(a) * 0.35], i * 3); puff.v.set([Math.cos(a) * s, Math.random() * up, Math.sin(a) * s], i * 3); puff.l[i] = 1; puff.c.set([c.r, c.g, c.b], i * 3); } }
/** One slow curl of steam or smoke. */
function wisp(x, y, z, col) { const c = new THREE.Color(col), i = puff.i = (puff.i + 1) % PN; puff.p.set([x + (Math.random() - 0.5) * 0.08, y, z + (Math.random() - 0.5) * 0.08], i * 3); puff.v.set([(Math.random() - 0.5) * 0.1, 0.5, (Math.random() - 0.5) * 0.1], i * 3); puff.l[i] = 0.8; puff.c.set([c.r, c.g, c.b], i * 3); }
function stepPuffs(dt) { let any = false; for (let i = 0; i < PN; i++) if (puff.l[i] > 0) { any = true; puff.l[i] -= dt * 1.7; for (let k = 0; k < 3; k++) { puff.p[i * 3 + k] += puff.v[i * 3 + k] * dt; puff.v[i * 3 + k] *= 1 - dt * 3; } } if (any || stepPuffs.was) { for (const k of ['position', 'life', 'col']) puffGeo.attributes[k].needsUpdate = true; } stepPuffs.was = any; }
