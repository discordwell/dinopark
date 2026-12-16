'use strict';
// Three scripted builders (random, greedy, twist-aware) and the careful example player.
const { makeRng, hash } = require('./rng');
const { build, expectedOps, cellToBox } = require('./park');
const { generateBreachLevel, playBreach } = require('./breach');

const STYLES = ['chain', 'loop', 'tree'];
const OPS = ['stun', 'lethalCarn', 'lethalAll', 'cheapest'];
const MIN_EXHIBITS = 3, MAX_EXHIBITS = 8;

function clone(g) { return JSON.parse(JSON.stringify(g)); }

function randomPen(R, map, rng, sp, others, vc) {
  const s = R.SPECIES[sp].size;
  for (let k = 0; k < 60; k++) {
    const x = 1 + rng.int(R.W - s - 2), y = 1 + rng.int(R.H - s - 2);
    let ok = true;
    for (let yy = y; yy < y + s && ok; yy++) for (let xx = x; xx < x + s && ok; xx++) if (map.water[yy * R.W + xx]) ok = false;
    if (!ok) continue;
    const box = { x, y, s };
    if (others.some((o) => { const os = R.SPECIES[o.sp].size + (o.roomy ? 2 : 0); const gx = Math.max(0, Math.max(x, o.x) - Math.min(x + s - 1, o.x + os - 1) - 1); const gy = Math.max(0, Math.max(y, o.y) - Math.min(y + s - 1, o.y + os - 1) - 1); return Math.max(gx, gy) < 2; })) continue;
    if (cellToBox(R, vc, box) < 2) continue;
    return { x, y };
  }
  return null;
}

function randomExhibit(R, map, rng, others, vc, opt = {}) {
  const sp = opt.sp || rng.pick(Object.keys(R.SPECIES));
  const pos = randomPen(R, map, rng, sp, others, vc);
  if (!pos) return null;
  return {
    sp, fence: rng.pick(Object.keys(R.FENCES)), view: rng.pick(Object.keys(R.VIEWS)), side: rng.int(4), x: pos.x, y: pos.y,
    roomy: false, tunnel: rng.chance(opt.pTunnel ?? 0.2), inspect: rng.chance(opt.pInspect ?? 0.3),
  };
}

function randomGenome(R, map, rng, opt = {}) {
  const vcEdge = rng.int(map.edges.length), vc = map.edges[vcEdge];
  const n = MIN_EXHIBITS + rng.int(MAX_EXHIBITS - MIN_EXHIBITS + 1);
  const exhibits = [];
  for (let i = 0; i < n; i++) { const e = randomExhibit(R, map, rng, exhibits, vc, opt); if (e) exhibits.push(e); }
  return {
    vcEdge, exhibits, style: rng.pick(STYLES), order: rng.shuffle(exhibits.map((_, i) => i)),
    labF: rng.next(), bunkerF: rng.next(), strongF: rng.next(), extraStations: rng.int(3), stationNear: rng.pick(['spread', 'gates']), ops: rng.pick(OPS), footage: rng.chance(opt.pFront ?? 0.5),
  };
}

// Random within the rules: draw genomes until one builds; drop exhibits while over budget.
function randomBuilder(R, map, seed) {
  const rng = makeRng(hash('random', seed));
  for (let attempt = 0; attempt < 300; attempt++) {
    const g = randomGenome(R, map, rng);
    for (;;) {
      if (g.exhibits.length < MIN_EXHIBITS) break;
      const res = build(R, map, g);
      if (res.park) return res.park;
      if (res.error !== 'over budget') break;
      const k = rng.int(g.exhibits.length);
      g.exhibits.splice(k, 1); g.order = g.order.filter((i) => i !== k).map((i) => (i > k ? i - 1 : i));
    }
  }
  return null;
}

