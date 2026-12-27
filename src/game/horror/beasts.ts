/**
 * The large plant-eaters' night bodies (beast.ts): what each is made of. Their sizes are the day's (herbivores.ts), so a clip
 * made for the day's animal lies right on them. Their hides are the ground's own darks, in a pattern of dark and pale that a
 * coat the player painted keeps (hide.ts `dye`): bars over a painted triceratops are bars of his paint.
 */
import { taller } from '../../assets/looks/brochure/bodies/crowns/index.ts'
import type { Beast } from './beast.ts'
import { BARE, bead, type Cutter, type Section, type Tone } from './body.ts'

type P = readonly [x: number, y: number, z: number]

/** A barrel: a narrow ridge along the top, full flanks hung low, ten corners. */
const BARREL: Section = [[0, 1], [0.46, 0.84], [0.88, 0.4], [1, -0.14], [0.76, -0.7], [0, -1], [-0.76, -0.7], [-1, -0.14], [-0.88, 0.4], [-0.46, 0.84]]
/** A head or a snout: flat over the top, narrow at the jaw. */
const SKULL: Section = [[0, 1], [0.62, 0.86], [1, 0.22], [0.82, -0.5], [0.4, -1], [-0.4, -1], [-0.82, -0.5], [-1, 0.22], [-0.62, 0.86]]

const grey = (l: number, warm = 0): Tone => [l * (1 + warm), l * (1.06 + warm * 0.3), l * (1.04 - warm * 0.6)]

/**
 * One of the plates along a back: a leaf of horn as thick as a hand at its foot, standing off to its side, `lean` over. Its edge
 * is thin and wet, which is the first of it a lamp finds.
 */
function plate(c: Cutter, bones: readonly (readonly [number, number])[], [x, y, z]: P, size: number, lean: number, broken: boolean): void {
  const across = (u: number, up: number, off: number): P => [x + lean * up * size + off, y + up * size, z + u * size]
  const edge = [[-0.34, 0.02], [-0.44, 0.42], [-0.22, 0.78], broken ? [-0.05, 0.7] : [0.08, 1.12], broken ? [0.12, 0.52] : [0.3, 0.62], [0.36, 0.28], [0.26, 0]] as const
  for (const s of [1, -1]) {
    const root = c.vertex(across(-0.02, 0.05, s * 0.09 * size), bones, [0.1, 0.105, 0.1], 0.35)
    const heart = c.vertex(across(-0.04, 0.46, s * 0.05 * size), bones, [0.17, 0.165, 0.15], 1)
    const rim = edge.map(([u, up], i) => c.vertex(across(u, up, 0), bones, i > 1 && i < 5 ? [0.33, 0.31, 0.27] : [0.16, 0.16, 0.15], i > 1 && i < 5 ? 0.55 : 0.4))
    for (let i = 0; i < rim.length - 1; i++) {
      const [a, b] = [rim[i]!, rim[i + 1]!]
      const from = i === 0 || i === rim.length - 2 ? root : heart
      if (s > 0) c.tri(from, b, a)
      else c.tri(from, a, b)
    }
    if (s > 0) {
      c.tri(root, heart, rim[1]!)
      c.tri(root, rim[5]!, heart)
    } else {
      c.tri(root, rim[1]!, heart)
      c.tri(root, heart, rim[5]!)
    }
  }
}

