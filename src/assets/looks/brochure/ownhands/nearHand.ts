import { Vector3 } from 'three'
import { Cut, type Press, type V } from '../ink.ts'
import type { Grip } from './grip.ts'
import { DIGITS, HAND, SKIN, jointsOf, type Digit, type Finger, type HandMesh, type HandPose } from './hand.ts'

/**
 * The coordinating session, 2026-12-27, of the loading: "The hand is a mitten with one hook for a finger. For this one picture it is worth a hand of its own." Drawn and bent by gpt-6.3-astra on the bones of hand.ts,
 * chosen over the lane's own: the whole cartridge is to be seen between thumb and forefinger. Measured on its skin in loading.test.ts; seen near with tools/look/grip.ts.
 */
// Carve in millimetres, in the same right-handed working frame as jointsOf.
// The back has a plane of light along each bone, warm sides and wine in the folds.
const { skin, joint, light, palm, nail } = SKIN
const shade = '#9e705e', flush = '#b07965', cuticle = '#7f5044', bed = '#e7c4b0'
const bones = jointsOf(HAND.rest, 1).map(({ at, thick }) => ({
  root: at[0]!.clone().multiplyScalar(1000),
  length: at.slice(1).map((p, i) => 1000 * p.distanceTo(at[i]!)),
  radius: thick.map(r => r * 1000),
}))

const points = (n: number): Vector3[] => Array.from({ length: n }, () => new Vector3())
type Tri = (ink: string, a: Vector3, b: Vector3, c: Vector3) => void

function strip(tri: Tri, a: Vector3[], b: Vector3[], inks: string[]): void {
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length, ink = inks[i]!
    if (!ink) continue
    tri(ink, a[i]!, a[j]!, b[j]!)
    tri(ink, a[i]!, b[j]!, b[i]!)
  }
}

// Cross sections start at the two edges of the nail. The broad, rather flat
// back gives way to narrower side planes, then the swell of the pad.
const section = [
  [-0.57, 1], [0.57, 1], [0.98, 0.42], [1, -0.38],
  [0.49, -0.94], [-0.49, -0.94], [-1, -0.38], [-0.98, 0.42],
] as const

// The thumb turns progressively out of the hinge plane, leaving the
// fleshy edge beside the nail free to pinch the case. Past the last
// joint we turn the whole frame so the nail follows the same roll.
const twist = [0, 0, 0, 0, 0.08, 0.15, 0.23, 0.3, 0.36].map(a => ({ sin: Math.sin(a), cos: Math.cos(a) }))
const heel = [[45, 33, 7], [40, 49, 2], [14, 44, 23], [18, 33, 23.4], [31, 29, 26], [41, 30, 18]].map(v => new Vector3(...v))

