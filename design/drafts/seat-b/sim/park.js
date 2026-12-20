'use strict';
// The builder half: map, construction rules, ratings, valuation, operations.
const { makeRng, hash } = require('./rng');

const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N E S W

function generateMap(R, seed) {
  const { W, H } = R;
  const rng = makeRng(hash('map', seed));
  const water = new Uint8Array(W * H);
  const blobs = 2 + rng.int(2);
  for (let b = 0; b < blobs; b++) {
    const cx = 4 + rng.int(W - 8), cy = 3 + rng.int(H - 6);
    const rx = 2 + rng.int(3), ry = 2 + rng.int(2);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1 + (rng.next() - 0.5) * 0.4) water[y * W + x] = 1;
    }
  }
  const edges = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const onEdge = x === 0 || y === 0 || x === W - 1 || y === H - 1;
    const corner = (x < 3 || x > W - 4) && (y < 3 || y > H - 4);
    if (onEdge && !corner && !water[y * W + x]) edges.push(y * W + x);
  }
  return { seed, W, H, water, edges };
}

const cx = (R, c) => c % R.W;
const cy = (R, c) => Math.floor(c / R.W);
const dist2 = (R, a, b) => { const dx = cx(R, a) - cx(R, b), dy = cy(R, a) - cy(R, b); return dx * dx + dy * dy; };
const manhattan = (R, a, b) => Math.abs(cx(R, a) - cx(R, b)) + Math.abs(cy(R, a) - cy(R, b));

function neighbors(R, c) {
  const x = c % R.W, y = (c - x) / R.W, out = [];
  if (y > 0) out.push(c - R.W);
  if (x < R.W - 1) out.push(c + 1);
  if (y < R.H - 1) out.push(c + R.W);
  if (x > 0) out.push(c - 1);
  return out;
}

// Chebyshev gap between a cell and a pen box (0 = inside).
function cellToBox(R, c, p) {
  const x = cx(R, c), y = cy(R, c);
  const gx = x < p.x ? p.x - x : x > p.x + p.s - 1 ? x - (p.x + p.s - 1) : 0;
  const gy = y < p.y ? p.y - y : y > p.y + p.s - 1 ? y - (p.y + p.s - 1) : 0;
  return Math.max(gx, gy);
}
function boxGap(a, b) {
  const gx = Math.max(0, Math.max(a.x, b.x) - Math.min(a.x + a.s - 1, b.x + b.s - 1) - 1);
  const gy = Math.max(0, Math.max(a.y, b.y) - Math.min(a.y + a.s - 1, b.y + b.s - 1) - 1);
  return Math.max(gx, gy);
}

// Small binary heap keyed on numbers.
class Heap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, val) {
    const k = this.k, v = this.v; let i = k.length; k.push(key); v.push(val);
    while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; }
    k[i] = key; v[i] = val;
  }
  pop() {
    const k = this.k, v = this.v, top = v[0], lastK = k.pop(), lastV = v.pop();
    if (k.length) {
      let i = 0; const n = k.length;
      for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= lastK) break; k[i] = k[c]; v[i] = v[c]; i = c; }
      k[i] = lastK; v[i] = lastV;
    }
    return top;
  }
}

// Cheapest path over passable cells from any source to target. Existing route is cheaper.
function routePath(R, passable, isRoute, sources, target) {
  const N = R.W * R.H, d = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), h = new Heap();
  for (const s of sources) { d[s] = 0; h.push(0, s); }
  while (h.size) {
    const c = h.pop();
    if (c === target) break;
    for (const n of neighbors(R, c)) {
      if (!passable[n] && n !== target) continue;
      const nd = d[c] + (isRoute[n] ? 3 : 10);
      if (nd < d[n]) { d[n] = nd; prev[n] = c; h.push(nd, n); }
    }
  }
  if (d[target] === Infinity) return null;
  const path = []; for (let c = target; c !== -1; c = prev[c]) path.push(c);
  return path.reverse();
}

