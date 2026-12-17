/**
 * Unit `breach-animals`: the headline's strike schedule (r88 to r91), flares (r82), fodder packs
 * (r81, table 3.7) and safe places (r73, r83), through `stepAnimals` on the hand-built corridor
 * level. Pending until the unit lands: flip LIVE.
 */
import { describe, expect } from 'vitest'
import type { Actor, AnimalTickInput, AnimalTickResult, HeadlineState } from '../../../contract/breach.ts'
import { HEADLINE } from '../../data/animals.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { flareId, tickOf } from '../../ids.ts'
import { pending } from '../../../testing/pending.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../../testing/levels.ts'
import { cell } from '../../../testing/parks.ts'
import { spawnActors, startHeadline } from './spawn.ts'
import { stepAnimals } from './step.ts'

const LIVE = false
const test = pending('breach-animals', LIVE)

const level = corridorLevel()
const player = corridorBreachState(level).player

function input(over: Partial<AnimalTickInput>): AnimalTickInput {
  return {
    tick: tickOf(0),
    player,
    shotFrom: null,
    shotHit: null,
    flareThrown: null,
    actors: [],
    headline: startHeadline(level),
    activeFlares: [],
    walkedCells: 0,
    ...over,
  }
}

/** Steps `ticks` ticks, walking `cellsPerTick` each, the player standing still otherwise. */
function walk(headline: HeadlineState, actors: readonly Actor[], ticks: number, cellsPerTick: number, over: Partial<AnimalTickInput> = {}): { results: AnimalTickResult[]; last: AnimalTickResult } {
  const results: AnimalTickResult[] = []
  let h = headline
  let a = actors
  for (let t = 0; t < ticks; t++) {
    const r = stepAnimals(level, input({ tick: tickOf(t), headline: h, actors: a, walkedCells: cellsPerTick, ...over }))
    results.push(r)
    h = r.headline
    a = r.actors
  }
  const last = results.at(-1)
  if (!last) throw new Error('no ticks')
  return { results, last }
}

describe('spawning', () => {
  test('one actor per animal of each pack, none for the headline, each with its pack\'s cause', () => {
    const actors = spawnActors(level)
    const pack = level.packs[0]
    if (!pack) throw new Error('fixture changed')
    expect(actors.filter((a) => a.pack === pack.id)).toHaveLength(pack.count)
    for (const a of actors) expect(a.cause).toEqual(pack.cause)
    expect(startHeadline(level)).toMatchObject({ strikeIndex: 0, walkedCells: 0, phase: 'away' })
  })
})

describe("the headline's schedule (r89 to r91)", () => {
  test('the call comes 3 cells before the first distance, the strike at it', () => {
    const first = level.strikeDistances[0] ?? 0
    const perTick = 0.25
    const { results } = walk(startHeadline(level), [], Math.ceil(first / perTick) + 2, perTick)
    const tickOfEvent = (kind: string) => results.findIndex((r) => r.events.some((e) => e.kind === kind))
    const called = tickOfEvent('headlineCall')
    const struck = tickOfEvent('strikeStart')
    expect(called).toBe(Math.ceil((first - HEADLINE.callCells) / perTick) - 1)
    expect(struck).toBe(Math.ceil(first / perTick) - 1)
  })

  test('walking inside a station or underground does not count', () => {
    const inside = { ...player, inside: cell(10, 10) }
    const { last } = walk(startHeadline(level), [], 200, 0.25, { player: inside })
    expect(last.headline.walkedCells).toBe(0)
    expect(last.headline.phase).toBe('away')
  })

  test('a strike ends when you enter a station, and the next distance starts', () => {
    const first = level.strikeDistances[0] ?? 0
    const striking = walk(startHeadline(level), [], Math.ceil(first / 0.25) + 1, 0.25).last.headline
    expect(striking.phase).toBe('striking')
    const safe = stepAnimals(level, input({ headline: striking, player: { ...player, inside: cell(10, 10) } }))
    expect(safe.events).toContainEqual({ kind: 'strikeEnd', why: 'station' })
    expect(safe.headline).toMatchObject({ phase: 'away', strikeIndex: 1, walkedCells: 0 })
    expect(safe.hits).toEqual([])
  })

  test('a thrown flare ends a strike (r82)', () => {
    const first = level.strikeDistances[0] ?? 0
    const striking = walk(startHeadline(level), [], Math.ceil(first / 0.25) + 1, 0.25).last.headline
    const flare = { id: flareId(0), at: corridorPoint(10, 6), secondsLeft: 15 }
    const lured = stepAnimals(level, input({ headline: striking, flareThrown: flare, activeFlares: [flare] }))
    expect(lured.events).toContainEqual({ kind: 'strikeEnd', why: 'flare' })
  })

  test('a striking headline that reaches you lands a lethal hit caused by the headline', () => {
    const first = level.strikeDistances[0] ?? 0
    const striking = walk(startHeadline(level), [], Math.ceil(first / 0.25) + 1, 0.25).last.headline
    const { results } = walk({ ...striking, at: corridorPoint(8, 10) }, [], 30 * TICK_HZ, 0)
    const hit = results.flatMap((r) => r.hits)[0]
    expect(hit).toEqual({ by: 'headline', cause: { kind: 'headline' }, large: true })
  })
})

describe('fodder (r81, table 3.7)', () => {
  test('a pack notices you within 2 cells and leaps; nothing happens 6 cells away', () => {
    const actors = spawnActors(level)
    const far = walk(startHeadline(level), actors, 5 * TICK_HZ, 0, { player: { ...player, at: corridorPoint(6, 10) } })
    expect(far.results.flatMap((r) => r.hits)).toEqual([])
    const close = walk(startHeadline(level), actors, 10 * TICK_HZ, 0, { player: { ...player, at: corridorPoint(11, 10) } })
    expect(close.results.flatMap((r) => r.events).some((e) => e.kind === 'leap')).toBe(true)
  })

  test('the animals are deterministic: the same input gives the same tick', () => {
    const i = input({ actors: spawnActors(level), player: { ...player, at: corridorPoint(11, 10) } })
    expect(stepAnimals(level, i)).toEqual(stepAnimals(level, i))
  })
})
