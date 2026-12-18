// Draft B, themed districts: the day rules on the game's 30x20 grid, three scripted players.
// Run: node sim.mjs                      (240 seeds, prints the tables of section 11)
//      node sim.mjs --dump optimiser 7    (one finished park as JSON: a prebuilt park for "attack now")
//      node sim.mjs --map careful 7       (the same park as a text map)
// No dependencies. Every constant marked TUNE is a starting value the simulation was tuned on.

const W = 30, H = 20, CELL_M = 24;          // a cell is 24 m in the walked world (inventory.md)
const SEEDS = 240;
const DAY_S = 24;                            // TUNE seconds of play per park day
const CARD_S = 20, SIREN_S = 10;             // the clock stops for a round card and for a siren

// ---------- species: three tags each, four species per tag ----------
const SP = {
  raptor: { tags: ['Cretaceous', 'Small', 'Hunter'], side: 3, price: 10, worth: 12, risk: 0.025, heavy: true,  menace: 4 },
  compy:  { tags: ['Jurassic',   'Small', 'Hunter'], side: 3, price: 5,  worth: 6,  risk: 0.005, heavy: false, menace: 1 },
  dilo:   { tags: ['Jurassic',   'Small', 'Hunter'], side: 3, price: 9,  worth: 10, risk: 0.02,  heavy: true,  menace: 3 },
  galli:  { tags: ['Cretaceous', 'Small', 'Gentle'], side: 3, price: 6,  worth: 5,  risk: 0,     heavy: false, menace: 0 },
  stego:  { tags: ['Jurassic',   'Giant', 'Gentle'], side: 4, price: 8,  worth: 7,  risk: 0,     heavy: false, menace: 0 },
  trike:  { tags: ['Cretaceous', 'Giant', 'Gentle'], side: 4, price: 9,  worth: 8,  risk: 0,     heavy: false, menace: 0 },
  diplo:  { tags: ['Jurassic',   'Giant', 'Gentle'], side: 4, price: 12, worth: 11, risk: 0,     heavy: false, menace: 0 },
  rex:    { tags: ['Cretaceous', 'Giant', 'Hunter'], side: 4, price: 22, worth: 24, risk: 0.03,  heavy: true,  menace: 8 },
};
const NOVELTY = [1, 0.5, 0.25];              // first, second, later pens of one species
const PRICE = { plaza: 3, path: 0.2, station: 8, cert: 12, weapon: 1, cc: 4, shelter: 6, stun: 1 };
const REG = { stationReach: 10, shelterGap: 10, perHeavy: 3, uglyWithin: 3, uglyCut: 0.75, ccSees: 8 };
const INCOME_DIV = 70;                       // TUNE a day earns value / 70

// rounds: one new rule each. target is park value in $M.
const ROUNDS = [
  { name: 'Seed',     target: 12,  cheque: 0,  unlock: ['raptor'],                   days: 4  }, // a plaza and a pen
  { name: 'Series A', target: 80,  cheque: 14, unlock: ['compy', 'dilo', 'galli'],   days: 10 }, // themes
  { name: 'Series B', target: 165, cheque: 30, unlock: ['diplo', 'stego', 'trike'],  days: 16 }, // a second plaza, and a pen on two
  { name: 'Licence',  target: 0,   cheque: 30, unlock: [],                           days: 8  }, // Reg 7: stations, command center, shelter
  { name: 'IPO',      target: 300, cheque: 20, unlock: ['rex'],                      days: 26 }, // Reg 14: heavy weapons
];
const LATE_CUT = 0.75;                       // a round closed after its date pays 75%
const BRIDGE_DAYS = 8;                       // a missed bell gives eight more days and $10M once, then the park lists anyway

// ---------- helpers ----------
function rng32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const idx = (x, y) => y * W + x;
const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function rectAdj(a, b) { // share an edge of at least one cell
  const xo = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const yo = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return ((a.x + a.w === b.x || b.x + b.w === a.x) && yo > 0) || ((a.y + a.h === b.y || b.y + b.h === a.y) && xo > 0);
}
function rectDist(a, b) { // straight-line gap between rect centres, in cells
  return Math.hypot(a.x + a.w / 2 - b.x - b.w / 2, a.y + a.h / 2 - b.y - b.h / 2);
}

// ---------- the site ----------
// terrain: 0 open, 1 forest (buildable), 2 ridge, 3 water, 4 bridge (path only)
function makeSite(seed) {
  const r = rng32(seed * 7919 + 13), t = new Uint8Array(W * H);
  let y = 2 + Math.floor(r() * 3);
  for (let x = 0; x < W; x++) {
    t[idx(x, y)] = 3;
    if (r() < 0.35) { const ny = Math.max(1, Math.min(6, y + (r() < 0.5 ? 1 : -1))); t[idx(x, ny)] = 3; y = ny; }
  }
  for (const bx of [5 + Math.floor(r() * 7), 18 + Math.floor(r() * 7)]) for (let yy = 0; yy < 8; yy++) if (t[idx(bx, yy)] === 3) t[idx(bx, yy)] = 4;
  const safe = (x, yy) => !(x >= 11 && x <= 20 && yy >= 15);
  for (let k = 0; k < 2; k++) {
    const len = 4 + Math.floor(r() * 4), hor = r() < 0.5, x0 = 2 + Math.floor(r() * 22), y0 = 8 + Math.floor(r() * 7);
    for (let i = 0; i < len; i++) { const x = x0 + (hor ? i : 0), yy = y0 + (hor ? 0 : i); if (inb(x, yy) && safe(x, yy) && t[idx(x, yy)] === 0) t[idx(x, yy)] = 2; }
  }
  for (let k = 0; k < 4; k++) {
    const x0 = Math.floor(r() * 27), y0 = 7 + Math.floor(r() * 10);
    for (let dx = 0; dx < 3; dx++) for (let dy = 0; dy < 3; dy++) if (safe(x0 + dx, y0 + dy) && t[idx(x0 + dx, y0 + dy)] === 0) t[idx(x0 + dx, y0 + dy)] = 1;
  }
  return t;
}

