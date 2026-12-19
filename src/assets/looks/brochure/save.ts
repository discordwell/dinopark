import { Vector3 } from 'three'
import { worldLights } from './lights.ts'
import type { AssetInstance } from '../../../contract/assets.ts'
import type { Vec3 } from '../../../contract/view.ts'
import { clamp, ease } from './motion.ts'

// All tracks below are in seconds FROM THE SHOT. Both rigs get the same
// elapsed clip time, including a half-second wind-up before that sound.
export const windUp = 0.5
const pack = {
  saveSide:     { plant: 0.81, leap: 0.68, meet: 1.06, down: 2.25, again: 0.53 },
  saveShoulder: { plant: 0.65, leap: 0.61, meet: 0.92, down: 2.10, again: null },
  saveAhead:    { plant: 0.96, leap: 1.23, meet: 1.62, down: 2.85, again: 1.02 },
} as const
export const saveBeats = {
  ...pack,
  saveApex: { plant: 0.94, leap: 1.07, meet: 1.36, down: 2.65, again: 0.8 },
} as const
export const riseSeconds = 3.8
// Swept rectangles including the approach, weapons, tails and recovery.
// Metres [entry side, opposite side, ahead, behind] from the ground mark.
// Swap the sides when mirrored. Keep a clear sightline through the box.
export const saveClearance = {
  'animal.velociraptor': {
    saveSide: [6.1, 2.7, 5.9, 0],
    saveShoulder: [2.6, 2.6, 5.5, 3],
    saveAhead: [8.9, 2.5, 8.2, 0],
  },
  'animal.dilophosaurus': {
    saveSide: [6.1, 5.9, 8, 0],
    saveShoulder: [2.6, 5.1, 8, 3],
    saveAhead: [8.9, 5.5, 8.2, 0],
  },
  'animal.apex': { saveApex: [7.3, 7.8, 16.2, 0] },
} as const
export type SaveClip = keyof typeof saveBeats
export type SaveHunter = keyof typeof saveClearance
export function isSave(clip: string): clip is SaveClip {
  return Object.hasOwn(saveBeats, clip)
}
export const packLengths = Object.fromEntries(
  Object.entries(pack).map(([clip, beat]) => [clip, windUp + beat.down]),
)

export const saveLengths = { ...packLengths, saveApex: windUp + saveBeats.saveApex.down }

// A running entry, a plant and the last collision.
// Keys are [seconds, right, ahead, yaw]. At yaw zero a model faces the
// witness. Do not wrap yaw at pi when the guard goes past the shoulder.
export type Key = [number, number, number, number]
interface Paths { guard: Key[]; runner: Key[]; sail: Key[] }
const paths: Record<keyof typeof pack, Paths> = {
  saveSide: {
    guard: [
      [-0.5, -5.5, 2.42, 1.43], [0, -3.28, 2.68, 1.41], [0.53, -1.59, 3.03, 1.58],
      [0.81, -1.19, 3.12, 1.48], [1.06, -1.05, 3.12, 1.46], [1.38, -1.32, 3.55, 1.77],
      [1.86, -1.09, 4.28, 1.64], [2.25, -1.02, 4.38, 1.61],
    ],
    runner: [
      [-0.5, 0.22, 2.68, -0.09], [0, 0.17, 2.04, -0.08], [0.16, 0.17, 2.11, -0.08],
      [0.45, 0.77, 2.62, -1.17], [0.68, 1.16, 2.91, -1.66],
      [1.06, 0.27, 3.05, -1.67], [1.38, -0.03, 3.48, -1.64],
      [1.76, 0.46, 4.12, -1.23], [2.25, 1.03, 4.86, -1.21],
    ],
    sail: [
      [-0.5, 0.2, 4.8, -0.04], [0, 0.15, 3.92, -0.04], [0.16, 0.15, 4, -0.04],
      [0.48, 2.16, 3.86, -0.97], [0.68, 2.97, 3.59, -1.37],
      [1.06, 1.68, 3.45, -1.47], [1.38, 1.27, 3.69, -1.57],
      [1.84, 1.48, 4.69, -1.14], [2.25, 1.97, 5.13, -1.36],
    ],
  },
  saveShoulder: {
    guard: [
      [-0.5, -0.85, -2.4, 2.94], [0, -0.73, -0.64, 2.91], [0.37, -0.62, 1.03, 2.74],
      [0.65, -0.35, 1.78, 2.59], [0.92, -0.29, 1.96, 2.46],
      [1.22, -0.61, 2.18, 3.18], [1.79, -0.93, 3.96, 4.4], [2.1, -0.96, 4.25, 4.51],
    ],
    runner: [
      [-0.5, 0.27, 2.68, -0.11], [0, 0.19, 2.04, -0.09], [0.15, 0.2, 2.12, -0.09],
      [0.45, 0.87, 3, -0.83], [0.61, 1.03, 3.23, -0.84],
      [0.92, 0.63, 2.77, -0.85], [1.24, 0.42, 2.9, -1.04],
      [1.76, 1.02, 4.17, -1.73], [2.1, 1.16, 4.49, -1.91],
    ],
    sail: [
      [-0.5, 0.23, 4.8, -0.05], [0, 0.19, 3.92, -0.05], [0.15, 0.19, 4, -0.05],
      [0.45, 1.85, 4.37, -0.73], [0.61, 2.08, 4.4, -0.69],
      [0.92, 1.58, 4.06, -0.74], [1.24, 1.46, 3.99, -0.89],
      [1.76, 1.87, 4.46, -1.61], [2.1, 2.25, 4.94, -1.76],
    ],
  },
  saveAhead: {
    guard: [
      [-0.5, -8.36, 6.53, 0.99], [0, -6.43, 6.22, 0.98], [0.63, -2.61, 6.06, 0.69],
      [0.96, -1.83, 5.94, 0.72], [1.62, -1.79, 5.92, 0.96],
      [2.01, -2.11, 6.71, 1.35], [2.56, -1.72, 7.13, 2.04], [2.85, -1.64, 7.2, 2.08],
    ],
    runner: [
      [-0.5, -0.18, 2.68, 0.07], [0, -0.14, 2.04, 0.07], [0.16, -0.14, 2.11, 0.07],
      [0.48, 0.48, 2.89, -1.37], [0.8, 1.17, 2.74, -2.48],
      [1.23, 0.73, 4.08, -2.18], [1.62, -0.62, 5.33, -2.13],
      [2.01, -0.84, 6.15, -2.14], [2.48, 0.27, 6.38, -1.61], [2.85, 0.76, 6.44, -1.47],
    ],
    sail: [
      [-0.5, -0.16, 4.8, 0.04], [0, -0.12, 3.92, 0.04], [0.16, -0.12, 4.02, 0.04],
      [0.48, 0.86, 4.12, -1.43], [0.8, 2.77, 3.01, -2.22],
      [1.23, 2.31, 4.07, -2.11], [1.62, 0.66, 4.73, -2.05],
      [2.01, 0.3, 5.67, -2.04], [2.48, 1.29, 5.89, -1.78], [2.85, 1.86, 6.17, -1.72],
    ],
  },
}

