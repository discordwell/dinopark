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
import { ANIMAL_UNSEEN, FODDER, HUNTER_SIGHT, STRIKE_WARNING } from '../data/animals.ts'
import { TICK_HZ } from '../data/scale.ts'
import { COMPANION } from '../data/breach.ts'
import { cellCentreWorld, memberId, packId, seedOf, tickOf } from '../ids.ts'
import { distance } from '../geom/vec2.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { feedingSpot, spawnActors } from './animals/spawn.ts'
import { IGNORING, shadowSpot, stepAnimals } from './animals/step.ts'
import { HOSTILE } from '../../testing/attention.ts'
import { playOpening } from '../../testing/opening.ts'
import { startBreach } from './start.ts'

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
    // R139, R154: crouched round you, the ones out of your frame tell and come round into it; what leaps has stood there a
    // second. 05 rule 3 (Addendum 15): you are hurt already, so the landing is a man's.
    const r = play({ ...act, breach: { ...b, actors, attention, hurt: { at: b.tick, by: 'headline' } } }, 4 + STRIKE_WARNING.tellSeconds)
    expect(r.events.filter((e) => e.kind === 'leap').length).toBeGreaterThanOrEqual(1)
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

// 05 rule 3 (round twelve, 05 step 4): "A man for a raptor." The detail is the roster's six less the cut's
// cull (and those injured off the island); a man the cut cut off waits, undrawn, at his station until you
// come in. Every hit a man takes kills him and the raptor that struck; the next window is a second longer.
// With nobody with you the hit lands on you, and the night begins again at the door, whole. Nothing saves.
describe('05 rule 3: a man for a raptor', () => {
  const opened = (): BreachAct => playOpening({ version: 1, seed: seedOf(1), act: 'breach', park, risk, level: base, breach: startBreach(park, risk, base) }).act
  const east = (a: BreachAct): FirstPersonInput => ({ ...IDLE_INPUT, moveZ: 1, yawDelta: -Math.PI / 2 - a.breach.player.yaw })

  test('at the door the man the cut cut off waits at his station; walking in, he joins you, and nothing saves', () => {
    const a = opened()
    expect(base.detail.scattered.map((x) => x.member)).toEqual([memberId(2)])
    expect(a.breach.withYou).not.toContain(memberId(2))
    expect(a.breach.waiting).toEqual([{ station: cell(10, 10), members: [memberId(2)] }])
    let state = a
    const events = []
    for (let i = 0; i < 60 * TICK_HZ && state.breach.player.inside === null; i++) {
      const r = advanceBreach(state, east(state))
      if (!r.ok || r.state.act !== 'breach') throw new Error('the breach stopped')
      events.push(...r.events)
      state = r.state
    }
    expect(state.breach.player.inside).toBe(cell(10, 10))
    expect(events).toContainEqual({ kind: 'memberJoined', member: memberId(2), station: cell(10, 10) })
    expect(state.breach.withYou).toContain(memberId(2))
    expect(events.some((e) => e.kind === 'saved')).toBe(false)
    expect(state.breach.save.at).toBe('door')
  })

  test('the first raptor to crouch after a man died gives a span to shoot in FODDER.pounce.afterManSeconds longer, and the next does not', () => {
    const raptors: BreachLevel = { ...level, packs: level.packs.map((p) => ({ ...p, species: 'velociraptor' as const })) }
    const you = { ...corridorBreachState(raptors).player, at: corridorPoint(9, 10), yaw: -Math.PI / 2 }
    // One raptor 7 m in front of you, hunting you, one of its pack having leapt (it comes straight on).
    const actors = spawnActors(raptors).map((x, k) => ({ ...x, at: { x: you.at.x + 7 + k * 20, z: you.at.z }, mode: 'stalk' as const, timer: 0, ...(k === 2 ? { mode: 'dead' as const, struck: true as const } : {}) }))
    const input = { tick: tickOf(1), player: you, shotFrom: null, shotHit: null, noises: [], actors, attention: actors.map(() => HOSTILE), headline: corridorBreachState(raptors).headline, walkedCells: 0, doorGrace: false, lit: false }
    const crouch = (longer: boolean): number => stepAnimals(raptors, { ...input, ...(longer ? { longerWindow: true } : {}) }).actors.find((x) => x.mode === 'crouch')?.timer ?? NaN
    expect(crouch(true) - crouch(false)).toBeCloseTo(FODDER.pounce.afterManSeconds, 6)
    // In the whole core the longer window is spent on that crouch.
    const act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park, risk, level: raptors, breach: { ...corridorBreachState(raptors), player: you, actors, attention: actors.map(() => HOSTILE), longerWindow: true } }
    const r = advanceBreach(act, IDLE_INPUT)
    if (!r.ok || r.state.act !== 'breach') throw new Error('the breach stopped')
    expect(r.state.breach.actors.some((x) => x.mode === 'crouch')).toBe(true)
    expect(r.state.breach.longerWindow).toBeUndefined()
  })

  test('with nobody with you a hit lands on you, and the night begins again at the door, whole', () => {
    const a = opened()
    const p = a.breach.player.at
    // Far down the walk, the rifle spent, a rack drawn, a relay on, every man gone, you hurt (05 rule 3, Addendum 15);
    // a raptor mid-leap at you.
    // R139: it was in your frame a second before it leapt; R182 (1), it growled out of your view two seconds before.
    const raptor = { ...spawnActors(base)[0]!, kind: 'velociraptor' as const, at: { x: p.x + 60 + 1, z: p.z }, mode: 'leap' as const, timer: 0.5, facing: Math.PI / 2, framed: { seconds: 1, at: tickOf(a.breach.tick + 3000) }, toldAt: tickOf(a.breach.tick + 3000 - ANIMAL_UNSEEN.growlUnseenSeconds * TICK_HZ) }
    const away = { ...a.breach.player, at: { x: p.x + 60, z: p.z } }
    const actors = a.breach.actors.map((x, i) => (i === 0 ? raptor : x))
    const breach: BreachState = { ...a.breach, tick: tickOf(a.breach.tick + 3000), player: away, rounds: 0, withYou: [], dead: [memberId(0)], waiting: [], relaysOn: [true], racksTaken: [cell(10, 10)], actors, attention: actors.map((_, i) => (i === 0 ? HOSTILE : IGNORING)), doorSince: null, hurt: { at: tickOf(a.breach.tick + 2000), by: 'headline' } }
    const r = advanceBreach({ ...a, breach }, IDLE_INPUT)
    if (!r.ok || r.state.act !== 'breach') throw new Error('the breach stopped')
    // 05 rule 1: at the door again with the door's rifle and its load.
    expect(r.events).toContainEqual({ kind: 'reloaded', at: 'door', armed: true, nightLost: true })
    const back = r.state.breach
    expect(back.lostNights).toEqual([breach.tick + 1])
    expect(back.player.at).toEqual(a.breach.player.at)
    expect(back.rounds).toBe(base.start.rounds)
    expect(back.armed).toBe(true)
    expect(back.hurt).toBeUndefined()
    expect(back.dead).toEqual([])
    expect(back.waiting).toEqual(a.breach.waiting)
    expect(back.withYou).toEqual(a.breach.withYou)
    // R131 (2026-12-18): what was pulled stays pulled.
    expect(back.relaysOn).toEqual([true])
    expect(back.racksTaken).toEqual([])
    expect(back.tick).toBe(breach.tick + 1)
  })
})