// occupancy: 0 free, 1 guest path, 2 service road, 3 plaza, 4 building (walk node), 5 pen
function newGame(seed) {
  const st = {
    seed, r: rng32(seed), terr: makeSite(seed), occ: new Uint8Array(W * H),
    pens: [], plazas: [], stations: [], cc: null, shelter: null,
    vc: { x: 14, y: 18, w: 2, h: 2 }, lab: { x: 17, y: 18, w: 2, h: 2 },
    cash: 16, day: 0, clock: 0, paused: 0, round: 0, roundStart: 0, bridges: 0,
    licensed: false, reg14: false, unlocked: new Set(ROUNDS[0].unlock),
    belled: false, bellDay: null, bellMerit: false, armDay: null, attack: null,
    bad: new Set(), stuckDays: 0, doneDays: 0, noSpot: 0, waitRun: 0, maxWait: 0, sirens: 0, shutDays: 0, lateRounds: 0, actions: 0, nextId: 1,
    roundClock: [],
  };
  for (const b of [st.vc, st.lab]) for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) st.occ[idx(b.x + dx, b.y + dy)] = 4;
  for (let x = 13; x <= 19; x++) st.occ[idx(x, 17)] = 1;
  return st;
}
const buildable = (st, x, y) => inb(x, y) && st.occ[idx(x, y)] === 0 && st.terr[idx(x, y)] < 2;
function rectFree(st, x, y, w, h) { for (let dx = 0; dx < w; dx++) for (let dy = 0; dy < h; dy++) if (!buildable(st, x + dx, y + dy)) return false; return true; }
const walkable = (st, i) => st.occ[i] >= 1 && st.occ[i] <= 4;
const pathable = (st, x, y) => inb(x, y) && st.occ[idx(x, y)] === 0 && (st.terr[idx(x, y)] < 2 || st.terr[idx(x, y)] === 4);

// The path lays itself: shortest run of free cells from the new thing's edge to the network.
function route(st, rect) {
  const prev = new Int32Array(W * H).fill(-2), q = [];
  for (let dx = 0; dx < rect.w; dx++) for (let dy = 0; dy < rect.h; dy++) for (const [ax, ay] of DIRS) {
    const x = rect.x + dx + ax, y = rect.y + dy + ay;
    if (!inb(x, y) || (x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h)) continue;
    const i = idx(x, y);
    if (prev[i] !== -2) continue;
    if (walkable(st, i)) return [];                 // already touches the network
    if (pathable(st, x, y)) { prev[i] = -1; q.push(i); }
  }
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % W, y = (i - x) / W;
    for (const [ax, ay] of DIRS) {
      const nx = x + ax, ny = y + ay; if (!inb(nx, ny)) continue; const j = idx(nx, ny);
      if (prev[j] !== -2) continue;
      if (walkable(st, j)) { const out = []; let c = i; while (c !== -1) { out.push(c); c = prev[c]; } return out; }
      if (pathable(st, nx, ny)) { prev[j] = i; q.push(j); }
    }
  }
  return null;
}
function bfs(st, from) { // walking distance over paths, roads, plazas and doors
  const d = new Int16Array(W * H).fill(-1), q = [];
  for (let dx = 0; dx < from.w; dx++) for (let dy = 0; dy < from.h; dy++) { const i = idx(from.x + dx, from.y + dy); d[i] = 0; q.push(i); }
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % W, y = (i - x) / W;
    for (const [ax, ay] of DIRS) { const nx = x + ax, ny = y + ay; if (!inb(nx, ny)) continue; const j = idx(nx, ny); if (d[j] < 0 && walkable(st, j)) { d[j] = d[i] + 1; q.push(j); } }
  }
  return d;
}
function distTo(d, rect) { let b = 999; for (let dx = 0; dx < rect.w; dx++) for (let dy = 0; dy < rect.h; dy++) { const v = d[idx(rect.x + dx, rect.y + dy)]; if (v >= 0 && v < b) b = v; } return b; }

// ---------- the core rule ----------
// A tag carried by three pens of different species on one plaza is a theme there.
// A pen shown on at least one open plaza is worth its value once, plus once more for each
// theme it carries on each plaza it faces (at most two plazas).
function refresh(pl) { // cache: tag counts over the distinct species on this plaza
  pl.cnt = {}; pl.species = new Set(); pl.eff = new Set();
  for (const p of pl.members) { if (pl.species.has(p.sp)) continue; pl.species.add(p.sp); pl.eff.add(p.id); for (const t of SP[p.sp].tags) pl.cnt[t] = (pl.cnt[t] || 0) + 1; }
}
const carried = (pen, pl) => pl.eff.has(pen.id) ? SP[pen.sp].tags.reduce((a, t) => a + (pl.cnt[t] >= 3 ? 1 : 0), 0) : 0;
const themesOf = pl => Object.keys(pl.cnt).filter(t => pl.cnt[t] >= 3);
function refreshCover(st) { for (const pl of st.plazas) { pl.ugly = st.stations.some(s => rectDist(s, pl) <= REG.uglyWithin); pl.covered = st.stations.some(s => rectDist(s, pl) <= REG.stationReach); } }
const factor = pl => pl.ugly ? REG.uglyCut : 1;
function heavyNeeded(st) { return REG.perHeavy * st.pens.filter(p => SP[p.sp].heavy).length; }
function reg14ok(st) { return st.stations.reduce((a, s) => a + (s.armoury ? s.weapons : 0), 0) >= heavyNeeded(st); }
function parkValue(st, potential = false) {
  let v = 0; const off = st.reg14 && !reg14ok(st);
  for (const p of st.pens) {
    if (off && SP[p.sp].heavy && !potential) continue;          // off show until the weapons are held
    let base = 0, bonus = 0;
    for (const pl of p.pl) {
      if (!potential && (pl.shut > 0 || (st.licensed && !pl.covered))) continue;
      const f = factor(pl); if (f > base) base = f; bonus += carried(p, pl) * f;
    }
    v += SP[p.sp].worth * p.nov * (base + bonus);
  }
  return v;
}
const novOf = (st, sp) => NOVELTY[Math.min(st.pens.filter(p => p.sp === sp).length, 2)];
// what a set of pens would earn in theme bonuses on one plaza
function bonusOf(list) { // list: [{sp, w}] ; distinct species only count
  const seen = new Set(), eff = [], cnt = {};
  for (const p of list) { if (seen.has(p.sp)) continue; seen.add(p.sp); eff.push(p); for (const t of SP[p.sp].tags) cnt[t] = (cnt[t] || 0) + 1; }
  let v = 0; for (const p of eff) for (const t of SP[p.sp].tags) if (cnt[t] >= 3) v += p.w;
  return v;
}
const asList = pens => pens.map(p => ({ sp: p.sp, w: SP[p.sp].worth * p.nov }));

