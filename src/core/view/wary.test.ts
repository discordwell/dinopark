/**
 * Lane/actors round twelve, step 4 (R150; the owner, 2026-12-19: "they're not eager to get into a fight and would prefer easy
 * prey"; P and local-5 saw raptors stand with their frills up screaming at the rifle): a warned animal standing with your
 * rifle on it does not hold its display at the gun; it stands quiet, half turned away, its eyes still on you. On its way
 * as it shadows you, unarmed, or off your aim, it warns as before (R55).
 */
import { describe, expect, it } from 'vitest'
import type { Actor, ActorAttention } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { actorId, packId } from '../ids.ts'
import { HUNTER_SIGHT } from '../data/animals.ts'
import { WARY } from '../data/look.ts'
import { cutAt } from '../testing/cut.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { shadowSpot } from '../breach/animals/step.ts'
import { breachView } from './firstPersonView.ts'

describe('a warned animal with the rifle on it', () => {
  const act = cutAt(buildReferencePark('compact')).act
  const you = act.breach.player.at
  const near = { x: you.x + 12, z: you.z }
  const raptor: Actor = { id: actorId(0), kind: 'velociraptor', at: near, facing: 0.7, mode: 'feeding', timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null }
  const warned: ActorAttention = { state: 'warning', seconds: 0, by: 'sight', noticed: HUNTER_SIGHT.warnSeconds + 0.2 }
  // forward(yaw) is (-sin yaw, -cos yaw): -pi/2 looks along +x, at the raptor.
  const onIt = -Math.PI / 2
  const seen = (a: Actor, yaw: number, armed = true) => {
    const b: BreachAct = { ...act, breach: { ...act.breach, phase: 'crossing', opening: null, armed, actors: [a], attention: [warned], player: { ...act.breach.player, yaw } } }
    const v = breachView(b, [])
    return { e: v.entities.find((x) => x.key === 'actor:0'), eyes: v.glints.some((g) => g.key === 'actor:0') }
  }
  const toYou = Math.atan2(you.x - near.x, you.z - near.z)

  it('stands quiet, half turned away, its eyes still on you', () => {
    const { e, eyes } = seen(raptor, onIt)
    expect(e?.clip).toBe('idle')
    expect(Math.abs(Math.abs(e!.facing - toYou) - (WARY.sideDegrees * Math.PI) / 180)).toBeLessThan(1e-6)
    expect(eyes).toBe(true)
  })

  it('warns as before off your aim, unarmed, or shadowing you', () => {
    const off = onIt + ((WARY.aimDegrees + 5) * Math.PI) / 180
    expect(seen(raptor, off).e).toMatchObject({ clip: 'warn', facing: expect.closeTo(toYou) })
    expect(seen(raptor, onIt, false).e?.clip).toBe('warn')
    // Shadowing you and still on its way to its spot, it keeps its warning.
    const spot = shadowSpot(act.level, raptor, warned, you)
    expect(Math.hypot(spot.x - near.x, spot.z - near.z)).toBeGreaterThan(WARY.stoppedMetres)
    expect(seen({ ...raptor, mode: 'stalk' }, onIt).e?.clip).toBe('warn')
  })

  it('come to its spot as it shadows you, it stands quiet as well', () => {
    const spot = shadowSpot(act.level, raptor, warned, you)
    const aim = Math.atan2(-(spot.x - you.x), -(spot.z - you.z))
    expect(seen({ ...raptor, mode: 'stalk', at: spot }, aim).e?.clip).toBe('idle')
  })
})