/** The plated one: an arch of a back with the plates standing on it, a head no larger than its foot carried by the ground, and the tail. */
export const PLATED: Beast = {
  hip: 1.97,
  tail: 4,
  neck: 2,
  section: BARREL,
  even: 0,
  spine: [
    [-4.2, -0.5, 0.03, 0.04],
    [-3.6, -0.52, 0.09, 0.11],
    [-2.95, -0.47, 0.15, 0.19],
    [-2.35, -0.34, 0.24, 0.31],
    [-1.8, -0.15, 0.37, 0.46],
    [-1.25, 0.03, 0.58, 0.68],
    [-0.75, 0.13, 0.8, 0.92],
    [-0.25, 0.13, 0.93, 1.06],
    [0.3, 0.03, 0.96, 1.04],
    [0.8, -0.13, 0.86, 0.9],
    [1.2, -0.29, 0.66, 0.72],
    [1.55, -0.44, 0.45, 0.53],
    [1.9, -0.55, 0.33, 0.4],
    [2.3, -0.62, 0.26, 0.31],
    [2.7, -0.64, 0.22, 0.26],
    [2.98, -0.62, 0.2, 0.22],
  ],
  at: [0.6, 1.9, 3, 4.2, 6.6, 9.2, 11.1, 13, 15],
  hinge: [-0.61, 3.0],
  rear: { x: 0.681, y: 1.97, z: -0.76, width: 0.41 },
  front: { x: 0.59, y: 1.48, z: 1.18, width: 0.31 },
  tone: (i, j) => {
    const top = j === 0 || j === 1 || j === 9
    if (j === 5 || j === 4 || j === 6) return grey(0.4, 0.12)
    return grey(top ? 0.15 : i % 3 === 1 ? 0.2 : 0.29, 0.02)
  },
  shank: grey(0.23),
  markInk: 0x4f2418,
  head: { rest: [-0.92, 2.85, 0.34], walk: [-0.72, 3.0, 0.16], feed: [-1.42, 2.55, 0.72], up: [-0.34, 2.95, -0.02] },
  mouth: [-0.18, 0.86],
  cut(c, { head, back }, look) {
    const great = 1 + 0.2 * taller(look, 'plates')
    const H = [[head, 1]] as const
    const [y, z] = [-0.61, 3.0]
    c.form([
      [z - 0.22, y + 0.0, 0.18, 0.2],
      [z + 0.06, y + 0.02, 0.235, 0.24],
      [z + 0.3, y - 0.02, 0.215, 0.21],
      [z + 0.58, y - 0.1, 0.15, 0.15],
      [z + 0.8, y - 0.16, 0.11, 0.1],
      [z + 0.9, y - 0.21, 0.07, 0.05],
    ], H, (i, j) => (i > 3 ? [0.1, 0.1, 0.095] : j > 2 && j < 7 ? grey(0.38, 0.1) : grey(0.22)), SKULL)
    bead(c, head, [0.215, y + 0.08, z + 0.2], 0.034)
    const places = [[-2.5, 0.5, 0.05], [-2.05, 0.66, 0.05], [-1.6, 0.86, 0.06], [-1.1, 1.06, 0.07], [-0.55, 1.2, 0.08], [0, 1.24, 0.08], [0.55, 1.1, 0.07], [1.02, 0.88, 0.06], [1.4, 0.66, 0.05], [1.75, 0.48, 0.04], [2.1, 0.36, 0.03]] as const
    places.forEach(([pz, size, off], i) => {
      const s = i % 2 ? 1 : -1
      // Its foot is on the skin there, whatever the back does under it.
      const on = heightAt(PLATED, pz)
      plate(c, back(pz), [s * off, on - 0.07, pz], size * great, s * 0.2, i === 4)
    })
    // Four spikes at the tail's end, one of them short.
    for (const s of [1, -1]) for (const [k, pz] of [[0, -3.35], [1, -3.8]] as const) {
      const short = s < 0 && k === 1
      const reach = short ? 0.42 : 1
      c.horn([[0.04 * s, -0.47, pz, 0.09], [0.34 * s * reach + 0.02 * s, -0.33, pz - 0.18 * reach, 0.06], [0.86 * s * reach, -0.1, pz - 0.5 * reach, short ? 0.035 : 0.008]], back(pz), (i) => (i === 0 ? [0.2, 0.18, 0.15] : [0.5, 0.45, 0.35]))
    }
  },
}

/** Half round from side to side: where the shield's rim stands at the `i`th of `n` places. */
const SHIELD = { places: 15, from: -2.18, to: 2.18 } as const

