// The gondola on the running clock (R288): people come for it, wait, ride, pay and speak of it; it carries them to a pen too far to walk to; a log replays the same; and a park with a line can be cut to its night and left for the island.
import { describe, expect, it } from 'vitest'
import { LINE_CABINS } from '../data/gondola.ts'
import { act, type Action } from '../frontback/actions.ts'
import { readLines } from '../frontback/line.ts'
import { withoutRides } from '../frontback/rides.ts'
import { lineCells, stationNear } from '../frontback/lineAct.ts'
import { towersToward } from '../frontback/lineWay.ts'
import { nightOf } from '../frontback/night.ts'
import { KIND, cellOf, newFbPark, penEnds, type FbPark, type LinePost } from '../frontback/park.ts'
import { zooLeft } from '../areas/zoo.ts'
import { landIsle } from '../areas/acts.ts'
import type { Seed } from '../../contract/ids.ts'
import { DAY_TICKS } from './clock.ts'
import { drawsOf, linksOf, sightsOf, stepsTo, gateOf } from './sights.ts'
import { enter, replay, startRun, tickRun, type Entry } from './step.ts'
import { cashOf, type Run } from './state.ts'

const done = (p: FbPark, a: Action): FbPark => { const out = act(p, a); if (!out.ok) throw new Error(JSON.stringify(out.refusal)); return out.park }
/** Open ground, an animal by the gate and another far along the north, a third between them, and a line over it from the one to the other. */
function farPark(): FbPark {
  let p: FbPark = { ...newFbPark(1, Array.from({ length: 600 }, () => 'open' as const)), round: 1, cashM: 300, bought: 2 }
  p = done(p, { type: 'pen', species: 'stegosaurus', corner: cellOf(5, 12), turn: 'south', fence: 'wire' })
  p = done(p, { type: 'pen', species: 'gallimimus', corner: cellOf(11, 9), turn: 'south', fence: 'wire' })
  return done(p, { type: 'pen', species: 'triceratops', corner: cellOf(17, 1), turn: 'south', fence: 'wire' })
}
const POSTS: readonly LinePost[] = (() => {
  const p = farPark(), a = stationNear(p, { x: 11, y: 17 })!.post, b = stationNear(p, { x: 15, y: 4 }, -1, [a])!.post
  return [a, ...towersToward(p, a, b, false)!, b]
})()
const lay = (open = true): Action => ({ type: 'line', do: 'lay', id: null, posts: POSTS, ring: false, ...(open ? { set: { open: true } } : {}) })
const day = (park: FbPark, days = 1): Run => { const run = startRun({ seed: 3, endsAt: 3, park }); for (let i = 0; i < DAY_TICKS * days; i++) tickRun(run); return run }

