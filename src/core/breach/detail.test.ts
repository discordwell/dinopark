/**
 * R108 (amends rule 97, R44, R55, R62): you do not see the detail. The members you have found are
 * lives that take a lethal hit for you (r84); nobody walks your trail, and no companion clock runs, so
 * nothing warns or turns on you for standing with them. Use at a station's door no longer leaves them
 * there; R116: nor does it call anyone out, since the detail is with you from the door.
 */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { HUNTER_SIGHT } from '../data/animals.ts'
import { TICK_HZ } from '../data/scale.ts'
import { cellCentreWorld, memberId, packId, seedOf } from '../ids.ts'
import { distance } from '../geom/vec2.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { feedingSpot, spawnActors } from './animals/spawn.ts'
import { IGNORING, shadowSpot } from './animals/step.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
/** The corridor with its compy pack a cell south of (9, 10), on open ground in sight. */
const base = corridorLevel()
const level: BreachLevel = { ...base, packs: base.packs.map((p) => ({ ...p, cell: cell(9, 11) })) }

/** You 10 m south of (9, 10)'s centre, 14 m from the pack's, Okafor with you, the pack feeding and ignoring you. */
const near = { x: corridorPoint(9, 10).x, z: corridorPoint(9, 10).z + 10 }
function closeAct(over: Partial<BreachState> = {}): BreachAct {
  const b = corridorBreachState(level)
  const actors = spawnActors(level)
  const breach: BreachState = { ...b, player: { ...b.player, at: near }, withYou: [memberId(0)], actors, attention: actors.map(() => IGNORING), ...over }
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

// Away from the station east of you, so nobody joins on the way.
const west: FirstPersonInput = { ...IDLE_INPUT, moveZ: -1 }

describe('R108: you do not see the detail', () => {
  test('nobody walks your trail, and standing or walking with your detail in sight of a pack warns nothing', () => {
    const stood = play(closeAct(), 15)
    const walked = play(stood.act, 5, () => west)
    for (const r of [stood, walked]) {
      expect(r.act.breach.party).toEqual([])
      expect(r.act.breach.trail).toEqual([])
      expect(r.act.breach.companion).toMatchObject({ seconds: 0, stage: 'quiet', breaks: 0 })
      expect(r.act.breach.withYou).toEqual([memberId(0)])
      expect(r.act.breach.attention.every((x) => x.by !== 'companion')).toBe(true)
      expect(r.events.some((e) => e.kind === 'steppedIn' || e.kind === 'hit')).toBe(false)
    }
    // Twelve seconds once broke the clock and turned every animal within six cells.
    expect(stood.act.breach.attention.every((x) => x.state === 'ignoring')).toBe(true)
  })

  test('a member with you still takes a lethal hit, one a pounce (r84, R77)', () => {
    const act = closeAct({ withYou: [memberId(0), memberId(3)] })
    const b = act.breach
    const p = b.player.at
    let k = 0
    const actors = b.actors.map((x) => (x.kind === 'compy' ? { ...x, at: { x: p.x + 4 * Math.cos(2.1 * k), z: p.z + 4 * Math.sin(2.1 * k++) }, mode: 'crouch' as const, timer: 0.1 } : x))
    const attention = b.attention.map((x, id) => (b.actors[id]?.kind === 'compy' ? { ...x, state: 'hostile' as const, seconds: 30, by: 'shot' as const } : x))
    const r = play({ ...act, breach: { ...b, actors, attention } }, 1)
    expect(r.events.filter((e) => e.kind === 'leap').length).toBeGreaterThanOrEqual(3)
    expect(r.act.breach.hits).toHaveLength(1)
    expect(r.act.breach.hits[0]?.takenBy).toBe(memberId(0))
    expect(r.events.some((e) => e.kind === 'reloaded')).toBe(false)
  })

  test('use at a station door with your detail leaves nobody there', () => {
    const door = { x: corridorPoint(10, 10).x - 14, z: corridorPoint(10, 10).z }
    const at = closeAct({ actors: [], attention: [], player: { ...closeAct().breach.player, at: door } })
    const r = play(at, 0.5, () => ({ ...IDLE_INPUT, use: true }))
    expect(r.events.some((e) => e.kind === 'memberWaits')).toBe(false)
    expect(r.act.breach.withYou).toEqual([memberId(0)])
  })

  // R116 (2026-12-18): the detail is with you from the door, so nobody is called out at one (it was R62's
  // 'Come with me'); the breach's opening hands them all over (breach.flow.test.ts, r83).
  test('R116: with nobody with you, use at a station door calls nobody out', () => {
    const door = { x: corridorPoint(10, 10).x - 14, z: corridorPoint(10, 10).z }
    const at = closeAct({ actors: [], attention: [], withYou: [], player: { ...closeAct().breach.player, at: door } })
    const r = play(at, 0.5, () => ({ ...IDLE_INPUT, use: true }))
    expect(r.events.some((e) => e.kind === 'memberJoined')).toBe(false)
    expect(r.act.breach.withYou).toEqual([])
  })
})

describe('the truce as a person sees it (asked by look and the coordinator, 2026-12-17)', () => {
  test('a pack warned by sight fans its shadow spots, kept near its food (R59), so a person counts them', () => {
    const b = closeAct().breach
    const att = { state: 'warning' as const, seconds: 0, by: 'sight' as const, noticed: 0 }
    const home = cellCentreWorld(level.packs[0]!.cell, level.cellWorldMetres)
    const spots = b.actors.filter((a) => a.kind === 'compy').map((a) => shadowSpot(level, a, att, b.player.at))
    for (const s of spots) expect(distance(s, home)).toBeLessThanOrEqual(HUNTER_SIGHT.tetherMetres + 1e-6)
    for (let i = 1; i < spots.length; i++) expect(distance(spots[i]!, spots[i - 1]!)).toBeGreaterThan(0.5)
  })

  test('two packs at one feeding cell stand apart, animal by animal', () => {
    const two: BreachLevel = { ...level, packs: [level.packs[0]!, { ...level.packs[0]!, id: packId(1) }] }
    const spots = two.packs.flatMap((p) => Array.from({ length: p.count }, (_, i) => feedingSpot(two, p, i)))
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) expect(distance(spots[i]!, spots[j]!)).toBeGreaterThan(0.5)
  })
})