// ---------- placing ----------
function penSpots(st, sp, pl) { // every legal place for this pen that touches this plaza
  const s = SP[sp].side, out = [];
  const tryAt = (x, y) => {
    if (!rectFree(st, x, y, s, s)) return;
    const rect = { x, y, w: s, h: s }, touch = st.plazas.filter(q => rectAdj(rect, q));
    if (touch.length > 2) return;                   // a pen faces two plazas at most
    out.push({ x, y, touch });
  };
  for (let x = pl.x - s + 1; x <= pl.x + 1; x++) { tryAt(x, pl.y - s); tryAt(x, pl.y + 2); }
  for (let y = pl.y - s + 1; y <= pl.y + 1; y++) { tryAt(pl.x - s, y); tryAt(pl.x + 2, y); }
  return out;
}
function penGain(st, sp, spot) { // the number in the player's hand
  const w = SP[sp].worth * novOf(st, sp);
  let g = 0, base = 0;
  for (const pl of spot.touch) { const f = factor(pl); if (f > base) base = f; g += f * (bonusOf([...asList(pl.members), { sp, w }]) - bonusOf(asList(pl.members))); }
  return g + w * base;
}
function placePen(st, sp, spot) {
  const s = SP[sp].side;
  const pen = { id: st.nextId++, sp, x: spot.x, y: spot.y, w: s, h: s, nov: novOf(st, sp), pl: [...spot.touch] };
  for (let dx = 0; dx < s; dx++) for (let dy = 0; dy < s; dy++) st.occ[idx(pen.x + dx, pen.y + dy)] = 5;
  st.pens.push(pen); for (const pl of pen.pl) { pl.members.push(pen); refresh(pl); }
  st.cash -= SP[sp].price; return pen;
}
function plazaLegal(st, x, y) {
  if (st.bad.has(idx(x, y)) || !rectFree(st, x, y, 2, 2)) return null;
  const rect = { x, y, w: 2, h: 2 }, touch = st.pens.filter(p => rectAdj(rect, p));
  if (touch.some(p => p.pl.length >= 2)) return null;
  return { x, y, touch };
}
function room(st, x, y, s = 3) { // how many pens of this side could still be laid against a plaza here
  let n = 0;
  for (let px = x - s + 1; px <= x + 1; px++) { if (rectFree(st, px, y - s, s, s)) n++; if (rectFree(st, px, y + 2, s, s)) n++; }
  for (let py = y - s + 1; py <= y + 1; py++) { if (rectFree(st, x - s, py, s, s)) n++; if (rectFree(st, x + 2, py, s, s)) n++; }
  return n;
}
function placePlaza(st, spot) {
  const rect = { x: spot.x, y: spot.y, w: 2, h: 2 }, path = route(st, rect);
  if (path === null) return null;
  const cost = PRICE.plaza + PRICE.path * path.length;
  if (cost > st.cash) return null;
  const pl = { id: st.nextId++, x: spot.x, y: spot.y, w: 2, h: 2, shut: 0, members: [...spot.touch] };
  for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) st.occ[idx(pl.x + dx, pl.y + dy)] = 3;
  for (const i of path) st.occ[i] = 1;
  for (const p of spot.touch) p.pl.push(pl);
  refresh(pl); st.plazas.push(pl); refreshCover(st); st.cash -= cost; return pl;
}
function placeBuilding(st, kind, x, y) { // 1x1, joined by a free service road
  if (!buildable(st, x, y)) return null;
  const rect = { x, y, w: 1, h: 1 }, path = route(st, rect);
  if (path === null || PRICE[kind] > st.cash) return null;
  st.occ[idx(x, y)] = 4; for (const i of path) st.occ[i] = 2;
  st.cash -= PRICE[kind];
  const b = { id: st.nextId++, x, y, w: 1, h: 1 };
  if (kind === 'station') { b.armoury = false; b.weapons = 0; st.stations.push(b); refreshCover(st); } else st[kind] = b;
  return b;
}
function cellsWhere(st, pred) { const out = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (buildable(st, x, y) && pred(x, y)) out.push({ x, y, w: 1, h: 1 }); return out; }
const pick = (st, arr) => arr[Math.floor(st.r() * arr.length)];
const isHunter = p => SP[p.sp].tags[2] === 'Hunter';
const hunterPlazas = st => st.plazas.filter(pl => pl.members.some(isHunter));

