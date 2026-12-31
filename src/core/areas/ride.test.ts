/** 2026-12-29: whoever pulled from the red arch slid the map, and laid the trail corner by corner in the end. */
import { expect, it } from 'vitest'
import { KIND, N, W, xOf, yOf } from '../frontback/park.ts'
import { asPlanned } from '../testing/zonesThere.ts'
import { RIDE } from '../data/areas.ts'
import { holdsEnd, isLoop, readRide, rideAim, rideGates, rideHomeM, rideM, rideOn, ridePulled } from './ride.ts'

const { area } = asPlanned('stables', 900, true), g = rideGates(area)!
/** A place of his ground from which a trail long enough comes home, and the squares the pointer goes over: there, and on to the arch. */
const out = Array.from({ length: N }, (_, c) => c).filter((c) => area.site.kind[c] === KIND.free).flatMap((c) => { const one = rideOn(area, [g.out], c), two = one && rideOn(area, [g.out, ...one], g.home); return one && two && one.length > 8 && one.length + two.length < 40 ? [{ one, two }] : [] })[0]!
const pulled = (line: readonly number[], over: readonly number[]): readonly number[] => over.reduce((l, c) => ridePulled(area, l, c), line)

it('a pull along the ground draws the trail under the pointer, from the red arch to the blue one', () => {
  const there = pulled([g.out], out.one)
  expect(there).toEqual([g.out, ...out.one])
  const line = pulled(there, out.two)
  expect(line.at(-1)).toBe(g.home)
  expect(line.length).toBeGreaterThanOrEqual(RIDE.least)
  expect(isLoop(area, line)).toBe(true)
  // At the arch home it goes no farther, and only back.
  expect(ridePulled(area, line, out.one[2]! + W)).toBe(line)
  expect(ridePulled(area, line, out.one[2]!)).toEqual([g.out, ...out.one.slice(0, 3)])
})

it('a quick one that jumps over squares is laid as a click there lays it, and one that comes back takes up what it has drawn', () => {
  const to = out.one.at(-1)!
  expect(ridePulled(area, [g.out], to)).toEqual([g.out, ...out.one])
  const back = pulled([g.out, ...out.one], [...out.one].reverse())
  expect(back).toEqual([g.out, out.one[0]])
  expect(ridePulled(area, back, g.out)).toEqual([g.out])
})

// "4 path crossings", and nothing on the ground that marked where they were (a newcomer, 2026-12-31).
it('names the squares where a path crosses it, as many as it counts', () => {
  const line = [g.out, ...out.one, ...out.two], c = out.one[3]!, kind = area.site.kind.slice()
  kind[c] = KIND.path
  const was = readRide(area, line), now = readRide({ ...area, site: { ...area.site, kind } }, line)
  expect(now.crossed).toEqual(line.filter((x) => x === c || was.crossed.includes(x)))
  expect(now.crossings).toBe(now.crossed.length)
})

it('stays as it is over what stands, and off the ground', () => {
  const line = [g.out, ...out.one], house = area.site.kind.findIndex((k, c) => k === KIND.building && Math.hypot(xOf(c) - xOf(g.home), yOf(c) - yOf(g.home)) > 4 && Math.hypot(xOf(c) - xOf(g.out), yOf(c) - yOf(g.out)) > 4)
  expect(ridePulled(area, line, house)).toBe(line)
  expect(ridePulled(area, line, -1)).toBe(line)
})

it('is taken hold of by its end and by the arch it begins at, and a press anywhere else is the map’s', () => {
  const line = [g.out, ...out.one], end = line.at(-1)!, yard = g.out - W
  expect([holdsEnd(area, line, end), holdsEnd(area, line, end + 1)]).toEqual([true, true])
  expect(holdsEnd(area, line, line[2]!)).toBe(false)
  expect(holdsEnd(area, line, -1)).toBe(false)
  // Before anything is drawn the arch and the yard behind it are its end.
  expect([holdsEnd(area, [g.out], g.out), holdsEnd(area, [g.out], yard)]).toEqual([true, true])
  expect(holdsEnd(area, [g.out], end)).toBe(false)
  expect(holdsEnd(area, line, yard)).toBe(false)
})

// The fifth jobs, 2026-12-30 (d 15): the trail closed by itself a square before the arch and took $1.7M, and no sum had stood there.
it('comes home at the arch and nowhere before it, and says from its first square what it will cost', () => {
  let near = 0
  for (let c = 0; c < N; c++) {
    if (c === g.home || Math.max(Math.abs(xOf(c) - xOf(g.home)), Math.abs(yOf(c) - yOf(g.home))) > 2) continue
    const line = rideOn(area, [g.out], c)
    if (!line) continue
    near++
    expect(rideAim(area, [g.out, ...line], c)).toBe(c)
  }
  expect(near).toBeGreaterThan(0)
  // No trail is shorter than the least there may be; brought home from there it costs what was said.
  expect(rideHomeM(area, [g.out])).toBeCloseTo(RIDE.least * RIDE.cellM, 6)
  expect(rideHomeM(area, [g.out, ...out.one])).toBeCloseTo(rideM(area, [g.out, ...out.one, ...out.two]), 6)
})
