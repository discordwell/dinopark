// node sim/run.mjs [runs=500] [workers=8] [base=20261216]
// Plays every run with all builders on the same map and prints the results table.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { makeMap } from './map.mjs';
import { randomBuild, greedyBuild, twistBuild, searchSeeds } from './builders.mjs';
import { evaluatePark } from './analyze.mjs';
import { rng, hash } from './rng.mjs';
import { FUNDING } from './data.mjs';

const BUILDERS = ['random', 'greedy', 'twist', 'prepared'];

export function runOne(i, base, opts = {}) {
  const mapSeed = hash(base, i);
  const map = makeMap(mapSeed);
  const seeds = searchSeeds(mapSeed, opts.searchSeeds ?? 20, 9);
  const evalSeeds = searchSeeds(mapSeed, opts.evalSeeds ?? 200, 11);
  const fixedSeeds = searchSeeds(mapSeed, opts.fixedSeeds ?? 100, 13);
  const t0 = Date.now();
  const random = randomBuild(map, rng(hash(mapSeed, 2)));
  const greedy = greedyBuild(map, rng(hash(mapSeed, 3)), opts.greedyIters ?? 250).genome;
  const twist = twistBuild(map, rng(hash(mapSeed, 4)), [greedy], seeds, 'survival', opts.twistIters ?? 300).genome;
  const prepared = twistBuild(map, rng(hash(mapSeed, 5)), [greedy, twist], seeds, 'payout', opts.twistIters ?? 300).genome;
  const ev = (g, policy) => evaluatePark(map, g, policy, mapSeed, evalSeeds, fixedSeeds);
  return {
    run: i,
    mapSeed,
    ms: Date.now() - t0,
    genomes: { random, greedy, twist, prepared },
    random: ev(random, 'unspoiled'),
    greedy: ev(greedy, 'unspoiled'),
    twist: ev(twist, 'prepared'),
    prepared: ev(prepared, 'prepared'),
  };
}

const pct = (x) => `${Math.round(100 * x)}%`;
const med = (xs) => {
  if (!xs.length) return NaN;
  const s = xs.slice().sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const q = (xs, p) => {
  const s = xs.slice().sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(p * s.length))];
};

