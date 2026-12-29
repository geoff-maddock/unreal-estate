// ---------------------------------------------------------------- renderer, light and the painting pass
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = true;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, 0.8, 320);
const sun = new THREE.DirectionalLight(0xffffff, 2); sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072);
onPlot(() => { const w = HALF + 2.6; Object.assign(sun.shadow.camera, { left: -w, right: w, top: w, bottom: -w, near: 1, far: 80 }); sun.shadow.camera.updateProjectionMatrix(); U.uPlot.value = PLOT; U.uHalf.value = HALF; }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); scene.add(sun, sun.target, hemi);
const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 24), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
const sea = new THREE.Mesh(new THREE.CircleGeometry(170, 64).rotateX(-Math.PI / 2), seaMat); sea.position.y = -1.25; scene.add(sea);
let dust; { const g = new THREE.BufferGeometry(), n = 700, r = new Float32Array(n * 4).map((_, i) => rand(i, 3)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 4)); dust = new THREE.Points(g, dustMat); dust.frustumCulled = false; scene.add(dust); }

/** Turns raw piece data (one or many cells) into something the card can draw. */
function toGeometry(parts) {
  const n = parts.reduce((s, q) => s + q.p.length / 3, 0), g = new THREE.BufferGeometry();
  const join = (T, k, w) => { const a = new T(n * w); let o = 0; for (const q of parts) { a.set(q[k], o); o += q[k].length; } return a; };
  g.setAttribute('position', new THREE.BufferAttribute(join(Float32Array, 'p', 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(join(Int8Array, 'n', 3), 3, true));
  g.setAttribute('aCol', new THREE.BufferAttribute(join(Uint8Array, 'c', 3), 3, true)); g.setAttribute('aInfo', new THREE.BufferAttribute(join(Float32Array, 'f', 4), 4)); g.setAttribute('aPop', new THREE.BufferAttribute(join(Float32Array, 'o', 4), 4));
  return g;
}
// the plot is drawn in patches of neighbouring cells, so a change only resends one patch
const SECT = 5, sectors = new Map(), dirty = new Set(); let sectorOf, cellGeo;
onPlot(() => {
  for (const { mesh } of sectors.values()) { scene.remove(mesh); mesh.geometry.dispose(); } sectors.clear(); dirty.clear(); cellGeo = new Array(N); sectorOf = CELLS.map(c => Math.floor((c.x + PLOT_R) / SECT) * 20 + Math.floor((c.z + PLOT_R) / SECT));
  CELLS.forEach(c => { const s = sectorOf[c.id]; if (!sectors.has(s)) { const mesh = new THREE.Mesh(new THREE.BufferGeometry(), townMat); mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = townDepth; mesh.frustumCulled = false; scene.add(mesh); sectors.set(s, { mesh, cells: [] }); } sectors.get(s).cells.push(c.id); });
});
let shadowUntil = 0;
const touch = id => CELLS[id].ring2.forEach(i => dirty.add(i));
function rebuildAll() { findCourts(); findStairs(); for (let i = 0; i < N; i++) dirty.add(i); }
function flush() {
  if (!dirty.size) return; stepBodies(); stepMerges(); const hit = new Set();
  for (const i of dirty) { cellGeo[i] = buildCell(i); hit.add(sectorOf[i]); }
  dirty.clear(); lightDue = true;
  for (const s of hit) { const S = sectors.get(s); S.mesh.geometry.dispose(); S.mesh.geometry = toGeometry(S.cells.map(i => cellGeo[i])); }
  shadowUntil = Math.max(shadowUntil, U.uTime.value + 1.8);
}

// ---------------------------------------------------------------- light that spills
// A coarse 3D grid over the plot. Every window, sign, lamp and stretch of lava adds
// its colour to the cells of air near it; every storey of building fills some air in.
// The shader reads it to light nearby walls and to darken narrow alleys.
let lightDue = false, lightAt = -9;
const VX = 72, VY = 28, volL = new Float32Array(VX * VY * VX * 3), volO = new Float32Array(VX * VY * VX), volT = new Float32Array(VX * VY * VX), volB = new Uint8Array(VX * VY * VX * 4), volTex = new THREE.Data3DTexture(volB, VX, VY, VX);
Object.assign(volTex, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1 }); U.uVol.value = volTex;
const colCell = new Int16Array(VX * VX); let VS = 28.8 / VX; const VH = 11.7 / VY;
onPlot(() => { VS = HALF * 2 / VX; if (!GRID.col) { GRID.col = new Int16Array(VX * VX); for (let z = 0; z < VX; z++) for (let x = 0; x < VX; x++) GRID.col[z * VX + x] = cellAt((x + 0.5) * VS - HALF, (z + 0.5) * VS - HALF); } colCell.set(GRID.col); });
function lightUp(out = volB, tex = volTex) {
  volL.fill(0); volO.fill(0); const K = 2, KY = 2;
  for (const c of cellGeo) { const l = c && c.l; if (!l) continue; for (let i = 0; i < l.length; i += 7) {
    const gx = (l[i] + HALF) / VS - 0.5, gy = (l[i + 1] + 0.6) / VH - 0.5, gz = (l[i + 2] + HALF) / VS - 0.5, w = l[i + 6] * 2.1, X = Math.round(gx), Y = Math.round(gy), Z = Math.round(gz);
    for (let y = Math.max(0, Y - KY); y <= Math.min(VY - 1, Y + KY); y++) for (let z = Math.max(0, Z - K); z <= Math.min(VX - 1, Z + K); z++) for (let x = Math.max(0, X - K); x <= Math.min(VX - 1, X + K); x++) { const d = (x - gx) ** 2 + (y - gy) ** 2 + (z - gz) ** 2, f = w * Math.exp(-d * 0.55); if (f < 0.002) continue; const o = (x + VX * (y + VY * z)) * 3; volL[o] += l[i + 3] * f; volL[o + 1] += l[i + 4] * f; volL[o + 2] += l[i + 5] * f; }
  } }
  for (let z = 0; z < VX; z++) for (let x = 0; x < VX; x++) { const c = colCell[z * VX + x]; if (c < 0) continue; for (let y = 0; y < VY; y++) { const h = (y + 0.5) * VH - 0.6; if (h < 0 || h < land[c] * H || solid(c, Math.floor(h / H)) && !(h < (land[c] + 1) * H && opened(c))) volO[x + VX * (y + VY * z)] = 1; } }
  // soften the filled air so shade fades in, one axis at a time
  const blur = (s, d, st, n, lim) => { for (let i = 0; i < s.length; i++) { const p = Math.floor(i / st) % lim; let v = 0, w = 0; for (let k = -n; k <= n; k++) if (p + k >= 0 && p + k < lim) { v += s[i + k * st]; w++; } d[i] = v / w; } }; blur(volO, volT, 1, 2, VX); blur(volT, volO, VX * VY, 2, VX); blur(volO, volT, VX, 1, VY);
  for (let i = 0, j = 0; i < volT.length; i++, j += 4) { out[j] = 255 * (1 - Math.exp(-volL[i * 3])); out[j + 1] = 255 * (1 - Math.exp(-volL[i * 3 + 1])); out[j + 2] = 255 * (1 - Math.exp(-volL[i * 3 + 2])); out[j + 3] = 255 * volT[i]; }
  tex.needsUpdate = true;
}
// what shiny things reflect: the world's own sky, blurred
let pmrem = null, envRT = null, envAt = -9; const envScene = new THREE.Scene(), envSky = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 24), skyMat); envScene.add(envSky);
function reflectSky() { if (!pmrem) pmrem = new THREE.PMREMGenerator(renderer); const p = U.uPlain.value; U.uPlain.value = 0; const rt = pmrem.fromScene(envScene, 0.02, 0.1, 100); U.uPlain.value = p; /* shiny things still mirror the world */ if (envRT) envRT.dispose(); envRT = rt; scene.environment = rt.texture; scene.environmentIntensity = 0.55; }

