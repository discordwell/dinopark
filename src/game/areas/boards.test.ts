/** On his feet he gets on what stands at one of his stations and off at any (R444). */
import { Object3D } from 'three'
import { describe, expect, it } from 'vitest'
import type { FbPark } from '../../core/frontback/park.ts'
import { worldMaker, type Stand } from '../../core/geom/drawnWorld.ts'
import type { Run } from '../../core/running/state.ts'
import type { CarNow } from '../running/rideHand.ts'
import type { Stairs } from '../running/stairs.ts'
import type { IslandView } from './areasScene.ts'
import { createBoards, stationBy } from './boards.ts'
import { createFellows, seatsBeside } from './fellows.ts'
import { createFrontSeat, type SeatFrame } from './frontSeat.ts'
import { fakePage } from '../../testing/fakePage.ts'

const HIGH = 4.25, RIDE = 7
const deck = (x: number): Stairs => ({ foot: { x, z: 124 }, top: { x, z: 112 }, on: { x, z: 109 }, high: HIGH, of: { ride: RIDE, x, z: 100 } })
/** Three stations in a row along x, and one cabin that calls at each: 11 seconds there, 20 to the next. */
const STAIRS = [deck(100), deck(200), deck(300)], CALLS = 11, GOES = 20
const world = (() => { const m = worldMaker({ x0: 0, z0: 0, x1: 720, z1: 480 }); for (const { of } of STAIRS) { const [a, b, c, d] = [of!.x - 20, of!.x + 20, 88, 112]; m.add(a, HIGH, c, a, HIGH, d, b, HIGH, d, 0); m.add(a, HIGH, c, b, HIGH, d, b, HIGH, c, 0) } return m.done() })()

function ride() {
  const ups: IslandView[] = [], told: unknown[] = [], car = new Object3D()
  let clock = 0, last: SeatFrame | null = null
  const now = (): CarNow => {
    const at = clock % (CALLS + GOES), n = Math.floor(clock / (CALLS + GOES)), goes = Math.max(0, at - CALLS) / GOES
    car.position.set(100 + (n + goes) * 100, HIGH + 4, 100)
    car.rotation.y = Math.PI / 2
    return { car, kind: 'closed', stands: false, v: goes ? 5 : 0, slope: 0, chain: false, glass: false, falls: 0, riders: 2, stop: goes ? null : { x: 100 + n * 100, z: 100, ticks: (CALLS - at) * 1.25 } }
  }
  const rides = () => ({ car: (id: number, k: number) => (id === RIDE && k === 1 ? now() : null), next: () => null, mine: (m: unknown) => void told.push(m), waits() {} })
  const boards = createBoards({ rides, cars: () => 3, stairs: () => STAIRS, ground: () => 0, room: () => true })
  const seat = createFrontSeat({
    ...fakePage(), headless: true, view: () => ({ x: 100, z: 100, half: 90 }), origin: () => ({ x: 0, z: 0 }), cue() {}, first: () => false, down() {}, hangs: () => false, up: (v) => ups.push(v), rides,
    underfoot: { world: () => world, ground: () => HIGH, rounds: () => [], may: () => true }, boards: boards.at,
  })
  seat.stand(100, 109)
  /** The farthest his eyes went from one picture to the next. */
  let most = 0
  const on = (seconds: number): void => { for (let i = 0; i < Math.round(seconds * 60); i++) { clock += 1 / 60; const was = last?.lens?.position.clone(); last = seat.frame(1 / 60); if (was && last?.lens && seat.where()) most = Math.max(most, was.distanceTo(last.lens.position)) } }
  const key = (code: string): void => seat.key({ code, repeat: false, preventDefault() {} } as KeyboardEvent)
  on(1.6)
  return { seat, boards, on, key, ups, told, jump: () => { const m = most; most = 0; return m }, eye: () => last!.lens!.position, carried: () => last?.carried === true }
}

describe('what stands at a station', () => {
  it('takes him along from its deck, and puts him down on whichever deck it calls at', () => {
    const { seat, boards, on, key, told, jump, eye, carried } = ride()
    expect([seat.where()!.feet, carried()]).toEqual([HIGH, false])
    jump(); key('KeyE'); on(1.6)
    expect([carried(), boards.his()]).toEqual([true, { ride: RIDE, k: 1 }])
    expect(told).toEqual([{ ride: RIDE, k: 1 }])
    // He is in the cabin, two metres under its cable, and goes with it.
    expect(eye().distanceTo({ x: 100, y: HIGH + 1.98, z: 100 } as never)).toBeLessThan(2)
    on(20)
    expect(eye().x).toBeGreaterThan(150)
    // On its way nothing comes of the key.
    key('KeyE'); on(0.2)
    expect(carried()).toBe(true)
    // At the second station, where it only calls.
    on(11)
    expect(eye().x).toBeGreaterThan(198)
    key('KeyE'); on(1.6)
    expect([carried(), boards.his(), told.at(-1)]).toEqual([false, null, null])
    const at = seat.where()!
    expect([at.feet, stationBy(STAIRS, () => 0, at)?.of.x]).toEqual([HIGH, 200])
    // On and off without a jump: at the most a tenth of a second's run in one picture.
    expect(jump()).toBeLessThan(0.6)
  })
  it('lets him up from where it is, on Escape', () => {
    const { seat, on, key, ups, told, jump } = ride()
    key('KeyE'); on(22); jump(); key('Escape'); on(1.3)
    expect(seat.on()).toBe(false)
    expect(ups).toHaveLength(1)
    expect(ups[0]!.x).toBeGreaterThan(150)
    expect(told.at(-1)).toBe(null)
  })
  it('is nothing to one who stands under it, or where nothing stands', () => {
    const { boards, on } = ride(), stand = (x: number, feet: number): Stand => ({ x, z: 109, feet, falls: 0 })
    expect(boards.at(stand(100, 0))).toBe(null)
    expect(boards.at(stand(200, HIGH))).toBe(null)
    expect(boards.at(stand(100, HIGH))).not.toBe(null)
    // It shuts a little before it goes.
    on(9)
    expect(boards.at(stand(100, HIGH))).toBe(null)
  })
})

describe('who rides with him', () => {
  const park = { lines: [{ id: RIDE, cabin: 'closed', posts: [] }] } as unknown as FbPark, seat = (_r: number, _k: number, i: number) => ({ x: i, y: 5, z: 0, facing: 0 })
  const run = (sizes: readonly number[]): Pick<Run, 'park' | 'parties'> => ({ park, parties: sizes.map((size, id) => ({ id, size, doing: 'wait', ride: { line: RIDE, cabin: 0 } })) as unknown as Run['parties'] })
  it('are as many as his ride has, keep their seats while he rides, and are gone a while after he got off', () => {
    const f = createFellows(), his = { ride: RIDE, k: 1 }
    expect(f.frame(run([]), his, 0.1, seat, false)).toHaveLength(0)
    f.over()
    const first = f.frame(run([2, 1]), his, 0.1, seat, false)
    expect(first.length).toBe(Math.round(seatsBeside(park, RIDE) * 0.85))
    // The park's own go home meanwhile: nobody gets up in mid-air.
    expect(f.frame(run([]), his, 30, seat, false).map((w) => w.variant)).toEqual(first.map((w) => w.variant))
    expect([f.has(RIDE, 1), f.has(RIDE, 0)]).toEqual([true, false])
    expect(f.frame(run([]), null, 10, seat, false)).toHaveLength(first.length)
    expect(f.frame(run([]), null, 20, seat, false)).toHaveLength(0)
    expect(f.has(RIDE, 1)).toBe(false)
  })
})
