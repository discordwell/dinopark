/** The owner, 2026-12-27: fired cases fall, ring on the ground and lie there. Until then they were gone in the air after 0.4 s. */
import { Matrix4, Quaternion, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { caseAt } from './cases.ts'

const lot = { id: 9001, at: { x: 12, y: 2.4, z: -7 }, yaw: 0.8 }
const from = new Matrix4().compose(new Vector3(12.1, 3.85, -7.3), new Quaternion(), new Vector3(1, 1, 1))
const at = (k: number, t: number): Vector3 => new Vector3().setFromMatrixPosition(caseAt(lot, k, from, t))

it('leaves the chamber it stood in, falls without a jump, and lies by him on the floor he stood on for good', () => {
  for (let k = 0; k < 6; k++) {
    expect(at(k, 0).distanceTo(new Vector3(12.1, 3.85, -7.3))).toBeLessThan(1e-6)
    let was = at(k, 0)
    for (let t = 1 / 60; t < 2; t += 1 / 60) {
      const now = at(k, t)
      // Nothing that falls from a man's hands goes faster than this.
      expect(now.distanceTo(was)).toBeLessThan(5.6 / 60)
      expect(now.y).toBeGreaterThan(lot.at.y)
      was = now
    }
    expect(at(k, 2).distanceTo(at(k, 500))).toBeLessThan(1e-6)
    expect(at(k, 2).y - lot.at.y).toBeLessThan(0.01)
    expect(Math.hypot(at(k, 2).x - 12, at(k, 2).z + 7)).toBeLessThan(0.85)
  }
})
it('no two of them lie in one place', () => {
  const lie = Array.from({ length: 6 }, (_, k) => at(k, 3))
  for (let a = 0; a < 6; a++) for (let b = 0; b < a; b++) expect(lie[a]!.distanceTo(lie[b]!)).toBeGreaterThan(0.015)
})
