/**
 * R87 (2026-12-17): "do the loud thing, then do not be there." In the test parks of every persona, at
 * every relay whose horn calls a hunter pack and which can be held out of every hunter's sight: an
 * unarmed player who holds it, leaves on the horn and breaks line of sight survives (the first-timer
 * bot plays the leaving); one who stays on the platform is found and taken.
 */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent, GameState } from '../../contract/game.ts'
import type { BreachLevel, LevelRelay } from '../../contract/level.ts'
import { HUNTER_SIGHT } from '../data/animals.ts'
import { JOB } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { cellCentreWorld, seedOf } from '../ids.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { lineOfSight } from '../geom/ray.ts'
import { levelColliders, levelNav } from '../../level/geometry.ts'
import { generateBreachLevel } from '../../level/generate.ts'
import { huntsBySight } from '../breach/sight.ts'
import { holdSecondsOf, hornsWhenOn, packsInEarshot, relayInReach } from '../breach/power.ts'
import { startBreach } from '../breach/start.ts'
import { advanceBreach } from '../acts/breach.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import type { PublicPark, RiskRecord } from '../../contract/park.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from './breachBot.ts'
import { runToBreach } from './run.ts'

const SECONDS = 45

/** Open nav cell centres within use range of the relay's box, nearest the box first. */
function spotsBy(level: BreachLevel, box: Vec2): Vec2[] {
  const nav = levelNav(level)
  const out: { at: Vec2; d: number }[] = []
  for (let k = 0; k < nav.blocked.length; k++) {
    if (nav.blocked[k]) continue
    const at = { x: nav.origin.x + ((k % nav.cols) + 0.5) * nav.cellSize, z: nav.origin.z + (Math.floor(k / nav.cols) + 0.5) * nav.cellSize }
    const d = distance(at, box)
    if (d <= 2.5) out.push({ at, d })
  }
  return out.sort((a, b) => a.d - b.d).map((o) => o.at)
}

interface Park {
  readonly name: string
  readonly park: PublicPark
  readonly risk: RiskRecord
  readonly seed: number
}

/** Every persona's test park, seeds 1 and 2. */
const testParks = (): Park[] => Object.entries(PLANS).flatMap(([name, plan]) => [1, 2].map((seed) => ({ name, park: buildPark(plan), risk: riskOf(plan), seed })))

/** The scripted players' full parks of seed 2, the parks the strangers play (the fifth night). */
const strangersParks = (): Park[] =>
  (['careful', 'thrillSeeker'] as const).flatMap((persona) => {
    const s = runToBreach({ seed: seedOf(2), persona, maxInputs: 400_000 }).final
    return s.act === 'breach' ? [{ name: persona, park: s.park, risk: s.risk, seed: 2 }] : []
  })

interface Case {
  readonly name: string
  readonly act: BreachAct
  readonly relay: LevelRelay
}

/** Every relay with a horn (R101: not the lead), in every persona's test park on seeds 1 and 2, that calls a hunter pack and can be held unseen. */
function cases(lead = false, parks: readonly Park[] = testParks()): Case[] {
  const out: Case[] = []
  for (const { name, park, risk, seed } of parks) {
    {
      const level = generateBreachLevel(park, risk, seedOf(seed))
      const start = startBreach(park, risk, level)
      const hunters = start.actors.filter((a) => a.pack !== null && huntsBySight(a.kind))
      for (const relay of level.relays) {
        const box = relay.box
        if (hornsWhenOn(relay) === lead) continue
        const colliders = levelColliders(level)
        const at = spotsBy(level, box).find((p) => hunters.every((a) => distance(a.at, p) > HUNTER_SIGHT.darkMetres || !lineOfSight(colliders, a.at, p)))
        if (at === undefined) continue
        const yaw = Math.atan2(-(box.x - at.x), -(box.z - at.z))
        // R115: the horn sounds as the hold begins (R87 had it as the relay came on, one tick from done).
        const relayProgress = level.relays.map(() => 0)
        const breach: BreachState = { ...start, phase: 'crossing', opening: null, relayProgress, withYou: [], party: [], player: { ...start.player, at, yaw } }
        const act: BreachAct = { version: 1, seed: seedOf(seed), act: 'breach', park, risk, level, breach }
        if (relayInReach(level, breach)?.id !== relay.id) continue
        // 05 rule 6: its horn calls the packs in its earshot.
        if (packsInEarshot(breach, relay).length === 0) continue
        out.push({ name: `${name} ${seed} relay ${relay.id}`, act, relay })
      }
    }
  }
  return out
}

/** The pull at the relay (05 rule 6: JOB.pullSeconds, its horn after), then `then` for SECONDS; the player's hits and whether the relay called anyone. */
function play(c: Case, then: (act: BreachAct, mind: BotMind) => { input: FirstPersonInput; mind: BotMind }): { taken: number; called: boolean; events: GameEvent[] } {
  let state: GameState = c.act
  let mind = FRESH_MIND
  const events: GameEvent[] = []
  let called = false
  const pull = Math.ceil(JOB.pullSeconds * TICK_HZ)
  for (let i = 0; i < SECONDS * TICK_HZ && state.act === 'breach'; i++) {
    const step = i < pull ? { input: { ...IDLE_INPUT, use: true }, mind } : then(state, mind)
    mind = step.mind
    const next = advanceBreach(state, step.input)
    if (!next.ok) throw new Error('refused')
    events.push(...next.events)
    state = next.state
    if (state.act === 'breach' && state.breach.actors.some((a) => a.mode === 'search')) called = true
  }
  const taken = events.filter((e) => (e.kind === 'hit' && e.hit.takenBy === 'player') || e.kind === 'reloaded').length
  return { taken, called, events }
}

