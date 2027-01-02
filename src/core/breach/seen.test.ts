/**
 * The coordinating session's ruling B (2026-12-20, R195): passing near without seeing is not finding. A step-mode player
 * on sprawling (notes/play/night-step-22) passed within 30 m of the airstrip's pad walking past it; the first objective
 * turned eight seconds later with no wreck seen. What a player meets now: the airstrip turns when a wreck has stood in
 * their view for a moment (MAP_LIE.seen), or when they reach the radio.
 *
 * The coordinating session's ruling G (2026-12-20, R200) on the town's gate: the checker's walk on sprawling found it from
 * its side about 41 m out, the radio's line and the character's playing while only an end wall behind bunting was in
 * view; its name reads only from the front. What a player meets now: the gate is found only with its name read from its
 * front (PLACE_SIGNS.gateName), held as long as a wreck's sight, or on standing at it; its side or back finds nothing.
 * The coordinating session's ruling P (2026-12-21, R209): the name is on its ends and back too (R208), and is read from
 * whichever side (src/core/breach/signShape.test.ts); a side view past its end's reading distance still finds nothing.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { PLAYER } from '../data/breach.ts'
import { LOCKDOWN, MAP_LIE, PLACE_SIGNS, RADIO, WAY_BODIES } from '../data/mapNight.ts'
import { NIGHT_PRINT } from '../data/look.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { signedDistance } from '../geom/shapes.ts'
import { add, distance, forward, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { raycast } from '../geom/ray.ts'
import { levelColliders } from '../../level/geometry.ts'
import { cellCentreWorld } from '../ids.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark, REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { withWay } from './mapNight.ts'
import { wrapAngle } from './player.ts'
import { breachView } from '../view/firstPersonView.ts'
import { gateNameInView, inView, onThing } from './wayBodies.ts'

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

/** A place `metres` from `thing`, on open ground, from which `sees` holds facing it (tried round it, within `arc` of `about`), or null. */
function placeFacing(act: BreachAct, thing: Vec2, metres: number, sees: (p: Vec2, yaw: number) => boolean, about = 0, arc = Math.PI): Vec2 | null {
  for (let k = 0; k < 48; k++) {
    const turn = about + ((k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * Math.PI) / 24
    if (Math.abs(turn - about) > arc) continue
    const p = add(thing, scale(forward(turn), metres))
    if (open(act, p) && sees(p, yawTo(p, thing)) && stand(standing(act, p, yawTo(p, thing)), 1).act.breach.player.inside === null) return p
  }
  return null
}

const player = (at: Vec2, yaw: number) => ({ at, yaw, inside: null, underground: null })
const wreckInView = (act: BreachAct) => (p: Vec2, yaw: number): boolean => inView(act.level, act.level.way!, player(p, yaw))

/** A way to face from `p` with no wreck in view. */
const lookingAway = (act: BreachAct, p: Vec2): number =>
  Array.from({ length: 24 }, (_, k) => (k * Math.PI) / 12).find((yaw) => !inView(act.level, act.level.way!, player(p, yaw)))!

/**
 * The gate as R195 saw it before R200: some point of its body (each wall end of WAY_BODIES.gate, and its middle) inside
 * the frame, within MAP_LIE.seen's metres, nothing that stops sight between but the gate itself.
 */
function gateBodyInView(act: BreachAct, p: Vec2, yaw: number): boolean {
  const { at, yaw: facing } = act.level.way!.town.gate
  const points = [at, ...WAY_BODIES.gate.flatMap((w) => [onThing(at, facing, w.a), onThing(at, facing, w.b)])]
  return points.some((q) => {
    const d = distance(p, q)
    return d <= (MAP_LIE.seen?.metres ?? 0) && Math.abs(wrapAngle(yawTo(p, q) - yaw)) <= (NIGHT_PRINT.fovDegrees * Math.PI) / 360 &&
      raycast(levelColliders(act.level), p, sub(q, p), d, (c) => c.blocksSight && !c.id.startsWith('way:gate:')) === null
  })
}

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
    expect(inView(start.level, way, player(beside, toPad))).toBe(false)
    expect(s.events.map((e) => e.kind)).not.toContain('wrecksFound')
    expect(s.act.breach.mapNight!.wrecksFound).toBeUndefined()
  })

  it('a wreck in view for a moment turns it; a glance shorter than the moment does not', () => {
    const p = placeFacing(start, wreck.at, 14, wreckInView(start))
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
    const p = placeFacing(start, wreck.at, 14, wreckInView(start))!
    // A wall that stops sight, 1 m out from you toward the wreck (its fin lies nearer you than its middle), wider than you see.
    const mid = add(p, scale(forward(yawTo(p, wreck.at)), 1))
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

})

