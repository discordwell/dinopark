'use strict';
// The builders: random, greedy (valuation only), twist-aware (survival given an IPO), careful (extra).
const R = require('./rules');
const { rngFor, pick, randInt } = require('./world');
const { buildPark } = require('./park');
const { runOps } = require('./economy');
const { generateBreachLevel, playBreach, riskOf } = require('./breach');

const LAYOUTS = ['line', 'ring', 'cluster', 'sprawl'];
const BUNKERS = ['forward', 'middle', 'bolt'];
const CONSOLES = ['stun', 'lethal', 'smart'];

function randomExhibit(rng, seed) {
  return {
    sp: seed ? pick(rng, R.SEED_SPECIES) : pick(rng, R.SPECIES_KEYS), fence: randInt(rng, 0, 2),
    gap1: randInt(rng, 0, 2), gap2: rng() < 0.6 ? randInt(rng, 0, 2) : -1, big: rng() < 0.3, tunnel: rng() < 0.3,
    inspect: rng() < 0.3, post: rng() < 0.2, platform: rng() < 0.3,
  };
}
function randomGenome(rng) {
  const n = randInt(rng, 2, R.ECON.maxPens);
  return {
    exhibits: Array.from({ length: n }, (_, i) => randomExhibit(rng, i === 0)),
    layout: pick(rng, LAYOUTS), angle: randInt(rng, 0, 7), lab: pick(rng, ['vc', 'center']),
    extraStations: randInt(rng, 0, 2), bunker: pick(rng, BUNKERS), strong: pick(rng, ['near', 'far']),
    console: pick(rng, CONSOLES), hires: randInt(rng, 0, R.ECON.maxHires),
  };
}
const cloneG = (g) => JSON.parse(JSON.stringify(g));
function mutate(g0, rng, constrain) {
  const g = cloneG(g0);
  const r = rng();
  if (r < 0.55) {
    const i = randInt(rng, 0, g.exhibits.length - 1); const e = g.exhibits[i];
    const f = pick(rng, ['sp', 'fence', 'gap1', 'gap2', 'big', 'tunnel', 'inspect', 'post', 'platform']);
    if (f === 'sp') e.sp = i === 0 ? pick(rng, R.SEED_SPECIES) : pick(rng, R.SPECIES_KEYS);
    else if (f === 'fence') e.fence = randInt(rng, 0, 2);
    else if (f === 'gap1') e.gap1 = randInt(rng, 0, 2);
    else if (f === 'gap2') e.gap2 = randInt(rng, -1, 2);
    else e[f] = !e[f];
  } else if (r < 0.65 && g.exhibits.length < R.ECON.maxPens) g.exhibits.push(randomExhibit(rng, false));
  else if (r < 0.72 && g.exhibits.length > 2) g.exhibits.splice(randInt(rng, 1, g.exhibits.length - 1), 1);
  else {
    const f = pick(rng, ['layout', 'angle', 'lab', 'extraStations', 'bunker', 'strong', 'console', ...(R.ECON.maxHires ? ['hires'] : [])]);
    if (f === 'layout') g.layout = pick(rng, LAYOUTS);
    else if (f === 'angle') g.angle = randInt(rng, 0, 7);
    else if (f === 'lab') g.lab = g.lab === 'vc' ? 'center' : 'vc';
    else if (f === 'extraStations') g.extraStations = randInt(rng, 0, 3);
    else if (f === 'bunker') g.bunker = pick(rng, BUNKERS);
    else if (f === 'strong') g.strong = g.strong === 'near' ? 'far' : 'near';
    else if (f === 'hires') g.hires = randInt(rng, 0, R.ECON.maxHires);
    else g.console = pick(rng, CONSOLES);
  }
  if (constrain) constrain(g);
  return g;
}

// expected valuation and IPO chance over common random numbers
function evalOps(park, seed, k = 6) {
  let sum = 0, ipo = 0;
  for (let j = 0; j < k; j++) { const o = runOps(park, rngFor('ops-eval', seed, j)); sum += o.V; if (o.V >= R.ECON.ipoGate) ipo++; }
  return { meanV: sum / k, pIPO: ipo / k };
}
function evalBreach(park, seed, levels = 6, plays = 4, tag = 'eval', opts = {}) {
  const risk = riskOf(park); let ok = 0, n = 0, mins = 0, fin = 0, cont = 0;
  for (let l = 0; l < levels; l++) {
    const level = generateBreachLevel(park, risk, `${tag}-${seed}-${l}`);
    for (let p = 0; p < plays; p++) {
      const o = playBreach(level, rngFor('play', tag, seed, l, p), opts);
      n++; if (o.clean) ok++; if (o.reached) fin++; if (o.contained) cont++; mins += o.minutes;
    }
  }
  return { pSurvive: ok / n, pFinish: fin / n, pContain: opts.containOffered ? cont / Math.max(1, fin) : null, minutes: mins / n };
}

