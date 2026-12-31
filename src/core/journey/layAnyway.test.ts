/** A leg that throws as it is laid does not end his night (2026-12-31, a resort of island 1109): it is laid bare where that will do, else the zone lies locked and he is on the road past it. */
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Journey } from '../../contract/journey.ts'
import { advanceBreach } from '../acts/breach.ts'
import { landIsle } from '../areas/acts.ts'
import { areaOf, type Isle } from '../areas/state.ts'
import type { HeartId } from '../data/areas.ts'
import { TICK_HZ } from '../data/scale.ts'
import { withKind } from '../testing/isleWith.ts'
import { spoken } from '../view/speech.ts'
import { startJourney } from './areas.ts'
import { layAnyway } from './layAnyway.ts'
import { layLeg, legAfter, stepInto } from './legs.ts'

/** Which zone cannot be cut tonight, and whether that is by what he set up in it for pleasure. */
const broken = vi.hoisted(() => ({ zone: '', byHis: false }))
vi.mock('../areas/night.ts', async (real) => {
  const night = await real<typeof import('../areas/night.ts')>()
  return { ...night, cutArea: (isle: Isle, id: HeartId, shut?: boolean) => {
    if (id === broken.zone && !(broken.byHis && areaOf(isle, id)!.site.decor?.length === 0)) throw new Error('it cannot be cut')
    return night.cutArea(isle, id, shut)
  } }
})

let isle: Isle, first: HeartId, other: HeartId, toFirst: Journey
beforeAll(() => {
  isle = withKind(withKind({ ...landIsle(1, { cashM: 1e3, crates: [] }), cashM: 1e3 }, 'stables').isle, 'hatchery').isle
  const j = startJourney(isle)
  ;[, first, other] = j.areas as [HeartId, HeartId, HeartId]
  toFirst = legAfter(isle, legAfter(isle, { ...j, done: ['landing'] }, 'road'), first)
})
afterEach(() => { Object.assign(broken, { zone: '', byHis: false }) })

it('a zone that cannot be laid lies locked: he is on the road past it, hears its gate and says so, and is not led there again', () => {
  const road = layLeg(isle, legAfter(isle, { ...startJourney(isle), done: ['landing'] }, 'road'))
  broken.zone = first
  let act = stepInto(road, layAnyway(isle, toFirst))
  expect(act.level.road?.spec).toMatchObject({ from: first, to: [other] })
  expect(act.journey).toMatchObject({ seen: ['landing', first], done: ['landing', first], leg: { locked: first } })
  // That road has the zone on its skyline, and is laid without one.
  expect(act.park.unsaid!.map((s) => s.split(': ')[0])).toEqual([first, `${first}, laid bare`, `the road from ${first}`])
  const said: string[] = [], events: GameEvent[] = []
  for (let i = 0; i < 4 * TICK_HZ; i++) {
    const next = advanceBreach(act, IDLE_INPUT)
    if (!next.ok || next.state.act !== 'breach') throw new Error('the night is over')
    act = next.state as BreachAct
    events.push(...next.events.filter((e) => e.kind === 'gateStill'))
    said.push(...spoken(act, next.events, []).flatMap((c) => c.line ?? []))
  }
  expect([events.length, said]).toEqual([1, ['you.shut']])
}, 120_000)

it('one that throws by what he set up there for pleasure is laid without it, and he is in it', () => {
  Object.assign(broken, { zone: first, byHis: true })
  const act = layAnyway(isle, toFirst)
  expect(act.journey!.leg).toMatchObject({ kind: 'area', area: first })
  expect(act.level.rooms!.length).toBeGreaterThan(0)
  expect(act.park.unsaid).toHaveLength(1)
}, 120_000)

it('a night that was left in a zone is not put on another ground, and without his first zone there is none', () => {
  broken.zone = first
  expect(() => layAnyway(isle, toFirst, true)).toThrow('it cannot be cut')
  broken.zone = 'landing'
  expect(() => layAnyway(isle, startJourney(isle))).toThrow('it cannot be cut')
}, 120_000)
