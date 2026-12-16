'use strict';
const { rngFor, shuffle } = require('./rng');

// Occupancy codes. Pens use their index (>= 0).
const FREE = -1, ROCK = -2, VC = -3, BUNKER = -4, STRONG = -5, STATION = -6;
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

function makeWorld(seed, R) {
  const rnd = rngFor('world', seed);
  const { w, h } = R.map;
  const rock = new Uint8Array(w * h);
  const dockX = 10 + Math.floor(rnd() * 11);
  const nRocks = R.map.rocks[0] + Math.floor(rnd() * (R.map.rocks[1] - R.map.rocks[0] + 1));
  for (let k = 0; k < nRocks; k++) {
    for (let tries = 0; tries < 60; tries++) {
      const rw = 2 + Math.floor(rnd() * 2), rh = 2 + Math.floor(rnd() * 2);
      const x = Math.floor(rnd() * (w - rw)), y = Math.floor(rnd() * (h - rh));
      if (x + rw > dockX - 4 && x < dockX + 6 && y + rh > h - 6) continue; // keep the arrival area clear
      for (let yy = y; yy < y + rh; yy++) for (let xx = x; xx < x + rw; xx++) rock[yy * w + xx] = 1;
      break;
    }
  }
  let offer = shuffle(rnd, Object.keys(R.species)).slice(0, R.offerSize);
  if (!offer.some((s) => R.seedEligible.includes(s))) offer[offer.length - 1] = R.seedEligible[Math.floor(rnd() * R.seedEligible.length)];
  return { seed, w, h, rock, dockX, vc: { x: dockX, y: h - 2, w: 2, h: 2 }, vcExit: { x: dockX, y: h - 3 }, offer };
}

const idx = (park, x, y) => y * park.w + x;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const penCenter = (p, R) => ({ x: p.x + (R.species[p.sp].pw - 1) / 2, y: p.y + (R.species[p.sp].ph - 1) / 2 });
const penCenterTile = (p, R) => ({ x: p.x + Math.floor(R.species[p.sp].pw / 2), y: p.y + Math.floor(R.species[p.sp].ph / 2) });

// BFS over passable tiles from `from` until `isGoal`; returns path of tile indices (from excluded) or null.
function bfs(w, h, passable, from, isGoal) {
  const start = from.y * w + from.x;
  if (isGoal(start)) return [];
  const prev = new Int32Array(w * h).fill(-2);
  prev[start] = -1;
  const q = [start];
  for (let qi = 0; qi < q.length; qi++) {
    const c = q[qi], cx = c % w, cy = (c / w) | 0;
    for (const [dx, dy] of N4) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const n = ny * w + nx;
      if (prev[n] !== -2 || !passable(n)) continue;
      prev[n] = c;
      if (isGoal(n)) {
        const path = [];
        for (let t = n; t !== start; t = prev[t]) path.push(t);
        return path.reverse();
      }
      q.push(n);
    }
  }
  return null;
}

