/**
 * Table 3.6 of docs/design/01-mechanics.md (parts and their two meanings), with the costs of table
 * 3.1 and the fence factors of table 3.2. Prices are millions of dollars.
 */
import type { BuildingKind } from '../../contract/builder.ts'
import type { FenceDef, PartDef, PartKind, ViewDef } from '../../contract/catalog.ts'
import type { FenceTier, ViewKind } from '../../contract/park.ts'

export const PARTS: Readonly<Record<PartKind, PartDef>> = {
  pen: {
    kind: 'pen', name: 'Pen', cost: { per: 'side', costM: { 3: 2, 4: 3, 5: 5 } }, upkeepPerYearM: 1, footprint: null,
    assets: ['ground.pen', 'fence.wire'],
    builderMeaning: 'Holds one species; terrain sets habitat; distance to herbivores sets hungry.',
    breachMeaning: 'An arena with its animal home, or open ground and a shortcut when it is loose.',
    rules: [9, 10, 12, 14, 15],
  },
  gate: {
    kind: 'gate', name: 'Pen gate', cost: { per: 'each', costM: 0 }, upkeepPerYearM: 0, footprint: null,
    assets: ['gate.pen'],
    builderMeaning: 'Where keepers enter; faces the walk.',
    breachMeaning: 'The only way into a held pen on foot; the contain point for the headline.',
    rules: [13, 69, 93],
  },
  fence2: {
    kind: 'fence2', name: 'Electric fence (tier 2)', cost: { per: 'fenceCell', costM: 0.25 }, upkeepPerYearM: 0, footprint: null,
    assets: ['fence.electric'],
    builderMeaning: 'Lowers visibility and fear; fewer small breaches.',
    breachMeaning: 'Decides who is loose: holds strength 1, ties at 2.',
    rules: [12, 68],
  },
  fence3: {
    kind: 'fence3', name: 'Moat and wall (tier 3)', cost: { per: 'fenceCell', costM: 0.6 }, upkeepPerYearM: 0, footprint: null,
    assets: ['fence.heavy', 'ground.moat'],
    builderMeaning: 'Lowers visibility and fear the most; the fewest small breaches.',
    breachMeaning: 'Decides who is loose: holds strength 2, ties at 3.',
    rules: [12, 68],
  },
  path: {
    kind: 'path', name: 'Guest walk', cost: { per: 'cell', costM: 0.2 }, upkeepPerYearM: 0, footprint: null,
    assets: ['ground.path', 'fence.light'],
    builderMeaning: 'Orders the moments; sets novelty, reveals, the finale and lulls.',
    breachMeaning: 'The spine of the level and the public cells the tour must cover.',
    rules: [18, 19, 24, 25, 26, 27],
  },
  glass: {
    kind: 'glass', name: 'Glass tunnel', cost: { per: 'cell', costM: 1.5 }, upkeepPerYearM: 0, footprint: null,
    assets: ['tunnel.glass'],
    builderMeaning: 'An inside moment, x2 thrill, 500 guests.',
    breachMeaning: 'A corridor through an empty pen, or a fishbowl past a held animal that cannot reach you.',
    rules: [19, 22, 31],
  },
  platform: {
    kind: 'platform', name: 'Viewing platform', cost: { per: 'each', costM: 2 }, upkeepPerYearM: 0, footprint: { w: 1, h: 1 },
    assets: ['platform.viewing', 'prop.sign.exhibit'],
    builderMeaning: 'A moment; 400 guests a day.',
    breachMeaning: 'A relay site where crowd packs feed.',
    rules: [20, 21, 31],
  },
  deck: {
    kind: 'deck', name: 'Feeding deck', cost: { per: 'each', costM: 4 }, upkeepPerYearM: 0, footprint: { w: 1, h: 1 },
    assets: ['platform.deck'],
    builderMeaning: 'x1.5 thrill, x1.2 fear, +4 breach points.',
    breachMeaning: "A relay site where the crowd was thickest; the test ride's stage.",
    rules: [21, 28, 43],
  },
  station: {
    // R67: upkeep $1M a year (was $3M), so the stations the regulation needs take about a tenth of a park's value, not most of it.
    kind: 'station', name: 'Security station', cost: { per: 'each', costM: 10 }, upkeepPerYearM: 1, footprint: { w: 1, h: 1 },
    assets: ['station.security', 'station.ammo', 'prop.sign.regulation'],
    builderMeaning: 'Required within 500 m of the walk; its team answers console breaches.',
    breachMeaning: 'Refill to 24 rounds and a flare, a save, and where scattered members wait.',
    rules: [36, 37, 83],
  },
  serviceRoad: {
    kind: 'serviceRoad', name: 'Service road', cost: { per: 'cell', costM: 0 }, upkeepPerYearM: 0, footprint: null,
    assets: ['ground.service-road'],
    builderMeaning: 'Joins a building to the walk; counts for the regulation.',
    breachMeaning: "Walkable ground; the drill's route.",
    rules: [38, 57],
  },
  keeperTunnel: {
    kind: 'keeperTunnel', name: 'Keeper tunnel', cost: { per: 'cell', costM: 0.4 }, upkeepPerYearM: 0, footprint: null,
    assets: ['tunnel.keeper', 'tunnel.keeper.hatch'],
    builderMeaning: '-4 breach points for its pen.',
    breachMeaning: 'A safe passage from the lab to a hatch inside the pen, open only while the pen is empty.',
    rules: [16, 73],
  },
  bunker: {
    kind: 'bunker', name: 'Command center', cost: { per: 'each', costM: 4 }, upkeepPerYearM: 0, footprint: { w: 1, h: 1 },
    assets: ['building.bunker', 'bunker.interior', 'bunker.console'],
    builderMeaning: 'Where the console is; far away is a bolt hole that the IPO drill prices.',
    breachMeaning: 'Where the breach and the cull start; a bolt hole saves one member.',
    rules: [39, 40, 57, 63],
  },
  strongpoint: {
    kind: 'strongpoint', name: 'Strongpoint', cost: { per: 'each', costM: 6 }, upkeepPerYearM: 0, footprint: { w: 1, h: 1 },
    assets: ['building.strongpoint', 'vehicle.helicopter'],
    builderMeaning: "The regulator's vault and helipad; halves guest harm within 10 cells.",
    breachMeaning: 'The goal, a station, and the ending.',
    rules: [41, 75, 83, 92],
  },
  lab: {
    kind: 'lab', name: 'Research lab', cost: { per: 'each', costM: 6 }, upkeepPerYearM: 0, footprint: { w: 2, h: 2 },
    assets: ['building.lab'],
    builderMeaning: 'The seed building; every keeper tunnel starts here.',
    breachMeaning: "Two hatchery compy packs at the nearest relay; the tunnels' hub.",
    rules: [4, 16, 78],
  },
  visitorCenter: {
    kind: 'visitorCenter', name: 'Visitor center', cost: { per: 'each', costM: 6 }, upkeepPerYearM: 0, footprint: { w: 2, h: 2 },
    assets: ['building.visitor-center'],
    builderMeaning: 'Start and end of the walk.',
    breachMeaning: 'Public cells the tour should cover; scenery.',
    rules: [4, 18],
  },
}

