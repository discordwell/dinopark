// Design A ("Front and back") simulation. Run: node sim.mjs [seeds]
// Implements the day rules of design.md section 2 abstractly on the 30 x 20 grid,
// plays three scripted players on each seed, then builds the night's tour from each park.
// No dependencies. Every constant marked GUESS is a starting value, not a measurement.

const W = 30, H = 20, N = W * H;
const SEEDS = Number(process.argv[2] || 200);

// ---------- terrain and occupancy ----------
const T_OPEN = 0, T_FOREST = 1, T_WATER = 2, T_RIDGE = 3;
const O_FREE = 0, O_PEN = 1, O_GBLD = 2, O_SBLD = 3, O_WALK = 4, O_TRACK = 5, O_CROSS = 6, O_HEDGE = 7;
const xy = (i) => [i % W, (i / W) | 0];
const XS = new Int16Array(N), YS = new Int16Array(N);
for (let i = 0; i < N; i++) { XS[i] = i % W; YS[i] = (i / W) | 0; }
const id = (x, y) => y * W + x;
const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- tables (GUESS values throughout) ----------
const SPECIES = {
  galli:  { size: 3, appeal: 28, menace: 1, esc: 0.02, reach: 14, cost: 8,  carn: false, hunt: 0 },
  steg:   { size: 3, appeal: 38, menace: 2, esc: 0.02, reach: 14, cost: 12, carn: false, hunt: 0 },
  trike:  { size: 4, appeal: 46, menace: 3, esc: 0.03, reach: 14, cost: 15, carn: false, hunt: 0 },
  diplo:  { size: 4, appeal: 50, menace: 1, esc: 0.01, reach: 14, cost: 18, carn: false, hunt: 0 },
  dilo:   { size: 3, appeal: 58, menace: 5, esc: 0.05, reach: 10, cost: 16, carn: true,  hunt: 1.5 },
  raptor: { size: 3, appeal: 66, menace: 6, esc: 0.07, reach: 10, cost: 20, carn: true,  hunt: 2 },
  rex:    { size: 4, appeal: 120, menace: 10, esc: 0.09, reach: 6, cost: 40, carn: true, hunt: 4 },
};
const FENCES = {
  wire:     { cost: 0, view: 1.0,  esc: 1.0 },
  electric: { cost: 3, view: 0.95, esc: 0.5 },
  moat:     { cost: 8, view: 0.85, esc: 0.25 },
};
const PRICE = { walk: 0.2, track: 0.1, bridge: 1.0, cross: 3, barn: 6, station: 8, armoury: 8, strongpoint: 6, hedge: 0.2 };
const HEADLINE = 0.05;              // the multiple: 1 + 0.05 x the menace of the scariest open animal
const SHY = 0.5;                    // routing weight that keeps walk and track apart
const EXPOSE_PENALTY = 3;           // appeal lost per walk cell that sees staff ground
const COVER_R = 10;                 // section 1: 500 m = 10 cells, straight line
const PATROL = 6;                   // station within 6 track cells of a gate: patrolled
const ARM_REACH = 10;               // armoury within 10 track cells: lethal answer available
const SP_MIN = 10;                  // strongpoint at least 10 cells from the command center

const ROUNDS = [
  { name: 'Seed',     parcel: 'A', grant: 45, goal: { openPens: 2 }, days: 2, add: ['raptor', 'diplo', 'trike'], rule: 'front' },
  { name: 'Series A', parcel: 'B', grant: 55, goal: { value: 250 },  days: 3, add: ['galli', 'steg'], rule: 'back' },
  { name: 'Series B', parcel: 'C', grant: 70, goal: { value: 350 },  days: 3, add: ['dilo'], rule: 'screen' },
  { name: 'Licence',  parcel: 'D', grant: 55, goal: { value: 430, regs: ['s1', 's3'] }, days: 3, add: [], rule: 'regulation' },
  { name: 'IPO',      parcel: 'E', grant: 30, daily: 15, goal: { value: 720, regs: ['s1', 's2', 's3'] }, days: 8, add: ['rex'], rule: 'armoury' },
];

// ---------- the map ----------
function parcelOf(x, y, river) {
  if (river) return 'R';
  if (y >= 10) return x < 10 ? 'A' : x < 20 ? 'B' : 'D';
  if (y <= 7) return x < 15 ? 'C' : 'E';
  return 'R';
}

function makeMap(rand) {
  const terr = new Uint8Array(N), parcel = new Array(N);
  // river meanders through rows 8 and 9
  const rr = [];
  for (let x = 0; x < W; x++) rr.push(8 + (Math.sin(x / 4 + rand() * 0.6) > 0.3 ? 1 : 0));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const river = y === rr[x] || (y === 8 || y === 9) && rand() < 0.15;
    const i = id(x, y);
    parcel[i] = parcelOf(x, y, y === 8 || y === 9);
    terr[i] = river ? T_WATER : T_OPEN;
  }
  // forests: four patches
  for (let k = 0; k < 4; k++) {
    const cx = 3 + ((rand() * 24) | 0), cy = (rand() < 0.5 ? 2 : 12) + ((rand() * 5) | 0);
    for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++)
      if (inb(x, y) && terr[id(x, y)] === T_OPEN && Math.hypot(x - cx, y - cy) < 2.3) terr[id(x, y)] = T_FOREST;
  }
  // two ridges, 4 to 7 cells, in parcels B/D and C/E
  for (const [x0, x1, y0, y1] of [[11, 27, 11, 18], [2, 27, 1, 6]]) {
    const len = 4 + ((rand() * 4) | 0), vertical = rand() < 0.5;
    const sx = x0 + ((rand() * (x1 - x0)) | 0), sy = y0 + ((rand() * (y1 - y0)) | 0);
    for (let k = 0; k < len; k++) {
      const x = vertical ? sx : sx + k, y = vertical ? sy + k : sy;
      if (inb(x, y) && parcel[id(x, y)] !== 'R') terr[id(x, y)] = T_RIDGE;
    }
  }
  // the start corner is clear
  for (let y = 10; y < H; y++) for (let x = 0; x < 5; x++) terr[id(x, y)] = T_OPEN;
  return { terr, parcel };
}

// ---------- state ----------
function newState(seed) {
  const rand = mulberry32(seed * 7919 + 13);
  const { terr, parcel } = makeMap(rand);
  const st = {
    rand, terr, parcel, occ: new Uint8Array(N),
    open: new Set(), species: new Set(), rules: new Set(),
    pens: [], barns: [], stations: [], strongpoint: null,
    cash: 0, rep: 0, membersLost: 0, sirens: 0, round: 0,
    vc: null, lab: null, cc: null,
  };
  // visitor center (guest), lab = first barn (staff), command center (staff): placed by the game
  for (const [x, y] of [[0, 11], [1, 11], [0, 12], [1, 12]]) st.occ[id(x, y)] = O_GBLD;
  for (const [x, y] of [[0, 15], [1, 15], [0, 16], [1, 16]]) st.occ[id(x, y)] = O_SBLD;
  for (const [x, y] of [[0, 18], [1, 18], [0, 19], [1, 19]]) st.occ[id(x, y)] = O_SBLD;
  st.vcDoor = id(2, 12); st.occ[st.vcDoor] = O_WALK;
  st.labDoor = id(2, 16); st.occ[st.labDoor] = O_TRACK;
  st.ccDoor = id(2, 18); st.occ[st.ccDoor] = O_TRACK;
  st.occ[id(2, 17)] = O_TRACK;
  st.barns.push({ door: st.labDoor, cells: [] });
  st.cc = { cells: [id(0, 18), id(1, 18), id(0, 19), id(1, 19)], door: st.ccDoor };
  return st;
}

