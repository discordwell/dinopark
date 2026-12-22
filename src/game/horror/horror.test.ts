/**
 * The night's look behind `&look=horror` (R242): asked for by the address and nothing else, whole in every clip the rules
 * can ask of an animal, and a hunter's feet stay where they fall while its body goes over them.
 */
import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { EntityView, FirstPersonView, SceneryView } from '../../contract/view.ts'
import { horrorAsked } from './asked.ts'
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
  return { root, horror: makeHorror({ scene: new T.Scene(), camera, root, viewport: new T.Vector2(320, 180), scenery: { key: 'breach:test', entities: [] } as unknown as SceneryView, still: [] }) }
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
})
