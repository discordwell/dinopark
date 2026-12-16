'use strict';
// Turns a builder's genome into a ParkState on a given island, or null if it breaks a rule.
const R = require('./rules');
const { W, H, idx, xy, inGrid, euclid, cheb, manh, neighbors4, rngFor, pick } = require('./world');
const { exhibitThrill } = require('./economy');

const DIRS = [[0, -1], [1, 0], [-1, 0], [1, -1], [-1, -1], [1, -2], [-1, -2], [2, -1]]; // line layouts leave the dock inland or along the coast

function penTilesAt(x0, y0, w, h) {
  const out = [];
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) out.push(idx(x, y));
  return out;
}
function centerOf(tiles) {
  let sx = 0, sy = 0; for (const t of tiles) { const [x, y] = xy(t); sx += x; sy += y; }
  return [sx / tiles.length, sy / tiles.length];
}
function distToTiles(t, tiles, f = cheb) { let m = Infinity; for (const p of tiles) m = Math.min(m, f(t, p)); return m; }

function findPenSpot(island, occ, anchorXY, dimsList, home, reserved) {
  const [ax, ay] = anchorXY;
  let best = null;
  for (const [w, h] of dimsList) {
    for (let y0 = Math.round(ay) - 5; y0 <= Math.round(ay) + 5; y0++) for (let x0 = Math.round(ax) - 5; x0 <= Math.round(ax) + 5; x0++) {
      if (!inGrid(x0, y0) || !inGrid(x0 + w - 1, y0 + h - 1)) continue;
      const tiles = penTilesAt(x0, y0, w, h);
      let ok = true, homeN = 0;
      for (const t of tiles) {
        if (island.terrain[t] === 'W' || occ[t] !== 0 || reserved.has(t)) { ok = false; break; }
        if (island.terrain[t] === homeCode(home)) homeN++;
      }
      if (!ok) continue;
      const [cx, cy] = centerOf(tiles);
      const score = Math.hypot(cx - ax, cy - ay) - 2.5 * (homeN / tiles.length);
      if (!best || score < best.score) best = { score, tiles, w, h };
    }
  }
  return best;
}
const homeCode = (home) => ({ forest: 'f', open: 'o', rock: 'r' })[home];

function dijkstra(sources, passable, costOf) {
  const dist = new Float64Array(W * H).fill(Infinity); const prev = new Int32Array(W * H).fill(-1);
  const open = [];
  for (const s of sources) { dist[s] = 0; open.push(s); }
  const done = new Uint8Array(W * H);
  while (open.length) {
    let bi = 0; for (let k = 1; k < open.length; k++) if (dist[open[k]] < dist[open[bi]]) bi = k;
    const c = open[bi]; open[bi] = open[open.length - 1]; open.pop();
    if (done[c]) continue; done[c] = 1;
    for (const n of neighbors4(c)) {
      if (!passable(n)) continue;
      const nd = dist[c] + costOf(n);
      if (nd < dist[n]) { dist[n] = nd; prev[n] = c; open.push(n); }
    }
  }
  return { dist, prev };
}

