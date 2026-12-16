'use strict';
// node sim/run.js [--rules v1] [--runs 500] [--builders random,greedy,twist] [--json out.json]
// Plays seeded runs: build -> operations -> IPO check -> breach level -> scripted breach.
const { getRules } = require('./rules');
const { generateMap, runOps } = require('./park');
const { generateBreachLevel, playBreach, apexOf, coverage } = require('./breach');
const B = require('./builders');

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]]] : a), []));
const R = getRules(args.rules || 'v1');
const RUNS = +(args.runs || 500);
const FIRST = +(args.first || 1);
const BUILDERS = (args.builders || 'random,greedy,twist').split(',');
const REPLAYS = +(args.replays || 100);

function archetype(park) {
  const carn = park.pens.filter((p) => R.SPECIES[p.sp].carnivore);
  const tally = { wire: 0, electric: 0, wall: 0 };
  for (const p of carn) tally[p.fence]++;
  const major = Object.entries(tally).sort((a, b) => b[1] - a[1])[0][0];
  return `${park.shape.cls}/${park.pens[apexOf(park)].sp}/${carn.length ? major : 'none'}`;
}

function runOne(builder, seed) {
  const map = generateMap(R, seed);
  const park = B[`${builder}Builder`](R, map, seed);
  if (!park) return { seed, built: false, ipo: false };
  const ops = runOps(park, seed);
  const ipo = ops.value >= R.ipoGate;
  const rec = {
    seed, built: true, ipo, value: ops.value, contain: ops.value >= R.ipoGate * R.strongIpo,
    shape: park.shape.cls, topo: park.shape.topo, spread: park.shape.spread, archetype: archetype(park),
    exhibits: park.pens.length, stations: park.stations.length, tunnels: park.tunnels.length, risk: park.risk,
    thrill: park.ratings.thrill, safety: park.ratings.safety, guests: park.ratings.guests, cost: park.cost,
    walls: park.pens.filter((p) => p.fence === 'wall').length, wires: park.pens.filter((p) => p.fence === 'wire').length,
    apex: park.pens[apexOf(park)].sp, injuries: ops.injuries, learned: ops.wise.size,
  };
  park.learned = ops.wise;
  const level = generateBreachLevel(park, park.risk, seed);
  if (!ipo) {
    // Not part of play: the breach this park would have faced, to show how the breach scales with the park.
    let clean = 0; for (let j = 0; j < 30; j++) clean += playBreach(level, seed * 1000 + j + 7).clean ? 1 : 0;
    rec.forcedP = clean / 30; return rec;
  }
  const play = playBreach(level, seed, { trace: true });
  let clean = 0, deaths = 0;
  for (let j = 0; j < REPLAYS; j++) { const o = playBreach(level, seed * 1000 + j + 7); clean += o.clean ? 1 : 0; deaths += o.deaths; }
  Object.assign(rec, {
    survived: play.clean, completed: play.completed, deaths: play.deaths, minutes: play.minutes, livesAtEnd: play.livesAtEnd,
    survivalP: clean / REPLAYS, forcedP: clean / REPLAYS, meanDeaths: deaths / REPLAYS, cull: level.cull, scattered: level.scattered, withYou: level.withYou,
    breakages: level.gates.length, coverage: coverage(park, play.stats.cells), loose: level.states.filter((s) => s !== 'home').length,
  });
  return rec;
}

const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const median = (a) => { if (!a.length) return NaN; const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
const pct = (a, q) => { if (!a.length) return NaN; const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; };
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '-');
const f0 = (x) => (Number.isFinite(x) ? x.toFixed(0) : '-');
const P = (x) => (Number.isFinite(x) ? `${(100 * x).toFixed(0)}%` : '-');

