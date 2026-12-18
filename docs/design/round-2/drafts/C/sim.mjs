// Design C, "Charter": an abstract simulation of the builder's day rules on the game's grid.
// Run: node sim.mjs [seeds]   (default 240 seeds; no dependencies)
// Every number here is a starting value to be tuned; the design labels which ones came from this run.

const W = 30, H = 20, M_PER_CELL_NIGHT = 24;
const SEEDS = Number(process.argv[2] || 240);

// ---------- rng ----------
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- tables ----------
const SPECIES = {
  gallimimus:    { price: 6,  draw: 2.0, esc: 0,    size: 0 },
  triceratops:   { price: 9,  draw: 2.6, esc: 0,    size: 0 },
  diplodocus:    { price: 12, draw: 3.2, esc: 0,    size: 0 },
  dilophosaurus: { price: 10, draw: 4.0, esc: 0.07, size: 1 },
  raptor:        { price: 12, draw: 5.0, esc: 0.09, size: 1 },
  tyrannosaur:   { price: 25, draw: 10,  esc: 0.12, size: 2 },
};
const FENCE = { wire: { cost: 0, mult: 1, nightLoose: 1.0 }, electric: { cost: 3, mult: 0.5, nightLoose: 0.6 }, moat: { cost: 7, mult: 0.25, nightLoose: 0.35 } };
const COST = { view: 2, hut: 3, station: 8, certify: 10, weapon: 1, pad: 6 };
const UPKEEP = { pen: 0.3, hut: 0.2, station: 0.6, armoury: 0.8 };
const HUT_R = 6, HUT_CAP = 3, GUARD_R = 10, EYESORE_R = 2, EYESORE_MULT = 0.7, MEMBERS = 6, PAD_MIN = 10;
const NOVELTY = [1, 0.5, 0.25];
const VALUE_MULT = 30, START_CASH = 30;
const ACTIONS_PER_DAY = 4, SEC_PER_ACTION = 20, SEC_MIN_DAY = 8, SEC_PER_CARD = 10, SEC_FIRST_LEARN = 60; // guesses
const PARCELS = { P1: [8, 11, 21, 17], P2: [0, 10, 7, 19], P3: [22, 10, 29, 19], P4: [0, 0, 9, 9], P5: [10, 4, 19, 10], P6: [20, 4, 29, 9], P7: [10, 0, 29, 3] };
const CHAPTERS = [
  { n: 1, party: 'Founders', parcel: 'P1', unlock: ['gallimimus', 'triceratops', 'diplodocus'], demand: { kind: 'takings', target: 7 }, days: 4, fund: 30 },
  { n: 2, party: 'Welfare Board', parcel: 'P2', unlock: ['hut'], rule: 'fed', demand: { kind: 'rule' }, days: 3 },
  { n: 3, party: 'Series A', parcel: 'P3', unlock: ['dilophosaurus', 'raptor', 'fence'], demand: { kind: 'takings', target: 21 }, days: 5, fund: 40 },
  { n: 4, party: 'Ministry', parcel: 'P4', unlock: ['station'], rule: 'guard', demand: { kind: 'rule' }, days: 3 },
  { n: 5, party: 'Series B', parcel: 'P5', unlock: ['tyrannosaur', 'armoury'], rule: 'arms', demand: { kind: 'open', species: 'tyrannosaur' }, days: 4, fund: 60 },
  { n: 6, party: 'Exchange', parcel: 'P6', unlock: ['pad'], demand: { kind: 'value', target: 1250 }, days: 6, fund: 0 },
  { n: 7, party: 'Town', parcel: 'P7', unlock: [], demand: { kind: 'count', target: 3 }, days: 6, fund: 0 },
];
// night band (cells of walking; 1 cell = 24 m at night) and danger band
const L_MIN = 48, L_MAX = 72, D_MID = 6, D_SQUEEZE = 0.3, D_LO = 5, D_HI = 7;

// ---------- park ----------
const idx = (x, y) => y * W + x;
const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function makePark(seed) {
  const r = rng(seed * 7919 + 13);
  const t = new Array(W * H).fill('o');
  const ph = r() * 6.28, base = 4 + Math.floor(r() * 3);
  for (let x = 0; x < W; x++) { const y = base + Math.round(2 * Math.sin(x / 4 + ph)); t[idx(x, y)] = 'w'; if (r() < 0.4 && inb(x, y + 1)) t[idx(x, y + 1)] = 'w'; }
  for (let k = 0; k < 2; k++) { // ridges
    let x = Math.floor(r() * W), y = Math.floor(r() * 16), len = 4 + Math.floor(r() * 4), dx = r() < 0.5 ? 1 : 0;
    for (let i = 0; i < len; i++) { if (inb(x, y) && !(x >= 9 && x <= 20 && y >= 15)) t[idx(x, y)] = 'r'; if (dx) x++; else y++; }
  }
  for (let k = 0; k < 4; k++) { const cx = Math.floor(r() * W), cy = Math.floor(r() * H); for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) if (inb(x, y) && t[idx(x, y)] === 'o' && (x - cx) ** 2 + (y - cy) ** 2 <= 2.5) t[idx(x, y)] = 'f'; }
  for (let y = 16; y < H; y++) for (let x = 9; x <= 20; x++) t[idx(x, y)] = 'o';
  const P = { terrain: t, occ: new Array(W * H).fill(null), walk: new Array(W * H).fill(false), things: [], cash: START_CASH, rules: new Set(), day: 0, log: [], breakouts: 0, breakCost: 0 };
  const put = (type, x, y, w, h, extra = {}) => { const th = { id: P.things.length, type, x, y, w, h, ...extra }; P.things.push(th); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) P.occ[idx(i, j)] = th.id; return th; };
  P.vc = put('vc', 13, 18, 2, 2); P.lab = put('lab', 10, 18, 2, 2); P.cc = put('cc', 17, 18, 2, 2);
  for (let x = 12; x <= 16; x++) P.walk[idx(x, 17)] = true;
  P.put = put;
  return P;
}
const pens = P => P.things.filter(t => t.type === 'pen');
const ofType = (P, ty) => P.things.filter(t => t.type === ty);
const stations = P => ofType(P, 'station');
const armouries = P => stations(P).filter(s => s.armoury);
const cellsOf = th => { const c = []; for (let j = th.y; j < th.y + th.h; j++) for (let i = th.x; i < th.x + th.w; i++) c.push([i, j]); return c; };
const euclidTo = (th, x, y) => Math.min(...cellsOf(th).map(([i, j]) => Math.hypot(i - x, j - y)));

