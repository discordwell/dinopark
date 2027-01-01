/**
 * Look round thirty-two (R194, ruling A: the name the paper prints by a ring "stands on a sign at the place, lit"): a
 * place's name carried to its sign's art as the entity's variant, since an entity carries no words: its letters in the
 * art's metal sorts (upper case, a letter the sorts lack drawn as '?'), counted past NAMED, so a variant
 * below it (0, or the day's survey 81) names nothing. `placeName` reads it back for the art (prop.sign.place,
 * gate.containment).
 *
 * Map night round three (R202, ruling I, the coordinating session's): a sensor's board stands dark until the lockdown
 * and rises from its box over the job's mast; both ride above the letters (`PlaceSign`), in whole multiples of PAST.
 */
import { toldAs, toldBy } from '../data/told.ts'

const SORTS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-'.?"
const NAMED = 1000
/**
 * R222 (GATE_LEAVE): gate.containment's variants that are one of its two leaves alone, by the side of its middle it shuts
 * from (its own -X, +X), for the view to slide: under NAMED, so they name nothing.
 */
export const GATE_LEAF = { [-1]: 91, 1: 92 } as const
/** The most letters a variant carries: 41^9 past NAMED stays a whole number a double holds exactly, eight times over (three flags). */
export const PLACE_LETTERS = 9
const PAST = Array.from({ length: PLACE_LETTERS }).reduce<number>((n) => n * SORTS.length, 1)

/**
 * How a place's sign stands: `dark`, its letters not lit; `overBox`, its board raised over a job's box and mast;
 * `beside`, map night round five (PLACE_SIGNS.board): the airfield's on a sensor's mast over its box, a sensor's by the
 * town's gate high; the name on an area's gate, whose own tall letters stand over it: on its ends alone.
 */
export interface PlaceSign {
  readonly name: string
  readonly dark: boolean
  readonly overBox: boolean
  readonly beside: boolean
}

/** A name of more letters, which his zones may have (squares.ts ZONE_NAME), is not cut: past every name of nine stands which of those told (data/told.ts) it is, over its three flags. */
const LONGER = NAMED + 8 * PAST

export function placeVariant(name: string, how: { readonly dark?: boolean; readonly overBox?: boolean; readonly beside?: boolean } = {}): number {
  const letters = name.toUpperCase().replace(/\s+/g, ' ').trim().replace(/[^ A-Z0-9'.?-]/g, '?'), flags = (how.dark === true ? 1 : 0) + (how.overBox === true ? 2 : 0) + (how.beside === true ? 4 : 0)
  if (letters.length > PLACE_LETTERS) return LONGER + 8 * toldAs(letters) + flags
  let type = 0
  for (const c of letters) type = type * SORTS.length + SORTS.indexOf(c)
  return NAMED + type + PAST * flags
}

/** The sign a variant carries (placeVariant), or null: it names nothing. */
export function placeSign(variant: number): PlaceSign | null {
  if (variant < NAMED) return null
  const long = variant >= LONGER, flags = long ? (variant - LONGER) % 8 : Math.floor((variant - NAMED) / PAST)
  let type = long ? 0 : (variant - NAMED) % PAST
  let name = long ? toldBy(Math.floor((variant - LONGER) / 8)) ?? '' : ''
  while (type > 0 && name.length < PLACE_LETTERS) {
    name = SORTS[type % SORTS.length] + name
    type = Math.floor(type / SORTS.length)
  }
  name = name.trim()
  return name === '' ? null : { name, dark: (flags & 1) === 1, overBox: (flags & 2) === 2, beside: (flags & 4) === 4 }
}

/**
 * A sign's number as it was told elsewhere (`theirs`: that one's words, told.ts `toldHere`), as it is here. The night's scenery is made in a worker, whose first long name was the page's first as well:
 * there that is what the keepers' terminal says, and whoever had seen one and came out on the road stood before a page that had stopped (playtest of 2026-12-31, three of three).
 */
export function heardHere(variant: number, theirs: readonly string[]): number {
  if (variant < LONGER) return variant
  const n = Math.floor((variant - LONGER) / 8)
  return LONGER + 8 * toldAs(theirs[n]!) + ((variant - LONGER) % 8)
}

export function placeName(variant: number): string | null {
  return placeSign(variant)?.name ?? null
}
