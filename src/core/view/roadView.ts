/**
 * What a road of the night's journey has that no area has (R340): its gates, each with the name of where it leads on its lintel, and the
 * signpost where its arms part, a board an arm. The rest of it is the land's (landView.ts).
 */
import type { Goal, RoadLevel, ZoneNames } from '../../contract/journey.ts'
import type { LandLevel } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, MeadowView, SceneryView, SignpostView } from '../../contract/view.ts'
import type { WayView } from '../../contract/way.ts'
import { fromGateFrame } from '../breach/gateLeave.ts'
import { AS_PRINTED, gateName, MARK_BOARD, ROAD_LIES } from '../data/journey.ts'
import { TOWN_GATE } from '../data/mapNight.ts'
import * as exact from '../geom/exactMath.ts'
import { cellCentreWorld } from '../ids.ts'
import { offLine, pointAlong } from '../journey/roadLine.ts'
import { fromGate } from '../journey/townEnd.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { entity, v3 } from './parkPlan.ts'
import { GATE_LEAF, placeVariant } from './placeName.ts'
import { printEntity } from './tideView.ts'

/** An entity's facing (three.js's turn of its +Z) for a yaw as the rules have it (0 looks north). */
const facingOf = (yaw: number): number => exact.atan2(-exact.sin(yaw), -exact.cos(yaw))

/** Its gates: the one he came out of shut behind him, those ahead standing open; a name stands once, in the tall letters over a gate ahead (`namesOver`) or on the lintel (far-7, 1784: "one sign over another"). The town's is the night's own (firstPersonView.ts). */
export const roadGates = (road: RoadLevel): EntityView[] => road.ends.flatMap((e, i) => (e.to === 'town' ? [] : [
  entity(`road:gate:${i}`, 'gate.containment', v3(e.at.x, 0, e.at.z), { facing: facingOf(e.yaw), clip: e.to === null ? 'closed' : 'open', variant: placeVariant(gateName(e.to ?? road.spec.from, road.spec.names), { beside: e.to !== null }) }),
]))

/** R437, R445: the prints of what has shut a road off this one, up its middle from the junction to where it was at work: the king's to a shuttle with claws through it, else a heavy one's. */
export function stubPrints(level: BreachLevel): EntityView[] {
  const P = AS_PRINTED.stubs.prints
  return (level.road?.stubs ?? []).flatMap((s, i) => Array.from({ length: Math.max(0, Math.floor((s.far - 8 - P.from) / P.every)) }, (_, k): EntityView => {
    const m = P.from + P.every * k, o = (k % 2 === 0 ? 1 : -1) * P.aside, at = { x: s.at.x + s.out.x * m - s.out.z * o, z: s.at.z + s.out.z * m + s.out.x * o }
    return printEntity(level, `stub:print:${i}:${k}`, { at, facing: exact.atan2(s.out.x, s.out.z), of: s.by === 'bus' ? 'king' : 'heavy' })
  }))
}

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

/**
 * The names that stand over the gates it goes to, seen from afar; a letter fails where the area has fared badly.
 * 591 (playtest day-6, 2026-12-27: crept round two hunters at the stables' arch, and out of it again along the road for 45 seconds: "the arch reads STABLES from both sides"): from within it says where it leads.
 */
export const namesOver = (road: RoadLevel, heightAt: (p: Vec2) => number): NonNullable<SceneryView['gateNames']> => road.ends.slice(1).map((e, i) => (
  { text: gateName(e.to!, road.spec.names), behind: gateName('road'), at: v3(e.at.x, heightAt(e.at), e.at.z), facing: facingOf(e.yaw), fails: (road.spec.bad[i] ?? 0) >= 2 }))

/** R386: the park's own name on the ribs that stand over its roads, its tubes dead. */
export const nameOnRibs = (land: LandLevel, road: RoadLevel, heightAt: (p: Vec2) => number): NonNullable<SceneryView['gateNames']> => land.stands.filter((s) => s.kind === 'mark' && s.of === 'garden' && s.look === undefined && road.lines.some((l) => offLine(l, s.at).d < 1)).map((s) => (
  { text: MARK_BOARD.ribs, at: v3(s.at.x, heightAt(s.at), s.at.z), facing: s.yaw, fails: false, dark: true, ribs: true }))

/** R386: the names of its arms where they part, at each arm's own mouth. */
export const namesAtTurns = (road: RoadLevel, heightAt: (p: Vec2) => number): NonNullable<SceneryView['gateNames']> => (road.turns ?? []).map((t) => (
  { text: gateName(road.spec.to[t.arm]!, road.spec.names), at: v3(t.at.x, heightAt(t.at), t.at.z), facing: t.yaw, fails: (road.spec.bad[t.arm] ?? 0) >= 3, turn: true }))

