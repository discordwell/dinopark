/** Names on the island: worn by one animal at a time, and not given again once it is gone, so that nobody takes a newcomer for the one he lost. */
import { LATE_NAMES, MORE_NAMES } from '../data/areas.ts'
import { ANIMAL_NAMES } from '../data/frontBack.ts'
import { livingIn } from './roamers.ts'
import type { Isle, ZooLeft } from './state.ts'

/** The fewest names left to choose from: with more gone than that leaves, the longest gone come back. More than a game has come to by far. */
const CHOICE = 12, ALL = ANIMAL_NAMES.length + MORE_NAMES.length + LATE_NAMES.length

const living = (isle: Isle): string[] => [
  ...isle.areas.flatMap((a) => [...livingIn(a), ...(a.brood?.young ?? []), ...(a.sky?.flyers ?? [])].map((x) => x.name)), ...isle.crates.map((c) => c.name),
  // One that got away is still somebody (R331).
  ...(isle.lost ?? []).map((l) => l.animal.name),
]

/**
 * Every name no other animal is given: those worn on the island, in a pen, on a range, in the yard, the net or a crate; those of whoever was his and is gone, sold, given away or dead, here or in the zoo (day-7,
 * D389: the sleeper came out of the hat as TANSY, "whom I waved off": "a little stab"); and the one he has for the animal he wants.
 */
export function namesWorn(isle: Isle): Set<string> {
  const worn = new Set([...living(isle), ...(isle.bred.want ? [isle.bred.want.name] : [])]), rest = Math.max(0, ALL - CHOICE - worn.size), gone = [...(isle.given ?? []).map((g) => g.name), ...(isle.gone ?? [])]
  return new Set([...worn, ...(rest ? gone.slice(-rest) : [])])
}
/** The names of those the zoo's keeper had there and has no more, as the island begins. */
export const goneInZoo = ({ crates, gone, given }: Pick<ZooLeft, 'crates' | 'gone' | 'given'>): readonly string[] => [...new Set([...(gone ?? []), ...(given ?? []).map((g) => g.name)])].filter((n) => !crates.some((c) => c.name === n))

/** The island after something was done to it, with the names nobody on it wears any more put with the gone. */
export function parted(was: Isle, now: Isle): Isle {
  if (was.areas === now.areas && was.crates === now.crates && was.lost === now.lost) return now
  const here = new Set(living(now)), left = living(was).filter((n) => !here.has(n))
  return left.length ? { ...now, gone: [...(now.gone ?? []).filter((n) => !left.includes(n)), ...left].slice(-ALL) } : now
}
