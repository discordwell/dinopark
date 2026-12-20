// Builders. Seat-a's genome, random builder and mutations, ported to the final rules
// (keeper tunnels from the lab, a console policy in the genome, six species), driven by
// seat-b's search: simulated annealing with restarts, compound moves that change many parts
// at once, and a first-improvement polish over the full one-step neighbourhood.
import { W, H, SPECIES, SPECIES_NAMES, STARTERS, FUNDING, RATING } from './rules.mjs';
import { buildPark } from './park.mjs';
import { rate, expectedIpo, runOps, POLICIES } from './ratings.mjs';
import { generateBreachLevel } from './level.mjs';
import { planRoute, playBreach, skillOf } from './breach.mjs';
import { rng, hash, int, pick, shuffle } from './rng.mjs';

export const clone = (g) => JSON.parse(JSON.stringify(g));
const MAX_EXHIBITS = 8;

function randomView(r, size) {
  const roll = r();
  const kind = roll < 0.6 ? 'platform' : roll < 0.8 ? 'deck' : 'glass';
  return { kind, side: int(r, 4), offset: int(r, size), gap: kind === 'deck' ? 0 : int(r, 3) };
}

function randomExhibit(r, starter) {
  const species = starter ? pick(r, STARTERS) : pick(r, SPECIES_NAMES);
  const size = SPECIES[species].size;
  const e = {
    species, x: int(r, W - size + 1), y: int(r, H - size - 2), tier: 1 + int(r, 3),
    views: [randomView(r, size)], inspect: r() < 0.2, errand: r() < 0.2, tunnel: r() < 0.1,
  };
  if (r() < 0.3) e.views.push(randomView(r, size));
  return e;
}

function baseGenome(r) {
  return {
    vcX: 1 + int(r, W - 3), lab: [int(r, W - 1), int(r, H - 4)], exhibits: [], order: [], stations: [],
    bunker: [int(r, W), int(r, H)], strongpoint: [int(r, W), int(r, H)], testRide: r() < 0.3, ops: 'cheapest',
  };
}

function rerollFor(reason, g, r) {
  if (/lab/.test(reason)) g.lab = [int(r, W - 1), int(r, H - 4)];
  else if (/bunker blocked/.test(reason)) g.bunker = [int(r, W), int(r, H)];
  else if (/strongpoint/.test(reason)) g.strongpoint = [int(r, W), int(r, H)];
  else if (/cut off/.test(reason)) {
    const k = int(r, 3);
    if (k === 0) g.lab = [int(r, W - 1), int(r, H - 4)];
    else if (k === 1) g.bunker = [int(r, W), int(r, H)];
    else g.strongpoint = [int(r, W), int(r, H)];
  } else if (/visitor|entrance/.test(reason)) g.vcX = 1 + int(r, W - 3);
  else g.exhibits[0] = randomExhibit(r, true);
}

// Random builder (seat-a): a legal park drawn part by part.
export function randomBuild(map, r, target = 2 + int(r, 6)) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const g = baseGenome(r);
    g.exhibits.push(randomExhibit(r, true));
    g.order = [0];
    let park = buildPark(map, g, { randomCover: true });
    for (let t = 0; t < 200 && park.invalid; t++) {
      rerollFor(park.reason, g, r);
      park = buildPark(map, g, { randomCover: true });
    }
    if (park.invalid) continue;
    let cur = g;
    for (let k = 1; k < target; k++) {
      let placed = false;
      for (let t = 0; t < 40 && !placed; t++) {
        const next = clone(cur);
        next.exhibits.push(randomExhibit(r, false));
        next.order.splice(int(r, next.order.length + 1), 0, next.exhibits.length - 1);
        if (!buildPark(map, next, { randomCover: true }).invalid) (cur = next), (placed = true);
      }
      if (!placed) break;
    }
    cur.ops = pick(r, POLICIES);
    const final = buildPark(map, cur, { randomCover: true });
    cur.stations = final.stations.map((c) => [c % W, (c / W) | 0]);
    return cur;
  }
  throw new Error('no random park found');
}

const isPred = (e) => SPECIES[e.species].diet === 'pred';
const dropExhibit = (g, i) => {
  g.exhibits.splice(i, 1);
  g.order = g.order.filter((k) => k !== i).map((k) => (k > i ? k - 1 : k));
};

