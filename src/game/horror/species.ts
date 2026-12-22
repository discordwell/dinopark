/**
 * The night's animals, by kind: their lengths, their coats in the dark, and the one mark a player knows each by. The coats
 * are the ground's own darks; a mark is the day's colour gone to what rain and a poor lamp leave of it.
 */
import { BONE, type Build, type Cutter } from './body.ts'

type P = readonly [number, number, number]

/**
 * A ridge lying along the back of the neck, plastered down with rain, its edge ragged: what the day's crest is at night. Each
 * station is a place on the midline, the bones that carry it, half its width and how far its edge stands off the skin.
 */
const mane = (c: Cutter, stations: readonly { readonly bones: readonly (readonly [number, number])[]; readonly at: P; readonly w: number; readonly h: number }[], tone: readonly [number, number, number]): void => {
  const rows = stations.map(({ bones, at: [x, y, z], w, h }) => [
    c.vertex([x + w, y - 0.45 * w, z], bones, tone, 0.35),
    c.vertex([x, y + h, z - 0.9 * h], bones, tone, 1),
    c.vertex([x - w, y - 0.45 * w, z], bones, tone, 0.35),
  ])
  for (let i = 1; i < rows.length; i++)
    for (const k of [0, 1]) {
      const [a, b, d, e] = [rows[i - 1]![k]!, rows[i - 1]![k + 1]!, rows[i]![k]!, rows[i]![k + 1]!]
      c.tri(a, b, d)
      c.tri(b, e, d)
    }
}

export const RAPTOR: Build = {
  grow: 1.18,
  hip: 0.88,
  hipX: 0.115,
  leg: { thigh: 0.37, shin: 0.43, meta: 0.27, toes: 0.18, thick: 0.16 },
  spine: [
    [-1.98, 0.05, 0.008, 0.01],
    [-1.56, 0.03, 0.024, 0.028],
    [-1.12, 0.015, 0.042, 0.052],
    [-0.76, 0.005, 0.064, 0.082],
    [-0.46, 0.0, 0.096, 0.124],
    [-0.22, -0.005, 0.132, 0.172],
    [0.0, -0.012, 0.142, 0.2],
    [0.2, -0.045, 0.126, 0.182],
    [0.38, -0.065, 0.146, 0.222],
    [0.54, -0.04, 0.136, 0.206],
    [0.67, 0.02, 0.098, 0.156],
    [0.77, 0.1, 0.07, 0.114],
    [0.86, 0.19, 0.056, 0.092],
    [0.94, 0.27, 0.054, 0.078],
    [1.0, 0.325, 0.056, 0.066],
  ],
  at: [0.6, 1.9, 3, 4.3, 6, 9, 11, 12.6, 14],
  hinge: [0.33, 1.0],
  skull: { scale: [0.62, 0.72, 0.76], at: [0, 0.02, 0.09] },
  eye: [0.115, 0.055, 0.2, 0.013],
  arm: { at: [0.105, -0.16, 0.6], upper: 0.19, fore: 0.19, thick: 0.045, claw: 0.075 },
  coat: { back: [0.15, 0.17, 0.18], flank: [0.25, 0.28, 0.28], belly: [0.42, 0.37, 0.3] },
  mark: {
    ink: 0x7a1d12,
    cut(c) {
      const h = [[BONE.head, 1]] as const
      const n2 = [[BONE.neck2, 0.6], [BONE.head, 0.4]] as const
      const n1 = [[BONE.neck1, 0.3], [BONE.neck2, 0.7]] as const
      const n0 = [[BONE.chest, 0.25], [BONE.neck1, 0.75]] as const
      mane(c, [
        { bones: h, at: [0, 0.405, 1.07], w: 0.012, h: 0.004 },
        { bones: h, at: [0, 0.408, 1.02], w: 0.03, h: 0.03 },
        { bones: h, at: [0, 0.4, 0.97], w: 0.034, h: 0.05 },
        { bones: n2, at: [0, 0.372, 0.93], w: 0.034, h: 0.028 },
        { bones: n2, at: [0, 0.335, 0.885], w: 0.036, h: 0.052 },
        { bones: n1, at: [0, 0.29, 0.84], w: 0.036, h: 0.03 },
        { bones: n1, at: [0, 0.24, 0.79], w: 0.036, h: 0.05 },
        { bones: n0, at: [0, 0.195, 0.73], w: 0.034, h: 0.026 },
        { bones: n0, at: [0, 0.17, 0.66], w: 0.026, h: 0.034 },
        { bones: n0, at: [0, 0.155, 0.58], w: 0.012, h: 0.004 },
      ], [0.12, 0.1, 0.09])
      // The arm's wet fringe and the tail's, no colour in them.
      c.tone = [0.09, 0.08, 0.072]
      for (const [F, s] of [[BONE.foreL, 1], [BONE.foreR, -1]] as const)
        for (let i = 0; i < 4; i++) c.blade([[F, 1]], [s * 0.012, -0.03 - i * 0.045, -0.015], [s * 0.03, -0.075 - i * 0.05, -0.15 + i * 0.022], [0, 0.02, 0])
      for (let i = 0; i < 5; i++) {
        const z = -1.4 - i * 0.12
        for (const s of [-1, 1]) c.blade([[BONE.tail4, 1]], [0, 0.03, z], [s * (0.09 - i * 0.008), 0.02, z - 0.16], [0, 0, 0.035])
      }
    },
  },
}

export const FRILL: Build = {
  grow: 1,
  hip: 1.62,
  hipX: 0.19,
  leg: { thigh: 0.66, shin: 0.8, meta: 0.52, toes: 0.31, thick: 0.23 },
  spine: [
    [-3.35, 0.08, 0.01, 0.014],
    [-2.65, 0.05, 0.036, 0.044],
    [-1.9, 0.02, 0.066, 0.084],
    [-1.25, 0.0, 0.1, 0.132],
    [-0.72, -0.005, 0.146, 0.196],
    [-0.34, -0.01, 0.19, 0.262],
    [0.0, -0.02, 0.2, 0.3],
    [0.34, -0.07, 0.178, 0.268],
    [0.64, -0.1, 0.204, 0.33],
    [0.92, -0.06, 0.19, 0.304],
    [1.14, 0.05, 0.134, 0.22],
    [1.32, 0.2, 0.098, 0.162],
    [1.5, 0.4, 0.08, 0.134],
    [1.66, 0.58, 0.08, 0.12],
    [1.78, 0.68, 0.084, 0.104],
  ],
  at: [0.6, 1.9, 3, 4.3, 6, 9, 11, 12.6, 14],
  hinge: [0.7, 1.78],
  skull: { scale: [0.86, 1, 1.12], at: [0, 0.03, 0.14] },
  eye: [0.16, 0.085, 0.315, 0.018],
  arm: { at: [0.15, -0.24, 0.98], upper: 0.3, fore: 0.27, thick: 0.062, claw: 0.1 },
  coat: { back: [0.14, 0.17, 0.155], flank: [0.24, 0.27, 0.235], belly: [0.4, 0.37, 0.29] },
  mark: {
    // Its two blades and the frill, folded wet against the neck, are the skull's own (skull.ts).
    ink: 0x6d2a14,
    cut() {},
  },
}
