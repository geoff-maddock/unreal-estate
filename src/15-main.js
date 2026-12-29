// ---------------------------------------------------------------- start and run
let last = 0, slow = 0, frames = 0;
function step(dt) {
  U.uTime.value += dt; const t = U.uTime.value;
  const s = walk.on ? 0 : dt * 9 * cam.dist / 20; if (s) { if (keys.has('w') || keys.has('arrowup')) panBy(0, s * 60); if (keys.has('s') || keys.has('arrowdown')) panBy(0, -s * 60); if (keys.has('a') || keys.has('arrowleft')) panBy(s * 60, 0); if (keys.has('d') || keys.has('arrowright')) panBy(-s * 60, 0); if (keys.has('q')) cam.tyaw -= dt * 1.6; if (keys.has('e')) cam.tyaw += dt * 1.6; }
  shades.count = 0; stepClock(dt); stepCreep(t); if (watch.on) stepWatch(dt); stepCamera(dt); if (photo.on) stepPhoto(); if (walk.on || walk.k) stepWalk(dt); if (later.length) { catchUp(); gatherFires(); } if (dirty.size) { flush(); gatherFires(); if (!byHand) quietOdd = true; checkOddities(); quietOdd = byHand = false; } if (lightDue && Math.abs(t - lightAt) > 0.15) { lightDue = false; lightAt = t; lightUp(); } stepLife(dt, t); stepEyes(dt, t); stepMusic(dt); stepBoards(); stepWeather(dt, t); stepPlumes(dt); stepHell(dt, t); stepStirs(dt, t); stepBeasts(dt, t); stepMovers(dt, t); stepPets(dt, t); stepUnder(dt, t); stepStreet(dt, t); stepWays(); stepStats(t); stepTraffic(dt, t); stepTag(t); shades.visible = shades.count > 0; shades.instanceMatrix.needsUpdate = true; U.uGlow.value = smooth(0.3, 1.1, (t - glowFrom) / glowFor); stepPuffs(dt); drift(t); fade.v += (fade.to - fade.v) * Math.min(1, dt * 9); post.uFade.value = fade.v;
  if (walk.on || walk.k) { hint.visible = ghost.visible = false; showWay(null); } else if (pop) { showHint(popHint()); showWay(null); } else if (hover) { const p = drag ? null : pick(hover[0], hover[1]), touchy = !drag && !mode && tool === 'build' && pokeable(hover[0], hover[1]); canvas.style.cursor = touchy ? 'pointer' : ''; const a = touchy ? null : tool === 'prop' || tool === 'erase' && !drag ? propHint(hover[0], hover[1]) || aim(p) : aim(p); showHint(tool === 'copy' && p && p.face !== 'floor' && !(copying === 'house' && clip) ? { c: p.c, L: p.L } : a); showWay(a); if (tool === 'copy' || ghost.visible) showGhost(p); rayFrom(hover[0], hover[1]); const k = ro.y / Math.max(0.05, -rd.y); U.uLook.value.lerp(vP.set(ro.x + rd.x * Math.min(k, 40), 0.5, ro.z + rd.z * Math.min(k, 40)), Math.min(1, dt * 6)); } else { hint.visible = false; ghost.visible = false; showWay(null); U.uLook.value.lerp(camera.position, Math.min(1, dt * 2)); }
}
function loop(ms) {
  requestAnimationFrame(loop); const raw = (ms - last) / 1000; last = ms; const dt = clamp(raw, 0, 0.05); step(dt); drawStreet(); drawEyes(); draw();
  // on a slow machine, draw fewer pixels before anything else gives
  if (!document.hidden && raw < 0.5) { slow = mix(slow, raw, 0.04); if (++frames > 90 && slow > 0.028 && quality > 0.7) { quality = Math.max(0.7, quality * 0.82); frames = 0; resize(); drawFrame(); } }
}
{
  wire(); resize(); applyShow(); let e = 0; try { e = clamp(+(localStorage.getItem(SAVE + 'last') || 0) | 0, 0, 4); } catch (x) { /* first visit */ }
  const h = WORLDS.findIndex(w => '#' + w.id === location.hash); if (h >= 0) e = h; if (innerWidth < 700) { cam.dist = cam.tdist = 46; } else { cam.dist = 44; }
  const guest = /^#UE1/.test(location.hash) ? findPlan(decodeURIComponent(location.hash)) : null; if (guest) { guest.guest = { seed: guest.seed ?? textSeed(guest), name: guest.name || '', from: e }; enterWorld(guest.env, guest, true); } else enterWorld(e, null, true); firstCount(); $('loading').remove(); if (!window.__still) requestAnimationFrame(t => { last = t; loop(t); });
}
