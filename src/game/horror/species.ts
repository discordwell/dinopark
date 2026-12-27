/**
 * The night's animals, by kind: their lengths, their coats in the dark, and the one mark a player knows each by. The coats
 * are the ground's own darks; a mark is the day's colour gone to what rain and a poor lamp leave of it.
 */
import { taller } from '../../assets/looks/brochure/bodies/crowns/index.ts'
import { PART } from '../../assets/looks/brochure/bodies/markings.ts'
import { FRAMES } from '../../core/data/nightBodies.ts'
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
  ...FRAMES.velociraptor,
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
  ...FRAMES.dilophosaurus,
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
  ...FRAMES.gallimimus,
  eye: [0.09, 0.05, 0.1, 0.02],
  mouth: [-0.08, 0.5],
  arm: { at: [0.23, -0.17, 0.46], upper: 0.3, fore: 0.32, thick: 0.05, claw: 0.1 },
  coat: { back: [0.13, 0.14, 0.14], flank: [0.26, 0.27, 0.25], belly: [0.33, 0.32, 0.27] },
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
  ...FRAMES.compy,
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
