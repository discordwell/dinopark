/**
 * Unit `breach-core`: walking (r74, r80), the detail as lives (r84 to r87), stations and saves
 * (r83, r86), relays (r77, r75) and the ending's share (r94). Uses the hand-built corridor level
 * from src/testing/levels.ts, not the generator. Tests through `advanceBreach` also run the
 * animals (unit `breach-animals`). Pending until the unit lands: flip LIVE.
 */
import { describe, expect } from 'vitest'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameState } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { AMMO, FOUNDER_SHARE, HOLDS, PLAYER, SAVE } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { memberId, penId, seedOf, tickOf } from '../ids.ts'
import { distance } from '../geom/vec2.ts'
import { pending } from '../../testing/pending.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { founderShare } from '../ratings/stakes.ts'
import { nightLost, resolveHits } from './hits.ts'
import { movePlayer } from './player.ts'
import { startBreach } from './start.ts'
import { playOpening } from '../../testing/opening.ts'
import { openingPlayer } from './opening.ts'

const LIVE = true
const test = pending('breach-core', LIVE)
/**
 * These tests run `startBreach` or `advanceBreach`, which call breach-animals' `spawnActors` and
 * `stepAnimals`. They stay pending until that unit lands; flip ANIMALS_LIVE then.
 * src/core/breach/breach.flow.test.ts runs the same paths with the animals stood in.
 */
const ANIMALS_LIVE = true
const withAnimals = pending('breach-core', ANIMALS_LIVE)

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const level = corridorLevel()
const DT = 1 / TICK_HZ

/** The breach proper on the corridor level, its opening scene played (R51). */
function startAct(): BreachAct {
  return playOpening({ version: 1, seed: seedOf(941131843), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }).act
}

