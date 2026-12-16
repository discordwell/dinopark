// node sim/examples.mjs
// The three example parks of design.md sections 4 and 5, on map seed 11: the careful
// first-timer and the thrill-seeker are drawn by hand; the prepared park is what the
// twist-aware search makes of the thrill-seeker's park. Prints maps, ratings and levels.
import { makeMap } from './map.mjs';
import { buildPark } from './park.mjs';
import { rate, fundingOutcome, expectedIpo } from './ratings.mjs';
import { generateBreachLevel, CELL } from './level.mjs';
import { planRoute, evaluateBreach } from './breach.mjs';
import { twistBuild, skillOf, searchSeeds, valuationScore, randomBuild, hillClimb } from './builders.mjs';
import { shapeOf } from './analyze.mjs';
import { rng, hash } from './rng.mjs';
import { W, H, FUNDING } from './data.mjs';

const MAP_SEED = 11;
const map = makeMap(MAP_SEED);
const LETTER = { gallimimus: 'G', stegosaurus: 'S', triceratops: 'C', brachiosaurus: 'B', dilophosaurus: 'D', velociraptor: 'R', spinosaurus: 'P', tyrannosaurus: 'T' };

// Personas are the greedy builder under a self-imposed code.
// Careful: no tyrannosaurus, predators behind tier 2 or better, no deck or glass at a
// predator pen, no test ride, at most one risky act, and at least one station placed
// by hand on top of the ones the regulation forces.
function careful(g, park, bridge = false) {
  if (park.pens.some((p) => p.species === 'tyrannosaurus')) return false;
  if (park.pens.some((p) => p.sp.diet === 'pred' && p.tier < 2)) return false;
  const close = park.views.filter((v) => (v.kind === 'deck' || v.kind === 'glass') && park.pens[v.pen].sp.diet === 'pred');
  if (close.length > (bridge ? 1 : 0) || close.some((v) => v.kind === 'glass')) return false;
  if (g.testRide) return false;
  if (park.risk.acts.length > 1) return false;
  return bridge || (g.stations.length >= 1 && park.stations.length > g.stations.length);
}
// Thrill-seeker: owns a tyrannosaurus and takes the test ride.
function thrill(g, park) {
  return park.pens.some((p) => p.species === 'tyrannosaurus') && park.risk.acts.some((a) => a.kind === 'testRide');
}
// Turn any park into one the careful code allows, keeping its layout.
function makeCareful(g0) {
  const g = JSON.parse(JSON.stringify(g0));
  g.testRide = false;
  let inspected = false;
  for (const e of g.exhibits) {
    if (e.species === 'tyrannosaurus') e.species = 'spinosaurus';
    const pred = ['dilophosaurus', 'velociraptor', 'spinosaurus'].includes(e.species);
    if (pred) e.tier = Math.max(e.tier, 2);
    if (e.errand && inspected) e.errand = false;
    if (e.errand) inspected = true;
    if (e.inspect && inspected) e.inspect = false;
    if (e.inspect) inspected = true;
    for (const v of e.views) {
      if (v.kind === 'deck') (v.kind = 'platform'), (v.gap = 0);
      if (v.kind === 'glass' && pred) (v.kind = 'platform'), (v.gap = 1);
    }
  }
  if (!g.stations.length) g.stations.push([15, 10]);
  return g;
}

// After a missed IPO the board's note names the two biggest gaps: guests want to stand
// closer to the headline, and the extra station is $40M of valuation the regulator
// never asked for. The careful player allows one deck at a predator pen and drops the
// hand-placed station; the rest of the code stays.
const carefulBridge = (g, park) => careful(g, park, true);
function personaBuild(rule, salt, seedGenomes = [], opts = {}) {
  const score = (g) => {
    const park = buildPark(map, g, opts);
    if (park.invalid || !rule(g, park)) return -Infinity;
    return expectedIpo(park, rate(park), 'unspoiled');
  };
  const r = rng(hash(MAP_SEED, salt));
  let best = null;
  for (const g of seedGenomes) {
    const res = hillClimb(g, score, r, 800);
    if (res.score > -Infinity && (!best || res.score > best.score)) best = res;
  }
  for (let k = 0; k < 4; k++) {
    let start = null;
    for (let t = 0; t < 200 && !start; t++) {
      const g = randomBuild(map, r, 4 + (t % 3));
      if (rule === careful) {
        g.testRide = false;
        for (const e of g.exhibits) (e.errand = false), (e.inspect = false), (e.tier = Math.max(e.tier, 2));
        g.exhibits.forEach((e, i) => {
          if (e.species === 'tyrannosaurus') g.exhibits[i].species = 'spinosaurus';
          for (const v of e.views) if (v.kind === 'deck' || v.kind === 'glass') (v.kind = 'platform'), (v.gap = 1);
        });
        g.stations = g.stations.slice(0, 1);
        if (!g.stations.length) g.stations.push([15, 10]);
      } else {
        g.testRide = true;
        const i = 1 + (t % Math.max(1, g.exhibits.length - 1));
        if (g.exhibits[i]) g.exhibits[i].species = 'tyrannosaurus';
        if (g.exhibits[i]) g.exhibits[i].views = [{ kind: 'deck', side: t % 4, offset: 2, gap: 0 }];
      }
      if (score(g) > -Infinity) start = g;
    }
    if (!start) continue;
    const res = hillClimb(start, score, r, 600);
    if (!best || res.score > best.score) best = res;
  }
  return best.genome;
}