// ---------- the advisor: names what, never where ----------
const TAGS = ['Jurassic', 'Cretaceous', 'Small', 'Giant', 'Hunter', 'Gentle'];
const income = st => parkValue(st) / INCOME_DIV;
const coveredRect = (st, rect) => st.stations.some(s => rectDist(s, rect) <= REG.stationReach);
function regulationJob(st) {
  if (!st.licensed) return null;
  if (!st.cc) return 'cc';
  if (!st.shelter) return 'shelter';
  if (st.plazas.some(pl => !pl.covered)) return 'station';
  if (st.reg14 && !reg14ok(st)) return 'weapons';
  return null;
}
function bestPen(st, o = {}) { // the best pen on any plaza, by value per dollar
  let best = null; const reach = st.cash + 4 * income(st);
  for (const sp of st.unlocked) {
    if (novOf(st, sp) === 0 || SP[sp].price > reach || (o.filter && !o.filter(sp))) continue;
    for (const pl of st.plazas) for (const spot of penSpots(st, sp, pl)) {
      if (o.single && spot.touch.length > 1) continue;
      if (o.spotFilter && !o.spotFilter(sp, spot)) continue;
      const g = penGain(st, sp, spot), r = g / SP[sp].price * (o.bias ? o.bias(sp) : 1);
      if (g > 0 && (!best || r > best.r)) best = { sp, spot, g, pl, r };
    }
  }
  return best;
}
// A plan: a plaza, and the pens that would make a theme on it. Fresh ground, or laid against pens already built (double duty).
function bestPlan(st, o = {}) {
  const avail = [...st.unlocked].map(sp => ({ sp, w: SP[sp].worth * novOf(st, sp), price: SP[sp].price })).filter(a => a.w > 0 && (!o.filter || o.filter(a.sp)));
  let best = null;
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const s = plazaLegal(st, x, y); if (!s) continue;
    if (o.spotOk && !o.spotOk(s)) continue;
    const rect = { x, y, w: 2, h: 2 }, rm = room(st, x, y);
    const extra = st.licensed && !coveredRect(st, rect) ? PRICE.station : 0;   // ground outside every station's 500 m costs a station more
    if (s.touch.length === 0) {
      if (rm < 6) continue;
      const near = st.plazas.length ? Math.min(...st.plazas.map(p => rectDist(p, rect))) : rectDist(st.vc, rect);
      if (near < 4) continue;
    }
    const rm4 = room(st, x, y, 4);
    const have = new Set(s.touch.map(p => p.sp)), f = st.stations.some(q => rectDist(q, rect) <= REG.uglyWithin) ? REG.uglyCut : 1;
    for (const t of TAGS) {
      const c = new Set(s.touch.filter(p => SP[p.sp].tags.includes(t)).map(p => p.sp)).size, need = Math.max(0, 3 - c);
      if (need > 0 && rm < need * 3) continue;
      const add = avail.filter(a => SP[a.sp].tags.includes(t) && !have.has(a.sp)).sort((a, b) => b.w / b.price - a.w / a.price).slice(0, need);
      if (add.length < need || add.filter(a => SP[a.sp].side === 4).length * 2 > rm4) continue;
      const gain = f * (bonusOf([...asList(s.touch), ...add]) + add.reduce((q, a) => q + a.w, 0));
      const cost = PRICE.plaza + 1 + extra + add.reduce((q, a) => q + a.price, 0), r = gain / cost + rm * 1e-4;
      if (gain > 0 && (!best || r > best.r)) best = { spot: s, add: add.map(a => a.sp), gain, cost, r, tag: t };
    }
  }
  return best;
}
function runPlan(st, loose, spotFilter) { // returns a move, null (wait for money) or 'drop'
  const P = st.plan;
  if (!P.pl) {
    if (st.cash < PRICE.plaza + 2) return null;
    return () => { const pl = placePlaza(st, P.spot); if (!pl) { st.bad.add(idx(P.spot.x, P.spot.y)); st.plan = null; st.noSpot++; return null; } P.pl = pl; if (!P.add.length) st.plan = null; return pl; };
  }
  const sp = P.add[0];
  let spots = penSpots(st, sp, P.pl); if (spotFilter) spots = spots.filter(s => spotFilter(sp, s));
  if (!spots.length) { st.plan = null; st.noSpot++; return 'drop'; }
  if (SP[sp].price > st.cash) return null;
  const spot = loose ? pick(st, spots) : spots.reduce((a, b) => penGain(st, sp, b) > penGain(st, sp, a) ? b : a);
  return () => { P.add.shift(); if (!P.add.length) st.plan = null; return placePen(st, sp, spot); };
}

// ---------- three players ----------
// 1. Follower: does what the advisor names, and puts it on any ground the game lights.
//    The advisor names the best pen for a plaza, a new plaza when the plazas are full, and one
//    double-duty plan when Series B and the IPO round open. It never names a spot.
function follower(st) {
  const job = regulationJob(st);
  if (job) return regulationMove(st, job, 'follower');
  if (st.plazas.length === 0) return newPlaza(st, 'random');
  if ((st.round === 2 || st.round === 4) && st.lesson !== st.round) {
    st.lesson = st.round;
    const plan = bestPlan(st);
    if (plan && plan.spot.touch.length) { // "against the diplodocus": any lit spot that touches the same pen
      const anchor = plan.spot.touch[0], c = [];
      for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) { const s = plazaLegal(st, x, y); if (s && s.touch.includes(anchor) && room(st, x, y) >= 3 * plan.add.length) c.push(s); }
      if (c.length) st.plan = { spot: pick(st, c), add: [...plan.add] };
    }
  }
  if (st.plan) { const m = runPlan(st, true); if (m !== 'drop') return m; }
  const best = bestPen(st, { single: true });
  if (best) {
    if (SP[best.sp].price > st.cash) return null;                   // waits for the money
    const spots = penSpots(st, best.sp, best.pl).filter(s => s.touch.length === 1 && penGain(st, best.sp, s) > 0);
    return () => placePen(st, best.sp, pick(st, spots));
  }
  if ([...st.unlocked].some(sp => novOf(st, sp) > 0)) return newPlaza(st, 'random');
  return null;
}
// 2. Optimiser: the most value per dollar, the least regulation that passes.
function optimiser(st) {
  const job = regulationJob(st);
  if (job) return regulationMove(st, job, 'optimiser');
  if (st.plazas.length === 0) return newPlaza(st, 'room');
  if (st.plan) { const m = runPlan(st, false); if (m !== 'drop') return m; }
  const pen = bestPen(st), plan = bestPlan(st);
  if (plan && plan.cost <= st.cash + 8 * income(st) && (!pen || plan.r > pen.r)) { st.plan = { spot: plan.spot, add: [...plan.add] }; const m = runPlan(st, false); if (m !== 'drop') return m; }
  if (pen) return SP[pen.sp].price <= st.cash ? () => placePen(st, pen.sp, pen.spot) : null;
  return null;
}
// 3. Careful: no hunter on two plazas, a station within 150 m of every hunter, the weapons spread out,
//    the command center away from the hunters, $5M kept back.
function careful(st) {
  const job = regulationJob(st);
  if (job) return regulationMove(st, job, 'careful');
  if (st.licensed) { const extra = carefulSecurity(st); if (extra) return extra; }
  if (st.plazas.length === 0) return newPlaza(st, 'room');
  const oneFace = (sp, spot) => SP[sp].tags[2] !== 'Hunter' || spot.touch.length === 1;
  const bias = sp => SP[sp].tags[2] === 'Gentle' ? 1.15 : 1;
  const keep = st.licensed ? 5 : 0;
  if (st.plan) { const m = runPlan(st, false, oneFace); if (m !== 'drop') return m; }
  const pen = bestPen(st, { spotFilter: oneFace, bias }), plan = bestPlan(st, { spotOk: s => !s.touch.some(isHunter) });
  if (plan && plan.cost <= st.cash - keep + 8 * income(st) && (!pen || plan.r > pen.r)) { st.plan = { spot: plan.spot, add: [...plan.add] }; const m = runPlan(st, false, oneFace); if (m !== 'drop') return m; }
  if (pen) return SP[pen.sp].price <= st.cash - keep ? () => placePen(st, pen.sp, pen.spot) : null;
  return null;
}
function carefulSecurity(st) { // a station within 6 walked cells of every plaza that shows a hunter; each of those an armoury
  for (const pl of hunterPlazas(st)) {
    const d = bfs(st, pl);
    if (st.stations.some(s => distTo(d, s) <= 6)) continue;
    if (pl.triedStation) continue;
    if (st.cash < PRICE.station) return null;
    const c = cellsWhere(st, (x, y) => { const b = { x, y, w: 1, h: 1 }, g = rectDist(b, pl); return g > REG.uglyWithin && g <= 5.5 && !st.plazas.some(q => rectDist(b, q) <= REG.uglyWithin); });
    pl.triedStation = true;
    if (c.length === 0) continue;
    c.sort((a, b) => rectDist(a, pl) - rectDist(b, pl));
    return () => placeBuilding(st, 'station', c[0].x, c[0].y);
  }
  if (st.reg14) {
    const near = st.stations.filter(s => !s.armoury && hunterPlazas(st).some(pl => rectDist(s, pl) <= 6));
    if (near.length && st.cash >= PRICE.cert + 8) return () => { const s = near[0]; s.armoury = true; st.cash -= PRICE.cert; spreadWeapons(st); return s; };
  }
  return null;
}
function spreadWeapons(st) { const a = st.stations.filter(s => s.armoury), n = a.reduce((t, s) => t + s.weapons, 0); a.forEach((s, i) => { s.weapons = Math.floor(n / a.length) + (i < n % a.length ? 1 : 0); }); }

