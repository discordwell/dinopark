/**
 * lane/way, 2026-12-20 (Addendum 33 item 1, R191 (1), (b)): in step mode a player stood in a job's ring as drawn, 29 to 153
 * m from its box, and saw nothing that was the job. Now each job the gate waits for keeps the walk lamp nearest its box
 * burning all night (wayLamps.ts jobLamps, MAP_LIE.jobLamps), and from nearly every open place inside the ring as the
 * paper draws it (about 50 m round the box: 16 sheet pixels at about 6 m a pixel) a lamp within 30 m of the box is in sight
 * as look's landmarks have it (seesLamp: no building or wood cell across the line).
 */
import { describe, expect, it } from 'vitest'
import { levelNav } from '../../level/geometry.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { referenceWayPark } from '../testing/wayParks.ts'
import { doorRelaysOf } from './power.ts'
import { jobLamps, seesLamp, walkAndLamps } from './wayLamps.ts'

const RING_METRES = 50

describe("Addendum 33 item 1: a job's ring as drawn sees a light at the job", () => {
  it.each(REFERENCE_PARK_NAMES)('on %s', (name) => {
    const { act } = referenceWayPark(name)
    const level = act.level
    const nav = levelNav(level)
    const { lamps } = walkAndLamps(level, act.park)
    const own = jobLamps(level, act.park)
    expect(own.every((c) => level.way?.lamps?.includes(c))).toBe(true)
    for (const id of doorRelaysOf(level)) {
      const box = level.relays.find((r) => r.id === id)!.box
      const near = lamps.filter((l) => own.includes(l.cell) && Math.hypot(l.at.x - box.x, l.at.z - box.z) <= 30)
      expect(near.length, `job ${id}`).toBeGreaterThan(0)
      let open = 0
      let seeing = 0
      for (let x = -RING_METRES; x <= RING_METRES; x += 4)
        for (let z = -RING_METRES; z <= RING_METRES; z += 4) {
          if (x * x + z * z > RING_METRES * RING_METRES) continue
          const p = { x: box.x + x, z: box.z + z }
          const i = Math.floor((p.x - nav.origin.x) / nav.cellSize)
          const j = Math.floor((p.z - nav.origin.z) / nav.cellSize)
          if (i < 0 || j < 0 || i >= nav.cols || j >= nav.rows || nav.blocked[j * nav.cols + i] === 1) continue
          open++
          if (near.some((l) => seesLamp(level, p, l.at))) seeing++
        }
      expect(seeing / open, `job ${id}: ${seeing} of ${open}`).toBeGreaterThanOrEqual(0.95)
    }
  }, 120_000)
})
