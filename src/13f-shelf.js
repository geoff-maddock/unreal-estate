// ---------------------------------------------------------------- a shelf of towns, and visiting other people's
// Each world has one town on the go. A town on the shelf keeps itself up to date
// while it is being built. Opening another never loses anything: a town that is
// not on the shelf yet is put there first.
const SHELF_MAX = 60, esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), cleanTown = s => String(s).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 32);
let towns = kept('towns', null), visiting = null; if (!Array.isArray(towns) || towns.length !== 5) towns = [null, null, null, null, null];
const newSeed = () => Math.floor(Math.random() * 4096);
const about = e => towns[e] || (towns[e] = { seed: newSeed(), mine: true }), aboutNow = () => visiting || about(env), keepTowns = () => keep('towns', towns);
const shelf = () => { const l = kept('shelf', []); return Array.isArray(l) ? l.filter(q => q && q.id && typeof q.t === 'string') : []; };
/** Reads the shelf afresh, changes it and writes it back, so two open tabs do not undo each other. False when there is no room. */
function onShelf(f) { const l = shelf(), r = f(l); try { localStorage.setItem(SAVE + 'shelf', JSON.stringify(l)); return r === undefined ? true : r; } catch (e) { return false; } }
const entryOf = e => { const a = towns[e]; return a && a.id ? shelf().find(q => q.id === a.id) || null : null; };
const titleNow = () => { const a = aboutNow(); if (a.name) return a.name; const q = visiting ? null : entryOf(env); return q ? q.n : townName(mapSeed()); };
/** A small picture of the view as it is now. */
function snapshot() { try { const seen_ = hint.visible; hint.visible = false; ghost.visible = false; const f = post.uFade.value; post.uFade.value = 0; draw(); post.uFade.value = f; hint.visible = seen_; const c = document.createElement('canvas'), r = 1.6, w = Math.min(canvas.width, canvas.height * r), h = w / r; c.width = 288; c.height = 180; c.getContext('2d').drawImage(canvas, (canvas.width - w) / 2, (canvas.height - h) / 2 - Math.min(0, (canvas.height - h) / 2), w, h, 0, 0, 288, 180); return c.toDataURL('image/jpeg', 0.72); } catch (e) { return null; } }
/** The same from above, for a town that is not on screen. */
function miniPlan(plan) { return withPlot(plan.plot || 0, () => drawMini(plan)); }
function drawMini(plan) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 288; c.height = 180; const K = WORLDS[plan.env].kit.colours, k = 170 / (PLOT_R * 2); x.fillStyle = INKS[3].paper; x.fillRect(0, 0, 288, 180); CELLS.forEach(q => { const b = plan.b[q.id], t = b[b.length - 1], g = plan.g[q.id]; x.fillStyle = t ? kitOf(t).colours[t.c].roof : g === LIQUID ? WETS[plan.env] : g === GARDEN ? '#3c5a48' : g ? '#6a6480' : '#2c2842'; x.strokeStyle = x.fillStyle; x.beginPath(); q.p.forEach((p, i) => (i ? x.lineTo : x.moveTo).call(x, 144 + p[0] * k, 90 + p[1] * k)); x.closePath(); x.fill(); x.stroke(); }); return K && c.toDataURL('image/jpeg', 0.8); }
const setPic = (id, p) => { if (p) try { localStorage.setItem(SAVE + 'pic-' + id, p); } catch (e) { /* the town matters more than its picture */ } };
/** Puts a town on the shelf and returns its entry, or null when it will not fit. */
function shelve(w, t, seed, name, pic) {
  const e = { id: Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), n: name, w, t, s: seed, at: Date.now() }; if (shelf().length >= SHELF_MAX) { toast('No more room', `You can save ${SHELF_MAX} estates. Remove one first.`); return null; }
  if (!onShelf(l => { l.unshift(e); })) { toast('No room to save this estate', 'This browser will not store any more.'); return null; } setPic(e.id, pic); return e;
}
/** Makes sure the town on the go in world w is not lost when another takes its place. False means stop. */
function putAway(w) {
  if (visiting && w === env) return true; const a = about(w); let t = null; try { t = w === env ? planText() : localStorage.getItem(SAVE + WORLDS[w].id); } catch (e) { /* no storage */ } if (!t) return true;
  if (a.id && entryOf(w)) { if (w === env) { saveNow(); setPic(a.id, snapshot()); } return true; } if (a.mine === false) return true; const p = readPlan(t); if (!p || !p.b.some(c => c.length) && !p.g.some(Boolean) && !p.l.some(Boolean)) return true;
  const was = env; let name = a.name; if (!name) name = nameFor(w, a.seed); const e = shelve(w, t, a.seed, name, w === was ? snapshot() : miniPlan(p)); if (!e) return false; a.id = e.id; keepTowns(); toast(name + ' is saved', 'It was saved first, so nothing is lost.'); return true;
}
const nameFor = (w, seed) => { const T = LORE[w].town, s = seedOf(seed); return (T[0][Math.floor(rand(s, 1) * 8)] + T[1][Math.floor(rand(s, 2) * 8)]).replace('- ', '-'); };
const seedOf = s => 7 + s * 13;
function putOnShelf(name) { if (visiting) return keepVisit(name); const a = about(env), e = shelve(env, planText(), a.seed, name || titleNow(), snapshot()); if (!e) return; Object.assign(a, { id: e.id, name: undefined, mine: true }); keepTowns(); toast(e.n + ' is saved', 'From now on it saves itself as you build.'); note(7, { len: 0.8, vol: 0.12 }); drawShelf(); drawName(); }
function openTown(id) {
  const q = shelf().find(v => v.id === id), p = q && readPlan(q.t); if (!p) return toast('That estate could not be loaded'); if (!visiting && towns[env] && towns[env].id === id) return closeSheets(); if (worldBusy || !putAway(q.w)) return; closeSheets(); if (!visiting) saveNow(); const other = env !== q.w;
  towns[q.w] = { id, seed: q.s | 0, mine: true }; keepTowns(); try { localStorage.setItem(SAVE + WORLDS[q.w].id, q.t); } catch (e) { /* fine */ } if (other) enterWorld(q.w, p); else { stopPhoto(); stopWatch(); stopWalk(); visiting = null; quietOdd = true; setTown(p); drawName(); } $('bring').hidden = true; lastPlan = null;
}
/** Shows somebody else's town. Nothing about it is saved until it is kept. */
function visit(plan) { if (worldBusy) return; const V = { seed: plan.seed ?? textSeed(plan), name: plan.name || '', from: visiting ? visiting.from : env }; plan.guest = V; closeSheets(); if (plan.env !== env) return enterWorld(plan.env, plan); saveNow(); stopPhoto(); stopWatch(); stopWalk(); visiting = V; quietOdd = true; setTown(plan); drawName(); }
const textSeed = p => { let h = 1; p.b.forEach((c, i) => { h = (h * 31 + c.length * 7 + p.g[i]) % 4096; }); return h; };
function goHome() { if (!visiting || worldBusy) return; const f = visiting.from; if (f !== env) return enterWorld(f); stopWalk(); stopPhoto(); stopWatch(); visiting = null; quietOdd = true; setTown(loadSaved(env) || growTown(env, FIRST[env], 0)); drawName(); }
function keepVisit(name) { const V = visiting, n = cleanTown(name || '') || titleNow(), t = planText(), pic = snapshot(); visiting = null; let e = null; { const a = about(env), now_ = loadSaved(env); if (!now_ || a.id && entryOf(env) || a.mine === false || shelveSaved(a)) e = shelve(env, t, V.seed, n, pic); } if (!e) { visiting = V; return; } towns[env] = { id: e.id, seed: V.seed, mine: true }; keepTowns(); saveNow(); drawName(); drawShelf(); toast(n + ' is yours now', 'It is saved, and you can build on it.'); }
function shelveSaved(a) { let t = null; try { t = localStorage.getItem(SAVE + WORLDS[env].id); } catch (e) { return true; } const p = t && readPlan(t); return !p || !!shelve(env, t, a.seed, a.name || nameFor(env, a.seed), miniPlan(p)); }
/** Called when the plot starts over with a grown or empty town. */
function newTown(mine) { if (visiting) { visiting.seed = newSeed(); visiting.name = ''; } else { towns[env] = { seed: newSeed(), mine }; keepTowns(); } drawName(); }
function drawName() { drawSave(); const a = aboutNow(), q = visiting ? null : entryOf(env), n = a.name || q && q.n; $('line').textContent = n ? `${n}. ${WORLDS[env].line}` : WORLDS[env].line; $('visitbar').hidden = !visiting; document.body.classList.toggle('visiting', !!visiting); if (visiting) $('visitname').textContent = visiting.starter ? 'Your practice plot. Keep it, or go home without it.' : `Visiting ${titleNow()}. Nothing you change is kept.`; }
// ---- sharing
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unb64 = s => { try { return new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))); } catch (e) { return ''; } };
const shareText = () => planText() + '.s' + two(aboutNow().seed & 4095) + '.n' + b64(titleNow());
const entryShare = q => q.t + '.s' + two(q.s & 4095) + '.n' + b64(q.n);
const canLink = () => /^https?:$/.test(location.protocol) && window.top === window;
async function copyText(t, what) { try { await navigator.clipboard.writeText(t); toast(what + ' copied', 'Paste it to someone.'); } catch (e) { $('plantext').value = t; if ($('plan').hidden) openSheet('plan', true); $('plantext').value = t; $('plantext').select(); $('planmsg').textContent = 'Press Ctrl or Cmd and C to copy.'; } }
/** A plan on its own, or a link with one in it. */
const findPlan = s => { const m = /UE1[\w.-]+/.exec(String(s)); return m ? readPlan(m[0].replace(/\.+$/, '')) : null; };
// ---- the shelf on screen
let sure = null, renaming = null;
let shelfOf = -1;
function drawShelf() {
  drawSave(); if (!$('shelflist')) return; const all = shelf(), q = visiting ? null : entryOf(env), here = q && q.id, in_ = new Set(all.map(v => v.w)); if (!in_.has(shelfOf)) shelfOf = -1; const l = all.filter(v => shelfOf < 0 || v.w === shelfOf);
  $('sh-now').textContent = visiting ? 'You are visiting. Save this estate and it is yours.' : q ? `${q.n} saves itself as you build. Save a copy to keep it as it is now.` : 'The estate you are building is not saved under a name yet.'; if (document.activeElement !== $('sh-name')) { $('sh-name').value = ''; $('sh-name').placeholder = q ? nextName(q.n) : titleNow(); } $('sh-add').textContent = q ? 'Save a copy' : 'Save it';
  $('sh-worlds').innerHTML = in_.size > 1 ? [[-1, 'All ' + all.length], ...WORLDS.map((w, i) => [i, w.name]).filter(w => in_.has(w[0]))].map(([i, n]) => `<button data-w="${i}" aria-pressed="${i === shelfOf}">${n}</button>`).join('') : ''; $('sh-out').disabled = !all.length;
  $('shelflist').innerHTML = l.map(v => { let pic = null; try { pic = localStorage.getItem(SAVE + 'pic-' + v.id); } catch (e) { /* none */ } const ok = /^data:image\/jpeg;base64,[\w+/=]+$/.test(pic || ''), date = new Date(v.at || 0).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), on = v.id === here; return `<li data-id="${esc(v.id)}"${on ? ' class="here"' : ''}><button class="pic" data-do="open" aria-label="Load ${esc(v.n)}">${ok ? `<img src="${pic}" alt="">` : ''}<em>${on ? 'Open now' : 'Load'}</em></button><div>${renaming === v.id ? `<input class="ren" maxlength="32" value="${esc(v.n)}" aria-label="New name">` : `<b>${esc(v.n)}</b>`}<span>${esc((WORLDS[v.w] || WORLDS[0]).name)}, ${esc(date)}</span><p>${renaming === v.id ? '<button data-do="named">Save name</button>' : '<button data-do="rename">Rename</button>'}<button data-do="share">Copy plan</button><button data-do="bin"${sure === v.id ? ' class="hot"' : ''}>${sure === v.id ? 'Really remove?' : 'Remove'}</button></p></div></li>`; }).join('') || '<li class="none">Nothing saved yet. Save the one you are building, and it shows up here with its picture.</li>';
}
/** "Mudgate" gives "Mudgate 2", and so on past any that are taken. */
function nextName(n) { const had = new Set(shelf().map(q => q.n)), m = / (\d+)$/.exec(n), base = m ? n.slice(0, m.index) : n; let i = m ? +m[1] + 1 : 2; while (had.has(cleanTown(`${base.slice(0, 28)} ${i}`))) i++; return cleanTown(`${base.slice(0, 28)} ${i}`); }
/** Keeps the estate as it is now beside the one that goes on changing. */
function saveCopy(name) { const q = entryOf(env), a = about(env); if (!q) return putOnShelf(name); saveNow(); const e = shelve(env, planText(), a.seed, name || nextName(q.n), snapshot()); if (!e) return; toast(e.n + ' is saved', `It stays as it is now. You are still building ${q.n}.`); note(7, { len: 0.8, vol: 0.12 }); drawShelf(); }
/** The Save button: names the estate the first time, and after that makes sure of it. */
function saveEstate() { if (worldBusy) return; wake(); const q = visiting ? null : entryOf(env); if (!q) return putOnShelf(); saveNow(); setPic(q.id, snapshot()); toast(q.n + ' is saved', 'It also saves itself as you build.'); note(9, { len: 0.5, vol: 0.09 }); if (!$('shelf').hidden) drawShelf(); }
function openEstates() { sure = renaming = null; $('sh-msg').textContent = ''; openSheet('shelf'); drawShelf(); }
function drawSave() { const q = visiting ? null : entryOf(env); $('savebtn').title = q ? `${q.n} is saved (Ctrl S)` : 'Save this estate (Ctrl S)'; $('savebtn').classList.toggle('done', !!q); }
/** Every saved estate as one file, to keep or to open in another browser. */
function savesOut() { const l = shelf(); if (l.length) saveFile('unreal-estates.json', new Blob([JSON.stringify({ unrealEstate: 1, estates: l.map(({ n, w, t, s, at }) => ({ n, w, t, s, at })) })], { type: 'application/json' }), plural(l.length, 'estate')); }
function savesIn(text) {
  let l = null; try { const j = JSON.parse(text); l = Array.isArray(j.estates) ? j.estates : null; } catch (e) { const p = findPlan(text); if (p) l = [{ n: p.name, t: /UE1[\w.-]+/.exec(text)[0].replace(/\.[sn][\w-]*/g, ''), s: p.seed }]; } if (!l) return toast('That is not a file of estates', 'Choose one that was saved from here.');
  const had = new Set(shelf().map(q => q.t)); let n = 0, bad = 0, full = false; for (const q of l.slice(0, SHELF_MAX)) { const p = q && typeof q.t === 'string' && readPlan(q.t); if (!p) { bad++; continue; } if (had.has(q.t)) continue; const seed = Number.isInteger(q.s) ? q.s & 4095 : textSeed(p); if (!shelve(p.env, q.t, seed, cleanTown(q.n || '') || nameFor(p.env, seed), miniPlan(p))) { full = true; break; } had.add(q.t); n++; }
  drawShelf(); if (!full) toast(n ? `${plural(n, 'estate')} added` : 'Nothing new in that file', bad ? `${plural(bad, 'entry', 'entries')} could not be read.` : n ? 'They are with the others now.' : 'You have them all already.');
}
/** The game used to live on another site, and a browser keeps each site's saves apart. The old page sends them along
 *  after a # (see the README): estates, the ones being built, and what has been opened. Anyone could write such a link,
 *  so nothing is taken as it comes, nothing here is replaced, and the same bundle is only unpacked once. */