describe.each(REFERENCE_PARK_NAMES)('R200 (G) on %s: the town\'s gate is found from its front', (name) => {
  const start = armed(name)
  const way = start.level.way!
  const { gate } = way.town
  const nameMiddle = onThing(gate.at, gate.yaw, [0, PLACE_SIGNS.gateName.out])
  const kinds = (events: readonly GameEvent[]) => events.map((e) => e.kind)

  it('side-on, 41 m from its middle (the checker\'s frames 423 to 426 saw an end wall there): R209 finds it by the name now on its end, read from there; looking past it finds nothing', () => {
    const side = [1, -1].map((s) => placeFacing(start, gate.at, 41, (p, yaw) => gateNameInView(start.level, way, player(p, yaw)), gate.yaw + (s * Math.PI) / 2, (25 * Math.PI) / 180)).find((p) => p !== null) ?? null
    if (name === 'sprawling') expect(side).not.toBeNull()
    if (side === null) return
    expect(gateBodyInView(start, side, yawTo(side, gate.at))).toBe(true)
    const past = stand(standing(start, side, yawTo(side, gate.at) + Math.PI / 2), 3 * hold)
    expect(kinds(past.events)).not.toContain('gateShut')
    const s = stand(standing(start, side, yawTo(side, gate.at)), hold + 2)
    expect(kinds(s.events)).toContain('gateShut')
    expect(kinds(s.events)).not.toContain('radio')
  })

  it('its name read from the front, within reading distance, finds it after the moment a wreck must be held', () => {
    const front = [20, 25, 16, 28].map((d) => placeFacing(start, nameMiddle, d, (p, yaw) => gateNameInView(start.level, way, player(p, yaw)), gate.yaw, (30 * Math.PI) / 180)).find((p) => p !== null) ?? null
    expect(front).not.toBeNull()
    expect(distance(front!, nameMiddle)).toBeLessThanOrEqual(PLACE_SIGNS.readMetres)
    const facing = standing(start, front!, yawTo(front!, nameMiddle))
    expect(stand(facing, hold - 1).act.breach.mapNight!.gateFound).toBeUndefined()
    const found = stand(facing, hold + 2)
    expect(kinds(found.events)).toContain('gateShut')
    // Turned away from it, or past its reading distance, it is not found.
    expect(stand(standing(start, front!, yawTo(front!, nameMiddle) + Math.PI), 2 * hold).act.breach.mapNight!.gateFound).toBeUndefined()
    const far = add(nameMiddle, scale(forward(gate.yaw), PLACE_SIGNS.readMetres + 6))
    expect(gateNameInView(start.level, way, player(far, yawTo(far, nameMiddle)))).toBe(false)
  })

  it('standing at it finds it, facing any way', () => {
    const s = stand(standing(start, way.town.at, gate.yaw), 1)
    expect(kinds(s.events)).toContain('gateShut')
  })

  it('after the gate, a wreck seen turns the airfield; the radio\'s words come with its cross and no second moment', () => {
    const told = stand(standing(start, way.town.at, gate.yaw), 1).act
    expect(told.breach.mapNight!.lockdown?.at).toBe('town')
    const wreck = way.airfield.wrecks[0]!
    const p = placeFacing(told, wreck.at, 14, wreckInView(told))!
    const seen = stand(standing(told, p, yawTo(p, wreck.at)), hold + 2)
    expect(kinds(seen.events)).toContain('wrecksFound')
    expect(seen.act.breach.mapNight!.rings.find((r) => r.kind === 'airfield')?.crossed).toBe(false)
    const called = stand(seen.act, Math.round(MAP_LIE.lockdownAfterSeconds * TICK_HZ) + 1)
    expect(kinds(called.events)).toContain('radio')
    expect(called.act.breach.mapNight!.rings.find((r) => r.kind === 'airfield')?.crossed).toBe(true)
    expect(breachView(called.act, []).way?.answer?.line).toBe(RADIO.storm)
    const after = stand(called.act, Math.round((RADIO.answerSeconds + LOCKDOWN.lineSeconds) * TICK_HZ))
    expect(kinds(after.events)).not.toContain('lockdown')
    expect(after.act.breach.mapNight!.lockdown?.at).toBe('town')
  })
})