// Turn a build (genome) into a placed park, or null if it breaks a placement rule or the budget.
function materialize(g, world, R) {
  const { w, h } = world;
  const occ = new Int16Array(w * h).fill(FREE);
  for (let i = 0; i < w * h; i++) if (world.rock[i]) occ[i] = ROCK;
  const { vc } = world;
  for (let y = vc.y; y < vc.y + vc.h; y++) for (let x = vc.x; x < vc.x + vc.w; x++) occ[y * w + x] = VC;
  if (occ[world.vcExit.y * w + world.vcExit.x] !== FREE) return null;

  if (g.pens.length < 1 || g.pens.length > 7) return null;
  for (let i = 0; i < g.pens.length; i++) {
    const p = g.pens[i], s = R.species[p.sp];
    if (!world.offer.includes(p.sp)) return null;
    if (p.x < 0 || p.y < 0 || p.x + s.pw > w || p.y + s.ph > h - 1) return null;
    // the pen plus a one-tile margin must not touch another pen, the VC or the VC exit; the pen itself must not touch rock
    for (let y = p.y - 1; y <= p.y + s.ph; y++) for (let x = p.x - 1; x <= p.x + s.pw; x++) {
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const o = occ[y * w + x];
      const inside = x >= p.x && x < p.x + s.pw && y >= p.y && y < p.y + s.ph;
      if (o >= 0 || o === VC) return null;
      if (x === world.vcExit.x && y === world.vcExit.y) return null;
      if (inside && o === ROCK) return null;
    }
    for (let y = p.y; y < p.y + s.ph; y++) for (let x = p.x; x < p.x + s.pw; x++) occ[y * w + x] = i;
  }
  for (const [pt, code] of [[g.bunker, BUNKER], [g.strong, STRONG]]) {
    if (pt.x < 0 || pt.y < 0 || pt.x >= w || pt.y >= h || occ[pt.y * w + pt.x] !== FREE) return null;
    if (pt.x === world.vcExit.x && pt.y === world.vcExit.y) return null;
    occ[pt.y * w + pt.x] = code;
  }
  if (dist(g.bunker, g.strong) < R.minBunkerToStrong) return null;

  // Route: VC exit -> each pen's viewing point in order -> VC exit.
  const onRoute = new Uint8Array(w * h);
  const route = [world.vcExit.y * w + world.vcExit.x];
  onRoute[route[0]] = 1;
  const passable = (n) => occ[n] === FREE;
  const exhibits = [];
  let cur = world.vcExit;
  for (const pi of g.order) {
    const p = g.pens[pi], s = R.species[p.sp];
    const near = p.view === 'O' ? 2 : 1;
    const isAnchor = (n) => {
      const x = n % w, y = (n / w) | 0;
      const dx = x < p.x ? p.x - x : x >= p.x + s.pw ? x - (p.x + s.pw - 1) : 0;
      const dy = y < p.y ? p.y - y : y >= p.y + s.ph ? y - (p.y + s.ph - 1) : 0;
      return near === 1 ? dx + dy === 1 : Math.max(dx, dy) === 2;
    };
    const path = bfs(w, h, passable, cur, isAnchor);
    if (!path) return null;
    for (const t of path) { route.push(t); onRoute[t] = 1; }
    const anchor = route[route.length - 1];
    exhibits.push({ pen: pi, anchor, routeIndex: route.length - 1 });
    cur = { x: anchor % w, y: (anchor / w) | 0 };
  }
  const back = bfs(w, h, passable, cur, (n) => n === world.vcExit.y * w + world.vcExit.x);
  if (!back) return null;
  for (const t of back) { route.push(t); onRoute[t] = 1; }
  const routeTiles = [];
  for (let i = 0; i < w * h; i++) if (onRoute[i]) routeTiles.push(i);

  // Stations: the build's chosen spots first, then the cheapest regulation cover.
  const stations = [];
  const candidateNear = (t) => {
    const x = t % w, y = (t / w) | 0;
    for (const [dx, dy] of N8) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const n = ny * w + nx;
      if (occ[n] === FREE && !onRoute[n]) return n;
    }
    return -1;
  };
  for (const f of g.stations) {
    const t = route[Math.min(route.length - 1, Math.floor(f * route.length))];
    const c = candidateNear(t);
    if (c >= 0) { occ[c] = STATION; stations.push(c); }
  }
  const pub = routeTiles.slice();
  for (let y = vc.y; y < vc.y + vc.h; y++) for (let x = vc.x; x < vc.x + vc.w; x++) pub.push(y * w + x);
  pub.push(g.strong.y * w + g.strong.x);
  const reg2 = R.regulationTiles * R.regulationTiles;
  const covered = (t) => stations.some((s) => { const dx = s % w - t % w, dy = ((s / w) | 0) - ((t / w) | 0); return dx * dx + dy * dy <= reg2; });
  let uncovered = pub.filter((t) => !covered(t));
  if (uncovered.length) {
    const cands = new Set();
    for (const t of routeTiles) for (const [dx, dy] of N8) {
      const x = t % w + dx, y = ((t / w) | 0) + dy;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const n = y * w + x;
      if (occ[n] === FREE && !onRoute[n]) cands.add(n);
    }
    for (const [dx, dy] of N8) {
      const x = g.strong.x + dx, y = g.strong.y + dy;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const n = y * w + x;
      if (occ[n] === FREE && !onRoute[n]) cands.add(n);
    }
    const candList = [...cands].sort((a, b) => a - b);
    while (uncovered.length) {
      let best = -1, bestN = 0;
      for (const c of candList) {
        if (occ[c] !== FREE) continue;
        let n = 0;
        for (const t of uncovered) { const dx = c % w - t % w, dy = ((c / w) | 0) - ((t / w) | 0); if (dx * dx + dy * dy <= reg2) n++; }
        if (n > bestN) { bestN = n; best = c; }
      }
      if (best < 0) return null;
      occ[best] = STATION; stations.push(best);
      uncovered = uncovered.filter((t) => { const dx = best % w - t % w, dy = ((best / w) | 0) - ((t / w) | 0); return dx * dx + dy * dy > reg2; });
    }
  }

  const tunnels = [];
  for (const [a, b] of g.tunnels) {
    if (a === b || a >= g.pens.length || b >= g.pens.length) return null;
    tunnels.push({ a, b, len: Math.max(1, Math.round(dist(penCenter(g.pens[a], R), penCenter(g.pens[b], R)))) });
  }

  const E = R.econ;
  const budget = E.seriesABase + E.seriesAPerSpectacle * R.species[g.pens[0].sp].spectacle;
  let capex = 0;
  for (const p of g.pens) {
    const s = R.species[p.sp];
    capex += s.cost + R.fences[p.fence].rate * 2 * (s.pw + s.ph) + R.views[p.view].cost;
  }
  capex += E.routeTileCost * routeTiles.length + E.stationCost * stations.length + E.bunkerCost + E.strongCost;
  for (const t of tunnels) capex += E.tunnelTileCost * t.len;
  if (capex > budget) return null;

  return { w, h, world, g, occ, route, routeTiles, onRoute, exhibits, stations, tunnels, budget, capex,
    bunker: g.bunker, strong: g.strong, pens: g.pens };
}