function clone(st) {
  return {
    ...st, occ: st.occ.slice(), open: new Set(st.open), species: new Set(st.species), rules: new Set(st.rules),
    pens: st.pens.map((p) => ({ ...p })), barns: st.barns.map((b) => ({ ...b })),
    stations: st.stations.map((s) => ({ ...s })), strongpoint: st.strongpoint && { ...st.strongpoint },
  };
}

const isWalk = (o) => o === O_WALK || o === O_CROSS;
const isTrack = (o) => o === O_TRACK || o === O_CROSS;
const isStaff = (o) => o === O_TRACK || o === O_SBLD;
const isBlocker = (st, i) => st.occ[i] === O_PEN || st.occ[i] === O_GBLD || st.occ[i] === O_SBLD || st.occ[i] === O_HEDGE ||
  st.terr[i] === T_FOREST || st.terr[i] === T_RIDGE;
const buildable = (st, i) => st.occ[i] === O_FREE && (st.terr[i] === T_OPEN || st.terr[i] === T_FOREST) && st.open.has(st.parcel[i]);
const layable = (st, i) => st.terr[i] !== T_RIDGE && (st.open.has(st.parcel[i]) || st.parcel[i] === 'R');

class Heap {
  constructor() { this.k = []; this.v = []; }
  size() { return this.k.length; }
  push(k, v) {
    const K = this.k, V = this.v; let i = K.length; K.push(k); V.push(v);
    while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; }
    K[i] = k; V[i] = v;
  }
  pop() {
    const K = this.k, V = this.v, top = [K[0], V[0]], lk = K.pop(), lv = V.pop(), n = K.length;
    if (n) {
      let i = 0;
      for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= lk) break; K[i] = K[c]; V[i] = V[c]; i = c; }
      K[i] = lk; V[i] = lv;
    }
    return top;
  }
}

// ---------- path laying (rule 3) ----------
// Dijkstra on money from `start` to the nearest cell of the kind's network.
function layPath(st, start, kind) {
  const own = kind === 'walk' ? isWalk : isTrack;
  const other = kind === 'walk' ? O_TRACK : O_WALK;
  if (own(st.occ[start])) return { cells: [], cost: 0 };
  const dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N);
  const shy = kind === 'walk' ? isStaff : (o) => o === O_WALK;
  const nearOther = (i) => {
    const x = XS[i], y = YS[i];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if ((dx || dy) && inb(x + dx, y + dy) && shy(st.occ[id(x + dx, y + dy)])) return true;
    }
    return false;
  };
  const step = (i) => {
    const o = st.occ[i];
    if (!layable(st, i)) return Infinity;
    // rule 3: the layer keeps the two networks a cell apart where it can (SHY is a routing weight, not a price)
    if (o === O_FREE) return (st.terr[i] === T_WATER ? PRICE.bridge : PRICE[kind]) + (nearOther(i) ? SHY : 0);
    if (o === other) return PRICE.cross;
    if (own(o)) return 0;
    return Infinity;
  };
  const c0 = step(start);
  if (c0 === Infinity) return null;
  dist[start] = c0;
  const heap = new Heap(); heap.push(c0, start);
  while (heap.size()) {
    const [d, i] = heap.pop();
    if (done[i]) continue; done[i] = 1;
    if (own(st.occ[i]) && i !== start) {
      const cells = []; let c = prev[i];
      while (c !== -1) { cells.push(c); c = prev[c]; }
      return { cells, cost: d };
    }
    const x = XS[i], y = YS[i];
    for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue;
      const j = id(nx, ny); if (done[j]) continue;
      const s = step(j); if (s === Infinity) continue;
      if (d + s < dist[j]) { dist[j] = d + s; prev[j] = i; heap.push(d + s, j); }
    }
  }
  return null;
}

function commitPath(st, path, kind) {
  let cost = 0;
  for (const c of path.cells) {
    const o = st.occ[c];
    if (o === O_FREE) cost += st.terr[c] === T_WATER ? PRICE.bridge : PRICE[kind];
    else if ((kind === 'walk' && o === O_TRACK) || (kind === 'track' && o === O_WALK)) cost += PRICE.cross;
  }
  path = { ...path, cost };
  for (const c of path.cells) {
    const o = st.occ[c];
    if (o === O_FREE) st.occ[c] = kind === 'walk' ? O_WALK : O_TRACK;
    else if ((kind === 'walk' && o === O_TRACK) || (kind === 'track' && o === O_WALK)) st.occ[c] = O_CROSS;
  }
  st.cash -= path.cost;
}

// multi-source BFS along a network from source cells
function netDist(st, sources, pass) {
  const d = new Int16Array(N).fill(9999), q = [];
  for (const s of sources) { d[s] = 0; q.push(s); }
  for (let h = 0; h < q.length; h++) {
    const i = q[h], [x, y] = xy(i);
    for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue;
      const j = id(nx, ny);
      if (d[j] === 9999 && pass(st.occ[j])) { d[j] = d[i] + 1; q.push(j); }
    }
  }
  return d;
}
// estimate field: steps from a barn along track then across free ground (to price candidates fast)
function estField(st, sources, own) {
  const d = new Int16Array(N).fill(9999), q = [];
  for (const s of sources) { d[s] = 0; q.push(s); }
  for (let h = 0; h < q.length; h++) {
    const i = q[h], [x, y] = xy(i);
    for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue;
      const j = id(nx, ny); const o = st.occ[j];
      if (d[j] !== 9999 || !layable(st, j)) continue;
      if (own(o) || o === O_FREE || o === O_WALK || o === O_TRACK) { d[j] = d[i] + 1; q.push(j); }
    }
  }
  return d;
}

// ---------- rule 4 to 8: the park's value ----------
function exposedCells(st) {
  let n = 0;
  for (let i = 0; i < N; i++) {
    if (st.occ[i] !== O_WALK) continue;
    const x = XS[i], y = YS[i]; let exp = false;
    for (let dy = -2; dy <= 2 && !exp; dy++) for (let dx = -2; dx <= 2 && !exp; dx++) {
      if (!dx && !dy) continue;
      const sx = x + dx, sy = y + dy; if (!inb(sx, sy)) continue;
      if (!isStaff(st.occ[id(sx, sy)])) continue;
      if (Math.max(Math.abs(dx), Math.abs(dy)) === 1) { exp = true; break; }
      const mx = x + Math.sign(dx) * (Math.abs(dx) === 2 ? 1 : 0), my = y + Math.sign(dy) * (Math.abs(dy) === 2 ? 1 : 0);
      if (!isBlocker(st, id(mx, my))) exp = true;
    }
    if (exp) n++;
  }
  return n;
}

