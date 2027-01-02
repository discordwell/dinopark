/**
 * 05 rule 6 (step 5) on the three reference parks, from stranger K (notes/play/breach-k, round fourteen): "Relays
 * take E from one small spot; facing away the bar crawls, sprawling relay 2 takes E only from the pole side", 35 s
 * and 55 s of E for nothing. A job takes E anywhere within arm's reach of its lever, whatever the player faces, at
 * one speed. This walks a ring round every job's case, at every spot of it a person can stand.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { LevelRelay } from '../../contract/level.ts'
import { advanceBreach } from '../acts/breach.ts'
import { JOB, PLAYER } from '../data/breach.ts'
import { LEVEL_WORLD } from '../data/level.ts'
import { TICK_HZ } from '../data/scale.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { levelColliders } from '../../level/geometry.ts'
import { insideOf } from './player.ts'
import { relayInReach } from './power.ts'

/** A point `out` metres beyond the case's rectangle, `share` of the way round it, in world metres. */
function ringPoint(r: LevelRelay, share: number, out: number): Vec2 {
  const { minX, maxX, minZ, maxZ } = LEVEL_WORLD.relayCase
  const [x0, x1, z0, z1] = [minX - out, maxX + out, minZ - out, maxZ + out]
  const w = x1 - x0
  const h = z1 - z0
  let d = share * 2 * (w + h)
  const local = d < w ? { x: x0 + d, z: z1 } : (d -= w) < h ? { x: x1, z: z1 - d } : (d -= h) < w ? { x: x1 - d, z: z0 } : { x: x0, z: z0 + (d - w) }
  const f = r.facing ?? 0
  return { x: r.box.x + local.x * Math.cos(f) + local.z * Math.sin(f), z: r.box.z - local.x * Math.sin(f) + local.z * Math.cos(f) }
}

describe('05 rule 6: every job of the reference parks is pulled from wherever a person stands within reach', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(name, () => {
      const act = cutAt(buildReferencePark(name)).act
      if (act.act !== 'breach') throw new Error('no night')
      const { level } = act
      const set = levelColliders(level)
      const standable = (p: Vec2): boolean =>
        insideOf(level, p) === null &&
        collidersIn(set, { min: { x: p.x - 1, z: p.z - 1 }, max: { x: p.x + 1, z: p.z + 1 } }, (c) => c.blocksMove).every((c) => signedDistance(c.shape, p).distance >= PLAYER.radius)
      const b = { ...act.breach, phase: 'crossing' as const, opening: null, actors: [], attention: [] }
      for (const r of level.relays) {
        // Close to the case (a hand's breadth past a body's width) and at arm's length.
        const spots = [PLAYER.radius + 0.15, PLAYER.radius + 0.9].flatMap((out) => Array.from({ length: 24 }, (_, i) => ringPoint(r, i / 24, out))).filter(standable)
        expect(spots.length, `${name}: job ${r.id} has room to stand by`).toBeGreaterThan(8)
        for (const at of spots) expect(relayInReach(level, { player: { ...b.player, at }, relaysOn: b.relaysOn })?.id, `${name}: job ${r.id} from (${at.x.toFixed(1)}, ${at.z.toFixed(1)})`).toBe(r.id)
        // Pulled in the rules at one speed from four sides, back turned.
        for (const at of [0, 0.25, 0.5, 0.75].map((s) => ringPoint(r, s + 0.125, PLAYER.radius + 0.5)).filter(standable)) {
          const yaw = Math.atan2(at.x - r.box.x, at.z - r.box.z) + Math.PI
          let state: BreachAct = { ...act, breach: { ...b, player: { ...b.player, at, yaw, inside: null, underground: null } } }
          let pulledAt = -1
          for (let t = 1; t <= (JOB.pullSeconds + 0.5) * TICK_HZ && pulledAt < 0; t++) {
            const next = advanceBreach(state, { ...IDLE_INPUT, use: true })
            if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
            if (next.events.some((e) => e.kind === 'jobPulled')) pulledAt = t
            state = next.state
          }
          expect(pulledAt, `${name}: job ${r.id} pulled with your back to it`).toBe(Math.round(JOB.pullSeconds * TICK_HZ))
        }
      }
    })
  }
})
