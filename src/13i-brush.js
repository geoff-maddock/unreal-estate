// ---------------------------------------------------------------- what is on the brush
// Every tool that builds or paints has a brush. "As it comes" is what the world
// does by itself; the rest are the kinds in 06j. Some kinds open by themselves
// once you have done something, or have simply been here long enough.
const picked = { build: 0, repaint: -1, street: 0, liquid: 0, garden: 0 };
{ const p = kept('brush', null); if (p) for (const k in picked) if (Number.isInteger(p[k])) picked[k] = p[k]; }
let wideOn = false, trayOpen = kept('tray', innerHeight > 440);
const FLOOR_TOOL = { [STREET]: 'street', [LIQUID]: 'liquid', [GARDEN]: 'garden' };
/** The kinds a tool can use, as [number, kind]. */
const kindsFor = t => t === 'build' || t === 'repaint' ? HOUSES.map((h, i) => [i, h]).slice(1) : FLOORS.map((f, i) => [i, f]).slice(1).filter(([, f]) => f.f === TOOLS[t] && (f.w === undefined || f.w === env || f.w === kit)).sort((a, b) => (b[1].w === env) - (a[1].w === env));
const hasKinds = t => t in picked;
/** The kind in hand for a tool, if it is still one that can be used. */
const kindIn = t => { const k = picked[t]; if (k <= 0) return k; const K = t === 'build' || t === 'repaint' ? HOUSES[k] : FLOORS[k]; return K && (K.f === undefined || K.f === TOOLS[t]) && isOpen(K) ? k : 0; };
function choose(t, k) { picked[t] = k; keep('brush', picked); }

// ---- opening things: do the deed, or stay a while
const DEEDS = { built: 'pieces built', streets: 'streets painted', water: 'stretches of water painted', gardens: 'gardens planted', bridges: 'bridges made', tall: 'storeys in one tower', odd: 'oddities or secrets found', worlds: 'worlds built in' };
const life = { n: { built: 0, streets: 0, water: 0, gardens: 0, bridges: 0, tall: 0, odd: 0, worlds: 0 }, seen: [], mins: 0, open: [], all: false, ...(kept('life', null) || {}) };
const isNew = !kept('life', null), keepLife = () => keep('life', life), LOCKED = [...HOUSES.slice(1), ...FLOORS.slice(1)].filter(k => k.need);
const done = k => life.all || life.n[k.need[0]] >= k.need[1] || life.mins >= k.mins, isOpen = k => !k.need || life.all || life.open.includes(k.id);
const howTo = k => `${Math.min(life.n[k.need[0]], k.need[1])} of ${k.need[1]} ${DEEDS[k.need[0]]}, or ${Math.max(1, Math.ceil(k.mins - life.mins))} more ${Math.ceil(k.mins - life.mins) > 1 ? 'minutes' : 'minute'} here`;
/** Opens whatever has been earned. Quiet for things a returning player had coming. */
function openUpBrushes(quiet) {
  const l = life.n; l.odd = Math.max(l.odd, found.size + earned.size); let any = false;
  for (const k of LOCKED) if (!life.open.includes(k.id) && done(k)) { life.open.push(k.id); any = true; if (!quiet) { toast('New brush: ' + k.name, k.text); [0, 4, 7, 12].forEach((n, i) => note(n + 2, { when: 0.1 + i * 0.09, len: 0.9, vol: 0.1 })); } }
  if (any) { keepLife(); if (!quiet) drawTray(); } return any;
}
/** Counts what one stroke did. Undoing it later does not take the credit away. */
function countDeeds(s) {
  const l = life.n; let tall = 0; for (const [c, L, was, val] of s) { if (L >= 0 && val && !was) { l.built++; tall = Math.max(tall, tallOf(c)); if (!life.seen.includes(env)) { life.seen.push(env); l.worlds = life.seen.length; } } if (L === -1 && val !== was) { if (val === STREET) l.streets++; if (val === LIQUID) l.water++; if (val === GARDEN) l.gardens++; if (val === BRIDGE) l.bridges++; } }
  l.tall = Math.max(l.tall, tall); openUpBrushes(); keepLife();
}
/** Somebody who was here before brushes had locks starts with what their towns are worth. */
function firstCount() {
  if (!isNew) return; for (let e = 0; e < 5; e++) { const p = towns[e] && towns[e].mine && loadSaved(e); if (!p) continue; let n = 0; p.b.forEach((c, i) => { const h = c.filter(Boolean).length; n += h; life.n.tall = Math.max(life.n.tall, h); const f = p.g[i]; if (f === STREET) life.n.streets++; if (f === LIQUID) life.n.water++; if (f === GARDEN) life.n.gardens++; if (f === BRIDGE) life.n.bridges++; }); life.n.built += n; if (n) { life.seen.push(e); life.n.worlds = life.seen.length; } }
  openUpBrushes(true); keepLife();
}
let touchedAt = -1e9, clockAt = 0; for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, () => { touchedAt = performance.now(); }, { passive: true, capture: true });
/** Minutes only count while somebody is there. */
function stepClock(dt) { if (performance.now() - touchedAt > 60000) return; life.mins += dt / 60; if (life.mins < clockAt) return; clockAt = Math.floor(life.mins * 4 + 1) / 4; openUpBrushes(); keepLife(); }

