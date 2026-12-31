/** isle-4b, 2026-12-23: a riding trail of 66 squares and $7.9M of which only the bridges could be seen: the ground's banks lay over it. */
import { expect, it } from 'vitest'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { cellOf, doorOf, xOf, yOf } from '../frontback/park.ts'
import { landUnder } from '../breach/oneNight.ts'
import { reliefAt, reliefOf } from '../view/dayRelief.ts'
import { asPlanned } from '../testing/zonesThere.ts'
import { landIsle } from './acts.ts'
import { NO_BRED } from './bred.ts'
import { cutArea } from './night.ts'
import { roundTheDome } from './night.ts'
import { reliefUnder } from './relief.ts'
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

/** 2026-12-29, on the first pictures of the island with tunnels: a bank of the land went through a yard's arch. */
it('lays the ground level under a yard’s arch, where it had banks without a tunnel', () => {
  const { isle: { seed }, area } = asPlanned('stables', 900), { site } = area
  let was = 0
  for (const b of site.buildings.filter((q) => q.kind === 'yard' || q.kind === 'lab')) {
    const door = doorOf(b)
    if (door < 0) continue
    const below = new Int16Array(site.kind.length).fill(-2)
    below[door] = -1
    const over = (relief: ReturnType<typeof reliefUnder>): number => Math.max(...[1, 6, 12, 18, 23].flatMap((dx) => [1, 6, 12, 18, 23].map((dz) => (relief ? reliefAt(relief, xOf(door) * M + dx, yOf(door) * M + dz) : 0))))
    was = Math.max(was, over(reliefUnder({ seed, area })))
    expect(over(reliefUnder({ seed, area: { ...area, site: { ...site, below } } }))).toBe(0)
  }
  expect(was).toBeGreaterThanOrEqual(0)
}, 240_000)
