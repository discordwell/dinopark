/** Whether an animal is fed, and what would feed it: the first line of its card, and the way out that every place offers where it is said that one is hungry. */
import { FB_BUILDING, ROUNDS } from '../data/frontBack.ts'
import { drawsOf } from '../running/sights.ts'
import type { Run } from '../running/state.ts'
import { isLane, penEnds, type FbPark } from '../frontback/park.ts'
import { STAR_ROUND, hasKeepers, type PenReading } from '../frontback/rules.ts'
import { feedingTunnelM, type TunnelsHide } from '../frontback/serves.ts'
import { BUTTON, PART_NAME } from './fbWords.ts'
import { moveSpot } from './goodSpot.ts'
import { wayOut, type Way } from './penReason.ts'
import { PEN_SAYS, WAY_NAMES } from './runWords.ts'
import { yardToFeed } from './yardSpot.ts'

/** Whether keepers come to it with food, and if not why, and what would bring them: the first line of every animal's card (a11, a16, a36, a40 of the fifteen jobs, 2026-12-29: the first animal stayed hungry though a staff path reached its hut, and only the handbook said why). */
/** `digs`: the tunnel that feeds it, laid by one press as the hedges are: it had come into the hand over a dark map, and nobody knew how to say yes to it (a newcomer of 2026-12-31). */
export interface Fed { readonly is: boolean; readonly text: string; readonly cure?: Cure; readonly digs?: TunnelsHide & { readonly affordable: boolean }; /** Nothing is wrong: there are no keepers yet. */ readonly waits?: true }
/** What its line says would feed it, which is what a press on the line puts in the hand (jobs-4, 2026-12-30: "build a keeper yard" had put a tunnel there). */
/** 'move': no yard and no tunnel feeds it where it stands. */
export type Cure = 'tunnel' | 'yard' | 'animal' | 'move'
/** So many guests bring the keepers. */
export const KEEPERS_AT = ROUNDS[STAR_ROUND.kept - 1]!.guests
/** `house`: what food comes from is called a keeper yard there, the first one as well. */
export function fedSays({ park }: Pick<Run, 'park'>, r: PenReading, house: boolean, cashM = Infinity): Fed {
  if (r.kept) return { is: true, text: PEN_SAYS.fed }
  if (!hasKeepers(park)) { const add = drawsOf(park) < KEEPERS_AT; return { is: false, waits: true, text: PEN_SAYS.notYet(KEEPERS_AT, add), ...(add ? { cure: 'animal' as const } : {}) } }
  // Where no path reaches it the keepers count as not coming either (frontback/rules.ts `kept`).
  if (!r.seen) return { is: false, text: PEN_SAYS.noPath, cure: 'move' }
  // Before a yard: where one feeds it, it is always the cheaper.
  const digM = feedingTunnelM(park, r.pen.id), { back } = penEnds(r.pen)
  if (digM !== null) return { is: false, text: PEN_SAYS.dig(back >= 0 && isLane(park.kind[back]!), digM), cure: 'tunnel', digs: { ids: [r.pen.id], priceM: digM, affordable: digM <= cashM + 1e-9 } }
  // Shut in by other pens it may have no ground near it for a yard. On the island the hand says that, and what would make room.
  if (!house && !yardToFeed(park, r.pen.id)) return { is: false, text: PEN_SAYS.shutIn, cure: 'move' }
  return { is: false, text: PEN_SAYS.tooFar(house || park.buildings.some((b) => b.kind === 'yard')), cure: 'yard' }
}

/** The same as a button; null while it only waits for keepers, for one that is fed, and where nothing would feed it. */
export const feedWay = (fed: Fed, cashM: number, park: FbPark, pen: number): Way | null =>
  fed.is || fed.waits ? null : fed.digs ? wayOut('digs', WAY_NAMES.tunnel, fed.digs.priceM, cashM, { of: fed.digs.ids.join() }) : fed.cure === 'yard' ? wayOut('feeds', PART_NAME.yard, FB_BUILDING.yard.priceM, cashM, { cure: 'yard' }, true) : fed.cure === 'move' ? moveWay(park, pen, cashM) : null
/** Taken up to stand elsewhere, where there is ground that helps: to the place that is gold in the hand then, and at its price. */
export const moveWay = (park: FbPark, pen: number, cashM: number): Way | null => ((at) => at && wayOut('move', BUTTON.moveSure, at.priceM, cashM))(moveSpot(park, pen))
