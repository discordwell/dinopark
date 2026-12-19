/**
 * Unit `breach-core`, lane/way, 2026-12-19. The map's night (R173 to R175; docs/design/08-finding-your-way-out.md
 * sections 2 to 4), built beside today's behind one field, `BreachState.way`: the switch (`withWay`, the test door's
 * `&way=map` and nothing else), the level's things (`wayLevelOf`), and the night's own state (`MapNight`). The owner,
 * 2026-12-19: "we do not want a guiding arrow. It should indicate that you need to look at the map."
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { MapNight, Way, WayLevel } from '../../contract/way.ts'
import { BEARINGS, CHECKPOINT, MAP_LIE } from '../data/mapNight.ts'
import { OPENING_PLAN } from '../data/opening.ts'
import { add, distance, forward, right, scale, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { buildingDoor, gateInside } from '../../level/geometry.ts'
import { stairFootOf } from './lead.ts'
import { openingPoint } from './opening.ts'

/** Whether the level is laid for the map's night (`withWay`): the one question every rule asks of it. */
export const mapNightOn = (level: Pick<BreachLevel, 'way'>): level is BreachLevel & { readonly way: WayLevel } => level.way !== undefined

/** The yaw that looks from `from` toward `to` (PlayerState.yaw: 0 faces north, -z; positive turns left). */
const yawTo = (from: Vec2, to: Vec2): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))

/**
 * The map's night's things, from the park at the cut: the checkpoint where the tunnel comes out, the pad with its wrecks,
 * the radio, the town with its locked gate, and the named things that settle the circle.
 */
export function wayLevelOf(act: Pick<BreachAct, 'park' | 'level'>): WayLevel {
  const { park, level } = act
  const m = level.cellWorldMetres
  // The checkpoint: its desk beside where you stand once the tunnel's door is shut, facing you there.
  const outside = openingPoint(level, OPENING_PLAN.outside)
  const desk = openingPoint(level, CHECKPOINT.desk)
  const checkpoint = { desk, facing: yawTo(desk, outside) }
  // The airstrip: the helicopter's pad, today's shelter; the wrecks laid from its middle toward its open side, the radio outside its door.
  const pad = cellCentreWorld(level.strongpoint, m)
  const foot = stairFootOf(level)
  const along = yawTo(pad, foot)
  const wrecks = MAP_LIE.wrecks.map((w) => ({ at: add(add(pad, scale(forward(along), w.along)), scale(right(along), w.aside)), yaw: along + w.yaw }))
  const step = cellCentreWorld(level.strongpointStep, m)
  const radio = add(step, scale(forward(yawTo(step, pad)), -MAP_LIE.radioOutMetres))
  // The town: the guests' way in, outside the visitor center's door; its gate across the road, facing the park.
  const door = buildingDoor(park, 'visitorCenter', park.visitorCenter)
  const inside = cellCentreWorld(door.inside, m)
  const townAt = cellCentreWorld(door.outside, m)
  const town = { cell: door.outside, at: townAt, gate: { at: townAt, yaw: yawTo(inside, townAt) } }
  const named: WayLevel['named'][number][] = [
    { kind: 'checkpoint', at: desk },
    { kind: 'airstrip', at: pad },
    { kind: 'town', at: townAt },
    ...level.stations.map((s) => ({ kind: 'station' as const, at: cellCentreWorld(s.cell, m) })),
    ...park.pens.map((pen) => {
      const g = gateInside(park, pen)
      const a = cellCentreWorld(g.inside, m)
      const b = cellCentreWorld(g.outside, m)
      return { kind: 'penGate' as const, at: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 } }
    }),
  ]
  return { checkpoint, airstrip: { cell: level.strongpoint, at: pad, wrecks, radio }, town, named }
}

/** The map's night as it stands before the checkpoint's scene: tight bearings (the character knows where the tunnel comes out), the pistol to come, no rings yet. */
export function startMapNight(tick: Tick): MapNight {
  const { circleMetres, fanDegrees } = BEARINGS.tightestStanding
  return { bearings: { circleMetres, fanDegrees, grewAt: tick }, gun: 'pistol', rings: [], newAt: tick, upSeconds: 0 }
}

/**
 * The night chosen at the test door (`&way=map`), as `withFight` chooses the second fight: its field, its state and its
 * level's things. The plain address never calls it. Called on a night at its cut or at the door (the opening not yet
 * over); `way` absent leaves the act as it is.
 */
export function withWay(act: BreachAct, way: Way | undefined): BreachAct {
  if (way === undefined) return act
  const level: BreachLevel = { ...act.level, way: wayLevelOf(act) }
  const breach: BreachState = { ...act.breach, way, mapNight: startMapNight(act.breach.tick) }
  return { ...act, level, breach }
}

/** The named thing nearest `at` within BEARINGS.signMetres, or null. */
export function signNear(way: WayLevel, at: Vec2): WayLevel['named'][number] | null {
  let best: WayLevel['named'][number] | null = null
  for (const n of way.named) if (distance(n.at, at) <= BEARINGS.signMetres && (best === null || distance(n.at, at) < distance(best.at, at))) best = n
  return best
}
