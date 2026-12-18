#!/usr/bin/env node
// Design D, "Seen and unseen": an abstract simulation of the day rules on the game's 30 x 20 grid.
// Run: node sim.mjs [seeds]. No dependencies. Three scripted players per seed.
// Every constant here is the design's starting value; section 11 of design.md quotes this script's output.

const W = 30, H = 20, N = W * H;
const SEEDS = +(process.argv[2] || 240);
const SKIP_S = 6;                       // a day with nothing to do: the player presses "Next day" after this long
const DAY_S = 30;                       // one park day, in seconds of play
const CELL_M = 24;                      // a cell in the walked world (inventory.md)
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---- the tables -------------------------------------------------------------------------------
const SP = {
  compy:   { s: 3, draw: 80,  price: 4,  tags: ['J', 'hunter'], hunter: true,  class3: false, tall: false, menace: 0.02 },
  galli:   { s: 4, draw: 120, price: 6,  tags: ['C', 'grazer'], hunter: false, class3: false, tall: false, menace: 0.01 },
  stego:   { s: 4, draw: 150, price: 8,  tags: ['J', 'grazer'], hunter: false, class3: false, tall: false, menace: 0.01 },
  trike:   { s: 4, draw: 170, price: 10, tags: ['C', 'grazer'], hunter: false, class3: false, tall: false, menace: 0.015 },
  raptor:  { s: 3, draw: 240, price: 14, tags: ['C', 'hunter'], hunter: true,  class3: true,  tall: false, menace: 0.06 },
  diplo:   { s: 5, draw: 280, price: 16, tags: ['J', 'grazer'], hunter: false, class3: false, tall: true,  menace: 0.005 },
  dilo:    { s: 3, draw: 190, price: 10, tags: ['J', 'hunter'], hunter: true,  class3: true,  tall: false, menace: 0.04 },
  apex:    { s: 5, draw: 420, price: 30, tags: ['C', 'hunter'], hunter: true,  class3: true,  tall: true,  menace: 0.05 },
};
const UNLOCK = [['compy', 'galli', 'stego'], ['raptor', 'diplo', 'trike'], ['dilo', 'apex'], [], []];
const TAGS = ['J', 'C', 'hunter', 'grazer'];
const ROUNDS = [
  { name: 'Seed',     grant: 25, target: 200,  days: 10, maxX: 9 },
  { name: 'Series A', grant: 50, target: 800,  days: 16, maxX: 16 },
  { name: 'Series B', grant: 50, target: 1600, days: 18, maxX: 22 },
  { name: 'IPO',      grant: 60, target: 2400, days: 20, maxX: 29 },
  { name: 'Listed',   grant: 60, target: 3000, days: 999, maxX: 29 },   // after the bell the park goes on; the attack does not wait for it
];
const ARM_ROUND = 3, ARM_CAP_DAYS = 12; // rule 14
const COST = { spot: 2, path: 0.2, lodge: 5, station: 8, control: 4, shelter: 6, certify: 12, weapon: 1, electric: 3, moat: 6, screen: 0.3, move: 1, deck: 3 };
const SIGHT = { pen: 3, tall: 6, worksFromSpot: 4, worksFromPath: 2 };
const REACH = { keeper: 7, station: +(process.env.STATION || 10), armoury: 20, shelterMin: 10, watch: 5 };
const SPOT_CAP = 300, DECK_CAP = 500, TICKET = 0.006, SPOIL = 0.10, SPOIL_MAX = 0.5;
const FENCE_F = [1, 0.5, 0.25];
const BRIDGE_M = 15, BRIDGE_DAYS = 6;
const TOUR_BAND = [1500, 2100];         // metres of walked route the night aims for (a guess)
const LAB = { x: 4, y: 13 }, LABC = { x: 4.5, y: 13.5 };

// ---- the site ---------------------------------------------------------------------------------
function makeSite(seed) {
  const r = rng(seed * 7919 + 13);
  const terr = new Uint8Array(N);       // 0 open, 1 forest, 2 ridge, 3 water, 4 bridge
  const occ = new Uint8Array(N);        // 0 free, 1 pen, 2 path, 3 spot, 4 works, 5 screen, 6 fixed building
  let ry = 2 + Math.floor(r() * 3);
  const bridges = [6 + Math.floor(r() * 3), 16 + Math.floor(r() * 3), 24 + Math.floor(r() * 3)];
  for (let x = 0; x < W; x++) {
    terr[ry * W + x] = bridges.includes(x) ? 4 : 3;
    if (r() < 0.35) { const ny = Math.max(1, Math.min(5, ry + (r() < 0.5 ? -1 : 1))); if (!bridges.includes(x)) terr[ny * W + x] = 3; ry = ny; }
  }
  const fixed = [[0, 9], [1, 9], [0, 10], [1, 10], [LAB.x, LAB.y], [LAB.x + 1, LAB.y], [LAB.x, LAB.y + 1], [LAB.x + 1, LAB.y + 1]];
  const keep = new Set(fixed.map(([x, y]) => y * W + x)); for (const c of [[2, 9], [2, 10], [3, 9], [3, 10]]) keep.add(c[1] * W + c[0]);
  for (let k = 0; k < 2; k++) {         // two ridges of 4 to 7 cells
    const len = 4 + Math.floor(r() * 4), horiz = r() < 0.5, x0 = 7 + Math.floor(r() * 18), y0 = 7 + Math.floor(r() * 10);
    for (let i = 0; i < len; i++) { const x = horiz ? x0 + i : x0, y = horiz ? y0 : y0 + i; if (x < W && y < H && !keep.has(y * W + x)) terr[y * W + x] = 2; }
  }
  for (let k = 0; k < 4; k++) {         // four forest patches
    let x = 5 + Math.floor(r() * 23), y = 6 + Math.floor(r() * 13);
    for (let i = 0; i < 8; i++) { if (x >= 0 && x < W && y >= 6 && y < H && !keep.has(y * W + x) && terr[y * W + x] === 0) terr[y * W + x] = 1; x += Math.floor(r() * 3) - 1; y += Math.floor(r() * 3) - 1; }
  }
  for (const [x, y] of fixed) occ[y * W + x] = 6;
  const paths = [[2, 9], [2, 10], [3, 9], [3, 10]].map(([x, y]) => y * W + x); for (const p of paths) occ[p] = 2;
  return { terr, occ, paths };
}

function newState(seed, who) {
  const site = makeSite(seed);
  return { seed, who, rnd: rng(seed * 104729 + who.length * 31 + 5), terr: site.terr, occ: site.occ, verge: new Int8Array(N), paths: site.paths, pens: [], spots: [], works: [], screens: [],
    cash: ROUNDS[0].grant, day: 0, t: 0, cards: 20, round: 0, roundEnd: ROUNDS[0].days, bridged: false, misses: 0, sold: 0, maxX: ROUNDS[0].maxX,
    breakouts: 0, lastBreak: -99, respCells: [], armed: false, armN: 0, armCount: 0, attack: null, stuckStreak: 0, maxStuck: 0, poorDays: 0, blocked: 0, idleDays: 0, skipped: 0, firstBell: [], roundAt: [], tried: new Set(), _id: 0 };
}

