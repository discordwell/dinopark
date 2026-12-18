/**
 * R91 (2026-12-17): no death twice the same way. Waking after a death is not a rewind to the moment
 * before it: what killed you is back at its place and calm, what you switched on or picked up stays,
 * and a second death to the same animal near the same spot leaves it fed and uninterested in you for
 * `SECOND_DEATH.fedSeconds` of the night. Economy's repro (followerLinear seed 7 died 88 times at one
 * second) is the loop this stops; the whole run is in src/core/scripted/scripted.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent, GameState } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { SECOND_DEATH } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { seedOf } from '../ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { corridorBreachState, corridorLevel } from '../../testing/levels.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { playOpening } from '../../testing/opening.ts'
import { spawnActors } from './animals/spawn.ts'
import { fedAt, reload, resolveHits } from './hits.ts'
import { stepAnimals } from './animals/step.ts'
import { startBreach } from './start.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const corridor = corridorLevel()
// The corridor's relay pack made raptors, feeding on the walk two cells short of the strongpoint.
// Alone the whole night: no member waits anywhere (R129 (2): a lost night begins again with whoever waited).
const level: BreachLevel = { ...corridor, packs: corridor.packs.map((p) => ({ ...p, species: 'velociraptor' as const })), stations: corridor.stations.map((s) => ({ ...s, waiting: [] })) }

/**
 * Alone: R123 (2026-12-18) has each member who steps in hold the pack off for some seconds, so with the
 * detail the walk dies further on, past the relay; R91 is about the deaths that are yours.
 */
function startAct(): BreachAct {
  const act = playOpening({ version: 1, seed: seedOf(941131843), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }).act
  const b = act.breach
  return { ...act, breach: { ...b, withYou: [], save: { ...b.save, snapshot: { ...b.save.snapshot, withYou: [] } } } }
}

const east = (a: BreachAct): FirstPersonInput => ({ ...IDLE_INPUT, moveZ: 1, yawDelta: -Math.PI / 2 - a.breach.player.yaw })

/** Walks east until the player dies (a `reloaded` event) or `seconds` pass. */
function walkEast(act: BreachAct, seconds: number): { act: BreachAct; events: GameEvent[]; died: boolean } {
  let state: GameState = act
  const events: GameEvent[] = []
  for (let i = 0; i < seconds * TICK_HZ && state.act === 'breach'; i++) {
    const next = advanceBreach(state, east(state))
    if (!next.ok) throw new Error('refused')
    events.push(...next.events)
    state = next.state
    if (next.events.some((e) => e.kind === 'reloaded')) return { act: state as BreachAct, events, died: true }
  }
  if (state.act !== 'breach') throw new Error(`left the breach for ${state.act}`)
  return { act: state, events, died: false }
}

