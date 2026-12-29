// ---------------------------------------------------------------- the time-lapse
// A town remembers how it was built. Each finished change is one frame: the cells
// that came out different, and what they turned into. That covers painting, undoing,
// knocking down and everything in between, because only the result is looked at.
// Films are kept by the browser next to the towns, one for each town, under its
// world, plot and number.
//
// Playing one starts with whatever was there when recording began, growing from the
// ground the way a new town does, and then runs through the frames. The real town is
// put to one side while it plays and comes back untouched.
const FRAMES_MAX = 1400, FILMS_MAX = 24, LENGTHS = [15, 30, 60], HOLD = 2.5;
/** One cell as short text: ground, kind of ground, height of the land, then a block a storey. */
const cellText = c => ground[c] + '.' + kinds[c] + '.' + land[c] + '|' + blocks[c].map(b => b ? [b.s, b.c, b.k || '', b.t || '', b.m || '', b.x ?? '', b.o || '', b.p ? Object.entries(b.p).map(([f, v]) => f + ':' + v).join(' ') : ''].join().replace(/,+$/, '') : '').join(';');
function readCell(t) {
  const [a, b = ''] = t.split('|'), [g, k, l] = a.split('.').map(Number); return { g, k, l, b: b ? b.split(';').map(q => { if (!q) return null; const [s, c, k, t, m, x, o, p] = q.split(','), n = { s: +s, c: +(c || 0) }; if (k) n.k = +k; if (t) n.t = +t; if (m) n.m = +m; if (x) n.x = +x; if (o) n.o = +o; if (p) n.p = Object.fromEntries(p.split(' ').map(v => v.split(':').map(Number))); return n; }) : [] };
}
const townTexts = () => CELLS.map(c => cellText(c.id)), propTexts = () => propText() + '~' + propText(1), EMPTY_TEXT = '0.0.0|';

// ---- keeping them. If the browser will not, a film lasts until the page closes
const reels = new Map(); let reelDb = null;
const openReels = () => reelDb ||= new Promise(done => { try { const r = indexedDB.open(SAVE + 'films', 1); r.onupgradeneeded = () => r.result.createObjectStore('films', { keyPath: 'key' }); r.onsuccess = () => done(r.result); r.onerror = r.onblocked = () => done(null); } catch (e) { done(null); } });
const reelJob = async (how, f) => { const db = await openReels(); if (!db) return null; return new Promise(done => { try { const t = db.transaction('films', how), q = f(t.objectStore('films')); t.oncomplete = () => done(q ? q.result : null); t.onerror = t.onabort = () => done(null); } catch (e) { done(null); } }); };
async function keepReel(F) { const all = await reelJob('readonly', s => s.getAll()) || [], old = all.filter(q => q.key !== F.key).sort((a, b) => b.at - a.at).slice(FILMS_MAX - 1); return reelJob('readwrite', s => { old.forEach(q => s.delete(q.key)); s.put({ key: F.key, base: F.base, bp: F.bp, frames: F.frames, at: Date.now() }); }); }
const film = { key: '', base: [], bp: '~', frames: [], cur: [], cp: '~', ready: null, timer: 0 }, filmKey = () => (visiting ? 'visit-' : '') + env + '-' + PLOT + '-' + aboutNow().seed;
/** What changed between two states, in the order the pieces went down. */
function frameOf(was, cur, wasP, curP) { const c = []; cur.forEach((t, i) => { if (t !== was[i]) c.push([i, t]); }); const when = i => Math.max(gSeq[i] || 0, ...blocks[i].map(b => b ? b.q || 0 : 0)); c.sort((a, b) => when(a[0]) - when(b[0])); return c.length || wasP !== curP ? { c, ...(wasP !== curP ? { p: curP } : {}), at: Date.now() } : null; }
/** The state a film ends in. */
function filmEnd(F) { const s = F.base.slice(); let p = F.bp; for (const f of F.frames) { for (const [i, t] of f.c) s[i] = t; if (f.p !== undefined) p = f.p; } return [s, p]; }
/** Two frames in a row, as one. */
const splice2 = (a, b) => { const m = new Map(a.c); for (const [i, t] of b.c) { m.delete(i); m.set(i, t); } const p = b.p ?? a.p; return { c: [...m], ...(p !== undefined ? { p } : {}), at: b.at }; };
/** Starts recording the town that has just been put down, or picks up where its film left off. */
function openFilm() {
  if (lapse.on) return; keepFilm(true); film.key = filmKey(); film.base = film.cur = townTexts(); film.bp = film.cp = propTexts(); film.frames = []; const key = film.key; if (visiting) { film.ready = null; return; }
  const join = old => { if (!old || film.key !== key || !Array.isArray(old.base) || old.base.length !== N || !Array.isArray(old.frames)) return; const [s, p] = filmEnd(old), gap = frameOf(s, film.base, p, film.bp); film.frames = [...old.frames, ...(gap ? [gap] : []), ...film.frames]; film.base = old.base; film.bp = old.bp; };
  if (reels.has(key)) { join(reels.get(key)); film.ready = null; } else film.ready = reelJob('readonly', s => s.get(key)).then(old => { join(old); if (film.key === key) film.ready = null; });
}
/** Called after every change. */
function shootFrame() {
  if (lapse.on || film.key !== filmKey() || film.cur.length !== N) return; const cur = townTexts(), p = propTexts(), f = frameOf(film.cur, cur, film.cp, p); if (!f) return; film.frames.push(f); film.cur = cur; film.cp = p;
  // a very long film loses detail at the start first
  if (film.frames.length > FRAMES_MAX) { const l = film.frames, half = l.length >> 1, o = []; for (let i = 0; i < half; i += 2) o.push(i + 1 < half ? splice2(l[i], l[i + 1]) : l[i]); film.frames = [...o, ...l.slice(half)]; }
  clearTimeout(film.timer); film.timer = setTimeout(keepFilm, 1500);
}
function keepFilm(leaving) { clearTimeout(film.timer); film.timer = 0; if (!film.key || film.key.startsWith('visit') || !film.frames.length || film.ready && !leaving) { if (film.ready && film.frames.length) film.timer = setTimeout(keepFilm, 500); return; } const F = { key: film.key, base: film.base, bp: film.bp, frames: film.frames }; if (film.ready) return; reels.set(F.key, F); if (reels.size > 6) reels.delete(reels.keys().next().value); keepReel(F); }

