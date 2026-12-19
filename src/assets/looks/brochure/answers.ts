import type { Group, Mesh } from 'three'
import { tau } from './ink.ts'
import { ease, step } from './motion.ts'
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
  trunk.position.z -= .151 * height * kick
  trunk.rotation.x -= (long ? .075 : .125) * kick
  neck.rotation.x -= (long ? .082 : plates ? .52 : .33) * kick
  head.rotation.x -= (long ? .22 : .17) * kick
  tail.rotation.x += (plates ? .81 : long ? .28 : .51) * lash
}

// Minus X touches down on the beat and sheds the load early. Settle
// heavily on the sound side, hitch the bad knee up and let the toes hang.
// These speeds are for retreat. The old guard recovery is independent.
export function breakdown(cycle: number) {
  const a = cycle * tau
  const buckle = (.5 + .5 * Math.cos(a - .76)) ** 5
  const hitch = (.5 - .5 * Math.cos(a - .42)) ** 2
  return { buckle, hitch, sway: Math.sin(a - .33) }
}

export function limpFoot(cycle: number, side: number, distance: number, fast = false, front = false) {
  const weak = side < 0 && !front
  const plant = front ? (side < 0 ? .2 : .71) : side < 0 ? 0 : fast ? .34 : .29
  const contact = front ? .65 : weak ? (fast ? .28 : .34) : fast ? .56 : .74
  const u = cycle - plant - Math.floor(cycle - plant)
  const { swing, lift } = step(u, contact)
  return { weak, lift, reach: distance * (contact / 2 - u + ease(swing)) }
}

export function limpHerd(
  species: Exclude<LargeAnimal, 'animal.apex'>, cycle: number, h: number,
  trunk: Group, neck: Mesh, head: Mesh, tail: Mesh,
) {
  const { buckle, hitch, sway } = breakdown(cycle)
  const long = species === 'animal.diplodocus'
  const plates = species === 'animal.stegosaurus'
  trunk.position.set(h * (.112 * hitch - .083 * buckle), h * (.938 - .107 * buckle + .024 * hitch), 0)
  trunk.rotation.set(.028 + .05 * buckle, -.056 * sway, .174 * buckle - .151 * hitch)
  if (long) return // The two flexible spines follow the hip in the species cut.
  neck.rotation.set(plates ? .127 - .05 * buckle - .14 * hitch : .21 - .052 * buckle - .165 * hitch, .11 * sway, 0)
  head.rotation.set(plates ? .075 : .09, .06 * sway, -.143 * hitch)
  tail.rotation.set((plates ? -.07 : -.17) + .27 * buckle - .12 * hitch, .12 + .65 * hitch, .17 * sway)
}