// Build the park. mode: 'efficient' covers stations greedily; 'random' covers them at random (rng required).
function buildPark(island, g, opts = {}) {
  const T = island.terrain; const occ = new Array(W * H).fill(0);
  const rng = opts.rng || rngFor('build', island.seed);
  const vc = island.dock; occ[vc] = 'V';
  const land = (t) => T[t] !== 'W';
  const isle = [W / 2 - 0.5, H / 2 - 0.5];

  // lab
  let lab = -1, bestD = Infinity;
  for (let t = 0; t < W * H; t++) {
    if (!land(t) || occ[t] !== 0) continue;
    const [x, y] = xy(t);
    const d = g.lab === 'vc' ? (cheb(t, vc) === 2 ? Math.hypot(x - isle[0], y - isle[1]) : Infinity) : Math.hypot(x - isle[0], y - isle[1]);
    if (d < bestD) { bestD = d; lab = t; }
  }
  if (lab < 0) return null;
  occ[lab] = 'L';
  const reserved = new Set();
  for (const b of [vc, lab]) for (let t = 0; t < W * H; t++) if (cheb(t, b) <= 1) reserved.add(t);

  // pen anchors
  const n = g.exhibits.length;
  const [vx, vy] = xy(vc);
  const anchors = [];
  if (g.layout === 'line') {
    const [dx, dy] = DIRS[g.angle % DIRS.length]; const len = Math.hypot(dx, dy);
    const inland = dy === 0 ? -3.5 : 0; // coastal lines run a few tiles in from the shore
    for (let i = 0; i < n; i++) {
      const s = 2.5 + 2.6 * i; const side = i % 2 === 0 ? 1 : -1;
      anchors.push([vx + (dx / len) * s + (-dy / len) * 2 * side, vy + inland + (dy / len) * s + (dx / len) * 2 * side]);
    }
  } else if (g.layout === 'ring') {
    for (let i = 0; i < n; i++) {
      const a = (g.angle / 8) * Math.PI * 2 + (i / n) * Math.PI * 2;
      anchors.push([isle[0] + Math.cos(a) * 5.5, isle[1] + Math.sin(a) * 3.5]);
    }
  } else if (g.layout === 'cluster') {
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i + 0.5) / n * Math.PI + (g.angle - 4) * 0.05;
      anchors.push([vx + Math.cos(a) * 4, vy + Math.sin(a) * 4]);
    }
  } else { // sprawl: farthest-point sampling over land
    const srng = rngFor('sprawl', island.seed, g.angle);
    const cands = []; for (let t = 0; t < W * H; t++) if (land(t)) cands.push(t);
    const chosen = [vc];
    for (let i = 0; i < n; i++) {
      let bt = -1, bd = -1;
      for (let k = 0; k < 40; k++) {
        const c = pick(srng, cands); const [cx, cy] = xy(c);
        if (cx < 2 || cy < 2 || cx > W - 3 || cy > H - 3) continue;
        const d = Math.min(...chosen.map((q) => euclid(q, c)));
        if (d > bd) { bd = d; bt = c; }
      }
      if (bt < 0) return null;
      chosen.push(bt); anchors.push(xy(bt));
    }
  }
  anchors[0] = xy(lab); // the seed pen sits by the lab

  const pens = [];
  for (let i = 0; i < n; i++) {
    const e = g.exhibits[i]; const sp = R.SPECIES[e.sp];
    const spot = findPenSpot(island, occ, anchors[i], e.big ? sp.bigDims : sp.dims, sp.home, reserved);
    if (!spot) return null;
    for (const t of spot.tiles) occ[t] = 'P' + i;
    const homeN = spot.tiles.filter((t) => T[t] === homeCode(sp.home)).length;
    pens.push({
      id: i, sp: e.sp, fence: e.fence, big: !!e.big, tiles: spot.tiles, w: spot.w, h: spot.h,
      edges: 2 * (spot.w + spot.h), home: homeN * 2 >= spot.tiles.length,
      tunnel: !!e.tunnel, inspect: !!e.inspect, post: !!e.post, platform: !!e.platform,
      gaps: [e.gap1, e.gap2],
    });
  }

  // route and viewing points
  const route = new Set(); const vps = [];
  const passable = (t) => land(t) && (occ[t] === 0 || occ[t] === 'R' || occ[t] === 'V');
  const stepCost = (t) => (occ[t] === 'R' ? 0.01 : T[t] === 'r' ? 2 : 1);
  const order = pens.map((p) => p.id).sort((a, b) => distToTiles(vc, pens[a].tiles) - distToTiles(vc, pens[b].tiles));
  for (const pid of order) {
    const p = pens[pid];
    for (let k = 0; k < 2; k++) {
      const gap = p.gaps[k]; if (gap == null || gap < 0) continue;
      const mine = vps.filter((v) => v.pen === pid);
      const targetOk = (t) => passable(t) && t !== vc && distToTiles(t, p.tiles) === gap + 1 && !vps.some((v) => v.tile === t)
        && mine.every((v) => cheb(v.tile, t) >= 2);
      const { dist, prev } = dijkstra([vc, ...route], passable, stepCost);
      let bt = -1, bd = Infinity;
      for (let t = 0; t < W * H; t++) if (targetOk(t) && dist[t] < bd) { bd = dist[t]; bt = t; }
      if (bt < 0) return null;
      for (let c = bt; c !== -1 && c !== vc && !route.has(c); c = prev[c]) { route.add(c); occ[c] = 'R'; }
      vps.push({ tile: bt, pen: pid, rock: T[bt] === 'r' });
    }
  }
  if (!pens.every((p) => vps.some((v) => v.pen === p.id))) return null;

  // stations: regulation coverage of every public tile
  const publicTiles = [vc, ...route];
  const covered = (t, st) => st.some((s) => euclid(s, t) <= R.STATION_RADIUS);
  const stations = [];
  const free = (t) => land(t) && occ[t] === 0;
  let guard = 0;
  while (publicTiles.some((t) => !covered(t, stations)) && guard++ < 20) {
    const unc = publicTiles.filter((t) => !covered(t, stations));
    let bt = -1;
    if (opts.stationMode === 'random') {
      const target = pick(rng, unc);
      const cands = []; for (let t = 0; t < W * H; t++) if (free(t) && euclid(t, target) <= R.STATION_RADIUS) cands.push(t);
      if (cands.length) bt = pick(rng, cands);
    } else {
      let bc = -1, bd = Infinity;
      for (let t = 0; t < W * H; t++) {
        if (!free(t)) continue;
        const c = unc.filter((u) => euclid(u, t) <= R.STATION_RADIUS).length;
        const d = distToTiles(t, publicTiles, euclid);
        if (c > bc || (c === bc && d < bd)) { bc = c; bd = d; bt = t; }
      }
    }
    if (bt < 0) return null;
    stations.push(bt); occ[bt] = 'S';
  }
  const minStations = stations.length;
  for (let k = 0; k < g.extraStations; k++) {
    let bt = -1, bd = -1;
    for (let t = 0; t < W * H; t++) {
      if (!free(t) || distToTiles(t, [...route], cheb) !== 1) continue;
      const d = Math.min(...stations.map((s) => euclid(s, t)));
      if (d > bd) { bd = d; bt = t; }
    }
    if (bt < 0) break;
    stations.push(bt); occ[bt] = 'S';
  }

  // bunker
  const allPen = pens.flatMap((p) => p.tiles);
  const routeArr = [...route];
  let bunker = -1, bScore = Infinity;
  for (let t = 0; t < W * H; t++) {
    if (!free(t)) continue;
    const mp = distToTiles(t, allPen, euclid); const mr = distToTiles(t, routeArr, euclid);
    let s;
    if (g.bunker === 'forward') s = mp < 2 ? Infinity : pens.reduce((a, p) => a + Math.hypot(...centerOf(p.tiles).map((c, j) => c - xy(t)[j])), 0);
    else if (g.bunker === 'middle') s = (mp >= 3 && mp <= 5 ? 0 : 100 + Math.abs(mp - 4) * 10) + mr;
    else s = -mp * 10 + mr * 0.1;
    if (s < bScore) { bScore = s; bunker = t; }
  }
  if (bunker < 0) return null;
  occ[bunker] = 'K';

  // strongpoint: within 500 m of the visitor center, at least 3 tiles from every pen
  let strong = -1, sScore = Infinity;
  for (let t = 0; t < W * H; t++) {
    if (!free(t) || euclid(t, vc) > R.STATION_RADIUS || distToTiles(t, allPen, euclid) < 3) continue;
    const s = g.strong === 'near' ? euclid(t, bunker) : -euclid(t, bunker);
    if (s < sScore) { sScore = s; strong = t; }
  }
  if (strong < 0) return null;
  occ[strong] = 'X';

  for (const p of pens) p.tunnelLen = p.tunnel ? distToTiles(lab, p.tiles, manh) : 0;
  const hires = Math.min(g.hires || 0, R.ECON.maxHires);

  const park = {
    islandSeed: island.seed, island, genome: g, occ, vc, lab, bunker, strongpoint: strong,
    pens, route: routeArr, vps, stations, minStations, hires, console: g.console,
  };
  // money
  const c = R.COST;
  const penCost = (p) => R.SPECIES[p.sp].cost + p.tiles.length * c.penTile + p.edges * R.FENCES[p.fence].costPerEdge;
  const routeCost = routeArr.reduce((a, t) => a + (T[t] === 'r' ? c.routeTileRock : c.routeTile), 0);
  const spend = c.visitorCenter + c.lab + pens.reduce((a, p) => a + penCost(p) + p.tunnelLen * c.tunnelTile, 0)
    + routeCost + vps.length * c.viewingPoint + stations.length * c.station + c.bunker + c.strongpoint + hires * c.detailHire;
  const seedThrill = exhibitThrill(park, pens[0]);
  const seriesA = Math.round(R.ECON.seriesABase + R.ECON.seriesAPerSeedThrill * seedThrill);
  const budget = R.ECON.seedFund + seriesA + (opts.extraBudget || 0);
  park.money = { spend: +spend.toFixed(1), seedThrill: +seedThrill.toFixed(1), seriesA, budget, cash: +(budget - spend).toFixed(1) };
  if (spend > budget) return null;
  if (pens.filter((p) => p.post).length > R.ECON.baseDetail + hires) return null;
  park.shape = classifyShape(park);
  return park;
}

