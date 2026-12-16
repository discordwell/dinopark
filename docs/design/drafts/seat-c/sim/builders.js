'use strict';
const { rngFor, pick, randInt, shuffle } = require('./rng');
const { materialize, rate, operate, risk } = require('./park');
const { generateBreachLevel, playBreach } = require('./breach');

const clone = (g) => JSON.parse(JSON.stringify(g));
const VIEWS = ['O', 'R', 'D'];

function randomPen(world, R, rnd, sp) {
  const s = R.species[sp];
  return { sp, x: randInt(rnd, 0, world.w - s.pw), y: randInt(rnd, 0, world.h - 1 - s.ph), fence: randInt(rnd, 1, 3), view: pick(rnd, VIEWS), inspect: rnd() < 0.25 };
}

function randomGenome(world, R, rnd) {
  const seedable = world.offer.filter((s) => R.seedEligible.includes(s));
  for (let attempt = 0; attempt < 3000; attempt++) {
    const n = randInt(rnd, 3, 6);
    const pens = [randomPen(world, R, rnd, pick(rnd, seedable))];
    for (let i = 1; i < n; i++) pens.push(randomPen(world, R, rnd, pick(rnd, world.offer)));
    const g = {
      pens, order: shuffle(rnd, [...Array(n).keys()]),
      stations: rnd() < 0.3 ? [rnd()] : [],
      tunnels: rnd() < 0.3 ? [[randInt(rnd, 0, n - 1), randInt(rnd, 0, n - 1)]] : [],
      bunker: { x: randInt(rnd, 0, world.w - 1), y: randInt(rnd, 0, world.h - 1) },
      strong: { x: randInt(rnd, 0, world.w - 1), y: randInt(rnd, 0, world.h - 1) },
      hires: randInt(rnd, R.detail.min, R.detail.max), vip: rnd() < 0.2,
    };
    if (materialize(g, world, R)) return g;
  }
  return null;
}

function mutate(g0, world, R, rnd) {
  const g = clone(g0);
  const n = g.pens.length;
  const steps = rnd() < 0.3 ? 2 : 1;
  for (let s = 0; s < steps; s++) {
    const r = rnd();
    const i = randInt(rnd, 0, g.pens.length - 1);
    const p = g.pens[i];
    if (r < 0.20) { p.x += randInt(rnd, -3, 3); p.y += randInt(rnd, -3, 3); }
    else if (r < 0.28) { const opts = i === 0 ? world.offer.filter((x) => R.seedEligible.includes(x)) : world.offer; p.sp = pick(rnd, opts); }
    else if (r < 0.38) p.fence = Math.max(1, Math.min(3, p.fence + (rnd() < 0.5 ? -1 : 1)));
    else if (r < 0.48) p.view = pick(rnd, VIEWS.filter((v) => v !== p.view));
    else if (r < 0.54) p.inspect = !p.inspect;
    else if (r < 0.64) {
      const a = randInt(rnd, 0, g.order.length - 1), b = randInt(rnd, 0, g.order.length - 1);
      if (rnd() < 0.5) [g.order[a], g.order[b]] = [g.order[b], g.order[a]];
      else { const lo = Math.min(a, b), hi = Math.max(a, b); g.order = [...g.order.slice(0, lo), ...g.order.slice(lo, hi + 1).reverse(), ...g.order.slice(hi + 1)]; }
    } else if (r < 0.69) {
      if (g.pens.length < 7) { g.pens.push(randomPen(world, R, rnd, pick(rnd, world.offer))); g.order.splice(randInt(rnd, 0, g.order.length), 0, g.pens.length - 1); }
    } else if (r < 0.74) {
      if (g.pens.length > 2) {
        const k = randInt(rnd, 1, g.pens.length - 1);
        g.pens.splice(k, 1);
        g.order = g.order.filter((x) => x !== k).map((x) => (x > k ? x - 1 : x));
        g.tunnels = g.tunnels.filter(([a, b]) => a !== k && b !== k).map(([a, b]) => [a > k ? a - 1 : a, b > k ? b - 1 : b]);
      }
    } else if (r < 0.80) {
      const q = rnd();
      if (q < 0.4 || !g.stations.length) g.stations.push(rnd());
      else if (q < 0.7) g.stations.splice(randInt(rnd, 0, g.stations.length - 1), 1);
      else { const k = randInt(rnd, 0, g.stations.length - 1); g.stations[k] = Math.min(0.999, Math.max(0, g.stations[k] + (rnd() - 0.5) * 0.2)); }
    } else if (r < 0.85) {
      if (rnd() < 0.5 || !g.tunnels.length) g.tunnels.push([randInt(rnd, 0, g.pens.length - 1), randInt(rnd, 0, g.pens.length - 1)]);
      else g.tunnels.splice(randInt(rnd, 0, g.tunnels.length - 1), 1);
    } else if (r < 0.91) {
      const key = rnd() < 0.55 ? 'bunker' : 'strong';
      if (rnd() < 0.3) g[key] = { x: randInt(rnd, 0, world.w - 1), y: randInt(rnd, 0, world.h - 1) };
      else { g[key].x += randInt(rnd, -4, 4); g[key].y += randInt(rnd, -4, 4); }
    } else if (r < 0.97) g.hires = Math.max(R.detail.min, Math.min(R.detail.max, g.hires + (rnd() < 0.5 ? -1 : 1)));
    else g.vip = !g.vip;
  }
  void n;
  return g;
}