// ---- playing one
const lapse = { on: false, play: false, t: 0, dur: 30, start: 0, ev: [], i: 0, turn: true, days: true, stash: null, rec: null, lit: 0, due: false, rung: 0, ...(() => { const k = kept('lapse', {}) || {}; return { dur: LENGTHS.includes(k.dur) ? k.dur : 30, turn: k.turn !== false, days: k.days !== false }; })() };
const lapseOn = () => lapse.on;
/** Lays the frames out along the running time. A big change gets longer than a small one, but not by much. */
function timeReel() {
  const F = film, any = F.base.some(t => t !== EMPTY_TEXT), n = F.base.reduce((s, t) => s + Math.max(0, t.split(';').length - (t.endsWith('|') ? 1 : 0)), 0), D = lapse.dur; lapse.start = !F.frames.length ? D : any ? Math.min(D * 0.35, 2 + Math.sqrt(n) * 0.22) : 0.4;
  const state = F.base.slice(), w = F.frames.map(f => 1 + 1.3 * Math.log2(1 + f.c.length)), all = w.reduce((a, b) => a + b, 0) || 1, room = D - lapse.start; let p = F.bp, at = lapse.start; lapse.ev = [];
  F.frames.forEach((f, k) => { const len = room * w[k] / all; f.c.forEach(([c, t], j) => { lapse.ev.push({ at: at + len * 0.85 * j / f.c.length, c, t, was: state[c], k }); state[c] = t; }); if (f.p !== undefined) { lapse.ev.push({ at: at + len * 0.85, p: f.p, was: p, k }); p = f.p; } at += len; });
}
/** Gives one cell the shape in a text. Pieces that were already there stay as they are. */
function setCell(c, t, born) {
  const q = readCell(t), old = blocks[c], loose = born > -50; if (loose && old.length > q.b.length) { const P = CELLS[c]; burst(P.x, old.length * H, P.z, KITS[env].groundCol.bank, 5, 0.6); } if (ground[c] !== q.g || kinds[c] !== q.k) gBorn[c] = born; ground[c] = q.g; kinds[c] = q.k; land[c] = q.l;
  blocks[c] = q.b.map((b, L) => { if (!b) return null; const o = old[L], same = o && o.s === b.s && o.c === b.c && (o.k || 0) === (b.k || 0) && (o.t || 0) === (b.t || 0); return { ...b, q: same ? o.q : seq++, b: same ? o.b : born }; }); touch(c); lapse.due = true;
}
function setPropText(t, born) { const [a, b = ''] = t.split('~'), P = { g: ground, b: blocks, l: land }, id = p => [p.k, p.c, p.x, p.z, p.a, p.s].join(), had = new Map(props.map(p => [id(p), p.b])); props = readProps(b, P, 1, readProps(a, P, 0, [])); for (const p of props) p.b = had.get(id(p)) ?? born; chosen = null; indexProps(); props.forEach(p => touch(p.c)); lapse.due = true; }
function lapseTidy() { lapse.due = false; settleFloor(); quietOdd = true; }
/** Goes straight to a moment. */
function seekLapse(T) {
  const L = lapse, was = L.t; L.t = clamp(T, 0, L.dur + HOLD); let props_ = null; while (L.i < L.ev.length && L.ev[L.i].at <= L.t) { const e = L.ev[L.i++]; if (e.c !== undefined) setCell(e.c, e.t, -99); else props_ = e.p; } while (L.i > 0 && L.ev[L.i - 1].at > L.t) { const e = L.ev[--L.i]; if (e.c !== undefined) setCell(e.c, e.was, -99); else props_ = e.was; } if (props_ !== null) setPropText(props_, -99);
  if (L.t < L.start || was < L.start) growBase(); lapseTidy(); L.census = 0; drawLapse();
}
/** The first part: what was there to begin with goes up from the middle, a storey at a time. */
function growBase() {
  const L = lapse, all = [], span = Math.max(0.1, L.start - 0.9); for (const c of CELLS) { const d = Math.hypot(c.x, c.z); if (ground[c.id]) all.push([d * 0.4, c.id, -1]); blocks[c.id].forEach((b, k) => b && all.push([d + 3 + (k - land[c.id]) * 1.4 + rand(c.id, k) * 2, c.id, k])); } all.sort((a, b) => a[0] - b[0]);
  const t = now(), when = u => L.t >= L.start || u < L.t - 1.5 ? -99 : !L.play && u > L.t ? t + 1e6 : t + u - L.t; all.forEach(([, c, k], n) => { const at = when(n / all.length * span * (k < 0 ? 0.6 : 1)); if (k < 0) gBorn[c] = at; else blocks[c][k].b = at; }); props.forEach((p, n) => { p.b = when(span * (0.7 + 0.3 * n / props.length)); }); for (let i = 0; i < N; i++) dirty.add(i); shadowUntil = Math.max(shadowUntil, t + L.start - L.t + 2);
}
async function startLapse() {
  if (lapse.on || worldBusy) return; closeSheets(); if (stroke) endStroke(); stopPhoto(); stopWatch(); stopWalk(); if (film.ready) await film.ready; if (lapse.on) return; shootFrame(); saveNow(); if (!film.frames.length && !blockCount && !ground.some(Boolean)) return toast('Nothing to play yet', 'Build something first, then come back.');
  const L = lapse; hover = null; hint.visible = ghost.visible = false; cam.drift = 0; asks.open = null; drawAskCard(); L.stash = { ground: ground.slice(), kinds: kinds.slice(), land: land.slice(), blocks, props, gSeq: gSeq.slice(), undoStack, redoStack, seq, folk, hour, cam: { x: cam.tx, y: cam.ty, z: cam.tz, yaw: cam.tyaw, pitch: cam.tpitch, dist: cam.tdist } }; L.on = true; document.body.classList.add('lapse');
  blocks = CELLS.map(() => []); props = []; folk = []; L.i = 0; L.t = 0; L.play = true; timeReel(); film.base.forEach((t, c) => { gBorn[c] = -99; setCell(c, t, -99); }); setPropText(film.bp, -99); growBase(); lapseTidy(); census(); L.census = 0; L.ph = Math.acos(clamp(1 - 2 * hour, -1, 1)); cam.tx = cam.tz = 0; cam.ty = 1.6; cam.tpitch = clamp(cam.tpitch, 0.42, 0.72); cam.tdist = clamp(cam.tdist, 27 * HALF / 14.4, 36 * HALF / 14.4) * (innerWidth < innerHeight ? 1.35 : 1); refreshButtons(); drawLapse(); $('l-play').focus({ preventScroll: true });
}
function stopLapse() {
  const L = lapse, S = L.stash; if (!L.on) return; stopReel(false); L.on = L.play = false; document.body.classList.remove('lapse'); ground.set(S.ground); kinds.set(S.kinds); land.set(S.land); gSeq.set(S.gSeq); ({ blocks, props, undoStack, redoStack, seq, folk } = S); gBorn.fill(-99); blocks.forEach(l => l.forEach(b => { if (b) b.b = -99; })); chosen = null; indexProps(); L.stash = null;
  hour = S.hour; $('hour').value = hour * 100; setLight(); for (const k in S.cam) cam['t' + k] = S.cam[k]; quietOdd = true; rebuildAll(); spread(now() + 99); census(); tally = RULES.map(f => f()); refreshButtons(); fade.v = Math.max(fade.v, 0.5);
}
function playLapse(on) { const L = lapse; if (on === L.play) return; if (on && L.t >= L.dur + HOLD - 0.01) { L.play = true; seekLapse(0); return; } L.play = on; if (L.t < L.start) growBase(); drawLapse(); }
function stepLapse(dt) {
  const L = lapse; if (!L.on) return; if (L.turn && (L.play || L.rec) && mode !== 'orbit') cam.tyaw += dt * TAU / (L.dur + HOLD) * (L.dur > 40 ? 1.5 : 1); if (!L.play) { if (L.due) lapseTidy(); return; }
  L.t += dt; let n = 0, last_ = null, props_ = null; while (L.i < L.ev.length && L.ev[L.i].at <= L.t) { const e = L.ev[L.i++]; if (e.c !== undefined) { setCell(e.c, e.t, now()); n++; last_ = e.c; } else props_ = e.p; } if (props_ !== null) setPropText(props_, now()); if (L.due) lapseTidy();
  // it plays the town as a tune: one note for whatever just went down, low for the ground and high for the towers
  if ((last_ !== null || L.t < L.start) && now() - L.rung > (L.t < L.start ? 0.22 : 0.085)) { L.rung = now(); const c = last_ ?? Math.floor(Math.random() * N); note(Math.min(16, blocks[c].length * 1.4) + (c * 7 % 3), { vol: 0.06, len: 0.45 }); }
  if (n) L.moved = true; if ((L.census -= dt) < 0) { L.census = 0.5; if (L.moved) { L.moved = false; census(); } } if (L.days) { L.ph += dt * TAU * (L.dur > 40 ? 3 : 2) / (L.dur + HOLD); hour = 0.5 - 0.5 * Math.cos(L.ph); if ((L.lit += dt) > 0.2) { const e = envAt; L.lit = 0; setLight(); L.env = (L.env || 0) + 1; if (L.env % 10) envAt = e; } }
  if (L.t >= L.dur + HOLD) { L.t = L.dur + HOLD; L.play = false; if (L.rec) stopReel(true); else drawLapse(); } if ((L.bar = (L.bar || 0) + dt) > 0.1) { L.bar = 0; drawLapse(); }
}

