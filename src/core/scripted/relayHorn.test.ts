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
import { HUNTER_SIGHT, TRUCE } from '../data/animals.ts'
import { HOLDS } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { cellCentreWorld, seedOf } from '../ids.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { lineOfSight } from '../geom/ray.ts'
import { levelColliders, levelNav } from '../../level/geometry.ts'
import { generateBreachLevel } from '../../level/generate.ts'
import { huntsBySight } from '../breach/sight.ts'
import { relayInReach } from '../breach/power.ts'
import { startBreach } from '../breach/start.ts'
import { advanceBreach } from '../acts/breach.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from './breachBot.ts'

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

interface Case {
  readonly name: string
  readonly act: BreachAct
  readonly relay: LevelRelay
}

/** Every relay, in every persona's test park on seeds 1 and 2, that calls a hunter pack and can be held unseen. */
function cases(): Case[] {
  const out: Case[] = []
  for (const [name, plan] of Object.entries(PLANS)) {
    const park = buildPark(plan)
    const risk = riskOf(plan)
    for (const seed of [1, 2]) {
      const level = generateBreachLevel(park, risk, seedOf(seed))
      const m = level.cellWorldMetres
      const start = startBreach(park, risk, level)
      const hunters = start.actors.filter((a) => a.pack !== null && huntsBySight(a.kind))
      for (const relay of level.relays) {
        const box = cellCentreWorld(relay.cell, m)
        if (!hunters.some((a) => distance(a.at, box) <= TRUCE.noise.relay.cells * m)) continue
        const colliders = levelColliders(level)
        const at = spotsBy(level, box).find((p) => hunters.every((a) => distance(a.at, p) > HUNTER_SIGHT.darkMetres || !lineOfSight(colliders, a.at, p)))
        if (at === undefined) continue
        const yaw = Math.atan2(-(box.x - at.x), -(box.z - at.z))
        const relayProgress = level.relays.map((r) => (r.id === relay.id ? HOLDS.relaySeconds - 1 / TICK_HZ : 0))
        const breach: BreachState = { ...start, phase: 'crossing', opening: null, relayProgress, withYou: [], party: [], player: { ...start.player, at, yaw } }
        const act: BreachAct = { version: 1, seed: seedOf(seed), act: 'breach', park, risk, level, breach }
        if (relayInReach(level, breach)?.id !== relay.id) continue
        out.push({ name: `${name} ${seed} relay ${relay.id}`, act, relay })
      }
    }
  }
  return out
}

/** The relay turned on with one tick of use, then `then` for SECONDS; the player's hits and whether the relay called anyone. */
function play(c: Case, then: (act: BreachAct, mind: BotMind) => { input: FirstPersonInput; mind: BotMind }): { taken: number; called: boolean; events: GameEvent[] } {
  let state: GameState = c.act
  let mind = FRESH_MIND
  const events: GameEvent[] = []
  let called = false
  for (let i = 0; i < SECONDS * TICK_HZ && state.act === 'breach'; i++) {
    const step = i === 0 ? { input: { ...IDLE_INPUT, use: true }, mind } : then(state, mind)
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

  test('an unarmed player who leaves on the horn survives at every such relay (the first-timer bot leaving)', () => {
    for (const c of all) {
      const run = play(c, (act, mind) => nextBreachStep(act, 0.5, 'escape', 'firstTimer', mind))
      expect(run.called, c.name).toBe(true)
      expect(run.taken, c.name).toBe(0)
    }
  }, 600_000)

  test('one who stays on the platform is found and taken', () => {
    for (const c of all) {
      const run = play(c, (_, mind) => ({ input: IDLE_INPUT, mind }))
      expect(run.taken, c.name).toBeGreaterThan(0)
    }
  }, 600_000)
})
