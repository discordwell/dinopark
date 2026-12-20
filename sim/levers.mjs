// node sim/levers.mjs <outdir> [maps=100]
// Exchange rates (seat-a's lever test): take each greedy park, pull one safety lever, and
// measure what it costs in expected IPO valuation and buys in breach survival. A lever
// that buys survival for no valuation is a free lunch for a player who knows the twist.
// Writes <outdir>/levers.json.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeMap } from './map.mjs';
import { buildPark, distToRect } from './park.mjs';
import { expectedIpo, headlinePen, drillLoss } from './ratings.mjs';
import { evaluatePark } from './evaluate.mjs';
import { clone } from './search.mjs';
import { pool } from './pool.mjs';
import { loadRecords } from './records.mjs';
import { SPECIES, OPS, W, H } from './rules.mjs';

const CFG = { states: 4, plays: 40, fixedPlays: 0, contain: false };
const OVER = { ignoreBudget: true }; // a lever may overspend; the overspend comes out of cash

function measure(map, g, mapSeed) {
  const park = buildPark(map, g, OVER);
  if (park.invalid) return null;
  const e = evaluatePark(map, g, mapSeed, CFG, null, OVER);
  return { v: expectedIpo(park, g.ops), s: e.survival };
}

const DOWN = { tyrannosaurus: 'velociraptor', velociraptor: 'dilophosaurus', dilophosaurus: 'triceratops', triceratops: 'stegosaurus' };

export const LEVERS = {
  'lethal on strength 3 in operations': (g) => ({ ...clone(g), ops: 'lethal3' }),
  'lethal on every predator (R8)': (g) => ({ ...clone(g), ops: 'lethalPred' }),
  'bolt hole, with its drill (R3)': (g, map) => {
    // The legal bolt-hole cell with the cheapest drill.
    let best = null;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const t = clone(g);
        t.bunker = [x, y];
        const p = buildPark(map, t, OVER);
        if (p.invalid || !p.boltHole) continue;
        const loss = drillLoss(p);
        if (!best || loss < best.loss) best = { loss, t };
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
    const park = buildPark(map, g, OVER);
    for (const c of park.routeCells)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const t = clone(g);
        t.stations = park.stations.map((s) => [s % W, (s / W) | 0]);
        t.stations.push([(c % W) + dx, ((c / W) | 0) + dy]);
        const p2 = buildPark(map, t, OVER);
        if (!p2.invalid && p2.stations.length > park.stations.length) return t;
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
    const park = buildPark(map, g, OVER);
    const head = headlinePen(park);
    const to = DOWN[head.species];
    if (!to) return null;
    const t = clone(g);
    t.exhibits[head.i].species = to;
    for (const v of t.exhibits[head.i].views) v.offset = Math.min(v.offset, SPECIES[to].size - 1);
    return t;
  },
  'keeper tunnels to every pen': (g) => {
    const t = clone(g);
    for (const e of t.exhibits) e.tunnel = true;
    return t;
  },
};

export function work(rec) {
  const map = makeMap(rec.mapSeed);
  const g = rec.genomes.greedy;
  const base = measure(map, g, rec.mapSeed);
  if (!base) return null;
  const out = {};
  for (const [name, f] of Object.entries(LEVERS)) {
    const t = f(g, map);
    const m = t && measure(map, t, rec.mapSeed);
    out[name] = m ? { dv: m.v / base.v - 1, ds: m.s - base.s } : null;
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  const maps = Number(process.argv[3] || 100);
  const recs = loadRecords(dir)
    .filter((r) => r.builders.greedy.valid).slice(0, maps).map((r) => ({ mapSeed: r.mapSeed, genomes: { greedy: r.genomes.greedy } }));
  const results = await pool(fileURLToPath(import.meta.url), recs, {}, 4);
  const mean = (xs) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  const rows = Object.keys(LEVERS).map((name) => {
    const xs = results.filter((r) => r && r[name]).map((r) => r[name]);
    const dv = mean(xs.map((x) => x.dv));
    const ds = mean(xs.map((x) => x.ds));
    // Points per 10% of valuation, with the valuation cost floored at 1% so a free lever
    // that buys survival scores high rather than dividing by zero.
    const rate = ds <= 0 ? 0 : (10 * ds) / Math.max(0.01, -dv);
    return { name, n: xs.length, dv, ds, rate, free: dv > -0.005 };
  });
  writeFileSync(join(dir, 'levers.json'), JSON.stringify({ maps: recs.length, plays: CFG.states * CFG.plays, rows }, null, 1));
  for (const r of rows) console.log(`${r.name}: n ${r.n}, valuation ${(100 * r.dv).toFixed(1)}%, survival ${(100 * r.ds).toFixed(1)} points, ${r.rate.toFixed(1)} per 10%`);
}
