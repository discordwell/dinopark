// Turns one built park into the numbers results.md reports: several seeded operations
// phases (with the bridge round), a level for each, and breach plays at mixed skill and at
// the three fixed skills.
import { W, FUNDING } from './rules.mjs';
import { buildPark } from './park.mjs';
import { rate, expectedIpo, fundingOutcome, drillLoss } from './ratings.mjs';
import { generateBreachLevel } from './level.mjs';
import { planRoute, playBreach, skillOf, SKILLS } from './breach.mjs';
import { hash } from './rng.mjs';

// Park shape from the guest route's footprint (seat-a's shapeOf).
export function shapeOf(park) {
  const cells = park.routeCells;
  const xs = cells.map((c) => c % W);
  const ys = cells.map((c) => (c / W) | 0);
  const bw = Math.max(...xs) - Math.min(...xs) + 1;
  const bh = Math.max(...ys) - Math.min(...ys) + 1;
  const bbox = (bw * bh) / 600;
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
  const elong = Math.sqrt((tr / 2 + disc) / Math.max(1e-6, tr / 2 - disc));
  const backtrack = 1 - n / park.walk.length;
  let kind;
  if (elong >= 2.5) kind = 'linear';
  else if (bbox >= 0.45) kind = 'sprawl';
  else if (backtrack >= 0.4) kind = 'hub';
  else kind = 'loop';
  return kind;
}

