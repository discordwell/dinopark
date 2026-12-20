// node sim/recipes.mjs <outdir> [recipes=50] [fresh=60]
// Seat-d's copied-recipe replay: the first public twist-aware (9x) builds become recipes,
// and each is copied onto the same fresh maps. A recipe is the content: species, fences,
// viewing kinds and gaps, the walk order, the risky acts, tunnels, the console policy and
// whether the bunker is a bolt hole. Copying refits the geometry to the new site (pens,
// view sides, buildings) the way a player following a guide would, maximising expected
// valuation. Writes <outdir>/recipes.json.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeMap } from './map.mjs';
import { buildPark } from './park.mjs';
import { expectedIpo } from './ratings.mjs';
import { anneal, clone, GEOMETRY, bridgeRebuild } from './search.mjs';
import { evaluatePark } from './evaluate.mjs';
import { pool } from './pool.mjs';
import { loadRecords } from './records.mjs';
import { rng, hash, int } from './rng.mjs';
import { W, H, SPECIES } from './rules.mjs';

const CFG = { states: 4, plays: 25, fixedPlays: 0, contain: false };
export const FRESH_BASE = 300000;

function scatter(g, r) {
  const t = clone(g);
  for (const e of t.exhibits) {
    const s = SPECIES[e.species].size;
    e.x = int(r, W - s + 1);
    e.y = int(r, H - s - 2);
    for (const v of e.views) v.side = int(r, 4);
  }
  t.vcX = 1 + int(r, W - 3);
  t.lab = [int(r, W - 1), int(r, H - 4)];
  t.bunker = [int(r, W), int(r, H)];
  t.strongpoint = [int(r, W), int(r, H)];
  t.stations = [];
  return t;
}

// Refit a recipe onto a map: the recipe's own geometry if it builds, else random geometry
// until one builds, then a geometry-only climb on expected valuation.
export function refit(map, recipe, seed) {
  const r = rng(seed);
  const wantBolt = recipe.boltHole;
  const score = (g) => {
    const p = buildPark(map, g);
    if (p.invalid || p.boltHole !== wantBolt) return -Infinity;
    return expectedIpo(p, g.ops);
  };
  let start = clone(recipe.genome);
  start.stations = [];
  for (let k = 0; k < 400 && score(start) === -Infinity; k++) start = scatter(recipe.genome, r);
  if (score(start) === -Infinity) return null;
  const res = anneal(map, score, r, { restarts: 1, iters: 200, temp: 0, polish: 0, allow: GEOMETRY }, [start]);
  return res.genome;
}

export function work(item) {
  const { recipe, j } = item;
  const mapSeed = hash(20261217, FRESH_BASE + j);
  const map = makeMap(mapSeed);
  const g = refit(map, recipe, hash(mapSeed, 0xc0b1));
  if (!g) return { built: false };
  const e = evaluatePark(map, g, mapSeed, CFG, bridgeRebuild(map, mapSeed, 'twist'));
  return { built: true, ipo: e.pIpo >= 0.5, surv: e.survivalPublic, both: e.pIpo >= 0.5 && e.survivalPublic >= 0.9 };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  const nRecipes = Number(process.argv[3] || 50);
  const nFresh = Number(process.argv[4] || 60);
  const recs = loadRecords(dir);
  const recipes = [];
  for (const rec of recs) {
    const x = rec.builders.twist9;
    if (!x || !x.valid || x.pIpo < 0.5) continue;
    recipes.push({ source: rec.map, genome: rec.genomes.twist9, boltHole: x.boltHole, label: `${x.headline}, ${x.species.join('/')}, ${x.ops}` });
    if (recipes.length >= nRecipes) break;
  }
  const items = [];
  for (const recipe of recipes) for (let j = 0; j < nFresh; j++) items.push({ recipe, j });
  const res = await pool(fileURLToPath(import.meta.url), items, {}, 4);
  const out = recipes.map((recipe, k) => {
    const xs = res.slice(k * nFresh, (k + 1) * nFresh);
    const pub = xs.filter((x) => x.built && x.ipo);
    return {
      source: recipe.source, label: recipe.label,
      built: xs.filter((x) => x.built).length / nFresh,
      ipo: pub.length / nFresh,
      surv: pub.length ? pub.reduce((s, x) => s + x.surv, 0) / pub.length : NaN,
      both: xs.filter((x) => x.both).length / nFresh,
    };
  });
  const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
  const summary = { fresh: nFresh, recipes: out, medianIpo: med(out.map((x) => x.ipo)), medianBoth: med(out.map((x) => x.both)), maxBoth: Math.max(...out.map((x) => x.both)) };
  writeFileSync(join(dir, 'recipes.json'), JSON.stringify(summary, null, 1));
  console.log(`recipes ${out.length}, median public ${summary.medianIpo}, median both ${summary.medianBoth}, max both ${summary.maxBoth}`);
}
