/**
 * What the ground of the hatchery shows while something is in the hand (R277): gold where a lone animal of its kind
 * would see it, red where a hunter of another kind sees, orange where a hunter in the hand would. They are drawn on the
 * area as it would stand after the click, so a building in the hand throws its shadow before it is put down.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { huntersOf, isHunter } from '../../core/areas/hatchery.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
import { screens, seenFrom } from '../../core/areas/sight.ts'
import type { Area } from '../../core/areas/state.ts'
import { N, sideOf, squareCells } from '../../core/frontback/park.ts'
import type { Wash } from './groundMarks.ts'

/** `held` is the animal in the hand with the squares it would stand on (none until it is over the area); null for a building. */
export function nestWashes(now: AreaReading, after: Area | null, held: { readonly species: SpeciesId; readonly id: number; readonly cells: readonly number[] } | null): Wash[] {
  const area = after ?? now.area, shut = screens(area), out: Wash[] = []
  const seen = (of: readonly (readonly number[])[]): number[] => {
    const m = of.map((cells) => seenFrom(shut, cells))
    return Array.from({ length: N }, (_, c) => c).filter((c) => m.some((q) => q[c]))
  }
  if (held) {
    const alone = now.brood!.parents.filter((p) => p.mate === null && p.pen !== held.id).flatMap((p) => area.site.pens.filter((o) => o.id === p.pen && o.species === held.species))
    if (alone.length) out.push({ cells: seen(alone.map((o) => squareCells(o.corner, sideOf(o.species))!)), colour: '#ffc21a', opacity: 0.34, size: 1 })
  }
  // The hunters that stand here: all of them for a wall, those of another kind for an animal, and never the one in the hand.
  const red = huntersOf(area).filter((h) => !held || (h.species !== held.species && h.id !== held.id))
  if (red.length) out.push({ cells: seen(red.map((h) => h.cells)), colour: '#ed4034', opacity: 0.3, size: 1 })
  if (held?.cells.length && isHunter(held.species)) out.push({ cells: seen([held.cells]), colour: '#ff7a1a', opacity: 0.3, size: 1 })
  return out
}