/** The horned one: a head a third as long as it is, its shield up behind, carried low in front of a body like a boulder. */
export const HORNED: Beast = {
  hip: 2.01,
  tail: 4,
  neck: 2,
  section: BARREL,
  even: 1,
  spine: [
    [-3.95, -0.78, 0.03, 0.04],
    [-3.35, -0.7, 0.12, 0.15],
    [-2.75, -0.52, 0.22, 0.29],
    [-2.15, -0.26, 0.38, 0.47],
    [-1.6, -0.03, 0.62, 0.72],
    [-1.05, 0.07, 0.9, 0.95],
    [-0.45, 0.09, 1.06, 1.1],
    [0.15, 0.02, 1.1, 1.12],
    [0.7, -0.03, 1.02, 1.04],
    [1.15, -0.06, 0.84, 0.9],
    [1.5, -0.06, 0.66, 0.76],
    [1.75, -0.04, 0.56, 0.64],
    [1.98, -0.02, 0.46, 0.54],
  ],
  at: [0.6, 1.7, 2.7, 3.7, 5.4, 8.4, 10, 11, 12],
  hinge: [0.03, 1.94],
  rear: { x: 0.74, y: 2.01, z: -1.11, width: 0.45 },
  front: { x: 0.71, y: 1.92, z: 0.96, width: 0.43 },
  // Dark bars over the back, narrow at the flank.
  tone: (i, j) => {
    if (j > 3 && j < 7) return grey(0.42, 0.14)
    const bar = i % 2 === 0 && i > 1 && i < 11
    return bar ? (j === 3 || j === 7 ? grey(0.2) : grey(0.075)) : grey(j === 3 || j === 7 ? 0.32 : 0.26, 0.04)
  },
  shank: grey(0.24, 0.03),
  markInk: 0x5a2c17,
  head: { rest: [-0.62, 1.92, 0.3], walk: [-0.42, 2.0, 0.16], feed: [-0.98, 2.16, 0.5], up: [-0.08, 1.98, -0.06] },
  mouth: [-0.6, 1.72],
  cut(c, { head }, look) {
    const H = [[head, 1]] as const
    const shield = 1 + 0.2 * taller(look, 'frill'), brow = taller(look, 'horns')
    const [y, z] = [0.03, 1.94]
    c.form([
      [z - 0.3, y + 0.02, 0.44, 0.48],
      [z + 0.1, y + 0.02, 0.58, 0.56],
      [z + 0.52, y - 0.06, 0.52, 0.5],
      [z + 0.86, y - 0.18, 0.36, 0.4],
      [z + 1.26, y - 0.32, 0.26, 0.34],
      [z + 1.56, y - 0.42, 0.17, 0.27],
      [z + 1.78, y - 0.6, 0.06, 0.13],
    ], H, (i, j) => (i > 4 ? [0.085, 0.08, 0.075] : j > 2 && j < 7 ? grey(0.34, 0.12) : i === 1 || i === 3 ? grey(0.085) : grey(0.25, 0.03)), SKULL)
    // The cheeks' own small horns.
    for (const s of [1, -1]) c.horn([[0.5 * s, y - 0.3, z + 0.22, 0.13], [0.74 * s, y - 0.5, z + 0.1, 0.06], [0.84 * s, y - 0.64, z + 0.02, 0.012]], H, () => grey(0.3, 0.1), 5)
    bead(c, head, [0.475, y + 0.03, z + 0.64], 0.058)
    // The shield: a dish of bone leaning back, its rim cut in points, one of them gone.
    const { places, from, to } = SHIELD
    const at = (i: number, of: number, off = 0): P => {
      const r = of > 0.6 ? of * shield : of
      const t = from + ((to - from) * i) / (places - 1)
      const [s, k] = [Math.sin(t), Math.cos(t)]
      return [1.1 * s * r, y + 0.3 + 1.2 * k * r, z - 0.2 - 0.86 * k * r - 0.34 * Math.abs(s) * r + 0.34 * (1 - r) + off]
    }
    const chipped = 11
    const row = (r: (i: number) => number, off: number, tone: (i: number) => Tone, mark: (i: number) => number = () => 0): number[] => Array.from({ length: places }, (_, i) => c.vertex(at(i, r(i), off), H, tone(i), mark(i)))
    const spot = (i: number): number => (i === 3 || i === 4 || i === 10 || i === 11 ? 1 : 0)
    const inner = row(() => 0.42, 0.02, () => grey(0.1))
    const mid = row(() => 0.76, 0, (i) => (spot(i) ? [0.2, 0.16, 0.12] : i % 2 ? grey(0.085) : grey(0.27)), spot)
    const rim = row((i) => (i === chipped ? 0.8 : 0.98), 0, () => grey(0.1))
    const behind = row((i) => (i === chipped ? 0.78 : 0.96), -0.09, () => grey(0.1))
    const nape = row(() => 0.4, -0.22, () => grey(0.12))
    for (let i = 0; i < places - 1; i++) {
      for (const [p, o] of [[inner, mid], [mid, rim], [rim, behind], [behind, nape]] as const) {
        c.tri(p[i]!, o[i]!, p[i + 1]!)
        c.tri(p[i + 1]!, o[i]!, o[i + 1]!)
      }
      if (i !== chipped && i !== chipped - 1) {
        const tip = c.vertex(at(i + 0.5, 1.13, -0.05), H, grey(0.42, 0.2), BARE)
        c.tri(rim[i]!, tip, rim[i + 1]!)
        c.tri(behind[i + 1]!, tip, behind[i]!)
      }
    }
    const bone = (i: number): Tone => (i === 0 ? [0.18, 0.165, 0.14] : i === 1 ? [0.36, 0.33, 0.26] : [0.56, 0.51, 0.4])
    const longer = (p: readonly (readonly [number, number, number, number])[]) => p.map(([px, py, pz, r]) => [px * (1 + 0.1 * brow), y + 0.32 + (py - y - 0.32) * (1 + 0.24 * brow), z + 0.42 + (pz - z - 0.42) * (1 + 0.17 * brow), r * (1 + 0.14 * brow)] as const)
    c.horn(longer([[0.36, y + 0.32, z + 0.42, 0.19], [0.47, y + 0.55, z + 0.8, 0.145], [0.6, y + 0.86, z + 1.2, 0.1], [0.7, y + 1.3, z + 1.56, 0.012]]), H, bone, 6)
    // One horn went a long time ago; one that was bred for them has both.
    c.horn(longer(brow ? [[-0.36, y + 0.32, z + 0.42, 0.19], [-0.47, y + 0.55, z + 0.8, 0.145], [-0.6, y + 0.86, z + 1.2, 0.1], [-0.7, y + 1.3, z + 1.56, 0.012]] : [[-0.36, y + 0.32, z + 0.42, 0.19], [-0.47, y + 0.55, z + 0.8, 0.145], [-0.55, y + 0.74, z + 1.06, 0.115], [-0.56, y + 0.8, z + 1.12, 0.05]]), H, bone, 6)
    c.horn([[0, y + 0.02, z + 1.14, 0.15], [0, y + 0.26, z + 1.26, 0.09], [0, y + 0.44, z + 1.27, 0.015]], H, bone, 5)
  },
}

