/**
 * Unit `level`. `generateBreachLevel(park, risk, seed)`: the contract between the two halves
 * (rules 61 to 79, R5, R7, R11, R13). Pure: the same park, risk and seed give the same level, and
 * every random draw (tie rolls, the cull, strike distances) is resolved here from
 * `createRng(seed).fork(label)`.
 */
import type { Seed } from '../contract/ids.ts'
import type { BreachLevel } from '../contract/level.ts'
import type { PublicPark, RiskRecord } from '../contract/park.ts'
import { todo } from '../core/todo.ts'

/**
 * Steps: who is loose (r68 to r72) and the headline (r61); the grid and territories (r69, r70);
 * tunnels (r73); relays at each exhibit's best moment, dropped or padded to 2..6 so the estimate
 * lands in 30..40 minutes keeping the most public cells toured (r76, R11); packs (r78, r79); the
 * detail at the bell, the cull and who waits where (r62 to r66) and the roll call; strike
 * distances (r89); the world geometry at CELL_WORLD_METRES.
 */
export function generateBreachLevel(park: PublicPark, risk: RiskRecord, seed: Seed): BreachLevel {
  return todo('level: generateBreachLevel')
}
