// ---------------------------------------------------------------- renderer, light and the painting pass
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = true;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, 0.8, 320);
const sun = new THREE.DirectionalLight(0xffffff, 2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 80 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); scene.add(sun, sun.target, hemi);
const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 24), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
const sea = new THREE.Mesh(new THREE.CircleGeometry(170, 64).rotateX(-Math.PI / 2), seaMat); sea.position.y = -1.25; scene.add(sea);
{ const g = new THREE.BufferGeometry(), n = 700, r = new Float32Array(n * 4).map((_, i) => rand(i, 3)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 4)); const dust = new THREE.Points(g, dustMat); dust.frustumCulled = false; scene.add(dust); }

/** Turns raw piece data (one or many cells) into something the card can draw. */
function toGeometry(parts) {
  const n = parts.reduce((s, q) => s + q.p.length / 3, 0), g = new THREE.BufferGeometry();
  const join = (T, k, w) => { const a = new T(n * w); let o = 0; for (const q of parts) { a.set(q[k], o); o += q[k].length; } return a; };
  g.setAttribute('position', new THREE.BufferAttribute(join(Float32Array, 'p', 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(join(Int8Array, 'n', 3), 3, true));
  g.setAttribute('aCol', new THREE.BufferAttribute(join(Uint8Array, 'c', 3), 3, true)); g.setAttribute('aInfo', new THREE.BufferAttribute(join(Float32Array, 'f', 4), 4)); g.setAttribute('aPop', new THREE.BufferAttribute(join(Float32Array, 'o', 4), 4));
  return g;
}
// the plot is drawn in patches of neighbouring cells, so a change only resends one patch
const SECT = 5, sectorOf = CELLS.map(c => Math.floor((c.x + PLOT_R) / SECT) * 20 + Math.floor((c.z + PLOT_R) / SECT));
const sectors = new Map(); CELLS.forEach(c => { const s = sectorOf[c.id]; if (!sectors.has(s)) { const mesh = new THREE.Mesh(new THREE.BufferGeometry(), townMat); mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = townDepth; mesh.frustumCulled = false; scene.add(mesh); sectors.set(s, { mesh, cells: [] }); } sectors.get(s).cells.push(c.id); });
const cellGeo = new Array(N);
const dirty = new Set();
let shadowUntil = 0;
const touch = id => CELLS[id].ring2.forEach(i => dirty.add(i));
function rebuildAll() { findCourts(); for (let i = 0; i < N; i++) dirty.add(i); }
function flush() {
  if (!dirty.size) return; const hit = new Set();
  for (const i of dirty) { cellGeo[i] = buildCell(i); hit.add(sectorOf[i]); }
  dirty.clear();
  for (const s of hit) { const S = sectors.get(s); S.mesh.geometry.dispose(); S.mesh.geometry = toGeometry(S.cells.map(i => cellGeo[i])); }
  shadowUntil = Math.max(shadowUntil, U.uTime.value + 1.8);
}

// ---------------------------------------------------------------- far-off shapes on the horizon
let backdrop = null;
function buildBackdrop() {
  if (backdrop) { scene.remove(backdrop); backdrop.geometry.dispose(); }
  const g = new Geo(), R = rng(500 + env);
  for (let i = 0; i < 64; i++) {
    const a = R() * TAU, d = 25 + R() * R() * 50, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.7 + d / 34, y = -1.4, C = KITS[env].colours[Math.floor(R() * 8)]; g.M = null; g.rnd = R();
    if (env === 0) { g.paint('#2b1c22', M_.BASALT); const h = (2 + R() * 7) * s, l = (R() - 0.5) * 2 * s; for (let k = 0; k < 3; k++) { const u = (R() - 0.5) * 2.4 * s, v = (R() - 0.5) * 2.4 * s, f = 0.5 + R() * 0.5; g.tube([[x + u, y, z + v], [x + u + l * 0.2, y + h * f * 0.5, z + v], [x + u + l, y + h * f, z + v]], t => s * 0.95 * (1 - t) + 0.02, 6); } }
    else if (env === 1) { const h = (3 + R() * 13) * s * 0.8, w = (0.7 + R()) * s; g.paint(shade(C.wall, 0.6), M_.TOWER); g.vb = 0; g.cube(x, y, z, w, h, w * (0.7 + R() * 0.6)); g.cube(x + w * 0.4, y, z + w * 0.4, w * 0.7, h * 0.6, w * 0.7); g.paint(C.glow, M_.NEON, 0.6); g.cube(x, y + h, z, w * 1.02, 0.1, w * 0.9); if (R() < 0.35) { g.paint(C.glow, M_.HOLO, R()); g.cube(x, y + h * 0.55, z, w * 1.1, h * 0.25, w * 1.1); } g.paint('#ff3040', M_.NEON, 0.95); g.cube(x, y + h, z, 0.06, 1.2 * s, 0.06); }
    else if (env === 2) { const h = (1.5 + R() * 6) * s, w = (0.8 + R() * 1.4) * s; g.paint(C.wall, M_.SKIN); g.tube([[x, y, z], [x + R() * s, y + h * 0.5, z], [x + R() * s, y + h, z]], t => 0.32 * s * (1 - 0.4 * t), 8); g.paint(C.roof, M_.SHELL); g.lathe(x + 0.5 * s, y + h - 0.2, z, [[0.1, 0.1], [w, 0], [w * 0.93, w * 0.25], [w * 0.55, w * 0.55], [0.01, w * 0.66]], 14); }
    else { const k = R(), h = 1 + R() * 7; if (k < 0.34) { g.place(x, y - 0.5, z, -a + Math.PI / 2 + R(), s); g.paint('#ffffff'); g.box(-0.9, 0.9, 0, 3.4, -0.18, 0.18); g.paint(C.roof); g.box(-0.72, 0.72, 0, 3.2, -0.22, 0.22); g.M = null; } else if (k < 0.6) { g.place(x, h, z, R() * 6, s); g.paint(C.wall, M_.CHECK); g.box(-0.7, 0.7, -0.7, 0.7, -0.7, 0.7); g.M = null; } else if (k < 0.8) { for (let q = 0; q < 9; q++) { g.place(x, y + q * 0.42 * s, z, a, s); g.paint(q % 2 ? C.trim : C.roof); g.box(q * 0.42, q * 0.42 + 0.44, 0, 0.42, -0.6, 0.6); } g.M = null; } else { g.paint(C.roof, M_.STRIPE); g.ball(x, h, z, 0.9 * s, 16); } }
  }
  backdrop = new THREE.Mesh(toGeometry([g.done()]), townMat); backdrop.frustumCulled = false; scene.add(backdrop);
}

// ---------------------------------------------------------------- post: bloom, ambient shade, ink lines, brush strokes
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
const flat = new THREE.Mesh(tri); flat.frustumCulled = false; const flatScene = new THREE.Scene(); flatScene.add(flat); const flatCam = new THREE.Camera();
const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
let main = null, mips = [];
const downMat = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, px: { value: new THREE.Vector2() } }, vertexShader: FULLV, depthTest: false, fragmentShader: 'varying vec2 vUv; uniform sampler2D t; uniform vec2 px; vec3 s(vec2 o){return min(texture2D(t,vUv+o*px).rgb,vec3(6.));} void main(){ vec3 c=s(vec2(0.))*4.+s(vec2(-1.,-1.))*2.+s(vec2(1.,-1.))*2.+s(vec2(-1.,1.))*2.+s(vec2(1.,1.))*2.+s(vec2(2.,0.))+s(vec2(-2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)); gl_FragColor=vec4(c/16.,1.); }' });
const post = {
  tC: { value: null }, tD: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, px: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2(0.8, 320) }, uBrush: { value: 1 }, uInk: { value: 1 }, uInkC: { value: new THREE.Color('#1a0f1c') }, uTilt: { value: 1 }, uTime: U.uTime, uNight: U.uNight, uFocal: { value: 1 }, uFade: { value: 0 }, uWorld: U.uWorld };
