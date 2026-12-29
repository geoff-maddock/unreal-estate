// ---------------------------------------------------------------- photo mode
// The panel makes room for a viewfinder: move the light, thicken the air, change
// the lens, focus on something, and send home a postcard.
const SHAPES = [['Full view', 0], ['Square', 1], ['Tall 4:5', 0.8], ['Wide 16:9', 16 / 9], ['Classic 3:2', 1.5]], BORDERS = ['No border', 'White edge', 'Postcard'];
const SUN_AZ = Math.atan2(-0.77, -0.6), SUN_EL = Math.asin(0.15 / Math.hypot(0.6, 0.15, 0.77));
const plainPhoto = () => ({ az: 0, el: 9, fog: 100, mm: 39, blur: 0, moved: false });
const photo = { on: false, shape: 4, border: 2, text: '', at: null, base: 0, was: null, ...plainPhoto() };
/** Points the light and the thing in the sky that it comes from. */
function aimSun(az, el) { U.uSunD.value.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)); }
function photoLight() {
  const az = SUN_AZ + photo.az * Math.PI / 180, el = photo.el * Math.PI / 180; aimSun(az, el); if (photo.on && photo.moved) { const e = Math.max(el, 0.1); sun.position.set(Math.cos(az) * Math.cos(e) * 38, Math.sin(e) * 38, Math.sin(az) * Math.cos(e) * 38); renderer.shadowMap.needsUpdate = true; } envAt = 0;
}
const fovOf = mm => 2 * Math.atan(11.92 / mm) * 180 / Math.PI, reach = mm => Math.tan(17 * Math.PI / 180) / Math.tan(fovOf(mm) * Math.PI / 360);
const photoAir = () => setAir();
/** Changes the lens and steps back by as much, so the town keeps its size in the picture. */
function setMm(mm) { const k = reach(mm) / reach(photo.mm); photo.mm = mm; cam.dist *= k; cam.tdist *= k; setLens(fovOf(mm), 0.15); photoAir(); }
/** The picture inside the screen: the card, and the hole the view shows through. */
function frameBox() {
  const bar = $('photobar').offsetHeight + 24, pad = W < 820 ? 10 : 22, aw = W - pad * 2, ah = HH - bar - pad * 2, r = SHAPES[photo.shape][1] || aw / ah, m = photo.border ? 0.035 : 0, foot_ = photo.border === 2 ? 0.13 : m;
  // the card's own margins are a share of the hole's shorter side
  const u = r > 1 ? 1 : r, kw = r + 2 * m * u, kh = 1 + (m + foot_) * u, h = Math.min(aw / kw, ah / kh), w = h * r, cw = h * kw, ch = h * kh, x = (W - cw) / 2, y = pad + (ah - ch) / 2; return { x, y, cw, ch, hx: x + m * u * h, hy: y + m * u * h, w, h, u: u * h, mid: y + m * u * h + h / 2 };
}
/** Draws the card around the hole. The same drawing is the preview and the print. */
function drawCard(x, b) {
  if (!photo.border) return; const w = WORLDS[env], c = w.kit.colours; x.save(); x.beginPath(); x.rect(b.x, b.y, b.cw, b.ch); x.rect(b.hx, b.hy, b.w, b.h); x.fillStyle = photo.border === 2 ? '#f6ead2' : '#fbf8f2'; x.fill('evenodd');
  if (photo.border === 2) {
    const u = b.u, fy = b.hy + b.h, fh = b.y + b.ch - fy, face = '"Grenze Gotisch","Alegreya Sans",serif', T = photo.text || 'Greetings from ' + w.name; x.fillStyle = '#2b1a24'; let s = fh * 0.56; x.font = `700 ${s}px ${face}`; const room = b.w - u * 0.27, tw = x.measureText(T).width; if (tw > room) { s *= room / tw; x.font = `700 ${s}px ${face}`; } x.textBaseline = 'middle'; x.fillText(T, b.hx, fy + fh * 0.42); if (!photo.text) { x.font = `500 ${Math.min(fh * 0.2, s * 0.42)}px "Alegreya Sans","Segoe UI",sans-serif`; x.fillStyle = '#6d5560'; x.fillText(w.line, b.hx + 2, fy + fh * 0.8); }
    // a stamp in the world's own colours, already cancelled
    const sw = u * 0.13, sh = u * 0.16, sx = b.hx + b.w - sw * 0.98, sy = fy + fh * 0.86 - sh, n = 7, d = sw / n; x.save(); x.translate(sx + sw / 2, sy + sh / 2); x.rotate(0.05); x.translate(-sw / 2, -sh / 2); x.shadowColor = '#0006'; x.shadowBlur = u * 0.012; x.fillStyle = '#fffaf0'; x.fillRect(0, 0, sw, sh); x.shadowColor = 'transparent'; x.fillStyle = '#f6ead2'; for (let i = 0; i <= n; i++) for (const q of [0, sh]) { x.beginPath(); x.arc(i * d, q, d * 0.27, 0, TAU); x.fill(); } for (let i = 1; i * d < sh; i++) for (const q of [0, sw]) { x.beginPath(); x.arc(q, i * d, d * 0.27, 0, TAU); x.fill(); }
    x.beginPath(); x.rect(d * 0.7, d * 0.7, sw - d * 1.4, sh - d * 1.4); x.clip(); x.fillStyle = c[0].wall; x.fill(); x.fillStyle = c[2].glow; x.beginPath(); x.arc(sw * 0.5, sh * 0.36, sw * 0.2, 0, TAU); x.fill(); [[0.28, 0.34, 1], [0.55, 0.52, 3], [0.8, 0.28, 5]].forEach(([p, h, k]) => { x.fillStyle = c[k].wall; x.fillRect(sw * (p - 0.13), sh * (1 - h), sw * 0.26, sh); x.fillStyle = c[k].roof; x.beginPath(); x.moveTo(sw * (p - 0.17), sh * (1 - h)); x.lineTo(sw * p, sh * (1 - h - 0.2)); x.lineTo(sw * (p + 0.17), sh * (1 - h)); x.fill(); x.fillStyle = c[k].glow; x.fillRect(sw * (p - 0.04), sh * (1.08 - h), sw * 0.08, sh * 0.1); }); x.restore();
    x.strokeStyle = '#2b1a2499'; x.lineWidth = Math.max(1, u * 0.0028); const px = sx - sw * 0.02, py = sy + sh * 0.45; for (const r of [0.07, 0.05]) { x.beginPath(); x.arc(px, py, u * r, 0, TAU); x.stroke(); } for (let i = -1; i <= 1; i++) { x.beginPath(); for (let k = 0; k <= 12; k++) { const X = px + u * (0.07 + k * 0.011), Y = py + u * (i * 0.022 + 0.005 * Math.sin(k * 1.2)); k ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); }
  }
  x.restore();
}
function drawFrame() {
  if (!photo.on) return; const F = $('frame'), d = Math.min(2, devicePixelRatio || 1); F.width = W * d; F.height = HH * d; const x = F.getContext('2d'), b = frameBox(); x.scale(d, d); x.fillStyle = '#0b070ce0'; x.beginPath(); x.rect(0, 0, W, HH); x.rect(b.hx, b.hy, b.w, b.h); x.fill('evenodd'); drawCard(x, b);
  if (!photo.border) { x.strokeStyle = '#fff8'; x.strokeRect(b.hx + 0.5, b.hy + 0.5, b.w - 1, b.h - 1); } camera.setViewOffset(W, HH, HH ? W / 2 - (b.hx + b.w / 2) : 0, HH / 2 - b.mid, W, HH);
}
const inFrame = (x, y) => { const b = frameBox(); return x > b.hx && x < b.hx + b.w && y > b.hy && y < b.hy + b.h; };
function drawPhotoBar() {
  $('p-back').value = show.back; $('p-az').value = photo.az; $('p-el').value = photo.el; $('p-hour').value = hour * 100; $('p-fog').value = photo.fog; $('p-mm').value = Math.log(photo.mm / 18) / Math.log(135 / 18) * 100; $('p-blur').value = photo.blur; $('p-shape').value = photo.shape; $('p-border').value = photo.border; $('p-text').hidden = photo.border !== 2; $('p-text').placeholder = 'Greetings from ' + WORLDS[env].name; $('p-text').value = photo.text; $('p-mmv').textContent = Math.round(photo.mm) + ' mm';
}
function startPhoto() {
  if (photo.on) return; stopWatch(); const street = walk.on ? { x: walk.x, z: walk.z, yaw: walk.yaw, y: walk.y + 0.5 } : null; if (street) { stopWalk(); walk.k = 0; if (walk.body) walk.body.visible = false; Object.assign(cam, { x: street.x, tx: street.x, z: street.z, tz: street.z, y: street.y, ty: street.y, dist: 2.4, tdist: 2.4, pitch: 0.1, tpitch: 0.1, yaw: street.yaw, tyaw: street.yaw }); }
  closeSheets(); hover = null; hint.visible = false; mode = null; Object.assign(photo, { on: true, was: { hour, dist: cam.tdist, y: cam.ty, street: !!street }, at: null }); cam.drift = 0; refreshButtons(); document.body.classList.add('photo'); const mm = photo.mm; photo.mm = 39; setLens(34, 0.15); setMm(mm); setLight(); photoLight(); drawPhotoBar(); drawFrame(); post.uTilt.value = 0; if (document.fonts && document.fonts.load) document.fonts.load('700 40px "Grenze Gotisch"').then(drawFrame, () => {});
}
function stopPhoto() {
  if (!photo.on) return; const mm = photo.mm; setMm(39); photo.mm = mm; photo.on = false; hour = photo.was.hour; $('hour').value = hour * 100; document.body.classList.remove('photo'); camera.clearViewOffset(); setLens(34, 0.8); aimSun(SUN_AZ, SUN_EL); setLight(); photoAir(); post.uTilt.value = post.uBrush.value; post.uDof.value = 0; cam.tdist = clamp(photo.was.street ? 14 : cam.tdist, 5, 58); cam.ty = photo.was.street ? 1.5 : photo.was.y; cam.tpitch = Math.max(cam.tpitch, 0.12); mode = null;
}
function resetPhoto() { setMm(39); Object.assign(photo, plainPhoto(), { at: null }); hour = photo.was.hour; setLight(); photoLight(); photoAir(); drawPhotoBar(); drawFrame(); }
/** Where the thing in the sky is on screen, if it is in view, with the size of its disc. */
function sunOnScreen() { P1.copy(U.uSunD.value).multiplyScalar(150).add(camera.position); P0.copy(P1).project(camera); if (P0.z > 1 || P1.sub(camera.position).dot(rd.set(0, 0, -1).applyQuaternion(camera.quaternion)) < 0) return null; return [(P0.x + 1) / 2 * W, (1 - P0.y) / 2 * HH, 0.17 * post.uFocal.value * HH]; }
function onSun(px, py) { const s = sunOnScreen(); if (!s || Math.hypot(px - s[0], py - s[1]) > Math.max(26, s[2])) return false; return !pick(px, py); }
function dragSun(px, py) { rayFrom(px, py); photo.az = Math.round(((Math.atan2(rd.z, rd.x) - SUN_AZ) * 180 / Math.PI + 540) % 360 - 180); photo.el = clamp(Math.round(Math.asin(clamp(rd.y, -1, 1)) * 180 / Math.PI), 2, 75); photo.moved = true; photoLight(); drawPhotoBar(); }
/** Focuses on whatever is under the point. The first time, that also opens the lens up. */
function focusOn(px, py) { if (!inFrame(px, py)) return; const h = pick(px, py); if (!h) return; rayFrom(px, py); photo.at = [ro.x + rd.x * h.t, ro.y + rd.y * h.t, ro.z + rd.z * h.t]; if (!photo.blur) { photo.blur = 45; drawPhotoBar(); } const f = $('focus'); f.style.left = px + 'px'; f.style.top = py + 'px'; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
function stepPhoto() {
  post.uDof.value = photo.blur / 100; const a = photo.at || [cam.x, cam.y, cam.z]; P0.set(a[0], a[1], a[2]).sub(camera.position); rd.set(0, 0, -1).applyQuaternion(camera.quaternion); post.uFoc.value = Math.max(0.3, P0.dot(rd));
}
let shooting = false;
/** Takes the picture at full quality, cut to the frame, with its border. */
async function takePhoto() {
  if (shooting) return; shooting = true; const b = frameBox(), q = quality, out = document.createElement('canvas'); let blob = null;
  try {
    quality = clamp(1900 / Math.max(b.w, b.h), Math.max(1.5, q), Math.min(4.5, Math.sqrt(1e7 / W / HH))); resize(); camera.setViewOffset(W, HH, W / 2 - (b.hx + b.w / 2), HH / 2 - b.mid, W, HH); renderer.shadowMap.needsUpdate = true; draw(); const s = canvas.width / W; out.width = Math.round(b.cw * s); out.height = Math.round(b.ch * s); const x = out.getContext('2d'); x.scale(s, s); x.translate(-b.x, -b.y); x.drawImage(canvas, b.hx * s, b.hy * s, b.w * s, b.h * s, b.hx, b.hy, b.w, b.h); drawCard(x, b); blob = await new Promise(r => { out.toBlob(r, 'image/png'); });
  } catch (e) { blob = null; } quality = q; resize(); drawFrame(); shooting = false; if (!blob) return toast('The picture could not be made'); const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); note(12, { len: 0.08, vol: 0.12 }); note(5, { len: 0.12, vol: 0.12, when: 0.07 });
  await saveFile(`unreal-estate-${WORLDS[env].id}.png`, blob, 'Picture');
}
/** Hands a file to the player: through Claude when the page runs there, as a download anywhere else. */
async function saveFile(name, blob, what) {
  try { const d = window.claude && claude.use ? await claude.use('downloads') : null; if (d) await d.save({ filename: name, data: blob }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); } toast(what + ' saved'); } catch (e) { toast(what + ' not saved'); }
}
function wirePhoto() {
  $('p-shape').innerHTML = SHAPES.map((s, i) => `<option value="${i}">${s[0]}</option>`).join(''); $('p-border').innerHTML = BORDERS.map((s, i) => `<option value="${i}">${s}</option>`).join('');
  const on = (id, f) => { $(id).oninput = e => { f(+e.target.value, e); drawPhotoBar(); }; };
  on('p-az', v => { photo.az = v; photo.moved = true; photoLight(); }); on('p-el', v => { photo.el = v; photo.moved = true; photoLight(); }); on('p-hour', v => { hour = v / 100; setLight(); photoLight(); }); on('p-fog', v => { photo.fog = v; photoAir(); }); on('p-mm', v => setMm(18 * (135 / 18) ** (v / 100))); on('p-blur', v => { photo.blur = v; });
  on('p-shape', v => { photo.shape = v; drawFrame(); }); on('p-border', v => { photo.border = v; drawPhotoBar(); drawFrame(); }); $('p-text').oninput = e => { photo.text = e.target.value.slice(0, 48); drawFrame(); }; $('p-take').onclick = takePhoto; $('p-reset').onclick = resetPhoto; $('p-done').onclick = stopPhoto;
}