// ---------------------------------------------------------------- far-off shapes on the horizon
let backdrop = null;
function buildBackdrop() {
  if (backdrop) { scene.remove(backdrop); backdrop.geometry.dispose(); }
  const g = new Geo(), R = rng(500 + env);
  for (let i = 0; i < (env ? 64 : 40); i++) {
    const a = R() * TAU, d = 25 + (HALF - 14.4) * 1.2 + R() * R() * 50, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.7 + d / 34, y = -1.4, C = KITS[env].colours[Math.floor(R() * 8)]; g.M = null; g.rnd = R();
    if (env === 0) { g.paint('#2b1c22', M_.BASALT); const h = (2 + R() * 7) * s, l = (R() - 0.5) * 3 * s; for (let k = 0; k < 3; k++) { const u = (R() - 0.5) * 2.4 * s, v = (R() - 0.5) * 2.4 * s, f = 0.4 + R() * 0.6, j = R() * 9; g.tube([0, 0.18, 0.36, 0.55, 0.75, 1].map((t, i) => [x + u + l * t * t + (i % 2 ? 0.16 : -0.16) * s * (1 - t), y + h * f * t, z + v + 0.2 * s * Math.sin(i * 2.4 + j)]), t => s * (0.85 * (1 - t) ** 1.25 + 0.12 * Math.sin(t * 19 + j) * (1 - t)) + 0.03, 6); } }
    else if (env === 1) { const h = (3 + R() * 13) * s * 0.8, w = (0.7 + R()) * s; g.paint(shade(C.wall, 0.6), M_.TOWER); g.vb = 0; g.cube(x, y, z, w, h, w * (0.7 + R() * 0.6)); g.cube(x + w * 0.4, y, z + w * 0.4, w * 0.7, h * 0.6, w * 0.7); g.paint(C.glow, M_.NEON, 0.6); g.cube(x, y + h, z, w * 1.02, 0.1, w * 0.9); if (R() < 0.35) { g.paint(C.glow, M_.HOLO, R()); g.cube(x, y + h * 0.55, z, w * 1.1, h * 0.25, w * 1.1); } g.paint('#ff3040', M_.NEON, 0.95); g.cube(x, y + h, z, 0.06, 1.2 * s, 0.06); }
    else if (env === 2) { const h = (1.5 + R() * 6) * s, w = (0.8 + R() * 1.4) * s; g.paint(C.wall, M_.SKIN); g.tube([[x, y, z], [x + R() * s, y + h * 0.5, z], [x + R() * s, y + h, z]], t => 0.32 * s * (1 - 0.4 * t), 8); g.paint(C.roof, M_.SHELL); g.lathe(x + 0.5 * s, y + h - 0.2, z, [[0.1, 0.1], [w, 0], [w * 0.93, w * 0.25], [w * 0.55, w * 0.55], [0.01, w * 0.66]], 14); }
    else if (env === 4) { const k = R(), h = (2 + R() * 6) * s;
      if (k < 0.2) { const t = R() * 0.7 + 0.25, l = (4 + R() * 5) * s, X = Math.cos(a + 1.6), Z = Math.sin(a + 1.6), at = q => [x + X * q * l, y - 0.6 * s + q * l * Math.sin(t), z + Z * q * l]; g.paint('#7c8498', M_.PANEL); g.tube([0, 0.2, 0.5, 0.8, 1].map(at), q => s * (0.85 + 0.5 * Math.sin(q * 3)), 12); g.paint(C.glow, M_.NEON, 0.6); g.tube([0.93, 1.01].map(at), s * 1.02, 12); g.tube([0.3, 0.34].map(at), s * 1.32, 12); g.paint(C.roof, M_.PANEL); const m = at(0.85); g.cube(m[0], m[1], m[2], 0.2 * s, 2.6 * s, 1.4 * s, 0.5); }
      else if (k < 0.45) GAMMA.crystals(g, x, y, z, C.glow, i => rand(i, Math.round(a * 99)), 7 * s);
      else if (k < 0.68) { const w = s * (0.35 + R() * 0.3), b = R() * TAU; g.paint(MEATY, M_.MEAT, R()); g.tube([[x, y, z], [x + Math.cos(b) * s, y + h * 0.4, z + Math.sin(b) * s], [x - Math.cos(b) * s * 0.6, y + h * 0.8, z - Math.sin(b) * s * 0.6], [x + Math.cos(b) * s * 1.2, y + h * 1.05, z + Math.sin(b) * s * 1.2], [x + Math.cos(b) * s * 2, y + h * 0.9, z + Math.sin(b) * s * 2]], t => w * (1 - t) + 0.05, 9); }
      else { g.paint(shade(C.wall, 0.7), M_.STONE); g.cyl(x, y, z, 0.8 * s, h, 10, 0.65 * s); g.cyl(x, y + h, z, 0.95 * s, 0.35 * s, 10); g.paint(C.roof, M_.SCALE); g.lathe(x, y + h + 0.35 * s, z, [[1.05 * s, 0], [0.4 * s, 1.3 * s], [0.02, 3 * s]], 12); g.paint(C.glow, M_.NEON, 0.6); for (let q = 0; q < 3; q++) g.cube(x + Math.cos(a) * -0.76 * s, y + h * (0.3 + q * 0.25), z + Math.sin(a) * -0.76 * s, 0.2 * s, 0.4 * s, 0.2 * s); } }
    else { const k = R(), h = 1 + R() * 7; if (k < 0.34) { g.place(x, y - 0.5, z, -a + Math.PI / 2 + R(), s); g.paint('#ffffff'); g.box(-0.9, 0.9, 0, 3.4, -0.18, 0.18); g.paint(C.roof); g.box(-0.72, 0.72, 0, 3.2, -0.22, 0.22); g.M = null; } else if (k < 0.6) { g.place(x, h, z, R() * 6, s); g.paint(C.wall, M_.CHECK); g.box(-0.7, 0.7, -0.7, 0.7, -0.7, 0.7); g.M = null; } else if (k < 0.8) { for (let q = 0; q < 9; q++) { g.place(x, y + q * 0.42 * s, z, a, s); g.paint(q % 2 ? C.trim : C.roof); g.box(q * 0.42, q * 0.42 + 0.44, 0, 0.42, -0.6, 0.6); } g.M = null; } else { g.paint(C.roof, M_.STRIPE); g.ball(x, h, z, 0.9 * s, 16); } }
  }
  if (env === 0) hellScape(g, R); buildUnder();
  backdrop = new THREE.Mesh(toGeometry([g.done()]), townMat); backdrop.frustumCulled = false; backdrop.visible = !U.uPlain.value; backdrop.position.y = sea.position.y + 1.25; scene.add(backdrop);
}

