// node sim/report.mjs <outdir>
// Reads <outdir>/records.jsonl (run.mjs) and, when present, levers.json, freelunch.json and
// recipes.json, and writes <outdir>/tables.md: the builder table, the search-budget table,
// seat-c's frontier table, the levers, and every pass condition of ruling R15.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { BAND_NAMES } from './search.mjs';
import { loadRecords } from './records.mjs';

const dir = process.argv[2];
const records = loadRecords(dir);
const readJson = (f) => (existsSync(join(dir, f)) ? JSON.parse(readFileSync(join(dir, f), 'utf8')) : null);
const args = readJson('args.json');

const pct = (x, d = 0) => (Number.isFinite(x) ? `${(100 * x).toFixed(d)}%` : 'n/a');
const num = (x, d = 0) => (Number.isFinite(x) ? x.toFixed(d) : 'n/a');
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const quant = (xs, q) => {
  if (!xs.length) return NaN;
  const s = xs.slice().sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
};
const median = (xs) => quant(xs, 0.5);
const shares = (xs) => {
  const h = {};
  for (const x of xs) h[x] = (h[x] || 0) + 1;
  return Object.entries(h).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, v / xs.length]);
};
const fmtShares = (xs, k = 4) => shares(xs).slice(0, k).map(([n, s]) => `${n} ${pct(s)}`).join(', ');

const BUILDERS = ['random', 'greedy', 'careful', 'twist1', 'twist3', 'twist9', 'prepared'].filter((b) => records[0].builders[b]);
const LABEL = {
  random: 'Random',
  greedy: 'Greedy (unspoiled)',
  careful: 'Careful first-timer (unspoiled)',
  twist1: 'Twist-aware, 1x budget',
  twist3: 'Twist-aware, 3x budget',
  twist9: 'Twist-aware, 9x budget',
  prepared: 'Prepared (knows the twist, max payout)',
};
const of = (b) => records.map((r) => r.builders[b]).filter((x) => x && x.valid);
const publicOf = (b) => of(b).filter((x) => x.pIpo >= 0.5);
// A map "goes public and survives 90%": the park goes public in most sampled operations
// phases and survives 90% of breaches when it does.
const safeAndPublic = (x) => x.pIpo >= 0.5 && x.survivalPublic >= 0.9;

