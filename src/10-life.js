// ---------------------------------------------------------------- residents and things in the air
let folk = [], folkMesh = null, flyMesh = null, flyers = [];
const MAXF = 70, MAXA = 26, mtx = new THREE.Matrix4(), vP = new THREE.Vector3(), vS = new THREE.Vector3(), qR = new THREE.Quaternion(), eR = new THREE.Euler();
const walkable = i => i >= 0 && !filled(i, 0) && floor[i] !== LIQUID;
function instanced(kit, fn, max) { const g = new Geo(); g.edge = false; kit[fn](g); const m = new THREE.InstancedMesh(toGeometry([g.done()]), townMat, max); m.frustumCulled = false; m.count = 0; scene.add(m); return m; }
function buildLife() {
  for (const m of [folkMesh, flyMesh]) if (m) { scene.remove(m); m.geometry.dispose(); m.dispose(); }
  folkMesh = instanced(KITS[env], 'folk', MAXF); flyMesh = instanced(KITS[env], 'flyer', MAXA); folk = []; flyers = [];
}
const countBlocks = () => blocks.reduce((s, b) => s + b.reduce((t, x) => t + (x ? 1 : 0), 0), 0);
let blockCount = 0, homes = [];
function census() { blockCount = countBlocks(); homes = CELLS.filter(c => walkable(c.id) && c.n.some(n => filled(n, 0))).map(c => c.id); }
function stepLife(dt, t) {
  const want = Math.min(MAXF, homes.length ? Math.floor(blockCount / 6) : 0);
  if (folk.length < want && Math.random() < dt * 8) { const at = homes[Math.floor(Math.random() * homes.length)]; folk.push({ a: at, b: at, k: 1, sp: 0.35 + Math.random() * 0.35, age: 0, ph: Math.random() * 9, off: (Math.random() - 0.5) * 0.24, yaw: 0, rest: 0 }); }
  if (folk.length > want) folk.length = want;
  folk = folk.filter(f => walkable(f.a) || walkable(f.b)); let n = 0;
  for (const f of folk) {
    f.age += dt; if (f.rest > 0) f.rest -= dt; else f.k += dt * f.sp;
    if (f.k >= 1) { const prev = f.a; f.a = f.b; f.k = 0; const o = CELLS[f.a].n.filter(walkable), st = o.filter(i => floor[i] === STREET || floor[i] === BRIDGE), pick = (st.length && Math.random() < 0.9 ? st : o), go = pick.filter(i => i !== prev); f.b = (go.length ? go : pick.length ? pick : [f.a])[Math.floor(Math.random() * Math.max(1, (go.length || pick.length || 1)))]; if (Math.random() < 0.12) f.rest = 1 + Math.random() * 3; }
    const A = CELLS[f.a], B = CELLS[f.b], h = c => floor[c.id] === BRIDGE ? 0.22 : floor[c.id] === GARDEN ? 0.08 : 0.02, dx = B.x - A.x, dz = B.z - A.z, l = Math.hypot(dx, dz) || 1, moving = f.a !== f.b && f.rest <= 0;
    const want = Math.atan2(dx, dz); if (f.a !== f.b) f.yaw += Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw)) * Math.min(1, dt * 6);
    const s = Math.min(1, f.age * 2), bob = moving ? Math.abs(Math.sin(t * 8 * f.sp * 2 + f.ph)) * (env === 2 ? 0.09 : 0.03) : 0;
    vP.set(mix(A.x, B.x, f.k) + dz / l * f.off, mix(h(A), h(B), f.k) + bob, mix(A.z, B.z, f.k) - dx / l * f.off); eR.set(0, f.yaw, moving ? Math.sin(t * 8 * f.sp + f.ph) * 0.07 : 0); vS.setScalar(s); mtx.compose(vP, qR.setFromEuler(eR), vS); folkMesh.setMatrixAt(n++, mtx);
  }
  folkMesh.count = n; folkMesh.instanceMatrix.needsUpdate = true;
  const wantA = Math.min(MAXA, 5 + Math.floor(blockCount / 22)); while (flyers.length < wantA) { const i = flyers.length; flyers.push({ r: 3.5 + rand(i, 1) * 10, h: 2.5 + rand(i, 2) * 6, sp: (0.1 + rand(i, 3) * 0.16) * (rand(i, 4) < 0.5 ? -1 : 1), a: rand(i, 5) * TAU, cx: (rand(i, 6) - 0.5) * 7, cz: (rand(i, 7) - 0.5) * 7, ph: rand(i, 8) * 9 }); }
  flyers.forEach((f, i) => {
    const k = env === 0 ? 2.6 : env === 1 ? 2 : env === 2 ? 0.45 : 1; f.a += dt * f.sp * k; const wob = env === 0 ? Math.sin(t * 1.7 + f.ph) * 0.9 : env === 1 ? 0 : Math.sin(t * 0.5 + f.ph) * 0.6;
    vP.set(f.cx + Math.cos(f.a) * f.r, f.h + wob, f.cz + Math.sin(f.a) * f.r); const dir = Math.sign(f.sp); eR.set(0, Math.atan2(-Math.sin(f.a) * dir, Math.cos(f.a) * dir), env === 1 ? dir * 0.18 : 0);
    if (env === 0) vS.set(1.2, 1.2 * Math.sin(t * 13 + f.ph) + 0.25, 1.2); else if (env === 2) { const p = Math.sin(t * 2.2 + f.ph); vS.set(1.5 - p * 0.2, 1.5 + p * 0.25, 1.5 - p * 0.2); } else if (env === 3) { eR.y += Math.sin(t * 5 + f.ph) * 0.22; vS.setScalar(1.7); } else vS.setScalar(1.25);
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
function stepPuffs(dt) { let any = false; for (let i = 0; i < PN; i++) if (puff.l[i] > 0) { any = true; puff.l[i] -= dt * 1.7; for (let k = 0; k < 3; k++) { puff.p[i * 3 + k] += puff.v[i * 3 + k] * dt; puff.v[i * 3 + k] *= 1 - dt * 3; } } if (any || stepPuffs.was) { for (const k of ['position', 'life', 'col']) puffGeo.attributes[k].needsUpdate = true; } stepPuffs.was = any; }
