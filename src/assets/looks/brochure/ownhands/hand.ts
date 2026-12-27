import { BufferAttribute, Matrix4, type Mesh, Quaternion, Vector3 } from 'three'
import { Cut, tile, type Press } from '../ink.ts'

/**
 * lane/no-screen, 2026-12-22 (R237): one of your hands, its fingers bent by numbers. One mesh, its corners written afresh for each
 * pose, so a hand goes from open to closed through everything between.
 *
 * The hand's own frame: the wrist at the origin, the fingers along +y, the palm looking out of +z. The right hand's thumb is on
 * its +x; the left is the same hand turned over (x negated).
 */

/** A finger: how it spreads from the hand (radians, toward the thumb), and how far its three joints are bent toward the palm. */
export type Finger = readonly [spread: number, first: number, second: number, third: number]
export interface HandPose {
  readonly index: Finger
  readonly middle: Finger
  readonly ring: Finger
  readonly little: Finger
  /** The thumb: out from the hand, across the palm, and its two joints. */
  readonly thumb: readonly [out: number, across: number, second: number, third: number]
  /** The thumb turned about its own length, its ball to the fingers', radians: as a man's turns when he takes something small between them. Absent: 0. */
  readonly roll?: number
}
const FINGERS = ['index', 'middle', 'ring', 'little'] as const
export const DIGITS = [...FINGERS, 'thumb'] as const

