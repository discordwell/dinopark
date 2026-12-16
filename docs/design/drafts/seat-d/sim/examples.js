'use strict';
// node sim/examples.js [--seed 12] [--tables]
// Prints the three example parks for design.md (careful first-timer, thrill-seeker = greedy, twist-knower = aware),
// their ratings, the level the generator makes from each, and the rule tables straight from rules.js.
const R = require('./rules');
const { makeIsland, rngFor, xy, W, H, idx, cheb } = require('./world');
const { renderPark, SP_CHAR } = require('./park');
const { viewsOf, exhibitThrill, ratings, runOps, escapeChance, responseSeconds } = require('./economy');
const { generateBreachLevel, playBreach, riskOf } = require('./breach');
const Bd = require('./builders');

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const f1 = (x) => x.toFixed(1); const f0 = (x) => x.toFixed(0); const pct = (x) => `${(100 * x).toFixed(0)}%`;
const tile = (t) => { const [x, y] = xy(t); return `${String.fromCharCode(65 + x)}${y}`; };

function tables() {
  console.log('### Species\n');
  console.log('| Species | Danger | Appeal | Cost $M | Upkeep $M/day | Pen (tiles) | Home | Breach role | Rounds to drive off | Darts to sleep | Lethal-hit chance armed / unarmed |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const [k, s] of Object.entries(R.SPECIES)) {
    console.log(`| ${s.name} | ${s.d} | ${s.a} | ${s.cost} | ${s.upkeep} | ${s.dims.map((d) => d.join('x')).join(' or ')} | ${s.home} | ${s.kind} | ${s.rounds === 99 ? '-' : s.rounds} | ${s.darts} | ${s.pArmed} / ${s.pUnarmed} |`);
  }
  console.log('\n### Fences\n');
  console.log('| Fence | Strength (powered) | Holds with power out | View factor | Fear factor | $M per edge |');
  console.log('|---|---|---|---|---|---|');
  for (const fz of R.FENCES) console.log(`| ${fz.name} | ${fz.strength} | ${fz.holds ? 'yes, except a T. rex' : 'no'} | ${fz.view} | ${fz.fear} | ${fz.costPerEdge} |`);
  console.log('\nCOST', JSON.stringify(R.COST)); console.log('UPKEEP', JSON.stringify(R.UPKEEP)); console.log('ECON', JSON.stringify(R.ECON));
  console.log('OPS', JSON.stringify(R.OPS)); console.log('BREACH', JSON.stringify(R.BREACH));
}

function describePark(label, park, seed) {
  console.log(`\n## ${label}: ${Bd.signature(park)}, layout ${park.genome.layout}\n`);
  console.log('```'); console.log('   ' + Array.from({ length: W }, (_, x) => String.fromCharCode(65 + x)).join(''));
  renderPark(park).split('\n').forEach((r, y) => console.log(String(y).padStart(2) + ' ' + r)); console.log('```');
  const rr = ratings(park);
  console.log('\n| Pen | Species | Fence | Size | Home | Tunnel | Views (gap, fear) | Thrill | Escape/day | Response s | Risk acts |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const p of park.pens) {
    const v = viewsOf(park, p).slice(0, 2).map((x) => `${x.gap}, ${f1(x.fear)}`).join('; ');
    const acts = [p.inspect && 'inspect', p.post && 'post', p.platform && 'platform'].filter(Boolean).join(', ') || '-';
    console.log(`| ${p.id + 1} | ${R.SPECIES[p.sp].name} | ${R.FENCES[p.fence].name} | ${p.w}x${p.h}${p.big ? ' (big)' : ''} | ${p.home ? 'yes' : 'no'} | ${p.tunnel ? p.tunnelLen + ' tiles' : '-'} | ${v} | ${f1(exhibitThrill(park, p))} | ${pct(escapeChance(park, p, false))} | ${responseSeconds(park, p)} | ${acts} |`);
  }
  const runs = Array.from({ length: 40 }, (_, k) => runOps(park, rngFor('ex-ops', seed, k)));
  const mean = (f) => runs.reduce((a, o) => a + f(o), 0) / runs.length;
  console.log(`\nThrill ${f1(rr.thrill)}, safety rating ${f1(rr.safety)}, capacity ${f0(rr.capacity)} guests/day (route ${park.route.length} tiles), demand ${f0(rr.demand)}, guests ${f0(rr.guests)}, revenue $${rr.revenue.toFixed(3)}M/day, upkeep $${rr.upkeep.toFixed(3)}M/day, multiple ${rr.multiple}.`);
  console.log(`Stations ${park.stations.length} (regulation minimum ${park.minStations}). Bunker ${tile(park.bunker)} (${park.genome.bunker}). Strongpoint ${tile(park.strongpoint)}. Lab ${tile(park.lab)}. Visitor center ${tile(park.vc)}. Risk ${riskOf(park)}. Console ${park.console}.`);
  console.log(`Money: spend $${park.money.spend}M of $${park.money.budget}M (seed exhibit thrill ${park.money.seedThrill} -> Series A $${park.money.seriesA}M).`);
  console.log(`Operations over 40 seeded plays: valuation mean $${f0(mean((o) => o.V))}M, IPO ${pct(mean((o) => (o.V >= R.ECON.ipoGate ? 1 : 0)))}, incidents ${f1(mean((o) => o.incidents))}, guests hurt ${f1(mean((o) => o.hurt))} (drill ${f1(mean((o) => o.drillHurt))}), animals shot ${f1(mean((o) => o.kills))}.`);
  return mean((o) => o.V);
}