function summarize(name, recs) {
  const ipo = recs.filter((r) => r.ipo), built = recs.filter((r) => r.built);
  const shapes = {}; for (const r of built) shapes[r.shape] = (shapes[r.shape] || 0) + 1;
  const arch = {}; for (const r of ipo) arch[r.archetype] = (arch[r.archetype] || 0) + 1;
  const topArch = Object.entries(arch).sort((a, b) => b[1] - a[1])[0] || ['-', 0];
  const entropy = -Object.values(shapes).reduce((s, n) => s + (n / built.length) * Math.log2(n / built.length), 0);
  return {
    name, runs: recs.length, built: built.length, ipoShare: ipo.length / recs.length,
    valueMedian: median(built.map((r) => r.value)), valueIpoMedian: median(ipo.map((r) => r.value)),
    containShare: recs.filter((r) => r.contain).length / recs.length,
    surviveRun: mean(ipo.map((r) => (r.survived ? 1 : 0))), surviveP: mean(ipo.map((r) => r.survivalP)),
    surviveForced: mean(built.map((r) => r.forcedP)), safeShare: ipo.length ? ipo.filter((r) => r.survivalP >= 0.75).length / ipo.length : NaN,
    surviveMedian: median(ipo.map((r) => r.survivalP)), surviveP90: pct(ipo.map((r) => r.survivalP), 0.9), surviveMax: Math.max(...ipo.map((r) => r.survivalP)),
    completed: mean(ipo.map((r) => (r.completed ? 1 : 0))), deaths: mean(ipo.map((r) => r.meanDeaths)),
    minutes: median(ipo.map((r) => r.minutes)), minutesP10: pct(ipo.map((r) => r.minutes), 0.1), minutesP90: pct(ipo.map((r) => r.minutes), 0.9),
    coverage: mean(ipo.map((r) => r.coverage)), cull: mean(ipo.map((r) => r.cull)), scattered: mean(ipo.map((r) => r.scattered)), withYou: mean(ipo.map((r) => r.withYou)),
    breakages: mean(ipo.map((r) => r.breakages)), loose: mean(ipo.map((r) => r.loose)),
    exhibits: mean(built.map((r) => r.exhibits)), stations: mean(built.map((r) => r.stations)), tunnels: mean(built.map((r) => r.tunnels)), walls: mean(built.map((r) => r.walls)), wires: mean(built.map((r) => r.wires)),
    risk: mean(built.map((r) => r.risk)), thrill: mean(built.map((r) => r.thrill)), safety: mean(built.map((r) => r.safety)), learned: mean(built.map((r) => r.learned)),
    apex: Object.entries(built.reduce((o, r) => ((o[r.apex] = (o[r.apex] || 0) + 1), o), {})).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${P(n / built.length)}`).join(', '),
    shapes, entropy, topArch: topArch[0], topArchShare: ipo.length ? topArch[1] / ipo.length : NaN, archCount: Object.keys(arch).length,
  };
}

// Splits the seeds across child processes (plain node, no install) and gathers the records.
function runParallel(builder, workers) {
  const { fork } = require('child_process');
  const chunk = Math.ceil(RUNS / workers), jobs = [];
  for (let w = 0; w < workers; w++) {
    const first = FIRST + w * chunk, runs = Math.min(chunk, FIRST + RUNS - first);
    if (runs <= 0) continue;
    jobs.push(new Promise((resolve, reject) => {
      const child = fork(__filename, ['--child', '1', '--rules', R.version, '--builder', builder, '--first', String(first), '--runs', String(runs), '--replays', String(REPLAYS)]);
      child.on('message', resolve); child.on('error', reject);
      child.on('exit', (code) => { if (code) reject(new Error(`worker exited ${code}`)); });
    }));
  }
  return Promise.all(jobs).then((parts) => parts.flat().sort((a, b) => a.seed - b.seed));
}

async function main() {
  if (args.child) {
    const recs = []; for (let s = FIRST; s < FIRST + RUNS; s++) recs.push(runOne(args.builder, s));
    process.send(recs, () => process.exit(0)); return;
  }
  const t0 = Date.now(); const all = {};
  const workers = +(args.workers || require('os').cpus().length);
  for (const b of BUILDERS) {
    const recs = await runParallel(b, workers);
    all[b] = { recs, sum: summarize(b, recs) };
    process.stderr.write(`${b}: ${RUNS} runs in ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
  }
  const S = BUILDERS.map((b) => all[b].sum);
  const row = (label, fn) => `| ${label} | ${S.map(fn).join(' | ')} |`;
  const lines = [];
  lines.push(`Rules ${R.version}, ${RUNS} seeded runs per builder (seeds ${FIRST}-${FIRST + RUNS - 1}), IPO gate $${R.ipoGate}M, ${REPLAYS} replays per breach level.`);
  lines.push('');
  lines.push(`| Measure | ${S.map((s) => s.name).join(' | ')} |`);
  lines.push(`|---|${S.map(() => '---').join('|')}|`);
  lines.push(row('Parks built within the rules', (s) => `${s.built}/${s.runs}`));
  lines.push(row('Reached the IPO', (s) => P(s.ipoShare)));
  lines.push(row('Valuation, median of built parks ($M)', (s) => f0(s.valueMedian)));
  lines.push(row('Valuation, median of IPO parks ($M)', (s) => f0(s.valueIpoMedian)));
  lines.push(row('Contain ending unlocked (of all runs)', (s) => P(s.containShare)));
  lines.push(row('Breach survived clean, one play per run', (s) => P(s.surviveRun)));
  lines.push(row('Breach survived clean, mean over replays', (s) => P(s.surviveP)));
  lines.push(row('Survival of the median build / 90th pct / best', (s) => `${P(s.surviveMedian)} / ${P(s.surviveP90)} / ${P(s.surviveMax)}`));
  lines.push(row('IPO builds that survive 75% or more', (s) => P(s.safeShare)));
  lines.push(row('Breach survival if every built park were breached', (s) => P(s.surviveForced)));
  lines.push(row('Breach completed with reloads', (s) => P(s.completed)));
  lines.push(row('Deaths (reloads) per breach, mean', (s) => f1(s.deaths)));
  lines.push(row('Breach minutes, median (p10-p90)', (s) => `${f0(s.minutes)} (${f0(s.minutesP10)}-${f0(s.minutesP90)})`));
  lines.push(row('Public area walked in the breach', (s) => P(s.coverage)));
  lines.push(row('Cull / scattered / with you at start', (s) => `${f1(s.cull)} / ${f1(s.scattered)} / ${f1(s.withYou)}`));
  lines.push(row('Breakages / loose animals', (s) => `${f1(s.breakages)} / ${f1(s.loose)}`));
  lines.push(row('Exhibits / stations / tunnels', (s) => `${f1(s.exhibits)} / ${f1(s.stations)} / ${f1(s.tunnels)}`));
  lines.push(row('Wall pens / wire pens', (s) => `${f1(s.walls)} / ${f1(s.wires)}`));
  lines.push(row('Risk score / animals that learned the way out', (s) => `${f1(s.risk)} / ${f1(s.learned)}`));
  lines.push(row('Thrill / safety', (s) => `${f0(s.thrill)} / ${f0(s.safety)}`));
  lines.push(row('Apex species', (s) => s.apex));
  const classes = [...new Set(S.flatMap((s) => Object.keys(s.shapes)))].sort();
  for (const c of classes) lines.push(row(`Shape ${c}`, (s) => P((s.shapes[c] || 0) / s.built)));
  lines.push(row('Shape entropy (bits, max 2.58)', (s) => s.entropy.toFixed(2)));
  lines.push(row('Archetypes among IPO parks / top archetype share', (s) => `${s.archCount} / ${P(s.topArchShare)}`));
  lines.push(row('Top archetype', (s) => s.topArch));
  for (const name of BUILDERS.filter((b) => b.startsWith('twist'))) {
    const tw = all[name].sum;
    const dominant = tw.surviveMedian >= 0.75 || tw.topArchShare > 0.5;
    lines.push('');
    lines.push(`Dominance test (fixed before the first run): the twist-aware builder found a dominant build if its median build survives 75% or more of breaches, or one archetype is more than half its IPO parks.`);
    lines.push(`${name}: median build survival ${P(tw.surviveMedian)}; top archetype ${tw.topArch} at ${P(tw.topArchShare)}. Verdict: ${dominant ? 'DOMINANT BUILD FOUND' : 'no dominant build'}.`);
  }
  console.log(lines.join('\n'));
  if (args.json) require('fs').writeFileSync(args.json, JSON.stringify(Object.fromEntries(BUILDERS.map((b) => [b, all[b]])), null, 0));
  process.stderr.write(`total ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
}

if (require.main === module) main();
module.exports = { runOne, summarize, archetype };
