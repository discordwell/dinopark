// Ratings, valuation, operations, the drill and the IPO (rules 18 to 35, 46 to 60).
// Seat-a's ratings.mjs ported: no swimmer or tall bonus (R1), no vet care (cut), no bunker
// term in incidents (R3 moved the bunker's price to the drill), stunned pens and incident
// sites recorded for the breach (rules 54 and 79), the drill (rule 57).
import {
  OPS_DAYS, FUNDING, PROX_THRILL, PROX_FEAR, CLOSENESS, TIER_VIS, TIER_FEAR, NOVELTY,
  RATING, CAPACITY, ECON, OPS, BREACH,
} from './rules.mjs';
import { distToRect } from './park.mjs';
import { rng, hash, int } from './rng.mjs';

export function moments(park) {
  if (park._moments) return park._moments;
  const seen = new Map();
  const ms = [];
  let last = 0;
  let lulls = 0;
  const ordered = park.views.slice().sort((a, b) => a.walkIndex - b.walkIndex);
  ordered.forEach((v, k) => {
    const p = park.pens[v.pen];
    const sp = p.sp;
    const n = seen.get(p.species) || 0;
    seen.set(p.species, n + 1);
    const glass = v.kind === 'glass';
    const vis = (glass ? 1 : TIER_VIS[p.tier]) * (p.habitat ? RATING.habitatVis : 1);
    const stretch = v.walkIndex - last;
    if (stretch > RATING.lullCells) lulls++;
    let thrill = sp.awe * PROX_THRILL[v.prox] * vis * NOVELTY[Math.min(n, NOVELTY.length - 1)];
    if (v.kind === 'deck') thrill *= RATING.deckThrill;
    if (v.ridge) thrill *= RATING.ridgeThrill;
    if (p.hungry) thrill *= RATING.hungryThrill;
    if (p.inspected) thrill *= RATING.sweetSpot;
    if (stretch >= RATING.revealCells) thrill *= RATING.reveal;
    if (k === ordered.length - 1) thrill *= RATING.finale;
    const fear = sp.menace * PROX_FEAR[v.prox] * (glass ? 1 : TIER_FEAR[p.tier]) * (v.kind === 'deck' ? RATING.deckFear : 1);
    ms.push({ view: v, pen: p.i, species: p.species, prox: v.prox, thrill, fear, stretch, order: k });
    last = v.walkIndex;
  });
  park._moments = { list: ms, lulls };
  return park._moments;
}

export function fearFit(f) {
  if (f < RATING.fearLow) return Math.max(RATING.fitFloor, 1 - RATING.boredPerPoint * (RATING.fearLow - f));
  if (f > RATING.fearHigh) return Math.max(RATING.fitFloor, 1 - RATING.panicPerPoint * (f - RATING.fearHigh));
  return 1;
}

// Rule 34: most menacing; on a tie the larger pen, then the one placed first.
export function headlinePen(park) {
  let best = null;
  for (const p of park.pens) {
    if (!best || p.sp.menace > best.sp.menace || (p.sp.menace === best.sp.menace && p.size > best.size)) best = p;
  }
  return best;
}

export function rate(park) {
  if (park._rating) return park._rating;
  const m = moments(park);
  const thrillRaw = m.list.reduce((s, x) => s + x.thrill, 0);
  const thrill = Math.max(0, thrillRaw - RATING.lullPenalty * m.lulls);
  const fears = m.list.map((x) => x.fear).sort((a, b) => b - a);
  const fear = (fears[0] || 0) / 3 + (fears[1] || 0) / 3 + (fears[2] || 0) / 3;
  const fit = fearFit(fear);
  const appeal = thrill * fit;
  let capacity = 0;
  for (const v of park.views) capacity += CAPACITY[v.kind];
  capacity = Math.min(CAPACITY.max, capacity);
  const guests = Math.min(capacity, ECON.guestsPerAppeal * appeal);
  const ticket = ECON.ticketBase + ECON.ticketPerAppeal * appeal;
  const revenue = (guests * ticket * 365) / 1e6;
  const speciesPrices = park.pens.reduce((s, p) => s + p.sp.price, 0);
  const opex =
    ECON.opexBase + ECON.opexStation * park.stations.length + ECON.opexPen * park.pens.length +
    ECON.opexSpeciesShare * speciesPrices;
  const profit = revenue - opex;
  const head = headlinePen(park);
  const order = ['inside', 'fence', 'near', 'far'];
  let best = null;
  for (const x of m.list) if (x.pen === head.i && (!best || order.indexOf(x.prox) < order.indexOf(best))) best = x.prox;
  const closeness = best ? CLOSENESS[best] : 0;
  const multiple = ECON.multipleBase + head.sp.menace * closeness;
  const valuation = Math.max(0, profit) * multiple + park.cash;
  park._rating = {
    moments: m.list, lulls: m.lulls, thrill, fear, fit, appeal, capacity, guests, ticket, revenue, opex, profit,
    headline: head.species, headlinePen: head.i, headlineProx: best, multiple, valuation,
  };
  return park._rating;
}

