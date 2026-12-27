/** The first one to come into a corner in its new clothes says so aloud (R350): once for each look of each pen, and nothing while something else is being asked. */
import type { Party } from '../../core/running/state.ts'
import { cornersOf } from '../../core/frontback/corners.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { AGAIN, cornerFirst } from '../../core/view/cornerWords.ts'
import type { Says } from '../../core/view/runView.ts'

const SECONDS = 4.2
interface Walker { readonly party: Party; readonly x: number; readonly z: number }
export interface Said { readonly says: Says; readonly at: { readonly x: number; readonly z: number; readonly y: number } }

/** What one at an animal's rail says for a reason of his own, once each: by the pen. */
export type AtRail = ReadonlyMap<number, { readonly key: string; readonly text: string }>
const NOBODY: AtRail = new Map()

/** What has been said aloud of his corners, and on which day: one for the whole zoo, one for the whole island. Nothing of it is said again within ten days (D398). */
export interface OfCorners { readonly isle: boolean; readonly day: () => number; readonly said: Map<string, number> }

/** `seen`: whether a place in the zoo is on the page. */
export function createAloud(seen: (x: number, z: number) => boolean, { isle, day, said }: OfCorners, atRail: () => AtRail = () => NOBODY): (park: FbPark, walkers: readonly Walker[], life: number) => Said | null {
  let heard: Set<string> | null = null
  let now: { readonly id: number; readonly text: string; left: number } | null = null
  return (park, walkers, life) => {
    const corners = cornersOf(park)
    // What stands as the page opens is no news.
    if (!heard) heard = new Set(park.pens.map((p) => `${p.id}:${JSON.stringify(p.look)}`))
    if (now && (now.left -= life) <= 0) now = null
    const rails = now ? NOBODY : atRail()
    if (rails.size) for (const { party, x, z } of walkers) {
      const own = party.doing === 'look' ? rails.get(party.pen) : undefined
      if (!own || heard.has(own.key) || !seen(x, z)) continue
      heard.add(own.key)
      now = { id: party.id, text: own.text, left: SECONDS }
      break
    }
    if (!now && corners.size) for (const { party, x, z } of walkers) {
      const pen = party.doing === 'walk' || party.doing === 'look' ? corners.get(party.at)?.pen : undefined, key = pen?.look?.walk ? `${pen.id}:${JSON.stringify(pen.look)}` : null
      if (!key || heard.has(key) || !seen(x, z)) continue
      heard.add(key)
      const text = cornerFirst(corners, party.at, isle, (t) => day() - (said.get(t) ?? -Infinity) < AGAIN)
      if (text) { said.set(text, day()); now = { id: party.id, text, left: SECONDS }; break }
    }
    const who = now && walkers.find((w) => w.party.id === now!.id)
    return who ? { says: { icon: 'flower', text: now!.text }, at: { x: who.x, z: who.z, y: 5 } } : null
  }
}
