/**
 * The four after a hunt (R412). far-8 set the station on Sprout, six people were hurt, the second dart hit; and it went to the station "to thank them: nobody on the grass ... Not a line
 * about the hunt from any of them". So what the escape's result says of whoever was sent (control/result.ts `went`) is put to the names of those who work there: who had the wheel, who
 * the darts, whom it cost something. Each of the men tells his part of it once that day (view/crewWords.ts huntSays). Functions of the island and the result alone.
 */
import type { EscapeResult, Went } from '../control/result.ts'
import { CREW, areaSpec, type HeartId } from '../data/areas.ts'
import { huntToday, menAt, type Hunt, type Truck } from './crew.ts'
import { roadHops } from './reading.ts'
import { areaOf, type Isle } from './state.ts'

/** The names of those of the four who are sent when a team or a cart goes from a building of an area; over the road they are those of the nearest area that has men (escapes.ts roadTo). */
function whoGoes(isle: Isle, area: HeartId, w: Went): readonly string[] {
  let men = menAt(isle, area, w.building)
  if (w.road) {
    const off = (id: HeartId): number => roadHops(areaSpec(id).id, area), has = (kind: 'station' | 'control') => isle.areas.flatMap((a) => (a.id === area ? [] : a.site.buildings.filter((b) => b.kind === kind).map((b) => ({ area: a.id, id: b.id }))))
    const doors = [...has('station'), ...has('control')], near = doors.length ? doors.reduce((a, b) => (off(b.area) < off(a.area) ? b : a)).area : null
    const from = doors.filter((d) => d.area === near)
    men = from.flatMap((d) => menAt(isle, d.area, d.id))
  }
  // Another has the wheel each time.
  const first = men.length ? isle.outs % men.length : 0
  return [...men.slice(first), ...men.slice(0, first)].slice(0, w.men)
}

/** What the four did in an escape that is over: null where there are none of them, or it is one from before that was kept. `isle` is the island as it stood; `tick` the one it ended at. */
export function huntOf(isle: Isle, area: HeartId, r: EscapeResult, tick: number): Hunt | null {
  // Of one that had to be put down nobody tells anything: the adviser has said it (R451).
  if (!isle.crew?.men.length || !r.went || r.animals.some((a) => a.putDown)) return null
  const { site } = areaOf(isle, area)!, { animals, went } = r, nth = (pens: readonly number[]): number[] => pens.map((p) => animals.findIndex((a) => a.pen === p)).filter((i) => i >= 0)
  // One they had put to sleep is theirs only where somebody then fetched it, and it had not walked home by itself.
  const settled = (pen: number): boolean => { const f = animals.find((a) => a.pen === pen)?.fate; return f === 'dead' || f === 'shot' || went.some((w) => w.brought.includes(pen)) }
  const trucks = went.flatMap((w): Truck[] => {
    const men = whoGoes(isle, area, w)
    // Of those it went over the hired men are counted first, and the one of ours at the wheel last.
    return men.length ? [{ kind: w.kind, men, hurt: [...men].reverse().slice(0, Math.max(0, w.down - (w.men - men.length))).reverse(), fired: w.fired, took: nth(w.took.filter(settled)), brought: nth(w.brought) }] : []
  })
  return {
    day: isle.day, back: tick + (trucks.length ? (went.some((w) => w.road) ? CREW.hunt.road : CREW.hunt.near) : 0), trucks,
    animals: animals.map((a) => ({ name: a.name, species: site.pens.find((p) => p.id === a.pen)!.species, fate: a.fate, by: went.find((w) => w.brought.includes(a.pen))?.kind ?? null })), hurt: r.killed + r.menHurt, told: [],
  }
}

/** He has told it, and does not tell it again. Null: there was nothing to tell, or he has. */
export function toldHunt(isle: Isle, name: string): Isle | null {
  const hunt = huntToday(isle), { crew } = isle
  return hunt && !hunt.told.includes(name) && crew?.men.some((m) => m.name === name) ? { ...isle, crew: { ...crew, hunt: { ...hunt, told: [...hunt.told, name] } } } : null
}

/** Some of the four, and the animals that are home by their hands: `brought` whole, or put to sleep where others, `then`, fetched them. */
export interface Brought { readonly men: readonly string[]; readonly animals: readonly string[]; readonly how: 'brought' | 'asleep'; readonly then: Went['kind'] | null }
/** Whom the four brought home, for the report: those who fetched it, and those who had settled it where others fetched it. What nobody of them had a hand in is not in it. */
export function broughtBy(hunt: Hunt | null): readonly Brought[] {
  const out: { men: readonly string[]; animals: string[]; how: Brought['how']; then: Brought['then'] }[] = []
  hunt?.animals.forEach((a, nth) => {
    if (a.fate !== 'home' && a.fate !== 'carried') return
    const brought = hunt.trucks.find((t) => t.brought.includes(nth)), took = hunt.trucks.find((t) => t.took.includes(nth)), t = brought ?? took
    if (!t) return
    const men = brought && took && took !== brought ? [...took.men, ...brought.men] : t.men, how = brought ? 'brought' : 'asleep'
    const then = brought ? null : a.by, same = out.find((o) => o.how === how && o.then === then && o.men.join() === men.join())
    if (same) same.animals.push(a.name); else out.push({ men, animals: [a.name], how, then })
  })
  return out
}
