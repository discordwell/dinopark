/**
 * R44, R55: the companion rule. Members walk your trail at a distance by themselves; standing close
 * to one in sight of an animal runs a clock: past the first mark the animals that see you shadow you
 * and hiss, at the second every animal near is hostile. The first time a member takes the hit; from
 * the second time on nobody does.
 */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { COMPANION } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { memberId, seedOf } from '../ids.ts'
import { distance } from '../geom/vec2.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { spawnActors } from './animals/spawn.ts'
import { IGNORING } from './animals/step.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
/** The corridor with its compy pack a cell south of (9, 10), on open ground in sight. */
const base = corridorLevel()
const level: BreachLevel = { ...base, packs: base.packs.map((p) => ({ ...p, cell: cell(9, 11) })) }

/** You at (9, 10) facing east, Okafor standing on you, the pack feeding and ignoring you. */
function closeAct(over: Partial<BreachState> = {}): BreachAct {
  const b = corridorBreachState(level)
  const at = corridorPoint(9, 10)
  const actors = spawnActors(level)
  const breach: BreachState = {
    ...b,
    player: { ...b.player, at },
    party: [{ member: memberId(0), at, facing: 0, next: 3 }],
    trail: [{ seq: 2, at }],
    actors,
    attention: actors.map(() => IGNORING),
    ...over,
  }
  return { version: 1, seed: seedOf(1), act: 'breach', park, risk, level, breach }
}

function play(act: BreachAct, seconds: number, input: (a: BreachAct) => FirstPersonInput = () => IDLE_INPUT) {
  let a = act
  const events = []
  for (let i = 0; i < Math.round(seconds * TICK_HZ); i++) {
    const r = advanceBreach(a, input(a))
    if (!r.ok || r.state.act !== 'breach') throw new Error('the breach stopped')
    events.push(...r.events)
    a = r.state
  }
  return { act: a, events }
}

const compies = (a: BreachAct) => a.breach.actors.map((x, id) => ({ x, att: a.breach.attention[id] })).filter(({ x }) => x.kind === 'compy')
const east: FirstPersonInput = { ...IDLE_INPUT, moveZ: 1 }

describe('R55: members follow at a distance by themselves', () => {
  test('walking on, Okafor keeps about followMetres behind you and never comes within closeMetres', () => {
    const start = corridorBreachState(corridorLevel())
    const at = corridorPoint(6, 10)
    const behind = { x: at.x - COMPANION.followMetres, z: at.z }
    const breach = { ...start, player: { ...start.player, at }, party: [{ member: memberId(0), at: behind, facing: 0, next: 2 }], trail: [{ seq: 1, at: behind }, { seq: 2, at }] }
    let a: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park, risk, level: corridorLevel(), breach }
    let nearest = Infinity
    for (let i = 0; i < 6 * TICK_HZ; i++) {
      const r = advanceBreach(a, east)
      if (!r.ok || r.state.act !== 'breach') throw new Error('stopped')
      a = r.state
      nearest = Math.min(nearest, distance(a.breach.party[0]!.at, a.breach.player.at))
    }
    expect(distance(a.breach.player.at, corridorPoint(6, 10))).toBeGreaterThan(15)
    const gap = distance(a.breach.party[0]!.at, a.breach.player.at)
    expect(gap).toBeGreaterThan(COMPANION.followMetres - 0.5)
    expect(gap).toBeLessThan(COMPANION.followMetres + 1.5)
    expect(nearest).toBeGreaterThan(COMPANION.closeMetres)
    expect(a.breach.companion.seconds).toBe(0)
  })

  test('inside a station the party is with you, and a member who joins there walks out behind you', () => {
    const { act } = play(closeAct({ party: [], withYou: [] }), 0)
    const into = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: corridorPoint(10, 10), inside: cell(10, 10) } } }
    const inside = play(into, 1 / TICK_HZ).act
    expect(inside.breach.withYou).toEqual([])
    const joined = { ...inside, breach: { ...inside.breach, withYou: [memberId(2)] } }
    const r = play(joined, 1 / TICK_HZ).act
    expect(r.breach.party.map((p) => p.member)).toEqual([memberId(2)])
    expect(r.breach.party[0]!.at).toEqual(r.breach.player.at)
  })
})

describe('R44, R55: the companion clock', () => {
  test('close to a member with no animal in sight, the clock does not run', () => {
    const { act } = play(closeAct({ actors: [], attention: [] }), COMPANION.breakSeconds + 1)
    expect(act.breach.companion).toEqual({ seconds: 0, stage: 'quiet', breaks: 0 })
  })

  test('past the first mark the pack that sees you leaves its food to shadow you, hissing, and does not leap', () => {
    const before = play(closeAct(), COMPANION.warnSeconds - 0.5).act
    expect(before.breach.companion.stage).toBe('quiet')
    expect(compies(before).every(({ att }) => att?.state === 'ignoring')).toBe(true)
    const warned = play(before, 2).act
    expect(warned.breach.companion.stage).toBe('warning')
    for (const { x, att } of compies(warned)) {
      expect(att?.state).toBe('warning')
      expect(x.mode).toBe('stalk')
    }
    const later = play(warned, 2.5)
    expect(later.act.breach.hits).toEqual([])
    for (const { x } of compies(later.act)) expect(Math.abs(distance(x.at, later.act.breach.player.at) - COMPANION.shadowMetres)).toBeLessThan(1)
  })

  test('moving away from the member runs the clock back, and the pack goes back to its food', () => {
    const warned = play(closeAct(), COMPANION.warnSeconds + 1).act
    expect(warned.breach.companion.stage).toBe('warning')
    // Walk west, away from Okafor? He follows, but stays followMetres back: the clock runs back.
    const west: FirstPersonInput = { ...IDLE_INPUT, moveZ: -1 }
    const apart = play(warned, 4, () => west).act
    expect(apart.breach.companion.stage).toBe('quiet')
    expect(apart.breach.companion.seconds).toBeLessThan(COMPANION.warnSeconds)
    const calm = play(apart, 1).act
    for (const { x, att } of compies(calm)) {
      expect(att?.state).toBe('ignoring')
      expect(x.mode).toBe('feeding')
    }
  })

  test('at the second mark every animal near turns hostile, by the companion; the first time a member takes the hit', () => {
    const broke = play(closeAct(), COMPANION.breakSeconds + 0.1)
    expect(broke.act.breach.companion.breaks).toBe(1)
    for (const { att } of compies(broke.act)) expect(att).toMatchObject({ state: 'hostile', by: 'companion' })
    const fought = play(broke.act, 10)
    const hits = fought.act.breach.hits
    expect(hits.length).toBeGreaterThan(0)
    expect(hits[0]?.takenBy).toBe(memberId(0))
  })

  test('from the second time on nobody takes the hit: with Okafor beside you, it is yours', () => {
    const broke = play(closeAct({ companion: { seconds: 0, stage: 'quiet', breaks: 1 } }), COMPANION.breakSeconds + 0.1)
    expect(broke.act.breach.companion.breaks).toBe(2)
    const fought = play(broke.act, 10)
    const first = fought.act.breach.hits[0]
    expect(first?.takenBy).toBe('player')
    expect(fought.events.some((e) => e.kind === 'reloaded')).toBe(true)
  })
})
