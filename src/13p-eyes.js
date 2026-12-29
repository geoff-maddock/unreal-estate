// ---------------------------------------------------------------- through a resident's eyes
// A small window that shows the town as one of its residents sees it, while you
// go on building. It follows whoever you choose as they go about their day. Next
// and back go round everybody who is out. Drag the picture to look around.
const EYE_SIZES = [0.8, 1, 1.45], EYE_FOV = 66;
const eyes = { on: false, size: 1, behind: false, at: null, ...kept('eyes', {}), who: null, k: 0, dark: 1, yaw: 0, pitch: 0, look: [0, 0], lookAt: -99, drawn: 0, back: 0, x: 0, y: 0, z: 0, note: '', w: 0, h: 0 }; eyes.size = clamp(eyes.size | 0, 0, 2);
const eyeCam = new THREE.PerspectiveCamera(EYE_FOV, 1.6, 0.035, 320), eyeEl = {}; let eyeMain = null, eyeMips = [], eyeKey = '', eyeMark = null;
const eyesShown = () => eyes.on && !/photo|watching|walking|quiet|lapse/.test(document.body.className);
const keepEyes = () => keep('eyes', { on: eyes.on, size: eyes.size, behind: eyes.behind, at: eyes.at });
const outNow = () => folk.filter(f => f.at && !f.gone && f.age > 0.4);
/** Goes to somebody. The picture blinks, so that the jump across town is not a lurch. */
function beResident(f) { if (!f || f === eyes.who) return; eyes.who = f; eyes.look = [0, 0]; eyes.lookAt = -99; eyes.dark = 1; eyes.fresh = true; eyes.note = ''; }
/** The next one out, or the one before, in the order they moved in. */
function nextResident(d) {
  const n = folk.length; if (!n) return; const i = folk.indexOf(eyes.who); for (let k = 1; k <= n; k++) { const f = folk[((i < 0 ? 0 : i) + d * k + n * k) % n]; if (f.at && !f.gone && f.age > 0.4) { beResident(f); note(5 + (d > 0 ? 2 : 0), { vol: 0.06, len: 0.25 }); return; } }
}
const nearestOut = (x, z) => outNow().reduce((b, f) => { const d = Math.hypot(f.at[0] - x, f.at[2] - z) + (floor[cellAt(f.at[0], f.at[2])] === STREET ? 0 : 2) + (!f.task || f.task.do === 'home' || f.task.do === 'visit' ? 5 : 0); return !b || d < b[0] ? [d, f] : b; }, null);
/** What they would say they are doing. */
function busyWith(f) { if (f.gone) return f.task && f.task.do === 'home' ? 'At home. Back out in a moment.' : 'Indoors. Back out in a moment.'; if (crowdNow() === 3) return OWN[env].name + '.'; return f.task && DOING[f.task.do] ? DOING[f.task.do](f) : 'Out and about.'; }
function stepEyes(dt, t) {
  if (eyeMark) eyeMark.visible = false; if (!eyesShown()) return; let f = eyes.who;
  if (!f || !folk.includes(f)) { const b = nearestOut(f && f.at ? f.at[0] : cam.x, f && f.at ? f.at[2] : cam.z); eyes.who = null; if (b) beResident(b[1]); f = eyes.who; }
  const say_ = f ? '' : !crowdNow() ? 'Nobody is out. Residents are switched off.' : !homes.length ? 'Nobody lives here yet. Put a few houses beside a street.' : 'Waiting for somebody to come out.', text = f ? busyWith(f) : '', key = f ? nameOf(f) + '|' + text + '|' + folk.indexOf(f) + '|' + folk.length : say_;
  if (key !== eyes.note) { eyes.note = key; eyeEl.none.hidden = !!f; eyeEl.msg.textContent = say_; eyeEl.go.hidden = !!crowdNow(); eyeEl.name.textContent = f ? nameOf(f) : 'Nobody'; eyeEl.doing.textContent = f ? text : ''; eyeEl.count.textContent = f ? `${folk.indexOf(f) + 1} of ${folk.length}` : ''; eyeEl.prev.disabled = eyeEl.next.disabled = folk.length < 2; }
  if (!f) { eyes.dark = 1; return; } if (!f.at) return;
  const inside = f.gone; if (inside !== eyes.inside) { eyes.inside = inside; eyeEl.box.classList.toggle('indoors', inside); } eyes.dark = clamp(eyes.dark + (inside ? dt * 2.2 : -dt * 3)); if (inside) return;
  // where they are looking: where they are going, a little about when they stop, and wherever you have dragged it
  const still = f.walks ? 0 : 1, sm = eyes.fresh ? 1 : 1 - Math.exp(-dt * 5); eyes.still = eyes.fresh ? still : mix(eyes.still, still, 1 - Math.exp(-dt * 1.6)); if (t - eyes.lookAt > 4 && !eyes.drag) { eyes.look[0] *= Math.exp(-dt * 2); eyes.look[1] *= Math.exp(-dt * 2); }
  const wy = Math.sin(t * 0.43 + f.ph) * 0.55 * eyes.still + Math.sin(t * 0.31 + f.ph * 2) * 0.12, wp = 0.1 + 0.16 * eyes.still * (0.5 + 0.5 * Math.sin(t * 0.27 + f.ph)); eyes.yaw += Math.atan2(Math.sin(f.yaw - eyes.yaw), Math.cos(f.yaw - eyes.yaw)) * sm;
  const yaw = eyes.yaw + wy + eyes.look[0], pitch = clamp((eyes.behind ? -0.12 : wp) + eyes.look[1], -1.2, 1.25), up = Math.min(f.at[1] + 0.29 * f.s, ceilingAt(f.at[0], f.at[2]) - 0.1), ps = eyes.fresh ? 1 : 1 - Math.exp(-dt * 14); eyes.x = mix(eyes.x, f.at[0], ps); eyes.z = mix(eyes.z, f.at[2], ps); eyes.y = mix(eyes.y, up, eyes.fresh ? 1 : 1 - Math.exp(-dt * 9));
  const cp = Math.cos(pitch), dx = Math.sin(yaw) * cp, dy = Math.sin(pitch), dz = Math.cos(yaw) * cp, bob = f.walks ? Math.abs(Math.sin(t * 8 * f.sp + f.ph)) * 0.012 : 0; let free = 0; if (eyes.behind) while (free < 0.85 && !inWall(eyes.x - dx * (free + 0.05), eyes.y + 0.1 - dy * (free + 0.05), eyes.z - dz * (free + 0.05))) free += 0.05; eyes.back = eyes.fresh || free < eyes.back ? free : mix(eyes.back, free, 1 - Math.exp(-dt * 4)); eyes.fresh = false;
  const b = eyes.back; eyeCam.position.set(eyes.x - dx * b, eyes.y + bob + (eyes.behind ? 0.1 : 0) - dy * b, eyes.z - dz * b); eyeCam.lookAt(eyeCam.position.x + dx, eyeCam.position.y + dy, eyeCam.position.z + dz); eyeCam.updateMatrixWorld();
  if (!eyeMark) { const g = new Geo(); g.edge = false; g.paint('#ffffff', M_.NEON, 0.3); g.cone(0, 0.16, 0, 0.075, -0.16, 4); eyeMark = new THREE.Mesh(toGeometry([g.done()]), townMat); eyeMark.frustumCulled = false; scene.add(eyeMark); }
  eyeMark.visible = true; eyeMark.position.set(f.at[0], f.at[1] + 0.42 * f.s + 0.04 * Math.sin(t * 3), f.at[2]); eyeMark.rotation.y = t * 1.4; eyeMark.scale.setScalar(clamp(cam.dist / 20, 0.8, 2.2));
}
function drawEyes(force) {
  const f = eyes.who; if (!eyesShown() || !f || !f.at || fade.v > 0.98) return; const ms = performance.now(); if (!force && ms - eyes.drawn < (slow > 0.03 ? 90 : 33)) return; eyes.drawn = ms;
  const cv = eyeEl.cv, w = Math.max(80, cv.clientWidth), h = Math.max(50, cv.clientHeight), d = Math.min(quality, canvas.width / w, canvas.height / h), pw = Math.max(2, Math.floor(w * d)), ph = Math.max(2, Math.floor(h * d)), key = pw + 'x' + ph; if (key !== eyeKey) { eyeKey = key; cv.width = pw; cv.height = ph; [eyeMain, eyeMips] = asideTargets(eyeMain, eyeMips, pw, ph); eyeCam.aspect = w / h; eyeCam.updateProjectionMatrix(); }
  // nobody sees the marks that are only for you, or the inside of their own head
  const hide = [hint, ghost, findLines, eyeMark].filter(o => o && o.visible), M = folkMeshes[f.who].m, own = eyes.back < 0.33 && f.slot < M.count && !f.gone, px = dustMat.uniforms.uPx.value, p0 = sky.position.clone(); hide.forEach(o => { o.visible = false; }); if (own) { M.getMatrixAt(f.slot, mtx); M.setMatrixAt(f.slot, mBase.makeScale(0, 0, 0)); M.instanceMatrix.needsUpdate = true; }
  sky.position.copy(eyeCam.position); dustMat.uniforms.uPx.value = ph / Math.tan(EYE_FOV * Math.PI / 360); paintAside(eyeEl.ctx, eyeMain, eyeMips, scene, eyeCam, 1, Math.max(eyes.dark * 0.92, fade.v));
  dustMat.uniforms.uPx.value = px; sky.position.copy(p0); hide.forEach(o => { o.visible = true; }); if (own) { M.setMatrixAt(f.slot, mtx); M.instanceMatrix.needsUpdate = true; }
}
// ---- the window
function setEyes(on) { eyes.on = on; eyes.drawn = 0; eyes.note = ''; if (on) { eyes.fresh = true; eyes.dark = 1; } else if (eyeMark) eyeMark.visible = false; keepEyes(); drawEyeBar(); }
function drawEyeBar() {
  const E = eyeEl.box; E.hidden = !eyes.on; for (const id of ['eyesbtn', 'who-eyes']) $(id).setAttribute('aria-pressed', eyes.on); eyeEl.view.setAttribute('aria-pressed', eyes.behind); eyeEl.view.title = eyes.behind ? 'Back inside their head' : 'From over their shoulder'; eyeEl.view.setAttribute('aria-label', eyeEl.view.title); E.style.setProperty('--k', EYE_SIZES[eyes.size]); placeEyes();
}
/** Keeps the window on the page, where it was dragged to or in its own corner. */
function placeEyes() { const E = eyeEl.box, S = document.documentElement.style; if (!E) return; S.removeProperty('--eyetop'); if (E.hidden) return; const a = eyes.at; if (!a && innerWidth > 820) S.setProperty('--eyetop', innerHeight - E.offsetHeight - 108 - (st.on && !st.pip ? st.h : 0) + 'px'); E.classList.toggle('moved', !!a); if (a) { E.style.left = clamp(a[0], 0, 1) * Math.max(0, innerWidth - E.offsetWidth - 12) + 6 + 'px'; E.style.top = clamp(a[1], 0, 1) * Math.max(0, innerHeight - E.offsetHeight - 12) + 6 + 'px'; } else E.style.left = E.style.top = ''; }
/** Turns the town to where they are. */
function findResident() { const f = eyes.who; if (!f || !f.at) return; cam.drift = 0; refreshButtons(); cam.tx = f.at[0]; cam.tz = f.at[2]; cam.tdist = Math.min(cam.tdist, 17); }
function wireEyes() {
  Object.assign(eyeEl, { box: $('eyes'), cv: $('ey-cv'), none: $('ey-none'), msg: $('ey-msg'), go: $('ey-go'), name: $('ey-name'), doing: $('ey-doing'), count: $('ey-count'), prev: $('ey-prev'), next: $('ey-next'), view: $('ey-view'), bar: $('ey-bar') }); eyeEl.ctx = eyeEl.cv.getContext('2d');
  $('eyesbtn').onclick = () => { closeSheets(); setEyes(!eyes.on); }; $('who-eyes').onclick = () => setEyes(!eyes.on); $('ey-off').onclick = () => setEyes(false); eyeEl.prev.onclick = () => { wake(); nextResident(-1); }; eyeEl.next.onclick = () => { wake(); nextResident(1); }; $('ey-find').onclick = findResident; $('ey-go').onclick = () => openSheet('who');
  eyeEl.view.onclick = () => { eyes.behind = !eyes.behind; keepEyes(); drawEyeBar(); }; $('ey-size').onclick = () => { eyes.size = (eyes.size + 1) % 3; keepEyes(); drawEyeBar(); };
  let look = null, grab = null; const cv = eyeEl.cv, bar = eyeEl.bar;
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); look = [e.clientX, e.clientY, ...eyes.look]; eyes.drag = true; }; cv.onpointermove = e => { if (!look) return; const k = 2.4 / cv.clientWidth; eyes.look = [look[2] + (e.clientX - look[0]) * k, clamp(look[3] + (e.clientY - look[1]) * k, -1.2, 1.2)]; eyes.lookAt = now(); }; cv.onpointerup = cv.onpointercancel = () => { look = null; eyes.drag = false; };
  bar.onpointerdown = e => { if (e.target.closest('button')) return; const r = eyeEl.box.getBoundingClientRect(); bar.setPointerCapture(e.pointerId); grab = [e.clientX - r.left, e.clientY - r.top]; };
  bar.onpointermove = e => { if (!grab) return; const E = eyeEl.box, X = innerWidth - E.offsetWidth - 12, Y = innerHeight - E.offsetHeight - 12; eyes.at = [clamp((e.clientX - grab[0] - 6) / Math.max(1, X)), clamp((e.clientY - grab[1] - 6) / Math.max(1, Y))]; placeEyes(); }; bar.onpointerup = bar.onpointercancel = () => { if (grab) keepEyes(); grab = null; }; bar.ondblclick = e => { if (e.target.closest('button')) return; eyes.at = null; keepEyes(); placeEyes(); };
  addEventListener('resize', placeEyes); drawEyeBar();
}
