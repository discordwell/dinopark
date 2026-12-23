/**
 * Where a person can get to on the one night's ground from the guard's post, and from where there is a way back: over the
 * night's own walking net (src/core/ground/ways.ts), dropping off edges and not climbing them, by the keepers' gates E goes
 * through. For the land's tests and tools/night-cover.ts.
 */
import type { BreachLevel } from '../../contract/level.ts'
import { openingPoint } from '../breach/opening.ts'
import { rackPoint } from '../breach/power.ts'
import { PLAYER } from '../data/breach.ts'
import { ROOM } from '../data/room.ts'
import type { Spot, Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { isReached, leadsBack, netOf, nodeCentre, openNear, PERSON, reached, type Gait } from '../ground/ways.ts'

/** A person who does not mind a drop. */
const DROPS: Gait = { ...PERSON, drops: true }

export interface Reach {
  /** The open place in reach nearest `p`, within a metre. */
  readonly at: (p: Vec2) => Spot | null
  /** The same on a floor of its own height. */
  readonly on: (p: Spot) => Spot | null
  readonly reaches: (p: Vec2, within: number) => boolean
  /** Places one gets into and has no way back from, one for every quarter of a square metre. */
  readonly held: readonly Spot[]
}

const spot = (level: BreachLevel, p: Vec2): Spot => ({ x: p.x, z: p.z, y: groundAt(level, p) })

export function reachOf(level: BreachLevel): Reach {
  const start = spot(level, openingPoint(level, { u: 0, v: -4 }))
  const gates = (level.rooms ?? []).flatMap((r) => r.hatches.filter((h) => h.fence === 'whole').map((h) => [spot(level, h.gate.outside), spot(level, h.gate.inside)] as const))
  const seen = reached(level, DROPS, start, gates)
  // The hatches lead back too: from any of them a player comes up at every other of its zone.
  const back = leadsBack(level, DROPS, [start], gates)
  const net = netOf(level)
  const held: Spot[] = []
  for (let n = 0; n < seen.length; n++) if (seen[n] === 1 && back[n] === 0) held.push(nodeCentre(net, n))
  return {
    held,
    at: (p) => openNear(level, 'person', spot(level, p), 1, seen),
    on: (p) => openNear(level, 'person', p, 1, seen),
    reaches: (p, within) => isReached(level, seen, spot(level, p), within),
  }
}

/** Everywhere the night may send a player, by name: every hatch, keepers' gate and station, the radio and the town's gate. */
export function goalsOf(level: BreachLevel): readonly { readonly name: string; readonly at: Vec2; readonly within: number }[] {
  const hatches = (level.rooms ?? []).flatMap((r) => r.hatches)
  return [
    ...hatches.map((h) => ({ name: `hatch of pen ${h.pen}`, at: h.at, within: ROOM.reachMetres })),
    ...hatches.filter((h) => h.fence === 'whole').map((h) => ({ name: `gate of pen ${h.pen}`, at: h.gate.outside, within: 1.5 })),
    ...level.stations.map((s) => ({ name: `station ${s.cell}`, at: rackPoint(level, s.cell), within: PLAYER.relayReachMetres })),
    ...(level.way === undefined ? [] : [{ name: 'the radio', at: level.way.airfield.radio, within: 3 }, { name: 'the town’s gate', at: level.way.town.at, within: 3 }]),
  ]
}

/** The goals no place in reach comes near. */
export const unreached = (level: BreachLevel, reach: Reach): string[] => goalsOf(level).filter((g) => !reach.reaches(g.at, g.within)).map((g) => g.name)