function drawPark(park, level = null, plan = null) {
  const g = [];
  for (let y = 0; y < H; y++) g.push([...Array(W)].map((_, x) => '.f^~'[map.terrain[y * W + x]]));
  const put = (c, ch) => (g[(c / W) | 0][c % W] = ch);
  for (const p of park.pens) {
    const loose = level && level.animals[p.i].loose;
    for (const c of p.cells) put(c, loose ? LETTER[p.species].toLowerCase() : LETTER[p.species]);
  }
  for (let c = 0; c < W * H; c++) if (park.service[c]) put(c, ':');
  for (const c of park.routeCells) put(c, park.route[c] === 2 ? '=' : park.route[c] === 3 ? 'o' : '#');
  for (const v of park.views) if (v.kind !== 'glass') put(v.cell, v.kind === 'deck' ? 'd' : 'v');
  for (const c of park.vcCells) put(c, 'V');
  for (const c of park.labCells) put(c, 'L');
  for (const c of park.stations) put(c, '$');
  put(park.bunker, 'K');
  put(park.strongpoint, 'X');
  if (level) {
    const order = plan.stops.filter((s) => s.kind === 'relay').map((s) => s.cell);
    order.forEach((c, i) => put(c, String(i + 1)));
  }
  const head = '    ' + [...Array(W).keys()].map((x) => x % 10).join('');
  return [head, ...g.map((row, y) => String(y).padStart(3) + ' ' + row.join(''))].join('\n');
}

