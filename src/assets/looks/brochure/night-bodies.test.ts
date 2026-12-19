import { expect, it } from 'vitest'
import { Vector3, Matrix4, InstancedMesh, Mesh, PerspectiveCamera } from 'three'
import { assetSpec } from '../../../contract/asset-names.ts'
import type { AssetInstance } from '../../../contract/assets.ts'
import { getAsset } from '../../registry.ts'
import { bounds } from './measure.ts'
import { CLAW_WAIT, NIGHT_PRINT } from '../../../core/data/look.ts'
import { watcherGaze } from './gaze.ts'

function pose(a: AssetInstance, clip: string, t: number) {
  a.setPose(clip, t)
  a.root.updateMatrixWorld(true)
  const data: number[] = []
  a.root.traverse(o => {
    data.push(...o.matrixWorld.elements)
    if (o instanceof InstancedMesh) data.push(...o.instanceMatrix.array)
    if (o instanceof Mesh) for (const key of ['position', 'paint', 'uv'])
      for (const n of o.geometry.getAttribute(key).array) data.push(n)
  })
  return data
}

function same(a: number[], b: number[]) {
  let error = 0
  for (let i = 0; i < a.length; i++) error = Math.max(error, Math.abs(a[i]! - b[i]!))
  expect(error).toBeLessThan(1e-5)
}

for (const name of ['animal.velociraptor', 'animal.dilophosaurus'] as const) {
  const make = () => getAsset(name, assetSpec(name).size, 0, 'breach')
  const small = name === 'animal.velociraptor'
  it(name + ' goes broadside, catches on the ground and hands off to the same wounded leg', () => {
    const a = make()
    const head = a.root.getObjectByName('skull')!
    expect(a.clipLength('knockdown')).toBe(14 / 30)
    for (const side of [-1, 1]) {
      a.root.userData.woundSide = side
      const start = pose(a, 'knockdown', 0)
      const h = bounds(a.root).max.y
      for (let f = 0; f <= 14; f += .25) {
        a.setPose('knockdown', f / 30)
        const box = bounds(a.root)
        expect(a.root.matrix.equals(new Matrix4())).toBe(true)
        expect(Math.abs(box.min.y)).toBeLessThan(.018)
        if (f >= 3 && f <= 11) {
          expect(head.getWorldPosition(new Vector3()).y).toBeLessThan(h * .31)
          expect(box.max.y).toBeLessThan(h * .65)
          expect(box.max.x - box.min.x).toBeGreaterThan(small ? 2.25 : 3.65)
        }
      }
      same(pose(a, 'knockdown', 14 / 30), pose(a, 'limp', 0))
      same(pose(a, 'knockdown', 2), pose(a, 'limp', 0))
      a.setPose('death', 0)
      same(start, pose(a, 'knockdown', 0))
    }
    a.dispose()
  })

  it(name + ' looks behind either shoulder, even mid-step, then restores its ordinary watch', () => {
    const a = make()
    const head = a.root.getObjectByName('skull')!
    const eye = new Vector3(0, 1.65, 20)
    const period = a.clipLength('watch')
    a.root.userData.packFocus = true
    const start = pose(a, 'watch', .5)
    expect(watcherGaze(name, a.root, eye, 0)).not.toBeNull()
    for (const side of [-1, 1]) {
      for (const hurt of [0, side]) {
        a.root.userData.woundSide = hurt
        a.root.userData.watchYaw = side * 2.18
        same(pose(a, 'watch', 0), pose(a, 'watch', period))
        for (let f = 0; f < 36; f++) {
          a.setPose('watch', period * f / 36)
          const forward = head.getWorldDirection(new Vector3())
          expect(Math.atan2(forward.x, forward.z)).toBeCloseTo(side * 2.18, 6)
          expect(head.getWorldPosition(new Vector3()).x * side).toBeGreaterThan(.48)
          expect(watcherGaze(name, a.root, eye, 0)).toBeNull()
          expect(Math.abs(bounds(a.root).min.y)).toBeLessThan(.018)
          expect(a.root.matrix.equals(new Matrix4())).toBe(true)
        }
        a.root.userData.watchYaw = side * Math.PI
        a.setPose('watch', 0)
        const back = head.getWorldDirection(new Vector3())
        expect(Math.atan2(back.x, back.z)).toBeCloseTo(side * 2.62, 6)
      }
    }
    delete a.root.userData.woundSide
    delete a.root.userData.watchYaw
    same(start, pose(a, 'watch', .5))
    a.dispose()
  })
}

it('keeps the face, crest and snapping jaw in the level opening view and joins both ends of warn', () => {
  const name = 'animal.velociraptor'
  const a = getAsset(name, assetSpec(name).size, 0, 'breach')
  const { rows, near, far, fovDegrees } = NIGHT_PRINT
  const camera = new PerspectiveCamera(fovDegrees, 320 / rows, near, far)
  camera.position.set(0, 1.65, 2.5)
  camera.updateMatrixWorld()
  const skull = a.root.getObjectByName('skull') as Mesh
  const jaw = a.root.getObjectByName('mandible') as Mesh
  expect(a.clipLength('feint')).toBe(.5)
  same(pose(a, 'feint', 0), pose(a, 'warn', CLAW_WAIT.warnSeconds))
  const start = skull.getWorldPosition(new Vector3()).z
  const point = new Vector3()
  let low = 1, high = -1, closest = 0
  for (let f = 0; f <= 15; f += .25) {
    a.setPose('feint', f / 30)
    a.root.updateMatrixWorld(true)
    for (const part of [skull, jaw]) {
      const pos = part.geometry.getAttribute('position')
      for (let i = 0; i < pos.count; i++) {
        point.fromBufferAttribute(pos, i).applyMatrix4(part.matrixWorld)
        closest = Math.max(closest, point.z)
        point.project(camera)
        low = Math.min(low, point.y)
        high = Math.max(high, point.y)
      }
    }
    expect(a.root.matrix.equals(new Matrix4())).toBe(true)
    expect(Math.abs(bounds(a.root).min.y)).toBeLessThan(.018)
    if (f === 5) expect(jaw.rotation.x).toBeGreaterThan(1)
    if (f === 7) {
      expect(jaw.rotation.x).toBeLessThan(.04)
      expect(skull.getWorldPosition(point).z - start).toBeGreaterThan(.65)
    }
  }
  if (process.env.MEASURE) console.log('screen rows and lens clearance', 90 * (1 - high), 90 * (1 - low), 2.5 - closest)
  expect(low).toBeGreaterThan(-.98)
  expect(high).toBeLessThan(.98)
  expect(closest).toBeLessThan(1.7)
  same(pose(a, 'feint', .5), pose(a, 'warn', 0))
  same(pose(a, 'feint', 1), pose(a, 'warn', 0))
  a.dispose()
})