// ---- geometry ---------------------------------------------------------------------------------
const inB = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
function los(st, x0, y0, x1, y1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 1; i < n; i++) {
    const c = Math.round(y0 + (y1 - y0) * i / n) * W + Math.round(x0 + (x1 - x0) * i / n);
    const t = st.terr[c]; if (t === 1 || t === 2) return false;
    const o = st.occ[c]; if (o === 4 || o === 5 || o === 6) return false;
  }
  return true;
}
function sees(st, sx, sy, pen) {        // rule 3
  const sp = SP[pen.sp], cx = Math.max(pen.x, Math.min(sx, pen.x + sp.s - 1)), cy = Math.max(pen.y, Math.min(sy, pen.y + sp.s - 1));
  const d = Math.hypot(cx - sx, cy - sy);
  return sp.tall ? d <= SIGHT.tall : (d <= SIGHT.pen && los(st, sx, sy, cx, cy));
}
function inView(st, wx, wy) {           // rule 5: is a works cell seen by guests
  for (const s of st.spots) if (Math.hypot(s.x - wx, s.y - wy) <= SIGHT.worksFromSpot && los(st, s.x, s.y, wx, wy)) return true;
  for (const p of st.paths) { const px = p % W, py = (p / W) | 0; if (Math.abs(px - wx) <= 2 && Math.abs(py - wy) <= 2 && Math.hypot(px - wx, py - wy) <= SIGHT.worksFromPath && los(st, px, py, wx, wy)) return true; }
  return false;
}
const penC = p => ({ x: p.x + (SP[p.sp].s - 1) / 2, y: p.y + (SP[p.sp].s - 1) / 2 });
function kept(st, pen) {                // rule 6
  if (st.round < 1) return true;
  const c = penC(pen); if (Math.hypot(c.x - LABC.x, c.y - LABC.y) <= REACH.keeper) return true;
  for (const w of st.works) if (w.type === 'lodge' && Math.hypot(c.x - w.x, c.y - w.y) <= REACH.keeper) return true;
  return false;
}
function evalPark(st) {                 // rules 2 to 8: guests a day
  const P = st.pens, nP = P.length, seen = new Array(nP).fill(false), scene = new Array(nP).fill(false);
  for (const s of st.spots) {
    const L = []; for (let i = 0; i < nP; i++) if (sees(st, s.x, s.y, P[i])) { L.push(i); seen[i] = true; }
    if (st.round >= 2 && L.length >= 3) for (const tag of TAGS) { const m = L.filter(i => SP[P[i].sp].tags.includes(tag)); if (m.length >= 3) for (const i of m) scene[i] = true; }
  }
  const count = {}; let total = 0, hungry = 0, unseen = 0, scenes = 0;
  for (let i = 0; i < nP; i++) {
    const sp = SP[P[i].sp], k = (count[P[i].sp] = (count[P[i].sp] || 0) + 1), nov = k === 1 ? 1 : k === 2 ? 0.5 : 0.25, kp = kept(st, P[i]);
    P[i]._seen = seen[i]; P[i]._kept = kp; P[i]._scene = scene[i];
    if (!seen[i]) { unseen++; continue; }
    if (!kp) hungry++; if (scene[i]) scenes++;
    total += sp.draw * nov * (kp ? 1 : 0.5) * (scene[i] ? 1.5 : 1);
  }
  let spoiled = 0; for (const w of st.works) { w._seen = inView(st, w.x, w.y); if (w._seen) spoiled++; }
  const cap = st.spots.reduce((a, s) => a + (s.deck ? DECK_CAP : SPOT_CAP), 0), g = Math.min(total, cap) * (1 - Math.min(SPOIL_MAX, SPOIL * spoiled));
  return { g: Math.round(g), raw: Math.round(Math.min(total, cap)), total, cap, spoiled, hungry, unseen, scenes };
}

// ---- placing ----------------------------------------------------------------------------------
const buildable = (st, x, y) => inB(x, y) && x <= st.maxX && st.terr[y * W + x] === 0 && st.occ[y * W + x] === 0;   // paths, spots, screens
const solid = (st, x, y) => buildable(st, x, y) && st.verge[y * W + x] === 0;                                        // pens and works keep off every verge
function penFits(st, s, x, y) {
  if (x + s - 1 > st.maxX || y + s > H) return false;
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const c = (y + j) * W + x + i, t = st.terr[c]; if ((t !== 0 && t !== 1) || st.occ[c] !== 0 || st.verge[c] !== 0) return false; }   // a pen may take forest
  for (let j = y - 1; j <= y + s; j++) for (let i = x - 1; i <= x + s; i++) { if (!inB(i, j)) continue; const o = st.occ[j * W + i]; if (o === 4 || o === 6) return false; }
  return true;
}
function setPen(st, pen, v) {
  const s = SP[pen.sp].s; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) st.occ[(pen.y + j) * W + pen.x + i] = v;
  for (let j = pen.y - 1; j <= pen.y + s; j++) for (let i = pen.x - 1; i <= pen.x + s; i++) if (inB(i, j) && (i < pen.x || i >= pen.x + s || j < pen.y || j >= pen.y + s)) st.verge[j * W + i] += v ? 1 : -1;
}
function ring(st, pen, far) {           // free cells 1 (or up to 2) outside the pen
  const s = SP[pen.sp].s, out = [], d = far ? 2 : 1;
  for (let y = pen.y - d; y < pen.y + s + d; y++) for (let x = pen.x - d; x < pen.x + s + d; x++) {
    if (x >= pen.x && x < pen.x + s && y >= pen.y && y < pen.y + s) continue;
    if (buildable(st, x, y)) out.push([x, y]);
  }
  return out;
}
function bfsPaths(st) {                 // distance over free ground to the nearest guest cell, for laying a spur
  const dist = new Int16Array(N).fill(-1), par = new Int16Array(N).fill(-1), q = [];
  for (const p of st.paths) { dist[p] = 0; q.push(p); }
  for (const s of st.spots) { const c = s.y * W + s.x; dist[c] = 0; q.push(c); }
  for (let h = 0; h < q.length; h++) {
    const c = q[h], x = c % W, y = (c / W) | 0;
    for (const [dx, dy] of D4) { const nx = x + dx, ny = y + dy; if (!inB(nx, ny) || nx > st.maxX) continue; const n = ny * W + nx; if (dist[n] >= 0 || st.occ[n] !== 0) continue; const t = st.terr[n]; if (t === 2 || t === 3) continue; dist[n] = dist[c] + 1; par[n] = c; q.push(n); }
  }
  return { dist, par };
}
function routeOf(bp, x, y) { const c = y * W + x; if (bp.dist[c] < 0) return null; const out = []; let k = bp.par[c]; while (k >= 0 && bp.dist[k] > 0) { out.push(k); k = bp.par[k]; } return out; }
function addSpot(st, x, y, route) { st.spots.push({ x, y }); st.occ[y * W + x] = 3; for (const c of route) { st.occ[c] = 2; st.paths.push(c); } }
function undoSpot(st, route) { const s = st.spots.pop(); st.occ[s.y * W + s.x] = 0; for (const c of route) { st.occ[c] = 0; st.paths.pop(); } }
function addWorks(st, type, x, y) { const w = { type, x, y, armoury: false, weapons: 0 }; st.works.push(w); st.occ[y * W + x] = 4; return w; }
function walkFrom(st, sx, sy) {         // the walked world: distance in cells on foot
  const dist = new Int16Array(N).fill(-1), q = [sy * W + sx]; dist[q[0]] = 0;
  for (let h = 0; h < q.length; h++) {
    const c = q[h], x = c % W, y = (c / W) | 0;
    for (const [dx, dy] of D4) { const nx = x + dx, ny = y + dy; if (!inB(nx, ny)) continue; const n = ny * W + nx; if (dist[n] >= 0) continue; const t = st.terr[n], o = st.occ[n]; if (t === 2 || t === 3 || o === 1 || o === 6) continue; dist[n] = dist[c] + 1; q.push(n); }
  }
  return dist;
}
function walkToPen(dist, st, pen) { let best = 1e9; const s = SP[pen.sp].s; for (let y = pen.y - 1; y <= pen.y + s; y++) for (let x = pen.x - 1; x <= pen.x + s; x++) { if (!inB(x, y)) continue; const d = dist[y * W + x]; if (d >= 0 && d < best) best = d; } return best; }
const guestCells = st => st.paths.map(p => [p % W, (p / W) | 0]).concat(st.spots.map(s => [s.x, s.y]));
const stations = st => st.works.filter(w => w.type === 'station');
const uncovered = st => { const S = stations(st); return guestCells(st).filter(([x, y]) => !S.some(w => Math.hypot(w.x - x, w.y - y) <= REACH.station)); };