// distance over ground: pens and water/ridge block unless walk (bridges, cuttings); buildings are reachable
function walkDist(P, sx, sy) {
  const d = new Array(W * H).fill(Infinity), q = [[sx, sy]]; d[idx(sx, sy)] = 0;
  for (let h = 0; h < q.length; h++) {
    const [x, y] = q[h];
    for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const k = idx(nx, ny); if (d[k] !== Infinity) continue;
      const o = P.occ[k]; if (o !== null && P.things[o].type === 'pen') continue;
      const tt = P.terrain[k]; if ((tt === 'w' || tt === 'r') && !P.walk[k]) continue;
      d[k] = d[idx(x, y)] + 1; q.push([nx, ny]);
    }
  }
  return d;
}
// cheapest new path from a cell to the walk network (bucket dijkstra); returns cells and price
function pathTo(P, sx, sy) {
  const cost = c => ({ o: 1, f: 1, w: 5, r: 6 })[c];
  const D = new Array(W * H).fill(Infinity), prev = new Array(W * H).fill(-1), B = []; D[idx(sx, sy)] = 0; B[0] = [idx(sx, sy)];
  for (let b = 0; b < B.length; b++) {
    if (!B[b]) continue;
    for (const k of B[b]) {
      if (D[k] !== b) continue;
      if (P.walk[k]) { const cells = []; let c = prev[k]; while (c !== -1) { cells.push(c); c = prev[c]; } let price = 0; for (const c2 of cells) price += ({ o: 0.2, f: 0.2, w: 1, r: 1.2 })[P.terrain[c2]]; return { cells, price }; }
      const x = k % W, y = (k / W) | 0;
      for (const [dx, dy] of N4) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const n = idx(nx, ny); if (P.occ[n] !== null && !P.walk[n]) continue; const nd = P.walk[n] ? b : b + cost(P.terrain[n]); if (nd < D[n]) { D[n] = nd; prev[n] = k; (B[nd] ||= []).push(n); } }
    }
  }
  return null;
}

// ---------- the rules ----------
function fedMap(P) { // keeper huts feed up to HUT_CAP pens within HUT_R, nearest first
  const fed = new Set();
  for (const h of ofType(P, 'hut')) {
    const near = pens(P).filter(p => !fed.has(p.id)).map(p => [p, euclidTo(p, h.x, h.y)]).filter(a => a[1] <= HUT_R).sort((a, b) => a[1] - b[1]).slice(0, HUT_CAP);
    for (const [p] of near) fed.add(p.id);
  }
  return fed;
}
const publicPlaces = P => [...ofType(P, 'view').map(v => [v.x, v.y]), [13, 18]];
const guarded = (P, x, y) => stations(P).some(s => Math.hypot(s.x - x, s.y - y) <= GUARD_R);
const weaponsNeeded = P => 3 * pens(P).filter(p => SPECIES[p.species].size === 2).length;
const weaponsHeld = P => armouries(P).reduce((a, s) => a + s.weapons, 0);
function penOpen(P, p, fed = fedMap(P)) {
  if (p.shut > 0) return false;
  if (!p.view) return false;
  if (P.rules.has('fed') && !fed.has(p.id)) return false;
  if (P.rules.has('guard') && !guarded(P, p.view.x, p.view.y)) return false;
  if (P.rules.has('arms') && SPECIES[p.species].size === 2 && weaponsHeld(P) < weaponsNeeded(P)) return false;
  return true;
}
function ruleMet(P, rule) {
  if (rule === 'fed') { const f = fedMap(P); return pens(P).every(p => f.has(p.id)); }
  if (rule === 'guard') return publicPlaces(P).every(([x, y]) => guarded(P, x, y));
  if (rule === 'arms') return weaponsHeld(P) >= weaponsNeeded(P);
  return true;
}
function eyesore(P, v) { let m = 1; for (const t of P.things) if ((t.type === 'hut' || t.type === 'station') && Math.max(Math.abs(t.x - v.x), Math.abs(t.y - v.y)) <= EYESORE_R) m *= EYESORE_MULT; return Math.max(0.4, m); }
function takings(P, assumeOpen = false) {
  const fed = fedMap(P), seen = {}; let sum = 0;
  for (const p of pens(P).slice().sort((a, b) => SPECIES[b.species].draw - SPECIES[a.species].draw)) {
    if (!p.view) continue; if (!assumeOpen && !penOpen(P, p, fed)) continue;
    const k = seen[p.species] = (seen[p.species] || 0) + 1;
    sum += SPECIES[p.species].draw * (NOVELTY[k - 1] ?? 0.25) * eyesore(P, p.view);
  }
  return sum;
}
const upkeep = P => pens(P).length * UPKEEP.pen + ofType(P, 'hut').length * UPKEEP.hut + stations(P).length * UPKEEP.station + armouries(P).length * UPKEEP.armoury;
const value = P => VALUE_MULT * takings(P) + P.cash;
function soreLoss(P) { let lost = 0; for (const p of pens(P)) if (p.view) lost += SPECIES[p.species].draw * (1 - eyesore(P, p.view)); return lost; }