// Rule 47 with table 3.4, in percent a day.
export function dailyChance(park, p, knowDefects = false) {
  let c = OPS.basePerTierGap * (p.sp.strength - p.tier + 2);
  if (p.hungry) c += OPS.hungry;
  if (park.views.some((v) => v.pen === p.i && v.kind === 'deck')) c += OPS.deck;
  if (p.habitat) c += OPS.habitat;
  if (p.tunnel) c += OPS.keeperTunnel;
  if (!p.inspected) c += knowDefects ? (p.defect ? OPS.defect : 0) : OPS.defect * OPS.defectChance;
  return Math.max(OPS.minDaily, c);
}

// Rule 50: the nearest station's team walks the paths to the pen.
export function incidentChance(park, p, stun) {
  let c = Math.min(OPS.incidentCap, Math.max(0, (p.response - OPS.incidentFreeCells) * OPS.incidentPerCell));
  if (stun) c = Math.min(OPS.incidentCap, c * OPS.stunIncident);
  if (distToRect(park.strongpoint, p) <= OPS.shelterRange) c *= OPS.shelter;
  return c;
}

// The console's choice for one breach. 'cheapest' is the unspoiled player: whichever costs
// less valuation now. The others are standing orders a builder can pick.
export const POLICIES = ['cheapest', 'lethal3', 'lethalPred', 'lethalAll', 'stunAll'];
export function chooseResponse(park, p, rating, policy) {
  if (policy === 'lethalAll') return 'lethal';
  if (policy === 'stunAll') return 'stun';
  if (policy === 'lethalPred' && p.sp.diet === 'pred') return 'lethal';
  if (policy === 'lethal3' && p.sp.strength >= 3) return 'lethal';
  const lethal = incidentChance(park, p, false) * OPS.incidentCost + OPS.killCost + p.sp.price / 2 / Math.max(1, rating.valuation);
  const stun = incidentChance(park, p, true) * OPS.incidentCost;
  return lethal < stun ? 'lethal' : 'stun';
}

// Rule 57: share of valuation the drill takes.
export function drillLoss(park) {
  const head = park.pens[headlinePen(park).i];
  const cells = park.drillCells(head);
  if (!Number.isFinite(cells)) return OPS.drillCap;
  return Math.min(OPS.drillCap, OPS.drillPerCell * Math.max(0, cells - OPS.drillFreeCells));
}

const rideBonus = (park) => (park.risk.acts.some((a) => a.kind === 'testRide') ? 1 + OPS.testRideBonus : 1);

// Expected IPO valuation: the number a builder's search can see.
export function expectedIpo(park, policy = 'cheapest') {
  const rating = rate(park);
  const days = OPS_DAYS;
  const chances = park.pens.map((p) => dailyChance(park, p) / 100);
  const total = chances.reduce((s, c) => s + c, 0) * days;
  const n = Math.min(OPS.maxBreaches, Math.max(OPS.minBreaches, total));
  let inc = 0;
  let kills = 0;
  let replace = 0;
  if (total > 0)
    park.pens.forEach((p, i) => {
      const share = (chances[i] * days) / total;
      const resp = chooseResponse(park, p, rating, policy);
      inc += n * share * incidentChance(park, p, resp === 'stun');
      if (resp === 'lethal') {
        kills += n * share;
        replace += n * share * (p.sp.price / 2);
      }
    });
  const afterOps = rating.valuation * Math.max(0, 1 - OPS.incidentCost * inc - OPS.killCost * kills) - replace;
  return Math.max(0, afterOps * (1 - drillLoss(park)) * rideBonus(park));
}