// ---- the regulation (section 6) ---------------------------------------------------------------
function notices(st) {                  // what the letter still asks for, in the advisor's order
  const out = [], S = stations(st);
  if (st.round >= 1) { if (!S.length || uncovered(st).length) out.push('station'); if (!st.works.some(w => w.type === 'control')) out.push('control'); }
  if (st.round >= 2 && S.length) {
    const A = S.filter(w => w.armoury), c3 = st.pens.filter(p => SP[p.sp].class3), need = Math.max(3, 3 * c3.length), have = A.reduce((a, w) => a + w.weapons, 0);
    if (!A.length || c3.some(p => !A.some(w => Math.hypot(w.x - penC(p).x, w.y - penC(p).y) <= REACH.armoury))) out.push('certify'); else if (have < need) out.push('weapons');
  }
  if (st.round >= 2 && !st.works.some(w => w.type === 'shelter') && st.works.some(w => w.type === 'control')) out.push('shelter');
  return out;
}

// ---- choosing: the pieces the three players share ---------------------------------------------
function freeCells(st, pred) { const out = []; for (let y = 0; y < H; y++) for (let x = 0; x <= st.maxX; x++) if (solid(st, x, y) && pred(x, y)) out.push([x, y]); return out; }
function distToGuests(st, x, y) { let b = 1e9; for (const p of st.paths) { const d = Math.hypot(p % W - x, ((p / W) | 0) - y); if (d < b) b = d; } for (const s of st.spots) { const d = Math.hypot(s.x - x, s.y - y); if (d < b) b = d; } return b; }
function tryScreens(st, w) {            // hide a works building behind up to three cells of screen planting
  const cells = []; const wx = w.x, wy = w.y;
  for (const [gx, gy] of guestCells(st)) {
    const isSpot = st.occ[gy * W + gx] === 3, d = Math.hypot(gx - wx, gy - wy);
    if (d > (isSpot ? SIGHT.worksFromSpot : SIGHT.worksFromPath) || !los(st, gx, gy, wx, wy)) continue;
    const n = Math.max(Math.abs(gx - wx), Math.abs(gy - wy)); if (n < 2) return null;
    const cx = Math.round(wx + (gx - wx) / n), cy = Math.round(wy + (gy - wy) / n);
    if (!buildable(st, cx, cy)) return null; if (!cells.some(c => c[0] === cx && c[1] === cy)) cells.push([cx, cy]); if (cells.length > 3) return null;
  }
  if (!cells.length) return null;
  for (const [x, y] of cells) st.occ[y * W + x] = 5;
  const ok = !inView(st, wx, wy);
  for (const [x, y] of cells) st.occ[y * W + x] = 0;
  return ok ? cells : null;
}
function penPositions(st, s, k, extra) { // valid places for a pen, nearest the guests first
  const all = [], bp = bfsPaths(st);
  for (let y = 0; y + s <= H; y++) for (let x = 0; x + s - 1 <= st.maxX; x++) if (penFits(st, s, x, y)) {
    let ok = false; for (let j = y - 1; j <= y + s && !ok; j++) for (let i = x - 1; i <= x + s && !ok; i++) if (inB(i, j) && (i < x || i >= x + s || j < y || j >= y + s) && bp.dist[j * W + i] >= 0) ok = true;
    if (ok) all.push([x, y, distToGuests(st, x + (s - 1) / 2, y + (s - 1) / 2)]);
  }
  all.sort((a, b) => a[2] - b[2]); const out = all.slice(0, k);
  for (let i = 0; i < extra && all.length > k; i++) out.push(all[k + Math.floor(st.rnd() * (all.length - k))]);
  return out;
}
const G = st => { const e = evalPark(st); return st._raw ? e.raw : e.g; };   // _raw: count the guests before the works in view take their share
function bestSpot(st, pen, how) {       // a viewing spot for a pen: 'cheap' = shortest spur, 'best' = most guests per dollar
  const bp = bfsPaths(st), cands = ring(st, pen, how === 'best').map(([x, y]) => ({ x, y, route: routeOf(bp, x, y) })).filter(c => c.route && sees(st, c.x, c.y, pen));
  if (!cands.length) return null;
  cands.sort((a, b) => a.route.length - b.route.length);
  if (how === 'cheap') return { ...cands[0], cost: COST.spot + COST.path * cands[0].route.length };
  const base = G(st); let best = null;
  const pick = cands.slice(0, 5).concat(cands.slice(5).filter(() => st.rnd() < 0.25).slice(0, 5));
  for (const c of pick) { addSpot(st, c.x, c.y, c.route); const g = G(st); undoSpot(st, c.route); const cost = COST.spot + COST.path * c.route.length, v = (g - base) / cost; if (!best || v > best.v) best = { ...c, cost, v, dg: g - base }; }
  return best;
}
function speciesOpen(st) { const out = []; for (let r = 0; r <= st.round; r++) out.push(...UNLOCK[r]); return out; }
function novelty(st, sp) { const k = st.pens.filter(p => p.sp === sp).length; return k === 0 ? 1 : k === 1 ? 0.5 : 0.25; }

// ---- actions ----------------------------------------------------------------------------------
const act = (label, cost, part, apply) => ({ label, cost, part, apply });
function aPen(st, sp, x, y) { return act('pen ' + sp, SP[sp].price, true, () => { const pen = { id: ++st._id, sp, x, y, fence: 0, broke: 0 }; st.pens.push(pen); setPen(st, pen, 1); }); }
function aSpot(st, c) { return act('spot', c.cost, true, () => { const bp = bfsPaths(st), route = routeOf(bp, c.x, c.y); if (route && buildable(st, c.x, c.y)) addSpot(st, c.x, c.y, route); }); }
function aWorks(st, type, x, y, screens) { return act(type, COST[type] + (screens ? screens.length * COST.screen : 0), true, () => { addWorks(st, type, x, y); if (screens) for (const [sx, sy] of screens) if (buildable(st, sx, sy)) { st.occ[sy * W + sx] = 5; st.screens.push(sy * W + sx); } }); }
function aCertify(st, w, n) { return act('certify', COST.certify + n * COST.weapon, false, () => { w.armoury = true; w.weapons += n; }); }
function aWeapons(st, w, n) { return act('weapons', n * COST.weapon, false, () => { w.weapons += n; }); }
function aFence(st, pen, f) { return act('fence', f === 2 ? COST.moat : COST.electric, false, () => { pen.fence = f; }); }

