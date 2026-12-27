/**
 * The owner, 2026-12-27: "Some minor things I noticed, like clipping and loading bullets into the revolver being off." What the eye cannot judge of the loading (loading.ts) is measured here: a
 * round is where the fingers that hold it are, meets its chamber on the chamber's line, and nothing of his hands goes through the gun, the brass or one another.
 */
import { Matrix4, Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import type { Press } from '../ink.ts'
import { GRIP, heldRound, RIM_TO_MIDDLE, ROUND_SIZE } from './grip.ts'
import { DIGITS } from './hand.ts'
import { DOWN, inChamber, palmed, rodAt, ROUND } from './loading.ts'
import { at, deepest, pressOf, rest, touchOf, type At } from './measure.ts'
import { CYLINDER, OPENS, ROD } from './revolver.ts'

const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z)
const N = 60, shares = Array.from({ length: N + 1 }, (_, i) => i / N), hand = GRIP.createHand({ night: true, stock: undefined } as unknown as Press, -1)
/** The round between his fingers in the gun's frame. */
const roundIn = ({ c, toGun }: At): Matrix4 | null => (c.fingers === null ? null : 'inGun' in c.fingers ? c.fingers.inGun : toGun.clone().multiply(new Matrix4().compose(c.wrist.at, c.wrist.turn, v(1, 1, 1))).multiply(c.fingers.inHand))
const middleOf = (m: Matrix4): Vector3 => new Vector3().setFromMatrixPosition(m)

const rounds = (palm: number): At[] => shares.map((share) => at({ ...rest, palm, loading: { of: 'round', share } }))
const cases = shares.map((share) => at({ ...rest, palm: share > 0.42 ? 6 : 0, loading: { of: 'cases', share } }))
const turns = shares.slice(1).map((turn) => at({ ...rest, palm: 5, turn }, true))

describe('a round and the hand that has it', () => {
  it('is never anywhere by itself: it goes from the palm to the chamber without a jump, and between his fingers till it is let in', () => {
    const path = rounds(6), mid = path.map((a) => middleOf(roundIn(a)!))
    // 0.56 s in 60 steps: 2.5 cm in one of them would be 2.7 metres a second.
    for (let i = 1; i <= N; i++) expect(mid[i]!.distanceTo(mid[i - 1]!), `at ${i / N}`).toBeLessThan(0.025)
  })
  // The coordinating session, 2026-12-27, of the first film: "there is air between brass and skin in every one of the six". It was 7.9 mm at the thumb and 4.4 at the forefinger, and the test measured bones.
  it('is held: thumb and forefinger on the brass below its rim, one at each side, till it is two thirds in; and then the ball of the thumb is on the rim', () => {
    const TOUCHES = 0.0006, GIVES = 0.0016
    for (const a of rounds(6).filter((x) => x.h.loading!.share >= ROUND.picked && x.h.loading!.share <= ROUND.in)) {
      hand.write(a.c.wrist.pose)
      const inHand = new Matrix4().compose(a.c.wrist.at, a.c.wrist.turn, v(1, 1, 1)).premultiply(a.toGun).invert().multiply(roundIn(a)!), [thumb, finger] = (['thumb', 'index'] as const).map((d) => touchOf(hand, d, inHand, 0.0035, 0.016))
      for (const [name, t] of [['thumb', thumb!], ['forefinger', finger!]] as const) {
        expect(t.gap, `${name} at ${a.h.loading!.share.toFixed(2)}`).toBeLessThan(TOUCHES)
        expect(t.gap, `${name} at ${a.h.loading!.share.toFixed(2)}`).toBeGreaterThan(-GIVES)
      }
      expect(Math.cos(thumb!.side - finger!.side), 'one at each side').toBeLessThan(-0.75)
    }
    const middle = inChamber(0, OPENS, 0, 0)
    for (const a of rounds(6).filter((x) => x.h.loading!.share >= ROUND.thumb)) {
      hand.write(a.c.wrist.pose)
      const off = pressOf(hand, new Matrix4().compose(a.c.wrist.at, a.c.wrist.turn, v(1, 1, 1)).premultiply(a.toGun).invert().multiply(roundIn(a)!))
      expect(off, `the thumb on the rim at ${a.h.loading!.share.toFixed(2)}`).toBeLessThan(TOUCHES)
      expect(off).toBeGreaterThan(-GIVES)
    }
    // Two thirds of the way in their grip.
    const goes = rounds(6).find((x) => x.h.loading!.share >= ROUND.in - 1e-9)!, out = middleOf(roundIn(goes)!).distanceTo(middle)
    expect(out).toBeLessThan(0.0425 * 0.36)
    expect(out).toBeGreaterThan(0.0425 * 0.3)
    // And no other finger through it.
    hand.write(GRIP.hold)
    for (const d of ['middle', 'ring', 'little'] as const) expect(touchOf(hand, d, heldRound(GRIP), -0.004, 0.047).gap, d).toBeGreaterThan(-GIVES)
  })
  it('goes in on the chamber’s own line, always the one before his thumb, and home', () => {
    const line = inChamber(0, OPENS, 0, 0)
    for (const a of rounds(3).filter((x) => x.h.loading!.share >= 0.45)) {
      const m = roundIn(a)!, p = middleOf(m)
      expect(Math.hypot(p.x - line.x, p.y - line.y)).toBeLessThan(1e-6)
      expect(new Quaternion().setFromRotationMatrix(m).angleTo(new Quaternion())).toBeLessThan(1e-6)
    }
    expect(middleOf(roundIn(rounds(3).at(-1)!)!).distanceTo(line)).toBeLessThan(1e-6)
  })
  it('no finger and no palm goes through a round that lies in the shut hand', () => {
    for (const [pose, n] of [[GRIP.hold, 5], [GRIP.press, 5], [GRIP.keeps, 5]] as const) {
      hand.write(pose)
      for (const [k, round] of palmed(n, 1).entries()) for (const d of DIGITS) expect(touchOf(hand, d, round, 0, 0.044).gap, `${d} and the ${k + 1}th`).toBeGreaterThan(-0.0028)
    }
  })
  it('as many lie in the palm as are left, no two in one place, open or shut', () => {
    for (const shut of [0, 1]) for (let n = 0; n <= 6; n++) {
      const lie = palmed(n, shut).map(middleOf)
      expect(lie).toHaveLength(n)
      for (let a = 0; a < n; a++) for (let b = 0; b < a; b++) expect(Math.hypot(lie[a]!.y - lie[b]!.y, lie[a]!.z - lie[b]!.z), `${a} and ${b}, ${shut}`).toBeGreaterThan(0.0115)
    }
  })
})

