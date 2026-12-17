import * as T from 'three'
import { Cut, arc, instance, type V } from './ink.ts'

// A shot, hit or charge may only be submitted on its event tick. Always start
// with a readable pose. Keep the root free for the entity layer's yaw and scale.
export function effect(
  parts: T.Object3D[],
  clip: string,
  seconds: number,
  pose: (fraction: number) => void,
) {
  const root = new T.Group(), cloud = new T.Group()
  root.add(cloud)
  cloud.add(...parts)
  const model = instance(root, { [clip]: seconds }, (name, t) => {
    const u = Math.max(0, t / seconds)
    const active = name === clip && (clip === 'burn' || u < 1)
    cloud.visible = active
    cloud.scale.setScalar(active ? 1 : 0)
    pose(active ? u % 1 : 0)
  })
  model.setPose(clip, 0)
  return model
}

// One draw per kind of fleck. No lifetime buffers, textures or frame history.
export function flecks(cut: Cut, count: number, move: (part: T.Object3D, i: number, u: number) => void) {
  const mesh = new T.InstancedMesh(cut.finish(false).geometry, cut.press.stock, count)
  const part = new T.Object3D()
  function pose(u: number) {
    for (let i = 0; i < count; i++) {
      move(part, i, u)
      part.updateMatrix()
      mesh.setMatrixAt(i, part.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.boundingBox = null
    mesh.computeBoundingSphere()
  }
  return { mesh, pose }
}

// A kite in section, with its long axis along local Y. It needs a side
// view too, e.g. when the player turns across the shower.
export function kite(m: Cut, front: string, back = front) {
  const point = (i: number): V => {
    const [x, z] = arc(i, 4)
    return [x, 0.24, z]
  }
  for (let i = 0; i < 4; i++) {
    const a = point(i), b = point(i + 1)
    m.tri(front, a, b, [0, 1, 0])
    m.tri(back, b, a, [0, -1, 0])
  }
}
