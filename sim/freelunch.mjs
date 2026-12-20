// node sim/freelunch.mjs <outdir> [maps=40]
// How much survival can a player who knows the twist get for free? Start from each greedy
// park and search only moves that keep expected valuation within 3% of the greedy park's:
// moving the bunker, strongpoint, lab and stations, reordering the walk, and moving pens
// and viewing points. Content (species, tiers, counts, acts, console) is frozen. The gain is
// measured on fresh seeds. Writes <outdir>/freelunch.json.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeMap } from './map.mjs';
import { buildPark } from './park.mjs';
import { expectedIpo } from './ratings.mjs';
import { survivalEstimate, clone } from './search.mjs';
import { evaluatePark } from './evaluate.mjs';
import { pool } from './pool.mjs';
import { loadRecords } from './records.mjs';
import { rng, hash, int, pick } from './rng.mjs';
import { W, H } from './rules.mjs';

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
    pick(r, e.views).side = int(r, 4);
  },
};
const NAMES = Object.keys(FREE);
const FRESH = { states: 6, plays: 40, fixedPlays: 0, contain: false };

export function work(rec) {
  const map = makeMap(rec.mapSeed);
  const g0 = rec.genome;
  const p0 = buildPark(map, g0);
  if (p0.invalid) return null;
  const stations = p0.stations.length;
  const v0 = expectedIpo(p0, g0.ops);
  const est = (g) => {
    const p = buildPark(map, g);
    if (p.invalid || p.stations.length !== stations) return null;
    const v = expectedIpo(p, g.ops);
    if (v < 0.97 * v0) return null;
    p.ipo = v;
    return { v, s: survivalEstimate(p, rec.mapSeed, 3, 8).survival };
  };
  let best = { g: g0, s: est(g0).s };
  const r = rng(hash(rec.mapSeed, 0xf4ee));
  for (let i = 0; i < 300; i++) {
    const t = clone(best.g);
    FREE[pick(r, NAMES)](t, r);
    const m = est(t);
    if (m && m.s >= best.s) best = { g: t, s: m.s };
  }
  // Fresh seeds: a different map-seed salt for operations, levels and plays.
  const fresh = hash(rec.mapSeed, 0xf7e5);
  const before = evaluatePark(map, g0, fresh, FRESH);
  const after = evaluatePark(map, best.g, fresh, FRESH);
  return { gain: after.survival - before.survival, kept: after.expectedIpo / before.expectedIpo };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  const maps = Number(process.argv[3] || 40);
  const recs = loadRecords(dir)
    .filter((r) => r.builders.greedy.valid).slice(0, maps).map((r) => ({ mapSeed: r.mapSeed, genome: r.genomes.greedy }));
  const res = (await pool(fileURLToPath(import.meta.url), recs, {}, 4)).filter(Boolean);
  const gains = res.map((x) => x.gain).sort((a, b) => a - b);
  const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const out = { maps: res.length, mean: mean(gains), median: gains[gains.length >> 1], p90: gains[Math.floor(0.9 * gains.length)], kept: mean(res.map((x) => x.kept)) };
  writeFileSync(join(dir, 'freelunch.json'), JSON.stringify(out, null, 1));
  console.log(out);
}
