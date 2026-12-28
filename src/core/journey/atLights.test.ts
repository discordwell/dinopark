/**
 * R386 (playtest day-4, 4874 to 4924 and 5006 to 5041, on foot along the north road, its nearest to stopping in the whole night: "Seventy seconds with nothing but rain ... three lights in a row with nothing in
 * them"). Till 2026-12-26 of 237 things that burned on 24 roads 18 had anything at them.
 */
import { describe, expect, it } from 'vitest'
import type { Goal, RoadSpec } from '../../contract/journey.ts'
import type { BreachAct } from '../../contract/game.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import { advanceBreach } from '../acts/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { PERSON, isReached, reached } from '../ground/ways.ts'
import { isStair } from '../land/stair.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { findEntities, findMoments } from '../view/findsView.ts'
import { stillsFor } from './atLights.ts'
import { roadNight } from './road.ts'
import { offLine, pointAlong } from './roadLine.ts'

const from = oneNight('compact')
const spec = (seed: number, of: RoadSpec['from'], to: readonly Goal[], late = 0): RoadSpec => ({ seed: seed * 16 + 1 + late, zones: ZONES, from: of, to, late, bad: to.map(() => 1), hunters: ['velociraptor'], wild: 'triceratops', strays: [] })

describe.each([spec(1, 'landing', [AT.hatchery, AT.stables, AT.high]), spec(3, AT.hatchery, [AT.stables, AT.high], 1), spec(4, AT.stables, [AT.safari], 2)].map((s) => [s.seed, s] as const))('the lights along road %i', (_, of) => {
  const act = roadNight(of, from), { level } = act, road = level.road!, land = level.land!, finds = level.finds!
  const spot = (p: Vec2) => ({ x: p.x, z: p.z, y: groundAt(level, p) }), seen = reached(level, PERSON, spot(pointAlong(road.lines[0]!, 14).at))
  const there = [...finds.map((f) => f.at), ...(level.loose ?? []).map((l) => l.at)]

  it('each has something at it that he can come to, off the road itself', () => {
    const lit = land.stands.filter((s) => s.lamp === true)
    expect(lit.length).toBeGreaterThanOrEqual(5)
    for (const s of lit) if (!isStair(s)) expect(Math.min(...there.map((p) => distance(p, s.at))), `${s.place ?? s.look?.of ?? s.of}: metres to what lies at it`).toBeLessThan(s.radius + 8)
    for (const f of finds) {
      expect([[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].filter(([x, z]) => isReached(level, seen, spot({ x: f.at.x + x!, z: f.at.z + z! }), 0.8)).length, `${f.kind}: sides he can stand at`).toBeGreaterThanOrEqual(2)
      expect(Math.min(...road.lines.map((l) => offLine(l, f.at).d)), `${f.kind}: metres from the road's middle`).toBeGreaterThan(4)
    }
    // What is still going is told apart from everything else on that road.
    const stills = finds.map((f) => f.kind).filter((k) => k !== 'brood')
    expect(new Set(stills).size).toBe(stills.length)
  })

  // 388, 392: five that stopped one after another were foreseen; the first of a night does, and a telephone and a tap wait for his hand (byHand.test.ts).
  it.each([['easel', true, undefined], ['easel', false, -1], ['tap', false, undefined], ['kite', false, -1], ['telephone', false, undefined]] as const)('%s goes on till he comes; it stops when he is there, and stays so: %s', (kind, stops, before) => {
    const i = finds.findIndex((x) => x.kind !== 'brood'), f = { ...finds[i]!, kind }, level = { ...act.level, finds: finds.map((x, k) => (k === i ? f : x)) }, at = (d: number): Vec2 => ({ x: f.at.x + d * Math.sin(f.facing), z: f.at.z + d * Math.cos(f.facing) })
    const put = (a: BreachAct, p: Vec2): BreachAct => ({ ...a, level, breach: { ...a.breach, ...(before === undefined ? {} : { stopped: before }), actors: a.breach.actors.map((x) => ({ ...x, mode: 'dead' as const })), player: { ...a.breach.player, at: p, feet: groundAt(level, p), underground: null, inside: null } } })
    const run = (a: BreachAct, seconds: number): { readonly act: BreachAct; readonly heard: ReadonlySet<string> } => {
      const heard = new Set<string>()
      for (let k = 0; k < seconds * TICK_HZ; k++) { const n = advanceBreach(a, IDLE_INPUT); if (!n.ok || n.state.act !== 'breach') throw new Error('the night is over'); a = n.state; for (const m of findMoments(level, a.breach, a.breach.tick / TICK_HZ)) if (m.key.startsWith(`find:${i}:`)) heard.add(m.cue.sound) }
      return { act: a, heard }
    }
    const shown = (a: BreachAct) => findEntities(level, a.breach).find((e) => e.key === `find:${i}:still`)!
    const far = run(put(act, at(11)), 8)
    expect([...far.heard]).toEqual([`still.${f.kind}`])
    expect(shown(far.act).clip).toBe('on')
    const near = run(put(far.act, at(2.2)), 4)
    expect(near.heard.has('still.stops')).toBe(stops)
    expect(shown(near.act).clip).toBe(stops ? 'dead' : 'on')
    const after = run(near.act, 8)
    expect([...after.heard]).toEqual(stops ? [] : [`still.${kind}`])
    expect(shown(after.act).clip).toBe(stops ? 'dead' : 'on')
  }, 60_000)
})

it('nothing that was still going on one road is on the next', () => {
  for (const night of [1, 2, 3, 4, 5, 6]) for (const nth of [1, 2, 3]) { const [a, b] = [nth, nth + 1].map((n) => stillsFor({ seed: night * 16 + n })); expect(a!.filter((k) => b!.includes(k))).toEqual([]) }
})