describe('nothing of his hand goes through the gun', () => {
  // Skin gives as it is pressed on something; this is as far as it is seen to.
  const GIVES = 0.003
  it.each([['a round', rounds(6)], ['the turn after it', turns], ['the rod struck', cases], ['the cylinder looked at', [at(rest)]], ['the palm shown', [at({ ...rest, palm: 6 })]]] as const)('%s', (_, all) => {
    const worst = deepest(hand, all)
    expect(worst.metres, worst.what).toBeLessThan(GIVES)
  })
  it('the cylinder pressed home', () => {
    const worst = deepest(hand, shares.map((k) => at({ ...rest, open: 1 - k, shuts: true }, false, OPENS * Math.max(0, 1 - k * 1.6))))
    expect(worst.metres, worst.what).toBeLessThan(GIVES)
    // And with rounds left in his palm (found by astra, 2026-12-27: his fist went 28 mm into it).
    const full = deepest(hand, shares.map((k) => at({ ...rest, palm: 3, open: 1 - k, shuts: true }, false, OPENS * Math.max(0, 1 - k * 1.6))))
    expect(full.metres, full.what).toBeLessThan(GIVES)
  })
  it('his palm is on the rod as it is struck, and by his coat before it comes with rounds', () => {
    const strike = cases.find((a) => rodAt(a.h) > 0.98)!, tip = v(0, 0, CYLINDER.at[2] - CYLINDER.half - ROD.long + ROD.stroke * rodAt(strike.h)), middle = inChamber(0, OPENS, 0, 0).add(inChamber(3, OPENS, 0, 0)).multiplyScalar(0.5)
    const inHand = v(middle.x, middle.y, tip.z).applyMatrix4(strike.toGun.clone().invert()).sub(strike.c.wrist.at).applyQuaternion(strike.c.wrist.turn.clone().invert())
    expect(Math.abs(inHand.x)).toBeLessThan(0.03)
    expect(inHand.y).toBeGreaterThan(0.02)
    expect(inHand.y).toBeLessThan(0.09)
    expect(Math.abs(inHand.z - 0.02)).toBeLessThan(0.006)
    expect(Math.min(...cases.map((a) => a.c.wrist.at.distanceTo(DOWN.at)))).toBeLessThan(0.02)
  })
})
