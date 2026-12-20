'use strict';
// node sim/examples.js [--rules v2] [--seed N]
// Builds the three example parks of design.md section 4 on one island, prints each as an ASCII map
// with its ratings, then prints the breach level the generator makes from it (section 5).
const { getRules } = require('./rules');
const { generateMap, runOps, expectedOps, cellToBox } = require('./park');
const { generateBreachLevel, playBreach, apexOf, coverage, describe } = require('./breach');
const B = require('./builders');

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]]] : a), []));
const R = getRules(args.rules || 'v2');
const SEED = +(args.seed || 7);

function draw(park) {
  const { W, H } = R, g = [];
  for (let y = 0; y < H; y++) { g.push([]); for (let x = 0; x < W; x++) g[y].push(park.map.water[y * W + x] ? '~' : '.'); }
  const put = (c, ch) => { g[Math.floor(c / W)][c % W] = ch; };
  for (const p of park.pens) {
    const f = R.FENCES[p.fence].key, k = R.SPECIES[p.sp].key;
    for (const c of p.cells) { const x = c % W, y = Math.floor(c / W); const edge = x === p.x || y === p.y || x === p.x + p.s - 1 || y === p.y + p.s - 1; put(c, edge ? f : k); }
    put(p.gate, 'G');
  }
  for (let c = 0; c < W * H; c++) if (park.isRoute[c]) put(c, '#');
  for (const v of park.vps) put(v.cell, { overlook: 'O', window: 'W', deck: 'F' }[v.type]);
  put(park.vc, '@'); put(park.lab, 'L'); put(park.bunker, 'B'); put(park.strongpoint, 'X');
  for (const s of park.stations) put(s, 'S');
  return g.map((r) => r.join('')).join('\n');
}

const f0 = (x) => x.toFixed(0), f1 = (x) => x.toFixed(1);

function report(label, park) {
  const ops = runOps(park, SEED), exp = expectedOps(park), r = park.ratings;
  const out = [];
  out.push(`### ${label}`);
  out.push('```');
  out.push(draw(park));
  out.push('```');
  const exhibits = park.pens.map((p) => {
    const row = r.perVp.find((v) => v.id === p.vp);
    return `${R.SPECIES[p.sp].name} (${p.fence}, ${p.view}${p.roomy ? ', roomy' : ''}${p.hasTunnel ? ', tunnel' : ''}${p.inspect ? ', inspected' : ''}): thrill ${f1(row.thrill)}, ${f0(row.guests)} guests/day${r.prey[p.i] ? ', predator-prey bonus' : ''}${row.buildUp ? ', build-up bonus' : ''}`;
  });
  out.push(`Exhibits: ${exhibits.join('; ')}.`);
  out.push('');
  out.push(`| Rating | Value |`);
  out.push(`|---|---|`);
  out.push(`| Thrill | ${f1(r.thrill)} |`);
  out.push(`| Safety | ${f0(r.safety)} (comfort ${r.comfort.toFixed(2)}) |`);
  out.push(`| Guests per day | ${f0(r.guests)} (drawn ${f0(r.demand)}, route carries ${f0(r.capacity)}) |`);
  out.push(`| Ticket | $${f0(r.ticket)} |`);
  out.push(`| Revenue, upkeep per day | $${f0(r.revenue)}k, $${f0(r.upkeep)}k |`);
  out.push(`| Profit per year | $${f1(r.profit)}M |`);
  out.push(`| Multiple | ${f1(r.multiple)} (risk ${park.risk}) |`);
  out.push(`| Build cost, cash left | $${f1(park.cost)}M, $${f1(park.cash)}M |`);
  out.push(`| Stations, tunnels, route cells | ${park.stations.length}, ${park.tunnels.length}, ${park.routeCells} |`);
  out.push(`| Expected valuation | $${f0(exp.value)}M |`);
  out.push(`| Operations (seed ${SEED}) | ${ops.log.map((l) => `day ${l.day} ${l.sp} ${l.lethal ? 'killed' : 'stunned'} (${l.injuries} hurt)`).join('; ')} |`);
  out.push(`| IPO valuation | $${f0(ops.value)}M: ${ops.value >= R.ipoGate * R.strongIpo ? 'strong IPO, contain unlocked' : ops.value >= R.ipoGate ? 'IPO' : 'below the gate'} |`);
  out.push(`| Shape | ${park.shape.cls} |`);
  out.push('');
  park.learned = ops.wise;
  const level = generateBreachLevel(park, park.risk, SEED);
  const apex = park.pens[level.apex];
  out.push(`Breach level: the ${R.SPECIES[apex.sp].name} breaks into the bunker (bunker ${cellToBox(R, park.bunker, apex) * R.CELL_M} m from its pen). Cull ${level.cull}, scattered ${level.scattered}, with you ${level.withYou}.`);
  out.push(`Members waiting: ${[...level.memberAt.entries()].map(([c, n]) => `${n} at ${describe(park, c)}`).join(', ') || 'none'}.`);
  out.push(`Animals: ${park.pens.map((p) => `${p.sp} ${level.states[p.i]}${ops.wise.has(p.i) ? ' (learned the way out)' : ''}`).join(', ')}.`);
  out.push(`Breakages in thrill order: ${level.gates.map((g) => (g.relay ? `relay at the ${describe(park, g.cell)}` : `${park.pens[g.pen].sp} gate (${g.state}${park.pens[g.pen].hasTunnel ? ', tunnel' : ''})`)).join('; ')}.`);
  const sites = level.threats.filter((t) => t.mode === 'site').reduce((s, t) => s + t.n, 0);
  out.push(`Spawns: apex hunting from the bunker; hatchery pack of ${R.hatchery.pack} at the lab; ${sites} scavengers at ${level.threats.filter((t) => t.mode === 'site').length} viewing points; density factor ${level.density.toFixed(2)} over ${level.walkCells} walkable cells.`);
  let clean = 0, mins = [], deaths = 0;
  const N = 200;
  for (let j = 0; j < N; j++) { const o = playBreach(level, 50000 + j); clean += o.clean ? 1 : 0; mins.push(o.minutes); deaths += o.deaths; }
  mins.sort((a, b) => a - b);
  out.push(`Planned tour ${f0(level.estimate.meters)} m, ${f0(level.estimate.minutes)} minutes before fights and reloads. Over ${N} scripted plays: clean ${f0(100 * clean / N)}%, median ${f0(mins[N >> 1])} minutes, ${(deaths / N).toFixed(1)} reloads.`);
  const trace = playBreach(level, SEED, { trace: true });
  out.push(`Public area walked in the traced play: ${f0(100 * coverage(park, trace.stats.cells))}%.`);
  out.push('');
  return { text: out.join('\n'), trace, level };
}