const L = [];
L.push(`# Merged simulation tables`);
L.push('');
L.push(`${records.length} maps (base seed ${args?.base}), ${args?.states} operations-and-breach samples per park, ${args?.plays} breach plays at mixed skill and ${args?.fixed} at each fixed skill per sample. Workers ${args?.workers}. Tune: \`${args?.tune || 'none'}\`.`);
L.push('');
L.push('## Builders');
L.push('');
L.push('| Builder | Maps | Reach IPO (counting the bridge) | Needed the bridge | Sold | Valuation at IPO, median (p10-p90) $M | Breach survival | Survival novice / median / expert | Reloads, mean | Finish within 3 reloads | Breach minutes, median | Park shapes |');
L.push('|---|---|---|---|---|---|---|---|---|---|---|---|');
const rows = {};
for (const b of BUILDERS) {
  const xs = of(b);
  const pub = publicOf(b);
  const surv = b === 'random' ? mean(xs.map((x) => x.survival)) : mean(pub.map((x) => x.survivalPublic));
  const vals = pub.map((x) => x.ipoMedian).filter(Number.isFinite);
  const sk = (k) => mean((b === 'random' ? xs : pub).map((x) => x.bySkill[k]));
  rows[b] = {
    n: xs.length,
    pIpo: mean(xs.map((x) => x.pIpo)),
    bridge: mean(xs.map((x) => x.pBridge)),
    sold: mean(xs.map((x) => x.pSold)),
    valMedian: median(vals),
    surv,
    survMedian: median(pub.map((x) => x.survivalPublic)),
    within3: mean(xs.map((x) => x.within3)),
    minutes: median(xs.map((x) => x.minutes)),
    safe: mean(xs.map((x) => (safeAndPublic(x) ? 1 : 0))),
  };
  L.push(
    `| ${LABEL[b]} | ${xs.length} | ${pct(rows[b].pIpo)} | ${pct(rows[b].bridge)} | ${pct(rows[b].sold)} | ${vals.length ? `${num(median(vals))} (${num(quant(vals, 0.1))}-${num(quant(vals, 0.9))})` : `none (expected ${num(median(xs.map((x) => x.expectedIpo)))})`} | ${pct(surv)}${b === 'random' ? ' (sold parks, breach anyway)' : ''} | ${pct(sk('novice'))} / ${pct(sk('median'))} / ${pct(sk('expert'))} | ${num(mean(xs.map((x) => x.reloads)), 2)} | ${pct(rows[b].within3)} | ${num(rows[b].minutes, 1)} | ${fmtShares(xs.map((x) => x.shape))} |`,
  );
}
L.push('');
L.push('| Builder | Public cells on the generated tour | Public cells the player walked | Deaths with a builder cause | Death causes | Contain offered | Contained | Headline species | Mean fence tier | Risk | Stations | Tunnels | Bolt hole | Console policy |');
L.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const b of BUILDERS) {
  const xs = of(b);
  const causes = {};
  let deaths = 0;
  let caused = 0;
  for (const x of xs) {
    deaths += x.deaths;
    caused += x.caused;
    for (const [k, v] of Object.entries(x.causes)) causes[k] = (causes[k] || 0) + v;
  }
  rows[b].caused = caused / Math.max(1, deaths);
  rows[b].coverage = mean(xs.map((x) => x.coverage));
  rows[b].walked = mean(xs.map((x) => x.walked));
  rows[b].containOffered = mean(xs.map((x) => x.pContainOffered));
  const causeStr = Object.entries(causes).sort((a, c) => c[1] - a[1]).map(([k, v]) => `${k} ${pct(v / Math.max(1, deaths))}`).join(', ');
  L.push(
    `| ${LABEL[b]} | ${pct(rows[b].coverage)} | ${pct(rows[b].walked)} | ${pct(rows[b].caused)} | ${causeStr} | ${pct(rows[b].containOffered)} | ${pct(mean(publicOf(b).map((x) => x.contain).filter(Number.isFinite)))} | ${fmtShares(xs.map((x) => x.headline), 3)} | ${num(mean(xs.map((x) => x.meanTier)), 2)} | ${num(mean(xs.map((x) => x.risk)))} | ${num(mean(xs.map((x) => x.stations)), 1)} | ${num(mean(xs.map((x) => x.tunnels)), 2)} | ${pct(mean(xs.map((x) => (x.boltHole ? 1 : 0))))} | ${fmtShares(xs.map((x) => x.ops), 3)} |`,
  );
}
L.push('');
L.push('| Builder | Exhibits | Loose animals | Loosed by a stun | Packs | Relays | Culled | Leave with you | Scattered | Strikes per breach | Estimate, mean min | Estimate error, median min | Mean payout $M |');
L.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const b of BUILDERS) {
  const xs = of(b);
  rows[b].estErr = median(xs.map((x) => x.estErr).filter(Number.isFinite));
  L.push(
    `| ${LABEL[b]} | ${num(mean(xs.map((x) => x.exhibits)), 1)} | ${num(mean(xs.map((x) => x.loose)), 1)} | ${num(mean(xs.map((x) => x.stunLoose)), 2)} | ${num(mean(xs.map((x) => x.packs)), 1)} | ${num(mean(xs.map((x) => x.relays)), 1)} | ${num(mean(xs.map((x) => x.cull)), 1)} | ${num(mean(xs.map((x) => x.withYou)), 1)} | ${num(mean(xs.map((x) => x.scattered)), 1)} | ${num(mean(xs.map((x) => x.strikes)), 1)} | ${num(mean(xs.map((x) => x.estimate)), 1)} | ${num(rows[b].estErr, 1)} | ${num(mean(xs.map((x) => x.payout)))} |`,
  );
}