export const apex: { guard: Key[]; hunter: Key[] } = {
  guard: [
    [-0.5, -6.85, 3.63, 1.88], [0, -4.52, 3.74, 1.94], [0.8, -1.77, 4.09, 2.16],
    [0.94, -1.54, 4.17, 2.18], [1.36, -1.42, 4.22, 2.25],
    [1.71, -1.84, 3.86, 1.82], [2.37, -1.31, 4.26, 1.54], [2.65, -1.23, 4.34, 1.48],
  ],
  hunter: [
    [-0.5, 0, 8.84, 0], [0, 0, 7.5, 0], [0.21, 0.22, 7.85, -0.01],
    [0.81, 1.76, 9.37, -0.46], [1.07, 1.85, 9.18, -0.56], [1.36, 1.65, 8.55, -0.59],
    [1.71, 1.42, 8.17, -0.62], [2.32, 3.29, 9.25, -0.42], [2.65, 3.32, 9.28, -0.4],
  ],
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
  mark: Vec3, yaw: number, seconds: number, mirror = false, stain?: AssetInstance,
) {
  const { down, leap, meet } = saveBeats[clip]
  const t = Math.min(down, Math.max(-windUp, seconds))
  const { place, spread } = stageAt(mark, yaw, t, mirror, clip, down)
  if (clip === 'saveApex') {
    place(guard, apex.guard, 0)
    place(animal, apex.hunter, 0)
  } else {
    const sail = hunter === 'animal.dilophosaurus'
    const line = paths[clip]
    // Let the hind feet leave the floor. They hook into the vest at
    // contact and come back down with him over the next quarter second.
    const u = clamp((t - leap) / (meet - leap))
    const lift = u * (1 - ease((t - meet) / 0.32)) * (sail ? 0.18 : 0.49)
      + 4.905 * (meet - leap) ** 2 * u * (1 - u)
    place(guard, line.guard, 0)
    place(animal, sail ? line.sail : line.runner, lift)
  }
  if (stain) spread(stain, (clip === 'saveApex' ? apex : paths[clip]).guard)
}

export function stageAt(mark: Vec3, yaw: number, t: number, mirror: boolean, clip: string, down: number) {
  const sign = mirror ? -1 : 1, c = Math.cos(yaw), s = Math.sin(yaw)
  function place(a: AssetInstance, keys: Key[], height: number, pose = clip, elapsed = t + windUp) {
    const x = sign * sample(keys, t, 1), d = sample(keys, t, 2)
    a.root.position.set(mark.x + c * x - s * d, mark.y + height, mark.z - s * x - c * d)
    a.root.rotation.set(0, yaw + sign * sample(keys, t, 3), 0)
    a.root.scale.set(sign, 1, 1)
    a.setPose(pose, elapsed)
  }
  function spread(stain: AssetInstance, guardKeys: Key[]) {
    const pool = ease((t - down + 0.39) / 0.39)
    stain.root.visible = pool > 0
    const last = guardKeys.at(-1)!
    const x = sign * (last[1] - 0.3)
    stain.root.position.set(mark.x + c * x - s * last[2], mark.y + 0.021, mark.z - s * x - c * last[2])
    stain.root.rotation.set(0, yaw, 0)
    stain.root.scale.set(sign * pool, 1, pool * 0.75)
  }
  return { place, spread }
}

/** Seek the existing flash to frame zero on a crossed shot beat. Keep
 * the star on the muzzle, including when the actor's X axis is mirrored.
 * Return its single stock spill, to be reserved in the ordinary 16. */
export function saveFlash(guard: AssetInstance, flash: AssetInstance, fire: boolean) {
  const gun = guard.root.getObjectByName('detail rifle')
  flash.root.visible = fire && !!gun
  if (!fire || !gun) return []
  flash.setPose('fire', 0)
  flash.root.position.set(0, 0.005, 0.515)
  gun.localToWorld(flash.root.position)
  flash.root.lookAt(gun.localToWorld(new Vector3(0, 0.005, 1)))
  return worldLights(flash.root)
}
