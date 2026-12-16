'use strict';
// Every number the simulation uses. design.md section 3 prints these tables.
// getRules(version) returns the base rules with that version's overrides applied,
// so every rules version stays runnable side by side.

const BASE = {
  version: 'v1',
  W: 40, H: 24, CELL_M: 50,

  // Money, in $M unless named otherwise.
  budget: 75,              // seed 15 + Series A 60
  labCost: 5, bunkerCost: 3, strongpointCost: 3,
  routeCellCost: 0.05, stationCost: 4, tunnelCellCost: 0.3, fixFlawCost: 0.5,
  tunnelMaxCells: 14,
  stationRadiusCells: 10,  // 500 m
  strongpointMinCells: 8,  // 400 m from the bunker

  // Running costs, $k per day.
  stationUpkeep: 8, tunnelUpkeep: 2, routeUpkeepPerCell: 0.1,

  // Valuation.
  ticketBase: 40, ticketPerThrill: 1.0, demandPerThrill: 60,
  multipleBase: 5, multiplePerThrill: 0.1, founderPremium: 0,
  capPerRouteCell: 30,
  injuryConfidence: 0.03, confidenceFloor: 0.5,
  ipoGate: 260,            // $M
  strongIpo: 1.25,         // contain ending unlocked at gate x this

  // Safety and comfort.
  safetyPerFear: 2.5, safetyPerStation: 3,
  comfortLow: 35, comfortHigh: 70, comfortDropLow: 0.03, comfortDropHigh: 0.015, comfortTameFloor: 0.4,

  // Proximity bonuses.
  preyBonus: 1.2, preyGapCells: 2, preyStress: 0.05,
  panoramaShare: 0.8, buildUp: 1.15, repeatDecay: 0.5, roomyThrill: 0.9,
  footageBonus: 1.1,
  labVetCells: 3, labVetIncident: -0.03,

  // Operations.
  opsDays: 3,
  incidentByGap: [0.03, 0.12, 0.30], // fence tier >= strength, 1 below, 2 below
  flawIncident: 0.10, tunnelIncident: -0.05, roomyIncident: -0.04, incidentFloor: 0.01,
  flawChance: 0.3,
  injuryCellsCarn: 5, injuryCellsHerb: 8,
  stunExtra: { pack: 1, large: 2 }, killConfidence: 0.04,

  // Breach.
  detail: 6,
  cullFarCells: 6, // bunker at least 300 m from apex pen: cull -1
  ammoStart: 12, ammoMax: 24, flareStart: 1, flareMax: 2,
  aim: 0.85,
  hazardHunt: 0.02, hazardRoamLarge: 0.01, hazardRoamPack: 0.012,
  hazardLurkLarge: 0.06, hazardLurkPack: 0.08,
  lurkCells: 4,
  homeNoticeLarge: 0.6, homeNoticePack: 0.8,
  flareAvoid: 0.2,
  repairCall: 0.7,
  scavengerPerGuests: 150,
  scavenger: { rounds: 1, leap: 0.35 },
  hatchery: { pack: 3, rounds: 2, leap: 0.8 },
  homeGatePenalty: 15, lurkWeight: 3, tunnelWeight: 0.8,
  memberDetourCells: 10, lowAmmo: 6,
  metersPerMinute: 150, minutesPerEncounter: 0.6, minutesPerRepair: 0.5, openingMinutes: 3,
  maxDeaths: 8,
  breakageOrder: 'time', paceCountsThreats: true, minObjectives: 3, paceMin: 22, paceMax: 28, refWalkCells: 250, densityMin: 0.6, densityMax: 2.0,
};