// ---- as a video
const reelType = () => typeof MediaRecorder === 'undefined' || !canvas.captureStream ? '' : ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
function recordLapse() {
  const L = lapse, type = reelType(); if (!L.on || !type) return; if (L.rec) return stopReel(false); wake(); let tap = null; try { const s = canvas.captureStream(30); if (AC && !muted) { tap = AC.createMediaStreamDestination(); bus.connect(tap); tap.stream.getAudioTracks().forEach(t => s.addTrack(t)); } const r = new MediaRecorder(s, { mimeType: type, videoBitsPerSecond: 14e6 }), bits = []; r.ondataavailable = e => { if (e.data.size) bits.push(e.data); }; r.onstop = () => { s.getTracks().forEach(t => t.stop()); if (tap) bus.disconnect(tap); if (!r.good || !bits.length) return; const ext = type.includes('mp4') ? 'mp4' : 'webm'; L.last = new Blob(bits, { type: type.split(';')[0] }); saveFile(`${titleNow().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'town'}-time-lapse.${ext}`, L.last, 'Video'); }; r.start(1000); L.rec = r; } catch (e) { if (tap) bus.disconnect(tap); return toast('This browser would not record', 'You can still play it.'); }
  L.play = true; seekLapse(0); toast('Recording', `It plays once from the start, ${L.dur} seconds, then saves itself.`);
}
function stopReel(good) { const r = lapse.rec; if (!r) return; lapse.rec = null; r.good = good; try { r.stop(); } catch (e) { /* already stopped */ } if (!good && lapse.on) toast('Recording stopped', 'Nothing was saved.'); drawLapse(); }

