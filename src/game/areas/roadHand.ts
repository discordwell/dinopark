/**
 * What he sets for those who sit by the road (R432; core/areas/roadThings.ts): how it stands there by day; the card that opens as he presses one of them, with the four things he may set for them (the owner, 2026-12-27: "you have an
 * option for each one to build something for them"); and what the garden's hand is over a place of theirs, which no area's ground reaches: with a bench, a lamp, a roof or flowers in it he comes near one of them, and there it stands,
 * with its price; with the garden's own way of taking up, whatever of his is under it goes. Metres of the island. No page in it.
 */
import type { Goal, RoadKind, RoadThing } from '../../contract/journey.ts'
import type { EntityView } from '../../contract/view.ts'
import { campsAt } from '../../core/areas/campsOut.ts'
import { isRoadKind, ROAD_DRAWN, ROAD_KINDS, ROAD_REACH, roadAfter, roadSpots, thingAt, type RoadAct } from '../../core/areas/roadThings.ts'
import type { Isle } from '../../core/areas/state.ts'
import { OURS, areaSpec } from '../../core/data/areas.ts'
import { sitsAt } from '../../core/data/landmarks.ts'
import { INK_COMES, type SceneryKind } from '../../core/data/scenery.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { roadThingDrawn } from '../../core/view/findsView.ts'
import { ROAD_SAYS } from '../../core/view/campWords.ts'
import { small } from '../../core/view/gardenView.ts'
import { esc } from '../builder/panels.ts'
import type { Light } from '../running/dusk.ts'

const TO_VIEW = Math.PI / 4, RIGHT = { x: Math.cos(TO_VIEW), z: -Math.sin(TO_VIEW) }
/** A place on the bench there, so far along it from its middle. */
export function seatOn(by: Goal, along: number): Vec2 { const { bench } = roadSpots(by); return { x: bench.x + RIGHT.x * along, z: bench.z + RIGHT.z * along } }

export function roadThingView(t: Pick<RoadThing, 'by' | 'kind' | 'ink'>, tint: EntityView['tint'] = 'none'): EntityView {
  const at = roadSpots(t.by)[t.kind]
  return { key: `byroad:${t.by}:${t.kind}:${tint}`, ...roadThingDrawn(t), at: { x: at.x, y: 0.1, z: at.z }, facing: TO_VIEW, clip: null, clipTime: 0, scale: ROAD_DRAWN[t.kind].scale, length: null, tint }
}
/** Metres of ground his lamp lights there, twice, as his own in an area. */
const LIT = [22, 9] as const
export const roadThingLights = (all: readonly RoadThing[]): readonly Light[] => all.flatMap((t) => (t.kind === 'lamp' ? LIT.map((r) => ({ ...roadSpots(t.by).lamp, r })) : []))

/** Where their card hangs from: clear of them, at their right on the page. */
export const cardFrom = (by: Goal): Vec2 => ({ x: sitsAt(by)[0] + RIGHT.x * CARD_OFF, z: sitsAt(by)[1] + RIGHT.z * CARD_OFF })
const CARD_OFF = 15
/** What the card's own button does: sets the thing in the colour it comes in, or takes it up. */
export const cardAct = (isle: Isle, by: Goal, kind: RoadKind): RoadAct => ({ do: 'byRoad', by, kind, ink: thingAt(isle, by, kind) ? null : INK_COMES[kind] ?? 0 })
/** The four things, each with its price; one that stands there with what it brings back. */
export function roadCard(isle: Isle, by: Goal, shut: string): string {
  const one = (kind: RoadKind): string => {
    const act = cardAct(isle, by, kind), { priceM } = roadAfter(isle, act)!, dear = priceM > isle.cashM
    return `<div class="r"><button data-a="forThem" data-key="${by}" data-v="${kind}"${dear ? ' disabled' : ''}>${esc((act.ink === null ? ROAD_SAYS.up : ROAD_SAYS.sets)[kind])} <span class="n${dear ? ' bad' : ''}">${priceM < 0 ? '+' : ''}${small(Math.abs(priceM))}</span></button></div>`
  }
  return `<div class="h"><b>${esc(ROAD_SAYS.card)}</b>${shut}</div>${ROAD_KINDS.map(one).join('')}`
}

/** Before whose gate he is, with something in his hand: the nearest place of theirs, on no area's ground; null: at none. */
export function placeUnder(isle: Isle, p: Vec2): Goal | null {
  if ([...OURS, ...isle.areas.map((a) => a.id)].some((a) => { const s = areaSpec(a); return p.x >= s.x && p.x < s.x + 720 && p.z >= s.z && p.z < s.z + 480 })) return null
  const near = campsAt(isle).map(({ by }) => ({ by, d: Math.hypot(sitsAt(by)[0] - p.x, sitsAt(by)[1] - p.z) })).sort((a, b) => a.d - b.d)[0]
  return near && near.d <= ROAD_REACH ? near.by : null
}

export interface RoadHand {
  /** What a press does; null: nothing. */
  readonly act: RoadAct | null
  /** What it costs, $M; below nothing: what it brings back. */
  readonly priceM: number
  readonly text: string
  readonly bad: boolean
  readonly ghost: readonly EntityView[]
}
/** What is in the garden's hand, over one of their places; null: it is over none of them, and the garden's own business. */
export function roadHand(isle: Isle, held: SceneryKind | 'take' | null, ink: number, p: Vec2 | null): RoadHand | null {
  const by = held && p ? placeUnder(isle, p) : null
  if (!held || !p || by === null) return null
  const no = (text: string): RoadHand => ({ act: null, priceM: 0, text, bad: true, ghost: [] })
  if (held === 'take') {
    const spots = roadSpots(by), under = (isle.byRoad ?? []).filter((t) => t.by === by).map((t) => ({ t, d: Math.hypot(spots[t.kind].x - p.x, spots[t.kind].z - p.z) - ROAD_DRAWN[t.kind].half })).sort((a, b) => a.d - b.d)[0]
    if (!under || under.d > 3) return no(ROAD_SAYS.nothing)
    const act: RoadAct = { do: 'byRoad', by, kind: under.t.kind, ink: null }
    return { act, priceM: roadAfter(isle, act)!.priceM, text: ROAD_SAYS.up[under.t.kind], bad: false, ghost: [roadThingView(under.t, 'highlight')] }
  }
  if (!isRoadKind(held)) return no(ROAD_SAYS.only)
  const kind: RoadKind = held, act: RoadAct = { do: 'byRoad', by, kind, ink: kind === 'roof' ? 0 : ink }, after = roadAfter(isle, act)
  if (!after) return no(ROAD_SAYS.has)
  return { act, priceM: after.priceM, text: thingAt(isle, by, kind) ? ROAD_SAYS.other : ROAD_SAYS.sets[kind], bad: false, ghost: [roadThingView({ by, kind, ink: act.ink! }, 'ghostOk')] }
}
