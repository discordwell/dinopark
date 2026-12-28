/** What he makes because he wants to is worth something, and what he looks for is told where it is (R383, playtest day-4, 2026-12-26). */
import { expect, it } from 'vitest'
import type { SpeciesId } from '../../contract/park.ts'
import { RESORT } from '../data/areas.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { TURNS, penById, type FbPark } from '../frontback/park.ts'
import { cornerSpot, refusedAt, spotAt, sxOf, syOf } from '../frontback/pieces.ts'
import { areaAct, landIsle, type AreaAct } from './acts.ts'
import { forSale, staysFor } from './bred.ts'
import { besideIt, spotsFor } from './partyAsks.ts'
import { seenSo } from './parties.ts'
import { placeFor, type InHand } from './places.ts'
import { playIsle } from './play.ts'
import { readIsle, viewCells, windowSees } from './reading.ts'
import { lent } from './site.ts'
import { areaOf, type Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

const played = (seed: number, days: number): Isle => ({ ...playIsle(seed, landingZoo(seed), 'sensible', days).isle, cashM: 900 })
/** One of the pens' own things on a square of a pen that is among `on`, or among all the others. */
function put(park: FbPark, pen: number, kind: 'pool' | 'rack', on: (cell: number) => boolean): AreaAct | null {
  for (let c = 0; c < park.owner.length; c++) if (park.owner[c] === pen && on(c)) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const at = cornerSpot(c), piece = { kind, spot: spotAt(sxOf(at) + x, syOf(at) + y), turn: penById(park, pen)!.turn, look: 0, ink: 0 }
    if (!refusedAt(park, piece)) return { do: 'site', area: 'landing', action: { type: 'decor', put: [piece], take: [] } }
  }
  return null
}

it('lets a room for more where its window has the animal at a pool of its own in it, once an animal', () => {
  let tried = 0
  for (const seed of [2, 3, 5]) {
    const isle = played(seed, 5), room = (i: Isle, id: number) => readIsle(i).areas.find((a) => a.area.id === 'landing')!.resorts.find((r) => r.resort.id === id)!
    for (const r of readIsle(isle).areas.find((a) => a.area.id === 'landing')!.resorts) for (const pen of r.sees) {
      const seen = new Set(viewCells(r.resort)), park = lent(areaOf(isle, 'landing')!), before = put(park, pen, 'pool', (c) => seen.has(c)), aside = put(park, pen, 'pool', (c) => !seen.has(c))
      if (!before || r.views.length >= RESORT.viewsMost) continue
      const with_ = areaAct(isle, before)
      if (!with_.ok) throw new Error(with_.refusal.code)
      tried++
      const now = room(with_.isle, r.resort.id)
      expect(now.views.flatMap((v) => windowSees(v) ?? [])).toEqual([{ pen, kind: 'pool' }])
      expect(now.roomM).toBeCloseTo(r.roomM + RESORT.viewM, 9)
      // A rack beside the pool is no third thing, and a pool out of the window's sight is none to it.
      const more = put(lent(areaOf(with_.isle, 'landing')!), pen, 'rack', (c) => seen.has(c)), both = more && areaAct(with_.isle, more)
      if (both?.ok) expect(room(both.isle, r.resort.id).roomM).toBeCloseTo(now.roomM, 9)
      const off = aside && areaAct(isle, aside)
      if (off?.ok) expect(room(off.isle, r.resort.id).roomM).toBeCloseTo(r.roomM, 9)
    }
  }
  expect(tried).toBeGreaterThan(0)
}, 120_000)

it('says till when an animal for sale stands there, and is right', () => {
  for (const seed of [1, 2, 3, 4]) for (let day = 0; day < 9; day++) for (const species of Object.keys(FB_SPECIES) as SpeciesId[]) {
    const isle = { ...landIsle(seed, { cashM: 0, crates: [] }), day }, stays = staysFor(isle, species)!, now = forSale(isle, species)
    expect(forSale({ ...isle, day: day + stays }, species)).toEqual(now)
    // One the dealer brings tomorrow takes the place of the one that is there; and that one waits.
    const asked: Isle = { ...isle, bred: { ...isle.bred, asked: { species, what: ['size', 'big'], on: day + 1 } } }
    expect(staysFor(asked, species)).toBe(0)
    expect(staysFor({ ...asked, day: day + 1 }, species)).toBeNull()
  }
})

it('finds the ground beside another for one in its crate, or the one click that makes some (D152)', () => {
  let here = 0, made = 0, none = 0
  for (const seed of [1, 5, 9]) {
    const isle = played(seed, 4), pens = areaOf(isle, 'landing')!.site.pens.filter((p) => p.who !== undefined)
    for (const a of pens.slice(0, 4)) for (const b of pens.slice(-2)) {
      const p = { who: [a.who!, b.who!], how: 'rail' as const }, out = a !== b && !seenSo(isle, p) ? areaAct(isle, { do: 'crate', area: 'landing', pen: a.id }) : null
      if (!out?.ok) continue
      const crate = out.isle.crates.find((c) => c.who === a.who)!, rich = { ...out.isle, cashM: 900 }
      const hand: InHand = { part: { pen: crate.species, genes: crate.genes }, ignore: -1, act: (area, corner, turn) => ({ do: 'uncrate', area, crate: crate.key, corner, turn }), asks: (i, into) => spotsFor(i, p, { who: a.who!, crate }, into), both: (after, into) => besideIt(after, p, a.who!, into) }
      const found = placeFor(rich, 'landing', hand), good = found.best && found.best.way.fed > 0 ? { isle: rich, place: found.best } : null
      const first = !good && found.makes ? areaAct(rich, found.makes.act) : null, then = first?.ok ? { isle: { ...first.isle, cashM: 900 }, place: found.makes!.then } : null
      const way = good ?? then
      if (!way) { none++; continue }
      if (good) here++; else made++
      const set = areaAct(way.isle, hand.act('landing', way.place.corner, way.place.turn))
      expect(set.ok && seenSo(set.isle, p)).toBe(true)
      expect(TURNS).toContain(way.place.turn)
    }
  }
  // For a good part of them: where the landing is full there is none.
  expect(here + made).toBeGreaterThan(none / 2)
}, 240_000)