// Builds a ParkState from a genome. Returns { park } or { error }.
function build(R, map, g) {
  const { W, H } = R, N = W * H;
  const pens = [], penAt = new Int16Array(N).fill(-1);
  const vc = map.edges[g.vcEdge % map.edges.length];
  const blocked = new Uint8Array(N); // water, pens, buildings
  for (let i = 0; i < N; i++) if (map.water[i]) blocked[i] = 1;
  blocked[vc] = 1;

  for (let i = 0; i < g.exhibits.length; i++) {
    const e = g.exhibits[i], sp = R.SPECIES[e.sp];
    const s = sp.size + (e.roomy ? 2 : 0);
    const p = { i, ...e, s, x: e.x, y: e.y };
    if (p.x < 1 || p.y < 1 || p.x + s > W - 1 || p.y + s > H - 1) return { error: 'pen out of bounds' };
    for (let y = p.y; y < p.y + s; y++) for (let x = p.x; x < p.x + s; x++) if (blocked[y * W + x]) return { error: 'pen on blocked ground' };
    for (const q of pens) if (boxGap(p, q) < 1) return { error: 'pens touch' };
    if (cellToBox(R, vc, p) < 2) return { error: 'pen on the dock' };
    p.cells = [];
    for (let y = p.y; y < p.y + s; y++) for (let x = p.x; x < p.x + s; x++) { const c = y * W + x; p.cells.push(c); penAt[c] = i; }
    pens.push(p);
  }
  for (const p of pens) for (const c of p.cells) blocked[c] = 1;

  // Viewing points and keeper gates.
  const reserved = new Uint8Array(N); // cells that must be route
  const vps = [];
  for (const p of pens) {
    const view = R.VIEWS[p.view];
    let placed = false;
    for (let k = 0; k < 4 && !placed; k++) {
      const side = (p.side + k) % 4, [dx, dy] = SIDES[side];
      const mx = p.x + (p.s >> 1), my = p.y + (p.s >> 1);
      const gx = dx === 0 ? mx : dx > 0 ? p.x + p.s - 1 : p.x;
      const gy = dy === 0 ? my : dy > 0 ? p.y + p.s - 1 : p.y;
      const out1x = gx + dx, out1y = gy + dy, vx = gx + dx * view.reach, vy = gy + dy * view.reach;
      if (vx < 0 || vy < 0 || vx >= W || vy >= H) continue;
      const out1 = out1y * W + out1x, vcell = vy * W + vx;
      if (blocked[out1] || blocked[vcell]) continue;
      if (vps.some((v) => v.cell === vcell)) continue;
      p.gate = gy * W + gx; p.gateOut = out1; p.side = side;
      reserved[out1] = 1; reserved[vcell] = 1;
      vps.push({ id: vps.length, cell: vcell, type: p.view, owner: p.i, pens: [{ pen: p.i, share: 1 }] });
      p.vp = vps.length - 1;
      placed = true;
    }
    if (!placed) return { error: 'no room for viewing point' };
  }
  // Panoramas: a window or overlook also scores other pens within its reach.
  for (const v of vps) {
    const view = R.VIEWS[v.type];
    if (view.single) continue;
    for (const p of pens) if (p.i !== v.owner && cellToBox(R, v.cell, p) <= view.reach) v.pens.push({ pen: p.i, share: R.panoramaShare });
  }

  // Guest route.
  const isRoute = new Uint8Array(N), passable = new Uint8Array(N);
  for (let i = 0; i < N; i++) passable[i] = blocked[i] ? 0 : 1;
  const addPath = (path) => { for (const c of path) if (c !== vc) isRoute[c] = 1; };
  const order = g.order.filter((i) => i < pens.length);
  for (let i = 0; i < pens.length; i++) if (!order.includes(i)) order.push(i);
  const vpCellOf = (pi) => vps[pens[pi].vp].cell;
  if (g.style === 'tree') {
    const byDist = [...order].sort((a, b) => dist2(R, vc, vpCellOf(a)) - dist2(R, vc, vpCellOf(b)));
    for (const pi of byDist) {
      const sources = [vc]; for (let c = 0; c < N; c++) if (isRoute[c]) sources.push(c);
      const path = routePath(R, passable, isRoute, sources, vpCellOf(pi));
      if (!path) return { error: 'route blocked' };
      addPath(path);
    }
  } else {
    let from = vc;
    for (const pi of order) {
      const path = routePath(R, passable, isRoute, [from], vpCellOf(pi));
      if (!path) return { error: 'route blocked' };
      addPath(path); from = vpCellOf(pi);
    }
    if (g.style === 'loop') {
      const path = routePath(R, passable, isRoute, [from], vc);
      if (!path) return { error: 'route blocked' };
      addPath(path);
    }
  }
  for (const p of pens) {
    // Spur from an overlook to its keeper gate.
    if (!isRoute[p.gateOut]) isRoute[p.gateOut] = 1;
  }
  let routeCells = 0; for (let c = 0; c < N; c++) if (isRoute[c]) routeCells++;

  // Distance along the route from the visitor center.
  const routeDist = new Int32Array(N).fill(-1);
  { const q = [vc]; routeDist[vc] = 0;
    while (q.length) { const c = q.shift(); for (const n of neighbors(R, c)) if (isRoute[n] && routeDist[n] < 0) { routeDist[n] = routeDist[c] + 1; q.push(n); } } }
  for (const v of vps) if (routeDist[v.cell] < 0) return { error: 'viewing point off route' };

  // Building lots: free land touching the route, nearest the visitor center first.
  const buildingAt = new Uint8Array(N);
  const lots = () => {
    const out = [];
    for (let c = 0; c < N; c++) {
      if (blocked[c] || isRoute[c] || buildingAt[c]) continue;
      let best = Infinity; for (const n of neighbors(R, c)) if (isRoute[n] && routeDist[n] >= 0) best = Math.min(best, routeDist[n]);
      if (best < Infinity) out.push([best, c]);
    }
    out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return out.map((x) => x[1]);
  };
  const place = (f, ok = () => true) => {
    const L = lots(); if (!L.length) return -1;
    const start = Math.min(L.length - 1, Math.floor(f * L.length));
    for (let k = 0; k < L.length; k++) { const c = L[(start + k) % L.length]; if (ok(c)) { buildingAt[c] = 1; return c; } }
    return -1;
  };
  const lab = place(g.labF);
  const bunker = place(g.bunkerF);
  const strongpoint = place(g.strongF, (c) => dist2(R, c, bunker) >= R.strongpointMinCells ** 2);
  if (lab < 0 || bunker < 0 || strongpoint < 0) return { error: 'no lot for a building' };

  // Security stations: cover every public cell within 500 m, then add extras.
  const pub = [vc]; for (let c = 0; c < N; c++) if (isRoute[c]) pub.push(c);
  const rr = R.stationRadiusCells ** 2, stations = [];
  const covered = new Uint8Array(pub.length);
  let left = pub.length;
  while (left > 0) {
    const L = lots(); let best = -1, bestN = 0;
    for (const c of L) { let n = 0; for (let k = 0; k < pub.length; k++) if (!covered[k] && dist2(R, c, pub[k]) <= rr) n++; if (n > bestN) { bestN = n; best = c; } }
    if (best < 0) return { error: 'cannot cover public area' };
    buildingAt[best] = 1; stations.push(best);
    for (let k = 0; k < pub.length; k++) if (!covered[k] && dist2(R, best, pub[k]) <= rr) { covered[k] = 1; left--; }
  }
  for (let e = 0; e < (g.extraStations || 0); e++) {
    const L = lots(); let best = -1, bestD = -1;
    const anchors = g.stationNear === 'gates' ? pens.map((p) => p.gate) : null;
    for (const c of L) {
      const dS = Math.min(...stations.map((s) => dist2(R, s, c)), dist2(R, bunker, c));
      const score = anchors ? dS - 4 * Math.min(...anchors.map((a) => dist2(R, a, c))) : dS;
      if (score > bestD) { bestD = score; best = c; }
    }
    if (best < 0) break;
    buildingAt[best] = 1; stations.push(best);
  }

  // Keeper tunnels from the nearest staff building to the pen's keeper gate.
  const staff = [bunker, lab, ...stations];
  const tunnels = [];
  for (const p of pens) {
    if (!p.tunnel) continue;
    let best = -1, bl = Infinity;
    for (const s of staff) { const l = manhattan(R, s, p.gate); if (l < bl) { bl = l; best = s; } }
    if (bl <= R.tunnelMaxCells) tunnels.push({ pen: p.i, from: best, len: bl });
  }
  const tunnelOf = new Map(tunnels.map((t) => [t.pen, t]));

  // Hidden flaws sit in the ground under a pen's anchor cell.
  for (const p of pens) {
    p.flaw = hash('flaw', map.seed, p.x, p.y) / 4294967296 < R.flawChance;
    p.flawFixed = p.flaw && !!p.inspect;
    p.hasTunnel = tunnelOf.has(p.i);
  }

  // Money.
  let cost = R.labCost + R.bunkerCost + R.strongpointCost + routeCells * R.routeCellCost + stations.length * R.stationCost;
  for (const p of pens) {
    const sp = R.SPECIES[p.sp], f = R.FENCES[p.fence];
    cost += sp.cost + (4 * p.s - 4) * f.costPerCell + R.VIEWS[p.view].cost;
    if (p.flawFixed) cost += R.fixFlawCost;
  }
  for (const t of tunnels) cost += t.len * R.tunnelCellCost;
  if (cost > R.budget + 1e-9) return { error: 'over budget' };

  const risk = 1 + pens.filter((p) => p.inspect).length + (g.footage ? 1 : 0);
  const park = { R, map, genome: g, vc, pens, vps, isRoute, routeCells, routeDist, lab, bunker, strongpoint, stations, tunnels, tunnelOf, cost, cash: R.budget - cost, risk, penAt };
  park.ratings = rate(park);
  park.shape = shapeOf(park);
  return { park };
}

