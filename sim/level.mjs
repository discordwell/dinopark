// generateBreachLevel(park, ops, seed): section 4 of 01-mechanics.md, steps 1 to 13. Pure:
// it reads its arguments and the rules table, and one seeded generator makes every draw in
// step order (ties in step 2 by pen id, the cull's shuffle in step 6, strikes in step 12).
// `ops` is what operations left behind: { ipo, stunned, injured, incidentSites }.
import { W, H, SPECIES, BREACH, RISK, FUNDING, TERRAIN, STEP } from './rules.mjs';
import { dijkstra, tracePath, dist } from './park.mjs';
import { headlinePen, moments } from './ratings.mjs';
import { rng, int } from './rng.mjs';

export const CELL = { BLOCKED: 0, PATH: 1, OPEN: 2, FOREST: 3, EMPTY_PEN: 4, HELD_PEN: 5, GLASS: 6, GATE: 7, STATION: 8 };
export const COST_OF_KIND = [Infinity, STEP.path, STEP.open, STEP.forest, STEP.emptyPen, STEP.heldPen, STEP.glass, STEP.path, STEP.station];

const chebToRect = (c, p) => {
  const x = c % W;
  const y = (c / W) | 0;
  return Math.max(p.x - x, 0, x - (p.x + p.size - 1), p.y - y, 0, y - (p.y + p.size - 1));
};
const perimeter = (p, c) => {
  const x = c % W;
  const y = (c / W) | 0;
  return x === p.x || y === p.y || x === p.x + p.size - 1 || y === p.y + p.size - 1;
};

// Held-Karp: cheapest order from `start` through every waypoint to `goal`.
export function heldKarp(start, goal, way, d) {
  const k = way.length;
  if (k === 0) return { len: d(start, goal), order: [] };
  const full = (1 << k) - 1;
  const dp = new Float64Array((1 << k) * k).fill(Infinity);
  const par = new Int8Array((1 << k) * k).fill(-1);
  for (let j = 0; j < k; j++) dp[(1 << j) * k + j] = d(start, way[j]);
  for (let mask = 1; mask <= full; mask++)
    for (let j = 0; j < k; j++) {
      const cur = dp[mask * k + j];
      if (!(mask & (1 << j)) || cur === Infinity) continue;
      for (let n = 0; n < k; n++) {
        if (mask & (1 << n)) continue;
        const nm = mask | (1 << n);
        const v = cur + d(way[j], way[n]);
        if (v < dp[nm * k + n]) {
          dp[nm * k + n] = v;
          par[nm * k + n] = j;
        }
      }
    }
  let best = Infinity;
  let last = -1;
  for (let j = 0; j < k; j++) {
    const v = dp[full * k + j] + d(way[j], goal);
    if (v < best) (best = v), (last = j);
  }
  const order = [];
  let mask = full;
  while (last >= 0) {
    order.push(way[last]);
    const p = par[mask * k + last];
    mask &= ~(1 << last);
    last = p;
  }
  order.reverse();
  return { len: best, order };
}

export function estimateMinutes(tourCells, packs, relays) {
  return (
    BREACH.estScale *
    (BREACH.minutesOpening + BREACH.minutesPerCell * tourCells + BREACH.minutesPerFight * packs +
      BREACH.minutesPerRelay * relays + (BREACH.minutesPerStrike * tourCells) / ((BREACH.strikeMin + BREACH.strikeMax) / 2))
  );
}