function analyse(st) {
  const barnD = netDist(st, st.barns.map((b) => b.door), isTrack);
  const stD = netDist(st, st.stations.map((s) => s.door), isTrack);
  const armD = netDist(st, st.stations.filter((s) => s.armoury).map((s) => s.door), isTrack);
  const openPens = [];
  for (const p of st.pens) {
    const sp = SPECIES[p.sp];
    p.seen = isWalk(st.occ[p.front]);
    p.barnDist = barnD[p.back];
    p.served = isTrack(st.occ[p.back]) && p.barnDist <= sp.reach;
    p.stationDist = stD[p.back];
    p.armDist = armD[p.back];
    p.isOpen = p.seen && p.served && !p.closedDays;
    if (p.isOpen) openPens.push(p);
  }
  // novelty: a species counts in full once, half the second time, a quarter after
  const bySp = {}; let appeal = 0, head = 0;
  for (const p of [...openPens].sort((a, b) => SPECIES[b.sp].appeal - SPECIES[a.sp].appeal)) {
    const k = (bySp[p.sp] = (bySp[p.sp] || 0) + 1);
    appeal += SPECIES[p.sp].appeal * FENCES[p.fence].view * (k === 1 ? 1 : k === 2 ? 0.5 : 0.25);
    head = Math.max(head, SPECIES[p.sp].menace);
  }
  const exposed = st.rules.has('screen') ? exposedCells(st) : 0;
  const net = Math.max(0, appeal - EXPOSE_PENALTY * exposed);
  const value = Math.max(0, net * (1 + HEADLINE * head) - st.rep);
  return { openPens, appeal, net, exposed, value, head };
}

// ---------- regulation (section 6) ----------
function walkCells(st) { const a = []; for (let i = 0; i < N; i++) if (isWalk(st.occ[i])) a.push(i); return a; }
function uncovered(st) {
  const sts = st.stations.map((s) => xy(s.cell));
  return walkCells(st).filter((i) => { const x = XS[i], y = YS[i]; return !sts.some(([sx, sy]) => Math.hypot(x - sx, y - sy) <= COVER_R); });
}
function carnCount(st) { return st.pens.filter((p) => SPECIES[p.sp].carn).length; }
function regOk(st, r) {
  if (r === 's1') return uncovered(st).length === 0 && st.stations.length > 0;
  if (r === 's2') return carnCount(st) === 0 || st.stations.some((s) => s.armoury);
  if (r === 's3') return !!st.strongpoint;
  return true;
}

// ---------- actions ----------
function rect(x, y, s) { const c = []; for (let yy = y; yy < y + s; yy++) for (let xx = x; xx < x + s; xx++) c.push(id(xx, yy)); return c; }
const SIDES = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
const OPP = { N: 'S', S: 'N', W: 'E', E: 'W' };
function edgeCell(x, y, s, side) {
  const m = (s / 2) | 0;
  if (side === 'N') return [x + m, y - 1];
  if (side === 'S') return [x + m, y + s];
  if (side === 'W') return [x - 1, y + m];
  return [x + s, y + m];
}

function applyAction(st0, a) {
  const st = clone(st0);
  if (a.type === 'pen') {
    const sp = SPECIES[a.sp], cells = rect(a.x, a.y, sp.size);
    if (!cells.every((c) => inb(...xy(c)) && buildable(st, c))) return null;
    const [fx, fy] = edgeCell(a.x, a.y, sp.size, a.side), [bx, by] = edgeCell(a.x, a.y, sp.size, OPP[a.side]);
    if (!inb(fx, fy) || !inb(bx, by)) return null;
    for (const c of cells) st.occ[c] = O_PEN;
    st.cash -= sp.cost + FENCES[a.fence].cost;
    const front = id(fx, fy), back = id(bx, by);
    const wp = layPath(st, front, 'walk'); if (!wp) return null;
    commitPath(st, { cells: [front, ...wp.cells.filter((c) => c !== front)], cost: wp.cost }, 'walk');
    const tp = layPath(st, back, 'track'); if (!tp) return null;
    commitPath(st, { cells: [back, ...tp.cells.filter((c) => c !== back)], cost: tp.cost }, 'track');
    st.pens.push({ sp: a.sp, fence: a.fence, cells, front, back, closedDays: 0, x: a.x, y: a.y });
  } else if (a.type === 'barn' || a.type === 'station' || a.type === 'strongpoint') {
    const s = a.type === 'station' ? 1 : 2, cells = rect(a.x, a.y, s);
    if (!cells.every((c) => inb(...xy(c)) && buildable(st, c))) return null;
    const [dx, dy] = edgeCell(a.x, a.y, s, a.side);
    if (!inb(dx, dy)) return null;
    for (const c of cells) st.occ[c] = O_SBLD;
    st.cash -= PRICE[a.type];
    const door = id(dx, dy);
    const tp = layPath(st, door, 'track'); if (!tp) return null;
    commitPath(st, { cells: [door, ...tp.cells.filter((c) => c !== door)], cost: tp.cost }, 'track');
    if (a.type === 'barn') st.barns.push({ door, cells });
    else if (a.type === 'station') st.stations.push({ cell: cells[0], door, armoury: false });
    else st.strongpoint = { cells, door };
  } else if (a.type === 'armoury') {
    const s = st.stations[a.k]; if (!s || s.armoury) return null;
    s.armoury = true; st.cash -= PRICE.armoury;
  } else if (a.type === 'hedge') {
    if (!buildable(st, a.c)) return null;
    st.occ[a.c] = O_HEDGE; st.cash -= PRICE.hedge;
  } else return null;
  if (st.cash < -0.001) return null;
  return st;
}

// ---------- candidate generation ----------
function freeOrigins(st, s, k) {
  const out = [];
  const cand = [];
  for (let i = 0; i < N; i++) if (buildable(st, i)) cand.push(i);
  for (let t = 0; t < cand.length && out.length < k * 3; t++) {
    const j = t + ((st.rand() * (cand.length - t)) | 0); [cand[t], cand[j]] = [cand[j], cand[t]];
    const [x, y] = xy(cand[t]);
    if (x + s > W || y + s > H) continue;
    if (rect(x, y, s).every((c) => buildable(st, c))) out.push([x, y]);
  }
  return out.slice(0, k);
}

