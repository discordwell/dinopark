/**
 * What each keepers' room is dressed as (2026-12-23): a fresh player came up out of one and down into the next and found the same desk, the same
 * kettle, the same coat in the same locker and the same hour on the clock. A room belongs to the animals over it: who lies in its
 * bay is one of theirs, and what is out on its benches is what was being done for them. Its dress is the variant of every piece of its
 * furniture (roomPieces.ts; src/assets/looks/brochure/assets/keeper.*.ts), and no two rooms of a park wear the same.
 */
import type { SpeciesId } from '../../contract/park.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { HeartId } from '../data/areas.ts'

/** In the art's order: a young horned one asleep in a sling; a sling torn through and empty; a hunter strapped down; a cradle of eggs; something under a sheet. */
export const DRESSES = ['calf', 'gone', 'hunter', 'eggs', 'sheet'] as const
export type Dress = (typeof DRESSES)[number]

/** Whose patient each animal's keepers have, the likeliest first. */
const OF: Readonly<Record<SpeciesId, readonly Dress[]>> = {
  triceratops: ['calf', 'eggs'],
  stegosaurus: ['calf', 'eggs'],
  velociraptor: ['hunter', 'gone'],
  dilophosaurus: ['gone', 'hunter'],
  tyrannosaurus: ['gone', 'sheet'],
  gallimimus: ['eggs', 'sheet'],
  diplodocus: ['sheet', 'eggs'],
}

const FIXED: Readonly<Partial<Record<HeartId, Dress>>> = { woods: 'sheet', townroad: 'gone' }

const known = new WeakMap<NonNullable<BreachLevel['rooms']>, readonly Dress[]>()

/** Each room's dress, in the zones' order: by the animals it has most of, a dress worn in the park already passed over while one is left. */
export function dressesOf(level: Pick<BreachLevel, 'rooms' | 'animals'>): readonly Dress[] {
  if (level.rooms === undefined) return []
  let all = known.get(level.rooms)
  if (all === undefined) {
    const worn: Dress[] = []
    for (const room of level.rooms) {
      const kinds = room.hatches.flatMap((h) => level.animals.find((a) => a.pen === h.pen)?.species ?? [])
      const count = (s: SpeciesId): number => kinds.filter((k) => k === s).length
      const wants = [...new Set(kinds)].sort((a, b) => count(b) - count(a) || kinds.indexOf(a) - kinds.indexOf(b)).flatMap((s) => OF[s])
      // R352, on the journey: the two halls that wear the room as it is drawn have a dress each, which the landing's then never has.
      const his = room.hall === undefined ? undefined : FIXED[room.hall]
      worn.push(his ?? [...wants, ...DRESSES].find((d) => !worn.includes(d) && (room.hall === undefined || !Object.values(FIXED).includes(d))) ?? wants[0] ?? 'calf')
    }
    known.set(level.rooms, (all = worn))
  }
  return all
}

/** Whether somebody breathes in its bay, and a monitor hears it. */
export const breathes = (dress: Dress): boolean => dress === 'calf' || dress === 'hunter'
