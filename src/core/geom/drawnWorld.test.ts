/** R444: he walks in his park by day among the very things that are drawn. */
import { describe, expect, it } from 'vitest'
import { MAN, SORT, floorAt, goes, roomAt, standNear, wetAt, worldMaker, type DrawnWorld, type Sort, type Stand, type WorldMaker } from './drawnWorld.ts'

const BOX = { x0: 0, z0: 0, x1: 40, z1: 40 }
type P = readonly [number, number, number]
const quad = (m: WorldMaker, a: P, b: P, c: P, d: P, sort: Sort = SORT.thing, deep: readonly [number, number, number, number] = [0, 0, 0, 0]): void => {
  m.add(...a, ...b, ...c, sort, deep[0], deep[1], deep[2])
  m.add(...a, ...c, ...d, sort, deep[0], deep[2], deep[3])
}
/** A box as the art cuts them: six faces. */
const box = (m: WorldMaker, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, sort: Sort = SORT.thing): void => {
  quad(m, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], sort)
  quad(m, [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], sort)
  quad(m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], sort)
  quad(m, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], sort)
  quad(m, [x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], sort)
}
const made = (lay: (m: WorldMaker) => void): DrawnWorld => { const m = worldMaker(BOX); lay(m); return m.done() }
const at = (x: number, z: number, feet = 0): Stand => ({ x, z, feet, falls: 0 })
/** He walks that way for so many seconds at three metres a second, sixty pictures of each. */
const walks = (w: DrawnWorld, from: Stand, dx: number, dz: number, seconds: number, each?: (s: Stand) => void): Stand => {
  const l = Math.sqrt(dx * dx + dz * dz)
  let s = from
  for (let i = 0; i < seconds * 60; i++) { s = goes(w, s, (dx / l) * 0.05, (dz / l) * 0.05, 1 / 60); each?.(s) }
  return s
}

describe('what stops him', () => {
  it('is a wall, from either side, at a walk and at a step of a slow picture, and he goes along it', () => {
    const w = made((m) => quad(m, [20, 0, 0], [20, 0, 40], [20, 3, 40], [20, 3, 0]))
    expect(walks(w, at(15, 10), 1, 0, 4).x).toBeCloseTo(20 - MAN.radius, 1)
    expect(walks(w, at(25, 10), -1, 0, 4).x).toBeCloseTo(20 + MAN.radius, 1)
    expect(goes(w, at(19, 10), 6, 0, 1).x).toBeLessThan(20)
    const along = walks(w, at(19.6, 10), 1, 1, 2)
    expect(along.x).toBeLessThan(20)
    expect(along.z).toBeCloseTo(10 + 6 * Math.SQRT1_2, 1)
  })
  it('is a rail at his waist with nothing under it, and not a beam over his head', () => {
    const w = made((m) => { box(m, 10, 0.9, 0, 10.1, 1, 20); box(m, 10, 2, 20, 10.3, 2.6, 40) })
    expect(walks(w, at(8, 10), 1, 0, 2).x).toBeLessThan(10)
    expect(walks(w, at(8, 30), 1, 0, 2).x).toBeCloseTo(14, 3)
  })
  it('is no corner he cannot get round, and no gap as wide as he is', () => {
    const w = made((m) => { box(m, 10, 0, 0, 11, 3, 19.55); box(m, 10, 0, 20.45, 11, 3, 40) })
    expect(walks(w, at(8, 20.1), 1, 0, 4).x).toBeGreaterThan(15)
    expect(walks(w, at(9.6, 18), 0.3, 1, 3).z).toBeGreaterThan(19)
  })
  it('is a trunk, and neither flowers at his shins nor leaves over his head', () => {
    const w = made((m) => { box(m, 10, 0, 9.8, 10.4, 5, 10.2, SORT.plant); box(m, 10, 0, 19, 12, 0.8, 21, SORT.plant); box(m, 9, 1.5, 29, 12, 4, 31, SORT.plant) })
    expect(walks(w, at(8, 10), 1, 0, 2).x).toBeLessThan(10)
    expect(walks(w, at(8, 20), 1, 0, 2)).toMatchObject({ feet: 0, z: 20 })
    expect(walks(w, at(8, 20), 1, 0, 2).x).toBeCloseTo(14, 3)
    expect(walks(w, at(8, 30), 1, 0, 2).x).toBeCloseTo(14, 3)
  })
  it('is one who walks there himself', () => {
    const s = goes(made(() => {}), at(10, 10), 0.4, 0, 0.1, [{ x: 10.9, z: 10.1, r: 0.3 }])
    expect(Math.hypot(s.x - 10.9, s.z - 10.1)).toBeGreaterThan(0.64)
  })
})

