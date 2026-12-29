// ---------------------------------------------------------------- the survey
// A card of figures about the estate that keeps up while you build. The first few
// are counted. The rest are worked out from the same town by somebody with opinions:
// every one of them moves for a reason you can see, and says what the reason is.
const survey = { on: kept('stats', false) === true, due: true, at: 0, spots: [] };
const COIN = [['souls', 1], ['credits', 1000], ['spores', 400], ['spare Tuesdays', 0.02], ['gold pieces', 10]];
const WET = ['lava', 'canal', 'pool', 'void', 'slime'];
const plural = (n, a, b = a + 's') => `${n.toLocaleString()} ${n === 1 ? a : b}`, pct = v => Math.round(clamp(v) * 100);
/** Counts the estate once and works everything out from that. */
function surveyTown() {
  const S = { pieces: 0, tall: 0, tallC: -1, street: 0, water: 0, garden: 0, bridge: 0, props: props.length, hell: 0, cosy: 0, loose: 0, signs: 0, boards: 0, shares: [0, 0, 0, 0, 0], first: -1 }, homes_ = [], own = new Int32Array(N).fill(-1); let first = 1e9;
  for (let i = 0; i < N; i++) {
    const f = ground[i], up = housed(i); if (f === STREET) S.street++; if (f === LIQUID) S.water++; if (f === BRIDGE) S.bridge++; if (f === GARDEN) S.garden++; if (!up && kindAt(i) >= HELL0) S.hell++; const F = !up && kindOn(i); if (F && (F.does === 'lamps' || F.id === 'lawn' || F.id === 'rows' || F.id === 'springs')) S.cosy++;
    blocks[i].forEach((b, L) => { if (!b) return; S.pieces++; S.shares[b.s]++; if (b.q < first) { first = b.q; S.first = i; } if (L > land[i] && !blocks[i][L - 1]) S.loose++; if (b.k === 1 || b.k === 2) S.cosy += 0.5; }); const h = tallOf(i); if (h > S.tall) { S.tall = h; S.tallC = i; }
    if (own[i] < 0 && blocks[i].some(Boolean)) { const cells = houseOf(i).filter(c => own[c] < 0); if (!cells.length) cells.push(i); cells.forEach(c => { own[c] = homes_.length; }); homes_.push(cells); }
  }
  for (const p of props) { const K = PROPS[p.k]; if (K.pic) S.boards++; else if (K.words) S.signs++; } S.homes = homes_.length; S.bodies = [...new Set(grown.filter(Boolean))]; S.cover = CELLS.filter(c => housed(c.id)).length / N; S.folk = Math.round(S.pieces * 1.7);
  // light: how many outside walls look at something no taller than themselves
  let walls = 0, lit = 0; for (const c of CELLS) blocks[c.id].forEach((b, L) => { if (b) c.n.forEach(n => { if (n >= 0 && filled(n, L)) return; walls++; const o = n < 0 ? -1 : CELLS[n].n[c.n.indexOf(n)]; if (n < 0 || o < 0 || topOf(o) <= L + 1) lit++; }); }); S.light = walls ? lit / walls : 0; S.walls = walls;
  // steps to the nearest water, and streets that go nowhere
  const far = new Int16Array(N).fill(-1), q = []; for (let i = 0; i < N; i++) if (ground[i] === LIQUID || ground[i] === BRIDGE) { far[i] = 0; q.push(i); } for (let k = 0; k < q.length; k++) for (const n of CELLS[q[k]].n) if (n >= 0 && far[n] < 0) { far[n] = far[q[k]] + 1; q.push(n); }
  const lived = CELLS.filter(c => housed(c.id)); S.walkTo = q.length && lived.length ? lived.reduce((s, c) => s + far[c.id], 0) / lived.length : -1; const road = i => i >= 0 && (ground[i] === STREET || ground[i] === BRIDGE); S.ends = CELLS.filter(c => road(c.id) && c.n.filter(road).length <= 1).length; { const seen = new Set(); S.nets = 0; for (const c of CELLS) if (road(c.id) && !seen.has(c.id)) { S.nets++; flood([c.id], (_, n) => road(n), N).forEach(i => seen.add(i)); } }
  // houses by themselves, and houses with everything
  const mid = homes_.map(cs => [cs.reduce((s, c) => s + CELLS[c].x, 0) / cs.length, cs.reduce((s, c) => s + CELLS[c].z, 0) / cs.length]); let lone = -1, ld = -1, best = -1, bs = -1, ear = 0; homes_.forEach((cs, i) => {
    let d = 99, n = 0; mid.forEach((m, j) => { if (j === i) return; const k = Math.hypot(m[0] - mid[i][0], m[1] - mid[i][1]); d = Math.min(d, k); if (k < 3.6) n++; }); ear += n; if (homes_.length > 1 && d > ld) { ld = d; lone = cs[0]; }
    const near = new Set(cs.flatMap(c => CELLS[c].ring)); let v = Math.min(5, tallOf(cs[0])) * 0.4; for (const k of near) { if (ground[k] === GARDEN) v += 1; if (ground[k] === LIQUID) v += 1.2; if (kindOn(k) && !housed(k) && kindOn(k).does === 'lamps') v += 0.8; if (kindAt(k) >= HELL0) v -= 1.5; if (propsOn.get(k)) v += 0.7; } v /= Math.sqrt(near.size); if (v > bs) { bs = v; best = cs[0]; } }); S.lone = lone; S.best = best; S.ear = S.homes ? ear / S.homes : 0;
  S.mixed = CELLS.filter(c => { const a = blocks[c.id].find(Boolean); return a && c.n.some(n => { const b = n >= 0 && blocks[n].find(Boolean); return b && b.s !== a.s; }); }).length; S.high = CELLS.filter(c => tallOf(c.id) >= 7).length;
  const P = Math.max(1, S.pieces), pit = S.shares[0] / P, gam = S.shares[4] / P; S.dread = S.pieces || S.hell ? clamp(pit * 0.42 + gam * 0.22 + Math.min(0.34, S.hell / 60) + (1 - S.light) * 0.22 + S.bodies.length * 0.035 + S.tall / 14 * 0.1) : 0;
  S.cosiness = S.pieces ? clamp(1 - Math.exp(-(S.garden * 0.6 + S.cosy * 0.8 + S.props * 1.3) / (S.pieces * 0.16 + 6)) - S.dread * 0.42 + S.light * 0.12) : 0; S.lean = CELLS.filter(c => { const h = tallOf(c.id); return h >= 5 && c.n.every(n => n < 0 || tallOf(n) < h - 2); }).length; S.sound = S.pieces ? Math.exp(-(S.loose * 0.8 + S.lean * 1.5 + S.bodies.reduce((s, b) => s + b.gen * (b.form === 1 ? 5 : 3), 0)) / (24 + S.pieces * 0.12) - (PLOTS[PLOT].under ? 0.14 : 0)) : 1;
  S.lost = S.street ? 1 - Math.exp(-(S.ends * 0.012 + (S.nets - 1) * 0.03 + S.shares[3] / P * 0.6 + S.bridge * 0.004)) : 0; S.gripes = S.loose + S.high * 2 + S.bodies.reduce((s, b) => s + b.gen * 2 + (b.form === 1 ? 3 : 0), 0) + Math.round(S.mixed / 3) + S.boards * 2 + S.signs + Math.round(S.hell / 4);
  S.price = S.pieces * 14 + S.garden * 3 + S.water * 2 + S.tall * 20 + S.bodies.length * 90 + S.props * 6; S.price = Math.round(S.price * (1 + S.cosiness * 0.6 - S.dread * 0.25 * (env === 0 ? -1 : 1))); return S;
}
/** One thing only this world would measure: [name, figure, why]. */
const LOCAL = [
  S => ['Screams an hour', Math.round(S.folk * (0.2 + S.dread) + S.hell * 6), S.hell ? `${plural(S.hell, 'patch', 'patches')} of ground doing most of the work.` : 'Only the usual ones.'],
  S => ['Adverts seen a day', Math.round(S.street * 11 + (S.signs + S.boards) * 240 + S.walls * 0.8), S.boards + S.signs ? `${plural(S.boards + S.signs, 'sign')} up. There is room for more.` : 'Barely any. Head office has noticed.'],
  S => ['Pollen count', Math.round((S.garden * 38 + S.props * 5) / Math.max(1, N) * 100), S.garden ? `${plural(S.garden, 'garden')}, all of them in season.` : 'Nothing is in flower.'],
  S => ['Doors that open elsewhere', Math.round(S.shares[3] * 0.4 + S.nets), S.shares[3] ? 'More than there were this morning.' : 'One. Nobody will say which.'],
  S => ['Challenge rating', Math.max(1, Math.round(S.dread * 12 + S.bodies.length * 2 + S.tall / 4)), S.bodies.length ? `Bring friends. ${plural(S.bodies.length, 'building')} can defend ${S.bodies.length === 1 ? 'itself' : 'themselves'}.` : 'Suitable for a small party.']];
