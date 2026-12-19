/**
 * Look round twenty-six, step 1: the rails' caps (src/core/view/railCaps.ts) as one merged mesh, a pale strip along each
 * cap and a post from the ground to it at each end (a bank's every RAIL_CAP.waterPosts metres), unlit by the lamps: the light you carry caught by the paint,
 * RAIL_CAP.value grey within RAIL_CAP.from metres of the eye and gone by RAIL_CAP.by, then inked and fogged by the
 * night's print as every unlit material is (night.ts).
 */
import * as T from 'three'
import type { RailCap } from '../../contract/view.ts'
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
  for (const { a, b, y, across, posts } of caps) {
    const length = Math.hypot(b.x - a.x, b.z - a.z)
    const turn = Math.atan2(b.x - a.x, b.z - a.z)
    add((a.x + b.x) / 2, y, (a.z + b.z) / 2, turn, across, RAIL_CAP.thick, length + RAIL_CAP.post)
    // Look round twenty-seven (RAIL_CAP.waterPosts): a bank's cap sits on posts along it, not only at its ends.
    const n = posts === undefined ? 1 : Math.max(1, Math.round(length / posts))
    for (let i = 0; i <= n; i++) add(a.x + ((b.x - a.x) * i) / n, y / 2, a.z + ((b.z - a.z) * i) / n, turn, across, y + RAIL_CAP.thick / 2, RAIL_CAP.post)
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