function unseenCell(st, x, y) { st.occ[y * W + x] = 4; const v = inView(st, x, y); st.occ[y * W + x] = 0; return !v; }

// A works site: cands scored by `score` (higher is better); green (unseen) cells first, screens if the player uses them.
function siteWorks(st, type, cands, score, useScreens) {
  let best = null, bestSeen = null;
  for (const [x, y] of cands) {
    const s = score(x, y); if (s === -Infinity) continue;
    if (unseenCell(st, x, y)) { if (!best || s > best.s) best = { x, y, s }; }
    else if (!bestSeen || s > bestSeen.s) bestSeen = { x, y, s };
  }
  if (useScreens && bestSeen && (!best || bestSeen.s > best.s + 2)) {
    st.occ[bestSeen.y * W + bestSeen.x] = 4; const sc = tryScreens(st, bestSeen); st.occ[bestSeen.y * W + bestSeen.x] = 0;
    if (sc) return aWorks(st, type, bestSeen.x, bestSeen.y, sc);
  }
  const c = best || bestSeen; return c ? aWorks(st, type, c.x, c.y) : null;
}

// ---- the advisor's list of needs: what the game itself names, in order (section 5) -------------
function advisorNeed(st, e) {
  const u = st.pens.find(p => !p._seen); if (u) return { kind: 'spot', pen: u };
  if (st.round >= 1) { const h = st.pens.find(p => !p._kept); if (h) return { kind: 'lodge', pen: h }; }
  const n = notices(st); if (n.length) return { kind: n[0] };
  const w = st.works.find(w => w._seen && !st.tried.has(w)); if (w) return { kind: 'hide', works: w };
  if (e.total > e.cap && e.g < ROUNDS[st.round].target) return { kind: 'crowded' };
  if (e.g < ROUNDS[st.round].target) { const c = st.round >= 2 ? sceneSpot(st) : null; return c ? { kind: 'scene', cell: c } : { kind: 'animal' }; }
  return null;
}

function sceneSpot(st) {                // rule 8: a free cell from which three of a kind show, at least one not yet in a scene
  const bp = bfsPaths(st); let best = null;
  for (let y = 0; y < H; y++) for (let x = 0; x <= st.maxX; x++) {
    const c = y * W + x; if (bp.dist[c] < 1 || !buildable(st, x, y)) continue;
    const L = st.pens.filter(p => sees(st, x, y, p)); if (L.length < 3) continue;
    let gain = 0; for (const tag of TAGS) { const m = L.filter(p => SP[p.sp].tags.includes(tag)); if (m.length >= 3) gain += m.filter(p => !p._scene).length; }
    if (gain > 0 && (!best || gain * 10 - bp.dist[c] > best.s)) best = { x, y, s: gain * 10 - bp.dist[c], route: routeOf(bp, x, y) };
  }
  if (best) best.cost = COST.spot + COST.path * best.route.length;
  return best;
}

// ---- player 1: only does what the advisor says ------------------------------------------------
function follower(st) {
  const e = evalPark(st), need = advisorNeed(st, e); if (!need) return null;
  if (need.kind === 'hide') { st.tried.add(need.works); return hide(st, need.works) || follower(st); }
  if (need.kind === 'crowded') { const a = moreRoom(st, 'cheap'); if (a) return a; }
  if (need.kind === 'scene') return aSpot(st, need.cell);
  if (need.kind === 'spot') { const c = bestSpot(st, need.pen, 'cheap'); return c ? aSpot(st, c) : 'blocked'; }
  if (need.kind === 'lodge') { const c = penC(need.pen); return siteWorks(st, 'lodge', freeCells(st, (x, y) => Math.hypot(x - c.x, y - c.y) <= REACH.keeper), (x, y) => -Math.hypot(x - c.x, y - c.y), false) || 'blocked'; }
  if (need.kind === 'station') { const U = uncovered(st), [ux, uy] = U.length ? U[0] : [3, 10]; return siteWorks(st, 'station', freeCells(st, (x, y) => Math.hypot(x - ux, y - uy) <= REACH.station), (x, y) => -Math.hypot(x - ux, y - uy), false) || 'blocked'; }
  if (need.kind === 'control') return siteWorks(st, 'control', freeCells(st, (x, y) => Math.hypot(x - LABC.x, y - LABC.y) <= 8), (x, y) => -Math.hypot(x - LABC.x, y - LABC.y), false) || 'blocked';
  if (need.kind === 'certify' || need.kind === 'weapons') return armoury(st, 1);
  if (need.kind === 'shelter') { const c = st.works.find(w => w.type === 'control'); return siteWorks(st, 'shelter', freeCells(st, (x, y) => Math.hypot(x - c.x, y - c.y) >= REACH.shelterMin), (x, y) => -Math.hypot(x - c.x, y - c.y), false) || 'blocked'; }
  return followerAnimal(st);
}
function followerAnimal(st) {
  // an animal: the cheapest one not yet in the park, where the advisor lights the ground (nearest the guests; a scene if one is on offer)
  const all = speciesOpen(st).filter(s => novelty(st, s) >= 0.5), can = all.filter(s => SP[s].price + 3 <= st.cash), open = can.length ? can : all, fresh = open.filter(s => novelty(st, s) === 1).sort((a, b) => SP[a].price - SP[b].price);
  const sp = fresh.length ? fresh[0] : open.slice().sort((a, b) => SP[b].draw * novelty(st, b) / SP[b].price - SP[a].draw * novelty(st, a) / SP[a].price)[0];
  if (!sp) return 'blocked';
  const order = [sp, ...open.filter(s => s !== sp).sort((a, b) => SP[b].draw * novelty(st, b) / SP[b].price - SP[a].draw * novelty(st, a) / SP[a].price)];
  for (const s2 of order) { const a = followerPen(st, s2); if (a) return a; }
  return 'blocked';
}
function followerPen(st, sp) {
  const pos = penPositions(st, SP[sp].s, 400, 0); if (!pos.length) return null;
  let pick = null;
  if (st.round >= 2) for (const [x, y] of pos.slice(0, 60)) { const pen = { sp, x, y }; for (const s of st.spots) { if (!sees(st, s.x, s.y, pen)) continue; const L = st.pens.filter(p => sees(st, s.x, s.y, p)); if (SP[sp].tags.some(t => L.filter(p => SP[p.sp].tags.includes(t)).length >= 2)) { pick = [x, y]; break; } } if (pick) break; }
  if (!pick) for (const [x, y] of pos) { const pen = { sp, x, y }; setPen(st, pen, 1); const ok = st.spots.some(s => sees(st, s.x, s.y, pen)) || bestSpot(st, pen, 'cheap'); setPen(st, pen, 0); if (ok) { pick = [x, y]; break; } }
  return pick ? aPen(st, sp, pick[0], pick[1]) : null;
}
function hide(st, w) {                  // screen a works building, or move it ($1M) to the nearest unseen cell that does the same job
  const sc = tryScreens(st, w);
  if (sc) return act('screen', sc.length * COST.screen, true, () => { for (const [x, y] of sc) if (buildable(st, x, y)) { st.occ[y * W + x] = 5; st.screens.push(y * W + x); } });
  const ctl = st.works.find(v => v.type === 'control'), ok = (x, y) => w.type === 'shelter' ? Math.hypot(x - ctl.x, y - ctl.y) >= REACH.shelterMin : Math.hypot(x - w.x, y - w.y) <= 4;
  let best = null; for (const [x, y] of freeCells(st, ok)) { if (!unseenCell(st, x, y)) continue; const d = Math.hypot(x - w.x, y - w.y); if (!best || d < best.d) best = { x, y, d }; }
  return best ? act('move', COST.move, true, () => { st.occ[w.y * W + w.x] = 0; w.x = best.x; w.y = best.y; st.occ[w.y * W + w.x] = 4; }) : null;
}
function moreRoom(st, how) {            // the spots are full: one more, at the pen that draws most
  const pens = st.pens.slice().sort((a, b) => SP[b.sp].draw - SP[a.sp].draw); let best = null;
  for (const p of pens.slice(0, how === 'cheap' ? 3 : 4)) { const c = bestSpot(st, p, how); if (!c) continue; if (how === 'cheap') return aSpot(st, c); if (!best || c.v > best.v) best = c; }
  if (best && best.dg > 0 && best.dg / best.cost >= 200 / COST.deck) return aSpot(st, best);
  const sp = st.spots.find(s => !s.deck); if (sp) return act('deck', COST.deck, false, () => { sp.deck = true; });   // or widen a spot into a deck
  return best && best.dg > 0 ? aSpot(st, best) : null;
}
function armoury(st, howMany) {         // notice 2: certify stations and stock them
  const S = stations(st), A = S.filter(w => w.armoury), c3 = st.pens.filter(p => SP[p.sp].class3), need = Math.max(3, 3 * c3.length), have = A.reduce((a, w) => a + w.weapons, 0);
  const far = c3.find(p => !A.some(w => Math.hypot(w.x - penC(p).x, w.y - penC(p).y) <= REACH.armoury));
  if (!A.length || far || A.length < Math.min(howMany, S.length)) {
    const un = S.filter(w => !w.armoury); if (!un.length) return null;
    const tgt = far ? penC(far) : c3.length ? penC(c3[0]) : { x: 10, y: 10 };
    un.sort((a, b) => Math.hypot(a.x - tgt.x, a.y - tgt.y) - Math.hypot(b.x - tgt.x, b.y - tgt.y));
    return aCertify(st, un[0], Math.max(0, Math.ceil((need - have) / Math.max(1, howMany - A.length))));
  }
  if (have < need) { A.sort((a, b) => a.weapons - b.weapons); return aWeapons(st, A[0], need - have); }
  return null;
}