export function summarize(records) {
  const out = {};
  for (const b of BUILDERS) {
    const rs = records.map((r) => r[b]).filter((x) => x.valid);
    const ipo = rs.filter((x) => x.reachedIpo);
    const shapes = {};
    for (const x of rs) shapes[x.shape.kind] = (shapes[x.shape.kind] || 0) + 1;
    const heads = {};
    for (const x of rs) heads[x.headline] = (heads[x.headline] || 0) + 1;
    out[b] = {
      n: rs.length,
      ipoShare: ipo.length / rs.length,
      valuationMedian: med(ipo.map((x) => x.ipo)),
      valuationAllMedian: med(rs.map((x) => x.ipo)),
      valuationP10: q(ipo.map((x) => x.ipo), 0.1),
      valuationP90: q(ipo.map((x) => x.ipo), 0.9),
      survival: mean(ipo.map((x) => x.breach.survival)),
      survivalAll: mean(rs.map((x) => x.breach.survival)),
      survival30: mean(ipo.map((x) => x.bySkill[0.3])),
      survival50: mean(ipo.map((x) => x.bySkill[0.5])),
      survival70: mean(ipo.map((x) => x.bySkill[0.7])),
      contain: mean(ipo.map((x) => x.breach.contain)),
      completed: mean(ipo.map((x) => x.breach.completed)),
      share: mean(ipo.map((x) => x.breach.share)),
      payoutMean: mean(rs.map((x) => x.payout)),
      minutes: mean(ipo.map((x) => x.breach.minutes)),
      estMinutes: mean(ipo.map((x) => x.estMinutes)),
      shapes,
      heads,
      bboxMedian: med(rs.map((x) => x.shape.bbox)),
      bboxP10: q(rs.map((x) => x.shape.bbox), 0.1),
      bboxP90: q(rs.map((x) => x.shape.bbox), 0.9),
      exhibits: mean(rs.map((x) => x.exhibits)),
      stations: mean(rs.map((x) => x.stations)),
      meanTier: mean(rs.map((x) => x.meanTier)),
      tunnels: mean(rs.map((x) => x.tunnels)),
      closeViews: mean(rs.map((x) => x.closeViews)),
      risk: mean(rs.map((x) => x.risk)),
      thrill: mean(rs.map((x) => x.thrill)),
      fear: mean(rs.map((x) => x.fear)),
      loose: mean(ipo.map((x) => x.loose)),
      packs: mean(ipo.map((x) => x.packs)),
      cash: mean(rs.map((x) => x.cash)),
    };
  }
  // Dominance checks, run by run, twist-aware against greedy on the same map.
  const both = records.filter((r) => r.twist.valid && r.greedy.valid && r.twist.reachedIpo && r.greedy.reachedIpo);
  const prepOk = records.filter((r) => r.prepared.valid && r.prepared.reachedIpo);
  out.dominance = {
    pairs: both.length,
    twistSurvivalAtLeast90: mean(both.map((r) => (r.twist.breach.survival >= 0.9 ? 1 : 0))),
    twistSurvivalAtLeast90Median: mean(both.map((r) => (r.twist.bySkill[0.5] >= 0.9 ? 1 : 0))),
    safeAndRich: mean(both.map((r) => (r.twist.ipo >= 0.9 * r.greedy.ipo && r.twist.breach.survival >= r.greedy.breach.survival + 0.05 ? 1 : 0))),
    richAndSafe: mean(both.map((r) => (r.greedy.breach.survival >= r.twist.breach.survival - 0.05 ? 1 : 0))),
    twistValueRatio: med(both.map((r) => r.twist.ipo / r.greedy.ipo)),
    survivalGain: mean(both.map((r) => r.twist.breach.survival - r.greedy.breach.survival)),
    preparedTopHeadlineShare: (() => {
      const h = {};
      for (const r of prepOk) h[r.prepared.headline] = (h[r.prepared.headline] || 0) + 1;
      return Math.max(0, ...Object.values(h)) / Math.max(1, prepOk.length);
    })(),
    preparedTopShapeShare: (() => {
      const h = {};
      for (const r of prepOk) h[r.prepared.shape.kind] = (h[r.prepared.shape.kind] || 0) + 1;
      return Math.max(0, ...Object.values(h)) / Math.max(1, prepOk.length);
    })(),
    preparedPayoutOverGreedy: med(
      records.filter((r) => r.prepared.valid && r.greedy.valid && r.greedy.payout > 0).map((r) => r.prepared.payout / r.greedy.payout),
    ),
  };
  return out;
}

