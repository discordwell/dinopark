'use strict';
// Every number the simulation uses. One object per rules version; later versions
// override earlier ones and say why in `changes`.

const V1 = {
  version: 'v1',
  changes: [],
  map: { w: 32, h: 20, tileM: 50, rocks: [4, 7] },
  // 2026-12-16 owner wording, kept as the in-game regulation text:
  // "Regulations require a security station located within 500m of all public areas."
  regulationTiles: 10, // 500 m at 50 m per tile
  minBunkerToStrong: 12, // 600 m
  seedEligible: ['compy', 'dilo', 'raptor', 'trike'],
  offerSize: 5,
  species: {
    //        kind      spect danger str  pen   group cost upkeep incident/season
    compy:   { kind: 'fodder', spectacle: 2, danger: 3, strength: 1, pw: 2, ph: 2, group: 10, cost: 3, upkeep: 0.5, incident: 0.25 },
    dilo:    { kind: 'fodder', spectacle: 4, danger: 5, strength: 1, pw: 3, ph: 3, group: 3, cost: 7, upkeep: 1.0, incident: 0.20 },
    raptor:  { kind: 'fodder', spectacle: 5, danger: 7, strength: 2, pw: 3, ph: 3, group: 4, cost: 10, upkeep: 1.5, incident: 0.30 },
    trike:   { kind: 'large', spectacle: 5, danger: 3, strength: 2, pw: 4, ph: 4, group: 3, cost: 10, upkeep: 2.0, incident: 0.12 },
    brachio: { kind: 'large', spectacle: 8, danger: 1, strength: 2, pw: 5, ph: 5, group: 2, cost: 18, upkeep: 3.0, incident: 0.06 },
    allo:    { kind: 'large', spectacle: 6, danger: 8, strength: 2, pw: 4, ph: 4, group: 2, cost: 15, upkeep: 2.5, incident: 0.18 },
    rex:     { kind: 'large', spectacle: 9, danger: 10, strength: 3, pw: 4, ph: 4, group: 1, cost: 25, upkeep: 3.0, incident: 0.15 },
  },
  // Breach threat per species. rate = encounter chance per 50 m tile inside range (tiles).
  threat: {
    compy:   { range: 6, rate: 0.06, shells: 4, land: 0.03 },
    dilo:    { range: 5, rate: 0.04, shells: 4, land: 0.06 },
    raptor:  { range: 7, rate: 0.05, shells: 6, land: 0.10 },
    trike:   { range: 4, rate: 0.03 },
    brachio: { range: 5, rate: 0.01 },
    allo:    { range: 7, rate: 0.025 },
    rex:     { range: 8, rate: 0.03 },
  },
  views: {
    O: { name: 'Overlook', prox: 0.6, cap: 1500, cost: 1.0 },
    R: { name: 'Rail', prox: 1.0, cap: 1200, cost: 1.5 },
    D: { name: 'Deck', prox: 1.6, cap: 600, cost: 3.0 },
  },
  fences: [null,
    { name: 'Wire', rate: 0.1, vis: 1.0, fear: 1.0, breachHold: 0, ops: 1.0 },
    { name: 'Wall', rate: 0.3, vis: 0.8, fear: 0.8, breachHold: 2, ops: 0.5 },
    { name: 'Moat', rate: 0.6, vis: 0.6, fear: 0.6, breachHold: 3, ops: 0.25 },
  ],
  justHoldFail: 0.25, // a fence whose hold equals the animal's strength fails this often
  faultChance: 0.3,
  inspectThrill: 0.10,
  blurTiles: 3, blurMult: 0.5,
  pacing: { rise: 0.10, fall: 0.05, min: 0.85, max: 1.3 },
  fearBand: { low: 5, high: 9, lowFloor: 0.6, lowSlope: 0.08, highSlope: 0.15, highFloor: 0.3 },
  econ: {
    seriesABase: 100, seriesAPerSpectacle: 5,
    routeTileCost: 0.2, stationCost: 6, tunnelTileCost: 0.5, bunkerCost: 4, strongCost: 5,
    guestsPerRouteTile: 80, demandPerThrill: 250, days: 300, ticketBase: 30, ticketPerThrill: 2,
    stationUpkeep: 1.5, hireUpkeep: 3, tunnelTileUpkeep: 0.1, routeTileUpkeep: 0.02, bunkerUpkeep: 1, strongUpkeep: 1,
    multiple: 10, headlinerPerDanger: 0.05, vipBonus: 0.10, repairCost: 1,
    ipoGate: 1500, containLine: 2000, // $M, calibrated once from greedy runs (see notes)
  },
  ops: { seasons: 3, respPerTile: 1 / 8, evacPerTile: 1 / 40, injuryScale: 0.3, repPerInjury: 0.01, repFloor: 0.6,
    tunnelResponse: 0.7, tunnelIncident: 0.7, faultIncident: 2, lethalInjury: 0.5, restockShare: 0.5 },
  detail: { min: 2, max: 6, cull: [[8, 3], [16, 2], [Infinity, 1]] },
  breach: {
    startShells: 6, startDarts: 1, capShells: 30, capDarts: 3, lockerShells: 24, lockerDarts: 1,
    stalkerPerDanger: 0.0015, dartStop: 0.5, dryLand: 0.6, heldMult: 3, habitMult: 2,
    carcassRadius: 3, carcassRail: 2, carcassDeck: 3, predatorDanger: 5,
    raptorTunnelMult: 1.5, noiseTiles: 4, noiseMult: 2, repairRolls: 4,
    breakShare: 0.5, finaleWaves: 3, finaleShells: 30, finaleStalkerRolls: 3, finaleStalkerP: 0.3,
    metersPerMin: 150, minPerFight: 0.5, minPerRepair: 1.0, minPerPickup: 0.5, minCull: 2,
  },
};

