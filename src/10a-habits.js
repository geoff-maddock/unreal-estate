// ---------------------------------------------------------------- habits
// Every resident has a name, a door of their own and somewhere to be. They call
// on each other, stand about in courtyards, queue at gates and go in at night.
const NAMES_OF = [
  [['Brother Cinder', 'Sister Ash', 'Old Gristle', 'Mother Tallow', 'Pale Ignatz', 'Deacon Soot', 'Little Woe', 'Agnes the Lesser', 'Bartholomew Twice', 'Brother Umber', 'Dame Kindling', 'Hob'], ['It is a dry heat.', 'I was told there would be a review of my case.', 'You get used to the screaming. It is mostly the pipes.', 'The rent is one regret a month.', 'My neighbour is a pit. Lovely fellow.', 'I came for the weekend.']],
  [['Unit 7 Okafor', 'Juno Static', 'Mx. Halogen', 'Dex Ibarra', 'Priya 404', 'Lucky Tran', 'Old Modem', 'Kite', 'Vesna Blue', 'Ramen Ivan', 'Tuesday', 'Signal Rose'], ['My umbrella has better credit than I do.', 'I live in forty square feet. Thirty are the kitchen.', 'If you see an advert of me crying, that was real.', 'I have never met the sky, but I follow it.', 'Late. I am always late. The trains are on time out of spite.', 'My landlord is a spreadsheet.']],
  [['Pibbolo', 'Ooma', 'Third of Seven', 'Squelch', 'Auntie Spore', 'Nubbin', 'Wuln', 'Tiny Orbit', 'Mumu', 'Gloam', 'Bib', 'The Tall One'], ['I grew this street. You are welcome.', 'My house is digesting. Come back at six.', 'We do not have a word for door. We have a feeling.', 'You have only two legs? Are you all right?', 'I was a hedge until last spring.', 'My cousin is the third window from the left.']],
  [['Mr. Usual', 'Mr. Nobody', 'Mr. Alsop', 'Mr. Elsewhere', 'Mr. Tuesday', 'Mr. Same', 'Mr. Backwards', 'Mr. Pardon', 'Mr. Left', 'Mr. Again', 'Mr. Inch', 'Mr. Perhaps'], ['I am on my way home from where I am going.', 'Have we met? We will have.', 'My front door is upstairs, on the ceiling.', 'I would smile, but I left it at the office.', 'Please do not count the steps. They notice.', 'It was yesterday here just now.']],
  [['Zortha the Tall', 'Grubb', 'Vandal Prime', 'Mystic Meg-9', 'Lady Radium', 'Thrum', 'Fizzbeard', 'Old Hex', 'Sir Isotope', 'Mordecai Laser', 'Pam', 'Ogrun-by-Night'], ['I cast sleep on the whole street. Still up myself.', 'The dungeon has excellent schools.', 'My staff is a fuel rod. Do not lick it.', 'I have two hit points and a mortgage.', 'We found a door marked DO NOT. So we did.', 'My familiar has unionised.']]];