// Search budget (seat-b's 1x, 3x, 9x).
L.push('');
L.push('## Search budget');
L.push('');
L.push('| Twist-aware budget | Search steps | Maps public | Median survival, public parks | Mean survival | Maps public and 90% safe | Valuation / greedy, median | Top archetype (shape + headline), share | Search time per map, mean s |');
L.push('|---|---|---|---|---|---|---|---|---|');
for (const b of ['twist1', 'twist3', 'twist9'].filter((x) => rows[x])) {
  const pairs = records.filter((r) => r.builders[b]?.valid && r.builders.greedy?.valid && Number.isFinite(r.builders[b].ipoMedian) && Number.isFinite(r.builders.greedy.ipoMedian));
  const ratio = median(pairs.map((r) => r.builders[b].ipoMedian / r.builders.greedy.ipoMedian));
  const arche = shares(publicOf(b).map((x) => `${x.shape} + ${x.headline}`));
  const mult = Number(b.slice(5));
  rows[b].ratio = ratio;
  rows[b].topArche = arche[0];
  L.push(
    `| ${mult}x | ${args?.budget ? `${args.budget.restarts} x ${args.budget.iters * mult} + polish` : ''} | ${pct(publicOf(b).length / of(b).length)} | ${pct(rows[b].survMedian)} | ${pct(rows[b].surv)} | ${pct(rows[b].safe)} | ${num(ratio, 2)} | ${arche[0] ? `${arche[0][0]} ${pct(arche[0][1])}` : 'n/a'} | ${num(mean(records.map((r) => r.ms[b] / 1000)), 1)} |`,
  );
}

// Seat-c's frontier.
L.push('');
L.push('## Frontier: best survival the twist-aware search saw in each valuation band');
L.push('');
L.push('Search-time estimates on the search seeds (optimistic: the search picks its own luck).');
L.push('');
L.push(`| Valuation band (x gate) | ${['twist1', 'twist3', 'twist9'].filter((b) => rows[b]).map((b) => `${b.slice(5)}x: maps reaching it / best survival, mean`).join(' | ')} |`);
L.push(`|---|${['twist1', 'twist3', 'twist9'].filter((b) => rows[b]).map(() => '---').join('|')}|`);
const frontier = {};
BAND_NAMES.forEach((band, k) => {
  const cells = [];
  for (const b of ['twist1', 'twist3', 'twist9'].filter((x) => rows[x])) {
    const xs = of(b).map((x) => x.frontier?.[k]).filter((v) => v !== null && v !== undefined && v >= 0);
    frontier[b] ??= {};
    frontier[b][band] = { n: xs.length, best: mean(xs) };
    cells.push(`${xs.length} / ${pct(mean(xs))}`);
  }
  L.push(`| ${band} | ${cells.join(' | ')} |`);
});

// Levers, free lunch, recipes.
const levers = readJson('levers.json');
const free = readJson('freelunch.json');
const recipes = readJson('recipes.json');
if (levers) {
  L.push('');
  L.push(`## Levers (greedy parks of the first ${levers.maps} maps, ${levers.plays} breach plays each)`);
  L.push('');
  L.push('| Lever | Parks | Valuation change, mean | Survival change, mean (points) | Points per 10% of valuation |');
  L.push('|---|---|---|---|---|');
  for (const row of levers.rows) L.push(`| ${row.name} | ${row.n} | ${pct(row.dv, 1)} | ${num(100 * row.ds, 1)} | ${row.free ? `free (${num(row.rate, 1)} at a 1% floor)` : num(row.rate, 1)} |`);
}
if (free) {
  L.push('');
  L.push(`## Free geometry (greedy parks of the first ${free.maps} maps; valuation kept within 3%)`);
  L.push('');
  L.push(`Survival gain on fresh seeds: mean ${num(100 * free.mean, 1)} points, median ${num(100 * free.median, 1)}, p90 ${num(100 * free.p90, 1)}; valuation kept ${pct(free.kept, 1)}.`);
}
if (recipes) {
  L.push('');
  L.push(`## Copied recipes (seat-d's replay): the first ${recipes.recipes.length} public twist-aware (9x) builds, each refitted onto the same ${recipes.fresh} fresh maps`);
  L.push('');
  L.push('| Recipe (source map: headline, species, policy) | Built | Public | Survival where public | Public and 90% safe |');
  L.push('|---|---|---|---|---|');
  for (const x of recipes.recipes.slice().sort((a, b) => b.both - a.both).slice(0, 10))
    L.push(`| map ${x.source}: ${x.label} | ${pct(x.built)} | ${pct(x.ipo)} | ${pct(x.surv)} | ${pct(x.both)} |`);
  L.push('');
  L.push(`Median recipe: public on ${pct(recipes.medianIpo)} of fresh maps, public and 90% safe on ${pct(recipes.medianBoth)}. Best: ${pct(recipes.maxBoth)}.`);
}