// Expected chance that each pen is stunned at least once (for the search's breach estimate).
export function stunChances(park, policy) {
  const rating = rate(park);
  const chances = park.pens.map((p) => dailyChance(park, p) / 100);
  return park.pens.map((p, i) =>
    chooseResponse(park, p, rating, policy) === 'stun' ? 1 - (1 - chances[i]) ** OPS_DAYS : 0,
  );
}

// One seeded operations phase (rules 46 to 55).
export function runOps(park, seed, policy, days = OPS_DAYS, injuredBefore = new Set()) {
  const rating = rate(park);
  const r = rng(hash(seed, 0x0b5));
  const events = [];
  for (let d = 0; d < days; d++)
    for (const p of park.pens) if (r() * 100 < dailyChance(park, p, true)) events.push({ day: d, pen: p.i });
  while (events.length < OPS.minBreaches) {
    const weights = park.pens.map((p) => dailyChance(park, p, true));
    let x = r() * weights.reduce((s, w) => s + w, 0);
    let pi = 0;
    while (x > weights[pi]) x -= weights[pi++];
    events.push({ day: days - 1, pen: pi, forced: true });
  }
  events.length = Math.min(events.length, OPS.maxBreaches);
  let incidents = 0;
  let kills = 0;
  let replace = 0;
  const injured = new Set(injuredBefore);
  const stunned = new Set();
  const incidentSites = [];
  for (const e of events) {
    const p = park.pens[e.pen];
    e.response = chooseResponse(park, p, rating, policy);
    e.incident = r() < incidentChance(park, p, e.response === 'stun');
    if (e.incident) {
      incidents++;
      const v = park.views.filter((w) => w.pen === p.i).sort((a, b) => a.walkIndex - b.walkIndex)[0];
      incidentSites.push({ cell: v.kind === 'glass' ? v.exit : v.cell, pen: p.i });
    }
    if (e.response === 'lethal') {
      kills++;
      replace += p.sp.price / 2;
    } else {
      stunned.add(p.i);
      if (p.sp.strength >= 3 && r() < OPS.stunInjury) {
        const fit = [];
        for (let m = 0; m < BREACH.detail; m++) if (!injured.has(m)) fit.push(m);
        if (fit.length) {
          const m = fit[int(r, fit.length)];
          injured.add(m);
          e.injured = m;
        }
      }
    }
  }
  const afterOps = rating.valuation * Math.max(0, 1 - OPS.incidentCost * incidents - OPS.killCost * kills) - replace;
  const drill = drillLoss(park);
  const ipo = Math.max(0, afterOps * (1 - drill) * rideBonus(park));
  return { events, incidents, kills, replace, injured, stunned, incidentSites, drill, ipo };
}

// Operations, then the bridge round if the gate is missed (rule 59). `rebuild(park)` is the
// builder's rebuild with the bridge's $20M; it returns a park or null to keep the old one.
// A second miss sells the park; the breach still comes, on the buyer's opening day.
export function fundingOutcome(park, seed, policy, rebuild = null) {
  const first = runOps(park, seed, policy);
  if (first.ipo >= FUNDING.ipoGate) return { ...first, park, reachedIpo: true, bridge: false, sold: false };
  const next = (rebuild && rebuild(park)) || park;
  const second = runOps(next, hash(seed, 0xb41d), policy, FUNDING.bridgeDays, first.injured);
  // A rebuilt park spent the bridge's cash in its budget; an unchanged one holds it.
  if (next === park) second.ipo += FUNDING.bridgeCash;
  // An animal stunned before the rebuild keeps what it learned if its pen still stands.
  const key = (p) => `${p.species}@${p.x},${p.y}`;
  const firstStunned = new Set([...first.stunned].map((i) => key(park.pens[i])));
  const stunned = new Set(second.stunned);
  for (const p of next.pens) if (firstStunned.has(key(p))) stunned.add(p.i);
  const incidentSites = [...first.incidentSites, ...second.incidentSites];
  const reachedIpo = second.ipo >= FUNDING.ipoGate;
  return {
    ...second,
    stunned,
    incidentSites,
    incidents: first.incidents + second.incidents,
    park: next,
    reachedIpo,
    bridge: true,
    sold: !reachedIpo,
  };
}
