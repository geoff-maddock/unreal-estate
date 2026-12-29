// ---------------------------------------------------------------- what is on show
// What stands behind the town, and whether people and weather are out. These hold
// for all five worlds. They never touch the town, or the scene and the weather
// chosen for each world, so switching back on brings back what was there.
const BACKS = [['The world', 'Its sky, its sea and whatever is on the horizon.'], ['Gradient', 'A soft fade in the colours of the world. It follows the hour.'], ['Black', 'Nothing but the town.']];
// the gradient for each world, foot to top: by day, then by night
const FADES = [[['#b8503a', '#3a1420'], ['#5c1a18', '#0c0408']], [['#e0a8b8', '#5878b0'], ['#6a2a78', '#080a24']], [['#f0b8a0', '#6a58b8'], ['#1a7078', '#140a38']], [['#f4dcc0', '#8ab4d8'], ['#80508c', '#1a1440']], [['#a8d088', '#2c7c90'], ['#58207a', '#081c24']]];
const fadeA = new THREE.Color();
function tintBack(t) { const F = FADES[env]; [U.uLow, U.uTop].forEach((u, i) => u.value.set(F[0][i]).lerp(fadeA.set(F[1][i]), t)); }
const show = { back: 0, folk: true, fx: true }; { const s = kept('show', null); if (s) { if (BACKS[s.back]) show.back = s.back; show.folk = s.folk !== false; show.fx = s.fx !== false; } }
/** Which scene of residents is out: none while they are switched off. */
const crowdNow = () => show.folk ? crowd.m[env] : 0;
function applyShow() { const p = show.back; U.uPlain.value = p; sea.visible = !p; if (backdrop) backdrop.visible = !p; dust.visible = show.fx; }
function setBack(i) { show.back = i; keep('show', show); applyShow(); }
function setFolk(on) { if (show.folk === on) return; show.folk = on; keep('show', show); folk = []; trail = []; housePets(); }
function setFx(on) { if (show.fx === on) return; show.fx = on; keep('show', show); if (!on) clearSky(); applyShow(); }
function drawShow() {
  $('backlist').innerHTML = BACKS.map(([n, d], i) => `<button role="radio" data-back="${i}" aria-checked="${i === show.back}"><b>${n}</b><span>${d}</span></button>`).join('');
  for (const [id, n, on] of [['sw-folk', 'Citizens', show.folk && crowd.m[env] > 0], ['sw-fx', 'Weather and effects', show.fx], ['sw-kin', 'Living buildings', kinOn], ['sw-road', 'Traffic', traffic.on]]) { $(id).setAttribute('aria-pressed', on); $(id).textContent = `${n}: ${on ? 'on' : 'off'}`; }
}
function wireShow() {
  $('showbtn').onclick = () => { openSheet('scenery'); drawShow(); }; $('backlist').onclick = e => { const b = e.target.closest('[data-back]'); if (b) { setBack(+b.dataset.back); drawShow(); } };
  // "on" has to mean somebody turns up, even where the scene chosen was nobody
  $('sw-folk').onclick = () => { const on = show.folk && crowd.m[env] > 0; if (on) setFolk(false); else { if (!crowd.m[env]) setCrowd(2); setFolk(true); } drawShow(); };
  $('sw-fx').onclick = () => { setFx(!show.fx); drawShow(); }; $('sw-kin').onclick = () => { setKin(!kinOn); drawShow(); }; $('sw-road').onclick = () => { setTraffic(!traffic.on); drawShow(); };
  $('p-back').innerHTML = BACKS.map(([n], i) => `<option value="${i}">${i ? n + ' background' : 'World background'}</option>`).join(''); $('p-back').onchange = e => setBack(+e.target.value);
}