// Pass conditions of R15.
const t9 = rows.twist9 || rows.twist3 || rows.twist1;
const pass = [];
pass.push(['1a. At 9x budget, twist-aware median survival under 75%', pct(t9.survMedian, 1), t9.survMedian < 0.75]);
pass.push(['1b. At 9x budget, under 10% of maps go public and survive 90%', pct(t9.safe, 1), t9.safe < 0.1]);
if (levers) {
  const worst = levers.rows.reduce((a, b) => (b.rate > a.rate ? b : a));
  pass.push(['2. No lever buys more than 15 survival points per 10% of valuation', `worst: ${worst.name}, ${num(worst.rate, 1)}`, worst.rate <= 15]);
}
if (free) pass.push(['3. Free geometry buys at most 8 points', `${num(100 * free.mean, 1)} points (mean)`, 100 * free.mean <= 8]);
if (recipes) pass.push(['4. No copied recipe public and 90% safe on more than 25% of fresh maps', `best ${pct(recipes.maxBoth, 1)}`, recipes.maxBoth <= 0.25]);
pass.push(['5. Careful first-timer reaches the IPO at least 60% (counting the bridge)', pct(rows.careful.pIpo, 1), rows.careful.pIpo >= 0.6]);
pass.push(['6. Breach median 30 to 40 minutes (greedy, mixed skill, reloads included)', `${num(rows.greedy.minutes, 1)} min`, rows.greedy.minutes >= 30 && rows.greedy.minutes <= 40]);
pass.push(['7. Unspoiled greedy player finishes within three reloads at least 85%', pct(rows.greedy.within3, 1), rows.greedy.within3 >= 0.85]);
L.push('');
L.push('## Pass conditions (R15)');
L.push('');
L.push('| Condition | Measured | Verdict |');
L.push('|---|---|---|');
for (const [c, m, ok] of pass) L.push(`| ${c} | ${m} | ${ok ? 'pass' : 'FAIL'} |`);
const prepHead = shares(publicOf('prepared').map((x) => x.headline))[0];
const targets = [
  ['Public cells on the tour, 70% or more (R11), greedy', pct(rows.greedy.coverage), rows.greedy.coverage >= 0.7],
  ['Deaths with a builder cause, over 80% (R14), greedy', pct(rows.greedy.caused), rows.greedy.caused > 0.8],
  ['Greedy parks past the contain line, 40% to 60% (R6)', pct(rows.greedy.containOffered), rows.greedy.containOffered >= 0.4 && rows.greedy.containOffered <= 0.6],
  ["Prepared builder's commonest headline under 60%", prepHead ? `${prepHead[0]} ${pct(prepHead[1])}` : 'n/a', prepHead ? prepHead[1] < 0.6 : false],
  ["Estimate's median error within 3 minutes (greedy)", `${num(rows.greedy.estErr, 1)} min`, rows.greedy.estErr <= 3],
];
if (levers) {
  const bh = levers.rows.find((r) => r.name.startsWith('bolt hole'));
  if (bh) targets.push(['Bolt hole: survival gain beside its drill cost (R3)', `${num(100 * bh.ds, 1)} points for ${pct(bh.dv, 1)} valuation`, bh.rate <= 15]);
}
L.push('');
L.push('| Reported target | Measured | Verdict |');
L.push('|---|---|---|');
for (const [c, m, ok] of targets) L.push(`| ${c} | ${m} | ${ok ? 'meets' : 'misses'} |`);
L.push('');
const dominant = !(t9.survMedian < 0.75 && t9.safe < 0.1) || (recipes && recipes.maxBoth > 0.25);
L.push(`**Dominant build under these numbers: ${dominant ? 'yes' : 'no'}.**`);
writeFileSync(join(dir, 'tables.md'), L.join('\n') + '\n');
writeFileSync(join(dir, 'summary.json'), JSON.stringify({ rows, frontier, pass, targets, dominant }, null, 1));
console.log(L.join('\n'));
