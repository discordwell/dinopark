import type { AssetInstance } from '../../../contract/assets.ts'
import type { Vec3 } from '../../../contract/view.ts'
import { GUARD_SCENE } from '../../../core/data/look.ts'
import { clamp } from './motion.ts'
import { apex, riseSeconds, saveBeats, stageAt, windUp, type Key } from './save.ts'

// Only these cues are common. The final plant and drive depend on the blow.
const { meet, down, again } = saveBeats.saveApex
export const stunBeats = { meet, down, again } as const
export const breathSeconds = 2.5
export function stunLengths(walk: number, run: number) {
  return { stunFall: windUp + down, stunHold: breathSeconds, stunRise: riseSeconds,
    hurtWalk: walk * 1.35, hurtRun: run * 1.32 }
}

// Fast intake, slower release.
// Zero displacement and velocity at either end, including a seek.
export function breath(seconds: number) {
  const a = 2 * Math.PI * (seconds % breathSeconds) / breathSeconds
  return (1 - Math.cos(a)) * (0.5 + 0.17 * Math.sin(a))
}

const front: Key[] = [
  ...apex.guard.slice(0, 2), [0.8, -1.64, 4.26, 2.13], [1.16, -0.82, 4.65, 2.18],
  [meet, -0.66, 4.72, 2.25], [1.48, -0.9, 4.66, 2.17],
  [1.93, -1.68, 4.51, 2.08], [2.16, -1.83, 4.49, 2.04], [down, -1.87, 4.49, 2.02],
]
// On the right the rifle fills the lower quarter of the view. Send
// the throw diagonally away, clear of the horn and rear sight.
const rightHorn: Key[] = [
  ...front.slice(0,5), [1.48,-1.12,5.4,2.31], [1.93,-3.41,7.59,2.37],
  [2.16,-3.78,7.91,2.38], [down,-3.81,7.96,2.38],
]
const sickle: Key[] = [
  [-windUp,-.14,2.68,-.09], [0,.035,2.24,-.08], [.16,.035,2.25,-.08],
  [.54,1.12,3.12,-1.63], [.8,1.61,4.39,-1.72], [.98,1.56,4.96,-1.36],
  [meet,.62,5.08,-1.34], [1.68,.33,5.12,-1.48], [2.17,.49,5.59,-1.45],
  [down,.63,5.84,-1.45],
]
// The pack still takes its original three paths. Only an alpha uses this
// track, including the guard's second shot and the bodily throw.
export const raptorStun = { keys: sickle, man: 'thrown', clearance: [7.3,3.4,7,0,2.9] } as const
const side: Key[] = [
  ...apex.guard.slice(0, 3), [1.07, -1.24, 4.4, 1.86], [meet, -0.76, 4.57, 1.8],
  [1.49, -1.09, 4.5, 2.31], [1.87, -1.74, 4.45, 3.76],
  [2.18, -1.92, 4.44, 4.31], [down, -1.95, 4.44, 4.35],
]
const horn: Key[] = [
  [-windUp, 0, 7.92, 0], [0, 0, 5.54, 0], [0.21, 0.17, 5.69, 0],
  [0.8, 1.94, 8.34, -0.48], [1.07, 2.29, 8.52, -0.5],
  [meet, 2.12, 7.66, -0.51], [1.58, 1.72, 7.43, -0.6],
  [2.29, 2.06, 7.29, -0.9], [down, ...GUARD_SCENE.stunDown['animal.triceratops']],
]
// Match the guard's two final strides. Keep the original bite at his
// collar but leave space on the entry side for the thrown body.
const jaws: Key[] = [
  ...apex.hunter.slice(0, 3), [0.81, 2.24, 9.66, -0.46], [1.07, 2.57, 9.68, -0.56],
  [meet, 2.41, 9.05, -0.59], [1.71, 1.97, 8.54, -0.62], ...apex.hunter.slice(-2),
]
const spikes: Key[] = [
  [-windUp, -0.13, 6.95, 0], [0, 0, 5.37, 0], [0.21, 0.16, 5.4, 0],
  [0.8, 1.75, 6.16, 0.94], [1.07, 2.04, 6.41, 1.13],
  [meet, 2.33, 6.27, 1.29], [1.56, 1.83, 6.3, 1.57],
  [2.27, 0.54, 7.12, 1.49], [down, ...GUARD_SCENE.stunDown['animal.stegosaurus']],
]
const stamp: Key[] = [
  [-windUp, 0, 9.46, 0], [0, 0, 8.18, 0], [0.21, 0.11, 8.01, 0],
  [0.8, 0.74, 7.92, -0.16], [1.07, 0.78, 7.87, -0.18],
  [meet, 0.85, 7.45, -0.16], [1.56, 0.84, 7.24, -0.16],
  [2.37, 0.93, 7.93, -0.14], [down, ...GUARD_SCENE.stunDown['animal.diplodocus']],
]

