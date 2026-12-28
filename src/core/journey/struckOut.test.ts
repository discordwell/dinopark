/** R445 (the owner, 2026-12-27): "the map *must* match the park. Where it doesn't, this is because of dinosaur activity and the player character will scribble over it with their pen once they're close enough to see it." */
import { expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Journey, RoadSpec } from '../../contract/journey.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { pickUpMap } from '../breach/map.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import type { HeartId } from '../data/areas.ts'
import { zonesOn } from '../areas/state.ts'
import { MANY_ISLES } from '../testing/manyOfAKind.ts'
import { oneNight } from '../testing/oneNight.ts'
import { mapNightViewOf } from '../view/wayView.ts'
import { through } from './gates.ts'
import { roadNight } from './road.ts'
import { roadLies } from './roadLies.ts'

const zones = zonesOn(MANY_ISLES[0]!), ids = zones.map((z) => z.id)
/** From one of his zones to another by two junctions whose other roads he cannot take. */
const spec = ids.slice(1).flatMap((from) => ids.slice(1).filter((to) => to !== from).map((to): RoadSpec => ({ seed: 113, zones, from, to: [to], late: 1, bad: [1], hunters: ['velociraptor'], wild: 'triceratops', strays: [] }))).find((s) => roadLies(s).stubs.length === 2)!
const laid = roadNight(spec, oneNight('compact')), stubs = laid.level.road!.stubs!, been: Journey['done'] = ['landing', spec.from]
const night: BreachAct = { ...laid, journey: { areas: [...been, spec.to[0] as HeartId], owns: ids, zones, seen: been, done: been, past: [], before: 0 as Tick, leg: { kind: 'road', road: spec } } satisfies Journey }
/** He on the road so far before a road that is shut leaves it, looking at `to`, with nobody about. */
function stands(act: BreachAct, at: Vec2, to: Vec2): BreachAct {
  const b = act.breach
  return { ...act, breach: { ...b, tick: 3000 as Tick, opening: null, armed: true, phase: 'crossing', map: b.map ?? pickUpMap(act.level, b.tick), actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...b.player, at, feet: groundAt(act.level, at), yaw: Math.atan2(-(to.x - at.x), -(to.z - at.z)), pitch: 0, underground: null, inside: null } } }
}
function run(act: BreachAct, seconds: number): { readonly act: BreachAct; readonly events: readonly GameEvent[] } {
  let now = act
  const events: GameEvent[] = []
  for (let i = 0; i < seconds * TICK_HZ; i++) { const n = advanceBreach(now, IDLE_INPUT); if (!n.ok || n.state.act !== 'breach') throw new Error('the night is over'); now = n.state; events.push(...n.events) }
  return { act: now, events }
}
const isle = (act: BreachAct) => mapNightViewOf(act)!.isle!
const on = (i: number, m: number): Vec2 => ({ x: stubs[i]!.at.x + stubs[i]!.out.x * m, z: stubs[i]!.at.z + stubs[i]!.out.z * m })

it('has two roads off this one that are on the paper, and what lies over each is an animal’s doing', () => {
  expect(stubs.length).toBe(2)
  for (const [i, s] of stubs.entries()) {
    const across = laid.level.land!.stands.filter((x) => x.id === `stub:${i}` || x.id.startsWith(`stub:${i}:`))
    expect(across.map((x) => x.place)).toContain('tangle')
    expect(across.some((x) => x.place === s.by)).toBe(s.by !== 'wire')
    // As the paper has it: from a junction of the way he goes.
    expect(distance(s.printed.from, s.printed.to)).toBeGreaterThan(40)
  }
})

it('is struck out on the island’s sheet once he has it before his eyes, heard once, and not before nor from behind', () => {
  const back = run(stands(night, on(0, 0), on(0, -20)), 2)
  expect(isle(back.act).shutRoads).toBeUndefined()
  const seen = run(stands(night, on(0, 0), on(0, 20)), 2), pencil = seen.events.filter((e) => e.kind === 'rings')
  expect(isle(seen.act).shutRoads).toEqual([stubs[0]!.printed])
  expect(pencil).toEqual([{ kind: 'rings', why: 'struck' }])
  expect(run(seen.act, 3).events.filter((e) => e.kind === 'rings')).toEqual([])
  const far = run(stands(night, on(0, -60), on(0, 20)), 2)
  expect(isle(far.act).shutRoads).toBeUndefined()
})

it('stays struck out for the rest of the night, whatever road he is on', () => {
  const one = run(stands(night, on(0, 0), on(0, 20)), 2).act, both = run(stands(one, on(1, 0), on(1, 20)), 2).act
  expect(isle(both).shutRoads).toEqual(stubs.map((s) => s.printed))
  const gone = through(both, both.breach, spec.to[0]!, [])
  expect(gone.journey!.shutRoads).toEqual(stubs.map((s) => s.printed))
  // Come by again on another road, it is one mark and not two.
  expect(isle({ ...both, journey: gone.journey! }).shutRoads).toHaveLength(2)
})
