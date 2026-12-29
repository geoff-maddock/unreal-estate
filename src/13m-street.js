// ---------------------------------------------------------------- the street along the bottom
// A strip of town seen from the side, with people going about their day in it
// while you do something else. Its houses are your houses: the ones along your
// streets, set in a row with a road in front and yards between, and built by
// the same rules as everything else. It can leave the page and float in a small
// window of its own above other programs, in browsers that allow that.
const ST_COLS = 44, ST_W = 1.2, ST_HALF = ST_COLS * ST_W / 2 + 0.6, ST_MAX = 31, ST_FAR = 90, ST_TILT = 0.23;
const st = { ...{ on: false, h: 140 }, ...kept('street', {}), cols: new Array(ST_COLS).fill(-1), env: -1, plot: -1, sigs: null, due: 0, x: 0, S: 2.62, drift: 1, idle: -99, folk: [], fly: [], pet: null, drawn: 0, pip: null, lead: 0, lamps: 0 }; st.h = clamp(+st.h || 140, 90, 320);
/** How high up the street something stands: the four rows are houses behind, houses, road and verge. */
const stAt = (col, row) => row * ST_COLS + col, stX = col => (col - (ST_COLS - 1) / 2) * ST_W;
let stGrid = null;
function streetGrid() {
  if (stGrid) return stGrid; const V = [], quads = [], W_ = ST_COLS + 1; for (let r = 0; r <= 4; r++) for (let i = 0; i < W_; i++) V.push([(i - ST_COLS / 2) * ST_W + (r && r < 4 && i && i < ST_COLS ? (rand(i, r, 51) - 0.5) * 0.12 : 0), (r - 2.5) * ST_W + (r === 1 || r === 2 ? (rand(i, r, 52) - 0.5) * 0.09 : 0)]);
  for (let r = 0; r < 4; r++) for (let i = 0; i < ST_COLS; i++) quads.push([r * W_ + i, r * W_ + i + 1, (r + 1) * W_ + i + 1, (r + 1) * W_ + i]); stGrid = findable(finishGrid(V, quads)); return stGrid;
}
/** The side of a house that looks on to the street. One with something hanging on it comes first. */
function frontOf(c) { let best = -1, bs = 0; CELLS[c].n.forEach((n, i) => { if (n < 0 || !walkable(n) || housed(n)) return; const s = 1 + (floor[n] === STREET ? 3 : 0) + (land[n] === land[c] ? 1 : 0) + ((propsOn.get(c) || []).some(p => p.i === i) ? 5 : 0); if (s > bs) { bs = s; best = i; } }); return best; }
const isYard = col => rand(col, 61) < 0.24 && !(rand(col - 1, 61) < 0.24) && col !== ST_COLS >> 1;
/** Finds a plot in the street for every house that deserves one, beside the houses it is beside in town. */
function castHouses() {
  const ok = c => housed(c) && frontOf(c) >= 0, C = st.cols, far = (a, b) => Math.hypot(CELLS[a].x - CELLS[b].x, CELLS[a].z - CELLS[b].z); for (let i = 0; i < ST_COLS; i++) if (C[i] >= 0 && !ok(C[i])) C[i] = -1;
  const has = new Set(C), left = CELLS.filter(c => ok(c.id) && !has.has(c.id)).map(c => c.id), draw_ = c => 1 + ((propsOn.get(c) || []).some(p => p.i !== undefined) ? 1.5 : 0) + (blocks[c].some(b => b && (b.x !== undefined || b.k)) ? 0.6 : 0) + (floor[CELLS[c].n[frontOf(c)]] === STREET ? 0.8 : 0); let count = C.filter(c => c >= 0).length;
  while (left.length && count < ST_MAX) { // the nearest one next, though a house with a sign on it is worth a longer walk
    let bi = 0, bd = 1e9, by = -1; left.forEach((c, i) => { let d = 1e9, y = -1; if (!count) d = Math.hypot(CELLS[c].x, CELLS[c].z) / draw_(c); else C.forEach((o, k) => { if (o >= 0) { const q = far(c, o) / draw_(c); if (q < d) { d = q; y = k; } } }); if (d < bd) { bd = d; bi = i; by = y; } });
    const [c] = left.splice(bi, 1); let col = -1; if (by < 0) col = ST_COLS >> 1; else for (let k = 1; k < ST_COLS && col < 0; k++) for (const s of rand(c, 63) < 0.5 ? [k, -k] : [-k, k]) { const q = by + s; if (q > 1 && q < ST_COLS - 2 && C[q] < 0 && !isYard(q)) { col = q; break; } } if (col < 0) break; C[col] = c; count++;
  }
}
/** Everything the row needs to know about the town, read while the town is still in its place. */
function readStreet() {
  const near = (c, ok, r) => { let b = null, bd = r; for (const q of CELLS) { if (!ok(q.id)) continue; const d = Math.hypot(q.x - CELLS[c].x, q.z - CELLS[c].z) + rand(q.id, 64) * 1.5; if (d < bd) { bd = d; b = q; } } return b && [ground[b.id] === BRIDGE ? LIQUID : ground[b.id], kinds[b.id], b.id]; }, taken = new Set();
  let lo = ST_COLS, hi = -1; st.cols.forEach((c, i) => { if (c >= 0) { lo = Math.min(lo, i); hi = Math.max(hi, i); } }); const nearest = i => { for (let k = 0; k < ST_COLS; k++) for (const q of [i - k, i + k]) if (st.cols[q] >= 0) return st.cols[q]; return -1; };
  const out = st.cols.map((c, i) => {
    const by = c >= 0 ? c : nearest(i); if (by < 0) return { road: [STREET, 0], verge: [rand(i, 65) < 0.5 ? GARDEN : BARE, 0] };
    const f = CELLS[by].n[frontOf(by)], o = { road: [STREET, ground[f] === STREET ? kinds[f] : 0], verge: near(by, q => !housed(q) && (ground[q] === GARDEN || ground[q] === LIQUID || ground[q] === BARE) && !taken.has(q), 4) || [GARDEN, 0] };
    if (i >= lo && i <= hi) { // tall houses from round the corner look over the roofs
      const t = st.cols[(i * 7 + 3) % ST_COLS]; if (t >= 0 && rand(i, 62) < 0.5) { const b = blocks[t].slice(land[t]).filter(b => b && b.x === undefined); if (b.length > 2) o.rear = b.slice(-3); } }
    if (c < 0) { const y = i > lo && i < hi && near(by, q => !housed(q) && (floor[q] === GARDEN || ground[q] === LIQUID) && !taken.has(q), 5); o.yard = y || [rand(i, 67) < 0.75 ? GARDEN : BARE, 0]; if (y) { taken.add(y[2]); o.things = (propsOn.get(y[2]) || []).filter(p => p.i === undefined).map(p => ({ ...p, dx: p.x - CELLS[y[2]].x, dz: p.z - CELLS[y[2]].z })); } return o; }
    const F = frontOf(c), all = blocks[c].slice(land[c]).filter(b => b), one = all.findIndex(b => b.x !== undefined), col = one > 0 ? all.slice(0, one) : one === 0 ? [all[0]] : all, h = Math.min(col.length, 1 + (col.length > 1 && rand(c, 68) < 0.8)); o.house = [...col.slice(0, h - 1), col[col.length - 1]]; o.c = c; o.front = F;
    o.hung = (propsOn.get(c) || []).filter(p => p.i === F && p.L >= land[c]).map(p => { const e = CELLS[c].e[F], L = Math.min(p.L - land[c], h - 1); return { ...p, L, y: p.y - (p.L - L) * H, along: (p.x - e.mx) * e.nz - (p.z - e.mz) * e.nx, out: (p.x - e.mx) * e.nx + (p.z - e.mz) * e.nz }; }); return o;
  });
  return { out, lo, hi };
}
const stSig = o => JSON.stringify([o.road, o.verge, o.yard, o.rear && o.rear.map(b => [b.s, b.c, b.t, b.k]), o.house && o.house.map(b => [b.s, b.c, b.x, b.t, b.k, b.o, b.p]), o.hung && o.hung.map(p => [p.k, p.t, p.s, p.h, p.L]), o.things && o.things.map(p => [p.k, p.s, p.h])]);
const stScene = new THREE.Scene(), stCam = new THREE.PerspectiveCamera(3, 1, 60, 125), stSun = new THREE.DirectionalLight(0xffffff, 2), stHemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1), stVolB = new Uint8Array(volB.length), stVol = new THREE.Data3DTexture(stVolB, VX, VY, VX); let stMesh = null;
{ Object.assign(stVol, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1 }); stSun.castShadow = true; stSun.shadow.mapSize.set(2048, 512); stSun.shadow.bias = -0.0006; stSun.shadow.normalBias = 0.03; Object.assign(stSun.shadow.camera, { left: -ST_HALF, right: ST_HALF, top: 5, bottom: -5, near: 1, far: 40 }); stSun.position.set(-6, 13, 15); stScene.add(stSun, stSun.target, stHemi); }
/** Sets out the row and works out what has changed since last time. The building itself is spread over the next frames. */
let stJob = null; const stGeo = [];
function planStreet() {
  if (st.env !== env || st.plot !== PLOT) { st.cols.fill(-1); st.env = env; st.plot = PLOT; st.folk = []; st.fly = []; st.pet = null; st.lead = 0; st.sigs = null; stGeo.length = 0; stJob = null; dropCast(); if (stMesh) stMesh.visible = false; }
  castHouses(); const R = readStreet(), sigs = R.out.map(stSig), was = st.sigs, changed = sigs.map((q, i) => !was || q !== was[i]); if (!changed.includes(true)) return; st.sigs = sigs; const t = now(), far = c => changed.some((v, i) => v && Math.abs(i - c) < 5), new_ = i => was && changed[i] && !(stJob && stJob.first);
  st.lo = R.hi < 0 ? ST_COLS / 2 - 3 : R.lo; st.hi = R.hi < 0 ? ST_COLS / 2 + 3 : R.hi; st.houses = R.out.map((o, i) => o.house ? i : -1).filter(i => i >= 0);
  const place = elsewhere(streetGrid(), ST_HALF, () => {
    const set = (id, [g, k]) => { ground[id] = g; kinds[id] = k || 0; }; R.out.forEach((o, i) => {
      const a = stAt(i, 1), side = CELLS[a].e.findIndex(e => e.nz > 0.8), e = CELLS[a].e[side]; set(stAt(i, 2), o.road); set(stAt(i, 3), o.verge); set(stAt(i, 0), [GARDEN, 0]); if (o.rear) blocks[stAt(i, 0)] = o.rear.map(b => ({ s: b.s, c: b.c, t: b.t, k: b.k, b: -99, q: 0 }));
      if (o.house) { blocks[a] = o.house.map((b, L) => { const n = { ...b, b: new_(i) ? t + 0.6 + L * 0.12 : -99, q: 0 }; if (b.p) { n.p = {}; if (b.p[o.front] !== undefined) n.p[side] = b.p[o.front]; if (b.p[4] !== undefined) n.p[4] = b.p[4]; } return n; }); for (const p of o.hung) props.push({ ...p, b: -99, c: a, i: side, x: e.mx + p.along * e.nz + p.out * e.nx, z: e.mz - p.along * e.nx + p.out * e.nz, a: Math.atan2(e.nx, e.nz) }); }
      else set(a, o.yard || [GARDEN, 0]); if (o.things) for (const p of o.things) props.push({ ...p, b: -99, c: a, x: CELLS[a].x + p.dx, z: CELLS[a].z + p.dz });
    }); indexProps(); findCourts(); court.fill(0); findStairs(); merged = findMerges(); spread(t + 60);
  });
  const list = []; for (let r = 3; r >= 0; r--) for (let i = 0; i < ST_COLS; i++) if (far(i) || !stGeo[stAt(i, r)]) list.push(stAt(i, r)); if (stJob) for (const id of stJob.list.slice(stJob.at)) if (!list.includes(id)) list.push(id); stJob = { place, list, at: 0, first: !was || !!(stJob && stJob.first), t };
}
/** Builds a few more cells of the row, and puts the new row on show when the last is done. */
function buildStreet(ms) {
  const J = stJob, end = performance.now() + ms, tall = q => { let m = 0; for (let i = 1; i < q.p.length; i += 3) if (q.p[i] > m) m = q.p[i]; return m; };
  J.place = elsewhere(null, 0, () => {
    while (J.at < J.list.length && performance.now() < end) {
      const c = J.list[J.at++]; stGeo[c] = buildCell(c); // nothing on the near side may stand in the way of the people behind it
      if (c >= stAt(0, 3)) for (const g of [ground[c], BARE]) { if (tall(stGeo[c]) < 0.42) break; ground[c] = g; kinds[c] = 0; findCourts(); court.fill(0); stGeo[c] = buildCell(c); }
    }
    if (J.at < J.list.length) return; for (let z = 0; z < VX; z++) for (let x = 0; x < VX; x++) colCell[z * VX + x] = cellAt((x + 0.5) * VS - HALF, (z + 0.5) * VS - HALF); cellGeo = stGeo; try { lightUp(stVolB, stVol); } finally { cellGeo = []; }
  }, J.place); colCell.set(GRID.col); if (J.at < J.list.length) return;
  if (!stMesh) { stMesh = new THREE.Mesh(new THREE.BufferGeometry(), townMat); stMesh.castShadow = stMesh.receiveShadow = true; stMesh.customDepthMaterial = townDepth; stMesh.frustumCulled = false; stScene.add(stMesh); } stMesh.geometry.dispose(); stMesh.geometry = toGeometry(stGeo); stMesh.visible = true; st.shadow = now() + 2.2; stJob = null;
}