export function table(sum) {
  const names = { random: 'Random', greedy: 'Greedy (unspoiled)', twist: 'Twist-aware (max survival)', prepared: 'Prepared (max payout)' };
  const lines = [];
  lines.push('| Builder | Runs | Reach IPO | Valuation at IPO, median (p10-p90) $M | Breach survival | Contain | Payout mean $M | Shapes |');
  lines.push('|---|---|---|---|---|---|---|---|');
  for (const b of BUILDERS) {
    const s = sum[b];
    const shapes = Object.entries(s.shapes).sort((a, c) => c[1] - a[1]).map(([k, v]) => `${k} ${pct(v / s.n)}`).join(', ');
    const v = Number.isNaN(s.valuationMedian)
      ? `none (all parks: ${Math.round(s.valuationAllMedian)})`
      : `${Math.round(s.valuationMedian)} (${Math.round(s.valuationP10)}-${Math.round(s.valuationP90)})`;
    const surv = Number.isNaN(s.survival) ? `n/a (if breached: ${pct(s.survivalAll)})` : pct(s.survival);
    const contain = Number.isNaN(s.contain) ? 'n/a' : pct(s.contain);
    lines.push(`| ${names[b]} | ${s.n} | ${pct(s.ipoShare)} | ${v} | ${surv} | ${contain} | ${Math.round(s.payoutMean)} | ${shapes} |`);
  }
  lines.push('');
  lines.push('| Builder | Survival at skill 0.3 / 0.5 / 0.7 | Finish within 3 reloads | Breach minutes | Exhibits | Stations | Mean fence tier | Risk score | Headline species |');
  lines.push('|---|---|---|---|---|---|---|---|---|');
  for (const b of BUILDERS) {
    const s = sum[b];
    const heads = Object.entries(s.heads).sort((a, c) => c[1] - a[1]).map(([k, v]) => `${k} ${pct(v / s.n)}`).join(', ');
    const sk = Number.isNaN(s.survival30) ? 'n/a' : `${pct(s.survival30)} / ${pct(s.survival50)} / ${pct(s.survival70)}`;
    const fin = Number.isNaN(s.completed) ? 'n/a' : pct(s.completed);
    const mins = Number.isNaN(s.minutes) ? 'n/a' : s.minutes.toFixed(1);
    lines.push(`| ${names[b]} | ${sk} | ${fin} | ${mins} | ${s.exhibits.toFixed(1)} | ${s.stations.toFixed(1)} | ${s.meanTier.toFixed(2)} | ${Math.round(s.risk)} | ${heads} |`);
  }
  const d = sum.dominance;
  lines.push('');
  lines.push('| Dominance test | Result |');
  lines.push('|---|---|');
  lines.push(`| Twist-aware parks that reach the IPO and survive >= 90% (mixed skill) | ${pct(d.twistSurvivalAtLeast90)} of ${d.pairs} maps |`);
  lines.push(`| Same, for a median-skill player (0.5) | ${pct(d.twistSurvivalAtLeast90Median)} |`);
  lines.push(`| Twist-aware valuation / greedy valuation, median | ${d.twistValueRatio.toFixed(2)} |`);
  lines.push(`| Twist-aware survival gain over greedy, mean | ${(100 * d.survivalGain).toFixed(1)} points |`);
  lines.push(`| Maps where twist-aware keeps >= 90% of greedy valuation and gains >= 5 points | ${pct(d.safeAndRich)} |`);
  lines.push(`| Maps where the greedy park is already within 5 points of the twist-aware survival | ${pct(d.richAndSafe)} |`);
  lines.push(`| Prepared builder: most common headline species, share | ${pct(d.preparedTopHeadlineShare)} |`);
  lines.push(`| Prepared builder: most common park shape, share | ${pct(d.preparedTopShapeShare)} |`);
  lines.push(`| Prepared payout / greedy payout, median | ${d.preparedPayoutOverGreedy.toFixed(2)} |`);
  return lines.join('\n');
}

if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const runs = Number(process.argv[2] || 500);
  const workers = Number(process.argv[3] || 8);
  const base = Number(process.argv[4] || 20261216);
  const here = dirname(fileURLToPath(import.meta.url));
  const records = [];
  let done = 0;
  const t0 = Date.now();
  await Promise.all(
    Array.from({ length: workers }, (_, w) =>
      new Promise((resolve, reject) => {
        const ids = [];
        for (let i = w; i < runs; i += workers) ids.push(i);
        const worker = new Worker(fileURLToPath(import.meta.url), { workerData: { ids, base } });
        worker.on('message', (rec) => {
          records.push(rec);
          done++;
          if (done % 25 === 0) process.stderr.write(`${done}/${runs} runs, ${Math.round((Date.now() - t0) / 1000)} s\n`);
        });
        worker.on('error', reject);
        worker.on('exit', resolve);
      }),
    ),
  );
  records.sort((a, b) => a.run - b.run);
  const sum = summarize(records);
  mkdirSync(join(here, 'out'), { recursive: true });
  writeFileSync(join(here, 'out', `records-${runs}.json`), JSON.stringify(records));
  writeFileSync(join(here, 'out', `summary-${runs}.json`), JSON.stringify(sum, null, 2));
  console.log(`IPO gate $${FUNDING.ipoGate}M, ${runs} runs per builder, base seed ${base}, ${Math.round((Date.now() - t0) / 1000)} s\n`);
  console.log(table(sum));
  console.log('\n' + JSON.stringify(sum, null, 1));
} else if (!isMainThread) {
  for (const i of workerData.ids) parentPort.postMessage(runOne(i, workerData.base));
}
