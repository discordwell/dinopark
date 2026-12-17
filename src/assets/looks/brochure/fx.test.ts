import { Box3, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, Vector3, type Object3D } from 'three'
import { describe, expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { tracerDraw } from './fx-stock.ts'
import { lookStock, shadowPass } from './index.ts'

// Clip seconds in contract order, then triangles, draws and stencil triangles.
const budgets = [
  ['fx.muzzle', [0.115], 48, 1, 0],
  ['fx.tracer', [0.19], 36, 1, 0],
  ['fx.flare-glow', [2.4], 152, 3, 0],
  ['fx.spark', [0.61], 88, 1, 0],
  ['fx.blood', [0.56], 56, 1, 0],
  ['fx.dust', [1.46], 528, 2, 0],
  ['fx.stun', [0.43], 64, 1, 0],
  ['marker.team', [], 128, 1, 0],
  ['marker.incident', [], 350, 1, 0],
  ['marker.relay', [1, 1], 712, 2, 18],
] as const

function measure(root: Object3D) {
  let triangles = 0,
    calls = 0
  const box = new Box3(),
    matrix = new Matrix4(),
    p = new Vector3()
  root.updateMatrixWorld()
  root.traverseVisible((node) => {
    if (!(node instanceof Mesh)) return
    calls++
    const pos = node.geometry.getAttribute('position')
    const count = node instanceof InstancedMesh ? node.count : 1
    triangles += (count * pos.count) / 3
    for (let i = 0; i < count; i++) {
      if (node instanceof InstancedMesh) {
        node.getMatrixAt(i, matrix)
        matrix.premultiply(node.matrixWorld)
      } else matrix.copy(node.matrixWorld)
      for (let j = 0; j < pos.count; j++)
        box.expandByPoint(p.fromBufferAttribute(pos, j).applyMatrix4(matrix))
    }
  })
  return { triangles, calls, box }
}

for (const look of ['builder', 'breach'] as const)
  describe(look, () => {
    for (const [name, seconds, triangles, calls, shadow] of budgets) {
      it(name + ' fits its pivot and cost from the first tick to the last', () => {
        const spec = assetSpec(name),
          asset = getAsset(name, spec.size, 0, look)
        const [x, y, z] = spec.size,
          bottom = spec.pivot === 'centre' ? -y / 2 : 0
        const volume = new Box3(new Vector3(-x / 2, bottom, -z / 2), new Vector3(x / 2, bottom + y, z / 2))
        volume.expandByScalar(0.0001)
        expect(asset.clips).toEqual(spec.clips)
        expect(asset.clips.map(asset.clipLength)).toEqual(seconds)
        asset.root.traverse((o) => {
          if (o instanceof Mesh) expect(o.material).toBe(lookStock(look).stock)
        })
        for (const clip of asset.clips.length ? asset.clips : ['']) {
          const duration = asset.clipLength(clip)
          const frame = (u: number) => {
            if (clip) asset.setPose(clip, u * duration)
            return measure(asset.root)
          }
          const first = frame(0)
          if (process.env.FX_STATS) console.log(look, name, clip, first.triangles, first.calls)
          expect(first.triangles).toBeGreaterThan(0)
          expect(first.triangles).toBeLessThanOrEqual(triangles)
          expect(first.calls).toBe(calls)
          if (look === 'builder') {
            const pass = shadowPass([asset.root])
            expect(measure(pass.mesh).triangles).toBeLessThanOrEqual(shadow)
            pass.dispose()
          }
          for (let i = 0; i < (duration ? 32 : 1); i++) {
            const actual = frame(i / 32)
            expect(actual.calls).toBe(calls)
            expect(volume.containsBox(actual.box), JSON.stringify({ i, box: actual.box })).toBe(true)
          }
          if (clip === 'burn') expect(frame(1)).toEqual(first)
          else if (spec.pivot === 'centre') expect(frame(1).calls).toBe(0)
          expect(frame(0)).toEqual(first)
        }
        asset.dispose()
      })
    }
  })

it('starts the player streak beyond the flash without moving the hit', () => {
  const camera = new PerspectiveCamera(),
    aim = new Vector3(0.6, 0, -0.8)
  const from = new Vector3(24, 1.4, 36)
  const draw = tracerDraw()
  for (const distance of [1.4, 6, 9, 72]) {
    const end = from.clone().addScaledVector(aim, distance)
    const world = new Matrix4()
      .makeRotationY(Math.atan2(aim.x, aim.z))
      .scale(new Vector3().setScalar(distance / 6))
      .setPosition(from.clone().lerp(end, 0.5))
    camera.position.copy(from).setY(1.64)
    camera.updateMatrixWorld()
    const near = world.clone()
    draw(near, camera)
    const along = (z: number, m: Matrix4) => new Vector3(0, 0, z).applyMatrix4(m)
    expect(along(-3, near).distanceTo(from)).toBeCloseTo(1.08)
    expect(along(3, near).distanceTo(end)).toBeCloseTo(0)
    expect(new Vector3().setFromMatrixColumn(near, 0).length()).toBeLessThanOrEqual(0.4401)
    camera.position.x += 6
    camera.updateMatrixWorld()
    draw(world, camera)
    expect(along(-3, world).distanceTo(from)).toBeCloseTo(0)
    expect(along(3, world).distanceTo(end)).toBeCloseTo(0)
  }
})
