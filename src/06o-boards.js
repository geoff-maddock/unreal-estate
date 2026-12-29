// ---------------------------------------------------------------- boards that show pictures
// One board for every world: a hide, a billboard, a membrane, a portrait and a
// banner. What a board shows is kept as its words, so plans, copies and undo need
// nothing new: C3 is a mix cover, NOW is whatever this world is playing, and U
// followed by letters is a picture of the player's own, which stays in their browser.
const COVERS = [['Cold Wave', '#7fd8cf'], ['Saturday Session', '#e6a070'], ['Just Floating', '#6fb4e6'], ['Piano Smasher', '#a8c8e8'], ['Terminal Atroxity', '#d8708c'], ['Burndown', '#e68739'], ['Teenage Obsessions', '#e6cf9a'], ['Illusions VII', '#c8d8d0'], ['The Breaking Wheel', '#d8d4cc'], ['Fuligin Incantation', '#d0ccc0'], ['Accursed Monolith', '#e67848'], ['Three Plagues', '#ea453b'], ['Black Portal', '#d0ccc8'], ['Ecstatic Panic', '#e66a78'], ['Bloodbath', '#e66030'], ['Fantasmagorie', '#c890d8']];
const PIC_S = 384, NO_PIC = COVERS.length, OWN_AT = NO_PIC + 1, OWN_MAX = 12;
let own = [];                      // pictures of the player's own: { k: key, a: width over height, c: colour, src }
let boardPic = 'NOW';              // what the next board will show
/** All the pictures, one to a layer. They are pressed square here and stretched back on the board. */
const picTex = new THREE.DataArrayTexture(new Uint8Array(PIC_S * PIC_S * 4 * (OWN_AT + OWN_MAX)), PIC_S, PIC_S, OWN_AT + OWN_MAX);
Object.assign(picTex, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
/** Which layer a board shows, how wide the picture is for its height, and the light it throws. */
function picOf(t) {
  t = String(t || ''); if (t === 'NOW') t = 'C' + nowShowing(); if (/^C\d+$/.test(t) && COVERS[+t.slice(1)]) return { layer: +t.slice(1), a: 1, c: COVERS[+t.slice(1)][1] };
  const i = own.findIndex(q => q.k === t); return i < 0 ? { layer: NO_PIC, a: 1.5, c: '#d8a860' } : { layer: OWN_AT + i, a: own[i].a, c: own[i].c };
}
const nowShowing = () => typeof music.cur === 'number' && MIXES[music.cur] ? music.cur : music.pick[env];
/** The size of a board's picture and its paint. The area stays the same whatever the shape. */
function picBox(p, area = 0.86) { const q = picOf(p.t), k = Math.sqrt(q.a); return { ...q, w: area * k, h: area / k, r: (q.layer + 0.5) / 32 }; }
const picPaint = (g, q, y, m, tint = '#ffffff') => g.paint(tint, m, q.r).frame(-q.w / 2, y, q.w / 2, y + q.h);
const BOARD0 = PROPS.length;
PROPS.push(
  { s: 0, name: 'Branded hide', r: 0.42, wall: 1, pic: 1, text: 'Your picture, burnt into somebody.', draw(g, P, p) {
    const up = p.i === undefined, q = picBox(p, 0.8), y = up ? 0.34 : -q.h / 2, W = q.w / 2 + 0.13, T = y + q.h + 0.13, B = y - 0.13, r = k => rand(k, Math.round(q.w * 90), 4), hide = [], ties = [];
    // the skin sags between the cords that hold it
    const cor = [[-q.w / 2, y], [q.w / 2, y], [q.w / 2, y + q.h], [-q.w / 2, y + q.h]], fr = [[-W, B], [W, B], [W, T], [-W, T]];
    for (let s = 0; s < 4; s++) { const a = cor[s], b = cor[(s + 1) % 4], c = fr[s], d = fr[(s + 1) % 4], n = 3, nx = s === 1 ? -1 : s === 3 ? 1 : 0, ny = s === 0 ? 1 : s === 2 ? -1 : 0; for (let i = 0; i < n * 3; i++) { const t = i / (n * 3), f = (i % 3) / 3, sag = 0.052 * Math.sin(f * Math.PI) * (0.7 + 0.6 * r(s * 9 + i)); hide.push([mix(a[0], b[0], t) + nx * sag, mix(a[1], b[1], t) + ny * sag]); if (!(i % 3)) ties.push([hide[hide.length - 1], [mix(c[0], d[0], t), mix(c[1], d[1], t)]]); } }
    g.paint('#6d1d1a', M_.MEAT); g.slab(hide, up ? -0.03 : 0, up ? -0.012 : 0.016); picPaint(g, q, y, M_.PIC, '#ffdcb4'); g.slab(hide, 0, up ? 0.016 : 0.044, false);
    g.paint('#7a1512', M_.MEAT); for (const [a] of ties) g.ball(a[0], a[1], up ? 0.01 : 0.036, 0.017, 6); g.paint('#1c1512', M_.PANEL); for (const [a, b] of ties) g.tube([[a[0], a[1], up ? 0.01 : 0.034], [b[0], b[1], 0.02]], 0.007, 4);
    g.paint('#3d2820', M_.PLANK); for (const s of [-1, 1]) g.tube([[s * W, up ? 0 : B - 0.08, 0.02], [s * (W + 0.015), (B + T) / 2, 0.012], [s * W, T + 0.1, 0.02]], 0.03, 7); for (const v of [B, T]) g.tube([[-W - 0.09, v - 0.012, 0.03], [0, v + 0.01, 0.03], [W + 0.08, v, 0.03]], 0.024, 6);
    g.paint('#7d0c10', M_.BLOOD); for (let k = 0; k < 6; k++) { const x = mix(-0.42, 0.42, r(k + 40)) * q.w, l = 0.07 + 0.17 * r(k + 50); g.tube([[x, y + 0.02, 0.034], [x + 0.006, y - l * 0.6, 0.042], [x, y - l, 0.042]], t => 0.008 + 0.007 * t, 5); }
    g.paint('#e4d6b8', M_.BONE); for (const s of [-1, 1]) g.tube([[s * W, T + 0.06, 0.02], [s * (W + 0.07), T + 0.17, 0.02], [s * (W + 0.02), T + 0.27, 0.03]], t => 0.024 * (1 - t) + 0.003, 6);
  } },
  { s: 1, name: 'Billboard', r: 0.46, wall: 1, pic: 1, text: 'Your picture, and nobody can skip it.', draw(g, P, p) {
    const up = p.i === undefined, q = picBox(p, 0.94), y = up ? 0.62 : -q.h / 2, z = up ? 0.05 : 0.11, o = rect(0, y, q.w, q.h), e = 0.045, O = rect(0, y - e, q.w + 2 * e, q.h + 2 * e);
    g.paint('#14151e', M_.PANEL); g.slab(O, z - 0.09, z - 0.01); if (up) g.slab([...O].reverse(), z - 0.091, z - 0.09, false); picPaint(g, { ...q }, y, M_.SCREEN, q.c); g.slab(o, z - 0.01, z, false); g.paint(shade(P.wall, 0.8), M_.PANEL); g.hoop(o, O, z - 0.02, z + 0.02);
    g.paint(P.glow, M_.NEON, 0.6); for (const s of [-1, 1]) g.tube([[s * (q.w / 2 + e + 0.012), y - 0.03, z], [s * (q.w / 2 + e + 0.012), y + q.h + 0.03, z]], 0.011, 5);
    g.paint('#20222e', M_.PANEL); const n = Math.max(2, Math.round(q.w / 0.3)); for (let k = 0; k < n; k++) { const x = ((k + 0.5) / n - 0.5) * q.w; g.tube([[x, y - e, z - 0.02], [x, y - e - 0.05, z + 0.06], [x, y - e - 0.03, z + 0.13]], 0.009, 4); g.cube(x, y - e - 0.045, z + 0.13, 0.08, 0.028, 0.04); } g.box(-q.w / 2 - e, q.w / 2 + e, y - e - 0.035, y - e - 0.02, z - 0.06, z + 0.07);
    if (up) { const w = q.w * 0.3; for (const s of [-1, 1]) { g.box(s * w - 0.028, s * w + 0.028, 0, y, z - 0.09, z - 0.035); g.cube(s * w, 0, z - 0.06, 0.15, 0.03, 0.15); } for (let k = 0; k < 3; k++) { const a = k * 0.19 + 0.03, s = k % 2 ? 1 : -1; g.tube([[-s * w, a, z - 0.06], [s * w, a + 0.17, z - 0.06]], 0.011, 4); } g.paint('#20222e', M_.PANEL); g.tube([[-q.w / 2, y + q.h * 0.3, z - 0.12], [0, y + q.h * 0.3, z - 0.12], [q.w / 2, y + q.h * 0.3, z - 0.12]], 0.014, 4); }
    else { for (const s of [-1, 1]) for (const v of [0.18, 0.82]) g.box(s * q.w * 0.36 - 0.02, s * q.w * 0.36 + 0.02, y + q.h * v - 0.02, y + q.h * v + 0.02, 0, z - 0.08); }
  } },
  { s: 2, name: 'Living screen', r: 0.42, wall: 1, pic: 1, text: 'It grew your picture itself.', draw(g, P, p) {
    const up = p.i === undefined, q = picBox(p, 0.86), y = up ? 0.4 : -q.h / 2, z = up ? 0.02 : 0.06, cy = y + q.h / 2, n = 28, ring = k => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), e = 0.42; return [Math.sign(c) * Math.abs(c) ** e * q.w / 2 * k, cy + Math.sign(s) * Math.abs(s) ** e * q.h / 2 * k]; }), o = ring(1);
    g.paint(shade(P.roof, 0.7), M_.SKIN, 0.4); g.patch([ring(1.04).map(a => [a[0], a[1], z - 0.01]), ring(0.7).map(a => [a[0], a[1], z - 0.09]), ring(0.1).map(a => [a[0], a[1], z - 0.1])], [0, cy, z + 0.5], { wrap: true, smooth: true }); g.paint(q.c, M_.SCREEN, q.r).frame(-q.w / 2, y, q.w / 2, y + q.h); g.slab(o, z - 0.01, z, false);
    g.paint(P.roof, M_.SKIN, 0.3); const L = o.map((a, i) => [a[0] * 1.03, cy + (a[1] - cy) * 1.03, z + 0.012 * Math.sin(i * 1.7)]); g.tube([...L, L[0]], t => 0.036 + 0.012 * Math.sin(t * TAU * 7), 7);
    g.paint(P.trim, M_.SHELL); for (let i = 0; i < n; i += 2) { const a = L[i], k = 1.14 + 0.09 * rand(i, 3); g.tube([[a[0], a[1], z], [a[0] * k, cy + (a[1] - cy) * k, z + 0.03], [a[0] * (k + 0.05), cy + (a[1] - cy) * (k + 0.05), z + 0.1]], t => 0.017 * (1 - t) + 0.004, 5); }
    g.paint(P.glow, M_.NEON, 0.1); for (let i = 1; i < n; i += 4) { const a = L[i]; g.ball(a[0] * 1.09, cy + (a[1] - cy) * 1.09, z + 0.05, 0.02, 7); }
    if (up) { g.paint(P.roof, M_.SKIN, 0.3); g.tube([[0.05, 0, -0.02], [-0.07, 0.15, -0.05], [0.04, 0.3, -0.07], [0, y + 0.05, -0.05], [0, cy, -0.06]], t => 0.08 - 0.03 * t, 9); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; g.tube([[0.04, 0.08, -0.02], [0.04 + Math.cos(a) * 0.13, 0.05, -0.02 + Math.sin(a) * 0.13], [0.04 + Math.cos(a + 0.3) * 0.26, 0.004, -0.02 + Math.sin(a + 0.3) * 0.26]], t => 0.034 * (1 - t) + 0.006, 6); } }
  } },
  { s: 3, name: 'Family portrait', r: 0.4, wall: 1, pic: 1, text: 'Hung straight. It moved.', draw(g, P, p) {
    const up = p.i === undefined, q = picBox(p, 0.78), y = up ? 0.42 : -q.h / 2, M0 = g.M, cy = y + q.h / 2, a = up ? 0 : 0.07 * (q.layer % 2 ? 1 : -1), lean = up ? -0.16 : 0;
    if (up) { g.paint('#6a4a34', M_.PLANK); for (const s of [-1, 1]) g.tube([[s * (q.w * 0.4 + 0.1), 0, 0.12], [s * 0.05, y + q.h + 0.26, -0.13]], 0.022, 6); g.tube([[0, 0, -0.4], [0, y + q.h + 0.16, -0.13]], 0.02, 6); g.box(-q.w * 0.5, q.w * 0.5, y - 0.12, y - 0.085, 0.02, 0.13); }
    g.M = (u, v, w) => { const c = Math.cos(a), s = Math.sin(a), Y = cy + u * s + (v - cy) * c; return M0(u * c - (v - cy) * s, Y, w + lean * (Y - y) + (up ? 0.06 : 0)); };
    const o = rect(0, y, q.w, q.h), G = '#e0b04a', step_ = (d, z0, z1, c) => { g.paint(c, M_.PANEL); g.hoop(rect(0, y - d, q.w + 2 * d, q.h + 2 * d), rect(0, y - d - 0.03, q.w + 2 * d + 0.06, q.h + 2 * d + 0.06), z0, z1); };
    g.paint('#4a3428', M_.PLANK); g.slab(grow(o, 0.1), -0.012, 0.004); g.slab([...grow(o, 0.1)].reverse(), -0.013, -0.012, false); picPaint(g, q, y, M_.PIC, '#fff6e6'); g.slab(o, 0.004, 0.014, false); step_(0, 0, 0.034, shade(G, 0.7)); step_(0.03, 0, 0.062, G); step_(0.06, 0, 0.04, P.roof); g.paint(G, M_.PANEL);
    for (const s of [-1, 1]) for (const v of [y - 0.06, y + q.h + 0.06]) { const x = s * (q.w / 2 + 0.06), d = v < cy ? -1 : 1; g.ball(x, v, 0.05, 0.042, 9); for (const [i, j] of [[1, 0], [0, 1]]) g.tube(Array.from({ length: 7 }, (_, k) => { const t = k / 6 * 4.2, r = 0.052 * (1 - k / 8), X = 0.115 + Math.cos(t) * r, Y = 0.02 + Math.sin(t) * r; return [x - s * (i ? X : Y), v - d * (j ? X : Y), 0.055]; }), t => 0.013 - 0.006 * t, 5); }
    g.ball(0, y + q.h + 0.09, 0.05, 0.05, 9); for (const s of [-1, 1]) g.tube([[0, y + q.h + 0.09, 0.05], [s * 0.09, y + q.h + 0.14, 0.05], [s * 0.17, y + q.h + 0.08, 0.05]], t => 0.02 - 0.012 * t, 5); if (!up) { g.M = M0; g.paint('#c8a85a', M_.PANEL); for (const s of [-1, 1]) g.tube([[s * q.w * 0.35, y + q.h + 0.05, 0.012], [0, y + q.h + 0.3, 0.012]], 0.006, 4); g.ball(0, y + q.h + 0.3, 0.015, 0.02, 6); } g.M = M0;
  } },
  { s: 4, name: 'War banner', r: 0.4, wall: 1, pic: 1, text: 'Carried into battle, mostly by accident.', draw(g, P, p) {
    const up = p.i === undefined, q = picBox(p, 0.84), y = up ? 0.42 : -q.h / 2, T = y + q.h, z = up ? 0.03 : 0.07, n = 14, wave = (u, v) => z + (1 - v) * 0.03 * Math.sin(u * 9 + v * 3.5) + (1 - v) * 0.02 * Math.sin(u * 4 - v * 5);
    const cloth = (x0, x1, y0, y1, off, tail = 0, m = 5) => g.patch(Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = j / m, x = mix(x0, x1, u), Y = mix(y0 - (tail ? tail * (0.35 + 0.65 * Math.abs(((u * 3) % 1) - 0.5) * -2 + 0.65) : 0), y1, v); return [x, Y, wave(u, clamp((Y - y) / q.h)) + off]; })), [0, T, -4], { smooth: true });
    const w = q.w / 2; g.paint(P.roof, M_.STRIPE); cloth(-w - 0.05, w + 0.05, y - 0.05, T + 0.02, -0.012, 0.15); picPaint(g, q, y, M_.PIC, '#fff4e4'); cloth(-w, w, y, T - 0.005, 0.004); g.paint('#ffcf4a', M_.PANEL); for (const s of [-1, 1]) g.tube(Array.from({ length: 7 }, (_, k) => { const v = k / 6; return [s * w, mix(y, T, v), wave(s < 0 ? 0 : 1, v) + 0.008]; }), 0.011, 5); g.tube(Array.from({ length: 13 }, (_, k) => [mix(-w, w, k / 12), y, wave(k / 12, 0) + 0.008]), 0.011, 5);
    g.paint('#6a4a34', M_.PLANK); g.tube([[-w - 0.14, T + 0.02, z], [w + 0.14, T + 0.02, z]], 0.024, 7); g.paint('#ffcf4a', M_.PANEL); for (const s of [-1, 1]) { g.ball(s * (w + 0.15), T + 0.02, z, 0.036, 8); g.cone(s * (w + 0.15), T + 0.045, z, 0.02, 0.07, 6); g.paint(P.glow, M_.CRYSTAL, 0.4); g.ball(s * (w + 0.1), T - 0.09, z, 0.022, 6); g.paint('#ffcf4a', M_.PANEL); g.tube([[s * (w + 0.1), T + 0.01, z], [s * (w + 0.1), T - 0.075, z]], 0.006, 4); }
    if (up) { g.paint('#6a4a34', M_.PLANK); g.tube([[0, 0, -0.02], [0, T + 0.2, -0.02]], 0.028, 7); g.cube(0, 0, -0.02, 0.3, 0.05, 0.08); g.cube(0, 0, -0.02, 0.08, 0.05, 0.3); g.paint('#ffcf4a', M_.PANEL); g.cone(0, T + 0.2, -0.02, 0.05, 0.16, 5); } else for (const s of [-1, 1]) { g.paint('#3a3040', M_.PANEL); g.tube([[s * w * 0.8, T + 0.02, z], [s * w * 0.8, T + 0.05, 0]], 0.013, 5); }
  } },
);
/** What a new prop of a kind says or shows to begin with. */
const firstText = k => PROPS[k].words ? { t: PROPS[k].words } : PROPS[k].pic ? { t: boardPic } : {};
/** Puts a picture on its layer. */
function layPic(layer, img) {
  const c = document.createElement('canvas'); c.width = c.height = PIC_S; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#17131a'; x.fillRect(0, 0, PIC_S, PIC_S); x.drawImage(img, 0, 0, PIC_S, PIC_S);
  picTex.image.data.set(x.getImageData(0, 0, PIC_S, PIC_S).data, layer * PIC_S * PIC_S * 4); picTex.addLayerUpdate(layer); picTex.needsUpdate = true;
}
