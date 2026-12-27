/** 558: the amber lamp on a great gate's pier, on both its faces, that turns from before its leaves move until they stand (GATE_WARNS). */
import type { WayLevel } from '../../contract/way.ts'
import type { EntityView, LampView } from '../../contract/view.ts'
import { fromGateFrame } from '../breach/gateLeave.ts'
import { GATE_WARNS } from '../data/mapNight.ts'
import * as exact from '../geom/exactMath.ts'
import { entity, v3 } from './parkPlan.ts'

const AMBER = 0xffa02e
/** How far to each side of it what it throws goes over the leaves and the pier as it turns, metres. */
const SWEEPS = 2.6

/** How far round it is, in turns, `seconds` after the first stroke of its bell; null: it is dark, or its leaves stand by then (`till`). */
export const lampTurns = (seconds: number | null, till: number): number | null => (seconds === null || seconds < 0 || seconds > till ? null : seconds / GATE_WARNS.lamp.turnsSeconds)

/** The lamp on each face, and what it throws: across the leaves and back, bright as its mirror faces that way. */
export function gateLamps(key: string, way: Pick<WayLevel, 'town'>, turns: number | null): { readonly entities: readonly EntityView[]; readonly lamps: readonly LampView[] } {
  const { across, out, high, large, throws, power } = GATE_WARNS.lamp, entities: EntityView[] = [], lamps: LampView[] = []
  for (const face of [1, -1] as const) {
    const on = fromGateFrame(way, across, face * (out - 0.18)), before = fromGateFrame(way, across, face * (out + 1)), round = 2 * Math.PI * ((turns ?? 0) + (face === 1 ? 0 : 0.5))
    const facing = exact.atan2(before.x - on.x, before.z - on.z)
    entities.push(entity(`${key}:beacon:${face}`, 'gate.beacon', v3(on.x, high, on.z), { facing, scale: large, variant: turns === null ? 0 : 1, clip: 'on', clipTime: turns === null ? 0 : turns - Math.floor(turns) }))
    if (turns === null) continue
    const by = fromGateFrame(way, across + SWEEPS * exact.sin(round), face * (out + throws)), shines = 0.5 + 0.5 * exact.cos(round)
    lamps.push({ key: `${key}:beacon:${face}`, at: v3(by.x, 0, by.z), colour: AMBER, on: true, lightY: high + 0.1, light: { power: power * (0.12 + 0.88 * shines * shines), pool: 'sodium' } })
  }
  return { entities, lamps }
}