function finger(tri: Tri, i: number) {
  const thumb = DIGITS[i] === 'thumb'
  const { root, length, radius } = bones[i]!
  const a = length[0]!, b = length[1]!, c = length[2]!
  const r = radius[0]!, s = radius[1]!, t = radius[2]!, u = radius[3]!
  const rings = Array.from({ length: 13 }, () => points(8)), end = new Vector3()
  const shaft = [palm, skin, shade, skin, palm, skin, shade, skin]
  const hollow = [skin, shade, shade, skin, skin, skin, shade, shade]
  const lump = [skin, flush, skin, shade, cuticle, shade, skin, flush]
  const fold = [shade, flush, shade, skin, shade, skin, shade, flush]
  const tip = ['', shade, flush, skin, palm, skin, flush, shade]
  const bands = [lump, shaft, hollow, lump, fold, shaft, hollow, lump, fold, tip, tip, tip]
  const mound = [skin, '', '', '', palm, skin, shade, skin]
  for (let k = thumb ? 1 : 0; k < bands.length; k++) {
    strip(tri, rings[k]!, rings[k + 1]!, thumb && k < 3 ? mound : bands[k]!)
  }
  for (let k = 0; k < 8; k++) tri(k === 0 ? joint : k < 3 || k > 5 ? flush : palm, rings[12]![k]!, rings[12]![(k + 1) % 8]!, end)

  // The nail replaces three faces. A recessed cuticle, a large pink plane
  // and a very short, pale free edge, all stitched into the fingertip.
  const border = [9, 10, 11, 12].map(k => rings[k]![0]!).concat([12, 11, 10, 9].map(k => rings[k]![1]!))
  const plate = points(8)
  strip(tri, plate, border, [cuticle, cuticle, shade, light, shade, cuticle, cuticle, cuticle])
  for (let k = 0; k < 3; k++) {
    const ink = k === 2 ? nail : k === 1 ? bed : light
    tri(ink, plate[k]!, plate[7 - k]!, plate[6 - k]!)
    tri(ink, plate[k]!, plate[6 - k]!, plate[k + 1]!)
  }

  const p = new Vector3(), along = new Vector3(), back = new Vector3(), across = new Vector3()
  const turn = (by: number) => {
    const cos = Math.cos(by), sin = Math.sin(by)
    const x = along.x, y = along.y, z = along.z
    along.multiplyScalar(cos).addScaledVector(back, -sin)
    back.set(back.x * cos + x * sin, back.y * cos + y * sin, back.z * cos + z * sin)
  }
  // On the inside of a bend gather the flesh away from the crease. On
  // the outside let the skin ride over the head of the bone.
  const ring = (k: number, y: number, width: number, top: number, pad: number, gather = 0) => {
    const row = rings[k]!
    const { sin, cos } = (thumb && twist[k]) || twist[0]!
    for (let j = 0; j < 8; j++) {
      const [x, z] = section[j]!
      const w = x * width * (k >= 9 && j < 2 ? 1.18 : 1), h = z * (z > 0 ? top : pad)
      row[j]!.copy(p).addScaledVector(along, y + gather * Math.max(0, -z))
        .addScaledVector(across, w * cos - h * sin).addScaledVector(back, h * cos + w * sin)
    }
  }
  const bend = (pose: Finger) => {
    const [spread, first, second, third] = pose
    // Match the axes of hand.ts. For the thumb the first two angles
    // place the metacarpal out from the wrist and across the palm.
    if (thumb) {
      const x = Math.cos(first), z = Math.sin(first)
      along.set(Math.sin(spread) * x, Math.cos(spread), Math.sin(spread) * z)
      back.set(x * 0.55 + z * 0.2, 0.1, -0.85 * x + z * 0.1)
    } else {
      const yaw = spread * Math.max(0, 1 - first / 1.4)
      along.set(Math.sin(yaw), Math.cos(yaw), 0)
      back.set(0, 0, -1)
    }
    across.crossVectors(along, back).normalize()
    back.crossVectors(across, along)
    p.copy(root)
    if (thumb) {
      ring(1, 0.28 * a, r * 1.08, r, r * 1.19)
      const bulge = rings[1]!
      bulge[0]!.lerp(heel[0]!, 0.48)
      bulge[1]!.lerp(heel[1]!, 0.6)
      bulge[4]!.lerp(heel[2]!, 0.59)
      bulge[5]!.lerp(heel[3]!, 0.64)
      bulge[6]!.lerp(heel[4]!, 0.7)
      bulge[7]!.lerp(heel[5]!, 0.55)
      ring(2, 0.68 * a, s * 1.12, s * 0.94, s * 1.04)
    } else {
      turn(first / 2)
      ring(0, 0, r * 0.91, r * 1.28, r * 0.98)
      for (let j = 2; j < 8; j++) rings[0]![j]!.addScaledVector(along, j === 4 || j === 5 ? 4 : 5.5)
      turn(first / 2)
      ring(1, 0.35 * a, r * 0.91, r * 0.9, r * 1.05)
      ring(2, 0.71 * a, s * 0.94, s * 0.87, s)
    }
    p.addScaledVector(along, a)
    ring(3, -0.43 * s, s, s * 0.96, s, -0.73 * s * Math.sin(second / 2))
    turn(second / 2)
    ring(4, 0, s * 1.06, s * 1.11, s * 0.81)
    turn(second / 2)
    ring(5, b * 0.23, s * 0.94, s * 0.88, s * 0.99, 0.44 * s * Math.sin(second / 2))
    ring(6, b * 0.58, t * 0.96, t * 0.87, t * 1.04)
    p.addScaledVector(along, b)
    ring(7, -0.42 * t, t, t * 0.94, t, -0.5 * t * Math.sin(third / 2))
    turn(third / 2)
    ring(8, 0, t * 1.05, t * 1.05, t * 0.78)
    turn(third / 2)
    if (thumb) {
      back.multiplyScalar(Math.cos(0.42)).addScaledVector(across, -Math.sin(0.42))
      across.crossVectors(along, back)
    }
    ring(9, c * 0.24, u * 1.11, u * 0.94, u * 1.11, 0.3 * t * Math.sin(third / 2))
    ring(10, c * 0.46, u * 1.13, u * 0.9, u * 1.29)
    ring(11, c * 0.77, u * 1.03, u * 0.83, u * 1.1)
    ring(12, c * 0.93, u * 0.76, u * 0.66, u * 0.71)
    end.copy(p).addScaledVector(along, c).addScaledVector(back, -0.09 * u)
    for (let k = 0; k < 8; k++) {
      const j = Math.min(k, 7 - k), corner = j === 0 || j === 3
      plate[k]!.copy(border[k]!).addScaledVector(across, (k < 4 ? 1 : -1) * (corner ? 0.23 : 0.085) * u)
        .addScaledVector(along, j === 0 ? 1.6 : j === 3 ? -0.25 : 0).addScaledVector(back, j === 0 ? 0.18 : 0.74)
    }
  }
  return { rings, bend }
}

