/**
 * One who was there, at something the player has made of it (R399): he stands by it when the view comes that way, says what he remembers once somebody is near enough to hear it and
 * nobody else speaks, and is gone when the view has been elsewhere. Nothing leads to him and nothing tells that he came. What is true and when: core/areas/deeds.ts; the words:
 * core/view/deedWords.ts. No page in it.
 */
import type { EntityView } from '../../contract/view.ts'
import type { DeedKind, SeenWhy } from '../../core/areas/deeds.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { KIND, cellOf, type FbPark } from '../../core/frontback/park.ts'
import { remembers, whoRemembers } from '../../core/view/deedWords.ts'
import { standsOpen } from '../running/eveningCrowd.ts'

/** Metres from the thing he stands, the nearest first; and to which side of it, those first where neither hides the other from the view. */
const OUT = [8, 11, 14] as const, SIDES = [[1, -1], [-1, 1], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [-1, -1]] as const
/** Half the view's height within which he is near enough, how long he stands there first, and how long his words stay: a man reading them aloud takes six. */
const NEAR = 190, FIRST = 1.6, STAYS = 8
/** From so far up a man is a few points on the page: he may come and go. */
const FAR = 240

/** Where one of the park's own may stand: where guests do, and on the keepers' lanes, where they do not (a bench with nothing but lanes about it had nobody, looked at 2026-12-27). */
export const stands = (site: FbPark, x: number, z: number): boolean => { const c = cellOf(Math.floor(x / M), Math.floor(z / M)); return standsOpen(site, x, z) || (c >= 0 && site.kind[c] === KIND.lane) }

/** A place beside a thing, to stand at it: the nearest first. Null: there is none. */
export function besideIt(site: FbPark, at: { readonly x: number; readonly z: number }): { readonly x: number; readonly z: number } | null {
  for (const out of OUT) for (const [dx, dz] of SIDES) { const k = out / Math.hypot(dx, dz), x = at.x + dx * k, z = at.z + dz * k; if (stands(site, x, z)) return { x, z } }
  return null
}

export interface Now {
  /** Who would stand in the area in view; null for nobody, or where no area is in view from near. */
  readonly seen: SeenWhy | null
  readonly site: FbPark | null
  readonly half: number
  /** The player looks about: nothing is in his hand, no card is up, and the clock runs. */
  readonly free: boolean
  /** Nobody else speaks just now. */
  readonly quiet: boolean
  /** Whether a place of the area is on the page. */
  on(x: number, z: number): boolean
  readonly time: number
}
export interface WhoWasThere {
  /** What he says now, and where he stands. */
  frame(now: Now, seconds: number): { readonly text: string; readonly at: { readonly x: number; readonly z: number } } | null
  /** He is about to speak, or speaks: whoever has a line waits with it. On an island where something is said all day he had never come to a word (looked at, 2026-12-26). */
  floor(): boolean
  /** The man of the night who stands there now, by his name: he is not at his post meanwhile (crewWalk.ts). */
  man(): string | null
  views(half: number, time: number): readonly EntityView[]
}

/** `said`: it has been heard to its end. */
export function createWhoWasThere(said: (what: DeedKind) => void): WhoWasThere {
  let here: { readonly seen: SeenWhy; readonly key: string; readonly x: number; readonly z: number; readonly facing: number } | null = null, stood = 0, spoke = 0, over = false
  const keyOf = (s: SeenWhy): string => `${s.deed.what}:${s.area}:${s.at.x}:${s.at.z}`
  return {
    floor: () => here !== null && !over && stood >= FIRST,
    man() { const w = here && whoRemembers(here.seen); return w?.as === 'man' ? w.name : null },
    frame({ seen, site, half, free, quiet, on }, seconds) {
      if (here) {
        const there = seen !== null && keyOf(seen) === here.key, sees = site !== null && half <= FAR && on(here.x, here.z)
        // He goes while nobody looks, and at once where the thing itself has gone or another area is in view.
        if (!sees && (over || !there)) here = null
        else if (!there && !over) here = null
      }
      if (!here && seen && site && (half > FAR || !on(seen.at.x, seen.at.z))) {
        const p = besideIt(site, seen.at)
        if (p) here = { seen, key: keyOf(seen), ...p, facing: Math.atan2(seen.at.x - p.x, seen.at.z - p.z) }
        stood = spoke = 0
        over = false
      }
      if (!here || over || !site) return null
      // Broken off he begins again another time.
      if (!free || half > NEAR || !on(here.x, here.z)) { stood = spoke = 0; return null }
      stood += seconds
      if (stood < FIRST || (spoke === 0 && !quiet)) return null
      spoke += seconds
      if (spoke >= STAYS) { over = true; said(here.seen.deed.what); return null }
      return { text: `${whoRemembers(here.seen).name}: “${remembers(here.seen)}”`, at: { x: here.x, z: here.z } }
    },
    views(half, time) {
      if (!here) return []
      const { as, name } = whoRemembers(here.seen)
      return [{
        key: `was-there:${here.key}`, asset: as === 'man' ? 'person.detail' : 'person.keeper', at: { x: here.x, y: 0.12, z: here.z }, facing: here.facing, clip: 'idle', clipTime: time,
        variant: as === 'man' ? Math.max(0, ROSTER.indexOf(name)) : as === 'nurse' ? 1 : 0, scale: Math.max(1.7, Math.min(3.2, half / 30)), length: null, tint: 'none',
      }]
    },
  }
}
