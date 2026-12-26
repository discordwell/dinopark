/** day-4, 2026-12-26 (D138): a photographer wanted Stabby and Lil Kev seen from one rail. He crated Stabby up for it, and no ground was lit: the violet knew only those moved with their pen. $18M. */
import { expect, it } from 'vitest'
import { areaAct } from './acts.ts'
import { missingOf, seenSo } from './parties.ts'
import { spotsFor } from './partyAsks.ts'
import { leaseShareOf } from './day.ts'
import { playIsle } from './play.ts'
import { moves, startIsle } from './run.ts'
import { areaOf, type Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

it('lights the same ground for one in its crate as for one moved, and set down there it is as they want it', () => {
  let lit = 0
  for (const seed of [3, 5]) {
    const isle: Isle = { ...playIsle(seed, landingZoo(seed), 'sensible', 3.5).isle, cashM: 900 }, into = areaOf(isle, 'landing')!, pens = into.site.pens.filter((p) => p.who !== undefined)
    for (const [i, a] of pens.entries()) for (const b of pens.slice(i + 1)) {
      const p = { who: [a.who!, b.who!], how: 'rail' as const }
      if (seenSo(isle, p)) continue
      const out = areaAct(isle, { do: 'crate', area: 'landing', pen: a.id })
      if (!out.ok) continue
      // What is missing is said (D151): how far apart they are, then that one is in no pen.
      const far = missingOf(isle, p)
      expect(far?.what).toBe('far')
      if (far?.what === 'far') expect(far.squares).toBeGreaterThan(far.most)
      expect(missingOf(out.isle, p)).toEqual({ what: 'crate', who: a.who })
      const crate = out.isle.crates.find((c) => c.who === a.who)!, spots = spotsFor(out.isle, p, { who: a.who!, crate }, areaOf(out.isle, 'landing')!)
      // Its own old ground is free as well, so there may be more than for one moved.
      expect(spots.length).toBeGreaterThanOrEqual(spotsFor(isle, p, { who: a.who! }, into).length)
      expect(spotsFor(out.isle, p, { who: a.who! }, areaOf(out.isle, 'landing')!)).toHaveLength(0)
      for (const s of spots.slice(0, 6)) {
        const set = areaAct(out.isle, { do: 'uncrate', area: 'landing', crate: crate.key, ...s })
        if (set.ok) { lit++; expect(seenSo(set.isle, p)).toBe(true); expect(missingOf(set.isle, p)).toBeNull() }
      }
    }
  }
  expect(lit).toBeGreaterThan(0)
}, 120_000)

/** day-4, 2026-12-26 (D145, D150): $17M went on an afternoon, "do not know where". It was the lease's share, which no row of the day had. */
it('shows as the lease\'s share of a day what it has taken of it', () => {
  const r = startIsle({ ...playIsle(3, landingZoo(3), 'sensible', 3).isle, cashM: 100, town: false } as Isle)
  let took = 0
  for (const m of [9, 14, 30, 40, 25]) { const had = r.isle.cashM; moves(r, m); took += had + m - r.isle.cashM; expect(leaseShareOf(r.isle, r.inM)).toBeGreaterThanOrEqual(took - m * 0.55) }
  // It is taken by the piece of money as it comes, so that one that crosses the line is taken by the share before it.
  expect(Math.abs(leaseShareOf(r.isle, r.inM) - took)).toBeLessThan(25 * 0.55)
}, 60_000)
