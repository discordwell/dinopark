import { coastPiece, landForms, meadowPieces } from '../../assets/looks/brochure/land.ts'
import type { Park } from './parks.ts'

export function land(p: Park, gate: number) {
  const { width, height } = p.site
  const entities = landForms(p.frame.entities.filter((e) => !e.key.startsWith('surround:')))
  entities.push(coastPiece(width, height, gate))
  const flowers = meadowPieces(width, height, p.seed, (i, j) =>
    entities.every((e) => {
      if (e.asset === 'ground.park' || e.asset === 'ground.coast' || e.asset.startsWith('plant.')) return true
      const half = e.asset === 'ground.pen' ? e.length! / 2 : e.asset.startsWith('building.') ? 24 : 10
      return Math.max(Math.abs(e.at.x - 24 * i - 12), Math.abs(e.at.z - 24 * j - 12)) >= half + 11
    }),
  )
  return { entities, flowers }
}
