// ---------------------------------------------------------------- start and run
let last = 0, slow = 0, frames = 0;
function step(dt) {
  U.uTime.value += dt; const t = U.uTime.value;
  const s = dt * 9 * cam.dist / 20; if (keys.has('w') || keys.has('arrowup')) panBy(0, s * 60); if (keys.has('s') || keys.has('arrowdown')) panBy(0, -s * 60); if (keys.has('a') || keys.has('arrowleft')) panBy(s * 60, 0); if (keys.has('d') || keys.has('arrowright')) panBy(-s * 60, 0); if (keys.has('q')) cam.tyaw -= dt * 1.6; if (keys.has('e')) cam.tyaw += dt * 1.6;
  stepCamera(dt); if (dirty.size) { flush(); checkOddities(); quietOdd = false; } stepLife(dt, t); stepPuffs(dt); drift(t); fade.v += (fade.to - fade.v) * Math.min(1, dt * 9); post.uFade.value = fade.v;
  if (hover) { const p = drag ? null : pick(hover[0], hover[1]); const a = aim(p); showHint(a); rayFrom(hover[0], hover[1]); const k = ro.y / Math.max(0.05, -rd.y); U.uLook.value.lerp(vP.set(ro.x + rd.x * Math.min(k, 40), 0.5, ro.z + rd.z * Math.min(k, 40)), Math.min(1, dt * 6)); } else { hint.visible = false; U.uLook.value.lerp(camera.position, Math.min(1, dt * 2)); }
}
function loop(ms) {
  requestAnimationFrame(loop); const raw = (ms - last) / 1000; last = ms; const dt = clamp(raw, 0, 0.05); step(dt); draw();
  // on a slow machine, draw fewer pixels before anything else gives
  if (!document.hidden && raw < 0.5) { slow = mix(slow, raw, 0.04); if (++frames > 90 && slow > 0.028 && quality > 0.7) { quality = Math.max(0.7, quality * 0.82); frames = 0; resize(); } }
}
{
  wire(); resize(); let e = 0; try { e = clamp(+(localStorage.getItem(SAVE + 'last') || 0) | 0, 0, 3); } catch (x) { /* first visit */ }
  const h = WORLDS.findIndex(w => '#' + w.id === location.hash); if (h >= 0) e = h; if (innerWidth < 700) { cam.dist = cam.tdist = 46; } else { cam.dist = 44; }
  enterWorld(e, null, true); $('loading').remove(); if (!window.__still) requestAnimationFrame(t => { last = t; loop(t); });
}
