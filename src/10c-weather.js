// ---------------------------------------------------------------- weather
// Each world has its own, it comes and goes, and any of them can be called up
// anywhere. It falls (or does not), it gathers on what faces up, and people
// put their umbrellas up and go home.
const WEATHERS = [
  { name: 'Clear', text: 'Nothing falling, in any direction.' },
  { name: 'Ash fall', text: 'Settles on the roofs. Somebody will have to sweep that.', fog: 0.9, len: 0, hiss: [320, 0.5, 0.05] },
  { name: 'Acid rain', text: 'Puddles, reflections and a faint smell of lemons.', fog: 0.7, flash: 0.05, hiss: [2400, 0.4, 0.16] },
  { name: 'Spore bloom', text: 'Everything grows a little fur.', fog: 0.5, hiss: [700, 2, 0.03] },
  { name: 'Falling up', text: 'Small belongings leave without their owners.', fog: 0.1, hiss: [1100, 6, 0.025] },
  { name: 'Radiation storm', text: 'It is fine. It is mostly fine.', fog: 0.6, flash: 0.12, hiss: [160, 1.5, 0.14] },
  { name: 'Blood rain', text: 'It is warm, and it is somebody\u2019s.', fog: 0.8, flash: 0.05, hiss: [1500, 0.5, 0.17] },
  { name: 'Rain of fire', text: 'Slow flakes, no wind, nowhere to stand.', fog: 0.7, hiss: [240, 0.9, 0.12] }];
