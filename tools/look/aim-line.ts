// Usage: node tools/look/aim-line.ts [--sizes 1280x800,844x390] [--metres 1.5,5,15,40] [--before]
// Look round twenty-three, step 1 (stranger Q's finding 10: "hits land low and left of the dot"): where the round's ray
// meets a still target against where the sight's centre is drawn, in print pixels. The camera is the night's own
// (fpScreen's rig, NIGHT_PRINT's field, the print's columns for the window), posed as fpScreen poses it from the view's
// eye (src/game/fp/eye.ts; --before: the shared rig as it was posed until round twenty-three); the ray is the rules' (shot.ts: from the eye at PLAYER.eyeHeight along the yaw and pitch). The sight is drawn
// at the print's middle (hud.ts .cross; tools/look/aim-frames.ts checks the page). Each row: the window, the pose, the
// target's distance, and the ray's point at that distance as drawn, right and down of the sight in print pixels.
// Poses: standing where a step's bob is at rest and at its height, after a turn (any yaw: the rig takes the view's), and
// 0.05 to 0.40 s after a bite (the rig's hit shake).
import * as T from 'three'
import { PLAYER } from '../../src/core/data/breach.ts'
import { forward } from '../../src/core/geom/vec2.ts'
import { NIGHT_PRINT } from '../../src/core/data/look.ts'
import { createNightEye } from '../../src/game/fp/eye.ts'
import { createFirstPersonRig } from '../../src/gfx/rigs/firstPerson.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const sizes = flag('--sizes', '1280x800,844x390').split(',').map((s) => s.split('x').map(Number) as [number, number])
const metres = flag('--metres', '1.5,5,15,40').split(',').map(Number)
const before = args.includes('--before')

interface Pose { readonly name: string; readonly yaw: number; readonly pitch: number; readonly walked: number; readonly bitten: number | null }
const stride = 0.75
const poses: Pose[] = [
  { name: 'standing, step at rest', yaw: 0, pitch: 0, walked: 0, bitten: null },
  { name: 'standing, step at its height', yaw: 0, pitch: 0, walked: stride / 2, bitten: null },
  { name: 'standing, a quarter step', yaw: 0, pitch: 0, walked: stride / 4, bitten: null },
  { name: 'standing, three quarters', yaw: 0, pitch: 0, walked: (3 * stride) / 4 + stride, bitten: null },
  { name: 'after a turn of 137 deg', yaw: (137 * Math.PI) / 180, pitch: 0, walked: stride / 4, bitten: null },
  { name: 'looking 10 deg down', yaw: 0, pitch: (-10 * Math.PI) / 180, walked: stride / 2, bitten: null },
  ...[0.05, 0.1, 0.2, 0.3, 0.4].map((s) => ({ name: `bitten ${s.toFixed(2)} s ago`, yaw: 0, pitch: 0, walked: 0, bitten: s })),
]

console.log('window    pose                            metres  right  down   (print px of the ray\'s point from the sight)')
for (const [w, h] of sizes) {
  const rows = NIGHT_PRINT.rows
  const cols = Math.max(1, Math.round((rows * w) / h))
  for (const pose of poses) {
    const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, w / h, NIGHT_PRINT.near, NIGHT_PRINT.far)
    const at = { x: 3, z: -7 }
    if (before) {
      // As fpScreen posed the camera before round twenty-three: the shared rig's default bob, and its shake on a bite.
      const rig = createFirstPersonRig(camera)
      if (pose.bitten !== null) rig.hit(10 - pose.bitten)
      rig.frame({ x: at.x, z: at.z, yaw: pose.yaw, pitch: pose.pitch, eyeHeight: PLAYER.eyeHeight }, pose.walked, 10)
    } else {
      createNightEye(camera)({ at: { x: at.x, y: PLAYER.eyeHeight, z: at.z }, yaw: pose.yaw, pitch: pose.pitch, fovDegrees: NIGHT_PRINT.fovDegrees, walked: pose.walked, hitSecondsAgo: pose.bitten })
    }
    for (const d of metres) {
      const f = forward(pose.yaw)
      // The rules' ray (shot.ts shotMeets): from the eye along the yaw and pitch, d metres along the ground.
      const p = new T.Vector3(at.x + f.x * d, PLAYER.eyeHeight + Math.tan(pose.pitch) * d, at.z + f.z * d).project(camera)
      const x = ((p.x + 1) / 2) * cols - cols / 2
      const y = ((1 - p.y) / 2) * rows - rows / 2
      console.log(`${`${w}x${h}`.padEnd(9)} ${pose.name.padEnd(31)} ${String(d).padStart(6)} ${x.toFixed(2).padStart(6)} ${y.toFixed(2).padStart(6)}`)
    }
  }
}