// Left, right, ahead, behind, headroom. Include the complete recovery.
// The four established boxes and down poses come from GUARD_SCENE in src/core/data/look.ts.
const { stunClearance } = GUARD_SCENE
export const stunTracks = {
  'animal.triceratops': { keys: horn, man: 'thrown', clearance: stunClearance['animal.triceratops'] },
  'animal.stegosaurus': { keys: spikes, man: 'trampled', clearance: stunClearance['animal.stegosaurus'] },
  'animal.diplodocus': { keys: stamp, man: 'trampled', clearance: stunClearance['animal.diplodocus'] },
  'animal.apex': { keys: jaws, man: 'thrown', clearance: stunClearance['animal.apex'] },
} as const
export type LargeAnimal = keyof typeof stunTracks
export const hurtSpeed = {
  'animal.triceratops': { walk: 0.9, run: 4.8 },
  'animal.stegosaurus': { walk: 0.9, run: 2.1 },
  'animal.diplodocus': { walk: 0.9, run: 1.5 },
  'animal.velociraptor': { walk: .9, run: 4.2 },
  'animal.apex': { walk: 0.9, run: 3 },
} as const

/** As stageSave, in shot seconds. The first true result hands the animal
 * back at hurtWalk(0). Keep the man and stain frozen from then on. */
export function stageStun(
  guard: AssetInstance, animal: AssetInstance, species: LargeAnimal | 'animal.velociraptor',
  mark: Vec3, yaw: number, seconds: number, mirror = false, stain?: AssetInstance, hold = 20,
) {
  const alpha = species === 'animal.velociraptor'
  const { keys, man } = alpha ? raptorStun : stunTracks[species]
  const frontal = man === 'thrown', path = mirror && species === 'animal.triceratops' ? rightHorn : frontal ? front : side
  const t = Math.max(-windUp, Math.min(down, seconds))
  const { place, spread } = stageAt(mark, yaw, t, mirror, man, down)
  const flight = frontal ? 0.71 : 0.54
  const air = clamp((t - meet) / flight)
  place(guard, path, 4.905 * flight ** 2 * air * (1 - air))
  if (stain) spread(stain, path)
  const rest = seconds - down
  const rise = rest - Math.max(0, hold)
  // Fit whole breaths even if simulation changes the duration of the hold.
  if (rest <= 0) {
    const takeoff = clamp((t - .98) / (meet - .98))
    const land = clamp((t - meet) / .32)
    const height = .389*takeoff*(1-land*land) + 4.905*(meet-.98)**2*takeoff*(1-takeoff)
    place(animal, keys, alpha ? height : 0, 'stunFall')
  } else if (rise < 0) place(animal, keys, 0, 'stunHold',
    rest / hold * Math.max(1, Math.round(hold / breathSeconds)) * breathSeconds)
  else place(animal, keys, 0, 'stunRise', Math.min(rise, riseSeconds))
  return seconds >= down + Math.max(0, hold) + riseSeconds
}