function penCandidates(st, spList, fenceFor, k = 60) {
  const walkF = estField(st, walkCells(st), isWalk);
  const barnF = estField(st, st.barns.map((b) => b.door), isTrack);
  const out = [];
  for (const sp of spList) {
    const s = SPECIES[sp].size;
    const owned = st.pens.filter((p) => p.sp === sp).length;
    const novelty = owned === 0 ? 1 : owned === 1 ? 0.5 : 0.25;
    for (const [x, y] of freeOrigins(st, s, k)) for (const side of ['N', 'S', 'E', 'W']) {
      const [fx, fy] = edgeCell(x, y, s, side), [bx, by] = edgeCell(x, y, s, OPP[side]);
      if (!inb(fx, fy) || !inb(bx, by)) continue;
      const fi = id(fx, fy), bi = id(bx, by);
      if (!layable(st, fi) || !layable(st, bi)) continue;
      if (!(st.occ[fi] === O_FREE || isWalk(st.occ[fi]) || st.occ[fi] === O_TRACK)) continue;
      if (!(st.occ[bi] === O_FREE || isTrack(st.occ[bi]) || st.occ[bi] === O_WALK)) continue;
      const wf = walkF[fi], bf = barnF[bi];
      if (wf > 40 || bf > 40) continue;
      const served = bf <= SPECIES[sp].reach;
      const fence = fenceFor(sp);
      out.push({ type: 'pen', sp, x, y, side, fence, est: (served ? SPECIES[sp].appeal * novelty : 0) - wf * 0.6 - bf * 0.3, estCost: SPECIES[sp].cost + FENCES[fence].cost + wf * 0.2 + bf * 0.1 });
    }
  }
  return out;
}

function sitesFor(st, s, k) {
  const out = [];
  for (const [x, y] of freeOrigins(st, s, k)) for (const side of ['N', 'S', 'E', 'W']) {
    const [dx, dy] = edgeCell(x, y, s, side); if (inb(dx, dy)) out.push({ x, y, side });
  }
  return out;
}

function hedgeCandidates(st) {
  const score = new Map();
  for (let i = 0; i < N; i++) {
    if (st.occ[i] !== O_WALK) continue;
    const x = XS[i], y = YS[i];
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== 2) continue;
      const sx = x + dx, sy = y + dy; if (!inb(sx, sy) || !isStaff(st.occ[id(sx, sy)])) continue;
      const mx = x + Math.sign(dx) * (Math.abs(dx) === 2 ? 1 : 0), my = y + Math.sign(dy) * (Math.abs(dy) === 2 ? 1 : 0);
      const m = id(mx, my); if (buildable(st, m)) score.set(m, (score.get(m) || 0) + 1);
    }
  }
  return [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([c]) => ({ type: 'hedge', c }));
}

// ---------- the advisor (one instruction at a time) ----------
const ADV_SEQ = ['raptor', 'diplo', 'trike', 'steg', 'galli', 'dilo', 'rex', 'raptor', 'diplo', 'trike', 'dilo', 'steg', 'galli'];

function best(st, cands, scoreFn, topK = 6) {
  // exact evaluation of the top estimated candidates
  let bestA = null, bestS = -Infinity, bestSt = null;
  for (const a of cands.slice(0, topK)) {
    const ns = applyAction(st, a); if (!ns) continue;
    const s = scoreFn(ns, a); if (s > bestS) { bestS = s; bestA = a; bestSt = ns; }
  }
  return bestA ? { a: bestA, st: bestSt, s: bestS } : null;
}

function regAction(st, persona) {
  const round = ROUNDS[st.round];
  const regs = round.goal.regs || [];
  const v0 = analyse(st).value;
  if (regs.includes('s3') && !regOk(st, 's3')) {
    const [cx, cy] = xy(st.cc.door);
    const cands = sitesFor(st, 2, 60).filter(({ x, y }) => Math.hypot(x - cx, y - cy) >= SP_MIN)
      .map((p) => ({ type: 'strongpoint', ...p, d: Math.hypot(p.x - cx, p.y - cy) }));
    // advisor and careful: the nearest legal place; money: the one that costs least
    cands.sort((a, b) => a.d - b.d);
    const r = best(st, cands, (ns) => persona === 'money' ? ns.cash + analyse(ns).value * 0.2 : -Math.hypot(...[0, 0]), persona === 'money' ? 12 : 4);
    if (r) return r;
  }
  if (regs.includes('s1') && !regOk(st, 's1')) {
    const unc = uncovered(st);
    const cands = sitesFor(st, 1, 80).map((p) => {
      const n = unc.filter((i) => { const x = XS[i], y = YS[i]; return Math.hypot(x - p.x, y - p.y) <= COVER_R; }).length;
      return { type: 'station', ...p, n };
    }).filter((c) => c.n > 0).sort((a, b) => b.n - a.n);
    const r = best(st, cands, (ns, a) => {
      const an = analyse(ns);
      if (persona === 'money') return a.n * 2 + (an.value - v0) + ns.cash * 0.5;   // hide it, cover most, spend least
      return a.n * 2 + (an.value - v0) * 0.3;
    }, 10);
    if (r) return r;
  }
  if (regs.includes('s2') && !regOk(st, 's2') && st.stations.length) {
    // advisor: the station nearest the command center; money: the one guests see least (farthest from walk)
    const wc = walkCells(st);
    const scored = st.stations.map((s, k) => {
      const [x, y] = xy(s.cell);
      const toWalk = Math.min(...wc.map((i) => { const [a, b] = xy(i); return Math.abs(a - x) + Math.abs(b - y); }));
      const toCC = Math.hypot(x - 2, y - 18);
      return { k, toWalk, toCC };
    });
    scored.sort((a, b) => persona === 'money' ? b.toWalk - a.toWalk : a.toCC - b.toCC);
    const ns = applyAction(st, { type: 'armoury', k: scored[0].k });
    if (ns) return { a: { type: 'armoury', k: scored[0].k }, st: ns };
  }
  return null;
}

function advisorSays(st) {
  const r = regAction(st, 'advisor'); if (r) return r;
  const an = analyse(st);
  // a pen with no keeper in reach: "Keepers can't reach the X. Build a feed barn near it."
  const hungry = st.pens.find((p) => p.seen && !p.served);
  if (hungry && st.rules.has('back')) {
    const [gx, gy] = xy(hungry.back);
    const cands = sitesFor(st, 2, 80).filter(({ x, y }) => Math.abs(x - gx) + Math.abs(y - gy) <= 6).map((p) => ({ type: 'barn', ...p }));
    const r2 = best(st, cands, (ns) => analyse(ns).value + ns.cash * 0.1, 8);
    if (r2 && r2.s > an.value) return r2;
  }
  if (st.rules.has('screen') && an.exposed >= 4) {
    const r3 = best(st, hedgeCandidates(st), (ns) => analyse(ns).value);
    if (r3 && r3.s > an.value + 2) return r3;
  }
  const goal = ROUNDS[st.round].goal;
  const met = goal.openPens ? an.openPens.length >= goal.openPens : an.value >= goal.value * 1.1;
  if (met && st.round < 4) return null;   // in the IPO round the advisor always has a next want
  const seq = [...ADV_SEQ, ...ADV_SEQ, ...ADV_SEQ];   // after its list the advisor starts it again
  for (let k = 0; k < seq.length; k++) {
    const sp = seq[k];
    if (!st.species.has(sp)) continue;
    const owned = st.pens.filter((p) => p.sp === sp).length, upTo = seq.slice(0, k + 1).filter((s) => s === sp).length;
    if (owned >= upTo) continue;
    const cost = SPECIES[sp].cost; if (st.cash < cost + 1) continue;
    const cands = penCandidates(st, [sp], () => 'wire').filter((c) => st.open.has(st.parcel[id(c.x, c.y)]));
    // the hand shows value: the advisor points at the best spot it can see in the newest parcel first
    const newest = ROUNDS[st.round].parcel;
    cands.sort((a, b) => (st.parcel[id(b.x, b.y)] === newest) - (st.parcel[id(a.x, a.y)] === newest) || b.est - a.est);
    const r4 = best(st, cands, (ns) => analyse(ns).value, 16);
    if (r4 && r4.s > an.value) return r4;
    if (st.rules.has('back') && st.cash >= cost + PRICE.barn + 2) {
      // "Keepers can't reach that far. Build a feed barn out there."
      const bl = barnLookahead(st, 'advisor', [sp], (s2) => analyse(s2).value);
      if (bl && bl.s > an.value) return bl;
    }
    // no place for that animal that the hand shows as a gain: the advisor names the next one
  }
  return null;
}