const OWN_WEATHER = [1, 2, 3, 4, 5], PIT_TURNS = [1, 6, 7], CALM = 95, STORM = 55;
const weather = { set: ['own', 'own', 'own', 'own', 'own'], kind: 0, amt: 0, coat: 0, flash: 0, next: 0, from: 0, hemi: 0 };
{ const w = kept('weather', null); if (Array.isArray(w) && w.length === 5) weather.set = w.map(v => v === 'own' || v >= 0 && v < WEATHERS.length ? v : 'own'); }
function setWeather(v) { weather.set[env] = v; keep('weather', weather.set); }
/** How high the town stands at each point, so nothing falls through a roof. */
const hgtData = new Uint8Array(VX * VX), hgtTex = new THREE.DataTexture(hgtData, VX, VX, THREE.RedFormat, THREE.UnsignedByteType); hgtTex.unpackAlignment = 1; U.uHgt.value = hgtTex;
function readHeights() { for (let i = 0; i < hgtData.length; i++) { const c = colCell[i]; hgtData[i] = c < 0 ? 0 : Math.min(255, (blocks[c].length ? blocks[c].length * H + 0.15 : land[c] * H) / 12.5 * 255); } hgtTex.needsUpdate = true; }
const FALL_N = 2600, fallMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uKind: { value: 0 }, uNear: { value: new THREE.Vector3() } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `attribute vec4 aR; uniform float uTime,uKind; uniform vec3 uNear; uniform vec2 uCoat; uniform sampler2D uHgt; ${PLOT_GLSL} varying vec4 vR; varying vec2 vQ; varying float vA;
  void main(){ vR=aR; vQ=position.xy*2.; float t=uTime,near=step(aR.w,.35); float B=mix(uHalf*2.+5.2,9.,near); vec2 o=(aR.xy-.5)*B; vec3 d=vec3(0.,-1.,0.); float s=1.,L=1.,y=0.,sp=fract(aR.w*7.3);
   if(uKind<1.5){ y=1.-fract(aR.z+t*(.022+.02*sp)); o+=vec2(sin(t*.5+aR.z*50.),cos(t*.4+aR.w*50.))*.8; float a=t*(.6+sp)+aR.z*40.; d=normalize(vec3(cos(a),sin(a),sin(a*.7))); s=.035+.05*sp; }
   else if(uKind<2.5){ y=1.-fract(aR.z+t*(1.1+.4*sp)); d=normalize(vec3(.16,-1.,.05)); s=.011; L=26.; }
   else if(uKind<3.5){ y=1.-fract(aR.z+t*(.012+.014*sp)); o+=vec2(sin(t*.3+aR.z*50.),cos(t*.23+aR.w*50.))*1.4; s=.05+.10*sp*sp; d=normalize(vec3(.3*sin(t+aR.z*9.),1.,0.)); }
   else if(uKind<4.5){ y=fract(aR.z+t*(.03+.035*sp)); float a=t*(.5+sp)*(sp>.5?1.:-1.)+aR.z*40.; d=vec3(sin(a),cos(a),0.); s=.07+.07*sp; }
   else if(uKind>6.5){ y=1.-fract(aR.z+t*(.05+.05*sp)); o+=vec2(sin(t*.9+aR.z*50.),cos(t*.7+aR.w*50.))*.5; float a=t*(1.+sp)+aR.z*40.; d=normalize(vec3(.35*sin(a),1.,.35*cos(a))); s=(.05+.075*sp)*mix(1.,.42,near); L=2.3; }
   else if(uKind>5.5){ y=1.-fract(aR.z+t*(.95+.4*sp)); d=normalize(vec3(.12,-1.,.04)); s=.015; L=17.; }
   else { y=fract(aR.z+t*.02+.1*sin(t+aR.w*20.)); o.x=mod(o.x+t*(3.5+5.*sp)+B*.5,B)-B*.5; d=normalize(vec3(1.,.12*sin(t*3.+aR.z*30.),.1)); s=.014+.012*sp; L=9.; }
   vec3 p=vec3(o.x,y*12.5-.1,o.y); if(near>.5){ p.xz+=uNear.xz; p.y=y*6.+max(0.,uNear.y-3.); } float R=14.+plotD(p.xz);
   float h=texture2D(uHgt,p.xz/uHalf*.5+.5).r*12.5; vA=smoothstep(17.5,15.,R)*step(h,p.y)*smoothstep(1.,.93,y)*smoothstep(.0,.03,y+(uKind<3.5?1.:0.)); vA*=step(aR.z*.98+aR.x*.02,uCoat.x*1.02);
   vec3 V=normalize(cameraPosition-p); vec3 e=normalize(cross(d,V)),u=uKind>1.5&&uKind<2.5||uKind>4.5?d:normalize(cross(V,e)); if(uKind>2.5&&uKind<4.5||uKind<1.5){ vec3 X=normalize(cross(vec3(0.,1.,0.),V)),Y=cross(V,X); e=X*d.y-Y*d.x; u=X*d.x+Y*d.y; if(uKind<1.5) e*=.35+.65*abs(d.z); }
   vec3 q=p+(e*position.x+u*position.y*L)*s*2.; if(vA<.01) q=vec3(0.,-90.,0.); vec4 v=modelViewMatrix*vec4(q,1.); vA*=smoothstep(.15,.9,-v.z); gl_Position=projectionMatrix*v; }`,
  fragmentShader: `uniform float uTime,uKind,uNight; varying vec4 vR; varying vec2 vQ; varying float vA; void main(){ vec2 p=vQ; float r=length(p),a=0.,id=fract(vR.w*13.7); vec3 c;
   if(uKind<1.5){ float an=atan(p.y,p.x); a=smoothstep(1.,.75,r*(1.+.28*sin(an*3.+id*20.)+.16*sin(an*7.))); c=mix(vec3(.34,.31,.33),vec3(.62,.58,.6),id); if(id>.86) c=vec3(2.6,.8,.15)*(.6+.4*sin(uTime*6.+id*300.)); a*=.9; }
   else if(uKind<2.5){ a=(1.-abs(p.x))*smoothstep(1.,.2,abs(p.y))*.5; c=mix(vec3(.75,.9,1.),vec3(.7,1.,.35),.55)*(.7+.5*uNight); }
   else if(uKind<3.5){ float an=atan(p.y,p.x); float hair=smoothstep(.75,1.,abs(cos(an*7.)))*smoothstep(1.,.5,r)*step(-.2,p.y+r*.6); float core=smoothstep(.26,.16,r); a=max(core,hair*.75)+smoothstep(1.,0.,r)*.12; c=mix(mix(vec3(.5,1.,.85),vec3(1.,.65,.95),step(.5,id)),vec3(1.4,1.2,.7),core)*(.75+.8*uNight); }
   else if(uKind<4.5){ vec2 q=p; vec3 k=id<.2?vec3(.85,.28,.22):id<.4?vec3(.15,.45,.52):id<.6?vec3(1.,.8,.3):id<.8?vec3(.95,.92,.88):vec3(.55,.3,.7); c=k;
     if(id<.4){ a=step(abs(q.x),.42)*step(abs(q.y),.85); c=mix(c,vec3(1.,.95,.85),step(.33,abs(q.x))+step(.76,abs(q.y))); c=mix(c,vec3(1.,.8,.3),step(length(q-vec2(.2,0.)),.08)); }
     else if(id<.6){ float ring=step(abs(length(q-vec2(0.,.5))-.28),.1); a=max(ring,max(step(abs(q.x),.08)*step(-.85,q.y)*step(q.y,.25),step(abs(q.x-.16),.14)*(step(abs(q.y+.7),.07)+step(abs(q.y+.45),.07)))); }
     else if(id<.8){ a=max(step(length(q-vec2(0.,.45)),.28),max(step(abs(q.x),.12+.2*smoothstep(.2,-.6,q.y))*step(-.6,q.y)*step(q.y,.4),step(abs(q.x),.45)*step(abs(q.y+.7),.14))); }
     else { float b=max(abs(q.x),abs(q.y)); a=step(b,.62)*step(.44,b); }
     c*=.65+.5*uNight; a*=.95; }
   else if(uKind>6.5){ float w=.55*(1.-p.y)*.5+.12; float x=p.x+.25*sin(p.y*4.+uTime*9.+id*60.)*(p.y*.5+.5); a=smoothstep(w,w*.3,abs(x))*smoothstep(-1.,-.6,p.y)*smoothstep(1.,.3,p.y); c=mix(vec3(3.2,1.5,.35),vec3(1.7,.28,.04),smoothstep(-.6,.6,p.y+abs(x)))*(.75+.25*sin(uTime*13.+id*90.)); a*=.92; }
   else if(uKind>5.5){ a=(1.-abs(p.x))*smoothstep(1.,.2,abs(p.y))*.75; c=vec3(.62,.02,.03)*(.55+.45*uNight+.4*id); }
   else { a=smoothstep(1.,.0,abs(p.x))*smoothstep(1.,.1,abs(p.y)); a*=a; c=mix(vec3(.5,1.,.12),vec3(1.,.25,.8),step(.75,id))*(1.4+1.6*uNight)*(.6+.4*sin(uTime*20.+id*90.)); }
   if(a*vA<.01) discard; gl_FragColor=vec4(c,a*vA); }` });
{ const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array(FALL_N * 4).map((_, i) => rand(i, 21)), 4)); g.instanceCount = FALL_N; fallMat.uniforms.uTime = U.uTime; weather.mesh = new THREE.Mesh(g, fallMat); weather.mesh.frustumCulled = false; weather.mesh.visible = false; weather.mesh.renderOrder = 4; scene.add(weather.mesh); }
// umbrellas, for whoever is caught in it
let brollies = null;
function openBrollies() {
  if (!brollies) brollies = instanced({ brolly(g) { const n = 12, R = 0.17, rows = l => [0, 0.4, 0.75, 1].map(t => Array.from({ length: n }, (_, k) => { const a = k / n * TAU, s = 1 + 0.06 * Math.cos(k * Math.PI); return [Math.cos(a) * (R * t * s + 0.001), 0.1 - 0.09 * t * t + l, Math.sin(a) * (R * t * s + 0.001)]; })); g.paint('#2c3350'); g.patch(rows(0.004), [0, -1, 0], { wrap: true }); g.paint('#c23a4e'); g.patch(rows(0), [0, 2, 0], { wrap: true }); g.paint('#e8dcc8'); g.tube([[0, 0.12, 0], [0, -0.16, 0]], 0.006, 5); } }, 'brolly', MAXF);
  let n = 0; const k = weather.kind, up = [1, 2, 5, 6, 7].includes(k) && weather.amt > 0.25 && !(crowdNow() === 3 && OWN[env].line); if (up) for (const f of folk) { if (!f.at || f.gone || f.ph % 1 < 0.35 || n >= MAXF || f.stay && f.stay.inside) continue; vP.set(f.at[0] + 0.03, f.at[1] + 0.42 * f.s * Math.min(1, f.age * 2) - 0.03, f.at[2]); eR.set(0.12 * Math.sin(f.ph), f.yaw, 0.14); vS.setScalar(1.15 * smooth(0.25, 0.5, weather.amt)); mtx.compose(vP, qR.setFromEuler(eR), vS); brollies.setMatrixAt(n++, mtx); } brollies.count = n; brollies.visible = n > 0; brollies.instanceMatrix.needsUpdate = true;
}
/** Fog adds up from the weather and from the photographer. */
function setAir() { const f = photo.on ? photo.fog / 100 : 1, w = weather.kind ? WEATHERS[weather.kind].fog * weather.amt : 0; U.uMist.value = Math.max(0.35, f * (1 + 0.35 * w)); U.uAir.value = (Math.max(0, f - 1) * 0.024 + w * 0.011) / (photo.on ? reach(photo.mm) : 1) * (walk.on ? 1.4 : 1) * clamp(24 / Math.max(24, cam.dist)); }
function stepWeather(dt, t) {
  const set = show.fx ? weather.set[env] : 0; let kind = set, on = set !== 0; if (set === 'own') { kind = env ? OWN_WEATHER[env] : PIT_TURNS[Math.floor(Math.max(0, t - weather.from) / (CALM + STORM)) % 3]; const k = (t - weather.from) % (CALM + STORM); on = k > CALM; }
  if (weather.kind !== kind && weather.amt > 0.01 && kind) on = false; else if (kind && on) weather.kind = kind;
  weather.amt = clamp(weather.amt + (on ? dt / 7 : -dt / 6)); weather.coat = clamp(weather.coat + (on && weather.amt > 0.5 ? dt / 16 : -dt / 22)); if (!weather.amt && !weather.coat && !on) weather.kind = 0; if (!on && weather.kind !== kind && !weather.amt) weather.coat = Math.min(weather.coat, 0.02);
  const W_ = WEATHERS[weather.kind], a = weather.amt; U.uCoat.value.set(a, weather.coat); U.uKind.value = weather.kind; fallMat.uniforms.uKind.value = weather.kind; fallMat.uniforms.uNear.value.set(walk.on ? walk.x : cam.x, walk.on ? walk.y : cam.y, walk.on ? walk.z : cam.z); weather.mesh.visible = a > 0.01; setAir();
  weather.flash = Math.max(0, weather.flash - dt * 3.2); if (W_.flash && a > 0.7 && Math.random() < dt * W_.flash) { weather.flash = 1; thunder(); } const F = weather.flash > 0 ? weather.flash * (0.6 + 0.4 * Math.sin(t * 70)) : 0; U.uFlash.value = F; if (F || weather.lit) { hemi.intensity = weather.hemi * (1 + F * 2.2); weather.lit = F > 0; }
  openBrollies(); hiss(W_.hiss, a);
}
/** Weather belongs to the world it is in: entering another starts from calm. */
function clearSky() { weather.kind = 0; weather.amt = weather.coat = weather.flash = 0; weather.from = U.uTime.value - CALM * 0.45; }
let rainy = null;
function hiss(spec, a) {
  if (!AC || muted) return; if (!rainy) { if (!spec || a < 0.02) return; const b = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(bus); s.start(); rainy = { f, g }; }
  const t = AC.currentTime; if (spec) { rainy.f.frequency.setTargetAtTime(spec[0] * (1 + 0.3 * Math.sin(t * 0.4)), t, 0.3); rainy.f.Q.setTargetAtTime(spec[1], t, 0.3); } rainy.g.gain.setTargetAtTime(spec ? spec[2] * a : 0, t, 0.4);
}
function thunder() { if (!AC || muted || !rainy) return; const t = AC.currentTime + 0.3 + Math.random(), o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 130; o.frequency.setValueAtTime(58, t); o.frequency.linearRampToValueAtTime(24, t + 1.8); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + 2.2); o.connect(f); f.connect(g); g.connect(bus); o.start(t); o.stop(t + 2.3); }
function drawSky() { const v = weather.set[env]; $('skylist').innerHTML = [['own', 'It comes and goes', `${env ? WEATHERS[OWN_WEATHER[env]].name : 'Ash, blood or fire'}, now and then, the way it is here.`], ...WEATHERS.map((w, i) => [i, w.name, w.text])].map(([k, n, d]) => `<button role="radio" data-sky="${k}" aria-checked="${show.fx && k === v}"><b>${n}</b><span>${d}</span></button>`).join(''); }
