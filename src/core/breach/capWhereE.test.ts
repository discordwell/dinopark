/**
 * R157 (3), from stranger S's seven presses of E that did nothing (notes/play/breach-s, compact: "the back of a relay
 * twice, a post and a pillar under the mark, a drum, and a booth twice"; frame 112): a job answers E from any side
 * within reach, facing it or not, and the E keycap shows wherever E will work and nowhere else. Walked on a ring of
 * bearings and distances round every job of the three reference parks, at every spot a person can stand: the keycap
 * shows exactly where a tick of held E starts the pull, and the lead names the job's lever itself, nothing beside it.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { advanceBreach } from '../acts/breach.ts'
import { PLAYER } from '../data/breach.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { levelColliders } from '../../level/geometry.ts'
import { relayBoxGap } from '../../level/pads.ts'
import { keycapsOf } from '../view/keycaps.ts'
import { leadOf } from './lead.ts'
import { openingPoint } from './opening.ts'
import { OPENING_PLAN } from '../data/opening.ts'
import { doorRelaysOf } from './power.ts'
import { insideOf } from './player.ts'
import type { RelayId } from '../../contract/ids.ts'

describe('R157 (3): the E keycap shows exactly where E pulls a job', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(name, () => {
      const act = cutAt(buildReferencePark(name)).act
      if (act.act !== 'breach') throw new Error('no night')
      const { level } = act
      const set = levelColliders(level)
      const { min, max } = level.geometry.bounds
      const standable = (p: Vec2): boolean =>
        p.x - PLAYER.radius >= min.x && p.z - PLAYER.radius >= min.z && p.x + PLAYER.radius <= max.x && p.z + PLAYER.radius <= max.z &&
        insideOf(level, p) === null &&
        collidersIn(set, { min: { x: p.x - 1, z: p.z - 1 }, max: { x: p.x + 1, z: p.z + 1 } }, (c) => c.blocksMove).every((c) => signedDistance(c.shape, p).distance >= PLAYER.radius)
      const b = { ...act.breach, phase: 'crossing' as const, opening: null, actors: [], attention: [] }
      let capped = 0
      let bare = 0
      for (const r of level.relays) {
        for (let a = 0; a < 16; a++) {
          for (const metres of [1.2, 2.5, 3.5, 4.4, 5.5, 7]) {
            const at = { x: r.box.x + Math.cos((a / 16) * 2 * Math.PI) * metres, z: r.box.z + Math.sin((a / 16) * 2 * Math.PI) * metres }
            if (!standable(at)) continue
            // Facing away from the box, as S stood at its back.
            const yaw = Math.atan2(at.x - r.box.x, at.z - r.box.z) + Math.PI
            const here: BreachAct = { ...act, breach: { ...b, player: { ...b.player, at, yaw, inside: null, underground: null } } }
            const cap = keycapsOf(here).some((k) => k.keys.includes('E'))
            const next = advanceBreach(here, { ...IDLE_INPUT, use: true })
            if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
            const pulls = next.events.some((e) => e.kind === 'holdProgress')
            const where = `${name}: job ${r.id} from ${metres} m on bearing ${a} (${relayBoxGap(r, at).toFixed(2)} m off its faces)`
            expect(cap, where).toBe(pulls)
            if (cap) capped++
            else bare++
          }
        }
        // The lead names the lever itself: the mark is over the job's box, not a post, a pillar or a booth beside it.
        const order = doorRelaysOf(level)
        const nth = order.indexOf(r.id as RelayId)
        if (nth < 0) continue
        const before = order[(nth + order.length - 1) % order.length]!
        const out = { ...b, armed: true, rounds: 6, player: { ...b.player, at: openingPoint(level, OPENING_PLAN.map) } }
        const led = leadOf(level, { ...out, relaysOn: b.relaysOn.map(() => false), pulls: [{ job: before, packs: 0 }] })
        expect(led?.job, `${name}: the lead after job ${before}`).toBe(r.id)
        expect(led?.at, `${name}: job ${r.id}`).toEqual(r.box)
      }
      // Both sides of the edge were walked: spots with the cap, spots without.
      expect(capped).toBeGreaterThan(level.relays.length * 16)
      expect(bare).toBeGreaterThan(level.relays.length * 8)
    }, 60_000)
  }
})