function newPlaza(st, how) { // fresh ground: the game lights only cells with room for pens, 4 to 10 cells from another plaza
  if (st.cash < PRICE.plaza + 2) return null;
  const c = [];
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const s = plazaLegal(st, x, y); if (!s || s.touch.length) continue;
    const rm = room(st, x, y); if (rm < 6) continue;
    const rect = { x, y, w: 2, h: 2 };
    const near = st.plazas.length ? Math.min(...st.plazas.map(p => rectDist(p, rect))) : rectDist(st.vc, rect);
    if (near < 4 || near > 12) continue;
    c.push({ s, rm, near });
  }
  if (c.length === 0) { st.noSpot++; return null; }
  let ch;
  if (how === 'random') ch = pick(st, c);
  else { c.sort((a, b) => b.rm - a.rm || a.near - b.near); ch = c[0]; }
  return () => { const pl = placePlaza(st, ch.s); if (!pl) st.bad.add(idx(ch.s.x, ch.s.y)); return pl; };
}

function regulationMove(st, job, who) {
  const cellR = (x, y) => ({ x, y, w: 1, h: 1 });
  const clearOfPlazas = (x, y) => !st.plazas.some(q => rectDist(cellR(x, y), q) <= REG.uglyWithin);
  const tryEach = (kind, c) => () => { for (const b of c.slice(0, 80)) { const r = placeBuilding(st, kind, b.x, b.y); if (r) return r; } st.noSpot++; return null; };
  if (job === 'cc') {
    if (st.cash < PRICE.cc) return null;
    const hp = hunterPlazas(st), all = st.plazas;
    let c = cellsWhere(st, () => true), score;
    if (who === 'optimiser') score = b => -hp.filter(p => rectDist(b, p) <= REG.ccSees).length * 100 + Math.min(...all.map(p => rectDist(b, p)));   // sees the most hunters: the fastest answers
    else if (who === 'careful') score = b => -Math.min(...(hp.length ? hp : all).map(p => rectDist(b, p))) + 0.3 * rectDist(b, st.vc);             // far from the hunters, near the gate
    else { const cx = all.reduce((a, p) => a + p.x, 0) / all.length, cy = all.reduce((a, p) => a + p.y, 0) / all.length; c = c.filter(b => Math.hypot(b.x - cx, b.y - cy) <= 6); score = () => st.r(); }
    if (c.length === 0) { st.noSpot++; return null; }
    c = c.map(b => ({ b, k: score(b) })).sort((a, b) => a.k - b.k).map(o => o.b);
    return tryEach('cc', c);
  }
  if (job === 'shelter') {
    if (st.cash < PRICE.shelter) return null;
    let c = cellsWhere(st, (x, y) => rectDist(cellR(x, y), st.cc) >= REG.shelterGap);
    if (c.length === 0) { st.noSpot++; return null; }
    if (who === 'follower') c = [pick(st, c), pick(st, c), pick(st, c)];
    else c.sort((a, b) => rectDist(a, st.cc) - rectDist(b, st.cc));  // as near as the rule allows
    return tryEach('shelter', c);
  }
  if (job === 'station') {
    if (st.cash < PRICE.station) return null;
    const unc = st.plazas.filter(pl => !pl.covered);
    let c;
    if (who === 'optimiser') { // fewest stations: the cell that covers the most plazas, out of sight of all of them
      c = cellsWhere(st, clearOfPlazas);
      const k = b => unc.filter(p => rectDist(b, p) <= REG.stationReach).length * 100 + st.plazas.filter(p => rectDist(b, p) <= REG.stationReach - 2).length;
      c = c.map(b => ({ b, k: k(b) })).filter(o => o.k >= 100).sort((a, b) => b.k - a.k).map(o => o.b);
      if (!c.length) c = cellsWhere(st, (x, y) => unc.some(p => rectDist(cellR(x, y), p) <= REG.stationReach));
    } else if (who === 'careful') { // beside the first uncovered plaza, a hunter's first
      const hp = hunterPlazas(st), t = unc.find(p => hp.includes(p)) || unc[0];
      c = cellsWhere(st, (x, y) => clearOfPlazas(x, y) && rectDist(cellR(x, y), t) <= 6.5).sort((a, b) => rectDist(a, t) - rectDist(b, t));
      if (!c.length) c = cellsWhere(st, (x, y) => rectDist(cellR(x, y), t) <= REG.stationReach).sort((a, b) => rectDist(a, t) - rectDist(b, t));
    } else { // the follower drops it anywhere in the lit ring round the plaza the advisor points at
      const t = unc[0]; c = cellsWhere(st, (x, y) => rectDist(cellR(x, y), t) <= REG.stationReach);
      c = c.length ? [pick(st, c), pick(st, c), pick(st, c), pick(st, c)] : [];
    }
    if (!c.length) { st.noSpot++; return null; }
    return tryEach('station', c);
  }
  if (job === 'weapons') { // the letter: one armoury holds them all
    const have = st.stations.filter(s => s.armoury), need = heavyNeeded(st) - have.reduce((a, s) => a + s.weapons, 0);
    if (have.length === 0) {
      if (st.cash < PRICE.cert + need * PRICE.weapon) return null;
      const s = who === 'follower' ? pick(st, st.stations) : st.stations[0];
      return () => { s.armoury = true; s.weapons = need; st.cash -= PRICE.cert + need * PRICE.weapon; return s; };
    }
    if (st.cash < need * PRICE.weapon) return null;
    return () => { have[0].weapons += need; st.cash -= need * PRICE.weapon; if (who === 'careful') spreadWeapons(st); return have[0]; };
  }
  return null;
}

