/**
 * R386 (playtest far-7, 2447 to 2492: "90 s of black empty mud without one thing on it, no rock, no tree, no road ... Not dread: boredom"; "no cover on the plain, so hiding, the best of this game, is taken
 * away"). Till 2026-12-26 the land went on for up to 355 m off every road and nothing stood on it past 88: the longest walk with nothing to hide by was 123 m on the middle one of 72 roads.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { Goal, RoadSpec } from '../../contract/journey.ts'
import { advanceBreach } from '../acts/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { WILD_PLACES } from '../data/wild.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { PERSON, isReached, reached, wayBetween as wayOn } from '../ground/ways.ts'
import { clear } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'
import { crosses } from '../paper/onIsle.ts'
import { offLine, pointAlong } from './roadLine.ts'
import { roadNight } from './road.ts'
import { wayBetween } from './place.ts'
import { madeFor } from './wildPlaces.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'

const from = oneNight('compact')
const spec = (seed: number, from: RoadSpec['from'], to: readonly Goal[], late = 0): RoadSpec => ({ seed: seed * 16 + 1 + late, zones: ZONES, from, to, late, bad: to.map(() => 1), hunters: ['velociraptor'], wild: 'triceratops', strays: [] })
const ROADS = [spec(1, 'landing', [AT.hatchery, AT.stables, AT.high]), spec(2, 'landing', [AT.stables, AT.hatchery, AT.aviary]), spec(3, AT.hatchery, [AT.stables, AT.high], 1), spec(4, AT.stables, [AT.safari], 2), spec(5, AT.aviary, ['town'], 3)] as const

/** Whether he gets to the middle of a place from four metres off, walking straight at it from one of 24 sides, with nobody about. */
function walksInto(act: BreachAct, to: Vec2): boolean {
  const { level, breach: b } = act
  return Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12).some((a) => {
    const at = { x: to.x + 4 * Math.cos(a), z: to.z + 4 * Math.sin(a) }
    let now: BreachAct = { ...act, breach: { ...b, tick: 6000 as Tick, opening: null, armed: true, phase: 'crossing', actors: b.actors.map((x) => ({ ...x, mode: 'dead' as const })), headline: { ...b.headline, phase: 'away' }, player: { ...b.player, at, feet: groundAt(level, at), yaw: Math.atan2(at.x - to.x, at.z - to.z), pitch: 0, inside: null, underground: null } } }
    for (let t = 0; t < 3 * TICK_HZ; t++) {
      const r = advanceBreach(now, { ...IDLE_INPUT, moveZ: 1 })
      if (!r.ok || r.state.act !== 'breach') return false
      now = r.state
      if (distance(now.breach.player.at, to) < 0.7) return true
    }
    return false
  })
}

