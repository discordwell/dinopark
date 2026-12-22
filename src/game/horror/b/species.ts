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
  hip: 0.88,
  hipX: 0.115,
  leg: { thigh: 0.37, shin: 0.43, meta: 0.27, toes: 0.17, thick: 0.15 },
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
  skull: [
    [-0.075, 0.012, 0.048, 0.05],
    [0.0, 0.024, 0.066, 0.062],
    [0.075, 0.026, 0.064, 0.06],
    [0.14, 0.012, 0.05, 0.052],
    [0.24, 0.004, 0.041, 0.042],
    [0.35, -0.002, 0.033, 0.036],
    [0.42, -0.012, 0.02, 0.022],
  ],
  jaw: [
    [-0.03, -0.05, 0.045, 0.034],
    [0.09, -0.05, 0.046, 0.03],
    [0.22, -0.046, 0.034, 0.024],
    [0.34, -0.043, 0.025, 0.019],
    [0.395, -0.038, 0.014, 0.011],
  ],
  teeth: { count: 8, length: 0.03, from: 0.12, to: 0.385 },
  eye: [0.058, 0.03, 0.085, 0.013],
  arm: { at: [0.105, -0.16, 0.6], upper: 0.19, fore: 0.19, thick: 0.045, claw: 0.075 },
  coat: { back: [0.195, 0.177, 0.158], flank: [0.416, 0.360, 0.296], belly: [0.522, 0.464, 0.377], face: [0.630, 0.562, 0.465] },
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
  hip: 1.62,
  hipX: 0.19,
  leg: { thigh: 0.66, shin: 0.8, meta: 0.52, toes: 0.3, thick: 0.2 },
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
  skull: [
    [-0.11, 0.02, 0.07, 0.075],
    [0.0, 0.04, 0.1, 0.095],
    [0.12, 0.04, 0.096, 0.092],
    [0.23, 0.015, 0.074, 0.08],
    [0.4, 0.0, 0.058, 0.064],
    [0.56, -0.012, 0.047, 0.056],
    [0.67, -0.03, 0.03, 0.034],
  ],
  jaw: [
    [-0.05, -0.08, 0.07, 0.05],
    [0.14, -0.08, 0.07, 0.044],
    [0.36, -0.076, 0.05, 0.034],
    [0.55, -0.072, 0.036, 0.028],
    [0.64, -0.066, 0.02, 0.016],
  ],
  teeth: { count: 9, length: 0.052, from: 0.18, to: 0.62 },
  eye: [0.09, 0.05, 0.135, 0.019],
  arm: { at: [0.15, -0.24, 0.98], upper: 0.3, fore: 0.27, thick: 0.062, claw: 0.1 },
  coat: { back: [0.165, 0.180, 0.165], flank: [0.320, 0.336, 0.288], belly: [0.478, 0.450, 0.362], face: [0.510, 0.495, 0.405] },
  mark: {
    // Two thin blades along the skull, and the frill: folded, hanging like wet cloth against the neck.
    ink: 0x6d2a14,
    cut(c) {
      const plate = (s: number) => {
        const edge: P[] = [[-0.12, 0.11, 0], [-0.1, 0.27, 0], [0.04, 0.36, 0], [0.2, 0.33, 0], [0.34, 0.21, 0], [0.42, 0.075, 0]]
        c.origin = [0, 0.7, 1.78]
        const base = c.vertex([s * 0.05, 0.075, 0.12], [[BONE.head, 1]], [0.13, 0.11, 0.09], 0.15)
        const ids = edge.map(([z, y]) => c.vertex([s * (0.05 + (y - 0.08) * 0.22), y, z], [[BONE.head, 1]], [0.13, 0.11, 0.09], y > 0.2 ? 1 : 0.2))
        for (let i = 1; i < ids.length; i++) {
          c.tri(base, ids[i - 1]!, ids[i]!)
          c.tri(base, ids[i]!, ids[i - 1]!)
        }
        c.origin = [0, 0, 0]
      }
      plate(1)
      plate(-1)
      // The folds: gathered at the jaw's root, falling back and down the neck in five wet pleats a side.
      for (const s of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const k = i / 4
          const root: P = [s * (0.085 - 0.012 * i), 0.66 - 0.05 * i, 1.72 - 0.07 * i]
          c.blade([[BONE.neck2, 1]], root, [s * (0.2 - 0.05 * k), 0.36 - 0.13 * k, 1.36 - 0.07 * i], [0, 0.05, 0.035], [0.12, 0.085, 0.07], 0.7)
        }
    },
  },
}

