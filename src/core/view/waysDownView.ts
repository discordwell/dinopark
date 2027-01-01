/** The small lamp over every door that leads to a keepers' hall (breach/waysDown.ts) as it is seen: what it hangs by, and its light. */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, LampView } from '../../contract/view.ts'
import { inATunnel } from '../breach/aloft.ts'
import { waysDown, type WayDown } from '../breach/waysDown.ts'
import { DOWN_ART, DOWN_LAMP, ROOM_LOOK } from '../data/room.ts'
import { distance } from '../geom/vec2.ts'
import { facingAlong } from './roomPieces.ts'
import { entity, v3 } from './parkPlan.ts'

type At = Pick<BreachState, 'player' | 'rooms'>
/** From over the ground one looks down a ramp so far into the tunnel behind its bars. */
const BEHIND_BARS = 14

/** Those that are anything to him where he is: in his tunnels their own; over the ground all the others, and the one behind a ramp's bars from before those. */
function near(level: BreachLevel, b: At): readonly WayDown[] {
  const you = b.player.at
  if (b.player.underground !== null) return []
  const inside = inATunnel(level, b.player), all = waysDown(level)
  return all.filter((w) => distance(w.at, you) <= ROOM_LOOK.seenMetres && (w.is === 'tunnel' ? inside || all.some((m) => m.is === 'bars' && distance(m.at, w.at) < BEHIND_BARS && distance(m.at, you) < BEHIND_BARS) : !inside))
}
const keyOf = (w: WayDown): string => `${w.is}:${Math.round(w.at.x)},${Math.round(w.at.z)}`

export const downEntities = (level: BreachLevel, b: At): EntityView[] => near(level, b).map((w) => entity(`down:${keyOf(w)}`, 'keeper.down', v3(w.at.x, w.glass.y - DOWN_LAMP.foot, w.at.z), { facing: facingAlong(w.out), variant: DOWN_ART[w.is] }))

export const downLamps = (level: BreachLevel, b: At): LampView[] => near(level, b).map((w) => ({
  key: `lamp:door:${keyOf(w)}`, at: v3(w.glass.x, 0, w.glass.z), lightY: w.glass.y, colour: ROOM_LOOK.lampColour, on: true, light: { power: w.is === 'door' ? DOWN_LAMP.hut : DOWN_LAMP.power, pool: w.is === 'door' ? 'sodium' : 'door', mark: 'hatch' }, ...(w.is === 'tunnel' ? { cut: true as const } : {}),
}))