// ---- growth by evaluation, shared by the optimiser and the careful player ----------------------
function growAnimal(st, opts) {
  st._raw = !!opts.raw; const a = growAnimal2(st, opts); st._raw = false; return a;
}
function growAnimal2(st, opts) {
  const base = G(st), open = speciesOpen(st).filter(s => SP[s].price + 3 <= st.cash - opts.reserve);
  open.sort((a, b) => SP[b].draw * novelty(st, b) / SP[b].price - SP[a].draw * novelty(st, a) / SP[a].price);
  let best = null;
  for (const sp of open.slice(0, opts.species)) {
    for (const [x, y] of penPositions(st, SP[sp].s, opts.near, opts.rand)) {
      const pen = { sp, x, y, fence: 0 }; st.pens.push(pen); setPen(st, pen, 1);
      let dg, cost = SP[sp].price;
      if (!opts.ownSpot && st.spots.some(s => sees(st, s.x, s.y, pen))) dg = G(st) - base;
      else { const c = bestSpot(st, pen, 'best'); if (c) { dg = c.dg + (G(st) - base); cost += c.cost; } else dg = -1; }
      setPen(st, pen, 0); st.pens.pop();
      if (opts.apart && SP[sp].hunter) { const c = penC(pen); if (st.pens.some(p => SP[p.sp].hunter && Math.hypot(penC(p).x - c.x, penC(p).y - c.y) < 6)) dg *= 0.6; }
      if (dg > 0 && cost <= st.cash - opts.reserve && (!best || dg / cost > best.v)) best = { sp, x, y, v: dg / cost, dg };
    }
  }
  return best ? aPen(st, best.sp, best.x, best.y) : null;
}
function lodgeFor(st, useScreens) {     // a keeper lodge that feeds the most guests' worth of hungry animals
  const hungry = st.pens.filter(p => !p._kept); if (!hungry.length) return null;
  const cands = freeCells(st, (x, y) => hungry.some(p => Math.hypot(penC(p).x - x, penC(p).y - y) <= REACH.keeper));
  return siteWorks(st, 'lodge', cands, (x, y) => hungry.reduce((a, p) => a + (Math.hypot(penC(p).x - x, penC(p).y - y) <= REACH.keeper ? SP[p.sp].draw : 0), 0) / 40 + st.pens.filter(p => Math.hypot(penC(p).x - x, penC(p).y - y) <= REACH.keeper).length, useScreens);
}

// ---- the cheapest way to meet a notice by its letter (the optimiser's way, and the board's) -----
function boardFix(st) {
  const n = notices(st); if (!n.length) return null;
  {
    const k = n[0], yard = st.works.filter(w => w.type !== 'lodge');
    const nearYard = (x, y) => yard.length ? -Math.min(...yard.map(w => Math.hypot(w.x - x, w.y - y))) : 0;
    if (k === 'station') { const U = uncovered(st); const G = U.length ? U : guestCells(st); return siteWorks(st, 'station', freeCells(st, (x, y) => G.some(([gx, gy]) => Math.hypot(gx - x, gy - y) <= REACH.station)), (x, y) => G.filter(([gx, gy]) => Math.hypot(gx - x, gy - y) <= REACH.station).length * 10 + Math.min(9, distToGuests(st, x, y)), false) || 'blocked'; }
    if (k === 'control') return siteWorks(st, 'control', freeCells(st, () => true), (x, y) => 400 * st.pens.reduce((a, p) => a + (Math.hypot(penC(p).x - x, penC(p).y - y) <= REACH.watch ? SP[p.sp].menace : 0), 0) + nearYard(x, y) * 0.3, false) || 'blocked';
    if (k === 'certify' || k === 'weapons') return armoury(st, 1);
    if (k === 'shelter') { const c = st.works.find(w => w.type === 'control'); return siteWorks(st, 'shelter', freeCells(st, (x, y) => Math.hypot(x - c.x, y - c.y) >= REACH.shelterMin), (x, y) => distToGuests(st, x, y), false) || 'blocked'; }
  }
  return null;
}

// ---- player 2: optimises money and nothing else -----------------------------------------------
function optimiser(st) {
  const e = evalPark(st), R = ROUNDS[st.round];
  const u = st.pens.find(p => !p._seen); if (u) { const c = bestSpot(st, u, 'best'); if (c) return aSpot(st, c); }
  if (st.round >= 1 && e.hungry) { const a = lodgeFor(st, false); if (a) return a; }
  const n = notices(st);
  if (n.length && (e.g >= R.target || st.roundEnd - st.day <= n.length + 2)) return boardFix(st);
  if (e.total > e.cap + 60) { const a = moreRoom(st, 'best'); if (a && a.cost <= st.cash) return a; }
  const sw = st.works.find(w => w._seen && !st.tried.has(w)); if (sw) { st.tried.add(sw); const a = hide(st, sw); if (a) return a; }
  if (st.round >= 2) { const c = sceneSpot(st); if (c && c.cost <= st.cash) return aSpot(st, c); }
  return growAnimal(st, { reserve: 0, species: 4, near: 14, rand: 6, ownSpot: false, apart: false }) || growAnimal(st, { reserve: 0, species: 8, near: 30, rand: 30, ownSpot: false, apart: false, raw: true }) || (e.g < R.target ? 'poor' : null);
}

