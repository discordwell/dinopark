/**
 * R434 (playtest far-11, straight over the open grass by night: "65 s, NOTHING happens"; "50 s, nothing; third time the same yawn; 5 of 10, the nearest I have been to putting it down"): the open land of a road has something on every
 * straight way, true to the ground it stands on, and it holds nobody. How long a stretch of nothing is: tools/play/openLand.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Goal, HisOut, RoadSpec } from '../../contract/journey.ts'
import { advanceBreach } from '../acts/breach.ts'
import { fieldNight } from '../breach/field.ts'
import { waysOn } from '../areas/state.ts'
import { kindOf, type HeartId } from '../data/areas.ts'
import { FIELD, FIELD_HOME, FIELD_MAKES, HIS_OUT } from '../data/field.ts'
import { landmarksOn } from '../squares/marks.ts'
import { MANY_ISLES, byOpenRoad, onZones } from '../testing/manyOfAKind.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { PERSON, isReached, reached } from '../ground/ways.ts'
import { groundAt } from '../ground/world.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { breachView } from '../view/firstPersonView.ts'
import { roadNight } from './road.ts'
import { offLine, pointAlong } from './roadLine.ts'

const from = oneNight('compact')
const his: HisOut[] = [{ species: 'stegosaurus', name: 'Sedge', area: 'landing', pen: 3 }, { species: 'triceratops', name: 'Plum', area: 'landing', pen: 4 }]
const spec = (seed: number, of: RoadSpec['from'], to: readonly Goal[], late = 0): RoadSpec => ({ seed: seed * 16 + 1 + late, zones: ZONES, from: of, to, late, bad: to.map(() => 1), hunters: ['velociraptor'], wild: 'triceratops', strays: [], field: { his } })
/** To the open range, with the gate that belongs before it: on one such road in four the land has no level place so wide. */
const toRange = [4, 5, 6, 7].map((seed) => spec(seed, AT.stables, [AT.safari], 2)).find((s) => roadNight(s, from).level.road!.field!.things.some((t) => t.kind === FIELD_HOME.safari))!
const ROADS = [spec(1, 'landing', [AT.hatchery, AT.stables, AT.high]), spec(3, AT.hatchery, [AT.stables, AT.high], 1), toRange, spec(5, AT.aviary, ['town'], 3)] as const

describe.each(ROADS.map((s) => [`${s.from} to ${s.to.join(', ')}`, s] as const))('the open land beside the road from %s', (_, of) => {
  const act = roadNight(of, from), { level } = act, road = level.road!, field = road.field!, spot = (p: Vec2) => ({ x: p.x, z: p.z, y: groundAt(level, p) }), start = spot(pointAlong(road.lines[0]!, 14).at)

  it('has before each gate what belongs there, and there alone', () => {
    for (const e of road.ends) {
      const area = e.to ?? of.from
      if (area === 'town') continue
      const its = field.things.filter((t) => t.kind === FIELD_HOME[kindOf(area)])
      expect(its, `${FIELD_HOME[kindOf(area)]} before ${area}`).toHaveLength(1)
      expect(distance(its[0]!.at, e.at)).toBeLessThanOrEqual(FIELD.home[1])
    }
    const homes = new Set(road.ends.map((e) => e.to ?? of.from).flatMap((a) => (a === 'town' ? [] : [FIELD_HOME[kindOf(a)]])))
    // A bench belongs to a resort, and stands on a road's one rise besides.
    for (const t of field.things) if (t.kind !== 'bench' && Object.values(FIELD_HOME).includes(t.kind)) expect(homes.has(t.kind), t.kind).toBe(true)
  })

  it('stands on ground as level as its foot, and one comes up to all of it', () => {
    const seen = reached(level, PERSON, start)
    for (const t of field.things) {
      const r = Math.min(3, FIELD_MAKES[t.kind].radius) + 1.2, round = Array.from({ length: 8 }, (_, k) => ({ x: t.at.x + r * Math.cos((k * Math.PI) / 4), z: t.at.z + r * Math.sin((k * Math.PI) / 4) }))
      expect(round.filter((p) => isReached(level, seen, spot(p), 0.7)).length, `${t.kind} at ${t.at.x.toFixed(0)}, ${t.at.z.toFixed(0)}`).toBeGreaterThanOrEqual(6)
    }
  }, 60_000)

  it('shuts nobody in or out: he comes everywhere he came without it', () => {
    const bare = roadNight({ ...of, field: undefined }, from).level, [was, now] = [reached(bare, PERSON, { ...start, y: groundAt(bare, start) }), reached(level, PERSON, start)], { min, max } = level.geometry.bounds
    let lost = 0, all = 0
    for (let x = min.x + 4; x < max.x; x += 5) for (let z = min.z + 4; z < max.z; z += 5) {
      const p = { x, z }
      if (!isReached(bare, was, { ...p, y: groundAt(bare, p) }, 0.6)) continue
      all++
      if (!isReached(level, now, spot(p), 1.6)) lost++
    }
    expect(all).toBeGreaterThan(500)
    expect(lost).toBe(0)
  }, 60_000)
})