function isPrey(R, p, pens) {
  const sp = R.SPECIES[p.sp];
  return pens.some((q) => q.i !== p.i && R.SPECIES[q.sp].carnivore !== sp.carnivore && boxGap(p, q) <= R.preyGapCells);
}

function rate(park) {
  const { R, pens, vps } = park;
  const prey = pens.map((p) => isPrey(R, p, pens));
  const ordered = [...vps].sort((a, b) => park.routeDist[a.cell] - park.routeDist[b.cell] || a.id - b.id);
  const contribs = []; let fear = 0, prevThrill = -1;
  const perVp = [];
  for (const v of ordered) {
    const view = R.VIEWS[v.type];
    const parts = v.pens.map(({ pen, share }) => {
      const p = pens[pen], sp = R.SPECIES[p.sp], f = R.FENCES[p.fence];
      fear += sp.danger * view.fear * f.fear * share;
      return { sp: p.sp, t: sp.thrill * view.prox * f.vis * (p.roomy ? R.roomyThrill : 1) * (prey[pen] ? R.preyBonus : 1) * share * (park.genome.footage ? R.footageBonus : 1) };
    });
    const vt = parts.reduce((s, x) => s + x.t, 0);
    const up = vt > prevThrill && prevThrill >= 0 ? R.buildUp : 1;
    prevThrill = vt;
    const row = { id: v.id, type: v.type, thrill: 0, buildUp: up > 1, guests: 0 };
    for (const x of parts) contribs.push({ sp: x.sp, t: x.t * up, row });
    perVp.push(row);
  }
  // A species seen again counts for less: halve each further sighting.
  const bySp = {};
  for (const c of contribs) (bySp[c.sp] = bySp[c.sp] || []).push(c);
  let thrill = 0;
  for (const k of Object.keys(bySp)) bySp[k].sort((a, b) => b.t - a.t).forEach((c, i) => { const t = c.t * R.repeatDecay ** i; thrill += t; c.row.thrill += t; });
  // Each viewing point draws guests for its own thrill, up to its capacity.
  let drawn = 0;
  for (const row of perVp) { row.guests = Math.min(R.VIEWS[row.type].cap, R.demandPerThrill * row.thrill); drawn += row.guests; }
  const safety = Math.max(0, Math.min(100, 100 - R.safetyPerFear * fear + R.safetyPerStation * park.stations.length));
  let comfort = 1;
  if (safety < R.comfortLow) comfort = Math.max(0, 1 - R.comfortDropLow * (R.comfortLow - safety));
  else if (safety > R.comfortHigh) comfort = Math.max(R.comfortTameFloor, 1 - R.comfortDropHigh * (safety - R.comfortHigh));
  const capacity = R.capPerRouteCell * park.routeCells;
  const demand = drawn;
  const guests = Math.min(demand, capacity) * comfort;
  const ticket = R.ticketBase + R.ticketPerThrill * thrill;
  const revenue = guests * ticket / 1000; // $k/day
  let upkeep = park.stations.length * R.stationUpkeep + park.tunnels.length * R.tunnelUpkeep + park.routeCells * R.routeUpkeepPerCell;
  for (const p of pens) upkeep += R.SPECIES[p.sp].upkeep;
  const profit = 365 * (revenue - upkeep) / 1000; // $M/yr
  const multiple = R.multipleBase + R.multiplePerThrill * thrill + R.founderPremium * park.risk;
  return { thrill, fear, safety, comfort, capacity, demand, guests, ticket, revenue, upkeep, profit, multiple, prey, perVp };
}