// ---------------------------------------------------------------- sit back and watch
// The panel goes away, the hour turns, and the camera wanders from one view to
// the next. Any touch or key brings the panel back.
const watch = { on: false, t: 0, until: 0, shot: null, from: null, hour0: 0, ph: 0, lit: 0, lock: null, since: 0 };
const DAY_LONG = 260;
/** Is there open air all the way between two points? */
function clearAir(a, b) { const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 0.12); for (let i = 0; i <= n; i++) { const t = i / n, x = mix(a[0], b[0], t), y = mix(a[1], b[1], t), z = mix(a[2], b[2], t); for (const [u, w] of [[0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]]) { const c = cellAt(x + u, z + w); if (c >= 0 && y < topOf(c) * H + 0.25 && filled(c, Math.floor(y / H)) || c >= 0 && y > blocks[c].length * H && y < blocks[c].length * H + (blocks[c].length ? 0.9 : 0)) return false; } if (y < 0.12) return false; } return true; }
const eyeOf = s => { const c = Math.cos(s.pitch); return [s.x + Math.sin(s.yaw) * c * s.dist, s.y + Math.sin(s.pitch) * s.dist, s.z + Math.cos(s.yaw) * c * s.dist]; };
/** A view worth holding for a while: s is where it starts, v how it moves each second. */
function findShot(n) {
  const R = Math.random, far = () => ({ s: { x: 0, y: 2, z: 0, yaw: R() * TAU, pitch: 0.22 + R() * 0.3, dist: (26 + R() * 9) * HALF / 14.4 }, v: { yaw: (R() < 0.5 ? -1 : 1) * 0.045, dist: -0.25 }, len: 20 }), high = CELLS.filter(c => blocks[c.id].length > 1); if (!high.length || n % 4 === 0) return far();
  for (let i = 0; i < 60; i++) {
    let q; const kind = i < 45 ? n % 4 : 3;
    if (kind === 1) { const p = folk.filter(f => f.at && !f.gone), f = p[Math.floor(R() * p.length)]; if (!f) continue; q = { s: { x: f.at[0], y: f.at[1] + 0.45, z: f.at[2], yaw: R() * TAU, pitch: 0.2 + R() * 0.25, dist: 3.4 + R() * 1.6 }, v: { yaw: (R() - 0.5) * 0.05 }, len: 15, who: f }; }
    else if (kind === 2) { const st = CELLS.filter(c => walkable(c.id) && c.n.some(housed)), c = st[Math.floor(R() * st.length)]; if (!c) continue; q = { s: { x: c.x, y: land[c.id] * H + 0.75, z: c.z, yaw: R() * TAU, pitch: 0.06 + R() * 0.16, dist: 4 + R() * 2.5 }, v: { yaw: (R() < 0.5 ? -1 : 1) * 0.022, y: 0.03 }, len: 14 }; }
    else { const c = high[Math.floor(R() * high.length)]; q = { s: { x: c.x * 0.9, y: blocks[c.id].length * H + 0.3, z: c.z * 0.9, yaw: R() * TAU, pitch: 0.12 + R() * 0.35, dist: 7 + R() * 5 }, v: { yaw: (R() < 0.5 ? -1 : 1) * 0.05, y: -0.03 }, len: 16 }; }
    const way = [0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map(t => { const s = { ...q.s }; for (const k in q.v) s[k] += q.v[k] * q.len * t; return s; }), to = kind === 3 ? null : s => [s.x, s.y, s.z]; if (way.every(s => clearAir(eyeOf(s), to ? to(s) : eyeOf({ ...s, dist: s.dist * 0.6 })))) return q;
  }
  return far();
}
function cutTo(q) { watch.shot = q; watch.t = 0; for (const k in q.s) { cam[k] = q.s[k]; cam['t' + k] = q.s[k]; } }
function startWatch() {
  if (watch.on) return; stopPhoto(); stopWalk(); closeSheets(); hover = null; hint.visible = false; cam.drift = 0; refreshButtons(); watch.on = true; watch.since = performance.now(); watch.from = { x: cam.tx, y: cam.ty, z: cam.tz, yaw: cam.tyaw, pitch: cam.tpitch, dist: cam.tdist }; watch.hour0 = hour; watch.ph = Math.acos(clamp(1 - 2 * hour, -1, 1)); watch.lit = 0; watch.n = 0; watch.cut = false; watch.shot = { v: { yaw: 0.045 }, len: 12, s: {} }; watch.t = 0; document.body.classList.add('watching');
  try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { if (watch.on) watch.lock = l; else l.release(); }, () => {}); } catch (e) { /* the screen may dim */ }
}
function stopWatch() { if (!watch.on) return; watch.on = false; document.body.classList.remove('watching'); setLens(34, 0.8); for (const k in watch.from) { cam['t' + k] = watch.from[k]; if (k !== 'yaw') cam[k] = watch.from[k]; } cam.yaw = cam.tyaw; hour = watch.hour0; $('hour').value = hour * 100; setLight(); fade.to = 0; fade.v = Math.max(fade.v, 0.6); if (watch.lock) { watch.lock.release().catch(() => {}); watch.lock = null; } }
function stepWatch(dt) {
  watch.t += dt; watch.ph += dt * TAU / DAY_LONG; hour = 0.5 - 0.5 * Math.cos(watch.ph); if ((watch.lit += dt) > 0.4) { const e = envAt; watch.lit = 0; setLight(); watch.env = (watch.env || 0) + 1; if (watch.env % 12) envAt = e; }
  const q = watch.shot; for (const k in q.v) cam['t' + k] = cam[k] += q.v[k] * dt; if (q.who) { if (q.who.at && !q.who.gone && folk.includes(q.who)) { const k = 1 - Math.exp(-dt * 1.5); cam.x = cam.tx = mix(cam.x, q.who.at[0], k); cam.y = cam.ty = mix(cam.y, q.who.at[1] + 0.45, k); cam.z = cam.tz = mix(cam.z, q.who.at[2], k); if (!clearAir(eyeOf(cam), [cam.x, cam.y, cam.z])) watch.t = Math.max(watch.t, q.len); } else watch.t = Math.max(watch.t, q.len); }
  if (watch.t > q.len && !watch.cut) { watch.cut = true; fade.to = 1; } if (watch.cut && fade.v > 0.97) { watch.cut = false; setLens(34, 0.15); cutTo(findShot(++watch.n)); fade.to = 0; }
}