const mixOf = <T extends readonly number[]>(a: T, b: T, k: number): T => a.map((x, i) => x + (b[i]! - x) * k) as unknown as T
/** `k` of the way from one pose to another. */
export const blend = (a: HandPose, b: HandPose, k: number): HandPose =>
  k <= 0 ? a : k >= 1 ? b : { index: mixOf(a.index, b.index, k), middle: mixOf(a.middle, b.middle, k), ring: mixOf(a.ring, b.ring, k), little: mixOf(a.little, b.little, k), thumb: mixOf(a.thumb, b.thumb, k), roll: (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * k }

export const HAND = {
  /** Lying open and a little curled, as a hand is when nothing asks it of it. */
  rest: { index: [0.06, 0.35, 0.45, 0.25], middle: [0, 0.42, 0.5, 0.3], ring: [-0.04, 0.48, 0.55, 0.3], little: [-0.1, 0.52, 0.55, 0.3], thumb: [0.75, 0.35, 0.3, 0.2] },
  /** Gone out toward a thing: the fingers spread, not quite straight. */
  open: { index: [0.17, 0.12, 0.24, 0.14], middle: [0.03, 0.05, 0.2, 0.12], ring: [-0.1, 0.12, 0.27, 0.15], little: [-0.25, 0.2, 0.36, 0.18], thumb: [1.0, 0.1, 0.12, 0.05] },
  /** Hooked over a thick bar. */
  hook: { index: [0.05, 0.75, 0.85, 0.45], middle: [0, 0.78, 0.9, 0.5], ring: [-0.03, 0.8, 0.95, 0.5], little: [-0.08, 0.82, 0.95, 0.5], thumb: [0.9, 0.5, 0.35, 0.2] },
  /** Shut round something thin: a rim, a rail. */
  fist: { index: [0.02, 1.15, 1.5, 0.9], middle: [0, 1.2, 1.5, 0.9], ring: [-0.02, 1.25, 1.5, 0.9], little: [-0.05, 1.3, 1.45, 0.9], thumb: [0.5, 1.05, 0.6, 0.5] },
  /** One finger out. */
  point: { index: [0.05, 0.12, 0.16, 0.08], middle: [0, 1.0, 1.4, 0.8], ring: [-0.02, 1.15, 1.45, 0.85], little: [-0.05, 1.2, 1.4, 0.85], thumb: [0.55, 0.9, 0.6, 0.4] },
  /** A palm held up with small things in it: a shallow cup. */
  cup: { index: [0.03, 0.3, 0.42, 0.3], middle: [0, 0.34, 0.45, 0.32], ring: [-0.03, 0.4, 0.5, 0.34], little: [-0.08, 0.5, 0.55, 0.36], thumb: [0.72, 0.3, 0.25, 0.2] },
  /** Thumb and first finger together, on something the size of a round. */
  pinch: { index: [0.0, 0.75, 0.75, 0.35], middle: [0, 0.85, 0.9, 0.45], ring: [-0.03, 0.95, 1.05, 0.5], little: [-0.08, 1.0, 1.1, 0.5], thumb: [0.55, 0.95, 0.35, 0.25] },
  /** 2026-12-27: the rim of a round between the ends of the thumb and the first finger, out from the hand, its point out of the palm; the other three shut on the rest. Found by search over the joints. */
  hold: { index: [0.02, 0.05, 0.817, 0.8], middle: [0, 1.0, 1.25, 0.9], ring: [-0.02, 1.02, 1.25, 0.9], little: [-0.05, 1.06, 1.25, 0.9], thumb: [0.347, 1.278, 0.065, 0.065] },
  /** The same with the finger lifted off it: the thumb presses the round home. */
  press: { index: [0.06, 0.02, 0.42, 0.5], middle: [0, 1.0, 1.25, 0.9], ring: [-0.02, 1.02, 1.25, 0.9], little: [-0.05, 1.06, 1.25, 0.9], thumb: [0.347, 1.278, 0.065, 0.065] },
  /** Half shut on a palm of rounds, the next one coming to the finger and the thumb. */
  keeps: { index: [0.04, 0.42, 0.7, 0.5], middle: [0, 0.72, 0.95, 0.7], ring: [-0.02, 0.8, 1.0, 0.7], little: [-0.05, 0.86, 1.05, 0.7], thumb: [0.45, 0.95, 0.2, 0.15] },
  /** Laid along the cylinder. */
  lays: { index: [0.03, 0.22, 0.3, 0.2], middle: [0, 0.24, 0.32, 0.2], ring: [-0.03, 0.26, 0.34, 0.22], little: [-0.08, 0.3, 0.36, 0.24], thumb: [0.42, -0.2, 0.1, 0.05] },
  /** Flat and stiff, the thumb along it: to strike with. */
  flat: { index: [0.01, 0.05, 0.1, 0.06], middle: [0, 0.04, 0.1, 0.06], ring: [-0.01, 0.06, 0.12, 0.08], little: [-0.03, 0.1, 0.14, 0.1], thumb: [0.12, 0.1, 0.1, 0.05] },
  /** Round a revolver's grip, the first finger inside the guard. */
  grip: { index: [0.06, 0.38, 0.85, 0.5], middle: [0, 1.12, 1.35, 0.8], ring: [0, 1.16, 1.38, 0.8], little: [-0.02, 1.18, 1.35, 0.8], thumb: [0.35, 1.02, 0.28, 0.12] },
  /** The other hand, shut over the first. */
  over: { index: [0.02, 0.95, 1.05, 0.6], middle: [0, 1.0, 1.1, 0.6], ring: [0, 1.04, 1.12, 0.6], little: [-0.03, 1.08, 1.1, 0.6], thumb: [0.3, 0.75, 0.2, 0.1] },
  /** R433: round a bottle as thick as a wrist. */
  bottle: { index: [0.06, 0.5, 0.62, 0.4], middle: [0, 0.54, 0.64, 0.42], ring: [-0.03, 0.58, 0.66, 0.42], little: [-0.08, 0.62, 0.66, 0.42], thumb: [0.85, 0.6, 0.4, 0.25] },
  /** Under a rifle's fore-end. */
  cradle: { index: [0.06, 0.62, 0.6, 0.35], middle: [0, 0.66, 0.62, 0.35], ring: [-0.03, 0.7, 0.65, 0.35], little: [-0.08, 0.74, 0.65, 0.35], thumb: [0.95, 0.55, 0.3, 0.15] },
} as const satisfies Record<string, HandPose>

/** Where each finger leaves the hand, how long its three bones are, and how thick (metres). */
const BONES = {
  index: { at: [0.031, 0.096, 0], long: [0.044, 0.027, 0.022], thick: [0.0112, 0.0098, 0.0088, 0.0074] },
  middle: { at: [0.0102, 0.1, 0], long: [0.049, 0.031, 0.023], thick: [0.0114, 0.01, 0.009, 0.0076] },
  ring: { at: [-0.0106, 0.095, 0], long: [0.045, 0.029, 0.022], thick: [0.0108, 0.0094, 0.0085, 0.0072] },
  little: { at: [-0.0306, 0.084, 0], long: [0.035, 0.022, 0.019], thick: [0.0096, 0.0083, 0.0075, 0.0063] },
} as const
const THUMB = { at: [0.026, 0.028, 0.008], long: [0.044, 0.034, 0.027], thick: [0.0165, 0.0135, 0.0122, 0.0095] } as const

const SIDES = 6
type Ring = Vector3[]

/** Corners of the palm, wrist to knuckles: [y, half width, back's z, palm's z, how far it leans to the thumb]. */
const PALM = [
  [-0.012, 0.027, -0.019, 0.017, 0],
  [0.012, 0.031, -0.02, 0.021, 0.002],
  [0.045, 0.041, -0.019, 0.021, 0.003],
  [0.078, 0.043, -0.016, 0.016, 0.001],
  [0.098, 0.04, -0.0125, 0.0115, 0],
] as const
const ROUND = 8

export const SKIN = { light: '#dcb8a2', skin: '#bb917c', joint: '#8d6354', nail: '#ecd3c2', palm: '#caa38e' } as const

const x = new Vector3(), y = new Vector3(), z = new Vector3()

export interface FingerAt { readonly at: Vector3; readonly along: Vector3; readonly up: Vector3; readonly long: readonly number[]; readonly thick: readonly number[]; readonly bends: readonly number[] }

/** The four fingers and the thumb of a pose as they leave the hand (the right one's; the left has x negated). */
export function fingersOf(pose: HandPose): FingerAt[] {
  const four = FINGERS.map((name): FingerAt => {
    const b = BONES[name]
    const [spread, ...bends] = pose[name]
    // Bent, the fingers draw together.
    const s = spread * Math.max(0, 1 - bends[0]! / 1.4)
    return { at: new Vector3(...b.at), along: new Vector3(Math.sin(s), Math.cos(s), 0), up: new Vector3(0, 0, -1), long: b.long, thick: b.thick, bends }
  })
  const [out, over, second, third] = pose.thumb
  // Out to the side at `out`, then swung in front of the palm by `over`.
  const along = new Vector3(Math.sin(out) * Math.cos(over), Math.cos(out), Math.sin(out) * Math.sin(over))
  const up = new Vector3(Math.cos(over) * 0.55 + Math.sin(over) * 0.2, 0.1, -0.85 * Math.cos(over) + Math.sin(over) * 0.1)
  up.addScaledVector(along, -up.dot(along)).applyAxisAngle(along, pose.roll ?? 0)
  return [...four, { at: new Vector3(...THUMB.at), along, up, long: THUMB.long, thick: THUMB.thick, bends: [0, second, third] }]
}

/** The joints of each finger (index, middle, ring, little, thumb) from its root to its tip, and how thick it is at each: what holds a thing, and what goes through one. */
export function jointsOf(pose: HandPose, side: 1 | -1): { readonly at: readonly Vector3[]; readonly thick: readonly number[] }[] {
  return fingersOf(pose).map(({ at, along, up, long, thick, bends }) => {
    const across = new Vector3().crossVectors(along, up).normalize(), dir = along.clone().normalize(), p = at.clone(), joints = [p.clone()]
    for (let k = 0; k < 3; k++) joints.push(p.addScaledVector(dir.applyQuaternion(new Quaternion().setFromAxisAngle(across, -bends[k]!)), long[k]!).clone())
    for (const j of joints) j.x *= side
    return { at: joints, thick }
  })
}

/** One hand's mesh: `write` bends it. */
export type Digit = (typeof FINGERS)[number] | 'thumb'
export interface HandMesh {
  readonly mesh: Mesh
  /** Which of the mesh's corners are each digit's, from and to. */
  readonly digits: Readonly<Record<Digit, readonly [number, number]>>
  write(pose: HandPose): void
}

export function createHand(press: Press, side: 1 | -1, surface: number = tile.enamel): HandMesh {
  // The same calls lay the colours once and the corners every time.
  const digits = {} as Record<Digit, readonly [number, number]>
  let laid = 0
  const lay = (pose: HandPose, out: (colour: string, a: Vector3, b: Vector3, c: Vector3) => void): void => {
    laid = 0
    const tri = (colour: string, a: Vector3, b: Vector3, c: Vector3): void => { laid += 3; out(colour, a, b, c) }
    const quad = (colour: string, a: Vector3, b: Vector3, c: Vector3, d: Vector3): void => {
      tri(colour, a, b, c)
      tri(colour, a, c, d)
    }
    const join = (a: Ring, b: Ring, colour: (i: number) => string): void => {
      for (let i = 0; i < a.length; i++) {
        const j = (i + 1) % a.length
        quad(colour(i), a[i]!, a[j]!, b[j]!, b[i]!)
      }
    }
    // The palm: eight-sided sections, its back a little flatter than its heel.
    const palm = PALM.map(([at, w, back, front, lean]): Ring => Array.from({ length: ROUND }, (_, i) => {
      const a = (2 * Math.PI * (i + 0.5)) / ROUND
      const [s, c] = [Math.sin(a), Math.cos(a)]
      const sx = Math.sign(s) * Math.abs(s) ** 0.7
      return new Vector3(lean + w * sx, at, c > 0 ? front * c ** 0.8 : back * (-c) ** 0.8)
    }))
    for (let r = 1; r < palm.length; r++) join(palm[r - 1]!, palm[r]!, (i) => (i === 7 || i === 0 ? SKIN.palm : i === 3 || i === 4 ? (r === 4 ? SKIN.joint : SKIN.light) : SKIN.skin))
    const cap = palm.at(-1)!
    for (let i = 1; i < ROUND - 1; i++) tri(SKIN.skin, cap[0]!, cap[i]!, cap[i + 1]!)

    /** A finger from `at`, along `along` with its nail out of `up`, its joints bent by `bends` about across. */
    const finger = (at: Vector3, along: Vector3, up: Vector3, long: readonly number[], thick: readonly number[], bends: readonly number[]): void => {
      const across = new Vector3().crossVectors(along, up).normalize()
      const dir = along.clone().normalize()
      const nail = up.clone().normalize()
      const p = at.clone()
      const ringAt = (r: number, flat = 1): Ring => Array.from({ length: SIDES }, (_, i) => {
        const a = (2 * Math.PI * (i + 0.5)) / SIDES
        return p.clone().addScaledVector(across, Math.sin(a) * r).addScaledVector(nail, Math.cos(a) * r * flat)
      })
      const turn = (by: number): void => {
        const q = new Quaternion().setFromAxisAngle(across, -by)
        dir.applyQuaternion(q)
        nail.applyQuaternion(q)
      }
      let was = ringAt(thick[0]!)
      for (let k = 0; k < 3; k++) {
        // Half the bend before the joint's ring and half after it, so a bent finger keeps its thickness.
        turn(bends[k]! / 2)
        const joint = k === 0 ? was : ringAt(thick[k]!)
        if (k > 0) join(was, joint, (i) => (i === 5 || i === 0 ? SKIN.light : SKIN.skin))
        turn(bends[k]! / 2)
        const start = k === 0 ? was : joint
        p.addScaledVector(dir, long[k]! * (k === 2 ? 0.72 : 0.86))
        const end = ringAt(thick[k + 1]!, k === 2 ? 0.86 : 1)
        join(start, end, (i) => (k > 0 && (i === 5 || i === 0) && k < 2 ? SKIN.light : i === 2 || i === 3 ? SKIN.palm : SKIN.skin))
        if (k === 2) {
          // The nail, just proud of the finger's back, and the tip.
          const n = [-1, 1].map((s) => p.clone().addScaledVector(across, s * thick[3]! * 0.62).addScaledVector(nail, thick[3]! * 0.95))
          const f = [-1, 1].map((s) => p.clone().addScaledVector(dir, long[2]! * 0.3).addScaledVector(across, s * thick[3]! * 0.5).addScaledVector(nail, thick[3]! * 0.62))
          quad(SKIN.nail, n[1]!, n[0]!, f[0]!, f[1]!)
          p.addScaledVector(dir, long[2]! * 0.28)
          const tip = ringAt(thick[3]! * 0.45, 0.8)
          join(end, tip, (i) => (i === 5 || i === 0 ? SKIN.joint : SKIN.light))
          for (let i = 1; i < SIDES - 1; i++) tri(SKIN.light, tip[0]!, tip[i]!, tip[i + 1]!)
        } else p.addScaledVector(dir, long[k]! * 0.14)
        was = end
      }
    }
    fingersOf(pose).forEach((f, i) => {
      const from = laid
      finger(f.at, f.along, f.up, f.long, f.thick, f.bends)
      digits[DIGITS[i]!] = [from, laid]
    })
  }

  const cut = new Cut(press)
  cut.surface = surface
  lay(HAND.rest, (colour, a, b, c) => cut.tri(colour, [a.x, a.y, a.z], [b.x, b.y, b.z], [c.x, c.y, c.z]))
  const mesh = cut.finish(false)
  mesh.frustumCulled = false
  const position = mesh.geometry.getAttribute('position') as BufferAttribute
  const normal = mesh.geometry.getAttribute('normal') as BufferAttribute
  const to = position.array as Float32Array
  const turned = normal.array as Float32Array
  return {
    mesh,
    digits,
    write(pose) {
      let n = 0
      lay(pose, (_c, a, b, c) => {
        // The left hand is the right turned over: its x negated and its corners the other way about.
        const [p, q, r] = side > 0 ? [a, b, c] : [a, c, b]
        x.set(p.x * side, p.y, p.z)
        y.set(q.x * side, q.y, q.z)
        z.set(r.x * side, r.y, r.z)
        for (const [i, v] of [x, y, z].entries()) {
          to[n + i * 3] = v.x
          to[n + i * 3 + 1] = v.y
          to[n + i * 3 + 2] = v.z
        }
        const [ax, ay, az] = [y.x - x.x, y.y - x.y, y.z - x.z]
        const [bx, by, bz] = [z.x - x.x, z.y - x.y, z.z - x.z]
        const [nx, ny, nz] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx]
        const l = Math.hypot(nx, ny, nz) || 1
        for (let i = 0; i < 3; i++) {
          turned[n + i * 3] = nx / l
          turned[n + i * 3 + 1] = ny / l
          turned[n + i * 3 + 2] = nz / l
        }
        n += 9
      })
      position.needsUpdate = normal.needsUpdate = true
    },
  }
}

/** The matrix that stands a hand with its fingers along `along` and its palm toward `palm`, its wrist at `wrist`. */
export function handFrame(wrist: Vector3, along: Vector3, palm: Vector3, into = new Matrix4()): Matrix4 {
  const fy = along.clone().normalize()
  const fz = palm.clone().addScaledVector(fy, -palm.dot(fy)).normalize()
  const fx = new Vector3().crossVectors(fy, fz)
  return into.makeBasis(fx, fy, fz).setPosition(wrist)
}