// ---- pictures of kinds
/** Runs something on an empty plot, then puts the town back as it was. */
function onBareGround(f) {
  const was = [wards, grown, ground, blocks, floor, court, land, stairs, kinds, moodK, moodS, creepK, creepS, turf, bends, gBorn, oddities, fires], ps = new Map(propsOn); wards = new Array(N).fill(null); grown = new Array(N).fill(null); ground = new Uint8Array(N); blocks = Array.from({ length: N }, () => []); floor = new Uint8Array(N); court = new Uint8Array(N); land = new Uint8Array(N); stairs = new Int8Array(N).fill(-1); kinds = new Uint8Array(N); moodK = new Array(N).fill(null); moodS = new Float32Array(N); creepK = new Int8Array(N).fill(-1); creepS = new Float32Array(N); turf = new Uint8Array(N); bends = []; gBorn = new Float32Array(N).fill(-99); oddities = new Set(); fires = []; propsOn.clear(); const M = new Map(merged); merged.clear();
  try { return f(); } finally { [wards, grown, ground, blocks, floor, court, land, stairs, kinds, moodK, moodS, creepK, creepS, turf, bends, gBorn, oddities, fires] = was; ps.forEach((v, k) => propsOn.set(k, v)); M.forEach((v, k) => merged.set(k, v)); }
}
const middle = () => CELLS.reduce((a, c) => c.x * c.x + c.z * c.z < a.x * a.x + a.z * a.z ? c : a).id;
const houseThumb = (k, s = kit, t = s === 4 ? tribe : 0) => thumb(`h${k}.${s}.${t}`, () => onBareGround(() => { const c = middle(); for (let L = 0; L < 2; L++) blocks[c].push({ s, c: 1, q: 1, b: -99, ...(k ? { k } : {}), ...(t ? { t } : {}) }); return buildCell(c); }), null, 128);
const floorThumb = (f, k) => thumb(`f${f}.${k}.${env}`, () => onBareGround(() => { picturing = true; const c = middle(); ground[c] = floor[c] = f; kinds[c] = k; CELLS[c].n.forEach(n => { if (n >= 0) ground[n] = floor[n] = f === LIQUID ? LIQUID : BARE; }); try { return buildCell(c); } finally { picturing = false; } }), null, 128);
/** The tray of a tool that has kinds. */
function kindTray(t) {
  const house = t === 'build' || t === 'repaint', now_ = kindIn(t), pic = k => house ? houseThumb(k) : floorThumb(TOOLS[t], k), one = (k, name, img, K) => { const shut = K && !isOpen(K); return `<button class="kind${shut ? ' shut' : ''}" data-pick="${k}" aria-pressed="${k === now_}" title="${K ? K.text + (shut ? ' Opens with ' + howTo(K) + '.' : '') : name}"><img alt="" src="${img}"><span>${name}</span></button>`; };
  return `<button class="word wide" data-pick="wide" aria-pressed="${wideOn}">Wide brush</button>` + (t === 'repaint' ? `<button class="word wide" data-pick="-1" aria-pressed="${now_ < 0}">Keep the shape</button>` : '') + one(0, 'As it comes', pic(0)) + kindsFor(t).map(([k, K]) => one(k, K.name, pic(k), K)).join('');
}
function pickKind(t, v) {
  if (v === 'wide') { wideOn = !wideOn; return; } const k = +v, K = k > 0 && (t === 'build' || t === 'repaint' ? HOUSES[k] : FLOORS[k]); if (K && !isOpen(K)) { toast(K.name + ' is not open yet', howTo(K)); return; } choose(t, k);
}
/** The list of brushes that goes under the oddities. */
const brushList = () => `<li class="head"><b>Brushes, ${LOCKED.filter(isOpen).length} of ${LOCKED.length} opened</b><span>Each one opens when you have done its deed, or when you have been here long enough. ${Math.floor(life.mins)} ${Math.floor(life.mins) === 1 ? 'minute' : 'minutes'} so far.</span></li>` + LOCKED.map(k => `<li class="${isOpen(k) ? 'got' : ''}"><b>${k.name}</b><span>${isOpen(k) ? k.text : howTo(k)}</span></li>`).join('') + (LOCKED.every(isOpen) ? '' : '<li class="head"><button class="wide" id="openall">Open every brush now</button></li>');
