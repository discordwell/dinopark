'use strict';
// node sim/examples.js [version] [seed] [trials]
// Renders the careful, thrill-seeker (greedy) and twist-aware parks of one seed as ASCII maps with their
// ratings, then the breach level the generator makes from each, then a beat trace for the paper playtest.
const { getRules } = require('./rules');
const { makeWorld, materialize, rate, operate, shapeOf, penCenterTile, risk } = require('./park');
const { generateBreachLevel, playBreach, staticLevel } = require('./breach');
const { evaluate } = require('./builders');
const { rngFor } = require('./rng');

const version = process.argv[2] || 'v14';
const seed = +(process.argv[3] || 3);
const trials = +(process.argv[4] || 200);
const R = getRules(version);
const data = require(`./out/${version}.json`);
const run = data.runs.find((r) => r.seed === seed);
const world = makeWorld(seed, R);
const CODE = { rex: 'T', allo: 'A', raptor: 'R', dilo: 'D', compy: 'C', trike: 'H', brachio: 'L' };
const NAME = { rex: 'Tyrannosaurus', allo: 'Allosaurus', raptor: 'Velociraptor', dilo: 'Dilophosaurus', compy: 'Compsognathus', trike: 'Triceratops', brachio: 'Brachiosaurus' };
const VIEW = { O: 'o', R: 'r', D: 'd' };

function drawMap(park, overlay) {
  const { w, h, occ, g } = park;
  const grid = [];
  for (let y = 0; y < h; y++) { const row = []; for (let x = 0; x < w; x++) row.push('.'); grid.push(row); }
  for (let t = 0; t < w * h; t++) {
    const x = t % w, y = (t / w) | 0, o = occ[t];
    if (o === -2) grid[y][x] = '#';
    else if (o === -3) grid[y][x] = 'V';
    else if (o >= 0) grid[y][x] = CODE[g.pens[o].sp];
  }
  for (const t of park.routeTiles) grid[(t / w) | 0][t % w] = ':';
  for (const ex of park.exhibits) grid[(ex.anchor / w) | 0][ex.anchor % w] = VIEW[g.pens[ex.pen].view];
  for (const s of park.stations) grid[(s / w) | 0][s % w] = '$';
  grid[g.bunker.y][g.bunker.x] = 'X';
  grid[g.strong.y][g.strong.x] = 'S';
  if (overlay) for (const [t, ch] of overlay) grid[(t / w) | 0][t % w] = ch;
  return grid.map((r) => '    ' + r.join('')).join('\n');
}

function describePark(label, b) {
  const rec = run.builders[b];
  const g = rec.genome;
  const park = materialize(g, world, R);
  const rating = rate(park, R);
  const e = evaluate(g, world, R, [...Array(trials).keys()].map((i) => 1 + i), true);
  const sh = shapeOf(park, R);
  const out = [];
  out.push(`### ${label} (seed ${seed}, rules ${version})`);
  out.push('');
  out.push('```');
  out.push(drawMap(park));
  out.push('```');
  out.push('');
  out.push('| Pen | Species | Fence | Viewing point | Walked in | Exhibit thrill |');
  out.push('|---|---|---|---|---|---|');
  g.order.forEach((pi, k) => {
    const p = g.pens[pi];
    out.push(`| ${k + 1} | ${CODE[p.sp]} ${NAME[p.sp]} | ${R.fences[p.fence].name} | ${R.views[p.view].name} | ${p.inspect ? 'yes' : 'no'} | ${rating.exThrill[pi].toFixed(1)} |`);
  });
  out.push('');
  const tunnels = park.tunnels.map((t) => `${CODE[g.pens[t.a].sp]}-${CODE[g.pens[t.b].sp]} (${t.len * 50} m)`).join(', ') || 'none';
  out.push(`Shape ${sh.shape} (box ${(sh.share * 100).toFixed(0)}% of the island, long/short axis ${sh.elong.toFixed(1)}). Route ${park.routeTiles.length} tiles (${(park.routeTiles.length * 50 / 1000).toFixed(2)} km). Stations ${park.stations.length}. Tunnels: ${tunnels}. Risk ${risk(g)}${g.vip ? ' (includes the VIP tour)' : ''}.`);
  out.push(`Thrill ${rating.thrill.toFixed(1)} (pacing x${rating.pacing.toFixed(2)}), Fear ${rating.fear.toFixed(1)} (fit ${rating.fit.toFixed(2)}), guests ${rating.guests.toFixed(0)}/day, ticket $${rating.ticket.toFixed(0)}, revenue $${rating.revenue.toFixed(0)}M/yr, upkeep $${rating.opex.toFixed(0)}M/yr, headliner x${rating.mult.toFixed(2)}, budget $${park.budget}M, spent $${park.capex.toFixed(0)}M.`);
  out.push(`Measured over ${trials} trials: valuation mean $${e.vMean.toFixed(0)}M, IPO ${(e.pIPO * 100).toFixed(0)}%, contain offered ${(e.pContainEl * 100).toFixed(0)}% of IPOs, clean breach survival ${(e.pSurv * 100).toFixed(0)}%, reloads ${e.reloads.toFixed(2)}, breach ${e.minutes.toFixed(0)} min clean.`);
  out.push('');
  return { park, rating, e, g, out };
}

