/** Unit `park`. A fresh park and risk record for the seed act (r2 to r4, R34). */
import type { SiteCell } from '../../contract/ids.ts'
import type { ParkState, RiskRecord, Terrain } from '../../contract/park.ts'
import { MONEY } from '../data/economy.ts'
import { PLACEMENT } from '../data/regulation.ts'
import { ROSTER } from '../data/risk.ts'
import { RULES_VERSION } from '../data/rules.ts'
import { SITE, TERRAIN } from '../data/scale.ts'
import { cellAt, cellX, memberId } from '../ids.ts'
import { buildingRefusals, eachCost } from './commands.ts'
import { generateTerrain } from './site.ts'

/**
 * r2 to r4, R34: the terrain from the map seed, the seed round paid, the six members of r3, and the
 * visitor center and the lab standing and paid for, where `seedBuildings` puts them.
 */
export function newPark(mapSeed: number): ParkState {
  const terrain = generateTerrain(mapSeed)
  const empty: Omit<ParkState, 'visitorCenter' | 'lab'> = {
    version: 1,
    rulesVersion: RULES_VERSION,
    mapSeed,
    terrain,
    rounds: [{ kind: 'seed', amountM: MONEY.seedRoundM, demoThrill: null }],
    spentM: eachCost('visitorCenter') + eachCost('lab'),
    detail: ROSTER.map((name, i) => ({ id: memberId(i), name })),
    bunker: null,
    otherCenters: [],
    strongpoint: null,
    stations: [],
    pens: [],
    views: [],
    walk: [],
    stops: [],
    keeperTunnels: [],
    operations: null,
    ipo: null,
    nextId: 0,
  }
  for (const corner of gateCorners(terrain)) {
    const lab = cellAt(cellX(corner) + 2, SITE.height - 2)
    if (lab === null) continue
    const park: ParkState = { ...empty, visitorCenter: corner, lab }
    if (buildingRefusals(park, 'visitorCenter', corner).length === 0 && buildingRefusals(park, 'lab', lab).length === 0) return park
  }
  throw new Error(`newPark: no legal place for the visitor center on map ${mapSeed}`)
}

/**
 * R34: the visitor center's south-edge corners, best first: those whose four columns (its own and
 * the lab's) are dry at the river's lowest row, then the rest, each nearest PLACEMENT.seedGateColumn.
 */
function gateCorners(terrain: readonly Terrain[]): SiteCell[] {
  const dry = (x: number): boolean => [0, 1, 2, 3].every((dx) => {
    const c = cellAt(x + dx, TERRAIN.riverMaxRow)
    return c !== null && terrain[c] !== 'water'
  })
  const xs = Array.from({ length: SITE.width - 1 }, (_, x) => x)
  const near = (x: number): number => Math.abs(x - PLACEMENT.seedGateColumn)
  return xs
    .sort((a, b) => Number(dry(b)) - Number(dry(a)) || near(a) - near(b) || a - b)
    .flatMap((x) => cellAt(x, SITE.height - 2) ?? [])
}

export const newRisk = (): RiskRecord => ({ acts: [] })
