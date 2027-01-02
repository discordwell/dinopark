/**
 * By day he goes on foot from one zone of his into the next (notes/design/13, "After the night"): through every arch between two of them, both ways, on twenty islands as a scripted player builds them, on
 * the very ground the page draws and by the page's own rules for walking and for which zone he is in. He comes out beyond it, stands on ground and can walk on; and beside an arch the rope holds him.
 */
import { describe, expect, it } from 'vitest'
import { playIsle } from '../../core/areas/play.ts'
import { areaUnder, type Isle } from '../../core/areas/state.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { areaSpec, type HeartId } from '../../core/data/areas.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { floorAt, goes, roomAt, standNear, type Stand } from '../../core/geom/drawnWorld.ts'
import { archWays, type ArchWay } from '../../core/testing/archWays.ts'
import { islandAfoot, type IslandAfoot } from '../../testing/islandAfoot.ts'
import { zoneNow } from './nearby.ts'

/** From the last to the first: throughStations.test.ts goes over the same twenty from the first on, and each finds half of them, and of the land under them, as the other has left it. */
const ISLANDS = Array.from({ length: 20 }, (_, i) => 20 - i), DAYS = 10, STEP = 1 / 60
/** Squares of paving he comes from and goes on over to each side of an arch: some 60 metres. What stands across a walk farther in is not the arch's. */
const INSIDE = 2
type Spot = { readonly x: number; readonly z: number }

interface Walk { readonly zone: HeartId; readonly s: Stand; readonly most: number; readonly drop: number; readonly held: Spot | null }
/** He walks from place to place of the island as fast as he runs, through zones as they come; how far one picture moved him at most, and where he was held if he was. */
function walks(on: IslandAfoot, ids: readonly HeartId[], from: HeartId, start: Stand, way: readonly Spot[]): Walk {
  let zone = from, s = start, most = 0, drop = 0
  const at = (): Spot => { const o = areaSpec(zone); return { x: s.x + o.x, z: s.z + o.z } }, grounds = on.near(ids)
  for (const to of way) {
    let still = 0
    for (let i = 0; i < 60 * 60; i++) {
      const here = at(), dx = to.x - here.x, dz = to.z - here.z, d = Math.hypot(dx, dz)
      if (d < 1.2) break
      // Whoever comes to something that is drawn there goes round it, as a person does: to one side for a while, and then to the other.
      const turn = still === 0 ? 0 : Math.floor(still / 90) % 2 ? -1.35 : 1.35, a = Math.atan2(dx, dz) + turn, by = Math.min(d, PLAYER.sprint * STEP), was = s
      s = goes(grounds.world(zone)!, s, Math.sin(a) * by, Math.cos(a) * by, STEP)
      const gone = Math.hypot(s.x - was.x, s.z - was.z)
      most = Math.max(most, gone); drop = Math.max(drop, Math.abs(s.feet - was.feet))
      still = still > 0 ? (still > 40 && still % 45 === 0 ? 0 : still + 1) : gone < by * 0.5 ? 1 : 0
      const next = zoneNow(on.isle, zone, at())
      if (next !== zone) { const o = areaSpec(zone), n = areaSpec(next); s = { ...s, x: s.x + o.x - n.x, z: s.z + o.z - n.z }; zone = next }
      if (i === 60 * 60 - 1) return { zone, s, most, drop, held: here }
    }
  }
  return { zone, s, most, drop, held: null }
}
/** Metres from one place he tries to the next, as he looks for a way round what stands in it; and how far off that way he looks. */
const TRY = 0.75, WIDE = 34
/**
 * A way he can go on his feet from one place of the island to within 2 metres of another, however it turns: over platforms by their stairs, between a fence and a bench. Every step of it is one that
 * `goes` lets him take. Null where there is none.
 */
function wayRound(on: IslandAfoot, ids: readonly HeartId[], from: Stand, zone: HeartId, to: Spot): readonly Spot[] | null {
  const world = on.near(ids).world(zone)!, o = areaSpec(zone), goal = { x: to.x - o.x, z: to.z - o.z }, line = Math.hypot(goal.x - from.x, goal.z - from.z)
  const key = (s: Stand): string => `${Math.round(s.x / TRY)},${Math.round(s.z / TRY)},${Math.round(s.feet)}`
  const came = new Map<string, { readonly s: Stand; readonly by: string | null }>([[key(from), { s: from, by: null }]]), open = [from]
  for (const s of open) {
    if (Math.hypot(s.x - goal.x, s.z - goal.z) < 2) {
      const way: Spot[] = []
      for (let k: string | null = key(s); k !== null; k = came.get(k)!.by) { const q = came.get(k)!.s; way.unshift({ x: q.x + o.x, z: q.z + o.z }) }
      return way
    }
    for (let k = 0; k < 8; k++) {
      let n = s
      for (let i = 0; i < 6; i++) n = goes(world, n, Math.cos((k * Math.PI) / 4) * TRY / 5, Math.sin((k * Math.PI) / 4) * TRY / 5, STEP)
      const off = Math.hypot(n.x - from.x, n.z - from.z) + Math.hypot(n.x - goal.x, n.z - goal.z)
      if (n.falls === 0 && off < line + WIDE * 2 && Math.hypot(n.x - s.x, n.z - s.z) > TRY * 0.4 && !came.has(key(n))) { came.set(key(n), { s: n, by: key(s) }); open.push(n) }
    }
  }
  return null
}
/** Down in a zone by a place of the island, where he has room. */
const downBy = (on: IslandAfoot, ids: readonly HeartId[], zone: HeartId, p: Spot): Stand | null => { const o = areaSpec(zone); return standNear(on.near(ids).world(zone)!, p.x - o.x, p.z - o.z, (x, z) => on.up(zone, x, z), (x, z) => areaUnder(on.isle, { x: x + o.x, z: z + o.z })?.id === zone, 8) }