// A shallow arch at the wrist broadens into four ridges on the back.
// On the other side the heel and the thumb mound stand proud of the cup.
const sections: V[][] = [
  [
    [22, -11, -5], [18, -11, -11], [12, -11, -14], [7, -11, -15], [3, -11, -15],
    [-3, -11, -15], [-9, -11, -15], [-14, -11, -13], [-19, -11, -9], [-22, -11, -4],
    [-22, -11, 5], [-18, -11, 10], [-12, -11, 13], [-8, -11, 14], [-3, -11, 13],
    [3, -11, 13], [8, -11, 14], [13, -11, 14], [18, -11, 11], [22, -11, 6],
  ], [
    [32, 16, -6], [26, 14, -13], [18, 11, -16], [10, 13, -19], [5, 15, -18],
    [-5, 15, -19], [-11, 14, -18], [-19, 12, -16], [-26, 14, -12], [-29, 14, -5],
    [-29, 15, 7], [-24, 17, 15], [-16, 18, 19], [-11, 19, 18], [-4, 15, 16],
    [4, 15, 16], [10, 18, 20], [18, 20, 22], [26, 19, 18], [32, 18, 10],
  ], [
    [41, 43, -4], [33, 47, -13], [22, 49, -17], [15, 50, -20], [6, 52, -18],
    [-4, 49, -19], [-13, 45, -18], [-22, 43, -16], [-32, 42, -11], [-38, 40, -4],
    [-38, 41, 7], [-32, 41, 17], [-22, 43, 21], [-13, 47, 19], [-5, 50, 15],
    [4, 52, 16], [10, 47, 20], [22, 44, 23], [32, 46, 20], [39, 41, 11],
  ], [
    [43, 78, -4], [35, 76, -12], [27, 81, -15], [15, 80, -16], [6, 78, -17],
    [-6, 73, -17], [-15, 76, -14], [-27, 70, -13], [-35, 63, -9], [-41, 66, -4],
    [-41, 67, 6], [-35, 71, 14], [-25, 73, 16], [-16, 78, 15], [-5, 79, 16],
    [5, 83, 16], [16, 84, 17], [26, 82, 16], [36, 80, 15], [42, 75, 7],
  ],
]