// ---------- the three players ----------
function fenceFor(persona) {
  return (sp) => persona === 'careful' ? (sp === 'rex' ? 'moat' : SPECIES[sp].carn ? 'electric' : 'wire') : 'wire';
}

function riskOf(st) {
  // expected daily breakout harm, the careful player's worry
  let r = 0;
  for (const p of st.pens) {
    const sp = SPECIES[p.sp]; if (!sp.carn) continue;
    const pat = p.stationDist <= PATROL ? 0.6 : 1;
    r += sp.esc * FENCES[p.fence].esc * pat * sp.menace * (1 + Math.min(p.stationDist, 25) / 6) * 1.5 * (p.armDist <= ARM_REACH ? 0.7 : 1);
  }
  return r;
}

// A barn alone earns nothing; it is judged by the best pen it lets the player open next.
function barnLookahead(st, persona, spList, scoreFn) {
  const barnF = estField(st, st.barns.map((b) => b.door), isTrack);
  const sites = sitesFor(st, 2, 30).filter(({ x, y }) => barnF[id(x, y)] >= 8 && barnF[id(x, y)] < 9999).slice(0, 7);
  let out = null;
  for (const site of sites) {
    const a = { type: 'barn', ...site };
    const s1 = applyAction(st, a); if (!s1) continue;
    const pc = penCandidates(s1, spList, fenceFor(persona), 14)
      .filter((c) => Math.abs(c.x - site.x) + Math.abs(c.y - site.y) <= 9)
      .sort((p, q) => q.est / q.estCost - p.est / p.estCost).slice(0, 4);
    for (const c of pc) {
      const s2 = applyAction(s1, c); if (!s2) continue;
      const sc = scoreFn(s2);
      if (!out || sc > out.s) out = { a, st: s1, s: sc };
    }
  }
  return out;
}

function playerMove(st, persona) {
  if (persona === 'advisor') return advisorSays(st);
  const r = regAction(st, persona); if (r) return r;
  const an = analyse(st); const v0 = an.value;
  const reserve = persona === 'careful' ? 4 : 0;
  if (st.cash < reserve + 1) return null;
  let cands = penCandidates(st, [...st.species], fenceFor(persona));
  cands.sort((a, b) => b.est / b.estCost - a.est / a.estCost);
  cands = cands.slice(0, 24);
  if (st.rules.has('screen')) cands.push(...hedgeCandidates(st));
  if (st.rules.has('back')) {
    const hungry = st.pens.find((p) => p.seen && !p.served);
    if (hungry) {
      const [gx, gy] = xy(hungry.back);
      cands.push(...sitesFor(st, 2, 40).filter(({ x, y }) => Math.abs(x - gx) + Math.abs(y - gy) <= 6).slice(0, 6).map((p) => ({ type: 'barn', ...p })));
    }
  }
  if (persona === 'careful' && st.rules.has('regulation')) {
    // a station within patrol reach of every carnivore gate, and an armoury where carnivores are
    const loose = st.pens.find((p) => SPECIES[p.sp].carn && p.stationDist > PATROL);
    if (loose) {
      const [gx, gy] = xy(loose.back);
      cands.push(...sitesFor(st, 1, 60).filter(({ x, y }) => Math.abs(x - gx) + Math.abs(y - gy) <= 4).slice(0, 6).map((p) => ({ type: 'station', ...p })));
    }
    if (st.rules.has('armoury')) {
      st.stations.forEach((s, k) => {
        if (!s.armoury && st.pens.some((p) => SPECIES[p.sp].carn && Math.abs(xy(p.back)[0] - xy(s.door)[0]) + Math.abs(xy(p.back)[1] - xy(s.door)[1]) <= 8))
          cands.push({ type: 'armoury', k });
      });
    }
  }
  const r0 = riskOf(st);
  let bestR = null, bestS = 0;
  for (const a of cands) {
    const ns = applyAction(st, a); if (!ns || ns.cash < reserve) continue;
    const a2 = analyse(ns); const dv = a2.value - v0; const spent = st.cash - ns.cash + 0.5;
    let s;
    if (persona === 'money') s = dv - 0.05 * spent;
    else { const dr = riskOf(ns) - r0; s = dv - dr * 6 - 0.1 * spent; }
    if (s > bestS) { bestS = s; bestR = { a, st: ns, s }; }
  }
  if (st.rules.has('back')) {
    const score = (s2) => {
      const dv = analyse(s2).value - v0, spent = st.cash - s2.cash + 0.5;
      return persona === 'money' ? dv - 0.05 * spent : dv - (riskOf(s2) - r0) * 6 - 0.1 * spent;
    };
    const bl = barnLookahead(st, persona, [...st.species], score);
    if (bl && bl.s > bestS && bl.st.cash >= reserve) return bl;
  }
  return bestR;
}

// ---------- days (rule 9) and the break (section 8) ----------
const UNREST_LINE = 50;  // GUESS, tuned by the sim
function runDay(st, log) {
  const an = analyse(st);
  const upkeep = an.openPens.reduce((s, p) => s + 0.03 * p.barnDist, 0) + st.stations.length * 0.6 + st.stations.filter((s) => s.armoury).length * 0.8 + (st.barns.length - 1) * 0.3;
  st.cash += an.net * 0.06 - upkeep;
  st.rep *= 0.8;
  for (const p of st.pens) {
    if (p.closedDays) { p.closedDays--; continue; }
    if (!p.isOpen) continue;
    const sp = SPECIES[p.sp];
    const hunger = p.barnDist > sp.reach * 0.7 ? 1.5 : 1;
    const pat = p.stationDist <= PATROL ? 0.6 : 1;
    if (st.rand() < sp.esc * FENCES[p.fence].esc * hunger * pat) {
      st.sirens++; log.secs += 20;
      const d = Math.min(p.stationDist, 25);
      st.rep += sp.menace * (1 + d / 6) * 1.5;
      if (p.armDist <= ARM_REACH && sp.carn) p.closedDays = 2;          // lethal: the exhibit is empty two days
      else if (sp.carn && st.rand() < 0.25) st.membersLost++;          // stun: the member sent may be hurt
    }
  }
  if (st.round === 4) {
    for (const p of an.openPens) {
      const sp = SPECIES[p.sp]; if (!sp.carn) continue;
      const hunger = p.barnDist > sp.reach * 0.7 ? 1.5 : 1;
      const pat = p.stationDist <= PATROL ? 0.5 : 1;
      const arm = p.armDist <= ARM_REACH ? 0.8 : 1;
      st.unrest += sp.menace * hunger * pat * arm * FENCES[p.fence].esc ** 0.5;
    }
  }
}