// ---------- security, as the animals judge it ----------
function security(st) {
  const hp = hunterPlazas(st);
  let a = 1;
  if (hp.length) a = hp.filter(pl => { const d = bfs(st, pl); return st.stations.some(s => distTo(d, s) <= 6); }).length / hp.length;
  const heavy = st.pens.filter(p => SP[p.sp].heavy).length, arm = st.stations.filter(s => s.armoury).length;
  const b = heavy === 0 ? 1 : Math.min(1, arm / Math.max(1, Math.ceil(heavy / 2)));
  return 0.6 * a + 0.4 * b;
}

// ---------- a day ----------
function endDay(st) {
  st.day++;
  const v = parkValue(st);
  st.cash += v / INCOME_DIV;
  for (const pl of st.plazas) if (pl.shut > 0) { pl.shut--; st.shutDays++; }
  if (st.licensed) for (const p of st.pens) { // breakouts: one chance a day for each plaza the pen faces
    const s = SP[p.sp]; if (s.risk === 0) continue;
    if (st.r() < s.risk * p.pl.length) {
      st.sirens++; st.paused += SIREN_S; st.cash = Math.max(0, st.cash - PRICE.stun);
      for (const pl of p.pl) {
        const d = bfs(st, pl), from = st.stations.filter(x => !(st.reg14 && s.heavy) || x.armoury);
        const pd = from.length ? Math.min(...from.map(x => distTo(d, x))) : 40;
        let days = 1 + Math.floor(pd / 8); if (st.cc && rectDist(st.cc, pl) <= REG.ccSees) days--;
        pl.shut = Math.max(pl.shut, Math.max(1, days));
      }
    }
  }
  if (st.belled) return;
  const R = ROUNDS[st.round], since = st.day - st.roundStart;
  let done, late = false;
  if (R.name === 'Licence') done = regulationJob(st) === null;
  else if (R.name === 'IPO') {
    done = v >= R.target;
    if (!done && since >= R.days + BRIDGE_DAYS * st.bridges) { if (st.bridges >= 1) done = 'listed'; else { st.bridges++; st.cash += 10; } }
  } else { done = v >= R.target; if (!done && since >= R.days) { done = true; late = true; } }
  if (!done) return;
  st.roundClock.push((st.clock + st.paused) / 60);
  if (R.name === 'IPO') {
    st.belled = true; st.bellDay = st.day; st.bellMerit = done === true && st.bridges === 0; st.bellBridge = done === true && st.bridges > 0; st.valueAtBell = v;
    st.sec = security(st); st.armDay = st.day + 2 + Math.round(6 * st.sec);      // good security makes them wait
    st.fuse = 1 + Math.floor(st.r() * 3);                                         // the placement that sets it off
    st.paused += CARD_S;
    return;
  }
  if (late) st.lateRounds++;
  st.round++; st.roundStart = st.day; st.paused += CARD_S;
  const N = ROUNDS[st.round];
  st.cash += N.cheque * (late ? LATE_CUT : 1);
  for (const sp of N.unlock) st.unlocked.add(sp);
  if (N.name === 'Licence') st.licensed = true;
  if (N.name === 'IPO') st.reg14 = true;
}

function play(seed, bot, think) {
  const st = newGame(seed);
  while (!st.attack && st.day < 300) {
    let acted = false;
    if (st.belled && st.day >= st.armDay) { // "The mammoths land in six days. Mark out their plaza." Marking a lot is free.
      acted = true; st.clock += think;
      if (--st.fuse <= 0) { st.attack = { day: st.day, min: (st.clock + st.paused) / 60 }; break; }
    } else {
      const move = bot(st);
      if (move) { const r = move(); if (r) { acted = true; st.actions++; st.clock += think; st.waitRun = 0; } }
    }
    if (!acted) {
      const left = [...st.unlocked].some(sp => novOf(st, sp) > 0);
      const any = PRICE.plaza + 2 + Math.max(...[...st.unlocked].map(sp => SP[sp].price));   // enough for any one part
      if (!st.belled) { if (!left) st.doneDays++; else if (st.cash >= any) st.stuckDays++; }
      st.waitRun++; if (!st.belled) st.maxWait = Math.max(st.maxWait, st.waitRun);
      st.clock = (st.day + 1) * DAY_S;
    }
    while (st.clock >= (st.day + 1) * DAY_S && !st.attack) endDay(st);
  }
  return st;
}

