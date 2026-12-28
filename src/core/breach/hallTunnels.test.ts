/**
 * 2026-12-24, played by hand: he came down a ladder in the stables, walked out of the little room at its foot and was in another pen's tunnel, dug straight across it. An area's own hall has no
 * door in the wall its terminal stands against, so the other three carry them all; laid nearest first, facing whichever way made them shortest, they ran through each other in nine halls of fifty-four.
 */
import { expect, it } from 'vitest'
import { HALLS } from '../data/halls.ts'
import { add, sub, type Vec2 } from '../geom/vec2.ts'
import { doorsOf, faults, halfFacing, hallFaces, tunnelsOf } from './zones.ts'

/** Where that hall lay, and its five ladders. */
const middle: Vec2 = { x: 331.5, z: 124.5 }
const ladders: readonly Vec2[] = [{ x: 331, z: 151 }, { x: 439, z: 124 }, { x: 331, z: 247 }, { x: 233, z: 64 }, { x: 232.4, z: 106.4 }]

it("no tunnel of an area's hall runs through another, or through the little room at another's ladder, or back through the hall", () => {
  const faces = hallFaces(HALLS.stables, middle, () => ladders), half = halfFacing(HALLS.stables, faces), hall = { min: sub(middle, half), max: add(middle, half) }
  expect(faults(hall, ladders, tunnelsOf(hall, ladders, doorsOf(HALLS.stables, faces))).of).toEqual([])
})
