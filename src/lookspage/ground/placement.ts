import * as T from 'three'
import { scrubPieces, coastPiece, groundFields, lookStock } from '../../assets/looks/brochure/index.ts'
import { createEntityLayer } from '../../game/render/entities.ts'
import { walkLife, besideLife } from '../../game/builder/walkLife.ts'
import { cellAt } from '../../core/ids.ts'
import type { Park } from '../land/parks.ts'

export function placeGround(scene: T.Scene, p: Park) {
  const { width, height } = p.site
  lookStock('builder').setGround(groundFields(width, height, p.frame.entities))
  // Reproduce the wayIn change without modifying the game. Keep only
  // the gate aprons, substituting the surveyed coast in the same layer.
  const hall = p.frame.entities.find((e) => e.key === 'building:visitorCenter')!
  const coast = coastPiece(width, height, hall.at.x / 24 - 1, p.frame.entities)
  scene.traverse((o) => {
    if (
      o.name === 'ground.verge' &&
      !(o.position.z === height * 24 + 12 && Math.abs(o.position.x - hall.at.x) === 12)
    )
      o.visible = false
    if (o.name === 'ground.coast') o.visible = false
  })
  const shelf = new T.Group()
  scene.add(shelf)
  const meadow = p.frame.meadow
  const clear = new Set(meadow?.clear)
  const scrub = meadow
    ? besideLife(
        scrubPieces(width, height, meadow.seed, (i, j) => clear.has(cellAt(i, j)!)),
        walkLife(p.site, meadow).day,
      )
    : []
  createEntityLayer(shelf, { shareStill: true, instanced: new Set(['plant.meadow']), patchMetres: 100000 }).sync([
    coast,
    ...scrub,
  ])
}