function merge(base, over) {
  const out = Array.isArray(base) ? base.slice() : { ...base };
  for (const [k, v] of Object.entries(over)) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])
      ? merge(base[k], v) : v;
  }
  return out;
}

const V2 = merge(V1, {
  version: 'v2',
  changes: [
    'The cull kills members wherever they are; risk decides how many survivors are scattered (v1 let posted members dodge the cull).',
    'The detail is a fixed six; no hiring (v1 greedy hired the minimum and started the breach with nobody).',
    'Every pen is a breakage, not the top half by thrill (v1 levels showed 44% of the route).',
  ],
  detail: { fixed: true, size: 6 },
  breach: { cullAnywhere: true, breakShare: 1.0 },
});

const V3 = merge(V2, {
  version: 'v3',
  changes: [
    'Threat rates doubled and armed fodder hits land more often (v2 averaged 1-2.4 lethal hits per breach; any no-risk park survived 90%+).',
    'Station lockers hold 12 shells, not 24; you leave the bunker with 8 (v2 ammo never ran out, so stations did not matter).',
    'One member always stays with you; risk scatters the rest (v2 high-risk parks started alone and died on the first hit).',
  ],
  threat: {
    compy: { rate: 0.12, land: 0.05 }, dilo: { rate: 0.08, land: 0.10 }, raptor: { rate: 0.10, land: 0.15 },
    trike: { rate: 0.06 }, brachio: { rate: 0.02 }, allo: { rate: 0.05 }, rex: { rate: 0.06 },
  },
  breach: { stalkerPerDanger: 0.003, lockerShells: 12, startShells: 8, keepWithYou: 1 },
});

const V4 = merge(V3, {
  version: 'v4',
  changes: [
    'The cull is set by the headliner, one member per 4 points of Danger rounded up; the bunker no longer sets it (v3 bolt-hole bunkers cut the cull to 1 at almost no cost, and the owner says the bolt hole stops helping once the park goes public).',
    'The bunker trade moves into operations: response slows by 1 minute per 300 m from the bunker, and an incident within 300 m knocks the console out (response x1.5).',
    'Threat rates at 1.5x v2, not 2x; stalker at 0.0025 per Danger point per 50 m; habituation x1.5, not x2 (v3: greedy survived 1%, careful 16%).',
  ],
  detail: { cullDivisor: 4 },
  ops: { respBunkerPerTile: 1 / 6, consoleTiles: 6, consoleMult: 1.5 },
  threat: {
    compy: { rate: 0.09, land: 0.04 }, dilo: { rate: 0.06, land: 0.08 }, raptor: { rate: 0.075, land: 0.12 },
    trike: { rate: 0.045 }, brachio: { rate: 0.015 }, allo: { rate: 0.0375 }, rex: { rate: 0.045 },
  },
  breach: { stalkerPerDanger: 0.0025, habitMult: 1.5 },
});

