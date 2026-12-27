/**
 * Who looks after whom, on the island (R410). An animal that came over in its crate has whoever it had in the zoo; what is new here has nobody till the player says or they share it out
 * among themselves at nightfall, in all areas together. The rule of how it is shared, and the act by which the player says it, are the zoo's (running/carers.ts, frontback/actions.ts).
 */
import { ROSTER } from '../data/risk.ts'
import { sharedOut } from '../running/carers.ts'
import type { FbPen } from '../frontback/park.ts'
import { livingIn } from './roamers.ts'
import type { Isle, Roamer } from './state.ts'

/** Those of the six who are here to do it, by their places in ROSTER. */
export const carersHere = (isle: Pick<Isle, 'crew'>): readonly number[] => (isle.crew ? isle.crew.men.map((m) => ROSTER.indexOf(m.name)).filter((i) => i >= 0) : ROSTER.map((_, i) => i))

/** The morning after a night: whoever a lost man had looked after is somebody else's at once, and of the first of those it is told (view/crewWords.ts). */
export function carersAfterNight(isle: Isle): Isle {
  const met = carersMet(isle)
  if (!met.crew) return met
  const was = isle.areas.flatMap(livingIn), now = met.areas.flatMap(livingIn), { lost } = met.crew
  const theirs = was.flatMap((p) => { const name = ROSTER[p.carer ?? -1]; return name !== undefined && lost.some((l) => l.name === name) ? [{ animal: p.name, was: name }] : [] })
  const crew = theirs.length ? { ...met.crew, theirs } : met.crew
  const i = lost.map((l) => was.findIndex((p) => p.carer !== undefined && ROSTER[p.carer] === l.name)).find((k) => k >= 0 && now[k]!.carer !== undefined)
  return i === undefined ? { ...met, crew } : { ...met, crew: { ...crew, passed: { animal: now[i]!.name, was: ROSTER[was[i]!.carer!]!, now: ROSTER[now[i]!.carer!]! } } }
}

/** Every animal in a pen or loose on a range (R425) has somebody who is here. The same island where that is so already. */
export function carersMet(isle: Isle): Isle {
  const here = carersHere(isle), gone = (x: { readonly carer?: number }): boolean => x.carer !== undefined && !here.includes(x.carer)
  const left = <T extends { readonly carer?: number }>(x: T): T => { if (!gone(x)) return x; const { carer: _, ...rest } = x; return rest as T }
  const all = isle.areas.flatMap((a) => livingIn(a).map(left)), its = sharedOut(all, isle.seed, isle.day, here)
  const same = its === all && !isle.areas.some((a) => livingIn(a).some(gone)) && !isle.crates.some(gone) && !isle.lost?.some((l) => gone(l.animal))
  if (same) return isle
  let from = 0
  const areas = isle.areas.map((a) => {
    const were = livingIn(a), are = its.slice(from, (from += were.length)), { length } = a.site.pens
    if (are.every((x, i) => x === were[i])) return a
    const by = new Map(are.slice(length).map((x) => [x.id, x as Roamer]))
    return { ...a, site: { ...a.site, pens: are.slice(0, length) as readonly FbPen[] }, ...(by.size ? { ranges: a.ranges.map((r) => (r.named?.length ? { ...r, named: r.named.map((n) => by.get(n.id) ?? n) } : r)) } : {}) }
  })
  // Who waits in a crate or is out on the island gets somebody new once it stands in a pen again.
  return { ...isle, areas, crates: isle.crates.map(left), ...(isle.lost ? { lost: isle.lost.map((l) => (gone(l.animal) ? { ...l, animal: left(l.animal) } : l)) } : {}) }
}