function describeLevel(label, P) {
  const { park, rating, g } = P;
  const out = [];
  // loose odds across trials, and one representative trace (the first trial that reaches the IPO)
  const looseCount = new Array(g.pens.length).fill(0);
  let n = 0, rep = null;
  let mins = 0, surv = 0, cov = 0, k = 0;
  for (let t = 1; t <= trials; t++) {
    const ops = operate(park, rating, R, rngFor('trial', seed, t));
    if (ops.valuation < R.econ.ipoGate) continue;
    const level = generateBreachLevel(park, rating, ops, rngFor('levelseed', seed, t)(), R);
    n++; level.loose.forEach((l, i) => { if (l) looseCount[i]++; });
    const trace = [];
    const res = playBreach(level, R, rngFor('walk', seed, t), ops.valuation >= R.econ.containLine, trace);
    if (res.survived) { surv++; mins += res.minutes; cov += res.coverage; k++; }
    if (!rep && res.survived) rep = { t, level, trace, res };
  }
  if (!rep) { out.push(`No IPO trial for ${label}.`); return { out }; }
  const L = rep.level, w = park.w;
  // objective order in the representative trial
  const order = rep.trace.filter((e) => e.type === 'repaired').map((e) => e.pen);
  const overlay = [];
  const walked = new Set();
  // replay path tiles from trace positions is coarse; mark objectives and waiting members instead
  order.forEach((pi, i) => { const c = penCenterTile(g.pens[pi], R); overlay.push([c.y * w + c.x, String(i + 1)]); });
  out.push(`Restoration order in trial ${rep.t} (route pen numbers): ${order.map((pi) => g.order.indexOf(pi) + 1).join(' > ')} > strongpoint.`);
  for (const [s] of L.waiting) overlay.push([s, '@']);
  void walked;
  out.push(`### Level from the ${label}`);
  out.push('');
  out.push('```');
  out.push(drawMap(park, overlay));
  out.push('```');
  out.push('');
  out.push(`Numbers are the keeper rooms in the order the scripted player restored them in trial ${rep.t}; @ marks a station where scattered members wait.`);
  out.push('');
  out.push('| Pen | Loose in the breach (share of IPO trials) | Why |');
  out.push('|---|---|---|');
  g.order.forEach((i, k) => {
    const p = g.pens[i];
    const s = R.species[p.sp], hold = R.fences[p.fence].breachHold;
    const why = i === L.head ? 'headliner: breaks into the bunker and stalks' : hold < s.strength ? `${R.fences[p.fence].name} cannot hold strength ${s.strength}` : hold === s.strength ? `${R.fences[p.fence].name} only just holds; fails 1 in 4, or on an unfound fault` : 'held unless an unfound fault';
    out.push(`| ${k + 1} ${CODE[p.sp]} ${NAME[p.sp]} | ${((looseCount[i] / n) * 100).toFixed(0)}% | ${why} |`);
  });
  out.push('');
  out.push(`Headliner ${NAME[L.headSp]}: stalks at ${(L.stalker * 100).toFixed(2)}% per 50 m above ground. Cull ${L.cull}. Detail: 6 - ${L.cull} culled = ${6 - L.cull}; with you ${L.startDetail}, scattered ${L.posted} (waiting at ${[...L.waiting.entries()].map(([s, m]) => `station (${s % w},${(s / w) | 0}) x${m}`).join(', ') || 'nowhere'}).`);
  out.push(`Objectives: restore ${L.breakages.length} keeper rooms, then reach the strongpoint at (${g.strong.x},${g.strong.y}). Start at the bunker (${g.bunker.x},${g.bunker.y}).`);
  out.push(`Measured over the IPO trials: clean survival ${((surv / n) * 100).toFixed(0)}%, ${(mins / Math.max(1, k)).toFixed(0)} min for a clean run, ${((cov / Math.max(1, k)) * 100).toFixed(0)}% of the route walked.`);
  out.push('');
  return { out, rep };
}

const lines = [];
const parks = {};
for (const [b, label] of [['careful', 'careful first-timer'], ['greedy', 'thrill-seeker'], ['twist', 'twist-knower']]) {
  parks[b] = describePark(`The ${label}'s park`, b);
  lines.push(...parks[b].out);
}
const levels = {};
for (const [b, label] of [['careful', 'careful first-timer'], ['greedy', 'thrill-seeker'], ['twist', 'twist-knower']]) {
  levels[b] = describeLevel(label, parks[b]);
  lines.push(...levels[b].out);
}
// Paper playtest skeleton: the thrill-seeker's first beats.
const rep = levels.greedy.rep;
if (rep) {
  lines.push(`### Beat trace, thrill-seeker, trial ${rep.t}`);
  lines.push('');
  lines.push('| Tiles walked | Beat | At | Detail | Shells | Darts | By |');
  lines.push('|---|---|---|---|---|---|---|');
  const WORD = { start: 'leave the bunker', save: 'a member takes a lethal hit', death: 'death', fight: 'fodder fight, won', 'dry-fight': 'fight with empty guns, won',
    'dart-stop': 'dart stops a charge', resupply: 'station locker', pickup: 'scattered members found', 'repair-start': 'enter keeper room', repaired: 'keeper room restored',
    strongpoint: 'strongpoint door', contained: 'contain hold survived', escaped: 'contain hold failed, escape', reload: 'reload' };
  for (const e of rep.trace) {
    if (e.type === 'resupply' && !e.takeS && !e.takeD) continue;
    lines.push(`| ${e.tiles} | ${WORD[e.type] || e.type}${e.pen !== undefined ? ' pen ' + (parks.greedy.g.order.indexOf(e.pen) + 1) : ''}${e.m ? ' x' + e.m : ''} | (${e.tile % world.w},${(e.tile / world.w) | 0}) | ${e.d} | ${e.shells} | ${e.darts} | ${e.by ? NAME[e.by] : ''} |`);
  }
}
console.log(lines.join('\n'));