// ---- what is behind it: the sky of the world, whatever hangs in it, and two rows of shapes
const stBack = new THREE.Mesh(tri, new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { uLow: U.uLow, uTop: U.uTop, uFog: U.uFog, uNight: U.uNight, uTime: U.uTime, uWorld: U.uWorld, uPlain: { value: 0 }, uView: { value: new THREE.Vector4() } }, vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,.9999,1.);}', fragmentShader: 'varying vec2 vUv; uniform vec3 uLow,uTop,uFog; uniform float uNight,uTime,uWorld,uPlain; uniform vec4 uView;' + NOISE + `
  float box_(vec2 p,vec2 c,vec2 h){ vec2 d=abs(p-c)-h; return max(d.x,d.y); }
  // the shapes on the horizon, less than nought inside; w is a window or a light in them
  float shapes(vec2 p,float k,out float w){ w=0.; float cw=uWorld<.5?.9:uWorld<1.5?.62:uWorld<2.5?1.5:uWorld<3.5?1.7:1.25,best=9.;
    for(int i=-1;i<=1;i++){ float id=floor(p.x/cw)+float(i),a=h11(id*1.7+k*31.),b=h11(id*3.1+k*17.+4.),c=h11(id*5.3+k*7.+9.); vec2 q=vec2(p.x-(id+.5+(b-.5)*.5)*cw,p.y); float d=9.;
      if(uWorld<.5){ float h=.5+1.5*a*a; d=abs(q.x+.25*(b-.5)*q.y+.05*sin(q.y*9.+id))-(.34+.2*c)*pow(max(0.,1.-q.y/h),1.3); d=max(d*.7,q.y-h); }
      else if(uWorld<1.5){ float h=.5+1.6*a,u=.16+.17*b; d=min(box_(q,vec2(0.,h*.5),vec2(u,h*.5)),min(box_(q,vec2(u*.4,h*.4),vec2(u,h*.4)),box_(q,vec2(u*(c-.5),h+.12),vec2(.008,.14)))); vec2 g=q*vec2(16.,13.); if(d<-.02&&h21(floor(g)+id*7.)>.66&&fract(g.x)>.3&&fract(g.y)>.4) w=.5+.5*c; if(length(q-vec2(u*(c-.5),h+.26))<.018) w=1.; }
      else if(uWorld<2.5){ float h=.5+1.1*a,R=.28+.3*b; vec2 e=(q-vec2(.1*(c-.5),h))/vec2(R,R*.62); d=min(max((length(e)-1.)*R*.6,h-.02-q.y),max(abs(q.x-.1*(c-.5)*q.y/h)-.05-.04*b,q.y-h)); if(d<-.02&&length(fract(q*7.)-.5)<.16&&q.y>h) w=.45; }
      else if(uWorld<3.5){ float h=.35+.9*a; if(b<.5){ d=box_(q,vec2(0.,h*.5),vec2(.24,h*.5)); d=min(d,length(q-vec2(0.,h))-.24); if(length(vec2(q.x,max(q.y-h,0.)))<.14&&q.y>.0) w=.8; } else { float s=floor((q.x+.7)*7.)/7.; d=max(q.y-(.12+s*.75*step(0.,q.x+.7)),abs(q.x)-.7); } d=min(d,box_(q,vec2(.7*(c-.5),h+.75),vec2(.1))); }
      else { float h=.55+1.*a; if(b<.68){ d=min(box_(q,vec2(0.,h*.5),vec2(.17,h*.5)),box_(q,vec2(0.,h),vec2(.21,.06))); d=min(d,max(abs(q.x)-.25*(1.-(q.y-h)/.55),abs(q.y-h-.27)-.27)); if(box_(q,vec2(0.,h*.72),vec2(.035,.07))<0.) w=.9; } else { for(int j=0;j<3;j++){ float s=float(j)-1.; vec2 r=vec2(q.x-s*.17-s*.2*q.y,q.y); float H=h*(j==1?1.1:.7); d=min(d,max(abs(r.x)-.09*min(1.,(H-r.y)*4.),r.y-H)); } if(d<0.) w=.28*step(0.,q.x-.05); } }
      best=min(best,d); }
    return best; }
  void main(){ float g=vUv.y; vec3 c=mix(uLow,uTop,smoothstep(0.,1.,g));
   if(uPlain<.5){ vec2 p=vec2((vUv.x-.5)*uView.x*uView.y,g*uView.y-.5); vec2 q=p+vec2(uView.z*.06,0.);
    float s=h21(floor(q*26.)); c+=vec3(.9,.85,1.)*step(.988,s)*uNight*smoothstep(.45,.9,g)*smoothstep(.42,.1,length(fract(q*26.)-.5))*(.6+.4*sin(uTime*2.+s*900.));
    c=mix(c,uFog*1.15,.5*smoothstep(.55,.75,fbm(q*vec2(.35,1.1)+vec2(uTime*.012,uWorld*7.)))*smoothstep(.25,.7,g));
    vec2 m=vec2(mod(p.x-uView.x*uView.y*.22+uView.z*.02+30.,60.)-30.,p.y-uView.y*.62); float r=length(m),R=.24;
    if(uWorld<.5){ c+=vec3(1.3,.35,.08)*(smoothstep(R*1.16,R*1.02,r)+.5*exp(-max(r-R,0.)*5.)); c=mix(c,vec3(.03,.01,.02),smoothstep(R,R-.02,r)); }
    else if(uWorld<1.5) c=mix(c+uFog*.4*exp(-r*3.),mix(vec3(1.,.8,.6),vec3(1.,.3,.6),uNight),smoothstep(R*1.2,R*1.2-.02,r)*step(.22,fract(m.y*13.))*.85);
    else if(uWorld<2.5){ float ring=abs(length(m*vec2(.5,1.6)+m.yx*vec2(.0,.3))-R*.75); c=mix(c,mix(vec3(1.,.8,.65),vec3(.6,.42,.8),smoothstep(-R,R,m.x+m.y)),smoothstep(R,R-.015,r)); c=mix(c,vec3(1.,.9,.75),smoothstep(.02,.008,ring)*step(R*.94,max(r,step(m.y,0.)))*.7); }
    else if(uWorld<3.5) c=mix(c,vec3(1.,.95,.82),smoothstep(R,R-.015,r)*(.35+.65*step(0.,sin(r*50.-atan(m.y,m.x)-uTime*.4))));
    else { c=mix(c,vec3(.75,1.,.6),smoothstep(R*.9,R*.9-.015,r)); vec2 n=m-vec2(.42,.17); c=mix(c,vec3(1.,.62,.85),smoothstep(R*.42,R*.42-.015,length(n))); }
    float w,aa=uView.w; vec3 low=mix(uLow,uFog,.5); float d=shapes(vec2(p.x+uView.z*.25,p.y*.92+.05),1.,w); c=mix(c,mix(low,uTop,.35)*.86,smoothstep(aa,-aa,d)*.62);
    d=shapes(vec2(p.x+uView.z*.45+3.,p.y*1.25+.02),2.,w); vec3 k=mix(low,uTop,.45)*mix(.62,.5,uNight); c=mix(c,k+w*mix(vec3(1.,.85,.6),vec3(1.4,.9,.5),uNight)*(uWorld>3.5?vec3(.4,1.,.5):uWorld<1.5&&uWorld>.5?vec3(.6,1.,1.4):vec3(1.))*(.12+.6*uNight),smoothstep(aa,-aa,d)*.9);
    c=mix(c,uFog*.9+uLow*.2,.55*smoothstep(.55,.0,p.y)); }
   if(uPlain>1.5) c=vec3(0.); gl_FragColor=vec4(c,1.); }` })); stBack.frustumCulled = false; stBack.renderOrder = -20; stScene.add(stBack);

// ---- the people. They are not the ones in town, but they are the same sort.
const stBodies = new Map(), stShades = new THREE.InstancedMesh(shades.geometry, shadeMat, 60); stShades.frustumCulled = false; stShades.count = 0; stScene.add(stShades);
function dropCast() { for (const m of stBodies.values()) { stScene.remove(m); m.dispose(); } stBodies.clear(); }
/** A mesh for the street that borrows its shape from one in town. */
function stBody(m) { let b = stBodies.get(m); if (!b) { b = new THREE.InstancedMesh(m.geometry, townMat, 40); b.frustumCulled = false; b.count = 0; stScene.add(b); stBodies.set(m, b); } return b; }
const stPut = (m, x) => { const b = stBody(m); if (b.count < 40) b.setMatrixAt(b.count++, x); };
const ST_DOOR = -0.62, stLane = d => (d > 0 ? 0.24 : -0.12) + (Math.random() - 0.5) * 0.22, stSoon = (a, b) => a + Math.random() * (b - a);
/** The door of some house, more often than not one that can be seen. */
const stFrom = () => { let h = st.houses; if (!h || !h.length) return 0; if (Math.random() < 0.8) { const v = h.filter(i => stSeen(stX(i))); if (v.length) h = v; } return stX(h[Math.floor(Math.random() * h.length)]); };
const stSeen = x => Math.abs(x - st.x) < st.S * stCam.aspect / 2 - 0.3;
function stArrive(f, x) { const door = st.houses.length && Math.random() < 0.6; f.x = door ? stFrom() : (Math.random() < 0.5 ? -1 : 1) * (ST_HALF - 1.2); if (x !== undefined) f.x = x; f.z = door && x === undefined ? ST_DOOR : stLane(1); f.q = door && x === undefined ? [['out'], ['go', f.x, stLane(1)]] : []; f.in = door && x === undefined ? 1 : 0; return f; }
/** What to do next. Most of it is walking to a door. */
function stThink(f) {
  const r = Math.random(), go = x => { const X = clamp(x, -ST_HALF + 1.4, ST_HALF - 1.4); return ['go', X, stLane(X - f.x)]; };
  if (r < 0.3 && st.houses.length) { const near = st.houses.map(stX).filter(x => Math.abs(x - f.x) < 9 && (stSeen(x) || !stSeen(f.x) && Math.abs(x - st.x) < Math.abs(f.x - st.x))), x = near.length ? near[Math.floor(Math.random() * near.length)] : stFrom(); f.q = [go(x), ['go', x, ST_DOOR], ['in', stSoon(4, 14)], ['out'], go(x + stSoon(-1, 1))]; f.does = 'Popping in to see somebody.'; }
  else if (r < 0.46) { const o = st.folk.find(o => o !== f && o.q[0] && o.q[0][0] === 'go' && !o.met && !o.in && Math.abs(o.x - f.x) < 5); if (!o) return stThink2(f, go); const x = (o.x + f.x) / 2, d = Math.sign(o.x - f.x) || 1, z = 0.1, T = stSoon(6, 12); f.met = o; o.met = f; f.q = [['go', x - d * 0.24, z], ['talk', T, d]]; o.q = [['go', x + d * 0.24, z], ['talk', T, -d]]; f.does = o.does = 'Catching up on the news.'; }
  else stThink2(f, go);
}
function stThink2(f, go) {
  const r = Math.random(); if (r < 0.2) { f.q = [['stand', stSoon(3, 8), Math.PI]]; f.q.unshift(['go', f.x + stSoon(-1, 1), -0.35]); f.does = 'Admiring the house.'; } else if (r < 0.32) { f.q = [['stand', stSoon(2, 4), 0]]; f.does = 'Watching you.'; }
  else if (r < 0.42) { f.q = [['go', (f.x < 0 ? -1 : 1) * (ST_HALF - 1), stLane(f.x)], ['off']]; f.does = 'Off home. Long day.'; } else { f.q = [go(f.x + (stSeen(f.x) ? Math.random() < 0.5 ? -1 : 1 : Math.sign(st.x - f.x) || 1) * stSoon(3, 9)), ['stand', stSoon(0.3, 2.5), null]]; f.does = 'Out for a walk.'; }
}
function stepStreetFolk(dt, t) {
  const mode = crowdNow(), own = mode === 3 ? OWN[env] : null, line = own && own.line, n = st.houses.length, want = !mode ? 0 : line ? (line > 1 ? 21 : 13) : own ? (own.fast ? 20 : 10) : mode === 4 ? 12 : mode === 1 ? 2 : clamp(Math.round(n * 0.42) + 1, 1, 14), hurry = (own && own.fast ? 1.9 : 1) * (1 + ([1, 2, 5].includes(weather.kind) ? 0.35 * weather.amt : 0)); st.line = !!line;
  if (st.folk.length > want) st.folk.length = want; while (st.folk.length < want) { const f = { who: casting(own), no: Math.floor(Math.random() * 1e6), ph: Math.random() * 9, s: 1.35 + Math.random() * 0.25, sp: 0.34 + Math.random() * 0.22, yaw: Math.PI / 2, age: 0, q: [], in: 0, met: null, does: '' }; if (f.who < 0 || !folkMeshes[f.who]) f.who = folkMeshes.findIndex(q => q.w === env); st.folk.push(stArrive(f, st.early ? stX(st.lo) + Math.random() * (st.hi - st.lo) * ST_W : undefined)); } st.early = false;
  if (line) st.lead += dt * 0.45;
  st.folk.forEach((f, i) => {
    f.age += dt; let moving = false, sway = 0, to = f.yaw; const c = f.q[0], turn = (y, k = 6) => { f.yaw += Math.atan2(Math.sin(y - f.yaw), Math.cos(y - f.yaw)) * Math.min(1, dt * k); };
    if (line) { const gap = line > 1 ? 0.62 : 0.56, len = Math.ceil(want / line) * gap, span = Math.min(ST_HALF * 2, st.S * stCam.aspect + 2) + len; if (st.lead > span) { st.lead = 0; st.from = null; } st.from = st.from ?? clamp(st.x, -ST_HALF + (span - len) / 2, ST_HALF - (span - len) / 2); const head = st.from + st.lead - (span - len) / 2; f.x = head - Math.floor(i / line) * gap + (line > 1 ? (i % 3) * 0.1 : 0); f.z = line > 1 ? (i % line - 1) * 0.36 : 0.05 + 0.04 * Math.sin(f.x * 2); f.in = Math.abs(f.x) > ST_HALF - 0.8 ? 1 : 0; f.q = []; moving = true; turn(Math.PI / 2 - 0.3); }
    else if (!c) { if (f.met && f.met.met === f) f.met.met = null; f.met = null; stThink(f); }
    else if (c[0] === 'go') { const dx = c[1] - f.x, dz = c[2] - f.z, l = Math.hypot(dx, dz), v = f.sp * hurry * dt; if (l <= v) { f.x = c[1]; f.z = c[2]; f.q.shift(); } else { f.x += dx / l * v; f.z += dz / l * v; moving = true; turn(Math.atan2(dx, dz + 0.34 * Math.abs(dx))); } }
    else if (c[0] === 'in') { turn(Math.PI); f.in = Math.min(1, f.in + dt * 2.6); if (f.in >= 1 && !(c[2] = c[2] || 0) && (c[2] = 1)) c[3] = t + c[1]; if (c[3] && t > c[3]) f.q.shift(); }
    else if (c[0] === 'out') { f.yaw = 0; f.in = Math.max(0, f.in - dt * 2.6); if (!f.in) f.q.shift(); }
    else if (c[0] === 'off') { f.in = Math.min(1, f.in + dt * 2); if (f.in >= 1) { stArrive(f); f.no = Math.floor(Math.random() * 1e6); f.who = Math.max(0, casting(own)); } }
    else { c[3] = c[3] || t + c[1]; if (c[0] === 'talk') { turn(c[2] * (Math.PI / 2 - 0.35)); sway = Math.sin(t * 2.6 + f.ph) * 0.09; if (Math.random() < dt * 0.35) f.hopAt = t; if (!f.met || !st.folk.includes(f.met)) c[3] = t; } else if (c[2] !== null) turn(c[2]); if (t > c[3]) f.q.shift(); }
    const s = f.s * (1 - f.in) * Math.min(1, f.age * 3); if (s < 0.02) return; const K = folkMeshes[f.who].w, k = t * 8 * f.sp * hurry + f.ph, j = t - (f.hopAt ?? -9), up = j > 0 && j < 0.5 ? Math.sin(j / 0.5 * Math.PI) * (c && c[0] === 'talk' ? 0.05 : 0.16) : 0, beat = U.uBeat.value * (moving ? 0.02 : 0.06), bob = (moving ? Math.abs(Math.sin(k * 2)) * (K === 2 ? 0.11 : 0.04) : 0) + beat;
    vP.set(f.x, 0.014 + bob + up, f.z); mtx.compose(vP, qR.setFromEuler(eR.set(0, f.yaw, sway || (moving ? Math.sin(k) * 0.07 : 0))), vS.setScalar(s)); stPut(folkMeshes[f.who].m, mtx); mShade.makeScale(0.13 * s, 1, 0.13 * s).setPosition(f.x, 0.034, f.z); if (stShades.count < 60) stShades.setMatrixAt(stShades.count++, mShade);
  });
}
function stepStreetPet(dt, t) {
  const K = PETS[env]; if (!crowdNow() || st.houses.length < 3 || !petMesh) { st.pet = null; return; } let p = st.pet; if (!p) { p = st.pet = { kind: env, x: K.roam ? stFrom() : stX(st.lo - 1), z: K.roam ? 0.42 : 0.5, y: 0, yaw: 0.6, hit: -99, ph: Math.random() * 9, path: null, n: 0, to: 0, at: t + 3 }; }
  const s = t - p.hit; Object.assign(p, { t, py: 0, rx: 0, rz: 0, bx: 0, by: 0, bz: 0, bs: 1 }); if (K.roam && t > p.at && !p.path) { p.to = clamp(p.x + stSoon(-5, 5), stX(st.lo - 1), stX(st.hi + 1)); p.path = [1]; }
  if (p.path) { const d = p.to - p.x, v = K.speed * 0.6 * dt; if (Math.abs(d) <= v) { p.path = null; p.at = t + stSoon(3, 11); } else { p.x += Math.sign(d) * v; p.yaw += Math.atan2(Math.sin(Math.sign(d) * 1.25 - p.yaw), Math.cos(Math.sign(d) * 1.25 - p.yaw)) * Math.min(1, dt * 8); } }
  K.act(p, s); const z = 1.35; mShade.makeScale(K.r * z * 0.95, 1, K.r * z * 0.95).setPosition(p.x, 0.034, p.z); stShades.setMatrixAt(stShades.count++, mShade); mBase.compose(vP.set(p.x, 0.014 + p.py * z, p.z), qR.setFromEuler(eR.set(p.rx, p.yaw, p.rz)), vS.setScalar(z)); stPut(petMesh[0], mBase); if (petMesh[1] && K.at) { mtx.compose(vP.set(...K.at), qR.setFromEuler(eR.set(p.bx, p.by, p.bz)), vS.set(1, p.bs, 1)); stPut(petMesh[1], mtx.premultiply(mBase)); }
}
function stepStreetAir(dt, t) {
  if (!crowd.air || !show.fx || !flyMesh) return; while (st.fly.length < 4) { const i = st.fly.length; st.fly.push({ x: (rand(i, 71) - 0.5) * 40, h: rand(i, 72), sp: (0.35 + rand(i, 73) * 0.5) * (i % 2 ? 1 : -1), ph: i * 2.3 }); }
  for (const f of st.fly) { f.x += f.sp * dt * (env === 1 ? 2.2 : env === 2 ? 0.4 : 1); if (Math.abs(f.x) > ST_HALF + 2) f.x = -Math.sign(f.sp) * (ST_HALF + 2); const y = mix(st.S * 0.72, st.S * 1.02, f.h) + Math.sin(t * 0.7 + f.ph) * 0.14, flap = env === 0 || env === 4 ? 1.2 * Math.sin(t * 11 + f.ph) + 0.25 : 1; mtx.compose(vP.set(f.x, y, -1.4 - f.h), qR.setFromEuler(eR.set(0, Math.sign(f.sp) * (Math.PI / 2 - 0.3), 0)), env === 0 ? vS.set(0.9, 0.9 * flap, 0.9) : env === 4 ? vS.set(0.9, 0.95 + 0.15 * Math.sin(t * 9 + f.ph), 0.9) : vS.setScalar(0.9)); stPut(flyMesh, mtx); }
}
const stShown = () => st.on && (st.pip || !/photo|watching|walking|quiet/.test(document.body.className));
function stepStreet(dt, t) {
  frameTown(); if (!stShown()) return; if (t > st.due && (st.due < 1e8)) { st.due = 1e9; planStreet(); if (st.empty !== !st.houses.length) { st.empty = !st.houses.length; stEl.none.hidden = !st.empty; } } if (stJob) buildStreet(stJob.first ? 24 : 5);
  if (!stMesh || st.env !== env) return; const wide = st.S * stCam.aspect, room = Math.max(0, (st.hi - st.lo + 3) * ST_W - wide), mid = (stX(st.lo) + stX(st.hi)) / 2, most = Math.max(0, ST_HALF - 0.6 - wide / 2);
  if (st.drag === undefined && t - st.idle > 12) { if (room > 0.3) { if (st.x > mid + room / 2) st.drift = -1; else if (st.x < mid - room / 2) st.drift = 1; st.v = mix(st.v || 0, st.drift * 0.16, Math.min(1, dt)); st.x += st.v * dt; } else st.x += (mid - st.x) * Math.min(1, dt * 1.5); } st.x = clamp(st.x, -most, most);
  for (const m of stBodies.values()) m.count = 0; stShades.count = 0; stepStreetFolk(dt, t); stepStreetPet(dt, t); stepStreetAir(dt, t); for (const m of stBodies.values()) { m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = true; } stShades.instanceMatrix.needsUpdate = true;
  if (st.say) { const f = st.say.f, q = f === st.pet || st.folk.includes(f) && !f.in ? stScreen(f.x, 0.72, f.z) : null; if (!q || t > st.say.until) { st.say = null; stEl.say.hidden = true; } else { const w = stEl.say.offsetWidth, W_ = stEl.box.clientWidth; stEl.say.style.transform = `translate(${Math.round(clamp(q[0] - w / 2, 6, Math.max(6, W_ - w - 6)))}px,${Math.round(Math.max(6, q[1] - stEl.say.offsetHeight))}px)`; } }
}
function stScreen(x, y, z) { P0.set(x, y, z).project(stCam); return [(P0.x + 1) / 2 * st.w, (1 - P0.y) / 2 * st.ph]; }

// ---- drawing it. The one renderer paints the strip first, a small canvas takes a copy, and then the town is painted over it.
let stMain = null, stMips = [], stSize = '';
function sizeStreet() {
  const w = Math.max(80, stEl.box.clientWidth), h = Math.max(50, stEl.cv.clientHeight), d = Math.min(quality, canvas.width / w, canvas.height / h), key = [w, h, d].join(); st.w = w; st.ph = h; if (key === stSize) return; stSize = key; const pw = Math.max(2, Math.floor(w * d)), ph = Math.max(2, Math.floor(h * d)); stEl.cv.width = pw; stEl.cv.height = ph;
  if (stMain) { stMain.depthTexture.dispose(); stMain.dispose(); } stMips.forEach(m => m.dispose()); stMain = rt(pw, ph, { depthBuffer: true, samples: 4 }); stMain.depthTexture = new THREE.DepthTexture(pw, ph, THREE.UnsignedIntType); stMips = [4, 8, 16, 32].map(k => rt(Math.max(2, pw / k | 0), Math.max(2, ph / k | 0)));
  st.S = 2.62 * Math.sqrt(h / 140); stCam.aspect = w / h; stCam.fov = 2 * Math.atan(st.S / 2 / ST_FAR) * 180 / Math.PI; stCam.updateProjectionMatrix();
}
function drawStreet() {
  if (!stShown() || !stMesh || st.env !== env) return; const t = U.uTime.value, ms = performance.now(); if (ms - st.drawn < (slow > 0.03 ? 66 : 30)) return; st.drawn = ms; sizeStreet();
  const cy = st.S / 2 - 0.2, p = post, keepU = [U.uVol, U.uHalf, U.uPlain, U.uAir, U.uGlow, U.uTall].map(u => u && [u, u.value]), pk = ['tC', 'tD', 'b0', 'b1', 'b2', 'b3', 'uTilt', 'uDof', 'uFade', 'uZoom', 'uFocal'], keepP = pk.map(k => p[k].value), px = p.px.value.clone(), nf = p.nf.value.clone(), plain = U.uPlain.value, sh = renderer.shadowMap.needsUpdate;
  stCam.position.set(st.x, cy + Math.sin(ST_TILT) * ST_FAR, 0.3 + Math.cos(ST_TILT) * ST_FAR); stCam.lookAt(st.x, cy, 0.3); stCam.updateMatrixWorld(); stSun.color.copy(sun.color); stSun.intensity = sun.intensity; stHemi.color.copy(hemi.color); stHemi.groundColor.copy(hemi.groundColor); stHemi.intensity = hemi.intensity * 1.1; stScene.environment = scene.environment; stScene.environmentIntensity = scene.environmentIntensity;
  stBack.material.uniforms.uView.value.set(stCam.aspect, st.S, st.x, st.S / stMain.height); stBack.material.uniforms.uPlain.value = plain; U.uVol.value = stVol; U.uHalf.value = ST_HALF; U.uPlain.value = Math.max(1, plain); U.uAir.value *= 0.12; U.uGlow.value = 1; U.uTall.value = stMain.height;
  Object.assign(p.tC, { value: stMain.texture }); p.tD.value = stMain.depthTexture; stMips.forEach((m, i) => { p['b' + i].value = m.texture; }); p.uTilt.value = 0; p.uDof.value = 0; p.uFade.value = fade.v; p.uZoom.value = 4; p.uFocal.value = 0.5 / Math.tan(stCam.fov * Math.PI / 360); p.px.value.set(1 / stMain.width, 1 / stMain.height).multiplyScalar(Math.max(1, quality / 1.25)); p.nf.value.set(stCam.near, stCam.far);
  renderer.shadowMap.needsUpdate = t < st.shadow || st.hour !== hour; st.hour = hour; const ratio = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setViewport(0, 0, stMain.width, stMain.height); layPaint(null, stMain, stMips, stScene, stCam); stEl.ctx.drawImage(canvas, 0, canvas.height - stMain.height, stMain.width, stMain.height, 0, 0, stMain.width, stMain.height);
  renderer.setPixelRatio(ratio); renderer.setViewport(0, 0, W, HH); keepU.forEach(q => q && (q[0].value = q[1])); pk.forEach((k, i) => { p[k].value = keepP[i]; }); p.px.value.copy(px); p.nf.value.copy(nf); renderer.shadowMap.needsUpdate = sh || t < shadowUntil;
}

// ---- the strip on the page, and the small window it can move to
const stEl = {};
const canFloat = () => 'documentPictureInPicture' in window && window === window.top;
function drawStreetBar() { document.body.classList.toggle('strip', st.on && !st.pip); document.documentElement.style.setProperty('--strip', st.on && !st.pip ? st.h + 'px' : '0px'); stEl.box.hidden = !st.on; stEl.pop.hidden = !canFloat() || !!st.pip; for (const id of ['streetbtn', 'sw-street']) { $(id).setAttribute('aria-pressed', st.on); $(id).textContent = `${id === 'streetbtn' ? 'Street along the bottom' : 'Street along the bottom: '}${id === 'streetbtn' ? '' : st.on ? 'on' : 'off'}`; } drawPanel(); }
function keepStreet() { keep('street', { on: st.on, h: st.h }); }
function setStreet(on) { if (on === st.on) return; st.on = on; if (!on && st.pip) st.pip.close(); if (on) { st.due = 0; st.early = true; st.drawn = 0; stSize = ''; } keepStreet(); drawStreetBar(); frameTown(); }
/** Shifts the picture of the town up, so that its middle is the middle of what you can see. */
let liftV = -1;
function frameTown() {
  const k = document.body.classList, s = st.on && !st.pip && stShown() ? st.h : 0, bare = photo.on || watch.on || walk.on || k.contains('quiet'), up = bare ? 0 : Math.min(84, HH * 0.11); if (liftV < 0 || photo.on || Math.abs(up - liftV) < 0.5) liftV = up; else liftV += (up - liftV) * 0.2;
  const y = Math.round(photo.on ? 0 : s / 2 + liftV), v = camera.view, on = !!v && v.enabled; if (on ? y && v.offsetY === y && v.fullWidth === W && v.fullHeight === HH : !y) return; if (y) camera.setViewOffset(W, HH, 0, y, W, HH); else camera.clearViewOffset();
}
async function floatStreet() {
  if (!canFloat() || st.pip) return; let w; try { w = await documentPictureInPicture.requestWindow({ width: Math.min(900, Math.round(innerWidth * 0.6)), height: 210 }); } catch (e) { return toast('It would not open', 'This browser said no to a floating window.'); }
  st.pip = w; document.querySelectorAll('style').forEach(s => w.document.head.append(s.cloneNode(true))); w.document.documentElement.lang = 'en'; w.document.title = 'Unreal Estate'; w.document.body.className = 'floating'; w.document.body.append(stEl.box); stSize = ''; drawStreetBar(); frameTown(); toast('Out in a window of its own', 'It stays on top while you work in other programs.');
  // a hidden page is not given any frames, so the small window lends it some
  let was = performance.now(); const beat = () => { if (st.pip !== w) return; w.requestAnimationFrame(beat); const n = performance.now(), dt = clamp((n - was) / 1000, 0, 0.05); if (document.hidden) { if (n - was < 28) return; step(dt); drawStreet(); last = n; } was = n; }; beat();
  w.addEventListener('pagehide', () => { st.pip = null; document.body.append(stEl.box); stSize = ''; drawStreetBar(); frameTown(); });
}
function stWho(e) { const r = stEl.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, bd = 1; const see = (f, h, R) => { const a = stScreen(f.x, h, f.z), k = st.ph / st.S, d = Math.max(Math.abs(a[0] - x) / Math.max(13, 0.2 * k), Math.abs(a[1] - y) / Math.max(16, R * k)); if (d < bd) { bd = d; best = f; } }; for (const f of st.folk) if (f.in < 0.5) see(f, 0.3, 0.36); if (st.pet) see(st.pet, 0.16, 0.24); return best; }
/** Which of the town's cells the house under the pointer is a picture of. */
function stHouse(e) { const r = stEl.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; for (let i = 0; i < ST_COLS; i++) { const c = st.cols[i]; if (c < 0 || !blocks[c] || !housed(c)) continue; const a = stScreen(stX(i) - ST_W / 2, 0, -0.3), b = stScreen(stX(i) + ST_W / 2, Math.min(2, tallOf(c)) * H + 0.35, -0.3); if (x > a[0] && x < b[0] && y < a[1] && y > b[1]) return c; } return -1; }
function stPoke(f) {
  f.hopAt = now(); let name, line; if (f === st.pet) { const K = PETS[f.kind]; f.hit = now(); f.n++; phrase(K.phrase, { vol: 0.09 }); name = K.name; line = K.lines[(f.n - 1 + Math.floor(f.ph)) % K.lines.length]; } else { const L = linesOf(f)[1]; f.said = (f.said ?? f.no) + 1; phrase([f.no % 5, (f.no >> 3) % 7, (f.no >> 5) % 6], { gap: 0.09, vol: 0.09 }); name = nameOf(f); line = (st.line ? '' : f.said % 2 && f.does ? f.does + ' ' : '') + L[f.said % L.length]; }
  const d = stEl.say.ownerDocument, b = d.createElement('b'), s = d.createElement('span'); b.textContent = name; s.textContent = line; stEl.say.replaceChildren(b, s); stEl.say.hidden = false; st.say = { f, until: now() + 5 };
}
function wireStreet() {
  Object.assign(stEl, { box: $('street'), cv: $('st-cv'), say: $('st-say'), none: $('st-none'), pop: $('st-pop'), grip: $('st-grip') }); stEl.ctx = stEl.cv.getContext('2d'); let from = null;
  $('streetbtn').onclick = () => { closeSheets(); setStreet(!st.on); }; $('sw-street').onclick = () => setStreet(!st.on); stEl.pop.onclick = floatStreet; $('st-off').onclick = () => { setStreet(false); toast('Street put away', 'Press N, or look in the menu, to have it back.'); };
  stEl.cv.onpointerdown = e => { stEl.cv.setPointerCapture(e.pointerId); from = { x: e.clientX, X: st.x, moved: false }; };
  stEl.cv.onpointermove = e => { if (from) { if (Math.abs(e.clientX - from.x) > 5) from.moved = true; if (from.moved) { st.drag = 1; st.idle = now(); st.v = 0; st.x = from.X - (e.clientX - from.x) / st.w * st.S * stCam.aspect; stEl.cv.style.cursor = 'grabbing'; } } else stEl.cv.style.cursor = stWho(e) || stHouse(e) >= 0 ? 'pointer' : 'grab'; };
  stEl.cv.onpointerup = stEl.cv.onpointercancel = e => { if (from && !from.moved && e.type === 'pointerup') { const f = stWho(e), c = f ? -1 : stHouse(e); if (f) stPoke(f); else if (c >= 0) showHouse(c); } from = null; st.drag = undefined; };
  stEl.cv.addEventListener('wheel', e => { e.preventDefault(); st.idle = now(); st.v = 0; st.x += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.01; }, { passive: false });
  let grab = null; stEl.grip.onpointerdown = e => { stEl.grip.setPointerCapture(e.pointerId); grab = [e.clientY, st.h]; }; stEl.grip.onpointermove = e => { if (grab) setStripH(grab[1] + grab[0] - e.clientY); }; stEl.grip.onpointerup = stEl.grip.onpointercancel = () => { if (grab) keepStreet(); grab = null; };
  stEl.grip.onkeydown = e => { const d = e.key === 'ArrowUp' ? 12 : e.key === 'ArrowDown' ? -12 : 0; if (d) { e.preventDefault(); e.stopPropagation(); setStripH(st.h + d); keepStreet(); } }; drawStreetBar();
}
function setStripH(h) { st.h = Math.round(clamp(h, 90, Math.min(320, innerHeight * 0.45))); stEl.grip.setAttribute('aria-valuenow', st.h); drawStreetBar(); frameTown(); }
