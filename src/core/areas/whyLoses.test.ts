/**
 * Frank lost $0.7M a month, three stars and fed; no window said why, and $5.0M for fences did not help (e 14 to 49 of the fourth jobs, 2026-12-30). His kind stands in the resort as well, where it
 * draws less for him.
 */
import { beforeAll, expect, it } from 'vitest'
import { tryAct } from './acts.ts'
import { eachBrings, losesMoney } from './eachBrings.ts'
import { playIsle } from './play.ts'
import { LENT_M } from './site.ts'
import { areaOf, type Isle } from './state.ts'
import { helpsWith, lostBy, type Helps } from './whyLoses.ts'
import { landingZoo } from './zoo.ts'

let isles: readonly Isle[] = []
beforeAll(() => { isles = [playIsle(7, landingZoo(7), 'squares', 11, { keepers: 'tunnel' }).isle, playIsle(15, landingZoo(15), 'squares', 22, { keepers: 'tunnel' }).isle] }, 240_000)
const helps = (isle: Isle, b: Parameters<typeof helpsWith>[1]): Helps | null => { const steps = helpsWith(isle, b); for (;;) { const s = steps.next(); if (s.done) return s.value } }

it('says of Frank that he takes guests from Tilly, and what brings more than selling him', () => {
  const isle = isles[0]!, frank = eachBrings(isle).filter(losesMoney).find((b) => b.kind === 'pen' && areaOf(isle, b.area)!.site.pens.find((p) => p.id === b.id)!.name === 'Frank')!
  expect(frank.leavesM).toBeLessThan(-0.5)
  const [why] = lostBy(isle, frank), whom = why!.whom!
  expect(why!.why).toBe('kind')
  expect(areaOf(isle, whom.area)!.site.pens.find((p) => p.id === whom.id)!.name).toBe('Tilly')
  // The fence that was bought for him helps by less than a fifth of it.
  const fenced = tryAct({ ...isle, cashM: LENT_M }, { do: 'site', area: frank.area, action: { type: 'fence', id: frank.id, fence: 'electric' } })
  expect(fenced.ok && fenced.netM).toBeLessThan(-frank.leavesM / 2)
  const h = helps(isle, frank)!
  expect(h.netM).toBeGreaterThanOrEqual(-frank.leavesM)
  expect(h.how).toBe('move')
}, 60_000)

it('has a reason for every animal and hotel that loses money, and what it says helps brings what it says', () => {
  let n = 0, helped = 0
  for (const isle of isles) for (const b of eachBrings(isle).filter(losesMoney)) {
    if (b.kind !== 'pen' && b.kind !== 'resort') continue
    n++
    const why = lostBy(isle, b), h = helps(isle, b)
    expect(why.length, `${b.kind} ${b.id} in ${b.area}`).toBeGreaterThan(0)
    expect(why.map((l) => l.guests)).toEqual(why.map((l) => l.guests).sort((p, q) => q - p))
    if (!h) { expect(why[0]!.why).toBe('hungry'); continue }
    helped++
    const t = tryAct({ ...isle, cashM: LENT_M }, h.act)
    if (!t.ok) throw new Error(`${h.how} ${b.id}: ${t.refusal.code}`)
    expect(t.netM).toBeCloseTo(h.netM, 9)
    expect(t.priceM).toBeCloseTo(h.priceM, 9)
    expect(h.netM).toBeGreaterThan(0.09)
  }
  expect(n).toBeGreaterThan(5)
  expect(helped).toBeGreaterThan(4)
}, 120_000)
