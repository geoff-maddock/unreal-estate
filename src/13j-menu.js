// ---------------------------------------------------------------- right-click on anything
// A small menu beside the pointer for whatever is under it: a house, a floor, a
// prop or a secret piece. It stays open while you try things. On a touch screen
// a long press opens it, and takes back what the press had just painted.
let pop = null, whole = true;
/** What is under a point, for the menu. */
function whatIs(px, py) {
  const p = pickProp(px, py); if (p) return { prop: p }; const T = tripAt(px, py), h = pick(px, py), O = T || h && grown[h.c] && grown[h.c].trip; if (O) return { c: O.root, L: land[O.root] }; if (!h) return null; if (h.face === 'floor' || h.earth) return { c: h.c, floor: true }; return { c: h.c, L: h.L, face: h.face === 'top' ? 4 : h.face === 'under' ? undefined : h.face };
}
/** The hatchling on a cell, if there is one. */
const eggOn = c => { const w = wards[c] && !housed(c) && wards[c].items.find(q => q.k === 'hatch'); return w || null; };
function openPop(px, py) { const t = whatIs(px, py); closeSheets(); if (!t) return closePop(); pop = { ...t, px, py }; drawPop(true); note(5, { len: 0.12, vol: 0.05 }); }
function closePop() { if (!pop) return; pop = null; $('pop').hidden = true; }
const oneOf = (k, n, on, x = '') => `<button data-do="${k}"${on === undefined ? '' : ` aria-pressed="${on}"`}${x}>${n}</button>`;
const swatchRow = (cs, on) => `<div class="sw" role="group" aria-label="Colour">${cs.map((c, i) => `<button data-do="colour:${i}" aria-pressed="${i === on}" aria-label="${c.name}" title="${c.name}" style="--w:${c.wall};--r:${c.roof};--g:${c.glow}"><i></i></button>`).join('')}</div>`;
const kindRow = (list, on, first = 'As it comes') => `<div class="chips">${oneOf('kind:0', first, !on)}${list.map(([k, K]) => oneOf('kind:' + k, K.name, k === on, ` title="${K.text}${isOpen(K) ? '' : ' Opens with ' + howTo(K) + '.'}"${isOpen(K) ? '' : ' class="shut"'}`)).join('')}</div>`;
const scopeRow = (a, b) => `<div class="chips scope">${oneOf('whole:0', a, !whole)}${oneOf('whole:1', b, whole)}</div>`;
const makers = b => `<select aria-label="Whose style" data-sel="maker">${makerOptions(b.s, b.t || 0)}</select>`;
/** Every world, and under the last one its factions. */
const makerOptions = (s, t) => WORLDS.map((w, i) => `<option value="${i}"${i === s && !t ? ' selected' : ''}>${w.name}</option>`).join('') + `<optgroup label="Gamma factions">${FACTIONS.slice(1).map((F, i) => `<option value="4.${i + 1}"${s === 4 && t === i + 1 ? ' selected' : ''}>${F.name}</option>`).join('')}</optgroup>`;
const FLOOR_NAMES = () => [['Bare ground', BARE], [label('street'), STREET], [label('liquid'), LIQUID], [label('garden'), GARDEN]];
/** Cells of the same floor that touch each other. */
function stretchOf(c) { const f = ground[c], k = kindAt(c), out = [c], seen = new Set(out); for (let i = 0; i < out.length && out.length < 220; i++) for (const n of CELLS[out[i]].n) if (n >= 0 && !seen.has(n) && !housed(n) && ground[n] === f && kindAt(n) === k && land[n] === land[c]) { seen.add(n); out.push(n); } return out; }
function drawPop(place) {
  const P = $('pop'), t = pop; if (!t) return; let h = '';
  if (t.prop) { const p = t.prop, S = PROPS[p.k], i = SIZE_OF(p.s); if (!props.includes(p)) return closePop(); h = `<b>${S.name}</b>${swatchRow(KITS[S.s].colours, p.h || 0)}${S.words ? `<input data-in="words" maxlength="16" value="${esc(p.t || '')}" aria-label="Words on it">` : ''}${S.pic ? `<div class="chips">${oneOf('pic', 'Choose the picture')}</div>` : ''}<div class="chips">${oneOf('size:-1', 'Smaller', undefined, i ? '' : ' disabled')}${oneOf('size:1', 'Bigger', undefined, i < SIZES.length - 1 ? '' : ' disabled')}${p.i === undefined ? oneOf('turn:-1', 'Turn left') + oneOf('turn:1', 'Turn right') : ''}</div><div class="chips">${oneOf('gone', 'Remove', undefined, ' class="bad"')}</div>`; }
  else if (t.floor) {
    const c = t.c, f = ground[c], k = kindAt(c), tl = FLOOR_TOOL[f === BRIDGE ? LIQUID : f]; const egg = eggOn(c); h = `<b>${egg ? 'Hatchling' : k ? FLOORS[k].name : f === BRIDGE ? 'Bridge' : FLOOR_NAMES().find(q => q[1] === f)[0]}</b>${egg ? `<p class="doing">Left here by a Brood. It stays small unless you take it in.</p><div class="chips">${oneOf('adopt', 'Let it grow up here')}</div>` : ''}${scopeRow('This space', 'The whole stretch')}<div class="chips">${FLOOR_NAMES().map(([n, v]) => oneOf('floor:' + v, n, v === f)).join('')}</div>${tl && f !== BRIDGE ? kindRow(kindsFor(tl), k) : ''}
    <div class="chips">${oneOf('land:1', 'Raise', undefined, land[c] < MAXLAND ? '' : ' disabled')}${oneOf('land:-1', 'Lower', undefined, land[c] ? '' : ' disabled')}${f === LIQUID ? '' : oneOf('build', 'Build here') + oneOf('prop', 'Put a prop here')}</div>`;
  } else {
    const b = blocks[t.c][t.L]; if (!b) return closePop(); if (b.x !== undefined) h = `<b>${SECRETS[b.x].name}</b>${swatchRow(KITS[b.s].colours, b.c)}<div class="chips">${oneOf('gone', 'Remove', undefined, ' class="bad"')}</div>`;
    else { const low = t.L === land[t.c], pinnedHere = b.p && b.p[t.face] !== undefined; h = `<b>${b.m ? FORMS[formOf(b.m)].name : b.k ? HOUSES[b.k].name : b.t ? FACTIONS[b.t].name : 'House'}, ${low ? 'ground floor' : 'storey ' + (t.L - land[t.c] + 1)}</b>${b.m && grown[t.c] && doing(grown[t.c]) ? `<p class="doing">${doing(grown[t.c])}</p>` : ''}${scopeRow('This piece', 'The whole house')}${swatchRow(kitOf(b).colours, b.c)}<div class="chips">${makers(b)}${oneOf('mine', 'Use my brush', undefined, ` title="${hands().colours[color].name}, as set in the panel"`)}</div>${kindRow(kindsFor('build'), b.k || 0)}
    <div class="chips">${t.face === undefined ? '' : oneOf('next', t.face === 4 ? 'Next roof' : 'Next window')}${pinnedHere ? oneOf('free', 'Let it choose') : ''}${oneOf('up', 'Add a storey')}${low && !b.k ? oneOf('way', b.o ? 'Close the way through' : 'Open a way through') : low && b.o ? oneOf('way', 'Close the way through') : ''}${oneOf('alter', 'Transform it all', undefined, ` title="${WAYS.turn[1]}"`)}${oneOf('mutate', b.m ? 'Mutate it further' : 'Mutate it', undefined, ` title="Would be a ${FORMS[sizeUp(structureOf(t.c)).form].name}. ${WAYS.mutate[1]}"`)}${b.m ? oneOf('settle', 'Settle it down') + oneOf('hush', hushOf(b.m) ? 'Let it loose' : 'Keep it to itself', undefined, ' title="Whether it takes any notice of what is around it"') : ''}${oneOf('copy', 'Copy the house')}${oneOf('take', 'Pick up this brush')}${oneOf('gone', 'Remove', undefined, ' class="bad"')}</div>`; }
  }
  P.innerHTML = h; P.hidden = false; if (place || innerWidth < 700) { const r = P.getBoundingClientRect(), dock = $('dock').getBoundingClientRect().top; if (innerWidth < 700) { P.style.left = '8px'; P.style.top = Math.max(8, dock - r.height - 8) + 'px'; } else { P.style.left = clamp(t.px + 18 + r.width > innerWidth - 8 ? t.px - r.width - 18 : t.px + 18, 8, innerWidth - r.width - 8) + 'px'; const floor_ = dock - r.height - 10; P.style.top = clamp(t.py - 30, 8, Math.max(8, floor_ >= 60 ? floor_ : innerHeight - r.height - 8)) + 'px'; } }
}
/** Where the outline goes while the menu is open. */
const popHint = () => pop.prop ? { ring: [pop.prop.x, propY(pop.prop) + 0.03, pop.prop.z, PROPS[pop.prop.k].r * pop.prop.s * 1.15] } : { c: pop.c, L: pop.floor ? -1 : pop.L, face: pop.floor || pop.face === 4 ? undefined : pop.face };
function popAct(what) {
  const t = pop, [k, v] = what.split(':'), n = +v; if (!t) return; wake(); if (k === 'pic') return openPics(t.prop); if (k === 'whole') { whole = !!n; return drawPop(); } stroke = []; let shut = false;
  if (t.prop) {
    const p = t.prop, put = d => { const q = { ...p, ...d }; setProps(props.map(o => o === p ? q : o)); if (chosen === p) chosen = q; t.prop = q; }; if (k === 'colour') put({ h: n }); if (k === 'size') put({ s: SIZES[clamp(SIZE_OF(p.s) + n, 0, SIZES.length - 1)] }); if (k === 'turn') put({ a: turned(p.a, n) }); if (k === 'gone') { takeAway(p); shut = true; } else note(4 + n, { len: 0.2, vol: 0.07 });
  } else if (t.floor) {
    const list = whole ? stretchOf(t.c) : [t.c], f = ground[t.c]; if (k === 'floor') for (const c of list) { const g = ground[c], to = n === STREET && (g === LIQUID || g === BRIDGE) ? BRIDGE : n; if (to !== g) { setAt(c, -1, to); if (to !== BRIDGE) setAt(c, -4, 0); } }
    if (k === 'kind') { if (n && !isOpen(FLOORS[n])) { stroke = null; toast(FLOORS[n].name + ' is not open yet', howTo(FLOORS[n])); return; } for (const c of list) pave(c, f, n); }
    if (k === 'adopt') { const w = eggOn(t.c); if (w) { const q = w.look; setAt(t.c, land[t.c], { ...newBlock(q.s, q.c), ...(q.t ? { t: q.t } : {}) }); burst(CELLS[t.c].x, land[t.c] * H + 0.4, CELLS[t.c].z, inksOf(q).glow, 16, 1.2); toast('It has moved in', 'An ordinary house now, near enough.'); shut = true; } }
    if (k === 'land') { const was = land[t.c]; shape(list, clamp(was + n, 0, MAXLAND)); } if (k === 'build') { act({ c: t.c, L: land[t.c] }, 'build'); shut = true; }
    if (k === 'prop') { stroke = null; const c = CELLS[t.c]; closePop(); setTool('prop'); if (props.length < MAXP) { const x = snapX(c.x), z = snapX(c.z), q = propPick[kit], m = { k: q, h: color, s: SIZES[propSize], b: now(), c: t.c, x, z, a: faceMe(), ...firstText(q) }; stroke = []; setProps([...props, m]); chosen = m; endStroke(); drawPropBar(); } return; }
    note(3 + (n || 0), { len: 0.3, vol: 0.09 });
  } else {
    const { c, L } = t, b = blocks[c][L], q = CELLS[c], col = i => blocks[i].map((x, l) => [i, l, x]).filter(a => a[2] && a[2].x === undefined), list = whole && b.x === undefined ? houseOf(c).flatMap(col) : [[c, L, b]], put = f => list.forEach(([i, l, x]) => { const y = f({ ...x }); if (JSON.stringify(y) !== JSON.stringify(x)) setAt(i, l, { ...y, b: now() }); });
    if (k === 'colour') put(x => ({ ...x, c: n })); if (k === 'kind') { if (n && !isOpen(HOUSES[n])) { stroke = null; toast(HOUSES[n].name + ' is not open yet', howTo(HOUSES[n])); return; } put(x => { delete x.k; if (n) x.k = n; return x; }); }
    if (k === 'maker') { const [s, f] = v.split('.').map(Number); put(x => { if (x.s !== s) delete x.p; delete x.t; x.s = s; if (f) x.t = f; return x; }); } if (k === 'mine') put(x => dressed(x)); if (k === 'next' && !swapFace(c, L, t.face)) toast('That one is staying as it is'); if (k === 'free') letGo(c, L, t.face);
    if (k === 'up') { const top = blocks[c].length; if (top < MAXL) { const y = { ...blocks[c][top - 1] }; if (y.x === undefined) { delete y.p; delete y.o; if (y.m && !(grown[c] && grown[c].lift)) delete y.m; setAt(c, top, { ...y, q: seq++, b: now() }); } } else toast('That is as high as it goes'); } if (k === 'way') openUp(c);
    if (k === 'hush') { const S = grown[c] ? grown[c].cells : [c], on = !hushOf(b.m); for (const [i, l, x] of partsOf(S)) if (x.m) setAt(i, l, { ...x, m: x.m ^ HUSH }); toast(on ? 'It keeps to itself now' : 'It is loose', on ? 'Nothing around it is any of its business.' : 'It will take an interest in the neighbours.'); }
    if (k === 'alter' || k === 'mutate' || k === 'settle') { const S = structureOf(c); (k === 'alter' ? transform : k === 'mutate' ? mutate : settleDown)(S); endStroke(); if (blocks[c][L]) drawPop(); else closePop(); return; }
    if (k === 'copy') { stroke = null; closePop(); copying = 'house'; pickHouse(c); setTool('copy'); toast('Copied', 'Click where the copy should go. R turns it.'); return; }
    if (k === 'take') { stroke = null; kit = b.s; tribe = b.t || 0; color = b.c; if (!b.k || isOpen(HOUSES[b.k])) choose('build', b.k || 0); closePop(); tool = 'build'; drawPanel(); note(color, { len: 0.3, vol: 0.08 }); return; }
    if (k === 'gone') { list.forEach(([i, l]) => { setAt(i, l, null); }); burst(q.x, L * H + 0.4, q.z, kitOf(b).colours[b.c].wall, 18, 1.4); note(-2, { len: 0.22, vol: 0.12 }); shut = true; } else { note(L + 4, { len: 0.25, vol: 0.09 }); }
  }
  endStroke(); if (shut) closePop(); else drawPop();
}
/** A block with the look of the brush in hand, keeping its place and its openings. */
function dressed(x, k = kindIn('repaint')) { const y = { ...x, s: kit, c: color }; delete y.t; if (kit === 4 && tribe) y.t = tribe; if (k >= 0) { delete y.k; if (k) y.k = k; } if (kit !== x.s) delete y.p; return y; }
/** Takes away whatever is under a point. */
function removeAt(px, py) { const t = tool; tool = 'erase'; stroke = []; const p = pickProp(px, py), a = p ? null : aim(pick(px, py)); if (p) takeAway(p); else if (a) act(a); endStroke(); tool = t; }
function wirePop() {
  const P = $('pop'); P.onclick = e => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) popAct(b.dataset.do); }; P.onchange = e => { if (e.target.dataset.sel === 'maker') popAct('maker:' + e.target.value); if (e.target.dataset.in === 'words' && pop && pop.prop) { stroke = []; const p = pop.prop, q = { ...p, t: plainWords(e.target.value) }; setProps(props.map(o => o === p ? q : o)); pop.prop = q; endStroke(); } };
  P.onkeydown = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.target.blur(); if (e.key === 'Escape') { closePop(); e.stopPropagation(); } }; P.oncontextmenu = e => e.preventDefault();
}
// ---- the long press
let press = 0; const holdOff = () => { clearTimeout(press); press = 0; };
function holdOn(x, y) { holdOff(); press = setTimeout(() => { press = 0; if (mode !== 'paint' && mode !== 'poke') return; const s = stroke; stroke = null; wayAt = null; if (s) s.reverse().forEach(q => setAt(q[0], q[1], q[2], false)); painting = false; drag = null; carry = null; chosen = null; mode = 'held'; if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { /* no matter */ } openPop(x, y); }, 480); }
