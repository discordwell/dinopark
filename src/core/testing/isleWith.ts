/** An island of a scripted player that has what a test needs, found by looking: which of them has it changes with whatever is bought by day. */
import { playIsle } from '../areas/play.ts'
import type { Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'

const played = new Map<string, Isle>()

/** The first island from `from` on, after so many days, of which `has` is true. */
export function isleWith(has: (isle: Isle) => boolean, days = 14, from = 5): Isle {
  for (let k = 0; k < 24; k++) {
    const seed = ((from - 1 + k) % 24) + 1, key = `${seed}:${days}`, isle = played.get(key) ?? playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle
    played.set(key, isle)
    if (has(isle)) return isle
  }
  throw new Error(`none of 24 islands at day ${days} has it`)
}

const HUNTS = (s: string | undefined): boolean => s === 'velociraptor' || s === 'dilophosaurus'
/** How many of an island's hunters can walk by night. */
export const canWalk = (isle: Isle): number => isle.areas.reduce((n, a) => n + a.site.pens.filter((p) => HUNTS(p.species) && p.fence !== 'moat').length + a.ranges.reduce((m, r) => m + (HUNTS(r.pack?.kind) ? r.pack!.n : 0), 0), 0)
/** Whether it has a range with hunters on it. */
export const hasPack = (isle: Isle): boolean => isle.areas.some((a) => a.ranges.some((r) => HUNTS(r.pack?.kind)))