// ---- the bar
const dayOf = at => { const d = new Date(at), today = new Date().toDateString() === d.toDateString(); return (today ? 'today' : d.toLocaleDateString([], { day: 'numeric', month: 'short' })) + ' ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
function drawLapse() {
  const L = lapse, F = film.frames; if (!L.on) return; const full = L.dur + HOLD; if (document.activeElement !== $('l-at') || L.play) $('l-at').value = L.t / full * 1000; $('l-at').style.setProperty('--v', L.t / full * 100 + '%'); $('l-play').innerHTML = L.play ? '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 4.500v15l12-7.500z"/></svg>'; $('l-play').setAttribute('aria-label', L.play ? 'Pause' : 'Play'); const k = L.i ? L.ev[L.i - 1].k : -1;
  $('l-say').textContent = L.t < L.start || !F.length ? F.length ? 'How it began' : 'From the ground up. Changes you make from now on will show too.' : L.t > L.dur ? 'As it stands' : `Change ${k + 1} of ${F.length}, ${dayOf(F[Math.max(0, k)].at)}`; $('l-at').setAttribute('aria-valuetext', $('l-say').textContent);
  $('l-turn').setAttribute('aria-pressed', L.turn); $('l-days').setAttribute('aria-pressed', L.days); $('l-len').value = L.dur; $('l-len').disabled = !!L.rec; $('l-save').hidden = !reelType(); $('l-save').textContent = L.rec ? 'Stop recording' : 'Save as a video'; $('lapsebar').classList.toggle('rec', !!L.rec);
}
function wireLapse() {
  $('lapsebtn').onclick = () => { wake(); startLapse(); }; $('l-play').onclick = () => { wake(); if (!lapse.rec) playLapse(!lapse.play); }; $('l-done').onclick = stopLapse; $('l-save').onclick = recordLapse; const keep_ = () => { keep('lapse', { dur: lapse.dur, turn: lapse.turn, days: lapse.days }); drawLapse(); };
  $('l-at').oninput = e => { if (lapse.rec) return; const T = e.target.value / 1000 * (lapse.dur + HOLD); lapse.play = false; seekLapse(T); }; $('l-len').onchange = e => { const u = lapse.t / (lapse.dur + HOLD); lapse.dur = +e.target.value; seekLapse(0); timeReel(); seekLapse(u * (lapse.dur + HOLD)); keep_(); }; $('l-turn').onclick = () => { lapse.turn = !lapse.turn; keep_(); }; $('l-days').onclick = () => { lapse.days = !lapse.days; if (!lapse.days) { hour = lapse.stash.hour; setLight(); } keep_(); };
  addEventListener('visibilitychange', () => { if (document.hidden && film.timer) keepFilm(); });
}
/** Keys while it plays. */
function lapseKey(k) { if (k === 'escape') stopLapse(); else if (lapse.rec) return; else if (k === ' ') playLapse(!lapse.play); else if (k === 'arrowright' || k === 'arrowleft') { lapse.play = false; seekLapse(lapse.t + (k === 'arrowright' ? 1 : -1)); } }
