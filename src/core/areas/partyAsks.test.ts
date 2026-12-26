/** day-4, 2026-12-26 (D138): a photographer wanted Stabby and Lil Kev seen from one rail. He crated Stabby up for it, and no ground was lit: the violet knew only those moved with their pen. $18M. */
import { expect, it } from 'vitest'
import { areaAct } from './acts.ts'
import { seenSo } from './parties.ts'
import { spotsFor } from './partyAsks.ts'
import { playIsle } from './play.ts'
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
      const crate = out.isle.crates.find((c) => c.who === a.who)!, spots = spotsFor(out.isle, p, { who: a.who!, crate }, areaOf(out.isle, 'landing')!)
      // Its own old ground is free as well, so there may be more than for one moved.
      expect(spots.length).toBeGreaterThanOrEqual(spotsFor(isle, p, { who: a.who! }, into).length)
      expect(spotsFor(out.isle, p, { who: a.who! }, areaOf(out.isle, 'landing')!)).toHaveLength(0)
      for (const s of spots.slice(0, 6)) {
        const set = areaAct(out.isle, { do: 'uncrate', area: 'landing', crate: crate.key, ...s })
        if (set.ok) { lit++; expect(seenSo(set.isle, p)).toBe(true) }
      }
    }
  }
  expect(lit).toBeGreaterThan(0)
}, 120_000)