// Evaluate a build on a fixed list of trial seeds. withBreach plays the breach after every IPO;
// forceBreach plays it after every trial, IPO or not (used to compare parks that rarely go public).
function evaluate(g, world, R, trialSeeds, withBreach, forceBreach) {
  const park = materialize(g, world, R);
  if (!park) return null;
  const rating = rate(park, R);
  let reloads = 0, within3 = 0, allMin = 0, fin = 0;
  let vSum = 0, ipo = 0, surv = 0, contEl = 0, cont = 0, founder = 0, minutes = 0, coverage = 0, startD = 0, saves = 0, fights = 0, cull = 0, tiles = 0;
  for (const ts of trialSeeds) {
    const tr = rngFor('trial', world.seed, ts);
    const ops = operate(park, rating, R, tr);
    vSum += ops.valuation;
    if (ops.valuation < R.econ.ipoGate && !forceBreach) continue;
    ipo++;
    if (!withBreach) continue;
    const eligible = ops.valuation >= R.econ.containLine;
    const level = generateBreachLevel(park, rating, ops, rngFor('levelseed', world.seed, ts)(), R);
    const out = playBreach(level, R, rngFor('walk', world.seed, ts), eligible);
    startD += level.startDetail; cull += level.cull;
    if (eligible) contEl++;
    if (out.survived) { surv++; minutes += out.minutes; coverage += out.coverage; saves += out.saves; fights += out.fights; tiles += out.tiles; }
    reloads += out.reloads; if (out.finished && out.reloads <= 3) within3++; if (out.finished) { allMin += out.minutes; fin++; }
    if (out.contained) cont++;
    founder += out.contained ? ops.valuation : out.survived ? 0.25 * ops.valuation : 0;
  }
  const T = trialSeeds.length;
  return { park, rating, vMean: vSum / T, pIPO: ipo / T, pSurv: ipo ? surv / ipo : 0, pJoint: surv / T, pContainEl: ipo ? contEl / ipo : 0,
    pContain: ipo ? cont / ipo : 0, founder: founder / T, minutes: surv ? minutes / surv : 0, coverage: surv ? coverage / surv : 0,
    startDetail: ipo ? startD / ipo : 0, cull: ipo ? cull / ipo : 0, saves: surv ? saves / surv : 0, fights: surv ? fights / surv : 0,
    tiles: surv ? tiles / surv : 0, risk: risk(g), reloads: ipo ? reloads / ipo : 0, within3: ipo ? within3 / ipo : 0,
    allMinutes: fin ? allMin / fin : 0 };
}

function climb(start, score, world, R, rnd, iters, onEval) {
  let cur = start, curS = score(cur);
  for (let k = 0; k < iters; k++) {
    const cand = mutate(cur, world, R, rnd);
    const s = score(cand);
    if (s === null) continue;
    if (onEval) onEval(cand, s);
    if (s.value >= curS.value) { cur = cand; curS = s; }
  }
  return { g: cur, s: curS };
}

const SEARCH_TRIALS = 20;
const searchSeeds = (n) => [...Array(n).keys()].map((i) => 100000 + i);

function greedyValue(world, R) {
  const seeds = searchSeeds(8);
  return (g) => { const e = evaluate(g, world, R, seeds, false); return e && { value: e.vMean, e }; };
}

function buildRandom(world, R) {
  return randomGenome(world, R, rngFor('random-builder', world.seed));
}

function buildGreedy(world, R, opts = {}) {
  const rnd = rngFor('greedy-builder', world.seed, opts.tag || '');
  const score = opts.score || greedyValue(world, R);
  let best = null;
  for (let r = 0; r < (opts.restarts || 4); r++) {
    const start = randomGenome(world, R, rnd);
    if (!start) continue;
    const res = climb(start, score, world, R, rnd, opts.iters || 250);
    if (!best || res.s.value > best.s.value) best = res;
  }
  return best && best.g;
}

