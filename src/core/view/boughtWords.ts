/** What he has just paid for, by the name it goes by already, over the button that gives it back for its price (the fifth jobs, 2026-12-30: "$33.1M became $26.7M, no sum during the pull, no undo after it"). */
import type { Action } from '../frontback/actions.ts'
import { penById, type FbPark } from '../frontback/park.ts'
import { BUTTON, PART_NAME, animalName } from './fbWords.ts'
import { COASTER_TILES } from './coasterWords.ts'
import { LINE_TILES } from './lineWords.ts'
import { LAYS_NAME, PEN_WORDS, PIECE_NAME } from './gardenWords.ts'
import { CARD_WORDS, WAY_NAMES } from './runWords.ts'

/** `park`: as it was before. Null for an act that has no price. */
export function boughtName(a: Action, park: FbPark): string | null {
  switch (a.type) {
    case 'pen': return animalName(a.species)
    case 'building': return PART_NAME[a.kind]
    case 'move': return penById(park, a.id)?.name ?? BUTTON.moveSure
    case 'walk': return LAYS_NAME.path
    case 'dig': case 'tunnel': return WAY_NAMES.tunnel
    case 'round': return WAY_NAMES.round
    case 'fence': return CARD_WORDS.fence
    case 'tower': return BUTTON.tower
    case 'dress': return PEN_WORDS.walk
    case 'decor': return a.put[0] ? PIECE_NAME[a.put[0].kind] : null
    case 'line': return LINE_TILES.start
    case 'coaster': return COASTER_TILES.start
    case 'land': return 'Land'
    default: return null
  }
}
/** And how many of them went at that press. */
export const severalOf = (name: string | null, n: number): string | null => (name && n > 1 ? `${n} × ${name}` : name)