function valuation(park, confidence, cash) {
  const r = park.ratings;
  return Math.max(0, r.profit) * r.multiple * confidence + cash;
}

function incidentChance(park, p) {
  const { R } = park, sp = R.SPECIES[p.sp], f = R.FENCES[p.fence];
  const gap = Math.max(0, Math.min(2, sp.strength - f.tier));
  let q = R.incidentByGap[gap];
  if (p.flaw && !p.flawFixed) q += R.flawIncident;
  if (park.ratings.prey[p.i]) q += R.preyStress;
  if (p.hasTunnel) q += R.tunnelIncident;
  if (p.roomy) q += R.roomyIncident;
  if (cellToBox(R, park.lab, p) <= R.labVetCells) q += R.labVetIncident;
  return Math.max(R.incidentFloor, q);
}
function knownIncidentChance(park, p) {
  // What a builder can know: an uninspected pen carries the average flaw risk.
  const { R } = park;
  let q = incidentChance(park, p);
  if (p.flaw && !p.flawFixed) q -= R.flawIncident;
  if (!p.inspect) q += R.flawChance * R.flawIncident;
  return q;
}

function responseInjuries(park, p) {
  const { R } = park, sp = R.SPECIES[p.sp];
  const mid = (p.y + (p.s >> 1)) * R.W + p.x + (p.s >> 1);
  const d = Math.sqrt(Math.min(...[park.bunker, ...park.stations].map((s) => dist2(R, s, mid))));
  return Math.floor(d / (sp.carnivore ? R.injuryCellsCarn : R.injuryCellsHerb));
}

