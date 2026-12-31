/**
 * The owner, 2026-12-27: "Some minor things I noticed, like clipping and loading bullets into the revolver being off." Where a round is while he loads (loading.ts): in his hand, on its chamber's line, home. How his hand
 * has hold of it, and that nothing of him goes through the gun, is counted on what is drawn (tools/look/holds.test.ts).
 */
import { Matrix4, Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import type { OwnHands } from '../../../../contract/ownHands.ts'
import { DOWN, hangOpen, inChamber, leftAtCylinder, palmed, ROUND, type AtCylinder } from './loading.ts'
import { OPENS } from './revolver.ts'

type Now = Pick<OwnHands, 'open' | 'loading' | 'palm' | 'turn' | 'shuts'>
interface At { readonly h: Now; readonly c: AtCylinder; readonly toGun: Matrix4 }
const ONE = new Vector3(1, 1, 1), rest: Now = { open: 1, loading: null, palm: 0, turn: 0 }, N = 60, shares = Array.from({ length: N + 1 }, (_, i) => i / N)
const at = (h: Now): At => { const hang = hangOpen(h), gun = new Matrix4().compose(hang.at, hang.turn, ONE); return { h, c: leftAtCylinder(h, gun, hang.turn, OPENS, false), toGun: gun.clone().invert() } }
/** The round between his fingers in the gun's frame. */
const roundIn = ({ c, toGun }: At): Matrix4 => ('inGun' in c.fingers! ? c.fingers.inGun : toGun.clone().multiply(new Matrix4().compose(c.wrist.at, c.wrist.turn, ONE)).multiply(c.fingers!.inHand))
const middleOf = (m: Matrix4): Vector3 => new Vector3().setFromMatrixPosition(m)
const rounds = (palm: number): At[] => shares.map((share) => at({ ...rest, palm, loading: { of: 'round', share } }))

describe('a round and the hand that has it', () => {
  it('is never anywhere by itself: it goes from the palm to the chamber without a jump', () => {
    const mid = rounds(6).map((a) => middleOf(roundIn(a)))
    // 0.56 s in 60 steps: 2.5 cm in one of them would be 2.7 metres a second.
    for (let i = 1; i <= N; i++) expect(mid[i]!.distanceTo(mid[i - 1]!), `at ${i / N}`).toBeLessThan(0.025)
  })
  it('is let go of two thirds in, pressed home with the thumb, and all the way on the chamber’s own line', () => {
    const line = inChamber(0, OPENS, 0, 0)
    for (const a of rounds(3).filter((x) => x.h.loading!.share >= 0.45)) {
      const m = roundIn(a), p = middleOf(m)
      expect(Math.hypot(p.x - line.x, p.y - line.y)).toBeLessThan(1e-6)
      expect(new Quaternion().setFromRotationMatrix(m).angleTo(new Quaternion())).toBeLessThan(1e-6)
    }
    const goes = middleOf(roundIn(rounds(6).find((x) => x.h.loading!.share >= ROUND.in - 1e-9)!)).distanceTo(line)
    expect(goes).toBeLessThan(0.0425 * 0.36)
    expect(goes).toBeGreaterThan(0.0425 * 0.3)
    expect(middleOf(roundIn(rounds(3).at(-1)!)).distanceTo(line)).toBeLessThan(1e-6)
  })
  it('as many lie in the palm as are left, no two in one place, open or shut', () => {
    for (const shut of [0, 1]) for (let n = 0; n <= 6; n++) {
      const lie = palmed(n, shut).map(middleOf)
      expect(lie).toHaveLength(n)
      for (let a = 0; a < n; a++) for (let b = 0; b < a; b++) expect(lie[a]!.distanceTo(lie[b]!), `${a} and ${b}, ${shut}`).toBeGreaterThan(0.0115)
    }
  })
  it('his hand has been by his coat before it comes with rounds', () => {
    expect(Math.min(...shares.map((share) => at({ ...rest, palm: share > 0.42 ? 6 : 0, loading: { of: 'cases', share } }).c.wrist.at.distanceTo(DOWN.at)))).toBeLessThan(0.02)
  })
})
