'use strict';
// Usage: [DINOPARK_RULES=v0|v1|v2] node sim/run.js [--runs 500] [--start 0] [--workers 8] [--out file.json] [--no-extras]
// Plays every seed with the three required builders (random, greedy, twist-aware) plus a careful first-timer,
// runs the dominance tests, and prints the markdown that sim/results.md quotes.
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const os = require('os');
const fs = require('fs');
const path = require('path');
const R = require('./rules');
const { makeIsland, rngFor } = require('./world');
const { buildPark } = require('./park');
const { runOps } = require('./economy');
const { riskOf } = require('./breach');
const Bd = require('./builders');

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const GATE = R.ECON.ipoGate;

function rowFor(builder, island, seed, park, greedyGenome) {
  if (!park) return { builder, seed, valid: false };
  const first = runOps(park, rngFor('ops-final', seed));
  let final = park, ops = first, bridged = false, restarted = false;
  if (first.V < GATE) { // the bridge round: more money, one rebuild, two more days
    const b = Bd.bridgeBuilder(builder, island, seed, park);
    if (b) { final = b; ops = runOps(b, rngFor('ops-bridge', seed), { attendance: R.ECON.bridgeAttendance }); bridged = true; }
  }
  const ipoBridge = ops.V >= GATE;
  if (!ipoBridge) { // missed twice: restart Series A from its save
    const p2 = Bd.restartBuilder(builder, island, seed, greedyGenome);
    if (p2) { final = p2; ops = runOps(p2, rngFor('ops-restart', seed)); restarted = true; }
  }
  const containOffered = ops.V >= R.ECON.containLine;
  const br = Bd.evalBreach(final, seed, 8, 5, 'final', { containOffered });
  return {
    builder, seed, valid: true, ipoFirst: first.V >= GATE, Vfirst: first.V, bridged, ipoBridge, restarted, ipo: ops.V >= GATE, V: ops.V, containOffered,
    sig: Bd.signature(final), shape: final.shape, layout: final.genome.layout, headliner: Bd.headliner(final), fences: Bd.fenceProfile(final),
    pens: final.pens.length, species: final.pens.map((p) => p.sp), walls: final.pens.filter((p) => p.fence === 2).length,
    stations: final.stations.length, minStations: final.minStations, hires: final.hires, risk: riskOf(final), bunker: final.genome.bunker,
    tunnels: final.pens.filter((p) => p.tunnel).length, route: final.route.length,
    thrill: ops.thrill, safety: ops.safety, hurt: ops.hurt, incidents: ops.incidents, kills: ops.kills,
    pSurvive: br.pSurvive, pFinish: br.pFinish, pContain: br.pContain, minutes: br.minutes, genome: final.genome,
  };
}

function paretoInfo(archive) {
  const c = archive.filter((a) => a.pIPO >= 0.75 && a.pSurvive !== undefined);
  if (!c.length) return null;
  const front = c.filter((a) => !c.some((b) => b !== a && b.meanV >= a.meanV && b.pSurvive >= a.pSurvive && (b.meanV > a.meanV || b.pSurvive > a.pSurvive)));
  const maxS = Math.max(...c.map((a) => a.pSurvive)); const maxV = Math.max(...c.map((a) => a.meanV));
  return { collapse: c.some((a) => a.pSurvive === maxS && a.meanV === maxV), frontSize: front.length, frontSigs: new Set(front.map((a) => a.sig)).size };
}

function runSeed(seed) {
  const island = makeIsland(seed);
  const rnd = Bd.randomBuilder(island, seed);
  const gr = Bd.greedyBuilder(island, seed);
  const aw = Bd.awareBuilder(island, seed, gr.park && gr.park.genome);
  const ca = Bd.carefulBuilder(island, seed);
  return {
    seed,
    rows: [rowFor('random', island, seed, rnd.park), rowFor('greedy', island, seed, gr.park), rowFor('aware', island, seed, aw.park, gr.park && gr.park.genome), rowFor('careful', island, seed, ca.park)],
    pareto: paretoInfo(aw.archive),
  };
}
function runRecipe(job) { // one twist-aware build, copied tile-plan-for-tile-plan onto fresh islands
  const out = [];
  for (const s of job.islands) {
    const park = buildPark(makeIsland(s), job.genome);
    if (!park) { out.push({ ok: false }); continue; }
    const ops = runOps(park, rngFor('ops-final', s));
    const br = Bd.evalBreach(park, s, 4, 5, 'recipe');
    out.push({ ok: true, ipo: ops.V >= GATE, pSurvive: br.pSurvive });
  }
  return { id: job.id, out };
}
function runLayout(seed) { // best greedy valuation when the layout family is forced
  const island = makeIsland(seed); const best = {};
  for (const L of Bd.LAYOUTS) {
    const r = Bd.greedyBuilder(island, seed, { constrain: (g) => { g.layout = L; }, budget: 100, tag: L });
    best[L] = r.park ? Bd.evalOps(r.park, seed, 6).meanV : 0;
  }
  return { seed, best };
}

