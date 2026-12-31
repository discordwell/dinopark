/** What he hears in a tunnel of who goes over it (R465, piece 1): dull through the earth, as it is by an iron grate, and nearer to that the clearer. */
import { expect, it } from 'vitest'
import { throughEarth, type Under } from './underEarth.ts'
import { atAnEnd } from './scene.ts'
import type { LandBelow } from '../../contract/land.ts'

const him = { x: 0, z: 2.5 }, under: Under = { grates: [{ at: { x: 0, z: 0 }, shut: 0 }], rain: true, open: 0.6, thick: false, within: [{ x: 0, z: 9 }] }

it('who goes over it is heard dull, then clear, then from where he is, over the bars, and dull again', () => {
  const goes = [-9, -5, -3, 0, 3, 5].map((x) => throughEarth(under, { x, z: 0 }, him)!)
  expect(goes.map((t) => t.way)).toEqual(['earth', 'grate', 'grate', 'grate', 'grate', 'grate'])
  expect(goes[1]!.hz).toBeGreaterThan(goes[0]!.hz)
  expect(goes[2]!.hz).toBeGreaterThan(goes[1]!.hz)
  expect(goes[3]!.hz).toBeGreaterThan(goes[2]!.hz)
  // It goes from one side to the other all the while.
  const xs = goes.slice(1).map((t) => t.at.x)
  expect([...xs].sort((a, b) => a - b)).toEqual(xs)
  expect(goes[3]!.at).toEqual({ x: 0, z: 0 })
})

it('under a path it is duller still, and who is down there with him is heard as anybody is', () => {
  const far = { x: 20, z: 0 }
  expect(throughEarth({ ...under, thick: true }, far, him)!.hz).toBeLessThan(throughEarth(under, far, him)!.hz)
  expect(throughEarth(under, { x: 0.2, z: 9 }, him)).toBeNull()
})

// 2026-12-31: claws on the ramp of the arch he had come in by were heard dull and from over him, as through the earth.
it('what is on the ramp of an arch, or before a door that stands open, comes in by that end', () => {
  const dug = { tunnels: [], grates: [], walls: [], mouths: [{ cell: 0, at: { x: 0, z: 0 }, out: { x: 0, z: 1 }, half: 1.5, y: -2.8, long: 10 }], doors: [{ pen: 1, cell: 0, at: { x: 40, z: 0 }, out: { x: 1, z: 0 }, half: 1, y: -2, open: true }, { pen: 2, cell: 0, at: { x: 80, z: 0 }, out: { x: 1, z: 0 }, half: 1, y: -2 }] } as unknown as LandBelow
  expect([{ x: 0.5, z: 5 }, { x: 0, z: 11 }, { x: 42, z: 0 }].map((p) => atAnEnd(dug, p))).toEqual([true, true, true])
  expect([{ x: 5, z: 5 }, { x: 0, z: 20 }, { x: 0, z: -6 }, { x: 82, z: 0 }].map((p) => atAnEnd(dug, p))).toEqual([false, false, false, false])
})
