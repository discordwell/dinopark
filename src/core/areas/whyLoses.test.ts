/**
 * Frank lost $0.7M a month, three stars and fed; no window said why, and $5.0M for fences did not help (e 14 to 49 of the fourth jobs, 2026-12-30). His kind stands in the resort as well, where it
 * draws less for him. (Asked of Daisy and Penny on island 2, where it is the same: since what is in use stays when somebody else's way goes, island 7 plays otherwise.)
 */
import { beforeAll, expect, it } from 'vitest'
import { tryAct } from './acts.ts'
import { eachBrings, losesMoney } from './eachBrings.ts'
import { playIsle } from './play.ts'
import { LENT_M } from './site.ts'
import { areaOf, type Isle } from './state.ts'
import { comesTo } from './whyFew.ts'
import { helpsWith, hurtBy, lostBy, type Helps } from './whyLoses.ts'
import { landingZoo } from './zoo.ts'

let isles: readonly Isle[] = []
beforeAll(() => { isles = [playIsle(2, landingZoo(2), 'squares', 11, { keepers: 'tunnel' }).isle, playIsle(15, landingZoo(15), 'squares', 22, { keepers: 'tunnel' }).isle] }, 240_000)
const helps = (isle: Isle, b: Parameters<typeof helpsWith>[1]): Helps | null => { const steps = helpsWith(isle, b); for (;;) { const s = steps.next(); if (s.done) return s.value } }

it('says of Daisy that she takes guests from Penny, and what brings more than selling her', () => {
  const isle = isles[0]!, daisy = eachBrings(isle).filter(losesMoney).find((b) => b.kind === 'pen' && areaOf(isle, b.area)!.site.pens.find((p) => p.id === b.id)!.name === 'Daisy')!
  expect(daisy.leavesM).toBeLessThan(-0.5)
  const [why] = lostBy(isle, daisy), whom = why!.whom!
  expect(why!.why).toBe('kind')
  expect(areaOf(isle, whom.area)!.site.pens.find((p) => p.id === whom.id)!.name).toBe('Penny')
  // The fence that was bought for one like her helps by less than half of it.
  const fenced = tryAct({ ...isle, cashM: LENT_M }, { do: 'site', area: daisy.area, action: { type: 'fence', id: daisy.id, fence: 'electric' } })
  expect(fenced.ok && fenced.netM).toBeLessThan(-daisy.leavesM / 2)
  const h = helps(isle, daisy)!
  expect(h.netM).toBeGreaterThanOrEqual(-daisy.leavesM)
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

// The fifth jobs, 2026-12-30 (e 38): a hotel was sold for "+$0.4M a month", which was true, and an animal beside it lost 74% of its guests, of which nothing was said.
it('names the animal a hotel\'s sale takes most guests from, and by how much', () => {
  let named = 0
  for (const isle of isles) {
    for (const a of isle.areas) for (const h of a.resorts.filter((r) => !r.given)) {
      const hurt = hurtBy(isle, { area: a.id, kind: 'resort', id: h.id }), out = tryAct(isle, { do: 'pullDown', area: a.id, resort: h.id })
      if (!out.ok || !hurt) continue
      named++
      const share = out.before.areas.flatMap((x) => x.pens.map((p) => { const b = out.after.areas.find((y) => y.area.id === x.area.id)!, q = b.pens.find((o) => o.pen === p.pen)!; return { name: x.area.site.pens.find((o) => o.id === p.pen)!.name, less: 1 - comesTo(out.after, b, q) / comesTo(out.before, x, p) } })).filter((x) => x.less > 0).sort((x, y) => y.less - x.less)[0]!
      expect(share.name).toBe(hurt.name)
      expect(hurt.share).toBeCloseTo(share.less, 6)
    }
  }
  expect(named).toBeGreaterThan(0)
})