/** Plays `input` until `done` or `maxTicks`; returns the last act (or the state it moved to). */
function play(act: BreachAct, input: (a: BreachAct) => FirstPersonInput, done: (a: BreachAct) => boolean, maxTicks: number): GameState {
  let state: GameState = act
  for (let i = 0; i < maxTicks && state.act === 'breach' && !done(state); i++) {
    const next = advanceBreach(state, input(state))
    if (!next.ok) throw new Error(`refused: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  return state
}

/**
 * Walk straight east along row 10. Yaw 0 faces -z and a positive yaw turns left (vec2.forward), so
 * east is yaw -PI/2; the corridor's spawn yaw (PI/2) faces west, so each tick turns to face east.
 */
const east: FirstPersonInput = { ...IDLE_INPUT, moveZ: 1 }
const faceEast = (a: BreachAct): FirstPersonInput => ({ ...east, yawDelta: -Math.PI / 2 - a.breach.player.yaw })

describe('the bell (r62 to r67)', () => {
  withAnimals('r62 to r67, R51, R52: you start in the dome with the starting kit, alone, and Dana waiting at her station', () => {
    const b = startBreach(park, risk, level)
    expect(b.rounds).toBe(AMMO.doorRifle.rounds)
    expect(b.withYou).toEqual([])
    expect(b.waiting).toEqual([{ station: cell(10, 10), members: [memberId(2)] }])
    expect(b.relaysOn).toEqual([false])
    expect(b.save.at).toBe('door')
    expect(b.player).toEqual(openingPlayer(level))
    expect(JSON.parse(JSON.stringify(b))).toEqual(b)
  })
})

describe('walking (r80)', () => {
  test('r80: 3 m/s walking, 6 m/s sprinting, 1.5 m/s crouched; cells walked are world metres over the cell size', () => {
    const b = corridorBreachState(level)
    const speeds: [FirstPersonInput, number][] = [
      [east, PLAYER.walk],
      [{ ...east, sprint: true }, PLAYER.sprint],
      [{ ...east, crouch: true }, PLAYER.crouch],
    ]
    for (const [input, speed] of speeds) {
      const moved = movePlayer(level, b.player, input, 1)
      expect(distance(moved.player.at, b.player.at)).toBeCloseTo(speed, 5)
      expect(moved.walkedCells).toBeCloseTo(speed / level.cellWorldMetres, 5)
    }
  })

  test('r80: sprint runs out after 6 seconds', () => {
    let player = corridorBreachState(level).player
    for (let t = 0; t < PLAYER.sprintSeconds * TICK_HZ + 5; t++) player = movePlayer(level, player, { ...east, sprint: true }, DT).player
    const moved = movePlayer(level, player, { ...east, sprint: true }, 1)
    expect(distance(moved.player.at, player.at)).toBeCloseTo(PLAYER.walk, 1)
  })
})

describe('the detail as lives (r84 to r87)', () => {
  const withOkafor = (): BreachState => corridorBreachState(level)

  // 05 rule 3, Addendum 15 (over r84's rolls and round twelve's every hit a man): a hit on you well hurts you and spends
  // no man; the next, while hurt, is a man's and he dies; then you are well again, and the next raptor gives longer.
  const fodder = { by: 'headline' as const, at: { x: 0, z: 0 }, cause: { kind: 'scatter' as const }, large: false }
  const large = { by: 'headline' as const, at: { x: 0, z: 0 }, cause: { kind: 'fence' as const, pen: penId(0) }, large: true }
  const later = (b: BreachState, seconds: number): BreachState => ({ ...b, tick: tickOf(b.tick + seconds * TICK_HZ) })

  test('Okafor: the first hit hurts you and he lives; the second is his, and he dies', () => {
    const first = resolveHits(withOkafor(), level, [fodder])
    expect(first.state.hits).toEqual([])
    expect(first.state.hurt).toEqual({ at: withOkafor().tick, by: 'headline' })
    expect(first.state.withYou).toEqual([memberId(0)])
    expect(first.state.longerWindow).toBeUndefined()
    const second = resolveHits(later(first.state, 5), level, [fodder])
    expect(second.state.hits).toEqual([expect.objectContaining({ takenBy: memberId(0), died: true, cause: { kind: 'scatter' } })])
    expect(second.state.withYou).toEqual([])
    expect(second.state.dead).toEqual([memberId(0)])
    expect(second.state.hurt).toBeUndefined()
    expect(second.state.longerWindow).toBe(true)
  })

  test('Okafor and Dana: hurt twice, a man each time; a large hit on Dana kills her too', () => {
    const two: BreachState = { ...withOkafor(), withYou: [memberId(0), memberId(2)] }
    const okafor = resolveHits(later(resolveHits(two, level, [fodder]).state, 5), level, [fodder])
    expect(okafor.state.withYou).toEqual([memberId(2)])
    const hurt = resolveHits(later(okafor.state, 5), level, [large])
    expect(hurt.state.dead).toEqual([memberId(0)])
    const dana = resolveHits(later(hurt.state, 5), level, [large])
    expect(dana.state.hits.at(-1)).toMatchObject({ takenBy: memberId(2), died: true })
    expect(dana.state.withYou).toEqual([])
    expect(dana.state.dead).toEqual([memberId(0), memberId(2)])
  })

  // R160 (a man dies only in the frame): a large animal's man fell 4.2 m ahead and 3.2 m aside, 37 degrees off your look,
  // outside the frame's 26 (slow player, compact seeds 6 and 10); a pack hunter's from behind you fell behind you.
  test('a man falls inside your frame, whatever struck and from wherever', () => {
    const hurt: BreachState = { ...withOkafor(), hurt: { at: withOkafor().tick, by: 'headline' } }
    const you = hurt.player
    const behind = { ...fodder, at: { x: you.at.x - Math.sin(you.yaw + Math.PI) * 2, z: you.at.z - Math.cos(you.yaw + Math.PI) * 2 } }
    for (const blow of [large, behind]) {
      const fell = resolveHits(later(hurt, 5), level, [blow]).state.hits.at(-1)!.fell!.at
      const [dx, dz] = [fell.x - you.at.x, fell.z - you.at.z]
      const off = Math.atan2(Math.cos(you.yaw) * dx - Math.sin(you.yaw) * dz, -Math.sin(you.yaw) * dx - Math.cos(you.yaw) * dz)
      expect(Math.abs((off * 180) / Math.PI)).toBeLessThanOrEqual(SAVE.fallInFrameDegrees + 1e-6)
    }
  })

  test('05 rule 3, R129 (2): alone and hurt, a hit lands on you and the night begins again at the door, whole', () => {
    const alone: BreachState = { ...withOkafor(), withYou: [], dead: [memberId(0)], rounds: 1, hurt: { at: withOkafor().tick, by: 'headline' } }
    const hit = resolveHits(alone, level, [{ by: 'headline', at: { x: 0, z: 0 }, cause: { kind: 'headline' }, large: true }])
    expect(hit.state.hits.at(-1)).toMatchObject({ takenBy: 'player', died: true })
    const back = nightLost(hit.state, level)
    expect(back.reloads).toBe(1)
    expect(back.lostNights).toEqual([hit.state.tick])
    expect(back.player).toEqual(alone.save.snapshot.player)
    expect(back.rounds).toBe(alone.save.snapshot.rounds)
    expect(back.hits).toEqual(hit.state.hits)
  })
})

describe('stations, relays and the ending', () => {
  // 05 rule 3: Dana, cut off by the cut at the station, waits there and joins you as you come in; nothing saves.
  withAnimals('use in the station tops the rifle up (round nineteen, RACK) and a man the cut cut off there joins you (r83, 05 rule 3)', () => {
    const walked = play(startAct(), faceEast, (a) => a.breach.player.inside !== null, 60 * TICK_HZ)
    if (walked.act !== 'breach') throw new Error(`left the breach for ${walked.act}`)
    expect(walked.breach.rounds).toBe(AMMO.doorRifle.rounds)
    const end = play(walked, () => ({ ...IDLE_INPUT, use: true }), () => false, 1)
    if (end.act !== 'breach') throw new Error(`left the breach for ${end.act}`)
    expect(end.breach.player.inside).toBe(cell(10, 10))
    expect(end.breach.save.at).toBe('door')
    expect(end.breach.rounds).toBe(AMMO.doorRifle.holds)
    expect(end.breach.withYou).toContain(memberId(2))
  })

  withAnimals('holding use at a relay for 10 seconds turns it on (r77)', () => {
    const relay = corridorPoint(12, 10)
    const near = (a: BreachAct) => distance(a.breach.player.at, relay) < PLAYER.useRangeMetres / 2
    // Alone (Dana, met at the station, left behind): R72, the relay's compies scatter from its noise and
    // go back to their food; nobody is hurt.
    const there = play(startAct(), faceEast, near, 120 * TICK_HZ)
    if (there.act !== 'breach') throw new Error(`left the breach for ${there.act}`)
    const alone: BreachAct = { ...there, breach: { ...there.breach, withYou: [], party: [] } }
    const held = play(alone, () => ({ ...IDLE_INPUT, use: true }), (a) => a.breach.relaysOn[0] === true, (HOLDS.relaySeconds + 1) * TICK_HZ)
    if (held.act !== 'breach') throw new Error(`left the breach for ${held.act}`)
    expect(held.breach.relaysOn).toEqual([true])
    expect(held.breach.hits).toEqual([])
  })

  test('the share: contain whole, escape its share, less 10 per death, never below 5% (r94, R97)', () => {
    const share = (ending: 'contain' | 'escape', deathsOnWay: number) => founderShare({ ending, containTried: ending === 'contain', deathsOnWay, deathsContaining: 0 })
    expect(share('contain', 0)).toBe(FOUNDER_SHARE.containPercent)
    expect(share('escape', 0)).toBe(FOUNDER_SHARE.escapePercent)
    expect(share('escape', 2)).toBe(FOUNDER_SHARE.escapePercent - 2 * FOUNDER_SHARE.perDeathPercent)
    expect(share('escape', 20)).toBe(FOUNDER_SHARE.floorPercent)
    expect(share('contain', 3)).toBe(FOUNDER_SHARE.containPercent - 3 * FOUNDER_SHARE.perDeathPercent)
  })
})
