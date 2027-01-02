/**
 * The coordinating session's rulings R213 and R214 (2026-12-21; notes/play/night-step-41 and -43: two players held 6.8 and
 * 5.3 minutes against a ground's fence on the side facing the sensor they walked for). The headlong walker (headlong.ts)
 * heads for a place by its bearing and turns along what stops it, knowing nothing of the level's gates. It is held where
 * the two players stood on the night before R214 and comes out of their grounds after it, and over the three test parks
 * no walk from inside a ground is held long at a ground's fence.
 */
import { describe, expect, it } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import type { BreachAct } from '../../contract/game.ts'
import { withWay } from '../breach/mapNight.ts'
import { WAY_APPROACH } from '../data/mapNight.ts'
import { nightOf } from '../frontback/night.ts'
import { atTheDoor } from './cut.ts'
import { referencePark, type ReferenceParkName } from './referenceParks.ts'
import { headlong } from './headlong.ts'
import { heldWalks } from './heldParks.ts'
import { builtWayPark, referenceWayPark } from './wayParks.ts'
import { signedDistance } from '../geom/shapes.ts'

const night = (name: ReferenceParkName, waysOut: boolean): BreachAct => {
  const on = WAY_APPROACH.waysOut as { on: boolean }
  const was = on.on
  on.on = waysOut
  try {
    const { seed, park } = referencePark(name)
    return withWay(atTheDoor(nightOf(park, seed as Seed).act), 'map')
  } finally {
    on.on = was
  }
}

/** Where each player stood held (the record of their night) and the box of the sensor they walked for. */
const HELD = [
  { park: 'compact', from: [{ x: 3.5, z: 335.5 }, { x: 22.6, z: 335.5 }, { x: 59.1, z: 330.4 }], to: { x: 4.5, z: 412.5 } },
  { park: 'exposed', from: [{ x: 216.5, z: 442.5 }, { x: 216.5, z: 449.6 }, { x: 225.4, z: 432.3 }], to: { x: 187.5, z: 412.5 } },
] as const

/** The longest a walk from inside a ground may go without getting nearer at a ground's fence, after R214 (seconds). */
const FLOOR = 60

describe('the headlong walker (R213) and the ways out of a ground (R214)', () => {
  it.each(HELD)('is held where the player stood on $park before R214, five minutes against the ground\'s fence, and walks out after it', ({ park, from, to }) => {
    const before = night(park, false)
    const after = night(park, true)
    for (const p of from) {
      const was = headlong(before.level, p, to, 300)
      expect(was.reached, `${p.x},${p.z} before`).toBe(false)
      expect(was.held.seconds, `${p.x},${p.z} before`).toBeGreaterThan(240)
      expect(was.held.kind, `${p.x},${p.z} before`).toMatch(/^ground(Fence|Gate)$/)
      const now = headlong(after.level, p, to, 300)
      expect(now.reached, `${p.x},${p.z} after`).toBe(true)
      expect(now.held.seconds, `${p.x},${p.z} after`).toBeLessThan(30)
    }
  }, 120_000)

  it.each(['compact', 'sprawling', 'exposed'] as const)('from every cell of every fenced ground of %s to every ringed place, held at a ground\'s fence no longer than the floor', (park) => {
    const walks = heldWalks(night(park, true), 300).filter((w) => w.from.startsWith('ground') && (w.held.kind === 'groundFence' || w.held.kind === 'groundGate'))
    expect(walks.length).toBeGreaterThan(0)
    const over = walks.filter((w) => w.held.seconds > FLOOR).map((w) => `${w.from} -> ${w.to}: ${Math.round(w.held.seconds)} s at ${w.held.id}`)
    expect(over).toEqual([])
  }, 120_000)

  // On careful 10 the first cut of R214 built a gate in the ground's fence where a pen's fence runs along the same line:
  // two lit posts either side of a way that was shut.
  it.each(['compact', 'sprawling', 'exposed', 10] as const)('every gate built in a ground\'s fence is a way through: nothing stands in its gap (%s)', (park) => {
    const { act } = typeof park === 'number' ? builtWayPark(park)! : referenceWayPark(park)
    const { colliders } = act.level.geometry
    const opened = act.level.way!.opened ?? []
    expect(opened.length).toBeGreaterThan(0)
    const shut = opened.flatMap((o) => colliders.filter((c) => c.blocksMove && signedDistance(c.shape, o.at).distance < 2).map((c) => `${o.id}: ${c.id}`))
    expect(shut).toEqual([])
  }, 120_000)
})
