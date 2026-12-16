// node sim/freelunch.mjs [records.json] [maps=40]
// How much survival can a player who knows the twist get for free? Start from each
// greedy park and search only moves that keep valuation within 3% of the greedy
// park's: relocating the bunker, strongpoint, lab and stations, reordering the walk,
// and moving pens and viewing points. Content (species, tiers, counts) is frozen.
import { readFileSync } from 'node:fs';
import { makeMap } from './map.mjs';
import { buildPark } from './park.mjs';
import { rate, expectedIpo } from './ratings.mjs';
import { generateBreachLevel } from './level.mjs';
import { evaluateBreach } from './breach.mjs';
import { skillOf, searchSeeds } from './builders.mjs';
import { rng, hash, int, pick } from './rng.mjs';
import { W, H } from './data.mjs';

const clone = (g) => JSON.parse(JSON.stringify(g));
const FREE = {
  bunker: (g, r) => (g.bunker = [int(r, W), int(r, H)]),
  strongpoint: (g, r) => (g.strongpoint = [int(r, W), int(r, H)]),
  lab: (g, r) => (g.lab = [int(r, W - 1), int(r, H - 4)]),
  station: (g, r) => {
    if (g.stations.length) g.stations[int(r, g.stations.length)] = [int(r, W), int(r, H)];
  },
  order: (g, r) => {
    const a = int(r, g.order.length);
    const b = int(r, g.order.length);
    [g.order[a], g.order[b]] = [g.order[b], g.order[a]];
  },
  pen: (g, r) => {
    const e = pick(r, g.exhibits);
    e.x += int(r, 5) - 2;
    e.y += int(r, 5) - 2;
  },
  view: (g, r) => {
    const e = pick(r, g.exhibits);
    const v = pick(r, e.views);
    v.side = int(r, 4);
  },
};
const ONLY = process.argv[4] ? process.argv[4].split(',') : null;
const NAMES = Object.keys(FREE).filter((n) => !ONLY || ONLY.includes(n));

function evaluate(map, g, seeds, counts) {
  const park = buildPark(map, g);
  if (park.invalid) return null;
  if (park.stations.length !== counts.stations) return null;
  const v = expectedIpo(park, rate(park), 'unspoiled');
  park.ipo = v;
  return { v, s: evaluateBreach(park, seeds, (sd) => generateBreachLevel(park, park.risk, sd), skillOf).survival };
}

if (process.argv[1].endsWith('freelunch.mjs')) {
  const recs = JSON.parse(readFileSync(process.argv[2]));
  const maps = Number(process.argv[3] || 40);
  const gains = [];
  const ratios = [];
  for (const rec of recs.slice(0, maps)) {
    if (!rec.greedy.valid) continue;
    const map = makeMap(rec.mapSeed);
    const search = searchSeeds(rec.mapSeed, 20, 9);
    const fresh = searchSeeds(rec.mapSeed, 200, 11);
    const g0 = rec.genomes.greedy;
    const p0 = buildPark(map, g0);
    const counts = { stations: p0.stations.length };
    const base = evaluate(map, g0, search, counts);
    let best = { g: g0, s: base.s };
    const r = rng(hash(rec.mapSeed, 0xf4ee));
    for (let i = 0; i < 300; i++) {
      const t = clone(best.g);
      FREE[pick(r, NAMES)](t, r);
      const m = evaluate(map, t, search, counts);
      if (m && m.v >= 0.97 * base.v && m.s >= best.s) best = { g: t, s: m.s };
    }
    const before = evaluate(map, g0, fresh, counts);
    const after = evaluate(map, best.g, fresh, counts);
    gains.push(after.s - before.s);
    ratios.push(after.v / before.v);
  }
  const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const sorted = gains.slice().sort((a, b) => a - b);
  console.log(`maps ${gains.length}`);
  console.log(`free survival gain, mean ${(100 * mean(gains)).toFixed(1)} points, median ${(100 * sorted[sorted.length >> 1]).toFixed(1)}, p90 ${(100 * sorted[Math.floor(0.9 * sorted.length)]).toFixed(1)}`);
  console.log(`valuation kept, mean ${(100 * mean(ratios)).toFixed(1)}%`);
}
