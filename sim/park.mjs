// A genome (the player's choices) becomes a ParkState, or is rejected with the rule it broke.
// Seat-a's park.mjs ported to 01-mechanics.md: no bridges (rule 2), keeper tunnels from the
// lab (rule 16), the delivery fee (rule 11), the bolt hole (rule 40), the drill path (rule 57)
// and risky acts that name a member (rule 44).
import {
  W, H, COVER, SIGHT, TERRAIN, SPECIES, SPECIES_NAMES, COST, FUNDING, OPS, RISK,
  PROX_THRILL, TIER_VIS, RATING,
} from './rules.mjs';
import { idx, xy, inside } from './map.mjs';
import { hash, rng, int } from './rng.mjs';

const { WATER, FOREST, RIDGE } = TERRAIN;
const OCC = { FREE: 0, VC: 1, LAB: 2, BUNKER: 3, STATION: 4, STRONG: 5, PEN: 100 };
export { OCC };

export const dist = (a, b) => {
  const [ax, ay] = xy(a);
  const [bx, by] = xy(b);
  return Math.hypot(ax - bx, ay - by);
};
export function distToRect(cell, p) {
  const [x, y] = xy(cell);
  const dx = Math.max(p.x - x, 0, x - (p.x + p.size - 1));
  const dy = Math.max(p.y - y, 0, y - (p.y + p.size - 1));
  return Math.hypot(dx, dy);
}
export function rectGap(a, b) {
  const gx = Math.max(0, Math.max(a.x, b.x) - Math.min(a.x + a.size, b.x + b.size));
  const gy = Math.max(0, Math.max(a.y, b.y) - Math.min(a.y + a.size, b.y + b.size));
  return Math.max(gx, gy);
}

const fail = (reason) => ({ invalid: true, reason });

// Viewing point cell for a platform or deck, or the line of a glass tunnel.
export function viewGeometry(p, v) {
  const s = p.size;
  const o = Math.min(v.offset, s - 1);
  if (v.kind === 'glass') {
    const line = [];
    let entry;
    let exit;
    if (v.side === 0 || v.side === 2) {
      const cx = p.x + o;
      for (let y = p.y; y < p.y + s; y++) line.push([cx, y]);
      entry = [cx, p.y - 1];
      exit = [cx, p.y + s];
    } else {
      const cy = p.y + o;
      for (let x = p.x; x < p.x + s; x++) line.push([x, cy]);
      entry = [p.x - 1, cy];
      exit = [p.x + s, cy];
    }
    if (v.side === 2 || v.side === 1) {
      line.reverse();
      [entry, exit] = [exit, entry];
    }
    return { entry, exit, line };
  }
  const g = v.gap + 1;
  if (v.side === 0) return { cell: [p.x + o, p.y - g] };
  if (v.side === 2) return { cell: [p.x + o, p.y + s - 1 + g] };
  if (v.side === 3) return { cell: [p.x - g, p.y + o] };
  return { cell: [p.x + s - 1 + g, p.y + o] };
}

