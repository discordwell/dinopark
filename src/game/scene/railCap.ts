/**
 * Look round twenty-six, step 1: the rails' caps (src/core/view/railCaps.ts) as one merged mesh, a pale strip along each
 * cap and a post from the ground to it at each end (a bank's every RAIL_CAP.waterPosts metres), unlit by the lamps: the light you carry caught by the paint,
 * RAIL_CAP.value grey within RAIL_CAP.from metres of the eye and gone by RAIL_CAP.by, then inked and fogged by the
 * night's print as every unlit material is (night.ts).
 */
import * as T from 'three'
import type { GatePost, RailCap } from '../../contract/view.ts'
import { RAIL_CAP } from '../../core/data/look.ts'
import { merge } from './kerb.ts'

/** The name the look tools take it out by (fpScreen.ts __fpHideNear). */
export const RAIL_CAP_NAME = 'look.railCap'

export function createRailCap(caps: readonly RailCap[]): T.Mesh | null {
  if (caps.length === 0) return null
  const box = new T.BoxGeometry(1, 1, 1)
  const parts: T.BufferGeometry[] = []
  const m = new T.Matrix4()
  const q = new T.Quaternion()
  const up = new T.Vector3(0, 1, 0)
  const add = (x: number, y: number, z: number, turn: number, sx: number, sy: number, sz: number) => {
    m.compose(new T.Vector3(x, y, z), q.setFromAxisAngle(up, turn), new T.Vector3(sx, sy, sz))
    parts.push(box.clone().applyMatrix4(m))
  }
  for (const { a, b, y, across, posts, foot = 0 } of caps) {
    const length = Math.hypot(b.x - a.x, b.z - a.z)
    const turn = Math.atan2(b.x - a.x, b.z - a.z)
    add((a.x + b.x) / 2, foot + y, (a.z + b.z) / 2, turn, across, RAIL_CAP.thick, length + RAIL_CAP.post)
    // Look round twenty-seven (RAIL_CAP.waterPosts): a bank's cap sits on posts along it, not only at its ends.
    const n = posts === undefined ? 1 : Math.max(1, Math.round(length / posts))
    for (let i = 0; i <= n; i++) add(a.x + ((b.x - a.x) * i) / n, foot + y / 2, a.z + ((b.z - a.z) * i) / n, turn, across, y + RAIL_CAP.thick / 2, RAIL_CAP.post)
  }
  box.dispose()
  const merged = merge(parts)
  for (const p of parts) p.dispose()
  const v = RAIL_CAP.value
  const material = new T.MeshBasicMaterial({ color: new T.Color(v, v, v) })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying vec3 railWorld;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  railWorld = (modelMatrix * vec4(transformed, 1.)).xyz;')}`
    shader.fragmentShader = `varying vec3 railWorld;\n${shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n  diffuseColor.rgb *= 1. - smoothstep(${RAIL_CAP.from.toFixed(2)}, ${RAIL_CAP.by.toFixed(2)}, distance(railWorld, cameraPosition));`)}`
  }
  material.customProgramCacheKey = () => RAIL_CAP_NAME
  const mesh = new T.Mesh(merged, material)
  mesh.name = RAIL_CAP_NAME
  return mesh
}

/** The name the fences' wire and the gates' posts go by (R213, R214). */
export const FENCE_WIRE_NAME = 'look.fenceWire'

/**
 * R213 (the coordinating session's, 2026-12-21): the fence's own wire under each cap that carries one (RailCap.wire), a
 * sheet from the ground to the cap drawn only on its wires: a diamond mesh (`mesh`) or level strands (`strands`),
 * RAIL_CAP.wire.pitch apart, each RAIL_CAP.wire.width wide and never thinner than a pixel, in the light you carry
 * (RAIL_CAP.wire.value near, gone by RAIL_CAP.wire.by). R214: and each gate's posts in a ground's fence
 * (RAIL_CAP.gatePost), tall, in the cap's paint, each with its lamp lit at its top. Null when there is neither.
 */
export function createFenceWire(caps: readonly RailCap[], posts: readonly GatePost[]): T.Group | null {
  const wired = caps.filter((c) => c.wire !== undefined)
  if (wired.length === 0 && posts.length === 0) return null
  const group = new T.Group()
  group.name = FENCE_WIRE_NAME
  const W = RAIL_CAP.wire
  for (const kind of ['mesh', 'strands'] as const) {
    const these = wired.filter((c) => c.wire === kind)
    if (these.length === 0) continue
    const position: number[] = []
    const uv: number[] = []
    for (const { a, b, y, foot = 0 } of these) {
      const length = Math.hypot(b.x - a.x, b.z - a.z)
      const corner = (t: number, h: number) => {
        position.push(a.x + (b.x - a.x) * t, foot + h, a.z + (b.z - a.z) * t)
        uv.push(length * t, h)
      }
      // Two triangles from the ground to the cap.
      for (const [t, h] of [[0, 0], [1, 0], [1, y], [0, 0], [1, y], [0, y]] as const) corner(t, h)
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    const v = W.value
    const material = new T.MeshBasicMaterial({ color: new T.Color(v, v, v), side: T.DoubleSide })
    const lines = kind === 'mesh'
      ? 'vec2 g = vec2(fenceUv.x + fenceUv.y, fenceUv.x - fenceUv.y) / pitch;'
      : 'vec2 g = vec2(fenceUv.y / pitch, 0.5);'
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = `varying vec3 fenceWorld;\nvarying vec2 fenceUv;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  fenceWorld = (modelMatrix * vec4(transformed, 1.)).xyz;\n  fenceUv = uv;')}`
      shader.fragmentShader = `varying vec3 fenceWorld;\nvarying vec2 fenceUv;\n${shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  float pitch = ${W.pitch.toFixed(3)};
  ${lines}
  vec2 off = min(fract(g), 1. - fract(g));
  vec2 pixel = max(fwidth(g), vec2(1e-4));
  vec2 half_ = max(vec2(${(W.width / 2 / W.pitch).toFixed(4)}), pixel * .5);
  float on = max(step(off.x, half_.x), ${kind === 'mesh' ? 'step(off.y, half_.y)' : '0.'});
  if (on < .5) discard;
  diffuseColor.rgb *= 1. - smoothstep(${W.from.toFixed(2)}, ${W.by.toFixed(2)}, distance(fenceWorld, cameraPosition));`)}`
    }
    material.customProgramCacheKey = () => `${FENCE_WIRE_NAME}:${kind}`
    const mesh = new T.Mesh(geometry, material)
    mesh.name = `${FENCE_WIRE_NAME}:${kind}`
    group.add(mesh)
  }
  if (posts.length > 0) {
    const P = RAIL_CAP.gatePost
    const box = new T.BoxGeometry(1, 1, 1)
    const stems: T.BufferGeometry[] = []
    const lamps: T.BufferGeometry[] = []
    const m = new T.Matrix4()
    for (const { x, z, y = 0 } of posts) {
      stems.push(box.clone().applyMatrix4(m.makeScale(P.width, P.height, P.width).setPosition(x, y + P.height / 2, z)))
      lamps.push(box.clone().applyMatrix4(m.makeScale(P.lamp, P.lamp, P.lamp).setPosition(x, y + P.height + P.lamp / 2, z)))
    }
    box.dispose()
    const v = RAIL_CAP.value
    const stem = new T.Mesh(merge(stems), new T.MeshBasicMaterial({ color: new T.Color(v, v, v) }))
    stem.name = `${FENCE_WIRE_NAME}:post`
    const lamp = new T.Mesh(merge(lamps), new T.MeshBasicMaterial({ color: new T.Color(P.lampColour) }))
    lamp.name = `${FENCE_WIRE_NAME}:lamp`
    for (const g of [...stems, ...lamps]) g.dispose()
    group.add(stem, lamp)
  }
  return group
}