describe('R87: the first relay teaches the night\'s rule', () => {
  const all = cases()

  test('there are relays to try', () => {
    expect(all.length).toBeGreaterThan(0)
  })

  // 05 rule 12 (round fourteen): a guard stands by every job but the first, so leaving is no longer safe at every
  // job; the horn still calls at every one, and leaving on it is still the better choice at most.
  test('an unarmed player who leaves on the horn survives at most such relays (the first-timer bot leaving)', () => {
    let lived = 0
    for (const c of all) {
      const run = play(c, (act, mind) => nextBreachStep(act, 0.5, 'escape', 'firstTimer', mind))
      expect(run.called, c.name).toBe(true)
      if (run.taken === 0) lived++
    }
    expect(lived / all.length).toBeGreaterThanOrEqual(0.75)
  }, 600_000)

  // Round sixteen (R139 as the owner's: a hit lands only after its striker has stood a second in your frame): the one who
  // stays turns to face what comes, as one who hears it.
  test('one who stays on the platform is found and taken at most of them', () => {
    const facing = (act: BreachAct, mind: BotMind): { input: FirstPersonInput; mind: BotMind } => {
      const p = act.breach.player
      const near = act.breach.actors.filter((a) => a.mode !== 'dead' && a.mode !== 'feeding').sort((x, y) => distance(x.at, p.at) - distance(y.at, p.at))[0]
      if (near === undefined || distance(near.at, p.at) > 30) return { input: IDLE_INPUT, mind }
      const want = Math.atan2(-(near.at.x - p.at.x), -(near.at.z - p.at.z))
      return { input: { ...IDLE_INPUT, yawDelta: Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw)) }, mind }
    }
    let taken = 0
    for (const c of all) if (play(c, facing).taken > 0) taken++
    expect(taken / all.length).toBeGreaterThanOrEqual(0.75)
  }, 600_000)
})

/**
 * R101 (2026-12-18, the fifth stranger's careful park: "the lead relay's horn woke a pack that killed
 * me 15 s later, before any rifle"): the first switch is safe. Under 05 rule 6 (round thirteen) a pull
 * is quiet while it runs; the lead relay pulled calls nobody, and a door relay's horn begins the tick
 * after it is pulled, one blast a pack in its earshot.
 */
describe('R101: the lead relay comes on quietly', () => {
  const parks = [...testParks(), ...strangersParks()]
  test('the pull is quiet; the lead pulled calls nobody; a door relay pulled horns for the packs in its earshot', () => {
    for (const { name, park, risk, seed } of parks) {
      const level = generateBreachLevel(park, risk, seedOf(seed))
      const start = startBreach(park, risk, level)
      for (const relay of level.relays.filter((r) => r.kind === 'lead' || r.id === level.doorRelays?.[0])) {
        const at = spotsBy(level, relay.box).find((p) => relayInReach(level, { player: { ...start.player, at: p }, relaysOn: start.relaysOn })?.id === relay.id)
        if (at === undefined) throw new Error(`${name} ${seed}: no spot at relay ${relay.id}`)
        const lead = relay.kind === 'lead'
        const tick = (breach: BreachState, input: FirstPersonInput) => {
          const next = advanceBreach({ version: 1, seed: seedOf(seed), act: 'breach', park, risk, level, breach }, input)
          if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
          return { events: next.events, breach: next.state.breach }
        }
        const at0 = (progress: number): BreachState => ({ ...start, phase: 'crossing', opening: null, relayProgress: level.relays.map((r) => (r.id === relay.id ? progress : 0)), withYou: [], party: [], player: { ...start.player, at } })
        const label = `${name} ${seed} relay ${relay.id}`
        const begins = tick(at0(0), { ...IDLE_INPUT, use: true })
        expect(begins.breach.noises.some((n) => n.kind === 'relay'), `${label} begins`).toBe(false)
        expect(begins.breach.actors.filter((x) => x.mode === 'search'), label).toEqual([])
        const before = at0(holdSecondsOf(relay) - 1 / TICK_HZ)
        const packs = lead ? 0 : packsInEarshot(before, relay).length
        const on = tick(before, { ...IDLE_INPUT, use: true })
        expect(on.events.filter((e) => e.kind === 'jobPulled').map((e) => (e.kind === 'jobPulled' ? e.packs : -1)), label).toEqual([packs])
        expect(on.events.some((e) => e.kind === 'relayOn'), label).toBe(false)
        const after = tick(on.breach, IDLE_INPUT)
        expect(after.breach.noises.some((n) => n.kind === 'relay'), `${label} after`).toBe(packs > 0)
        if (lead) expect(after.breach.actors.filter((x) => x.mode === 'search'), label).toEqual([])
      }
    }
  }, 600_000)
})
