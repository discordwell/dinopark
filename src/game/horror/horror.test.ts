/**
 * The night's look behind `&look=horror` (R242): asked for by the address and nothing else, whole in every clip the rules
 * can ask of an animal, and a hunter's feet stay where they fall while its body goes over them.
 */
import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { EntityView, FirstPersonView } from '../../contract/view.ts'
import { horrorAsked } from './asked.ts'
import { CHOMP } from '../../core/data/opening.ts'
import { BONE } from './body.ts'
import { makeHorror } from './index.ts'

const animal = (asset: AssetName, z: number, clip: EntityView['clip'], clipTime: number, facing = Math.PI): EntityView =>
  ({ key: 'actor:1', asset, at: { x: 0, y: 0, z }, facing, clip, clipTime, scale: 1, length: null, tint: 'none' })
const view = (struck: readonly string[] = []): FirstPersonView =>
  ({ camera: { at: { x: 0, y: 1.65, z: 0 }, yaw: Math.PI, pitch: 0, fovDegrees: 52, walked: 0, hitSecondsAgo: null }, entities: [], lamps: [], lighting: 'breachNight', rain: true, hud: {}, sounds: [], moments: [], glints: [], struck } as unknown as FirstPersonView)

function look() {
  const camera = new T.PerspectiveCamera(52, 16 / 9, 0.09, 34)
  camera.position.set(0, 1.65, 0)
  camera.lookAt(0, 1.65, 10)
  camera.updateMatrixWorld(true)
  const root = new T.Group()
  return { root, horror: makeHorror({ camera, root, viewport: new T.Vector2(320, 180), still: [] }) }
}
const put = (a: AssetInstance, e: EntityView): void => {
  a.root.position.set(e.at.x, e.at.y, e.at.z)
  a.root.rotation.set(0, e.facing, 0)
  if (e.clip) a.setPose(e.clip, e.clipTime)
}
const bodyIn = (root: T.Object3D): T.SkinnedMesh => {
  let found: T.SkinnedMesh | undefined
  root.traverse((o) => void ((o as T.SkinnedMesh).isSkinnedMesh && (found = o as T.SkinnedMesh)))
  if (!found) throw new Error('no body was drawn')
  return found
}