/** What is wrong with going through an arch, there or back. */
function through(on: IslandAfoot, { arch, way }: ArchWay, back: boolean): string | null {
  const [from, to] = back ? [arch.b, arch.a] : [arch.a, arch.b], path = back ? [...way].reverse() : way, ids = [from.id, to.id], what = `island ${on.isle.seed}, ${from.id} to ${to.id} at ${arch.at.x},${arch.at.z}`
  const start = downBy(on, ids, from.id, path[0]!)
  if (!start) return `${what}: no room to begin`
  const w = walks(on, ids, from.id, start, path.slice(1)), world = on.near(ids).world(w.zone)!
  if (w.held) {
    // Something stands in the straight way, a viewing platform as a rule: is there another?
    const round = wayRound(on, ids, start, from.id, path.at(-1)!)
    if (!round) return `${what}: held at ${w.held.x.toFixed(1)},${w.held.z.toFixed(1)}, and there is no way round`
    return zoneNow(on.isle, from.id, round.at(-1)!) === to.id ? null : `${what}: the way round ends in ${from.id}`
  }
  if (w.zone !== to.id) return `${what}: he is in ${w.zone}`
  if (Math.abs(floorAt(world, w.s.x, w.s.z, w.s.feet) - w.s.feet) > 0.05) return `${what}: he stands ${(w.s.feet - floorAt(world, w.s.x, w.s.z, w.s.feet)).toFixed(2)} m over the ground`
  if (!roomAt(world, w.s.x, w.s.z, w.s.feet)) return `${what}: no room where he comes to`
  // Twice his step: off the edge of a low thing he runs along he is set aside by 18 cm (island 13).
  if (w.most > PLAYER.sprint * STEP * 2) return `${what}: one picture moved him ${w.most.toFixed(2)} m`
  if (w.drop > 0.46) return `${what}: one picture lifted him ${w.drop.toFixed(2)} m`
  return null
}
/** Where he gets to who tries the line itself beside an arch: over it, or between the two ropes along it. */
function beside(on: IslandAfoot, { arch }: ArchWay): string | null {
  const [ux, uz] = arch.down ? [1, 0] : [0, 1], ids = [arch.a.id, arch.b.id], o = areaSpec(arch.a.id)
  for (const side of [-1, 1]) for (const a of [0, 0.4, -0.4]) {
    // From under the arch along the line, a little to one side of it or the other.
    let s: Stand = { x: arch.at.x - o.x, z: arch.at.z - o.z, feet: 0, falls: 0 }
    const world = on.near(ids).world(arch.a.id)!, dx = side * ux * Math.cos(a) + uz * Math.sin(a), dz = side * uz * Math.cos(a) + ux * Math.sin(a)
    for (let i = 0; i < 60 * 25; i++) s = goes(world, s, dx * 0.05, dz * 0.05, STEP)
    const off = Math.abs((s.x + o.x - arch.at.x) * uz + (s.z + o.z - arch.at.z) * ux), along = Math.abs((s.x + o.x - arch.at.x) * ux + (s.z + o.z - arch.at.z) * uz)
    if (along > 12.5 && off < 1) return `island ${on.isle.seed}, the arch at ${arch.at.x},${arch.at.z}: he goes along between the ropes, ${along.toFixed(0)} m`
    if (!areaUnder(on.isle, { x: s.x + o.x, z: s.z + o.z })) return `island ${on.isle.seed}, the arch at ${arch.at.x},${arch.at.z}: he is out on nobody's land`
  }
  return null
}

/** The island as it stands in month ten; one on which no two zones lie side by side by then says nothing, and is played on till two do. */
function grown(seed: number): Isle {
  for (let days = DAYS; days <= 34; days += 6) { const { isle } = playIsle(seed, landingZoo(seed), 'squares', days); if (archWays(isle).length > 0) return isle }
  throw new Error(`island ${seed} has no two zones side by side in month 34`)
}

describe('every arch between two of his zones lets him through, there and back, and nowhere beside it', () => {
  it.each(ISLANDS)('on island %i', (seed) => {
    const on = islandAfoot(grown(seed), INSIDE)
    const faults = on.ways.flatMap((w) => [through(on, w, false), through(on, w, true), beside(on, w)]).filter((f) => f !== null)
    on.dispose()
    expect(faults).toEqual([])
  }, 240_000)
})

it('where he goes down by night none does', () => {
  const on = islandAfoot(grown(5), INSIDE, true)
  expect(on.ways.length).toBeGreaterThan(0)
  for (const w of on.ways) for (const back of [false, true]) expect(through(on, w, back), `${w.arch.a.id} and ${w.arch.b.id}`).toMatch(/held at/)
  on.dispose()
}, 240_000)