// The careful first-timer keeps guests in the comfort band, keeps carnivores off wire and stays out of
// the pens. If that misses the gate, the bridge round grants one more operations day to rebuild (no new money), and the
// bankers ask for the founder in the pens: the player then accepts personal risk but keeps the fences.
function carefulWithBridge(map) {
  const first = B.carefulBuilder(R, map, SEED);
  if (expectedOps(first).value >= R.ipoGate * 1.05) return { first, final: first, bridged: false };
  const RB = R;
  const fences = first.genome.exhibits.map((e) => e.fence);
  const score = (p) => {
    let v = expectedOps(p).searchValue;
    if (p.ratings.safety < R.comfortLow + 5) v -= 10 * (R.comfortLow + 5 - p.ratings.safety);
    for (const e of p.pens) if (R.SPECIES[e.sp].carnivore && e.fence === 'wire') v -= 40;
    if (p.genome.ops !== 'stun') v -= 30;
    p.genome.exhibits.forEach((e, i) => { if (e.fence !== fences[i]) v -= 5; });
    return v;
  };
  const final = B.climb(RB, map, SEED, 'bridge', score, { restarts: 1, iters: 800, temp: 10, polish: 3 }, [first.genome]) || first;
  return { first, final, bridged: true };
}

function main() {
  const map = generateMap(R, SEED);
  if (args.only === 'greedy') { console.log(report(`The thrill-seeker on island ${SEED}`, B.greedyBuilder(R, map, SEED)).text); return; }
  const careful = carefulWithBridge(map);
  if (careful.bridged) {
    const e = expectedOps(careful.first), p = careful.first;
    console.log(`The careful first-timer's first park: expected valuation $${f0(e.value)}M against a $${R.ipoGate}M gate, risk ${p.risk}, thrill ${f1(p.ratings.thrill)}, safety ${f0(p.ratings.safety)}. It misses the gate and takes the bridge round.`);
    console.log('');
  }
  const parks = [
    ['The careful first-timer' + (careful.bridged ? ', after the bridge round' : ''), careful.final],
    ['The thrill-seeker', B.greedyBuilder(R, map, SEED)],
    ['The player who knows the twist', B.twistBuilder(R, map, SEED)],
  ];
  console.log(`Rules ${R.version}, island seed ${SEED}. Legend: @ visitor center, L lab, B bunker, X strongpoint, S station, # route, O overlook, W window, F feeding deck, G keeper gate, pen border : wire + electric = wall, pen interior letter = species (t rex, r raptor, d dilo, c compy, k trike, b brachio), ~ water.\n`);
  let thrillTrace = null;
  for (const [label, park] of parks) {
    const { text, trace } = report(label, park);
    console.log(text);
    if (label === 'The thrill-seeker') thrillTrace = trace;
  }
  if (args.trace) { console.log('### Traced play of the thrill-seeker breach'); console.log('```'); console.log(thrillTrace.stats.log.join('\n')); console.log('```'); }
}

main();
