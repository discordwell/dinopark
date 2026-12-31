import { Quaternion, Vector3 } from 'three'
import type { Press } from '../ink.ts'
import { BONES, DIGITS, FINGERS, framesOf, type Bone, type Digit, type HandPose } from './bones.ts'
import { SKIN } from './hand.ts'
import { meshOf, type DrawnHand, type HandMesh } from './skin.ts'

/**
 * His hand: one closed skin over the bones of bones.ts. The palm is a tube of rows from the wrist to the knuckles, each finger has its own columns in it from the wrist on, and grows out of it past the web to the next;
 * the thumb grows out of a gap in its side. What is before a joint never comes past the plane that halves its bend and what is behind it never comes before it, so that the inside of a bent finger folds and is not crushed.
 */
const SIDES = 10
const STEP = (2 * Math.PI) / SIDES
/** A section round a bone, from the middle of its back toward `across`: flatter than round over the back. */
const ROUND = Array.from({ length: SIDES }, (_, k) => {
  const [s, c] = [Math.sin(k * STEP), Math.cos(k * STEP)], pow = (x: number, p: number): number => Math.sign(x) * Math.abs(x) ** p
  return { x: pow(s, 0.86), z: pow(c, 0.88) } as const
})

/** A ring round a finger: on which bone, how far along it, and how wide, how high over the bone and how deep under it, in the bone's own thickness there. A `fold` lies on the joint at the bone's start. */
interface Ring { readonly bone: 0 | 1 | 2; readonly along: number; readonly wide: number; readonly over: number; readonly under: number; readonly fold?: true }
const FINGER_RINGS: readonly Ring[] = [
  { bone: 0, along: 0.43, wide: 0.99, over: 1.0, under: 1.2 },
  { bone: 0, along: 0.64, wide: 1.0, over: 0.96, under: 1.18 },
  { bone: 0, along: 0.86, wide: 1.05, over: 1.03, under: 1.04 },
  { bone: 1, along: 0, wide: 1.13, over: 1.14, under: 0.92, fold: true },
  { bone: 1, along: 0.17, wide: 1.06, over: 1.0, under: 1.05 },
  { bone: 1, along: 0.5, wide: 1.02, over: 0.93, under: 1.15 },
  { bone: 1, along: 0.83, wide: 1.04, over: 0.98, under: 1.0 },
  { bone: 2, along: 0, wide: 1.09, over: 1.05, under: 0.9, fold: true },
  { bone: 2, along: 0.2, wide: 1.09, over: 0.94, under: 1.08 },
  { bone: 2, along: 0.44, wide: 1.15, over: 0.88, under: 1.26 },
  { bone: 2, along: 0.69, wide: 1.1, over: 0.8, under: 1.2 },
  { bone: 2, along: 0.88, wide: 0.79, over: 0.58, under: 0.84 },
  { bone: 2, along: 0.97, wide: 0.42, over: 0.3, under: 0.44 },
]
const THUMB_RINGS: readonly Ring[] = [
  { bone: 0, along: 0.6, wide: 1.1, over: 1.0, under: 1.22 },
  { bone: 0, along: 0.84, wide: 1.06, over: 1.02, under: 1.12 },
  { bone: 1, along: 0, wide: 1.12, over: 1.12, under: 0.98, fold: true },
  { bone: 1, along: 0.17, wide: 1.05, over: 1.0, under: 1.05 },
  { bone: 1, along: 0.5, wide: 1.0, over: 0.92, under: 1.12 },
  { bone: 1, along: 0.83, wide: 1.04, over: 0.97, under: 1.0 },
  { bone: 2, along: 0, wide: 1.06, over: 1.02, under: 0.87, fold: true },
  { bone: 2, along: 0.19, wide: 1.1, over: 0.88, under: 1.02 },
  { bone: 2, along: 0.42, wide: 1.2, over: 0.82, under: 1.17 },
  { bone: 2, along: 0.68, wide: 1.15, over: 0.74, under: 1.1 },
  { bone: 2, along: 0.88, wide: 0.86, over: 0.54, under: 0.78 },
  { bone: 2, along: 0.97, wide: 0.45, over: 0.28, under: 0.4 },
]
/** The thumb leaves the hand aslant: how far on along its first bone each side of its first ring lies, from the middle of its back round by the forefinger's side. */
const THUMB_ROOT = [0.62, 0.8, 0.98, 1.0, 0.84, 0.62, 0.46, 0.38, 0.38, 0.46] as const
/** The nail: from which ring to which, between the columns either side of the middle. */
const NAIL = { finger: [9, 11], thumb: [8, 10] } as const

