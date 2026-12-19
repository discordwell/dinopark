import type { AssetInstance } from '../../../contract/assets.ts'
import type { Vec3 } from '../../../contract/view.ts'
import { clamp, ease } from './motion.ts'

// All tracks below are in seconds FROM THE SHOT. Both rigs get the same
// elapsed clip time, including a half-second wind-up before that sound.
export const windUp = 0.5
export const saveBeats = {
  saveSide:     { plant: 0.81, leap: 0.68, meet: 1.06, down: 2.25, again: 0.53 },
  saveShoulder: { plant: 0.65, leap: 0.61, meet: 0.92, down: 2.10, again: null },
  saveAhead:    { plant: 0.96, leap: 1.23, meet: 1.62, down: 2.85, again: 1.02 },
} as const
export type SaveClip = keyof typeof saveBeats
export type SaveHunter = 'animal.velociraptor' | 'animal.dilophosaurus'
export function isSave(clip: string): clip is SaveClip {
  return Object.hasOwn(saveBeats, clip)
}
export const saveLengths = Object.fromEntries(
  Object.entries(saveBeats).map(([clip, beat]) => [clip, windUp + beat.down]),
)

// Four contacts for a stride across the walk, then a planted last shot.
// Keys are [seconds, right, ahead, yaw]. At yaw zero a model faces the
// witness. Do not wrap yaw at pi when the guard goes past the shoulder.
type Key = [number, number, number, number]
interface Paths { guard: Key[]; runner: Key[]; sail: Key[] }
const paths: Record<SaveClip, Paths> = {
  saveSide: {
    guard: [
      [-0.5, -5.5, 2.42, 1.43], [0, -3.65, 2.68, 1.41], [0.53, -1.72, 3.03, 1.5],
      [0.81, -1.14, 3.12, 1.48], [1.06, -1.05, 3.12, 1.46], [1.38, -1.34, 3.41, 1.77],
      [1.86, -1.17, 3.83, 1.84], [2.25, -1.12, 3.87, 1.86],
    ],
    runner: [
      [-0.5, 0.22, 2.68, -0.09], [0, 0.17, 2.04, -0.08], [0.16, 0.17, 2.11, -0.08],
      [0.45, 0.77, 2.62, -1.17], [0.68, 1.16, 2.91, -1.66],
      [1.06, 0.13, 3, -1.67], [1.38, -0.23, 3.41, -1.67],
      [1.76, 0.33, 3.95, -1.23], [2.25, 0.82, 4.36, -1.38],
    ],
    sail: [
      [-0.5, 0.2, 4.8, -0.04], [0, 0.15, 3.92, -0.04], [0.16, 0.15, 4, -0.04],
      [0.48, 1.39, 3.86, -0.97], [0.68, 2.32, 3.59, -1.37],
      [1.06, 1.33, 3.45, -1.44], [1.38, 0.96, 3.69, -1.44],
      [1.84, 1.48, 4.69, -1.14], [2.25, 1.97, 5.13, -1.36],
    ],
  },
  saveShoulder: {
    guard: [
      [-0.5, -0.85, -2.4, 2.94], [0, -0.73, -0.64, 2.91], [0.37, -0.62, 1.03, 2.74],
      [0.65, -0.35, 1.78, 2.59], [0.92, -0.29, 1.96, 2.46],
      [1.22, -0.61, 2.18, 3.18], [1.79, -1.02, 3.54, 4.27], [2.1, -1.06, 3.67, 4.36],
    ],
    runner: [
      [-0.5, 0.27, 2.68, -0.11], [0, 0.19, 2.04, -0.09], [0.15, 0.2, 2.12, -0.09],
      [0.45, 0.87, 3, -0.83], [0.61, 1.03, 3.23, -0.84],
      [0.92, 0.63, 2.77, -0.85], [1.24, 0.42, 2.9, -1.04],
      [1.76, 0.99, 3.73, -1.63], [2.1, 1.15, 3.93, -1.85],
    ],
    sail: [
      [-0.5, 0.23, 4.8, -0.05], [0, 0.19, 3.92, -0.05], [0.15, 0.19, 4, -0.05],
      [0.45, 1.21, 4.37, -0.73], [0.61, 1.55, 4.4, -0.69],
      [0.92, 1.28, 3.72, -0.74], [1.24, 1.08, 3.71, -0.89],
      [1.76, 1.87, 4.46, -1.61], [2.1, 2.19, 4.68, -1.91],
    ],
  },
  saveAhead: {
    guard: [
      [-0.5, -7.91, 6.53, 0.99], [0, -5.61, 6.38, 0.91], [0.63, -2.61, 6.06, 0.69],
      [0.96, -1.52, 5.94, 0.52], [1.62, -1.5, 5.92, 0.58],
      [2.01, -1.86, 6.81, 1.35], [2.56, -1.43, 7.01, 2.04], [2.85, -1.35, 7.09, 2.08],
    ],
    runner: [
      [-0.5, -0.18, 2.68, 0.07], [0, -0.14, 2.04, 0.07], [0.16, -0.14, 2.11, 0.07],
      [0.48, 0.48, 2.89, -1.37], [0.8, 0.69, 3.14, -2.59],
      [1.23, -0.06, 3.99, -2.5], [1.62, -0.82, 4.94, -2.54],
      [2.01, -1, 5.96, -2.46], [2.48, 0.27, 6.38, -1.61], [2.85, 0.92, 6.44, -1.47],
    ],
    sail: [
      [-0.5, -0.16, 4.8, 0.04], [0, -0.12, 3.92, 0.04], [0.16, -0.12, 4.02, 0.04],
      [0.48, 0.86, 4.12, -1.43], [0.8, 1.68, 3.68, -2.35],
      [1.23, 0.99, 3.91, -2.23], [1.62, 0.31, 4.45, -2.26],
      [2.01, 0.08, 5.54, -2.34], [2.48, 1.29, 5.89, -1.78], [2.85, 1.86, 6.17, -1.72],
    ],
  },
}

