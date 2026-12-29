/** What each thing of the island brings and costs is so by the rules: whoever sells what is said to lose money is the richer for it, every month (e8, e10 of the fifteen jobs, 2026-12-29). */
import { beforeAll, describe, expect, it } from 'vitest'
import { tryAct, type AreaAct } from './acts.ts'
import { cellsOf, eachBrings, losesMoney, type Brings } from './eachBrings.ts'
import { playIsle } from './play.ts'
import { readIsle } from './reading.ts'
import { areaOf, type Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

let isles: readonly Isle[] = []
beforeAll(() => { isles = [playIsle(7, landingZoo(7), 'squares', 20, { keepers: 'back' }).isle, playIsle(1, landingZoo(1), 'squares', 8).isle] }, 240_000)
const sale = (b: Brings): AreaAct => (b.kind === 'resort' ? { do: 'pullDown', area: b.area, resort: b.id } : b.kind === 'loop' ? { do: 'ride', area: b.area, line: null } : { do: 'site', area: b.area, action: { type: 'sell', id: b.id } })

describe('what each thing brings', () => {
  it('is what the island has less of without it, for whatever can be sold', () => {
    let sold = 0
    for (const isle of isles) for (const b of eachBrings(isle)) {
      expect(b.leavesM).toBeCloseTo(b.bringsM - b.costsM, 9)
      if (b.fixed || b.kind === 'range' || b.kind === 'net') continue
      const out = tryAct({ ...isle, cashM: 1e6 }, sale(b))
      if (!out.ok) throw new Error(`${b.kind} ${b.id}: ${out.refusal.code}`)
      expect(out.netM, `${b.kind} ${b.id}`).toBeCloseTo(-b.leavesM, 9)
      if (losesMoney(b)) { sold++; expect(out.netM).toBeGreaterThan(0) }
    }
    expect(sold).toBeGreaterThan(2)
  })

  // Reckoned at its own door, a small animal eats more than its guests pay to look at it: 12 of 31 would have been called losers, and all but one of them are worth keeping.
  it('does not call an animal a loser whose guests pay for more than the look at it', () => {
    let small = 0
    for (const isle of isles) {
      const r = readIsle(isle), of = eachBrings(isle)
      for (const a of r.areas) for (const p of a.pens) {
        const b = of.find((x) => x.area === a.area.id && x.kind === 'pen' && x.id === p.pen)!, atItsRail = p.guests * p.feeM * p.walk * a.comfort * a.road
        if (atItsRail < b.costsM && b.leavesM > 0) { small++; expect(losesMoney(b)).toBe(false) }
      }
    }
    expect(small).toBeGreaterThan(5)
  })

  it('is told of every animal, hotel, ride and guard he has, the worst of a zone first, and each has ground to go to', () => {
    for (const isle of isles) {
      const all = eachBrings(isle)
      for (const a of isle.areas) {
        const here = all.filter((b) => b.area === a.id)
        for (const p of a.site.pens) expect(here.some((b) => b.kind === 'pen' && b.id === p.id), p.name).toBe(true)
        for (const h of a.resorts) expect(here.some((b) => b.kind === 'resort' && b.id === h.id)).toBe(true)
        expect(here.map((b) => b.leavesM)).toEqual(here.map((b) => b.leavesM).sort((p, q) => p - q))
        for (const b of here) expect(cellsOf(areaOf(isle, b.area)!, b.kind, b.id).length, `${b.kind} ${b.id} in ${b.area}`).toBeGreaterThan(0)
      }
    }
  })
})
