// ---------------------------------------------------------------- take it with you
// Saves the town as a GLB file, the 3D format that Blender, phones and most viewers
// open. The surfaces are drawn by a shader that no other program has, so the same
// shader is asked to paint them onto pictures first:
//   ground  one picture of the whole floor, seen from straight above
//   atlas   windows, signs, eyes and lights: one small square for each kind and colour
//   tiles   everything else: one repeating picture for each material
const bakeMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uPass: { value: 0 }, uTileAt: { value: 0 }, uM: { value: new THREE.Vector4() }, uC: { value: new THREE.Color() }, uT: { value: new THREE.Vector4(1, 1, 0, 0) }, uUp: { value: 0 } }, side: THREE.DoubleSide,
  vertexShader: `attribute vec4 aInfo; attribute vec3 aCol; uniform float uTileAt,uUp,uHalf; uniform vec4 uM,uT; uniform vec3 uC; varying vec4 vInfo; varying vec3 vCol,vPos,vWN;
   void main(){ if(uTileAt<.5){ vInfo=aInfo; vCol=aCol; vPos=position; vWN=vec3(0.,1.,0.); gl_Position=vec4(position.x/uHalf,position.z/uHalf,-position.y/40.,1.); }
    else { vec2 q=position.xy*.5+.5; vInfo=vec4(q*uT.xy,uM.x,uM.y); vCol=uC; vPos=uUp>.5?vec3(q.x*uT.z,3.,q.y*uT.w):vec3(q.x*uT.z,3.+q.y*uT.w,0.); vWN=uUp>.5?vec3(0.,1.,0.):vec3(0.,0.,1.); gl_Position=vec4(position.xy,0.,1.); } }`,
  fragmentShader: 'precision highp sampler2DArray; precision highp sampler3D; uniform sampler2DArray tA,tB,uPics; uniform sampler3D uVol; uniform float uTime,uNight,uWorld,uKind,uGlow,uHalf,uPass,uTileAt; uniform vec3 uLook; varying vec4 vInfo; varying vec3 vCol,vPos,vWN;\n' + NOISE + `
   const vec2 uCoat=vec2(0.); const float uBeat=0.; vec3 enc(vec3 c){ c=clamp(c,0.,1.); return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); }
   void main(){ vec4 diffuseColor=vec4(1.); ` + SURFACE.replace(/cameraPosition/g, '(vPos+normalize(vWN)*9.)').replace('discard;', '{}').replace(/float big=([^;]+);/, 'float big=uTileAt>.5?.5:$1;') + `
    vec3 o=uPass<.5?enc(a):uPass<1.5?enc(sEmi/${(2.5).toFixed(1)}):uPass<2.5?vec3(clamp(bump*.95,-1.,1.)*vec2(.5,-.5)+.5,.96):vec3(0.,clamp(ro,.05,1.),clamp(metal,0.,1.)); gl_FragColor=vec4(o,1.); }`,
});
const FLOORY = new Set([M_.VOID, M_.FLUID, M_.TURF, M_.PAVE, M_.DIRT, M_.BLOOD, M_.ICE]), SQUARES = new Set([M_.WINDOW, M_.NEON, M_.HOLO, M_.EYE, M_.SIGN, M_.GLASS, M_.ROOM, M_.PORE, M_.ELSE, M_.CRYSTAL, M_.TANK, M_.WIDE, M_.FLAME]), OWN_INK = new Set([M_.CHECK, M_.STRIPE]);
const FINE = { [M_.SKIN]: 0.62, [M_.SHELL]: 0.8, [M_.BONE]: 0.9, [M_.PAPER]: 0.75, [M_.MEAT]: 1.1, [M_.RUNE]: 0.7 };
/** Size of the patch of a surface that repeats, in its own units. */
const patchOf = (m, up) => m === M_.TOWER ? [6 / 6.2, 6 / 6.1] : m === M_.CHECK ? (up ? [20 / 11, 20 / 11] : [80 / 61, 80 / 61]) : m === M_.STRIPE ? [TAU * 6 / 31.4, 4 / 3] : [1 / (FINE[m] || 1 / TILE), 1 / (FINE[m] || 1 / TILE)];
/** Runs through everything built or living in town: triangles with their place in the world. */
function eachMesh(f, people) {
  const M = new THREE.Matrix4(); scene.traverse(o => {
    if (o.material !== townMat || o === backdrop || !o.visible) return; const g = o.geometry.attributes; if (!g.position || !g.aInfo) return;
    if (o.isInstancedMesh) { if (people) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); f(g, M.elements); } } else f(g, null);
  });
}
/** Sorts every triangle by the picture it needs, and works out where on that picture it is. */
function sortTown(people) {
  const mats = new Map(), squares = new Map(), P = [0, 1, 2].map(() => new Float64Array(3)), Q = [0, 1, 2].map(() => new Float64Array(3)), uv = [0, 0, 0, 0, 0, 0], hex = (r, g, b) => (r << 16) | (g << 8) | b;
  const bag = k => mats.get(k) || mats.set(k, { k, p: [], n: [], c: [], t: [] }).get(k), shut = (x, y, z) => { const X = clamp(Math.floor((x + HALF) / VS), 0, VX - 1), Y = clamp(Math.floor((y + 0.6) / VH), 0, VY - 1), Z = clamp(Math.floor((z + HALF) / VS), 0, VX - 1); return 1 - 0.5 * volB[(X + VX * (Y + VY * Z)) * 4 + 3] / 255; };
  eachMesh((g, E) => {
    const p = g.position.array, n = g.normal.array, c = g.aCol.array, f = g.aInfo.array, count = g.position.count;
    for (let i = 0; i < count; i += 3) {
      const m = Math.round(f[i * 4 + 2]), rn = f[i * 4 + 3]; let ny = 0;
      for (let k = 0; k < 3; k++) { const j = (i + k) * 3; let x = p[j], y = p[j + 1], z = p[j + 2], a = n[j] / 127, b = n[j + 1] / 127, d = n[j + 2] / 127; if (E) { const X = x, Y = y, Z = z, A = a, B = b, D = d; x = E[0] * X + E[4] * Y + E[8] * Z + E[12]; y = E[1] * X + E[5] * Y + E[9] * Z + E[13]; z = E[2] * X + E[6] * Y + E[10] * Z + E[14]; a = E[0] * A + E[4] * B + E[8] * D; b = E[1] * A + E[5] * B + E[9] * D; d = E[2] * A + E[6] * B + E[10] * D; } const l = Math.hypot(a, b, d) || 1; P[k][0] = x; P[k][1] = y; P[k][2] = z; Q[k][0] = a / l; Q[k][1] = b / l; Q[k][2] = d / l; ny += b / l / 3; }
      const ax = P[1][0] - P[0][0], ay = P[1][1] - P[0][1], az = P[1][2] - P[0][2], bx = P[2][0] - P[0][0], by = P[2][1] - P[0][1], bz = P[2][2] - P[0][2], gx = ay * bz - az * by, gy = az * bx - ax * bz, gz = ax * by - ay * bx; if (gx * gx + gy * gy + gz * gz < 1e-14) continue;
      const turn = gx * (Q[0][0] + Q[1][0] + Q[2][0]) + gy * (Q[0][1] + Q[1][1] + Q[2][1]) + gz * (Q[0][2] + Q[1][2] + Q[2][2]) < 0; let B, tint = false, size = null;
      if (FLOORY.has(m) && !E) { B = bag('ground'); for (let k = 0; k < 3; k++) { uv[k * 2] = P[k][0] / HALF / 2 + 0.5; uv[k * 2 + 1] = P[k][2] / HALF / 2 + 0.5; } }
      else if (SQUARES.has(m)) {
        const j = i * 3, C = hex(c[j] & 248, c[j + 1] & 248, c[j + 2] & 248), kind = m === M_.WIDE ? Math.floor(rn * 10) / 10 + 0.05 : m === M_.NEON ? 0.5 : (Math.floor(rn * 2.99) + 0.5) / 3, key = m * 100 + Math.round(kind * 20) + C * 10000; if (!squares.has(key)) squares.set(key, { m, rn: kind, C, i: squares.size }); B = bag(m === M_.HOLO ? 'ghost' : 'atlas'); size = squares.get(key).i;
        for (let k = 0; k < 3; k++) { const flat_ = m === M_.NEON || m === M_.FLAME || m === M_.CRYSTAL; uv[k * 2] = flat_ ? 0.5 : clamp(f[(i + k) * 4]); uv[k * 2 + 1] = flat_ ? 0.5 : clamp(f[(i + k) * 4 + 1]); }
      } else if (m === M_.PIC || m === M_.SCREEN) {
        B = bag(`${m}|0|${Math.floor(rn * 32)}`); tint = m === M_.PIC; for (let k = 0; k < 3; k++) { uv[k * 2] = clamp(f[(i + k) * 4], 0.002, 0.998); uv[k * 2 + 1] = clamp(f[(i + k) * 4 + 1], 0.002, 0.998); }
      } else {
        const up = Math.abs(ny) > 0.7, own = OWN_INK.has(m); B = bag(own ? `${m}|${up ? 1 : 0}|${hex(c[i * 3] & 240, c[i * 3 + 1] & 240, c[i * 3 + 2] & 240)}` : FLOORY.has(m) ? '0|0' : m + '|0'); tint = !own; const [tx, ty] = patchOf(m, up), slope = Math.abs(ny) > 0.1 && Math.abs(ny) < 0.97 && m !== M_.SKIN && m !== M_.SHELL && m !== M_.BONE && !own;
        const wx = Math.abs((Q[0][0] + Q[1][0] + Q[2][0]) / 3), wz = Q[0][0] + Q[0][2] + Q[1][0] + Q[1][2] + Q[2][0] + Q[2][2];
        for (let k = 0; k < 3; k++) {
          const [x, y, z] = P[k]; let u = f[(i + k) * 4], v = f[(i + k) * 4 + 1];
          if (m === M_.SHELL) { if (Math.abs(ny) > 0.6) { u = x; v = z; } else { const s = Math.abs(wz) > 1.5 ? -1 : 1; u = (x * s + z) * 0.919; v = y; } if (wx < 0) u = -u; }
          else if (m === M_.RUNE && Math.abs(ny) > 0.9) { u = x; v = z; }
          else if (slope) { const [a, b, d] = Q[k], l = Math.hypot(d, a) || 1, sx = -d / l, sz = a / l, cy = d * sx - a * sz; u = x * sx + z * sz; v = x * b * sz + y * cy - z * b * sx; if (cy < 0) v = -v; }
          uv[k * 2] = u / tx; uv[k * 2 + 1] = v / ty;
        }
        const du = Math.floor(Math.min(uv[0], uv[2], uv[4])), dv = Math.floor(Math.min(uv[1], uv[3], uv[5])); for (let k = 0; k < 3; k++) { uv[k * 2] -= du; uv[k * 2 + 1] -= dv; }
      }
      for (let q = 0; q < 3; q++) { const k = turn ? 2 - q : q, j = (i + k) * 3, s = shut(P[k][0] + Q[k][0] * 0.3, P[k][1] + Q[k][1] * 0.3, P[k][2] + Q[k][2] * 0.3); B.p.push(P[k][0], P[k][1], P[k][2]); B.n.push(Q[k][0], Q[k][1], Q[k][2]); for (let e = 0; e < 3; e++) B.c.push((tint ? Math.pow(c[j + e] / 255, 1.85) : 1) * s); B.t.push(size === null ? uv[k * 2] : size + uv[k * 2] * 0.94 + 0.03, uv[k * 2 + 1]); }
    }
  }, people);
  return { mats, squares: [...squares.values()] };
}
/** The underside, so that nobody sees through the plot when they pick it up. */
function addBase(mats) {
  const B = mats.get('2|0') || mats.get('3|0') || mats.set('2|0', { k: '2|0', p: [], n: [], c: [], t: [] }).get('2|0'), C = new THREE.Color(KITS[env].groundCol.cliff), y = -1.68, tri3 = (a, b, c) => { for (const q of [a, b, c]) { B.p.push(q[0], y, q[1]); B.n.push(0, -1, 0); B.c.push(C.r * 0.6, C.g * 0.6, C.b * 0.6); B.t.push(q[0] / TILE, q[1] / TILE); } };
  const face = l => { let s = 0; l.forEach((a, i) => { const b = l[(i + 1) % l.length]; s += a[0] * b[1] - b[0] * a[1]; }); if (s < 0) l.reverse(); for (let i = 1; i + 1 < l.length; i++) tri3(l[0], l[i], l[i + 1]); };
  const out = p => { const [x, z] = wayOut(p[0], p[1]); return [p[0] + x * 0.42, p[1] + z * 0.42]; }; for (const c of CELLS) { face(c.p.map(p => [p[0], p[1]])); c.n.forEach((n, i) => { if (n < 0) { const a = c.p[i], b = c.p[(i + 1) % 4]; face([a, b, out(b), out(a)]); } }); }
}
/** Joins corners that are the same, which makes the file about a third of the size. */
function weld(B) {
  const n = B.p.length / 3, cap = 2 ** Math.ceil(Math.log2(n * 2 + 2)), slot = new Int32Array(cap).fill(-1), idx = new Uint32Array(n), at = new Int32Array(n), W = 11, w = new Int32Array(n * W); let count = 0;
  for (let i = 0; i < n; i++) {
    const o = i * W; for (let k = 0; k < 3; k++) { w[o + k] = Math.round(B.p[i * 3 + k] * 4000); w[o + 3 + k] = Math.round(B.n[i * 3 + k] * 60); w[o + 6 + k] = Math.round(B.c[i * 3 + k] * 255); } w[o + 9] = Math.round(B.t[i * 2] * 4000); w[o + 10] = Math.round(B.t[i * 2 + 1] * 4000);
    let h = 2166136261; for (let k = 0; k < W; k++) h = Math.imul(h ^ w[o + k], 16777619); h ^= h >>> 15; h &= cap - 1;
    for (;;) { const s = slot[h]; if (s < 0) { slot[h] = count; at[count] = i; idx[i] = count++; break; } const r = at[s] * W; let same = true; for (let k = 0; k < W; k++) if (w[o + k] !== w[r + k]) { same = false; break; } if (same) { idx[i] = s; break; } h = (h + 1) & (cap - 1); }
  }
  const p = new Float32Array(count * 3), m = new Float32Array(count * 3), t = new Float32Array(count * 2), c = new Uint16Array(count * 4); for (let i = 0; i < count; i++) { const s = at[i]; for (let k = 0; k < 3; k++) { p[i * 3 + k] = B.p[s * 3 + k]; m[i * 3 + k] = B.n[s * 3 + k]; c[i * 4 + k] = clamp(B.c[s * 3 + k]) * 65535; } c[i * 4 + 3] = 65535; t[i * 2] = B.t[s * 2]; t[i * 2 + 1] = B.t[s * 2 + 1]; }
  return { p, n: m, t, c, i: count < 65536 ? Uint16Array.from(idx) : idx };
}
/** Has the shader paint something, and returns it as JPEG bytes. Null for a picture that is all black. */
async function bake(w, h, pass, paint, clear = '#000000', dull = false) {
  const T = new THREE.WebGLRenderTarget(w, h, { depthBuffer: true }), old = new THREE.Color(), px = new Uint8Array(w * h * 4), was = renderer.getClearAlpha(), auto = renderer.autoClear; renderer.getClearColor(old); bakeMat.uniforms.uPass.value = pass;
  try { renderer.setRenderTarget(T); renderer.setClearColor(new THREE.Color(clear).convertLinearToSRGB(), 1); renderer.clear(); renderer.autoClear = false; paint(T); renderer.readRenderTargetPixels(T, 0, 0, w, h, px); } finally { renderer.setRenderTarget(null); renderer.autoClear = auto; renderer.setClearColor(old, was); T.dispose(); }
  if (dull && !px.some((v, i) => i % 4 !== 3 && v > 40)) return null; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), w, h), 0, 0); const blob = await new Promise(r => { cv.toBlob(r, 'image/jpeg', pass === 2 ? 0.92 : 0.86); }); return new Uint8Array(await blob.arrayBuffer());
}
const bakeQuad = new THREE.Mesh(new THREE.BufferGeometry(), bakeMat), bakeScene = new THREE.Scene(); bakeQuad.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); bakeQuad.frustumCulled = false; bakeScene.add(bakeQuad);
function paintSquare(m, rn, C, uv, world, up) { const u = bakeMat.uniforms; u.uTileAt.value = 1; u.uM.value.set(m, rn, 0, 0); u.uC.value.setRGB((C >> 16 & 255) / 255, (C >> 8 & 255) / 255, (C & 255) / 255); u.uT.value.set(uv[0], uv[1], world[0], world[1]); u.uUp.value = up ? 1 : 0; bakeMat.uniformsNeedUpdate = true; renderer.render(bakeScene, flatCam); }
/** Makes the whole file. Returns its bytes and some numbers about it. */
async function makeModel(people = true, say = () => {}) {
  const rest = () => new Promise(r => { setTimeout(r, 0); }); allHome(); flush(); catchUp(N); flush(); lightUp(); lightDue = false; say('Sorting the bricks'); await rest(); const { mats, squares } = sortTown(people); addBase(mats); const images = new Map(), white = 0xffffff; say('Painting the walls'); await rest();
  const G = mats.get('ground'); if (G) {
    const meshes = [...sectors.values()].map(s => { const m = new THREE.Mesh(s.mesh.geometry, bakeMat); m.frustumCulled = false; return m; }), S = new THREE.Scene(); meshes.forEach(m => S.add(m)); const only = p => { const u = bakeMat.uniforms; u.uTileAt.value = 0; bakeMat.uniformsNeedUpdate = true; renderer.render(S, flatCam); }, K = KITS[env].groundCol;
    const geos = floorOnly(meshes); images.set('ground', { a: await bake(2048, 2048, 0, only, shade(K.cliff, 0.5)), e: await bake(1024, 1024, 1, only, '#000000', true), n: await bake(2048, 2048, 2, only, '#8080f5'), r: await bake(1024, 1024, 3, only, '#00c800') }); geos.forEach(g => g.dispose());
  }
  let side = 1; while (side * side < squares.length) side *= 2; const cell = Math.min(256, 2048 / side), px = side * cell;
  if (squares.length) { const all = T => squares.forEach(q => { const x = q.i % side, y = Math.floor(q.i / side); T.viewport.set(x * cell, y * cell, cell, cell); renderer.setRenderTarget(T); paintSquare(q.m, q.rn, q.C, [1, 1], [0.8, 0.8], false); }); images.set('atlas', { a: await bake(px, px, 0, all), e: await bake(px, px, 1, all, '#000000', true), rough: 0.25 }); }
  for (const k of ['atlas', 'ghost']) { const B = mats.get(k); if (B) for (let i = 0; i < B.t.length; i += 2) { const n = Math.floor(B.t[i]), u = B.t[i] - n; B.t[i] = (n % side + u) / side; B.t[i + 1] = (Math.floor(n / side) + 0.03 + B.t[i + 1] * 0.94) / side; } }
  if (mats.has('ghost')) images.set('ghost', images.get('atlas'));
  for (const [k] of mats) { if (images.has(k)) continue; const [m, up, C] = k.split('|').map(Number); if (m === M_.PIC || m === M_.SCREEN) { const d = () => paintSquare(m, (C + 0.5) / 32, white, [1, 1], [1, 1], false); images.set(k, { a: await bake(512, 512, 0, d), e: await bake(512, 512, 1, d, '#000000', true), rough: m === M_.PIC ? 0.75 : 0.2 }); continue; } const own = OWN_INK.has(m), T = patchOf(m, up), S = own ? 256 : m === M_.TOWER ? 1024 : 512, draw_ = () => paintSquare(m, 0.5, own ? C : white, T, T, up); if (m === M_.PLAIN) { images.set(k, { a: await bake(256, 256, 0, draw_), rough: 0.6 }); continue; } images.set(k, own ? { a: await bake(S, S, 0, draw_), rough: 0.5 } : { a: await bake(S, S, 0, draw_), e: [M_.BASALT, M_.TOWER, M_.RUNE].includes(m) ? await bake(S, S, 1, draw_, '#000000', true) : null, n: await bake(S, S, 2, draw_), r: await bake(S / 2, S / 2, 3, draw_) }); }
  say('Packing'); await rest(); return pack(mats, images);
}
/** Lets only the floor through to the picture taken from above. */
function floorOnly(meshes) {
  return meshes.map(m => { const g = m.geometry.attributes, keep = [], n = g.position.count; for (let i = 0; i < n; i += 3) if (FLOORY.has(Math.round(g.aInfo.array[i * 4 + 2])) && Math.abs(g.normal.array[i * 3 + 1]) > 40) keep.push(i, i + 1, i + 2); const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'aCol', 'aInfo']) { const a = g[k], out = new a.array.constructor(keep.length * a.itemSize); keep.forEach((v, j) => { for (let q = 0; q < a.itemSize; q++) out[j * a.itemSize + q] = a.array[v * a.itemSize + q]; }); o.setAttribute(k, new THREE.BufferAttribute(out, a.itemSize, a.normalized)); } m.geometry = o; return o; });
}
/** Writes the glTF: a header, a description in JSON, then all the numbers and pictures. */
function pack(mats, images) {
  const chunks = [], views = [], accessors = [], pics = [], textures = [], materials = [], primitives = []; let size = 0, tris = 0;
  const view = (a, target) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), pad = (4 - u.length % 4) % 4; views.push({ buffer: 0, byteOffset: size, byteLength: u.length, ...(target ? { target } : {}) }); chunks.push(u); if (pad) chunks.push(new Uint8Array(pad)); size += u.length + pad; return views.length - 1; };
  const acc = (a, type, comp, count, more = {}, target = 34962) => { accessors.push({ bufferView: view(a, target), componentType: comp, count, type, ...more }); return accessors.length - 1; };
  const seen = new Map(), tex = (bytes, s) => { if (!seen.has(bytes)) { pics.push({ bufferView: view(bytes), mimeType: 'image/jpeg' }); textures.push({ source: pics.length - 1, sampler: s }); seen.set(bytes, textures.length - 1); } return { index: seen.get(bytes) }; };
  for (const [k, B] of mats) {
    if (!B.p.length) continue; const W = weld(B), n = W.p.length / 3, I = images.get(k), s = k === 'atlas' || k === 'ghost' ? 1 : k === 'ground' ? 2 : 0, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < W.p.length; i++) { lo[i % 3] = Math.min(lo[i % 3], W.p[i]); hi[i % 3] = Math.max(hi[i % 3], W.p[i]); } tris += W.i.length / 3;
    const M = { name: /^\d/.test(k) ? Object.keys(M_).find(q => M_[q] === parseInt(k, 10)).toLowerCase() : { ground: 'ground', atlas: 'windows and lights', ghost: 'holograms' }[k], doubleSided: true, pbrMetallicRoughness: { baseColorTexture: tex(I.a, s), metallicFactor: I.r ? 1 : 0, roughnessFactor: I.r ? 1 : I.rough } }; if (I.r) M.pbrMetallicRoughness.metallicRoughnessTexture = tex(I.r, s); if (I.n) M.normalTexture = tex(I.n, s); if (I.e) { M.emissiveTexture = tex(I.e, s); M.emissiveFactor = [1, 1, 1]; M.extensions = { KHR_materials_emissive_strength: { emissiveStrength: 2.5 } }; } if (k === 'ghost') { M.alphaMode = 'BLEND'; M.pbrMetallicRoughness.baseColorFactor = [1, 1, 1, 0.45]; } materials.push(M);
    primitives.push({ attributes: { POSITION: acc(W.p, 'VEC3', 5126, n, { min: lo, max: hi }), NORMAL: acc(W.n, 'VEC3', 5126, n), TEXCOORD_0: acc(W.t, 'VEC2', 5126, n), COLOR_0: acc(W.c, 'VEC4', 5123, n, { normalized: true }) }, indices: acc(W.i, 'SCALAR', W.i instanceof Uint16Array ? 5123 : 5125, W.i.length, {}, 34963), material: materials.length - 1 });
  }
  const name = titleNow(), json = { asset: { version: '2.0', generator: 'Unreal Estate' }, extensionsUsed: ['KHR_materials_emissive_strength'], scene: 0, scenes: [{ name, nodes: [0] }], nodes: [{ name, mesh: 0 }], meshes: [{ name, primitives }], materials, textures, images: pics, samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }, { magFilter: 9729, minFilter: 9729, wrapS: 33071, wrapT: 33071 }, { magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }], accessors, bufferViews: views, buffers: [{ byteLength: size }] };
  let J = new TextEncoder().encode(JSON.stringify(json)); if (J.length % 4) { const q = new Uint8Array(J.length + 4 - J.length % 4).fill(32); q.set(J); J = q; } const head = new Uint32Array([0x46546c67, 2, 28 + J.length + size, J.length, 0x4e4f534a]), mid = new Uint32Array([size, 0x004e4942]); return { blob: new Blob([head, J, mid, ...chunks], { type: 'model/gltf-binary' }), tris, materials: materials.length };
}
const fileName = s => s.normalize('NFKD').replace(/[^\w -]+/g, '').trim().replace(/[\s-]+/g, '-').toLowerCase() || 'town';
let packing = false;
function wireModel() {
  const say = t => { $('md-say').textContent = t; }; let people = true;
  $('modelbtn').onclick = () => { openSheet('model'); say(''); }; $('md-folk').onclick = () => { people = !people; $('md-folk').textContent = 'Residents and traffic: ' + (people ? 'on' : 'off'); $('md-folk').setAttribute('aria-pressed', people); };
  $('md-save').onclick = async () => { if (packing) return; packing = true; $('md-save').disabled = true; try { const r = await makeModel(people, t => say(t + '…')); say(`${Math.round(r.blob.size / 1e5) / 10} MB, ${r.tris.toLocaleString()} triangles.`); await saveFile(fileName(titleNow()) + '.glb', r.blob, 'Model'); } catch (e) { say('The model could not be made. A smaller town may work.'); } packing = false; $('md-save').disabled = false; };
}
