/**
 * R377 (playtest far-6: "those 25 minutes with none were the most frightening. After the middle of the night I had plenty"): what a hut's crate holds goes by what he carries. It is settled once, as he comes up to the
 * hut and before he sees into it: who has CRATES.plenty and more finds that somebody was there before him, its plate wrenched up and CRATES.leaves left; any other finds what was laid. The sign on the roof is
 * lit from far off, so it is never quite empty; and the number in all only goes down. Not the crate his first carbine lies on.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { CRATES } from '../data/ownHands.ts'
import { distance } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { gunRounds } from './ownHands.ts'
import { underGround } from './aloft.ts'

export function stepCrates(level: BreachLevel, b: BreachState): BreachState {
  const { player, hands } = b
  if (hands === undefined || (b.tick as number) % 10 !== 0 || underGround(level, player) || player.inside !== null) return b
  const near = level.stations.filter((s) => s.rounds > CRATES.leaves && !b.racksTaken.includes(s.cell) && b.racksSeen?.some((r) => r.station === s.cell) !== true && distance(cellCentreWorld(s.cell, level.cellWorldMetres), player.at) <= CRATES.near)
  if (near.length === 0) return b
  const has = gunRounds(b)
  if (has.rifle === null) return b
  const robbed = has.revolver + has.rifle + hands.loose >= CRATES.plenty
  return { ...b, racksSeen: [...(b.racksSeen ?? []), ...near.map((s) => ({ station: s.cell, ...(robbed ? { robbed: true as const } : {}) }))] }
}
/** Whether somebody was at that crate before him. */
export const robbedAt = (b: Pick<BreachState, 'racksSeen'>, station: number): boolean => b.racksSeen?.some((r) => (r.station as number) === station && r.robbed === true) === true