const postMat = new THREE.ShaderMaterial({
  uniforms: post, vertexShader: FULLV, depthTest: false, fragmentShader: `varying vec2 vUv; uniform sampler2D tC,tD,b0,b1,b2,b3; uniform vec2 px,nf; uniform float uBrush,uInk,uTilt,uTime,uNight,uFocal,uFade,uWorld; uniform vec3 uInkC;` + NOISE + `
  float raw(vec2 u){return texture2D(tD,u).r;} float lin(float d){return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}
  vec3 paint(vec2 u,float w){ vec3 m[4]; float v[4]; for(int k=0;k<4;k++){ vec2 q=vec2(k<2?-1.:1.,(k==0||k==2)?-1.:1.); vec3 s=vec3(0.),s2=vec3(0.); for(int i=0;i<3;i++)for(int j=0;j<3;j++){ vec3 c=min(texture2D(tC,u+q*vec2(i,j)*px*w).rgb,vec3(4.)); s+=c; s2+=c*c; } s/=9.; m[k]=s; vec3 d=abs(s2/9.-s*s); v[k]=d.r+d.g+d.b; } vec3 o=vec3(0.); float t=0.; for(int k=0;k<4;k++){float g=1./(1.+pow(v[k]*900.,1.6)); g+=1e-5; o+=m[k]*g; t+=g;} return o/t; }
  vec3 tone(vec3 x){ x=max(x*1.12-.006,0.); return (1.-exp(-x*1.25))*1.02; }
  void main(){ vec2 u=vUv; float d0=raw(u),z=lin(d0);
   float grain=vn(u/px*.33)-.5; vec2 wob=(vec2(vn(u/px*.045),vn(u/px*.045+40.))-.5)*px*2.2*uBrush;
   vec3 c=uBrush>.01?mix(texture2D(tC,u).rgb,paint(u+wob,1.25),.9*uBrush):texture2D(tC,u).rgb;
   vec3 g0=texture2D(b0,u).rgb,g1=texture2D(b1,u).rgb,g2=texture2D(b2,u).rgb,g3=texture2D(b3,u).rgb;
   float ao=0.; if(d0<.99999){ float r=.55*uFocal/z,an=6.28*fract(52.98*fract(dot(u/px,vec2(.0671,.00584)))); for(int i=0;i<10;i++){ float f=(float(i)+.5)/10.,t=an+float(i)*2.4; vec2 o=vec2(cos(t)*px.x/px.y,sin(t))*r*f; float dz=z-lin(raw(u+o)); ao+=smoothstep(.03,.16,dz)*(1.-smoothstep(.45,1.3,dz)); } ao/=10.; }
   c*=mix(vec3(1.),vec3(.42,.34,.5),clamp(ao*1.25,0.,1.));
   float e=0.; { vec2 w=px*(1.1+wob*0.); float l=raw(u-vec2(w.x,0.)),r=raw(u+vec2(w.x,0.)),t=raw(u+vec2(0.,w.y)),b=raw(u-vec2(0.,w.y)); float k=abs(l+r-2.*d0)+abs(t+b-2.*d0); e=smoothstep(.0022,.011,k/max(1.-d0,1e-5)); e*=smoothstep(75.,24.,z); e*=.65+.7*(grain+.5); }
   c=mix(c,uInkC*(.4+.6*c),clamp(e*uInk,0.,1.)*.62);
   float td=abs(u.y-.5)*2.; float blur=uTilt*smoothstep(.55,1.15,td); c=mix(c,mix(g0,g1,.35),blur*.85);
   vec3 th=vec3(.72); c+=max(g0-th,0.)*.3+max(g1-th*.8,0.)*.42+max(g2-th*.62,0.)*.5+max(g3-th*.5,0.)*.55;
   c=tone(c); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.12); c=pow(max(c,0.),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.42);
   c+=(grain*.03+(vn(u/px*.9+7.)-.5)*.015)*uBrush; vec2 q=u-.5; c*=1.-dot(q,q)*.55; c=mix(c,vec3(.03,.02,.04),uFade);
   gl_FragColor=vec4(c,1.); }` });