// ---- player 3: careful ------------------------------------------------------------------------
function careful(st) {
  const e = evalPark(st), R = ROUNDS[st.round];
  const u = st.pens.find(p => !p._seen); if (u) { const c = bestSpot(st, u, 'best'); if (c) return aSpot(st, c); }
  const weak = st.pens.find(p => SP[p.sp].hunter && p.fence < (p.sp === 'apex' ? 2 : 1)); if (weak) return aFence(st, weak, weak.sp === 'apex' ? 2 : 1);
  if (st.round >= 1 && e.hungry) { const a = lodgeFor(st, true); if (a) return a; }
  const n = notices(st), hunters = st.pens.filter(p => SP[p.sp].hunter), S = stations(st);
  const walkScore = (targets) => (x, y) => { const d = walkFrom(st, x, y); let s = 0, k = 0; for (const [tx, ty] of targets) { const v = d[ty * W + tx]; s += v < 0 ? 60 : v; k++; } return -(s / Math.max(1, k)); };
  if (n.length) {
    const k = n[0];
    if (k === 'station') { const U = uncovered(st), G = U.length ? U : guestCells(st); const cands = freeCells(st, (x, y) => distToGuests(st, x, y) <= 6 && G.filter(([gx, gy]) => Math.hypot(gx - x, gy - y) <= REACH.station).length >= G.length * 0.5).filter(() => st.rnd() < 0.5); const ws = walkScore(G.filter((_, i) => i % 3 === 0)); return siteWorks(st, 'station', cands, ws, true) || follower(st); }
    if (k === 'control') { const t = hunters.length ? penC(hunters.slice().sort((a, b) => SP[b.sp].menace - SP[a.sp].menace)[0]) : LABC; return siteWorks(st, 'control', freeCells(st, (x, y) => Math.hypot(x - t.x, y - t.y) <= 6), (x, y) => -Math.hypot(x - t.x, y - t.y), true) || follower(st); }
    if (k === 'certify' || k === 'weapons') return armoury(st, 2);
    if (k === 'shelter') { const c = st.works.find(w => w.type === 'control'); const cands = freeCells(st, (x, y) => { const d = Math.hypot(x - c.x, y - c.y); return d >= REACH.shelterMin && d <= REACH.shelterMin + 4; }); const d = walkFrom(st, c.x, c.y); return siteWorks(st, 'shelter', cands, (x, y) => { const v = d[y * W + x]; return v < 0 ? -99 : -v; }, true) || follower(st); }
  }
  if (e.total > e.cap + 60) { const a = moreRoom(st, 'best'); if (a && a.cost <= st.cash) return a; }
  const sw = st.works.find(w => w._seen && !st.tried.has(w)); if (sw) { st.tried.add(sw); const a = hide(st, sw); if (a) return a; }
  if (st.round >= 2 && S.length >= 2 && S.filter(w => w.armoury).length < 2 && st.cash >= COST.certify + 8) { const a = armoury(st, 2); if (a) return a; }
  if (st.round >= 1 && S.length && S.length < 4 && st.cash >= COST.station + 6) {   // a station within 8 walked cells of every hunter
    const ds = S.map(w => walkFrom(st, w.x, w.y)), far = hunters.find(p => Math.min(...ds.map(d => walkToPen(d, st, p))) > 8);
    if (far) { const c = penC(far), a = siteWorks(st, 'station', freeCells(st, (x, y) => Math.hypot(x - c.x, y - c.y) <= 5), (x, y) => -Math.hypot(x - c.x, y - c.y), true); if (a) return a; }
  }
  if (st.round >= 2) { const c = sceneSpot(st); if (c && c.cost <= st.cash - 5) return aSpot(st, c); }
  return growAnimal(st, { reserve: 5, species: 3, near: 12, rand: 8, ownSpot: true, apart: true }) || growAnimal(st, { reserve: 0, species: 8, near: 30, rand: 30, ownSpot: false, apart: false, raw: true }) || (e.g < R.target ? 'poor' : null);
}

// ---- the clock, the rounds and the attack (sections 5 and 8) ----------------------------------
function walkWorthy(st) { return st.pens.length >= 6 && st.spots.length >= 3; }
function secureScore(st) {              // rule 14: what makes the animals wait
  const S = stations(st), ds = S.map(w => walkFrom(st, w.x, w.y)); let s = 0;
  for (const p of st.pens) if (SP[p.sp].hunter && ds.some(d => walkToPen(d, st, p) <= 8)) s++;
  if (S.filter(w => w.armoury).length >= 2) s++;
  if (st.day - st.lastBreak >= 6) s++;
  if (st.pens.filter(p => SP[p.sp].hunter).every(p => p.fence >= 1)) s++;
  return Math.min(6, s);
}
function fire(st, why) { if (!st.attack) st.attack = { why, min: (st.t - st.skipped + st.cards) / 60, day: st.day, round: st.round }; }
function nextRound(st, sold) {
  st.round++; st.cards += 25; st.roundAt.push((st.t - st.skipped + st.cards) / 60); if (st.round === ARM_ROUND) st.armRoundDay = st.day;
  const R = ROUNDS[st.round]; st.cash += sold ? R.grant / 2 : R.grant; st.roundEnd = st.day + R.days; st.bridged = false; st.maxX = R.maxX;
}
function endDay(st) {
  const e = evalPark(st); st.cash += e.g * TICKET;
  const S = stations(st), ds = S.map(w => walkFrom(st, w.x, w.y)), ctl = st.works.find(w => w.type === 'control');
  for (const p of st.pens) {
    const watched = ctl && Math.hypot(penC(p).x - ctl.x, penC(p).y - ctl.y) <= REACH.watch;
    if (st.rnd() < SP[p.sp].menace * FENCE_F[p.fence] * (p._kept ? 1 : 2) * (watched ? 0.5 : 1)) {
      const walked = ds.length ? Math.min(40, ...ds.map(d => walkToPen(d, st, p))) : 40;
      st.cash = Math.max(0, st.cash - 0.25 * walked); st.breakouts++; st.lastBreak = st.day; p.broke++; st.respCells.push(walked);
    }
  }
  st.day++;
  if (st.armed && st.day - st.armDay >= ARM_CAP_DAYS + 4) { fire(st, 'day cap'); return; }
  if (!st.armed && st.round >= ARM_ROUND && st.day - st.armRoundDay >= 20) { fire(st, 'small park'); return; }
  if (st.round >= ROUNDS.length - 1) return;
  const met = e.g >= ROUNDS[st.round].target && notices(st).length === 0;
  if (met) { if (st.firstBell.length <= st.round) st.firstBell.push(!st.bridged); nextRound(st, false); }
  else if (st.day >= st.roundEnd) {
    if (!st.bridged) { st.bridged = true; st.misses++; st.cash += BRIDGE_M; st.roundEnd += BRIDGE_DAYS; st.cards += 10; }
    else {                              // a second miss: the board steps in, meets the notices by the letter and sets the next target
      st.firstBell.push(false); st.sold++; let k = 0;
      while (notices(st).length && k++ < 12) { const save = st.cash, e2 = evalPark(st); st.cash = 1e6; const a = boardFix(st); st.cash = save; if (!a || a === 'blocked') break; a.apply(); st.cash = Math.max(0, st.cash - a.cost); }
      nextRound(st, true);
    }
  }
}
function play(seed, who, chooser, secs) {
  const st = newState(seed, who); let guard = 0;
  while (!st.attack && guard++ < 4000) {
    if (!st.armed && st.round >= ARM_ROUND && walkWorthy(st)) { st.armed = true; st.armDay = st.day; st.armN = 2 + secureScore(st); }
    let a = chooser(st);
    if (a === 'blocked') { st.blocked++; a = null; st._want = true; } else if (a === 'poor') { a = null; st._want = true; } else if (a && a.cost > st.cash + 1e-9) { a = null; st._want = true; } else st._want = false;
    if (!a) {                           // nothing to do, or nothing affordable: the day runs on
      if (st._want) { st.poorDays++; st.stuckStreak++; st.maxStuck = Math.max(st.maxStuck, st.stuckStreak); } else st.idleDays++;
      st.skipped += (st.day + 1) * DAY_S - st.t - SKIP_S; st.t = (st.day + 1) * DAY_S; endDay(st); continue;
    }
    st.stuckStreak = 0;
    if (a.part && st.armed) { st.armCount++; if (st.armCount >= st.armN || st.day - st.armDay >= ARM_CAP_DAYS) { fire(st, 'mid-placement'); break; } }
    st.cash -= a.cost; a.apply(); st.actions = (st.actions || 0) + 1;
    st.t += secs * (0.7 + 0.6 * st.rnd());
    while (!st.attack && st.t >= (st.day + 1) * DAY_S) endDay(st);
  }
  if (!st.attack) st.never = true;
  return st;
}

