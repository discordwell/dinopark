import { random } from './ink.ts'
import type { EntityView } from '../../../contract/view.ts'

// Dimensions are cell counts, as for vergeTiles. The two survey axes
// and the hall's centre column fit in six bits each. No hall means no bridge.
export function coastPiece(width: number, depth: number, gate = -1): EntityView {
  if (
    ![width, depth].every((n) => Number.isInteger(n) && n > 0 && n < 64) ||
    !Number.isInteger(gate) ||
    gate < -1 ||
    gate + 1 >= width
  )
    throw RangeError('Invalid coastal site or entrance')
  const variant = (width << 12) | (depth << 6) | (gate + 1)
  return {
    key: 'coast:' + variant,
    asset: 'ground.coast',
    variant,
    at: { x: 12 * width, y: -1, z: 12 * depth },
    facing: 0,
    scale: 1,
    length: null,
    clip: null,
    clipTime: 0,
    tint: 'none',
  }
}

export function survey(variant: number) {
  const w = (variant >> 12) & 63,
    d = (variant >> 6) & 63
  const hall = variant & 63
  if (variant < 0 || !w || !d || hall >= w) return { w: 144, d: 96, x: -72 }
  return { w: 12 * w, d: 12 * d, x: hall ? hall * 24 - 12 * w : null }
}

/** Reuse the same occupancy test by day and night. All pieces stay in
 * their own 24 m cell even after turning. Removed cells never re-seed others. */
export function meadowPieces(
  width: number,
  depth: number,
  seed: number,
  clear: (column: number, row: number) => boolean,
): EntityView[] {
  const out: EntityView[] = []
  for (let j = 0; j < depth; j++)
    for (let i = 0; i < width; i++) {
      if (!clear(i, j)) continue
      const r = random(seed ^ Math.imul(i + 1, 0x85ebca6b) ^ Math.imul(j + 1, 0xc2b2ae35))
      const drift = Math.sin(0.74 * i + 1.1 * j + 0.79 * Math.sin(j)) + 0.56 * Math.cos(0.93 * j - 0.7 * i)
      if (r() > 0.27 + 0.27 * drift) continue
      const variant = r() < 0.12 ? 3 : Math.floor(r() * 3)
      out.push({
        key: 'meadow:drift:' + i + ':' + j + ':' + variant,
        asset: 'plant.meadow',
        variant,
        at: { x: 12 + 24 * i + 3 * (r() - 0.5), z: 12 + 24 * j + 3 * (r() - 0.5), y: 0 },
        facing: r() * Math.PI * 2,
        scale: 1,
        length: null,
        clip: null,
        clipTime: 0,
        tint: 'none',
      })
    }
  return out
}

/** Pass the surviving forest floors (after removing penned cells), ridges
 * and river, or the whole plan. Only land tiles get new variant bits. */
export function landForms(entities: readonly EntityView[]): EntityView[] {
  const woods = new Set(entities.filter((e) => e.asset === 'ground.forest').map((e) => e.at.x + ',' + e.at.z))
  return entities.map((e) => {
    const { x, z } = e.at
    const col = Math.floor(x / 24),
      row = Math.floor(z / 24)
    if (e.asset === 'ground.forest') {
      const mask =
        Number(woods.has(x + ',' + (z - 24))) +
        2 * Number(woods.has(x + 24 + ',' + z)) +
        4 * Number(woods.has(x + ',' + (z + 24))) +
        8 * Number(woods.has(x - 24 + ',' + z))
      return { ...e, variant: mask }
    }
    if (e.asset !== 'ground.ridge' && e.asset !== 'ground.water') return e
    const form = e.asset === 'ground.water' ? (col * 3 + row) & 7 : Math.abs(Math.floor(col * 0.43 + row * 1.47)) % 3
    return { ...e, variant: ((e.variant ?? 0) & 15) + 16 * form }
  })
}
