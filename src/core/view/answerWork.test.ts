/**
 * The assistant's next word is worked out on one frame, after every change (D217: in a full zoo with an empty purse it stood the picture still for most of a second, at
 * every fence that was set down). How much work it is, is counted by how often the ground is read: a clock would say how busy the machine is.
 */
import { beforeAll, expect, it } from 'vitest'
import type { FbPark } from '../frontback/park.ts'
import { moreDraw } from '../running/advice.ts'
import { playRunning } from '../running/play.ts'
import { furnished } from '../testing/ownZoo.ts'
import { screenAdvice } from './fbView.ts'

/** A park nobody has been asked about; `reads` says how often a square's ground was read since it was asked last. */
function watched(park: FbPark): { readonly park: FbPark; readonly reads: () => number } {
  let n = 0
  const terrain = new Proxy(park.terrain, { get(of, key, on) { n++; return Reflect.get(of, key, on) } })
  return { park: { ...park, terrain, kind: park.kind.slice() }, reads: () => { const was = n; n = 0; return was } }
}
function readsOf(of: FbPark, cashM: number, ask: (park: FbPark) => unknown): number {
  const { park, reads } = watched(of)
  ask({ ...park, cashM })
  return reads()
}

let zoo: FbPark, own: FbPark
beforeAll(() => {
  zoo = playRunning(63, 'follower', { days: 17, answers: 'closed' }).run.park
  own = furnished(zoo)
}, 120_000)

it('says that he has to save without laying every pen there might be', () => {
  // 7,004,723 before: 480 pens laid whole, and each refused for its price.
  expect(readsOf(zoo, 0, screenAdvice)).toBeLessThan(60_000)
  // In a garden worth more than a pen the purse alone does not say so: 7,228,591 before.
  expect(readsOf(own, 0, screenAdvice)).toBeLessThan(800_000)
})

it('finds the next animal, and what would draw most, in a small part of the work it was', () => {
  // 2,272,827 and 3,629,125 before.
  expect(readsOf(zoo, 12, screenAdvice)).toBeLessThan(150_000)
  expect(readsOf(zoo, 40, moreDraw)).toBeLessThan(400_000)
  // 2,566,011 and 3,738,352 before.
  expect(readsOf(own, 12, screenAdvice)).toBeLessThan(500_000)
  expect(readsOf(own, 40, moreDraw)).toBeLessThan(400_000)
})

it('has most of it at hand when only the purse is another', () => {
  const { park, reads } = watched(zoo)
  moreDraw({ ...park, cashM: 40 })
  const first = reads()
  moreDraw({ ...park, cashM: 41 })
  // 14,000 to 24,000 in eight zoos, whatever the first time took there, which is 50,000 to 190,000.
  const again = reads()
  expect(again).toBeLessThan(40_000)
  expect(again).toBeLessThan(first / 2)
})
