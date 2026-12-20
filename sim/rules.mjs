// Every constant of docs/design/01-mechanics.md in one table (section 3). Rule numbers
// in comments are the document's. Tuning rounds change values here only; sim/tuning.md
// lists every change with the measurement behind it.

export const W = 30; // cells east-west (rule 2)
export const H = 20; // cells north-south
export const COVER = 10; // 500 m regulation, in cells along walk and service roads (rule 36)
export const SIGHT = 2; // largest gap a viewing point can see across (rule 20)
export const OPS_DAYS = 6; // rule 46

export const TERRAIN = { OPEN: 0, FOREST: 1, RIDGE: 2, WATER: 3 };

// Table 3.5. Six species (R1): no brachiosaurus, no spinosaurus.
export const SPECIES = {
  gallimimus: { size: 3, diet: 'herb', awe: 3, menace: 1, strength: 1, price: 3, role: 'flock', starter: true },
  stegosaurus: { size: 4, diet: 'herb', awe: 5, menace: 2, strength: 2, price: 6, role: 'large', starter: true },
  triceratops: { size: 4, diet: 'herb', awe: 6, menace: 3, strength: 2, price: 8, role: 'large' },
  dilophosaurus: { size: 3, diet: 'pred', awe: 4, menace: 5, strength: 1, price: 5, role: 'fodder', packs: 1, starter: true },
  velociraptor: { size: 3, diet: 'pred', awe: 5, menace: 7, strength: 2, price: 9, role: 'fodder', packs: 2, clever: true },
  tyrannosaurus: { size: 5, diet: 'pred', awe: 9, menace: 9, strength: 3, price: 18, role: 'large' },
};
export const SPECIES_NAMES = Object.keys(SPECIES);
export const STARTERS = SPECIES_NAMES.filter((s) => SPECIES[s].starter);

// Tables 3.1 and 3.6.
export const COST = {
  visitorCenter: 6,
  lab: 6,
  bunker: 4,
  strongpoint: 6,
  station: 10,
  pen: { 3: 2, 4: 3, 5: 5 },
  fencePerCell: { 1: 0, 2: 0.25, 3: 0.6 }, // a pen has 4 x side fence cells (rule 12)
  platform: 2,
  deck: 4,
  path: 0.2,
  glass: 1.5,
  keeperTunnel: 0.4, // per cell of length, lab to pen (rule 16)
  delivery: 5, // per animal, waived by an errand (rule 11)
};

export const FUNDING = {
  seed: 28,
  seriesABase: 80,
  seriesAPerDemoThrill: 3,
  demoGate: 3,
  ipoGate: 600, // rule 59
  containLine: 1200, // rule 60 says 850; tuned (R6), see sim/tuning.md
  bridgeDays: 3,
  bridgeCash: 20,
};

// Table 3.2.
export const PROX_THRILL = { inside: 2.0, fence: 1.5, near: 1.0, far: 0.6 };
export const PROX_FEAR = { inside: 1.0, fence: 1.0, near: 0.7, far: 0.4 };
export const CLOSENESS = { inside: 0.5, fence: 0.5, near: 0.3, far: 0.15 };
export const TIER_VIS = { 1: 1.0, 2: 0.9, 3: 0.7 };
export const TIER_FEAR = { 1: 1.2, 2: 1.0, 3: 0.6 };
export const NOVELTY = [1, 0.5, 0.25];
export const RATING = {
  deckThrill: 1.5,
  deckFear: 1.2,
  ridgeThrill: 1.25,
  hungryThrill: 1.2,
  habitatVis: 0.8,
  revealCells: 5,
  reveal: 1.25,
  finale: 1.5,
  lullCells: 12,
  lullPenalty: 3,
  fearLow: 4,
  fearHigh: 7,
  boredPerPoint: 0.1,
  panicPerPoint: 0.15,
  fitFloor: 0.4,
  hungryRange: 3,
  habitatShare: 1 / 3,
  sweetSpot: 1.15,
};

export const CAPACITY = { platform: 400, deck: 300, glass: 500, max: 4000 };
export const ECON = {
  guestsPerAppeal: 40,
  ticketBase: 30,
  ticketPerAppeal: 1.0,
  opexBase: 4,
  opexStation: 3,
  opexPen: 1,
  opexSpeciesShare: 0.1,
  multipleBase: 6,
};