let steps = [], gates = [], courts = [];
/** Finds the doorsteps, gates and courtyards of the town as it stands. */
function readTown() {
  steps = []; homes.forEach(c => CELLS[c].n.forEach((n, i) => { if (n >= 0 && rooted(n) && land[n] === land[c] && !opened(n)) steps.push({ c, i, w: floor[c] === STREET ? 3 : 1 }); })); const good = steps.filter(s => s.w === 3); if (good.length > 8) steps = good;
  const old = gates; gates = []; courts = [];
  for (let c = 0; c < N && gates.length < 6; c++) if (walkable(c) && court[c] === 0 && (solid(c, land[c] + 1) || opened(c)) && floor[c] === STREET) {
    const n = CELLS[c].n, thro = [0, 1].find(i => canGo(c, n[i]) && canGo(c, n[i + 2])); if (thro === undefined || gates.some(g => Math.hypot(CELLS[g.c].x - CELLS[c].x, CELLS[g.c].z - CELLS[c].z) < 3)) continue; const line = queueLine(n[thro], c); if (line.length > 3) { const was = old.find(g => g.c === c); gates.push({ c, out: n[thro + 2], line, q: was ? was.q : [], next: was ? was.next : 0 }); }
  }
  for (let c = 0; c < N; c++) if (court[c] === 2) courts.push({ c, seats: CELLS[c].n.filter(walkable).length ? 6 : 3 });
}
/** Places to stand, one behind another, leading away from a gate. */
function queueLine(from, gate) { const out = []; let c = from, p = gate; for (let k = 0; k < 4 && c >= 0 && walkable(c); k++) { const A = CELLS[c], B = CELLS[p]; for (const t of [0.35, 0.65, 0.95]) out.push([mix(B.x, A.x, t), mix(B.z, A.z, t), Math.atan2(B.x - A.x, B.z - A.z)]); const o = A.n.filter(n => n !== p && canGo(c, n)), s = o.filter(n => floor[n] === STREET); p = c; c = (s.length ? s : o)[0] ?? -1; } return out; }
/** A way on foot that keeps to the streets when it can. */
function stroll(a, b) {
  if (a === b) return []; const cost = new Map([[a, 0]]), from = new Map(), buckets = [[a]]; for (let d = 0; d < buckets.length && d < 160; d++) for (const c of buckets[d] || []) { if (cost.get(c) !== d) continue; if (c === b) { const out = []; for (let k = b; k !== a; k = from.get(k)) out.unshift(k); return out; } for (const n of CELLS[c].n) if (canGo(c, n)) { const q = d + (floor[n] === STREET || floor[n] === BRIDGE ? 1 : 3); if (q < (cost.get(n) ?? 1e9)) { cost.set(n, q); from.set(n, c); (buckets[q] ||= []).push(n); } } } return null;
}
const doorstep = s => { const c = CELLS[s.c], e = c.e[s.i]; return [mix(e.mx, c.x, 0.3), mix(e.mz, c.z, 0.3), Math.atan2(e.nx, e.nz)]; };
const stillThere = s => s && walkable(s.c) && rooted(CELLS[s.c].n[s.i]) && land[CELLS[s.c].n[s.i]] === land[s.c] && !opened(CELLS[s.c].n[s.i]);
function newcomer(f) { f.no = Math.floor(Math.random() * 1e6); f.home = steps.length ? steps[Math.floor(Math.random() * steps.length)] : null; f.task = null; f.stay = null; f.path = null; f.met = 0; if (f.home) { f.a = f.b = f.home.c; f.k = 1; } return f; }
const linesOf = f => { const q = folkMeshes[f.who]; return q.t ? FACTION_FOLK[q.t] : NAMES_OF[q.w]; };
const nameOf = f => { const l = linesOf(f)[0]; return l[f.no % l.length]; };
const kin = f => folk.length > 1 ? folk[(f.no * 7 + 3) % folk.length] : null;
/** Decides what to do next, and sets off. */
function plan(f, t) {
  leaveQueue(f); if (!stillThere(f.home)) f.home = steps.length ? steps[(f.no + steps.length) % steps.length] : null; const r = Math.random(), night = smooth(0.55, 1, hour), go = (task, c) => { const p = stroll(f.a, c); if (!p) return false; f.task = task; f.path = p; return true; };
  if (f.ask && f.home && go({ do: 'ask', s: f.home }, f.home.c)) return;
  if (f.home && r < 0.12 + 0.3 * night && go({ do: 'home', s: f.home }, f.home.c)) return;
  const treats = movers.length ? movers[Math.floor(Math.random() * movers.length)] : null;
  if (r < 0.5 && gates.length) { const g = gates[Math.floor(Math.random() * gates.length)]; if (g.q.length < g.line.length - 1 && go({ do: 'gate', g }, CELLS[g.c].n.find(n => canGo(g.c, n)))) return; }
  if (r < 0.68 && courts.length) { const c = courts[Math.floor(Math.random() * courts.length)], used = folk.filter(o => o.task && o.task.at === c.c).map(o => o.task.seat), n = [0, 1, 2, 3, 4, 5].find(i => !used.includes(i)) ?? 9; if (n < c.seats) { if (go({ do: 'court', at: c.c, seat: n, in: true, s: { c: f.a } }, c.c)) return; const near = steps.filter(s => court[s.c] === 0).sort((p, q) => Math.hypot(CELLS[p.c].x - CELLS[c.c].x, CELLS[p.c].z - CELLS[c.c].z) - Math.hypot(CELLS[q.c].x - CELLS[c.c].x, CELLS[q.c].z - CELLS[c.c].z))[0]; if (near && go({ do: 'court', at: c.c, seat: n, s: near }, near.c)) return; } }
  if (r < 0.76 && treats) { const n = CELLS[treats.c].n.find(walkable); if (n !== undefined && treats.L === land[treats.c] && land[n] === land[treats.c] && go({ do: 'treat', m: treats }, n)) return; }
  const k = kin(f); if (r < 0.92 && k && k !== f && k.home && stillThere(k.home) && go({ do: 'visit', s: k.home, who: k }, k.home.c)) return;
  const any = homes[Math.floor(Math.random() * homes.length)]; if (!go({ do: 'stroll' }, any)) { f.task = null; f.path = null; f.rest = 1 + Math.random() * 2; }
}
function leaveQueue(f) { for (const g of gates) { const i = g.q.indexOf(f); if (i >= 0) g.q.splice(i, 1); } }
/** Reached where they were going: do what they came for. */
function arrive(f, t) {
  const k = f.task; f.path = null; if (!k) return plan(f, t); const wait = (a, b) => t + a + Math.random() * b;
  if (k.do === 'home' || k.do === 'visit' || k.do === 'court' && !k.in) { if (!stillThere(k.s)) return plan(f, t); const [x, z, yaw] = doorstep(k.s); f.stay = { x, z, yaw, until: k.do === 'court' ? t + 3.5 : wait(6, 9), knock: t + 1.1, inside: true }; if (k.do === 'visit') f.met++; }
  else if (k.do === 'ask') { if (!f.ask || !stillThere(k.s)) return plan(f, t); const [x, z, yaw] = doorstep(k.s); f.stay = { x, z, yaw: yaw + Math.PI, until: t + 40, sway: 1 }; }
  else if (k.do === 'gate') { if (!gates.includes(k.g)) return plan(f, t); k.g.q.push(f); f.stay = { queue: k.g, until: t + 60 }; }
  else if (k.do === 'court') { if (court[k.at] !== 2 || !walkable(k.at)) { f.a = f.b = k.s.c; return plan(f, t); } const c = CELLS[k.at], a = k.seat / 6 * TAU + 0.5, r = c.r * 0.86; f.stay = { x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), until: wait(8, 14), sway: 1 }; }
  else if (k.do === 'treat') { const c = CELLS[k.m.c], me = CELLS[f.a], d = Math.hypot(c.x - me.x, c.z - me.z) || 1; f.stay = { x: me.x + (c.x - me.x) / d * 0.18 + f.off, z: me.z + (c.z - me.z) / d * 0.18, yaw: Math.atan2(c.x - me.x, c.z - me.z), until: wait(4, 7), sway: 1 }; }
  else { f.stay = { until: wait(0.5, 3) }; }
}
/** A courtyard has no way in from the street, so people go through somebody's house. */
function finish(f, t) {
  const k = f.task, S = f.stay; f.stay = null; f.k = 1; f.b = f.a; if (S.inside) f.age = 0.05; if (!k || k.do !== 'court') return plan(f, t);
  if (!k.in) { k.in = true; if (court[k.at] === 2 && walkable(k.at)) { f.a = f.b = k.at; f.at = [CELLS[k.at].x, land[k.at] * H, CELLS[k.at].z]; return arrive(f, t); } return plan(f, t); }
  if (k.s.w === undefined) return plan(f, t); f.age = 0.05; f.a = f.b = walkable(k.s.c) ? k.s.c : homes[0] ?? f.a; f.at = [CELLS[f.a].x, land[f.a] * H, CELLS[f.a].z]; plan(f, t);
}
/** Moves queues along: the one at the front goes through every few seconds. */
function stepGates(t) { for (const g of gates) { g.q = g.q.filter(f => folk.includes(f)); if (g.q.length && t > g.next) { const f = g.q[0]; if (f.stay && f.stay.near) { g.q.shift(); g.next = t + 2.6 + Math.random() * 2; f.stay = null; f.task = { do: 'through' }; f.a = CELLS[g.c].n.find(n => canGo(g.c, n)); f.b = g.c; f.k = 0; f.path = [g.out]; } } } }
const DOING = {
  ask: f => f.stay ? 'Waiting for a word with you.' : 'On the way home to wait for you.',
  home: f => f.stay ? 'Nearly home.' : 'Going home.', visit: f => 'Off to see ' + (f.task.who && folk.includes(f.task.who) && nameOf(f.task.who) !== nameOf(f) ? nameOf(f.task.who) : 'an old friend') + '.', gate: f => f.stay ? `Queueing. Number ${f.stay.queue.q.indexOf(f) + 1} in line, for something.` : 'Going to join the queue.', through: () => 'Made it through the gate.',
  court: f => f.stay ? 'Here for the gathering.' : 'Late for the gathering.', treat: f => f.stay ? 'Just looking.' : 'Heard there is something new in town.', stroll: () => 'Out for some air, such as it is.' };
function pokeFolk(f) { f.hopAt = now(); if (eyes.on) beResident(f); if (f.ask && asksShown()) { asks.open = null; openAsk(f.ask); return; } const L = linesOf(f)[1]; f.said = (f.said ?? f.no) + 1; phrase([f.no % 5, (f.no >> 3) % 7, (f.no >> 5) % 6], { gap: 0.09, vol: 0.09 }); say(() => folk.includes(f) && f.at && !f.gone ? [f.at[0], f.at[1] + 0.62, f.at[2]] : null, nameOf(f), (f.task && DOING[f.task.do] && f.said % 2 ? DOING[f.task.do](f) + ' ' : '') + L[f.said % L.length]); }
/** Anybody close to where a piece lands jumps. */
function startle(x, z) { for (const f of folk) if (f.at && Math.hypot(f.at[0] - x, f.at[2] - z) < 1.5) f.hopAt = now() + Math.random() * 0.12; }