// Moves that change many parts at once, so a search can cross plateaus a single change cannot.
const COMPOUND = ['noRisk', 'noFront', 'noInspect', 'allInspect', 'carnWall', 'carnElectric', 'allWire', 'tunnelsOn', 'tunnelsOff'];
function compound(R, g, k, opt = {}) {
  const E = g.exhibits, carn = (e) => R.SPECIES[e.sp].carnivore;
  switch (COMPOUND[k]) {
    case 'noRisk': E.forEach((e) => { e.inspect = false; }); g.footage = false; break;
    case 'noFront': g.footage = false; break;
    case 'noInspect': E.forEach((e) => { e.inspect = false; }); break;
    case 'allInspect': if (!opt.noRisk) E.forEach((e) => { e.inspect = true; }); break;
    case 'carnWall': E.forEach((e) => { if (carn(e)) e.fence = 'wall'; }); break;
    case 'carnElectric': E.forEach((e) => { if (carn(e)) e.fence = 'electric'; }); break;
    case 'allWire': E.forEach((e) => { e.fence = 'wire'; }); break;
    case 'tunnelsOn': E.forEach((e) => { e.tunnel = true; }); break;
    case 'tunnelsOff': E.forEach((e) => { e.tunnel = false; }); break;
  }
}

function mutate(R, map, g0, rng, opt = {}) {
  const g = clone(g0), E = g.exhibits, vc = map.edges[g.vcEdge % map.edges.length];
  const pickE = () => E[rng.int(E.length)];
  const m = rng.int(20);
  switch (m) {
    case 18: case 19: { compound(R, g, rng.int(COMPOUND.length), opt); break; }
    case 0: { const e = pickE(); e.sp = rng.pick(Object.keys(R.SPECIES)); break; }
    case 1: case 2: { const e = pickE(); e.fence = rng.pick(Object.keys(R.FENCES)); break; }
    case 3: { const e = pickE(); e.view = rng.pick(Object.keys(R.VIEWS)); break; }
    case 4: { const e = pickE(); e.side = rng.int(4); break; }
    case 5: case 6: { const e = pickE(); e.x += rng.int(7) - 3; e.y += rng.int(7) - 3; break; }
    case 7: { if (E.length < MAX_EXHIBITS) { const e = randomExhibit(R, map, rng, E, vc, { pTunnel: 0, pInspect: 0, pFront: 0 }); if (e) { E.push(e); g.order.splice(rng.int(g.order.length + 1), 0, E.length - 1); } } break; }
    case 8: { if (E.length > MIN_EXHIBITS) { const k = rng.int(E.length); E.splice(k, 1); g.order = g.order.filter((i) => i !== k).map((i) => (i > k ? i - 1 : i)); } break; }
    case 9: { const e = pickE(); e.roomy = !e.roomy; break; }
    case 10: { const e = pickE(); e.tunnel = !e.tunnel; break; }
    case 11: { if (opt.noRisk) break; const e = pickE(); e.inspect = !e.inspect; break; }
    case 12: { if (opt.noFront) break; g.footage = !g.footage; break; }
    case 13: g.style = rng.pick(STYLES); break;
    case 14: { if (g.order.length > 1) { const a = rng.int(g.order.length), b = rng.int(g.order.length); [g.order[a], g.order[b]] = [g.order[b], g.order[a]]; } break; }
    case 15: { const k = rng.pick(['labF', 'bunkerF', 'strongF']); g[k] = rng.chance(0.5) ? rng.next() : Math.min(0.999, Math.max(0, g[k] + (rng.next() - 0.5) * 0.2)); break; }
    case 16: { if (rng.chance(0.7)) g.extraStations = Math.max(0, Math.min(4, g.extraStations + (rng.chance(0.5) ? 1 : -1))); else g.stationNear = g.stationNear === 'gates' ? 'spread' : 'gates'; break; }
    case 17: { if (rng.chance(0.6)) g.ops = rng.pick(OPS); else g.vcEdge = rng.int(map.edges.length); break; }
  }
  return g;
}

