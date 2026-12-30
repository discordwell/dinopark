/**
 * The wall the town had built from the ends of its gate round the guests' way in (2026-12-23). The owner, 2026-12-19: "there is a way out to the town but the gates are
 * completely locked down as an emergency measure (that the town insisted on when the park was being built)". The gate had stood by itself across the road, and on every ground
 * one could walk round it to the town's side. From each end of it the wall now runs to the visitor centre's ground, round that, and to the site's edge behind it, or, where the site goes
 * on, along its back: who is inside has come through the gate. Laid on the one night alone, after an area's houses and before the land, which keeps its roads and yards off it.
 * Drawn as the moat pens' wall (view/firstPersonView.ts `townWallPieces`).
 * 597 (playtest far-11, 2026-12-27; one who mends lifts: "I walked ROUND its post, 5 m, and was already on the outer side. A gate four metres high with nothing beside it"): so stands every great gate of the night
 * across the island, an area's and a road's (`roadWalls`), and not the town's alone. src/core/testing/roundGates.ts asks whether anybody gets round one.
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { ParkState } from '../../contract/park.ts'
import type { RoadEnd } from '../../contract/journey.ts'
import { SITE } from '../data/scale.ts'
import { add, distance, forward, right, scale, type Bounds, type Vec2 } from '../geom/vec2.ts'
import { boundsOf } from '../land/place/site.ts'
import { shapeBounds, signedDistance, type Collider } from '../geom/shapes.ts'
import { cellOfWorld, cellX, cellY } from '../ids.ts'
import { buildingCells } from '../park/footprint.ts'

export const TOWN_WALL = {
  /** The gate's own half (gate.containment), and how thick and how high the wall is (fence.heavy). */
  gate: 12, thick: 1.5, high: 4.7,
  /** One bay, metres, short enough to stand on ground that rises along it. */
  bay: 4,
} as const

/** Where a bay stands: sunk to the lowest ground under it, and what is highest there, so nobody ducks under it on a slope. */
export function wallFoot(a: Vec2, b: Vec2, ground: (p: Vec2) => number): { readonly low: number; readonly high: number } {
  const l = Math.max(1e-6, distance(a, b))
  const n = { x: -(b.z - a.z) / l, z: (b.x - a.x) / l }
  const y = [0, 0.5, 1].flatMap((t) => [-1, 1].map((s) => ground({ x: a.x + (b.x - a.x) * t + n.x * s, z: a.z + (b.z - a.z) * t + n.z * s })))
  return { low: Math.min(...y), high: Math.max(...y) }
}

/**
 * Whether a place lies on the town's side of the great gate, in the strip between its two ends and out from its line: ground the wall takes from whoever is inside. Asked before the wall is laid, for the keepers'
 * gate of a pen beside the gatehouse (R449: a zone's gate stands in its middle, with pens to either side; until then it was at the edge of the site). He came up in such a pen and was shut in with it.
 */
export function townSide({ way }: Pick<BreachLevel, 'way'>, p: Vec2): boolean {
  if (way === undefined) return false
  const { at, yaw } = way.town.gate, out = scale(forward(yaw), -1), side = right(yaw), d = { x: p.x - at.x, z: p.z - at.z }
  return d.x * out.x + d.z * out.z > -TOWN_WALL.thick && Math.abs(d.x * side.x + d.z * side.z) < TOWN_WALL.gate
}

/** The ground inside a wall that is laid: nothing is dug there, or a drain's bore comes out behind the gate (a furnished zoo's did: one crept in from a pen and was shut in with the town). */
export function townGround(level: Pick<BreachLevel, 'geometry'>): Bounds[] {
  const ends = level.geometry.colliders.flatMap((c) => (c.id.startsWith('way:wall:') && c.shape.kind === 'wall' ? [c.shape.a, c.shape.b] : []))
  return ends.length === 0 ? [] : [boundsOf(ends.map((p) => ({ min: p, max: p })))]
}

/**
 * On a road of the journey (R339) the wall runs from the two ends of a gate across it: on the road to the town, whose end is all the town's, as far as the ground does; at the gate of an area `ROAD_WINGS` metres
 * from its middle, where the reserve's wire goes on from it (journey/landEnds.ts). 597: till 2026-12-27 those stood free, and one walked round the post.
 */
export function wallAcross({ at, yaw }: { readonly at: Vec2; readonly yaw: number }, ground: Bounds, wide = Infinity): (readonly [Vec2, Vec2])[] {
  const side = right(yaw), inside = (p: Vec2): boolean => p.x >= ground.min.x && p.x <= ground.max.x && p.z >= ground.min.z && p.z <= ground.max.z, out: (readonly [Vec2, Vec2])[] = []
  for (const hand of [-1, 1]) for (let from: number = TOWN_WALL.gate; from < wide; from += TOWN_WALL.bay) {
    const [a, b] = [from, from + TOWN_WALL.bay].map((m) => add(at, scale(side, hand * m))) as [Vec2, Vec2]
    if (!inside(a)) break
    out.push([a, b])
  }
  return out
}
/** How far from its middle the wall at an area's gate runs on a road: three bays to either side, the last of them past where the wire turns out round the gate (LAND_ENDS.gate). */
export const ROAD_WINGS = TOWN_WALL.gate + 3 * TOWN_WALL.bay
const bodyOf = ([a, b]: readonly [Vec2, Vec2], i: number): Collider => ({ id: `way:wall:${i}`, shape: { kind: 'wall', a, b, thickness: TOWN_WALL.thick }, blocksMove: true, blocksSight: true })