// ---------- the night: what the generator reads, and how it holds the band ----------
const BAND = { lo: 60, hi: 84 };             // TUNE cells of walking: 1,440 to 2,016 m
const DANGER_MID = 35;                       // TUNE the middle of the danger band; raw danger ran 19 to 107 across the three players
function heldKarp(D, n) { // shortest walk from node 0 through nodes 1..n-2 to node n-1
  const m = n - 2; if (m <= 0) return D[0][n - 1];
  const full = 1 << m, dp = Array.from({ length: full }, () => new Float64Array(m).fill(Infinity));
  for (let i = 0; i < m; i++) dp[1 << i][i] = D[0][i + 1];
  for (let mask = 1; mask < full; mask++) for (let i = 0; i < m; i++) {
    const c = dp[mask][i]; if (c === Infinity) continue;
    for (let j = 0; j < m; j++) if (!(mask & (1 << j))) { const nm = mask | (1 << j), v = c + D[i + 1][j + 1]; if (v < dp[nm][j]) dp[nm][j] = v; }
  }
  let best = Infinity; for (let i = 0; i < m; i++) best = Math.min(best, dp[full - 1][i] + D[i + 1][n - 1]);
  return best;
}
function night(st) {
  if (!st.cc || !st.shelter) return null;
  const cache = new Map(), dOf = n => { if (!cache.has(n)) cache.set(n, bfs(st, n)); return cache.get(n); };
  const tour = stops => { const nodes = [st.cc, ...stops, st.shelter]; return heldKarp(nodes.map(a => nodes.map(b => distTo(dOf(a), b))), nodes.length); };
  const dcc = dOf(st.cc), arm = st.stations.filter(s => s.armoury);
  const f = {
    pens: st.pens.length, plazas: st.plazas.length, stations: st.stations.length, armouries: arm.length,
    hunters: st.pens.filter(isHunter).length,
    twoFaced: st.pens.filter(p => isHunter(p) && p.pl.length === 2).length,
    ccToArmoury: arm.length ? Math.min(...arm.map(s => distTo(dcc, s))) * CELL_M : NaN,
    ccToStation: st.stations.length ? Math.min(...st.stations.map(s => distTo(dcc, s))) * CELL_M : NaN,
    ccToShelter: distTo(dcc, st.shelter) * CELL_M,
    ccHunterNear: st.pens.filter(p => isHunter(p) && rectDist(p, st.cc) <= 6).length,
  };
  // relays: one per plaza, the plazas that show the most pens first; at most eight
  let relays = [...st.plazas].sort((a, b) => b.members.length - a.members.length).slice(0, 8);
  f.rawTour = tour(relays);
  while (relays.length > 2 && tour(relays) > BAND.hi) { // too long: drop the relay that saves the most walking
    let bi = 0, bv = Infinity; relays.forEach((_, i) => { const v = tour(relays.filter((__, j) => j !== i)); if (v < bv) { bv = v; bi = i; } });
    relays.splice(bi, 1);
  }
  const stops = [...relays]; let around = 0;
  const errands = [...arm, st.vc, st.lab, ...st.stations.filter(x => !x.armoury)]; // the rack key, the main breaker, the lab's backup, a station's rota board
  while (tour(stops) < BAND.lo && errands.length) {  // too short: send the player round the park
    let bi = -1, bv = -1; errands.forEach((e, i) => { const v = tour([...stops, e]); if (v > bv && v <= BAND.hi) { bv = v; bi = i; } });
    if (bi < 0) break;
    stops.push(errands.splice(bi, 1)[0]); around++;
  }
  f.tour = tour(stops); f.tasks = stops.length; f.around = around;
  f.inBandLen = f.tour >= BAND.lo && f.tour <= BAND.hi;
  const shown = new Set(); for (const pl of relays) for (const p of pl.members) shown.add(p.id);
  f.pensPassed = st.pens.length ? shown.size / st.pens.length : 0;
  // danger: what hunts on the route, how far the refuges are, how far the first heavy rifle is
  const met = st.pens.filter(p => isHunter(p) && p.pl.some(pl => relays.includes(pl)));
  const threat = met.reduce((a, p) => a + SP[p.sp].menace * p.pl.length, 0);
  const far = relays.length ? relays.reduce((a, pl) => a + (st.stations.length ? Math.min(...st.stations.map(s => distTo(dOf(pl), s))) : 40), 0) / relays.length : 0;
  f.refugeGap = far * CELL_M;
  f.refill = arm.length && relays.length ? relays.reduce((a, pl) => a + Math.min(...arm.map(s => distTo(dOf(pl), s))), 0) / relays.length * CELL_M : NaN;
  const rifle = arm.length ? Math.min(...arm.map(s => distTo(dcc, s))) : 40;
  f.dangerRaw = threat * (1 + far / 15) * (1 + rifle / 40);
  // the correction: how many of the hunters are awake (0.35 to 1.6 of them), never how hard they bite.
  // a well-secured park is aimed 10% above the middle, a careless one 10% below.
  f.sec = st.sec ?? security(st);
  f.target = DANGER_MID * (0.9 + 0.2 * f.sec);
  f.wake = f.dangerRaw > 0 ? Math.max(0.35, Math.min(1.6, f.target / f.dangerRaw)) : 1;
  f.danger = f.dangerRaw * f.wake;
  f.inBandDanger = f.danger >= DANGER_MID * 0.85 && f.danger <= DANGER_MID * 1.15;
  return f;
}

// ---------- run and print ----------
const BOTS = { follower: [follower, 15], optimiser: [optimiser, 12], careful: [careful, 15] }; // seconds of thought per placement (a guess)
const q = (a, p) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };
const mean = a => { const s = a.filter(Number.isFinite); return s.length ? s.reduce((x, y) => x + y, 0) / s.length : NaN; };
const f1 = v => Number.isFinite(v) ? v.toFixed(1) : 'n/a', f0 = v => Number.isFinite(v) ? v.toFixed(0) : 'n/a', f2 = v => Number.isFinite(v) ? v.toFixed(2) : 'n/a';
const pct = (a, pred) => (a.length ? 100 * a.filter(pred).length / a.length : 0).toFixed(0) + '%';
const spread = (a, f = f0) => `${f(q(a, 0.1))} / ${f(q(a, 0.5))} / ${f(q(a, 0.9))}`;