// ---------- actions ----------
function freeRect(P, x, y, w, h, box) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
    if (!inb(i, j) || P.occ[idx(i, j)] !== null || P.walk[idx(i, j)]) return false;
    if (box && (i < box[0] || j < box[1] || i > box[2] || j > box[3])) return false;
    const tt = P.terrain[idx(i, j)]; if (tt === 'w' || tt === 'r') return false;
  }
  return true;
}
function walkField(P) { // cost from every cell to the walk network (multi-source bucket dijkstra over free cells)
  const cost = c => ({ o: 1, f: 1, w: 5, r: 6 })[c];
  const D = new Array(W * H).fill(Infinity), B = [[]];
  for (let k = 0; k < W * H; k++) if (P.walk[k]) { D[k] = 0; B[0].push(k); }
  for (let b = 0; b < B.length; b++) {
    if (!B[b]) continue;
    for (const k of B[b]) {
      if (D[k] !== b) continue; const x = k % W, y = (k / W) | 0;
      for (const [dx, dy] of N4) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const n = idx(nx, ny); if (P.occ[n] !== null) continue; const nd = b + cost(P.terrain[n]); if (nd < D[n]) { D[n] = nd; (B[nd] ||= []).push(n); } }
    }
  }
  return D;
}
function penOptions(P, box) { // pen spot + its best viewing point, ranked by the cost of its path (estimate), exact path for the best few
  const F = walkField(P), out = [];
  for (let y = box[1]; y <= box[3] - 2; y++) for (let x = box[0]; x <= box[2] - 2; x++) {
    if (!freeRect(P, x, y, 3, 3, box)) continue;
    let best = null;
    for (const [vx, vy] of [[x + 1, y - 1], [x + 1, y + 3], [x - 1, y + 1], [x + 3, y + 1]]) {
      if (!inb(vx, vy) || P.occ[idx(vx, vy)] !== null) continue; const tt = P.terrain[idx(vx, vy)]; if (tt === 'w' || tt === 'r') continue;
      const est = F[idx(vx, vy)]; if (!isFinite(est)) continue;
      if (!best || est < best.est) best = { vx, vy, est };
    }
    if (best) out.push({ x, y, ...best });
  }
  out.sort((a, b) => a.est - b.est);
  const exact = [];
  for (const o of out.slice(0, 4)) {
    for (let j = o.y; j < o.y + 3; j++) for (let i = o.x; i < o.x + 3; i++) P.occ[idx(i, j)] = -2;
    const pth = P.walk[idx(o.vx, o.vy)] ? { cells: [], price: 0 } : pathTo(P, o.vx, o.vy);
    for (let j = o.y; j < o.y + 3; j++) for (let i = o.x; i < o.x + 3; i++) P.occ[idx(i, j)] = null;
    if (pth) exact.push({ ...o, pth });
  }
  return exact;
}
function buildPen(P, opt, species, fence) {
  const price = SPECIES[species].price + FENCE[fence].cost + COST.view + opt.pth.price;
  if (P.cash < price) return false;
  P.cash -= price;
  const p = P.put('pen', opt.x, opt.y, 3, 3, { species, fence, shut: 0, name: null });
  const v = P.put('view', opt.vx, opt.vy, 1, 1, { pen: p.id }); p.view = v;
  P.walk[idx(opt.vx, opt.vy)] = true; for (const c of opt.pth.cells) P.walk[c] = true;
  return true;
}
const penPrice = (sp, fence, opt) => SPECIES[sp].price + FENCE[fence].cost + COST.view + opt.pth.price;
function serviceCells(P, boxes) {
  const out = [];
  for (const b of boxes) for (let y = b[1]; y <= b[3]; y++) for (let x = b[0]; x <= b[2]; x++) { const k = idx(x, y); if (P.occ[k] !== null || P.walk[k]) continue; const tt = P.terrain[k]; if (tt === 'w' || tt === 'r') continue; out.push([x, y]); }
  return out;
}

