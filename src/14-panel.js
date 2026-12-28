// ---------------------------------------------------------------- the panel
const $ = id => document.getElementById(id);
const ODD = {
  tower: ['Lone tower', 'Stack one cell six storeys high with nothing beside its top.'], court: ['Courtyard', 'Wall in a small patch of floor on every side.'], bridge: ['Bridge', 'Paint a street across a river.'],
  string: ['Something strung up', 'Face two walls at each other, two storeys up, one cell apart.'], plateau: ['Wide roof', 'Fill a block at least three cells across to the same height.'], arch: ['Way through', 'Join two buildings above an empty cell.'], float: ['Unsupported', 'Erase everything under a block.'] };
const ODDN = [
  { tower: 'The Horned Crown', court: 'The Summoning Court', bridge: 'The Rib Bridge', string: 'The Gibbet Line', plateau: 'The Caldera', arch: 'The Gate of Sighs', float: 'The Chained Rock' },
  { tower: 'The Broadcast Spire', court: 'The Hologram Tree', bridge: 'The Light Bridge', string: 'Lantern Alley', plateau: 'The Landing Pad', arch: 'The Overpass', float: 'The Hover Block' },
  { tower: 'The Great Bloom', court: 'The Hatchery', bridge: 'The Tendon Bridge', string: 'The Dew Vine', plateau: 'The Watching Cap', arch: 'The Gullet', float: 'The Drifter' },
  { tower: 'The Reachable Moon', court: 'The Stair to a Door', bridge: 'The Chessman Bridge', string: 'The Odd Washing', plateau: 'The Rooftop Sea', arch: 'The Under-House', float: 'The Upside-Down Cellar' }];
let found = new Set(); try { found = new Set(JSON.parse(localStorage.getItem(SAVE + 'found') || '[]')); } catch (e) { /* none yet */ }
let toastT = 0; function toast(t, s = '') { $('toast').innerHTML = ''; const b = document.createElement('b'); b.textContent = t; $('toast').append(b); if (s) { const p = document.createElement('span'); p.textContent = s; $('toast').append(p); } $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 3200); }
let quietOdd = true;
/** Announces the first new oddity the player made. Ones in a ready-made town are left for them to make. */
function checkOddities() { for (const o of oddities) if (!found.has(o)) { if (quietOdd) continue; found.add(o); toast(ODDN[+o[0]][o.slice(1)], 'Added to your oddities'); [0, 2, 4, 6].forEach((n, i) => note(n + 7, { when: i * 0.09, len: 0.9, vol: 0.1 })); try { localStorage.setItem(SAVE + 'found', JSON.stringify([...found])); } catch (e) { /* fine */ } refreshButtons(); } oddities.clear(); }

