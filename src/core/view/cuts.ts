/**
 * R129 (6), "the row of faces starts whole": "YOUR DETAIL 4/6 ALIVE" before anything had happened was read
 * by three strangers as two already lost. The row shows everyone alive at the cut; the member in the room
 * crosses out when the claw has him, and any other the cut takes crosses out during the opening, one at a time.
 */
import type { OpeningBeat, OpeningState } from '../../contract/breach.ts'
import type { MemberId } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { GRAB_AT } from '../breach/opening.ts'
import { OPENING } from '../data/opening.ts'

/** When the opening takes a member: the claw's man at the grab, each other one `seconds` into the `outside` beat. */
export interface Cut {
  readonly member: MemberId
  readonly beat: 'grab' | 'outside'
  readonly seconds: number
}

/**
 * Who the opening takes and when: the level's (`level.detail.cuts`, gameplay's round eleven); on a level from
 * before it, the same from its culled and the opening's beats: the claw's man at the grab, the others spread
 * evenly through the outside beat's turn of the view (OPENING.viewTurnSeconds).
 */
export function cutsOf(level: BreachLevel): readonly Cut[] {
  if (level.detail.cuts) return level.detail.cuts
  const { culled, inRoom } = level.detail
  const others = culled.filter((m) => m !== inRoom)
  return [
    ...(inRoom === null || !culled.includes(inRoom) ? [] : [{ member: inRoom, beat: 'grab' as const, seconds: 0 }]),
    ...others.map((member, k) => ({ member, beat: 'outside' as const, seconds: ((k + 1) * OPENING.viewTurnSeconds) / (others.length + 1) })),
  ]
}

const BEATS: readonly OpeningBeat[] = ['dome', 'tunnel', 'door', 'outside', 'map']

/** Whether the opening has taken him by now; with the opening over (`null`: the map is taken), every one. */
export function cutYet(opening: OpeningState | null, cut: Cut): boolean {
  if (opening === null) return true
  // R446: on the one night he is the man under the lamp outside, and the rest did not answer by then either.
  if (opening.shutters !== undefined) return opening.out !== undefined && opening.out.seconds >= opening.out.has
  // A death in the opening restarts it at the grab (R51): the claw's man stays taken.
  if (cut.beat === 'grab') return opening.sinceCut >= GRAB_AT
  const at = BEATS.indexOf(opening.beat)
  const outside = BEATS.indexOf('outside')
  return at > outside || (at === outside && opening.beatSeconds >= cut.seconds)
}