function moveIn(hash) {
  const m = /^#move=([\w-]+)$/.exec(hash); if (!m) return 0; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* fine */ }
  let j = null, h = 7; for (const c of m[1]) h = (h * 31 + c.charCodeAt(0)) >>> 0; if (kept('moved', 0) === h) return 0; try { j = JSON.parse(unb64(m[1])); } catch (e) { return 0; } if (!j || j.unrealEstate !== 1) return 0;
  const list = v => Array.isArray(v) ? v.slice(0, 400) : [], had = new Map(shelf().map(q => [q.t, q.id])); let n = 0;
  for (const q of list(j.estates).slice(0, SHELF_MAX + 5).reverse()) {
    let p = null; try { p = q && typeof q.t === 'string' && readPlan(q.t); } catch (e) { /* not a plan */ } if (!p) continue; const seed = Number.isInteger(q.s) ? q.s & 4095 : textSeed(p); let id = had.get(q.t);
    if (!id) { const e = shelve(p.env, q.t, seed, cleanTown(q.n || '') || nameFor(p.env, seed), miniPlan(p)); if (!e) break; id = e.id; had.set(q.t, id); n++; }
    try { const k = SAVE + WORLDS[p.env].id; if (q.on && !localStorage.getItem(k)) { localStorage.setItem(k, q.t); towns[p.env] = { id, seed, mine: true }; keepTowns(); } } catch (e) { /* it is still on the shelf */ }
  }
  for (const k in life.n) { const v = j.n && j.n[k]; if (Number.isFinite(v)) life.n[k] = Math.max(life.n[k], Math.floor(clamp(v, 0, 1e6))); } if (Number.isFinite(j.mins)) life.mins = Math.max(life.mins, clamp(j.mins, 0, 1e5));
  for (const id of list(j.open)) if (LOCKED.some(k => k.id === id) && !life.open.includes(id)) life.open.push(id); keepLife();
  for (const i of list(j.secrets)) if (Number.isInteger(i) && SECRETS[i]) earned.add(i); keep('secrets', [...earned]);
  for (const o of list(j.found)) if (typeof o === 'string' && ODDN[+o[0]] && Object.hasOwn(ODDN[+o[0]], o.slice(1))) found.add(o); keep('found', [...found]);
  try { if (localStorage.getItem(SAVE + 'last') === null && WORLDS[j.last]) localStorage.setItem(SAVE + 'last', String(j.last | 0)); } catch (e) { /* fine */ }
  keep('moved', h); return n;
}
function wireSaves() {
  $('savebtn').onclick = saveEstate; $('loadbtn').onclick = openEstates; $('sh-worlds').onclick = e => { const b = e.target.closest('[data-w]'); if (b) { shelfOf = +b.dataset.w; drawShelf(); } }; $('sh-out').onclick = savesOut; $('sh-in').onclick = () => $('sh-file').click();
  $('sh-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 8e6) return toast('That file is too big'); savesIn(await f.text()); }; drawSave();
}
function renameTown(id, n) { n = cleanTown(n); if (n) onShelf(l => { const q = l.find(v => v.id === id); if (q) q.n = n; }); renaming = null; drawShelf(); drawName(); }
function binTown(id) { onShelf(l => { const i = l.findIndex(v => v.id === id); if (i >= 0) l.splice(i, 1); }); try { localStorage.removeItem(SAVE + 'pic-' + id); } catch (e) { /* fine */ } towns.forEach(a => { if (a && a.id === id) { delete a.id; a.mine = true; } }); keepTowns(); sure = null; drawShelf(); drawName(); }
function wireShelf() {
  $('sh-add').onclick = () => { wake(); (!visiting && entryOf(env) ? saveCopy : putOnShelf)(cleanTown($('sh-name').value)); }; $('sh-name').onkeydown = e => { if (e.key === 'Enter') $('sh-add').click(); };
  $('shelflist').onclick = e => { const b = e.target.closest('[data-do]'), li = e.target.closest('li'); if (!b) return; wake(); const id = li.dataset.id, k = b.dataset.do; if (k !== 'bin') sure = null; if (k === 'open') openTown(id); if (k === 'rename') { renaming = id; drawShelf(); const i = $('shelflist').querySelector('.ren'); i.focus(); i.select(); } if (k === 'named') renameTown(id, li.querySelector('.ren').value); if (k === 'share') { const q = shelf().find(v => v.id === id); if (q) copyText(entryShare(q), 'Plan of ' + q.n); } if (k === 'bin') { if (sure === id) binTown(id); else { sure = id; drawShelf(); } } };
  $('shelflist').onkeydown = e => { if (e.target.className === 'ren') { if (e.key === 'Enter') renameTown(e.target.closest('li').dataset.id, e.target.value); if (e.key === 'Escape') { renaming = null; drawShelf(); } e.stopPropagation(); } };
  $('sh-visit').onclick = () => { wake(); const p = findPlan($('sh-code').value); if (!p) { $('sh-msg').textContent = 'That is not a town plan. Paste the whole line, starting with UE1.'; return; } $('sh-code').value = ''; $('sh-msg').textContent = ''; visit(p); }; $('v-home').onclick = goHome; $('v-keep').onclick = () => { wake(); keepVisit(); };
}