// ---------------------------------------------------------------- post: bloom, ambient shade, ink lines, brush strokes
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
const flat = new THREE.Mesh(tri); flat.frustumCulled = false; const flatScene = new THREE.Scene(); flatScene.add(flat); const flatCam = new THREE.Camera();
const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
let main = null, mips = [];
const downMat = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, px: { value: new THREE.Vector2() } }, vertexShader: FULLV, depthTest: false, fragmentShader: 'varying vec2 vUv; uniform sampler2D t; uniform vec2 px; vec3 s(vec2 o){return min(texture2D(t,vUv+o*px).rgb,vec3(6.));} void main(){ vec3 c=s(vec2(0.))*4.+s(vec2(-1.,-1.))*2.+s(vec2(1.,-1.))*2.+s(vec2(-1.,1.))*2.+s(vec2(1.,1.))*2.+s(vec2(2.,0.))+s(vec2(-2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)); gl_FragColor=vec4(c/16.,1.); }' });
const post = {
  tC: { value: null }, tD: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, px: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2(0.8, 320) }, uBrush: { value: 1 }, uInk: { value: 1 }, uInkC: { value: new THREE.Color('#1a0f1c') }, uTilt: { value: 1 }, uTime: U.uTime, uNight: U.uNight, uFocal: { value: 1 }, uFade: { value: 0 }, uDof: { value: 0 }, uFoc: { value: 20 }, uWorld: U.uWorld, uPlain: U.uPlain, uZoom: { value: 1 } };
