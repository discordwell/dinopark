'use strict';
// node sim/extras.js [version] [trials]
// Extra measurements on the picks in out/<version>.json, for design.md and results.md:
//  1. operations: incidents per run, the share of incidents where lethal is the cheaper call, reputation;
//  2. the bridge round: chance to reach the IPO within two operations windows on the same park;
//  3. the paper-playtest beat: how often the first lethal hit lands with empty guns, under these rules and
//     under the same rules without the keeper-room locker (the v15 fix), on the same parks.
const { getRules, merge } = require('./rules');
const { makeWorld, materialize, rate, operate } = require('./park');
const { generateBreachLevel, playBreach } = require('./breach');
const { rngFor } = require('./rng');

const version = process.argv[2] || 'v18';
const T = +(process.argv[3] || 60);
const data = require(`./out/${version}.json`);
const BUILDERS = [['greedy', 'Greedy'], ['careful', 'Careful'], ['twist', 'Twist-aware']];
const pct = (x) => `${(x * 100).toFixed(1)}%`;

function opsStats(R, b) {
  let runs = 0, inc = 0, kills = 0, rep = 0, bridge = 0, seeds = 0;
  for (const r of data.runs) {
    const rec = r.builders[b];
    if (!rec.valid) continue;
    const world = makeWorld(r.seed, R), park = materialize(rec.genome, world, R), rating = rate(park, R);
    for (let t = 1; t <= T; t++) {
      const o = operate(park, rating, R, rngFor('trial', r.seed, t));
      runs++; inc += o.incidents; kills += o.kills; rep += o.rep;
    }
    seeds++; bridge += 1 - (1 - rec.pIPO) ** 2;
  }
  return { inc: inc / runs, lethal: kills / inc, rep: rep / runs, ipo1: data.runs.reduce((s, r) => s + (r.builders[b].valid ? r.builders[b].pIPO : 0), 0) / seeds, bridge: bridge / seeds };
}

function firstHit(R, b) {
  let runs = 0, dry = 0;
  for (const r of data.runs) {
    const rec = r.builders[b];
    if (!rec.valid) continue;
    const world = makeWorld(r.seed, R), park = materialize(rec.genome, world, R), rating = rate(park, R);
    for (let t = 1; t <= T; t++) {
      const ops = operate(park, rating, R, rngFor('trial', r.seed, t));
      if (ops.valuation < R.econ.ipoGate) continue;
      const level = generateBreachLevel(park, rating, ops, rngFor('levelseed', r.seed, t)(), R);
      const tr = [];
      playBreach(level, R, rngFor('walk', r.seed, t), false, tr);
      runs++;
      const hit = tr.find((e) => e.type === 'save' || e.type === 'death');
      if (hit && hit.shells === 0) dry++;
    }
  }
  return dry / runs;
}

const R = getRules(version), C = merge(R, { breach: { keeperLocker: 0 } });
const out = [`## Extra measurements, rules ${version}, ${data.runs.length} seeds x ${T} trials per pick`, ''];
out.push('| Builder | Incidents per operations | Lethal is the cheaper call | Mean reputation | IPO, first attempt | IPO within the bridge round (d) |');
out.push('|---|---|---|---|---|---|');
for (const [b, name] of BUILDERS) {
  const s = opsStats(R, b);
  out.push(`| ${name} | ${s.inc.toFixed(2)} | ${pct(s.lethal)} | ${s.rep.toFixed(3)} | ${pct(s.ipo1)} | ${pct(s.bridge)} |`);
}
out.push('');
out.push('The bridge-round column is derived: 1 - (1 - p)^2 per seed, where p is the measured first-attempt IPO share, assuming the second window is independent and the park is unchanged.');
out.push('');
out.push(`| Builder | First lethal hit lands with empty guns, rules ${version} | Same parks and rules without the keeper-room locker |`);
out.push('|---|---|---|');
for (const [b, name] of BUILDERS) out.push(`| ${name} | ${pct(firstHit(R, b))} | ${pct(firstHit(C, b))} |`);
console.log(out.join('\n'));