let quality = Math.min(window.devicePixelRatio || 1, 1.75), W = 1, HH = 1;
function resize() {
  W = innerWidth; HH = innerHeight; renderer.setPixelRatio(quality); renderer.setSize(W, HH, false); camera.aspect = W / HH; camera.updateProjectionMatrix();
  const w = Math.round(W * quality), h = Math.round(HH * quality); if (main) { main.depthTexture.dispose(); main.dispose(); } mips.forEach(m => m.dispose());
  main = rt(w, h, { depthBuffer: true, samples: quality < 1.5 ? 4 : 2 }); main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); mips = [4, 8, 16, 32].map(k => rt(Math.max(2, w / k | 0), Math.max(2, h / k | 0)));
  post.tC.value = main.texture; post.tD.value = main.depthTexture; mips.forEach((m, i) => { post['b' + i].value = m.texture; }); post.px.value.set(1 / w, 1 / h).multiplyScalar(Math.max(1, quality / 1.25)); post.uFocal.value = 0.5 / Math.tan(camera.fov * Math.PI / 360); dustMat.uniforms.uPx.value = h / Math.tan(camera.fov * Math.PI / 360);
}
function draw(target = null) {
  renderer.shadowMap.needsUpdate = U.uTime.value < shadowUntil || renderer.shadowMap.needsUpdate;
  renderer.setRenderTarget(main); renderer.render(scene, camera);
  let src = main; for (const m of mips) { flat.material = downMat; downMat.uniforms.t.value = src.texture; downMat.uniforms.px.value.set(1.6 / m.width / (src === main ? 2.2 : 1.6), 1.6 / m.height / (src === main ? 2.2 : 1.6)); renderer.setRenderTarget(m); renderer.render(flatScene, flatCam); src = m; }
  flat.material = postMat; renderer.setRenderTarget(target); renderer.render(flatScene, flatCam); renderer.setRenderTarget(null);
}
let hour = 0.62;
const colA = new THREE.Color(), colB = new THREE.Color();
function setLight() {
  const w = WORLDS[env], a = w.day, b = w.night, t = smooth(0, 1, hour), m = (o, k) => o.copy(colA.set(a[k])).lerp(colB.set(b[k]), t);
  m(sun.color, 'sun'); sun.intensity = mix(a.sunI, b.sunI, t) * 2.3; m(hemi.color, 'sky'); m(hemi.groundColor, 'gnd'); hemi.intensity = mix(a.hemi, b.hemi, t) * 2.2; m(U.uFog.value, 'fog'); m(U.uHaze.value, 'haze');
  const el = mix(0.95, 0.5, t), az = mix(-0.9, -2.5, t); sun.position.set(Math.cos(az) * Math.cos(el) * 38, Math.sin(el) * 38, Math.sin(az) * Math.cos(el) * 38); U.uNight.value = t; U.uWorld.value = env; renderer.shadowMap.needsUpdate = true;
}