const V5 = merge(V4, {
  version: 'v5',
  changes: [
    'Fear is the average scare of the route\'s exhibits, not its scariest one; a tame route loses more (fit 0.3 + 0.14 x Fear below 5) (v4 twist-aware parks bought thrill with Brachiosaurus Decks and Dilophosaurus while one headliner carried the Fear rating).',
  ],
  fearAverage: true,
  fearBand: { lowFloor: 0.3, lowSlope: 0.14 },
});

const V6 = merge(V5, {
  version: 'v6',
  changes: [
    'A keeper tunnel carries every loose animal from the two pens it joins, and the headliner if one end is its pen (v5 twist-aware parks used 2-3 tunnels as free stalker-proof corridors).',
    'The stalker finds you at 1.2% + 0.15% x Danger per 50 m, not 0.25% x Danger (v5 twist-aware parks chose weak headliners to halve the stalker).',
    'One member is scattered per two points of risk, not per point (v5 greedy started every breach alone).',
  ],
  breach: { tunnelsCarryPens: true, stalkerBase: 0.012, stalkerPerDanger: 0.0015, riskPerScatter: 2 },
});

const V7 = merge(V6, {
  version: 'v7',
  changes: [
    'Spectacle follows Danger: Brachiosaurus 8 -> 5, Triceratops 5 -> 4, Velociraptor 5 -> 6, Allosaurus 6 -> 7, Tyrannosaurus 9 -> 10 (v6: a herbivore park with Brachiosaurus Decks reached the IPO and survived 93%).',
    'Habituation x1.25, not x1.5 (v6: one walk into the headliner pen decided the thrill-seeker\'s run).',
  ],
  species: {
    brachio: { spectacle: 5 }, trike: { spectacle: 4 }, raptor: { spectacle: 6 }, allo: { spectacle: 7 }, rex: { spectacle: 10 },
  },
  breach: { habitMult: 1.25, reloadEnding: true },
});

const V8 = merge(V7, {
  version: 'v8',
  changes: [
    'Fodder gathers x1.5 at a Rail and x2 at a Deck where guests died, not x2 and x3; gunfire draws the headliner x1.5 for 150 m, not x2 for 200 m; lockers hold 18 shells, not 12 (v7: the thrill-seeker needed 11 reloads; fights, noise and carcasses multiplied into a death spiral).',
  ],
  breach: { carcassRail: 1.5, carcassDeck: 2, noiseMult: 1.5, noiseTiles: 3, lockerShells: 18 },
});

const V9 = merge(V8, {
  version: 'v9',
  changes: [
    'If you reload with nobody left, one member is waiting at that station. Clean survival is unchanged by this rule (v8: reloads at a station with no detail repeated the same death; the thrill-seeker averaged 7.8 reloads).',
    'Lockers back to 12 shells (v8: the larger lockers mostly helped station-heavy twist-aware parks; test A failed on 3 of 24 seeds).',
  ],
  breach: { reloadMember: true, lockerShells: 12 },
});

const V10 = merge(V9, {
  version: 'v10',
  changes: [
    'Packs share ground: at most one fodder attack per 50 m, at a chance capped at 15% (v9: three loose raptor packs stacked to an attack every two tiles; the thrill-seeker averaged 8.7 reloads).',
    'A fight with empty guns lands 45% of the time, not 60%.',
  ],
  breach: { fodderCap: 0.15, dryLand: 0.45 },
});

const V11 = merge(V10, {
  version: 'v11',
  changes: [
    'An animal still in its pen ambushes you once when you enter to repair it (v10: walls made small predators vanish from the level; walled Dilophosaurus was a free Fear source).',
    'The cull is a species number: Tyrannosaurus 3, Allosaurus 3, Velociraptor 2, Dilophosaurus 2, others 1 (v10: an Allosaurus headliner bought one more life than a T-rex for 7% less valuation; 54% of twist-aware picks used it).',
  ],
  species: { rex: { cull: 3 }, allo: { cull: 3 }, raptor: { cull: 2 }, dilo: { cull: 2 }, trike: { cull: 1 }, compy: { cull: 1 }, brachio: { cull: 1 } },
  breach: { homeAmbush: true },
});