/**
 * The walls at a road's gates. The town's runs on along its side as far as the ground does, and on 3 roads of 1332 it stood across the gate he had come out by (2026-12-29): no bay stands within another gate's own half of its
 * middle. `all`: every one, on a road begun before that.
 */
export const roadWalls = (ends: readonly RoadEnd[], ground: Bounds, all = false): Collider[] =>
  ends.flatMap((e) => wallAcross(e, ground, e.to === 'town' ? Infinity : ROAD_WINGS).map((bay) => ({ e, bay }))).map(({ e, bay }, i) => ({ e, body: bodyOf(bay, i) }))
    .filter(({ e, body }) => all || !ends.some((o) => o !== e && signedDistance(body.shape, o.at).distance < TOWN_WALL.gate)).map(({ body }) => body)

/** `last`: it is the area whose sensor is the night's last. */
export function townWall(level: BreachLevel, park: ParkState, last = false): Collider[] {
  const { way, cellWorldMetres: m } = level
  if (way === undefined || park.visitorCenter === null) return []
  const { at, yaw } = way.town.gate
  const [out, side] = [scale(forward(yaw), -1), right(yaw)]
  /** Metres out of the gate toward the town, and to its side. */
  const of = (p: Vec2): readonly [number, number] => [(p.x - at.x) * out.x + (p.z - at.z) * out.z, (p.x - at.x) * side.x + (p.z - at.z) * side.z]
  const corners = buildingCells('visitorCenter', park.visitorCenter).flatMap((c) => [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => of({ x: (cellX(c) + i!) * m, z: (cellY(c) + j!) * m })))
  const [near, far] = [Math.max(0, Math.min(...corners.map((c) => c[0]))), Math.max(...corners.map((c) => c[0]))]
  // The visitor centre is behind the gate, or this is no such ground.
  if (far <= 0) return []
  const G = TOWN_WALL.gate
  const [left, rightmost] = [Math.min(-G, ...corners.map((c) => c[1])), Math.max(G, ...corners.map((c) => c[1]))]
  const edge = Math.max(...[[0, 0], [SITE.width * m, 0], [0, SITE.height * m], [SITE.width * m, SITE.height * m]].map(([a, b]) => of({ x: a!, z: b! })[0]))
  const open = edge - far > 1, on = ([u, v]: readonly [number, number]): Vec2 => add(at, add(scale(out, u), scale(side, v)))
  /** Whether a square beside the gate, `u` out from its line and next to it on one hand, has nothing in it: no walk, no hut, no pen, nothing of his. */
  const bare = (u: number, hand: number): boolean => {
    const mid = on([u, hand * 2 * G]), c = cellOfWorld(mid, m)
    return c !== null && level.grid[c] === 'open' && !level.geometry.colliders.some((q) => { if (!q.blocksMove || /^(trunk|water|body|site):/.test(q.id)) return false; const b = shapeBounds(q.shape); return b.max.x > mid.x - m / 2 && b.min.x < mid.x + m / 2 && b.max.z > mid.z - m / 2 && b.min.z < mid.z + m / 2 })
  }
  // 597: one sees from before the gate that it stands in a wall: on each hand it runs on from the gate's own line for a square, where nothing stands there, and goes back from there. Else it goes back from the gate's end.
  const back = open ? far : edge, sides = ([[-1, left], [1, rightmost]] as const).map(([hand, wide]) => {
    if (Math.abs(wide) > G) return bare(0, hand) ? { wide, line: [[0, hand * G], [0, wide], [far, wide]] } : { wide, line: [[0, hand * G], [near, hand * G], [near, wide], [far, wide]] }
    // In the night's last area that ground is theirs: beside the gate stands the wire they went over (R377, journey/tide.ts).
    const all = !last && Array.from({ length: Math.ceil((back - m / 2) / m) + 1 }, (_, k) => k * m).every((u) => bare(u, hand)), w = all ? hand * (G + m) : wide
    return { wide: w, line: all ? [[0, hand * G], [0, w], [far, w]] : [[0, w], [far, w]] }
  }) as { readonly wide: number; readonly line: (readonly [number, number])[] }[]
  const lines = [...sides.map((s) => s.line), ...(open ? [[[far, sides[0]!.wide], [far, sides[1]!.wide]] as (readonly [number, number])[]] : [])]
  const solids = level.geometry.colliders.filter((c) => c.blocksMove && c.id.startsWith('built:') && (c.band === undefined || (c.band.from < 0.4 && c.band.to > 2.2)))
  const bays = lines.flatMap((line) => line.slice(1).flatMap((b, i) => {
    const [p, q] = [on(line[i]!), on(b)]
    const n = Math.round(distance(p, q) / TOWN_WALL.bay) || (distance(p, q) > 0.1 ? 1 : 0)
    return Array.from({ length: n }, (_, k): readonly [Vec2, Vec2] => [add(p, scale({ x: q.x - p.x, z: q.z - p.z }, k / n)), add(p, scale({ x: q.x - p.x, z: q.z - p.z }, (k + 1) / n))])
  }))
  // Where a house's own wall stands on the line, that is the wall.
  const stands = ([p, q]: readonly [Vec2, Vec2]): boolean => [0.1, 0.3, 0.5, 0.7, 0.9].every((t) => { const c = { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t }; return solids.some((s) => signedDistance(s.shape, c).distance < 0.4) })
  return bays.filter((b) => !stands(b)).map(bodyOf)
}
