// node sim/levers.mjs [records.json] [maps=60]
// Exchange rates: take each greedy park, pull one safety lever, and measure what it
// costs in valuation and buys in breach survival. A lever that buys survival for no
// valuation is a free lunch for a player who knows the twist.
import { readFileSync } from 'node:fs';
import { makeMap } from './map.mjs';
import { buildPark, distToRect } from './park.mjs';
import { rate, expectedIpo, headlinePen } from './ratings.mjs';
import { generateBreachLevel } from './level.mjs';
import { evaluateBreach } from './breach.mjs';
import { skillOf, searchSeeds } from './builders.mjs';
import { SPECIES, W, H } from './data.mjs';

const clone = (g) => JSON.parse(JSON.stringify(g));

function measure(map, g, seeds, policy = 'unspoiled') {
  // A lever may overspend; the overspend comes out of valuation as negative cash.
  const park = buildPark(map, g, { ignoreBudget: true });
  if (park.invalid) return null;
  const v = expectedIpo(park, rate(park), policy);
  park.ipo = v;
  const b = evaluateBreach(park, seeds, (sd) => generateBreachLevel(park, park.risk, sd), skillOf);
  return { v, s: b.survival, share: b.share };
}

const DOWN = { tyrannosaurus: 'spinosaurus', spinosaurus: 'velociraptor', velociraptor: 'dilophosaurus', dilophosaurus: 'gallimimus' };

export const LEVERS = {
  'bolt-hole bunker': (g, map) => {
    const park = buildPark(map, g, { ignoreBudget: true });
    const preds = park.pens.filter((p) => p.sp.diet === 'pred');
    let best = null;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const d = Math.min(99, ...preds.map((p) => distToRect(y * W + x, p)));
        if (d < 7) continue;
        const t = clone(g);
        t.bunker = [x, y];
        if (!buildPark(map, t, { ignoreBudget: true }).invalid && (!best || d < best.d)) best = { d, t };
      }
    return best && best.t;
  },
  'no risky acts': (g) => {
    const t = clone(g);
    t.testRide = false;
    for (const e of t.exhibits) (e.inspect = false), (e.errand = false);
    return t;
  },
  'one more station': (g, map) => {
    const park = buildPark(map, g, { ignoreBudget: true });
    for (const c of park.routeCells) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const t = clone(g);
        t.stations = park.stations.map((s) => [s % W, (s / W) | 0]);
        t.stations.push([(c % W) + dx, ((c / W) | 0) + dy]);
        const p2 = buildPark(map, t, { ignoreBudget: true });
        if (!p2.invalid && p2.stations.length > park.stations.length) return t;
      }
    }
    return null;
  },
  'fences up one tier': (g) => {
    const t = clone(g);
    for (const e of t.exhibits) e.tier = Math.min(3, e.tier + 1);
    return t;
  },
  'views pulled back': (g) => {
    const t = clone(g);
    for (const e of t.exhibits)
      for (const v of e.views) {
        if (v.kind === 'glass' || v.kind === 'deck') v.kind = 'platform';
        v.gap = Math.max(v.gap, 1);
      }
    return t;
  },
  'tamer headline': (g, map) => {
    const park = buildPark(map, g, { ignoreBudget: true });
    const head = headlinePen(park);
    const to = DOWN[head.species];
    if (!to) return null;
    const t = clone(g);
    t.exhibits[head.i].species = to;
    for (const v of t.exhibits[head.i].views) v.offset = Math.min(v.offset, SPECIES[to].size - 1);
    return t;
  },
};

if (process.argv[1].endsWith('levers.mjs')) {
  const recs = JSON.parse(readFileSync(process.argv[2]));
  const maps = Number(process.argv[3] || 60);
  const rows = {};
  for (const rec of recs.slice(0, maps)) {
    if (!rec.greedy.valid) continue;
    const map = makeMap(rec.mapSeed);
    const seeds = searchSeeds(rec.mapSeed, 120, 21);
    const g = rec.genomes.greedy;
    const base = measure(map, g, seeds);
    if (!base) continue;
    const lethal = measure(map, g, seeds, 'prepared');
    const add = (name, m) => {
      rows[name] ??= { n: 0, dv: [], ds: [] };
      if (!m) return;
      rows[name].n++;
      rows[name].dv.push(m.v / base.v - 1);
      rows[name].ds.push(m.s - base.s);
    };
    add('lethal on strength 3 in operations', lethal);
    for (const [name, f] of Object.entries(LEVERS)) {
      const t = f(g, map);
      add(name, t && measure(map, t, seeds));
    }
  }
  const mean = (xs) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  console.log('| Lever | Parks | Valuation change, mean | Survival change, mean (points) | Points per 10% of valuation |');
  console.log('|---|---|---|---|---|');
  for (const [name, r] of Object.entries(rows)) {
    const dv = mean(r.dv);
    const ds = mean(r.ds);
    const rate = dv < -0.005 ? (ds * 100) / ((-dv * 100) / 10) : Infinity;
    console.log(`| ${name} | ${r.n} | ${(dv * 100).toFixed(1)}% | ${(ds * 100).toFixed(1)} | ${Number.isFinite(rate) ? rate.toFixed(1) : 'free'} |`);
  }
}
