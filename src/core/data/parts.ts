/**
 * The parts table (section 3 of docs/design/01-mechanics.md, table "Parts and their two
 * meanings"), the fence tiers and the viewing kinds. Every price is in millions of dollars.
 */
import type { FenceSpec, PartId, PartSpec, ViewingSpec } from '../../contract/catalog.ts'
import type { BuildingKind, FenceTier, ViewingKind } from '../../contract/park.ts'

export const PARTS: Readonly<Record<PartId, PartSpec>> = {
  pen: {
    id: 'pen', label: 'Pen', cost: { per: 'penSide', costM: { 3: 2, 4: 3, 5: 5 } }, upkeepM: 1, footprint: null,
    assets: ['ground.pen', 'fence.wire', 'gate.pen'],
    placement: 'A square whose side the species sets; may not touch another pen, water or a building.',
    builderMeaning: 'Holds one species; its size and terrain set habitat.',
    breachMeaning: 'An arena if its animal is held; a shortcut if empty.',
    rules: ['r6', 'r7', 'r8'],
  },
  fence2: {
    id: 'fence2', label: 'Electric fence (tier 2)', cost: { per: 'fenceCell', costM: 0.25 }, upkeepM: 0, footprint: null,
    assets: ['fence.electric'],
    placement: 'Upgrades a whole pen.',
    builderMeaning: 'Less visibility and fear, fewer small breaches.',
    breachMeaning: 'Holds strength 1; the seed decides at 2.',
    rules: ['r7'],
  },
  fence3: {
    id: 'fence3', label: 'Moat and wall (tier 3)', cost: { per: 'fenceCell', costM: 0.6 }, upkeepM: 0, footprint: null,
    assets: ['fence.heavy', 'ground.moat'],
    placement: 'Upgrades a whole pen.',
    builderMeaning: 'Much less visibility and fear; the fewest small breaches.',
    breachMeaning: 'Holds strength 2; the seed decides at 3.',
    rules: ['r7'],
  },
  path: {
    id: 'path', label: 'Path', cost: { per: 'cell', costM: 0.2 }, upkeepM: 0, footprint: null,
    assets: ['ground.path', 'fence.light'],
    placement: 'Any dry open, forest or ridge cell outside pens and buildings; paid once per cell.',
    builderMeaning: 'Orders the moments; sets reveals and lulls.',
    breachMeaning: 'The spine of the level.',
    rules: ['r12', 'r13'],
  },
  glass: {
    id: 'glass', label: 'Glass tunnel', cost: { per: 'cell', costM: 1.5 }, upkeepM: 0, footprint: null,
    assets: ['tunnel.glass'],
    placement: 'A straight run of cells through one pen, joining the walk on both sides.',
    builderMeaning: 'An inside moment: x2 thrill, no fence to dim or calm it.',
    breachMeaning: 'A corridor through an empty pen, or a fishbowl with the animal home.',
    rules: ['r13', 'r16'],
  },
  platform: {
    id: 'platform', label: 'Viewing platform', cost: { per: 'each', costM: 2 }, upkeepM: 0, footprint: { w: 1, h: 1 },
    assets: ['platform.viewing'],
    placement: 'On the walk, facing one pen, at the fence or one or two cells from it.',
    builderMeaning: 'A moment; 400 guests a day.',
    breachMeaning: 'A relay site; packs feed there.',
    rules: ['r14', 'r15'],
  },
  deck: {
    id: 'deck', label: 'Feeding deck', cost: { per: 'each', costM: 4 }, upkeepM: 0, footprint: { w: 1, h: 1 },
    assets: ['platform.deck'],
    placement: 'On the walk at the fence of one pen.',
    builderMeaning: 'x1.5 thrill, x1.2 fear; its pen breaches 4 points more a day.',
    breachMeaning: 'A relay site where the crowd was thickest.',
    rules: ['r15'],
  },
  station: {
    id: 'station', label: 'Security station', cost: { per: 'each', costM: 10 }, upkeepM: 3, footprint: { w: 1, h: 1 },
    assets: ['station.security', 'station.ammo', 'prop.sign.regulation'],
    placement: 'Any dry cell outside pens; gets a free service road to the walk.',
    builderMeaning: 'Required within 500 m of every public area; sends response teams.',
    breachMeaning: 'Refills to 24 rounds and saves; scattered members wait here.',
    rules: ['r30'],
  },
  keeperTunnel: {
    id: 'keeperTunnel', label: 'Keeper tunnel', cost: { per: 'cell', costM: 0.4 }, upkeepM: 0, footprint: null,
    assets: ['tunnel.keeper', 'tunnel.keeper.hatch'],
    placement: 'From the lab to one pen; paid per cell between them.',
    builderMeaning: 'Its pen breaches 4 points less a day.',
    breachMeaning: 'A safe way between the lab and the pen; opens only when that pen is loose.',
    rules: ['r34', 'R7'],
  },
  bunker: {
    id: 'bunker', label: 'Command bunker', cost: { per: 'each', costM: 4 }, upkeepM: 0, footprint: { w: 1, h: 1 },
    assets: ['building.bunker', 'bunker.interior', 'bunker.console'],
    placement: 'Anywhere on dry land.',
    builderMeaning: 'Response time: incidents rise for every cell beyond 300 m from a pen; the drill times it at the IPO.',
    breachMeaning: 'Where the breach and the cull start.',
    rules: ['r32', 'R3'],
  },
  strongpoint: {
    id: 'strongpoint', label: 'Strongpoint', cost: { per: 'each', costM: 6 }, upkeepM: 0, footprint: { w: 1, h: 1 },
    assets: ['building.strongpoint', 'vehicle.helicopter'],
    placement: 'At least 500 m from the bunker and within 500 m of the walk.',
    builderMeaning: 'Shelter halves incidents within 500 m.',
    breachMeaning: 'The goal and the ending.',
    rules: ['r33'],
  },
  lab: {
    id: 'lab', label: 'Research lab', cost: { per: 'each', costM: 6 }, upkeepM: 0, footprint: { w: 2, h: 2 },
    assets: ['building.lab'],
    placement: 'Any dry land outside pens.',
    builderMeaning: 'Vet care within 500 m: pens there breach 3 points less a day.',
    breachMeaning: 'Two compy packs at the nearest relay; the root of every keeper tunnel.',
    rules: ['r35', 'r51'],
  },
  visitorCenter: {
    id: 'visitorCenter', label: 'Visitor center', cost: { per: 'each', costM: 6 }, upkeepM: 0, footprint: { w: 2, h: 2 },
    assets: ['building.visitor-center'],
    placement: 'On the south edge of the site.',
    builderMeaning: 'Start and end of the guest walk.',
    breachMeaning: "Where the walk's spine begins.",
    rules: ['r2', 'r12'],
  },
}

export const BUILDING_PART: Readonly<Record<BuildingKind, PartId>> = {
  visitorCenter: 'visitorCenter',
  lab: 'lab',
  bunker: 'bunker',
  strongpoint: 'strongpoint',
}

/** Table 3.2, the fence columns. */
export const FENCES: Readonly<Record<FenceTier, FenceSpec>> = {
  1: { tier: 1, label: 'Wire', asset: 'fence.wire', visibility: 1.0, fear: 1.2, costPerFenceCellM: 0, holds: 0, ties: 1 },
  2: { tier: 2, label: 'Electric', asset: 'fence.electric', visibility: 0.9, fear: 1.0, costPerFenceCellM: 0.25, holds: 1, ties: 2 },
  3: { tier: 3, label: 'Moat and wall', asset: 'fence.heavy', visibility: 0.7, fear: 0.6, costPerFenceCellM: 0.6, holds: 2, ties: 3 },
}

/** Rule 25's capacities. */
export const VIEWING: Readonly<Record<ViewingKind, ViewingSpec>> = {
  platform: { kind: 'platform', part: 'platform', capacity: 400 },
  deck: { kind: 'deck', part: 'deck', capacity: 300 },
  glass: { kind: 'glass', part: 'glass', capacity: 500 },
}
