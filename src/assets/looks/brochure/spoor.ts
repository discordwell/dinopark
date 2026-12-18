import type { EntityView, Vec3 } from '../../../contract/view.ts'
import type { SpeciesId } from '../../../contract/park.ts'

const signs: Partial<Record<SpeciesId, number>> = {
  tyrannosaurus: 0,
  velociraptor: 1,
  triceratops: 2,
  stegosaurus: 3,
}

/** A single still at a failed bay, never across the moving gate. +Z out.
 * Ground Y is the finished surface. The kill and signs lie just outside. */
export function spoorPieces(
  key: string,
  species: SpeciesId,
  breakAt: Vec3,
  facing: number,
  clear: (at: Vec3, radius: number) => boolean = () => true,
): EntityView[] {
  const variant = signs[species]
  if (variant === undefined) return []
  const reach = variant === 2 ? 0 : variant === 0 ? 2.4 : 3.3
  const at = {
    x: breakAt.x + reach * Math.sin(facing),
    y: breakAt.y + 0.021,
    z: breakAt.z + reach * Math.cos(facing),
  }
  if (!clear(at, variant === 0 ? 3 : 3.6)) return []
  return [
    {
      asset: 'prop.spoor',
      key: 'spoor:' + key,
      at,
      facing,
      variant,
      length: null,
      scale: 1,
      clip: null,
      clipTime: 0,
      tint: 'none',
    },
  ]
}