// ---------- players ----------
// Each returns one action per call or null. `want` is set when it wanted to act toward the demand and could not.
const ADVISOR_PENS = { 1: ['gallimimus', 'triceratops', 'diplodocus'], 2: ['triceratops'], 3: ['raptor', 'diplodocus', 'dilophosaurus'], 4: ['gallimimus'], 5: ['tyrannosaur'] };
const PLAYERS = {
  advisor: { reserve: 4, fence: s => (SPECIES[s].size === 2 ? 'moat' : SPECIES[s].size === 1 ? 'electric' : 'wire'), eyesoreWeight: 1, extraStations: false, armouryPerPen: false, onlyAsked: true },
  money: { reserve: 6, fence: () => 'wire', eyesoreWeight: 3, extraStations: false, armouryPerPen: false, onlyAsked: false },
  careful: { reserve: 14, fence: s => (SPECIES[s].size === 2 ? 'moat' : SPECIES[s].size === 1 ? 'electric' : 'wire'), eyesoreWeight: 0.6, extraStations: true, armouryPerPen: true, onlyAsked: false },
};
function pickSpecies(P, who, ch, unlocked) {
  const have = {}; for (const p of pens(P)) have[p.species] = (have[p.species] || 0) + 1;
  if (who === 'advisor') {
    const list = ADVISOR_PENS[ch.n];
    if (list) { const next = list.find(s => !(have[s] > 0) && unlocked.has(s)); if (next) return next; }
    // the advisor names the one thing worth most toward the goal per dollar
  }
  let best = null, bs = -1;
  for (const s of unlocked) {
    if (!SPECIES[s]) continue;
    const fz = PLAYERS[who].fence(s), nov = NOVELTY[have[s] || 0] ?? 0.25;
    let score = (SPECIES[s].draw * nov) / (SPECIES[s].price + FENCE[fz].cost + 3);
    if (who === 'careful') score *= 1 - SPECIES[s].esc * 3 * FENCE[fz].mult; // careful discounts risk
    if (score > bs) { bs = score; best = s; }
  }
  return best;
}
function placeService(P, who, kind, need) { // need(x,y) -> gain
  const boxes = P.openBoxes; let best = null, bs = 0;
  for (const [x, y] of serviceCells(P, boxes)) {
    const g = need(x, y); if (g <= 0) continue;
    let s = g;
    if (PLAYERS[who].eyesoreWeight) { const sore = ofType(P, 'view').filter(v => Math.max(Math.abs(v.x - x), Math.abs(v.y - y)) <= EYESORE_R).length; s -= sore * PLAYERS[who].eyesoreWeight; }
    if (who === 'careful' && kind === 'station') { // careful puts stations by the hunters
      const hunters = pens(P).filter(p => SPECIES[p.species].size > 0); for (const h of hunters) s += Math.max(0, 1 - euclidTo(h, x, y) / 8) * 0.8;
    }
    s -= Math.hypot(x - 14, y - 18) * 0.001; // ties: nearest to the gate
    if (s > bs) { bs = s; best = [x, y]; }
  }
  if (!best) return null;
  const th = P.put(kind, best[0], best[1], 1, 1, kind === 'station' ? { armoury: false, weapons: 0 } : {});
  P.cash -= COST[kind]; P.comply = (P.comply || 0) + COST[kind];
  return th;
}
function step(P, who, ch, unlocked, ctx) {
  const pol = PLAYERS[who];
  const can = c => P.cash >= c;
  // 1. the pad, once asked for
  if (unlocked.has('pad') && !ofType(P, 'pad').length) {
    if (!can(COST.pad)) { ctx.want = true; return null; }
    const cells = serviceCells(P, P.openBoxes).filter(([x, y]) => Math.hypot(x - 17, y - 18) >= PAD_MIN);
    if (!cells.length) { ctx.want = ctx.stuck = 'pad-space'; return null; }
    let c = cells[0];
    if (who === 'money') c = cells.reduce((a, b) => (ofType(P, 'view').filter(v => Math.hypot(v.x - b[0], v.y - b[1]) < 3).length < ofType(P, 'view').filter(v => Math.hypot(v.x - a[0], v.y - a[1]) < 3).length ? b : a));
    if (who === 'careful') c = cells.reduce((a, b) => (Math.hypot(b[0] - 17, b[1] - 18) < Math.hypot(a[0] - 17, a[1] - 18) ? b : a));
    P.put('pad', c[0], c[1], 1, 1); P.cash -= COST.pad; return 'pad';
  }
  // 2. every rule in force or asked for this chapter
  const rulesNow = new Set([...P.rules, ...(ch.rule ? [ch.rule] : [])]);
  if (rulesNow.has('fed') && !ruleMet(P, 'fed')) {
    if (!can(COST.hut)) { ctx.want = true; return null; }
    const f = fedMap(P), hungry = pens(P).filter(p => !f.has(p.id));
    const th = placeService(P, who, 'hut', (x, y) => Math.min(HUT_CAP, hungry.filter(p => euclidTo(p, x, y) <= HUT_R).length));
    if (th) return 'hut'; ctx.want = ctx.stuck = 'hut-space'; return null;
  }
  if (rulesNow.has('guard') && !ruleMet(P, 'guard')) {
    if (stations(P).length >= MEMBERS) { ctx.want = ctx.stuck = 'members'; return null; }
    if (!can(COST.station)) { ctx.want = true; return null; }
    const bare = publicPlaces(P).filter(([x, y]) => !guarded(P, x, y));
    const th = placeService(P, who, 'station', (x, y) => bare.filter(([a, b]) => Math.hypot(a - x, b - y) <= GUARD_R).length);
    if (th) return 'station'; ctx.want = ctx.stuck = 'station-space'; return null;
  }
  if (rulesNow.has('arms') && !ruleMet(P, 'arms')) {
    const rex = pens(P).filter(p => SPECIES[p.species].size === 2);
    if (!stations(P).length) { ctx.want = ctx.stuck = 'no-station'; return null; }
    // choose the armoury that holds the next three
    let target;
    if (pol.armouryPerPen) { const p = rex.find(r => !armouries(P).some(a => a.forPen === r.id)) || rex[0]; target = stations(P).reduce((a, b) => (euclidTo(p, b.x, b.y) < euclidTo(p, a.x, a.y) ? b : a)); target.forPen = p.id; }
    else if (armouries(P).length) target = armouries(P)[0];
    else if (who === 'advisor') target = stations(P).reduce((a, b) => (euclidTo(rex[0], b.x, b.y) < euclidTo(rex[0], a.x, a.y) ? b : a));
    else target = stations(P)[0];
    const price = (target.armoury ? 0 : COST.certify) + 3 * COST.weapon;
    if (!can(price)) { ctx.want = true; return null; }
    if (!target.armoury) { target.armoury = true; P.cash -= COST.certify; P.comply = (P.comply || 0) + COST.certify; }
    target.weapons += 3; P.cash -= 3 * COST.weapon; P.comply = (P.comply || 0) + 3 * COST.weapon; return 'arms';
  }
  // 3. careful: one more station by the hunters, and an armoury each hunter can reach
  if (pol.extraStations && rulesNow.has('guard') && stations(P).length < MEMBERS && P.cash > COST.station + pol.reserve + 10) {
    const far = pens(P).filter(p => SPECIES[p.species].size > 0 && !stations(P).some(s => euclidTo(p, s.x, s.y) <= 5));
    if (far.length) { const th = placeService(P, who, 'station', (x, y) => far.filter(p => euclidTo(p, x, y) <= 5).length); if (th) return 'station+'; }
  }
  if (pol.armouryPerPen && rulesNow.has('arms') && P.cash > COST.certify + pol.reserve + 10) {
    const far = pens(P).filter(p => SPECIES[p.species].size > 0 && !armouries(P).some(a => euclidTo(p, a.x, a.y) <= 8));
    const st = far.length && stations(P).filter(s => !s.armoury).find(s => far.some(p => euclidTo(p, s.x, s.y) <= 8));
    if (st) { st.armoury = true; P.cash -= COST.certify; P.comply = (P.comply || 0) + COST.certify; return 'armoury+'; }
  }
  // 4. pens in the new parcel
  if (!ch.parcel && !P.openBoxes.length) return null;
  const goalMet = (() => {
    if (!pol.onlyAsked) return false;
    if (ch.demand.kind === 'takings') return takings(P, true) >= ch.demand.target * 1.2;
    if (ch.demand.kind === 'value') return VALUE_MULT * takings(P, true) + P.cash >= ch.demand.target * 1.1;
    if (ch.demand.kind === 'open') return pens(P).some(p => p.species === ch.demand.species);
    if (ch.demand.kind === 'count') return ctx.pensThisChapter >= ch.demand.target;
    return ctx.pensThisChapter >= 1; // rule chapters: the advisor asks for one animal on the new ground
  })();
  if (goalMet) return null;
  const sp = ch.demand.kind === 'open' && !pens(P).some(p => p.species === ch.demand.species) ? ch.demand.species : pickSpecies(P, who, ch, unlocked);
  if (!sp) return null;
  const fz = unlocked.has('fence') ? pol.fence(sp) : 'wire';
  const box = ch.parcel ? PARCELS[ch.parcel] : null;
  // the new parcel first; any opened ground after it
  let opts = box ? penOptions(P, box) : [];
  if (!opts.length) opts = P.openBoxes.flatMap(b => penOptions(P, b));
  if (!opts.length) { if (pol.onlyAsked || ch.demand.kind !== 'rule') ctx.want = ctx.stuck = 'pen-space'; return null; }
  const opt = opts.reduce((a, b) => (b.pth.price < a.pth.price ? b : a));
  const behind = ch.demand.kind === 'takings' ? takings(P, true) < ch.demand.target : ch.demand.kind === 'value' ? VALUE_MULT * takings(P, true) + P.cash < ch.demand.target : ch.demand.kind === 'open' || ch.demand.kind === 'count';
  const reserve = behind ? 0 : pol.reserve;
  if (P.cash < penPrice(sp, fz, opt) + reserve) { if (pol.onlyAsked || ctx.pensThisChapter === 0) ctx.want = !goalMet && ch.demand.kind !== 'rule'; return null; }
  ctx.placing = { sp, x: opt.x, y: opt.y };
  if (ctx.onPlace && ctx.onPlace()) return 'ATTACK';
  buildPen(P, opt, sp, fz); ctx.pensThisChapter++;
  return 'pen:' + sp;
}

