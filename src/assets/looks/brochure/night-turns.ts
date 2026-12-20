import { Euler, Quaternion, Vector3, type Group, type Mesh } from 'three'
import { PI } from './ink.ts'
import { ease } from './motion.ts'
import type { Runner } from './runners.ts'
import type { PackPose } from './second-fight.ts'

const up = new Vector3(0, 1, 0)
const limit = 5 * PI / 6

// The neck is part of the breast cut. Turn its rings about the base
// of the rising arc, carrying the short spines along with the skin.
// Reuse the wrist solver's bind attributes. The jaw rides the socket.
export function glance(d: Runner, chest: Mesh, skull: Mesh, tail: Mesh,
  bend: (angle: number) => void) {
  const q = new Quaternion(), angles = new Euler()
  const rest = new Quaternion()
  return (yaw: number, weight: number, hurt: number) => {
    if (!weight) {
      bend(0)
      return
    }
    const bearing = Math.max(-limit, Math.min(limit, yaw))
    const aim = Math.atan2(Math.sin(bearing) / d.scale[0], Math.cos(bearing) / d.scale[2])
    const shoulder = .23 * aim * weight
    const neck = .42 * aim * weight
    const back = ease(Math.abs(aim) / limit) * weight
    rest.multiplyQuaternions(chest.quaternion, skull.quaternion)
    // Leave the hips, stride and tail on the line of flight.
    tail.quaternion.premultiply(chest.quaternion)
    chest.rotation.x -= (hurt ? .005 : .17) * back
    chest.quaternion.premultiply(q.setFromAxisAngle(up, shoulder))
    tail.quaternion.premultiply(q.copy(chest.quaternion).invert())
    bend(neck)
    skull.position.z -= .61
    skull.position.applyAxisAngle(up, neck)
    skull.position.z += .61
    rest.slerp(q.setFromEuler(angles.set(hurt ? -.195 : -.065, aim, -.51 * hurt - .08 * shoulder, 'YXZ')), weight)
    skull.quaternion.copy(chest.quaternion).invert().multiply(rest)
  }
}

// The turn begins in focused watch(0) and ends on the actual travelling
// step. Both endpoints include the limp, if any. The pelvis goes first.
export function leave(d: Runner, f: number, side: number, hurt: number): PackPose {
  const at = (start: number, end: number) => ease((f - start) / (end - start))
  const lean = at(0, 5) - at(13, 22)
  const pitch = -.17 + .68 * Math.abs(hurt) + (hurt ? -.12 : .14) * lean
  return {
    pivot: side * PI * at(1, 22),
    centre: [side * .068 * lean, d.hip - .135 * Math.abs(hurt) - .074 * lean, -.102],
    chest: [pitch, 0, -.095 * side * lean],
    skull: [-pitch - .05, 0, -.56 * hurt],
    tail: [-pitch + .13 * Math.sin(-.6) - (.79 - .13 * lean) * Math.abs(hurt), .5 * Math.sin(-.4) - side * (.48 * lean + .54 * (at(13, 18) - at(18, 24))), 0],
    gap: .21 + .14 * Math.abs(hurt), spread: .18 + .42 * lean, beat: .21 * side * lean,
    settle: at(17, 24),
    foot: s => ({ reach: s * .139, lift: 0, pitch: 0 }),
  }
}

// Four short steps. Each foot stays at a fixed mark during the other
// foot's swing. Transform its mark into the turning hip frame before IK.
export function turnFoot(f: number, pivot: number, side: number, s: number, hip: Group,
  ankle: Group, reach: number, lift: number, pitch: number, solve: (z: number, drop: number) => void) {
  // The minus foot must be down for the plus foot to swing into walk(0).
  const first = s < 0
  const a = ease((f - (first ? 0 : 6)) / 6)
  const b = ease((f - (first ? 12 : 18)) / 6)
  const mid = side * (first ? 1.04 : 2.1)
  const step = mid * a + (side * PI - mid) * b
  const swing = (Math.sin(PI * a) + Math.sin(PI * b)) * Math.min(1, Math.abs(side) * 2)
  const z = (s * .139 - .102) * (1 - a) + (hip.position.z + reach) * b
  const x = s * (.183 + .082 * swing) + (hip.position.x - s * .183) * b
  const angle = step - pivot
  const dx = x * Math.cos(angle) + z * Math.sin(angle) - hip.position.x
  const drop = hip.position.y - .2 - .157 * swing - lift
  solve(z * Math.cos(angle) - x * Math.sin(angle) - hip.position.z, Math.hypot(drop, dx))
  hip.rotation.set(hip.rotation.x, 0, Math.atan2(dx, drop), 'ZXY')
  // Keep toes level in the fixed frame, including through the pivot.
  ankle.quaternion.multiplyQuaternions(hip.quaternion, ankle.parent!.quaternion).invert()
    .multiply(new Quaternion().setFromEuler(new Euler(pitch + .19 * swing, angle, 0, 'YXZ')))
}
