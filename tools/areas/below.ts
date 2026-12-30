/**
 * His staff paths as the tunnels they are to be (the owner, 2026-12-29: "The staff paths are presumably tunnels and should be drawn in the day park as such!"), beside the two things the night has in their place: the open
 * trenches (land/place/lanes.ts) and the tunnels it makes up between a hall of its own and the hatches (breach/zones.ts). Numbers of one zone; tools/areas/nightGround.ts --things asks it, tools/areas/thingsTable.ts adds up.
 */
import { onFoot } from '../../src/core/breach/roomPlace.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Area } from '../../src/core/areas/state.ts'
import { zoneDay } from '../../src/core/areas/night.ts'
import { NOT_HIS } from '../../src/core/areas/site.ts'
import { converted } from '../../src/core/convert/table.ts'
import { CELL_WORLD_METRES as M } from '../../src/core/data/scale.ts'
import { KIND, W, cellOf, doorOf, isLane, isPath, penEnds, sideOf, squareCells, xOf, yOf } from '../../src/core/frontback/park.ts'
import { LEG_GATE } from '../../src/core/data/journey.ts'
import { add as addTo, distance, forward, scale, type Bounds, type Spot, type Vec2 } from '../../src/core/geom/vec2.ts'
import { ROOM } from '../../src/core/data/room.ts'
import { PERSON, wayBetween } from '../../src/core/ground/ways.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { alongWay, groundOf, surfaceAt } from '../../src/core/land/ground.ts'

export type Above = 'plain ground' | 'the staff path itself' | 'his walk' | 'a pen' | 'a house' | 'the river' | 'the riders\' trail' | 'land that is not his'
export interface Below {
  readonly pens: number
  /** Pens a staff path comes to by day; of those the ones joined to a yard's door by it; the way from there to the hatch, metres. */
  readonly reached: number
  readonly joined: number
  readonly ways: readonly number[]
  /** Of the joined, those whose way as it lies goes under the river, through rock, or by the square before another pen's gate. */
  readonly wayWet: number
  readonly wayRock: number
  readonly wayShared: number
  /** Dug freely from any yard's door under everything but pens and land that is not his: metres to each pen that can be come to with neither the river nor rock crossed; and how many cannot, for the river alone, for rock alone, or whatever is allowed. */
  readonly dug: readonly number[]
  readonly cannot: { readonly river: number; readonly rock: number; readonly either: number; readonly atAll: number }
  /** Pens the night gives a hatch; their tunnels, metres; and how many of their gates stand where his lane comes to the pen. */
  readonly hatches: number
  readonly tunnels: readonly number[]
  readonly gatesAtLane: number
  /** By how many sides a pen has all along it free ground of his or a walk (0 to 4), and by how many a walk alone. */
  readonly openSides: readonly number[]
  readonly walkSides: readonly number[]
  /** Yards (the first of them the zone's own), parts his lanes fall into, and parts of them with a pen but no yard. */
  readonly yards: number
  readonly parts: number
  readonly partsWithoutYard: number
  readonly squares: number
  /** Squares four in a block, rings besides, ends that lead to no gate, door or yard, and doors of other houses (huts, the command center) on a lane. */
  readonly blocks: number
  readonly rings: number
  readonly deadEnds: number
  readonly otherDoors: number
  /** Squares of it that are his walk too, water, or the riders' trail. */
  readonly underWalk: number
  readonly underWater: number
  readonly underTrail: number
  /** Arms with a pen that leave the first yard's door: ways out of a hall there that do not share their first metres; and the pens of the fullest of them. */
  readonly arms: number
  readonly fullest: number
  /** The night's hall today: from its middle to the nearest yard, metres; and whether as large a hall goes under a yard clear of every pen and on his own land, moved no more than half a square. */
  readonly hallOff: number | null
  readonly hallFits: boolean | null
  readonly hall: string | null
  /** What lies over the tunnels, metres: his staff paths taken as tunnels, and the night's own. */
  readonly overHis: Partial<Record<Above, number>>
  readonly overNights: Partial<Record<Above, number>>
  /** The trenches: metres dug, squares left level, stairs out of them, footbridges over them, courts before gates with no lane. */
  readonly trench: number
  readonly level: number
  readonly stairs: number
  readonly bridges: number
  readonly courts: number
  /** His own shortest ways from the zone's gate to the keepers' gate of each pen with a hatch: how many, their metres, the metres of them in a trench, and those with ten metres and more in one. */
  readonly goes: number
  readonly goMetres: number
  readonly goMetresIn: number
  readonly goesIn: number
  /** Rounds of hunters outside the pens, those of them that go through a trench, and the metres they go in one of all they go. */
  readonly rounds: number
  readonly roundsIn: number
  readonly roundMetres: number
  readonly roundMetresIn: number
}

