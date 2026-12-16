'use strict';
// node sim/seatc-run.js [rulesVersion] [seeds] [finalTrials]
// Plays every seed with every builder in parallel workers, then prints the results tables.
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const os = require('os');
const fs = require('fs');
const path = require('path');

const BUILDERS = ['random', 'greedy', 'twist', 'careful'];

function runSeed(seed, version, finalTrials) {
  const { getRules } = require('./rules');
  const { makeWorld, shapeOf, risk } = require('./park');
  const B = require('./builders');
  const R = getRules(version);
  const world = makeWorld(seed, R);
  const finals = [...Array(finalTrials).keys()].map((i) => 1 + i);
  const out = { seed, offer: world.offer, builders: {} };
  const describe = (g, e, extra) => {
    const sh = shapeOf(e.park, R);
    const head = e.park.pens[e.rating.headliner].sp;
    return { ...extra, valid: true, shape: sh.shape, share: sh.share, elong: sh.elong, head, pens: g.pens.length,
      species: g.pens.map((p) => p.sp), fences: g.pens.map((p) => p.fence), views: g.pens.map((p) => p.view),
      inspects: g.pens.filter((p) => p.inspect).length, vip: !!g.vip, hires: g.hires, risk: risk(g), stations: e.park.stations.length,
      tunnels: e.park.tunnels.length, routeTiles: e.park.routeTiles.length, bunkerHead: Math.hypot(e.park.bunker.x - (e.park.pens[e.rating.headliner].x + 1.5), e.park.bunker.y - (e.park.pens[e.rating.headliner].y + 1.5)),
      thrill: e.rating.thrill, fear: e.rating.fear, guests: e.rating.guests, capex: e.park.capex,
      vMean: e.vMean, pIPO: e.pIPO, pSurv: e.pSurv, pJoint: e.pJoint, pContainEl: e.pContainEl, pContain: e.pContain, founder: e.founder,
      minutes: e.minutes, coverage: e.coverage, startDetail: e.startDetail, cull: e.cull, saves: e.saves, fights: e.fights, tiles: e.tiles,
      forcedSurv: e.forced ? e.forced.pSurv : null, reloads: e.reloads, within3: e.within3, allMinutes: e.allMinutes, genome: g };
  };
  for (const b of BUILDERS) {
    let g = null, extra = {};
    if (b === 'random') g = B.buildRandom(world, R);
    else if (b === 'greedy') g = B.buildGreedy(world, R);
    else if (b === 'careful') g = B.buildCareful(world, R);
    else { const r = B.buildTwistAware(world, R); if (r) { g = r.g; extra.frontier = r.frontier; } }
    if (!g) { out.builders[b] = { valid: false }; continue; }
    const e = B.evaluate(g, world, R, finals, true);
    e.forced = B.evaluate(g, world, R, finals, true, true);
    out.builders[b] = describe(g, e, extra);
  }
  return out;
}

if (!isMainThread) {
  const { seeds, version, finalTrials } = workerData;
  for (const s of seeds) parentPort.postMessage(runSeed(s, version, finalTrials));
  parentPort.postMessage('done');
} else if (require.main === module) {
  const version = process.argv[2] || 'v1';
  const nSeeds = +(process.argv[3] || 500);
  const finalTrials = +(process.argv[4] || 200);
  const nWorkers = Math.min(os.cpus().length, 8);
  const all = [];
  const t0 = Date.now();
  let done = 0;
  const seedsFor = (k) => [...Array(nSeeds).keys()].map((i) => i + 1).filter((s) => s % nWorkers === k);
  for (let k = 0; k < nWorkers; k++) {
    const wk = new Worker(__filename, { workerData: { seeds: seedsFor(k), version, finalTrials } });
    wk.on('message', (m) => {
      if (m === 'done') { if (++done === nWorkers) finish(); return; }
      all.push(m);
      if (all.length % 50 === 0) process.stderr.write(`${all.length}/${nSeeds} seeds, ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
    });
    wk.on('error', (e) => { console.error(e); process.exit(1); });
  }
  function finish() {
    all.sort((a, b) => a.seed - b.seed);
    const dir = path.join(__dirname, 'out');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${version}.json`), JSON.stringify({ version, nSeeds, finalTrials, seconds: (Date.now() - t0) / 1000, runs: all }));
    const report = require('./report').report(version, all, finalTrials);
    fs.writeFileSync(path.join(dir, `${version}.md`), report);
    console.log(report);
    console.error(`wall time ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
}

module.exports = { runSeed };