const SECS = { advisor: 34, money: 18, careful: 30 };   // GUESS: seconds of real play per placement, reading included

// Night losses when the player carries on building (section 8): every carnivore that was loose is gone,
// and its pen needs a new animal; wire-fenced pens of carnivores count as loose.
function afterNight(st) {
  for (const p of st.pens) if (SPECIES[p.sp].carn && p.fence === 'wire') p.closedDays = 3;
}

function play(seed, persona) {
  const st = newState(seed);
  const log = { secs: 0, stuck: 0, misses: 0, actions: 0, secsAtBreak: 0 };
  st.unrest = 0;
  let broke = null, snapshot = null;
  const act = (r) => { Object.assign(st, r.st); log.actions++; log.secs += SECS[persona]; };
  const fire = (how, pending) => {
    broke = { how, day: st.day, pending, armedDay: st.armedDay };
    log.secsAtBreak = log.secs; snapshot = clone(st); snapshot.unrest = st.unrest;
    afterNight(st);
  };
  for (let ri = 0; ri < ROUNDS.length; ri++) {
    const R = ROUNDS[ri]; st.round = ri; st.day = 0;
    st.open.add(R.parcel); for (const s of R.add) st.species.add(s); st.rules.add(R.rule);
    if (R.rule === 'armoury') st.rules.add('regulation');
    st.cash += R.grant * (log.misses ? 0.8 : 1);
    log.secs += 12; // the round's card
    const goalMet = () => {
      const an = analyse(st);
      const okV = R.goal.openPens ? an.openPens.length >= R.goal.openPens : an.value >= R.goal.value;
      return okV && (R.goal.regs || []).every((r) => regOk(st, r));
    };
    const buildPhase = (cap) => {
      for (let k = 0; k < cap; k++) {
        const r = playerMove(st, persona);
        if (!r) {
          if (!goalMet() && !broke) {
            log.stuck++; log.secs += 30; (log.stuckBy = log.stuckBy || [0, 0, 0, 0, 0])[ri]++;
            if (st.cash < 9) log.stuckCash = (log.stuckCash || 0) + 1; else log.stuckNothing = (log.stuckNothing || 0) + 1;
          }
          return;
        }
        // section 8, rule 2: once armed, the break fires on the click that confirms a placement
        if (ri === 4 && st.armed && !broke) { log.secs += SECS[persona]; fire('placing', r.a.type === 'pen' ? r.a.sp : r.a.type); return; }
        act(r);
      }
    };
    buildPhase(persona === 'money' ? 14 : 10);
    for (let d = 1; d <= R.days + 2; d++) {
      st.day = d;
      if (d > R.days && (goalMet() || ri === 4)) break;   // the bridge: two more days only if the goal is missed
      runDay(st, log); log.secs += 10;
      if (R.daily) st.cash += R.daily;                     // the IPO round pays its money by the day
      if (ri === 4 && !broke) {
        const an = analyse(st);
        // section 8, rule 1: armed when unrest passes the line, from day 2, with at least 6 open pens
        if (st.armed && d > st.armedDay) fire('day report');  // rule 3: a whole day armed with no placement
        else if (!st.armed && st.unrest >= UNREST_LINE && d >= 2 && an.openPens.length >= 6) { st.armed = true; st.armedDay = d; }
        if (!broke && d === R.days - 1) fire('bell eve');      // rule 4: never later than the eve of the bell
      }
      buildPhase(ri === 4 ? 2 : 3);
    }
    if (!goalMet()) log.misses++;
    (log.rv = log.rv || []).push(Math.round(analyse(st).value));
  }
  const an = analyse(st);
  return { st: snapshot || st, final: st, log, broke: broke || { how: 'none', day: 0 }, bellValue: an.value, passed: an.value >= ROUNDS[4].goal.value };
}

// ---------- the night's generator (section 7) ----------
const L_MIN = 70, L_MAX = 105;   // GUESS: tour length band in cells (24 m each walked)
const BAND = { lo: 14, hi: 22 }; // GUESS: danger band, centred on the advisor-follower's park

function nightPass(st, i) {
  if (st.terr[i] === T_RIDGE) return false;
  const o = st.occ[i];
  if (o === O_PEN || o === O_GBLD || o === O_SBLD || o === O_HEDGE) return false;
  if (st.terr[i] === T_WATER && !(o === O_WALK || o === O_TRACK || o === O_CROSS)) return false;
  return true;
}
function bfsNight(st, src) {
  const d = new Int16Array(N).fill(9999), q = [src]; d[src] = 0;
  for (let h = 0; h < q.length; h++) {
    const i = q[h], [x, y] = xy(i);
    for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue;
      const j = id(nx, ny); if (d[j] === 9999 && nightPass(st, j)) { d[j] = d[i] + 1; q.push(j); }
    }
  }
  return d;
}
function pathCells(st, dFrom, to) {
  // walk back from `to` down the gradient of dFrom
  const cells = [to]; let c = to;
  while (dFrom[c] > 0 && dFrom[c] < 9999) {
    const [x, y] = xy(c); let nxt = -1;
    for (const [dx, dy] of N4) { const nx = x + dx, ny = y + dy; if (inb(nx, ny) && dFrom[id(nx, ny)] === dFrom[c] - 1) { nxt = id(nx, ny); break; } }
    if (nxt < 0) break; cells.push(nxt); c = nxt;
  }
  return cells;
}