function headliner(park) { return park.pens.reduce((a, p) => (R.SPECIES[p.sp].d > R.SPECIES[a].d ? p.sp : a), park.pens[0].sp); }
// fences of every exhibit except the headliner's own pen (the headliner is loose in the breach anyway)
function fenceProfile(park) {
  const top = headliner(park);
  const others = park.pens.filter((p, i) => i !== park.pens.findIndex((q) => q.sp === top));
  if (!others.length) return 'none';
  const walls = others.filter((p) => p.fence === 2).length / others.length;
  return walls >= 0.6 ? 'walled' : walls === 0 ? 'open' : 'mixed';
}
function signature(park) { return `${headliner(park)}/${fenceProfile(park)}/${park.shape}`; }

function search(island, seed, startGenomes, score, budget, rng, constrain, opts = {}) {
  const archive = [];
  const evaluate = (g) => {
    const park = buildPark(island, g, opts.build || {}); if (!park) return null;
    const s = score(park); archive.push({ sig: signature(park), ...s.info }); return { g, park, s: s.value, info: s.info };
  };
  let pool = [];
  for (const g of startGenomes) { const c = evaluate(constrain ? (constrain(g), g) : g); if (c) pool.push(c); }
  let tries = 0;
  while (pool.length < 4 && tries++ < 200) { const g = randomGenome(rng); if (constrain) constrain(g); const c = evaluate(g); if (c) pool.push(c); }
  pool.sort((a, b) => b.s - a.s);
  let best = pool[0]; if (!best) return { best: null, archive };
  let evals = archive.length;
  const climbs = [pool[0], pool[1] || pool[0], pool[2] || pool[0]];
  for (let c = 0; c < climbs.length; c++) {
    let cur = climbs[c]; const steps = Math.floor((budget - evals) / (climbs.length - c));
    for (let k = 0; k < steps; k++) {
      const g = mutate(cur.g, rng, constrain); const cand = evaluate(g); evals++;
      if (cand && cand.s >= cur.s) cur = cand;
    }
    if (cur.s > best.s) best = cur;
  }
  return { best, archive };
}

function randomBuilder(island, seed) {
  const rng = rngFor('random-builder', seed);
  for (let k = 0; k < 400; k++) {
    const g = randomGenome(rng);
    const park = buildPark(island, g, { stationMode: 'random', rng: rngFor('random-stations', seed, k) });
    if (park) return { park, archive: [] };
  }
  return { park: null, archive: [] };
}

// greedy: expected valuation, nothing else
const greedyScore = (seed) => (park) => { const e = evalOps(park, seed); return { value: e.meanV, info: { meanV: e.meanV, pIPO: e.pIPO } }; };
// twist-aware: the chance of going public times the chance of a clean breach (plus a tie-break on valuation)
const awareScore = (seed) => (park) => {
  const e = evalOps(park, seed); const b = evalBreach(park, seed);
  const value = e.pIPO * b.pSurvive + 0.01 * Math.min(e.meanV / R.ECON.ipoGate, 1.5);
  return { value, info: { meanV: e.meanV, pIPO: e.pIPO, pSurvive: b.pSurvive } };
};

function greedyBuilder(island, seed, opts = {}) {
  const rng = rngFor('greedy', seed, opts.tag || '');
  const starts = Array.from({ length: 24 }, () => randomGenome(rng));
  if (opts.constrain) starts.forEach((g) => opts.constrain(g));
  const { best, archive } = search(island, seed, starts, greedyScore(seed), opts.budget || 180, rng, opts.constrain);
  return { park: best && best.park, archive };
}