/** Rows of the palm before the knuckles, from the wrist up, millimetres: how far along, out to the thumb's edge and to the little finger's, how high its back stands and how deep its palm. */
const ROWS = [
  { y: 11, thumb: 28.5, little: -27.5, back: 17.5, palm: 17 },
  { y: 27, thumb: 35, little: -33, back: 18, palm: 14.5 },
  { y: 45, thumb: 39, little: -37.5, back: 17, palm: 12.5 },
  { y: 63, thumb: 41, little: -40, back: 15.5, palm: 12 },
] as const
/** Where the four long bones of the hand begin at the wrist, across it, millimetres. */
const FAN = [15, 4.5, -6.5, -16.5] as const
const COLUMNS = 34
/** The rows, and columns either side of the hand's edge, between which the thumb comes out; round that gap in the order of the thumb's own ring. */
const GAP = [[2, 1], [3, 1], [3, 0], [3, 33], [3, 32], [2, 32], [1, 32], [1, 33], [1, 0], [1, 1]] as const
/** Rows of the wrist on along the arm, millimetres: how far, half its width and half its depth. */
const WRIST = [[0, 26.5, 18.5], [10, 24.8, 17.6], [21, 24.2, 17.4], [33, 23.6, 17.2]] as const

const smooth = (x: number): number => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k) }
const hump = (x: number, y: number, [cx, cy, rx, ry, high]: readonly number[]): number => high! * Math.exp(-(((x - cx!) / rx!) ** 2) - ((y - cy!) / ry!) ** 2)
/** The ball of the thumb, that of the little finger's side, and the pads under the fingers. */
const BALL = [21, 31, 15, 24, 11], EDGE = [-23, 30, 12, 26, 6.5], PADS = [2, 74, 34, 12, 2.5]

type Ink = readonly [number, number, number]
const inkOf = (hex: string): Ink => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as unknown as Ink
const mixed = (a: Ink, b: Ink, k: number): Ink => [0, 1, 2].map((i) => a[i]! + (b[i]! - a[i]!) * Math.max(0, Math.min(1, k))) as unknown as Ink
const dim = (a: Ink, k: number): Ink => [a[0] * k, a[1] * k * (0.94 + 0.06 * k), a[2] * k * (0.9 + 0.1 * k)]
const FLESH = inkOf(SKIN.skin), LIGHT = inkOf(SKIN.light), PALM = inkOf(SKIN.palm), FLUSH = inkOf('#b5745f'), CREASE = inkOf('#6d4437'), NAIL_INK = inkOf('#d9b3a4'), NAIL_END = inkOf('#e6cdbd')