const centre = (c: number): Vec2 => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M })
const beside = (c: number): number[] => ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([dx, dy]) => cellOf(xOf(c) + dx, yOf(c) + dy)).filter((n) => n >= 0)

/** Where a pen's keepers' gate hangs by day: the middle of its back, on the fence's line (core/convert/day.ts). */
const gateOf = (area: Area): ReadonlyMap<number, Vec2> => new Map([...converted(zoneDay(area)).things.values()].flatMap((t) => (t.kind === 'keepersDoor' ? [[t.is.pen as number, t.at] as const] : [])))

export function belowOf(area: Area, { level }: BreachAct): Below {
  const { site } = area, land = level.land!, g = groundOf(land), ride = new Set(area.ride ?? []), hung = gateOf(area)
  const lane = new Set<number>()
  site.kind.forEach((k, c) => { if (isLane(k)) lane.add(c) })
  const joins = (c: number): number[] => beside(c).filter((n) => lane.has(n))
  const yards = site.buildings.filter((b) => b.kind === 'lab' || b.kind === 'yard'), doors = yards.map(doorOf).filter((c) => lane.has(c))
  const others = site.buildings.filter((b) => !yards.includes(b)).map(doorOf).filter((c) => lane.has(c)), backs = site.pens.map((p) => penEnds(p).back)

  // ---- its parts
  const part = new Map<number, number>()
  let parts = 0
  for (const c of lane) if (!part.has(c)) { const queue = [c]; part.set(c, parts); for (const q of queue) for (const n of joins(q)) if (!part.has(n)) { part.set(n, parts); queue.push(n) } parts++ }
  const withYard = new Set(doors.map((d) => part.get(d)!)), withPen = new Set(backs.filter((c) => lane.has(c)).map((c) => part.get(c)!))
  const far = new Map<number, number>(doors.map((d) => [d, 0]))
  const from = new Map<number, number>()
  for (const c of far.keys()) for (const n of joins(c)) if (!far.has(n)) { far.set(n, far.get(c)! + 1); from.set(n, c) }
  /** The squares of the way to one, from its yard. */
  const wayTo = (c: number): number[] => { const way = [c]; for (let q = from.get(c); q !== undefined; q = from.get(q)) way.push(q); return way }
  const wayOf = backs.filter((c) => far.has(c)).map((c) => ({ c, way: wayTo(c) }))
  /** Squares from a yard's door to one beside each pen, under whatever is not in the way; undefined where none comes. */
  const digs = (stops: (c: number) => boolean): (number | undefined)[] => {
    const begins = yards.map(doorOf).filter((c) => c >= 0), went = new Map<number, number>(begins.map((d) => [d, 0]))
    for (const c of went.keys()) for (const n of beside(c)) if (!went.has(n) && site.kind[n] !== KIND.pen && site.owner[n] !== NOT_HIS && !stops(n)) went.set(n, went.get(c)! + 1)
    return site.pens.map((p) => { const all = (squareCells(p.corner, sideOf(p)) ?? []).flatMap(beside).flatMap((n) => (went.has(n) ? [went.get(n)!] : [])); return all.length === 0 ? undefined : Math.min(...all) })
  }
  const wet = (c: number): boolean => site.terrain[c] === 'water', rock = (c: number): boolean => site.terrain[c] === 'ridge'
  const [dry, underRiver, throughRock, any] = [digs((c) => wet(c) || rock(c)), digs(rock), digs(wet), digs(() => false)]
  const cannot = { river: 0, rock: 0, either: 0, atAll: 0 }
  dry.forEach((d, i) => { if (d === undefined) cannot[any[i] === undefined ? 'atAll' : underRiver[i] !== undefined ? 'river' : throughRock[i] !== undefined ? 'rock' : 'either']++ })
  // From a yard's door square to the square before the gate, on to the fence and in to the hatch.
  const ways = backs.filter((c) => far.has(c)).map((c) => far.get(c)! * M + M / 2 + ROOM.hatchInsetMetres)
  const edges = [...lane].reduce((s, c) => s + joins(c).filter((n) => n > c).length, 0), blocks = [...lane].filter((c) => lane.has(c + 1) && lane.has(c + W) && lane.has(c + W + 1) && xOf(c) < W - 1).length

  // ---- a hall under the zone's own yard
  const own = doors[0]
  let arms = 0, fullest = 0
  if (own !== undefined) {
    const seen = new Set([own])
    for (const a of joins(own)) if (!seen.has(a)) { const queue = [a]; seen.add(a); for (const q of queue) for (const n of joins(q)) if (!seen.has(n)) { seen.add(n); queue.push(n) } const has = backs.filter((c) => queue.includes(c)).length; if (has > 0) arms++; fullest = Math.max(fullest, has) }
  }
  const room = level.rooms?.[0], middles = yards.map((b) => ({ x: (xOf(b.corner) + 1) * M, z: (yOf(b.corner) + 1) * M }))
  const isClear = (b: Bounds): boolean => {
    for (let x = b.min.x + 0.5; x < b.max.x; x += 3) for (let z = b.min.z + 0.5; z < b.max.z; z += 3) { const c = cellOf(Math.floor(x / M), Math.floor(z / M)); if (c < 0 || site.kind[c] === KIND.pen || site.owner[c] === NOT_HIS) return false }
    return true
  }
  const fits = room === undefined ? null : middles.some((m) => [-12, -8, -4, 0, 4, 8, 12].some((dx) => [-12, -8, -4, 0, 4, 8, 12].some((dz) => isClear({ min: { x: m.x + dx - room.room.half.x, z: m.z + dz - room.room.half.z }, max: { x: m.x + dx + room.room.half.x, z: m.z + dz + room.room.half.z } }))))

  // ---- what lies over them
  const over = (p: Vec2): Above => {
    const c = cellOf(Math.floor(p.x / M), Math.floor(p.z / M)), k = c < 0 ? -1 : site.kind[c]!
    if (c < 0 || site.owner[c] === NOT_HIS) return 'land that is not his'
    if (k === KIND.pen) return 'a pen'
    if (k === KIND.building || k === KIND.plot) return 'a house'
    if (isPath(k)) return 'his walk'
    if (ride.has(c)) return 'the riders\' trail'
    if (site.terrain[c] === 'water') return 'the river'
    return isLane(k) ? 'the staff path itself' : 'plain ground'
  }
  const overHis: Partial<Record<Above, number>> = {}, overNights: Partial<Record<Above, number>> = {}
  for (const c of lane) { const a = over(centre(c)); overHis[a] = (overHis[a] ?? 0) + M }
  overHis['a pen'] = ways.length * ROOM.hatchInsetMetres
  const hatches = (level.rooms ?? []).flatMap((r) => r.pens), inPens = hatches.filter((h) => h.stall === undefined), tunnels: number[] = []
  for (const h of hatches) {
    const legs = h.bend === undefined ? [[h.mouth, h.gate.inside]] : [[h.mouth, h.bend], [h.bend, h.gate.inside]] as const
    let long = 0
    for (const [a, b] of legs as readonly (readonly [Vec2, Vec2])[]) {
      const metres = distance(a, b), n = Math.max(1, Math.round(metres / 2))
      long += metres
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, w = over({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }); overNights[w] = (overNights[w] ?? 0) + metres / n }
    }
    if (h.stall === undefined) tunnels.push(long)
  }

  // ---- what the trenches are to the night
  const roads = land.ways.filter((w) => w.kind === 'road'), length = (at: readonly (readonly [number, number, number])[]): number => at.slice(1).reduce((s, b, i) => s + Math.hypot(b[0] - at[i]![0], b[1] - at[i]![1]), 0)
  const inTrench = (p: Vec2): boolean => surfaceAt(g, p.x, p.z) < -1 && roads.some((w) => alongWay(w, p.x, p.z).d < w.half + 0.3)
  const outside = (level.prowl?.rounds ?? []).filter((r) => r.pen === undefined && r.ring.length > 1)
  let roundMetres = 0, roundMetresIn = 0, roundsIn = 0
  for (const r of outside) {
    let went = 0
    r.ring.forEach((a, i) => { const b = r.ring[(i + 1) % r.ring.length]!, long = distance(a, b), n = Math.max(1, Math.round(long / 2)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; roundMetres += long / n; if (inTrench({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })) went += long / n } })
    roundMetresIn += went
    if (went > 4) roundsIn++
  }
  const gate = level.way?.town.gate, spot = (p: Vec2): Spot => ({ x: p.x, z: p.z, y: groundAt(level, p) }), his = { goes: 0, goMetres: 0, goMetresIn: 0, goesIn: 0 }
  if (gate !== undefined) for (const h of inPens) {
    const way = wayBetween(level, { ...PERSON, ways: true }, spot(addTo(gate.at, scale(forward(gate.yaw), LEG_GATE.inMetres))), spot(onFoot(h).outside))
    if (way === null) continue
    let within = 0
    way.at.forEach((b, i) => { const a = way.at[i - 1]; if (a === undefined) return; const long = distance(a, b), n = Math.max(1, Math.round(long)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; if (inTrench({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })) within += long / n } })
    his.goes++; his.goMetres += Math.round(way.metres); his.goMetresIn += Math.round(within); if (within >= 10) his.goesIn++
  }
  /** Of each pen, the sides along which every square is so. */
  const sides = (is: (kind: number, c: number) => boolean): number[] => site.pens.map((p) => {
    const n = sideOf(p), x = xOf(p.corner), y = yOf(p.corner), run = Array.from({ length: n }, (_, i) => i)
    return [run.map((i) => cellOf(x + i, y - 1)), run.map((i) => cellOf(x + i, y + n)), run.map((i) => cellOf(x - 1, y + i)), run.map((i) => cellOf(x + n, y + i))].filter((s) => s.every((c) => c >= 0 && is(site.kind[c]!, c))).length
  })
  const levels = [...lane].filter((c) => !isPath(site.kind[c]!) && !roads.some((w) => alongWay(w, centre(c).x, centre(c).z).d < 12.5)).length
  return {
    pens: site.pens.length, reached: backs.filter((c) => lane.has(c)).length, joined: ways.length, ways: ways.map(Math.round), wayWet: wayOf.filter(({ way }) => way.some(wet)).length, wayRock: wayOf.filter(({ way }) => way.some(rock)).length, wayShared: wayOf.filter(({ c, way }) => way.some((q) => q !== c && backs.includes(q))).length,
    dug: dry.flatMap((d) => (d === undefined ? [] : [Math.round(d * M + M / 2 + ROOM.hatchInsetMetres)])), cannot, hatches: inPens.length, tunnels: tunnels.map(Math.round),
    gatesAtLane: site.pens.filter((p) => { const h = inPens.find((x) => (x.pen as number) === p.id); return h !== undefined && lane.has(penEnds(p).back) && distance(h.gate.at, hung.get(p.id)!) < 1.5 }).length,
    openSides: sides((k, c) => (k === KIND.free && site.terrain[c] !== 'water') || isPath(k)), walkSides: sides((k) => isPath(k)),
    yards: yards.length, parts, partsWithoutYard: [...withPen].filter((k) => !withYard.has(k)).length, squares: lane.size, blocks, rings: edges - lane.size + parts - blocks,
    deadEnds: [...lane].filter((c) => joins(c).length <= 1 && !doors.includes(c) && !others.includes(c) && !backs.includes(c)).length, otherDoors: others.length,
    underWalk: [...lane].filter((c) => isPath(site.kind[c]!)).length, underWater: [...lane].filter((c) => site.terrain[c] === 'water').length, underTrail: [...lane].filter((c) => ride.has(c)).length,
    arms, fullest, hallOff: room === undefined ? null : Math.round(Math.min(...middles.map((m) => distance(m, room.room.at)))), hallFits: fits, hall: room === undefined ? null : room.plan === undefined ? `whole: ${room.hall}` : `small: ${room.plan}`,
    overHis, overNights, trench: Math.round(roads.reduce((s, w) => s + length(w.at), 0)), level: levels, stairs: land.ways.filter((w) => w.id.startsWith('steps:road')).length,
    bridges: land.crossings.filter((x) => inTrench({ x: (x.a.x + x.b.x) / 2, z: (x.a.z + x.b.z) / 2 })).length, courts: land.pits.filter((p) => p.id.startsWith('court:')).length,
    ...his, rounds: outside.length, roundsIn, roundMetres: Math.round(roundMetres), roundMetresIn: Math.round(roundMetresIn),
  }
}
