import { type BufferAttribute, Quaternion, Vector3 } from 'three'
import { Cut, tile, type Press } from '../ink.ts'
import { DIGITS, fingersOf, HAND, SKIN, type Digit, type FingerAt, type HandMesh, type HandPose } from './hand.ts'

/**
 * The coordinating session, 2026-12-27, of the loading: "The hand is a mitten with one hook for a finger. For this one picture it is worth a hand of its own." On the bones of hand.ts, drawn to stand being seen near: joints thicker
 * than the bones between them, a ball to each finger's end and a nail, the thumb's mound and the web from it to the forefinger, a knuckle to each finger and a dark line between them, a wrist.
 */
const INK = { ...SKIN, line: '#6d4a40', web: '#b08672' } as const

/** A cross-section: its middle, the way across and the way its back looks, and how far it reaches across, to its back and to its palm side. */
interface Section { readonly at: Vector3; readonly across: Vector3; readonly back: Vector3; readonly wide: number; readonly high: number; readonly deep: number }
const SIDES = 8
const RING = Array.from({ length: SIDES }, (_, i) => { const a = (2 * Math.PI * (i + 0.5)) / SIDES; return [Math.sin(a) / Math.cos(Math.PI / SIDES), Math.cos(a) / Math.cos(Math.PI / SIDES)] as const })
const corners = (s: Section): Vector3[] => RING.map(([x, y]) => s.at.clone().addScaledVector(s.across, x * s.wide).addScaledVector(s.back, y * (y > 0 ? s.high : s.deep)))

/** Along a finger: at which bone, how far on it, and how wide, high and deep there, times its thickness at that joint; `half`: the skin of a joint stands half way between its two bones. */
const FINGER = [
  { bone: 0, on: -0.16, wide: 1.02, high: 0.95, deep: 1.05 }, { bone: 0, on: 0.16, wide: 0.99, high: 0.98, deep: 1.02 }, { bone: 0, on: 0.58, wide: 0.87, high: 0.87, deep: 0.98 },
  { bone: 1, on: 0, wide: 1.07, high: 1.12, deep: 0.86, half: true }, { bone: 1, on: 0.5, wide: 0.94, high: 0.9, deep: 1.04 },
  { bone: 2, on: 0, wide: 1.03, high: 1.04, deep: 0.88, half: true }, { bone: 2, on: 0.38, wide: 0.98, high: 0.84, deep: 1.08 }, { bone: 2, on: 0.74, wide: 0.86, high: 0.66, deep: 0.98 }, { bone: 2, on: 0.95, wide: 0.5, high: 0.3, deep: 0.55 },
] as const
/** The thumb is broad and flat at its end. */
const THUMB = [
  { bone: 0, on: -0.1, wide: 1.0, high: 0.85, deep: 1.0 }, { bone: 0, on: 0.45, wide: 0.93, high: 0.82, deep: 1.05 },
  { bone: 1, on: 0, wide: 1.06, high: 1.05, deep: 0.9, half: true }, { bone: 1, on: 0.55, wide: 0.94, high: 0.88, deep: 0.98 },
  { bone: 2, on: 0, wide: 1.05, high: 1.02, deep: 0.9, half: true }, { bone: 2, on: 0.36, wide: 1.1, high: 0.78, deep: 1.05 }, { bone: 2, on: 0.72, wide: 1.0, high: 0.6, deep: 0.95 }, { bone: 2, on: 0.95, wide: 0.58, high: 0.28, deep: 0.5 },
] as const

export interface Bones { readonly at: readonly Vector3[]; readonly along: readonly Vector3[]; readonly back: readonly Vector3[]; readonly across: Vector3; readonly thick: readonly number[]; readonly long: readonly number[] }
/** A finger's joints, and the way each of its three bones goes and looks with its back. */
export function bonesOf(f: FingerAt): Bones {
  const across = new Vector3().crossVectors(f.along, f.up).normalize(), dir = f.along.clone().normalize(), up = f.up.clone().normalize(), p = f.at.clone(), at = [p.clone()], along: Vector3[] = [], back: Vector3[] = []
  for (let k = 0; k < 3; k++) {
    const q = new Quaternion().setFromAxisAngle(across, -f.bends[k]!)
    along.push(dir.applyQuaternion(q).clone())
    back.push(up.applyQuaternion(q).clone())
    at.push(p.addScaledVector(dir, f.long[k]!).clone())
  }
  return { at, along, back, across, thick: f.thick, long: f.long }
}
const sectionsOf = (b: Bones, plan: typeof FINGER | typeof THUMB): Section[] => plan.map((s) => {
  const back = 'half' in s ? b.back[s.bone]!.clone().add(b.back[s.bone - 1]!).normalize() : b.back[s.bone]!, r = s.bone === 2 && s.on > 0.5 ? b.thick[3]! * 1.14 : b.thick[s.bone]! + (b.thick[s.bone + 1]! - b.thick[s.bone]!) * Math.max(0, s.on)
  return { at: b.at[s.bone]!.clone().addScaledVector(b.along[s.bone]!, s.on * b.long[s.bone]!), across: b.across, back, wide: r * s.wide, high: r * s.high, deep: r * s.deep }
})

