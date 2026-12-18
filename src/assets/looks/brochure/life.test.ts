/**
 * Lane/actors round four, step 1 (LIFE; stranger F: "the raptors I could see stood still like statues"):
 * an animal standing, eating or warning at night keeps moving. Over ten seconds its head goes round and
 * its tail swings, far enough that the outline changes on the 320 x 180 print at the 8 to 13 m a pack
 * is met at (about 15 to 25 print pixels a metre).
 */
import { afterEach, expect, it } from 'vitest'
import { Box3, Vector3 } from 'three'
import { getAsset } from '../../registry.ts'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import type { AssetInstance } from '../../../contract/assets.ts'

const made: AssetInstance[] = []
afterEach(() => made.splice(0).forEach((a) => a.dispose()))

/** How far (metres, the box's longest side) the head's tip and the tail's end wander over ten seconds at 8 frames a second. */
function wander(asset: AssetName, clip: string): { head: number; tail: number } {
  const a = getAsset(asset, assetSpec(asset).size, 0, 'breach')
  made.push(a)
  const head = a.root.getObjectByName('skull') ?? a.root.getObjectByName('head')!
  const tail = a.root.getObjectByName('tail')!
  const end = new Vector3(0, 0, -assetSpec(asset).size[2] * 0.35)
  const boxes = [new Box3(), new Box3()]
  for (let n = 0; n <= 80; n++) {
    a.setPose(clip, 3 + n / 8)
    a.root.updateMatrixWorld(true)
    boxes[0]!.expandByPoint(head.localToWorld(new Vector3(0, 0, 0.3)))
    boxes[1]!.expandByPoint(tail.localToWorld(end.clone()))
  }
  const side = (b: Box3) => {
    const s = b.getSize(new Vector3())
    return Math.max(s.x, s.y, s.z)
  }
  return { head: side(boxes[0]!), tail: side(boxes[1]!) }
}

// Before round four a raptor's head went 4 to 10 cm in ten seconds and its tail 33 to 37 cm: a statue at 10 m.
it.each([
  ['animal.velociraptor', 'idle', 0.15, 0.6],
  ['animal.velociraptor', 'warn', 0.15, 0.6],
  ['animal.velociraptor', 'eat', 0.15, 0.6],
  ['animal.dilophosaurus', 'idle', 0.15, 0.6],
  ['animal.dilophosaurus', 'warn', 0.15, 0.6],
  ['animal.compy', 'idle', 0.04, 0.05],
  ['animal.triceratops', 'idle', 0.5, 1.5],
  ['animal.stegosaurus', 'idle', 0.5, 1.5],
  ['animal.diplodocus', 'idle', 0.5, 1.5],
] as const)('keeps a %s in its %s clip alive at night: its head goes round and its tail swings', (asset, clip, head, tail) => {
  const went = wander(asset, clip)
  expect(went.head).toBeGreaterThan(head)
  expect(went.tail).toBeGreaterThan(tail)
})

// Round four, step 2 (R125, "what jumps at you is seen jumping"): before, a raptor's crouch sank its head from
// 1.2 m to 0.85 m in its first half, under the rifle at 8 m, and its leap topped out at 1.95 m.
it('rears a raptor up with its head high for the first half of its crouch, then coils it, and carries its leap high', () => {
  const a = getAsset('animal.velociraptor', assetSpec('animal.velociraptor').size, 0, 'breach')
  made.push(a)
  const skull = a.root.getObjectByName('skull')!
  // The crouch's clock is the time it has left (0.8 s of windup); the leap's too (0.625 s of flight).
  const height = (clip: string, t: number) => {
    a.setPose(clip, t)
    a.root.updateMatrixWorld(true)
    return skull.getWorldPosition(new Vector3()).y
  }
  for (const left of [0.8, 0.6, 0.4]) expect(height('attack', left)).toBeGreaterThan(1.6)
  expect(height('attack', 0.05)).toBeLessThan(1)
  expect(height('leap', 0.3125)).toBeGreaterThan(2.2)
})
