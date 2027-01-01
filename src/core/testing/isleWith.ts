/**
 * An island a scripted player has made, for a test that needs something on it: the first that has it. Tests that named their island by its number stood red each time the days changed what is bought there
 * (ownWay, hisHunters, roamers, 2026-12-27), and said nothing of what they are for.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { areaAct } from '../areas/acts.ts'
import { squareSets } from '../areas/landPlayers.ts'
import { playIsle, type PlayOptions } from '../areas/play.ts'
import { areaOf, firstOf, inOrder, type Area, type Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { KINDS, kindOf, type HeartId, type Kind } from '../data/areas.ts'
import { USE, kindFor, useOf } from '../data/squares.ts'
import { N, TURNS } from '../frontback/park.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { groundsOf } from '../squares/ground.ts'
import { isKind, mostly } from '../squares/zones.ts'

export const isleWith = (has: (isle: Isle) => boolean, days = 14, from = 5, options: PlayOptions = {}): Isle => firstWith(from, (n) => { const { isle } = playIsle(n, landingZoo(n), 'sensible', days, options); return has(isle) ? isle : null })
/**
 * What the first number from this one on has of what is asked, whatever is played or laid by it: `from` is where it was found last and spares the time, no more; null: this one has it not. After so many of them (`most`: more for what is rare) it
 * says what was looked for (`what`, a line that goes on from "has"): a test that names a zoo or an island by its number is red at every change of a rule, and says nothing of the game.
 */
export function firstWith<T>(from: number, on: (n: number) => T | null, most = 24, what = 'what this test needs'): T {
  for (let n = from; n < from + most; n++) { const got = on(n); if (got !== null) return got }
  throw new Error(`none of the numbers ${from} to ${from + most - 1} has ${what}`)
}
/** Asks one number after another until enough has been seen (`enough`), for what one alone seldom has; what holds for each is asked of all of them on the way. */
export function untilSeen(from: number, asks: (n: number) => void, enough: () => boolean, what: string, most = 24): void {
  for (let n = from; n < from + most; n++) { asks(n); if (enough()) return }
  throw new Error(`the numbers ${from} to ${from + most - 1} together have not ${what}`)
}

export interface ZoneThere { readonly isle: Isle; readonly id: HeartId; readonly area: Area }
/** The island with a zone of a kind that has so many pens at the least: the first of his own of that kind, or one bought for it as he buys one, on four squares or as few as it takes (or on the first of `sizes` there is ground for); what pens it is short of are of gallimimus. His purse stays as it was. */
export function withKind(isle: Isle, kind: Kind, pens = 1, sizes?: readonly number[]): ZoneThere {
  const rich: Isle = { ...isle, cashM: 1e5 }, own = inOrder(isle).filter((a) => kindOf(a.id) === kind).sort((a, b) => Math.min(pens, b.site.pens.length) - Math.min(pens, a.site.pens.length))
  // His own may be built so full that no pen more stands in it (an aviary with four coasters, 2026-12-29): then the next that has room, and a new one after them.
  const his = own.flatMap(({ id }): readonly ZoneThere[] => { const full = filled(rich, id, pens); return full === null ? [] : [{ isle: full, id, area: areaOf(full, id)! }] })[0]
  if (his !== undefined) return { ...his, isle: { ...his.isle, cashM: isle.cashM } }
  const more = bought(rich, kind, sizes), id = more.areas.at(-1)!.id, now = filled(more, id, pens)
  if (now === null) throw new Error(`no ${pens} pens stand in a new ${id} of island ${isle.seed}`)
  return { isle: { ...now, cashM: isle.cashM }, id, area: areaOf(now, id)! }
}
/** With gallimimus put in till the zone has so many pens; null where no more stand in it. */
function filled(isle: Isle, id: HeartId, pens: number): Isle | null {
  let now: Isle | null = isle
  while (now !== null && areaOf(now, id)!.site.pens.length < pens) now = penMore(now, id, 'gallimimus')
  return now
}
/** His own first zone of a kind, as he has it. It throws where he has none: a test that goes on without one asks nothing, and is green. */
export function hisZone(isle: Isle, kind: Kind): Area {
  const his = firstOf(isle, kind)
  if (his === undefined) throw new Error(`island ${isle.seed} has no zone of the kind ${kind}, only ${isle.areas.map((a) => a.id).join(', ')}: withKind buys one`)
  return his
}
/**
 * The zone a word given to a tool names: one of his by its id (`stables1@1,1`), or by its kind the first of his of that kind, and where he has none one bought for it. A tool that took
 * the word for an id found nothing on an island of squares, laid a whole area in its place and said nothing of it (nine of them, 2026-12-27 to 28). `pens`: so many in it at the least; a
 * night wants two of a zone with no house (journey/areas.ts nightGoesTo).
 */
export function zoneNamed(isle: Isle, name: string, pens = 0): ZoneThere {
  const area = isle.areas.find((a) => a.id === name)
  if (area !== undefined) return { isle, id: area.id, area }
  if (!isKind(name)) throw new Error(`island ${isle.seed} has no zone ${name}, only ${isle.areas.map((a) => a.id).join(', ')}; a kind will do: ${KINDS.join(', ')}`)
  return withKind(isle, name, pens)
}
/** The island with a pen more in a zone, at the first place that takes it; its animal has the highest id there. His purse stays as it was. */
export function withPen(isle: Isle, id: HeartId, species: SpeciesId): Isle {
  const out = penMore(isle, id, species)
  if (out === null) throw new Error(`no pen for a ${species} stands in ${id} of island ${isle.seed}`)
  return out
}
function penMore(isle: Isle, id: HeartId, species: SpeciesId): Isle | null {
  for (let corner = 0; corner < N; corner++) for (const turn of TURNS) {
    const out = areaAct({ ...isle, cashM: 1e5 }, { do: 'site', area: id, action: { type: 'pen', species, corner, turn, fence: 'wire' } })
    if (out.ok) return { ...out.isle, cashM: isle.cashM }
  }
  return null
}
/** The night as he comes into that zone out of the landing, two more ahead of him; of the landing itself, as it begins. */
export function legTo(isle: Isle, id: HeartId): BreachAct {
  const j = startJourney(isle), seen: readonly HeartId[] = ['landing', id]
  return id === 'landing' ? layLeg(isle, j) : layLeg(isle, { ...j, areas: [...seen, ...j.areas.filter((a) => !seen.includes(a)).slice(0, 2)], seen, done: ['landing'], leg: { kind: 'area', area: id } })
}
/** The same into a zone of that kind (withKind). */
export function legInto(isle: Isle, kind: Kind, pens = 1): ZoneThere & { readonly act: BreachAct } {
  const there = kind === 'landing' ? { isle, id: kind, area: areaOf(isle, kind)! } : withKind(isle, kind, pens)
  return { ...there, act: legTo(there.isle, there.id) }
}
function bought(isle: Isle, kind: Kind, sizes?: readonly number[]): Isle {
  const use = useOf(kind)
  if (use === null) throw new Error('the landing is given, and there is one')
  for (const n of sizes ?? [4, 3, USE[use].least]) for (const squares of squareSets(isle, n)) {
    if (kindFor(use, mostly(groundsOf(isle.seed, squares))) !== kind) continue
    const out = areaAct(isle, { do: 'zone', use, squares })
    if (out.ok) return out.isle
  }
  throw new Error(`no ground for ${kind} is left on island ${isle.seed}`)
}
