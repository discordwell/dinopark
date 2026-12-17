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

export type Outline = readonly (readonly [number, number])[]

// Die-cut paper and enamel layers, drawn face-on with +Z towards the reader.
export function stamp(m: Cut, shape: Outline, color: string, scale: number, z: number, back?: number) {
  const point = (i: number, depth: number): V => {
    const [x, y] = shape[i % shape.length]!
    return [x * scale, y * scale, depth]
  }
  for (let i = 0; i < shape.length; i++) {
    const a = point(i, z), b = point(i + 1, z)
    m.tri(color, [0, 0, z], a, b)
    if (back !== undefined) m.quad(color, a, b, point(i + 1, back), point(i, back))
  }
}

// Physical plates lie flat. The console is a fixed 45°/30° plan. Turn the
// printed face towards it, with a minimum type size like the plan's guests.
// Confine that change to the orthographic draw, never bounds, pivot or pose.
export function mapFace(m: Cut, width: number, pixels: number) {
  const face = m.finish(false)
  face.geometry.rotateX(-Math.PI / 2)
  if (!m.night) {
    const plan = new T.Matrix4().makeRotationY(Math.PI / 4).multiply(new T.Matrix4().makeRotationX(Math.PI / 3))
    const world = new T.Matrix4(), scale = new T.Vector3()
    face.onBeforeRender = (renderer, _, camera) => {
      if (!(camera instanceof T.OrthographicCamera)) return
      const metres = (camera.top - camera.bottom) / (camera.zoom * renderer.domElement.clientHeight)
      const k = Math.max(1, pixels * metres / width)
      world.copy(face.matrixWorld)
      face.matrixWorld.multiply(plan).scale(scale.set(k, 1, k))
    }
    face.onAfterRender = (_, __, camera) => {
      if (camera instanceof T.OrthographicCamera) face.matrixWorld.copy(world)
    }
  }
  return face
}
