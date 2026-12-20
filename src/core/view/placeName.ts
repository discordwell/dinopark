/**
 * Look round thirty-two (R194, ruling A: the name the paper prints by a ring "stands on a sign at the place, lit"): a
 * place's name carried to its sign's art as the entity's variant, since an entity carries no words: its letters in the
 * art's metal sorts (upper case, nine at most, a letter the sorts lack drawn as '?'), counted past NAMED, so a variant
 * below it (0, or the day's survey 81) names nothing. `placeName` reads it back for the art (prop.sign.place,
 * gate.containment).
 */
const SORTS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-'.?"
const NAMED = 1000
/** The most letters a variant carries: 41^9 past NAMED stays a whole number a double holds exactly. */
export const PLACE_LETTERS = 9

export function placeVariant(name: string): number {
  const letters = name.toUpperCase().replace(/\s+/g, ' ').trim().replace(/[^ A-Z0-9'.?-]/g, '?').slice(0, PLACE_LETTERS)
  let type = 0
  for (const c of letters) type = type * SORTS.length + SORTS.indexOf(c)
  return NAMED + type
}

export function placeName(variant: number): string | null {
  if (variant < NAMED) return null
  let type = variant - NAMED
  let name = ''
  while (type > 0 && name.length < PLACE_LETTERS) {
    name = SORTS[type % SORTS.length] + name
    type = Math.floor(type / SORTS.length)
  }
  return name.trim() || null
}