// Every genome one step away, for the final polish.
function neighbours(R, g, opt) {
  const out = [], E = g.exhibits;
  const push = (f) => { const h = clone(g); f(h); out.push(h); };
  for (let i = 0; i < E.length; i++) {
    for (const f of Object.keys(R.FENCES)) if (f !== E[i].fence) push((h) => { h.exhibits[i].fence = f; });
    for (const v of Object.keys(R.VIEWS)) if (v !== E[i].view) push((h) => { h.exhibits[i].view = v; });
    for (const sp of Object.keys(R.SPECIES)) if (sp !== E[i].sp) push((h) => { h.exhibits[i].sp = sp; });
    for (let sd = 0; sd < 4; sd++) if (sd !== E[i].side) push((h) => { h.exhibits[i].side = sd; });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) push((h) => { h.exhibits[i].x += dx; h.exhibits[i].y += dy; });
    push((h) => { h.exhibits[i].roomy = !h.exhibits[i].roomy; });
    push((h) => { h.exhibits[i].tunnel = !h.exhibits[i].tunnel; });
    if (!opt.noRisk) push((h) => { h.exhibits[i].inspect = !h.exhibits[i].inspect; });
    if (E.length > MIN_EXHIBITS) push((h) => { h.exhibits.splice(i, 1); h.order = h.order.filter((k) => k !== i).map((k) => (k > i ? k - 1 : k)); });
  }
  for (let k = 0; k < COMPOUND.length; k++) push((h) => compound(R, h, k, opt));
  if (!opt.noFront) push((h) => { h.footage = !h.footage; });
  for (const st of STYLES) if (st !== g.style) push((h) => { h.style = st; });
  for (const o of OPS) if (o !== g.ops) push((h) => { h.ops = o; });
  for (const d of [-1, 1]) push((h) => { h.extraStations = Math.max(0, Math.min(4, h.extraStations + d)); });
  push((h) => { h.stationNear = h.stationNear === 'gates' ? 'spread' : 'gates'; });
  for (const k of ['labF', 'bunkerF', 'strongF']) for (const d of [-0.15, -0.05, 0.05, 0.15]) push((h) => { h[k] = Math.min(0.999, Math.max(0, h[k] + d)); });
  for (let a = 0; a + 1 < g.order.length; a++) push((h) => { [h.order[a], h.order[a + 1]] = [h.order[a + 1], h.order[a]]; });
  return out;
}

// Simulated annealing with restarts, then a first-improvement polish. score(park) -> number, higher is better.
function climb(R, map, seed, label, score, opt, starts = []) {
  const rng = makeRng(hash(label, seed));
  let best = null, bestS = -Infinity;
  for (let r = 0; r < opt.restarts; r++) {
    let cur = null, curS = -Infinity;
    if (starts[r]) { const res = build(R, map, starts[r]); if (res.park) { cur = res.park; curS = score(cur); } }
    for (let k = 0; k < 200 && !cur; k++) {
      const g = randomGenome(R, map, rng, { pTunnel: 0, pInspect: 0, pFront: 0 });
      g.extraStations = 0;
      const res = build(R, map, g);
      if (res.park && g.exhibits.length >= MIN_EXHIBITS) { cur = res.park; curS = score(cur); }
    }
    if (!cur) continue;
    if (curS > bestS) { best = cur; bestS = curS; }
    for (let it = 0; it < opt.iters; it++) {
      const g = mutate(R, map, cur.genome, rng, opt);
      if (g.exhibits.length < MIN_EXHIBITS) continue;
      const res = build(R, map, g);
      if (!res.park) continue;
      const s = score(res.park);
      const temp = opt.temp ? opt.temp * (1 - it / opt.iters) : 0;
      if (s > curS || (s === curS && rng.chance(0.3)) || (temp > 0 && rng.chance(Math.exp((s - curS) / temp)))) { cur = res.park; curS = s; }
      if (curS > bestS) { best = cur; bestS = curS; }
    }
  }
  for (let pass = 0; best && pass < (opt.polish ?? 4); pass++) {
    let improved = false;
    for (const g of rng.shuffle(neighbours(R, best.genome, opt))) {
      if (g.exhibits.length < MIN_EXHIBITS) continue;
      const res = build(R, map, g);
      if (!res.park) continue;
      const s = score(res.park);
      if (s > bestS + 1e-9) { best = res.park; bestS = s; improved = true; }
    }
    if (!improved) break;
  }
  return best;
}

