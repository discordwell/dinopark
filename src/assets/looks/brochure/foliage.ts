import { arc, growing, growingAt, random, tile, type Cut, type V } from './ink.ts'

// Underleaf, side, sun side, folded tops and tips. A tier consists of two
// pentagons and an underside tapered into the crotch of the branch.
const foliage = [
  ['#0c574b', '#107954', '#22994d', '#55bd45', '#8eda4a'],
  ['#145e45', '#368f3d', '#70ba33', '#a3d733', '#ddeb54'],
  ['#87323b', '#be412b', '#f06b24', '#ff9330', '#ffca46'],
] as const

function tier(
  m: Cut,
  form: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  angle: number,
  light: boolean,
) {
  const palette = foliage[form]!
  const ring = (top: boolean) =>
    Array.from({ length: 5 }, (_, i): V => {
      const [a, b] = arc(i + angle + (top ? 0.28 : 0), 5)
      const r = w * (top ? (form === 1 ? 0.34 : 0.57) : 1)
      return [
        x + r * a - (top ? 0.1 * w : 0),
        y + (top ? h : h * (0.36 + 0.14 * Math.cos(4 * i))),
        z + 0.9 * r * b,
      ]
    })
  const skirt = ring(false),
    crown = ring(true)
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5
    m.tri(palette[light ? 1 : 0], [x, y, z], skirt[j]!, skirt[i]!)
    m.tri(palette[light ? 2 : 1], skirt[i]!, skirt[j]!, crown[j]!)
    m.tri(palette[light ? 3 : 2], skirt[i]!, crown[j]!, crown[i]!)
    if (i > 0 && i < 4) m.tri(palette[light ? 4 : 3], crown[0]!, crown[i]!, crown[j]!)
  }
}

/** Three distinct outlines in the same timber. Spreading almond, rising
 * lime, and a double parasol of copper flowers. The shelf uses two tiers. */
export const broadleaf = growing(function broadleaf(m: Cut, form: number, simple = false, branch = false) {
  const tall = form === 1
  if (!branch)
    m.lathe(
      '#90452b',
      [
        [0, 0.4, 0.36],
        [4, 0.18, 0.17, 0.22, 0],
      ],
      4,
      false,
    )
  if (!simple && !branch) {
    for (const s of [-1, 1]) {
      const tip: V = [s * 1.87, 3.97, 0]
      const b: V = [0.1, 1.66, 0]
      const c: V = [s * 0.08, 2.52, -0.21]
      const d: V = [s * 0.08, 2.52, 0.21]
      m.tri('#b05e32', b, c, tip)
      m.tri('#914032', b, tip, d)
      m.tri('#c5793d', c, d, tip)
    }
  }
  if (form === 2) {
    tier(m, form, -1.23, 2.6, 0.04, 2.84, 2.57, 0.22, false)
    tier(m, form, 1.38, 3.35, 0.12, 2.73, 2.31, 0.61, false)
    tier(m, form, -0.22, 4.43, -0.8, 2.43, 1.91, 0.09, true)
  } else {
    tier(m, form, 0, tall ? 2.27 : 2.53, 0, tall ? 2.98 : 3.84, tall ? 3.45 : 2.46, 0.39, false)
    if (!simple) tier(m, form, tall ? 1.65 : -1.64, 3.07, 0.82, tall ? 1.77 : 2.36, tall ? 2.77 : 2.66, 0.5, false)
    tier(m, form, tall ? -0.6 : 0.51, 4.13, -0.38, tall ? 2.13 : 2.57, tall ? 3.35 : 2.71, 0.02, true)
  }
})

/** Folded ground leaves radiating from a low woody centre. */
export const spray = growingAt(function spray(m: Cut, x: number, y: number, z: number, w: number, h: number, n: number = 6) {
  for (let i = 0; i < n; i++) {
    const [a, b] = arc(i + 0.21, n)
    const lift = h * (i % 2 ? 1 : 0.62)
    const tip: V = [x + w * a, y + lift, z + w * b]
    const root: V = [x, y, z]
    for (const s of [-1, 1]) {
      const colour = s === 1 ? (i % 2 ? '#9ed638' : '#61bd45') : i % 2 ? '#328e39' : '#117959'
      m.tri(colour, root, tip, [
        x + w * (0.58 * a + 0.27 * b * s),
        y + lift * 0.35,
        z + w * (0.58 * b - 0.27 * a * s),
      ])
    }
  }
})

