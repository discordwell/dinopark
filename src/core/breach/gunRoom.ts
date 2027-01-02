/**
 * How much room there is before him for what he holds out, never in a wall (the owner, 2026-12-27): his hands are drawn over the world, so a gun held out at a wall a foot from his face was seen in the wall. Read by the view
 * (`OwnHands.ahead`); he draws the gun in as a man does it (src/assets/looks/brochure/ownhands/rig.ts), and no shot is changed by it.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { PLAYER } from '../data/breach.ts'
import { JEEP } from '../data/journey.ts'
import { collidersIn } from '../geom/colliders.ts'
import { rayHit } from '../geom/shapes.ts'
import { add, forward, right, scale } from '../geom/vec2.ts'
import { feetOf, worldOf } from '../ground/world.ts'
import { inFrame } from '../journey/jeep.ts'
import { clearBelow, zoneBelow } from './roomPlace.ts'
import { barredUnder } from './rooms.ts'

/** As far as the longest gun reaches out from his eye, and a hand's breadth, metres: with more than this he holds it as he likes. */
export const GUN_ROOM = 1.4
/** Where from his middle to his right it is looked for: his left hand, his own line and the gun; and between which heights over his feet. */
const LINES = [-0.12, 0.05, 0.22] as const, HEIGHT = { low: 0.95, high: 1.65, crouched: 0.45 } as const
const STEP = 0.05

/** Metres before his eye, level and along his look, to the nearest thing that stands where he holds his gun; GUN_ROOM where nothing does. */
export function roomAhead(level: BreachLevel, b: Pick<BreachState, 'player' | 'jeeps' | 'rooms'>): number {
  const { player } = b
  if (player.jeep !== undefined || player.up !== undefined) return GUN_ROOM
  const look = forward(player.yaw)
  if (player.underground !== null) {
    const room = zoneBelow(level, player)
    if (room === undefined) return GUN_ROOM
    // Where his body would be stopped, by a wall or a steel door that is shut, and as much more as he is thick.
    const shut = barredUnder(level, b)
    for (let d = 0; d + PLAYER.radius < GUN_ROOM; d += STEP) if (!clearBelow(room, add(player.at, scale(look, d + STEP)), shut)) return Math.max(PLAYER.radius, d + PLAYER.radius)
    return GUN_ROOM
  }
  if (level.heights === undefined) return GUN_ROOM
  const { set } = worldOf(level), feet = feetOf(level, player), down = HEIGHT.crouched * (player.stoop ?? 0), [low, high] = [feet + HEIGHT.low - down, feet + HEIGHT.high - down], { x, z } = player.at, r = GUN_ROOM + 0.3
  const near = collidersIn(set, { min: { x: x - r, z: z - r }, max: { x: x + r, z: z + r } }, (c) => (c.blocksMove || c.blocksSight) && (c.band === undefined || (c.band.to > low && c.band.from < high)))
  let room = GUN_ROOM
  // The road's jeeps are among no standing walls: they go.
  for (const n of b.jeeps ?? []) for (let d = 0; d < room; d += STEP) { const p = inFrame(n, add(player.at, scale(look, d))); if (Math.abs(p.ahead) < JEEP.half.long && Math.abs(p.right) < JEEP.half.wide) { room = d; break } }
  for (const off of LINES) {
    const from = add(player.at, scale(right(player.yaw), off))
    for (const c of near) room = Math.min(room, rayHit(c.shape, from, look, room) ?? room)
  }
  return room
}
