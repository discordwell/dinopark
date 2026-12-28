/** day-3, 2026-12-25: the stables bought "because people will RIDE dinosaurs", 17 riders on their board, and nobody seen on the loop. */
import { Group, Quaternion, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { landIsle } from '../../core/areas/acts.ts'
import { readIsle, type AreaReading } from '../../core/areas/reading.ts'
import { cellOf, xOf, yOf } from '../../core/frontback/park.ts'
import { createHerds, roundsApart } from './herds.ts'
import { saddleAt } from './saddle.ts'

// R444: one round is eight minutes at a walk, so he would wait for minutes at the gate.
it('has one stand ready by its beginning for him who comes there, carries him round, and lets him down where he likes', () => {
  const line = [...Array.from({ length: 12 }, (_, i) => cellOf(5 + i, 9)), ...Array.from({ length: 5 }, (_, i) => cellOf(16, 10 + i))], read = readIsle(landIsle(1, { cashM: 100, crates: [] })).areas[0]!
  const pens = [{ id: 1, species: 'triceratops', corner: cellOf(20, 2), turn: 'south', fence: 'wire' }, { id: 2, species: 'triceratops', corner: cellOf(24, 2), turn: 'south', fence: 'wire' }]
  const a = { ...read, ranges: [], ride: { saddled: [1, 2] }, area: { ...read.area, ride: line, site: { ...read.area.site, pens } } } as unknown as AreaReading
  const herds = createHerds(new Group()), start = { x: 5.5 * 24, z: 9.5 * 24 }, draw = (seconds: number): void => { for (let t = 0; t < seconds; t += 0.05) herds.draw(a, 0.05, 1, 24, true, [], [], 1, null) }
  draw(1)
  const at = { x: start.x - 4, z: start.z, feet: 0, falls: 0 }, host = { saddle: () => herds, beside: (x: number, z: number) => ({ x, z, feet: 0 }) }
  // Far off, and while he looks at the place, nothing comes there.
  herds.saddles({ x: start.x + 200, z: start.z }, () => false); draw(0.1)
  expect(herds.mount()).toBe(null)
  herds.saddles(at, () => true); draw(0.1)
  expect(herds.mount()).toBe(null)
  herds.saddles(at, () => false); draw(0.1)
  expect([herds.mount()!.root.position.x, herds.mount()!.root.position.z]).toEqual([expect.closeTo(start.x, -1), start.z])
  // It waits, and he sits up there as high as a rider does.
  draw(30)
  const on = saddleAt(host, at)!(), eye = new Vector3(), turn = new Quaternion()
  expect(saddleAt(host, { ...at, x: start.x + 60 })).toBe(null)
  on.sits(); draw(0.1)
  on.eyes(0, 0, 0.05, eye, turn)
  expect(eye.y).toBeGreaterThan(2.5)
  expect(eye.y).toBeLessThan(5)
  // A walk's pace, round the bend without a jump, to the loop's end.
  let most = 0, was = eye.clone()
  for (let t = 0; t < 180; t += 0.05) { herds.draw(a, 0.05, 1, 24, true, [], [], 1, null); on.eyes(0, 0, 0.05, eye, turn); most = Math.max(most, eye.distanceTo(was)); was = eye.clone() }
  expect(most).toBeLessThan(0.05 * 4)
  expect(on.now(0)).toBe('over')
  expect([Math.floor(eye.x / 24), Math.floor(eye.z / 24)]).toEqual([xOf(line.at(-1)!), yOf(line.at(-1)!)])
  const off = on.off()!
  expect(Math.hypot(off.x - eye.x, off.z - eye.z)).toBeLessThan(4)
  on.out()
  // He has gone: it is one of the others again.
  herds.saddles({ x: off.x + 100, z: off.z }, () => false); draw(0.1)
  expect(herds.mount()).toBe(null)
  herds.dispose()
})

it('has somebody out on the loop at every moment, however many are under saddle, and two of three', () => {
  for (let n = 1; n <= 7; n++) {
    const apart = roundsApart(n)
    let least = n
    for (let t = 0; t < apart * 3; t += 0.01) least = Math.min(least, Array.from({ length: n }, (_, i) => (t + (apart * i) / n) % apart).filter((at) => at < 1).length)
    expect(least, `${n} under saddle`).toBeGreaterThanOrEqual(n < 3 ? 1 : 2)
  }
})
