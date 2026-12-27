/** On his own feet in the park he built, by day (R444), as a place to look from (perch.ts): his eyes as high as by night, on the ground as the day draws it. */
import { FEET } from '../../core/areas/frontSeat.ts'
import { PLAYER } from '../../core/data/breach.ts'
import type { Perch } from './perch.ts'

export interface OnFoot extends Perch {
  readonly afoot: true
}

/** Half the view's height on the place as the view goes down to it. */
const DOWN_TO = 40
/** Radians he looks up and down, as by night. */
const LOOKS = PLAYER.pitchLimit

/** `up`: metres the ground is drawn over the lawn at a place of the area in view. */
export function onFoot(at: { readonly x: number; readonly z: number }, yaw: number, up: (x: number, z: number) => number): OnFoot {
  return {
    // Whoever he goes down to is still there when he stands among them.
    afoot: true, at, half: DOWN_TO, waits: FEET.pace, ahead: { yaw, pitch: 0 }, up: LOOKS, down: -LOOKS,
    now: () => 'open',
    sits() {},
    slow: () => 1,
    eyes(_yaw, _pitch, _seconds, eye, turn) {
      eye.set(at.x, up(at.x, at.z) + PLAYER.eyeHeight, at.z)
      turn.identity()
      return 0
    },
    hears() {},
    out() {},
  }
}
