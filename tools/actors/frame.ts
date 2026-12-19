// Where an actor stands on the night's 320 x 180 print, read in Node from the first-person view (lane/actors round nine's
// tools: stuck.ts, strikes.ts, downs.ts). Occlusion is by the rules' sight-blocking colliders only (buildings, fences);
// trees and props that block no sight are not counted.
import type { BreachAct } from '../../src/contract/game.ts'
import type { EntityView, FirstPersonView } from '../../src/contract/view.ts'
import { EYES, NIGHT_PRINT } from '../../src/core/data/look.ts'
import { litAt, sightMetres } from '../../src/core/breach/sight.ts'
import { lineOfSight } from '../../src/core/geom/ray.ts'
import { levelColliders } from '../../src/level/geometry.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { eyeTone, facesYou } from '../../src/game/fp/eyes.ts'

export const W = 320
export const H = 180
type Species = keyof typeof EYES.assets

/** A world point on the print (pixels, y down, `d` metres ahead), or null behind the eye or outside the frame. Three's camera: yaw about +Y, looking down -Z at yaw 0. */
export function project(view: FirstPersonView, x: number, y: number, z: number): { u: number; v: number; d: number } | null {
  const c = view.camera
  const f = H / 2 / Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360)
  const dx = x - c.at.x
  const dy = y - c.at.y
  const dz = z - c.at.z
  const cy = Math.cos(c.yaw)
  const sy = Math.sin(c.yaw)
  const rx = cy * dx - sy * dz
  const rz0 = sy * dx + cy * dz
  const cp = Math.cos(c.pitch)
  const sp = Math.sin(c.pitch)
  const ry = cp * dy + sp * rz0
  const rz = -sp * dy + cp * rz0
  const ahead = -rz
  if (ahead < 0.05) return null
  const u = W / 2 + (f * rx) / ahead
  const v = H / 2 - (f * ry) / ahead
  return u < 0 || u >= W || v < 0 || v >= H ? null : { u, v, d: ahead }
}

/** Its head as the screen reads the eyes from (EYES.assets' warn point), in the world. */
export function headOf(e: EntityView): { x: number; y: number; z: number } {
  const [, y, z] = EYES.assets[e.asset as Species].warn
  return { x: e.at.x + Math.sin(e.facing) * z * e.scale, y: e.at.y + y * e.scale, z: e.at.z + Math.cos(e.facing) * z * e.scale }
}

export interface Look {
  /** Its head inside the print, nearer than the far plane, nothing sight-blocking between. */
  readonly frame: boolean
  /** As `frame`, and the screen draws its pair (eyes.ts eyeTone). */
  readonly tell: boolean
  /** Nothing sight-blocking between, within your sight's reach or the far plane: had you turned to it. */
  readonly could: boolean
  /** Its pair as drawn on the print, when `tell`. */
  readonly at: { u: number; v: number } | null
}

const NONE: Look = { frame: false, tell: false, could: false, at: null }

export function lookAt(state: BreachAct, key: string, view: FirstPersonView = breachView(state, [])): Look {
  const e = view.entities.find((x) => x.key === key)
  if (!e || !(e.asset in EYES.assets)) return NONE
  const head = headOf(e)
  const p = state.breach.player
  const clear = lineOfSight(levelColliders(state.level), p.at, { x: e.at.x, z: e.at.z })
  const gap = Math.hypot(p.at.x - e.at.x, p.at.z - e.at.z)
  const on = project(view, head.x, head.y, head.z)
  const frame = on !== null && on.d < NIGHT_PRINT.far && clear
  const kind = view.glints.find((g) => g.key === key)?.kind
  const tell = frame && eyeTone(e, kind, facesYou(e, p.at), gap) !== null
  return { frame, tell, could: clear && gap <= Math.max(sightMetres(p, litAt(state.level, p.at)), NIGHT_PRINT.far), at: tell && on ? { u: on.u, v: on.v } : null }
}

export const median = (xs: readonly number[]): number => {
  if (xs.length === 0) return NaN
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2
}