export const shrub = growingAt(function shrub(m: Cut, x: number, y: number, z: number, r: number, h: number, colour: string) {
  const p = (i: number, scale: number): V => {
    const [a, b] = arc(i + 0.33, 5)
    return [x + r * scale * a, y + h * (scale === 1 ? 0.36 : 0.83), z + 0.8 * r * scale * b]
  }
  for (let i = 0; i < 5; i++) {
    const a = p(i, 1),
      b = p(i + 1, 1),
      c = p(i + 1, 0.56),
      d = p(i, 0.56)
    m.tri('#146349', [x, y, z], a, b)
    m.quad(i % 2 ? '#229a48' : '#489f36', a, b, c, d)
    m.tri('#85cc38', d, c, [x, y + h, z])
    if (i % 2) continue
    const u = x + (c[0] - x) * 0.76,
      v = z + (c[2] - z) * 0.76
    const t = Math.min(0.37, r * 0.19)
    const a1: V = [u - t, y + h * 0.97, v],
      b1: V = [u + t, y + h, v]
    m.tri(colour, a1, b1, [u, y + h, v + t])
    m.tri(colour, a1, b1, [u, y + h * 1.06, v - t])
    m.tri(
      '#ffe679',
      [u - t * 0.48, y + h * 1.065, v],
      [u + 0.52 * t, y + h * 1.07, v],
      [u, y + h * 1.08, v + t * 0.63],
    )
  }
})

// Overlapping folded leaves planted right to the ground. A round crown
// with upright tips, even when there is only a silhouette behind a flare.
export const cup = growing(function cup(m: Cut, width: number, height: number, turn: number, flower?: string) {
  for (let i = 0; i < 7; i++) {
    const [s, c] = arc(i + turn, 7)
    const p = (r: number, y: number, u = 0): V =>
      [(r*s + u*c)*width, y*height, (r*c - u*s)*width]
    const high = .65 + .17*Math.cos(i*4)
    const toe = p(.68, 0), fold = p(.98, .34), tip = p(.69, high)
    for (const a of [-1,1]) {
      const foot = p(.69, 0, a*.43), shoulder = p(.73, .45, a*.43)
      m.tri('#155644', toe, foot, fold)
      m.tri(a > 0 ? '#297f50' : '#1d604a', fold, foot, shoulder)
      m.tri(a > 0 ? '#92bd3e' : '#499346', fold, shoulder, tip)
      m.tri(flower && i%2 ? flower : '#76ae3e', shoulder, tip, p(0, 1))
    }
  }
})

const CUT_LEAF = ['#2f6b34', '#3f8040', '#26562f', '#54913f', '#1f4a2b'] as const

/** Broad leaves thrown up from a point, filling a height and a radius. */
/** A cut leaf from its foot out: along its rib, how high and how broad it is at each joint. */
const RIB = [[0.02, 0, 0.35], [0.4, 0.84, 0.9], [0.76, 0.94, 0.8], [1, 0.62, 0.06]] as const

export function clump(m: Cut, x: number, y: number, z: number, r: number, h: number, seed: number, n = 12, foot = y): void {
  const rng = random(seed)
  // By night a player stands with his face in it: cut leaves, as the land's ferns have (2026-12-23, playtest one-1, 111: "the bushes look like cut stones").
  if (m.night) {
    const was = m.surface
    m.surface = tile.sedge
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rng() * 0.6
      const [up, out] = ([[1, 0.6], [0.5, 1.15], [0.78, 1], [0.34, 0.9]] as const)[i % 4]!
      const [tall, wide] = [h * up * (0.85 + rng() * 0.25), r * out * (0.9 + rng() * 0.3)]
      const [sn, cs] = [Math.sin(a), Math.cos(a)]
      const broad = 0.09 + r * 0.16
      const at = (j: number, side: number): readonly [V, number, number] => {
        const [t, v, b] = RIB[j]!
        const by = side * broad * b
        return [[x + sn * wide * t + cs * by, y + v * tall - Math.abs(by) * 0.45, z + cs * wide * t - sn * by], t, side]
      }
      for (const side of [-1, 1]) for (let j = 0; j + 1 < RIB.length; j++) m.frond(CUT_LEAF[(i + seed + (side > 0 ? 2 : 0)) % CUT_LEAF.length]!, foot, [at(j, 0), at(j, side), at(j + 1, side), at(j + 1, 0)])
    }
    m.surface = was
    return
  }
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * 0.6
    const out = r * (0.6 + 0.5 * rng())
    const up = h * (0.55 + 0.45 * rng())
    const w = 0.09 + r * 0.15
    const [dx, dz] = [Math.sin(a), Math.cos(a)]
    const c = CUT_LEAF[(i + seed) % CUT_LEAF.length]!
    const mid = [x + dx * out * 0.5, y + up, z + dz * out * 0.5] as const
    const tip = [x + dx * out, y + up * 0.62, z + dz * out] as const
    m.tri(c, [x, y, z], [mid[0] - dz * w, mid[1], mid[2] + dx * w], [mid[0] + dz * w, mid[1] - 0.05, mid[2] - dx * w])
    m.tri(CUT_LEAF[(i + seed + 2) % CUT_LEAF.length]!, [mid[0] - dz * w, mid[1], mid[2] + dx * w], [...tip], [mid[0] + dz * w, mid[1] - 0.05, mid[2] - dx * w])
  }
}
