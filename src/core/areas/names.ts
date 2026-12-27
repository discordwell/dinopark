/** Names on the island: worn by one animal at a time, and kept back a long while after it is gone, so that nobody takes a newcomer for the one he lost. */
import { MORE_NAMES } from '../data/areas.ts'
import { ANIMAL_NAMES } from '../data/frontBack.ts'
import { livingIn } from './roamers.ts'
import type { Isle } from './state.ts'

/** The most names kept back, the latest gone; and the fewest left to choose from, for which the oldest of them come back sooner. */
const REST = { most: 40, choice: 12 } as const

const living = (isle: Isle): string[] => [
  ...isle.areas.flatMap((a) => [...livingIn(a), ...(a.brood?.young ?? []), ...(a.sky?.flyers ?? [])].map((x) => x.name)), ...isle.crates.map((c) => c.name),
  // One that got away is still somebody (R331).
  ...(isle.lost ?? []).map((l) => l.animal.name),
]

/** Every name no other animal is given: those worn on the island, in a pen, on a range, in the yard, the net or a crate, and those of the lately gone. */
export function namesWorn(isle: Isle): Set<string> {
  const worn = new Set(living(isle)), rest = Math.max(0, Math.min(REST.most, ANIMAL_NAMES.length + MORE_NAMES.length - REST.choice - worn.size))
  return new Set([...worn, ...(rest ? (isle.gone ?? []).slice(-rest) : [])])
}

/** The island after something was done to it, with the names nobody on it wears any more put with the gone. */
export function parted(was: Isle, now: Isle): Isle {
  if (was.areas === now.areas && was.crates === now.crates && was.lost === now.lost) return now
  const here = new Set(living(now)), left = living(was).filter((n) => !here.has(n))
  return left.length ? { ...now, gone: [...(now.gone ?? []).filter((n) => !left.includes(n)), ...left].slice(-REST.most) } : now
}
