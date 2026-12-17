/** Unit `park`. A fresh park and risk record for the seed act (r2 to r4). */
import type { ParkState, RiskRecord } from '../../contract/park.ts'
import { MONEY } from '../data/economy.ts'
import { ROSTER } from '../data/risk.ts'
import { RULES_VERSION } from '../data/rules.ts'
import { memberId } from '../ids.ts'
import { generateTerrain } from './site.ts'

/** r2 to r4: the terrain from the map seed, the seed round paid, the six members of r3, nothing placed. */
export function newPark(mapSeed: number): ParkState {
  return {
    version: 1,
    rulesVersion: RULES_VERSION,
    mapSeed,
    terrain: generateTerrain(mapSeed),
    rounds: [{ kind: 'seed', amountM: MONEY.seedRoundM, demoThrill: null }],
    spentM: 0,
    detail: ROSTER.map((name, i) => ({ id: memberId(i), name })),
    visitorCenter: null,
    lab: null,
    bunker: null,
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
}

export const newRisk = (): RiskRecord => ({ acts: [] })
