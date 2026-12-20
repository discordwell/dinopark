/** Unit `park`. Rule 2: the map seed draws the site. */
import type { Terrain } from '../../contract/park.ts'
import { SITE, TERRAIN } from '../data/scale.ts'
import { cellAt } from '../ids.ts'
import { createRng, type Rng } from '../rng.ts'
import * as exact from '../geom/exactMath.ts'

const between = (rng: Rng, min: number, max: number): number => min + rng.int(max - min + 1)

/**
 * r2: SITE.width x SITE.height cells; one river, two ridges and four forest patches, drawn from
 * `createRng(mapSeed)`. The south row stays dry so the visitor center always fits.
 */
export function generateTerrain(mapSeed: number): Terrain[] {
  const terrain: Terrain[] = Array.from({ length: SITE.width * SITE.height }, () => 'open')
  const root = createRng(mapSeed)
  const lastWetRow = SITE.height - 1 - TERRAIN.drySouthRows
  const riverMax = Math.min(TERRAIN.riverMaxRow, lastWetRow)
  const set = (x: number, y: number, t: Terrain): void => {
    const cell = cellAt(x, y)
    if (cell === null || terrain[cell] === 'water') return
    if (t === 'water' && y > lastWetRow) return
    terrain[cell] = t
  }

  for (let r = 0; r < TERRAIN.rivers; r++) {
    const rng = root.fork(`river:${r}`)
    let y = between(rng, TERRAIN.riverMinRow, riverMax)
    for (let x = 0; x < SITE.width; x++) {
      set(x, y, 'water')
      if (rng.next() < TERRAIN.riverBendChance) {
        const next = Math.min(riverMax, Math.max(TERRAIN.riverMinRow, y + (rng.next() < 0.5 ? -1 : 1)))
        // A bend fills the cell it turns through, so the river stays one joined line.
        set(x, next, 'water')
        y = next
      }
    }
  }

  for (let r = 0; r < TERRAIN.ridges; r++) {
    const rng = root.fork(`ridge:${r}`)
    const length = between(rng, TERRAIN.ridgeMinCells, TERRAIN.ridgeMaxCells)
    const across = rng.next() < 0.5
    const x0 = between(rng, 0, SITE.width - (across ? length : 1))
    const y0 = between(rng, riverMax + 1, SITE.height - (across ? 1 : length))
    for (let k = 0; k < length; k++) set(across ? x0 + k : x0, across ? y0 : y0 + k, 'ridge')
  }

  for (let r = 0; r < TERRAIN.forests; r++) {
    const rng = root.fork(`forest:${r}`)
    const radius = TERRAIN.forestMinRadius + rng.next() * (TERRAIN.forestMaxRadius - TERRAIN.forestMinRadius)
    const cx = between(rng, 0, SITE.width - 1)
    const cy = between(rng, riverMax + 1, SITE.height - 1)
    const reach = Math.ceil(radius)
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const cell = cellAt(cx + dx, cy + dy)
        if (cell !== null && exact.hypot2(dx, dy) <= radius && terrain[cell] === 'open') terrain[cell] = 'forest'
      }
    }
  }
  return terrain
}
