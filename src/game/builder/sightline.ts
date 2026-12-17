/** Unit `park-screens`. What stands between the plan's camera and a point on the ground. */
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView } from '../../contract/view.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { SCREEN_RIGHT, SCREEN_UP } from '../../gfx/rigs/iso.ts'

const TAN_PITCH = Math.tan((PLAN_LOOK.iso.pitchDegrees * Math.PI) / 180)

/**
 * Whether `e` hides what stands at `at` from the iso camera: it is taller than `tallerThan`, its crown
 * reaches across the point (give or take `across` metres), and it stands on the camera's side of it, near
 * enough that its top rises over the point on screen.
 */
export function hides(e: EntityView, at: { readonly x: number; readonly z: number }, clear: { readonly across: number; readonly tallerThan: number }): boolean {
  const [wide, tall] = assetSpec(e.asset).size
  const height = tall * e.scale
  if (height <= clear.tallerThan) return false
  const dx = e.at.x - at.x
  const dz = e.at.z - at.z
  const crown = (wide * e.scale) / 2
  // Ground metres toward the camera (down the screen), and across the screen.
  const toward = -(dx * SCREEN_UP.x + dz * SCREEN_UP.z)
  const side = Math.abs(dx * SCREEN_RIGHT.x + dz * SCREEN_RIGHT.z)
  return side < crown + clear.across && toward > -crown && toward < height / TAN_PITCH
}