// Seat-a's single mutations, plus the tunnel and console moves of the final rules.
const MUTATIONS = {
  species(g, r) {
    const i = int(r, g.exhibits.length);
    const e = g.exhibits[i];
    e.species = pick(r, i === 0 ? STARTERS : SPECIES_NAMES);
    const s = SPECIES[e.species].size;
    for (const v of e.views) v.offset = Math.min(v.offset, s - 1);
  },
  move(g, r) {
    const e = pick(r, g.exhibits);
    e.x += int(r, 5) - 2;
    e.y += int(r, 5) - 2;
  },
  jump(g, r) {
    const e = pick(r, g.exhibits);
    const s = SPECIES[e.species].size;
    e.x = int(r, W - s + 1);
    e.y = int(r, H - s - 2);
  },
  tier(g, r) {
    const e = pick(r, g.exhibits);
    e.tier = Math.max(1, Math.min(3, e.tier + (r() < 0.5 ? -1 : 1)));
  },
  view(g, r) {
    const e = pick(r, g.exhibits);
    const v = pick(r, e.views);
    const s = SPECIES[e.species].size;
    const roll = r();
    if (roll < 0.3) Object.assign(v, randomView(r, s));
    else if (roll < 0.55) v.side = int(r, 4);
    else if (roll < 0.8) v.offset = int(r, s);
    else if (v.kind !== 'deck') v.gap = int(r, 3);
  },
  addView(g, r) {
    const e = pick(r, g.exhibits);
    if (e.views.length < 2) e.views.push(randomView(r, SPECIES[e.species].size));
  },
  dropView(g, r) {
    const e = pick(r, g.exhibits);
    if (e.views.length > 1) e.views.splice(int(r, e.views.length), 1);
  },
  addExhibit(g, r) {
    if (g.exhibits.length >= MAX_EXHIBITS) return;
    g.exhibits.push(randomExhibit(r, false));
    g.order.splice(int(r, g.order.length + 1), 0, g.exhibits.length - 1);
  },
  dropExhibit(g, r) {
    if (g.exhibits.length > 1) dropExhibit(g, 1 + int(r, g.exhibits.length - 1));
  },
  swap(g, r) {
    const a = int(r, g.order.length);
    const b = int(r, g.order.length);
    [g.order[a], g.order[b]] = [g.order[b], g.order[a]];
  },
  reverse(g, r) {
    let a = int(r, g.order.length);
    let b = int(r, g.order.length);
    if (a > b) [a, b] = [b, a];
    g.order = g.order.slice(0, a).concat(g.order.slice(a, b + 1).reverse(), g.order.slice(b + 1));
  },
  addStation(g, r) {
    g.stations.push([int(r, W), int(r, H)]);
  },
  dropStation(g, r) {
    if (g.stations.length) g.stations.splice(int(r, g.stations.length), 1);
  },
  moveStation(g, r) {
    if (!g.stations.length) return;
    const s = pick(r, g.stations);
    s[0] += int(r, 7) - 3;
    s[1] += int(r, 7) - 3;
  },
  tunnel(g, r) {
    const e = pick(r, g.exhibits);
    e.tunnel = !e.tunnel;
  },
  bunker(g, r) {
    if (r() < 0.5) g.bunker = [int(r, W), int(r, H)];
    else g.bunker = [g.bunker[0] + int(r, 7) - 3, g.bunker[1] + int(r, 7) - 3];
  },
  strongpoint(g, r) {
    if (r() < 0.5) g.strongpoint = [int(r, W), int(r, H)];
    else g.strongpoint = [g.strongpoint[0] + int(r, 7) - 3, g.strongpoint[1] + int(r, 7) - 3];
  },
  inspect(g, r) {
    const e = pick(r, g.exhibits);
    e.inspect = !e.inspect;
  },
  errand(g, r) {
    const e = pick(r, g.exhibits);
    e.errand = !e.errand;
  },
  testRide(g) {
    g.testRide = !g.testRide;
  },
  ops(g, r) {
    g.ops = pick(r, POLICIES);
  },
  lab(g, r) {
    g.lab = [g.lab[0] + int(r, 7) - 3, g.lab[1] + int(r, 7) - 3];
  },
  vc(g, r) {
    g.vcX += int(r, 7) - 3;
  },
};
const MUTATION_NAMES = Object.keys(MUTATIONS);
// Geometry only, for refitting a copied recipe: content stays as the recipe has it.
MUTATIONS.side = (g, r) => {
  const e = pick(r, g.exhibits);
  pick(r, e.views).side = int(r, 4);
};
export const GEOMETRY = ['move', 'jump', 'side', 'bunker', 'strongpoint', 'lab', 'vc', 'moveStation'];