function chooseLethal(park, p, policy, v0) {
  const { R } = park, sp = R.SPECIES[p.sp];
  if (policy === 'stun') return false;
  if (policy === 'lethalAll') return true;
  if (policy === 'lethalCarn') return sp.carnivore;
  // cheapest: compare the slower stun's extra injuries against a replacement animal and the bad press
  const v = Math.max(v0, 0);
  return sp.cost + R.killConfidence * v < R.stunExtra[sp.kind] * R.injuryConfidence * v;
}

// Plays the operations days with real dice. Returns injuries, cash spent, and which animals learned the way out.
function runOps(park, seed) {
  const { R, pens } = park, rng = makeRng(hash('ops', seed));
  const v0 = valuation(park, 1, park.cash);
  let injuries = 0, spent = 0, kills = 0; const wise = new Set(), log = [];
  const q = pens.map((p) => incidentChance(park, p));
  const riskiest = q.indexOf(Math.max(...q));
  for (let day = 1; day <= R.opsDays; day++) {
    const hit = pens.filter((p) => rng.chance(q[p.i])).map((p) => p.i);
    if (!hit.length && pens.length) hit.push(riskiest);
    for (const i of hit) {
      const p = pens[i], lethal = chooseLethal(park, p, park.genome.ops, v0);
      let inj = responseInjuries(park, p);
      if (lethal) { spent += R.SPECIES[p.sp].cost; kills++; } else { inj += R.stunExtra[R.SPECIES[p.sp].kind]; wise.add(i); }
      injuries += inj; log.push({ day, pen: i, sp: p.sp, lethal, injuries: inj });
    }
  }
  const confidence = Math.max(R.confidenceFloor, 1 - R.injuryConfidence * injuries - R.killConfidence * kills);
  const cash = park.cash - spent;
  return { injuries, kills, spent, wise, confidence, cash, value: valuation(park, confidence, cash), log };
}