describe.each(ROADS.map((s) => [`${s.seed}: ${s.from} to ${s.to.join(', ')}`, s] as const))('the land beside the road %s', (_, of) => {
  const laid = roadNight(of, from), { level } = laid, road = level.road!, land = level.land!
  const spot = (p: Vec2) => ({ x: p.x, z: p.z, y: groundAt(level, p) }), start = spot(pointAlong(road.lines[0]!, 14).at), seen = reached(level, PERSON, start)
  const off = (p: Vec2): number => Math.min(...road.lines.map((l) => offLine(l, p).d))
  const { min, max } = level.geometry.bounds, places: Vec2[] = []
  for (let x = min.x + 4; x < max.x; x += 8) for (let z = min.z + 4; z < max.z; z += 8) if (isReached(level, seen, spot({ x, z }), 0.6)) places.push({ x, z })

  it('ends: nobody gets eighty metres off it', () => {
    expect(Math.max(...places.map(off))).toBeLessThan(80)
  }, 60_000)

  it('has something to hide by within a run of wherever he stands', () => {
    const hides = level.geometry.colliders.flatMap((c) => (!(c.blocksSight || c.soft !== undefined) || !c.id.startsWith('land:') ? [] : [c.shape.kind === 'circle' ? c.shape.center : c.shape.kind === 'wall' ? { x: (c.shape.a.x + c.shape.b.x) / 2, z: (c.shape.a.z + c.shape.b.z) / 2 } : { x: (c.shape.min.x + c.shape.max.x) / 2, z: (c.shape.min.z + c.shape.max.z) / 2 }]))
    const bare = places.filter((p) => !hides.some((h) => distance(h, p) < 24))
    expect(bare.length / places.length).toBeLessThan(0.01)
  }, 60_000)

  it('has its made places where he can come up to them, and into those that stand open', () => {
    const made = land.stands.filter((s) => s.kind === 'place' && !s.id.startsWith('stub:'))
    expect(made.length).toBeGreaterThanOrEqual(3)
    expect(new Set(made.map((s) => s.place)).size).toBe(made.length)
    for (const s of made) {
      const r = WILD_PLACES[s.place!].radius + 1.6, round = Array.from({ length: 12 }, (_, k) => ({ x: s.at.x + r * Math.cos((k * Math.PI) / 6), z: s.at.z + r * Math.sin((k * Math.PI) / 6) }))
      expect(round.filter((p) => isReached(level, seen, spot(p), 0.6)).length, `${s.place}: come up to`).toBeGreaterThanOrEqual(8)
      // Where the way by its grid misses the opening of a hollow trunk (3 of 33, 2026-12-28) he tries it on his feet.
      if (['head', 'crate', 'rings', 'hollow'].includes(s.place!)) expect(isReached(level, seen, spot(s.at), 0.6) || walksInto(laid, s.at), `${s.place}: gone into`).toBe(true)
    }
  })

  it('closes in on the road nowhere but at its gates, across a road that is shut and between two arms: beside the trunk it is as wide as anywhere', () => {
    const s = road.fork === null ? 0 : offLine(road.lines[0]!, road.fork).along
    for (const r of land.runs) {
      const mid = { x: (r.a.x + r.b.x) / 2, z: (r.a.z + r.b.z) / 2 }, near = road.lines.map((l) => offLine(l, mid)).sort((a, b) => a.d - b.d)
      // Between two arms the wall stands as near as they lie to one another.
      if (road.ends.some((e) => distance(e.at, mid) < 75) || (road.stubs ?? []).some((t) => distance({ x: t.at.x + t.out.x * t.far, z: t.at.z + t.out.z * t.far }, mid) < 34) || (near.length > 1 && near[0]!.along > s && near.filter((o) => o.d < 60).length > 1)) continue
      expect(near[0]!.d, `${r.kind} ${r.id} at ${mid.x.toFixed(0)}, ${mid.z.toFixed(0)}: metres off the road`).toBeGreaterThan(27)
    }
  })

  // 614 (playtest day-6, 2026-12-27: "a huge flat dark-green wall without any drawing on it in the river beside the road, which I walked into; could not tell what it was"): rock has a face to the land, on the right of
  // the line it runs along, and a back that is only an outline against the sky, but for the spurs at the ends of a shore, which have two.
  it('shows nobody the blank back of its rock from nearer than five metres', () => {
    const blank = land.runs.filter((r) => r.kind === 'crag' && r.both !== true).flatMap((r) => {
      const l = distance(r.a, r.b), u = { x: (r.b.x - r.a.x) / l, z: (r.b.z - r.a.z) / l }, at = (along: number, back: number): Vec2 => ({ x: r.a.x + u.x * along + u.z * back, z: r.a.z + u.z * along - u.x * back })
      return [0.2, 0.5, 0.8].flatMap((t) => [0.8, 1.6, 2.6, 3.6].flatMap((m) => {
        const you = at(l * t, r.half + m), eye = { ...you, y: groundAt(level, you) + 1.6 }, back = at(l * t, r.half + 0.05)
        return isReached(level, seen, spot(you), 0.3) && clear(level, eye, { ...back, y: Math.max(groundAt(level, back) + 1, eye.y) }, `land:${r.id}`) ? [`${r.id} from ${you.x.toFixed(0)}, ${you.z.toFixed(0)}`] : []
      }))
    })
    expect(blank).toEqual([])
  }, 60_000)

  it.runIf(of.to.length > 1)('is shut between two arms that the printed map runs together as one road, and open between two that it does not', () => {
    const ways = of.to.map((to) => wayBetween(of, to))
    of.to.forEach((_, i) => of.to.forEach((__, k) => {
      if (k <= i) return
      // From where the two lie well apart, and some way on: over the wall it would be the straight line, a few steps about.
      const both = [i, k].map((n) => { const l = road.lines[n]!, from = offLine(l, road.fork!).along; return (m: number): Vec2 => pointAlong(l, from + m).at }), parted = Array.from({ length: 60 }, (_, n) => 4 * n).find((m) => distance(both[0]!(m), both[1]!(m)) >= 60)!
      const [a, b] = both.map((at) => at(parted + 50)) as [Vec2, Vec2], way = wayOn(level, PERSON, spot(a), spot(b))
      expect(way, 'a way by the fork at the least').not.toBeNull()
      // Over a third that lies between them and that the paper parts from both he may go from the one to the other.
      if (!crosses(ways, i, k) && !of.to.some((___, j) => j !== i && j !== k && crosses(ways, i, j) && crosses(ways, j, k))) expect(way!.metres, `${of.to[i]} to ${of.to[k]}: round by the fork`).toBeGreaterThan(distance(a, b) + 40)
    }))
  }, 60_000)
})

it('no road has a made place that the road before it had', () => {
  for (const night of [1, 2, 3, 4, 5, 6, 7, 8]) for (const nth of [1, 2, 3]) {
    const [a, b] = [nth, nth + 1].map((n) => madeFor({ seed: night * 16 + n }))
    expect(a!.filter((w) => b!.includes(w))).toEqual([])
    expect(new Set(a).size).toBe(a!.length)
  }
})