const postMat = new THREE.ShaderMaterial({
  uniforms: post, vertexShader: FULLV, depthTest: false, fragmentShader: `varying vec2 vUv; uniform sampler2D tC,tD,b0,b1,b2,b3; uniform vec2 px,nf; uniform float uBrush,uInk,uTilt,uTime,uNight,uFocal,uFade,uWorld,uDof,uFoc,uPlain,uZoom; uniform vec3 uInkC;` + NOISE + `
  float raw(vec2 u){return texture2D(tD,u).r;} float lin(float d){return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}
  vec3 paint(vec2 u,float w){ vec3 m[4]; float v[4]; for(int k=0;k<4;k++){ vec2 q=vec2(k<2?-1.:1.,(k==0||k==2)?-1.:1.); vec3 s=vec3(0.),s2=vec3(0.); for(int i=0;i<3;i++)for(int j=0;j<3;j++){ vec3 c=min(texture2D(tC,u+q*vec2(i,j)*px*w).rgb,vec3(4.)); s+=c; s2+=c*c; } s/=9.; m[k]=s; vec3 d=abs(s2/9.-s*s); v[k]=d.r+d.g+d.b; } vec3 o=vec3(0.); float t=0.; for(int k=0;k<4;k++){float g=1./(1.+pow(v[k]*900.,1.6)); g+=1e-5; o+=m[k]*g; t+=g;} return o/t; }
  vec3 tone(vec3 x){ x=max(x*1.12-.006,0.); return (1.-exp(-x*1.25))*1.02; }
  void main(){ vec2 u=vUv; float d0=raw(u),z=lin(d0);
   float grain=vn(u/px*.33)-.5; vec2 wob=(vec2(vn(u/px*.045),vn(u/px*.045+40.))-.5)*px*2.2*uBrush;
   vec3 c=uBrush>.01?mix(texture2D(tC,u).rgb,paint(u+wob*.6,.8),.5*uBrush):texture2D(tC,u).rgb;
   vec3 g0=texture2D(b0,u).rgb,g1=texture2D(b1,u).rgb,g2=texture2D(b2,u).rgb,g3=texture2D(b3,u).rgb;
   float ao=0.; if(d0<.99999){ float r=.55*uFocal/z,an=6.28*fract(52.98*fract(dot(u/px,vec2(.0671,.00584)))); for(int i=0;i<10;i++){ float f=(float(i)+.5)/10.,t=an+float(i)*2.4; vec2 o=vec2(cos(t)*px.x/px.y,sin(t))*r*f; float dz=z-lin(raw(u+o)); ao+=smoothstep(.03,.16,dz)*(1.-smoothstep(.45,1.3,dz)); } ao/=10.; }
   c*=mix(vec3(1.),vec3(.42,.34,.5),clamp(ao*1.25,0.,1.));
   // out of focus: a disc of samples, each spread only as far as it is blurred itself
   float coc=0.; if(uDof>0.){ coc=clamp(abs(z-uFoc)/z*uDof*2.2-.02,0.,1.); vec3 s=c; float wt=1.,an=6.28*fract(52.98*fract(dot(u/px,vec2(.0671,.00584)))),R=uDof*20.; for(int i=0;i<40;i++){ float f=sqrt((float(i)+.5)/40.),t=an+float(i)*2.39996; vec2 o=vec2(cos(t),sin(t))*f*R*px; float zi=lin(raw(u+o)),ci=clamp(abs(zi-uFoc)/zi*uDof*2.2-.02,0.,1.); if(zi>z) ci=min(ci,coc*1.2); float k=smoothstep(f*20.-1.5,f*20.+1.5,ci*20.); s+=min(texture2D(tC,u+o).rgb,vec3(5.))*k; wt+=k; } s/=wt; vec3 s2=mix(g0,g1,.25); s=mix(s,s2,.55*smoothstep(.12,.6,coc)); c=mix(c,s,smoothstep(0.,.06,wt-1.)); }
   float e=0.; { vec2 w=px*(1.1+wob*0.); float l=raw(u-vec2(w.x,0.)),r=raw(u+vec2(w.x,0.)),t=raw(u+vec2(0.,w.y)),b=raw(u-vec2(0.,w.y)); float k=abs(l+r-2.*d0)+abs(t+b-2.*d0); e=smoothstep(.0022,.011,k/max(1.-d0,1e-5)*uZoom); e*=smoothstep(75.,24.,z/uZoom); e*=.65+.7*(grain+.5); }
   c=mix(c,uInkC*(.4+.6*c),clamp(e*uInk,0.,1.)*.62*(1.-smoothstep(0.,.18,coc)));
   float td=abs(u.y-.5)*2.; float blur=uTilt*smoothstep(.55,1.15,td); c=mix(c,mix(g0,g1,.35),blur*.85);
   vec3 th=vec3(.72); c+=max(g0-th,0.)*.3+max(g1-th*.8,0.)*.42+max(g2-th*.62,0.)*.5+max(g3-th*.5,0.)*.55;
   c=tone(c); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.12); c=pow(max(c,0.),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.42*(1.-.55*smoothstep(.55,.95,l)));
   c+=(grain*.03+(vn(u/px*.9+7.)-.5)*.015)*uBrush*(uPlain>1.5?smoothstep(0.,.08,max(c.r,max(c.g,c.b))):1.); vec2 q=u-.5; c*=1.-dot(q,q)*.55; c=mix(c,vec3(.03,.02,.04),uFade);
   gl_FragColor=vec4(c,1.); }` });
