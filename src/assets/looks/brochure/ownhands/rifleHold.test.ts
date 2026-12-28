/** The coordinating session, 2026-12-27: "the rifle's magazine as you did the revolver's rounds: the hand holds what it carries." And the rifle itself, by its fore-end. Measured on the skin as it is drawn. */
import { type Mesh, Vector3 } from 'three'
import { expect, it } from 'vitest'
import type { OwnHands } from '../../../../contract/ownHands.ts'
import type { Press } from '../ink.ts'
import { COMES_TO_IT, MAGAZINE_CUT } from './rifleHold.ts'
import { nearHand } from './nearHand.ts'
import { createHands } from './rig.ts'

const press = { night: true, stock: undefined } as unknown as Press, rig = createHands(press), { digits } = nearHand.createHand(press, -1)
const now: OwnHands = {
  gun: 'rifle', drawn: 1, raised: 0, aim: { yaw: 0, pitch: 0 }, hammer: 0, trigger: 0, turned: 0, turn: 0, chambers: ['live', 'live', 'live', 'live', 'live', 'live'], shot: null, open: 0, loading: null, palm: 0, magazine: null,
  reach: null, took: null, walk: { metres: 0, pace: 'still' }, low: 0, seconds: 3, hurt: false, binding: null, bound: false,
}
const box = (p: Vector3, [x, y, z]: readonly [number, number, number], at: readonly [number, number, number] = [0, 0, 0]): number => {
  const [a, b, c] = [Math.abs(p.x - at[0]) - x, Math.abs(p.y - at[1]) - y, Math.abs(p.z - at[2]) - z]
  return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(0, Math.max(a, b, c))
}
const steel = (p: Vector3): number => Math.min(box(p, MAGAZINE_CUT.body), box(p, MAGAZINE_CUT.plate, [0, MAGAZINE_CUT.under, 0]))
/** The fore-end (rifle.ts), round: half as wide and as high as it is lofted there. */
const LOFT = [[-0.42, 0.048, 0.019, 0.022], [-0.4, 0.046, 0.024, 0.027], [-0.21, 0.043, 0.026, 0.03], [-0.1, 0.042, 0.025, 0.03], [0.03, 0.04, 0.022, 0.026]] as const
function wood(p: Vector3): number {
  if (p.z < -0.42 || p.z > 0.03) return Infinity
  const i = Math.max(1, LOFT.findIndex(([z]) => p.z <= z)), [a, b] = [LOFT[i - 1]!, LOFT[i]!], t = (p.z - a[0]) / (b[0] - a[0]), [y, w, h] = [1, 2, 3].map((k) => a[k]! + (b[k]! - a[k]!) * t) as [number, number, number]
  return Math.hypot(p.x, p.y - y) * (1 - 1 / Math.max(1e-6, Math.hypot(p.x / w, (p.y - y) / h)))
}
/** With the magazine `out` of 1 on its way: how far each digit's skin is off it on the side that is its own, how far the palm's, how deep any of the hand is in it and in the rifle, and how far it has left its well, metres. */
function held(out: number, more: Partial<OwnHands> = {}) {
  rig.pose({ ...now, open: out, magazine: { out, rounds: 7, holds: 12 }, ...more })
  rig.root.updateMatrixWorld(true)
  const named = (name: string): Mesh => rig.root.getObjectByName(name) as Mesh, magazine = named('magazine'), hand = named('left hand'), gun = rig.root.getObjectByName('rifle')!, at = hand.geometry.getAttribute('position')
  const [toMagazine, toGun] = [magazine.matrixWorld.clone().invert(), gun.matrixWorld.clone().invert()], names = ['index', 'middle', 'ring', 'little', 'thumb'] as const, off = Object.fromEntries(names.map((n) => [n, Infinity])) as Record<(typeof names)[number], number>
  let [palm, deep, inGun, under] = [Infinity, 0, 0, Infinity]
  const onWood = names.map(() => Infinity)
  const p = new Vector3(), q = new Vector3()
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i).applyMatrix4(hand.matrixWorld)
    q.copy(p).applyMatrix4(toGun)
    // Its receiver over the well, and the wood before and behind that.
    inGun = Math.max(inGun, -box(q, [0.019, 0.015, 0.0375], [0, 0.004, -0.156]), -wood(q))
    if (i < digits.index[0] || i >= digits.thumb[1]) under = Math.min(under, wood(q))
    else onWood[names.findIndex((n) => i >= digits[n][0] && i < digits[n][1])] = Math.min(onWood[names.findIndex((n) => i >= digits[n][0] && i < digits[n][1])]!, wood(q))
    const d = steel(p.applyMatrix4(toMagazine)), whose = names.find((n) => i >= digits[n][0] && i < digits[n][1])
    deep = Math.max(deep, -d)
    if (whose === undefined) palm = Math.min(palm, d)
    else if ((whose === 'thumb' ? -p.x : p.x) > MAGAZINE_CUT.body[0] - 0.003) off[whose] = Math.min(off[whose], d)
  }
  return { off, palm, deep, inGun, under, onWood, left: magazine.position.clone().applyMatrix4(toGun).distanceTo(new Vector3(0, -0.042, -0.156)) }
}

it('from its well to before his eye the magazine is in his hand: every finger and the thumb on its own side of it, the palm on it, none of them in it', () => {
  for (let out = COMES_TO_IT; out <= 1.0001; out += 0.05) for (const more of [{}, { low: 1 }, { walk: { metres: 0.9, pace: 'walk' as const } }]) {
    // The rules' share is eased by the rig: from where that is so far on.
    const h = held(Math.min(1, out + 0.1), more), said = `${out.toFixed(2)} ${JSON.stringify(more)}`
    for (const [name, off] of Object.entries(h.off)) expect(off, `${name}, ${said}`).toBeLessThan(0.0012)
    expect(h.palm, said).toBeLessThan(0.0012)
    expect(h.deep, said).toBeLessThan(0.0008)
  }
})
it('it does not leave its well before his hand is on it, and the hand is not in the rifle', () => {
  for (let out = 0.04; out <= 1; out += 0.02) {
    const h = held(out)
    if (Object.values(h.off).some((off) => off > 0.0015)) expect(h.left, out.toFixed(2)).toBeLessThan(0.001)
    expect(h.inGun, out.toFixed(2)).toBeLessThan(0.003)
  }
  expect(held(1).left).toBeGreaterThan(0.1)
})
it('the rest of the time it is under the fore-end, every finger, the thumb and the palm on the wood and none in it', () => {
  for (const more of [{}, { raised: 1 }, { raised: 0.5 }, { low: 1 }, { ahead: 0.5 }, { walk: { metres: 1.3, pace: 'walk' as const } }]) {
    const h = held(0, { magazine: null, open: 0, ...more }), said = JSON.stringify(more)
    expect(Math.max(...h.onWood), said).toBeLessThan(0.0012)
    expect(h.under, said).toBeLessThan(0.0012)
    expect(h.inGun, said).toBeLessThan(0.001)
    expect(h.deep, `in the magazine in its well, ${said}`).toBeLessThan(0.001)
  }
})
