/**
 * Look round twenty-three (stranger Q's finding 10: "hits land low-left of the dot"): the night's camera stands on the
 * rules' eye, where a round leaves from, so the sight drawn at the print's middle is the round's line at every distance.
 * The shared rig's head-bob lifted the camera up to EYE_RIG's old 3.5 cm off that eye and swayed it 1.75 cm, and it stayed
 * where the last step left it when you stopped: the ray's point drew 1.3 print pixels under the sight at 5 m and 4.3
 * under and 2.2 beside it at arm's length (tools/look/aim-line.ts). The rig's hit shake turned the eye for 0.45 s after a
 * bite, 3.5 print pixels off at 0.1 s at any distance, just when a player fires at the animal on him; R143 already says
 * nothing but the player's hand moves the eye. The walk is in the hands' gait clip, the bite in their flinch (HURT_HELD).
 */
import type { PerspectiveCamera } from 'three'
import type { CameraView, ScopeView } from '../../contract/view.ts'
import { EYE_RIG } from '../../core/data/look.ts'
import { SCOPE } from '../../core/data/scope.ts'
import { createFirstPersonRig } from '../../gfx/rigs/firstPerson.ts'

/** A look tool's eye in place of the view's (tools/look/frames.ts): world x, z, height y, yaw and pitch. */
export interface ProbeEye { readonly x: number; readonly z: number; readonly y: number; readonly yaw: number; readonly pitch: number }

/** R439, 651: his eye at a telescope, `seconds` on: from where and which way its picture is seen, its hand not still; and how wide the camera has to see for its round edge to stand SCOPE_EDGE of the picture's height from its middle. */
export const SCOPE_EDGE = 0.445
export function eyeAtScope(s: ScopeView, seconds: number): { readonly eye: CameraView; readonly fov: number } {
  const wide = (s.degrees * Math.PI) / 180, { by, hz: [a, b, c] } = SCOPE.shakes, far = wide * by * (1 + 2.2 * Math.exp(-s.seconds * 2.5)), t = 2 * Math.PI * seconds, fov = (360 / Math.PI) * Math.atan(Math.tan(wide) / (2 * SCOPE_EDGE))
  return { fov, eye: { at: s.at, yaw: s.yaw + far * (Math.sin(t * a) + 0.5 * Math.sin(t * b + 1) + 1.6 * Math.sin(t * c)), pitch: s.pitch + far * (Math.sin(t * a * 1.13 + 2) + 0.6 * Math.sin(t * b * 0.9)), fovDegrees: fov, walked: 0, hitSecondsAgo: null } }
}

/** The night's eye: puts `camera` on the view's eye (or a tool's probe), and nothing else moves it. */
export function createNightEye(camera: PerspectiveCamera): (eye: CameraView, probe?: ProbeEye) => void {
  const rig = createFirstPersonRig(camera, EYE_RIG)
  return (eye, probe) => {
    rig.frame(probe ? { ...probe, eyeHeight: probe.y } : { x: eye.at.x, z: eye.at.z, yaw: eye.yaw, pitch: eye.pitch, eyeHeight: eye.at.y }, eye.walked, 0)
    // R385: only a head that has been knocked off its feet lies over to a side.
    if (probe === undefined && eye.roll !== undefined) {
      camera.rotation.z = eye.roll
      camera.updateMatrixWorld()
    }
  }
}