function metacarpus(tri: Tri, fingers: ReturnType<typeof finger>[]) {
  const rows = sections.map(row => row.map(v => new Vector3(...v)))
  const root = fingers.map(f => f.rings[0]!)
  const edge = [root[0]![7]!]
  for (let i = 0; i < 4; i++) edge.push(root[i]![0]!, root[i]![1]!)
  edge.push(root[3]![2]!, root[3]![3]!)
  for (let i = 3; i >= 0; i--) edge.push(root[i]![4]!, root[i]![5]!)
  edge.push(root[0]![6]!)
  // The run of the four metacarpal heads slopes down to the little
  // finger. A lower point between each pair keeps them distinct in a fist.
  const crest = points(20)
  const valleys = points(3)
  const front = rows[3]!
  // Along the bones no darker than flesh: with a shadow's ink in every furrow it was a striped glove (fresh lookers, 2026-12-31).
  const ridge = [
    flush, skin, flush, skin, flush, skin, flush, skin, flush, shade,
    skin, palm, skin, shade, skin, skin, palm, palm, skin, shade,
  ]
  const knuckles = [
    skin, flush, shade, flush, shade, flush, shade, flush, skin, shade,
    skin, palm, shade, palm, shade, palm, shade, palm, skin, shade,
  ]
  const sides = ridge.map((ink, i) => i >= 1 && i < 15 ? ink : '')
  for (let k = 1; k < rows.length; k++) strip(tri, rows[k - 1]!, rows[k]!, k === 1 ? ridge : sides)
  strip(tri, front, crest, ridge)
  strip(tri, crest, edge, knuckles.map((ink, i) => i === 2 || i === 4 || i === 6 ? '' : ink))
  for (let k = 0; k < 3; k++) {
    const i = 2 + 2 * k, v = valleys[k]!
    tri(shade, crest[i]!, crest[i + 1]!, v)
    tri(flush, crest[i + 1]!, edge[i + 1]!, v)
    tri(joint, edge[i + 1]!, edge[i]!, v)
    tri(shade, edge[i]!, crest[i]!, v)
  }
  // Its end is round: bent, it is seen beside the cuff.
  const wrist = new Vector3(0, -21, 0)
  for (let i = 0; i < 20; i++) tri(shade, rows[0]![(i + 1) % 20]!, rows[0]![i]!, wrist)

  // Continue the valleys between the knuckles into the forks of the fingers.
  for (let i = 0; i < 3; i++) {
    const a = root[i]!, b = root[i + 1]!
    tri(shade, a[1]!, b[0]!, a[2]!)
    tri(joint, a[2]!, b[0]!, b[7]!)
    tri(joint, a[2]!, b[7]!, b[6]!)
    tri(joint, a[2]!, b[6]!, a[3]!)
    tri(joint, a[3]!, b[6]!, b[5]!)
    tri(shade, a[3]!, b[5]!, a[4]!)
  }

  // The thumb grows out through a cut in the side of the palm. The two
  // edges run round the heel, then up into the web on the index side.
  const thumb = fingers[4]!.rings
  const heel = rows[1]!, belly = rows[2]!, hand = rows[3]!
  const hole = [
    heel[1]!, belly[1]!, hand[1]!, hand[0]!, hand[19]!, hand[18]!, hand[17]!, hand[16]!,
    hand[15]!, belly[15]!, heel[15]!, heel[16]!, heel[17]!, heel[18]!, heel[19]!, heel[0]!,
  ]
  const socket = [
    thumb[1]![0]!, thumb[1]![1]!, thumb[2]![1]!, thumb[3]![1]!, thumb[3]![2]!, thumb[3]![3]!, thumb[3]![4]!, thumb[2]![4]!,
    thumb[1]![4]!, thumb[1]![4]!, thumb[1]![5]!, thumb[1]![5]!, thumb[1]![6]!, thumb[1]![6]!, thumb[1]![7]!, thumb[1]![0]!,
  ]
  const base = [
    [36, 27, -7], [40, 44, -8], [40, 62, -6], [42, 68, -2], [40, 68, 8], [34, 69, 14], [26, 68, 16], [15, 61, 17],
    [10, 57, 18], [8, 43, 20], [9, 29, 21], [16, 23, 22], [24, 21, 22], [31, 21, 21], [37, 22, 14], [37, 23, 3],
  ].map(v => new Vector3(...v))
  const web = points(16)
  const inks = [skin, skin, shade, skin, palm, skin, shade, shade, skin, skin, palm, skin, palm, skin, shade, shade]
  strip(tri, hole, web, inks)
  for (let i = 0; i < 16; i++) {
    const j = (i + 1) % 16
    tri(inks[i]!, web[i]!, web[j]!, socket[j]!)
    if (socket[i] !== socket[j]) tri(inks[i]!, web[i]!, socket[j]!, socket[i]!)
  }
  return () => {
    for (let j = 0; j < 20; j++) {
      const q = crest[j]!.lerpVectors(front[j]!, edge[j]!, 0.54)
      if (j > 0 && j < 9) {
        q.x += j % 2 ? -1.65 : 1.65
        q.z -= 1.85
      } else if (j > 10 && j < 19) q.z += 2
    }
    for (let i = 0; i < 3; i++) {
      const k = 2 + i * 2
      const v = valleys[i]!.lerpVectors(crest[k]!, crest[k + 1]!, 0.5)
      v.z += 3.1
      v.y += 3
    }
    for (let j = 0; j < 16; j++) web[j]!.lerpVectors(base[j]!, socket[j]!, j >= 2 && j <= 7 ? 0.39 : 0.16)
    web[3]!.y += 2
    web[4]!.y += 3
    web[5]!.y += 2
  }
}