function night(st) {
  const an = analyse(st);
  const start = st.cc.door, exit = st.strongpoint ? st.strongpoint.door : st.vcDoor;
  const arms = st.stations.filter((s) => s.armoury).map((s) => s.door);
  const cands = [...an.openPens.map((p) => p.front), ...st.barns.slice(1).map((b) => b.door)];
  const keys = [start, exit, ...arms, ...cands];
  const D = new Map(); for (const k of new Set(keys)) D.set(k, bfsNight(st, k));
  const dd = (a, b) => D.get(a)[b];
  const armFirst = arms.length ? arms.reduce((b, a) => (dd(start, a) < dd(start, b) ? a : b)) : null;
  const ccToArm = armFirst !== null ? dd(start, armFirst) : null;
  const order = (relays) => {
    // start -> nearest armoury -> relays (nearest neighbour then 2-opt) -> exit
    const head = armFirst !== null ? [start, armFirst] : [start];
    let rest = [...relays], seq = [];
    let cur = head[head.length - 1];
    while (rest.length) { rest.sort((a, b) => dd(cur, a) - dd(cur, b)); cur = rest.shift(); seq.push(cur); }
    const full = () => [...head, ...seq, exit];
    const len = (s) => { let L = 0; for (let k = 1; k < s.length; k++) L += dd(s[k - 1], s[k]); return L; };
    let improved = true;
    while (improved) {
      improved = false;
      for (let i = 0; i < seq.length; i++) for (let j = i + 1; j < seq.length; j++) {
        const t = [...seq.slice(0, i), ...seq.slice(i, j + 1).reverse(), ...seq.slice(j + 1)];
        if (len([...head, ...t, exit]) < len(full())) { seq = t; improved = true; }
      }
    }
    return { seq: full(), L: len(full()) };
  };
  const passed = (seq) => {
    const cells = new Set();
    for (let k = 1; k < seq.length; k++) for (const c of pathCells(st, D.get(seq[k - 1]), seq[k])) cells.add(c);
    const pens = an.openPens.filter((p) => [...cells].some((c) => { const [x, y] = xy(c); return p.cells.some((pc) => { const [a, b] = xy(pc); return Math.max(Math.abs(a - x), Math.abs(b - y)) <= 2; }); }));
    return { cells, pens };
  };
  let relays = [];
  let tour = order(relays);
  const exitDirect = dd(start, exit);
  while (relays.length < 6) {
    const pens0 = passed(tour.seq).pens.length / Math.max(1, an.openPens.length);
    if (relays.length >= 2 && tour.L >= L_MIN && pens0 >= 0.6) break;
    let bestC = null, bestScore = -Infinity, bestT = null;
    for (const c of cands) {
      if (relays.includes(c) || dd(start, c) >= 9999) continue;
      if (dd(start, c) < L_MIN / 6) continue; // no task at the door
      const t = order([...relays, c]);
      if (t.L > L_MAX) continue;
      const pc = passed(t.seq).pens.length;
      const lenTerm = tour.L < L_MIN ? t.L * 0.2 : -t.L * 0.05;
      const s = pc * 3 + lenTerm;
      if (s > bestScore) { bestScore = s; bestC = c; bestT = t; }
    }
    if (bestC === null) break;
    relays.push(bestC); tour = bestT;
  }
  const { cells, pens } = passed(tour.seq);
  // raw danger: hunters near the tour, hunters' barns on it, long gaps between refuges, steps unarmed, dark share
  let hunters = 0;
  for (const p of an.openPens) {
    const sp = SPECIES[p.sp]; if (!sp.carn) continue;
    const near = [...cells].some((c) => { const [x, y] = xy(c); return p.cells.some((pc) => { const [a, b] = xy(pc); return Math.max(Math.abs(a - x), Math.abs(b - y)) <= 4; }); });
    if (near) hunters += sp.hunt * (0.4 + 0.6 * FENCES[p.fence].esc);
  }
  let dens = 0;
  for (const b of st.barns) {
    const [bx, by] = xy(b.door);
    const onTour = [...cells].some((c) => { const [x, y] = xy(c); return Math.max(Math.abs(bx - x), Math.abs(by - y)) <= 3; });
    if (!onTour) continue;
    const bd = netDist(st, [b.door], isTrack);
    dens += 0.6 * an.openPens.filter((p) => SPECIES[p.sp].carn && bd[p.back] <= SPECIES[p.sp].reach).length;
  }
  const refuges = [st.cc.door, ...st.stations.map((s) => s.door), exit];
  let gap = 0, run = 0;
  // walk the tour in order
  const ordered = [];
  for (let k = 1; k < tour.seq.length; k++) ordered.push(...pathCells(st, D.get(tour.seq[k - 1]), tour.seq[k]).reverse());
  for (const c of ordered) {
    const [x, y] = xy(c);
    if (refuges.some((r) => { const [a, b] = xy(r); return Math.abs(a - x) + Math.abs(b - y) <= 1; })) run = 0; else run++;
    gap = Math.max(gap, run);
  }
  const dark = ordered.filter((c) => !isWalk(st.occ[c])).length / Math.max(1, ordered.length);
  const unarmed = ccToArm === null ? 40 : ccToArm;
  const raw = hunters + dens + 0.08 * Math.max(0, gap - 20) + 0.04 * unarmed + 3 * dark;
  const mid = (BAND.lo + BAND.hi) / 2;
  const corrected = Math.min(BAND.hi, Math.max(BAND.lo, mid + 0.3 * (raw - mid)));
  const exitNear = exitDirect < L_MIN / 3;
  const farTasks = relays.filter((r) => dd(start, r) > exitDirect && dd(r, exit) > exitDirect * 0.5).length;
  return {
    ccToArm, armouries: arms.length, stations: st.stations.length, tasks: relays.length, farTasks, exitNear, exitDirect,
    tourL: tour.L, inBand: tour.L >= L_MIN && tour.L <= L_MAX, pensPassed: pens.length / Math.max(1, an.openPens.length),
    raw, corrected, packsDelta: Math.round((corrected - raw) / 2), gap, dark, hunters, dens,
  };
}

// ---------- run ----------
const t0 = Date.now();
const personas = ['advisor', 'money', 'careful'];
const res = { advisor: [], money: [], careful: [] };
for (let s = 1; s <= SEEDS; s++) for (const p of personas) {
  const { st, log, broke, bellValue, passed } = play(s, p);
  const an = analyse(st);
  const nt = night(st);
  res[p].push({ log, broke, bellValue, passed, value: an.value, open: an.openPens.length, carn: an.openPens.filter((q) => SPECIES[q.sp].carn).length, exposed: exposedCells(st), membersLost: st.membersLost, sirens: st.sirens, nt, unrest: st.unrest });
}

const q = (a, f) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.max(0, Math.floor(f * (s.length - 1) + 0.5)))]; };
const mean = (a) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
const f1 = (x) => (x === null || x === undefined || Number.isNaN(x) ? '-' : (Math.round(x * 10) / 10).toString());
const pct = (x) => Math.round(x * 100) + '%';