/** Draws one right hand. */
export function drawHand(): DrawnHand {
  const at: number[] = [], ink: number[] = [], facets: [number, number, number][] = []
  const point = (c: Ink): number => { at.push(0, 0, 0); ink.push(...c); return at.length / 3 - 1 }
  const quad = (a: number, b: number, c: number, d: number): void => { facets.push([a, b, c], [a, c, d]) }

  // ---- the points: the wrist's rows, the palm's, the fingers' and the thumb's rings
  const wrist = WRIST.map((_, r) => Array.from({ length: COLUMNS / 2 }, () => point(dim(FLESH, r === 0 ? 0.92 : 0.86))))
  const wristEnd = point(dim(FLESH, 0.6))
  /** The column of finger `f` (0 the forefinger) at its section's side `k`, where the palm has one: 9, 0, 1 over the back, 6, 5, 4 under it; and the furrow between it and the next. */
  const overOf = (f: number, k: 9 | 0 | 1): number => 1 + 4 * f + (k + 1) % 10
  const underOf = (f: number, k: 4 | 5 | 6): number => 18 + 4 * (3 - f) + (k - 4)
  const furrowOver = (f: number): number => 4 + 4 * f, furrowUnder = (f: number): number => 21 + 4 * (2 - f)
  const EDGES = { thumbOver: 0, thumbUnder: 33, littleOver: 16, littleUnder: 17 } as const
  const under = (c: number): boolean => c > 16
  const isFurrow = (c: number): boolean => (c < 16 ? c % 4 === 0 && c > 0 : c > 17 && c < 33 && (c - 21) % 4 === 0)
  const isTendon = (c: number): boolean => c < 16 && c % 4 === 2
  const palmInk = (r: number, c: number): Ink => {
    const edge = c === 0 || c === 16 ? 0.93 : c === 17 || c === 33 ? 0.9 : 1
    if (under(c)) {
      // Paler than the back, and dark along the two creases that cross it and the one round the ball of the thumb.
      const crease = r === 4 ? 0.34 : r === 3 && c > 22 ? 0.3 : r === 2 && c > 23 && c < 27 ? 0.34 : r === 1 && c > 22 && c < 25 ? 0.34 : 0
      return dim(mixed(mixed(PALM, FLUSH, r === 1 || r === 4 ? 0.25 : 0.08), CREASE, crease), edge * (isFurrow(c) && r > 5 ? 0.74 : 0.97))
    }
    const knuckle = r === 5 ? (isFurrow(c) ? 0 : 0.42) : r === 6 ? 0.18 : 0
    return dim(mixed(mixed(FLESH, LIGHT, r < 5 ? (isTendon(c) ? 0.14 : 0.1) : r === 5 && isTendon(c) ? 0.12 : 0), FLUSH, knuckle), edge * (isFurrow(c) ? [1, 1, 0.98, 0.96, 0.92, 0.78, 0.66][r]! : 1))
  }
  // Rows 0 to 3 are ROWS; 4 lies before the knuckles, 5 on them, 6 past them.
  const palm = Array.from({ length: 7 }, (_, r) => Array.from({ length: COLUMNS }, (_, c) => point(palmInk(r, c))))
  const collar = Array.from({ length: SIDES }, (_, k) => point(dim(mixed(k >= 4 && k <= 6 ? PALM : FLESH, FLUSH, 0.15), k === 2 || k === 3 ? 0.86 : 1)))

  const ringInk = (rings: readonly Ring[], j: number, k: number, thumb: boolean): Ink => {
    const r = rings[j]!, back = ROUND[k]!.z, side = Math.abs(ROUND[k]!.x), last = r.bone === 2
    let c = back < -0.2 ? mixed(PALM, FLESH, 0.25) : mixed(FLESH, LIGHT, back > 0.9 && !r.fold ? 0.22 : 0)
    // Redder over the joints and at the ends.
    if (r.fold === true) c = mixed(c, FLUSH, back > 0.5 ? 0.5 : 0.2)
    if (last && r.along > 0.3) c = mixed(c, FLUSH, 0.38)
    // The creases inside a joint, and the wrinkles over it.
    if (r.fold === true) c = mixed(c, CREASE, back < -0.2 ? 0.5 : back > 0.9 ? 0.26 : 0.1)
    if (j === 0 && !thumb) c = mixed(c, CREASE, back < -0.2 ? 0.28 : 0)
    // A finger's sides lie in one another's shade.
    const shade = thumb ? 0.12 : 0.34
    return dim(c, 1 - shade * Math.max(0, side - 0.5) * 2 * (last && r.along > 0.6 ? 0.45 : 1))
  }
  const tube = (rings: readonly Ring[], thumb: boolean): { readonly rings: number[][]; readonly tip: number; readonly nail: number[][] } => {
    const [from, to] = NAIL[thumb ? 'thumb' : 'finger']
    const points = rings.map((_, j) => Array.from({ length: SIDES }, (_, k) => {
      const c = ringInk(rings, j, k, thumb), rim = j >= from - 1 && j <= to && (k <= 1 || k === 9 || ((k === 2 || k === 8) && j >= from))
      return point(rim ? mixed(c, CREASE, j === from ? 0.62 : j === from - 1 ? 0.12 : 0.42) : c)
    }))
    const nail = Array.from({ length: to - from + 1 }, (_, j) => [9, 0, 1].map((k) => point(j === to - from ? NAIL_END : mixed(NAIL_INK, LIGHT, k === 0 ? 0.35 : 0))))
    return { rings: points, nail, tip: point(mixed(PALM, FLUSH, 0.45)) }
  }
  const tubes = FINGERS.map(() => tube(FINGER_RINGS, false)), thumb = tube(THUMB_RINGS, true)

  // ---- the facets between them
  const cover = (t: ReturnType<typeof tube>, isThumb: boolean): readonly [number, number] => {
    const start = facets.length, [from, to] = NAIL[isThumb ? 'thumb' : 'finger']
    for (let j = 1; j < t.rings.length; j++) for (let k = 0; k < SIDES; k++) {
      const n = (k + 1) % SIDES, nailed = j > from && j <= to && (k === 9 || k === 0)
      if (nailed) { const i = (k + 1) % 10, [a, b] = [t.nail[j - 1 - from]!, t.nail[j - from]!]; quad(a[i]!, a[i + 1]!, b[i + 1]!, b[i]!) } else quad(t.rings[j - 1]![k]!, t.rings[j - 1]![n]!, t.rings[j]![n]!, t.rings[j]![k]!)
    }
    const end = t.rings.at(-1)!
    for (let k = 0; k < SIDES; k++) facets.push([end[k]!, end[(k + 1) % SIDES]!, t.tip])
    return [start, facets.length]
  }
  const digits = Object.fromEntries([...FINGERS.map((name, f) => [name, cover(tubes[f]!, false)]), ['thumb', cover(thumb, true)]]) as unknown as DrawnHand['digits']

  for (let r = 1; r < wrist.length; r++) for (let i = 0; i < COLUMNS / 2; i++) { const n = (i + 1) % (COLUMNS / 2); quad(wrist[r]![i]!, wrist[r]![n]!, wrist[r - 1]![n]!, wrist[r - 1]![i]!) }
  for (let i = 0; i < COLUMNS / 2; i++) {
    const n = (i + 1) % (COLUMNS / 2), [a, b, c] = [palm[0]![2 * i]!, palm[0]![2 * i + 1]!, palm[0]![(2 * i + 2) % COLUMNS]!], [p, q] = [wrist[0]![i]!, wrist[0]![n]!], end = wrist.at(-1)!
    facets.push([p, b, a], [p, q, b], [q, c, b], [wristEnd, end[n]!, end[i]!])
  }
  for (let r = 1; r < palm.length; r++) for (let c = 0; c < COLUMNS; c++) {
    const n = (c + 1) % COLUMNS, inGap = (r === 2 || r === 3) && (c === 0 || c >= 32)
    if (!inGap) quad(palm[r - 1]![c]!, palm[r - 1]![n]!, palm[r]![n]!, palm[r]![c]!)
  }
  // The thumb out of its gap.
  for (let k = 0; k < SIDES; k++) {
    const n = (k + 1) % SIDES, hole = (i: number): number => palm[GAP[i]![0]]![GAP[i]![1]]!
    quad(hole(k), hole(n), collar[n]!, collar[k]!)
    quad(collar[k]!, collar[n]!, thumb.rings[0]![n]!, thumb.rings[0]![k]!)
  }
  // The fingers out of the last row, and the webs between them.
  const last = palm[6]!
  FINGERS.forEach((_, f) => {
    const root = tubes[f]!.rings[0]!, o = (k: 9 | 0 | 1): number => last[overOf(f, k)]!, u = (k: 4 | 5 | 6): number => last[underOf(f, k)]!
    quad(o(9), o(0), root[0]!, root[9]!)
    quad(o(0), o(1), root[1]!, root[0]!)
    quad(u(4), u(5), root[5]!, root[4]!)
    quad(u(5), u(6), root[6]!, root[5]!)
    if (f === 0) {
      quad(last[EDGES.thumbOver]!, o(9), root[9]!, root[8]!)
      quad(last[EDGES.thumbUnder]!, last[EDGES.thumbOver]!, root[8]!, root[7]!)
      quad(u(6), last[EDGES.thumbUnder]!, root[7]!, root[6]!)
    }
    if (f === 3) {
      quad(o(1), last[EDGES.littleOver]!, root[2]!, root[1]!)
      quad(last[EDGES.littleOver]!, last[EDGES.littleUnder]!, root[3]!, root[2]!)
      quad(last[EDGES.littleUnder]!, u(4), root[4]!, root[3]!)
      return
    }
    const next = tubes[f + 1]!.rings[0]!, over = last[furrowOver(f)]!, below = last[furrowUnder(f)]!
    quad(o(1), over, root[2]!, root[1]!)
    quad(over, last[overOf(f + 1, 9)]!, next[9]!, next[8]!)
    facets.push([over, next[8]!, root[2]!])
    quad(last[underOf(f + 1, 6)]!, below, next[7]!, next[6]!)
    quad(below, u(4), root[4]!, root[3]!)
    facets.push([below, root[3]!, next[7]!])
    quad(root[2]!, next[8]!, next[7]!, root[3]!)
  })
  // Between two fingers it is dark.
  for (let f = 0; f < 3; f++) for (const p of [last[furrowOver(f)]!, last[furrowUnder(f)]!]) for (let i = 0; i < 3; i++) ink[p * 3 + i]! *= 0.86

  const balls = Object.fromEntries(DIGITS.map((d) => { const t = d === 'thumb' ? thumb : tubes[FINGERS.indexOf(d)]!, n = t.rings.length; return [d, [n - 4, n - 3].flatMap((j) => [4, 5, 6].map((k) => t.rings[j]![k]!))] })) as unknown as Record<Digit, number[]>

  // ---- how it bends
  const place = Float32Array.from(at)
  const p = new Vector3(), q = new Quaternion(), half = new Vector3(), over = new Vector3(), O = new Vector3(), DOWN = new Vector3(0, -1, 0)
  const put = (i: number, v: Vector3): void => { place[i * 3] = v.x; place[i * 3 + 1] = v.y; place[i * 3 + 2] = v.z }
  const get = (i: number, into: Vector3): Vector3 => into.set(place[i * 3]!, place[i * 3 + 1]!, place[i * 3 + 2]!)
  /** Keeps `v`, that lies on a bone along `along`, on its side of the plane that halves the bend at `joint`: `behind` it 1, before it -1. */
  const keep = (v: Vector3, joint: Vector3, halves: Vector3, along: Vector3, side: 1 | -1): void => {
    const off = side * ((v.x - joint.x) * halves.x + (v.y - joint.y) * halves.y + (v.z - joint.z) * halves.z)
    if (off < 0.0006) v.addScaledVector(along, (side * (0.0006 - off)) / Math.max(0.2, along.dot(halves)))
  }
  const thickAt = (d: Digit, bone: number, along: number): number => { const t = BONES[d].thick; return t[bone]! + (t[bone + 1]! - t[bone]!) * along }
  const rest = framesOf({ index: [0, 0, 0, 0], middle: [0, 0, 0, 0], ring: [0, 0, 0, 0], little: [0, 0, 0, 0], thumb: [0.75, 0.35, 0.3, 0.2, 0] }).thumb.bones[0]
  const restFrame = frameQuat(rest), turnThumb = new Quaternion(), NONE = new Quaternion()

  // The palm as it lies with nothing bent, and how far each point of it goes with the thumb's first bone.
  const lies = ROWS.map((row) => Array.from({ length: COLUMNS }, (_, c): Vector3 => {
    const centre = (f: number): number => FAN[f]! + (BONES[FINGERS[f]!].at[0] * 1000 - FAN[f]!) * (row.y / 92) ** 0.9
    const f = c < 17 ? Math.floor((c - 1) / 4) : 3 - Math.floor((c - 18) / 4), n = c < 17 ? (c - 1) % 4 : (c - 18) % 4
    const middle = (row.thumb + row.little) / 2, wide = (row.thumb - row.little) / 2
    // The thumb's edge of the hand runs up to the forefinger: there the web hangs.
    const top = row === ROWS[3]
    if (c === 0 || c === 33) return new Vector3(row.thumb, row.y + (top ? 11 : 0), c === 0 ? -0.36 * row.back : 0.42 * row.palm)
    if (c === 16 || c === 17) return new Vector3(row.little, row.y, c === 16 ? -0.36 * row.back : 0.42 * row.palm)
    // Over the back from the thumb's side to the little finger's, under it back again.
    const gap = 0.5 * Math.abs(centre(Math.min(3, f + (f === 3 ? 0 : 1))) - centre(f === 3 ? 2 : f)), way = c < 17 ? 1 : -1
    const x = n === 3 ? (c < 17 ? (centre(f) + centre(f + 1)) / 2 : (centre(f) + centre(f - 1)) / 2) : centre(f) + way * (1 - n) * 0.5 * gap
    const u = (x - middle) / wide, bow = Math.sqrt(Math.max(0.05, 1 - Math.min(0.92, Math.abs(u)) ** 2.6)), y = row.y + (top && (c === 1 || c === 32) ? 5 : 0)
    if (c < 17) return new Vector3(x, y, -(row.back * bow + (n === 1 ? 0.8 : n === 3 ? -0.45 : 0) * smooth((y - 22) / 34)))
    return new Vector3(x, y, row.palm * bow + hump(x, y, BALL) + hump(x, y, EDGE) + hump(x, y, PADS))
  }))
  const goes = lies.map((row) => row.map((v, c) => {
    const from = v.clone().multiplyScalar(0.001).sub(rest.at), along = Math.max(0, Math.min(0.044, from.dot(rest.along))), off = from.addScaledVector(rest.along, -along).length()
    return (under(c) || c === 0 ? 0.62 : 0.26) * Math.exp(-((off / 0.021) ** 2)) * smooth((v.y - 6) / 22)
  }))
  const flexes = lies.map((row) => row.map((v) => smooth((-v.x - 2) / 30) * (v.y / 84) ** 2))

  const bendFinger = (d: Digit, f: number, bones: readonly [Bone, Bone, Bone], tip: Vector3): void => {
    const isThumb = d === 'thumb', rings = isThumb ? THUMB_RINGS : FINGER_RINGS, t = isThumb ? thumb : tubes[f]!, halves = [0, 1, 2].map((k) => { const b = bones[k]!, before = k === 0 ? (isThumb ? b.along : UP) : bones[k - 1]!.along; return new Vector3().addVectors(before, b.along).normalize() })
    rings.forEach((r, j) => {
      const b = bones[r.bone], thick = thickAt(d, r.bone, r.along), long = BONES[d].long[r.bone]!
      if (r.fold === true) over.addVectors(bones[r.bone - 1]!.back, b.back).normalize()
      else over.copy(b.back)
      const folds = r.fold === true ? 1 - 0.3 * Math.sqrt(Math.max(0, (1 - bones[r.bone - 1]!.along.dot(b.along)) / 2)) : 1
      for (let k = 0; k < SIDES; k++) {
        const s = ROUND[k]!, along = isThumb && j === 0 ? THUMB_ROOT[k]! : r.along
        p.copy(b.at).addScaledVector(b.along, along * long).addScaledVector(b.across, s.x * r.wide * thick).addScaledVector(over, s.z * thick * (s.z > 0 ? r.over : r.under * folds))
        if (r.fold !== true) {
          if (r.bone > 0) keep(p, b.at, halves[r.bone]!, b.along, 1)
          if (r.bone < 2) keep(p, bones[r.bone + 1]!.at, halves[r.bone + 1]!, b.along, -1)
        }
        put(t.rings[j]![k]!, p)
      }
    })
    const b = bones[2], thin = thickAt(d, 2, 1)
    put(t.tip, p.copy(tip).addScaledVector(b.back, -0.12 * thin))
    // The nail stands a little proud of the skin round it, more at its end.
    const [from] = NAIL[isThumb ? 'thumb' : 'finger']
    t.nail.forEach((row, j) => row.forEach((i, k) => put(i, get(t.rings[from + j]![(k + 9) % 10]!, p).addScaledVector(b.back, j === 0 ? 0 : 0.0004).addScaledVector(b.along, j === t.nail.length - 1 ? 0.0012 : 0))))
  }

  /** How deep the palm is under the knuckles at a finger's outer columns, of its middle: one cushion before the joint, a finger past it. */
  const CUSHION = [0.98, 0.95, 0.9] as const
  const knuckle = Array.from({ length: SIDES }, () => new Vector3())
  /** The rows round the knuckles: before the joint, on it and past it. */
  const KNUCKLES = [{ along: -0.012, wide: 1.0, over: 1.16, under: 1.2 }, { along: 0, wide: 1.0, over: 1.26, under: 1.22 }, { along: 0.0095, wide: 1.0, over: 1.04, under: 1.24 }] as const
  const sidesAt = FINGERS.map(() => KNUCKLES.map(() => [2, 3, 7, 8].map(() => new Vector3())))

  const bend = (pose: HandPose, arm: Vector3): void => {
    const F = framesOf(pose)
    turnThumb.copy(frameQuat(F.thumb.bones[0])).multiply(q.copy(restFrame).invert())
    // Rolled about its own length the ball of the hand stays where it is; only where the bone goes takes it along.
    q.setFromUnitVectors(rest.along, F.thumb.bones[0].along)
    turnThumb.copy(q)
    const gives = [F.ring.bones[0].at.z - BONES.ring.at[2], F.little.bones[0].at.z - BONES.little.at[2]]
    lies.forEach((row, r) => row.forEach((v, c) => {
      p.copy(v).multiplyScalar(0.001)
      p.z += (gives[0]! + gives[1]!) * 0.7 * flexes[r]![c]!
      const w = goes[r]![c]!
      if (w > 0.01) p.sub(rest.at).applyQuaternion(q.copy(NONE).slerp(turnThumb, w)).add(rest.at)
      put(palm[r]![c]!, p)
    }))
    FINGERS.forEach((d, f) => {
      const { bones, tip } = F[d], b = bones[0]
      half.addVectors(UP, b.along).normalize()
      KNUCKLES.forEach((row, r) => {
        const thick = BONES[d].thick[0], along = r === 0 ? UP : b.along, back = r === 0 ? BACK : r === 1 ? over.addVectors(BACK, b.back).normalize() : b.back, folds = r === 1 ? 1 - 0.25 * Math.sqrt(Math.max(0, (1 - UP.dot(b.along)) / 2)) : 1
        for (let k = 0; k < SIDES; k++) {
          const s = ROUND[k]!, z = k === 4 || k === 6 ? -CUSHION[r]! : s.z
          p.copy(b.at).addScaledVector(along, row.along).addScaledVector(b.across, s.x * row.wide * thick).addScaledVector(back, z * thick * (z > 0 ? row.over : row.under * folds))
          if (r === 0) keep(p, b.at, half, UP, -1)
          if (r === 2) keep(p, b.at, half, b.along, 1)
          knuckle[k]!.copy(p)
        }
        for (const k of [9, 0, 1] as const) put(palm[4 + r]![overOf(f, k)]!, knuckle[k]!)
        for (const k of [4, 5, 6] as const) put(palm[4 + r]![underOf(f, k)]!, knuckle[k]!)
        ;[2, 3, 7, 8].forEach((k, i) => sidesAt[f]![r]![i]!.copy(knuckle[k]!))
        if (f === 0) { put(palm[4 + r]![EDGES.thumbUnder]!, knuckle[7]!); put(palm[4 + r]![EDGES.thumbOver]!, knuckle[8]!) }
        if (f === 3) { put(palm[4 + r]![EDGES.littleOver]!, knuckle[2]!); put(palm[4 + r]![EDGES.littleUnder]!, knuckle[3]!) }
      })
      bendFinger(d, f, bones, tip)
    })
    for (let f = 0; f < 3; f++) for (let r = 0; r < 3; r++) {
      const [a, b] = [sidesAt[f]![r]!, sidesAt[f + 1]![r]!], shut = smooth((pose[FINGERS[f]!][1] + pose[FINGERS[f + 1]!][1]) / 2.4), rises = [0.0074, 0.0062 - 0.0048 * shut, 0.0044 - 0.002 * shut][r]!
      put(palm[4 + r]![furrowOver(f)]!, p.addVectors(a[0]!, b[3]!).multiplyScalar(0.5).addScaledVector(F[FINGERS[f]!].bones[0].back, rises))
      put(palm[4 + r]![furrowUnder(f)]!, p.addVectors(a[1]!, b[2]!).multiplyScalar(0.5).addScaledVector(F[FINGERS[f]!].bones[0].back, [-0.008, -0.0072, -0.0046][r]!))
    }
    bendFinger('thumb', -1, F.thumb.bones, F.thumb.tip)
    // Half way from the gap to the thumb's own first ring, the skin a little drawn in at the web and full at the ball.
    for (let k = 0; k < SIDES; k++) {
      get(palm[GAP[k]![0]]![GAP[k]![1]]!, p)
      get(thumb.rings[0]![k]!, half)
      p.lerp(half, 0.5)
      put(collar[k]!, p.addScaledVector(F.thumb.bones[0].back, k === 0 || k === 9 ? 0.0012 : k >= 4 && k <= 6 ? -0.0022 : 0))
    }
    // The wrist, on along the arm: its first row halves the bend.
    q.setFromUnitVectors(DOWN, arm)
    half.addVectors(DOWN, arm).normalize()
    WRIST.forEach(([y, wide, deep], r) => {
      for (let i = 0; i < COLUMNS / 2; i++) {
        const v = lies[0]![2 * i]!, x = (v.x / 28) * wide * 0.001, z = (v.z / 17.5) * deep * 0.001
        p.set(x, 0, z)
        if (r === 0) p.addScaledVector(DOWN, 0).applyQuaternion(over4.copy(NONE).slerp(q, 0.5))
        else { p.applyQuaternion(q).addScaledVector(arm, y * 0.001); keep(p, O, half, arm, 1) }
        put(wrist[r]![i]!, p)
      }
    })
    for (const i of palm[0]!) { get(i, p); keep(p, O, half, DOWN, -1); put(i, p) }
    put(wristEnd, p.copy(arm).multiplyScalar(0.037))
  }
  return { at: place, facets, ink: Float32Array.from(ink), digits, balls, soft: 0.72, bend }
}
const UP = new Vector3(0, 1, 0), BACK = new Vector3(0, 0, -1), over4 = new Quaternion()
const basis = new Vector3()
function frameQuat(b: Bone): Quaternion {
  // along to y, back to z.
  const q = new Quaternion().setFromUnitVectors(UP, b.along)
  const z = basis.set(0, 0, 1).applyQuaternion(q), turn = Math.atan2(new Vector3().crossVectors(z, b.back).dot(b.along), z.dot(b.back))
  return new Quaternion().setFromAxisAngle(b.along, turn).multiply(q)
}

export const createHand = (press: Press, side: 1 | -1): HandMesh => meshOf(press, side, drawHand())
