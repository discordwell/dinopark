/**
 * Where a person can get to on the one night's ground from the guard's post, and from where there is a way back: over the
 * night's own walking net (src/core/ground/ways.ts), dropping off edges and not climbing them, by the keepers' gates E goes
 * through (src/core/breach/wayThrough.ts). For the land's tests and tools/night-cover.ts.
 */
import type { BreachLevel } from '../../contract/level.ts'
import { heldIn, onGround, sentTo, walksOf } from '../breach/wayThrough.ts'
import type { Spot, Vec2 } from '../geom/vec2.ts'
import { isReached, netOf, nodeCentre, openNear } from '../ground/ways.ts'

export interface Reach {
  /** The open place in reach nearest `p`, within a metre. */
  readonly at: (p: Vec2) => Spot | null
  /** The same on a floor of its own height. */
  readonly on: (p: Spot) => Spot | null
  readonly reaches: (p: Vec2, within: number) => boolean
  /** Places one gets into and has no way back from, one for every quarter of a square metre: outside a shut pen on one's own feet, in one by its gate too. */
  readonly held: readonly Spot[]
}

const spot = onGround

export function reachOf(level: BreachLevel): Reach {
  const w = walksOf(level), { seen } = w
  const net = netOf(level)
  const held = heldIn(level, net, w).flatMap((h) => h.nodes.map((n) => nodeCentre(net, n)))
  return {
    held,
    at: (p) => openNear(level, 'person', spot(level, p), 1, seen),
    on: (p) => openNear(level, 'person', p, 1, seen),
    reaches: (p, within) => isReached(level, seen, spot(level, p), within),
  }
}

/** Everywhere the night may send a player, by name. */
export const goalsOf = sentTo

/** The goals no place in reach comes near. */
export const unreached = (level: BreachLevel, reach: Reach): string[] => goalsOf(level).filter((g) => !reach.reaches(g.at, g.within)).map((g) => g.name)
