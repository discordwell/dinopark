/**
 * R44, R55, R62: the companion rule. Members walk close behind you and closer when you stand still;
 * standing still with one in sight of a hunter or a small one runs a clock: past the first mark the
 * animals that see you shadow you and hiss, at the second every animal near is hostile. The first
 * time a member takes the hit; from the second time on nobody does. Keeping moving stops it, and so
 * does leaving the detail waiting at a station's door.
 */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { COMPANION } from '../data/breach.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { memberId, packId, seedOf } from '../ids.ts'
import { distance } from '../geom/vec2.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { feedingSpot, spawnActors } from './animals/spawn.ts'
import { IGNORING, shadowSpot } from './animals/step.ts'
import { tickClock } from './party.ts'
import { HUNTER_SIGHT } from '../data/animals.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
/** The corridor with its compy pack a cell south of (9, 10), on open ground in sight. */
const base = corridorLevel()
const level: BreachLevel = { ...base, packs: base.packs.map((p) => ({ ...p, cell: cell(9, 11) })) }

/** You 10 m south of (9, 10)'s centre facing east, 14 m from the pack's, Okafor standing on you, the pack feeding and ignoring you. */
const near = { x: corridorPoint(9, 10).x, z: corridorPoint(9, 10).z + 10 }
function closeAct(over: Partial<BreachState> = {}): BreachAct {
  const b = corridorBreachState(level)
  const at = near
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

  test('moving away from the member out of the warned pack\'s sight runs the clock back, and the pack goes back to its food', () => {
    const warned = play(closeAct(), COMPANION.warnSeconds + 1).act
    expect(warned.breach.companion.stage).toBe('warning')
    // Crouch west in the dark, away from Okafor: he follows, but stays followMetres back, and the pack,
    // shadowing at 10 m, no longer sees you (step 4): the clock runs back.
    const west: FirstPersonInput = { ...IDLE_INPUT, moveZ: -1, crouch: true }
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

describe('round five, step 4: once it warns, only getting out of their sight runs the clock back', () => {
  const warned = () => play(closeAct(), COMPANION.warnSeconds + 0.5).act

  test('walking off the members is not enough while the warned shadow you: the clock holds', () => {
    const w = warned()
    expect(w.breach.companion.stage).toBe('warning')
    const walked = play(w, 3, () => east).act
    expect(walked.breach.companion.seconds).toBeGreaterThanOrEqual(w.breach.companion.seconds - 1e-9)
    expect(walked.breach.companion.stage).toBe('warning')
  })

  test('so the next time you stand with your detail it breaks', () => {
    const walked = play(warned(), 3, () => east).act
    const stood = play(walked, COMPANION.breakSeconds - COMPANION.warnSeconds)
    expect(stood.act.breach.companion.breaks).toBe(1)
  })

  test('out of the warned animals\' sight it runs back as before', () => {
    const w = warned()
    const gone = { ...w, breach: { ...w.breach, actors: w.breach.actors.map((a) => ({ ...a, at: { x: a.at.x + 200, z: a.at.z } })) } }
    const walked = play(gone, 1, () => east).act
    expect(walked.breach.companion.seconds).toBeLessThan(w.breach.companion.seconds - 0.5)
  })

  test('crouched in the dark you are out of their sight at the distance they shadow you', () => {
    expect(HUNTER_SIGHT.darkMetres * HUNTER_SIGHT.crouchShare).toBeLessThan(COMPANION.shadowMetres)
  })
})

describe('R77: the first break is lived through', () => {
  const twoWithYou = () => {
    const act = closeAct()
    const b = act.breach
    return { ...act, breach: { ...b, withYou: [memberId(0), memberId(3)], party: [...b.party, { member: memberId(3), at: b.player.at, facing: 0, next: 3 }] } }
  }
  const tickOf = (events: readonly { kind: string }[], kind: string) => events.findIndex((e) => e.kind === kind)

  test('the pack leaps as one, a member steps in and takes the one leap; nobody else is hit for the fall-on', () => {
    const broke = play(twoWithYou(), COMPANION.breakSeconds + 0.1).act
    expect(broke.breach.companion.breaks).toBe(1)
    // Standing still: the pack's leap lands about 1.4 s after the break, then the fall-on.
    const after = play(broke, 1.5 + COMPANION.fallOnSeconds)
    const hits = after.act.breach.hits
    expect(hits).toHaveLength(1)
    expect(hits[0]).toMatchObject({ takenBy: memberId(0), died: true })
    const stepped = after.events.find((e) => e.kind === 'steppedIn')
    expect(stepped).toMatchObject({ kind: 'steppedIn', member: memberId(0) })
    expect(tickOf(after.events, 'steppedIn')).toBeLessThan(tickOf(after.events, 'hit'))
    expect(after.events.some((e) => e.kind === 'reloaded')).toBe(false)
    expect(after.act.breach.withYou).toEqual([memberId(3)])
    // The compies still alive are on the body, not on you.
    const fall = after.act.breach.companion.fallOn
    expect(fall?.at).toBeDefined()
    // Asked by look: the fall-on names who lies there, and the animals eating raise no alarm (R81:
    // the packs' chitter belongs to a pack that has turned).
    expect(fall?.member).toBe(memberId(0))
    for (const { x } of compies(after.act)) if (x.mode !== 'dead' && fall) expect(distance(x.at, fall.at)).toBeLessThan(3)
  })

  test('the animals on the body raise no alarm while they eat (asked by look; R81: the chitter is a turning pack\'s)', () => {
    let a = play(twoWithYou(), COMPANION.breakSeconds + 0.1).act
    for (let i = 0; i < 10 * TICK_HZ && !(a.breach.companion.fallOn ?? null); i++) a = play(a, 1 / TICK_HZ).act
    expect(a.breach.companion.fallOn?.actors.length).toBeGreaterThan(0)
    const eating = play(a, COMPANION.fallOnSeconds - 0.2)
    expect(eating.events.filter((e) => e.kind === 'packAlerted')).toEqual([])
  })

  test('when the moment is over they come for you, and nobody steps in again', () => {
    const broke = play(twoWithYou(), COMPANION.breakSeconds + 0.1).act
    const later = play(broke, 1.5 + COMPANION.fallOnSeconds + 10)
    expect(later.act.breach.hits.length).toBeGreaterThan(1)
    expect(later.events.filter((e) => e.kind === 'steppedIn')).toHaveLength(1)
  })

  test('running at the moment keeps you alive: they stay on the body while you go', () => {
    const broke = play(twoWithYou(), COMPANION.breakSeconds + 0.1).act
    let a = broke
    let stepped = false
    for (let i = 0; i < 10 * TICK_HZ && !stepped; i++) {
      const r = play(a, 1 / TICK_HZ)
      a = r.act
      stepped = r.events.some((e) => e.kind === 'steppedIn')
    }
    expect(stepped).toBe(true)
    const west: FirstPersonInput = { ...IDLE_INPUT, moveZ: -1, sprint: true }
    const ran = play(a, COMPANION.fallOnSeconds, () => west)
    expect(ran.act.breach.hits.filter((h) => h.takenBy === 'player')).toEqual([])
    expect(distance(ran.act.breach.player.at, a.breach.player.at)).toBeGreaterThan(15)
  })
})

describe('R77: one pounce never costs more than one life', () => {
  test('a hostile pack crouched round you leaps as one; with two members beside you one hit lands, the rest are spent', () => {
    const act = closeAct()
    const b = act.breach
    const p = b.player.at
    let k = 0
    const actors = b.actors.map((x) => (x.kind === 'compy' ? { ...x, at: { x: p.x + 4 * Math.cos(2.1 * k), z: p.z + 4 * Math.sin(2.1 * k++) }, mode: 'crouch' as const, timer: 0.1 } : x))
    const attention = b.attention.map((x, id) => (b.actors[id]?.kind === 'compy' ? { ...x, state: 'hostile' as const, seconds: 30, by: 'shot' as const } : x))
    const two: BreachAct = { ...act, breach: { ...b, actors, attention, withYou: [memberId(0), memberId(3)], party: [...b.party, { member: memberId(3), at: p, facing: 0, next: 3 }] } }
    const r = play(two, 1)
    expect(r.events.filter((e) => e.kind === 'leap').length).toBeGreaterThanOrEqual(3)
    expect(r.act.breach.hits).toHaveLength(1)
    expect(r.events.some((e) => e.kind === 'reloaded')).toBe(false)
  })
})

describe('the truce as a person sees it (asked by look and the coordinator, 2026-12-17)', () => {
  test('a warned pack fans its shadow spots round you, the middle one on the line, so a person counts them', () => {
    const b = closeAct().breach
    const att = { state: 'warning' as const, seconds: 0, by: 'companion' as const, noticed: 0 }
    const spots = b.actors.filter((a) => a.kind === 'compy').map((a) => shadowSpot(level, a, att, b.player.at))
    for (const s of spots) expect(distance(s, b.player.at)).toBeCloseTo(COMPANION.shadowMetres, 5)
    for (let i = 1; i < spots.length; i++) expect(distance(spots[i]!, spots[i - 1]!)).toBeGreaterThan(2)
  })

  test('two packs at one feeding cell stand apart, animal by animal', () => {
    const two: BreachLevel = { ...level, packs: [level.packs[0]!, { ...level.packs[0]!, id: packId(1) }] }
    const spots = two.packs.flatMap((p) => Array.from({ length: p.count }, (_, i) => feedingSpot(two, p, i)))
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) expect(distance(spots[i]!, spots[j]!)).toBeGreaterThan(0.5)
  })

  test('a plant-eater that sees the warning turns and shadows you, but never starts the clock', () => {
    const b = closeAct().breach
    const actors = b.actors.map((a) => (a.kind === 'compy' ? { ...a, kind: 'stegosaurus' as const, pack: null, pen: null, mode: 'wander' as const, rounds: -1 } : a))
    const steg = closeAct({ actors, attention: actors.map(() => IGNORING), companion: { seconds: COMPANION.warnSeconds + 0.5, stage: 'warning', breaks: 0 } })
    const r = play(steg, 1 / TICK_HZ).act
    expect(r.breach.attention.some((x) => x.state === 'warning' && x.by === 'companion')).toBe(true)
    expect(tickClock(level, { ...steg.breach, companion: { seconds: 0, stage: 'quiet', breaks: 0 } }, steg.breach.player, steg.breach.party, false).clock.seconds).toBe(0)
  })
})

describe('R62: the companion closes up', () => {
  test('walking, Okafor keeps followMetres behind you; standing still he closes to stillMetres', () => {
    const start = closeAct({ actors: [], attention: [] })
    const walked = play(start, 3, () => east).act
    expect(Math.abs(distance(walked.breach.party[0]!.at, walked.breach.player.at) - COMPANION.followMetres)).toBeLessThan(0.2)
    expect(COMPANION.followMetres).toBeGreaterThan(COMPANION.closeMetres)
    const stood = play(walked, 1).act
    expect(Math.abs(distance(stood.breach.party[0]!.at, stood.breach.player.at) - COMPANION.stillMetres)).toBeLessThan(0.2)
    expect(COMPANION.stillMetres).toBeLessThan(COMPANION.closeMetres)
  })

  test('in sight of the compies, standing still runs the clock and walking on does not', () => {
    const standing = play(closeAct(), 3).act
    expect(standing.breach.companion.seconds).toBeGreaterThan(2.5)
    const walking = play(closeAct(), 3, () => east).act
    expect(walking.breach.companion.seconds).toBe(0)
  })

  test('a hunter or a small one runs it, a plant-eater does not, and only within the sight a hunter has of you', () => {
    const b = closeAct().breach
    const clock = (over: Partial<BreachState>, lit = false) => tickClock(level, { ...b, ...over }, b.player, b.party, lit).clock.seconds
    expect(clock({})).toBeCloseTo(TICK_SECONDS)
    expect(clock({ actors: b.actors.map((a) => ({ ...a, kind: 'gallimimus' as const })) })).toBeCloseTo(TICK_SECONDS)
    expect(clock({ actors: b.actors.map((a) => ({ ...a, kind: 'velociraptor' as const })) })).toBeCloseTo(TICK_SECONDS)
    expect(clock({ actors: b.actors.map((a) => ({ ...a, kind: 'stegosaurus' as const })) })).toBe(0)
    // 30 m off: past the dark sight, inside the lit one.
    const far = b.actors.map((a) => ({ ...a, at: { x: a.at.x, z: a.at.z + 16 } }))
    expect(clock({ actors: far })).toBe(0)
    expect(clock({ actors: far }, true)).toBeCloseTo(TICK_SECONDS)
  })

  test('use at a station door with Okafor beside you leaves him waiting there; use again and they come', () => {
    const door = { x: corridorPoint(10, 10).x - 14, z: corridorPoint(10, 10).z }
    const beside = { x: door.x - COMPANION.stillMetres, z: door.z }
    const at = closeAct({ actors: [], attention: [], player: { ...closeAct().breach.player, at: door }, party: [{ member: memberId(0), at: beside, facing: 0, next: 3 }], trail: [{ seq: 2, at: door }] })
    const use: FirstPersonInput = { ...IDLE_INPUT, use: true }
    const left = play(at, 0.5, () => use)
    expect(left.events).toEqual([{ kind: 'memberWaits', member: memberId(0), station: cell(10, 10) }])
    expect(left.act.breach.withYou).toEqual([])
    expect(left.act.breach.party).toEqual([])
    expect(left.act.breach.waiting).toEqual([{ station: cell(10, 10), members: [memberId(2), memberId(0)] }])
    const back = play(play(left.act, 0.1).act, 0.5, () => use)
    expect(back.events.filter((e) => e.kind === 'memberJoined')).toHaveLength(2)
    expect(back.act.breach.withYou).toEqual([memberId(2), memberId(0)])
    expect(back.act.breach.waiting).toEqual([{ station: cell(10, 10), members: [] }])
    expect(back.act.breach.player.inside).toBeNull()
  })

  test('use away from any station door leaves nobody behind', () => {
    const r = play(closeAct({ actors: [], attention: [] }), 0.5, () => ({ ...IDLE_INPUT, use: true }))
    expect(r.act.breach.withYou).toEqual([memberId(0)])
    expect(r.events.some((e) => e.kind === 'memberWaits')).toBe(false)
  })
})

describe('round six, step 7: holding a relay does not run the companion clock', () => {
  // The relay's box a metre ahead of you (you face +x), the pack watching, Okafor standing on you.
  const relayHere: BreachLevel = { ...level, relays: level.relays.map((r) => ({ ...r, box: { x: near.x + 1, z: near.z } })) }
  const holding = () => {
    const a = closeAct()
    return { ...a, level: relayHere }
  }
  const hold: FirstPersonInput = { ...IDLE_INPUT, use: true }

  test('while you hold use at the breaker Okafor steps back to keep watch, and the watched pack is never warned', () => {
    const held = play(holding(), COMPANION.breakSeconds + 3, () => hold)
    expect(held.act.breach.relayProgress[0]).toBeGreaterThan(COMPANION.breakSeconds)
    expect(held.act.breach.companion.stage).toBe('quiet')
    expect(held.act.breach.companion.seconds).toBe(0)
    expect(held.act.breach.companion.breaks).toBe(0)
    expect(distance(held.act.breach.party[0]!.at, held.act.breach.player.at)).toBeGreaterThanOrEqual(COMPANION.followMetres - 1e-6)
  })

  test('standing with him at the same spot without holding still runs it', () => {
    const stood = play(holding(), COMPANION.warnSeconds + 0.5)
    expect(stood.act.breach.companion.stage).toBe('warning')
  })
})
