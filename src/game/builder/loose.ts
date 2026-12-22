/**
 * The animal out of its pen as the plan draws it: under a key of its own, so nothing walks it back inside its fence, and
 * still the same animal: its size on the plan and the coat the player gave it are its pen's own (whole-3 painted
 * Marigold yellow, and the one the siren showed outside was "teal again and tiny"; whole-4: "as small as an umbrella").
 */
import type { EntityView } from '../../contract/view.ts'

const OF_PEN = /^pen:(\d+):(?:animal|loose)$/

/** The animal of pen `pen` out at a place, walking off. */
export const looseAnimal = (e: EntityView, pen: number, at: { readonly x: number; readonly z: number; readonly facing: number }): EntityView =>
  ({ ...e, key: `pen:${pen}:loose`, at: { x: at.x, y: e.at.y, z: at.z }, facing: at.facing, clip: 'walk' })

/** The key an animal has in its pen, whether it is in it or out: what its coat and its size go by. Any other key as it is. */
export function animalKey(key: string): string {
  const m = OF_PEN.exec(key)
  return m ? `pen:${m[1]}:animal` : key
}
