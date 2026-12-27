/** The island begins with who came (R421; day-7, 2026-12-27, D344): their names alone till one of them has a place, and the money and the rooms once they stand in his way. */
import { expect, it } from 'vitest'
import { areaAct, landIsle, tryAct, type AreaAct } from '../../core/areas/acts.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { DAY_TICKS } from '../../core/running/clock.ts'
import { startIsle, tickIsle } from '../../core/areas/run.ts'
import type { Isle } from '../../core/areas/state.ts'
import { billsM } from '../../core/areas/day.ts'
import { inTheWay, onlyThey, tellsMoney, tellsRooms } from './arrival.ts'
import { cameStrip } from './isleView.ts'

const landed: Isle = landIsle(3, { cashM: 90, crates: [{ species: 'triceratops', name: 'Bramble' }, { species: 'gallimimus', name: 'Robin' }] })
const set = (isle: Isle, key: number): Isle => {
  const a = Array.from({ length: 600 }, (_, corner): AreaAct => ({ do: 'uncrate', area: 'landing', crate: key, corner, turn: 'south' })).find((x) => tryAct(isle, x).ok)!, out = areaAct(isle, a)
  if (!out.ok) throw new Error('no place')
  return out.isle
}
it('is only they till the first has its place', () => {
  expect(onlyThey(landed)).toBe(true)
  expect(cameStrip(landed)).toMatchObject({ says: '2 of yours came over with you.', byDay: null })
  expect(onlyThey(set(landed, landed.crates[0]!.key))).toBe(false)
  expect(onlyThey({ ...landed, day: 1 })).toBe(false)
  // A plant-eater let loose on a range has a place as well.
  const range = { id: 90, prey: { kind: 'gallimimus' as const, n: 2 }, pack: null, keep: null, hunted: false, founders: [{}] }
  expect(onlyThey({ ...landed, areas: landed.areas.map((a) => ({ ...a, ranges: [range] })) })).toBe(false)
})
it('speaks of rooms when somebody finds none, of money when it runs short, and of both from the second month on', () => {
  const read = readIsle(landed), free = { guests: false, money: false }, costs = billsM(landed)
  expect(costs).toBeGreaterThan(0)
  expect(inTheWay(landed, read)).toEqual(free)
  expect([tellsMoney(landed, free, false), tellsRooms(landed, free)]).toEqual([false, false])
  expect(inTheWay({ ...landed, cashM: costs - 0.1 }, read).money).toBe(true)
  expect(inTheWay({ ...landed, loanM: 20 }, read).money).toBe(true)
  expect(inTheWay(landed, { heldBy: 'beds' }).guests).toBe(true)
  expect(tellsMoney(landed, free, true)).toBe(true)
  const r = startIsle(set(landed, landed.crates[0]!.key))
  for (let i = 0; i <= DAY_TICKS; i++) tickIsle(r)
  expect([r.isle.day, tellsMoney(r.isle, free, false), tellsRooms(r.isle, free)]).toEqual([1, true, true])
})
