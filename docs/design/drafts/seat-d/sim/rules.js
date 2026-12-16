'use strict';
// Every number the design uses lives here. design.md tables are printed from this
// file by `node sim/examples.js --tables`. Tags in comments: D derived, J judgment.

// Rulesets. v3 is the design. v0-v2 are earlier rules that the twist-aware builder broke, one change apart;
// DINOPARK_RULES=v0|v1|v2 replays them (with the final tuning) so sim/results.md can show each before and after.
//   v0: up to four paid bodyguard hires; a wall holds a T. rex; no underwriters' drill; IPO gate $1,000M.
//   v1: hires cut, the detail is six.
//   v2: no wall holds a T. rex.
//   v3: the underwriters' drill prices the response from the bunker; IPO gate $850M.
const RULESET = process.env.DINOPARK_RULES || 'v3';
const AT_LEAST = (v) => RULESET >= v;

const GRID = { W: 20, H: 14, TILE_M: 100 };
const STATION_RADIUS = 5; // D: 500 m regulation / 100 m tiles

// J: five species. a = appeal, d = danger. Costs in $M, upkeep in $M per day.
const SPECIES = {
  compy: {
    name: 'Compsognathus', d: 2, a: 2, cost: 2, upkeep: 0.004, dims: [[1, 2], [2, 1]], bigDims: [[2, 2]],
    home: 'forest', kind: 'fodder', rounds: 3, darts: 1, pArmed: 0.04, pUnarmed: 0.3,
  },
  raptor: {
    name: 'Velociraptor', d: 6, a: 4, cost: 5, upkeep: 0.008, dims: [[2, 2]], bigDims: [[2, 3], [3, 2]],
    home: 'forest', kind: 'fodder', rounds: 4, darts: 2, pArmed: 0.16, pUnarmed: 0.6,
  },
  trike: {
    name: 'Triceratops', d: 4, a: 5, cost: 5, upkeep: 0.008, dims: [[2, 3], [3, 2]], bigDims: [[3, 3]],
    home: 'open', kind: 'large', rounds: 99, darts: 3, pArmed: 0.18, pUnarmed: 0.5,
  },
  diplo: {
    name: 'Diplodocus', d: 3, a: 8, cost: 8, upkeep: 0.012, dims: [[3, 3]], bigDims: [[3, 4], [4, 3]],
    home: 'open', kind: 'large', rounds: 99, darts: 4, pArmed: 0.1, pUnarmed: 0.35,
  },
  rex: {
    name: 'Tyrannosaurus', d: 10, a: 8, cost: 14, upkeep: 0.016, dims: [[3, 3]], bigDims: [[3, 4], [4, 3]],
    home: 'rock', kind: 'large', rounds: 99, darts: 5, pArmed: 0.35, pUnarmed: 0.8,
  },
};
const SPECIES_KEYS = Object.keys(SPECIES);
const SEED_SPECIES = ['compy', 'raptor', 'trike', 'diplo']; // J: no T. rex in the seed round

// J: fence tiers. strength is the powered strength used for escape chance.
// holds: whether the fence still holds when the power dies in the breach.
const FENCES = [
  { name: 'wire', strength: 3, holds: false, view: 1.0, fear: 1.0, costPerEdge: 0.1 },
  { name: 'electric', strength: 7, holds: false, view: 0.85, fear: 0.7, costPerEdge: 0.3 },
  { name: 'wall', strength: 10, holds: true, view: 0.6, fear: 0.4, costPerEdge: 0.6 },
];

// J: viewing point gap = empty tiles between the viewing point and the pen (0, 1 or 2).
const GAP_THRILL = [1.5, 1.0, 0.6];
const GAP_FEAR = [1.0, 0.7, 0.4];
const SECOND_VIEW_SHARE = 0.5; // J
const FEAR_BAND = [4, 6]; // J: guests pay full thrill for fear 4 to 6
const FEAR_BAND_LOSS = 0.2; // J: per point outside the band
const FEAR_BAND_FLOOR = 0.2; // J
const HOME_THRILL = 1.1; // J
const HOME_ESCAPE = 0.5; // J
const BIG_PEN_THRILL = 0.9; // J
const BIG_PEN_ESCAPE = 0.7; // J
const PLATFORM_THRILL = 1.2; // J: owner stood on the platform at the opening
const TUNNEL_ESCAPE = 0.5; // J

const COST = {
  // J, $M
  visitorCenter: 4, lab: 4, routeTile: 0.5, routeTileRock: 1.0, viewingPoint: 1, penTile: 0.3,
  station: 5, tunnelTile: 0.4, bunker: 3, strongpoint: 3, flawFix: 0.5, detailHire: 3, // detailHire: v0 only
};
const UPKEEP = { station: 0.03, routeTile: 0.001, detailHire: 0.015 }; // J, $M per day; detailHire: v0 only