console.log(`Design A sim: ${SEEDS} seeds x 3 players, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log(`IPO goal ${ROUNDS[4].goal.value}; night band ${L_MIN}-${L_MAX} cells, danger band ${BAND.lo}-${BAND.hi}`);
for (const p of personas) {
  const r = res[p];
  const by = (h) => r.filter((x) => x.broke.how === h).length / r.length;
  const mins = r.map((x) => x.log.secsAtBreak / 60);
  const val = r.map((x) => x.value), bell = r.map((x) => x.bellValue);
  const nts = r.map((x) => x.nt);
  const arm = nts.filter((n) => n.ccToArm !== null).map((n) => n.ccToArm);
  const spread = (a, f = f1) => `${f(q(a, 0.1))} / ${f(q(a, 0.5))} / ${f(q(a, 0.9))}`;
  console.log(`\n== ${p} ==`);
  console.log(`reaches the attack: ${pct(1 - by('none'))}; how it fires: on a placement click ${pct(by('placing'))}, at a day report ${pct(by('day report'))}, on the bell's eve ${pct(by('bell eve'))}`);
  console.log(`IPO-round day of the attack: ${spread(r.map((x) => x.broke.day), (x) => x)}; minutes of play to the attack: ${spread(mins)}; placements ${spread(r.map((x) => x.log.actions), (x) => x)}`);
  console.log(`park value at the attack: ${spread(val)}; at the bell (after carrying on): ${spread(bell)}; goal ${ROUNDS[4].goal.value}, bell passed ${pct(r.filter((x) => x.passed).length / r.length)}`);
  console.log(`at the attack: open pens ${spread(r.map((x) => x.open), (x) => x)}, carnivores ${spread(r.map((x) => x.carn), (x) => x)}, walk cells that see staff ground ${spread(r.map((x) => x.exposed), (x) => x)}; day sirens ${spread(r.map((x) => x.sirens), (x) => x)}, members hurt by day mean ${f1(mean(r.map((x) => x.membersLost)))}`);
  console.log(`value at the end of each round (p50): ${[0, 1, 2, 3, 4].map((k) => q(r.map((x) => x.log.rv[k]), 0.5)).join(' / ')}; goals ${ROUNDS.map((R) => R.goal.value || R.goal.openPens + ' pens').join(' / ')}`);
  console.log(`round goals missed per run mean ${f1(mean(r.map((x) => x.log.misses)))}; runs ever stuck ${pct(r.filter((x) => x.log.stuck > 0).length / r.length)}, stuck moments per run mean ${f1(mean(r.map((x) => x.log.stuck)))} (out of cash ${f1(mean(r.map((x) => x.log.stuckCash || 0)))}, money but nothing that helps ${f1(mean(r.map((x) => x.log.stuckNothing || 0)))})`);
  console.log(`stuck moments by round (mean): ${[0, 1, 2, 3, 4].map((k) => f1(mean(r.map((x) => (x.log.stuckBy || [0, 0, 0, 0, 0])[k])))).join(' / ')}`);
  console.log(`NIGHT stations ${spread(nts.map((n) => n.stations), (x) => x)}, armouries ${spread(nts.map((n) => n.armouries), (x) => x)}, one armoury only ${pct(nts.filter((n) => n.armouries === 1).length / nts.length)}; command center -> nearest armoury (cells) ${arm.length ? spread(arm, (x) => x) : '-'}`);
  console.log(`NIGHT exit direct (cells) ${spread(nts.map((n) => n.exitDirect), (x) => x)}, exit near ${pct(nts.filter((n) => n.exitNear).length / nts.length)}; tasks ${spread(nts.map((n) => n.tasks), (x) => x)}, of them sent past the exit mean ${f1(mean(nts.map((n) => n.farTasks)))}; tour (cells) ${spread(nts.map((n) => n.tourL), (x) => x)}, in band ${pct(nts.filter((n) => n.inBand).length / nts.length)}; pens passed ${spread(nts.map((n) => n.pensPassed), pct)}`);
  console.log(`NIGHT longest stretch between refuges (cells) ${spread(nts.map((n) => n.gap), (x) => x)}; tour share off the lit walk ${spread(nts.map((n) => n.dark), pct)}; danger raw ${spread(nts.map((n) => n.raw))} -> corrected ${spread(nts.map((n) => n.corrected))}; packs woken vs raw ${spread(nts.map((n) => n.packsDelta), (x) => x)}`);
}
const allRaw = personas.flatMap((p) => res[p].map((x) => x.nt.raw)), allCor = personas.flatMap((p) => res[p].map((x) => x.nt.corrected));
console.log(`\nall parks: danger raw p10-p90 width ${f1(q(allRaw, 0.9) - q(allRaw, 0.1))}, corrected width ${f1(q(allCor, 0.9) - q(allCor, 0.1))}`);
const near = personas.flatMap((p) => res[p].map((x) => x.nt)).filter((n) => n.exitNear), far = personas.flatMap((p) => res[p].map((x) => x.nt)).filter((n) => !n.exitNear);
console.log(`exit near the start (${near.length} parks): tasks mean ${f1(mean(near.map((n) => n.tasks)))}, sent past the exit mean ${f1(mean(near.map((n) => n.farTasks)))}, tour p50 ${q(near.map((n) => n.tourL), 0.5)}; exit far (${far.length}): tasks mean ${f1(mean(far.map((n) => n.tasks)))}, sent past mean ${f1(mean(far.map((n) => n.farTasks)))}, tour p50 ${q(far.map((n) => n.tourL), 0.5)}`);
console.log('\nSUMMARY (p50 unless marked)');
console.log('player  | attack | on a click | IPO day | minutes | value at attack | bell passed | stuck/run (Licence, IPO) | armouries | CC->armoury | longest gap | tasks (past exit) | danger raw -> corrected');
for (const p of personas) {
  const r = res[p], nts = r.map((x) => x.nt);
  const arm = nts.filter((n) => n.ccToArm !== null).map((n) => n.ccToArm);
  const row = [p.padEnd(7), pct(r.filter((x) => x.broke.how !== 'none').length / r.length), pct(r.filter((x) => x.broke.how === 'placing').length / r.length),
    `${q(r.map((x) => x.broke.day), 0.5)} (${q(r.map((x) => x.broke.day), 0.1)}-${q(r.map((x) => x.broke.day), 0.9)})`,
    `${f1(q(r.map((x) => x.log.secsAtBreak / 60), 0.5))} (${f1(q(r.map((x) => x.log.secsAtBreak / 60), 0.1))}-${f1(q(r.map((x) => x.log.secsAtBreak / 60), 0.9))})`,
    `${Math.round(q(r.map((x) => x.value), 0.5))} (${Math.round(q(r.map((x) => x.value), 0.1))}-${Math.round(q(r.map((x) => x.value), 0.9))})`,
    pct(r.filter((x) => x.passed).length / r.length),
    `${f1(mean(r.map((x) => x.log.stuck)))} (${f1(mean(r.map((x) => (x.log.stuckBy || [0, 0, 0, 0, 0])[3])))}, ${f1(mean(r.map((x) => (x.log.stuckBy || [0, 0, 0, 0, 0])[4])))})`,
    q(nts.map((n) => n.armouries), 0.5), q(arm, 0.5), q(nts.map((n) => n.gap), 0.5),
    `${q(nts.map((n) => n.tasks), 0.5)} (${f1(mean(nts.map((n) => n.farTasks)))})`,
    `${f1(q(nts.map((n) => n.raw), 0.5))} -> ${f1(q(nts.map((n) => n.corrected), 0.5))}`];
  console.log(row.join(' | '));
}
console.log(`danger p10-p90 width over all parks: raw ${f1(q(allRaw, 0.9) - q(allRaw, 0.1))}, corrected ${f1(q(allCor, 0.9) - q(allCor, 0.1))}; past-exit tasks: exit near ${f1(mean(near.map((n) => n.farTasks)))}, exit far ${f1(mean(far.map((n) => n.farTasks)))}`);
console.log(`\nfinished in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
