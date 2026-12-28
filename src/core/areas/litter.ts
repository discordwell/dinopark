/**
 * What the big night left lying (R409). far-8, who had walked by it all: "Some fences had claw marks and a hole, and that was all I saw left of the night. I saw no wreck and no siren." So in
 * the morning the wrecked helicopters lie on the airfield, the smashed jeeps by the roads and the trees across them, each where it lay; and in a day or two a lorry comes for each,
 * stands by it a while, and tows it away along the island's own roads, for whoever looks. What stood below ground nobody sees by day. Metres of the island; functions of the island alone.
 */
import type { LitterThing } from '../../contract/journey.ts'
import { LITTER, areaSpec } from '../data/areas.ts'
import { wayOut } from '../frontback/onFoot.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { metresOf, offLine, pointAlong } from '../journey/roadLine.ts'
import { alongRoads } from '../paper/isle.ts'
import { hypot2, atan2 } from '../geom/exactMath.ts'
import { MONTH_TICKS, ofMonth } from '../running/clock.ts'
import { areaUnder, waysOn, type Area, type Isle } from './state.ts'

/** `day`: isle.day of the morning after. */
export type Litter = LitterThing & { readonly day: number }
/** One of them now: where it lies or is towed, which way it points; and its lorry, once that has come. */
export interface LitterNow { readonly key: string; readonly what: Litter['what']; readonly at: Vec2; readonly turn: number; readonly lorry?: { readonly at: Vec2; readonly turn: number; readonly drives: boolean } }

/** The roads there are now. */
const roadsOf = (isle: Partial<Pick<Isle, 'areas'>>): readonly (readonly Vec2[])[] => waysOn({ areas: isle.areas ?? [] }).roads.map((r) => r.line)
/** Everything that lay in the areas and on the roads he went by, on the island he wakes to. */
export const withLitter = (isle: Isle, all: readonly LitterThing[], day: number): Isle => (all.length ? { ...isle, litter: all.map((l) => ({ ...l, day })) } : isle)
/** Without what has been taken away by this day; the same island where nothing has. */
export function litterDawn(isle: Isle): Isle {
  const left = isle.litter?.filter((l) => isle.day <= l.day + LITTER.lies[l.what])
  if (!isle.litter || left!.length === isle.litter.length) return isle
  const { litter: _, ...rest } = isle
  return left!.length ? { ...rest, litter: left! } : rest
}

const ways = new Map<string, { readonly site: unknown; readonly way: readonly Vec2[] | null }>()
/** Over the ground of one of his areas, round whatever stands there, to the edge of it nearest to the halt of its road; null where it is shut in. */
function overHisGround(isle: Isle, l: Litter, { site, id }: Area): readonly Vec2[] | null {
  const s = areaSpec(id), { x: hx, z: hz } = waysOn(isle).halt(id), foot = wayOut(site, { x: l.x - s.x, z: l.z - s.z }, { x: hx - s.x, z: hz - s.z })
  return foot && [...foot.map((p) => ({ x: p.x + s.x, z: p.z + s.z })), { x: hx, z: hz }]
}
/** From where it lies to the nearest road, and by the roads to the landing, where the ship takes it. Null: there is no way for a lorry, and it is gone the next morning. */
function wayOff(isle: Isle, l: Litter): readonly Vec2[] | null {
  const area = isle.areas && areaUnder(isle, l), key = `${l.x}:${l.z}`, known = ways.get(key)
  if (known && known.site === area?.site) return known.way
  const foot = area ? overHisGround(isle, l, area) : undefined, way = foot === null ? null : byRoad(isle, foot ? { ...l, ...foot.at(-1)! } : l, foot ? [{ x: l.x, z: l.z }, ...foot] : [])
  ways.set(key, { site: area?.site, way })
  return way
}
function byRoad(isle: Isle, l: Vec2, before: readonly Vec2[]): readonly Vec2[] {
  const roads = roadsOf(isle), here = { x: l.x, z: l.z }, near = roads.map((line) => ({ line, o: offLine(line, here) })).sort((a, b) => a.o.d - b.o.d)[0]!, on = pointAlong(near.line, near.o.along).at
  const way = [...before, here, on, ...alongRoads(roads, on, waysOn({ areas: isle.areas ?? [] }).halt('landing'))]
  return way.filter((p, i) => i === 0 || hypot2(p.x - way[i - 1]!.x, p.z - way[i - 1]!.z) > 0.5)
}
const turnAt = (way: readonly Vec2[], s: number): number => { const a = pointAlong(way, s).along; return atan2(a.x, a.z) }

const onRoad = new Map<string, boolean>()
/** Whether something lies on a road yet, that is not being towed: nothing drives on the island's roads till the last of it is cleared. */
export const roadsShut = (all: readonly LitterNow[], isle: Pick<Isle, 'areas'>): boolean => all.some((l) => {
  if (l.lorry?.drives || l.what === 'helicopter') return false
  const key = `${l.at.x}:${l.at.z}`, known = onRoad.get(key) ?? roadsOf(isle).some((r) => offLine(r, l.at).d < LITTER.onRoad)
  onRoad.set(key, known)
  return known
})
/** Where each of them is at a tick. The lorries come one after another, so that one man can see them all. */
export function litterNow(isle: Isle, tick: number): readonly LitterNow[] {
  const now = ofMonth(tick) / MONTH_TICKS
  const goes = new Map<number, number>()
  return (isle.litter ?? []).flatMap((l, i): LitterNow[] => {
    const last = l.day + LITTER.lies[l.what], nth = goes.get(last) ?? 0, key = `${l.what}:${i}`, lies: LitterNow = { key, what: l.what, at: { x: l.x, z: l.z }, turn: l.turn }
    goes.set(last, nth + 1)
    if (isle.day < last) return [lies]
    if (isle.day > last) return []
    const comes = LITTER.from + (nth % LITTER.aMonth) * LITTER.apart, off = comes + LITTER.loads
    if (now < comes) return [lies]
    const way = wayOff(isle, l)
    if (!way) return [lies]
    const beside = Math.min(LITTER.stands, metresOf(way))
    if (now < off) return [{ ...lies, lorry: { at: pointAlong(way, beside).at, turn: turnAt(way, beside), drives: false } }]
    const s = (now - off) * LITTER.metres
    if (s + beside >= metresOf(way)) return []
    return [{ key, what: l.what, at: pointAlong(way, s).at, turn: turnAt(way, s + 0.1), lorry: { at: pointAlong(way, s + beside).at, turn: turnAt(way, s + beside), drives: true } }]
  })
}
/** How far apart two places are, for whoever asks whether one is by another. */
export const apart = (a: Vec2, b: Vec2): number => hypot2(a.x - b.x, a.z - b.z)
