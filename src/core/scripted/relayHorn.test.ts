/**
 * R87 (2026-12-17): "do the loud thing, then do not be there." In the test parks of every persona, at
 * every relay whose horn calls a hunter pack and which can be held out of every hunter's sight: a
 * player who holds it, leaves on the horn and breaks line of sight survives (the first-timer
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
import { holdSecondsOf, hornsWhenOn, relayInReach } from '../breach/power.ts'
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
      const m = level.cellWorldMetres
      const start = startBreach(park, risk, level)
      const pair = new Set(level.packs.filter((p) => p.at !== undefined).map((p) => p.id))
      const hunters = start.actors.filter((a) => a.pack !== null && huntsBySight(a.kind) && !pair.has(a.pack))
      for (const relay of level.relays) {
        const box = relay.box
        if (hornsWhenOn(relay) === lead) continue
        if (!hunters.some((a) => distance(a.at, box) <= TRUCE.noise.relay.cells * m)) continue
        // Round twelve: a horn the door's pair hears is 05's (rule 6, step 3 of this round), not R87's.
        if (start.actors.some((a) => a.pack !== null && pair.has(a.pack) && distance(a.at, box) <= TRUCE.noise.relay.cells * m)) continue
        const colliders = levelColliders(level)
        const at = spotsBy(level, box).find((p) => hunters.every((a) => distance(a.at, p) > HUNTER_SIGHT.darkMetres || !lineOfSight(colliders, a.at, p)))
        if (at === undefined) continue
        const yaw = Math.atan2(-(box.x - at.x), -(box.z - at.z))
        // R115: the horn sounds as the hold begins (R87 had it as the relay came on, one tick from done).
        const relayProgress = level.relays.map(() => 0)
        // Unarmed, so the first-timer bot leaves rather than stands (05 rule 1 arms every player at the door;
        // this holds what leaving does, which step 3's jobs keep).
        const breach: BreachState = { ...start, phase: 'crossing', opening: null, relayProgress, withYou: [], party: [], player: { ...start.player, at, yaw } }
        const act: BreachAct = { version: 1, seed: seedOf(seed), act: 'breach', park, risk, level, breach }
        if (relayInReach(level, breach)?.id !== relay.id) continue
        out.push({ name: `${name} ${seed} relay ${relay.id}`, act, relay })
      }
    }
  }
  return out
}

/** One tick of use at the relay, its hold beginning (R115: its horn), then `then` for SECONDS; the player's hits and whether the relay called anyone. */
function play(c: Case, then: (act: BreachAct, mind: BotMind) => { input: FirstPersonInput; mind: BotMind }): { taken: number; called: boolean; events: GameEvent[] } {
  let state: GameState = c.act
  let mind = FRESH_MIND
  const events: GameEvent[] = []
  const searched = new Set<number>()
  for (let i = 0; i < SECONDS * TICK_HZ && state.act === 'breach'; i++) {
    const step = i === 0 ? { input: { ...IDLE_INPUT, use: true }, mind } : then(state, mind)
    mind = step.mind
    const next = advanceBreach(state, step.input)
    if (!next.ok) throw new Error('refused')
    events.push(...next.events)
    state = next.state
    // Round twelve (05 rule 1): the door's pair is 05's, not R87's: a horn by the door calls it, and a player
    // who leaves toward the door meets it. Until step 3 makes every job one kind, this holds R87 for the rest.
    const pair = new Set(c.act.level.packs.filter((p) => p.at !== undefined).map((p) => p.id))
    if (state.act === 'breach') for (const a of state.breach.actors) if (a.mode === 'search' && !(a.pack !== null && pair.has(a.pack))) searched.add(a.id)
  }
  const taken = events.filter((e) => e.kind === 'hit' && e.hit.takenBy === 'player' && typeof e.by === 'number' && searched.has(e.by)).length
  const called = searched.size > 0
  return { taken, called, events }
}

