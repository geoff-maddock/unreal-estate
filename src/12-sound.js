// ---------------------------------------------------------------- sound: every piece placed is a note in the world's scale
let AC = null, bus = null, echo = null, pad = null, muted = false;
function wake() {
  if (AC || muted) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  AC = new C(); bus = AC.createGain(); bus.gain.value = 0.55; const lim = AC.createDynamicsCompressor(); bus.connect(lim); lim.connect(AC.destination);
  echo = AC.createDelay(1.5); echo.delayTime.value = 0.38; const fb = AC.createGain(), lp = AC.createBiquadFilter(); fb.gain.value = 0.46; lp.frequency.value = 1500; echo.connect(lp); lp.connect(fb); fb.connect(echo); lp.connect(bus); startPad(); tune();
}
const hz = n => 440 * 2 ** ((n - 69) / 12);
function note(step, { vol = 0.16, len = 0.5, oct = 0, when = 0, wave } = {}) {
  if (!AC || muted) return; const w = WORLDS[env], S = w.scale, k = Math.floor(step), n = rootNote(w) + oct * 12 + S[((k % 7) + 7) % 7] + 12 * Math.floor(k / 7), t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(), o2 = AC.createOscillator();
  o.type = wave || w.wave; o2.type = 'sine'; o.frequency.value = hz(n); o2.frequency.value = hz(n) * (env === 2 ? 2.76 : env === 3 ? 3 : 2); if (env === 3) o.detune.setValueAtTime(40, t), o.detune.linearRampToValueAtTime(-30, t + len); if (env === 2) o.frequency.setValueAtTime(hz(n) * 1.25, t), o.frequency.exponentialRampToValueAtTime(hz(n), t + 0.09);
  f.type = 'lowpass'; f.frequency.setValueAtTime(env === 1 ? 2600 : 1900, t); f.frequency.exponentialRampToValueAtTime(320, t + len); const v = vol * (env === 0 || env === 1 ? 0.55 : 1);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0006, t + len); const g2 = AC.createGain(); g2.gain.setValueAtTime(v * 0.35, t); g2.gain.exponentialRampToValueAtTime(0.0004, t + len * 0.5);
  o.connect(f); o2.connect(g2); g2.connect(g); f.connect(g); g.connect(bus); const s = AC.createGain(); s.gain.value = 0.35; g.connect(s); s.connect(echo); o.start(t); o2.start(t); o.stop(t + len + 0.05); o2.stop(t + len + 0.05);
}
/** A struck bell played the wrong way round: it swells out of nothing and stops dead. */
function backwards(step, vol = 0.05, len = 1.9) {
  if (!AC || muted) return; const w = WORLDS[env], t = AC.currentTime, g = AC.createGain(), n = rootNote(w) + w.scale[((step % 7) + 7) % 7]; g.gain.setValueAtTime(0.0004, t); g.gain.exponentialRampToValueAtTime(vol, t + len); g.gain.linearRampToValueAtTime(0, t + len + 0.03); g.connect(bus); g.connect(echo);
  [[1, 1], [2.02, 0.6], [2.74, 0.45], [4.07, 0.2]].forEach(([m, v]) => { const o = AC.createOscillator(), a = AC.createGain(); o.frequency.value = hz(n) * m; a.gain.value = v; o.connect(a); a.connect(g); o.start(t); o.stop(t + len + 0.05); });
}
/** One footstep, softer on gardens, hollow on bridges. */
function foot(v = 1) {
  if (!AC || muted) return; const id = cellAt(walk.x, walk.z), t0 = id < 0 ? 0 : floor[id], t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = t0 === BRIDGE ? 'triangle' : 'sine'; const f = (t0 === GARDEN ? 95 : t0 === BRIDGE ? 190 : 150) * (0.9 + Math.random() * 0.2); o.frequency.setValueAtTime(f * 1.7, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.06);
  g.gain.setValueAtTime(0.05 * v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + (t0 === GARDEN ? 0.05 : 0.09)); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.12);
}
function startPad() {
  if (!AC) return; if (pad) { const p = pad; p.g.gain.linearRampToValueAtTime(0, AC.currentTime + 1.2); setTimeout(() => p.o.forEach(o => o.stop()), 1500); }
  const w = WORLDS[env], g = AC.createGain(), f = AC.createBiquadFilter(), l = AC.createOscillator(), lg = AC.createGain(), o = [l]; f.type = 'lowpass'; f.frequency.value = [260, 420, 520, 480, 360][env]; f.Q.value = 3; l.frequency.value = 0.07; lg.gain.value = f.frequency.value * 0.45; l.connect(lg); lg.connect(f.frequency); l.start();
  [-12, 0, w.scale[4], w.scale[env === 0 ? 1 : 2] + 12].forEach((n, i) => { const s = AC.createOscillator(), v = AC.createGain(); s.type = i ? (env < 2 ? 'sawtooth' : 'triangle') : 'sine'; s.frequency.value = hz(w.root - 12 + n); s.detune.value = (i - 1.5) * 7; v.gain.value = [0.5, 0.22, 0.16, 0.08][i]; s.connect(v); v.connect(f); s.start(); o.push(s); });
  g.gain.value = 0; g.gain.linearRampToValueAtTime(music.on ? 0 : 0.13, AC.currentTime + 3); f.connect(g); g.connect(bus); pad = { g, o };
}
let nextDrift = 0;
function drift(t) { if (!AC || muted || t < nextDrift) return; nextDrift = t + 1.4 + Math.random() * 4; const k = Math.floor(Math.random() * 10); note(k, { vol: 0.035, len: 2.2, oct: 1, wave: 'sine' }); if (Math.random() < 0.4) note(k + 2, { vol: 0.025, len: 2.4, oct: 1, when: 0.38, wave: 'sine' }); }
function setMute(m) { muted = m; if (!m) wake(); if (bus) bus.gain.linearRampToValueAtTime(m ? 0 : 0.55, AC.currentTime + 0.2); tune(); }