if (!isMainThread) {
  const { kind, items } = workerData; const res = [];
  for (const it of items) res.push(kind === 'seed' ? runSeed(it) : kind === 'recipe' ? runRecipe(it) : runLayout(it));
  parentPort.postMessage(res);
  return;
}

async function pool(kind, items, workers) {
  const chunks = Array.from({ length: workers }, () => []);
  items.forEach((it, i) => chunks[i % workers].push(it));
  const parts = await Promise.all(chunks.filter((c) => c.length).map((c) => new Promise((res, rej) => {
    const w = new Worker(__filename, { workerData: { kind, items: c } });
    w.on('message', res); w.on('error', rej);
  })));
  return parts.flat();
}

const pct = (x) => (Number.isFinite(x) ? `${(100 * x).toFixed(0)}%` : '-');
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const sorted = (a) => [...a].sort((x, y) => x - y);
const q = (a, f) => (a.length ? sorted(a)[Math.min(a.length - 1, Math.floor(f * a.length))] : NaN);
const fmt = (x) => (Number.isFinite(x) ? x.toFixed(0) : '-');
function share(rows, f) { const out = {}; for (const r of rows) { const k = f(r); out[k] = (out[k] || 0) + 1; } return Object.entries(out).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${pct(n / rows.length)}`).join(', '); }

(async () => {
  const runs = +arg('--runs', 500), start = +arg('--start', 0);
  const workers = +arg('--workers', Math.min(8, os.cpus().length));
  const out = arg('--out', path.join(__dirname, `results-${R.RULESET}.json`));
  const extras = !process.argv.includes('--no-extras');
  const t0 = Date.now();
  const res = (await pool('seed', Array.from({ length: runs }, (_, i) => start + i), workers)).sort((a, b) => a.seed - b.seed);
  const rows = res.flatMap((r) => r.rows);
  const builders = ['random', 'greedy', 'aware', 'careful'];
  const L = [];
  L.push(`Ruleset ${R.RULESET}. ${runs} seeds (${start}..${start + runs - 1}) per builder. IPO gate $${GATE}M, contain line $${R.ECON.containLine}M.`);
  L.push('Survival = share of 40 fresh breach plays (8 generated levels x 5 plays) that reach the strongpoint with no death, averaged over the parks that went public.');
  L.push('');
  L.push('| Builder | Reaches IPO, first try | After the bridge round | After one restart | Valuation at first IPO check, median (p10-p90) $M | Breach survival | Finish (fewer than 3 deaths) | Breach minutes | Contain offered (won) | Park shapes | Layout families |');
  L.push('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const b of builders) {
    const all = rows.filter((r) => r.builder === b); const v = all.filter((r) => r.valid); const ipo = v.filter((r) => r.ipo);
    const V = v.map((r) => r.Vfirst);
    const offered = ipo.filter((r) => r.containOffered);
    L.push(`| ${b} | ${pct(v.filter((r) => r.ipoFirst).length / all.length)} | ${pct(v.filter((r) => r.ipoBridge).length / all.length)} | ${pct(ipo.length / all.length)} | ${fmt(q(V, 0.5))} (${fmt(q(V, 0.1))}-${fmt(q(V, 0.9))}) | ${pct(mean(ipo.map((r) => r.pSurvive)))} | ${pct(mean(ipo.map((r) => r.pFinish)))} | ${mean(ipo.map((r) => r.minutes)).toFixed(1)} | ${pct(offered.length / Math.max(1, ipo.length))} (${pct(mean(offered.map((r) => r.pContain)))}) | ${share(v, (r) => r.shape)} | ${share(v, (r) => r.layout)} |`);
  }
  L.push('');
  L.push('| Builder | Headliner | Fences on the other pens | Pens | Distinct species mixes | Stations (regulation minimum) | Detail hired | Risk acts | Bunker | Guests hurt in ops | Animals shot in ops |');
  L.push('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const b of builders) {
    const v = rows.filter((r) => r.builder === b && r.valid);
    const mixes = new Set(v.map((r) => [...r.species].sort().join('+'))).size;
    L.push(`| ${b} | ${share(v, (r) => r.headliner)} | ${share(v, (r) => r.fences)} | ${mean(v.map((r) => r.pens)).toFixed(1)} | ${mixes} | ${mean(v.map((r) => r.stations)).toFixed(1)} (${mean(v.map((r) => r.minStations)).toFixed(1)}) | ${mean(v.map((r) => r.hires)).toFixed(1)} | ${mean(v.map((r) => r.risk)).toFixed(1)} | ${share(v, (r) => r.bunker)} | ${mean(v.map((r) => r.hurt)).toFixed(1)} | ${mean(v.map((r) => r.kills)).toFixed(2)} |`);
  }

  // dominance tests on the twist-aware builder
  const aw = rows.filter((r) => r.builder === 'aware' && r.valid && r.ipo);
  const sigCount = {}; for (const r of aw) sigCount[r.sig] = (sigCount[r.sig] || 0) + 1;
  const sigs = Object.entries(sigCount).sort((a, b) => b[1] - a[1]);
  const modal = sigs[0];
  const modalSurv = modal ? mean(aw.filter((r) => r.sig === modal[0]).map((r) => r.pSurvive)) : 0;
  const safeShare = aw.filter((r) => r.pSurvive >= 0.9).length / Math.max(1, aw.length);
  const pareto = res.map((r) => r.pareto).filter(Boolean);
  L.push('');
  L.push('Dominance tests on the twist-aware builder (its parks that went public):');
  L.push('');
  L.push(`- A. Safe and public: ${pct(safeShare)} of its public parks survive 90% or more of breach plays. Best single park: ${pct(Math.max(...aw.map((r) => r.pSurvive)))}.`);
  L.push(`- B. One archetype: the commonest archetype (headliner/fences/shape) is ${modal ? modal[0] : '-'} at ${modal ? pct(modal[1] / aw.length) : '-'} of public parks, mean survival ${pct(modalSurv)}; ${sigs.length} archetypes in all.`);
  L.push(`- C. Pareto collapse: in ${pct(pareto.filter((p) => p.collapse).length / Math.max(1, pareto.length))} of seeds one searched candidate was both the most valuable and the most survivable among those with IPO chance 75% or more. Mean Pareto front: ${mean(pareto.map((p) => p.frontSize)).toFixed(1)} builds.`);
  const recipeJobs = rows.filter((r) => r.builder === 'aware' && r.valid && r.ipo).slice(0, 50)
    .map((r, i) => ({ id: i, sig: r.sig, seed: r.seed, genome: r.genome, islands: Array.from({ length: 60 }, (_, k) => 100000 + k) }));
  const rec = await pool('recipe', recipeJobs, workers);
  const recStats = rec.map((r) => {
    const job = recipeJobs[r.id]; const n = r.out.length; const ok = r.out.filter((o) => o.ok); const ipo = ok.filter((o) => o.ipo);
    return { sig: job.sig, seed: job.seed, genome: job.genome, built: ok.length / n, ipo: ipo.length / n, surv: mean(ipo.map((o) => o.pSurvive)), both: ipo.filter((o) => o.pSurvive >= 0.9).length / n };
  }).sort((a, b) => b.both - a.both || b.ipo - a.ipo);
  const top = recStats[0];
  L.push(`- D. Copied recipe: each of the first 50 public twist-aware builds was copied onto the same 60 fresh islands. The best one builds on ${pct(top.built)} of them, goes public on ${pct(top.ipo)}, survives ${pct(top.surv)} of plays where public, and is public and 90%-safe on ${pct(top.both)}. The median copied build goes public on ${pct(q(recStats.map((r) => r.ipo), 0.5))}.`);
  const dominant = safeShare >= 0.25 || (modal && modal[1] / aw.length >= 0.5 && modalSurv >= 0.9) || top.both >= 0.5;
  L.push('');
  L.push(`Verdict: ${dominant ? '**dominant build found**' : '**no dominant build**'}. Rule: a dominant build exists if A is 25% or more, or B is 50% or more with 90% survival, or D is 50% or more.`);
  L.push('');
  L.push('| Twist-aware archetype | Public parks | Mean survival | Median valuation $M |');
  L.push('|---|---|---|---|');
  for (const [s, n] of sigs.slice(0, 8)) { const rs = aw.filter((r) => r.sig === s); L.push(`| ${s} | ${n} | ${pct(mean(rs.map((r) => r.pSurvive)))} | ${fmt(q(rs.map((r) => r.V), 0.5))} |`); }

  let layout = null;
  if (extras) {
    layout = await pool('layout', Array.from({ length: Math.min(100, runs) }, (_, i) => start + i), workers);
    L.push('');
    L.push(`Many good layouts: greedy search with the layout family forced, ${layout.length} seeds. Share of seeds where each family comes within 10% of that seed's best valuation:`);
    L.push('');
    L.push('| Family | Within 10% of best | Best on the seed | Mean valuation $M |');
    L.push('|---|---|---|---|');
    for (const F of Bd.LAYOUTS) {
      const within = layout.filter((x) => x.best[F] >= 0.9 * Math.max(...Object.values(x.best))).length / layout.length;
      const bestOn = layout.filter((x) => x.best[F] === Math.max(...Object.values(x.best))).length / layout.length;
      L.push(`| ${F} | ${pct(within)} | ${pct(bestOn)} | ${fmt(mean(layout.map((x) => x.best[F])))} |`);
    }
    L.push('');
    L.push(`Mean families within 10% of the best per seed: ${mean(layout.map((x) => Bd.LAYOUTS.filter((F) => x.best[F] >= 0.9 * Math.max(...Object.values(x.best))).length)).toFixed(2)} of 4.`);
  }
  L.push('');
  L.push(`Wall time ${((Date.now() - t0) / 1000).toFixed(0)} s on ${workers} worker threads.`);
  const text = L.join('\n');
  console.log(text);
  fs.writeFileSync(out, JSON.stringify({ ruleset: R.RULESET, gate: GATE, containLine: R.ECON.containLine, runs, start, dominant, text,
    rows: rows.map(({ genome, ...r }) => r), pareto, recipes: recStats.slice(0, 10), layout }, null, 0));
})();
