import type { EntityView } from '../../../contract/view.ts'

export function fieldVariant(width: number, depth: number) {
  if (!Number.isInteger(width) || width < 3 || width > 6 ||
      !Number.isInteger(depth) || depth < 1 || depth > 63) throw RangeError('Expected a 3–6 by 1–63 field')
  return depth * 4 + width - 3
}

/** Low corner and sides in cells. Leave out the board when this plot is not on offer. */
export function salePieces(i: number, j: number, width: number, depth: number, state: 'field' | 'sale' | 'bought') {
  const variant = fieldVariant(width, depth)
  const at = { x: 24 * i + 12 * width, y: 0, z: 24 * j + 12 * depth }
  const key = 'field:' + i + ':' + j
  const field: EntityView = { key, at, asset: 'ground.field', variant, scale: 1,
    facing: 0, length: null, clip: null, clipTime: 0, tint: 'none' }
  const pieces = state === 'bought' ? [] : [field]
  if (state !== 'field') pieces.push({ ...field, key: key + ':board', asset: 'prop.sign.sale', clip: 'idle',
    at: { ...at, y: .07 }, variant: state === 'bought' ? 1 : 0 })
  return pieces
}
