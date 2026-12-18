/**
 * Lane/actors round two and three (R108: a member of the detail is seen only in the moment of taking a
 * hit for you; R123: a life is spent in front of you, one at a time). He steps in toward what struck,
 * often off to the side or behind you; for the scene (WITNESS) the drawn eye is turned to his face and
 * shoulders and back, as the death beat turns it to what killed you (death.ts). Only the drawn eye
 * turns: the rules' aim stays where you hold it. The scene's clock is the rules' (`intercept.seconds`),
 * so at 8 frames a second it is as long as at 60, and a later hit inside it does not restart it.
 */
import { assetSpec } from '../../contract/asset-names.ts'
import type { FirstPersonView } from '../../contract/view.ts'
import { WITNESS } from '../../core/data/look.ts'

const smooth = (t: number): number => {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}

/** The view with the eye turned toward the member spent for you, while his scene runs; the view as it is otherwise. */
export function witnessed(view: FirstPersonView): FirstPersonView {
  const scene = view.intercept
  const member = scene && view.entities.find((e) => e.key === scene.member)
  if (!scene || !member) return view
  const s = scene.seconds
  const share = s < WITNESS.inSeconds ? smooth(s / WITNESS.inSeconds) : 1 - smooth((s - WITNESS.holdUntilSeconds) / WITNESS.outSeconds)
  if (share <= 0) return view
  const eye = view.camera.at
  const dx = member.at.x - eye.x
  const dz = member.at.z - eye.z
  const face = member.at.y + assetSpec(member.asset).size[1] * member.scale * WITNESS.aimHeight
  const yaw = Math.atan2(-dx, -dz)
  const pitch = Math.atan2(face - eye.y, Math.max(0.3, Math.hypot(dx, dz)))
  const dyaw = Math.atan2(Math.sin(yaw - view.camera.yaw), Math.cos(yaw - view.camera.yaw))
  return { ...view, camera: { ...view.camera, yaw: view.camera.yaw + dyaw * share, pitch: view.camera.pitch + (pitch - view.camera.pitch) * share } }
}

/** R123: the share of his death clip played `seconds` into the scene (WITNESS.fall). */
export function fallShare(seconds: number): number {
  const keys = WITNESS.fall
  if (seconds <= keys[0]![0]) return keys[0]![1]
  for (let i = 1; i < keys.length; i++) {
    const [t1, s1] = keys[i]!
    const [t0, s0] = keys[i - 1]!
    if (seconds <= t1) return s0 + ((s1 - s0) * (seconds - t0)) / (t1 - t0)
  }
  return keys[keys.length - 1]![1]
}