function describeLevel(label, park, seed, V) {
  const level = generateBreachLevel(park, riskOf(park), `example-${seed}`);
  const grid = renderPark(park).split('\n').map((r) => r.split(''));
  for (const p of level.packs) { const [x, y] = xy(p.tile); grid[y][x] = p.src === 'risk' ? 'x' : 'p'; }
  level.relays.forEach((r, i) => { const [x, y] = xy(r.tile); grid[y][x] = String.fromCharCode(97 + i); });
  for (const st of level.stations) if (st.members) { const [x, y] = xy(st.tile); grid[y][x] = 'M'; }
  console.log(`\n### Level from ${label}\n`);
  console.log('```'); console.log('   ' + Array.from({ length: W }, (_, x) => String.fromCharCode(65 + x)).join(''));
  grid.forEach((r, y) => console.log(String(y).padStart(2) + ' ' + r.join(''))); console.log('```');
  console.log(`Breaker: ${R.SPECIES[level.breaker.sp].name} from pen ${level.breaker.pen + 1}; returns every ${f1(level.stalkSec / 60)} min. Detail ${level.detail}, cull ${level.cull}${level.boltHole ? ' (bolt hole saved one)' : ''}, survivors ${level.survivors}, scattered ${level.scattered}, with you at the start ${level.withYou}.`);
  console.log(`Loose: ${level.loose.map((i) => `${i + 1} ${park.pens[i].sp}`).join(', ') || 'none'}. Held by walls: ${level.contained.map((i) => `${i + 1} ${park.pens[i].sp}`).join(', ') || 'none'}.`);
  console.log(`Breakages: ${level.relays.map((r, i) => `${String.fromCharCode(97 + i)}=${r.pen == null ? 'pad' : 'pen ' + (r.pen + 1)} ${r.where} ${tile(r.tile)}`).join('; ')}.`);
  console.log(`Packs: ${level.packs.map((p) => `${p.sp}@${tile(p.tile)}${p.src === 'risk' ? '(risk)' : ''}`).join(', ') || 'none'}. Wanderers: ${level.wanderers.map((w) => `${w.sp} (pen ${w.pen + 1})`).join(', ') || 'none'}. Usable tunnels: ${level.tunnels.map((t) => `pen ${t.pen + 1}`).join(', ') || 'none'}.`);
  console.log(`Stations: ${level.stations.map((s) => `${tile(s.tile)}${s.members ? ` (${s.members} waiting)` : ''}`).join(', ')}. Par ${f1(level.parMin)} min.`);
  const outs = Array.from({ length: 400 }, (_, k) => playBreach(level, rngFor('ex-play', seed, k), { containOffered: V >= R.ECON.containLine }));
  const m = (f) => outs.reduce((a, o) => a + f(o), 0) / outs.length;
  console.log(`Scripted player, 400 plays of this level: clean ${pct(m((o) => (o.clean ? 1 : 0)))}, finish ${pct(m((o) => (o.reached ? 1 : 0)))}, minutes ${f1(m((o) => o.minutes))}, fights ${f1(m((o) => o.fights))}, rescues ${f1(m((o) => o.saves))}, rescuers lost ${f1(m((o) => o.rescuersLost))}, deaths ${f1(m((o) => o.deaths))}; lethal hits by source: ${Object.keys(outs[0].hitsBy).map((k) => `${k} ${f1(m((o) => o.hitsBy[k]))}`).join(', ')}.`);
  // the scripted player's usual order: nearest breakage first, no fights
  let cur = level.start; const left = new Set(level.relays.map((r) => r.tile)); const order = [];
  while (left.size) { let bn = -1, bd = Infinity; for (const r of left) { const d = level.paths[cur].dist[r]; if (d < bd) { bd = d; bn = r; } } order.push(bn); left.delete(bn); cur = bn; }
  console.log(`Nearest-first order: bunker ${tile(level.start)} -> ${order.map((t) => String.fromCharCode(97 + level.relays.findIndex((r) => r.tile === t))).join(' -> ')} -> strongpoint ${tile(level.goal)}.`);
}