// ---------- a day ----------
function runDay(P, r, ch) {
  const fed = fedMap(P);
  for (const p of pens(P)) {
    if (p.shut > 0) { p.shut--; continue; }
    const s = SPECIES[p.species]; if (!s.esc || !p.view) continue;
    let pr = s.esc * FENCE[p.fence].mult * (P.rules.has('fed') && !fed.has(p.id) ? 2 : 1);
    if (r() < pr) {
      P.breakouts++; P.lastBreak = P.day;
      let src = [[13, 17]], mult = 1;
      if (P.rules.has('guard') && stations(P).length) src = stations(P).map(s2 => [s2.x, s2.y]);
      if (s.size === 2) { if (armouries(P).length) src = armouries(P).map(a => [a.x, a.y]); else mult = 2; }
      const dm = walkDist(P, p.view.x, p.view.y); const d = Math.min(...src.map(([x, y]) => dm[idx(x, y)])) * mult;
      const cost = 2 + 0.25 * (isFinite(d) ? d : 40); P.cash -= cost; P.breakCost += cost;
      p.shut = 1 + (d > 12 ? 1 : 0);
    }
  }
  P.cash += takings(P) - upkeep(P);
  P.day++;
}

// ---------- the night's generator ----------
function generateNight(P) {
  const cc = [17, 17];
  const pad = ofType(P, 'pad')[0] || { x: 13, y: 17 };
  const views = ofType(P, 'view');
  const arm = armouries(P);
  const pts = [cc, ...arm.map(a => [a.x, a.y]), ...views.map(v => [v.x, v.y]), [pad.x, pad.y]];
  const dm = pts.map(([x, y]) => walkDist(P, x, y));
  const D = (i, j) => dm[i][idx(pts[j][0], pts[j][1])];
  const iA0 = 1, iV0 = 1 + arm.length, iPad = pts.length - 1;
  // the rifle first: the armoury nearest the command center
  let firstArm = -1; for (let i = iA0; i < iV0; i++) if (firstArm < 0 || D(0, i) < D(0, firstArm)) firstArm = i;
  let tour = firstArm >= 0 ? [0, firstArm, iPad] : [0, iPad];
  const len = t => t.slice(1).reduce((a, j, k) => a + D(t[k], j), 0);
  const rawLen = len(tour);
  const hunters = pens(P).filter(p => SPECIES[p.species].size > 0);
  const seenBy = t => { const s = new Set(); for (const i of t) { const [x, y] = pts[i]; for (const p of pens(P)) if (euclidTo(p, x, y) <= 3) s.add(p.id); } return s; };
  const relays = [];
  const allPens = pens(P).length;
  for (let guard = 0; guard < 12; guard++) {
    const L = len(tour), cover = seenBy(tour).size / Math.max(1, allPens);
    if (relays.length >= 1 && L >= L_MIN && cover >= 0.7) break;
    let best = null;
    for (let i = iV0; i < iPad; i++) {
      if (tour.includes(i)) continue;
      for (let pos = (firstArm >= 0 ? 2 : 1); pos < tour.length; pos++) {
        const t2 = [...tour.slice(0, pos), i, ...tour.slice(pos)], L2 = len(t2);
        if (!isFinite(L2) || L2 > L_MAX) continue;
        const gain = seenBy(t2).size - seenBy(tour).size;
        const want = L < L_MIN ? (L2 - L) : -(L2 - L); // short park: prefer far relays; long: near
        const score = gain * 6 + want * 0.5;
        if (!best || score > best.score) best = { t2, score, i };
      }
    }
    if (!best) break;
    tour = best.t2; relays.push(best.i);
  }
  const L = len(tour);
  // danger before the correction: hunters near the route, the longest walk between refuges, the walk to the first rifle
  const refuges = [...stations(P), ...ofType(P, 'hut'), P.cc];
  const routeCells = [];
  for (let k = 1; k < tour.length; k++) { // reconstruct by greedy descent on the distance map
    const from = tour[k - 1], to = tour[k]; let [x, y] = pts[to]; const m = dm[from]; let g = 0;
    while (m[idx(x, y)] > 0 && g++ < 400) { routeCells.push([x, y]); let nx = x, ny = y; for (const [dx, dy] of N4) { const a = x + dx, b = y + dy; if (inb(a, b) && m[idx(a, b)] < m[idx(nx, ny)]) { nx = a; ny = b; } } if (nx === x && ny === y) break; x = nx; y = ny; }
  }
  let hunt = 0; for (const h of hunters) { const dmin = Math.min(...routeCells.map(([x, y]) => euclidTo(h, x, y))); hunt += FENCE[h.fence].nightLoose * (SPECIES[h.species].size === 2 ? 2 : 1) * Math.max(0, 1 - dmin / 8); }
  let gap = 0, run = 0; for (const [x, y] of routeCells) { if (refuges.some(r2 => euclidTo(r2, x, y) <= 2)) { gap = Math.max(gap, run); run = 0; } else run++; } gap = Math.max(gap, run);
  const rifle = firstArm >= 0 ? D(0, firstArm) : 60;
  const termH = hunt * 1.1, termG = gap / 8, termR = rifle / 12;
  const D0 = termH + termG + termR;
  // correction: squeeze toward the middle using two knobs, packs awake and the man's cache
  const target = Math.min(D_HI, Math.max(D_LO, D_MID + (D0 - D_MID) * D_SQUEEZE));
  let awake = 1, cache = false, Dn = D0;
  if (D0 > target) { const rifle2 = Math.min(rifle, 8); if (termR > rifle2 / 12 && D0 - termR + rifle2 / 12 >= target) { cache = true; Dn = D0 - termR + rifle2 / 12; } else if (termR > rifle2 / 12) { cache = true; Dn = D0 - termR + rifle2 / 12; } if (Dn > target && termH > 0) { awake = Math.max(0.3, 1 - (Dn - target) / termH); Dn = Dn - termH * (1 - awake); } }
  else if (D0 < target) { if (termH > 0) { awake = Math.min(1.8, 1 + (target - D0) / termH); Dn = D0 + termH * (awake - 1); } }
  return {
    tasks: relays.length, tourM: L * M_PER_CELL_NIGHT, rawTourM: rawLen * M_PER_CELL_NIGHT, directM: D(0, iPad) * M_PER_CELL_NIGHT,
    cover: seenBy(tour).size / Math.max(1, allPens), rifleM: isFinite(rifle) ? rifle * M_PER_CELL_NIGHT : NaN, armouries: arm.length,
    gapM: gap * M_PER_CELL_NIGHT, D0, D: Dn, awake, cache, hunters: hunters.length, inBand: L >= L_MIN && L <= L_MAX,
  };
}