// Small binary-heap Dijkstra over the grid.
export function dijkstra(sources, costOf, targets = null, links = null) {
  const n = W * H;
  const d = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const heap = [];
  const push = (c, k) => {
    heap.push([k, c]);
    let i = heap.length - 1;
    while (i > 0) {
      const pi = (i - 1) >> 1;
      if (heap[pi][0] <= heap[i][0]) break;
      [heap[pi], heap[i]] = [heap[i], heap[pi]];
      i = pi;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  for (const s of sources) {
    d[s] = 0;
    push(s, 0);
  }
  while (heap.length) {
    const [k, c] = pop();
    if (k > d[c]) continue;
    if (targets && targets.has(c)) return { d, prev, hit: c };
    const x = c % W;
    const y = (c / W) | 0;
    for (let dir = 0; dir < 4; dir++) {
      const nx = x + (dir === 1 ? 1 : dir === 3 ? -1 : 0);
      const ny = y + (dir === 2 ? 1 : dir === 0 ? -1 : 0);
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const nc = ny * W + nx;
      const w = costOf(nc, c);
      if (w === Infinity) continue;
      const nk = k + w;
      if (nk < d[nc]) {
        d[nc] = nk;
        prev[nc] = c;
        push(nc, nk);
      }
    }
    const extra = links && links.get(c);
    if (extra)
      for (const [nc, w] of extra) {
        const nk = k + w;
        if (nk < d[nc]) {
          d[nc] = nk;
          prev[nc] = c;
          push(nc, nk);
        }
      }
  }
  return { d, prev, hit: -1 };
}

export function tracePath(prev, from, to) {
  const out = [];
  for (let c = to; c !== -1 && c !== from; c = prev[c]) out.push(c);
  out.reverse();
  return out;
}

export function buildPark(map, g, opts = {}) {
  const T = map.terrain;
  const occ = new Int16Array(W * H);
  const land = (x, y) => inside(x, y) && T[idx(x, y)] !== WATER;

  // Visitor center on the south edge.
  if (g.vcX < 0 || g.vcX > W - 2) return fail('visitor center off map');
  const vcCells = [];
  for (let y = H - 2; y < H; y++)
    for (let x = g.vcX; x < g.vcX + 2; x++) {
      if (!land(x, y)) return fail('visitor center on water');
      occ[idx(x, y)] = OCC.VC;
      vcCells.push(idx(x, y));
    }
  const entrance = idx(g.vcX, H - 3);
  if (!land(g.vcX, H - 3)) return fail('entrance on water');

  // Lab.
  const labCells = [];
  for (let y = g.lab[1]; y < g.lab[1] + 2; y++)
    for (let x = g.lab[0]; x < g.lab[0] + 2; x++) {
      if (!land(x, y) || occ[idx(x, y)] || idx(x, y) === entrance) return fail('lab blocked');
      occ[idx(x, y)] = OCC.LAB;
      labCells.push(idx(x, y));
    }

  // Pens.
  if (!g.exhibits.length) return fail('no exhibits');
  if (g.order.length !== g.exhibits.length || new Set(g.order).size !== g.order.length) return fail('bad tour order');
  if (!SPECIES[g.exhibits[0].species].starter) return fail('seed species must be a starter');
  const pens = [];
  for (let i = 0; i < g.exhibits.length; i++) {
    const e = g.exhibits[i];
    const sp = SPECIES[e.species];
    const p = { i, species: e.species, sp, x: e.x, y: e.y, size: sp.size, tier: e.tier, cells: [] };
    for (const q of pens) if (rectGap(p, q) < 1) return fail('pens touch');
    let forest = 0;
    for (let y = p.y; y < p.y + p.size; y++)
      for (let x = p.x; x < p.x + p.size; x++) {
        if (!land(x, y)) return fail('pen on water or off map');
        const c = idx(x, y);
        if (occ[c] || c === entrance) return fail('pen blocked');
        occ[c] = OCC.PEN + i;
        p.cells.push(c);
        if (T[c] === FOREST) forest++;
      }
    p.habitat = forest / p.cells.length >= RATING.habitatShare;
    p.defect = hash(map.seed, p.x, p.y, SPECIES_NAMES.indexOf(e.species)) / 4294967296 < OPS.defectChance;
    p.inspected = !!e.inspect;
    p.errand = !!e.errand;
    p.tunnelWanted = !!e.tunnel;
    p.center = idx(p.x + (p.size >> 1), p.y + (p.size >> 1));
    pens.push(p);
  }
  for (const p of pens) {
    p.hungry = p.sp.diet === 'pred' && pens.some((q) => q.sp.diet === 'herb' && rectGap(p, q) <= RATING.hungryRange);
  }

  // Viewing points and glass tunnels.
  const views = [];
  for (const pi of g.order) {
    const e = g.exhibits[pi];
    const p = pens[pi];
    if (!e.views.length) return fail('exhibit without a view');
    for (const v of e.views) {
      const geo = viewGeometry(p, v);
      if (v.kind === 'glass') {
        const [ex, ey] = geo.entry;
        const [xx, xy2] = geo.exit;
        if (!land(ex, ey) || !land(xx, xy2)) return fail('glass tunnel ends blocked');
        const ec = idx(ex, ey);
        const xc = idx(xx, xy2);
        if (occ[ec] || occ[xc]) return fail('glass tunnel ends blocked');
        for (const [lx, ly] of geo.line) if (T[idx(lx, ly)] === WATER) return fail('glass in water');
        views.push({ pen: pi, kind: 'glass', entry: ec, exit: xc, line: geo.line.map(([a, b]) => idx(a, b)), gap: -1, prox: 'inside' });
      } else {
        const [cx, cy] = geo.cell;
        if (!land(cx, cy)) return fail('viewing point blocked');
        const c = idx(cx, cy);
        if (occ[c] || c === entrance) return fail('viewing point blocked');
        if (v.kind === 'deck' && v.gap !== 0) return fail('deck must touch the fence');
        const ridge = T[c] === RIDGE;
        const sight = SIGHT + (ridge ? 1 : 0);
        if (v.gap > sight) return fail('pen out of sight');
        const prox = v.gap === 0 ? 'fence' : v.gap === 1 ? 'near' : 'far';
        views.push({ pen: pi, kind: v.kind, cell: c, gap: v.gap, prox, ridge });
      }
    }
  }

  // The guest walk.
  const route = new Uint8Array(W * H); // 1 path, 3 glass
  route[entrance] = 1;
  const walk = [entrance];
  const costOf = (nc) => {
    const o = occ[nc];
    if (o) return Infinity;
    if (route[nc] === 3) return Infinity;
    if (route[nc]) return 0.5;
    return T[nc] === WATER ? Infinity : 1; // no bridges (R1)
  };
  const goTo = (target) => {
    const cur = walk[walk.length - 1];
    if (cur === target) return true;
    const { prev, hit } = dijkstra([cur], costOf, new Set([target]));
    if (hit !== target) return false;
    for (const c of tracePath(prev, cur, target)) {
      if (!route[c]) route[c] = 1;
      walk.push(c);
    }
    return true;
  };
  for (const v of views) {
    if (v.kind === 'glass') {
      if (!goTo(v.entry)) return fail('no path to glass tunnel');
      for (const c of v.line) {
        route[c] = 3;
        walk.push(c);
      }
      v.walkIndex = walk.length - 1 - (v.line.length >> 1);
      v.cell = v.line[v.line.length >> 1];
      walk.push(v.exit);
      if (!route[v.exit]) route[v.exit] = 1;
    } else {
      if (!goTo(v.cell)) return fail('no path to viewing point');
      v.walkIndex = walk.length - 1;
    }
  }
  if (!goTo(entrance)) return fail('walk does not return');
  const routeCells = [];
  for (let c = 0; c < W * H; c++) if (route[c]) routeCells.push(c);

  // Bunker and strongpoint.
  const freeLand = (c) => T[c] !== WATER && !occ[c] && !route[c];
  const bunker = idx(g.bunker[0], g.bunker[1]);
  if (!inside(g.bunker[0], g.bunker[1]) || !freeLand(bunker)) return fail('bunker blocked');
  occ[bunker] = OCC.BUNKER;
  const strong = idx(g.strongpoint[0], g.strongpoint[1]);
  if (!inside(g.strongpoint[0], g.strongpoint[1]) || !freeLand(strong)) return fail('strongpoint blocked');
  if (dist(strong, bunker) < COVER) return fail('strongpoint within 500 m of bunker');
  if (!routeCells.some((c) => dist(c, strong) <= COVER)) return fail('strongpoint far from route');
  occ[strong] = OCC.STRONG;

  // Land reachable from the route without crossing water or pens.
  const svc = dijkstra(routeCells, (nc) => (T[nc] === WATER || occ[nc] >= OCC.PEN ? Infinity : 1));
  const reach = (c) => svc.d[c] !== Infinity;

  // Distances along the guest paths, cached per starting cell.
  const routeBfs = new Map();
  const routeDist = (from) => {
    if (!routeBfs.has(from)) {
      const d = new Int16Array(W * H).fill(-1);
      d[from] = 0;
      const q = [from];
      for (let h = 0; h < q.length; h++) {
        const c = q[h];
        const x = c % W;
        const y = (c / W) | 0;
        for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
          if (!inside(nx, ny)) continue;
          const nc = idx(nx, ny);
          if (route[nc] && d[nc] < 0) {
            d[nc] = d[c] + 1;
            q.push(nc);
          }
        }
      }
      routeBfs.set(from, d);
    }
    return routeBfs.get(from);
  };
  const attach = (c) => {
    let a = c;
    while (!route[a]) a = svc.prev[a];
    return a;
  };
  // Response distance from a station to a route cell: its service road, then the paths.
  const respond = (st, c) => {
    const d = routeDist(attach(st))[c];
    return d < 0 ? Infinity : svc.d[st] + d;
  };

  // Stations: the player's, then the cheapest cover for whatever is left uncovered.
  // Regulation: every cell of guest path within 500 m of a station, measured along paths.
  const stations = [];
  for (const [sx, sy] of g.stations) {
    const c = idx(sx, sy);
    if (!inside(sx, sy) || !freeLand(c) || !reach(c) || svc.d[c] > COVER) continue;
    occ[c] = OCC.STATION;
    stations.push(c);
  }
  const covered = (c) => stations.some((st) => respond(st, c) <= COVER);
  let uncovered = routeCells.filter((c) => !covered(c));
  const coverRng = rng(hash(map.seed, 77, stations.length, routeCells.length));
  while (uncovered.length) {
    let best = -1;
    let bestN = 0;
    const options = [];
    for (let c = 0; c < W * H; c++) {
      if (!freeLand(c) || !reach(c) || svc.d[c] > COVER) continue;
      let n = 0;
      for (const u of uncovered) if (respond(c, u) <= COVER) n++;
      if (n > bestN) {
        bestN = n;
        best = c;
      }
      if (n > 0) options.push(c);
    }
    if (best < 0) return fail('cannot cover public areas');
    const pickC = opts.randomCover ? options[int(coverRng, options.length)] : best;
    occ[pickC] = OCC.STATION;
    stations.push(pickC);
    uncovered = uncovered.filter((u) => respond(pickC, u) > COVER);
  }
  // Each pen's response distance: nearest station to the pen's nearest guest path, plus the gap.
  for (const p of pens) {
    let near = routeCells[0];
    for (const c of routeCells) if (distToRect(c, p) < distToRect(near, p)) near = c;
    let r = Infinity;
    for (const st of stations) r = Math.min(r, respond(st, near));
    p.response = r + distToRect(near, p);
    p.nearestPath = near;
  }

  // Service roads join every building to the route by the shortest land path.
  const service = new Uint8Array(W * H);
  const buildingCells = [bunker, strong, ...stations, ...labCells];
  for (const b of buildingCells) {
    if (!reach(b)) return fail('building cut off');
    let c = b;
    while (c !== -1 && !route[c]) {
      if (!occ[c]) service[c] = 1;
      c = svc.prev[c];
    }
  }
  let labAccess = labCells[0];
  for (const c of labCells) if (svc.d[c] < svc.d[labAccess]) labAccess = c;

  // Keeper tunnels (rule 16): underground from the lab's door to the pen cell nearest it.
  const tunnels = [];
  for (const p of pens) {
    if (!p.tunnelWanted) continue;
    let hatch = p.cells[0];
    for (const c of p.cells) if (dist(c, labAccess) < dist(hatch, labAccess)) hatch = c;
    const [hx, hy] = xy(hatch);
    const [lx, ly] = xy(labAccess);
    const len = Math.max(1, Math.abs(hx - lx) + Math.abs(hy - ly));
    tunnels.push({ pen: p.i, hatch, len });
    p.tunnel = true;
    p.hatch = hatch;
  }

  // Bolt hole (rule 40) and the drill's path (rule 57): bunker to the pen along the
  // bunker's service road and the walk, ignoring stations.
  const boltHole = pens.every((p) => distToRect(bunker, p) >= OPS.boltHoleCells);
  const drillCells = (p) => {
    const d = routeDist(attach(bunker))[p.nearestPath];
    return d < 0 ? Infinity : svc.d[bunker] + d + distToRect(p.nearestPath, p);
  };

  // Personal risk, in the order taken (rule 45): each pen's errand when it is delivered,
  // its inspection after, the test ride last because it happens in operations. Each act
  // names a member (rule 44): the k-th act names roster member 2 + k, cycling over 1 to 5,
  // so the companion (member 0) is never named.
  const acts = [];
  for (const p of pens) {
    if (p.errand) acts.push({ kind: 'errand', pen: p.i });
    if (p.inspected) acts.push({ kind: 'inspect', pen: p.i });
  }
  const decks = views.filter((v) => v.kind === 'deck');
  if (g.testRide && decks.length) acts.push({ kind: 'testRide', pen: decks[0].pen });
  acts.forEach((a, k) => (a.member = 1 + ((k + 1) % 5)));
  const riskScore = acts.reduce((s, a) => s + RISK[a.kind], 0);

  // Money.
  let cost = COST.visitorCenter + COST.lab + COST.bunker + COST.strongpoint + COST.station * stations.length;
  const exhibitCost = (p) => {
    let c = COST.pen[p.size] + p.sp.price + (p.errand ? 0 : COST.delivery) + COST.fencePerCell[p.tier] * 4 * p.size;
    for (const v of views)
      if (v.pen === p.i) c += v.kind === 'glass' ? COST.glass * v.line.length : COST[v.kind];
    return c;
  };
  for (const p of pens) cost += exhibitCost(p);
  for (const c of routeCells) if (route[c] === 1) cost += COST.path;
  for (const t of tunnels) cost += COST.keeperTunnel * t.len;
  const seedSpend = COST.visitorCenter + COST.lab + exhibitCost(pens[0]);
  if (seedSpend > FUNDING.seed && !opts.ignoreBudget) return fail('seed round overspent');
  const demoView = views.find((v) => v.pen === 0);
  const demoThrill =
    pens[0].sp.awe * PROX_THRILL[demoView.prox] * (demoView.kind === 'glass' ? 1 : TIER_VIS[pens[0].tier]) *
    (pens[0].habitat ? RATING.habitatVis : 1);
  if (demoThrill < FUNDING.demoGate) return fail('demo day failed');
  const seriesA = FUNDING.seriesABase + FUNDING.seriesAPerDemoThrill * demoThrill;
  const budget = FUNDING.seed + seriesA + (opts.extraBudget || 0);
  cost = Math.round(cost * 10) / 10;
  if (cost > budget + 1e-9 && !opts.ignoreBudget) return fail('over budget');

  return {
    map, genome: g, occ, vcCells, vcDoor: idx(g.vcX, H - 2), entrance, labCells, labAccess, pens, views, walk, route,
    routeCells, stations, bunker, strongpoint: strong, tunnels, service, boltHole, drillCells,
    risk: { acts, score: riskScore },
    cost, budget, cash: budget - cost, seedSpend, demoThrill, seriesA,
  };
}