// Seat-b's compound moves, in this genome's terms.
const COMPOUND = {
  noRisk(g) {
    for (const e of g.exhibits) (e.inspect = false), (e.errand = false);
    g.testRide = false;
  },
  noInspect(g) {
    for (const e of g.exhibits) e.inspect = false;
  },
  allInspect(g) {
    for (const e of g.exhibits) e.inspect = true;
  },
  allErrands(g) {
    for (const e of g.exhibits) e.errand = true;
  },
  predWall(g) {
    for (const e of g.exhibits) if (isPred(e)) e.tier = 3;
  },
  predElectric(g) {
    for (const e of g.exhibits) if (isPred(e)) e.tier = 2;
  },
  allWall(g) {
    for (const e of g.exhibits) e.tier = 3;
  },
  allWire(g) {
    for (const e of g.exhibits) e.tier = 1;
  },
  tunnelsOn(g) {
    for (const e of g.exhibits) e.tunnel = true;
  },
  tunnelsOff(g) {
    for (const e of g.exhibits) e.tunnel = false;
  },
  viewsBack(g) {
    for (const e of g.exhibits)
      for (const v of e.views) if (v.kind !== 'glass') (v.kind = 'platform'), (v.gap = Math.max(v.gap, 1));
  },
  viewsClose(g) {
    for (const e of g.exhibits) for (const v of e.views) if (v.kind !== 'glass') v.gap = 0;
  },
  lethalPred(g) {
    g.ops = 'lethalPred';
  },
};
const COMPOUND_NAMES = Object.keys(COMPOUND);

export function mutate(g, r, allow = null) {
  const out = clone(g);
  if (!allow && r() < 0.1) {
    COMPOUND[pick(r, COMPOUND_NAMES)](out, r);
  } else {
    const n = 1 + (r() < 0.35 ? 1 : 0) + (r() < 0.1 ? 1 : 0);
    const names = allow || MUTATION_NAMES;
    for (let k = 0; k < n; k++) MUTATIONS[pick(r, names)](out, r);
  }
  return out;
}

// Every genome one step away, for the polish (seat-b's neighbours).
export function neighbours(g) {
  const out = [];
  const push = (f) => {
    const h = clone(g);
    f(h);
    out.push(h);
  };
  g.exhibits.forEach((e, i) => {
    for (const t of [1, 2, 3]) if (t !== e.tier) push((h) => (h.exhibits[i].tier = t));
    for (const sp of i === 0 ? STARTERS : SPECIES_NAMES)
      if (sp !== e.species)
        push((h) => {
          h.exhibits[i].species = sp;
          for (const v of h.exhibits[i].views) v.offset = Math.min(v.offset, SPECIES[sp].size - 1);
        });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) push((h) => ((h.exhibits[i].x += dx), (h.exhibits[i].y += dy)));
    e.views.forEach((v, j) => {
      for (const kind of ['platform', 'deck', 'glass'])
        if (kind !== v.kind) push((h) => Object.assign(h.exhibits[i].views[j], { kind, gap: kind === 'deck' ? 0 : h.exhibits[i].views[j].gap }));
      for (let sd = 0; sd < 4; sd++) if (sd !== v.side) push((h) => (h.exhibits[i].views[j].side = sd));
      if (v.kind !== 'deck') for (let gp = 0; gp < 3; gp++) if (gp !== v.gap) push((h) => (h.exhibits[i].views[j].gap = gp));
    });
    push((h) => (h.exhibits[i].tunnel = !h.exhibits[i].tunnel));
    push((h) => (h.exhibits[i].inspect = !h.exhibits[i].inspect));
    push((h) => (h.exhibits[i].errand = !h.exhibits[i].errand));
    if (i > 0) push((h) => dropExhibit(h, i));
  });
  for (const name of COMPOUND_NAMES) push((h) => COMPOUND[name](h));
  push((h) => (h.testRide = !h.testRide));
  for (const p of POLICIES) if (p !== g.ops) push((h) => (h.ops = p));
  for (const key of ['bunker', 'strongpoint', 'lab'])
    for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) push((h) => (h[key] = [h[key][0] + dx, h[key][1] + dy]));
  g.stations.forEach((_, k) => push((h) => h.stations.splice(k, 1)));
  for (let a = 0; a + 1 < g.order.length; a++) push((h) => ([h.order[a], h.order[a + 1]] = [h.order[a + 1], h.order[a]]));
  return out;
}