const SPECIES = {
  compy:   { name: 'Compsognathus', key: 'c', carnivore: true,  kind: 'pack',  size: 3, cost: 2,  thrill: 2,  danger: 1, strength: 1, cull: 0, pack: 6, rounds: 1, leap: 0.25, upkeep: 3 },
  dilo:    { name: 'Dilophosaurus', key: 'd', carnivore: true,  kind: 'pack',  size: 3, cost: 4,  thrill: 5,  danger: 3, strength: 2, cull: 1, pack: 3, rounds: 1, leap: 0.5,  upkeep: 4 },
  raptor:  { name: 'Velociraptor',  key: 'r', carnivore: true,  kind: 'pack',  size: 4, cost: 7,  thrill: 9,  danger: 6, strength: 3, cull: 2, pack: 3, rounds: 2, leap: 0.8,  upkeep: 6 },
  trike:   { name: 'Triceratops',   key: 'k', carnivore: false, kind: 'large', size: 5, cost: 6,  thrill: 5,  danger: 3, strength: 2, cull: 1, avoid: 0.7,  upkeep: 6 },
  brachio: { name: 'Brachiosaurus', key: 'b', carnivore: false, kind: 'large', size: 6, cost: 8,  thrill: 6,  danger: 1, strength: 1, cull: 0, avoid: 0.85, upkeep: 8 },
  rex:     { name: 'Tyrannosaurus', key: 't', carnivore: true,  kind: 'large', size: 6, cost: 14, thrill: 14, danger: 9, strength: 3, cull: 3, avoid: 0.55, upkeep: 10 },
};

const FENCES = {
  wire:     { tier: 1, key: ':', costPerCell: 0.05, vis: 1.0,  fear: 1.0 },
  electric: { tier: 2, key: '+', costPerCell: 0.12, vis: 0.85, fear: 0.6 },
  wall:     { tier: 3, key: '=', costPerCell: 0.25, vis: 0.55, fear: 0.3 },
};

const VIEWS = {
  overlook: { key: 'o', reach: 2, prox: 0.6, fear: 0.4, cost: 0.5, cap: 500, single: false },
  window:   { key: 'w', reach: 1, prox: 1.0, fear: 1.0, cost: 1.5, cap: 300, single: false },
  deck:     { key: 'D', reach: 1, prox: 1.5, fear: 1.8, cost: 3.0, cap: 150, single: true },
};

// Rule changes found by the simulation. Each entry names what it changes.
const VERSIONS = {
  v1: {},
  // v2: v1 showed that skipping personal risk was a cheap, near-certain way to survive.
  // Investors now pay for a founder who walks the park, so skipping risk costs valuation.
  v2: {
    founderPremium: 0.5,          // each risk point adds 0.5 to the valuation multiple
    breakageOrder: 'thrill',      // breakages go to the most thrilling exhibits first
    comfortLow: 50, comfortHigh: 80, // guests want to feel some danger, not much
    incidentByGap: [0.03, 0.15, 0.40], injuryConfidence: 0.04,
    fences: { electric: { vis: 0.9, costPerCell: 0.1 }, wall: { vis: 0.75, costPerCell: 0.15 } },
    ipoGate: 340,                 // recalibrated: the greedy builder clears it 91% of the time over 500 runs
    minObjectives: 2, paceMin: 18, paceMax: 22, paceCountsThreats: false, // v1 breaches ran past 60 minutes in sprawling parks
  },
};
// v3: the paper playtest of the thrill-seeker's breach found a death loop at the bunker door when every
// survivor was scattered. The door now happens once: a death there restarts you outside the bunker.
// (A first fix, one bodyguard who never scatters, made the median twist-aware build survive 88% on
// 40 seeds, a dominant build again, so it was dropped.)
VERSIONS.v3 = { ...VERSIONS.v2, doorOnce: true };
// v4: the strong twist-aware search (9x budget) kept members with them by skipping risk actions. Nobody leaves the bunker with you.
VERSIONS.v4 = { ...VERSIONS.v3, restWaitNear: true };

function getRules(version = 'v1') {
  const over = VERSIONS[version];
  if (!over) throw new Error(`unknown rules version ${version}`);
  const R = { ...BASE, ...over, version };
  R.SPECIES = JSON.parse(JSON.stringify(SPECIES));
  R.FENCES = JSON.parse(JSON.stringify(FENCES));
  R.VIEWS = JSON.parse(JSON.stringify(VIEWS));
  if (over.species) for (const k of Object.keys(over.species)) Object.assign(R.SPECIES[k], over.species[k]);
  if (over.fences) for (const k of Object.keys(over.fences)) Object.assign(R.FENCES[k], over.fences[k]);
  if (over.views) for (const k of Object.keys(over.views)) Object.assign(R.VIEWS[k], over.views[k]);
  return R;
}

module.exports = { getRules, VERSIONS };