// Monotone cubic. Carry speed through a passing key but stop at a plant
// or reversal. In particular, never slide towards the eye after the shot.
function sample(keys: Key[], t: number, axis: 1 | 2 | 3) {
  let i = 0
  while (i + 2 < keys.length && t > keys[i + 1]![0]) i++
  const a = keys[i]!, b = keys[i + 1]!, dt = b[0] - a[0]
  const u = clamp((t - a[0]) / dt), v = 1 - u
  function slope(j: number) {
    const l = keys[j - 1], k = keys[j]!, r = keys[j + 1]
    if (!l || !r) return 0
    const p = (k[axis] - l[axis]) / (k[0] - l[0]), q = (r[axis] - k[axis]) / (r[0] - k[0])
    return p * q <= 0 ? 0 : 2 * p * q / (p + q)
  }
  return a[axis] + (b[axis] - a[axis]) * ease(u) + dt * u * v * (v * slope(i) - u * slope(i + 1))
}

/** Fixed ground mark under the eye and Three camera yaw at wind-up.
 * Seconds relative to the shot, including negative lead. No camera writes. */
export function stageSave(
  guard: AssetInstance, animal: AssetInstance, hunter: SaveHunter, clip: SaveClip,
  mark: Vec3, yaw: number, seconds: number, mirror = false,
) {
  const { down, leap, meet } = saveBeats[clip]
  const t = Math.min(down, Math.max(-windUp, seconds))
  const sign = mirror ? -1 : 1, c = Math.cos(yaw), s = Math.sin(yaw)
  function place(a: AssetInstance, keys: Key[], height: number) {
    const x = sign * sample(keys, t, 1), d = sample(keys, t, 2)
    a.root.position.set(mark.x + c * x - s * d, mark.y + height, mark.z - s * x - c * d)
    a.root.rotation.set(0, yaw + sign * sample(keys, t, 3), 0)
    a.root.scale.set(sign, 1, 1)
    a.setPose(clip, t + windUp)
  }
  const sail = hunter === 'animal.dilophosaurus'
  const line = paths[clip]
  // Let the hind feet leave the floor. They hook into the vest at
  // contact and come back down with him over the next quarter second.
  const u = clamp((t - leap) / (meet - leap))
  const lift = u * (1 - ease((t - meet) / 0.32)) * (sail ? 0.12 : 0.46)
    + 4.905 * (meet - leap) ** 2 * u * (1 - u)
  place(guard, line.guard, 0)
  place(animal, sail ? line.sail : line.runner, lift)
}
