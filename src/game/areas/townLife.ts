/**
 * The town by its hours, as the island's day sees it (D288). far-8 waited from dusk to morning at the gate it had come out by: "its lamp never burned and no window lit", though the first window
 * had been the end of its night; "nobody in the square". So the lamp by the gate burns while it is dark; once that night has been, the windows light one after another as it falls, first the
 * one straight ahead down the street, and go dark late; and by day there are people about. Metres of the island. No rule, and no page.
 */
import { TOWN } from '../../core/data/areas.ts'
import { LANDMARKS } from '../../core/data/landmarks.ts'
import type { Walker } from '../builder/crowd.ts'
import type { Light } from '../running/dusk.ts'

/** The houses of the town's plan (looks/brochure/island/arrival.ts `town`): seven by four, less the square's; a house's middle, how high it is, and half of it from north to south. */
export const HOUSES: readonly { readonly x: number; readonly z: number; readonly high: number; readonly south: number; readonly east: number }[] = Array.from({ length: 28 }, (_, k) => ({ i: k % 7, j: Math.floor(k / 7) }))
  .filter(({ i, j }) => !(i >= 3 && i < 5 && j > 0 && j < 3))
  .map(({ i, j }) => { const turned = (i + j) % 2 === 1; return { x: TOWN.x + i * 44 - 116, z: TOWN.z + j * 51 - 77, high: 10 + ((i + j * 4) % 3) * 2, south: turned ? 14.5 : 11.5, east: turned ? 11.5 : 14.5 } })

/** The view looks down at thirty degrees from the south-east: what is so high shows over the ground this much farther from it, each way. */
const RISES = Math.sqrt(1.5)
const at = (x: number, y: number, z: number, r: number, ink?: string): Light => ({ x: x - y * RISES, z: z - y * RISES, r, ...(ink ? { ink } : {}) })

/** Hours, past midnight counted on: the first window lights, the next so much later each; and they go dark between these. */
const EVENING = { first: 19.4, apart: 0.09, dark: [23.2, 26.4] } as const
/** In which order they light: the one at the end of the street from the gate, then here and there. */
const ORDER: readonly number[] = ((): number[] => {
  const g = LANDMARKS.find((l) => l.what === 'gate')!, ahead = HOUSES.map((h, i) => ({ i, off: Math.abs(h.z - g.z) - (h.x - g.x) * 0.5 + (h.x > TOWN.x ? 1000 : 0) })).sort((a, b) => a.off - b.off || b.i - a.i)[0]!.i
  return [ahead, ...HOUSES.map((_, i) => i).filter((i) => i !== ahead).sort((a, b) => ((a * 7 + 3) % 23) - ((b * 7 + 3) % 23) || a - b)]
})()
/** The houses with a light in them at an hour of the clock, 0 to 24, in the order they were lit. */
export function litHouses(hour: number): readonly number[] {
  const h = hour < 12 ? hour + 24 : hour, [from, to] = EVENING.dark
  // Whoever lit up first goes to bed last.
  return ORDER.filter((_, n) => h >= EVENING.first + n * EVENING.apart && h < to - (n * (to - from)) / ORDER.length)
}

/** What gives light in the town at an hour: how strongly is the evening's to say (running/dusk.ts). `lived`: his night has been, and he came out here. */
export function townLights(hour: number, lived: boolean): readonly Light[] {
  // The lamp by the gate, where the gate's own drawing has it (ourTown.ts): six metres eighty to its left, eight on, fourteen up.
  const g = LANDMARKS.find((l) => l.what === 'gate')!, cos = Math.cos(g.turn), sin = Math.sin(g.turn), x = g.x - 6.8 * cos + 8 * sin, z = g.z + 6.8 * sin + 8 * cos
  const lamp = [{ x, z, r: 26 }, at(x, 14.2, z, 7), at(x, 14.2, z, 3.4)]
  return [...lamp, ...(lived ? litHouses(hour) : []).flatMap((i) => { const h = HOUSES[i]!, y = h.high * 0.55, by = 5 + (i % 3) * 2; return [at(h.x + by, y, h.z + h.south, 9), at(h.x + by, y, h.z + h.south, 3.6), at(h.x + h.east, y, h.z + (i % 2 ? 4 : -4), 3.4)] })]
}

/** The people of the town by day: some stand on the square, by the stalls and at whatever stands in the middle of it, and some walk its streets up and down. */
const STAND = [[-13, 13, 2.4], [6, 13, 0.4], [8, 9, 3.6], [20, 24, 1.5], [24, 23, 4.6], [37, 9, 0.8], [40, 24, 3.4], [47, 38, 5.2]] as const
const WALK = [{ a: [-125, 2], b: [140, 2], from: 0 }, { a: [138, -3], b: [-120, -3], from: 0.45 }, { a: [-49, -94], b: [-49, 94], from: 0.2 }, { a: [43, 95], b: [43, 0], from: 0.7 }, { a: [-20, 56], b: [120, 56], from: 0.85 }] as const
/** Metres a second, and the hours they are about. */
const STROLL = 2.2, ABOUT = [7.6, 20.5] as const
export function townFolk(hour: number, time: number): readonly Walker[] {
  if (hour < ABOUT[0] || hour > ABOUT[1]) return []
  return [
    ...STAND.map(([x, z, facing], i): Walker => ({ x: TOWN.x + x, z: TOWN.z + z, facing, variant: i * 5 + 1, clip: 'idle' })),
    ...WALK.map(({ a, b, from }, i): Walker => {
      const dx = b[0] - a[0], dz = b[1] - a[1], long = Math.hypot(dx, dz), t = (from + (time * STROLL) / long) % 2, u = t < 1 ? t : 2 - t, way = t < 1 ? 1 : -1
      return { x: TOWN.x + a[0] + dx * u, z: TOWN.z + a[1] + dz * u, facing: Math.atan2(dx * way, dz * way), variant: i * 3 + 2 }
    }),
  ]
}
