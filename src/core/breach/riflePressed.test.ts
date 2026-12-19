/**
 * R151 (2026-12-19, the coordinator's, from the owner's "Agreed with giving you the rifle early" and night-local-6: "First
 * held a weapon at about 11:50 ... I pressed E at a dead staff member"; the coordinator on the live site walked off from
 * the door without E: "For 78 seconds: bare fists, no rounds strip, no crosshair, no lead"): once the opening's scene has
 * played the rifle is in your hands with its rounds and the map with it, wherever you stand, with no key pressed.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { GameEvent, GameState } from '../../contract/game.ts'
import { advanceGame } from '../game.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { TICK_HZ } from '../data/scale.ts'
import { leadOf } from './lead.ts'

describe('R151: the rifle cannot be left at the door', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(`${name}: walking off with no key pressed, the rifle and the map come to hand`, () => {
      const door = atTheDoor(cutAt(buildReferencePark(name)).act)
      let s: GameState = door
      const events: GameEvent[] = []
      // Turn round and walk away from the map, never pressing use.
      for (let t = 0; t < 20 * TICK_HZ && s.act === 'breach' && s.breach.opening !== null; t++) {
        const next = advanceGame(s, { act: 'breach', input: { ...IDLE_INPUT, moveZ: 1, yawDelta: t === 0 ? Math.PI : 0 } })
        if (!next.ok) throw new Error('refused')
        events.push(...next.events)
        s = next.state
      }
      if (s.act !== 'breach') throw new Error('left the night')
      expect(s.breach.opening, name).toBeNull()
      expect(s.breach.armed, name).toBe(true)
      expect(s.breach.rounds, name).toBe(s.level.start.rounds)
      expect(s.breach.map, name).not.toBeNull()
      expect(events.filter((e) => e.kind === 'armed'), name).toEqual([{ kind: 'armed', rounds: s.level.start.rounds }])
      // The coordinator, 07:11Z: a lead from the first frame outside, to the night's first job.
      expect(leadOf(s.level, s.breach)?.kind, name).toBe('job')
    })
  }
})
