/** R446: what is alive in the one night's beginning is heard where it is seen, in its own voice, and nowhere else at the same time. */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { withOneNight } from '../../core/breach/oneNight.ts'
import { planPoint } from '../../core/breach/opening.ts'
import { TEARS, WINDOW } from '../../core/data/openingNight.ts'
import { TICK_HZ } from '../../core/data/scale.ts'
import { nightOf } from '../../core/frontback/night.ts'
import { distance } from '../../core/geom/vec2.ts'
import { nextOpeningInput } from '../../core/scripted/breachBot.ts'
import { stepNight } from '../../core/testing/oneNight.ts'
import { referencePark } from '../../core/testing/referenceParks.ts'
import { breachView } from '../../core/view/firstPersonView.ts'
import { sceneOf } from './scene.ts'

const { park, seed } = referencePark('compact'), cut = withOneNight(nightOf(park, seed as Seed).act as BreachAct), { level } = cut

describe('the animals of the beginning, by ear', () => {
  it('the one at the shutters is at the shutters, till it is through; the one that eats the man goes where it is drawn', () => {
    let act = cut, atWindow = 0, eats = 0, off = 0, twice = 0
    for (let i = 0; i < 90 * TICK_HZ && act.breach.opening !== null; i++) {
      act = stepNight(act, nextOpeningInput(act)).act
      const o = act.breach.opening, scene = sceneOf(act, null), animals = 'animals' in scene ? scene.animals ?? [] : []
      if (o === null) continue
      if (o.beat === 'dome' && o.shutters!.torn < TEARS.through) {
        const a = animals[0]!
        expect(a.kind).toBe(level.opening.pair.large)
        expect(Math.abs(planPoint(level, a.at).v - WINDOW.v)).toBeLessThan(3)
        atWindow++
      }
      if (o.out === undefined) continue
      const drawn = breachView(act, []).entities.find((e) => e.key === 'opening:eater'), heard = animals.filter((a) => a.key === 'opening:eater')
      if (heard.length > 0) { eats++; if (distance(heard[0]!.at, drawn!.at) > 0.05) off++ }
      if (act.breach.actors.some((a) => a.pen === level.opening.out!.eater.pen && animals.some((h) => h.key === `actor:${a.id}`))) twice++
    }
    expect(act.breach.opening).toBeNull()
    expect(atWindow).toBeGreaterThan(3 * TICK_HZ)
    expect(eats).toBeGreaterThan(6 * TICK_HZ)
    expect(off).toBe(0)
    expect(twice).toBe(0)
  })
})