const ICON = { build: 'M4 21V10l8-6 8 6v11zM10 21v-6h4v6', repaint: 'M4 4h13v6H4zM17 7h3v6h-9v3M9 16h4v5H9z', erase: 'M9 20 3 14 14 3l7 7-10 10zM8 9l7 7M9 20h12', street: 'M8 3 4 21M16 3l4 18M12 4v3M12 10.500v3M12 17v3', liquid: 'M3 8c3-3 6 3 9 0s6 3 9 0M3 13c3-3 6 3 9 0s6 3 9 0M3 18c3-3 6 3 9 0s6 3 9 0', garden: 'M12 21v-9M12 12C5 12 5 5 5 5s7 0 7 7zM12 15c6 0 7-6 7-6s-7-1-7 6z', undo: 'M9 6 4 11l5 5M4 11h10a5 5 0 0 1 0 10h-3', redo: 'm15 6 5 5-5 5M20 11H10a5 5 0 0 0 0 10h3', play: 'M7 4v16l13-8z', camera: 'M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', more: 'M5 12h.01M12 12h.01M19 12h.01', sound: 'M4 9v6h4l5 5V4L8 9zM16 9a4 4 0 0 1 0 6M18.500 6a8 8 0 0 1 0 12', mute: 'M4 9v6h4l5 5V4L8 9zM16 9l5 6M21 9l-5 6', star: 'm12 3 2.700 6 6.300.600-4.800 4.300 1.500 6.400L12 17l-5.700 3.300 1.500-6.400L3 9.600 9.300 9z' };
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
const NAMES = { build: 'Build', repaint: 'Repaint', erase: 'Erase', street: 'Street', liquid: ['Lava', 'Canal', 'Pools', 'Void'], garden: ['Thorns', 'Garden', 'Growth', 'Garden'] };
const label = k => Array.isArray(NAMES[k]) ? NAMES[k][env] : NAMES[k];
function drawPanel() {
  $('tools').innerHTML = Object.keys(TOOLS).map((k, i) => `<button id="tool-${k}" data-tool="${k}" aria-pressed="${k === tool}" title="${label(k)} (${i + 1})">${svg(k)}<span>${label(k)}</span></button>`).join('');
  $('swatches').innerHTML = KITS[kit].colours.map((c, i) => `<button data-colour="${i}" aria-pressed="${i === color}" aria-label="${c.name}" title="${c.name}" style="--w:${c.wall};--r:${c.roof};--g:${c.glow}"><i></i></button>`).join('');
  $('kits').innerHTML = WORLDS.map((w, i) => `<option value="${i}"${i === kit ? ' selected' : ''}>${['Pit', 'Sprawl', 'Bloom', 'Wrong'][i]} pieces</option>`).join('');
  $('worlds').innerHTML = WORLDS.map((w, i) => `<button data-world="${i}" aria-pressed="${i === env}">${w.name}</button>`).join('');
  $('line').textContent = WORLDS[env].line; document.documentElement.dataset.world = WORLDS[env].id;
  const needs = tool === 'build' || tool === 'repaint'; $('paintbox').classList.toggle('off', !needs);
}
function refreshButtons() { if (!$('undo')) return; $('undo').disabled = !undoStack.length; $('redo').disabled = !redoStack.length; const n = [...found].filter(o => +o[0] === env).length; $('oddcount').textContent = `${n}/7`; $('spin').setAttribute('aria-pressed', !!cam.drift); $('mute').innerHTML = svg(muted ? 'mute' : 'sound') + `<span>${muted ? 'Sound off' : 'Sound on'}</span>`; }
const setTool = t => { tool = t; drawPanel(); };
const sheets = ['menu', 'odd', 'plan', 'help'];
function closeSheets(but) { sheets.forEach(s => { if (s !== but) $(s).hidden = true; }); $('more').setAttribute('aria-expanded', but === 'menu'); }
function openSheet(s) { const was = $(s).hidden; closeSheets(s); $(s).hidden = !was; if (s === 'odd') $('oddlist').innerHTML = Object.keys(ODD).map(k => { const y = found.has(env + k); return `<li class="${y ? 'got' : ''}"><b>${y ? ODDN[env][k] : ODD[k][0]}</b><span>${ODD[k][1]}</span></li>`; }).join(''); if (s === 'plan') { $('plantext').value = planText(); $('planmsg').textContent = ''; } }

