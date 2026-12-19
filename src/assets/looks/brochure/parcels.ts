import type { EntityView } from '../../../contract/view.ts'

export function fieldVariant(width: number, depth: number) {
  if (!Number.isInteger(width) || width < 3 || width > 6 || !Number.isInteger(depth) || depth < 1 || depth > 63)
    throw RangeError('Expected a 3–6 by 1–63 field')
  return depth * 4 + width - 3
}

/** Low corner and sides in cells. Leave out the board when this plot is not on offer. */
export function salePieces(i: number, j: number, width: number, depth: number, state: 'field' | 'sale' | 'bought') {
  const variant = fieldVariant(width, depth)
  const at = { x: 24 * i + 12 * width, y: 0, z: 24 * j + 12 * depth }
  const key = 'field:' + i + ':' + j
  const field: EntityView = {
    key,
    at,
    asset: 'ground.field',
    variant,
    scale: 1,
    facing: 0,
    length: null,
    clip: null,
    clipTime: 0,
    tint: 'none',
  }
  const pieces = state === 'bought' ? [] : [field]
  if (state !== 'field')
    pieces.push({
      ...field,
      key: key + ':board',
      asset: 'prop.sign.sale',
      clip: 'idle',
      at: { ...at, y: 0.07 },
      variant: state === 'bought' ? 1 : 0,
    })
  return pieces
}

/** Full outer survey INCLUDING both plots. Gate is the west column of the hall. */
export function suburbPiece(width: number, depth: number, gate: number): EntityView {
  if (
    ![width, depth, gate].every(Number.isInteger) ||
    width < 2 ||
    width > 63 ||
    depth < 1 ||
    depth > 63 ||
    gate < 0 ||
    gate + 1 >= width
  )
    throw RangeError('Invalid zoo survey')
  const variant = (width << 12) | (depth << 6) | (gate + 1)
  return {
    key: 'suburb:' + variant,
    at: { x: 12 * width, y: 0, z: 12 * depth },
    asset: 'ground.suburb',
    variant,
    scale: 1,
    facing: 0,
    length: null,
    clip: null,
    clipTime: 0,
    tint: 'none',
  }
}