function fearFit(F, R) {
  const b = R.fearBand;
  if (F < b.low) return b.lowFloor + b.lowSlope * F > 1 ? 1 : b.lowFloor + b.lowSlope * F;
  if (F <= b.high) return 1;
  return Math.max(b.highFloor, 1 - b.highSlope * (F - b.high));
}

// The builder ratings. Deterministic: no operations luck.
function rate(park, R) {
  const { g } = park;
  const E = R.econ;
  let prevIdx = -Infinity, prevT = null, rises = 0, falls = 0, sum = 0, fear = 0, viewCap = 0;
  const exThrill = [];
  for (const ex of park.exhibits) {
    const p = g.pens[ex.pen], s = R.species[p.sp], v = R.views[p.view], f = R.fences[p.fence];
    let t = s.spectacle * v.prox * f.vis * (p.inspect ? 1 + R.inspectThrill : 1);
    exThrill[ex.pen] = t;
    if (ex.routeIndex - prevIdx < R.blurTiles) t *= R.blurMult;
    if (prevT !== null) { if (t > prevT + 1e-9) rises++; else if (t < prevT - 1e-9) falls++; }
    prevT = t; prevIdx = ex.routeIndex; sum += t;
    const ef = s.danger * v.prox * f.fear;
    fear = R.fearAverage ? fear + ef / park.exhibits.length : Math.max(fear, ef);
    viewCap += v.cap;
  }
  const P = R.pacing;
  const pacing = Math.min(P.max, Math.max(P.min, 1 + P.rise * rises - P.fall * falls));
  const thrill = sum * pacing;
  const fit = fearFit(fear, R);
  const guests = Math.min(E.guestsPerRouteTile * park.routeTiles.length, viewCap, E.demandPerThrill * thrill * fit);
  const ticket = E.ticketBase + E.ticketPerThrill * thrill;
  const revenue = guests * E.days * ticket / 1e6;
  let opex = E.stationUpkeep * park.stations.length + E.hireUpkeep * (R.detail.fixed ? 0 : g.hires) + E.routeTileUpkeep * park.routeTiles.length
    + E.bunkerUpkeep + E.strongUpkeep;
  for (const p of g.pens) opex += R.species[p.sp].upkeep;
  for (const t of park.tunnels) opex += E.tunnelTileUpkeep * t.len;
  const headliner = headlinerPen(park, R);
  const headDanger = R.species[g.pens[headliner].sp].danger;
  const mult = 1 + E.headlinerPerDanger * headDanger;
  const v0 = E.multiple * (revenue - opex) * mult * (g.vip ? 1 + E.vipBonus : 1);
  return { thrill, pacing, fear, fit, guests, ticket, revenue, opex, mult, v0, cash: park.budget - park.capex, exThrill, headliner };
}

// The headliner is the most dangerous species; ties go to the larger pen, then the earlier pen.
function headlinerPen(park, R) {
  let best = 0;
  for (let i = 1; i < park.pens.length; i++) {
    const a = R.species[park.pens[i].sp], b = R.species[park.pens[best].sp];
    if (a.danger > b.danger || (a.danger === b.danger && a.pw * a.ph > b.pw * b.ph)) best = i;
  }
  return best;
}