// Ideas a player who knows the twist would try first, each applied to the greedy park.
function twistIdeas(g0) {
  const v = (f) => { const g = cloneG(g0); f(g); return g; };
  const rexAt = (g) => g.exhibits.findIndex((e) => e.sp === 'rex');
  return [
    v((g) => { g.exhibits.forEach((e) => { e.fence = 2; }); g.extraStations = 3; g.bunker = 'bolt'; }), // fortress
    v((g) => { g.exhibits.forEach((e) => { if (e.sp === 'rex') e.sp = 'raptor'; }); }), // no T. rex
    v((g) => { if (g.exhibits.length < R.ECON.maxPens) g.exhibits.push({ sp: 'rex', fence: 2, gap1: 0, gap2: 1, big: true, tunnel: false, inspect: false, post: false, platform: true }); }), // second T. rex behind a wall
    v((g) => { g.exhibits.forEach((e, i) => { if (i !== rexAt(g) && e.sp !== 'rex') e.fence = 2; }); }), // wall everything but the headliner
    v((g) => { g.exhibits.forEach((e) => { e.inspect = false; e.post = false; e.platform = false; }); }), // no personal risk
    v((g) => { g.exhibits = g.exhibits.slice(0, 3); if (!g.exhibits.some((e) => e.sp === 'rex')) g.exhibits.push({ sp: 'rex', fence: 1, gap1: 1, gap2: 0, big: false, tunnel: true, inspect: false, post: false, platform: true }); g.layout = 'cluster'; }), // small and tight
    v((g) => { g.layout = 'line'; g.bunker = 'bolt'; g.strong = 'near'; }), // corridor with a bolt hole
    v((g) => { g.hires = R.ECON.maxHires; g.bunker = 'bolt'; }), // every life money can buy
  ];
}

function awareBuilder(island, seed, greedyGenome, opts = {}) {
  const rng = rngFor('aware', seed);
  const starts = Array.from({ length: 24 }, () => randomGenome(rng));
  if (greedyGenome) starts.push(cloneG(greedyGenome), ...twistIdeas(greedyGenome));
  const { best, archive } = search(island, seed, starts, awareScore(seed), opts.budget || 200, rng);
  return { park: best && best.park, archive };
}

// The bridge round: a park that misses the gate gets more money and one rebuild, starting from itself.
function bridgeBuilder(kind, island, seed, park) {
  const rng = rngFor('bridge', kind, seed);
  const build = { extraBudget: R.ECON.bridgeCash };
  if (kind === 'random') {
    for (let k = 0; k < 40; k++) {
      const p = buildPark(island, mutate(park.genome, rng), { ...build, stationMode: 'random', rng: rngFor('bridge-stations', seed, k) });
      if (p) return p;
    }
    return null;
  }
  const score = kind === 'aware' ? awareScore(seed) : greedyScore(seed);
  // the careful player reads the investor memo: it now stands on the platform at openings
  const constrain = kind === 'careful' ? (g) => carefulConstrain(g, true) : undefined;
  const { best } = search(island, seed, [cloneG(park.genome)], score, 70, rng, constrain, { build });
  return best && best.park;
}

// careful first-timer: knows nothing of the breach, keeps every fence at or above its animal's danger,
// buys one spare station, stuns, inspects every pen, takes no other risks. Follows the fear meter like anyone.
function carefulConstrain(g, readMemo = false) {
  for (const e of g.exhibits) {
    while (R.FENCES[e.fence].strength < R.SPECIES[e.sp].d && e.fence < 2) e.fence++;
    e.inspect = true; e.post = false; if (!readMemo) e.platform = false;
  }
  if (readMemo && g.console === 'stun') g.console = 'smart'; // the memo also says a shot compy costs less than a mauled guest
  g.extraStations = Math.max(1, g.extraStations); if (!readMemo) g.console = 'stun';
}
function carefulBuilder(island, seed, opts = {}) {
  const constrain = opts.readMemo ? (g) => carefulConstrain(g, true) : carefulConstrain;
  return greedyBuilder(island, seed, { constrain, budget: 120, tag: opts.tag });
}
// Restart Series A from its save: the same player builds again, knowing what the investors' memo said.
function restartBuilder(kind, island, seed, greedyGenome) {
  if (kind === 'random') return randomBuilder(island, `${seed}-restart`).park;
  if (kind === 'greedy') return greedyBuilder(island, seed, { tag: 'restart' }).park;
  if (kind === 'aware') return awareBuilder(island, `${seed}-restart`, greedyGenome).park;
  return carefulBuilder(island, seed, { readMemo: true, tag: 'restart' }).park;
}

module.exports = { randomGenome, mutate, evalOps, evalBreach, randomBuilder, greedyBuilder, awareBuilder, carefulBuilder, bridgeBuilder, restartBuilder, carefulConstrain, signature, headliner, fenceProfile, LAYOUTS };
