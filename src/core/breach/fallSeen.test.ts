// Night-local-9 (sprawling, from the door; the owner's ruling, Addendum 30 (1)): "Reyes (red cap) died between night 41 and
// 47. I never saw it happen. I only saw the red X on his face." The player stood at the door in the middle of a slow turn;
// a man's scene began in front of him and his look went on round, so the man went down out of his frame and his face was
// crossed all the same. R160: a face crosses only when its man dies in the player's frame; the death waits until it can be
// shown. Here: a player who takes the map and then only turns, slowly, leftward, from the door of the sprawling test place.
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type BreachState } from '../../contract/breach.ts'
import type { GameState } from '../../contract/game.ts'
import type { MemberId } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { NIGHT_PRINT } from '../data/look.ts'
import { TICK_HZ } from '../data/scale.ts'
import { advanceGame } from '../game.ts'
import { lineOfSight } from '../geom/ray.ts'
import { levelColliders } from '../../level/geometry.ts'
import type { Seed } from '../../contract/ids.ts'
import { nightOf } from '../frontback/night.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { seenDown } from './hits.ts'

/** The man's body in the player's frame: within half NIGHT_PRINT's field of the look, nothing between. */
function inFrame(level: BreachLevel, b: BreachState, at: { x: number; z: number }): boolean {
  const p = b.player
  const toward = Math.atan2(-(at.x - p.at.x), -(at.z - p.at.z))
  const off = Math.abs(Math.atan2(Math.sin(toward - p.yaw), Math.cos(toward - p.yaw)))
  return off <= (NIGHT_PRINT.fovDegrees * Math.PI) / 360 + 1e-9 && lineOfSight(levelColliders(level), p.at, at)
}

describe('R160 on the door of sprawling: a man is seen dead only where you could see him', () => {
  it('a player turning slowly at the door, hurt and saved by a man, never has a face crossed for a man down out of the frame', () => {
    // As the test door opens it (src/game/app/testDoor.ts): the reference park at its own seed, at the door.
    const found = referencePark('sprawling')
    let s: GameState = atTheDoor(nightOf(found.park, found.seed as Seed).act)
    if (s.act !== 'breach') throw new Error('no night')
    const level = s.level
    const crossed = new Map<MemberId, boolean>()
    let men = 0
    for (let i = 0; i < 120 * TICK_HZ && s.act === 'breach'; i++) {
      const b = s.breach
      const input = b.opening !== null ? nextOpeningInput(s) : { ...IDLE_INPUT, yawDelta: ((15 * Math.PI) / 180) / TICK_HZ }
      const next = advanceGame(s, { act: 'breach', input })
      if (!next.ok) throw new Error('refused')
      s = next.state
      if (s.act !== 'breach') break
      const now = s.breach
      for (const h of now.hits) {
        if (h.takenBy === 'player' || h.fell === undefined || crossed.get(h.takenBy) === true) continue
        if (!seenDown(now, h.takenBy)) continue
        // The tick his face crosses, his body stands in the frame.
        crossed.set(h.takenBy, true)
        men++
        expect(inFrame(level, now, h.fell.at)).toBe(true)
      }
      if (men > 0 && now.hits.every((h) => h.takenBy === 'player' || crossed.get(h.takenBy) === true)) break
    }
    expect(men).toBeGreaterThan(0)
  }, 120_000)
})
