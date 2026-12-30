/** What of his keepers' tunnels is in the night's frame beside their walls (game/scene/below.ts): the lamp in the middle of every square, the one behind the bars of an arch among them. */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { LampView } from '../../contract/view.ts'
import { LAND } from '../data/land.ts'
import { ROOM_LOOK } from '../data/room.ts'
import { distance } from '../geom/vec2.ts'
import { below, spotOf } from '../ground/world.ts'
import { v3 } from './parkPlan.ts'

/** Whether he is in one: under a roof, and where no rain falls. */
export const inTunnel = (level: BreachLevel, b: Pick<BreachState, 'player'>): boolean => b.player.underground === null && b.player.up === undefined && below(level, spotOf(level, b.player)) !== null

/** So many burn about him, the nearest: from inside those of the next squares, from above what shines out at an arch or up through a grate. */
const LIT = { inside: 6, above: 3, metres: 80 } as const
export function tunnelLamps(level: BreachLevel, b: Pick<BreachState, 'player'>): LampView[] {
  const dug = level.land?.below
  if (dug === undefined || b.player.underground !== null) return []
  const inside = inTunnel(level, b), you = b.player.at
  const at = dug.tunnels.filter((t) => t.id.endsWith(':middle')).map((t) => ({ id: t.cell, x: (t.a[0] + t.b[0]) / 2, z: (t.a[1] + t.b[1]) / 2, y: t.a[2] + LAND.tunnel.high - 0.2 }))
    .filter((p) => distance(p, you) < LIT.metres && (inside || dug.mouths.some((m) => m.cell === p.id) || dug.grates.some((g) => g.cell === p.id)))
  return at.sort((p, q) => distance(p, you) - distance(q, you) || p.id - q.id).slice(0, inside ? LIT.inside : LIT.above)
    .map((p) => ({ key: `lamp:below:${p.id}`, at: v3(p.x, 0, p.z), lightY: p.y, colour: ROOM_LOOK.lampColour, on: true, light: { power: ROOM_LOOK.hatchLampPower } }))
}
