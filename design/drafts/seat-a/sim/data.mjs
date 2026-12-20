// Every rule number in one place. design.md section 3 is generated from the same values.

export const W = 30; // cells east-west
export const H = 20; // cells north-south
export const CELL_M = 50; // metres per cell
export const COVER = 10; // 500 m regulation radius, in cells (Euclidean)
export const NEAR = 6; // 300 m: "near" for bunker rules
export const SIGHT = 2; // largest gap a viewing point can see across
export const OPS_DAYS = 6;

export const TERRAIN = { OPEN: 0, FOREST: 1, RIDGE: 2, WATER: 3 };

// size = pen side in cells. strength is compared with fence tier in the breach.
export const SPECIES = {
  gallimimus: { size: 3, diet: 'herb', awe: 3, menace: 1, strength: 1, price: 3, role: 'flock', starter: true },
  stegosaurus: { size: 4, diet: 'herb', awe: 5, menace: 2, strength: 2, price: 6, role: 'large', starter: true },
  triceratops: { size: 4, diet: 'herb', awe: 6, menace: 3, strength: 2, price: 8, role: 'large' },
  brachiosaurus: { size: 5, diet: 'herb', awe: 8, menace: 1, strength: 2, price: 12, role: 'large', tall: true },
  dilophosaurus: { size: 3, diet: 'pred', awe: 4, menace: 5, strength: 1, price: 5, role: 'fodder', packs: 1, starter: true },
  velociraptor: { size: 3, diet: 'pred', awe: 5, menace: 7, strength: 2, price: 9, role: 'fodder', packs: 2, clever: true },
  spinosaurus: { size: 5, diet: 'pred', awe: 7, menace: 8, strength: 3, price: 15, role: 'large', swimmer: true },
  tyrannosaurus: { size: 5, diet: 'pred', awe: 9, menace: 9, strength: 3, price: 18, role: 'large' },
};
export const SPECIES_NAMES = Object.keys(SPECIES);
export const STARTERS = SPECIES_NAMES.filter((s) => SPECIES[s].starter);

export const COST = {
  visitorCenter: 6,
  lab: 6,
  bunker: 4,
  strongpoint: 6,
  station: 10,
  pen: { 3: 2, 4: 3, 5: 5 },
  fencePerCell: { 1: 0, 2: 0.25, 3: 0.6 }, // per cell of fence; a pen has 4 x size cells of fence
  platform: 2,
  deck: 4,
  path: 0.2,
  bridge: 1,
  glass: 1.5,
  keeperTunnel: 0.4,
  escort: 5, // delivery escort fee per species, waived by an errand
};

export const FUNDING = {
  seed: 28,
  seriesABase: 80,
  seriesAPerDemoThrill: 3,
  demoGate: 3, // demo moment thrill needed to close Series A
  ipoGate: 600, // $M valuation needed to go public (tuned by sim)
  bridgeDays: 3,
  bridgeCash: 20, // $M the bridge round adds; the sim's builders keep it as cash
};

// Moments.
export const PROX = ['inside', 'fence', 'near', 'far'];
export const PROX_THRILL = { inside: 2.0, fence: 1.5, near: 1.0, far: 0.6 };
export const PROX_FEAR = { inside: 1.0, fence: 1.0, near: 0.7, far: 0.4 };
export const CLOSENESS = { inside: 0.5, fence: 0.5, near: 0.3, far: 0.15 }; // headline multiple
export const TIER_VIS = { 1: 1.0, 2: 0.9, 3: 0.7 };
export const TIER_FEAR = { 1: 1.2, 2: 1.0, 3: 0.6 };
export const NOVELTY = [1, 0.5, 0.25];
export const RATING = {
  deckThrill: 1.5,
  deckFear: 1.2,
  ridgeThrill: 1.25,
  hungryThrill: 1.2,
  swimmerThrill: 1.3,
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
  sweetSpot: 1.15, // an inspected pen's moments
};

export const CAPACITY = { platform: 400, deck: 300, glass: 500, max: 4000 };
export const ECON = {
  guestsPerAppeal: 40, // demand: guests a day per point of appeal
  ticketBase: 30,
  ticketPerAppeal: 1.0,
  opexBase: 4,
  opexStation: 3,
  opexPen: 1,
  opexSpeciesShare: 0.1,
  multipleBase: 6,
};

// Operations (small breaches).
export const OPS = {
  basePerTierGap: 3, // % a day per point of (strength - tier + 2)
  hungry: 4,
  deck: 4,
  habitat: -4,
  keeperTunnel: -4,
  defect: 6,
  vetCare: -3, // pen within 500 m of the lab
  defectChance: 0.35,
  minDaily: 1,
  minBreaches: 2,
  maxBreaches: 4,
  incidentPerCell: 0.06, // incident chance per cell of response distance beyond 3
  incidentFreeCells: 3,
  incidentCap: 0.7,
  stunIncident: 1.5,
  bunkerDelayPerCell: 0.04, // incident chance per cell the bunker sits beyond 300 m of the pen
  shelter: 0.5, // strongpoint within COVER of the pen
  incidentCost: 0.1, // share of valuation per incident
  killCost: 0.02,
  stunInjury: 0.3, // chance a stun on strength 3 injures the responding guard
  testRideBonus: 0.1,
};

// Personal risk.
export const RISK = { inspect: 8, errand: 8, testRide: 10, forwardBunker: 15, maxScattered: 2, perPack: 20, packStrength: 1 };

// Breach.
export const BREACH = {
  detail: 5,
  cull: 1,
  ammoStart: 12,
  ammoMax: 24,
  roundsPerPackStrength: 3,
  packStrength: { compy: 1, dilophosaurus: 1, velociraptor: 2 },
  territory: 5,
  labPacks: 2,
  valuationPerPack: 150, // $M of IPO valuation per feeding pack
  vcPacks: 1,
  relayMin: 2,
  relayMax: 5,
  minutesPerCell: 0.3,
  minutesPerFight: 0.5,
  minutesPerRelay: 1,
  minutesOpening: 3,
  targetLow: 25,
  targetHigh: 40,
  // abstract play
  packLethalBase: 0.13,
  packLethalSkill: 0.45,
  packLethalDry: 0.65,
  largeEncounterPerCell: 0.04,
  largeEvadeBase: 0.85,
  largeEvadePerMenace: 0.05,
  largeEvadeSkill: 0.3,
  driveOffCells: 15,
  stalkerRelays: 'second and last', // the headline comes for you at these relays
  fodderSaveDeath: 0.65,
  largeSaveDeath: 0.85,
  maxDeaths: 3,
  containShare: 1.0,
  escapeShare: 0.35,
  deathShareCost: 0.1,
  minShare: 0.05,
};