let worldBusy = false;
function enterWorld(e, plan, first) {
  if (worldBusy) return; if (!first) saveNow(); worldBusy = true; const go = () => {
    env = e; kit = e; color = Math.floor(rand(e, 3, 9) * 8); quietOdd = true; cellGeo.fill(null); hour = WORLDS[e].hour; $('hour').value = hour * 100; setLight(); buildBackdrop(); buildLife(); setTown(plan || loadSaved(e) || growTown(e, [4, 11, 7, 23][e])); drawPanel(); if (AC) startPad(); try { localStorage.setItem(SAVE + 'last', e); } catch (x) { /* fine */ }
    cam.tx = cam.tz = 0; fade.to = 0; worldBusy = false; refreshButtons();
  };
  if (first) go(); else { fade.to = 1; setTimeout(go, 320); }
}
const fade = { v: 1, to: 0 };
let shot = false;
/** Saves the view as a PNG, without the outline cursor. */
async function takePhoto() {
  const hv = hint.visible; hint.visible = false; const q = quality; quality = Math.min(2.5, Math.max(q, 2)); resize(); renderer.shadowMap.needsUpdate = true; draw();
  const blob = await new Promise(r => { canvas.toBlob(r, 'image/png'); }); quality = q; resize(); hint.visible = hv; if (!blob) return toast('The picture could not be made'); const name = `unreal-estate-${WORLDS[env].id}.png`;
  try { const d = window.claude && claude.use ? await claude.use('downloads') : null; if (d) await d.save({ filename: name, data: blob }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); } toast('Picture saved'); } catch (e) { toast('Picture not saved'); }
}
function wire() {
  $('tools').onclick = e => { const b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool); };
  $('swatches').onclick = e => { const b = e.target.closest('[data-colour]'); if (b) { color = +b.dataset.colour; if (tool !== 'repaint') tool = 'build'; drawPanel(); wake(); note(color, { vol: 0.07, len: 0.3 }); } };
  $('kits').onchange = e => { kit = +e.target.value; if (tool !== 'repaint') tool = 'build'; drawPanel(); e.target.blur(); };
  $('worlds').onclick = e => { const b = e.target.closest('[data-world]'); if (b && +b.dataset.world !== env) enterWorld(+b.dataset.world); };
  $('hour').oninput = e => { hour = e.target.value / 100; setLight(); };
  const on = (id, f) => { $(id).onclick = () => { wake(); f(); }; };
  on('undo', undo); on('redo', redo); on('replay', () => { closeSheets(); play(clamp(blockCount / 40, 4, 16)); cam.drift = 1; refreshButtons(); }); on('photo', takePhoto); on('more', () => openSheet('menu')); on('oddbtn', () => openSheet('odd'));
  on('spin', () => { cam.drift = cam.drift ? 0 : 1; refreshButtons(); }); on('hide', () => { closeSheets(); document.body.classList.add('quiet'); hint.visible = false; }); on('show', () => document.body.classList.remove('quiet'));
  on('mute', () => { setMute(!muted); refreshButtons(); }); on('ink', () => { post.uBrush.value = post.uBrush.value ? 0 : 1; post.uTilt.value = post.uBrush.value; $('ink').setAttribute('aria-pressed', !!post.uBrush.value); });
  const swap = plan => { closeSheets(); const g = [...ground], b = blocks.map(c => c.map(x => x && { ...x })); lastPlan = { env, g, b }; setTown(plan); saveNow(); $('bring').hidden = false; };
  on('grow', () => { quietOdd = true; swap(growTown(env, 1 + Math.floor(Math.random() * 9999))); }); on('clear', () => { swap({ env, g: new Array(N).fill(0), b: CELLS.map(() => []) }); toast('Empty plot', 'Your last town is under More'); }); on('bring', () => { if (lastPlan && lastPlan.env === env) swap(lastPlan); });
  on('planbtn', () => openSheet('plan')); on('helpbtn', () => openSheet('help')); on('copy', async () => { try { await navigator.clipboard.writeText($('plantext').value); $('planmsg').textContent = 'Copied.'; } catch (e) { $('plantext').select(); $('planmsg').textContent = 'Press Ctrl or Cmd and C to copy.'; } });
  on('load', () => { const p = readPlan($('plantext').value); if (!p) { $('planmsg').textContent = 'That is not a town plan. Paste the whole line, starting with UE1.'; return; } if (p.env !== env) enterWorld(p.env, p); else swap(p); closeSheets(); });
  document.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => closeSheets(); });
  addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return; const k = e.key.toLowerCase(); keys.add(k); const m = e.metaKey || e.ctrlKey;
    if (m && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; } if (m && k === 'y') { e.preventDefault(); redo(); return; } if (m) return;
    const t = Object.keys(TOOLS)[+k - 1]; if (t) setTool(t); else if (k === '[' || k === ']') { color = (color + (k === ']' ? 1 : 7)) % 8; drawPanel(); } else if (k === 'h') document.body.classList.toggle('quiet'); else if (k === 'escape') { closeSheets(); document.body.classList.remove('quiet'); } else if (k === ' ' && e.target === document.body) e.preventDefault();
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear()); addEventListener('resize', resize); addEventListener('pagehide', saveNow);
}
let lastPlan = null;