// Simulated annealing with restarts, then a first-improvement polish (seat-b's climb).
// score(genome) -> number, higher is better, -Infinity when illegal.
export function anneal(map, score, r, opt, starts = []) {
  let best = null;
  let bestS = -Infinity;
  for (let k = 0; k < opt.restarts; k++) {
    let cur = starts[k] || null;
    let curS = cur ? score(cur) : -Infinity;
    for (let t = 0; t < 50 && curS === -Infinity; t++) {
      cur = randomBuild(map, r, 3 + int(r, 3));
      cur.ops = opt.ops || 'cheapest';
      curS = score(cur);
    }
    if (curS === -Infinity) continue;
    if (curS > bestS) (best = cur), (bestS = curS);
    for (let it = 0; it < opt.iters; it++) {
      const g = mutate(cur, r, opt.allow);
      if (opt.fixOps) g.ops = opt.fixOps;
      const s = score(g);
      if (s === -Infinity) continue;
      const temp = opt.temp ? opt.temp * (1 - it / opt.iters) : 0;
      if (s > curS || (s === curS && r() < 0.3) || (temp > 0 && r() < Math.exp((s - curS) / temp))) (cur = g), (curS = s);
      if (curS > bestS) (best = cur), (bestS = curS);
    }
  }
  for (let pass = 0; best && pass < (opt.polish ?? 2); pass++) {
    let improved = false;
    for (const g of shuffle(r, neighbours(best))) {
      if (opt.fixOps) g.ops = opt.fixOps;
      const s = score(g);
      if (s > bestS + 1e-9) (best = g), (bestS = s), (improved = true);
    }
    if (!improved) break;
  }
  return { genome: best, score: bestS };
}

// ---- Scores ---------------------------------------------------------------------------

const GATE_MARGIN = 1.1; // seat-b's margin over the gate for a builder that must go public

export function valueScore(map, opts = {}) {
  return (g) => {
    const park = buildPark(map, g, opts);
    if (park.invalid) return -Infinity;
    return expectedIpo(park, g.ops);
  };
}

// The careful first-timer (section 8): no T. rex, predators behind tier 2 or better, at most
// one risky act, guests kept inside the fear band with a margin, the unspoiled console. It
// knows nothing of the breach and maximises valuation within those habits.
export function carefulScore(map, opts = {}) {
  return (g) => {
    const park = buildPark(map, g, opts);
    if (park.invalid) return -Infinity;
    let v = expectedIpo(park, 'cheapest');
    const f = rate(park).fear;
    if (f < RATING.fearLow + 0.5) v -= 60 * (RATING.fearLow + 0.5 - f);
    if (f > RATING.fearHigh - 0.5) v -= 60 * (f - RATING.fearHigh + 0.5);
    for (const p of park.pens) {
      if (p.species === 'tyrannosaurus') v -= 400;
      if (p.sp.diet === 'pred' && p.tier < 2) v -= 200;
    }
    if (park.risk.acts.length > 1) v -= 200 * (park.risk.acts.length - 1);
    return v;
  };
}

// A twist-aware estimate of breach survival: a few sampled operations phases, a level for
// each, a few plays at mixed skill. Seeds are fixed per map so candidates share them.
export function survivalEstimate(park, mapSeed, states = 3, plays = 8) {
  let survived = 0;
  let share = 0;
  let n = 0;
  for (let k = 0; k < states; k++) {
    const ops = runOps(park, hash(mapSeed, 0x5ea, k), park.genome.ops);
    const level = generateBreachLevel(park, { ...ops, sold: false }, hash(mapSeed, 0x1e5, k));
    const plans = new Map();
    for (let j = 0; j < plays; j++) {
      const sd = hash(mapSeed, 0x91a, k, j);
      const skill = skillOf(sd);
      const key = skill < 0.45 ? 0 : 1;
      if (!plans.has(key)) plans.set(key, planRoute(level, skill));
      const res = playBreach(level, skill, sd, plans.get(key));
      if (res.survived) survived++;
      share += res.share;
      n++;
    }
  }
  return { survival: survived / n, share: share / n };
}