it('what belongs before a gate stands there by day too: by that area\'s road, on nobody\'s ground, clear of the roads and the landmarks', () => {
  for (const isle of MANY_ISLES) for (const id of byOpenRoad(waysOn(isle))) {
    const ways = waysOn(isle), p = ways.field(id), to = (o: HeartId): number => distance(p, ways.halt(o)), where = `${id}, island ${isle.seed}`
    expect(onZones(ways, p, 12), where).toBe(false)
    expect(Math.min(...ways.roads.map((r) => offLine(r.line, p).d)), where).toBeGreaterThan(21)
    expect(Math.min(...landmarksOn(ways).map((m) => distance(m, p))), where).toBeGreaterThan(40)
    expect(ways.zones.map((z) => z.id).reduce((a, b) => (to(b) < to(a) ? b : a)), where).toBe(id)
  }
})

it('a road of a night begun before it is as it was', () => {
  const { level } = roadNight({ ...ROADS[0], field: undefined }, from)
  expect(level.road!.field).toBeUndefined()
  expect(level.geometry.colliders.some((c) => c.id.startsWith('field:'))).toBe(false)
})

/** Him on a road by day of the rules: nobody hunts, he goes where he is told. */
const quiet = (act: BreachAct, at: Vec2, yaw: number): BreachAct => ({ ...act, breach: { ...act.breach, opening: null, phase: 'crossing', armed: true, actors: act.breach.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const, at: { x: -400, z: -400 } })), player: { ...act.breach.player, at, feet: groundAt(act.level, at), yaw, underground: null, inside: null } } })
function goes(act: BreachAct, seconds: number, input: Partial<FirstPersonInput>, each: (a: BreachAct) => void = () => undefined): BreachAct {
  let s = act
  for (let i = 0; i < seconds * TICK_HZ; i++) { const next = advanceBreach(s, { ...IDLE_INPUT, ...input }); if (next.state.act !== 'breach') throw new Error('it ended'); s = next.state; each(s) }
  return s
}

it('the field gate gives as he walks at it, lets him through at a walk, and falls to behind him', () => {
  // It belongs before the range's gate, so every road there has it.
  const road = roadNight(ROADS[2], from)
  const n = road.level.road!.field!.things.findIndex((t) => t.kind === 'gate'), gate = road.level.road!.field!.things[n]!, front = { x: Math.sin(gate.facing), z: Math.cos(gate.facing) }
  for (const side of [1, -1]) {
    const act = quiet(road, add(gate.at, scale(front, side * 5)), Math.atan2(front.x * side, front.z * side))
    let widest = 0
    const after = goes(act, 5, { moveZ: 1 }, (a) => { widest = Math.max(widest, a.breach.field?.gates[n]?.open ?? 0) })
    expect(widest).toBeGreaterThan(0.9)
    const beyond = (after.breach.player.at.x - gate.at.x) * front.x + (after.breach.player.at.z - gate.at.z) * front.z
    expect(beyond * side, 'metres he is on the other side of it').toBeLessThan(-3)
    const later = goes(after, 3, {})
    expect(later.breach.field!.gates[n]!.open).toBe(0)
    expect(later.breach.field!.gates[n]!.fell).toBeDefined()
  }
}, 60_000)