// Greedy: maximise expected valuation. Knows nothing of the breach.
function greedyBuilder(R, map, seed, opt = { restarts: 3, iters: 1500, temp: 25 }) {
  return climb(R, map, seed, 'greedy', (p) => expectedOps(p).searchValue, opt);
}

// Careful first-timer: the best park it can build while keeping guests comfortable and itself out of pens.
function carefulBuilder(R, map, seed, opt = { restarts: 3, iters: 1500, temp: 25 }) {
  const score = (p) => {
    let v = expectedOps(p).searchValue;
    // Follows the game's advice: keeps guests inside the comfort band, with a margin.
    const want = R.comfortLow + 5;
    if (p.ratings.safety < want) v -= 10 * (want - p.ratings.safety);
    for (const e of p.pens) if (R.SPECIES[e.sp].carnivore && e.fence === 'wire') v -= 40;
    if (p.genome.ops !== 'stun') v -= 30;
    return v;
  };
  return climb(R, map, seed, 'careful', score, { ...opt, noRisk: true, noFront: true });
}

// Survival estimate a player who knows the breach can form: hidden flaws and ops outcomes are sampled.
function survivalEstimate(park, nStates = 4, nPlays = 12, salt = 'est') {
  const R = park.R, exp = expectedOps(park);
  let clean = 0, lives = 0, total = 0;
  const saved = park.pens.map((p) => [p.flaw, p.flawFixed]);
  for (let k = 0; k < nStates; k++) {
    const rng = makeRng(hash(salt, k));
    for (const p of park.pens) { p.flaw = p.inspect ? saved[p.i][0] : rng.chance(R.flawChance); p.flawFixed = p.flaw && !!p.inspect; }
    park.learned = new Set(park.pens.filter((p) => rng.chance(exp.pWise[p.i])).map((p) => p.i));
    const level = generateBreachLevel(park, park.risk, hash(salt, 'lvl', k));
    for (let j = 0; j < nPlays; j++) {
      const out = playBreach(level, hash(salt, k, j));
      clean += out.clean ? 1 : 0; lives += out.livesAtEnd; total++;
    }
  }
  park.pens.forEach((p, i) => { p.flaw = saved[i][0]; p.flawFixed = saved[i][1]; });
  park.learned = undefined;
  return { clean: clean / total, lives: lives / total };
}

// Twist-aware: reach the IPO gate with margin, then maximise the breach survival estimate.
function twistBuilder(R, map, seed, opt = { restarts: 3, iters: 1000, temp: 0.03, margin: 1.1 }) {
  const gate = R.ipoGate * opt.margin;
  // A player who knows the twist also knows how to build a valuable park: one restart begins from one.
  const head = greedyBuilder(R, map, seed, { restarts: 1, iters: 1500, temp: 25, polish: 2 });
  const score = (p) => {
    const e = expectedOps(p), v = e.value;
    if (v < gate) return -2 + e.searchValue / gate;
    const s = survivalEstimate(p, 3, 10, `tw${seed}`);
    return s.clean + 0.02 * s.lives + 0.001 * (v / gate);
  };
  return climb(R, map, seed, 'twist', score, opt, head ? [head.genome] : []);
}

// Robustness check: the same twist-aware search with three times the budget and a longer polish.
function twist3Builder(R, map, seed) {
  return twistBuilder(R, map, seed, { restarts: 3, iters: 3000, temp: 0.03, margin: 1.1, polish: 8 });
}

// Convergence check: the same twist-aware search with nine times the budget.
function twist9Builder(R, map, seed) {
  return twistBuilder(R, map, seed, { restarts: 3, iters: 9000, temp: 0.03, margin: 1.1, polish: 8 });
}

module.exports = { randomBuilder, greedyBuilder, carefulBuilder, twistBuilder, twist3Builder, twist9Builder, survivalEstimate, randomGenome, mutate, climb };