// Expected operations outcome from what the builder can know (no hidden flaws).
function expectedOps(park) {
  const { R, pens } = park;
  const v0 = valuation(park, 1, park.cash);
  const q = pens.map((p) => knownIncidentChance(park, p));
  const quiet = q.reduce((s, x) => s * (1 - x), 1);
  const riskiest = q.indexOf(Math.max(...q));
  let injuries = 0, spent = 0, kills = 0; const pWise = [];
  for (const p of pens) {
    const n = R.opsDays * q[p.i] + (p.i === riskiest ? R.opsDays * quiet : 0);
    const lethal = chooseLethal(park, p, park.genome.ops, v0);
    const inj = responseInjuries(park, p) + (lethal ? 0 : R.stunExtra[R.SPECIES[p.sp].kind]);
    injuries += n * inj; if (lethal) { spent += n * R.SPECIES[p.sp].cost; kills += n; }
    pWise[p.i] = lethal ? 0 : 1 - Math.exp(-n);
  }
  const confidence = Math.max(R.confidenceFloor, 1 - R.injuryConfidence * injuries - R.killConfidence * kills);
  const r = park.ratings, cash = park.cash - spent;
  // searchValue does not clamp losses, so a search can climb out of a money-losing park.
  return { injuries, spent, confidence, value: valuation(park, confidence, cash), searchValue: r.profit * r.multiple * confidence + cash, pWise, q };
}

// Shape: the route's topology and how much of the island the public area spans.
function shapeOf(park) {
  const { R, isRoute, vc } = park, N = R.W * R.H;
  const spurs = new Set(park.pens.filter((p) => p.view === 'overlook').map((p) => p.gateOut));
  let leaves = 0, minX = R.W, maxX = 0, minY = R.H, maxY = 0;
  for (let c = 0; c < N; c++) {
    if (!isRoute[c] && c !== vc) continue;
    const deg = neighbors(R, c).filter((n) => isRoute[n] || n === vc).length;
    if (deg === 1 && c !== vc && !spurs.has(c)) leaves++;
    minX = Math.min(minX, cx(R, c)); maxX = Math.max(maxX, cx(R, c)); minY = Math.min(minY, cy(R, c)); maxY = Math.max(maxY, cy(R, c));
  }
  for (const p of park.pens) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x + p.s - 1); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y + p.s - 1); }
  const span = ((maxX - minX + 1) * (maxY - minY + 1)) / N;
  const topo = park.genome.style === 'loop' ? 'loop' : leaves >= 3 ? 'hub' : 'linear';
  const spread = span >= 0.45 ? 'sprawl' : 'compact';
  return { topo, spread, cls: `${topo}-${spread}`, span, leaves };
}

module.exports = { generateMap, build, rate, runOps, expectedOps, valuation, incidentChance, neighbors, dist2, manhattan, cellToBox, cx, cy, Heap, SIDES };
