import type { Group, Mesh } from 'three'
import { ease } from './motion.ts'
import type { LargeAnimal } from './stun.ts'

export const recoilSeconds = 0.4

// Pull the breast back over the rear axle. The head carried by it snaps
// up, the tail reacts late. Allow a frame either side of the peak at
// low display rates. No sideways aim here, even on the long neck.
export function recoil(t: number) {
  const brace = ease(t / .08) - ease((t - .13) / .17)
  const catchStep = ease((t - .18) / .11) - ease((t - .29) / .11)
  const lash = ease((t - .04) / .1) - ease((t - .15) / .25)
  return { kick: brace - .18 * catchStep, lash }
}

export function recoilHerd(
  species: Exclude<LargeAnimal, 'animal.apex'>, t: number, height: number,
  trunk: Group, neck: Mesh, head: Mesh, tail: Mesh,
) {
  const { kick, lash } = recoil(t)
  const long = species === 'animal.diplodocus'
  const plates = species === 'animal.stegosaurus'
  trunk.position.z -= .125 * height * kick
  trunk.rotation.x -= (long ? .075 : .125) * kick
  neck.rotation.x -= (long ? .19 : plates ? .45 : .27) * kick
  head.rotation.x -= (long ? .22 : .17) * kick
  tail.rotation.x += (plates ? .63 : long ? .19 : .38) * lash
}
