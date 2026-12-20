/**
 * The coordinating session's ruling B (2026-12-20, R195): passing near without seeing is not finding. A step-mode player
 * on sprawling (docs/play/night-step-22) passed within 30 m of the airstrip's pad walking past it; the first objective
 * turned eight seconds later with no wreck seen. What a player meets now: the airstrip turns when a wreck has stood in
 * their view for a moment (MAP_LIE.seen), or when they reach the radio; the town's gate the same way.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { PLAYER } from '../data/breach.ts'
import { MAP_LIE } from '../data/mapNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { signedDistance } from '../geom/shapes.ts'
import { add, distance, forward, right, scale, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark, REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { withWay } from './mapNight.ts'
import { inView } from './wayBodies.ts'

const yawTo = (from: Vec2, to: Vec2): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))

function armed(name: (typeof REFERENCE_PARK_NAMES)[number]): BreachAct {
  const found = referencePark(name)
  let act = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
  while (act.breach.opening !== null) {
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    act = next.state
  }
  return { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
}

const standing = (act: BreachAct, at: Vec2, yaw: number): BreachAct => ({ ...act, breach: { ...act.breach, player: { ...act.breach.player, at, yaw, inside: null, underground: null } } })

function stand(act: BreachAct, ticks: number): { act: BreachAct; events: GameEvent[] } {
  let s = act
  const events: GameEvent[] = []
  for (let i = 0; i < ticks; i++) {
    const next = advanceBreach(s, IDLE_INPUT)
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    events.push(...next.events)
    s = next.state
  }
  return { act: s, events }
}

const open = (act: BreachAct, p: Vec2): boolean => act.level.geometry.colliders.every((c) => !c.blocksMove || signedDistance(c.shape, p).distance > PLAYER.radius + 0.2)

/** A place `metres` from `thing`, on open ground, from which it stands in view facing it (tried round it, within `arc` of `about`), or null. */
function placeFacing(act: BreachAct, thing: Vec2, metres: number, what: 'wreck' | 'gate', about = 0, arc = Math.PI): Vec2 | null {
  for (let k = 0; k < 48; k++) {
    const turn = about + ((k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * Math.PI) / 24
    if (Math.abs(turn - about) > arc) continue
    const p = add(thing, scale(forward(turn), metres))
    const player = { at: p, yaw: yawTo(p, thing), inside: null, underground: null }
    if (open(act, p) && inView(act.level, act.level.way!, player, what) && stand(standing(act, p, player.yaw), 1).act.breach.player.inside === null) return p
  }
  return null
}

/** A way to face from `p` with no wreck in view. */
const lookingAway = (act: BreachAct, p: Vec2): number =>
  Array.from({ length: 24 }, (_, k) => (k * Math.PI) / 12).find((yaw) => !inView(act.level, act.level.way!, { at: p, yaw, inside: null, underground: null }, 'wreck'))!

const hold = Math.round((MAP_LIE.seen?.holdSeconds ?? 0) * TICK_HZ)

describe.each(REFERENCE_PARK_NAMES)('R195 (B) on %s', (name) => {
  const start = armed(name)
  const way = start.level.way!
  const step = cellCentreWorld(start.level.strongpointStep, start.level.cellWorldMetres)
  const wreck = way.airfield.wrecks[0]!

  it('beside the airstrip\'s step with the wrecks behind you turns nothing (before the ruling it turned at once)', () => {
    const toPad = yawTo(step, way.airfield.at)
    const beside = [6, -6, 8, -8].map((d) => add(step, scale(right(toPad), d))).find((p) => open(start, p) && distance(p, way.airfield.radio) > PLAYER.useRangeMetres + 1)!
    const s = stand(standing(start, beside, toPad), 3 * TICK_HZ)
    expect(distance(beside, way.airfield.at)).toBeLessThanOrEqual(MAP_LIE.findMetres)
    expect(inView(start.level, way, { at: beside, yaw: toPad, inside: null, underground: null }, 'wreck')).toBe(false)
    expect(s.events.map((e) => e.kind)).not.toContain('wrecksFound')
    expect(s.act.breach.mapNight!.wrecksFound).toBeUndefined()
  })

  it('a wreck in view for a moment turns it; a glance shorter than the moment does not', () => {
    const p = placeFacing(start, wreck.at, 14, 'wreck')
    expect(p).not.toBeNull()
    const facing = standing(start, p!, yawTo(p!, wreck.at))
    expect(stand(facing, hold - 1).act.breach.mapNight!.wrecksFound).toBeUndefined()
    const seen = stand(facing, hold + 2)
    expect(seen.events.map((e) => e.kind)).toContain('wrecksFound')
    // Turned away before the moment, the clock starts again.
    const glance = stand(facing, hold - 2).act
    const away = stand({ ...glance, breach: { ...glance.breach, player: { ...glance.breach.player, yaw: lookingAway(start, p!) } } }, 2).act
    expect(away.breach.mapNight!.wreckInViewSince).toBeUndefined()
    expect(stand(standing(away, p!, yawTo(p!, wreck.at)), hold - 1).act.breach.mapNight!.wrecksFound).toBeUndefined()
  })

  it('not past the fog, and not through a wall', () => {
    const far = add(wreck.at, scale(forward(yawTo(wreck.at, step)), (MAP_LIE.seen?.metres ?? 0) + 15))
    expect(stand(standing(start, far, yawTo(far, wreck.at)), 2 * hold).act.breach.mapNight!.wrecksFound).toBeUndefined()
    const p = placeFacing(start, wreck.at, 14, 'wreck')!
    // A wall that stops sight, 3 m out from you toward the wreck, as wide as the wreck stands from there.
    const mid = add(p, scale(forward(yawTo(p, wreck.at)), 3))
    const across = forward(yawTo(p, wreck.at) + Math.PI / 2)
    const wall = { id: 'test:wall', shape: { kind: 'wall' as const, a: add(mid, scale(across, -8)), b: add(mid, scale(across, 8)), thickness: 0.3 }, blocksMove: true, blocksSight: true }
    const walled = { ...start, level: { ...start.level, geometry: { ...start.level.geometry, colliders: [...start.level.geometry.colliders, wall] } } }
    expect(stand(standing(walled, p, yawTo(p, wreck.at)), 2 * hold).act.breach.mapNight!.wrecksFound).toBeUndefined()
  })

  it('reaching the radio turns it, whichever way you face', () => {
    const at = add(way.airfield.radio, { x: 0.5, z: 0 })
    const s = stand(standing(start, at, yawTo(wreck.at, at)), 1)
    expect(s.events.map((e) => e.kind)).toContain('wrecksFound')
  })

  it('the town\'s gate: seen for a moment, or reached; not with your back to it from near', () => {
    const front = placeFacing(start, way.town.gate.at, 18, 'gate', way.town.gate.yaw, (80 * Math.PI) / 180)
    expect(front).not.toBeNull()
    const facing = standing(start, front!, yawTo(front!, way.town.gate.at))
    expect(stand(facing, hold - 1).act.breach.mapNight!.gateFound).toBeUndefined()
    expect(stand(facing, hold + 2).events.map((e) => e.kind)).toContain('gateShut')
    const near = add(way.town.gate.at, scale(forward(way.town.gate.yaw), 8))
    expect(stand(standing(start, near, way.town.gate.yaw), 2 * hold).act.breach.mapNight!.gateFound).toBeUndefined()
    expect(stand(standing(start, way.town.at, way.town.gate.yaw), 1).events.map((e) => e.kind)).toContain('gateShut')
  })
})
