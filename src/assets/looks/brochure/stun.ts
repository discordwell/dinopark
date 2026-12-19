import type { AssetInstance } from '../../../contract/assets.ts'
import type { Vec3 } from '../../../contract/view.ts'
import { clamp } from './motion.ts'
import { apex, riseSeconds, saveBeats, stageAt, windUp, type Key } from './save.ts'

export const stunBeats = saveBeats.saveApex
const { meet, down } = stunBeats
export const breathSeconds = 2.5
export function stunLengths(walk: number, run: number) {
  return { stunFall: windUp + down, stunHold: breathSeconds, stunRise: riseSeconds,
    hurtWalk: walk * 1.35, hurtRun: run * 1.32 }
}

// A double breath of effort, with one side trailing the chest.
// Zero displacement and velocity at either end, including a seek.
export function breath(seconds: number) {
  const a = 2 * Math.PI * (seconds % breathSeconds) / breathSeconds
  return (1 - Math.cos(a)) * (0.5 + 0.17 * Math.sin(a))
}

const front: Key[] = [
  ...apex.guard.slice(0, 5),
  [1.48, -1.68, 4.14, 2.17], [1.93, -2.54, 3.87, 1.84],
  [2.16, -2.73, 3.83, 1.79], [down, -2.78, 3.83, 1.74],
]
const side: Key[] = [
  ...apex.guard.slice(0, 3), [1.07, -1.24, 4.4, 1.86], [meet, -0.76, 4.57, 1.8],
  [1.49, -1.14, 4.37, 2.25], [1.87, -2.02, 4.08, 3.05],
  [2.18, -2.24, 4.02, 3.66], [down, -2.26, 4.02, 3.69],
]
const horn: Key[] = [
  [-windUp, 0, 7.92, 0], [0, 0, 5.54, 0], [0.21, 0.17, 5.69, 0],
  [0.8, 1.39, 7.96, -0.48], [1.07, 1.56, 8.02, -0.5],
  [meet, 1.36, 7.16, -0.51], [1.58, 1.13, 7.02, -0.6],
  [2.29, 2.06, 7.29, -0.9], [down, 2.12, 7.31, -0.93],
]
const spikes: Key[] = [
  [-windUp, -0.13, 6.95, 0], [0, 0, 5.37, 0], [0.21, 0.16, 5.4, 0],
  [0.8, 1.75, 6.16, 0.94], [1.07, 2.04, 6.41, 1.13],
  [meet, 2.09, 6.14, 1.29], [1.56, 1.83, 6.28, 1.57],
  [2.27, 1.05, 6.55, 1.42], [down, 1.02, 6.58, 1.39],
]
const stamp: Key[] = [
  [-windUp, 0, 9.46, 0], [0, 0, 8.18, 0], [0.21, 0.11, 8.01, 0],
  [0.8, 0.74, 7.92, -0.16], [1.07, 0.78, 7.87, -0.18],
  [meet, 0.85, 7.45, -0.16], [1.56, 0.84, 7.24, -0.16],
  [2.37, 1.38, 7.65, -0.14], [down, 1.42, 7.69, -0.14],
]

// Left, right, ahead, behind, headroom. Include the complete recovery.
export const stunTracks = {
  'animal.triceratops': { keys: horn, man: 'thrown', clearance: [7.3, 5.5, 12.3, 0, 4.1] },
  'animal.stegosaurus': { keys: spikes, man: 'trampled', clearance: [7.6, 5.5, 11.5, 0, 4.8] },
  'animal.diplodocus': { keys: stamp, man: 'trampled', clearance: [7.6, 5.6, 22, 0, 8] },
  'animal.apex': { keys: apex.hunter, man: 'thrown', clearance: [7.3, 7.8, 16.2, 0, 6.4] },
} as const
export type LargeAnimal = keyof typeof stunTracks
export const hurtSpeed = {
  'animal.triceratops': { walk: 0.9, run: 4.8 },
  'animal.stegosaurus': { walk: 0.9, run: 2.1 },
  'animal.diplodocus': { walk: 0.9, run: 1.5 },
  'animal.apex': { walk: 0.9, run: 3 },
} as const

/** As stageSave, in shot seconds. The first true result hands the animal
 * back at hurtWalk(0). Keep the man and stain frozen from then on. */
export function stageStun(
  guard: AssetInstance, animal: AssetInstance, species: LargeAnimal,
  mark: Vec3, yaw: number, seconds: number, mirror = false, stain?: AssetInstance, hold = 20,
) {
  const { keys, man } = stunTracks[species]
  const frontal = man === 'thrown', path = frontal ? front : side
  const t = Math.max(-windUp, Math.min(down, seconds))
  const { place, spread } = stageAt(mark, yaw, t, mirror, man, down)
  const flight = frontal ? 0.71 : 0.54
  const air = clamp((t - meet) / flight)
  place(guard, path, 4.905 * flight ** 2 * air * (1 - air))
  if (stain) spread(stain, path)
  const rest = seconds - down
  const rise = rest - Math.max(0, hold)
  // Fit whole breaths even if simulation changes the duration of the hold.
  if (rest <= 0) place(animal, keys, 0, 'stunFall')
  else if (rise < 0) place(animal, keys, 0, 'stunHold',
    rest / hold * Math.max(1, Math.round(hold / breathSeconds)) * breathSeconds)
  else place(animal, keys, 0, 'stunRise', Math.min(rise, riseSeconds))
  return rise >= riseSeconds
}
