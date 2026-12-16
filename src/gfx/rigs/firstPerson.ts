import type { PerspectiveCamera } from 'three'
import { right } from '../../core/geom/vec2.ts'

/** Where the eyes are: on the ground plane at (x, z), `eyeHeight` up, turned by `yaw` and tilted up by `pitch`. */
export interface EyePose {
  readonly x: number
  readonly z: number
  readonly yaw: number
  readonly pitch: number
  readonly eyeHeight: number
}

export interface FirstPersonRig {
  /** Puts the camera at `pose`. `walked` (metres) drives the head-bob and `time` (seconds) the hit shake. */
  frame(pose: EyePose, walked: number, time: number): void
  /** Starts a hit shake at `time` on the clock that `frame` is given; `strength` 1 is a full hit. */
  hit(time: number, strength?: number): void
}

export interface FirstPersonOptions {
  /** How far the head rises mid-step, in metres; 0 turns the head-bob off. */
  bob?: number
  /** Metres walked per footstep. */
  stride?: number
}

const SHAKE_SECONDS = 0.45
/** The largest shake angle of a full hit, in radians. */
const SHAKE_ANGLE = 0.04

/** A first-person camera. It reads no input and no clock: everything comes in through `frame`. */
export function createFirstPersonRig(
  camera: PerspectiveCamera,
  { bob = 0.035, stride = 0.75 }: FirstPersonOptions = {},
): FirstPersonRig {
  let shakeStart = -Infinity
  let shakeStrength = 0
  return {
    frame(pose, walked, time) {
      // The head rises once per footstep and sways to each side once per two.
      const phase = (walked / stride) * Math.PI
      const lift = bob * Math.abs(Math.sin(phase))
      const sway = (bob / 2) * Math.sin(phase)
      const side = right(pose.yaw)
      camera.position.set(pose.x + side.x * sway, pose.eyeHeight + lift, pose.z + side.z * sway)

      const age = time - shakeStart
      const fade = age >= 0 && age < SHAKE_SECONDS ? shakeStrength * (1 - age / SHAKE_SECONDS) ** 2 : 0
      const wobble = (hz: number, offset: number) =>
        fade === 0 ? 0 : fade * SHAKE_ANGLE * Math.sin(age * hz * 2 * Math.PI + offset)
      camera.rotation.set(pose.pitch + wobble(7, 1), pose.yaw + wobble(11, 0), wobble(13, 2), 'YXZ')
      camera.updateMatrixWorld()
    },
    hit(time, strength = 1) {
      shakeStart = time
      shakeStrength = strength
    },
  }
}
