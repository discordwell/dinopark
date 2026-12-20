/**
 * lane/way, 2026-12-20 (round three, step 1; round two's frame 005: control came back facing the booth's back wall and
 * the first walk went into it). On the 27 nights' starts (tools/way-nights.ts: the three parks at seeds 1 to 3; every
 * profile starts the same, the scene holding it): from the checkpoint scene's last frame, walking straight ahead for
 * CHECKPOINT.face.clearSeconds meets nothing (no wall, fence or water turns or stops it, and the booth is not ahead), and
 * the way faced passes the night's animals wide (CHECKPOINT.face.pairMetres) and is turned toward the nearer ring.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../src/contract/breach.ts'
import type { GameState } from '../src/contract/game.ts'
import { wrapAngle } from '../src/core/breach/player.ts'
import { PLAYER } from '../src/core/data/breach.ts'
import { CHECKPOINT } from '../src/core/data/mapNight.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { advanceGame } from '../src/core/game.ts'
import { distance, forward, right, sub, dot } from '../src/core/geom/vec2.ts'
import { withWay } from '../src/core/breach/mapNight.ts'
import { atTheDoor } from '../src/core/testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../src/core/testing/referenceParks.ts'
import { doorNight } from './night-lead.ts'

/** The booth's footprint, half its width across and half its depth (asset-names: station.checkpoint 4.8 by 3.1 m). */
const BOOTH = { halfWide: 2.4, halfDeep: 1.55 }

const step = (s: GameState, input = IDLE_INPUT): GameState => {
  const next = advanceGame(s, { act: 'breach', input })
  if (!next.ok) throw new Error(JSON.stringify(next.refusal))
  return next.state
}

describe('round three, step 1: control comes back facing the way on', () => {
  const face = CHECKPOINT.face!
  for (const park of REFERENCE_PARK_NAMES) {
    for (const seed of [1, 2, 3]) {
      it(`${park} seed ${seed}`, () => {
        let s: GameState = atTheDoor(withWay(doorNight(park, seed), 'map'))
        for (let i = 0; s.act === 'breach' && s.breach.opening !== null; i++) {
          if (i > 60 * TICK_HZ) throw new Error('the scene did not end')
          s = step(s)
        }
        if (s.act !== 'breach') throw new Error('left the night')
        const { level } = s
        const way = level.way!
        const from = s.breach.player
        expect(from.at).toEqual(way.checkpoint.back!.at)
        expect(from.yaw).toBe(way.checkpoint.back!.yaw)
        // The booth beside or behind: within face.mostDegrees of its front.
        expect(Math.abs(wrapAngle(from.yaw - way.checkpoint.facing)) * (180 / Math.PI)).toBeLessThanOrEqual(face.mostDegrees + 1e-6)
        // Walk straight ahead.
        let walked: GameState = s
        for (let i = 0; i < face.clearSeconds * TICK_HZ; i++) {
          if (walked.act !== 'breach') break
          walked = step(walked, { ...IDLE_INPUT, moveZ: 1 })
        }
        if (walked.act !== 'breach') throw new Error('left the night')
        const to = walked.breach.player.at
        const ahead = forward(from.yaw)
        const across = right(from.yaw)
        const d = sub(to, from.at)
        expect(Math.abs(dot(d, across))).toBeLessThan(0.05)
        expect(dot(d, ahead)).toBeGreaterThan(0.9 * PLAYER.walk * face.clearSeconds)
        // The booth is never ahead: no point of the walk is inside its footprint past the counter.
        const out = forward(way.checkpoint.facing)
        const side = right(way.checkpoint.facing)
        for (let m = 0.5; m <= distance(from.at, to); m += 0.5) {
          const p = sub({ x: from.at.x + ahead.x * m, z: from.at.z + ahead.z * m }, way.checkpoint.desk)
          expect(Math.abs(dot(p, side)) < BOOTH.halfWide && Math.abs(dot(p, out)) < BOOTH.halfDeep).toBe(false)
        }
        // The step-mode night on exposed (.audit/w3/hand/005 to 019): the way faced passes the night's animals (the feeding
        // pair the scene showed) no nearer than face.pairMetres.
        for (const a of s.breach.actors.filter((x) => x.mode !== 'dead' && distance(x.at, from.at) < 60)) {
          const along = Math.max(0, Math.min(PLAYER.walk * face.clearSeconds, dot(sub(a.at, from.at), ahead)))
          expect(distance(a.at, { x: from.at.x + ahead.x * along, z: from.at.z + ahead.z * along })).toBeGreaterThanOrEqual(face.pairMetres - 1)
        }
        // Toward the nearer ring: no nearer the booth's front than the ring is, where that way is clear (every night here).
        const rings = [way.airfield.at, way.town.at]
        const ring = distance(from.at, rings[0]!) <= distance(from.at, rings[1]!) ? rings[0]! : rings[1]!
        const toRing = Math.atan2(-(ring.x - from.at.x), -(ring.z - from.at.z))
        const off = Math.abs(wrapAngle(from.yaw - toRing)) * (180 / Math.PI)
        const ringFromFront = Math.abs(wrapAngle(toRing - way.checkpoint.facing)) * (180 / Math.PI)
        // (Or turned from it by the pair: then no nearer step is both clear and wide of the animals.)
        expect(off).toBeLessThanOrEqual(Math.max(face.stepDegrees / 2, ringFromFront - face.mostDegrees, 75) + 1e-6)
      })
    }
  }
})
