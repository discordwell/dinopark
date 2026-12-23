/**
 * The night's animals, by kind: their lengths, their coats in the dark, and the one mark a player knows each by. The coats
 * are the ground's own darks; a mark is the day's colour gone to what rain and a poor lamp leave of it.
 */
import { taller } from '../../assets/looks/brochure/bodies/crowns/index.ts'
import { PART } from '../../assets/looks/brochure/bodies/markings.ts'
import { BONE, bead, type Build, type Cutter } from './body.ts'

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
    cut(c, _, look) {
      // Bred for its crest, it has the day's quills, laid back and standing off the ridge.
      const crest = taller(look, 'crest'), rise = 1 + 0.75 * crest
      for (let i = 0; i < (crest ? 4 : 0); i++) {
        const x = [0, 0.028, -0.028, 0][i]!, long = (0.25 + 0.16 * crest) * (1 - 0.13 * i)
        c.as(PART.grown, () => c.blade([[BONE.head, 1]], [x, 0.4 - 0.012 * i, 1.09 - 0.045 * i], [2.6 * x, 0.4 + long * (0.94 - 0.16 * i), 1.02 - 0.05 * i - long * (0.5 + 0.17 * i)], [0.006, 0.008, 0.052], i % 2 ? [0.11, 0.1, 0.09] : [0.2, 0.17, 0.13], 1))
      }
      const h = [[BONE.head, 1]] as const
      const n2 = [[BONE.neck2, 0.6], [BONE.head, 0.4]] as const
      const n1 = [[BONE.neck1, 0.3], [BONE.neck2, 0.7]] as const
      const n0 = [[BONE.chest, 0.25], [BONE.neck1, 0.75]] as const
      mane(c, [
        { bones: h, at: [0, 0.405, 1.07], w: 0.012, h: 0.004 },
        { bones: h, at: [0, 0.408, 1.02], w: 0.03, h: 0.03 * rise },
        { bones: h, at: [0, 0.4, 0.97], w: 0.034, h: 0.05 * rise },
        { bones: n2, at: [0, 0.372, 0.93], w: 0.034, h: 0.028 * rise },
        { bones: n2, at: [0, 0.335, 0.885], w: 0.036, h: 0.052 * rise },
        { bones: n1, at: [0, 0.29, 0.84], w: 0.036, h: 0.03 * rise },
        { bones: n1, at: [0, 0.24, 0.79], w: 0.036, h: 0.05 * rise },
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

/**
 * The flock's: two metres of leg and neck under wet feathers. It carries its head high and has nothing to bite you with; what
 * the dark leaves of it is a thin upright shape that was not there before.
 */
export const RUNNER: Build = {
  grow: 1,
  gentle: true,
  hip: 1.68,
  hipX: 0.17,
  leg: { thigh: 0.62, shin: 0.86, meta: 0.56, toes: 0.26, thick: 0.17 },
  spine: [
    [-2.7, 0.06, 0.012, 0.016],
    [-2.2, 0.06, 0.036, 0.044],
    [-1.65, 0.04, 0.06, 0.075],
    [-1.15, 0.01, 0.098, 0.115],
    [-0.75, 0.0, 0.15, 0.18],
    [-0.4, 0.0, 0.235, 0.29],
    [-0.05, -0.03, 0.3, 0.4],
    [0.25, -0.03, 0.305, 0.42],
    [0.5, 0.03, 0.24, 0.31],
    [0.68, 0.13, 0.15, 0.2],
    [0.79, 0.27, 0.098, 0.135],
    [0.87, 0.46, 0.074, 0.105],
    [0.93, 0.67, 0.06, 0.082],
    [0.99, 0.88, 0.055, 0.072],
    [1.08, 1.03, 0.056, 0.064],
  ],
  at: [0.6, 1.6, 2.5, 3.5, 5.5, 7.6, 9.2, 11.5, 14],
  hinge: [1.07, 1.12],
  eye: [0.09, 0.05, 0.1, 0.02],
  arm: { at: [0.23, -0.17, 0.46], upper: 0.3, fore: 0.32, thick: 0.05, claw: 0.1 },
  coat: { back: [0.13, 0.14, 0.14], flank: [0.26, 0.27, 0.25], belly: [0.33, 0.32, 0.27] },
  holds: {
    ease: { h: 0.96, pitch: 0.0, up: -0.14, ahead: 0.05, lean: 0, gape: 0, still: 0, arm: 0, tail: 0.02 },
    walk: { h: 0.93, pitch: 0.03, up: -0.12, ahead: 0.09, lean: 0.02, gape: 0, still: 0, arm: 0, tail: 0.0 },
    look: { h: 0.99, pitch: -0.08, up: 0.0, ahead: -0.05, lean: 0, gape: 0, still: 0.7, arm: 0, tail: 0.04 },
    warn: { h: 0.99, pitch: -0.1, up: 0.0, ahead: -0.06, lean: -0.02, gape: 0, still: 1, arm: 0, tail: 0.06 },
    coil: { h: 0.86, pitch: 0.05, up: -0.2, ahead: 0.05, lean: -0.05, gape: 0, still: 1, arm: 0, tail: 0.05 },
    run: { h: 0.9, pitch: 0.12, up: -0.3, ahead: 0.24, lean: 0.06, gape: 0, still: 0, arm: 0.1, tail: -0.05 },
    spring: { h: 0.9, pitch: 0.12, up: -0.3, ahead: 0.24, lean: 0.06, gape: 0, still: 0, arm: 0.1, tail: -0.05 },
    feed: { h: 0.82, pitch: 0.62, up: 0, ahead: 0, lean: -0.05, gape: 0, still: 0, arm: 0, tail: 0.42 },
  },
  mark: {
    ink: 0x5e3417,
    cut(c) {
      const H = [[BONE.head, 1]] as const
      const [y, z] = [1.07, 1.12]
      const tone = (i: number, j: number): readonly [number, number, number] => (i > 2 ? [0.075, 0.07, 0.065] : j === 3 || j === 4 || j === 5 ? [0.42, 0.39, 0.32] : [0.2, 0.2, 0.19])
      c.form([[z - 0.13, y + 0.0, 0.05, 0.062], [z + 0.0, y + 0.03, 0.082, 0.095], [z + 0.13, y + 0.012, 0.076, 0.082], [z + 0.25, y - 0.015, 0.05, 0.05], [z + 0.42, y - 0.045, 0.034, 0.028], [z + 0.5, y - 0.07, 0.014, 0.012]], H, tone)
      bead(c, BONE.head, [0.08, y + 0.05, z + 0.08], 0.022)
      // Wet feathers: a ragged edge down the back of the neck, along the arms and round the end of the tail.
      const dark = [0.085, 0.08, 0.075] as const
      const nape = [[1.02, 1.03], [0.88, 0.95], [0.7, 0.9], [0.52, 0.85], [0.36, 0.78]] as const
      nape.forEach(([ny, nz], i) => c.blade([[i < 2 ? BONE.neck2 : i < 4 ? BONE.neck2 : BONE.neck1, 1]], [0, ny, nz - 0.05], [0.02 * (i % 2 ? 1 : -1), ny - 0.17, nz - 0.17 - 0.02 * i], [0.03, 0.02, 0], dark, 0.5))
      for (const [F, s] of [[BONE.foreL, 1], [BONE.foreR, -1]] as const)
        for (let i = 0; i < 5; i++) c.blade([[F, 1]], [s * 0.02, -0.02 - i * 0.065, -0.02], [s * 0.055, -0.1 - i * 0.06, -0.3 + i * 0.035], [0, 0.035, 0], dark, 0.4)
      for (let i = 0; i < 6; i++) {
        const tz = -1.7 - i * 0.18
        for (const s of [-1, 1]) c.blade([[i < 2 ? BONE.tail3 : BONE.tail4, 1]], [0, 0.05, tz], [s * (0.2 - i * 0.012), 0.0, tz - 0.3], [0, 0, 0.06], dark, 0.35)
      }
    },
  },
}

/** The small ones, that come after: a hand high at the hip, all neck and tail. Their eyes are where your light finds them. */
export const PICKER: Build = {
  grow: 1.1,
  hip: 0.27,
  hipX: 0.032,
  leg: { thigh: 0.105, shin: 0.13, meta: 0.085, toes: 0.05, thick: 0.042 },
  spine: [
    [-0.66, 0.03, 0.002, 0.003],
    [-0.5, 0.02, 0.006, 0.007],
    [-0.36, 0.01, 0.011, 0.014],
    [-0.24, 0.004, 0.018, 0.023],
    [-0.14, 0.0, 0.027, 0.035],
    [-0.05, -0.002, 0.036, 0.048],
    [0.03, -0.006, 0.038, 0.052],
    [0.1, -0.006, 0.034, 0.047],
    [0.155, 0.01, 0.024, 0.036],
    [0.195, 0.04, 0.016, 0.025],
    [0.225, 0.075, 0.013, 0.019],
    [0.25, 0.108, 0.013, 0.017],
  ],
  at: [0.6, 1.6, 2.6, 3.6, 5, 7, 8.4, 9.7, 11],
  hinge: [0.112, 0.255],
  eye: [0.02, 0.013, 0.036, 0.006],
  arm: { at: [0.028, -0.03, 0.12], upper: 0.045, fore: 0.045, thick: 0.012, claw: 0.018 },
  coat: { back: [0.12, 0.13, 0.12], flank: [0.24, 0.26, 0.22], belly: [0.3, 0.3, 0.24] },
  mark: {
    ink: 0x4a3a16,
    cut(c) {
      const H = [[BONE.head, 1]] as const
      const [y, z] = [0.112, 0.255]
      c.form([[z - 0.025, y, 0.012, 0.015], [z + 0.012, y + 0.006, 0.021, 0.023], [z + 0.045, y + 0.002, 0.018, 0.018], [z + 0.09, y - 0.006, 0.01, 0.011], [z + 0.115, y - 0.01, 0.004, 0.005]], H, (i, j) => (j === 3 || j === 4 || j === 5 ? [0.36, 0.34, 0.27] : i > 2 ? [0.1, 0.1, 0.09] : [0.19, 0.2, 0.17]))
      bead(c, BONE.head, [0.0195, y + 0.012, z + 0.03], 0.006)
    },
  },
}