if (process.argv.includes('--tables')) { tables(); process.exit(0); }
const seed = +arg('--seed', 12);
const island = makeIsland(seed);
const careful = Bd.carefulBuilder(island, seed).park;
const greedy = Bd.greedyBuilder(island, seed).park;
const aware = Bd.awareBuilder(island, seed, greedy.genome).park;
console.log(`Seed ${seed}. Legend: ~ water, . open, " forest, ^ rock, # route, * viewing point, digits pens, V visitor center, L lab, S station, B bunker, H strongpoint.`);
console.log('Level maps add: lower-case letters breakages, p fodder pack, x risk pack, M station with waiting members.');
for (const [label, park, kind] of [['Careful first-timer', careful, 'careful'], ['Thrill-seeker', greedy, 'greedy'], ['Twist-knower', aware, 'aware']]) {
  const V = describePark(label, park, seed);
  describeLevel(label, park, seed, V);
  // the IPO check as run.js plays it (same seed stream) and, on a miss, the bridge round
  const played = runOps(park, rngFor('ops-final', seed));
  console.log(`\nPlayed IPO check (run.js stream): $${f0(played.V)}M, ${played.V >= R.ECON.ipoGate ? 'public' : 'missed'}.`);
  if (played.V < R.ECON.ipoGate) {
    const b = Bd.bridgeBuilder(kind, island, seed, park);
    if (b) {
      const o2 = runOps(b, rngFor('ops-bridge', seed), { attendance: R.ECON.bridgeAttendance });
      const br = Bd.evalBreach(b, seed, 8, 5, 'final');
      console.log(`Bridge round: rebuilt as ${Bd.signature(b)}, pens ${b.pens.map((p) => `${p.sp}/${R.FENCES[p.fence].name}`).join(', ')}, risk ${riskOf(b)}; valuation $${f0(o2.V)}M (${o2.V >= R.ECON.ipoGate ? 'public' : 'missed'}); breach clean ${pct(br.pSurvive)}, finish ${pct(br.pFinish)}, ${f1(br.minutes)} min.`);
      if (o2.V < R.ECON.ipoGate) { // missed twice: Series A restarts from its save, and this park goes forward
        const p2 = Bd.restartBuilder(kind, island, seed, greedy.genome);
        const o3 = runOps(p2, rngFor('ops-restart', seed));
        console.log(`Series A restart: played valuation $${f0(o3.V)}M (${o3.V >= R.ECON.ipoGate ? 'public' : 'missed'}).`);
        const V3 = describePark(`${label}, after the restart`, p2, seed);
        describeLevel(`${label}, after the restart`, p2, seed, V3);
      }
    }
  }
}
void SP_CHAR; void cheb; void idx; void H;