// A careful first-time player: maximises valuation but walls every animal of Danger 5+, never builds a
// Deck, keeps Fear at 8 or below, inspects nothing but the seed pen, hires three, and skips the VIP tour.
function buildCareful(world, R) {
  const base = greedyValue(world, R);
  const score = (g) => {
    for (const p of g.pens) { if (p.view === 'D') return null; if (R.species[p.sp].danger >= 5 && p.fence < 2) return null; }
    if (g.vip || g.hires !== 3 || g.pens.some((p, i) => p.inspect !== (i === 0))) return null;
    const s = base(g); if (!s) return null;
    if (s.e.rating.fear > 8) return null;
    return s;
  };
  const rnd = rngFor('careful-builder', world.seed);
  let best = null;
  for (let r = 0; r < 4; r++) {
    let start = null;
    for (let k = 0; k < 400 && !start; k++) {
      const g = randomGenome(world, R, rnd);
      if (!g) break;
      g.vip = false; g.hires = 3; g.pens.forEach((p, i) => { p.inspect = i === 0; if (p.view === 'D') p.view = 'R'; if (R.species[p.sp].danger >= 5) p.fence = Math.max(2, p.fence); });
      if (score(g)) start = g;
    }
    if (!start) continue;
    const res = climb(start, score, world, R, rnd, 250);
    if (!best || res.s.value > best.s.value) best = res;
  }
  return best && best.g;
}

// The greedy park made as safe as the rules allow: predators moated, the rest walled, no personal risk,
// and the bunker as far from the headliner as a valid spot allows.
function fortress(g0, world, R, rnd) {
  const g = clone(g0);
  for (const p of g.pens) p.fence = R.species[p.sp].danger >= 5 ? 3 : 2;
  for (const p of g.pens) p.inspect = false;
  g.vip = false;
  g.hires = R.detail.max;
  const park = materialize(g, world, R);
  if (!park) return null;
  const head = rate(park, R).headliner, hp = g.pens[head];
  let best = null, bd = -1;
  for (let k = 0; k < 300; k++) {
    const b = { x: randInt(rnd, 0, world.w - 1), y: randInt(rnd, 0, world.h - 1) };
    const d = Math.hypot(b.x - hp.x, b.y - hp.y);
    if (d <= bd) continue;
    const cand = { ...g, bunker: b };
    if (materialize(cand, world, R)) { best = cand; bd = d; }
  }
  return best || (materialize(g, world, R) ? g : null);
}

// Knows the breach is coming. Maximises P(reach the IPO and survive the breach), valuation as a tie-break.
// Starts from its own greedy park and from random parks. Records the best survival it saw at each valuation band.
function buildTwistAware(world, R, opts = {}) {
  const rnd = rngFor('twist-builder', world.seed, opts.tag || '');
  const seeds = searchSeeds(SEARCH_TRIALS);
  const objective = opts.objective || 'joint';
  const frontier = {};
  const bandOf = (v) => { const r = v / R.econ.ipoGate; return r < 1 ? null : r < 1.25 ? '1.00-1.25' : r < 1.5 ? '1.25-1.50' : r < 2 ? '1.50-2.00' : '2.00+'; };
  const score = (g) => {
    const e = evaluate(g, world, R, seeds, true);
    if (!e) return null;
    const value = objective === 'founder' ? e.founder : e.pJoint + 1e-7 * e.vMean;
    return { value, e };
  };
  const onEval = (g, s) => {
    if (s.e.pIPO < 0.75) return;
    const b = bandOf(s.e.vMean); if (!b) return;
    frontier[b] = Math.max(frontier[b] || 0, s.e.pSurv);
  };
  const starts = [];
  const gr = buildGreedy(world, R, { tag: 'twist', restarts: 2, iters: 200 });
  if (gr) { starts.push(gr); const f = fortress(gr, world, R, rnd); if (f) starts.push(f); }
  for (let k = 0; k < 3; k++) { const g = randomGenome(world, R, rnd); if (g) starts.push(g); }
  let best = null;
  for (const st of starts) {
    const res = climb(st, score, world, R, rnd, opts.iters || 400, onEval);
    if (!best || res.s.value > best.s.value) best = res;
  }
  return best && { g: best.g, frontier };
}

module.exports = { buildRandom, buildGreedy, buildTwistAware, buildCareful, evaluate, randomGenome, mutate };
