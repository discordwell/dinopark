/**
 * Addendum 21 (e), night-local-5: "Holding E from one step away does nothing ... I stood at the third tower earlier and
 * left, thinking it was the wrong one." Look measured that a person following the lead stops 2.8 to 3.2 m off the box;
 * from there, and from a stride further out, holding E pulls the job.
 */
import { describe, expect, it } from 'vitest'
import { relayInReach } from './power.ts'
import { PLAYER } from '../data/breach.ts'
import { cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { relayBoxGap } from '../../level/pads.ts'
import { levelNav } from '../../level/geometry.ts'

const WAY_ENDS = 3.2

describe('a job answers E from a step away', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(`${name}: on open ground a stride out from where the walk to a job ends, E reaches that job`, () => {
      const act = cutAt(buildReferencePark(name)).act
      const { level } = act
      const nav = levelNav(level)
      let tried = 0
      for (const r of level.relays) {
        for (let a = 0; a < 48; a++) {
          // Walk out from the box's centre along a bearing to the first point that far from its faces.
          const dir = { x: Math.cos((a / 48) * 2 * Math.PI), z: Math.sin((a / 48) * 2 * Math.PI) }
          let at = r.box
          for (let d = 0; d < 12 && relayBoxGap(r, at) < WAY_ENDS + PLAYER.strideMetres - 0.01; d += 0.01) at = { x: r.box.x + dir.x * d, z: r.box.z + dir.z * d }
          const i = Math.floor((at.x - nav.origin.x) / nav.cellSize)
          const j = Math.floor((at.z - nav.origin.z) / nav.cellSize)
          if (i < 0 || j < 0 || i >= nav.cols || j >= nav.rows || nav.blocked[j * nav.cols + i]) continue
          tried++
          const reached = relayInReach(level, { player: { ...act.breach.player, at }, relaysOn: level.relays.map(() => false) })
          expect(reached === null ? null : relayBoxGap(reached, at), `${name} job ${r.id} at ${at.x.toFixed(1)},${at.z.toFixed(1)}`).not.toBeNull()
          expect(relayBoxGap(reached!, at)).toBeLessThanOrEqual(relayBoxGap(r, at))
        }
      }
      expect(tried).toBeGreaterThan(level.relays.length * 10)
    })
  }
})
