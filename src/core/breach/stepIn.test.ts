/**
 * R123 (2026-12-18, the owner): "a life is spent in front of you, one at a time". Two strangers lost
 * their detail without seeing one go: three members in one second while holding a relay. When a hit
 * would kill you the member steps in, the moment holds COMPANION.sceneSeconds, and for
 * COMPANION.busySeconds after it nothing else lands on you and the animal that struck is busy with
 * him, on his far side from you; no second life is spent inside that time, and a relay's hold lets go.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput, type Hit } from '../../contract/breach.ts'
import type { BreachAct, GameEvent, GameState } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { COMPANION } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { seedOf } from '../ids.ts'
import { distance } from '../geom/vec2.ts'
import { advanceBreach } from '../acts/breach.ts'
import { corridorBreachState, corridorLevel } from '../../testing/levels.ts'
import { memberId } from '../ids.ts'
import { resolveHits } from './hits.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { playOpening } from '../../testing/opening.ts'
import { startBreach } from './start.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const corridor = corridorLevel()
// The corridor's relay pack made raptors, feeding on the walk two cells short of the strongpoint.
const level: BreachLevel = { ...corridor, packs: corridor.packs.map((p) => ({ ...p, species: 'velociraptor' as const })) }
const start = (): BreachAct => playOpening({ version: 1, seed: seedOf(941131843), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }).act
const east = (a: BreachAct): FirstPersonInput => ({ ...IDLE_INPUT, moveZ: 1, yawDelta: -Math.PI / 2 - a.breach.player.yaw })
const window = Math.round((COMPANION.sceneSeconds + COMPANION.busySeconds) * TICK_HZ)

/** Each tick's state and events, `input` given each tick, until `seconds` pass or you die. */
function play(act: BreachAct, input: (a: BreachAct) => FirstPersonInput, seconds: number): { states: BreachAct[]; events: GameEvent[][] } {
  const states: BreachAct[] = []
  const events: GameEvent[][] = []
  let state: GameState = act
  for (let i = 0; i < seconds * TICK_HZ && state.act === 'breach'; i++) {
    const next = advanceBreach(state, input(state))
    if (!next.ok) throw new Error('refused')
    if (next.state.act !== 'breach') break
    states.push(next.state)
    events.push([...next.events])
    state = next.state
    if (next.events.some((e) => e.kind === 'reloaded')) break
  }
  return { states, events }
}

describe('R123: a life is spent in front of you, one at a time', () => {
  it('walking into a raptor pack with the detail: one member at a time, none inside the scene and the busy seconds', () => {
    const { states } = play(start(), east, 120)
    const hits = (states.at(-1)?.breach.hits ?? []).filter((h): h is Hit & { takenBy: number } => h.takenBy !== 'player')
    expect(hits.length).toBeGreaterThan(1)
    for (let i = 1; i < hits.length; i++) expect((hits[i]?.tick ?? 0) - (hits[i - 1]?.tick ?? 0)).toBeGreaterThanOrEqual(window)
  }, 60_000)

  it('the animal that struck is alive and busy with him, on his far side from you, until the busy seconds end', () => {
    const { states } = play(start(), east, 120)
    const i = states.findIndex((s) => s.breach.hits.some((h) => h.takenBy !== 'player' && h.died))
    const s = states[i]?.breach
    const hit = s?.hits.find((h) => h.takenBy !== 'player' && h.died)
    const by = hit?.by
    if (s === undefined || hit === undefined || hit.fell === undefined || by === undefined || by === 'headline') throw new Error('no member died in the walk')
    const striker = s.actors[by]
    expect(striker?.mode).toBe('feeding')
    expect(striker?.busy?.dies).toBe(false)
    expect(distance(striker?.at ?? { x: 0, z: 0 }, hit.fell.at)).toBeLessThanOrEqual(1.5)
    expect(distance(striker?.at ?? { x: 0, z: 0 }, s.player.at)).toBeGreaterThan(distance(hit.fell.at, s.player.at))
    // It stays on him through the scene and the busy seconds, then comes on.
    const later = states[i + window - 2]?.breach.actors[by]
    if (later !== undefined) expect(later.busy).toBeDefined()
    const after = states[i + window + 1]?.breach.actors[by]
    if (after !== undefined) expect(after.busy).toBeUndefined()
  }, 60_000)

  it('a member who lives through the hit killed it: it drops as the scene ends, not on the tick of the hit', () => {
    const { states, events } = play(start(), east, 120)
    const i = states.findIndex((s) => s.breach.hits.some((h) => h.takenBy !== 'player' && !h.died))
    const hit = states[i]?.breach.hits.find((h) => h.takenBy !== 'player' && !h.died)
    const by = hit?.by
    if (by === undefined || by === 'headline') throw new Error('no member lived through a hit in the walk')
    expect(states[i]?.breach.actors[by]?.mode).toBe('feeding')
    const down = events.findIndex((es) => es.some((e) => e.kind === 'actorDown' && e.actor === by))
    expect(down - i).toBe(Math.round(COMPANION.sceneSeconds * TICK_HZ))
  }, 60_000)

  it('a relay hold lets go when a member steps in, and keeps what was held', () => {
    // Hold at the corridor's relay with the pack made hostile beside it.
    const act = start()
    const relay = level.relays[0]
    if (relay === undefined) throw new Error('fixture changed')
    const atBox = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: { x: relay.box.x - 1, z: relay.box.z } }, doorSince: null } }
    const { states } = play(atBox, (a) => ({ ...IDLE_INPUT, use: true, yawDelta: -Math.PI / 2 - a.breach.player.yaw }), 60)
    const i = states.findIndex((s) => s.breach.hits.some((h) => h.takenBy !== 'player'))
    if (i < 1) throw new Error('nothing struck at the relay')
    const before = states[i - 1]?.breach
    const after = states[i + 1]?.breach
    expect(before?.holding).not.toBeNull()
    expect(after?.holding).toBeNull()
    expect(after?.relayProgress[relay.id]).toBeGreaterThanOrEqual(before?.relayProgress[relay.id] ?? 0)
  }, 60_000)

  it('a large one that struck from nearer than he steps in: he falls between you and it, short of it', () => {
    const b = { ...corridorBreachState(level), withYou: [memberId(1)] }
    const at = { x: b.player.at.x + 2, z: b.player.at.z }
    const { state } = resolveHits(b, level, [{ by: 'headline', at, cause: { kind: 'headline' }, large: true }])
    const fell = state.hits.at(-1)?.fell
    if (fell === undefined) throw new Error('the member lived (the fixture rolls changed)')
    expect(distance(fell.at, b.player.at)).toBeCloseTo(2 - COMPANION.busyMetres, 5)
    expect(distance(fell.at, at)).toBeLessThan(distance(b.player.at, at))
  })
})
