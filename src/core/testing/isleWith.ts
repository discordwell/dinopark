/**
 * An island a scripted player has made, for a test that needs something on it: the first that has it. Tests that named their island by its number stood red each time the days changed what is bought there
 * (ownWay, hisHunters, roamers, 2026-12-27), and said nothing of what they are for.
 */
import { playIsle, type PlayOptions } from '../areas/play.ts'
import type { Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'

export function isleWith(has: (isle: Isle) => boolean, days = 14, from = 5, options: PlayOptions = {}): Isle {
  for (let n = from; n < from + 24; n++) {
    const { isle } = playIsle(n, landingZoo(n), 'sensible', days, options)
    if (has(isle)) return isle
  }
  throw new Error(`none of the islands ${from} to ${from + 23} has what this test needs`)
}
