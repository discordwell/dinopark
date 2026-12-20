// The three builders the brief asks for, plus a fourth that maximises expected payout.
import { W, H, SPECIES, SPECIES_NAMES, STARTERS, FUNDING } from './data.mjs';
import { buildPark } from './park.mjs';
import { rate, expectedIpo } from './ratings.mjs';
import { generateBreachLevel } from './level.mjs';
import { evaluateBreach } from './breach.mjs';
import { rng, hash, int, pick, shuffle } from './rng.mjs';

const clone = (g) => JSON.parse(JSON.stringify(g));

function randomView(r, size) {
  const roll = r();
  const kind = roll < 0.6 ? 'platform' : roll < 0.8 ? 'deck' : 'glass';
  return { kind, side: int(r, 4), offset: int(r, size), gap: kind === 'deck' ? 0 : int(r, 3) };
}

function randomExhibit(r, starter) {
  const species = starter ? pick(r, STARTERS) : pick(r, SPECIES_NAMES);
  const size = SPECIES[species].size;
  const e = {
    species,
    x: int(r, W - size + 1),
    y: int(r, H - size - 2),
    tier: 1 + int(r, 3),
    views: [randomView(r, size)],
    inspect: r() < 0.2,
    errand: r() < 0.2,
  };
  if (r() < 0.3) e.views.push(randomView(r, size));
  return e;
}

function baseGenome(r) {
  return {
    vcX: 1 + int(r, W - 3),
    lab: [int(r, W - 1), int(r, H - 4)],
    exhibits: [],
    order: [],
    stations: [],
    tunnels: [],
    bunker: [int(r, W), int(r, H)],
    strongpoint: [int(r, W), int(r, H)],
    testRide: r() < 0.3,
  };
}

// Re-roll only the part a rejection names, so a legal base park is found quickly.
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

// Random builder: places parts at random, keeping each placement only if the park stays legal.
export function randomBuild(map, r, target = 2 + int(r, 6)) {
  const reasons = {};
  for (let attempt = 0; attempt < 20; attempt++) {
    const g = baseGenome(r);
    g.exhibits.push(randomExhibit(r, true));
    g.order = [0];
    let park = buildPark(map, g, { randomCover: true });
    for (let t = 0; t < 200 && park.invalid; t++) {
      reasons[park.reason] = (reasons[park.reason] || 0) + 1;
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
        const order = next.order.slice();
        order.splice(int(r, order.length + 1), 0, next.exhibits.length - 1);
        next.order = order;
        if (!buildPark(map, next, { randomCover: true }).invalid) {
          cur = next;
          placed = true;
        }
      }
      if (!placed) break;
    }
    if (r() < 0.3) {
      const n = cur.exhibits.length;
      if (n >= 2) {
        const next = clone(cur);
        next.tunnels.push([int(r, n), int(r, n)]);
        if (!buildPark(map, next, { randomCover: true }).invalid) cur = next;
      }
    }
    // Keep the stations it drew, so the park is the same when it is scored.
    const final = buildPark(map, cur, { randomCover: true });
    cur.stations = final.stations.map((c) => [c % W, (c / W) | 0]);
    return cur;
  }
  throw new Error(`no random park found: ${JSON.stringify(reasons)}`);
}

// Mutations a search builder can apply. Each returns a new genome.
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
    else if (v.kind !== 'deck') v.gap = int(r, 4);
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
    if (g.exhibits.length >= 8) return;
    g.exhibits.push(randomExhibit(r, false));
    g.order.splice(int(r, g.order.length + 1), 0, g.exhibits.length - 1);
  },
  dropExhibit(g, r) {
    if (g.exhibits.length <= 1) return;
    const i = 1 + int(r, g.exhibits.length - 1);
    g.exhibits.splice(i, 1);
    g.order = g.order.filter((k) => k !== i).map((k) => (k > i ? k - 1 : k));
    g.tunnels = g.tunnels.filter(([a, b]) => a !== i && b !== i).map(([a, b]) => [a > i ? a - 1 : a, b > i ? b - 1 : b]);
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
    if (g.tunnels.length && r() < 0.5) g.tunnels.splice(int(r, g.tunnels.length), 1);
    else if (g.exhibits.length >= 2) g.tunnels.push([int(r, g.exhibits.length), int(r, g.exhibits.length)]);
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
  lab(g, r) {
    g.lab = [g.lab[0] + int(r, 7) - 3, g.lab[1] + int(r, 7) - 3];
  },
  vc(g, r) {
    g.vcX += int(r, 7) - 3;
  },
};
const MUTATION_NAMES = Object.keys(MUTATIONS);

export function mutate(g, r) {
  const out = clone(g);
  const n = 1 + (r() < 0.35 ? 1 : 0) + (r() < 0.1 ? 1 : 0);
  for (let k = 0; k < n; k++) MUTATIONS[pick(r, MUTATION_NAMES)](out, r);
  return out;
}

export function hillClimb(start, score, r, iters) {
  let best = start;
  let bestS = score(start);
  for (let i = 0; i < iters; i++) {
    const cand = mutate(best, r);
    const s = score(cand);
    if (s >= bestS) {
      best = cand;
      bestS = s;
    }
  }
  return { genome: best, score: bestS };
}

export function skillOf(seed) {
  const r = rng(hash(seed, 0x5c11));
  return 0.5 + 0.2 * (r() + r() - 1);
}

// Scoring functions. Each returns -Infinity for an illegal park.
export function valuationScore(map) {
  return (g) => {
    const park = buildPark(map, g);
    if (park.invalid) return -Infinity;
    return expectedIpo(park, rate(park), 'unspoiled');
  };
}

const GATE_MARGIN = 1.05;

export function breachScore(map, seeds, mode) {
  return (g) => {
    const park = buildPark(map, g);
    if (park.invalid) return -Infinity;
    const ev = expectedIpo(park, rate(park), 'prepared');
    const ratio = ev / FUNDING.ipoGate;
    if (ratio < GATE_MARGIN) return -10 + ratio;
    park.ipo = ev;
    const b = evaluateBreach(park, seeds, (sd) => generateBreachLevel(park, park.risk, sd), skillOf);
    if (mode === 'survival') return b.survival + 1e-4 * ratio;
    return ratio * b.share;
  };
}

export function searchSeeds(mapSeed, n, salt) {
  return Array.from({ length: n }, (_, i) => hash(mapSeed, salt, i));
}

export function greedyBuild(map, r, iters = 250, restarts = 3) {
  const score = valuationScore(map);
  let best = null;
  for (let k = 0; k < restarts; k++) {
    let start = null;
    let startS = -Infinity;
    for (let t = 0; t < 6; t++) {
      const g = randomBuild(map, r, 4 + int(r, 3));
      const s = score(g);
      if (s > startS) (start = g), (startS = s);
    }
    const res = hillClimb(start, score, r, iters);
    if (!best || res.score > best.score) best = res;
  }
  // Polish the winner.
  return hillClimb(best.genome, score, r, iters);
}

export function twistBuild(map, r, startGenomes, seeds, mode, iters = 300) {
  const score = breachScore(map, seeds, mode);
  let best = null;
  for (const g of startGenomes) {
    const s = score(g);
    if (!best || s > best.score) best = { genome: g, score: s };
  }
  return hillClimb(best.genome, score, r, iters);
}
