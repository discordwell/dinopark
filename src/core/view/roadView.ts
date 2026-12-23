/**
 * What a road of the night's journey has that no area has (R340): its gates, each with the name of where it leads on its lintel, and the
 * signpost where its arms part, a board an arm. The rest of it is the land's (landView.ts).
 */
import type { RoadLevel } from '../../contract/journey.ts'
import type { EntityView, SceneryView, SignpostView } from '../../contract/view.ts'
import type { WayView } from '../../contract/way.ts'
import { fromGateFrame } from '../breach/gateLeave.ts'
import { GATE_NAMES } from '../data/journey.ts'
import { TOWN_GATE } from '../data/mapNight.ts'
import * as exact from '../geom/exactMath.ts'
import { offLine, pointAlong } from '../journey/roadLies.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { entity, v3 } from './parkPlan.ts'
import { GATE_LEAF, placeVariant } from './placeName.ts'

/** An entity's facing (three.js's turn of its +Z) for a yaw as the rules have it (0 looks north). */
const facingOf = (yaw: number): number => exact.atan2(-exact.sin(yaw), -exact.cos(yaw))

/** Its gates: the one he came out of shut behind him, those ahead standing open. The town's is the night's own (firstPersonView.ts). */
export const roadGates = (road: RoadLevel): EntityView[] => road.ends.flatMap((e, i) => (e.to === 'town' ? [] : [
  entity(`road:gate:${i}`, 'gate.containment', v3(e.at.x, 0, e.at.z), { facing: facingOf(e.yaw), clip: e.to === null ? 'closed' : 'open', variant: placeVariant(GATE_NAMES[e.to ?? road.spec.from]) }),
]))

/** The two leaves of a gate on their way together, `open` 1 in the piers to 0. */
export const leavesOf = (key: string, gate: { readonly at: Vec2; readonly yaw: number }, open: number, give = 0): EntityView[] => ([-1, 1] as const).map((side) => {
  // The art's +X is the gate frame's minus.
  const half = TOWN_GATE.gap.half, at = fromGateFrame({ town: { cell: 0 as never, at: gate.at, gate } }, -side * (half / 2 + (half + 0.25) * open), -give)
  return entity(`${key}:leaf:${side}`, 'gate.containment', v3(at.x, 0, at.z), { facing: facingOf(gate.yaw), clip: 'closed', variant: GATE_LEAF[side] })
})

/** On a road: the leaves of the gate he has just gone in at. */
export function shutLeaves(road: RoadLevel, way: Pick<WayView, 'shutting'>): EntityView[] {
  const { shutting } = way, end = shutting && road.ends.find((e) => e.to === shutting.to)
  return end === undefined || shutting === undefined ? [] : leavesOf('road:gate', end, shutting.open)
}

/** The smoke over the areas it goes to (R341), each as far past its gate as the area's middle is, and none over one that is as it was. */
const PAST_GATE = 250
export const smokeOver = (road: RoadLevel): NonNullable<SceneryView['smoke']> => road.ends.slice(1).flatMap((e, i) => {
  const bad = road.spec.bad[i] ?? 0
  // Its gate's face looks along the road, into this leg: past it is the other way.
  const at = { x: e.at.x + exact.sin(e.yaw) * PAST_GATE, z: e.at.z + exact.cos(e.yaw) * PAST_GATE }
  return bad < 1 ? [] : [{ at: v3(at.x, 0, at.z), strength: Math.min(3, bad) as 1 | 2 | 3 }]
})

/** The post at the fork: a board for each arm, turned the way that arm sets out, and one back the way he came. */
export function forkSignpost(road: RoadLevel, heightAt: (p: Vec2) => number): SignpostView[] {
  if (road.fork === null) return []
  const f = road.fork, line = road.lines[0]!, s = offLine(line, f).along
  const toward = (p: Vec2): number => exact.atan2(p.x - f.x, p.z - f.z)
  // In the crook of the arms, on the verge.
  const { along } = pointAlong(line, s - 6), back = pointAlong(line, s - 24).at
  const at = { x: f.x - along.x * 6 - along.z * 5.4, z: f.z - along.z * 6 + along.x * 5.4 }
  const boards = road.lines.map((l, i) => ({ text: GATE_NAMES[road.spec.to[i]!], to: toward(pointAlong(l, s + 26).at) }))
  return [{ at: v3(at.x, heightAt(at), at.z), facing: toward(back), boards: [...boards, { text: GATE_NAMES[road.spec.from], to: toward(back) }] }]
}