const BANDS = [[1, 1.25], [1.25, 1.5], [1.5, 2], [2, Infinity]];
export const BAND_NAMES = ['1-1.25', '1.25-1.5', '1.5-2', '2+'];

// Twist-aware: reach the gate with margin, then maximise survival. Records seat-c's
// frontier: the best survival the search saw in each valuation band.
export function twistScore(map, mapSeed, frontier, est = {}) {
  return (g) => {
    const park = buildPark(map, g);
    if (park.invalid) return -Infinity;
    const v = expectedIpo(park, g.ops);
    if (v < FUNDING.ipoGate * GATE_MARGIN) return -2 + v / FUNDING.ipoGate;
    park.ipo = v;
    const s = survivalEstimate(park, mapSeed, est.states, est.plays).survival;
    const ratio = v / FUNDING.ipoGate;
    const b = BANDS.findIndex(([lo, hi]) => ratio >= lo && ratio < hi);
    if (frontier && b >= 0) frontier[b] = Math.max(frontier[b] ?? -1, s);
    return s + 1e-3 * ratio;
  };
}

// Prepared: knows the twist and wants money: expected valuation times expected share.
export function preparedScore(map, mapSeed, est = {}) {
  return (g) => {
    const park = buildPark(map, g);
    if (park.invalid) return -Infinity;
    const v = expectedIpo(park, g.ops);
    if (v < FUNDING.ipoGate * GATE_MARGIN) return -2 + v / FUNDING.ipoGate;
    park.ipo = v;
    return (v / FUNDING.ipoGate) * survivalEstimate(park, mapSeed, est.states, est.plays).share;
  };
}

// ---- Builders -------------------------------------------------------------------------

export const BUDGET = { restarts: 3, iters: 120, polish: 1 }; // 1x; tuned to the machine, see results.md

export function greedyBuild(map, mapSeed) {
  const r = rng(hash(mapSeed, 3));
  return anneal(map, valueScore(map), r, { restarts: 3, iters: 2000, temp: 25, polish: 2, fixOps: 'cheapest' });
}

export function carefulBuild(map, mapSeed) {
  const r = rng(hash(mapSeed, 6));
  return anneal(map, carefulScore(map), r, { restarts: 3, iters: 2000, temp: 25, polish: 2, fixOps: 'cheapest' });
}

export function twistBuild(map, mapSeed, mult, starts, est) {
  const r = rng(hash(mapSeed, 4, mult));
  const frontier = [];
  const res = anneal(map, twistScore(map, mapSeed, frontier, est), r, {
    restarts: BUDGET.restarts, iters: BUDGET.iters * mult, temp: 0.03, polish: mult >= 3 ? 2 : BUDGET.polish,
  }, starts);
  return { ...res, frontier };
}

export function preparedBuild(map, mapSeed, starts, est) {
  const r = rng(hash(mapSeed, 5));
  return anneal(map, preparedScore(map, mapSeed, est), r, { restarts: BUDGET.restarts, iters: BUDGET.iters, temp: 0.03, polish: 1 }, starts);
}

// The bridge round's rebuild (rule 59): a short climb on the builder's own score with the
// bridge's $20M added to the budget. The board card names the gaps; the score sees them.
export function bridgeRebuild(map, mapSeed, kind) {
  return (park) => {
    const opts = { extraBudget: FUNDING.bridgeCash };
    const score = kind === 'careful' ? carefulScore(map, opts) : valueScore(map, opts);
    const r = rng(hash(mapSeed, 0xb41d, kind.length));
    const res = anneal(map, score, r, { restarts: 1, iters: 80, temp: 0, polish: 0, fixOps: park.genome.ops }, [park.genome]);
    const next = buildPark(map, res.genome, opts);
    return next.invalid ? null : next;
  };
}
