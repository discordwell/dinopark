/**
 * Lane/actors round twelve, step 4 (R150: "one that is hit and lives turns and leaves, and looks hurt as it goes"). Found
 * reading the rules against the view: after its blow or a man's stun a large animal is in the rules' 'rest', which walks it
 * home (step.ts stepLarge), but the view drew 'rest' in its standing clip, so a stunned triceratops glided home upright and
 * Astra's hurt gaits never showed on the way. Home, it stands.
 */
import { describe, expect, it } from 'vitest'
import type { Actor } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { cutAt } from '../testing/cut.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { penCentre } from '../breach/animals/spawn.ts'
import { breachView } from './firstPersonView.ts'

describe('a large animal resting after its blow or its stun', () => {
  const act = cutAt(buildReferencePark('compact')).act
  const trike = act.breach.actors.find((a) => a.kind === 'triceratops' && a.pen !== null)!
  const home = penCentre(act.level, trike.pen!)
  const resting = (at: { x: number; z: number }, damaged: boolean): BreachAct => {
    const a: Actor = { ...trike, at, mode: 'rest', timer: 10, ...(damaged ? { damaged: true } : {}) }
    return { ...act, breach: { ...act.breach, phase: 'crossing', opening: null, actors: act.breach.actors.map((x) => (x.id === a.id ? a : x)) } }
  }
  const clip = (b: BreachAct) => breachView(b, []).entities.find((e) => e.key === `actor:${trike.id}`)?.clip

  it('walks home hurt when a stun hurt it, and walks unhurt after its own blow', () => {
    expect(clip(resting({ x: home.x + 20, z: home.z }, true))).toBe('hurtWalk')
    expect(clip(resting({ x: home.x + 20, z: home.z }, false))).toBe('walk')
  })

  it('stands once home', () => {
    expect(clip(resting(home, true))).toBe('idle')
  })
})
