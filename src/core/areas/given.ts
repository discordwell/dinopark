/**
 * What he gave, lent or let go in the zoo's last year turns up on the island (R373): whoever asked in a month of it (running/offers.ts) and was told yes
 * writes, comes or sends something, one every other morning, and what they sent hangs in the hotel's hall from then on. It is no pay: the film has people
 * speak of its star for two days, the museum has the statue cast once more, and the rest is only good to know.
 */
import { GIVEN, HATCHERY } from '../data/areas.ts'
import { DAY_TICKS } from '../running/clock.ts'
import type { Cast } from '../frontback/park.ts'
import type { Run } from '../running/state.ts'
import { ownedOf } from './bred.ts'
import type { Passed } from './day.ts'
import { withArea, type Given, type Isle, type ZooLeft } from './state.ts'

/** Whom he said yes to, and about whom: by the name it has as the gate shuts, or had as it went. */
export const givenOf = (run: Pick<Run, 'offered' | 'park'>): NonNullable<ZooLeft['given']> =>
  run.offered.flatMap((o) => (o.taken === undefined ? [] : [{ kind: o.kind, nth: o.nth, species: o.species, name: run.park.pens.find((p) => p.id === o.pen)?.name ?? o.taken }]))

/** An animal that went to them: they write of it, wherever it is. The others come to see the one that is ours. */
const WENT: readonly Given['kind'][] = ['buyer', 'company']
/** The same as the island keeps it: each with its morning, and who it is among the island's kin. One of ours that did not come along has nobody come for it. */
export const givenHere = (given: ZooLeft['given'], crates: Isle['crates']): readonly Given[] =>
  (given ?? []).flatMap((g) => { const who = WENT.includes(g.kind) ? undefined : crates.find((c) => c.name === g.name && c.species === g.species)?.who; return who === undefined ? (WENT.includes(g.kind) ? [g] : []) : [{ ...g, who }] })
    .map((g, i) => ({ ...g, on: GIVEN.first + GIVEN.every * i }))

/** The name it is called by now; what it was called where it is not ours. */
export const calledNow = (isle: Isle, g: Given): string => (g.who === undefined ? undefined : isle.bred.kin.find((k) => k.who === g.who)?.name) ?? g.name
/** What has come, for the hall. */
export const inTheHall = (isle: Pick<Isle, 'given'>): readonly Given[] => (isle.given ?? []).filter((g) => g.came)

/** Gold, of SCENERY.statue's looks. */
const GOLD = 1

/** The morning's: the next whose day it is. One that is about somebody who came along and is no longer here is not told. */
export function givenComes(isle: Isle): Passed {
  const g = isle.given?.find((x) => !x.came && x.on <= isle.day)
  if (!g) return { isle, happened: [] }
  const here = g.who === undefined ? undefined : ownedOf(isle, HATCHERY.growDays).find((o) => o.who === g.who)
  if (g.who !== undefined && !here) return { isle: { ...isle, given: isle.given!.filter((x) => x !== g) }, happened: [] }
  let next: Isle = { ...isle, given: isle.given!.map((x) => (x === g ? { ...g, came: true } : x)) }
  if (g.kind === 'film' && g.nth === 0 && !isle.talk && here?.at.kind === 'pen') next = { ...next, talk: { share: GIVEN.film.share, from: isle.day * DAY_TICKS, ticks: GIVEN.film.days * DAY_TICKS, pen: here.at.pen, name: here.name } }
  if (g.kind === 'museum') next = castAgain(next, g.who!)
  return { isle: next, happened: [{ kind: 'given', given: g, name: calledNow(isle, g) }] }
}
/** One more cast of it, to wait in the Garden with those that came along: with its pen, or in its crate. */
function castAgain(isle: Isle, who: number): Isle {
  const more = <T extends { readonly casts?: readonly Cast[] }>(x: T): T => ({ ...x, casts: [...(x.casts ?? []), GOLD] })
  const area = isle.areas.find((a) => a.site.pens.some((p) => p.who === who))
  return area ? withArea(isle, { ...area, site: { ...area.site, pens: area.site.pens.map((p) => (p.who === who ? more(p) : p)) } }) : { ...isle, crates: isle.crates.map((c) => (c.who === who ? more(c) : c)) }
}
