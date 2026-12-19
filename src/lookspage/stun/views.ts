import { riseSeconds } from '../../assets/looks/brochure/save.ts'
import { stunBeats, type LargeAnimal } from '../../assets/looks/brochure/stun.ts'

export const views = {
  horns: 'animal.triceratops', spikes: 'animal.stegosaurus', stamp: 'animal.diplodocus', apex: 'animal.apex',
  hands: 'hands',
} satisfies Record<string, LargeAnimal | 'hands'>
export type View = typeof views[keyof typeof views]
export const { meet, down, again } = stunBeats
export const stand = down + 20 + riseSeconds
export const hold = down + 11.1
export const actions = ['idle', 'walk', 'aim', 'fire'] as const
export const frames = [
  -0.5, 0, 0.425, again, meet, meet + 0.28, 2.17, down,
  hold, down + 21.95, stand + 0.79, hold,
]
export const handFrames = [0.6, 1.36, 2, 3.046, 4.6, 5.36, 6, 7.046, 8, 8.075, 8.21, 8.38]