it('his own that is out has its head up as he comes, goes along with him for a bit, does nothing to him, and runs from a shot', () => {
  const act = roadNight(ROADS[0], from), all = act.level.road!.field!.his, n = all.findIndex((h) => h.along === true), one = all[n]!
  expect(n).toBeGreaterThanOrEqual(0)
  const to = (p: Vec2, q: Vec2): number => Math.atan2(-(q.x - p.x), -(q.z - p.z))
  // From the first place in the open some thirty metres off that he sees it from.
  const at = Array.from({ length: 24 }, (_, k) => ({ x: one.at.x + 20 * Math.cos((k * Math.PI) / 12), z: one.at.z + 20 * Math.sin((k * Math.PI) / 12) })).find((p) => goes(quiet(act, p, to(p, one.at)), 0.6, {}).breach.field?.his[n]?.does === 'looks')!
  expect(at).toBeDefined()
  let s = quiet(act, at, to(at, one.at))
  expect(fieldNight(act.level, s.breach).his[n]!.does).toBe('feeds')
  const did = new Set<string>()
  s = goes(s, 5, { moveZ: 1 }, (a) => did.add(fieldNight(a.level, a.breach).his[n]!.does))
  s = goes(s, 40, { moveZ: 1, yawDelta: 0.004 }, (a) => did.add(fieldNight(a.level, a.breach).his[n]!.does))
  expect([...did]).toEqual(expect.arrayContaining(['looks', 'along', 'stands']))
  expect(distance(s.breach.field!.his[n]!.at, one.at)).toBeGreaterThan(6)
  expect(s.breach.hits.filter((h) => h.tick >= 0)).toHaveLength(0)
  const it_ = s.breach.field!.his[n]!, near = quiet(s, add(it_.at, { x: 12, z: 0 }), 0)
  expect(near.breach.field!.his[n]!.does).not.toBe('gone')
  const fired = goes({ ...near, breach: { ...near.breach, rounds: 6 } }, 4, { fire: true })
  expect(['runs', 'gone', 'stands']).toContain(fired.breach.field!.his[n]!.does)
  expect(distance(fired.breach.field!.his[n]!.at, it_.at)).toBeGreaterThan(4)
  expect(HIS_OUT.peace).toBeGreaterThan(0)
}, 60_000)

it('the one that somebody rode away on goes a few steps with him, and stays; the saddle goes with it', () => {
  const act = roadNight({ ...ROADS[1], field: { his: [{ ...his[0]!, area: AT.stables, saddled: true }] } }, from), one = act.level.road!.field!.his[0]!, to = (p: Vec2, q: Vec2): number => Math.atan2(-(q.x - p.x), -(q.z - p.z))
  const at = Array.from({ length: 24 }, (_, k) => ({ x: one.at.x + 11 * Math.cos((k * Math.PI) / 12), z: one.at.z + 11 * Math.sin((k * Math.PI) / 12) })).find((p) => goes(quiet(act, p, to(p, one.at)), 0.6, {}).breach.field?.his[0]?.does === 'looks')!
  const saddle = (a: BreachAct) => breachView(a, []).entities.filter((e) => e.asset === 'prop.saddle')
  expect(saddle(quiet(act, at, to(at, one.at)))).toHaveLength(1)
  const s = goes(quiet(act, at, to(at, one.at) + 1.5), 20, { moveZ: 1, yawDelta: 0.003 }), h = s.breach.field!.his[0]!
  // Left behind it stands where it is, as it did.
  expect(['stands', 'feeds']).toContain(h.does)
  expect(h.went).toBeGreaterThan(5)
  expect(h.went).toBeLessThan(HIS_OUT.steps + 1)
  const on = saddle(s)
  if (distance(h.at, s.breach.player.at) < 100) { expect(on).toHaveLength(1); expect(distance(on[0]!.at, h.at)).toBeLessThan(0.01) }
}, 60_000)