export const BUILDING_PART: Readonly<Record<BuildingKind, PartKind>> = {
  visitorCenter: 'visitorCenter',
  lab: 'lab',
  bunker: 'bunker',
  strongpoint: 'strongpoint',
}

/** Table 3.2, the fence columns. */
export const FENCES: Readonly<Record<FenceTier, FenceDef>> = {
  1: { tier: 1, name: 'Wire', asset: 'fence.wire', visibility: 1.0, fear: 1.2, costPerFenceCellM: 0, holds: 0, ties: 1 },
  2: { tier: 2, name: 'Electric', asset: 'fence.electric', visibility: 0.9, fear: 1.0, costPerFenceCellM: 0.25, holds: 1, ties: 2 },
  3: { tier: 3, name: 'Moat and wall', asset: 'fence.heavy', visibility: 0.7, fear: 0.6, costPerFenceCellM: 0.6, holds: 2, ties: 3 },
}

/** Rule 31's capacities. */
export const VIEWS: Readonly<Record<ViewKind, ViewDef>> = {
  platform: { kind: 'platform', part: 'platform', capacity: 400 },
  deck: { kind: 'deck', part: 'deck', capacity: 300 },
  glass: { kind: 'glass', part: 'glass', capacity: 500 },
}

/**
 * Share of a part's price refunded when it is removed in the seed act. Nothing has opened yet, so
 * a failed demo day (r7) can always be rebuilt from the $28M seed; later rounds refund
 * MONEY.removeRefund. [J]
 */
export const SEED_REMOVE_REFUND = 1

/**
 * R75 (the first-timer's finding 15, the builder lane's ask of 10:43Z): a viewing point placed off a
 * finished walk brings its own spur, out from the walk and back, at most this many new cells (the
 * view's own cell counted), each paid as path.
 */
export const WALK_SPUR = { maxCells: 6 } as const