// ---- the night's reading of the park (section 7) ----------------------------------------------
function nightFacts(st) {
  const e = evalPark(st), ctl = st.works.find(w => w.type === 'control') || { x: LAB.x, y: LAB.y - 1 }, sh = st.works.find(w => w.type === 'shelter');
  const S = stations(st), A = S.filter(w => w.armoury), dSeat = walkFrom(st, ctl.x, ctl.y);
  const m = (d) => d < 0 ? null : d * CELL_M;
  const armW = A.length ? Math.min(...A.map(w => dSeat[w.y * W + w.x]).filter(d => d >= 0).concat([999])) : 999;
  const armS = A.length ? Math.min(...A.map(w => Math.hypot(w.x - ctl.x, w.y - ctl.y))) : 0;
  // the letter against the foot: how much farther each covered path cell is on foot than on the plan
  let ratioSum = 0, ratioN = 0; const dS = S.map(w => walkFrom(st, w.x, w.y));
  for (const [gx, gy] of guestCells(st)) { let bi = -1, bd = 1e9; S.forEach((w, i) => { const d = Math.hypot(w.x - gx, w.y - gy); if (d < bd) { bd = d; bi = i; } }); if (bi < 0 || bd < 1) continue; const wd = dS[bi][gy * W + gx]; if (wd > 0) { ratioSum += wd / bd; ratioN++; } }
  // stops and the tour
  const relays = st.spots.map(s => ({ x: s.x, y: s.y, kind: 'relay' }));
  const extras = [...A.map(w => ({ x: w.x, y: w.y, kind: 'armoury key' })), ...st.works.filter(w => w.type === 'lodge').map(w => ({ x: w.x, y: w.y, kind: 'lodge valve' })), ...S.filter(w => !w.armoury).map(w => ({ x: w.x, y: w.y, kind: 'station breaker' }))];
  const end = sh || { x: 2, y: 10 };
  const nodes = [{ x: ctl.x, y: ctl.y }, end, ...relays, ...extras], D = nodes.map(n => walkFrom(st, n.x, n.y));
  const dist = (i, j) => { const d = D[i][nodes[j].y * W + nodes[j].x]; return d < 0 ? 3 * Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y) : d; };
  const tour = (stops) => { let cur = 0, len = 0; const left = stops.slice(); while (left.length) { let bi = 0; for (let i = 1; i < left.length; i++) if (dist(cur, left[i]) < dist(cur, left[bi])) bi = i; len += dist(cur, left[bi]); cur = left[bi]; left.splice(bi, 1); } return (len + dist(cur, 1)) * CELL_M; };
  let stops = relays.map((_, i) => i + 2); if (stops.length > 10) stops = stops.slice(0, 10);
  const rawTour = tour(stops), rawTasks = stops.length; let added = 0, dropped = 0;
  while (tour(stops) > TOUR_BAND[1] && stops.length > 3) { let bi = 0, bl = 1e9; for (let i = 0; i < stops.length; i++) { const l = tour(stops.filter((_, k) => k !== i)); if (l < bl) { bl = l; bi = i; } } stops.splice(bi, 1); dropped++; }
  const pool = extras.map((_, i) => i + 2 + relays.length).concat(relays.map((_, i) => i + 2).filter(i => !stops.includes(i)));
  while (tour(stops) < TOUR_BAND[0] && pool.length && stops.length < 12) { const mid = (TOUR_BAND[0] + TOUR_BAND[1]) / 2; let bi = 0, bl = 1e9; for (let i = 0; i < pool.length; i++) { const l = Math.abs(tour(stops.concat([pool[i]])) - mid); if (l < bl) { bl = l; bi = i; } } stops.push(pool[bi]); pool.splice(bi, 1); added++; }
  const fixedTour = tour(stops);
  // danger: an abstract 0 to 100 score (a guess at weights; what matters is the order and the correction)
  const hunters = st.pens.filter(p => SP[p.sp].hunter);
  let exposure = 0; for (const s of st.spots) for (const p of hunters) if (sees(st, s.x, s.y, p)) exposure++;
  const loose = hunters.reduce((a, p) => a + FENCE_F[p.fence], 0);
  let gap = 0; for (const s of st.spots) { const ds2 = dS.map(d => d[s.y * W + s.x]).filter(d => d >= 0); gap += ds2.length ? Math.min(...ds2) : 40; } gap /= Math.max(1, st.spots.length);
  const lives = Math.min(6, S.length);
  let refill = 0; const dA = A.map(w => walkFrom(st, w.x, w.y)); for (const s of st.spots) { const d3 = dA.map(d => d[s.y * W + s.x]).filter(d => d >= 0); refill += d3.length ? Math.min(...d3) : 40; } refill /= Math.max(1, st.spots.length);
  const raw = Math.max(0, Math.min(100, 12 + 1.5 * exposure + 4 * loose + 0.3 * Math.min(60, armW) + 0.5 * gap + 0.5 * refill - 4 * lives));
  const corrected = Math.max(42, Math.min(58, 50 + 0.3 * (raw - 50)));
  const shelterW = sh ? dSeat[sh.y * W + sh.x] : -1;
  return { guests: e.g, value: e.g * 0.15 + st.cash, pens: st.pens.length, spots: st.spots.length, pathCells: st.paths.length, stations: S.length, armouries: A.length, worksSeen: e.spoiled, scenes: e.scenes, hungry: e.hungry, screens: st.screens.length,
    armWalkM: armW >= 999 ? null : armW * CELL_M, armRulerM: A.length ? armS * 50 : null, armWalkCells: armW, armRulerCells: armS, shelterWalkM: shelterW < 0 ? null : shelterW * CELL_M, footOverPlan: ratioN ? ratioSum / ratioN : null,
    rawTour, fixedTour, rawTasks, tasks: stops.length, added, dropped, exposure, loose, gap, refill, lives, raw, corrected, packs: Math.round((corrected - raw) / 7), hunters: hunters.length };
}

