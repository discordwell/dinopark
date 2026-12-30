/**
 * Under the lid of a pen's hatch by day (R429), as a place to look from: he stands on the ladder, his eyes a little over the ground as by night (HATCH_PEEK), the lid a
 * hand's breadth up on his arm, and looks all round his own pen from its animal's feet. Escape lets the lid down. What the animal makes of it is atLid.ts's.
 */
import type { Object3D } from 'three'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import { lidOver } from '../../assets/looks/brochure/ways/underLid.ts'
import { SEAT } from '../../core/areas/frontSeat.ts'
import type { PenWays } from '../../core/areas/hatches.ts'
import { COMFORT } from '../../core/view/comfort.ts'
import type { PerspectiveCamera } from 'three'
import { eased, type Perch } from './perch.ts'

const HATCH_PEEK = { eyeMetres: 0.5, pitchMost: 0.1 } as const

export interface UnderLid extends Perch {
  readonly pen: number
  /** The lid and his arm, before this lens. */
  before(lens: PerspectiveCamera): void
  /** Something sets its weight, or its nose, to the lid: it gives a little. */
  knocked(hard: number): void
}

/** Half the view's height on the pen as the view goes down to it. */
const PEN = 46
/** Seconds in which the lid comes up, and in which it has given way to a knock and is up again. */
const LIFTS = 0.7, GIVES = 0.45
/** Radians he looks up and down: an animal's back over him, and no lower than the rim. */
const LOOKS = { up: 0.5, down: -0.14 } as const

/** `in3`: what the scene draws in the metres of the area in view; `up`: how high the ground is drawn there; `to`: what he looks at first. */
export function underLid({ pen, hatch }: PenWays, in3: Object3D, fov: number, up: () => number, to: () => { readonly x: number; readonly z: number }): UnderLid {
  const lid = lidOver(lookStock('builder'), fov), first = to(), ahead = { yaw: Math.atan2(first.x - hatch.x, first.z - hatch.z), pitch: 0.06 }
  let sat = -1, clock = 0, gave = -9, by = 0
  return {
    pen, at: hatch, half: PEN, waits: 1, ahead, up: LOOKS.up, down: LOOKS.down,
    now(seconds) { clock += seconds; if (sat >= 0) sat += seconds; return 'open' },
    sits() { sat = 0; in3.add(lid.root) },
    slow: () => (sat < 0 ? 0 : eased(sat / SEAT.eases)),
    eyes(_yaw, _pitch, _seconds, eye, turn) {
      // He breathes, and holds a lid of forty kilos up.
      const sways = COMFORT.shake * 0.006
      eye.set(hatch.x + sways * Math.sin(clock * 0.9), up() + HATCH_PEEK.eyeMetres + sways * Math.sin(clock * 1.7), hatch.z)
      turn.identity()
      return 0
    },
    hears() {},
    before(lens) {
      const t = (clock - gave) / GIVES, knock = t < 1 ? by * Math.sin(Math.PI * t) * 0.03 : 0
      lid.pose(eased(sat / LIFTS), knock + COMFORT.shake * 0.0022 * Math.sin(clock * 1.7))
      lid.root.position.copy(lens.position)
      lid.root.quaternion.copy(lens.quaternion)
    },
    knocked(hard) { gave = clock; by = hard },
    out() { lid.dispose() },
  }
}
