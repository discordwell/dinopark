// Ratings, valuation and the operations phase.
import {
  COVER, NEAR, OPS_DAYS, FUNDING, PROX_THRILL, PROX_FEAR, CLOSENESS, TIER_VIS, TIER_FEAR, NOVELTY,
  RATING, CAPACITY, ECON, OPS,
} from './data.mjs';
import { dist, distToRect } from './park.mjs';
import { rng, hash } from './rng.mjs';

export function moments(park) {
  const seen = new Map();
  const ms = [];
  let last = 0;
  const lullStretches = [];
  const ordered = park.views.slice().sort((a, b) => a.walkIndex - b.walkIndex);
  ordered.forEach((v, k) => {
    const p = park.pens[v.pen];
    const sp = p.sp;
    const n = seen.get(p.species) || 0;
    seen.set(p.species, n + 1);
    const glass = v.kind === 'glass';
    const vis = (glass ? 1 : TIER_VIS[p.tier]) * (p.habitat && !sp.tall ? RATING.habitatVis : 1);
    const stretch = v.walkIndex - last;
    if (stretch > RATING.lullCells) lullStretches.push(stretch);
    let thrill = sp.awe * PROX_THRILL[v.prox] * vis * NOVELTY[Math.min(n, NOVELTY.length - 1)];
    const tags = [];
    if (v.kind === 'deck') (thrill *= RATING.deckThrill), tags.push('deck');
    if (v.ridge) (thrill *= RATING.ridgeThrill), tags.push('ridge');
    if (p.hungry) (thrill *= RATING.hungryThrill), tags.push('hungry');
    if (sp.swimmer && p.nearWater) (thrill *= RATING.swimmerThrill), tags.push('water');
    if (p.inspected) (thrill *= RATING.sweetSpot), tags.push('sweet spot');
    if (stretch >= RATING.revealCells) (thrill *= RATING.reveal), tags.push('reveal');
    if (k === ordered.length - 1) (thrill *= RATING.finale), tags.push('finale');
    const fear = sp.menace * PROX_FEAR[v.prox] * (glass ? 1 : TIER_FEAR[p.tier]) * (v.kind === 'deck' ? RATING.deckFear : 1);
    ms.push({ view: v, pen: p.i, species: p.species, prox: v.prox, thrill, fear, tags, stretch });
    last = v.walkIndex;
  });
  return { list: ms, lulls: lullStretches.length };
}

export function fearFit(f) {
  if (f < RATING.fearLow) return Math.max(RATING.fitFloor, 1 - RATING.boredPerPoint * (RATING.fearLow - f));
  if (f > RATING.fearHigh) return Math.max(RATING.fitFloor, 1 - RATING.panicPerPoint * (f - RATING.fearHigh));
  return 1;
}

export function headlinePen(park) {
  let best = null;
  for (const p of park.pens) {
    if (!best || p.sp.menace > best.sp.menace || (p.sp.menace === best.sp.menace && p.size > best.size)) best = p;
  }
  return best;
}

export function rate(park) {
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
  return {
    moments: m.list, lulls: m.lulls, thrill, fear, fit, appeal, capacity, guests, ticket, revenue, opex, profit,
    headline: head.species, headlinePen: head.i, headlineProx: best, multiple, valuation,
  };
}

// Small-breach chance a day, in percent, for one pen.
export function dailyChance(park, p, knowDefects = false) {
  let c = OPS.basePerTierGap * (p.sp.strength - p.tier + 2);
  if (p.hungry) c += OPS.hungry;
  if (park.views.some((v) => v.pen === p.i && v.kind === 'deck')) c += OPS.deck;
  if (p.habitat) c += OPS.habitat;
  if (p.tunnel) c += OPS.keeperTunnel;
  if (park.labCells.some((l) => distToRect(l, p) <= COVER)) c += OPS.vetCare;
  if (!p.inspected) c += knowDefects ? (p.defect ? OPS.defect : 0) : OPS.defect * OPS.defectChance;
  return Math.max(OPS.minDaily, c);
}

function incidentChance(park, p, stun) {
  const r = p.response;
  let c = Math.min(OPS.incidentCap, Math.max(0, (r - OPS.incidentFreeCells) * OPS.incidentPerCell));
  if (stun) c *= OPS.stunIncident;
  c += OPS.bunkerDelayPerCell * Math.max(0, distToRect(park.bunker, p) - NEAR);
  c = Math.min(OPS.incidentCap, c);
  if (distToRect(park.strongpoint, p) <= COVER) c *= OPS.shelter;
  return Math.min(1, c);
}

// The console decision for one small breach. 'unspoiled' minimises valuation loss;
// 'prepared' also refuses to risk a guard on a strength-3 stun.
export function chooseResponse(park, p, rating, policy) {
  const lethal = incidentChance(park, p, false) * OPS.incidentCost + OPS.killCost + (p.sp.price / 2) / Math.max(1, rating.valuation);
  const stun = incidentChance(park, p, true) * OPS.incidentCost;
  if (policy === 'prepared' && p.sp.strength >= 3) return 'lethal';
  return lethal < stun ? 'lethal' : 'stun';
}

export function expectedIpo(park, rating, policy = 'unspoiled') {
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
  const bonus = park.risk.acts.some((a) => a.kind === 'testRide') ? 1 + OPS.testRideBonus : 1;
  return Math.max(0, rating.valuation * bonus * (1 - OPS.incidentCost * inc - OPS.killCost * kills) - replace);
}

// One seeded operations phase: which pens breach, what the player does, what it costs.
export function runOps(park, rating, seed, policy = 'unspoiled', days = OPS_DAYS) {
  const r = rng(hash(seed, 0x0b5));
  const events = [];
  for (let d = 0; d < days; d++)
    for (const p of park.pens) if (r() * 100 < dailyChance(park, p, true)) events.push({ day: d, pen: p.i });
  // Two breaches always happen; at most four reach the console.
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
  const injured = new Set();
  for (const e of events) {
    const p = park.pens[e.pen];
    e.response = chooseResponse(park, p, rating, policy);
    e.incident = r() < incidentChance(park, p, e.response === 'stun');
    if (e.incident) incidents++;
    if (e.response === 'lethal') {
      kills++;
      replace += p.sp.price / 2;
    } else if (p.sp.strength >= 3 && r() < OPS.stunInjury) {
      let near = park.stations[0];
      for (const s of park.stations) if (distToRect(s, p) < distToRect(near, p)) near = s;
      injured.add(near);
      e.injured = near;
    }
  }
  const bonus = park.risk.acts.some((a) => a.kind === 'testRide') ? 1 + OPS.testRideBonus : 1;
  const ipo = Math.max(0, rating.valuation * bonus * (1 - OPS.incidentCost * incidents - OPS.killCost * kills) - replace);
  return { events, incidents, kills, replace, injured, ipo };
}

// Operations, then the bridge round if the gate is missed.
export function fundingOutcome(park, rating, seed, policy) {
  const first = runOps(park, rating, seed, policy);
  if (first.ipo >= FUNDING.ipoGate) return { ...first, reachedIpo: true, bridge: false };
  const second = runOps(park, rating, hash(seed, 0xb41d), policy, FUNDING.bridgeDays);
  second.ipo += FUNDING.bridgeCash;
  const better = second.ipo > first.ipo ? second : first;
  const injured = new Set([...first.injured, ...second.injured]);
  return { ...better, injured, reachedIpo: better.ipo >= FUNDING.ipoGate, bridge: true };
}
