/** What so.ts holds the page against, asked of the rules alone and by trying: none of it goes by what the page itself goes by. */
import type { SpeciesId } from '../../../src/contract/park.ts'
import { areaAct, type AreaAct } from '../../../src/core/areas/acts.ts'
import { fitCorners } from '../../../src/core/areas/fits.ts'
import { rowAgainst, rowLaid, watchedNow } from '../../../src/core/areas/hideFrom.ts'
import { readIsle, type AreaReading } from '../../../src/core/areas/reading.ts'
import { areaOf, type Isle } from '../../../src/core/areas/state.ts'
import type { HeartId } from '../../../src/core/data/areas.ts'
import { TURNS } from '../../../src/core/frontback/park.ts'

const at = (isle: Isle, id: HeartId): AreaReading => readIsle(isle).areas.find((a) => a.area.id === id)!
/** Whether one of a kind set down somewhere lays with one that stands there, or with a second that is set down after it: every third place of the first is tried, and every one of the second till one lays. `zone`: in this one alone. */
export function breedingPairsOn(isle: Isle, species: SpeciesId, zone?: HeartId): boolean {
  const rich: Isle = { ...isle, cashM: 1e5 }, pen = (area: HeartId, corner: number, turn: (typeof TURNS)[number]): AreaAct => ({ do: 'site', area, action: { type: 'pen', species, corner, turn, fence: 'electric' } })
  /** They lay, or only wait for a nest, a lamp, or their turn. */
  const would = (i: Isle, id: HeartId, own: number): boolean => at(i, id).brood?.pairs.some((p) => p.species === species && p.pens.includes(own) && (p.lays || ['nests', 'lamps', 'saved', 'rests'].includes(p.why ?? ''))) === true
  for (const a of isle.areas) {
    if (!a.brood || (zone !== undefined && a.id !== zone)) continue
    const spots = TURNS.flatMap((turn) => fitCorners(a, { pen: species }, turn).map((corner) => ({ corner, turn }))), some = spots.length > 60 ? spots.filter((_, i) => i % Math.ceil(spots.length / 60) === 0) : spots
    for (const s of some) {
      const one = areaAct(rich, pen(a.id, s.corner, s.turn))
      if (!one.ok) continue
      const own = a.site.nextId, me = at(one.isle, a.id)
      if (would(one.isle, a.id, own)) return true
      const parent = me.brood?.parents.find((p) => p.pen === own)
      if (!parent || parent.mate !== null || parent.hunter !== null) continue
      const into = areaOf(one.isle, a.id)!
      for (const turn of TURNS) for (const corner of fitCorners(into, { pen: species }, turn)) {
        const two = areaAct({ ...one.isle, cashM: 1e5 }, pen(a.id, corner, turn))
        if (two.ok && would(two.isle, a.id, into.site.nextId)) return true
      }
      // A zone in which the first ten do not is none.
      if (some.indexOf(s) > 10) break
    }
  }
  return false
}
const KINDS = ['hedge', 'wall', 'trees'] as const
/** Whether rows of one of the three against everybody who looks on at a pair, laid one after another, leave it unseen and in sight of each other. */
export function canBeFree(isle: Isle, id: HeartId, pens: readonly number[]): boolean {
  return KINDS.some((kind) => {
    let now: Isle = { ...isle, cashM: 1e5 }
    for (let i = 0; i < 8; i++) {
      const a = at(now, id), w = watchedNow(a).find((x) => x.of !== null && pens.includes(x.of))
      if (!w) return a.brood!.pairs.some((p) => p.pens.every((x) => pens.includes(x)))
      const row = rowAgainst(a.area, w, kind), out = row.length ? areaAct(now, { do: 'site', area: id, action: rowLaid(row, kind) }) : null
      if (!out?.ok) return false
      now = { ...out.isle, cashM: 1e5 }
    }
    return false
  })
}
/** Whether what was laid is more than the pairs it freed wanted: some of it stands between a hunter and a pair that is still seen. */
export function freesAll(was: Isle, now: Isle, id: HeartId, kind: (typeof KINDS)[number]): boolean {
  const before = at(was, id), after = at(now, id), still = after.brood!.pairs.filter((p) => p.why === 'hunter'), had = new Set(before.area.site.decor?.map((d) => d.id)), laid = after.area.site.decor?.filter((d) => !had.has(d.id)).length ?? 0
  if (!still.length) return false
  const freed = before.brood!.pairs.filter((p) => p.why === 'hunter' && !still.some((q) => q.pens.join() === p.pens.join())), wants = new Set(freed.flatMap((p) => watchedNow(before).filter((w) => w.of !== null && p.pens.includes(w.of)).flatMap((w) => [...rowAgainst(before.area, w, kind)])))
  return laid > wants.size * 1.3 + 4
}
