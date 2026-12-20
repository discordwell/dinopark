// Turns one built park into the numbers results.md reports.
import { W, H, FUNDING } from './data.mjs';
import { buildPark } from './park.mjs';
import { rate, expectedIpo, fundingOutcome } from './ratings.mjs';
import { generateBreachLevel } from './level.mjs';
import { evaluateBreach } from './breach.mjs';
import { skillOf } from './builders.mjs';
import { hash } from './rng.mjs';

// Park shape from the guest route's footprint.
export function shapeOf(park) {
  const cells = park.routeCells;
  const xs = cells.map((c) => c % W);
  const ys = cells.map((c) => (c / W) | 0);
  const bw = Math.max(...xs) - Math.min(...xs) + 1;
  const bh = Math.max(...ys) - Math.min(...ys) + 1;
  const bbox = (bw * bh) / (W * H);
  const n = cells.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
  }
  const tr = (sxx + syy) / n;
  const det = (sxx * syy - sxy * sxy) / (n * n);
  const disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
  const l1 = tr / 2 + disc;
  const l2 = Math.max(1e-6, tr / 2 - disc);
  const elong = Math.sqrt(l1 / l2);
  const backtrack = 1 - n / park.walk.length;
  let kind;
  if (elong >= 2.5) kind = 'linear';
  else if (bbox >= 0.45) kind = 'sprawl';
  else if (backtrack >= 0.4) kind = 'hub';
  else kind = 'loop';
  return { kind, bbox, elong, backtrack, routeCells: n, walk: park.walk.length };
}

export function evaluatePark(map, genome, policy, mapSeed, evalSeeds, fixedSeeds) {
  const park = buildPark(map, genome);
  if (park.invalid) return { valid: false, reason: park.reason };
  const rating = rate(park);
  const fund = fundingOutcome(park, rating, hash(mapSeed, 0x0f), policy);
  park.ipo = fund.ipo;
  park.guardsLost = fund.injured;
  const make = (sd) => generateBreachLevel(park, park.risk, sd);
  const breach = evaluateBreach(park, evalSeeds, make, skillOf);
  const bySkill = {};
  for (const s of [0.3, 0.5, 0.7]) bySkill[s] = evaluateBreach(park, fixedSeeds, make, () => s).survival;
  const level = make(evalSeeds[0]);
  const shape = shapeOf(park);
  const tiers = park.pens.map((p) => p.tier);
  return {
    valid: true,
    exhibits: park.pens.length,
    species: park.pens.map((p) => p.species),
    tiers,
    meanTier: tiers.reduce((a, b) => a + b, 0) / tiers.length,
    stations: park.stations.length,
    tunnels: park.tunnels.length,
    glass: park.views.filter((v) => v.kind === 'glass').length,
    decks: park.views.filter((v) => v.kind === 'deck').length,
    closeViews: park.views.filter((v) => v.prox === 'fence' || v.prox === 'inside').length,
    risk: park.risk.score,
    acts: park.risk.acts.length,
    forwardBunker: park.risk.forwardBunker,
    cost: park.cost,
    cash: park.cash,
    thrill: rating.thrill,
    fear: rating.fear,
    appeal: rating.appeal,
    multiple: rating.multiple,
    headline: rating.headline,
    headlineProx: rating.headlineProx,
    expectedIpo: expectedIpo(park, rating, policy),
    ipo: fund.ipo,
    reachedIpo: fund.reachedIpo,
    bridge: fund.bridge,
    incidents: fund.incidents,
    kills: fund.kills,
    guardsLost: fund.injured.size,
    shape,
    breach,
    bySkill,
    loose: level.animals.filter((a) => a.loose).length,
    relays: level.relays.length,
    packs: level.packs.length,
    estMinutes: level.estMinutes,
    payout: fund.reachedIpo ? fund.ipo * breach.share : 0,
    gate: FUNDING.ipoGate,
  };
}
