/**
 * What he had set by the island's roads for those who sat there of an evening (R432, till 2026-12-28; core/areas/roadThings.ts): how it stands there by day, and that the garden's own way of taking up takes it from there. Those people are
 * about on his land now, and what he builds for one of them stands where he likes (13 "People"; game/running/folk.ts): nothing new is set by a road. Metres of the island. No page in it.
 */
import type { Goal, RoadThing } from '../../contract/journey.ts'
import type { EntityView } from '../../contract/view.ts'
import { campsAt } from '../../core/areas/campsOut.ts'
import { ROAD_DRAWN, ROAD_REACH, roadAfter, roadSpots, type RoadAct } from '../../core/areas/roadThings.ts'
import { areaUnder, waysOn, type Isle } from '../../core/areas/state.ts'
import type { IsleWays } from '../../core/squares/ways.ts'
import type { SceneryKind } from '../../core/data/scenery.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { roadThingDrawn } from '../../core/view/findsView.ts'
import { ROAD_UP } from '../../core/view/campWords.ts'
import type { Light } from '../running/dusk.ts'

const TO_VIEW = Math.PI / 4

export function roadThingView(ways: IsleWays, t: Pick<RoadThing, 'by' | 'kind' | 'ink'>, tint: EntityView['tint'] = 'none'): EntityView {
  const at = roadSpots(ways, t.by)[t.kind]
  return { key: `byroad:${t.by}:${t.kind}:${tint}`, ...roadThingDrawn(t), at: { x: at.x, y: 0.1, z: at.z }, facing: TO_VIEW, clip: null, clipTime: 0, scale: ROAD_DRAWN[t.kind].scale, length: null, tint }
}
/** Metres of ground his lamp lights there, twice, as his own in an area. */
const LIT = [22, 9] as const
export const roadThingLights = (ways: IsleWays, all: readonly RoadThing[]): readonly Light[] => all.flatMap((t) => (t.kind === 'lamp' ? LIT.map((r) => ({ ...roadSpots(ways, t.by).lamp, r })) : []))

/** Before whose gate he is with his hand: the nearest place of theirs, on no area's ground; null: at none. */
export function placeUnder(isle: Isle, p: Vec2): Goal | null {
  if (areaUnder(isle, p)) return null
  const near = campsAt(isle).map(({ by }) => { const at = waysOn(isle).sits(by); return { by, d: Math.hypot(at.x - p.x, at.z - p.z) } }).sort((a, b) => a.d - b.d)[0]
  return near && near.d <= ROAD_REACH ? near.by : null
}

export interface RoadHand {
  /** What a press does. */
  readonly act: RoadAct
  /** What it costs, $M; below nothing: what it brings back. */
  readonly priceM: number
  readonly text: string
  readonly ghost: readonly EntityView[]
}
/** The garden's hand as it takes up, over something of his by a road; null: it is over none, and the garden's own business. */
export function roadHand(isle: Isle, held: SceneryKind | 'take' | null, p: Vec2 | null): RoadHand | null {
  const by = held === 'take' && p && isle.byRoad?.length ? placeUnder(isle, p) : null
  if (!p || by === null) return null
  const spots = roadSpots(waysOn(isle), by), under = (isle.byRoad ?? []).filter((t) => t.by === by).map((t) => ({ t, d: Math.hypot(spots[t.kind].x - p.x, spots[t.kind].z - p.z) - ROAD_DRAWN[t.kind].half })).sort((a, b) => a.d - b.d)[0]
  if (!under || under.d > 3) return null
  const act: RoadAct = { do: 'byRoad', by, kind: under.t.kind, ink: null }
  return { act, priceM: roadAfter(isle, act)!.priceM, text: ROAD_UP[under.t.kind], ghost: [roadThingView(waysOn(isle), under.t, 'highlight')] }
}