if (process.argv[2] === '--map') {
  const [bot, think] = BOTS[process.argv[3] || 'optimiser'], st = play(Number(process.argv[4] || 1), bot, think);
  const L = { raptor: 'r', compy: 'c', dilo: 'd', galli: 'g', stego: 'S', trike: 'T', diplo: 'D', rex: 'X' }, g = [];
  for (let y = 0; y < H; y++) { g.push([]); for (let x = 0; x < W; x++) { const o = st.occ[idx(x, y)], t = st.terr[idx(x, y)]; g[y].push(o === 1 ? '.' : o === 2 ? ':' : o === 3 ? '#' : o === 4 ? 'V' : t === 3 ? '~' : t === 4 ? '=' : t === 2 ? '^' : t === 1 ? '"' : ' '); } }
  for (const p of st.pens) for (let dx = 0; dx < p.w; dx++) for (let dy = 0; dy < p.h; dy++) g[p.y + dy][p.x + dx] = L[p.sp];
  for (const s of st.stations) g[s.y][s.x] = s.armoury ? 'A' : 's';
  if (st.cc) g[st.cc.y][st.cc.x] = 'C';
  if (st.shelter) g[st.shelter.y][st.shelter.x] = 'H';
  console.log(`${process.argv[3] || 'optimiser'}, seed ${st.seed}: value $${parkValue(st, true).toFixed(0)}M, attack at ${st.attack.min.toFixed(1)} min`);
  console.log(g.map(r => '|' + r.join('') + '|').join('\n'));
  console.log('# plaza  . guest path  : service road  s station  A armoury  C command center  H shelter  V visitor center, lab  ~ river  = bridge  ^ ridge  " forest');
  console.log('r raptor  c compy  d dilophosaurus  g gallimimus  S stegosaurus  T triceratops  D diplodocus  X tyrannosaur');
  st.plazas.forEach(pl => console.log(`plaza at ${pl.x},${pl.y}: ${pl.members.map(p => p.sp).join(', ') || 'empty'} -> ${themesOf(pl).join(' + ') || 'no theme'}`));
} else if (process.argv[2] === '--dump') {
  const [bot, think] = BOTS[process.argv[3] || 'optimiser'], st = play(Number(process.argv[4] || 1), bot, think);
  const strip = p => ({ id: p.id, species: p.sp, x: p.x, y: p.y, side: p.w, plazas: p.pl.map(q => q.id) });
  console.log(JSON.stringify({ seed: st.seed, player: process.argv[3] || 'optimiser', terrain: Array.from(st.terr), occupancy: Array.from(st.occ), pens: st.pens.map(strip), plazas: st.plazas.map(p => ({ id: p.id, x: p.x, y: p.y, themes: themesOf(p) })), stations: st.stations, commandCenter: st.cc, shelter: st.shelter, value: parkValue(st, true), night: night(st) }));
} else {
  const t0 = Date.now();
  console.log(`Draft B simulation: ${SEEDS} seeds x 3 players, ${W}x${H} grid, a day is ${DAY_S} s. Spreads are 10th / median / 90th percentile.`);
  console.log(`Targets $M: ${ROUNDS.map(R => `${R.name} ${R.target || 'inspection'}`).join(', ')}. Night bands: walk ${BAND.lo * CELL_M} to ${BAND.hi * CELL_M} m, danger ${DANGER_MID} +-15%.\n`);
  for (const [name, [bot, think]] of Object.entries(BOTS)) {
    const g = []; for (let s = 1; s <= SEEDS; s++) g.push(play(s, bot, think));
    const ok = g.map(night).filter(Boolean);
    console.log(`== ${name} ==`);
    console.log(`reaches the attack: ${pct(g, x => x.attack)}   rings the first bell: ${pct(g, x => x.bellMerit)}   rings it after the bridge: ${pct(g, x => x.bellBridge)}   listed below the goal: ${pct(g, x => x.belled && !x.bellMerit && !x.bellBridge)}   earlier rounds closed late (mean of 3): ${f2(mean(g.map(x => x.lateRounds)))}`);
    console.log(`minutes of play at the attack: ${spread(g.map(x => x.attack ? x.attack.min : NaN), f1)}   park day: ${spread(g.map(x => x.attack ? x.attack.day : NaN))}`);
    console.log(`minutes when each round closed (median): ${ROUNDS.map((R, i) => `${R.name} ${f1(q(g.map(x => x.roundClock[i]), 0.5))}`).join(', ')}`);
    console.log(`park value $M at the bell: ${spread(g.map(x => x.valueAtBell))}   at the attack: ${spread(g.map(x => parkValue(x, true)))}   placements: ${spread(g.map(x => x.actions))}   cash left $M: ${spread(g.map(x => x.cash))}`);
    console.log(`pens: ${spread(g.map(x => x.pens.length))}   plazas: ${spread(g.map(x => x.plazas.length))}   themed plazas: ${spread(g.map(x => x.plazas.filter(p => themesOf(p).length).length))}   plazas with two or more themes (mean): ${f1(mean(g.map(x => x.plazas.filter(p => themesOf(p).length >= 2).length)))}   pens on two plazas (mean): ${f1(mean(g.map(x => x.pens.filter(p => p.pl.length === 2).length)))}   most pens on one plaza: ${Math.max(...g.map(x => Math.max(0, ...x.plazas.map(p => p.members.length))))}`);
    console.log(`stuck (enough cash for any part, and no move): ${pct(g, x => x.stuckDays > 0)} of games, ${f1(mean(g.map(x => x.stuckDays)))} days a game   park finished before the bell (nothing left to buy): ${pct(g, x => x.doneDays > 0)} of games, ${f1(mean(g.map(x => x.doneDays)))} days   a wanted part had no legal spot: ${pct(g, x => x.noSpot > 0)}   longest wait before the bell, days: ${spread(g.map(x => x.maxWait))}`);
    console.log(`day breakouts: ${f1(mean(g.map(x => x.sirens)))} a game   plaza-days shut: ${f1(mean(g.map(x => x.shutDays)))}   security as the animals judge it: ${spread(g.map(x => x.sec), f2)}   days the animals wait after the bell: ${spread(g.map(x => x.armDay - x.bellDay))}`);
    console.log(`NIGHT  stations: ${f1(mean(ok.map(x => x.stations)))}   armouries: ${f1(mean(ok.map(x => x.armouries)))}   hunters: ${f1(mean(ok.map(x => x.hunters)))}   hunters open to two plazas: ${f1(mean(ok.map(x => x.twoFaced)))}   hunters within 150 m of the command center: ${f1(mean(ok.map(x => x.ccHunterNear)))}`);
    console.log(`NIGHT  command center to nearest armoury, m: ${spread(ok.map(x => x.ccToArmoury))}   to nearest station: ${spread(ok.map(x => x.ccToStation))}   to the shelter: ${spread(ok.map(x => x.ccToShelter))}   relay to nearest station (mean), m: ${spread(ok.map(x => x.refugeGap))}   relay to nearest armoury (mean), m: ${spread(ok.map(x => x.refill))}`);
    console.log(`NIGHT  walk through every plaza, m: ${spread(ok.map(x => x.rawTour * CELL_M))}  ->  after the generator: ${spread(ok.map(x => x.tour * CELL_M))}   in the length band: ${pct(ok, x => x.inBandLen)}   tasks: ${spread(ok.map(x => x.tasks))}   parks sent round by errands: ${pct(ok, x => x.around > 0)}   share of pens the walk passes, %: ${spread(ok.map(x => x.pensPassed * 100))}`);
    console.log(`NIGHT  danger before correction: ${spread(ok.map(x => x.dangerRaw), f1)}  ->  after: ${spread(ok.map(x => x.danger), f1)}   in the danger band: ${pct(ok, x => x.inBandDanger)}   share of hunters awake: ${spread(ok.map(x => x.wake), f2)}\n`);
  }
  console.log(`ran in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}