/** The palm from the wrist to the knuckles: how far along, half how wide, how thick to its back and its palm, and how far it leans to the thumb. */
const PALM = [[-0.016, 0.0225, 0.0165, 0.0155, 0], [0.006, 0.0245, 0.0175, 0.0175, 0.001], [0.026, 0.0335, 0.0185, 0.0165, 0.002], [0.05, 0.0405, 0.0185, 0.015, 0.002], [0.074, 0.0425, 0.0165, 0.0135, 0.0005], [0.092, 0.0415, 0.0145, 0.0115, 0], [0.101, 0.0385, 0.0105, 0.009, -0.0005]] as const
const ROUND = 12
/** Its corners: the thumb's mound and the lesser one across from it on the palm side, a knuckle to each finger on the back. */
const palm = (): Vector3[][] => PALM.map(([y, w, back, front, lean]) => Array.from({ length: ROUND }, (_, i) => {
  const a = (2 * Math.PI * (i + 0.5)) / ROUND, [s, c] = [Math.sin(a), Math.cos(a)], x = w * Math.sign(s) * Math.abs(s) ** 0.75
  const mound = 0.0085 * Math.exp(-(((x - 0.02) / 0.016) ** 2) - ((y - 0.036) / 0.024) ** 2) + 0.0045 * Math.exp(-(((x + 0.024) / 0.014) ** 2) - ((y - 0.03) / 0.03) ** 2)
  const knuckle = y > 0.085 ? 0.0022 * Math.cos((x - 0.031) * ((2 * Math.PI) / 0.0207)) : 0
  return new Vector3(x + lean, y - (y > 0.09 ? 0.3 * Math.max(0, -x - 0.012) : 0), c > 0 ? front * c ** 0.75 + mound : -back * (-c) ** 0.75 - knuckle)
}))

