/** What he did in the areas of a night, as he does it (R399), and what is written of it in the morning (core/areas/deeds.ts): where he went on his feet, whether he fired, whom he faced with a loaded gun, and the lamp he lit in the hatchery's hall. Pure. */
import type { BreachState } from '../../contract/breach.ts'
import type { EndingCard, GameEvent } from '../../contract/game.ts'
import type { Journey, LeftArea } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { Deed } from '../areas/deeds.ts'
import { areaOf, type Isle } from '../areas/state.ts'
import { YOUNG_OF } from '../data/halls.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { cellOfWorld } from '../ids.ts'

/** The journey after a tick in an area; the same one while nothing of it has changed. */
export function doneBy(was: Journey, j: Journey, b: Pick<BreachState, 'player' | 'armed'>, events: readonly GameEvent[]): Journey {
  if (j.leg.kind !== 'area') return j
  const shots = events.reduce((n, e) => n + (e.kind === 'shot' ? 1 : 0), 0), cell = b.player.underground === null ? cellOfWorld(b.player.at, M) : null
  const fresh = j.stood === was.stood || !b.armed ? [] : j.stood!.filter((p) => !was.stood?.includes(p)), steps = cell !== null && !j.trod?.includes(cell)
  if (!shots && !steps && !fresh.length) return j
  return { ...j, ...(shots ? { shots: (j.shots ?? 0) + shots } : {}), ...(steps ? { trod: [...(j.trod ?? []), cell] } : {}), ...(fresh.length ? { faced: [...(j.faced ?? []), ...fresh] } : {}) }
}

/** What lay by the cold nest of the hatchery's hall: the kind there is most of over it, as the hall is drawn (view/hallView.ts); null where his hand lit no lamp there. */
export function litFor(level: BreachLevel, b: Pick<BreachState, 'rooms'>): SpeciesId | null {
  const z = (level.rooms ?? []).findIndex((r) => r.hall === 'hatchery')
  return z < 0 || b.rooms?.zones[z]?.own?.done === undefined ? null : youngBy(level, level.rooms![z]!)
}
export function youngBy(level: BreachLevel, room: NonNullable<BreachLevel['rooms']>[number]): SpeciesId {
  const count = new Map<SpeciesId, number>()
  for (const h of room.hatches) { const s = level.animals.find((a) => a.pen === h.pen)?.species, y = s === undefined ? undefined : YOUNG_OF[s]; if (y !== undefined) count.set(y, (count.get(y) ?? 0) + 1) }
  return [...count].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0] ?? 'triceratops'
}

/** What of an area he leaves is written with it. */
export const leftDone = (j: Journey, young: SpeciesId | null): Pick<LeftArea, 'trod' | 'held' | 'lamp'> => ({
  ...(j.trod?.length ? { trod: j.trod } : {}), ...(j.faced?.length && !j.shots ? { held: j.faced } : {}), ...(young ? { lamp: young } : {}),
})

/** The night's deeds, for the island; `day`: isle.day of the evening it was cut. Whoever says one of them lives, and was with him: those the card has as saved, and who stood in the town. */
export function nightDeeds(isle: Pick<Isle, 'areas'>, journey: Journey, card: Pick<EndingCard, 'fates' | 'there'>, day: number): readonly Deed[] {
  const live = card.fates.filter((f) => f.fate === 'survived' || card.there?.includes(f.member) === true).map((f) => f.name), fell = new Set(journey.past.flatMap((p) => p.fallen.map((f) => f.name)))
  const men = live.filter((n) => !fell.has(n)), by = (i: number): string => men[i % men.length]!
  return journey.past.flatMap((p, i): Deed[] => {
    const site = areaOf(isle, p.area)?.site, on = { area: p.area, day }
    if (!site) return []
    return [
      ...(p.lamp ? [{ ...on, what: 'lamp' as const, young: p.lamp }] : []),
      ...(men.length === 0 ? [] : [
        ...(p.held ?? []).flatMap((id): Deed[] => { const who = site.pens.find((q) => q.id === id)?.who; return who === undefined ? [] : [{ ...on, what: 'held', who, by: by(i) }] }),
        ...(p.trod?.length ? [{ ...on, what: 'way' as const, cells: p.trod, by: by(i + 1) }] : []),
        ...p.fallen.flatMap((f): Deed[] => (f.at && f.name && f.forHim ? [{ ...on, what: 'fell', name: f.name, x: f.at.x, z: f.at.z, by: by(i + 2) }] : [])),
      ]),
    ]
  })
}