function risk(g) { return g.pens.filter((p) => p.inspect).length + (g.vip ? 2 : 0); }

// One operations window. `tr` is the trial's random stream; it decides hidden faults and incidents.
function operate(park, rating, R, tr) {
  const { g } = park, O = R.ops, E = R.econ, w = park.w;
  const n = g.pens.length;
  const fault = []; for (let i = 0; i < 8; i++) fault.push(tr() < R.faultChance);
  const repaired = new Array(n).fill(false);
  let repairs = 0;
  for (let i = 0; i < n; i++) if (g.pens[i].inspect && fault[i]) { repaired[i] = true; repairs += E.repairCost; }
  const tunneled = new Array(n).fill(false);
  for (const t of park.tunnels) { tunneled[t.a] = true; tunneled[t.b] = true; }
  let injuries = 0, restock = 0, incidents = 0, kills = 0;
  const rolls = []; for (let i = 0; i < O.seasons * 8; i++) rolls.push(tr());
  for (let s = 0; s < O.seasons; s++) {
    for (let i = 0; i < n; i++) {
      const p = g.pens[i], sp = R.species[p.sp];
      let pr = sp.incident * R.fences[p.fence].ops * (fault[i] && !repaired[i] ? O.faultIncident : 1) * (tunneled[i] ? O.tunnelIncident : 1);
      if (rolls[s * 8 + i] >= pr) continue;
      incidents++;
      const c = penCenter(p, R);
      let nearest = Infinity;
      for (const st of park.stations) nearest = Math.min(nearest, dist(c, { x: st % w, y: (st / w) | 0 }));
      const db = dist(c, park.bunker);
      let resp = 1 + db * (O.respBunkerPerTile || O.respPerTile) + nearest * O.respPerTile;
      if (O.consoleTiles && db <= O.consoleTiles) resp *= O.consoleMult;
      if (tunneled[i]) resp *= O.tunnelResponse;
      const evac = 1 + dist(c, park.strong) * O.evacPerTile;
      const inj = sp.danger * R.views[p.view].prox * resp * evac * O.injuryScale;
      // console choice: stun keeps the animal; lethal halves injuries and costs a restock
      const stunCost = inj * O.repPerInjury * rating.v0;
      const lethalCost = (inj * O.lethalInjury * O.repPerInjury + (O.repPerKill || 0)) * rating.v0 + O.restockShare * sp.cost;
      if (lethalCost < stunCost) { injuries += inj * O.lethalInjury; restock += O.restockShare * sp.cost; kills++; }
      else injuries += inj;
      if (fault[i] && !repaired[i]) { repaired[i] = true; repairs += E.repairCost; }
    }
  }
  const rep = Math.max(O.repFloor, 1 - O.repPerInjury * injuries - (O.repPerKill || 0) * kills);
  const valuation = rating.v0 * rep + rating.cash - restock - repairs;
  return { valuation, rep, injuries, incidents, kills, fault, repaired };
}

// Park shape: compact if the park's bounding box is under 30% of the map; linear if its long axis
// is at least twice its short axis; sprawling otherwise. Thresholds fixed before any run.
function shapeOf(park, R) {
  const pts = [];
  for (const t of park.routeTiles) pts.push([t % park.w, (t / park.w) | 0]);
  for (const p of park.pens) { const c = penCenter(p, R); pts.push([c.x, c.y]); }
  let minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity, mx = 0, my = 0;
  for (const [x, y] of pts) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); mx += x; my += y; }
  mx /= pts.length; my /= pts.length;
  let sxx = 0, syy = 0, sxy = 0;
  for (const [x, y] of pts) { sxx += (x - mx) ** 2; syy += (y - my) ** 2; sxy += (x - mx) * (y - my); }
  const tr = sxx + syy, det = sxx * syy - sxy * sxy, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det));
  const l1 = tr / 2 + disc, l2 = Math.max(1e-9, tr / 2 - disc);
  const elong = Math.sqrt(l1 / l2);
  const area = (maxx - minx + 1) * (maxy - miny + 1);
  const share = area / (park.w * park.h);
  const shape = share < 0.30 ? 'compact' : elong >= 2 ? 'linear' : 'sprawling';
  return { shape, share, elong };
}

module.exports = { makeWorld, materialize, rate, operate, risk, shapeOf, headlinerPen, penCenter, penCenterTile, dist, bfs,
  FREE, ROCK, VC, BUNKER, STRONG, STATION, N4, N8 };