const ECON = {
  seedFund: 20, // J, $M
  seriesABase: 40, // J, $M
  seriesAPerSeedThrill: 2, // J, $M per point of the seed exhibit's thrill
  guestsPerRouteTile: 300, // J: capacity
  guestsPerThrill: 60, // J: demand
  ticket: 75, // J, $ per guest
  // valuation multiple = danger of the most dangerous animal on display (investors pay for danger)
  hurtDiscount: 0.01, // J: valuation loses 1% per guest hurt in operations
  hurtFloor: 0.5, // J
  compensation: 0.2, // J, $M per guest hurt
  ipoGate: AT_LEAST('v3') ? 850 : 1000, // J, $M, tuned with the sim
  containLine: AT_LEAST('v3') ? 1100 : 1300, // J, $M: contain ending offered at or above this valuation
  drill: AT_LEAST('v3'), // the underwriters' drill counts against the valuation
  attendance: [0.4, 0.7, 1.0], // J: share of full guests on operations days 1-3
  bridgeAttendance: [0.7, 1.0], // J: the two extra days after a bridge round
  bridgeCash: 15, // J, $M
  baseDetail: 6, maxPens: 6, // J: the detail is six people
  maxHires: AT_LEAST('v1') ? 0 : 4, // v0 sold up to four extra members; cut after the sim
};

// J: daily escape chance by powered margin = fence strength - danger.
function escapeBase(margin) {
  if (margin >= 3) return 0.04;
  if (margin >= 0) return 0.12;
  if (margin >= -3) return 0.3;
  return 0.6;
}
const FLAW_CHANCE = 0.3; // J: a pen has a hidden flaw
const FLAW_ESCAPE = 3; // J

const OPS = {
  responseBase: 10, responsePerTile: 10, // J, seconds: a response jeep covers a 100 m tile in 10 s
  stunStop: 20, stunStopDangerous: 30, lethalStop: 5, // J, seconds; dangerous = danger >= 6
};

const BREACH = {
  cullPer: 3, // J: one member per 3 points of the breaker's danger, rounded up; never the whole detail
  boltHoleTiles: 6, // J: bunker at least this far from every pen
  stalkBase: 13, stalkPerDanger: 0.5, // J: minutes between stalker visits, wherever you are
  carryRounds: 12, carryDarts: 6, // J
  secRoute: 20, secOpen: 30, secForest: 40, secRock: 40, secPen: 30, secTunnel: 12, // J
  secEncounter: 40, secFix: 45, secStation: 20, secDeath: 60, // J
  packsPerFodderPen: 3, // J
  riskPerPack: 2, // J: every two risk points add one fodder pack on the route
  fodderZone: 3, largeZone: 2, // J, tiles around the pen
  largeEncounterChance: 0.6, // J, per entry into a wanderer's zone
  largeRest: 180, // J, seconds a wanderer stays down after an encounter
  forestAmbush: 1.5, // J
  maxDeaths: 3, // J: the third death ends the run
  // J: no wall holds an animal of this danger or more. v2 rule: a second T. rex behind a wall was the dominant build.
  wallBreaker: AT_LEAST('v2') ? 10 : 11,
  parMinutes: 25, // J: generator pads the level to at least this
  fixWaveChance: 0.35, // J: a fodder pack hits while you fix a relay, if fodder is loose
  fodderRescuerDies: 0.5, // J: a rescuer who stops fodder dies half the time; one who stops a large animal always dies
};

function fearBand(f) {
  const [lo, hi] = FEAR_BAND;
  const dist = f < lo ? lo - f : f > hi ? f - hi : 0;
  return Math.max(FEAR_BAND_FLOOR, 1 - FEAR_BAND_LOSS * dist);
}

module.exports = {
  RULESET, GRID, STATION_RADIUS, SPECIES, SPECIES_KEYS, SEED_SPECIES, FENCES, GAP_THRILL, GAP_FEAR,
  SECOND_VIEW_SHARE, FEAR_BAND, FEAR_BAND_LOSS, FEAR_BAND_FLOOR, HOME_THRILL, HOME_ESCAPE,
  BIG_PEN_THRILL, BIG_PEN_ESCAPE, PLATFORM_THRILL, TUNNEL_ESCAPE, COST, UPKEEP, ECON,
  escapeBase, FLAW_CHANCE, FLAW_ESCAPE, OPS, BREACH, fearBand,
};
