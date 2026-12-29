/**
 * What each keepers' room is dressed as (2026-12-23): a fresh player came up out of one and down into the next and found the same desk, the same
 * kettle, the same coat in the same locker and the same hour on the clock. A room belongs to the animals over it (data/dresses.ts), and no two rooms of a park wear the same; on the journey none that he has been in
 * tonight (journey/legs.ts, `ZoneRoom.wears`).
 */
import type { BreachLevel } from '../../contract/level.ts'
import { LANDING_DRESS, dressFor, type Dress } from '../data/dresses.ts'

const known = new WeakMap<NonNullable<BreachLevel['rooms']>, readonly Dress[]>()

/** Each room's dress, in the zones' order. */
export function dressesOf(level: Pick<BreachLevel, 'rooms' | 'animals'>): readonly Dress[] {
  if (level.rooms === undefined) return []
  let all = known.get(level.rooms)
  if (all === undefined) {
    const worn: Dress[] = []
    for (const room of level.rooms) worn.push(room.wears ?? (room.hall === 'landing' ? LANDING_DRESS : dressFor(room.hatches.flatMap((h) => level.animals.find((a) => a.pen === h.pen)?.species ?? []), worn)))
    known.set(level.rooms, (all = worn))
  }
  return all
}

/** Whether somebody breathes in its bay, and a monitor hears it. */
export const breathes = (dress: Dress): boolean => dress === 'calf' || dress === 'hunter'
