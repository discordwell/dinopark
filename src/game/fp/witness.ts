/**
 * Lane/actors round two (the round-seven strangers: "two deaths heard not seen"; R108: a member of the
 * detail is seen only in the moment of taking a hit for you, the one time you see who was with you).
 * The hit lands where he steps in toward what struck, often behind you; for the hit's window the eye
 * is turned to him and back, as the death beat turns it to what killed you (death.ts). Only the
 * drawn eye turns: the rules' aim stays where you hold it.
 */
import type { FirstPersonView } from '../../contract/view.ts'
import { WITNESS } from '../../core/data/look.ts'
import { aimAt } from './death.ts'

const smooth = (t: number): number => {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}

/** The view with the eye turned toward the member falling for you, while he falls; the view as it is otherwise. */
export function witnessed(view: FirstPersonView): FirstPersonView {
  const ago = view.camera.hitSecondsAgo
  const member = view.intercept && view.entities.find((e) => e.key === view.intercept!.member)
  if (ago === null || !member) return view
  const share = ago < WITNESS.inSeconds ? smooth(ago / WITNESS.inSeconds) : 1 - smooth((ago - WITNESS.holdUntilSeconds) / WITNESS.outSeconds)
  if (share <= 0) return view
  const aim = aimAt(view.camera.at, member)
  const dyaw = Math.atan2(Math.sin(aim.yaw - view.camera.yaw), Math.cos(aim.yaw - view.camera.yaw))
  return { ...view, camera: { ...view.camera, yaw: view.camera.yaw + dyaw * share, pitch: view.camera.pitch + (aim.pitch - view.camera.pitch) * share } }
}