describe('the horror look', () => {
  it('is on only where the address asks for it', () => {
    expect(horrorAsked('?park=compact&attack=door&way=map&look=horror')).toBe(true)
    for (const plain of ['', '?park=compact&attack=door&way=map', '?look=1']) expect(horrorAsked(plain)).toBe(false)
  })

  for (const asset of ['animal.velociraptor', 'animal.dilophosaurus', 'animal.apex', 'animal.triceratops', 'animal.gallimimus'] as const)
    it(`draws ${asset} whole in every clip it has, and hit in the middle of it`, () => {
      const { root, horror } = look()
      const a = getAsset(asset, assetSpec(asset).size, 0, 'breach')
      root.add(a.root)
      let now = 0
      for (const clip of a.clips)
        for (let i = 0; i <= 12; i++) {
          now += 1 / 30
          const e = animal(asset, 8, clip as EntityView['clip'], (a.clipLength(clip) * i) / 12)
          horror.begin(view(i === 6 ? ['actor:1'] : []), now)
          put(a, e)
          horror.animal(e, a)
          horror.frame({ view: view(), seconds: now, interior: false, flash: 0 })
          root.updateMatrixWorld(true)
          root.traverse((o) => {
            const all = (o as T.SkinnedMesh).isSkinnedMesh ? [o.matrixWorld, ...(o as T.SkinnedMesh).skeleton.bones.map((b) => b.matrixWorld)] : [o.matrixWorld]
            for (const m of all) if (!m.elements.every(Number.isFinite)) throw new Error(`${clip} at ${i} of 12: ${o.name || o.type} is nowhere`)
          })
        }
      horror.dispose()
      a.dispose()
    })

  it("plants a walking hunter's feet: one that is down does not slide as the body goes over it", () => {
    const { root, horror } = look()
    const a = getAsset('animal.velociraptor', assetSpec('animal.velociraptor').size, 0, 'breach')
    root.add(a.root)
    const last = [new T.Vector3(), new T.Vector3()]
    let planted = 0
    let slid = 0
    for (let i = 0; i < 150; i++) {
      const now = i / 30
      const e = animal('animal.velociraptor', 4 + now * 1.6, 'walk', now, 0)
      horror.begin(view(), now)
      put(a, e)
      horror.animal(e, a)
      const body = bodyIn(root)
      ;[BONE.toesL, BONE.toesR].forEach((bone, side) => {
        const at = new T.Vector3().applyMatrix4(body.skeleton.bones[bone]!.matrixWorld).applyMatrix4(body.matrixWorld)
        if (i > 30 && at.y < 0.004 && last[side]!.y < 0.004) {
          planted++
          slid = Math.max(slid, Math.hypot(at.x - last[side]!.x, at.z - last[side]!.z))
        }
        last[side]!.copy(at)
      })
    }
    // Most frames of a walk have a foot down, and it is where it was the frame before; the body went 5 cm in each.
    expect(planted).toBeGreaterThan(100)
    expect(slid).toBeLessThan(0.01)
    horror.dispose()
    a.dispose()
  })

  /** How far a hunter's face is turned from the way its body lies, in radians, over ten seconds. */
  const faceOff = (e: (seconds: number) => EntityView, seen: (seconds: number) => FirstPersonView, seconds: number): number => {
    const { root, horror } = look()
    const a = getAsset('animal.velociraptor', assetSpec('animal.velociraptor').size, 0, 'breach')
    root.add(a.root)
    let most = 0
    for (let i = 0; i < seconds * 30; i++) {
      const now = i / 30
      horror.begin(seen(now), now)
      put(a, e(now))
      horror.animal(e(now), a)
      const body = bodyIn(root)
      const way = new T.Vector3(0, 0, 1).transformDirection(body.skeleton.bones[BONE.head]!.matrixWorld)
      most = Math.max(most, Math.abs(Math.atan2(way.x, way.z)))
    }
    horror.dispose()
    a.dispose()
    return most
  }

  it('watches you from side on without turning its face round over its own back', () => {
    for (const side of [1, -1])
      expect(faceOff((s) => animal('animal.velociraptor', 8, 'watch', s, (side * Math.PI) / 2), () => ({ ...view(), glints: [{ key: 'actor:1', kind: 'watching' }] }) as unknown as FirstPersonView, 10)).toBeLessThan(Math.PI / 2)
  })

  it("keeps its face to the small one while its jaws are shut on it, in the opening's kill", () => {
    const from = CHOMP.biteSeconds + 0.1
    const killing = (s: number) => ({ ...view(), opening: { beat: 'outside', bite: { seconds: from + s } } }) as unknown as FirstPersonView
    const large = (s: number): EntityView => ({ ...animal('animal.velociraptor', 8, 'attack', s, -Math.PI / 2), key: 'opening:large' })
    expect(faceOff(large, killing, 0.8)).toBeLessThan(0.6)
  })

  it('lies on the ground when it is down, not over it', () => {
    const { root, horror } = look()
    const a = getAsset('animal.velociraptor', assetSpec('animal.velociraptor').size, 0, 'breach')
    root.add(a.root)
    const length = a.clipLength('death')
    for (let i = 0; i < 45; i++) {
      // The rules' clock runs a death as time remaining: 0 is down.
      const e = animal('animal.velociraptor', 6, 'death', Math.max(0, length - i / 30), 0)
      horror.begin(view(), i / 30)
      put(a, e)
      horror.animal(e, a)
    }
    const body = bodyIn(root)
    body.skeleton.update()
    // Its thickest part, on the ground or a hand above it: half of it is under the line through its hips.
    const heights = Array.from({ length: body.geometry.getAttribute('position').count }, (_, i) => body.getVertexPosition(i, new T.Vector3()).applyMatrix4(body.matrixWorld).y).sort((x, y) => x - y)
    expect(heights[0]).toBeGreaterThan(-0.05)
    expect(heights[heights.length >> 1]).toBeLessThan(0.32)
    horror.dispose()
    a.dispose()
  })
})