function describe(name, genome, policy, opts = {}) {
  const park = buildPark(map, genome, opts);
  if (park.invalid) throw new Error(`${name}: ${park.reason}`);
  const r = rate(park);
  const fund = fundingOutcome(park, r, hash(MAP_SEED, 0x0f), policy);
  park.ipo = fund.ipo;
  park.guardsLost = fund.injured;
  const seeds = searchSeeds(MAP_SEED, 200, 11);
  const make = (sd) => generateBreachLevel(park, park.risk, sd);
  const mixed = evaluateBreach(park, seeds, make, skillOf);
  const bySkill = [0.3, 0.5, 0.7].map((s) => evaluateBreach(park, seeds, make, () => s).survival);
  const level = make(seeds[0]);
  const plan = planRoute(level);
  const shape = shapeOf(park);
  const out = [];
  out.push(`### ${name}`);
  out.push('');
  out.push('```');
  out.push(drawPark(park));
  out.push('```');
  out.push('');
  out.push(`Shape: ${shape.kind} (route ${shape.routeCells} cells, walk ${shape.walk} cells, bounding box ${(100 * shape.bbox).toFixed(0)}% of the site). Cost $${park.cost}M of $${park.budget.toFixed(1)}M (Series A $${park.seriesA.toFixed(1)}M after a demo thrill of ${park.demoThrill.toFixed(1)}). Stations ${park.stations.length}. Risk ${park.risk.score} (${park.risk.acts.map((a) => a.kind).join(', ') || 'none'}).`);
  out.push('');
  out.push('| Moment | Proximity | Thrill | Fear | Tags |');
  out.push('|---|---|---|---|---|');
  for (const m of r.moments) out.push(`| ${m.species} ${m.view.kind} | ${m.prox} | ${m.thrill.toFixed(1)} | ${m.fear.toFixed(1)} | ${m.tags.join(', ')} |`);
  out.push('');
  out.push(`Thrill ${r.thrill.toFixed(1)}${r.lulls ? ` (after ${r.lulls} lull)` : ''}, fear ${r.fear.toFixed(1)} (fit ${r.fit.toFixed(2)}), appeal ${r.appeal.toFixed(1)}, capacity ${r.capacity}, guests ${Math.round(r.guests)} a day at $${r.ticket.toFixed(0)}, revenue $${r.revenue.toFixed(1)}M, opex $${r.opex.toFixed(1)}M, headline ${r.headline} (${r.headlineProx}), multiple ${r.multiple.toFixed(2)}, valuation before operations $${r.valuation.toFixed(0)}M.`);
  out.push(`Operations (${policy} console): ${fund.events.length} breaches (${fund.events.map((e) => `${park.pens[e.pen].species} ${e.response}${e.incident ? ' + incident' : ''}${e.injured ? ' + member injured' : ''}`).join('; ')}). IPO valuation $${fund.ipo.toFixed(0)}M, gate $${FUNDING.ipoGate}M: ${fund.reachedIpo ? 'goes public' : 'misses'}${fund.bridge ? ' after the bridge round' : ''}.`);
  out.push('');
  out.push(`#### Level generated from ${name.toLowerCase()} (seed ${seeds[0]})`);
  out.push('');
  out.push('```');
  out.push(drawPark(park, level, plan));
  out.push('```');
  out.push('');
  const loose = level.animals.filter((a) => a.loose).map((a) => `${a.species} (${a.why})`);
  const held = level.animals.filter((a) => !a.loose).map((a) => `${a.species} (${a.why})`);
  out.push(`- Loose: ${loose.join(', ') || 'none'}. Held: ${held.join(', ') || 'none'}.`);
  out.push(`- Headline in the bunker: ${level.headline.species}. Detail: ${level.detail.start} members, ${level.detail.injured} injured in operations, ${level.detail.scattered.length} scattered (${level.detail.scattered.map((m) => m.why).join(', ') || 'none'}), ${level.detail.culled} killed in the cull, ${level.detail.withYou} ${level.detail.withYou === 1 ? 'leaves' : 'leave'} the bunker with you.`);
  const packsBy = {};
  for (const p of level.packs) packsBy[p.source] = (packsBy[p.source] || 0) + 1;
  out.push(`- Packs: ${level.packs.length} (${Object.entries(packsBy).map(([k, v]) => `${v} ${k}`).join(', ')}). Territories: ${level.territories.map((t) => `${t.species} (${t.cells.size} cells)`).join(', ') || 'none'}.`);
  out.push(`- Planned route: ${plan.stops.map((s) => (s.kind === 'relay' ? 'relay' : s.kind)).join(' > ')}, ${plan.segments.reduce((a, s) => a + s.cells.length, 0)} cells. Generator estimate ${level.estMinutes.toFixed(0)} minutes; simulated mean ${mixed.minutes.toFixed(0)} minutes.`);
  out.push(`- Over 200 seeds: clean survival ${(100 * mixed.survival).toFixed(0)}% (skill 0.3 / 0.5 / 0.7: ${bySkill.map((x) => (100 * x).toFixed(0) + '%').join(' / ')}), contain ${(100 * mixed.contain).toFixed(0)}%, finish within 3 reloads ${(100 * mixed.completed).toFixed(0)}%, mean founder share ${(100 * mixed.share).toFixed(0)}%.`);
  out.push('');
  return { text: out.join('\n'), park, rating: r, fund, level, plan, mixed };
}

if (process.argv[1].endsWith('examples.mjs')) {
  const thrillG = personaBuild(thrill, 32);
  const carefulG = personaBuild(careful, 31, [makeCareful(thrillG)]);
  const prepared = twistBuild(map, rng(hash(MAP_SEED, 4)), [thrillG], searchSeeds(MAP_SEED, 20, 9), 'survival', 400).genome;
  // A second miss sells the park, and the breach still comes on the buyer's opening day.
  console.log(describe('The careful first-timer, first try', carefulG, 'unspoiled').text);
  const bridgeG = personaBuild(carefulBridge, 33, [carefulG], { extraBudget: FUNDING.bridgeCash });
  console.log(describe('The careful first-timer after the bridge round', bridgeG, 'unspoiled', { extraBudget: FUNDING.bridgeCash }).text);
  console.log(describe('The thrill-seeker', thrillG, 'unspoiled').text);
  console.log(describe('The prepared player', prepared, 'prepared').text);
  console.log('Genomes:', JSON.stringify({ careful: carefulG, bridge: bridgeG, thrill: thrillG, prepared }));
}