/**
 * R375 (far-6, 213: two security huts seventy metres apart, alike to a hair: "I thought I had walked in a circle"): each hut on the night's roads has a number of its own on its roof, no two the same in
 * a night, turned to the side the road goes by on.
 */
export const numbersOver = (level: BreachLevel, road: RoadLevel, heightAt: (p: Vec2) => number): NonNullable<SceneryView['gateNames']> => level.stations.map((s, i) => {
  const at = cellCentreWorld(s.cell, level.cellWorldMetres), l = [...road.lines].sort((p, q) => offLine(p, at).d - offLine(q, at).d)[0]!, by = pointAlong(l, offLine(l, at).along).at, dx = by.x - at.x, dz = by.z - at.z
  return { text: String(3 * road.spec.late + i + 1), at: v3(at.x, heightAt(at), at.z), facing: Math.abs(dx) > Math.abs(dz) ? Math.sign(dx) * (Math.PI / 2) : dz > 0 ? 0 : Math.PI, fails: false, hut: true }
})

/** The same over an area's gate on its road, seen from within: the road is what it leads to; from without, the area (`of`). */
export const nameOverGate = (gate: { readonly at: Vec2; readonly yaw: number }, heightAt: (p: Vec2) => number, of?: Goal, names?: ZoneNames): NonNullable<SceneryView['gateNames']>[number] => ({ text: gateName('road'), ...(of === undefined ? {} : { behind: gateName(of, names) }), at: v3(gate.at.x, heightAt(gate.at), gate.at.z), facing: facingOf(gate.yaw), fails: false })

/** The smoke over the areas it goes to (R341), each as far past its gate as the area's middle is, and none over one that is as it was. */
const PAST_GATE = 250
export const smokeOver = (road: RoadLevel): NonNullable<SceneryView['smoke']> => road.ends.slice(1).flatMap((e, i) => {
  const bad = road.spec.bad[i] ?? 0
  // Its gate's face looks along the road, into this leg: past it is the other way.
  const at = { x: e.at.x + exact.sin(e.yaw) * PAST_GATE, z: e.at.z + exact.cos(e.yaw) * PAST_GATE }
  return bad < 1 ? [] : [{ at: v3(at.x, 0, at.z), strength: Math.min(3, bad) as 1 | 2 | 3 }]
})

/** Its signposts: a board for each arm a post speaks of, turned the way that arm goes on from there, and one back the way he came. */
export const roadSignposts = (road: RoadLevel, heightAt: (p: Vec2) => number): SignpostView[] => [...(road.labels ?? []).map(({ at, to, text }) => ({ at: v3(at.x, heightAt(at), at.z), facing: to, boards: [{ text, to }] })), ...road.posts.map(({ at, arms, shut, stub }) => {
  const toward = (p: Vec2): number => exact.atan2(p.x - at.x, p.z - at.z), by = shut === undefined ? undefined : road.shut?.[shut]
  if (by !== undefined) { const q = pointAlong(road.lines[by.arm]!, offLine(road.lines[by.arm]!, at).along).along; return { at: v3(at.x, heightAt(at), at.z), facing: exact.atan2(-q.x, -q.z), boards: [{ text: gateName(by.area, road.spec.names), to: toward(by.at) }] } }
  const on = (arm: number, metres: number): Vec2 => { const l = road.lines[arm]!; return pointAlong(l, Math.max(0, offLine(l, at).along + metres)).at }
  // R437: and one for the road that leaves here and is shut.
  const back = toward(on(arms[0]!, -24)), aside = stub === undefined ? undefined : road.stubs?.[stub]
  return { at: v3(at.x, heightAt(at), at.z), facing: back, boards: [...arms.map((i) => ({ text: gateName(road.spec.to[i]!, road.spec.names), to: toward(on(i, 34)) })), ...(aside === undefined ? [] : [{ text: gateName(aside.to, road.spec.names), to: exact.atan2(aside.out.x, aside.out.z) }]), { text: gateName(road.spec.from, road.spec.names), to: back }] }
})]

/** How far a drift of the day's meadow reaches from the middle of its cell. */
const DRIFT = 13.5
/** The day's meadow keeps off the road, and off the hollow the town lies in, over which a drift hung in the air: its drifts, sand gardens among them, have no body, and a jeep went through one as through a wreck (playtest far-2, 153). */
export const besideRoad = (road: RoadLevel, meadow: MeadowView, m: number): MeadowView => ({ ...meadow, clear: meadow.clear.filter((c) => { const at = cellCentreWorld(c, m); return road.lines.every((l) => offLine(l, at).d > DRIFT + ROAD_LIES.half) && (road.town === undefined || fromGate(road.town.gate, at).s < -DRIFT) }) })