// Cut and colour once. Each triangle keeps references to the moving points.
// Only those points and the two flat attribute buffers change as the hand bends.
export function createHand(press: Press, side: 1 | -1): HandMesh {
  const cut = new Cut(press), corners: Vector3[] = []
  const digits = {} as Record<Digit, readonly [number, number]>
  const zero: V = [0, 0, 0]
  const tri: Tri = (ink, a, b, c) => {
    cut.tri(ink, zero, zero, zero)
    if (side > 0) corners.push(a, b, c)
    else corners.push(a, c, b)
  }
  const fingers = DIGITS.map((name, i) => {
    const start = corners.length, f = finger(tri, i)
    digits[name] = [start, corners.length]
    return f
  })
  const bendPalm = metacarpus(tri, fingers)
  const mesh = cut.finish(false)
  mesh.frustumCulled = false
  const position = mesh.geometry.getAttribute('position'), normal = mesh.geometry.getAttribute('normal')
  const e = new Vector3(), n = new Vector3()
  function write(pose: HandPose) {
    for (let i = 0; i < fingers.length; i++) fingers[i]!.bend(pose[DIGITS[i]!].slice(0, 4) as unknown as Finger)
    bendPalm()
    for (let i = 0; i < corners.length; i += 3) {
      const a = corners[i]!, b = corners[i + 1]!, c = corners[i + 2]!
      n.subVectors(b, a).cross(e.subVectors(c, a)).normalize().multiplyScalar(side)
      for (let j = i; j < i + 3; j++) {
        const p = corners[j]!
        position.setXYZ(j, p.x * side * 0.001, p.y * 0.001, p.z * 0.001)
        normal.setXYZ(j, n.x * side, n.y, n.z)
      }
    }
    position.needsUpdate = normal.needsUpdate = true
  }
  write(HAND.rest)
  return { mesh, digits, balls: { index: [], middle: [], ring: [], little: [], thumb: [] }, write }
}

// The three fingers around the spare rounds stay put as the index
// lifts. Let the thumb straighten and take the weight on its pad.
const curled = {
  middle: [0, 1.15, 1.42, 0.94],
  ring: [-0.02, 1.14, 1.39, 0.93],
  little: [-0.09, 1.01, 1.19, 0.74],
} as const

export const nearHand: Grip = {
  createHand,
  keeps: {
    index: [-0.08, 0.94, 1.4, 0.85],
    middle: [-0.03, 0.72, 0.89, 0.55],
    ring: [-0.04, 0.93, 1.18, 0.77],
    little: [-0.12, 0.88, 1.04, 0.74],
    thumb: [0.96, 1.4, 0.81, 1.11, 0],
  },
  hold: { ...curled, index: [0.04, 0.364, 0.983, 0.733], thumb: [0.517, 1.083, 0.217, 0.13, 0] },
  press: { ...curled, index: [0.12, 0.32, 0.97, 0.64], thumb: [0.48, 1.16, 0.18, 0.06, 0] },
  rim: new Vector3(-0.0321, 0.12185, 0.0473),
  point: new Vector3(-0.037, 0.16, 1).normalize(),
  ball: new Vector3(-0.0373, 0.1138, 0.0629),
  pushes: new Vector3(-0.22, 0.08, 1).normalize(),
  comes: -0.61,
  spare: { x: 0.016, at: [[0.0324, 0.0392], [0.0392, 0.0256], [0.0674, 0.0268], [0.055, 0.0299], [0.0656, 0.0401], [0.0905, 0.0335]] },
  comesToPress: -0.6,
}