const NECK = [0.8, 0.7, 0.6, 0.52, 0.45, 0.4, 0.36, 0.33, 0.31, 0.29, 0.28]
const TAIL = [1.1, 0.9, 0.74, 0.6, 0.48, 0.38, 0.29, 0.21, 0.145, 0.08, 0.02]
const LONG = { rump: -3.12, tail: 0.88, withers: 2.41, neck: 0.93 } as const

/** The gentle one: ribs the size of a shed over four posts, and a neck that goes up out of the light. */
export const LONGNECK: Beast = {
  hip: 3.67,
  tail: 11,
  neck: 11,
  jointed: true,
  section: BARREL,
  even: 0,
  spine: [
    ...TAIL.map((r, i): readonly [number, number, number, number] => [LONG.rump - LONG.tail * i, 0, r * 0.92, r]).reverse(),
    [-2.55, 0.05, 1.36, 1.5],
    [-1.75, 0.02, 1.6, 1.84],
    [-0.9, -0.07, 1.7, 1.94],
    [0, -0.18, 1.7, 1.86],
    [0.85, -0.24, 1.54, 1.62],
    [1.6, -0.22, 1.28, 1.3],
    ...NECK.map((r, i): readonly [number, number, number, number] => [LONG.withers + LONG.neck * i, 0, r * 0.86, r]),
  ],
  at: [...TAIL.map((_, i) => i), 12.6, 15.4, ...NECK.map((_, i) => 17 + i), 27],
  hinge: [0, LONG.withers + LONG.neck * 10],
  rear: { x: 1.08, y: 3.67, z: -1.95, width: 0.74 },
  front: { x: 0.942, y: 3.24, z: 1.88, width: 0.62 },
  tone: (i, j) => {
    if (j > 3 && j < 7) return grey(0.31, 0.08)
    return grey(j < 2 || j === 9 ? 0.14 : i % 4 === 1 ? 0.18 : 0.27, 0.02)
  },
  shank: grey(0.22),
  markInk: 0x2b3a3c,
  // Its neck is the day's own, joint by joint (`jointed`).
  head: { rest: [0, 0, 0], walk: [0, 0, 0], feed: [0, 0, 0], up: [0, 0, 0] },
  mouth: [-0.18, 1.28],
  cut(c, { head, back }) {
    const H = [[head, 1]] as const
    const z = LONG.withers + LONG.neck * 10
    c.form([
      [z - 0.3, 0, 0.26, 0.28],
      [z + 0.1, 0.02, 0.42, 0.42],
      [z + 0.45, 0, 0.38, 0.38],
      [z + 0.8, -0.1, 0.27, 0.25],
      [z + 1.15, -0.14, 0.29, 0.21],
      [z + 1.32, -0.18, 0.2, 0.12],
    ], H, (i, j) => (j > 2 && j < 7 ? grey(0.36, 0.1) : i > 3 ? grey(0.13) : grey(0.22)), SKULL)
    bead(c, head, [0.4, 0.1, z + 0.34], 0.06)
    // What the river left on it.
    c.blade(H, [0.22, -0.3, z + 1.0], [0.3, -1.0, z + 1.06], [0.03, 0, 0.04], [0.1, 0.12, 0.085])
    // The spines down its back, worn to nubs.
    for (let i = 0; i < 9; i++) {
      const pz = -2.6 + 0.62 * i
      const on = heightAt(LONGNECK, pz)
      c.blade(back(pz), [0, on - 0.06, pz + 0.12], [0, on + 0.2, pz - 0.2], [0.05, 0, 0.1], grey(0.1))
    }
  },
}

/** How high over the hips the top of a back is at `z`. */
function heightAt({ spine }: Beast, z: number): number {
  for (let i = 1; i < spine.length; i++) if (z <= spine[i]![0]) {
    const [a, b] = [spine[i - 1]!, spine[i]!]
    const k = (z - a[0]) / (b[0] - a[0])
    return a[1] + a[3] + (b[1] + b[3] - a[1] - a[3]) * k
  }
  return 0
}
