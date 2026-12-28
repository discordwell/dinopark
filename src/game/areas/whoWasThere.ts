/**
 * One who was there, at something the player has made of it (R399): he stands by it when the view comes that way, says nothing, and is gone when the view has been elsewhere. Nothing
 * leads to him and nothing tells that he came. What is true and when: core/areas/deeds.ts; who it is: core/view/deedWords.ts. No page in it.
 */
import type { EntityView } from '../../contract/view.ts'
import type { DeedKind, SeenWhy } from '../../core/areas/deeds.ts'
import { ROSTER } from '../../core/data/risk.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { whoRemembers } from '../../core/view/deedWords.ts'
import { besideIt } from '../running/standing.ts'

/** Half the view's height within which he is near enough to be known, and how many seconds he is looked at before he does not come again. */
const NEAR = 190, SEEN = 6
/** From so far up a man is a few points on the page: he may come and go. */
const FAR = 240

export interface Now {
  /** Who would stand in the area in view; null for nobody, or where no area is in view from near. */
  readonly seen: SeenWhy | null
  readonly site: FbPark | null
  readonly half: number
  /** Whether a place of the area is on the page. */
  on(x: number, z: number): boolean
}
export interface WhoWasThere {
  frame(now: Now, seconds: number): void
  /** The man of the night who stands there now, by his name: he is not at his post meanwhile (crewWalk.ts). */
  man(): string | null
  views(half: number, time: number): readonly EntityView[]
}

/** `met`: he has been seen there. */
export function createWhoWasThere(met: (what: DeedKind) => void): WhoWasThere {
  let here: { readonly seen: SeenWhy; readonly key: string; readonly x: number; readonly z: number; readonly facing: number } | null = null, stood = 0, over = false
  const keyOf = (s: SeenWhy): string => `${s.deed.what}:${s.area}:${s.at.x}:${s.at.z}`
  return {
    man() { const w = here && whoRemembers(here.seen); return w?.as === 'man' ? w.name : null },
    frame({ seen, site, half, on }, seconds) {
      if (here) {
        const there = seen !== null && keyOf(seen) === here.key, sees = site !== null && half <= FAR && on(here.x, here.z)
        // He goes while nobody looks, and at once where the thing itself has gone or another area is in view.
        if (!sees && (over || !there)) here = null
        else if (!there && !over) here = null
      }
      if (!here && seen && site && (half > FAR || !on(seen.at.x, seen.at.z))) {
        const p = besideIt(site, seen.at)
        if (p) here = { seen, key: keyOf(seen), ...p, facing: Math.atan2(seen.at.x - p.x, seen.at.z - p.z) }
        stood = 0
        over = false
      }
      if (!here || over || !site || half > NEAR || !on(here.x, here.z)) return
      stood += seconds
      if (stood >= SEEN) { over = true; met(here.seen.deed.what) }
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
