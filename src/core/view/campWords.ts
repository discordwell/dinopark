/**
 * What the people by the road say when they are pressed (R432, R443; game/areas/camps.ts): mostly nothing, and whoever is pressed looks up. One of each camp has one short line, about what he is doing, on some turns of theirs. Nobody
 * says a good word of the player, the park or the island, nobody speaks of what he has set for them, and not a word of anything to come. Who they are is not said: he knows them by their colours.
 */
import type { CampKind, RoadKind } from '../../contract/journey.ts'
import { CAMPS } from '../data/camps.ts'

/** `who`: which of them says it, in the order of game/areas/camps.ts; `back`: what he says in its place on the first turn after the night; null: from then on there is nothing to say. The first is the coordinating session's, 2026-12-27. */
export const CAMP_SAYS: Readonly<Record<CampKind, { readonly who: number; readonly line: string; readonly back?: string | null }>> = {
  kettle: { who: 0, line: 'It wants another minute.', back: 'The same kettle. It has a dent now.' },
  gramophone: { who: 0, line: 'It is the only record we have.', back: null },
  easel: { who: 0, line: 'Not yet, please.', back: 'The rain did the legs.' },
  kite: { who: 0, line: 'It pulls like a dog.' },
}
/** What the `who`th of them says on their `nth` turn, since the night where that has been (`after`); null: nothing. */
export function campSays(kind: CampKind, who: number, nth: number, after: boolean): string | null {
  const { who: speaks, line, back } = CAMP_SAYS[kind]
  if (who !== speaks || nth % CAMPS.says !== 0 || (after && back === null)) return null
  return after && nth === 0 ? back ?? line : line
}
/** What he may set for them, on the card that opens as he presses one of them and in the garden's hand over them (game/areas/roadHand.ts). */
export const ROAD_SAYS = {
  card: 'For them',
  sets: { bench: 'A bench', lamp: 'A lamp', roof: 'A small roof', flowers: 'Flowers' } as Readonly<Record<RoadKind, string>>,
  up: { bench: 'Take up the bench', lamp: 'Take up the lamp', roof: 'Take down the roof', flowers: 'Take up the flowers' } as Readonly<Record<RoadKind, string>>,
  other: 'In another colour', has: 'They have that already.', only: 'By a road: a bench, a lamp, a small roof or flowers.', nothing: 'Nothing here is yours to take up.',
} as const
/** The man who sits with them on the one turn of three mugs; `of`: whose it was, of those who did not come home. */
export const thirdSays = (of: string | null): string => (of === null ? 'They always had a mug for me.' : `This was ${of}’s mug.`)

/** Under the painter's picture, where it hangs one day (game/areas/painting.ts). */
export const PICTURE_SAYS = 'It is done, and I have no wall.'