describe('R91: no death twice the same way', () => {
  it('the raptors at the relay kill a player who walks into them, twice; then they are fed and let the third walk by', () => {
    const first = walkEast(startAct(), 120)
    expect(first.died).toBe(true)
    // Back at its place and calm, with its whole warning to give again.
    const pack = first.act.breach.actors.filter((a) => a.pack !== null)
    const home = new Map(spawnActors(level).map((a) => [a.id, a]))
    for (const a of pack) {
      expect(a.at).toEqual(home.get(a.id)?.at)
      expect(first.act.breach.attention[a.id]?.state).toBe('ignoring')
    }
    expect(first.events.filter((e) => e.kind === 'fed')).toEqual([])

    // R129 (2), with DEATH_COST.losesNightAt 2: alone, the second death loses the night, which begins
    // again whole; nothing is fed. The death after it, the same way, is R91's second.
    const second = walkEast(first.act, 120)
    expect(second.died).toBe(true)
    expect(second.events.find((e) => e.kind === 'reloaded')).toMatchObject({ nightLost: true })
    expect(second.events.filter((e) => e.kind === 'fed')).toEqual([])
    const third = walkEast(second.act, 120)
    expect(third.died).toBe(true)
    const fed = third.events.find((e) => e.kind === 'fed')
    expect(fed).toEqual({ kind: 'fed', by: pack.map((a) => a.id), seconds: SECOND_DEATH.fedSeconds })

    // The next try is a different night: walked straight through them, nothing turns on you.
    const fourth = walkEast(third.act, 60)
    expect(fourth.died).toBe(false)
    expect(fourth.events.filter((e) => e.kind === 'attention' && e.state !== 'ignoring')).toEqual([])
  }, 60_000)

  // Found in round seven: thrill-seeker seed 50's first-timer took 190 s to walk back from its save,
  // the 180 s ran out on the way, and the same raptors killed it there 60 times (a night that never ended).
  it('their time runs from when you come back: waiting at the save longer than it, the third walk still goes by', () => {
    const first = walkEast(startAct(), 120)
    const lost = walkEast(first.act, 120)
    const second = walkEast(lost.act, 120)
    expect(second.died).toBe(true)
    let state: GameState = second.act
    for (let i = 0; i < (SECOND_DEATH.fedSeconds + 30) * TICK_HZ; i++) {
      const next = advanceBreach(state as BreachAct, IDLE_INPUT)
      if (!next.ok) throw new Error('refused')
      state = next.state
    }
    const third = walkEast(state as BreachAct, 60)
    expect(third.died).toBe(false)
    expect(third.events.filter((e) => e.kind === 'attention' && e.state !== 'ignoring')).toEqual([])
  }, 60_000)

  it('a relay that came on before the death is on after it, and a rifle taken is kept', () => {
    const saved = corridorBreachState(level)
    const unarmed: BreachState = { ...saved, armed: false, rounds: 0, flares: 0, save: { ...saved.save, snapshot: { ...saved.save.snapshot, armed: false, rounds: 0, flares: 0, relaysOn: [false], relayProgress: [0] } } }
    const done: BreachState = { ...unarmed, relaysOn: [true], relayProgress: [45], armed: true, rounds: 7, flares: 1, withYou: [] }
    const hit = resolveHits(done, level, [{ by: 'headline', at: done.player.at, cause: { kind: 'headline' }, large: true }])
    const back = reload(hit.state, level)
    expect(back.reloads).toBe(1)
    expect(back.relaysOn).toEqual([true])
    expect(back.relayProgress).toEqual([45])
    expect(back.armed).toBe(true)
    expect(back.rounds).toBe(7)
    expect(back.player).toEqual(unarmed.save.snapshot.player)
  })

  it('a second death to the headline near the first leaves it fed: the walk does not bring a strike for three minutes', () => {
    const s = corridorBreachState(level)
    const alone: BreachState = { ...s, withYou: [], armed: true, player: s.save.snapshot.player, save: { ...s.save, snapshot: { ...s.save.snapshot, withYou: [] } } }
    const strike = [{ by: 'headline' as const, at: alone.player.at, cause: { kind: 'headline' as const }, large: true }]
    const once = reload(resolveHits(alone, level, strike).state, level)
    expect(once.fed ?? []).toEqual([])
    const twice = reload(resolveHits(once, level, strike).state, level)
    expect(twice.fed).toEqual([{ by: ['headline'], untilTick: twice.tick + SECOND_DEATH.fedSeconds * TICK_HZ, near: once.player.at }])
    // Fed, the walk does not bring its strike nearer.
    const input = { tick: twice.tick, player: twice.player, shotFrom: null, shotHit: null, flareThrown: null, noises: [], actors: twice.actors, attention: twice.attention, headline: twice.headline, activeFlares: [], walkedCells: 1, doorGrace: false, lit: false }
    expect(stepAnimals(level, { ...input, fed: fedAt(twice) }).headline.walkedCells).toBe(twice.headline.walkedCells)
    expect(stepAnimals(level, input).headline.walkedCells).toBe(twice.headline.walkedCells + 1)
    // A death far from the first is not the same way.
    const far = { ...once, player: { ...once.player, at: { x: once.player.at.x + 2 * SECOND_DEATH.sameSpotMetres, z: once.player.at.z } } }
    expect(reload(resolveHits(far, level, strike).state, level).fed ?? []).toEqual([])
  })
})