// Table 3.4 and rules 47 to 57.
export const OPS = {
  basePerTierGap: 3,
  hungry: 4,
  deck: 4,
  habitat: -4,
  keeperTunnel: -4,
  defect: 6,
  defectChance: 0.35,
  minDaily: 1,
  minBreaches: 2,
  maxBreaches: 4,
  incidentPerCell: 0.06,
  incidentFreeCells: 3,
  incidentCap: 0.7,
  stunIncident: 1.5,
  shelter: 0.5,
  shelterRange: 10,
  incidentCost: 0.1,
  killCost: 0.02,
  stunInjury: 0.15, // doc 0.3; tuned, see sim/tuning.md
  testRideBonus: 0.1,
  drillFreeCells: 6, // rule 57
  drillPerCell: 0.02,
  drillCap: 0.3,
  boltHoleCells: 12, // rule 40: bunker this far in a straight line from every pen
};

// Rules 11, 42 to 45, 64 and 78.
export const RISK = { inspect: 8, errand: 8, testRide: 10, maxScattered: 2, perPack: 20 };

// Table 3.7 and section 3.8.
export const BREACH = {
  detail: 6,
  companions: 1,
  cullPerStrength: 1, // cull = strength x this, minus boltHoleCull (rule 63)
  cullOffset: 1, // doc 0; tuned, see sim/tuning.md
  boltHoleCull: 1,
  maxCull: 3, // rule 63 has no cap; tuned, see sim/tuning.md
  ammoStart: 18, // doc 12; tuned
  ammoMax: 36, // doc 24; tuned
  flaresStart: 1,
  flaresMax: 1,
  roundsPerPackStrength: 3,
  compyStrength: 1,
  territory: 5,
  labPacks: 3, // doc 2; tuned
  valuationPerPack: 150,
  maxCrowdPacks: 3, // rule 78 has no cap; tuned, see sim/tuning.md
  riskPackStrength: 1,
  relayMin: 2,
  relayMax: 6,
  maxWaypoints: 8,
  targetLow: 30,
  targetHigh: 40,
  // estimate = scale x (opening + perCell x tour + perPack x packs + perRelay x relays + perStrike x tour / mean strike distance)
  estScale: 1.05, // doc 1.3; tuned
  minutesOpening: 3,
  minutesPerCell: 0.3,
  minutesPerFight: 0.5,
  minutesPerRelay: 1,
  minutesPerStrike: 1.5,
  strikeMin: 14, // doc 20; tuned
  strikeMax: 24, // doc 36; tuned
  strikeDraws: 12,
  callCells: 3,
  // the abstract fight and evasion model of seat-a (section 3.8)
  packLethalBase: 0.13,
  packLethalSkill: 0.45,
  packLethalDry: 0.65,
  largeEncounterPerCell: 0.04,
  largeEvadeBase: 0.85,
  largeEvadePerMenace: 0.05,
  largeEvadeSkill: 0.3,
  flareEscape: 0.2,
  refugeEscape: 0.05, // sim-only, first set at 0.15; tuned // a station, the strongpoint or an open hatch within callCells when the call sounds
  refugeCells: 3,
  coverEscape: 0.05, // forest within 2 cells breaks line of sight; sim-only, first set at 0.1; tuned
  restCells: 15,
  fodderSaveDeath: 0.5, // doc 0.65; tuned
  largeSaveDeath: 0.85,
  maxReloads: 25, // the sim's give-up, not a rule (rule 86: no count of deaths ends the run)
  containShare: 1.0,
  escapeShare: 0.35,
  deathShareCost: 0.1,
  minShare: 0.05,
};

// The roster (rule 3), and who each risky act names (rule 44).
export const ROSTER = ['Okafor', 'Reyes', 'Dana', 'Marsh', 'Abara', 'Lindqvist'];

// Grid step costs of section 4.
export const STEP = { path: 1, open: 1, emptyPen: 1, glass: 1, station: 1, forest: 2, heldPen: 3 };

// Apply overrides "PATH.key=value,..." from the DINOPARK_TUNE environment variable, so a
// tuning round can be rerun without editing this file.
const TABLES = { FUNDING, OPS, RISK, BREACH, COST, ECON, RATING, STEP };
export function applyTune(spec) {
  if (!spec) return;
  for (const part of spec.split(',')) {
    const [k, v] = part.split('=');
    const [table, ...rest] = k.trim().split('.');
    let o = TABLES[table];
    if (!o) throw new Error(`unknown table ${table}`);
    for (let i = 0; i < rest.length - 1; i++) o = o[rest[i]];
    o[rest[rest.length - 1]] = Number(v);
  }
}
applyTune(process.env.DINOPARK_TUNE);