describe('what carries him', () => {
  /** A platform of the park: thirteen steps of 22 centimetres, 28 deep, up to a deck. */
  const stairs = made((m) => { for (let j = 0; j < 13; j++) box(m, 10 + j * 0.278, 0, 5, 10.28 + j * 0.278, ((j + 1) * 2.83) / 13, 6.7); box(m, 13.6, 2.6, 0, 20, 2.83, 10) })
  it('is a flight of steps, up and down again, and no picture lifts him more than one of them', () => {
    let most = 0, was = 0
    const up = walks(stairs, at(8, 5.85), 1, 0, 3, (s) => { most = Math.max(most, Math.abs(s.feet - was)); was = s.feet })
    expect(up.feet).toBeCloseTo(2.83, 2)
    expect(up.x).toBeCloseTo(17, 2)
    expect(most).toBeLessThan(0.23)
    expect(walks(stairs, up, -1, 0, 3)).toMatchObject({ feet: 0, falls: 0 })
  })
  it('holds him on the deck and lets him go under it', () => {
    expect(floorAt(stairs, 18, 3, 2.83)).toBeCloseTo(2.83, 5)
    expect(walks(stairs, at(22, 3), -1, 0, 2)).toMatchObject({ feet: 0 })
  })
  it('lets him down over an edge as a stone falls, and he lands', () => {
    const down = walks(stairs, at(19, 3, 2.83), 1, 0, 0.5)
    expect(down.feet).toBeLessThan(2.83)
    expect(walks(stairs, down, 1, 0, 1.5)).toMatchObject({ feet: 0, falls: 0 })
  })
  it('is a bank, smoothly', () => {
    const w = made((m) => quad(m, [10, 0, 0], [20, 5, 0], [20, 5, 40], [10, 0, 40]))
    let most = 0, was = 0
    const up = walks(w, at(8, 20), 1, 0, 3, (s) => { most = Math.max(most, Math.abs(s.feet - was)); was = s.feet })
    expect(up.x).toBeCloseTo(17, 2)
    expect(up.feet).toBeCloseTo(3.5, 1)
    expect(most).toBeLessThan(0.03)
  })
})

describe('water', () => {
  const lake = (bridge: boolean): DrawnWorld => made((m) => {
    // Sand from the shore in to its edge at 12, and deeper from there.
    quad(m, [10, 0.01, 0], [30, 0.01, 0], [30, 0.01, 40], [10, 0.01, 40], SORT.water, [-0.2, 1.8, 1.8, -0.2])
    if (bridge) quad(m, [8, 0.05, 18], [32, 0.05, 18], [32, 0.05, 22], [8, 0.05, 22])
  })
  it('keeps him on its sand, and he goes along the shore', () => {
    const w = lake(false), s = walks(w, at(8, 10), 1, 1, 6)
    expect(wetAt(w, 11.9, 10, 0)).toBe(false)
    expect(wetAt(w, 12.1, 10, 0)).toBe(true)
    expect(s.x).toBeLessThan(12.05)
    expect(s.z).toBeGreaterThan(16)
  })
  it('is gone over on a bridge, and not beside it', () => {
    const over = walks(lake(true), at(6, 20), 1, 0, 9)
    expect(over.x).toBeCloseTo(33, 1)
    const beside = walks(lake(true), at(20, 20), 0, 1, 4)
    expect(beside.z).toBeLessThan(22.05)
  })
})