function classifyShape(park) {
  const tiles = [park.vc, ...park.route, ...park.pens.flatMap((p) => p.tiles)];
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (const t of tiles) { const [x, y] = xy(t); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const reach = park.pens.reduce((a, p) => a + Math.hypot(...centerOf(p.tiles).map((c, j) => c - xy(park.vc)[j])), 0) / park.pens.length;
  // principal axes of the pen centres and the visitor centre
  const pts = [xy(park.vc), ...park.pens.map((p) => centerOf(p.tiles))];
  const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  let sxx = 0, syy = 0, sxy = 0; for (const [x, y] of pts) { sxx += (x - mx) ** 2; syy += (y - my) ** 2; sxy += (x - mx) * (y - my); }
  const tr = sxx + syy, det = sxx * syy - sxy * sxy, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det));
  const ratio = Math.sqrt((tr / 2 + disc) / Math.max(1e-6, tr / 2 - disc));
  park.shapeStats = { w, h, reach: +reach.toFixed(1), axisRatio: +ratio.toFixed(2) };
  if (reach < 5.5) return 'compact';
  if (ratio >= 1.9) return 'linear';
  return 'sprawling';
}

const SP_CHAR = { compy: 'c', raptor: 'v', trike: 't', diplo: 'd', rex: 'R' };
function renderPark(park) {
  const T = park.island.terrain; const rows = [];
  const vpSet = new Set(park.vps.map((v) => v.tile));
  for (let y = 0; y < H; y++) {
    let row = '';
    for (let x = 0; x < W; x++) {
      const t = idx(x, y); const o = park.occ[t];
      let ch = { W: '~', o: '.', f: '"', r: '^' }[T[t]];
      if (typeof o === 'string' && o[0] === 'P') ch = String(+o.slice(1) + 1);
      else if (o === 'R') ch = vpSet.has(t) ? '*' : '#';
      else if (o === 'V') ch = 'V'; else if (o === 'L') ch = 'L'; else if (o === 'S') ch = 'S';
      else if (o === 'K') ch = 'B'; else if (o === 'X') ch = 'H';
      row += ch;
    }
    rows.push(row);
  }
  return rows.join('\n');
}

module.exports = { buildPark, renderPark, dijkstra, centerOf, distToTiles, SP_CHAR, homeCode };
