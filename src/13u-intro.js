// ---------------------------------------------------------------- the intro: a tour of the five worlds, then a first plot
// Two parts. The tour is a card over the real thing: each page goes to that world.
// The lesson is seven small steps on an empty plot. The plot is a visit, like
// somebody else's town, so nothing saved is touched until the player keeps it.
// A step is done when the town says so, wherever they did it; the glowing marks are
// only a suggestion, and "Do it for me" does the step with the same tools.
const intro = { at: '', page: 0, step: 0, base: null, row: null, queue: [], next: 0, look: 0, doneAt: 0, drift: 0, hourTo: null, fresh: false, demo: false };
const LESS_MOTION = matchMedia('(prefers-reduced-motion: reduce)'), touchy_ = () => matchMedia('(pointer: coarse)').matches, introShow = () => /tour|wait|end/.test(intro.at), tapWord = big => touchy_() ? (big ? 'Tap' : 'tap') : big ? 'Click' : 'click';
/** What each world is, and three things to look out for: a prop by its name, a brush by its number's name, or the world's own house. */
const TOUR = [
  { say: 'Hell, with planning permission. Black stone and red roofs above a sea of fire, and lava where you would expect a river.', see: [['house', 'Crooked houses'], ['prop', 'Lava fountain'], ['prop', 'Brazier']] },
  { say: 'A megacity that never switches itself off. Neon towers over wet streets, with noodle carts below and traffic going by overhead.', see: [['house', 'Neon towers'], ['prop', 'Noodle cart'], ['prop', 'Hover bike']] },
  { say: 'A living planet that grows its own houses. Mushroom roofs, glowing pools, and a garden that has opinions.', see: [['house', 'Grown houses'], ['prop', 'Glow stalk'], ['prop', 'Tide pool']] },
  { say: 'A dimension that has heard of houses and got them slightly wrong. Stripes, stairs on the outside, and doors that lead somewhere else.', see: [['house', 'Wrong houses'], ['prop', 'Door to elsewhere'], ['prop', 'Moon on a stick']] },
  { say: 'A dungeon with a starship crashed into it. Six factions, loose magic, and a great many things growing in tanks.', see: [['house', 'Dungeon towers'], ['prop', 'Treasure chest'], ['prop', 'Portal']] },
];
const HOME_WORDS = ['somewhere warm', 'somewhere loud', 'somewhere damp', 'somewhere stripy', 'somewhere with loot'];
// ---- where the lesson suggests building
/** Four cells in a row across the view, the four in front of them for a street, and the four over the road. */
function lessonRow() {
  const y = 0.75, right = [Math.cos(y), -Math.sin(y)], front = [Math.sin(y), Math.cos(y)], to = (c, d) => { let b = 0; for (let i = 1; i < 4; i++) if (CELLS[c].e[i].nx * d[0] + CELLS[c].e[i].nz * d[1] > CELLS[c].e[b].nx * d[0] + CELLS[c].e[b].nz * d[1]) b = i; return CELLS[c].n[b]; };
  let best = null, least = 1e9; for (const s of CELLS) {
    if (Math.hypot(s.x, s.z) > 6) continue; const row = [s.id]; for (let i = 0; i < 3 && row[i] >= 0; i++) row.push(to(row[i], right)); if (row.includes(-1)) continue; const road = row.map(c => to(c, front)); if (road.includes(-1)) continue; const over = road.map(c => to(c, front)), all = new Set([...row, ...road, ...over]); if (all.size < 12 || all.has(-1)) continue;
    const q = row.map(c => CELLS[c]), along = q.map(c => c.x * front[0] + c.z * front[1]), mid = road.map(c => CELLS[c]), off = Math.hypot((mid[1].x + mid[2].x) / 2, (mid[1].z + mid[2].z) / 2), score = (Math.max(...along) - Math.min(...along)) * 2 + off * 0.5; if (score < least) { least = score; best = { row, road, over }; }
  } return best;
}
const homes_ = () => CELLS.filter(c => housed(c.id)).map(c => c.id), countGround = (...f) => { let n = 0; for (let i = 0; i < N; i++) if (f.includes(ground[i])) n++; return n; }, bareBy = (from, not) => [...new Set(from.flatMap(c => CELLS[c].n))].filter(c => c >= 0 && !housed(c) && ground[c] === BARE && land[c] === 0 && !not.includes(c));
const storeys = () => { let n = 0; blocks.forEach((b, c) => b.forEach((q, L) => { if (q && L > land[c]) n++; })); return n; }, looks_ = () => new Set(blocks.flatMap(b => b.filter(Boolean).map(q => q.s + '.' + q.c)));
/** The suggested cells still free, or others beside the houses when the player built elsewhere. */
const roadMarks = () => { const H_ = homes_(), l = intro.row.road.filter(c => ground[c] === BARE && !housed(c)); return l.some(c => CELLS[c].n.some(i => H_.includes(i))) ? l : bareBy(H_, []).slice(0, 4); };
const greenMarks = () => { const l = intro.row.over.filter(c => ground[c] === BARE && !housed(c)).slice(0, 3 - Math.min(2, countGround(GARDEN, LIQUID))); return l.length ? l : bareBy(homes_(), []).slice(0, 3); };
const upMark = () => { const r = intro.row.row, c = housed(r[1]) ? r[1] : homes_()[0]; return c === undefined ? [] : [{ c, L: heightOf(c) }]; };
const nextDoor = () => { const c = intro.row.row[3]; if (!housed(c) && ground[c] === BARE) return [{ c, L: land[c] }]; const o = bareBy(homes_(), [])[0]; return o === undefined ? [] : [{ c: o, L: land[o] }]; };
/** ok says when a step is done, marks where to do it, cue which control to point at, and demo is what "Do it for me" does. */
const LESSON = [
  { t: 'Put up a house', tool: 'build', say: () => `${tapWord(true)} a glowing patch, or drag across all three. Pieces that touch join up by themselves.`, yes: 'They share walls and a roof.', ok: () => homes_().length >= 3, marks: () => intro.row.row.slice(0, 3).filter(c => !housed(c)).map(c => ({ c, L: land[c] })), demo: () => intro.row.row.slice(0, 3).filter(c => !housed(c)).map(c => () => lay_({ c, L: land[c] })) },
  { t: 'Build it higher', tool: 'build', say: () => `${tapWord(true)} the roof to add a floor. Add two.`, yes: 'The roof moves up and out of your way.', ok: () => storeys() >= intro.base.up + 2, marks: upMark, demo: () => [0, 1].map(() => () => upMark().forEach(lay_)) },
  { t: 'Next door, in another colour', tool: 'build', say: () => color === intro.base.color ? 'Pick another colour from the little houses in the panel.' : `Now ${tapWord()} the patch beside your house.`, yes: 'Two owners, one terrace.', ok: () => [...looks_()].some(l => !intro.base.looks.has(l)), marks: () => color === intro.base.color ? [] : nextDoor(), cue: () => color === intro.base.color && !$('sub').hidden && $('swatches'), demo: () => [() => { color = unlike(intro.base.color); drawPanel(); note(color, { vol: 0.07, len: 0.3 }); }, () => nextDoor().forEach(lay_)] },
  { t: 'Look round it', say: () => touchy_() ? 'Turn the view with two fingers, or with the two arrows at the side. Pinch to zoom.' : 'Drag with the right mouse button to turn the view, or use the two arrows at the side. The wheel zooms.', yes: 'It has a back as well.', ok: () => Math.abs(cam.tyaw - intro.base.yaw) > 0.45 || Math.abs(cam.tpitch - intro.base.pitch) > 0.3, cue: () => $('turn'), demo: () => [() => { cam.tyaw += 0.8; }, () => { cam.tyaw += 0.8; }] },
  { t: 'Give it a street', tool: 'street', say: () => tool === 'street' ? 'Drag along the front of the houses. Doors open onto a street, and somebody moves in.' : 'Choose Street from the tools.', yes: 'There are the front doors.', ok: () => countGround(STREET) >= 4 && homes_().some(c => CELLS[c].n.some(i => i >= 0 && ground[i] === STREET)), marks: () => tool === 'street' ? roadMarks().map(c => ({ c, L: -1 })) : [], demo: () => [() => pick_('street'), ...roadMarks().map(c => () => lay_({ c, L: -1, f: STREET }))] },
  { t: () => ['Something thorny', 'A bit of green', 'Let something grow', 'A bit of green', 'Let something grow'][env], tool: 'garden', say: () => tool === 'garden' ? 'Paint the patches over the road. What is next to what changes both, so try things side by side.' : `Choose ${label('garden')} from the tools.`, yes: 'It suits the place.', ok: () => countGround(GARDEN, LIQUID) >= 3, marks: () => tool === 'garden' ? greenMarks().map(c => ({ c, L: -1 })) : [], demo: () => [() => pick_('garden'), ...intro.row.over.slice(0, 3).filter(c => ground[c] === BARE && !housed(c)).map(c => () => lay_({ c, L: -1, f: GARDEN }))] },
  { t: 'Wait for dark', say: () => 'Slide the hour to the right, all the way into night.', yes: 'And the lights come on.', ok: () => hour >= 0.82, cue: () => $('hour'), demo: () => { intro.hourTo = 0.95; return []; } },
];
/** The colour of this world's eight that looks least like c. */
const unlike = c => { const K = KITS[env].colours, v = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = [...v(K[c].wall), ...v(K[c].roof)]; let b = 0, most = -1; K.forEach((q, i) => { const w = [...v(q.wall), ...v(q.roof)], d = Math.hypot(...a.map((x, j) => x - w[j])); if (d > most) { most = d; b = i; } }); return b; };
const pick_ = t => { tool = t; trayOpen = true; drawPanel(); note(4, { vol: 0.07, len: 0.3 }); };
const lay_ = a => { const t = tool; stroke = []; act(a, a.L >= 0 ? 'build' : a.f === STREET ? 'street' : 'garden'); tool = t; endStroke(); };
// ---- the marks on the ground, and the ring round a control
const markLines = lines_(), markPad = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, fog: false })); markPad.frustumCulled = false; markPad.visible = false; markPad.renderOrder = 4; scene.add(markPad); let markKey = '';
const markRim = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false })), MARK_INK = ['#ffd877', '#7df0ff', '#ffe27a', '#6a22c8', '#ccff5a']; markRim.frustumCulled = false; markRim.visible = false; markRim.renderOrder = 5; scene.add(markRim);
function drawMarks(l) {
  const key = env + JSON.stringify(l); markLines.visible = markPad.visible = markRim.visible = l.length > 0; if (key === markKey) return; markKey = key; if (!l.length) return; const o = [], t = [], e = [];
  for (const { c, L } of l) { const q = CELLS[c], y0 = L < 0 ? land[c] * H + 0.06 : L * H + 0.06, y1 = L < 0 ? y0 : (L + 1) * H, k = p => [mix(p[0], q.x, 0.06), mix(p[1], q.z, 0.06)], P = q.p.map(k); P.forEach((p, i) => { const n = P[(i + 1) % 4]; o.push(p[0], y0, p[1], n[0], y0, n[1]); if (L >= 0) o.push(p[0], y1, p[1], n[0], y1, n[1], p[0], y0, p[1], p[0], y1, p[1]); }); for (const i of [0, 1, 2, 0, 2, 3]) t.push(P[i][0], y0, P[i][1]); const I = q.p.map(p => [mix(p[0], q.x, 0.17), mix(p[1], q.z, 0.17)]); P.forEach((p, i) => { const j = (i + 1) % 4; for (const w of [p, P[j], I[j], p, I[j], I[i]]) e.push(w[0], y0 + 0.01, w[1]); }); }
  for (const [m, a] of [[markLines, o], [markPad, t], [markRim, e]]) { m.geometry.dispose(); m.geometry = new THREE.BufferGeometry(); m.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a), 3)); } for (const m of [markLines, markPad, markRim]) m.material.color.set(MARK_INK[env]);
}
function drawCue(b) {
  const E = $('cue'); if (!b || b.offsetParent === null && getComputedStyle(b).position !== 'fixed') { E.hidden = true; return; } const r = b.getBoundingClientRect(); if (!r.width) { E.hidden = true; return; } const p = 4; E.hidden = false; E.style.transform = `translate(${(r.left - p).toFixed(1)}px,${(r.top - p).toFixed(1)}px)`; E.style.width = r.width + p * 2 + 'px'; E.style.height = r.height + p * 2 + 'px';
}
// ---- the card
const introMode = m => { intro.at = m; document.body.classList.toggle('tour', m === 'tour' || m === 'wait'); document.body.classList.toggle('lesson', m === 'lesson' || m === 'end'); document.body.classList.toggle('over', m === 'end'); $('intro').hidden = !m; if (m !== 'lesson') { drawMarks([]); $('cue').hidden = true; } };
const tourPic = ([k, n]) => { let u = ''; try { u = k === 'house' ? houseThumb(0, env, 0) : propThumb(PROPS.findIndex(p => p.name === n)); } catch (e) { /* words will do */ } return `<li>${u ? `<img alt="" src="${u}">` : ''}<span>${n}</span></li>`; };
function drawIntro() {
  const B = $('in-body'), btn = (id, t, go) => `<button data-in="${id}"${go ? ' class="go"' : ''}>${t}</button>`, had = document.activeElement && document.activeElement.dataset.in; $('in-shut').setAttribute('aria-label', intro.at === 'tour' ? 'Skip the intro' : 'Leave the lesson'); $('in-tabs').hidden = intro.at !== 'tour' || !intro.page;
  if (intro.at === 'tour' && !intro.page) B.innerHTML = `<h2 id="in-title">Welcome to Unreal Estate</h2><p>Build little towns in places nobody should live. Pick a brush and paint: walls, roofs, bridges and doors work themselves out. There is no score to keep and no way to lose.</p><p class="soft">First a look at the five worlds, then your first plot. It takes about two minutes.</p><div class="row">${btn('skip', 'Skip the intro')}${btn('next', 'Show me round', true)}</div>`;
  else if (intro.at === 'tour') {
    const e = intro.page - 1, T = TOUR[e], here = env === e && !worldBusy; $('in-tabs').innerHTML = WORLDS.map((w, i) => `<button data-tour="${i}" aria-pressed="${i === e}">${w.name}</button>`).join(''); { const b = $('in-tabs').children[e]; $('in-tabs').scrollLeft = b.offsetLeft - $('in-tabs').clientWidth / 2 + b.offsetWidth / 2; }
    B.innerHTML = `<div class="two"><div><h2 id="in-title">${WORLDS[e].name}</h2><p>${T.say}</p></div><ul aria-label="Look out for">${here ? T.see.map(tourPic).join('') : T.see.map(([, n]) => `<li><i></i><span>${n}</span></li>`).join('')}</ul></div>${e === 4 ? '<p class="soft">Once you have settled in, any world’s pieces can be used in any other.</p>' : ''}<div class="row">${btn('back', 'Back')}${btn('build', '<span class="lg">Build my first plot here</span><span class="sm">Build here</span>', e === 4)}${e < 4 ? btn('next', `<span class="lg">Next: ${WORLDS[e + 1].name}</span><span class="sm">Next world</span>`, true) : ''}</div>`;
  } else if (intro.at === 'lesson') {
    const S = LESSON[intro.step], t = typeof S.t === 'function' ? S.t() : S.t, yes = intro.doneAt > 0; B.innerHTML = `<div class="run" role="img" aria-label="Step ${intro.step + 1} of ${LESSON.length}">${LESSON.map((_, i) => `<i class="${i < intro.step || i === intro.step && yes ? 'got' : i === intro.step ? 'on' : ''}"></i>`).join('')}</div><h2 id="in-title">${t}</h2><p>${yes ? S.yes : S.say()}</p><div class="row">${yes ? btn('on', 'Next', true) : btn('demo', intro.demo ? 'Watch' : 'Do it for me')}</div>`; if (intro.demo && !yes) B.querySelector('[data-in=demo]').disabled = true;
  } else if (intro.at === 'end') B.innerHTML = `<h2 id="in-title">That is a town</h2><p>${WORLDS[env].name} has its first residents, and they have ${HOME_WORDS[env]} to live. A few things to try next:</p><ul class="tips"><li><b>Change anything.</b> ${touchy_() ? 'Press and hold it' : 'Right-click it'} to see what it can turn into.</li><li><b>Meet the neighbours.</b> When somebody waits at their door with a bubble, they want something built.</li><li><b>Use the other tools.</b> They place props, copy houses, raise hills and swap windows.</li><li><b>Look under the three dots.</b> Whole-town plans, wild starting towns, walking about, and this intro.</li></ul><div class="row">${btn('home', intro.fresh ? 'See a bigger town' : 'Back to my town')}${btn('keep', 'Keep building here', true)}</div>`;
  if (had) { const b = B.querySelector(`[data-in="${had}"]`) || B.querySelector('.go'); if (b && !b.disabled) b.focus({ preventScroll: true }); }
}
// ---- coming and going
function startIntro(page = 0) {
  if (worldBusy || !WORLDS[env]) return; closeSheets(); stopLapse(); stopPhoto(); stopWatch(); stopWalk(); document.body.classList.remove('quiet'); if (!intro.at) intro.drift = cam.drift; asks.open = null; drawAskCard(); chosen = null; intro.page = page; intro.queue = []; introMode('tour'); cam.drift = LESS_MOTION.matches ? 0 : 1; cam.tx = cam.tz = 0; drawIntro(); const b = $('in-body').querySelector('.go'); if (b) b.focus({ preventScroll: true });
}
/** An empty plot of the plain round kind, in this world, with nothing at stake. */
function startLesson() {
  const e = env; intro.fresh = !visiting && (!towns[e] || towns[e].mine === false); const plan = withPlot(0, () => ({ env: e, plot: 0, g: new Array(N).fill(0), b: CELLS.map(() => []), seed: newSeed() })); cam.drift = intro.drift; visit(plan); if (!visiting) return stopIntro(); visiting.starter = true; intro.row = lessonRow(); if (!intro.row) return stopIntro();
  if (way !== 'as') setWay('as'); wideOn = false; for (const k of ['build', 'street', 'garden']) picked[k] = 0; hour = 0.35; $('hour').value = 35; setLight(); Object.assign(cam, { tyaw: 0.75, tpitch: 0.62, tdist: innerWidth < 700 ? 21 : 15, ty: innerWidth < 700 ? 1.9 : 1 }); { const c = CELLS[intro.row.road[1]]; cam.tx = c.x; cam.tz = c.z; }
  introMode('lesson'); drawName(); toStep(0); refreshButtons();
}
function toStep(i) {
  if (i >= LESSON.length) { introMode('end'); keep('intro', 1); cam.drift = LESS_MOTION.matches ? 0 : 1; [0, 4, 7, 12].forEach((n, k) => note(n + 2, { when: k * 0.1, len: 1, vol: 0.1 })); drawIntro(); return; } const S = LESSON[i]; Object.assign(intro, { step: i, doneAt: 0, queue: [], demo: false, hourTo: null, base: { up: storeys(), color, looks: looks_(), yaw: cam.tyaw, pitch: cam.tpitch } });
  if (i === 4) { cam.tyaw = 0.75 + TAU * Math.round((cam.tyaw - 0.75) / TAU); cam.tpitch = 0.62; }
  if (S.tool === 'build') { tool = 'build'; kit = env; trayOpen = true; drawPanel(); } drawIntro();
}
/** Closing it at any point is fine. A plot with something on it stays open, with the choice to keep it. */
function stopIntro() {
  const m = intro.at; if (!m) return; introMode(''); intro.queue = []; intro.hourTo = null; keep('intro', 1); if (m !== 'lesson') { cam.drift = intro.drift; refreshButtons(); } if (visiting && visiting.starter) { if (blockCount || countGround(STREET, GARDEN, LIQUID, BRIDGE)) drawName(); else goHome(); } if (document.activeElement) document.activeElement.blur(); placeSub();
}
function introDo(k) {
  wake(); if (k === 'skip') return stopIntro(); if (k === 'next' || k === 'back') { intro.page = clamp(intro.page + (k === 'next' ? 1 : -1), 0, 5); note(3 + intro.page, { len: 0.5, vol: 0.08 }); return drawIntro(); } if (k === 'build') { introMode('wait'); note(7, { len: 0.8, vol: 0.1 }); return; } if (k === 'on') return toStep(intro.step + 1);
  if (k === 'demo' && !intro.demo) { intro.queue = LESSON[intro.step].demo(); intro.demo = true; intro.next = 0; return drawIntro(); } if (k === 'keep') { introMode(''); cam.drift = intro.drift; refreshButtons(); keepVisit(); return; } if (k === 'home') { introMode(''); cam.drift = intro.drift; refreshButtons(); goHome(); }
}
/** Keys while the intro is up. True when the game should not see them. */
function introKey(k, e) {
  if (k === 'escape') { if (pop) closePop(); else stopIntro(); return true; } if (/^(tab|enter|shift)$/.test(k) || k === ' ' && e.target.tagName === 'BUTTON') return true; if (intro.at === 'lesson') { if (e.metaKey || e.ctrlKey) return !/^[zy]$/.test(k); return !/^([1-6]|\[|\]|x|delete|backspace|[wasdqe]|arrow\w+| )$/.test(k); }
  if (intro.at === 'tour') { if (k === 'arrowright' && intro.page < 5) introDo('next'); if (k === 'arrowleft' && intro.page) introDo('back'); if (/^( |arrow)/.test(k)) e.preventDefault(); } keys.clear(); return !(e.metaKey || e.ctrlKey) || /^[so]$/.test(k);
}
function stepIntro(dt, t) {
  if (!intro.at) return; if (intro.at === 'tour' || intro.at === 'wait') { const e = intro.page - 1; if (worldBusy) return; if (e >= 0 && env !== e) { enterWorld(e); return; } if (intro.at === 'wait') return startLesson(); if (e >= 0 && $('in-body').querySelector('li i')) drawIntro(); return; }
  if (!visiting || !visiting.starter) return introMode(''); if (intro.at !== 'lesson') return; const S = LESSON[intro.step];
  if (intro.hourTo !== null) { hour = Math.min(intro.hourTo, hour + dt * 0.28); $('hour').value = hour * 100; setLight(); if (hour >= intro.hourTo) intro.hourTo = null; } if (intro.queue.length && t > intro.next) { intro.next = t + 0.28; intro.queue.shift()(); }
  const key = tool + color + $('sub').hidden; if (!intro.doneAt && key !== intro.key) { intro.key = key; if (!intro.demo) drawIntro(); }
  if (!intro.doneAt && t > intro.look) { intro.look = t + 0.12; if (!painting && !intro.queue.length && intro.hourTo === null && S.ok()) { intro.doneAt = t; [0, 4, 7].forEach((n, i) => note(n + 5, { when: i * 0.07, len: 0.7, vol: 0.09 })); drawIntro(); } else if (intro.demo && !intro.queue.length && intro.hourTo === null) { intro.demo = false; drawIntro(); } }
  if (intro.doneAt && t > intro.doneAt + 2.6) return toStep(intro.step + 1); const on = !intro.doneAt && !intro.demo; drawMarks(on && S.marks ? S.marks() : []); const beat = LESS_MOTION.matches ? 0.7 : 0.5 + 0.5 * Math.sin(t * 4.2); markLines.material.opacity = 0.55 + 0.45 * beat; markPad.material.opacity = 0.14 + 0.24 * beat; markRim.material.opacity = 0.6 + 0.4 * beat; drawCue(!on ? null : S.tool && tool !== S.tool ? $('tool-' + S.tool) : S.tool === 'build' && S.cue && $('sub').hidden ? $('tool-build') : S.cue ? S.cue() : null);
}
/** The first time anyone comes, and never on top of a town somebody sent them. */
const introDue = () => !kept('intro', null) && (isNew || !!kept('intro-due', null));
function wireIntro() { $('in-body').onclick = e => { const b = e.target.closest('[data-in]'); if (b) introDo(b.dataset.in); }; $('in-tabs').onclick = e => { const b = e.target.closest('[data-tour]'); if (b) { intro.page = +b.dataset.tour + 1; wake(); note(4 + intro.page, { len: 0.4, vol: 0.07 }); drawIntro(); } }; $('in-shut').onclick = stopIntro; $('introbtn').onclick = $('in-help').onclick = () => { wake(); startIntro(); }; }
