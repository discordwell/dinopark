/**
 * Nobody who got away is gone (R331). An animal that leaves by an area's gate is out on the island: some days later somebody
 * who lives there has seen it, and writes where. From then on men can be sent for it, for money and with a chance that it gets
 * away again; or it is let be. Whoever is still out when the big one comes is handed to the night as it is (night.ts). All
 * functions of the island alone.
 */
import { WILD } from '../data/control.ts'
import { LOST, SPOTS, areaSpec, type SpotId } from '../data/areas.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { createRng } from '../rng.ts'
import { H, W, type FbPen } from '../frontback/park.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { emptyOf, fitsIn, movedIn, theirs } from './empty.ts'
import type { Passed } from './day.ts'
import { areaOf, withArea, type Area, type Crate, type Happened, type Isle, type Lost } from './state.ts'

/** What sending for one costs, $M. */
export const fetchM = (species: SpeciesId): number => Math.round((LOST.fetchM + LOST.fetchShare * FB_SPECIES[species].priceM) * 2) / 2
/** How often one like it is brought home: oftener once they know its ways. */
export const comesHome = (l: Pick<Lost, 'animal' | 'tries'>): number => Math.min(0.95, LOST.comes[WILD[l.animal.species].nature] + LOST.learns * l.tries)

/** Who a pen's animal was, for its crate or for the road. */
export const animalIn = (area: Area, p: FbPen): Omit<Crate, 'key' | 'at'> => ({
  species: p.species, name: p.name, ...(p.coat ? { coat: p.coat } : {}), ...(p.genes ? { genes: p.genes } : {}), ...(p.who === undefined ? {} : { who: p.who }), ...(p.zoo ? { zoo: true as const } : {}),
  ...(area.site.attention[p.id] ? { care: area.site.attention[p.id]! } : {}), ...(p.fence === 'wire' ? {} : { fence: p.fence }), ...theirs(p),
})

const daysTo = (isle: Isle, key: number, tries: number): number => { const [from, to] = LOST.seenAfter; return from + createRng(isle.seed).fork(`seen:${key}:${tries}`).int(to - from + 1) }
/** These got away through the gate of `area`. The fence each had stands round its empty pen still. */
export function gotAway(isle: Isle, area: Area, pens: readonly FbPen[]): Isle {
  if (!pens.length) return isle
  const was = isle.lost ?? [], first = (isle.lostKeys ?? 0) + 1
  const lost = pens.map((p, i): Lost => { const { fence: _fence, ...animal } = animalIn(area, p), key = first + i; return { key, animal, from: { area: area.id, pen: p.id }, day: isle.day, due: isle.day + daysTo(isle, key, 0), seen: null, sent: null, tries: 0 } })
  return { ...isle, lost: [...was, ...lost], lostKeys: first + pens.length - 1 }
}

/** Whether a place on the wild ground is ours by now: nobody else would be there to see. */
const isOurs = (isle: Isle, at: { readonly x: number; readonly z: number }): boolean => isle.areas.some((a) => { const s = areaSpec(a.id); return at.x >= s.x && at.x < s.x + W * CELL_WORLD_METRES && at.z >= s.z && at.z < s.z + H * CELL_WORLD_METRES })
/** Where one is seen: a place of the wild ground nobody else of ours was seen at, by its number. */
function spotFor(isle: Isle, l: Lost): SpotId {
  const free = SPOTS.filter((s) => !isOurs(isle, s)), taken = new Set((isle.lost ?? []).flatMap((x) => (x.seen ? [x.seen.at] : []))), left = free.filter((s) => !taken.has(s.id))
  const of = left.length ? left : free.length ? free : SPOTS
  return of[createRng(isle.seed).fork(`spot:${l.key}:${l.tries}`).int(of.length)]!.id
}

/** The hour somebody writes at: those sent for one are back, and one more of the lost has been seen. */
export function lostHour(isle: Isle): Passed {
  const happened: Happened[] = []
  let next = isle
  for (const l of isle.lost ?? []) if (l.sent !== null && isle.day >= l.sent) {
    const home = createRng(isle.seed).fork(`fetch:${l.key}:${l.tries}`).next() < comesHome(l), change = (to: Lost | null): Isle => { const { lost, ...rest } = next, left = lost!.flatMap((x) => (x.key !== l.key ? [x] : to ? [to] : [])); return left.length ? { ...rest, lost: left } : rest }
    if (!home) {
      next = change({ ...l, sent: null, seen: null, day: isle.day, tries: l.tries + 1, due: isle.day + daysTo(isle, l.key, l.tries + 1) })
      happened.push({ kind: 'fetched', key: l.key, name: l.animal.name, home, area: l.from.area, pen: null })
      continue
    }
    next = change(null)
    // Into its own pen, if that waits for it; else in a crate by that area's road.
    const area = areaOf(next, l.from.area)!, own = emptyOf(area.site, l.from.pen), in_ = own && own.empty.pen.name === l.animal.name && fitsIn(own.empty.pen, l.animal) ? movedIn(area, own, l.animal, isle.day) : null
    if (in_) next = { ...withArea(next, in_.area), cashM: next.cashM + in_.backM }
    else next = { ...next, crates: [...next.crates, { key: next.nextCrate, ...l.animal, ...(area.id === 'landing' ? {} : { at: area.id }) }], nextCrate: next.nextCrate + 1 }
    happened.push({ kind: 'fetched', key: l.key, name: l.animal.name, home, area: area.id, pen: in_ ? l.from.pen : null })
  }
  const due = (next.lost ?? []).find((l) => l.seen === null && l.sent === null && next.day >= l.due)
  if (due) {
    const at = spotFor(next, due)
    next = { ...next, lost: next.lost!.map((l) => (l === due ? { ...l, seen: { at, day: next.day } } : l)) }
    happened.push({ kind: 'seen', key: due.key, name: due.animal.name, at })
  }
  return { isle: next, happened }
}