// ---------- a whole first half ----------
function fuseDays(P) { // 1 + security score (0..4)
  const hunters = pens(P).filter(p => SPECIES[p.species].size > 0);
  if (!hunters.length) return 5;
  const near = hunters.filter(h => { const dm = walkDist(P, h.view.x, h.view.y); return armouries(P).some(a => dm[idx(a.x, a.y)] <= 8); }).length / hunters.length;
  let S = 0;
  if (hunters.every(h => h.fence !== 'wire')) S++;
  if (near >= 0.5) S++;
  if (near >= 1) S++;
  if (P.day - (P.lastBreak ?? -99) > 3) S++;
  return 1 + S;
}
function play(seed, who) {
  const P = makePark(seed), r = rng(seed * 31 + who.length);
  const unlocked = new Set(); P.openBoxes = [];
  let fuse0 = null, waitDays = 0, secs = SEC_FIRST_LEARN, actions = 0, stuckDays = 0, replays = 0, failed = false, fuse = null, attack = null, chapterLog = [];
  for (let ci = 0; ci < CHAPTERS.length && !attack && !failed; ci++) {
    const ch = CHAPTERS[ci];
    for (const u of ch.unlock) unlocked.add(u);
    if (ch.parcel) P.openBoxes.push(PARCELS[ch.parcel]);
    const save = JSON.stringify({ cash: P.cash, things: P.things, occ: P.occ, walk: P.walk, rules: [...P.rules] });
    let tries = 0, met = false, chDays = 0, extended = false;
    secs += SEC_PER_CARD;
    const ctx = { pensThisChapter: 0, want: false, onPlace: null };
    while (!met) {
      // the player's day
      ctx.want = false; ctx.stuck = false; let a = 0, did;
      do {
        did = step(P, who, ch, unlocked, ctx);
        if (did && fuse !== null && (fuse <= 0 || (ch.n === 7 && ctx.pensThisChapter >= ch.demand.target))) { attack = { ch: ch.n, day: chDays, during: did, mid: true }; a++; actions++; break; }
        if (did) { a++; actions++; if (did === 'pad' && fuse === null) { fuse = fuseDays(P); fuse0 = fuse; } }
      } while (did && a < ACTIONS_PER_DAY);
      if (attack) { secs += a * SEC_PER_ACTION + SEC_PER_ACTION / 2; break; }
      secs += Math.max(SEC_MIN_DAY, a * SEC_PER_ACTION);
      runDay(P, r, ch); chDays++;
      if (process.env.DBG && seed === Number(process.env.DBGSEED || 1) && who === process.env.DBG) console.log(`ch${ch.n} d${chDays} acts=${a} cash=${P.cash.toFixed(1)} take=${takings(P).toFixed(1)} open-take=${takings(P, true).toFixed(1)} pens=${pens(P).map(p => p.species[0] + (penOpen(P, p) ? '' : '!')).join('')} want=${ctx.want}`);
      if (fuse !== null) fuse--;
      // the demand
      const d = ch.demand;
      met = d.kind === 'count' ? ctx.pensThisChapter >= d.target && pens(P).every(p => p.shut > 0 || penOpen(P, p)) : d.kind === 'takings' ? takings(P) >= d.target : d.kind === 'value' ? value(P) >= d.target : d.kind === 'open' ? pens(P).some(p => p.species === d.species && penOpen(P, p)) && ruleMet(P, 'arms') : ruleMet(P, ch.rule);
      if (!met && ctx.want) { if (ctx.stuck || takings(P) - upkeep(P) <= 0) { stuckDays++; STUCK[who + ':' + (ctx.stuck || 'broke') + ':ch' + ch.n] = (STUCK[who + ':' + (ctx.stuck || 'broke') + ':ch' + ch.n] || 0) + 1; } else waitDays++; }
      if (met && ch.n === 7 && !attack) met = false; // the Town's chapter runs on until the animals come
      if (met) break;
      const limit = ch.days + (extended ? 2 : 0);
      if (chDays >= limit) {
        if (!extended) { extended = true; P.cash -= 5; continue; }
        // replay the chapter from its start
        tries++; replays++;
        if (tries > 2) { failed = true; break; }
        const s = JSON.parse(save); Object.assign(P, { cash: s.cash, things: s.things, occ: s.occ, walk: s.walk, rules: new Set(s.rules) });
        for (const p of pens(P)) p.view = P.things.find(t => t.type === 'view' && t.pen === p.id);
        P.cc = P.things.find(t => t.type === 'cc');
        chDays = 0; extended = false; ctx.pensThisChapter = 0;
        secs += SEC_PER_CARD;
      }
      if (fuse !== null && fuse <= -2) { attack = { ch: ch.n, day: chDays, during: 'idle (no move for two days)', mid: false }; break; }
    }
    if (ch.rule) P.rules.add(ch.rule);
    if (met && ch.fund) P.cash += ch.fund;
    chapterLog.push({ ch: ch.n, days: chDays, met, tries, mins: secs / 60 });
  }
  if (!attack && !failed) attack = { ch: 8, day: 0, during: 'after the last chapter', mid: false };
  const night = attack && !failed ? generateNight(P) : null;
  return { who, seed, secs, actions, stuckDays, replays, failed, attack, night, value: value(P), cash: P.cash, pens: pens(P).length, hunters: pens(P).filter(p => SPECIES[p.species].size > 0).length, rex: pens(P).filter(p => SPECIES[p.species].size === 2).length, stations: stations(P).length, armouries: armouries(P).length, huts: ofType(P, 'hut').length, breakouts: P.breakouts, breakCost: P.breakCost, chapterLog, fuse0, waitDays, comply: P.comply || 0, soreLoss: soreLoss(P), wire: pens(P).filter(p => SPECIES[p.species].size > 0 && p.fence === 'wire').length };
}