export function createNearHand(press: Press, side: 1 | -1): HandMesh {
  const digits = {} as Record<Digit, readonly [number, number]>, still = palm()
  /** The same calls lay the inks once and the corners every time. */
  const lay = (pose: HandPose, out: (ink: string, a: Vector3, b: Vector3, c: Vector3) => void): void => {
    let laid = 0
    const tri = (ink: string, a: Vector3, b: Vector3, c: Vector3): void => { laid += 3; out(ink, a, b, c) }
    const quad = (ink: string, a: Vector3, b: Vector3, c: Vector3, d: Vector3): void => { tri(ink, a, b, c); tri(ink, a, c, d) }
    const join = (a: readonly Vector3[], b: readonly Vector3[], ink: (i: number) => string): void => { for (let i = 0; i < a.length; i++) { const j = (i + 1) % a.length; quad(ink(i), a[i]!, a[j]!, b[j]!, b[i]!) } }
    const cap = (ring: readonly Vector3[], ink: string): void => { for (let i = 1; i < ring.length - 1; i++) tri(ink, ring[0]!, ring[i]!, ring[i + 1]!) }
    for (let r = 1; r < still.length; r++) join(still[r - 1]!, still[r]!, (i) => (i < 2 || i > 9 ? INK.palm : i === 5 || i === 6 ? (r === still.length - 1 ? INK.joint : INK.light) : i === 4 || i === 7 ? INK.light : INK.skin))
    cap(still.at(-1)!, INK.line)
    cap([...still[0]!].reverse(), INK.line)
    const all = fingersOf(pose).map(bonesOf)
    all.forEach((b, n) => {
      const from = laid, rings = sectionsOf(b, n === 4 ? THUMB : FINGER).map(corners), joints = n === 4 ? [2, 4] : [3, 5]
      for (let r = 1; r < rings.length; r++) join(rings[r - 1]!, rings[r]!, (i) => {
        // Between two fingers it is dark; the palm side is paler, and a joint is redder over its back.
        const back = i === 0 || i === 7, under = i === 3 || i === 4
        if (n < 4 && r <= 3 && (i === 1 || i === 2 || i === 5 || i === 6)) return (n === 0 && i > 3) || (n === 3 && i < 3) ? INK.skin : i === 1 || i === 6 ? INK.skin : INK.line
        return back ? (joints.includes(r) || joints.includes(r - 1) ? INK.joint : INK.light) : under ? INK.palm : INK.skin
      })
      cap(rings.at(-1)!, INK.light)
      // The nail lies on the back of the last bone, just proud of it.
      const [d, up, w] = [b.along[2]!, b.back[2]!, b.thick[3]! * (n === 4 ? 0.8 : 0.66)], root = b.at[2]!.clone().addScaledVector(d, b.long[2]! * 0.42).addScaledVector(up, b.thick[3]! * (n === 4 ? 0.95 : 0.98)), end = b.at[2]!.clone().addScaledVector(d, b.long[2]! * 0.97).addScaledVector(up, b.thick[3]! * 0.56)
      const at = (p: Vector3, s: number): Vector3 => p.clone().addScaledVector(b.across, s * w)
      quad(INK.nail, at(root, 1), at(root, -1), at(end, -0.8), at(end, 0.8))
      digits[DIGITS[n]!] = [from, laid]
    })
    // The web from the thumb to the forefinger's root: a fold of skin that opens and shuts with them.
    const [first, thumb] = [all[0]!, all[4]!], low = new Vector3(0.036, 0.046, -0.001), far = first.at[0]!.clone().add(new Vector3(0.0085, 0.004, 0)), on = thumb.at[0]!.clone().addScaledVector(thumb.along[0]!, thumb.long[0]! * 0.72)
    const inner = on.clone().add(far.clone().sub(on).normalize().multiplyScalar(0.009)), hang = inner.clone().add(far).multiplyScalar(0.5).lerp(low, 0.42), thin = new Vector3(0, 0, 0.0055)
    for (const s of [1, -1]) {
      const [l, f, i, h] = [low, far, inner, hang].map((p) => p.clone().addScaledVector(thin, s)) as [Vector3, Vector3, Vector3, Vector3]
      const [a, b] = s > 0 ? [f, i] : [i, f]
      tri(INK.web, l, a, h)
      tri(INK.web, l, h, b)
    }
    const [f1, f2, i1, i2, h1, h2] = [far, inner, hang].flatMap((p) => [p.clone().add(thin), p.clone().sub(thin)]) as [Vector3, Vector3, Vector3, Vector3, Vector3, Vector3]
    quad(INK.web, f2, f1, h1, h2)
    quad(INK.web, h2, h1, i1, i2)
  }

  const cut = new Cut(press)
  cut.surface = tile.enamel
  lay(HAND.rest, (ink, a, b, c) => cut.tri(ink, [a.x, a.y, a.z], [b.x, b.y, b.z], [c.x, c.y, c.z]))
  const mesh = cut.finish(false)
  mesh.frustumCulled = false
  const position = mesh.geometry.getAttribute('position') as BufferAttribute, normal = mesh.geometry.getAttribute('normal') as BufferAttribute
  const to = position.array as Float32Array, looks = normal.array as Float32Array
  return {
    mesh,
    digits,
    write(pose) {
      let n = 0
      lay(pose, (_ink, a, b, c) => {
        // The left hand is the right turned over: its x negated and its corners the other way about.
        const [p, q, r] = side > 0 ? [a, b, c] : [a, c, b]
        for (const [i, v] of [p, q, r].entries()) { to[n + i * 3] = v.x * side; to[n + i * 3 + 1] = v.y; to[n + i * 3 + 2] = v.z }
        const [ax, ay, az, bx, by, bz] = [to[n + 3]! - to[n]!, to[n + 4]! - to[n + 1]!, to[n + 5]! - to[n + 2]!, to[n + 6]! - to[n]!, to[n + 7]! - to[n + 1]!, to[n + 8]! - to[n + 2]!]
        const [nx, ny, nz] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx], l = Math.hypot(nx, ny, nz) || 1
        for (let i = 0; i < 3; i++) { looks[n + i * 3] = nx / l; looks[n + i * 3 + 1] = ny / l; looks[n + i * 3 + 2] = nz / l }
        n += 9
      })
      position.needsUpdate = normal.needsUpdate = true
    },
  }
}
