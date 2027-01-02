/** Where the hunters of a zone stand that he comes to by road (animals/prowlRounds.ts): on its own side of its gate, where they can come to him and he to them. */
import { expect, it } from 'vitest'
import { LEG_GATE } from '../data/journey.ts'
import { add, distance, forward, scale, type Spot, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { fitOf, openNear, reached } from '../ground/ways.ts'
import { kindOf } from '../data/areas.ts'
import { inOrder } from '../areas/state.ts'
import { cellCentreWorld } from '../ids.ts'
import { isleWith, legTo, untilSeen } from '../testing/isleWith.ts'
import { reachOf } from '../testing/landReach.ts'

// Newcomers B and C, 2027-01-02: in five of the eleven zones they came to by a road hunters ate and slept in the walled yard behind the shut gate, in B's zoo and C's woods all of them, and nobody got to anybody.
it('are none of them in the walled yard behind its shut gate', () => {
  let asked = 0
  untilSeen(5, (n) => {
    const isle = isleWith((i) => inOrder(i).length >= 4, 14, n)
    for (const { id } of inOrder(isle).filter((a) => kindOf(a.id) !== 'landing').slice(0, 3)) {
      if (asked > 0) return
      const { level } = legTo(isle, id), { gate } = level.way!.town, on = (p: Vec2): Spot => ({ ...p, y: groundAt(level, p) }), inside = on(add(gate.at, scale(forward(gate.yaw), LEG_GATE.inMetres)))
      const from = (at: Spot, fit: 'small' | 'big'): Uint8Array => reached(level, { fit, bounds: true }, at)
      // A zone this asks something of: from the middle of its gate's own square one gets into the yard alone.
      if (openNear(level, 'small', inside, 1, from(on(cellCentreWorld(level.door, level.cellWorldMetres)), 'small')) !== null) continue
      const free = level.prowl!.rounds.filter((r) => r.pen === undefined), his = reachOf(level)
      if (free.length < 2) continue
      asked++
      for (const r of free) {
        const fit = fitOf(level.packs.find((p) => p.id === r.pack)!.species) as 'small' | 'big', name = `island ${isle.seed}, ${id}: pair ${r.pack}, ${distance(r.home, gate.at).toFixed(0)} m from the gate`
        // One that walks a round is where its places are, and else where it eats or sleeps.
        for (const at of r.places.length > 0 ? r.places.map((p) => p.at) : [r.home]) {
          expect(openNear(level, fit, on(at), 3, from(inside, fit)), `${name}, comes out to him`).not.toBeNull()
          expect(his.reaches(on(at), 3), `${name}, he comes to it`).toBe(true)
        }
      }
    }
  }, () => asked > 0, 'a zone whose gate stands so, and two pairs in it', 12)
}, 120_000)
