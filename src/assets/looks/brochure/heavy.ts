import { MathUtils, type Object3D, type Vector3 } from 'three'
import { fpLengths } from '../../firstperson/pose.ts'
import { carry } from './equipment.ts'

// Roll the loading port towards the supporting hand. The rifle's
// opposite roll would hide the single shell behind the player's cuff.
export function carryHeavy(gun: Object3D, clip: string, t: number) {
  carry(gun, clip, t)
  if (clip !== 'reload') return
  const lift = Math.sin(Math.PI * MathUtils.clamp(t / fpLengths.reload, 0, 1)) ** 2
  gun.rotation.set(-0.13 + 0.08 * lift, 0.3 + 0.47 * lift, -0.11 + 0.69 * lift, 'YXZ')
  gun.position.set(0.186, -0.184 + 0.031 * lift, -0.525 - 0.068 * lift)
}

// The left hand lifts one shell into the open tray and pushes it home.
// Both meshes seek this same position in receiver space.
export function loadShell(out: Vector3, t: number) {
  const u = t / fpLengths.reload
  const lift = MathUtils.smoothstep(u, 0.19, 0.52)
  const seat = MathUtils.smoothstep(u, 0.52, 0.74)
  const slide = MathUtils.smoothstep(u, 0.74, 0.84)
  return out.set(-0.32 * (1 - lift), -0.32 + 0.51 * lift - 0.126 * seat, -0.07 - 0.068 * lift - 0.127 * slide)
}

export function supportHeavy(out: Vector3, t: number, loading: boolean) {
  if (!loading) return out.set(-0.043, -0.033, -0.384)
  const u = t / fpLengths.reload
  const reach = MathUtils.smoothstep(u, 0, 0.19) - MathUtils.smoothstep(u, 0.76, 1)
  loadShell(out, t)
  out.x -= 0.067
  out.y += 0.009
  out.z -= 0.025
  out.x = MathUtils.lerp(-0.043, out.x, reach)
  out.y = MathUtils.lerp(-0.033, out.y, reach)
  out.z = MathUtils.lerp(-0.384, out.z, reach)
  return out
}