export const GILTJAW: Build = {
  hip: 3.3,
  hipX: 0.62,
  leg: { thigh: 1.5, shin: 1.45, meta: 0.95, toes: 0.62, thick: 0.6 },
  spine: [
    [-6.9, 0.1, 0.03, 0.04],
    [-5.5, 0.08, 0.12, 0.15],
    [-4.0, 0.05, 0.24, 0.3],
    [-2.7, 0.03, 0.36, 0.48],
    [-1.6, 0.0, 0.52, 0.7],
    [-0.75, -0.02, 0.66, 0.92],
    [0.0, -0.06, 0.7, 1.04],
    [0.75, -0.16, 0.66, 1.0],
    [1.45, -0.2, 0.76, 1.12],
    [2.1, -0.06, 0.7, 1.02],
    [2.6, 0.2, 0.54, 0.84],
    [2.95, 0.48, 0.45, 0.72],
    [3.25, 0.76, 0.42, 0.64],
    [3.5, 0.98, 0.42, 0.58],
    [3.7, 1.1, 0.42, 0.5],
  ],
  at: [0.6, 1.9, 3, 4.3, 6, 9, 11, 12.6, 14],
  hinge: [1.02, 3.62],
  skull: [
    [-0.25, 0.14, 0.4, 0.42],
    [0.0, 0.2, 0.47, 0.44],
    [0.32, 0.22, 0.44, 0.42],
    [0.62, 0.16, 0.33, 0.38],
    [0.98, 0.12, 0.28, 0.34],
    [1.34, 0.08, 0.24, 0.3],
    [1.62, -0.02, 0.16, 0.18],
  ],
  jaw: [
    [-0.16, -0.3, 0.36, 0.24],
    [0.3, -0.33, 0.35, 0.24],
    [0.8, -0.3, 0.25, 0.18],
    [1.26, -0.27, 0.2, 0.14],
    [1.52, -0.24, 0.11, 0.08],
  ],
  teeth: { count: 10, length: 0.21, from: 0.34, to: 1.5 },
  eye: [0.36, 0.32, 0.5, 0.05],
  arm: { at: [0.5, -0.72, 2.2], upper: 0.42, fore: 0.36, thick: 0.12, claw: 0.14 },
  coat: { back: [0.195, 0.158, 0.135], flank: [0.384, 0.312, 0.248], belly: [0.478, 0.406, 0.326], face: [0.450, 0.375, 0.300] },
  mark: {
    // The torn fins down its nape, flat with rain.
    ink: 0x6a2415,
    cut(c) {
      for (const [z, y, bone, len] of [[3.62, 1.62, BONE.neck2, 0.7], [3.3, 1.42, BONE.neck2, 0.85], [2.9, 1.16, BONE.neck1, 0.8], [2.45, 0.98, BONE.neck1, 0.62], [1.95, 0.92, BONE.chest, 0.5]] as const)
        for (const s of [-1, 1]) {
          c.marked = 0.55
          c.blade([[bone, 1]], [s * 0.1, y - 0.06, z], [s * 0.17, y + 0.2 * len, z - 0.75 * len], [0, 0.03, 0.17], [0.12, 0.09, 0.075], 1)
        }
      c.marked = 0
      c.origin = [0, 1.02, 3.62]
      // Heavy brows and a broken ridge along the snout.
      for (const s of [-1, 1]) {
        c.blade([[BONE.head, 1]], [s * 0.34, 0.44, 0.66], [s * 0.42, 0.6, 0.24], [s * 0.1, 0, 0.12], [0.11, 0.09, 0.075])
        for (let i = 0; i < 3; i++) c.blade([[BONE.head, 1]], [s * 0.1, 0.4 - i * 0.05, 0.85 + i * 0.22], [s * 0.12, 0.5 - i * 0.055, 0.76 + i * 0.22], [0.05, 0, 0.05], [0.11, 0.09, 0.075])
      }
      c.origin = [0, 0, 0]
    },
  },
}

/** The prey it takes at the door: a long pale throat and nothing to fight with. */
export const PREY: Build = {
  hip: 1.75,
  hipX: 0.16,
  leg: { thigh: 0.6, shin: 0.86, meta: 0.62, toes: 0.26, thick: 0.17 },
  spine: [
    [-2.5, 0.0, 0.008, 0.01],
    [-1.9, 0.02, 0.03, 0.035],
    [-1.4, 0.02, 0.055, 0.066],
    [-0.95, 0.01, 0.09, 0.11],
    [-0.6, 0.0, 0.14, 0.18],
    [-0.3, -0.01, 0.19, 0.25],
    [0.0, -0.02, 0.21, 0.29],
    [0.3, -0.05, 0.2, 0.28],
    [0.56, -0.05, 0.19, 0.27],
    [0.8, 0.0, 0.15, 0.21],
    [0.98, 0.1, 0.1, 0.14],
    [1.12, 0.36, 0.065, 0.09],
    [1.24, 0.7, 0.052, 0.07],
    [1.34, 1.0, 0.048, 0.062],
    [1.42, 1.14, 0.048, 0.055],
  ],
  at: [0.6, 1.9, 3, 4.3, 6, 9, 11, 12.6, 14],
  hinge: [1.15, 1.42],
  skull: [[-0.07, 0.01, 0.045, 0.045], [0.02, 0.02, 0.06, 0.056], [0.1, 0.012, 0.05, 0.046], [0.2, 0.0, 0.032, 0.03], [0.32, -0.008, 0.016, 0.014]],
  jaw: [[-0.02, -0.04, 0.036, 0.022], [0.1, -0.04, 0.032, 0.018], [0.2, -0.036, 0.022, 0.012], [0.3, -0.032, 0.01, 0.007]],
  teeth: null,
  eye: [0.055, 0.025, 0.06, 0.016],
  arm: { at: [0.13, -0.16, 0.84], upper: 0.26, fore: 0.28, thick: 0.035, claw: 0.05 },
  coat: { back: [0.300, 0.240, 0.173], flank: [0.512, 0.432, 0.320], belly: [0.725, 0.652, 0.522], face: [0.630, 0.555, 0.435] },
  mark: { ink: 0x5a4a30, cut() {} },
}
