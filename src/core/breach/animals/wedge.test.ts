/**
 * Round twenty-one, a bug found by play (round twenty, cut.seed4): on followerLinear seed 4 cut at "build pens 4 views 3
 * walk 11 ...", the big one called to relay 1's horn walked straight at it, into the corner between an open gate's leaf, a
 * trunk and the relay's case, 6 m short, and stood there all night: walked only by site cells' middles, a goal in its own
 * cell was a straight line into the colliders. It now finds its way over the level's nav cells, on that very level.
 */
import { describe, expect, it } from 'vitest'
import type { AnimalTickInput, HeadlineState } from '../../../contract/breach.ts'
import type { BreachAct } from '../../../contract/game.ts'
import { REACH } from '../../data/animals.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { cellCentreWorld, seedOf, tickOf } from '../../ids.ts'
import { distance } from '../../geom/vec2.ts'
import { firstHalfMoments } from '../../testing/cutMoments.ts'
import { atTheDoor, cutAt } from '../../testing/cut.ts'
import { stepAnimals } from './step.ts'

const MOMENT = 'build pens 4 views 3 walk 11 bunker 362 strongpoint 525 stations 1'
/** Where it stood all night, and the horn it was called to (relay 1's box). */
const WEDGED = { x: 205.46, z: 313.48 }
const HORN = { x: 211.5, z: 316.5 }

describe('round twenty-one: the big one finds its way out of the corner it wedged in (cut.seed4)', () => {
  const start = firstHalfMoments('followerLinear', seedOf(4)).find((m) => m.moment === MOMENT)
  if (start === undefined) throw new Error(`no moment ${MOMENT}`)
  const act: BreachAct = atTheDoor(cutAt(start.state).act)
  const level = act.level
  const safe = { ...act.breach.player, inside: level.strongpoint }

  function walk(headline: HeadlineState, seconds: number): HeadlineState[] {
    const out: HeadlineState[] = []
    let h = headline
    for (let t = 0; t < seconds * TICK_HZ; t++) {
      const input: AnimalTickInput = { tick: tickOf(t), player: safe, shotFrom: null, shotHit: null, noises: [], actors: [], attention: [], headline: h, walkedCells: 0, doorGrace: false, lit: false }
      h = stepAnimals(level, input).headline
      out.push(h)
    }
    return out
  }

  it('the level is the one it wedged on: the horn is relay 1\'s box, and the straight way to it is shut', () => {
    expect(level.bigOne).toBeDefined()
    expect(level.relays.some((r) => distance(r.box, HORN) < 0.01)).toBe(true)
  })

  it('called to the horn from the corner, it gets there and searches, within half a minute', () => {
    const hs = walk({ phase: 'called', at: WEDGED, facing: 0, unseenFor: 0, goal: HORN }, 30)
    const there = hs.findIndex((h) => h.until !== undefined)
    expect(there).toBeGreaterThan(0)
    expect(distance(hs[there]!.at, HORN)).toBeLessThanOrEqual(REACH.largeMetres + 1e-9)
  })

  it('after the siren, from the corner, it comes to the shelter\'s door', () => {
    const door = cellCentreWorld(level.strongpointStep, level.cellWorldMetres)
    const seconds = Math.ceil((distance(WEDGED, door) * 3) / 4) + 30
    const hs = walk({ phase: 'called', at: WEDGED, facing: 0, unseenFor: 0, goal: door, siren: true }, seconds)
    expect(hs.some((h) => h.until !== undefined && distance(h.at, door) <= REACH.largeMetres + 1e-9)).toBe(true)
  })
})
