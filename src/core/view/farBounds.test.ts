import { expect, it } from 'vitest'
import type { GameEvent } from '../../contract/game.ts'
import type { Seed, Tick } from '../../contract/ids.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { FAR_BOUNDS, breachView } from './firstPersonView.ts'

// Playtest far-7, 2026-12-26, who plays by ear: claws over a wall ten times in six minutes, far off and from every side, "worn thin". It was one pair at one wall three hundred metres away.
it('hears a hunter bound over an edge near him each time, farther off now and then, and past that never', () => {
  const found = referencePark('compact'), act = atTheDoor(nightOf(found.park, found.seed as Seed).act), { at } = act.breach.player
  const share = (metres: number): number => {
    let heard = 0
    for (let s = 0; s < FAR_BOUNDS.of; s++) {
      const event = { kind: 'bounds', actor: act.breach.actors[0]!.id, at: { x: at.x + metres, z: at.z }, metres: 2, down: true } as GameEvent
      const { sounds } = breachView({ ...act, breach: { ...act.breach, opening: null, tick: (s * TICK_HZ) as Tick } }, [event])
      if (sounds.some((c) => c.sound === 'animal.bounds')) heard++
    }
    return heard
  }
  expect(share(15)).toBe(FAR_BOUNDS.of)
  expect(share(80)).toBe(FAR_BOUNDS.seconds)
  expect(share(300)).toBe(0)
})
