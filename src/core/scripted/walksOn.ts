/** Unit `scripted`. Out by a gate that has shut behind him, the town's (R335) or one between two legs of the journey (R339): a scripted player goes on along the road, away from it, which is what brings the dark. */
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { wrapAngle } from '../breach/player.ts'

/** Null: he is not out by one. */
export function walksOn({ level, breach: b, journey }: BreachAct): FirstPersonInput | null {
  const to = journey?.through?.to
  if (to === undefined && b.leaving?.free !== true) return null
  const gate = level.road?.ends.find((e) => e.to === to) ?? level.way!.town.gate
  return { ...IDLE_INPUT, moveZ: 1, yawDelta: wrapAngle(gate.yaw + Math.PI - b.player.yaw) }
}
