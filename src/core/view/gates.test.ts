import { describe, expect, it } from 'vitest'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { gateInside } from '../../level/geometry.ts'
import { cellX, cellY } from '../ids.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { breachScenery } from './firstPersonView.ts'

// Round eleven, from gameplay's check of every collider against what the night draws (src/level/drawn.test.ts):
// a loose pen's gate was drawn on the ring cell nearest the walk while its leaves collide at the park's own gate,
// so on compact pen 3 the leaves stood on the east fence beside the first rifle's station, drawn nowhere.
describe('a pen gate is drawn where it collides', () => {
  it.each(REFERENCE_PARK_NAMES)('every pen of %s has its gate on the fence step the rules give it', (name) => {
    const { level, park } = atTheDoor(cutAt(buildReferencePark(name)).act)
    const m = level.cellWorldMetres
    const entities = breachScenery(level, park).entities
    for (const pen of park.pens) {
      const { inside, outside } = gateInside(park, pen)
      const gate = entities.find((e) => e.key === `pen:${pen.id}:gate`)
      expect(gate, `pen ${pen.id}`).toBeDefined()
      expect(gate!.at.x).toBeCloseTo(((cellX(inside) + cellX(outside)) / 2 + 0.5) * m, 3)
      expect(gate!.at.z).toBeCloseTo(((cellY(inside) + cellY(outside)) / 2 + 0.5) * m, 3)
    }
  })
})