const median = (xs) => {
  if (!xs.length) return NaN;
  const s = xs.slice().sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

// cfg: { states, plays, fixedPlays, contain }
export function evaluatePark(map, genome, mapSeed, cfg, rebuild = null, buildOpts = {}) {
  const park = buildPark(map, genome, buildOpts);
  if (park.invalid) return { valid: false, reason: park.reason };
  const rating = rate(park);
  const policy = genome.ops;
  const agg = {
    states: 0, ipoStates: 0, bridge: 0, sold: 0, ipos: [], containOffered: 0,
    plays: 0, survived: 0, playsPublic: 0, survivedPublic: 0, contain: 0, share: 0, payout: 0,
    reloads: 0, within3: 0, finished: 0, minutes: [], cleanMinutes: [], estErr: [], coverage: 0, walked: 0,
    strikes: 0, deaths: 0, caused: 0, causes: {}, bySkill: { novice: [0, 0], median: [0, 0], expert: [0, 0] },
    within3BySkill: { novice: [0, 0], median: [0, 0], expert: [0, 0] }, loose: 0, packs: 0, relays: 0, estimate: 0,
    cull: 0, withYou: 0, scattered: 0, stunLoose: 0,
  };
  for (let k = 0; k < cfg.states; k++) {
    const fund = fundingOutcome(park, hash(mapSeed, 0x0f, k), policy, rebuild);
    const p = fund.park;
    const level = generateBreachLevel(p, { ...fund, ipo: fund.ipo }, hash(mapSeed, 0x1e7e1, k));
    agg.states++;
    if (fund.reachedIpo) agg.ipoStates++, agg.ipos.push(fund.ipo);
    if (fund.bridge) agg.bridge++;
    if (fund.sold) agg.sold++;
    if (level.ending.containOffered) agg.containOffered++;
    agg.coverage += level.coverage;
    agg.loose += level.animals.filter((a) => a.state === 'loose').length;
    agg.stunLoose += level.animals.filter((a) => a.cause === 'stun').length;
    agg.packs += level.packs.length;
    agg.relays += level.relays.length;
    agg.estimate += level.estimate;
    agg.cull += level.detail.culled.length;
    agg.withYou += level.detail.withYou.length;
    agg.scattered += level.detail.scattered.length;
    const publicCells = new Set([...p.routeCells, p.vcDoor]);
    const plans = new Map();
    const plan = (skill) => {
      const key = skill < 0.45 ? 0 : 1;
      if (!plans.has(key)) plans.set(key, planRoute(level, skill));
      return plans.get(key);
    };
    const cleanM = [];
    const play = (skill, sd, bucket) => {
      const res = playBreach(level, skill, sd, plan(skill), { contain: cfg.contain });
      if (bucket) {
        agg.bySkill[bucket][0] += res.survived ? 1 : 0;
        agg.bySkill[bucket][1]++;
        agg.within3BySkill[bucket][0] += res.finished && res.reloads <= 3 ? 1 : 0;
        agg.within3BySkill[bucket][1]++;
        return;
      }
      agg.plays++;
      if (res.survived) agg.survived++;
      if (fund.reachedIpo) {
        agg.playsPublic++;
        if (res.survived) agg.survivedPublic++;
        if (res.contain) agg.contain++;
        agg.share += res.share;
        agg.payout += fund.ipo * res.share;
      }
      agg.reloads += res.reloads;
      if (res.finished) agg.finished++;
      if (res.finished && res.reloads <= 3) agg.within3++;
      agg.minutes.push(res.minutes);
      if (res.reloads === 0 && res.finished) cleanM.push(res.minutes);
      agg.strikes += res.strikes;
      let walked = 0;
      for (const c of res.visited) if (publicCells.has(c)) walked++;
      agg.walked += walked / publicCells.size;
      for (const d of [...res.memberDeaths, ...res.playerDeaths]) {
        agg.deaths++;
        const c = d.cause || 'none';
        agg.causes[c] = (agg.causes[c] || 0) + 1;
        if (d.cause) agg.caused++;
      }
    };
    for (let j = 0; j < cfg.plays; j++) {
      const sd = hash(mapSeed, 0xe7a1, k, j);
      play(skillOf(sd), sd, null);
    }
    for (const [name, skill] of Object.entries(SKILLS))
      for (let j = 0; j < cfg.fixedPlays; j++) play(skill, hash(mapSeed, 0xf1d, k, j, name.length), name);
    if (cleanM.length) agg.cleanMinutes.push(median(cleanM));
    agg.estErr.push(Math.abs(level.estimate - median(agg.minutes.slice(-cfg.plays))));
  }
  const S = agg.states;
  return {
    valid: true,
    exhibits: park.pens.length,
    species: park.pens.map((p) => p.species),
    meanTier: park.pens.reduce((s, p) => s + p.tier, 0) / park.pens.length,
    stations: park.stations.length,
    tunnels: park.tunnels.length,
    risk: park.risk.score,
    acts: park.risk.acts.length,
    boltHole: park.boltHole,
    drill: drillLoss(park),
    ops: policy,
    thrill: rating.thrill,
    fear: rating.fear,
    headline: rating.headline,
    expectedIpo: expectedIpo(park, policy),
    shape: shapeOf(park),
    pIpo: agg.ipoStates / S,
    pBridge: agg.bridge / S,
    pSold: agg.sold / S,
    ipoMedian: median(agg.ipos),
    pContainOffered: agg.containOffered / S,
    survival: agg.survived / agg.plays,
    survivalPublic: agg.playsPublic ? agg.survivedPublic / agg.playsPublic : NaN,
    bySkill: Object.fromEntries(Object.entries(agg.bySkill).map(([k, [a, n]]) => [k, n ? a / n : NaN])),
    within3BySkill: Object.fromEntries(Object.entries(agg.within3BySkill).map(([k, [a, n]]) => [k, n ? a / n : NaN])),
    contain: agg.playsPublic ? agg.contain / agg.playsPublic : NaN,
    share: agg.playsPublic ? agg.share / agg.playsPublic : NaN,
    payout: agg.payout / agg.plays,
    reloads: agg.reloads / agg.plays,
    within3: agg.within3 / agg.plays,
    finished: agg.finished / agg.plays,
    minutes: median(agg.minutes),
    cleanMinutes: median(agg.cleanMinutes),
    estErr: median(agg.estErr),
    estimate: agg.estimate / S,
    coverage: agg.coverage / S,
    walked: agg.walked / agg.plays,
    strikes: agg.strikes / agg.plays,
    deaths: agg.deaths,
    caused: agg.caused,
    causes: agg.causes,
    loose: agg.loose / S,
    stunLoose: agg.stunLoose / S,
    packs: agg.packs / S,
    relays: agg.relays / S,
    cull: agg.cull / S,
    withYou: agg.withYou / S,
    scattered: agg.scattered / S,
    gate: FUNDING.ipoGate,
  };
}
