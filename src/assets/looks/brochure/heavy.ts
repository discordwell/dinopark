import { BufferGeometry, Float32BufferAttribute, Mesh, MathUtils, type Object3D, type Vector3 } from 'three'
import { fpLengths } from '../../firstperson/pose.ts'
import { instance, type Press } from './ink.ts'
import { carry } from './equipment.ts'

/** No model or draw in the builder. Retain the catalogue pivot and clip contract. */
export function nightOnly(press: Press, lengths: Record<string,number> = {}) {
  const point = new BufferGeometry()
  point.setAttribute('position',new Float32BufferAttribute([0,0,0],3))
  const root = new Mesh(point,press.stock)
  root.visible = false
  return instance(root,lengths)
}

// Roll the loading port towards the supporting hand. The rifle's
// opposite roll would hide the single shell behind the player's cuff.
export function carryHeavy(gun: Object3D, clip: string, t: number) {
  carry(gun,clip,t)
  if (clip !== 'reload') return
  const lift = Math.sin(Math.PI * MathUtils.clamp(t/fpLengths.reload,0,1)) ** 2
  gun.rotation.set(-.13+.08*lift,.3+.47*lift,-.11+.69*lift,'YXZ')
  gun.position.set(.186,-.184+.031*lift,-.525-.068*lift)
}

// The left hand lifts one shell into the open tray and pushes it home.
// Both meshes seek this same position in receiver space.
export function loadShell(out: Vector3, t: number) {
  const u = t / fpLengths.reload
  const lift = MathUtils.smoothstep(u,.19,.52)
  const seat = MathUtils.smoothstep(u,.52,.74)
  const slide = MathUtils.smoothstep(u,.74,.84)
  return out.set(-.32*(1-lift),-.32+.51*lift-.126*seat,-.07-.068*lift-.127*slide)
}

export function supportHeavy(out: Vector3, t: number, loading: boolean) {
  if (!loading) return out.set(-.043,-.033,-.384)
  const u = t / fpLengths.reload
  const reach = MathUtils.smoothstep(u,0,.19) - MathUtils.smoothstep(u,.76,1)
  loadShell(out,t)
  out.x -= .067
  out.y += .009
  out.z -= .025
  out.x = MathUtils.lerp(-.043,out.x,reach)
  out.y = MathUtils.lerp(-.033,out.y,reach)
  out.z = MathUtils.lerp(-.384,out.z,reach)
  return out
}
