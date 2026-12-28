/**
 * An island a scripted player has made, for a test that needs something on it: the first that has it. Tests that named their island by its number stood red each time the days changed what is bought there
 * (ownWay, hisHunters, roamers, 2026-12-27), and said nothing of what they are for.
 */
import type { BreachAct } from '../../contract/game.ts'
import { areaAct } from '../areas/acts.ts'
import { squareSets } from '../areas/landPlayers.ts'
import { playIsle, type PlayOptions } from '../areas/play.ts'
import { areaOf, inOrder, type Area, type Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { kindOf, type HeartId, type Kind } from '../data/areas.ts'
import { USE, kindFor, useOf } from '../data/squares.ts'
import { N, TURNS } from '../frontback/park.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { groundsOf } from '../squares/ground.ts'
import { mostly } from '../squares/zones.ts'

export function isleWith(has: (isle: Isle) => boolean, days = 14, from = 5, options: PlayOptions = {}): Isle {
  for (let n = from; n < from + 24; n++) {
    const { isle } = playIsle(n, landingZoo(n), 'sensible', days, options)
    if (has(isle)) return isle
  }
  throw new Error(`none of the islands ${from} to ${from + 23} has what this test needs`)
}

export interface ZoneThere { readonly isle: Isle; readonly id: HeartId; readonly area: Area }
/** The island with a zone of a kind that has so many pens at the least: the first of his own of that kind, or one bought for it as he buys one, on four squares or as few as it takes; what pens it is short of are of gallimimus. His purse stays as it was. */
export function withKind(isle: Isle, kind: Kind, pens = 1): ZoneThere {
  const rich: Isle = { ...isle, cashM: 1e5 }, own = inOrder(isle).filter((a) => kindOf(a.id) === kind).sort((a, b) => Math.min(pens, b.site.pens.length) - Math.min(pens, a.site.pens.length))[0]
  let now = own === undefined ? bought(rich, kind) : rich
  const id = own?.id ?? now.areas.at(-1)!.id
  for (let corner = 0; corner < N && areaOf(now, id)!.site.pens.length < pens; corner++) for (const turn of TURNS) {
    const out = areaAct(now, { do: 'site', area: id, action: { type: 'pen', species: 'gallimimus', corner, turn, fence: 'wire' } })
    if (out.ok) { now = out.isle; break }
  }
  const area = areaOf(now, id)!
  if (area.site.pens.length < pens) throw new Error(`${pens} pens do not stand in ${id} of island ${isle.seed}`)
  return { isle: { ...now, cashM: isle.cashM }, id, area }
}
/** The night as he comes into that zone out of the landing, two more ahead of him; of the landing itself, as it begins. */
export function legInto(isle: Isle, kind: Kind, pens = 1): ZoneThere & { readonly act: BreachAct } {
  if (kind === 'landing') return { isle, id: 'landing', area: areaOf(isle, 'landing')!, act: layLeg(isle, startJourney(isle)) }
  const there = withKind(isle, kind, pens), { id } = there, j = startJourney(there.isle), seen: readonly HeartId[] = ['landing', id]
  return { ...there, act: layLeg(there.isle, { ...j, areas: [...seen, ...j.areas.filter((a) => !seen.includes(a)).slice(0, 2)], seen, done: ['landing'], leg: { kind: 'area', area: id } }) }
}
function bought(isle: Isle, kind: Kind): Isle {
  const use = useOf(kind)
  if (use === null) throw new Error('the landing is given, and there is one')
  for (const n of [4, 3, USE[use].least]) for (const squares of squareSets(isle, n)) {
    if (kindFor(use, mostly(groundsOf(isle.seed, squares))) !== kind) continue
    const out = areaAct(isle, { do: 'zone', use, squares })
    if (out.ok) return out.isle
  }
  throw new Error(`no ground for ${kind} is left on island ${isle.seed}`)
}