describe('the truce as a person sees it (asked by look and the coordinator, 2026-12-17)', () => {
  test('a pack warned by sight fans its shadow spots, kept near its food (R59), so a person counts them', () => {
    const b = closeAct().breach
    const att = { state: 'warning' as const, seconds: 0, by: 'sight' as const, noticed: 0 }
    const home = cellCentreWorld(level.packs[0]!.cell, level.cellWorldMetres)
    const spots = b.actors.filter((a) => a.kind === 'compy').map((a) => shadowSpot(level, a, att, b.player.at))
    // Actors' ask (19:52Z): held at its ground, its animals stand COMPANION.fanSpreadMetres apart across your line.
    const spread = (COMPANION.fanSpreadMetres * (spots.length - 1)) / 2
    for (const s of spots) expect(distance(s, home)).toBeLessThanOrEqual(Math.hypot(HUNTER_SIGHT.tetherMetres, spread) + 1e-6)
    for (let i = 1; i < spots.length; i++) expect(distance(spots[i]!, spots[i - 1]!)).toBeGreaterThanOrEqual(COMPANION.fanSpreadMetres - 1e-6)
  })

  test('two packs at one feeding cell stand apart, animal by animal', () => {
    const two: BreachLevel = { ...level, packs: [level.packs[0]!, { ...level.packs[0]!, id: packId(1) }] }
    const spots = two.packs.flatMap((p) => Array.from({ length: p.count }, (_, i) => feedingSpot(two, p, i)))
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) expect(distance(spots[i]!, spots[j]!)).toBeGreaterThan(0.5)
  })
})
