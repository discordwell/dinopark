/** isle-4b, 2026-12-23: a riding trail of 66 squares and $7.9M of which only the bridges could be seen: the ground's banks lay over it. */
import { expect, it } from 'vitest'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { KIND, cellOf, xOf, yOf } from '../frontback/park.ts'
import { underGlass } from '../frontback/staffWay.ts'
import { landUnder } from '../breach/oneNight.ts'
import { reliefAt, reliefOf } from '../view/dayRelief.ts'
import { asPlanned } from '../testing/zonesThere.ts'
import { landIsle } from './acts.ts'
import { NO_BRED } from './bred.ts'
import { cutArea } from './night.ts'
import { reliefUnder, roundTheDome } from './relief.ts'
import { rideGates, rideOn } from './ride.ts'
import { areaOf } from './state.ts'
import { landingZoo } from './zoo.ts'

/** far-8, 2026-12-26 (D291, the third to name it): "the purple band round the dome has square holes": banks lay over the light on the ground there. */
it('lays the ground level round the command center, where its band of light lies', () => {
  let was = 0
  for (const seed of [1, 2, 5]) {
    const area = areaOf(landIsle(seed, landingZoo(seed)), 'landing')!, cells = roundTheDome(area), isle = { seed, areas: [area], bred: NO_BRED }, cut = cutArea(isle, 'landing')!, land = landUnder(cut.act)!
    const over = (r: NonNullable<ReturnType<typeof reliefUnder>>): number => Math.max(...cells.flatMap((c) => [2, 8, 12, 16, 22].flatMap((dx) => [2, 8, 12, 16, 22].map((dz) => reliefAt(r, xOf(c) * M + dx, yOf(c) * M + dz)))))
    expect(cells.length).toBeGreaterThan(8)
    was = Math.max(was, over(reliefOf(land, area.site)))
    expect(over(reliefUnder({ seed, area })!), `island ${seed}`).toBe(0)
  }
  expect(was).toBeGreaterThan(0.5)
}, 240_000)

it('lays the ground level under the whole of the riders’ way, where it had banks without one', () => {
  // A stables of squares whose gates are where the plan has them, on its own ground.
  const { isle: { seed }, area } = asPlanned('stables', 900), g = rideGates(area)!
  const line = [cellOf(3, 16), cellOf(20, 17), cellOf(26, 12), cellOf(15, 11), g.home].reduce<number[]>((l, to) => [...l, ...rideOn(area, l, to)!], [g.out])
  const over = (relief: ReturnType<typeof reliefUnder>): number => Math.max(...line.map((c) => (relief ? reliefAt(relief, (xOf(c) + 0.5) * M, (yOf(c) + 0.5) * M) : 0)))
  expect(over(reliefUnder({ seed, area }))).toBeGreaterThan(0.5)
  expect(over(reliefUnder({ seed, area: { ...area, ride: line } }))).toBe(0)
}, 240_000)

/** 2026-12-29, on the first pictures of the island with them: the banks went through the glass roofs of the keepers' tunnels, and each piece hung at a height of its own. */
it('lays the ground level under the roofs of the tunnels, where it had banks without one', () => {
  const { isle: { seed }, area } = asPlanned('stables', 900), { site } = area
  const dug = [cellOf(3, 16), cellOf(20, 16)], row = Array.from({ length: xOf(dug[1]!) - xOf(dug[0]!) + 1 }, (_, i) => dug[0]! + i).filter((c) => site.kind[c] === KIND.free && site.terrain[c] === 'open')
  const below = new Int16Array(site.kind.length).fill(-2)
  row.forEach((c, i) => { below[c] = i ? row[i - 1]! : -1 })
  const cells = underGlass({ ...site, below }), over = (relief: ReturnType<typeof reliefUnder>): number => Math.max(...cells.flatMap((c) => [1, 6, 12, 18, 23].flatMap((dx) => [1, 6, 12, 18, 23].map((dz) => (relief ? reliefAt(relief, xOf(c) * M + dx, yOf(c) * M + dz) : 0)))))
  expect(cells).toEqual(expect.arrayContaining(row))
  expect(over(reliefUnder({ seed, area }))).toBeGreaterThan(0.5)
  expect(over(reliefUnder({ seed, area: { ...area, site: { ...site, below } } }))).toBe(0)
}, 240_000)