bakeTextures(renderer);
let quality = Math.min(window.devicePixelRatio || 1, 1.75), W = 1, HH = 1;
function resize() {
  W = innerWidth; HH = innerHeight; renderer.setPixelRatio(quality); renderer.setSize(W, HH, false); camera.aspect = W / HH; camera.updateProjectionMatrix();
  const w = Math.round(W * quality), h = Math.round(HH * quality); if (main) { main.depthTexture.dispose(); main.dispose(); } mips.forEach(m => m.dispose());
  main = rt(w, h, { depthBuffer: true, samples: quality < 1.5 ? 4 : 2 }); main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); mips = [4, 8, 16, 32].map(k => rt(Math.max(2, w / k | 0), Math.max(2, h / k | 0)));
  U.uTall.value = h; post.tC.value = main.texture; post.tD.value = main.depthTexture; mips.forEach((m, i) => { post['b' + i].value = m.texture; }); post.px.value.set(1 / w, 1 / h).multiplyScalar(Math.max(1, quality / 1.25)); post.uFocal.value = 0.5 / Math.tan(camera.fov * Math.PI / 360); post.nf.value.set(camera.near, camera.far); dustMat.uniforms.uPx.value = h / Math.tan(camera.fov * Math.PI / 360);
}
function draw(target = null) {
  if (envAt === 0) { envAt = 1; reflectSky(); }
  renderer.shadowMap.needsUpdate = U.uTime.value < shadowUntil || renderer.shadowMap.needsUpdate;
  layPaint(target, main, mips, scene, camera);
}
/** Draws a scene and lays the painted look over it. */
function layPaint(target, main, mips, scene, camera) {
  renderer.setRenderTarget(main); renderer.render(scene, camera);
  let src = main; for (const m of mips) { flat.material = downMat; downMat.uniforms.t.value = src.texture; downMat.uniforms.px.value.set(1.6 / m.width / (src === main ? 2.2 : 1.6), 1.6 / m.height / (src === main ? 2.2 : 1.6)); renderer.setRenderTarget(m); renderer.render(flatScene, flatCam); src = m; }
  flat.material = postMat; renderer.setRenderTarget(target); renderer.render(flatScene, flatCam); renderer.setRenderTarget(null);
}
/** Somewhere to paint a second, smaller picture. Lets go of the last one. */
function asideTargets(was, wasMips, w, h) { if (was) { was.depthTexture.dispose(); was.dispose(); } wasMips.forEach(m => m.dispose()); const m = rt(w, h, { depthBuffer: true, samples: 4 }); m.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); return [m, [4, 8, 16, 32].map(k => rt(Math.max(2, w / k | 0), Math.max(2, h / k | 0)))]; }
/** Paints a scene in the corner of the one canvas and copies it to another, then puts everything back for the main picture. */
function paintAside(ctx, to, toMips, sc, cm, zoom, dark) {
  const p = post, pk = ['tC', 'tD', 'b0', 'b1', 'b2', 'b3', 'uTilt', 'uDof', 'uFade', 'uZoom', 'uFocal'], keepP = pk.map(k => p[k].value), px = p.px.value.clone(), nf = p.nf.value.clone(), tall = U.uTall.value, f = 0.5 / Math.tan(cm.fov * Math.PI / 360);
  U.uTall.value = to.height; p.tC.value = to.texture; p.tD.value = to.depthTexture; toMips.forEach((m, i) => { p['b' + i].value = m.texture; }); p.uTilt.value = 0; p.uDof.value = 0; p.uFade.value = dark; p.uZoom.value = zoom; p.uFocal.value = f; p.px.value.set(1 / to.width, 1 / to.height).multiplyScalar(Math.max(1, quality / 1.25)); p.nf.value.set(cm.near, cm.far);
  const ratio = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setViewport(0, 0, to.width, to.height); layPaint(null, to, toMips, sc, cm); ctx.drawImage(canvas, 0, canvas.height - to.height, to.width, to.height, 0, 0, to.width, to.height);
  renderer.setPixelRatio(ratio); renderer.setViewport(0, 0, W, HH); U.uTall.value = tall; pk.forEach((k, i) => { p[k].value = keepP[i]; }); p.px.value.copy(px); p.nf.value.copy(nf);
}
let hour = 0.62;
const colA = new THREE.Color(), colB = new THREE.Color();
function setLight() {
  const w = WORLDS[env], a = w.day, b = w.night, t = smooth(0, 1, hour), m = (o, k) => o.copy(colA.set(a[k])).lerp(colB.set(b[k]), t);
  m(sun.color, 'sun'); sun.intensity = mix(a.sunI, b.sunI, t) * 2.5; m(hemi.color, 'sky'); m(hemi.groundColor, 'gnd'); hemi.intensity = weather.hemi = mix(a.hemi, b.hemi, t) * 1.5; m(U.uFog.value, 'fog'); m(U.uHaze.value, 'haze');
  const el = mix(0.95, 0.5, t), az = mix(-0.9, -2.5, t); sun.position.set(Math.cos(az) * Math.cos(el) * 38, Math.sin(el) * 38, Math.sin(az) * Math.cos(el) * 38); U.uNight.value = t; U.uWorld.value = env; tintBack(t); renderer.shadowMap.needsUpdate = true; envAt = 0;
}