describe('R87: the first relay teaches the night\'s rule', () => {
  const all = cases()

  test('there are relays to try', () => {
    expect(all.length).toBeGreaterThan(0)
  })

  test('a player who leaves on the horn survives at nine relays in ten (the first-timer bot leaving)', () => {
    // Round twelve: with R129 (5)'s clear first way gone (05 rule 1 arms you at the door), a raptor pack the
    // band put beside an errand may stand where the leaver goes (linear 1, relay 2): leaving survives at all
    // but one relay in ten. Step 3 of this round makes every job one kind and rewrites this.
    const runs = all.map((c) => ({ c, run: play(c, (act, mind) => nextBreachStep(act, 0.5, 'escape', 'firstTimer', mind)) }))
    for (const { c, run } of runs) expect(run.called, c.name).toBe(true)
    const taken = runs.filter(({ run }) => run.taken > 0).map(({ c }) => c.name)
    expect(taken.length, taken.join(', ')).toBeLessThanOrEqual(Math.floor(runs.length / 10))
  }, 600_000)

  test('one who stays on the platform is found and taken', () => {
    for (const c of all) {
      const run = play(c, (_, mind) => ({ input: IDLE_INPUT, mind }))
      expect(run.taken, c.name).toBeGreaterThan(0)
    }
  }, 600_000)
})

/**
 * R101 (2026-12-18, the fifth stranger's careful park: "the lead relay's horn woke a pack that killed
 * me 15 s later, before any rifle"): the first switch is safe. The lead relay coming on makes no noise,
 * so nothing that hears can be called by it; the relays after it keep their horn.
 */
describe('R101: the lead relay comes on quietly', () => {
  const parks = [...testParks(), ...strangersParks()]
  // R115 (2026-12-18): the horn sounds as a hold begins; the lead relay's whole hold and its coming on stay quiet.
  test('the tick its hold begins and the tick it comes on: no horn, no relay noise, nobody searching; another relay horns as its hold begins', () => {
    for (const { name, park, risk, seed } of parks) {
      const level = generateBreachLevel(park, risk, seedOf(seed))
      const start = startBreach(park, risk, level)
      for (const relay of level.relays.filter((r) => r.kind === 'lead' || r.id === level.doorRelays?.[0])) {
        const at = spotsBy(level, relay.box).find((p) => relayInReach(level, { player: { ...start.player, at: p }, relaysOn: start.relaysOn })?.id === relay.id)
        if (at === undefined) throw new Error(`${name} ${seed}: no spot at relay ${relay.id}`)
        const lead = relay.kind === 'lead'
        const tick = (progress: number) => {
          const relayProgress = level.relays.map((r) => (r.id === relay.id ? progress : 0))
          const breach: BreachState = { ...start, phase: 'crossing', opening: null, relayProgress, withYou: [], party: [], player: { ...start.player, at } }
          const next = advanceBreach({ version: 1, seed: seedOf(seed), act: 'breach', park, risk, level, breach }, { ...IDLE_INPUT, use: true })
          if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
          return { events: next.events, breach: next.state.breach }
        }
        const begins = tick(0)
        expect(begins.breach.noises.some((n) => n.kind === 'relay'), `${name} ${seed} relay ${relay.id} begins`).toBe(!lead)
        if (lead) expect(begins.breach.actors.filter((x) => x.mode === 'search'), `${name} ${seed}`).toEqual([])
        const on = tick(holdSecondsOf(relay) - 1 / TICK_HZ)
        expect(on.events.filter((e) => e.kind === 'relayOn'), `${name} ${seed} relay ${relay.id}`).toEqual([{ kind: 'relayOn', relay: relay.id, horn: !lead }])
        expect(on.breach.noises.some((n) => n.kind === 'relay'), `${name} ${seed} relay ${relay.id} comes on`).toBe(false)
        if (lead) expect(on.breach.actors.filter((x) => x.mode === 'search'), `${name} ${seed}`).toEqual([])
      }
    }
  }, 600_000)
})