export function generateBreachLevel(park, ops, seed) {
  const r = rng(seed);
  const T = park.map.terrain;

  // 1. Ratings.
  const head = headlinePen(park);
  const ms = moments(park).list;
  const alpha = head.sp.role === 'fodder';
  const headline = {
    pen: head.i, species: head.species, alpha, menace: head.sp.menace, strength: head.sp.strength,
    center: head.center,
  };

  // 2. Animals.
  const animals = park.pens.map((p) => {
    const eff = p.sp.strength + (p.hungry ? 1 : 0);
    let state = 'held';
    let cause = null;
    if (p.i === head.i) (state = 'headline'), (cause = 'headline');
    else if (ops.stunned.has(p.i)) (state = 'loose'), (cause = 'stun');
    else if (eff > p.tier) (state = 'loose'), (cause = 'fence');
    else if (eff === p.tier && p.sp.clever) (state = 'loose'), (cause = 'fence');
    else if (eff === p.tier && r() < 0.5) (state = 'loose'), (cause = 'fence');
    return { pen: p.i, species: p.species, role: p.sp.role, menace: p.sp.menace, state, cause, hungry: p.hungry };
  });
  const isOut = (a) => a.state !== 'held';

  // 3. Grid.
  const cells = new Uint8Array(W * H);
  for (let c = 0; c < W * H; c++) {
    if (T[c] === TERRAIN.WATER) cells[c] = CELL.BLOCKED;
    else if (park.route[c] === 3) cells[c] = CELL.GLASS;
    else if (park.occ[c]) cells[c] = CELL.BLOCKED;
    else if (park.route[c] || park.service[c]) cells[c] = CELL.PATH;
    else cells[c] = T[c] === TERRAIN.FOREST ? CELL.FOREST : CELL.OPEN;
  }
  for (const c of park.stations) cells[c] = CELL.STATION;
  cells[park.strongpoint] = CELL.STATION;
  cells[park.bunker] = CELL.PATH;
  cells[park.labAccess] = CELL.PATH;
  cells[park.vcDoor] = CELL.PATH;
  const penOf = new Int16Array(W * H).fill(-1);
  const gates = [];
  for (const p of park.pens) {
    let gate = p.cells[0];
    for (const c of p.cells) if (perimeter(p, c) && dist(p.nearestPath, c) < dist(p.nearestPath, gate)) gate = c;
    gates[p.i] = gate;
    for (const c of p.cells) {
      penOf[c] = p.i;
      if (park.route[c] === 3) continue; // glass stays glass
      if (isOut(animals[p.i])) cells[c] = CELL.EMPTY_PEN;
      else if (c === gate) cells[c] = CELL.GATE;
      else if (perimeter(p, c)) cells[c] = CELL.BLOCKED;
      else cells[c] = CELL.HELD_PEN;
    }
  }

  // 4. Tunnels: open while the pen's animal is out.
  const links = new Map();
  const tunnels = [];
  for (const t of park.tunnels) {
    const open = isOut(animals[t.pen]);
    tunnels.push({ ...t, open, door: park.labAccess });
    if (!open) continue;
    for (const [a, b] of [[park.labAccess, t.hatch], [t.hatch, park.labAccess]]) {
      if (!links.has(a)) links.set(a, []);
      links.get(a).push([b, t.len]);
    }
  }

  // 5. Territories.
  const territories = [];
  for (const a of animals) {
    if (a.state !== 'loose' || a.role !== 'large') continue;
    const p = park.pens[a.pen];
    const set = new Set();
    for (let c = 0; c < W * H; c++) if (cells[c] !== CELL.BLOCKED && chebToRect(c, p) <= BREACH.territory) set.add(c);
    territories.push({ pen: a.pen, species: a.species, menace: a.menace, cause: a.cause, cells: set });
  }

  const costOf = (nc) => COST_OF_KIND[cells[nc]];
  const distCache = new Map();
  const from = (c) => {
    if (!distCache.has(c)) distCache.set(c, dijkstra([c], costOf, null, links));
    return distCache.get(c);
  };
  const door = park.bunker;
  const d = (a, b) => from(a).d[b];

  // 6. Detail.
  const injured = [...(ops.injured || [])].sort((a, b) => a - b);
  const alive = [];
  for (let m = 0; m < BREACH.detail; m++) if (!injured.includes(m)) alive.push(m);
  const companion = alive.length ? alive[0] : null;
  const others = alive.slice(1);
  const cullWant = BREACH.cullPerStrength * head.sp.strength + BREACH.cullOffset - (park.boltHole ? BREACH.boltHoleCull : 0);
  const cull = Math.max(0, Math.min(others.length, BREACH.maxCull, Math.round(cullWant)));
  const shuffled = others.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = int(r, i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const culled = shuffled.slice(0, cull).sort((a, b) => a - b);
  const survivors = others.filter((m) => !culled.includes(m));
  const stationsByDist = park.stations.slice().sort((a, b) => d(door, b) - d(door, a) || a - b);
  const scattered = [];
  for (const act of park.risk.acts.slice(0, RISK.maxScattered)) {
    const free = survivors.filter((m) => !scattered.some((s) => s.member === m));
    if (!free.length || !stationsByDist.length) break;
    const member = free.includes(act.member) ? act.member : free[0];
    scattered.push({ member, act: act.kind, pen: act.pen, station: stationsByDist[scattered.length % stationsByDist.length] });
  }
  const withYou = [companion, ...survivors.filter((m) => !scattered.some((s) => s.member === m))].filter((m) => m !== null);
  const stations = park.stations.map((c) => ({ cell: c, waiting: scattered.filter((s) => s.station === c).map((s) => s.member) }));

  // 7. Candidate relays.
  const relayCell = (v) => (v.kind === 'glass' ? v.line[v.line.length - 1] : v.cell);
  const best = new Map();
  for (const m of ms) {
    const cur = best.get(m.pen);
    if (!cur || m.thrill > cur.thrill) best.set(m.pen, m);
  }
  const reachable = (c) => d(door, c) < Infinity && d(c, park.strongpoint) < Infinity;
  const exhibit = [...best.values()].map((m) => ({ cell: relayCell(m.view), pen: m.pen, thrill: m.thrill, kind: 'exhibit' }));
  const padding = ms.filter((m) => best.get(m.pen) !== m).map((m) => ({ cell: relayCell(m.view), pen: m.pen, thrill: m.thrill, kind: 'padding' }));
  const dedupe = (xs) => xs.filter((x, i) => reachable(x.cell) && xs.findIndex((y) => y.cell === x.cell) === i);
  const exhibitR = dedupe(exhibit);
  const paddingR = dedupe(padding).filter((x) => !exhibitR.some((y) => y.cell === x.cell));

  // 8. Pack count.
  const feeding = Math.min(BREACH.maxCrowdPacks, Math.floor((ops.ipo || 0) / BREACH.valuationPerPack));
  const looseFodder = animals.filter((a) => isOut(a) && a.role === 'fodder');
  const riskPacks = Math.floor(park.risk.score / RISK.perPack);
  const incidents = (ops.incidentSites || []).filter((s) => cells[s.cell] !== CELL.BLOCKED);
  const packCount =
    BREACH.labPacks + feeding + looseFodder.reduce((n, a) => n + SPECIES[a.species].packs, 0) + riskPacks + incidents.length;

  // 9. Tour and estimate for a relay set; coverage of public cells.
  const memberStations = stations.filter((s) => s.waiting.length).map((s) => s.cell);
  const publicCells = new Set([...park.routeCells, park.vcDoor]);
  const tourFor = (set) => {
    const way = [...new Set([...set.map((x) => x.cell), ...memberStations])];
    if (way.length > BREACH.maxWaypoints) return null;
    const hk = heldKarp(door, park.strongpoint, way, d);
    return { ...hk, minutes: estimateMinutes(hk.len, packCount, set.length) };
  };
  const coverageOf = (tour) => {
    const seen = new Set();
    let a = door;
    for (const b of [...tour.order, park.strongpoint]) {
      for (const c of tracePath(from(a).prev, a, b)) if (publicCells.has(c)) seen.add(c);
      a = b;
    }
    if (publicCells.has(door)) seen.add(door);
    return seen.size / publicCells.size;
  };

  // 10. Relay selection (R11).
  const headRelay = exhibitR.find((x) => x.pen === head.i);
  const subsets = (xs, minSize, maxSize) => {
    const out = [];
    for (let mask = 0; mask < 1 << xs.length; mask++) {
      const s = xs.filter((_, i) => mask & (1 << i));
      if (s.length >= minSize && s.length <= maxSize) out.push(s);
    }
    return out;
  };
  const exhibitTour = tourFor(exhibitR);
  let candidates;
  if (exhibitTour && exhibitTour.minutes > BREACH.targetHigh) {
    candidates = subsets(exhibitR, BREACH.relayMin, BREACH.relayMax).filter((s) => !headRelay || s.includes(headRelay));
    if (!candidates.length) candidates = [exhibitR];
  } else {
    candidates = subsets(paddingR, 0, Math.max(0, BREACH.relayMax - exhibitR.length)).map((s) => [...exhibitR, ...s]);
  }
  let chosen = null;
  const ids = (s) => s.map((x) => x.cell).sort((a, b) => a - b).join(',');
  for (const set of candidates) {
    const tour = tourFor(set);
    if (!tour || tour.len === Infinity) continue;
    const inBand = tour.minutes >= BREACH.targetLow && tour.minutes <= BREACH.targetHigh;
    const miss = inBand ? 0 : Math.min(Math.abs(tour.minutes - BREACH.targetLow), Math.abs(tour.minutes - BREACH.targetHigh));
    const cand = { set, tour, inBand, miss, thrill: set.reduce((s, x) => s + x.thrill, 0) };
    if (!chosen) {
      chosen = cand;
      continue;
    }
    if (cand.inBand !== chosen.inBand) {
      if (cand.inBand) chosen = cand;
      continue;
    }
    if (!cand.inBand) {
      if (cand.miss < chosen.miss - 1e-9) chosen = cand;
      continue;
    }
    cand.coverage = coverageOf(cand.tour);
    chosen.coverage ??= coverageOf(chosen.tour);
    if (
      cand.coverage > chosen.coverage + 1e-9 ||
      (Math.abs(cand.coverage - chosen.coverage) <= 1e-9 &&
        (cand.thrill > chosen.thrill + 1e-9 || (Math.abs(cand.thrill - chosen.thrill) <= 1e-9 && ids(cand.set) < ids(chosen.set))))
    )
      chosen = cand;
  }
  if (!chosen) chosen = { set: exhibitR, tour: { len: Infinity, order: [], minutes: Infinity } };
  chosen.coverage ??= chosen.tour.len < Infinity ? coverageOf(chosen.tour) : 0;
  const relays = chosen.tour.order.filter((c) => chosen.set.some((x) => x.cell === c));
  const relayInfo = chosen.set;

  // 11. Packs.
  const packs = [];
  const add = (cell, kind, strength, cause, source) => packs.push({ cell, kind, strength, cause, source });
  const nearestRelayTo = (target) => {
    let b = relays[0];
    for (const c of relays) if (d(c, target) < d(b, target)) b = c;
    return b;
  };
  if (relays.length) {
    const labRelay = nearestRelayTo(park.labAccess);
    for (let k = 0; k < BREACH.labPacks; k++) add(labRelay, 'compy', BREACH.compyStrength, null, 'lab hatchery');
    const byThrill = relayInfo.slice().sort((a, b) => b.thrill - a.thrill).map((x) => x.cell);
    for (let k = 0; k < feeding; k++) add(byThrill[k % byThrill.length], 'compy', BREACH.compyStrength, 'feeding site', 'crowd on IPO day');
    for (const a of looseFodder) {
      const own = relayInfo.find((x) => x.pen === a.pen && x.kind === 'exhibit');
      const cell = own ? own.cell : nearestRelayTo(gates[a.pen]);
      const strength = SPECIES[a.species].strength + (a.hungry ? 1 : 0);
      for (let k = 0; k < SPECIES[a.species].packs; k++) add(cell, a.species, strength, a.cause === 'headline' ? 'headline' : a.cause === 'stun' ? 'stun' : 'fence tier', `loose ${a.species}`);
    }
    const nearFirst = relays.slice().sort((a, b) => d(door, a) - d(door, b) || a - b);
    for (let k = 0; k < riskPacks; k++) add(nearFirst[k % nearFirst.length], 'hunting', BREACH.riskPackStrength, 'scatter', 'risk');
  }
  for (const s of incidents) add(s.cell, 'compy', BREACH.compyStrength, 'feeding site', 'incident');

  // 12. Strikes.
  const strikeDistances = Array.from({ length: BREACH.strikeDraws }, () => BREACH.strikeMin + int(r, BREACH.strikeMax - BREACH.strikeMin + 1));

  // 13. Ending.
  return {
    seed, park, headline, animals, cells, links, penOf, gates, tunnels, territories,
    detail: { injured, companion, culled, scattered, withYou, cull },
    stations, relays, relayInfo, packs, packCount, strikeDistances,
    tour: chosen.tour, estimate: chosen.tour.minutes, coverage: chosen.coverage,
    door, strongpoint: park.strongpoint, from,
    ending: { containOffered: (ops.ipo || 0) >= FUNDING.containLine && !ops.sold, gate: gates[head.i] },
  };
}
