// ---------------------------------------------------------------- choosing pictures for boards
// The mix covers come with the game. A player's own pictures are pressed small and
// kept in their browser, never sent anywhere, so a plan sent to somebody else shows
// an empty board with a "to let" sign where such a picture would be.
let picFor = null, picsIn = 0, showing = -1;
const picKey = s => { let a = 0x811c9dc5, b = 5381; for (let i = 0; i < s.length; i += 3) { const v = s.charCodeAt(i); a = Math.imul(a ^ v, 16777619); b = Math.imul(b, 33) + v | 0; } return 'U' + ((a >>> 0).toString(36) + (b >>> 0).toString(36)).toUpperCase().slice(0, 12); };
/** Has every board that passes the test drawn again. */
const redrawBoards = f => { for (const p of props) if (PROPS[p.k].pic && f(p)) dirty.add(p.c); };
const loadImg = src => new Promise((yes, no) => { const i = new Image(); i.onload = () => yes(i); i.onerror = no; i.src = src; });
const freshThumbs = () => { for (let k = BOARD0; k < BOARD0 + 5; k++) delete thumbs['p' + k]; if (tool === 'prop') drawTray(); };
/** The empty board: a notice in the one typeface every landlord owns. */
function toLet() { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = PIC_S; x.scale(1, 1.5); const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#e9d3a0'); g.addColorStop(1, '#c99a58'); x.fillStyle = g; x.fillRect(0, 0, 384, 256); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(70,35,15,${0.03 + 0.07 * rand(i, 1)})`; x.fillRect(rand(i, 2) * 384, rand(i, 3) * 256, 2 + rand(i, 4) * 60, 1 + rand(i, 5) * 3); } x.strokeStyle = x.fillStyle = '#3a1a14'; x.lineWidth = 6; x.strokeRect(17, 17, 350, 222); x.lineWidth = 1.5; x.strokeRect(26, 26, 332, 204); x.textAlign = 'center'; x.font = '700 84px Georgia, serif'; x.fillText('TO LET', 192, 136, 300); x.font = '700 25px Georgia, serif'; x.fillText('ENQUIRE ANYWHERE', 192, 186, 260); return c; }
function savePics() { keep('pics', own.map(q => ({ k: q.k, a: q.a, c: q.c }))); }
{ layPic(NO_PIC, toLet());
  COVER_ART.forEach((src, i) => loadImg(src).then(m => { layPic(i, m); if (++picsIn === COVERS.length) freshThumbs(); }).catch(() => {}));
  const l = kept('pics', []); for (const q of Array.isArray(l) ? l : []) { let src = null; try { src = localStorage.getItem(SAVE + 'img-' + q.k); } catch (e) { /* none */ } if (!/^U[A-Z0-9]{1,13}$/.test(q.k) || !/^data:image\/jpeg;base64,[\w+/=]+$/.test(src || '') || own.length >= OWN_MAX) continue; const i = own.length; own.push({ k: q.k, a: clamp(+q.a || 1, 0.45, 2.4), c: /^#[0-9a-f]{6}$/.test(q.c) ? q.c : '#ffe0b0', src }); loadImg(src).then(m => layPic(OWN_AT + i, m)).catch(() => {}); }
  const b = kept('board', 'NOW'); if (b === 'NOW' || /^C\d+$/.test(b) && COVERS[+b.slice(1)] || own.some(q => q.k === b)) boardPic = b; }
/** The light a picture throws: its brightest and most colourful parts count most. */
function glowOf(x) { const d = x.getImageData(0, 0, PIC_S, PIC_S).data, s = [0, 0, 0]; let n = 1; for (let i = 0; i < d.length; i += 4 * 37) { const hi = Math.max(d[i], d[i + 1], d[i + 2]), w = (hi - Math.min(d[i], d[i + 1], d[i + 2]) + 12) ** 2 * (hi + 10); n += w; for (let k = 0; k < 3; k++) s[k] += d[i + k] * w; } const m = Math.max(...s) / n || 1; return '#' + s.map(v => Math.round(clamp(v / n * 232 / m, 0, 255)).toString(16).padStart(2, '0')).join(''); }
/** Takes a picture file in. Returns its key, or null when it is no use. */
async function addPicture(file) {
  if (!file || !/^image\//.test(file.type)) { toast('That is not a picture', 'JPEG, PNG, WebP and GIF all work.'); return null; } const url = URL.createObjectURL(file); let m; try { m = await loadImg(url); } catch (e) { toast('That picture could not be opened'); return null; } finally { setTimeout(() => URL.revokeObjectURL(url), 4000); }
  const w = m.naturalWidth || 300, h = m.naturalHeight || 300, a = clamp(w / h, 0.45, 2.4), sw = Math.min(w, h * a), sh = Math.min(h, w / a), c = document.createElement('canvas'); c.width = c.height = PIC_S; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#17131a'; x.fillRect(0, 0, PIC_S, PIC_S); x.imageSmoothingQuality = 'high'; x.drawImage(m, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, PIC_S, PIC_S);
  const src = c.toDataURL('image/jpeg', 0.84), k = picKey(src); if (own.some(q => q.k === k)) return k; if (own.length >= OWN_MAX) { toast('That is all the pictures it can hold', `Remove one of your ${OWN_MAX} first.`); return null; }
  own.push({ k, a, c: glowOf(x), src }); layPic(OWN_AT + own.length - 1, c); try { localStorage.setItem(SAVE + 'img-' + k, src); savePics(); } catch (e) { toast('No room to keep that picture', 'It will be here until you close the page.'); } redrawBoards(p => p.t === k); return k;
}
function dropPicture(k) { const i = own.findIndex(q => q.k === k); if (i < 0) return; own.splice(i, 1); try { localStorage.removeItem(SAVE + 'img-' + k); } catch (e) { /* fine */ } savePics(); if (boardPic === k) boardPic = 'NOW'; own.slice(i).forEach((q, j) => loadImg(q.src).then(m => layPic(OWN_AT + i + j, m)).catch(() => {})); redrawBoards(p => /^U/.test(p.t)); drawPics(); }
// ---- the sheet
function openPics(p) { picFor = p && props.includes(p) ? p : null; if ($('pics').hidden) openSheet('pics'); drawPics(); }
function drawPics() {
  const on = picFor ? picFor.t : boardPic, b = (k, n, src) => `<button role="radio" data-pic="${k}" aria-checked="${k === on}"><img alt="" src="${src}"><span>${n}</span></button>`;
  $('piclist').innerHTML = b('NOW', 'Whatever is playing', COVER_ART[nowShowing()]) + own.map((q, i) => `<div class="mine">${b(q.k, 'Yours, ' + (i + 1), q.src)}<button class="x" data-un="${q.k}" title="Remove this picture" aria-label="Remove picture ${i + 1}">×</button></div>`).join('') + COVERS.map((c, i) => b('C' + i, c[0], COVER_ART[i])).join('');
}
/** Hangs a picture on the board in hand, and on the next one put up. */
function usePic(k) { boardPic = k; keep('board', k); if (picFor && props.includes(picFor)) { const p = picFor, n = { ...p, t: k, b: now() }; stroke = []; setProps(props.map(q => q === p ? n : q)); endStroke(); if (chosen === p) chosen = n; picFor = n; const y = propY(n); burst(n.x, y + 0.3, n.z, picOf(k).c, 10, 0.8); note(6, { len: 0.4, vol: 0.09 }); drawPropBar(); } drawPics(); }
/** Boards that follow the music change when the mix or the world does. */
function stepBoards() { const n = nowShowing(); if (n !== showing) { showing = n; redrawBoards(p => p.t === 'NOW'); st.sigs = null; st.due = 0; if (!$('pics').hidden) drawPics(); } }
/** A picture dropped on the town goes up where it lands. */
async function hangAt(file, px, py) {
  const over = pickProp(px, py), k = await addPicture(file); if (!k) return; wake(); if (over && props.includes(over) && PROPS[over.k].pic) { picFor = over; usePic(k); return; } boardPic = k; keep('board', k); setTool('prop'); propPick[kit] = BOARD0 + kit; stroke = []; const ok = placeProp(px, py); endStroke(); drawTray(); if (!ok) toast('Your picture is ready', 'Click a wall or the ground to put it up.');
}
function wirePics() {
  $('b-pic').onclick = () => { if (chosen) openPics(chosen); }; $('picbtn').onclick = () => openPics(chosen && PROPS[chosen.k].pic ? chosen : null); $('pic-add').onclick = () => $('picfile').click();
  $('picfile').onchange = async e => { let k = null; for (const f of [...e.target.files].slice(0, OWN_MAX)) k = await addPicture(f) || k; e.target.value = ''; if (k) usePic(k); };
  $('piclist').onclick = e => { const x = e.target.closest('[data-un]'), b = e.target.closest('[data-pic]'); wake(); if (x) return dropPicture(x.dataset.un); if (!b) return; const had = picFor; usePic(b.dataset.pic); if (!had) { closeSheets(); if (tool !== 'prop') setTool('prop'); propPick[kit] = BOARD0 + kit; drawTray(); toast('Click a wall or the ground', `${PROPS[BOARD0 + kit].name}, ready to put up.`); } };
  const file = d => d && [...d.items || []].filter(i => i.kind === 'file' && /^image\//.test(i.type)).map(i => i.getAsFile())[0]; addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); }); addEventListener('drop', e => { const f = e.dataTransfer && e.dataTransfer.files[0]; if (!f) return; e.preventDefault(); hangAt(f, e.clientX, e.clientY); });
  addEventListener('paste', async e => { const f = file(e.clipboardData); if (!f) return; e.preventDefault(); const k = await addPicture(f); if (k) { wake(); if (chosen && PROPS[chosen.k].pic) picFor = chosen; usePic(k); if (!picFor) toast('Your picture is ready', 'Choose Props, then a board.'); } });
}
