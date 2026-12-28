/**
 * What stands by the island's roads at night stands there by day (R394). day-4 bought the town road because of its night: "Nothing of that night to be seen, no bridge, no letters, no
 * place where ABARA lay ... I had half expected one stone I knew."
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Goal, Journey, RoadSpec } from '../../contract/journey.ts'
import { landIsle } from '../areas/acts.ts'
import { bigComes, morningAfterBig } from '../areas/bigOne.ts'
import { startIsle } from '../areas/run.ts'
import { landingZoo } from '../areas/zoo.ts'
import { waysOn } from '../areas/state.ts'
import { MANY_ISLES, byOpenRoad, onZones } from '../testing/manyOfAKind.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { kindOf, type HeartId } from '../data/areas.ts'
import { ROAD_LIES } from '../data/journey.ts'
import { landmarkOf } from '../data/landmarks.ts'
import { groundOf } from '../squares/ground.ts'
import { landmarksOn } from '../squares/marks.ts'
import type { IsleWays } from '../squares/ways.ts'
import { waysFor } from './place.ts'
import { fellOn } from './gates.ts'
import { roadLies } from './roadLies.ts'
import { layMarks } from './roadMarks.ts'
import { metresOf, offLine, pointAlong } from './roadLine.ts'

/** How far a place is from the nearest road, and which way that runs there. */
const offRoad = (ways: IsleWays, p: { readonly x: number; readonly z: number }): { readonly d: number; readonly along: { readonly x: number; readonly z: number } } => ways.roads.filter((r) => !r.hidden).map(({ line: l }) => { const o = offLine(l, p); return { d: o.d, along: pointAlong(l, o.along).along } }).sort((a, b) => a.d - b.d)[0]!
const specOf = (seed: number, from: HeartId, to: readonly Goal[]): RoadSpec => ({ seed, zones: ZONES, from, to, late: 1, bad: to.map(() => 1), hunters: ['velociraptor'], wild: 'stegosaurus', strays: [] })
const SPECS: readonly RoadSpec[] = [
  ...[16, 33, 50, 67, 84, 101].map((seed) => specOf(seed, 'landing', [AT.stables, AT.aviary, AT.hatchery])), ...[17, 34, 51].map((seed) => specOf(seed, AT.hatchery, ['town'])),
  ...[18, 35, 52].map((seed) => specOf(seed, AT.stables, [AT.safari, AT.woods])), ...[19, 36].map((seed) => specOf(seed, AT.woods, [AT.townroad, 'town'])),
]

describe('by day', () => {
  it('stands beside its road and on no area\'s ground, and the bridges and the gate stand on the road, along it', () => {
    let bridges = 0
    for (const isle of MANY_ISLES) for (const l of landmarksOn(waysOn(isle), groundOf(isle.seed))) {
      const ways = waysOn(isle), { d, along } = offRoad(ways, l)
      expect(onZones(ways, l, 4), `${l.what} at ${l.x}, ${l.z}, island ${isle.seed}`).toBe(false)
      if (l.what === 'bridge') bridges++
      // One whose road comes between two fences has its tall thing on another side of it.
      if (l.of !== undefined && !ways.zones.some((z) => kindOf(z.id) === l.of && byOpenRoad(ways).includes(z.id))) continue
      if (l.what === 'bridge' || l.what === 'gate' || l.what === 'garden') {
        expect(d, `${l.what} at ${l.x}, ${l.z}`).toBeLessThan(2.5)
        expect(Math.abs(Math.sin(l.turn) * along.x + Math.cos(l.turn) * along.z), `${l.what} at ${l.x}, ${l.z}`).toBeGreaterThan(0.98)
      } else { expect(d, l.what).toBeGreaterThan(15); expect(d, l.what).toBeLessThan(50) }
    }
    expect(bridges).toBeGreaterThan(2)
  })
})

describe('by night', () => {
  it('is the last tall thing before that area\'s gate, on every arm that has room for one, and the first out of the gate he comes from', () => {
    let last = 0, first = 0
    for (const spec of SPECS) {
      const lies = roadLies(spec), marks = layMarks(spec, lies, []), on = (arm: number) => marks.map((m) => ({ m, o: offLine(lies.lines[arm]!, m.at) })).filter((x) => x.o.d < 14).sort((a, b) => a.o.along - b.o.along)
      spec.to.forEach((g, arm) => {
        const all = on(arm), end = all.at(-1), long = metresOf(lies.lines[arm]!)
        if (!end || end.o.along < long - ROAD_LIES.marks.beforeEnd - ROAD_LIES.marks.every - 28) return
        last++
        expect(end.m.of, `${spec.from} to ${g}, seed ${spec.seed}`).toBe(landmarkOf(g))
        if (all[0]!.o.along < ROAD_LIES.marks.from + 28 && all.length > 1) { first++; expect(all[0]!.m.of).toBe(landmarkOf(spec.from)) }
      })
    }
    expect(last).toBeGreaterThan(20)
    expect(first).toBeGreaterThan(12)
  })
})

describe('the morning after', () => {
  const spec = specOf(33, AT.hatchery, ['town']), lies = roadLies(spec), at = pointAlong(lies.lines[0]!, metresOf(lies.lines[0]!) * 0.5).at
  const act = { park: { detail: [{ id: 'm4', name: 'Abara' }] }, breach: { hits: [{ died: true, takenBy: 'm4', tick: 40, fell: { at, yaw: 0 } }, { died: false, takenBy: 'm4', tick: 20 }, { died: true, takenBy: 'player', tick: 60, fell: { at, yaw: 0 } }] } } as unknown as Pick<BreachAct, 'park' | 'breach'>
  it('knows where on the island\'s own road a man fell', () => {
    const { fell } = fellOn(act, spec)
    expect(fell!.map((f) => f.name)).toEqual(['Abara'])
    const isle = waysFor(spec)
    expect(offLine(isle.between(AT.hatchery, 'town'), fell![0]!.at).d).toBeLessThan(25)
    // On the way from the hatchery to the town, and at neither end of it.
    for (const { x, z } of [isle.halt(AT.hatchery), isle.halt('town')]) expect(Math.hypot(fell![0]!.at.x - x, fell![0]!.at.z - z)).toBeGreaterThan(150)
    // Those of an earlier road are not forgotten on the next.
    const before: Journey['fell'] = [{ name: 'Dana', at: { x: 1, z: 2 } }]
    expect(fellOn(act, spec, before).fell!.map((f) => f.name)).toEqual(['Dana', 'Abara'])
    expect(fellOn({ ...act, breach: { ...act.breach, hits: [] } }, spec)).toEqual({})
  })
  it('has his wreath there and not at the command center, and who fell in an area has it in that area', () => {
    const r = startIsle(landIsle(3, landingZoo(3)))
    r.isle = { ...r.isle, big: { on: 1, came: null } }
    bigComes(r)
    r.cut = true
    const report = { ending: 'escape' as const, broken: [], fallen: [{ name: 'Abara', building: -1, road: { x: 2300, z: 1100 } }, { name: 'Dana', building: -1 }] }
    expect(morningAfterBig(r, report)).toBe(true)
    expect(r.isle.fell).toEqual([{ name: 'Abara', x: 2300, z: 1100 }])
    expect(r.isle.areas[0]!.site.fallen.map((f) => f.name)).toEqual(['Dana'])
    // The mason's stone has both names (R390).
    expect(r.isle.stone!.names).toEqual(['Abara', 'Dana'])
  })
})