describe('two grounds side by side, each read in its own metres', () => {
  // 42 metres are whole squares of the net: the second begins where the first ends.
  const box42 = { x0: 0, z0: 0, x1: 42, z1: 42 }, own = (lay: (m: WorldMaker) => void): DrawnWorld => { const m = worldMaker(box42); lay(m); return m.done() }
  const next = own((m) => { box(m, 10, 0, 0, 10.4, 3, 20); quad(m, [5, 0, 25], [15, 2, 25], [15, 2, 35], [5, 0, 35]); quad(m, [5, 0.01, 36], [30, 0.01, 36], [30, 0.01, 42], [5, 0.01, 42], SORT.water, [1, 1, 1, 1]) })
  const here = own((m) => box(m, 30, 0, 30, 30.4, 3, 42)), both: DrawnWorld = { ...here, beside: [{ w: next, x: 42, z: 0 }] }
  it('are one to him: he goes over the line at his pace, there and back, and no picture holds him or moves him more than his step', () => {
    let was = 38, least = 1, most = 0
    const over = walks(both, at(38, 22), 1, 0, 3, (s) => { least = Math.min(least, s.x - was); most = Math.max(most, s.x - was); was = s.x })
    expect(over).toMatchObject({ z: 22, feet: 0 })
    expect(over.x).toBeCloseTo(47, 2)
    expect(least).toBeGreaterThan(0.0499)
    expect(most).toBeLessThan(0.0501)
    expect(walks(both, over, -1, 0, 3).x).toBeCloseTo(38, 2)
  })
  it('stop him, carry him and wet him by what lies on either', () => {
    expect(walks(both, at(38, 10), 1, 0, 8).x).toBeCloseTo(52 - MAN.radius, 1)
    expect(walks(both, at(38, 30), 1, 0, 5.5).feet).toBeGreaterThan(1)
    expect(walks(both, at(44, 39), 1, 0, 5).x).toBeLessThan(47.1)
    expect(walks(both, at(44, 35.5), -1, 0, 8).x).toBeCloseTo(30.4 + MAN.radius, 1)
  })
  it('end where neither goes on', () => {
    expect(walks(both, at(38, 1), 0, -1, 2).z).toBeCloseTo(MAN.radius, 5)
    expect(walks(both, at(80, 22), 1, 0, 4).x).toBeCloseTo(84 - MAN.radius, 5)
    expect(walks(here, at(38, 22), 1, 0, 4).x).toBeCloseTo(42 - MAN.radius, 5)
    // The second lies a little further south than the first: at its corner there is no ground to the north of it.
    const off: DrawnWorld = { ...here, beside: [{ w: own(() => {}), x: 42, z: 12 }] }, s = walks(off, at(46, 15), 0, -1, 3)
    expect(s.z).toBeCloseTo(12 + MAN.radius, 5)
  })
  it('are the same ground from the other one\'s metres', () => {
    const back: DrawnWorld = { ...next, beside: [{ w: here, x: -42, z: 0 }] }
    for (let k = 0; k < 24; k++) {
      const a = (k * Math.PI) / 12, p = walks(both, at(41.8, 27), Math.cos(a), Math.sin(a), 5), q = walks(back, at(-0.2, 27), Math.cos(a), Math.sin(a), 5)
      expect([p.x - 42, p.z, p.feet].map((v) => Math.round(v * 1e3) + 0)).toEqual([q.x, q.z, q.feet].map((v) => Math.round(v * 1e3) + 0))
    }
  })
})

it('sets him down where he has room: beside a house he clicked on, on the shore of a lake, and not where he may not be', () => {
  const w = made((m) => { box(m, 10, 0, 10, 20, 6, 20); quad(m, [25, 0.01, 0], [40, 0.01, 0], [40, 0.01, 40], [25, 0.01, 40], SORT.water, [1, 1, 1, 1]) }), flat = (): number => 0
  const by = standNear(w, 15, 11, flat)!
  // Within a house there is room between its walls: whoever asks says that he may not be in it.
  const out = standNear(w, 15, 11, flat, (x, z) => x < 10 || x > 20 || z < 10 || z > 20)!
  expect(by).not.toBeNull()
  expect(roomAt(w, out.x, out.z, 0)).toBe(true)
  expect(out.z).toBeLessThan(10 - MAN.radius + 0.03)
  expect(standNear(w, 27, 20, flat)!.x).toBeLessThan(25)
  expect(standNear(w, 35, 20, flat, undefined, 5)).toBeNull()
})