/** What the agent would write. Whatever stands out most gets the sentence. */
function pitch(S) {
  if (!S.pieces) return 'Vacant possession. Very quiet neighbours.'; const W_ = S.bodies.filter(b => b.lift).length, T = [
    [W_ * 0.5, W_ === 1 ? 'One property may not be where you viewed it.' : `${W_} properties may not be where you viewed them.`], [S.bodies.length * 0.22, 'Period features, some of them still growing.'], [Math.min(0.62, S.loose / S.pieces * 6), 'Benefits from having no ground floor in places.'], [S.dread > 0.85 ? 0.75 : S.dread > 0.6 ? 0.52 : 0, 'Would suit a growing coven, or one that is shrinking.'], [S.cosiness > 0.85 ? 0.66 : 0, 'You will be very happy here. Please sit down.'], [S.tall >= 9 ? 0.7 : 0, 'Far-reaching views, most of them of you.'],
    [S.light < 0.45 ? 0.6 : 0, 'Ideal for anyone who burns easily.'], [S.lost > 0.6 ? S.lost * 0.8 : 0, 'Conveniently close to where you started.'], [S.walkTo >= 0 && S.walkTo < 1.7 ? 0.5 : 0, 'Waterside living, at whatever height it decides.'], [S.ear > 4.5 ? 0.55 : 0, 'You will get to know the neighbours, whether or not they knock.'], [S.homes < 4 ? 0.45 : 0, 'Exclusive. Nobody else has asked.'], [0.5, ['Central heating throughout. It cannot be turned off.', 'Close to everything, and everything is close to you.', 'South-facing, and turning to follow the sun.', 'The hallway is included. Its length is not guaranteed.', 'Wizard on site. Please do not feed the wizard.'][env]]];
  return T.reduce((a, b) => b[0] > a[0] ? b : a)[1];
}
const bar_ = (name, v, why, hot) => `<li><b>${name}</b><i>${pct(v)}<small>/100</small></i><span class="meter${hot ? ' hot' : ''}" role="img" aria-label="${pct(v)} out of 100"><em style="width:${pct(v)}%"></em></span><p>${why}</p></li>`;
const row_ = (name, v, why) => `<li><b>${name}</b><i>${v}</i><p>${why}</p></li>`;
function drawStats() {
  const E = $('stats'); E.hidden = !survey.on; $('statbtn').setAttribute('aria-pressed', survey.on); if (!survey.on) return; const S = surveyTown(), [coin, k] = COIN[env], price = S.price * k, L = LOCAL[env](S), money = price >= 1e6 ? (price / 1e6).toFixed(1) + ' million' : Math.round(price).toLocaleString(), walkable_ = S.walkTo < 0 ? 'None' : Math.round(S.walkTo * 0.8 + 0.6) + ' min';
  const facts = [[S.homes, 'house', 'houses'], [S.pieces, 'piece', 'pieces'], [S.folk, 'resident', 'residents'], [S.tall, 'storey at most', 'storeys at most'], [S.street * 12, 'm of street', 'm of street'], [S.garden, 'garden', 'gardens'], [S.water, 'patch of ' + WET[env], 'patches of ' + WET[env]], [S.props, 'prop', 'props'], [pct(S.cover) + '%', 'built on', 'built on']], mix_ = S.shares.map((n, i) => [n / Math.max(1, S.pieces), i]).filter(q => q[0] > 0).sort((a, b) => b[0] - a[0]);
  survey.spots = [['Best address', S.best], ['Tallest', S.tallC], ['Loneliest', S.lone], ['First piece laid', S.first], ...S.bodies.slice(0, 4).map(b => ['The ' + FORMS[b.form].name, b.root])].filter(q => q[1] >= 0); const top = E.scrollTop;
  $('statname').textContent = titleNow(); $('statbody').innerHTML = `<p class="pitch">${pitch(S)}</p><dl>${facts.map(([v, a, b]) => `<div><dt>${v === 1 ? a : b}</dt><dd>${v.toLocaleString()}</dd></div>`).join('')}</dl>${mix_.length ? `<div class="mix" role="img" aria-label="Made of ${mix_.map(([v, i]) => WORLDS[i].name + ' ' + pct(v) + '%').join(', ')}">${mix_.map(([v, i]) => `<u style="flex:${v};--k:${MIX_INK[i]}"></u>`).join('')}</div><p class="key">${mix_.map(([v, i]) => `<span style="--k:${MIX_INK[i]}">${WORLDS[i].name} ${pct(v)}%</span>`).join('')}</p>` : ''}<h3>The survey</h3><ul>
  ${row_('Asking price', `${money} ${coin}`, S.bodies.length ? 'Living buildings cost extra.' : S.water && S.garden ? `Gardens and ${WET[env]} both add to it.` : `Gardens, ${WET[env]} and height would add to it.`)}
  ${bar_('Cosiness', S.cosiness, S.cosiness > 0.6 ? 'Gardens, lamps and clutter are doing their job.' : S.garden < S.homes ? 'It wants more gardens, lanterns or props.' : S.dread > 0.5 ? 'It would be higher if it were less frightening.' : 'Getting there.')}
  ${bar_('Dread', S.dread, S.dread < 0.15 ? 'You could leave a bicycle out.' : S.hell > 12 ? 'Mostly rising from the ground.' : S.light < 0.5 ? 'Those alleys are very dark.' : S.bodies.length ? 'Some of the buildings are breathing.' : 'About usual for round here.', true)}
  ${bar_('Structural confidence', S.sound, S.loose ? `${plural(S.loose, 'piece')} ${S.loose === 1 ? 'has' : 'have'} nothing underneath.` : S.lean ? `${plural(S.lean, 'tower')} ${S.lean === 1 ? 'has' : 'have'} been seen to sway.` : S.bodies.length ? 'It is sound, but it is moving.' : PLOTS[PLOT].under ? 'The houses are fine. It is what they are standing on.' : 'Dull and safe.')}
  ${bar_('Daylight', S.light, `${pct(S.light)}% of outside walls get any.`)}
  ${row_(`Walk to the ${WET[env]}`, walkable_, S.walkTo < 0 ? 'There is none to walk to.' : S.walkTo < 2 ? 'Less if it rises.' : 'On average, from the front door.')}
  ${row_('Chance of getting lost', pct(S.lost) + '%', !S.street ? 'There are no streets to get lost in.' : S.ends ? `${plural(S.ends, 'dead end')}.` : S.nets > 1 ? 'The streets do not all meet.' : 'Every street goes somewhere.')}
  ${row_('Neighbours in earshot', S.ear.toFixed(1), S.ear > 4 ? 'They know what you had for dinner.' : S.ear < 1 ? 'Nobody will hear you.' : 'For the average house.')}
  ${row_('Complaints on file', S.gripes, S.bodies.some(b => b.lift) ? 'The latest is about a house that moved.' : S.high ? `${plural(S.high, 'tower')} over seven storeys.` : S.mixed ? 'Mostly about the look of the place next door.' : S.gripes ? 'All from the same person.' : 'Suspiciously few.')}
  ${row_(L[0], L[1].toLocaleString(), L[2])}</ul>${survey.spots.length ? `<h3>Show me</h3><div class="spots">${survey.spots.map((q, i) => `<button data-spot="${i}">${q[0]}</button>`).join('')}</div>` : ''}`; E.scrollTop = top;
}
const MIX_INK = ['#ff6a3a', '#38d4ff', '#ff86bd', '#f4e3c4', '#a5e53c'];
function setStats(on) { survey.on = on; keep('stats', on); survey.due = true; drawStats(); }
/** Brings the card up to date a moment after the last change, not during it. */
function stepStats(t) { if (!survey.on || !survey.due || painting || t < survey.at) return; survey.due = false; survey.at = t + 0.5; drawStats(); }
function wireStats() {
  $('statbtn').onclick = () => { closeSheets(); setStats(!survey.on); }; $('statshut').onclick = () => setStats(false); $('statbody').onclick = e => { const b = e.target.closest('[data-spot]'); if (b) showHouse(survey.spots[+b.dataset.spot][1]); }; drawStats();
}