describe('a gondola in the running zoo', () => {
  const park = done(farPark(), lay()), line = park.lines![0]!

  it('is come for, ridden and paid for, and never carries more than it has seats', () => {
    const run = startRun({ seed: 3, endsAt: 3, park })
    let most = 0, over = 0
    for (let i = 0; i < DAY_TICKS - 1; i++) {
      tickRun(run)
      const aboard = new Map<number, number>()
      for (const p of run.parties) if (p.doing === 'ride') aboard.set(p.ride!.cabin, (aboard.get(p.ride!.cabin) ?? 0) + p.size)
      most = Math.max(most, aboard.size)
      for (const n of aboard.values()) if (n > LINE_CABINS.seats.closed) over++
    }
    const tally = run.today.pens.get(line.id)!
    expect(tally.looked).toBeGreaterThan(20)
    expect(tally.earnedM).toBeGreaterThan(0.05)
    expect(most).toBeGreaterThan(1)
    expect(over).toBe(0)
    expect(run.today.thoughts.rode).toBeGreaterThan(0)
  })

  it('stands unridden until it opens', () => {
    const shut = done(farPark(), lay(false))
    expect(sightsOf(shut).some((s) => s.line)).toBe(false)
    expect(linksOf(shut)).toEqual([])
    expect(drawsOf(shut)).toBe(drawsOf(farPark()))
  })

  it('brings a pen that was too far to walk to within reach', () => {
    const plain = farPark(), front = penEnds(plain.pens[2]!).front
    const walk = stepsTo(plain, gateOf(plain))[front]!, ride = stepsTo(park, gateOf(park))[front]!
    expect(walk).toBeGreaterThan(24)
    expect(ride).toBeLessThan(walk - 4)
    const by = day(park).past[0]!
    expect([...(by.carried?.get(line.id)?.values() ?? [])].reduce((a, b) => a + b, 0)).toBeGreaterThan(10)
  })

  it('carries nobody at a fare the ride is not worth', () => {
    const dear = done(park, { type: 'line', do: 'set', id: line.id, set: { fareM: readLines(park).get(line.id)!.worthM * 2.2 } })
    expect(linksOf(dear)).toEqual([])
    expect(sightsOf(dear).some((s) => s.line)).toBe(false)
  })

  it('is the same again from its log, a tower moved and a line sold under its riders among it', () => {
    const log: Entry[] = [
      { tick: 300, kind: 'act', action: { type: 'line', do: 'lay', id: line.id, ring: false, posts: POSTS.map((p, i) => (i === 1 && p.what === 'mast' ? { ...p, high: true } : p)) } },
      { tick: 620, kind: 'act', action: { type: 'sell', id: line.id } },
    ]
    const play = (): Run => {
      const run = startRun({ seed: 3, endsAt: 3, park })
      for (const e of log) { while (run.tick < e.tick) tickRun(run); expect(enter(run, e)).toBe(true) }
      while (run.tick < DAY_TICKS + 200) tickRun(run)
      return run
    }
    const a = play(), b = replay({ seed: 3, endsAt: 3, entries: log, tick: DAY_TICKS + 200 }, { seed: 3, endsAt: 3, park })
    expect(cashOf(b)).toBe(cashOf(a))
    expect(b.parties).toEqual(a.parties)
    expect(a.past[0]!.guests).toBeGreaterThan(50)
  })

  // The owner, 2026-12-27: no night of its own, so no closing time.
  it('runs without a stop, the first of a month like any other time', () => {
    const run = startRun({ seed: 3, endsAt: 3, park })
    for (let i = 0; i < DAY_TICKS - 100; i++) tickRun(run)
    let rode = 0
    for (let i = 0; i < 200; i++) { tickRun(run); rode += run.parties.filter((p) => p.doing === 'ride').length }
    expect(rode).toBeGreaterThan(0)
  })
})

it('the night finds open ground where a gondola stood, with the gondola to put back on it, and is cut as any other', () => {
  const park = done(farPark(), lay()), at = lineCells(park.lines![0]!)
  const dark = withoutRides(park)
  expect(at.every((c) => park.kind[c] === KIND.building && dark.kind[c] === KIND.free)).toBe(true)
  // Nothing grows under its masts by day either: that part of the night's ground is each park's own.
  const { act, ...rest } = nightOf(park, 3 as Seed), { own, laid: _his, ...cut } = act.park, other = nightOf(dark, 3 as Seed), { laid: _bare, ...without } = other.act.park
  expect({ ...rest, act: { ...act, park: cut } }).toEqual({ ...other, act: { ...other.act, park: without } })
  expect(own!.lines!.map((l) => [l.id, l.posts.length])).toEqual(park.lines!.map((l) => [l.id, l.posts.length]))
})

it('its cabins, colours, name and tune go to the island in a crate, and nothing of the ground', () => {
  let park = done(farPark(), lay())
  park = done(park, { type: 'line', do: 'set', id: park.lines![0]!.id, set: { name: 'Over Bramble', ink: { cabins: 'blue' }, tune: 'calypso' } })
  const isle = landIsle(3, zooLeft(park, 40))
  expect(isle.gondola).toMatchObject({ name: 'Over Bramble', named: true, tune: 'calypso', ink: { cabins: 'blue' } })
  expect(Object.keys(isle.gondola!)).not.toContain('posts')
  expect(landIsle(3, zooLeft(farPark(), 40)).gondola).toBeUndefined()
})
