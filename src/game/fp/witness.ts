/**
 * Lane/actors round two and three (R108: a member of the detail is seen only in the moment of taking a
 * hit for you; R123: a life is spent in front of you, one at a time). He steps in toward what struck,
 * often off to the side or behind you; for the scene (WITNESS) the drawn eye is turned to his face and
 * shoulders and back, as the death beat turns it to what killed you (death.ts). The scene's clock is the
 * rules' (`intercept.seconds`), so at 8 frames a second it is as long as at 60, and a later hit inside it
 * does not restart it.
 *
 * Round five, step 2 (the owner: "you don't see the security team unless they're taking a hit for you"): the
 * aim follows the eye. When his scene begins the player's own look is turned to him (`createWitness`, one turn
 * held for the next tick, as a turn of the mouse is), so when the eye is given back it is given back facing him
 * and the animal busy on him (R123: "time to shoot it, or run"), not where you looked before. The eye still
 * turns over WITNESS.inSeconds from where you looked; your own turns during the scene are kept on top.
 */
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView, FirstPersonView, Vec3 } from '../../contract/view.ts'
import { DEATH_BEAT, NIGHT_PRINT, WITNESS } from '../../core/data/look.ts'

const smooth = (t: number): number => {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}

/** The view with the eye turned toward the member spent for you, while his scene runs; the view as it is otherwise. */
/**
 * `from`: the yaw the eye turns in from (where you looked when the scene began, once the aim has been turned
 * to him); the view's own yaw when absent.
 */
export function witnessed(view: FirstPersonView, from?: number): FirstPersonView {
  const scene = view.intercept
  const member = scene && view.entities.find((e) => e.key === scene.member)
  if (!scene || !member) return view
  const s = scene.seconds
  const share = s < WITNESS.inSeconds ? smooth(s / WITNESS.inSeconds) : 1 - smooth((s - WITNESS.holdUntilSeconds) / WITNESS.outSeconds)
  if (share <= 0) return view
  const eye = drawnBack(view, member, scene.by, share)
  const { yaw, pitch } = toward(eye, member)
  const base = s < WITNESS.inSeconds && from !== undefined ? from : view.camera.yaw
  const dyaw = Math.atan2(Math.sin(yaw - base), Math.cos(yaw - base))
  return { ...view, camera: { ...view.camera, at: eye, yaw: base + dyaw * share, pitch: view.camera.pitch + (pitch - view.camera.pitch) * share } }
}

/** The yaw and pitch that put `aimHeight` of the member at the middle of the frame from `eye`. */
function toward(eye: Vec3, member: EntityView): { yaw: number; pitch: number } {
  const dx = member.at.x - eye.x
  const dz = member.at.z - eye.z
  const face = member.at.y + assetSpec(member.asset).size[1] * member.scale * WITNESS.aimHeight
  return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(face - eye.y, Math.max(0.3, Math.hypot(dx, dz))) }
}

/**
 * Round five, step 2: the screen's witness. Each frame it draws `witnessed`, and on the first frame of a member's
 * scene it asks `turn` (the screen's held input) to turn your look by the angle to him, so the rules' aim faces
 * him from the next tick (and down to him, so he and what is on him stand clear of the hands after); the eye
 * still comes round from where you looked.
 */
export function createWitness(turn: (yawDelta: number, pitchDelta: number) => void): (view: FirstPersonView) => FirstPersonView {
  let scene: { member: string; from: number } | null = null
  return (view) => {
    const now = view.intercept
    const member = now && view.entities.find((e) => e.key === now.member)
    if (!now || !member) {
      scene = null
      return view
    }
    if (scene?.member !== now.member) {
      scene = { member: now.member, from: view.camera.yaw }
      const { yaw, pitch } = toward(view.camera.at, member)
      const delta = Math.atan2(Math.sin(yaw - view.camera.yaw), Math.cos(yaw - view.camera.yaw))
      if (now.seconds < WITNESS.holdUntilSeconds) turn(delta, pitch - view.camera.pitch)
    }
    return witnessed(view, scene.from)
  }
}

/**
 * A large one that struck from arm's length is a wall in front of the eye (a triceratops at 0.7 m, found
 * on the built page): the eye is drawn back from the member along his line to you, by `share`, until the
 * animal fits the frame as the death beat fits it (DEATH_BEAT.fill, death.ts thrownTo).
 */
function drawnBack(view: FirstPersonView, member: EntityView, by: string | null, share: number): Vec3 {
  const eye = view.camera.at
  const animal = by === null ? undefined : view.entities.find((e) => e.key === by)
  if (!animal) return eye
  const height = assetSpec(animal.asset).size[1] * animal.scale
  const need = height / DEATH_BEAT.fill / (2 * Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360))
  const short = need - Math.hypot(animal.at.x - eye.x, animal.at.z - eye.z)
  const dx = eye.x - member.at.x
  const dz = eye.z - member.at.z
  const d = Math.hypot(dx, dz)
  if (short <= 0 || d < 1e-6) return eye
  return { x: eye.x + (dx / d) * short * share, y: eye.y, z: eye.z + (dz / d) * short * share }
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
