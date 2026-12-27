/** day-5, 2026-12-26: EVACUATE took $680K; "nobody told me whether it was needed; guests went on being charged after he was asleep" (D180). */
import { expect, it } from 'vitest'
import { BILL } from '../data/control.ts'
import { playRunning } from '../running/play.ts'
import { BACK_HOME } from '../view/runWords.ts'
import type { FbPark } from '../frontback/park.ts'
import { commander } from './commanders.ts'
import { playEscape } from './escape.ts'
import { evacuationOf } from './evacuated.ts'
import { resultOf } from './result.ts'
import { loose, type Case, type Escape } from './state.ts'

/** The escapes of a scripted zoo, each played by a good hand that sends everybody out at once, or never. */
const met: { readonly park: FbPark; readonly case: Case }[] = []
for (const seed of [101, 103, 104, 107]) {
  let outs = 0
  playRunning(seed, 'careful', { leaves: true, onTick(run) { if (run.met.length > outs) { outs = run.met.length; met.push({ park: run.park, case: run.escape!.case }) } } })
}
const good = (sends: boolean) => (e: Escape) => [...(!sends || e.evacuated || e.tick < 20 ? [] : [{ kind: 'evacuate' as const }]), ...commander('good')(e).filter((o) => o.kind !== 'evacuate')]

it('pays nobody who is sent home once nothing is loose', () => {
  let after = 0
  for (const m of met) {
    let paid = -1
    const e = playEscape(m.park, m.case, (x) => {
      if (!x.beasts.some(loose)) { if (paid < 0) paid = x.paidOut; expect(x.paidOut).toBe(paid) } else paid = -1
      return good(true)(x)
    })
    after += e.sentHome - e.paidOut
    expect(evacuationOf(e)!.billM).toBeCloseTo(e.paidOut * BILL.sentHome)
  }
  expect(after).toBeGreaterThan(20)
}, 120_000)

it('says whether it was needed: how many would have been hurt without it', () => {
  let needed = 0, not = 0
  for (const m of met) {
    const e = playEscape(m.park, m.case, good(true)), v = evacuationOf(e)!, says = BACK_HOME(resultOf(e), () => 'Ada', v)
    const without = playEscape(m.park, m.case, e.orders.filter((o) => o.order.kind !== 'evacuate'))
    expect(v.spared).toBe(Math.max(0, without.guestsHurt - e.guestsHurt))
    if (v.spared) { needed++; expect(says).toContain(`it kept ${v.spared} guest`) } else { not++; expect(says).toContain('to be out of its way') }
    // Of nobody sent out nothing is said.
    const stays = playEscape(m.park, m.case, good(false))
    expect(evacuationOf(stays)).toBeNull()
    expect(BACK_HOME(resultOf(stays), () => 'Ada')).not.toContain('sent out')
  }
  expect(needed).toBeGreaterThan(0)
  expect(not).toBeGreaterThan(0)
}, 120_000)

// day-7, 2026-12-27 (D340): "Nobody could have known which way it would run", word for word the same the second time, and after a tip that had said who would try it.
it('says no sentence of it twice in a game, and of one that had been named never that nobody knew', () => {
  const m = met.find((x) => evacuationOf(playEscape(x.park, x.case, good(true))) !== null)!, r = resultOf(playEscape(m.park, m.case, good(true))), name = r.animals[0]!.name
  const ends = [{ spared: 0, fewer: 0, hurt: 0 }, { spared: 0, fewer: 2, hurt: 1 }, { spared: 0, fewer: 0, hurt: 3 }, { spared: 0, fewer: 0, hurt: 1 }]
  for (const { hurt, ...end } of ends) for (const named of [null, name]) {
    const said = Array.from({ length: 14 }, (_, nth) => BACK_HOME({ ...r, hurt }, () => 'Ada', { billM: 0.4, ...end }, [], { nth, named }).split('to be out of its way.')[1]!.trim()).filter(Boolean)
    expect(said.length).toBeGreaterThanOrEqual(5)
    expect(new Set(said).size).toBe(said.length)
    if (named && end.fewer) for (const s of said) expect(s).toContain(name)
    for (const s of said) expect(s).not.toMatch(/could have known/)
  }
})
