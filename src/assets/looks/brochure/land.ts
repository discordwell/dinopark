import type { EntityView } from '../../../contract/view.ts'

// Dimensions are cell counts, as for vergeTiles. The two survey axes
// and the hall's centre column fit in six bits each. No hall means no bridge.
export function coastPiece(width: number, depth: number, gate = -1): EntityView {
  if (![width, depth].every(n => Number.isInteger(n) && n > 0 && n < 64) ||
      !Number.isInteger(gate) || gate < -1 || gate + 1 >= width)
    throw RangeError('Invalid coastal site or entrance')
  const variant = (width << 12) | (depth << 6) | (gate + 1)
  return {
    key: 'coast:' + variant, asset: 'ground.coast', variant,
    at: { x: 12 * width, y: -1, z: 12 * depth }, facing: 0,
    scale: 1, length: null, clip: null, clipTime: 0, tint: 'none',
  }
}

export function survey(variant: number) {
  const w = (variant >> 12) & 63, d = (variant >> 6) & 63
  const hall = variant & 63
  if (variant < 0 || !w || !d || hall >= w) return { w: 144, d: 96, x: -72 }
  return { w: 12 * w, d: 12 * d, x: hall ? hall * 24 - 12 * w : null }
}
