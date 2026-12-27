/** R432, point 4 (playtest day-6: "I want lamps, huts and somebody's kettle there when it is day again"): what he sets for those who sit by the road, by day and on a road of the night. */
import { describe, expect, it } from 'vitest'
import type { Goal, RoadKind, RoadSpec, RoadThing } from '../../contract/journey.ts'
import { areaSpec, OURS, type HeartId } from '../data/areas.ts'
import { ISLE_ROADS } from '../data/isleRoads.ts'
import { ROAD_LIES } from '../data/journey.ts'
import { LANDMARKS, SITS } from '../data/landmarks.ts'
import { SCENERY, SCENERY_SELLS } from '../data/scenery.ts'
import { distance } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { isReached, PERSON, reached } from '../ground/ways.ts'
import { roadFrom, startJourney } from '../journey/areas.ts'
import { campsOn } from '../journey/camps.ts'
import { roadNight } from '../journey/road.ts'
import { offLine, pointAlong } from '../journey/roadLine.ts'
import { oneNight } from '../testing/oneNight.ts'
import { hisByRoad, hisLampsByRoad } from '../view/findsView.ts'
import { CAMP_TOLD } from '../view/campWords.ts'
import { spoilersIn } from '../view/spoilers.ts'
import { tryAct } from './acts.ts'
import { campsThis } from './campsOut.ts'
import { playIsle } from './play.ts'
import { ROAD_DRAWN, ROAD_KINDS, ROAD_REACH, roadSpots, roadWorthM } from './roadThings.ts'
import type { Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

const BY = Object.keys(SITS) as Goal[]
const played = playIsle(5, landingZoo(5), 'sensible', 14, { breeds: 'none' }).isle, isle: Isle = { ...played, day: 4, big: null, cashM: 50 }
const done = (i: Isle, by: Goal, kind: RoadKind, ink: number | null): Isle => { const out = tryAct(i, { do: 'byRoad', by, kind, ink }); if (!out.ok) throw new Error(JSON.stringify(out.refusal)); return out.isle }

describe('by day', () => {
  it('has a spot for each thing at each place: off the road, off what stands there, off every area, within reach of the hand, and none on another', () => {
    for (const by of BY) {
      const spots = roadSpots(by), mid = { x: SITS[by][0], z: SITS[by][1] }
      for (const kind of ROAD_KINDS) {
        const p = spots[kind], { half } = ROAD_DRAWN[kind], what = `${kind} before ${by}`
        expect(distance(p, mid), `${what}: metres from the middle`).toBeLessThan(ROAD_REACH)
        if (kind === 'roof') continue
        expect(Math.min(...ISLE_ROADS.map((l) => offLine(l.map(([x, z]) => ({ x, z })), p).d)), `${what}: metres off the road`).toBeGreaterThan(8 + half)
        for (const l of LANDMARKS) expect(distance(l, p), `${what}: metres off ${l.what}`).toBeGreaterThan(6 + half)
        for (const a of OURS) { const s = areaSpec(a); expect(p.x > s.x - half && p.x < s.x + 720 + half && p.z > s.z - half && p.z < s.z + 480 + half, `${what} on ${a}`).toBe(false) }
        if (kind === 'lamp') expect((p.x - mid.x + p.z - mid.z) / Math.SQRT2, `${what}: metres before them on the page`).toBeLessThan(3)
        for (const other of ROAD_KINDS) if (other !== kind) expect(distance(spots[other], p), `${what}: metres to the ${other}`).toBeGreaterThan(half + 1)
      }
    }
  })

  it('costs what it costs in the garden, stands once at each place, and brings back all of it that day and the garden’s share later', () => {
    const set = done(isle, 'high', 'bench', 1)
    expect(set.byRoad).toEqual([{ by: 'high', kind: 'bench', ink: 1, day: 4 }])
    expect(isle.cashM - set.cashM).toBeCloseTo(SCENERY.bench.priceM, 6)
    // The same again changes nothing; another colour goes in its place.
    expect(tryAct(set, { do: 'byRoad', by: 'high', kind: 'bench', ink: 1 }).ok).toBe(false)
    const red = done(set, 'high', 'bench', 2)
    expect(red.byRoad).toHaveLength(1)
    expect(red.cashM).toBeCloseTo(set.cashM, 6)
    const up = done(red, 'high', 'bench', null)
    expect(up.byRoad).toBeUndefined()
    expect(up.cashM).toBeCloseTo(isle.cashM, 6)
    expect(roadWorthM({ day: 9 }, set.byRoad![0]!)).toBeCloseTo(SCENERY.bench.priceM * SCENERY_SELLS, 6)
    expect(tryAct(isle, { do: 'byRoad', by: 'high', kind: 'lamp', ink: null }).ok).toBe(false)
    expect(tryAct({ ...isle, cashM: 0.01 }, { do: 'byRoad', by: 'high', kind: 'roof', ink: 0 }).ok).toBe(false)
  })

  it('is used from the day after on, and one of them says so on the first evening they have it, once', () => {
    const kettle = campsThis({ ...isle, day: 0 }).length, all = Array.from({ length: 30 }, (_, d) => d), by = [...campsThisAll(isle)].find((c) => c.kind === 'kettle')!.by
    expect(kettle).toBeGreaterThan(0)
    const set = done(isle, by, 'lamp', 1), out = all.filter((d) => d >= 4).flatMap((d) => campsThis({ ...set, day: d }).filter((c) => c.kind === 'kettle').map((c) => ({ d, c })))
    const first = out.find((o) => o.d > 4)!
    for (const { d, c } of out) { expect(c.has, `day ${d}`).toEqual(d > 4 ? ['lamp'] : undefined); expect(c.told, `day ${d}`).toBe(d === first.d ? 'lamp' : undefined) }
    for (const lines of Object.values(CAMP_TOLD)) for (const line of Object.values(lines)) { expect(line.length, line).toBeLessThan(76); expect(spoilersIn(line), line).toEqual([]) }
  })
})
/** Every camp of an island, on some evening of its first two weeks. */
function campsThisAll(i: Isle): ReturnType<typeof campsThis> { return Array.from({ length: 14 }, (_, d) => campsThis({ ...i, day: d })).flat() }

describe('on a road of the night', () => {
  const from = oneNight('compact'), order = ['landing', 'stables', 'high', 'hatchery'] as const satisfies readonly HeartId[]
  const things: readonly RoadThing[] = BY.flatMap((by) => ROAD_KINDS.map((kind): RoadThing => ({ by, kind, ink: 1, day: 3 })))
  const specOf = (seed: number, n: number): RoadSpec => {
    const left = order.slice(n + 1), to: readonly Goal[] = left.length ? left : ['town'], camps = campsOn(order, order[n]!, to)
    return { seed: seed * 16 + n + 1, from: order[n]!, to, late: n, bad: to.map(() => 1), hunters: ['velociraptor'], wild: 'triceratops', strays: [], camps, things: things.filter((t) => camps.some((c) => c.by === t.by)) }
  }
  const all = [1, 2, 3, 5, 8, 15].flatMap((seed) => [0, 1, 2, 3].map((n) => ({ seed, n, act: roadNight(specOf(seed, n), from) })))

  it('stands beside what they left, every piece of it, off the road, and he can come to it', () => {
    for (const { seed, n, act: { level } } of all) {
      const road = level.road!, start = pointAlong(road.lines[0]!, 14).at, seen = reached(level, PERSON, { ...start, y: groundAt(level, start) })
      for (const { kind, by } of road.spec.camps!) {
        const f = level.finds!.find((x) => x.kind === kind)!, his = road.things!.filter((t) => t.by === by), where = `night ${seed}, road ${n + 1}, before ${by}`
        expect(his.map((t) => t.kind).sort(), where).toEqual([...ROAD_KINDS].sort())
        for (const t of his) {
          expect(distance(t.at, f.at), `${where}: metres from the ${kind} to the ${t.kind}`).toBeLessThan(t.kind === 'roof' ? 1.1 : 22)
          if (t.kind !== 'roof') expect(Math.min(...road.lines.map((l) => offLine(l, t.at).d)), `${where}: ${t.kind}`).toBeGreaterThan(ROAD_LIES.half)
        }
        // Under his roof and by his bench one still gets to it.
        expect([[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]].some(([x, z]) => { const p = { x: f.at.x + x!, z: f.at.z + z! }; return isReached(level, seen, { ...p, y: groundAt(level, p) }, 0.8) }), `${where}: reached`).toBe(true)
      }
    }
  }, 120_000)

  it('is drawn where it stands, his lamp with a light that burns or is out the whole night through', () => {
    const burning = new Map<string, Set<boolean>>()
    for (const { seed, act: { level } } of all) {
      const drawn = hisByRoad(level), lamps = hisLampsByRoad(level)
      expect(drawn).toHaveLength(level.road!.things!.length)
      for (const t of level.road!.things!) {
        const e = drawn.find((x) => x.key === `find:his:${t.by}:${t.kind}`)!
        expect(e.at.y).toBeCloseTo(groundAt(level, t.at), 6)
        if (t.kind !== 'lamp') continue
        const on = lamps.find((l) => l.key === `lamp:find:his:${t.by}`)!.on, key = `${seed}:${t.by}`
        expect(e.clip).toBe(on ? null : 'dead')
        burning.set(key, (burning.get(key) ?? new Set()).add(on))
      }
    }
    expect([...burning.values()].every((s) => s.size === 1)).toBe(true)
    expect(new Set([...burning.values()].flatMap((s) => [...s])).size, 'some burn and some are out').toBe(2)
  })

  it('comes along from the island he built it on, and a night without any is as it was', () => {
    const j = startJourney(played), by = campsOn(j.areas, j.areas[0]!, j.areas.slice(1))[0]!.by, set = done({ ...played, cashM: 9 }, by, 'bench', 1), at = { ...j, done: [j.areas[0]!] }
    expect(roadFrom(set, at).things).toEqual(set.byRoad)
    expect('things' in roadFrom(played, at)).toBe(false)
    const { things: _, ...bare } = specOf(2, 1), plain = roadNight(bare, from).level, his = roadNight(specOf(2, 1), from).level
    expect(plain.road!.things).toBeUndefined()
    expect(his.finds).toEqual(plain.finds)
    expect(his.packs).toEqual(plain.packs)
  }, 60_000)
})
