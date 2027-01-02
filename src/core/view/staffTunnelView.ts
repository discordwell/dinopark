/** What of his keepers' tunnels is in the night's frame beside their walls (game/scene/below.ts): their lamps, the one behind the bars of an arch among them. */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { GrateView, LampView } from '../../contract/view.ts'
import type { LandGrate } from '../../contract/land.ts'
import { LAND, LAND_LOOK } from '../data/land.ts'
import { ROOM_LOOK } from '../data/room.ts'
import * as exact from '../geom/exactMath.ts'
import { distance } from '../geom/vec2.ts'
import { inATunnel } from '../breach/aloft.ts'
import { halfOfGrate, lampsBelow } from '../land/place/below.ts'
import { v3 } from './parkPlan.ts'
import { holesIn } from '../breach/holes.ts'
import { lampLight } from './holeView.ts'
import { hisLampOut } from './belowView.ts'

/** Whether he is in one: under a roof, and where no rain falls. */
export const inTunnel = (level: BreachLevel, b: Pick<BreachState, 'player'>): boolean => inATunnel(level, b.player)

/** So many burn about him, the nearest: from inside those of the next squares, from above what shines out at an arch or up through a grate. */
const LIT = { inside: 6, above: 3, metres: 80 } as const
export function tunnelLamps(level: BreachLevel, b: BreachState): LampView[] {
  const dug = level.land?.below
  if (dug === undefined || b.player.underground !== null) return []
  const inside = inTunnel(level, b), you = b.player.at, burns = lampLight(level, b)
  const at = lampsBelow(dug).map(({ cell, at: p, y, joint }, id) => ({ id, cell, joint, x: p.x, z: p.z, y: y - 0.2 })).filter((p) => distance(p, you) < LIT.metres && burns(p.id) > 0 && !(inside && hisLampOut(level, b, p)) && (inside || (p.joint !== true && (dug.mouths.some((m) => m.cell === p.cell) || dug.grates.some((g) => g.cell === p.cell)))))
  return at.sort((p, q) => distance(p, you) - distance(q, you) || p.id - q.id).slice(0, inside ? LIT.inside : LIT.above)
    .map((p) => ({ key: `lamp:below:${p.id}`, at: v3(p.x, 0, p.z), lightY: p.y, colour: ROOM_LOOK.lampColour, on: true, light: { power: ROOM_LOOK.hatchLampPower * burns(p.id) }, cut: true as const }))
}

/** Something with a body over the ground: where its middle is, how high its feet, which way it goes (an entity's facing), and half its breadth and half its length. */
export interface Lies { readonly at: { readonly x: number; readonly y: number; readonly z: number }; readonly facing: number; readonly half: readonly [across: number, along: number] }
/** How much of a grate what stands on it or over it shuts, 0 to 1: by the places of it that lie under a body, a long round one. */
export function shutBy(g: LandGrate, bodies: readonly Lies[]): number {
  const h = halfOfGrate(g), on = bodies.filter((b) => Math.abs(b.at.y - g.top) < 1 && distance(b.at, g.at) < b.half[1] + h.x + h.z)
  if (on.length === 0) return 0
  let under = 0
  for (let i = 0; i < SHUTS.x; i++) for (let k = 0; k < SHUTS.z; k++) {
    const x = g.at.x + h.x * ((2 * i + 1) / SHUTS.x - 1), z = g.at.z + h.z * ((2 * k + 1) / SHUTS.z - 1)
    if (on.some((b) => { const [dx, dz, s, c] = [x - b.at.x, z - b.at.z, exact.sin(b.facing), exact.cos(b.facing)]; return exact.square((dx * c - dz * s) / b.half[0]) + exact.square((dx * s + dz * c) / b.half[1]) < 1 })) under++
  }
  return under / (SHUTS.x * SHUTS.z)
}
const SHUTS = { x: 6, z: 6 } as const

/** So far past an iron grate's edge the middle of an animal is, and has a foot on its bars. */
const FOOT = 0.25
/** Whether a foot at a place is on an iron grate: not where that has come down, and there is a hole (2027-01-01: it rang there all the same). */
export const onIron = (level: BreachLevel, rooms: BreachState['rooms'], at: { readonly x: number; readonly z: number }): boolean =>
  level.land?.below?.grates.some((g) => { const h = halfOfGrate(g); return !holesIn(level, rooms).some((o) => o.g === g) && Math.abs(at.x - g.at.x) < h.x + FOOT && Math.abs(at.z - g.at.z) < h.z + FOOT }) ?? false

/** The grates near him, the nearest first; from over the ground those he can look down into. */
export function gratesNear(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms'>, bodies: readonly Lies[], rains: boolean): GrateView[] {
  const dug = level.land?.below, you = b.player
  if (dug === undefined || you.underground !== null || dug.grates.length === 0) return []
  const reach = LAND_LOOK.grate.metres[inTunnel(level, b) ? 'below' : 'above'], holes = holesIn(level, b.rooms)
  return dug.grates.filter((g) => distance(g.at, you.at) < reach).sort((p, q) => distance(p.at, you.at) - distance(q.at, you.at) || p.cell - q.cell)
    .map((g) => ({ at: g.at, northSouth: g.northSouth, top: g.top, roof: g.floor + LAND.tunnel.high, floor: g.floor, shut: shutBy(g, bodies), rain: rains, ...(holes.some((h) => h.g === g) ? { open: true as const } : {}) }))
}