const V12 = merge(V11, {
  version: 'v12',
  changes: [
    'You meet at most one animal per 50 m, at a chance of at most 15%, whatever is loose there; this replaces the fodder-only cap (v11: the thrill-seeker met the stalker, a loose Allosaurus and packs at once and averaged 5.6 reloads; quiet parks never reach the cap).',
  ],
  breach: { encounterCap: 0.15, fodderCap: 0 },
});

const V13 = merge(V12, {
  version: 'v13',
  changes: [
    'The stalker finds you at 1.5% + 0.15% x Danger per 50 m, not 1.2% + 0.15% (v12: test A held on 1 of 24 seeds, at the edge of its 5% limit; quiet parks are where the stalker is the main threat, while crowded parks already sit at the encounter cap).',
  ],
  breach: { stalkerBase: 0.015 },
});

const V14 = merge(V13, {
  version: 'v14',
  changes: [
    'Every keeper room you restore is also a save point. Clean survival is unchanged by this rule (v13: a reload replayed from the last station; the thrill-seeker\'s breach ran 97 minutes with reloads, the careful player\'s 68).',
  ],
  breach: { saveAtRepairs: true },
});

const V15 = merge(V14, {
  version: 'v15',
  changes: [
    'Each keeper room you restore opens a staff locker with 6 shells (paper playtest: the thrill-seeker reached the first Velociraptor Deck with 4 shells after the first keeper room\'s ambush; on v14 the first lethal hit came before any locker in 57% of thrill-seeker and 47% of careful breaches, about one in five with empty guns. A 12-shell bunker locker was tried first and rejected: test A failed on 2 of 24 seeds).',
  ],
  breach: { keeperLocker: 6 },
});

const V16 = merge(V15, {
  version: 'v16',
  changes: [
    'The stalker finds you at 1.8% + 0.15% x Danger per 50 m, not 1.5% (v15: the keeper-room locker fixed the empty-gun opening but lifted the twist-aware builder to 81% and failed test A on 3 of 24 seeds; the stalker is that builder\'s main killer, and crowded parks partly absorb the rise through the encounter cap).',
  ],
  breach: { stalkerBase: 0.018 },
});

const V17 = merge(V16, {
  version: 'v17',
  changes: [
    'A kill in operations costs 2.5 points of reputation on top of the restock, and an injury costs 0.6 points, not 1 (v16: the scripted operator chose lethal at 100% of incidents for every builder that plays for valuation, so stun against lethal was not a decision; the injury cost falls so that mean reputation and the IPO shares stay where v16 put them).',
  ],
  ops: { repPerKill: 0.025, repPerInjury: 0.006 },
});

const V18 = merge(V17, {
  version: 'v18',
  changes: [
    'The headliner kills three of your detail in the bunker if its Danger is 5 or more, and one otherwise: Velociraptor and Dilophosaurus now cull 3, not 2 (v17, 96 seeds: test A failed on 7 seeds; 5 of the 7 passing picks had a Velociraptor or Dilophosaurus headliner, four lives and a short walk).',
    'The stalker finds you at 2.0% + 0.15% x Danger per 50 m, not 1.8% (the same 96 picks under the cull change alone still passed test A on 3 seeds, all at 90-93%).',
  ],
  species: { raptor: { cull: 3 }, dilo: { cull: 3 } },
  breach: { stalkerBase: 0.02 },
});

const V19 = merge(V18, {
  version: 'v19',
  changes: [
    'Dilophosaurus spits from range: its hits land 14% of the time when you have the shells, not 8%; a Compsognathus swarm lands 7%, not 4% (v18, 96 seeds: test A passed at 4 of 96 seeds, under the 5% limit but with little margin; the twist-aware parks filled up with Dilophosaurus, 27% of their pens against 18% for greedy, because armed fights with small fodder almost never landed).',
  ],
  threat: { dilo: { land: 0.14 }, compy: { land: 0.07 } },
});

const VERSIONS = { v1: V1, v2: V2, v3: V3, v4: V4, v5: V5, v6: V6, v7: V7, v8: V8, v9: V9, v10: V10, v11: V11, v12: V12, v13: V13, v14: V14, v15: V15, v16: V16, v17: V17, v18: V18, v19: V19 };

function getRules(version) {
  const r = VERSIONS[version];
  if (!r) throw new Error(`unknown rules version ${version}`);
  return r;
}

module.exports = { getRules, VERSIONS, merge };