// ---- run and report ---------------------------------------------------------------------------
const PLAYERS = [['follower', follower, 28], ['optimiser', optimiser, 32], ['careful', careful, 32]];
const q = (arr, p) => { const a = arr.filter(v => v != null && !Number.isNaN(v)).sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : NaN; };
const f0 = v => Number.isNaN(v) ? 'n/a' : Math.round(v).toString(), f1 = v => Number.isNaN(v) ? 'n/a' : v.toFixed(1), pc = v => (100 * v).toFixed(0) + '%';
const spread = (arr, f = f0) => `${f(q(arr, 0.1))} / ${f(q(arr, 0.5))} / ${f(q(arr, 0.9))}`;
const t0 = Date.now(), out = {};
for (const [name, fn, secs] of PLAYERS) {
  const runs = []; for (let s = 1; s <= SEEDS; s++) { const st = play(s, name, fn, secs); runs.push({ st, nf: nightFacts(st) }); }
  out[name] = runs;
}
console.log(`Design D simulation: ${SEEDS} seeds x 3 players, ${W}x${H} grid, a day is ${DAY_S} s. Spreads are 10th / median / 90th percentile.`);
console.log(`Assumed seconds per build action (a guess): ${PLAYERS.map(p => p[0] + ' ' + p[2]).join(', ')}; cards add 20 to 25 s each.\n`);
console.log('REACHING THE ATTACK');
for (const [name] of PLAYERS) {
  const R = out[name], A = R.filter(r => r.st.attack), n = R.length;
  console.log(`  ${name.padEnd(9)} reached ${pc(A.length / n)}; minutes of play ${spread(A.map(r => r.st.attack.min), f1)}; park day ${spread(A.map(r => r.st.attack.day))}; cut with a part in hand ${pc(A.filter(r => r.st.attack.why === 'mid-placement').length / n)}, by the day cap ${pc(A.filter(r => r.st.attack.why === 'day cap').length / n)}, small park ${pc(A.filter(r => r.st.attack.why === 'small park').length / n)}; before the IPO bell ${pc(A.filter(r => r.st.attack.round === 3).length / n)}, after it ${pc(A.filter(r => r.st.attack.round === 4).length / n)}`);
}
console.log('\nTHE ROUNDS (share passing each round at its first bell; bridge rounds and sales per run)');
for (const [name] of PLAYERS) {
  const R = out[name], n = R.length;
  console.log(`  ${name.padEnd(9)} first bell: ${[0, 1, 2, 3].map(i => ROUNDS[i].name + ' ' + pc(R.filter(r => r.st.firstBell[i]).length / n)).join(', ')}; bridge rounds ${(R.reduce((a, r) => a + r.st.misses, 0) / n).toFixed(2)}; sold ${(R.reduce((a, r) => a + r.st.sold, 0) / n).toFixed(2)}; build actions ${spread(R.map(r => r.st.actions))}; breakouts ${spread(R.map(r => r.st.breakouts))}; minutes when each round began: ${[0, 1, 2].map(i => ROUNDS[i + 1].name + ' ' + f1(q(R.map(r => r.st.roundAt[i]), 0.5))).join(', ')}`);
}
console.log('\nTHE PARK AT THE ATTACK');
for (const [name] of PLAYERS) {
  const R = out[name].map(r => r.nf);
  console.log(`  ${name.padEnd(9)} guests a day ${spread(R.map(r => r.guests))}; value $M ${spread(R.map(r => r.value))}; pens ${spread(R.map(r => r.pens))}; viewing spots ${spread(R.map(r => r.spots))}; path cells ${spread(R.map(r => r.pathCells))}; scenes (pens in one) ${spread(R.map(r => r.scenes))}; works in view ${f1(R.reduce((a, r) => a + r.worksSeen, 0) / R.length)}; screen cells ${f1(R.reduce((a, r) => a + r.screens, 0) / R.length)}`);
}
console.log('\nSTUCK (a "want" day is a day spent wanting something the cash cannot buy or the land cannot take)');
for (const [name] of PLAYERS) {
  const R = out[name].map(r => r.st), n = R.length;
  console.log(`  ${name.padEnd(9)} runs with 3 or more want-days in a row ${pc(R.filter(s => s.maxStuck >= 3).length / n)}; longest run of want-days ${spread(R.map(s => s.maxStuck))}; want-days per run ${f1(R.reduce((a, s) => a + s.poorDays, 0) / n)}; idle days per run (goal met, waiting for the day to end) ${f1(R.reduce((a, s) => a + s.idleDays, 0) / n)}; no legal site at all ${pc(R.filter(s => s.blocked > 0).length / n)} of runs; never attacked ${pc(R.filter(s => s.never).length / n)}`);
}
console.log('\nTHE NIGHT READS THE PARK');
for (const [name] of PLAYERS) {
  const R = out[name].map(r => r.nf), S = out[name].map(r => r.st);
  console.log(`  ${name}`);
  console.log(`    stations ${spread(R.map(r => r.stations))}; armouries ${spread(R.map(r => r.armouries))}; hunters' pens ${spread(R.map(r => r.hunters))}; animals waited for ${spread(S.map(s => s.armN || 0))} parts after arming`);
  console.log(`    command center to nearest armoury: on the plan ${spread(R.map(r => r.armRulerM))} m, on foot ${spread(R.map(r => r.armWalkM))} m; armoury cut off on foot ${pc(R.filter(r => r.armWalkM == null).length / R.length)}`);
  console.log(`    on foot / on the plan, station to the paths it covers: ${spread(R.map(r => r.footOverPlan), v => v.toFixed(2))}; command center to shelter on foot ${spread(R.map(r => r.shelterWalkM))} m`);
  console.log(`    relay tour before the generator ${spread(R.map(r => r.rawTour))} m with ${spread(R.map(r => r.rawTasks))} tasks; after ${spread(R.map(r => r.fixedTour))} m with ${spread(R.map(r => r.tasks))} tasks; in band after ${pc(R.filter(r => r.fixedTour >= TOUR_BAND[0] && r.fixedTour <= TOUR_BAND[1]).length / R.length)} (before ${pc(R.filter(r => r.rawTour >= TOUR_BAND[0] && r.rawTour <= TOUR_BAND[1]).length / R.length)}); parks given extra tasks ${pc(R.filter(r => r.added > 0).length / R.length)}, parks with relays dropped ${pc(R.filter(r => r.dropped > 0).length / R.length)}`);
  console.log(`    danger before ${spread(R.map(r => r.raw))}, after ${spread(R.map(r => r.corrected))}; hunting packs added (+) or held (-) ${spread(R.map(r => r.packs))}; hunters that can see a relay ${spread(R.map(r => r.exposure))}; relay to nearest station on foot ${spread(R.map(r => r.gap * CELL_M))} m, to nearest armoury ${spread(R.map(r => r.refill * CELL_M))} m`);
}
console.log(`\nran in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