const STUCK = {};
// ---------- report ----------
const q = (arr, p) => { const a = arr.filter(Number.isFinite).slice().sort((x, y) => x - y); if (!a.length) return NaN; return a[Math.min(a.length - 1, Math.floor(p * (a.length - 1) + 0.5))]; };
const f1 = x => (Number.isFinite(x) ? x.toFixed(1) : '-'), f0 = x => (Number.isFinite(x) ? x.toFixed(0) : '-'), pct = x => (100 * x).toFixed(0) + '%';
const spread = (arr, f = f1) => `${f(q(arr, 0.1))} / ${f(q(arr, 0.5))} / ${f(q(arr, 0.9))}`;
const t0 = Date.now();
const results = {};
for (const who of Object.keys(PLAYERS)) { results[who] = []; for (let s = 1; s <= SEEDS; s++) results[who].push(play(s, who)); }
console.log(`Design C sim: ${SEEDS} seeds x 3 players, ${((Date.now() - t0) / 1000).toFixed(1)} s. Spreads are p10 / median / p90.`);
for (const who of Object.keys(results)) {
  const R = results[who], ok = R.filter(x => !x.failed), atk = ok.filter(x => x.attack && x.attack.ch <= 7);
  const N = ok.map(x => x.night).filter(Boolean);
  console.log(`\n== ${who} ==`);
  const failCh = {}; for (const x of R.filter(x => x.failed)) { const c = x.chapterLog[x.chapterLog.length - 1].ch; failCh[c] = (failCh[c] || 0) + 1; }
  console.log(`failed in chapter: ${JSON.stringify(failCh)}`);
  console.log(`reaches the attack: ${pct(atk.length / R.length)} (failed a chapter three times: ${pct(R.filter(x => x.failed).length / R.length)}); attack in chapter 6: ${pct(atk.filter(x => x.attack.ch === 6).length / R.length)}, 7: ${pct(atk.filter(x => x.attack.ch === 7).length / R.length)}, never by ch7: ${pct(ok.filter(x => x.attack.ch === 8).length / R.length)}`);
  console.log(`attack while placing something: ${pct(atk.filter(x => x.attack.mid).length / Math.max(1, atk.length))}; fuse in days ${spread(R.map(x => x.fuse0), f0)}; what was being placed: ${Object.entries(atk.reduce((m, x) => (m[x.attack.during.split(':')[0]] = (m[x.attack.during.split(':')[0]] || 0) + 1, m), {})).map(([k, v]) => k + ' ' + v).join(', ')}`);
  console.log(`minutes of play to the attack: ${spread(atk.map(x => x.secs / 60))}; actions ${spread(atk.map(x => x.actions), f0)}`);
  console.log(`park value at the attack ($M): ${spread(ok.map(x => x.value), f0)}; cash ${spread(ok.map(x => x.cash), f0)}`);
  console.log(`waiting for money: ${f1(R.reduce((a, x) => a + x.waitDays, 0) / R.length)} days a run; stuck (no legal move, or no income to wait for): ${pct(R.filter(x => x.stuckDays > 0).length / R.length)} of runs, ${f1(R.reduce((a, x) => a + x.stuckDays, 0) / R.length)} days a run; chapter replays a run ${f1(R.reduce((a, x) => a + x.replays, 0) / R.length)}`);
  const missFirst = {}; for (const x of R) for (const c of x.chapterLog) { missFirst[c.ch] ||= [0, 0]; missFirst[c.ch][1]++; if (c.tries > 0 || c.days > CHAPTERS[c.ch - 1].days) missFirst[c.ch][0]++; }
  console.log(`missed a deadline at least once, by chapter: ${Object.entries(missFirst).map(([k, v]) => `${k}:${pct(v[0] / v[1])}`).join(' ')}`);
  console.log(`park: pens ${spread(ok.map(x => x.pens), f0)}, hunters ${spread(ok.map(x => x.hunters), f0)} (on wire ${spread(ok.map(x => x.wire), f0)}), tyrannosaurs ${spread(ok.map(x => x.rex), f0)}, stations ${spread(ok.map(x => x.stations), f0)}, armouries ${spread(ok.map(x => x.armouries), f0)}, huts ${spread(ok.map(x => x.huts), f0)}`);
  const chMins = {}; for (const x of ok) { let prev = 0; for (const c of x.chapterLog) { (chMins[c.ch] ||= []).push(c.mins - prev); prev = c.mins; } }
  console.log(`minutes per chapter (median, including the first minute of learning in ch1): ${Object.entries(chMins).map(([k, v]) => k + ':' + f1(q(v, 0.5))).join(' ')}; days per chapter (median): ${Object.entries(ok.reduce((m, x) => { for (const c of x.chapterLog) (m[c.ch] ||= []).push(c.days); return m; }, {})).map(([k, v]) => k + ':' + f0(q(v, 0.5))).join(' ')}`);
  console.log(`compliance spend $M ${spread(ok.map(x => x.comply), f0)}; draw lost to service buildings in view $M/day ${spread(ok.map(x => x.soreLoss))}`);
  console.log(`day breakouts ${spread(ok.map(x => x.breakouts), f0)}, their cost $M ${spread(ok.map(x => x.breakCost), f0)}`);
  console.log(`NIGHT  walk command center -> nearest armoury (m): ${spread(N.map(n => n.rifleM), f0)}; one armoury only: ${pct(N.filter(n => n.armouries === 1).length / N.length)}`);
  console.log(`NIGHT  direct command center -> pad (m): ${spread(N.map(n => n.directM), f0)}; tasks (relays): ${spread(N.map(n => n.tasks), f0)}; tour (m): ${spread(N.map(n => n.tourM), f0)}; in band: ${pct(N.filter(n => n.inBand).length / N.length)}`);
  console.log(`NIGHT  pens the route passes: ${spread(N.map(n => 100 * n.cover), f0)}%; longest walk between refuges (m): ${spread(N.map(n => n.gapM), f0)}`);
  console.log(`NIGHT  danger before correction ${spread(N.map(n => n.D0))}  after ${spread(N.map(n => n.D))}; packs awake x${spread(N.map(n => n.awake))}; man's cache placed ${pct(N.filter(n => n.cache).length / N.length)}`);
}
// short parks: does the generator send the player round?
const allN = Object.values(results).flat().filter(x => x.night);
for (const who of Object.keys(results)) { const N = results[who].filter(x => x.night); console.log(`${who}: detour the tasks add to start -> rifle -> exit (m) ${spread(N.map(x => x.night.tourM - x.night.rawTourM), f0)}; start -> rifle -> exit alone ${spread(N.map(x => x.night.rawTourM), f0)}`); }
const short = allN.filter(x => x.night.rawTourM < 700), long = allN.filter(x => x.night.rawTourM >= 700);
console.log(`\nexit near (start -> rifle -> exit under 700 m, ${short.length} runs): tasks ${spread(short.map(x => x.night.tasks), f0)}, tour ${spread(short.map(x => x.night.tourM), f0)} m; exit far (700 m or more, ${long.length} runs): tasks ${spread(long.map(x => x.night.tasks), f0)}, tour ${spread(long.map(x => x.night.tourM), f0)} m`);
const ex = results.money[0]; console.log(`\nexample, money seed 1: ${JSON.stringify(ex.chapterLog)} attack ${JSON.stringify(ex.attack)}`);
const ex2 = results.careful[0]; console.log(`example, careful seed 1: ${JSON.stringify(ex2.chapterLog)} attack ${JSON.stringify(ex2.attack)}`);
console.log('stuck days by player, reason, chapter: ' + JSON.stringify(STUCK));
console.log(`\ntotal ${((Date.now() - t0) / 1000).toFixed(1)} s`);
