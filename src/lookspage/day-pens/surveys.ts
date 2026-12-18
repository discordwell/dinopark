// All 252 seeds of every unreserved survey. No renderer or browser.
import { strict as assert } from 'node:assert'
import type { Mesh } from 'three'
import { SPECIES } from '../../core/data/species.ts'
import { exhibitPieces } from '../../assets/looks/brochure/exhibits.ts'
import exhibit from '../../assets/looks/brochure/assets/ground.exhibit.ts'
import { residents } from '../exhibits/views.ts'

for (const species of residents) {
  const span = species === 'compy' ? 72 : 24 * SPECIES[species].builder.side
  let faces = 0,
    seed = 0,
    stencil = 0
  for (let id = 0; id < 252; id++) {
    const e = exhibitPieces(species, { x: 0, z: 0, span }, id)[0]!
    const a = exhibit.make(e.variant)
    const g = (a.root as Mesh).geometry
    const n = g.getAttribute('position').count / 3
    if (n > faces) {
      faces = n
      seed = id
    }
    stencil = Math.max(stencil, g.userData.casts / 3)
    g.computeBoundingBox()
    const { min, max } = g.boundingBox!
    assert(Math.max(-min.x, -min.z, max.x, max.z) <= 12.00001, species + ' ' + id)
    a.dispose()
  }
  console.log(species, faces, seed, stencil)
  assert(faces <= 9008 && stencil <= 420)
}
