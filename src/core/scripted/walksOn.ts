/**
 * Unit `scripted`. A scripted player at a gate he leaves by, the town's (R335) or one between two legs of the journey (R339): through between its leaves, which the ways he
 * finds go round (their body, for what hunts him, stays), and on along the road, away from it, which is what brings the dark.
 */
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { TOWN_GATE } from '../data/mapNight.ts'
import { fromGateFrame } from '../breach/gateLeave.ts'
import { gapHalf, gateFrame, gateParted } from '../breach/gateWay.ts'
import { wrapAngle } from '../breach/player.ts'
import { distance, sub, type Vec2 } from '../geom/vec2.ts'
import { offLine, pointAlong, yawAlong } from '../journey/roadLine.ts'

/** So near before it he goes by what he sees and by no way of the net's. */
const NEAR = { out: 4.5, across: 8 }

/** Null: he is at none. */
export function walksOn({ level, breach: b, journey }: BreachAct): FirstPersonInput | null {
  const toward = (yaw: number): FirstPersonInput => ({ ...IDLE_INPUT, moveZ: 1, yawDelta: wrapAngle(yaw - b.player.yaw) })
  const to = journey?.through?.to, town = level.road?.town
  // R355: down the way to the town's first lamp, as it bends.
  if (to === undefined && town !== undefined && b.leaving?.free === true) {
    const line = town.way.at.map(([x, z]) => ({ x, z })), next = pointAlong(line, offLine(line, b.player.at).along + 5).at
    return toward(yawAlong(sub(next, b.player.at)))
  }
  if (to !== undefined || b.leaving?.free === true) return toward((level.road?.ends.find((e) => e.to === to) ?? level.way!.town.gate).yaw + Math.PI)
  const { way } = level, open = gapHalf(gateParted(b))
  if (way === undefined || b.hands === undefined || b.leaving !== undefined || !TOWN_GATE.comes.on || open <= 0.4 || b.player.underground !== null || b.player.up !== undefined || b.player.jeep !== undefined) return null
  if (level.road !== undefined && !level.road.ends.some((e) => e.to === 'town')) return null
  const { across, out } = gateFrame(way, b.player.at)
  if (out > NEAR.out || out < -TOWN_GATE.comes.past - 0.5 || Math.abs(across) > NEAR.across) return null
  // Before the gap's middle first, then through it.
  const at: Vec2 = Math.abs(across) < Math.min(open - 0.3, 3) || out < 0.5 ? fromGateFrame(way, across * 0.7, -4) : fromGateFrame(way, 0, 2.6)
  return distance(at, b.player.at) < 0.3 ? toward(way.town.gate.yaw + Math.PI) : toward(yawAlong(sub(at, b.player.at)))
}
