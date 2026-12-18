/**
 * Lane/actors round two and three (R108: a member of the detail is seen only in the moment of taking a
 * hit for you; R123: a life is spent in front of you, one at a time). He steps in toward what struck,
 * often off to the side or behind you. The scene's clock is the rules' (`intercept.seconds`), so at 8 frames
 * a second it is as long as at 60, and a later hit inside it does not restart it.
 *
 * Round eight (R132 (2): "The game cut to each as they died, with no hands on screen. I took each cut for my
 * own death"): the view stays the player's own. Until now the drawn eye was taken for the scene: thrown back
 * from him as the death beat throws it back from what kills you (death.ts), held on his face for two seconds
 * whatever the mouse did, then turned away again, with the hands sunk out of the frame. Now nothing draws the
 * eye anywhere the player's own look is not. When he falls inside the middle of what you look at
 * (WITNESS.inViewDegrees) nothing turns: he runs in from your side into it (actors.ts stepIn). When he falls
 * off it, behind you at a relay with the pack at your back, your own look is turned to him as a shout at your
 * shoulder turns a person: a turn of the aim, fed to the rules a share each frame over WITNESS's turn time, so
 * the frame drawn is always the rules' own eye, your hands and rifle in it, and every move of the mouse counts
 * from the first frame. Nothing is turned back: when the turn is done you face him and what is on him (R123:
 * "time to shoot it, or run").
 */
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView, FirstPersonView, Vec3 } from '../../contract/view.ts'
import { WITNESS } from '../../core/data/look.ts'

const smooth = (t: number): number => {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}

const wrap = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle))

/** The yaw and pitch that put `aimHeight` of the member's height at the middle of the frame from `eye`. */
function toward(eye: Vec3, member: EntityView): { yaw: number; pitch: number } {
  const dx = member.at.x - eye.x
  const dz = member.at.z - eye.z
  const face = member.at.y + assetSpec(member.asset).size[1] * member.scale * WITNESS.aimHeight
  return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(face - eye.y, Math.max(0.3, Math.hypot(dx, dz))) }
}

/**
 * The turn a member's scene asks of your look as it begins, from the camera of `view`: none (null) while he falls
 * within WITNESS.inViewDegrees and inViewPitchDegrees of where you look; else the yaw to face him, the pitch to his
 * middle (WITNESS.aimHeight, so he stays clear of the hands as he goes down), and the seconds
 * it takes at WITNESS.turnDegreesPerSecond (never under WITNESS.turnMinSeconds).
 */
export function sceneTurn(view: FirstPersonView): { readonly yaw: number; readonly pitch: number; readonly seconds: number } | null {
  const scene = view.intercept
  const member = scene && view.entities.find((e) => e.key === scene.member)
  if (!scene || !member) return null
  const aim = toward(view.camera.at, member)
  const off = wrap(aim.yaw - view.camera.yaw)
  // In the middle half of the frame's width he is not swung to; a look too high or low for him is still lowered or raised.
  const yaw = Math.abs(off) * (180 / Math.PI) <= WITNESS.inViewDegrees ? 0 : off
  const pitch = aim.pitch - view.camera.pitch
  if (yaw === 0 && Math.abs(pitch) * (180 / Math.PI) <= WITNESS.inViewPitchDegrees) return null
  const degrees = (Math.hypot(yaw, pitch) * 180) / Math.PI
  return { yaw, pitch, seconds: Math.max(WITNESS.turnMinSeconds, degrees / WITNESS.turnDegreesPerSecond) }
}

/** The share of a scene's turn done `seconds` into it. */
export const turnShare = (seconds: number, turnSeconds: number): number => smooth(seconds / turnSeconds)

/**
 * For a tool that plays the night without the screen's input (tools/actors/seen.ts): the view as the turn leaves it
 * `intercept.seconds` into his scene, for a player who has not touched the mouse since it began, when `from` is where
 * they looked then. Without `from`, the view as it is.
 */
export function witnessed(view: FirstPersonView, from?: { readonly yaw: number; readonly pitch: number }): FirstPersonView {
  const scene = view.intercept
  if (!scene || from === undefined) return view
  const turn = sceneTurn({ ...view, camera: { ...view.camera, ...from } })
  if (turn === null) return { ...view, camera: { ...view.camera, ...from } }
  const k = turnShare(scene.seconds, turn.seconds)
  return { ...view, camera: { ...view.camera, yaw: from.yaw + turn.yaw * k, pitch: from.pitch + turn.pitch * k } }
}

/**
 * The screen's witness. On the first frame of a member's scene it works out the turn (sceneTurn); each frame after,
 * it feeds `turn` (the screen's held input, added to the next tick's look as the mouse's is) the share of it that
 * frame's clock has reached, until the whole turn is given. The view it returns is the one it was given: the eye
 * drawn is always the rules' own.
 */
export function createWitness(turn: (yawDelta: number, pitchDelta: number) => void): (view: FirstPersonView) => FirstPersonView {
  let scene: { member: string; turn: ReturnType<typeof sceneTurn>; given: number } | null = null
  return (view) => {
    const now = view.intercept
    if (!now || !view.entities.some((e) => e.key === now.member)) {
      scene = null
      return view
    }
    if (scene?.member !== now.member) scene = { member: now.member, turn: now.seconds < WITNESS.holdUntilSeconds ? sceneTurn(view) : null, given: 0 }
    const asked = scene.turn
    if (asked !== null && scene.given < 1) {
      const share = turnShare(now.seconds, asked.seconds)
      const step = share - scene.given
      if (step > 0) {
        turn(asked.yaw * step, asked.pitch * step)
        scene.given = share
      }
    }
    return view
  }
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
