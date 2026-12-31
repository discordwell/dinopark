// Run by close.ts beside this, whose options these are.
import { writeFileSync } from 'node:fs'
import { Euler, Group, Matrix4, Mesh, Quaternion, Vector3 } from 'three'
import type { Press } from '../../src/assets/looks/brochure/ink.ts'
import { DIGITS, FINGERS, framesOf, type Digit, type HandPose } from '../../src/assets/looks/brochure/ownhands/bones.ts'
import { BONES } from '../../src/assets/looks/brochure/ownhands/bones.ts'
import type { HandMesh } from '../../src/assets/looks/brochure/ownhands/skin.ts'
import { HOLDS, type HoldToFind } from './close-holds.ts'
import { picture } from './cut-view.ts'
import { NEAR, solidsOf, type Solid } from './solidOf.ts'

const args = process.argv.slice(2), opt = (name: string, or: string): string => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1]! : or)
const name = opt('only', ''), spec: HoldToFind = HOLDS[name]!
if (spec === undefined) throw new Error(`no hold called ${name}: ${Object.keys(HOLDS).join(' ')}`)
const press = { night: true, stock: undefined } as unknown as Press
const { createHand } = (await import(/* @vite-ignore */ `/src/assets/looks/brochure/ownhands/${opt('hand', 'ownHand')}.ts`)) as { createHand: (press: Press, side: 1 | -1) => HandMesh }
const hand = createHand(press, spec.side), at = hand.mesh.geometry.getAttribute('position'), thing = new Group()
thing.add(spec.thing(press))
thing.updateMatrixWorld(true)
const solids = solidsOf(thing, () => true, () => false)

// ---------------------------------------------------------------- the things as a field: how far every place about the hand is from them, once, and read between the places from then on
const start = { at: new Vector3(...spec.wrist), turn: spec.turn }
const CELL = 0.0015, FAR = 0.045
class Field {
  readonly low: Vector3
  readonly n: readonly [number, number, number]
  readonly v: Float32Array
  constructor(of: readonly Solid[], about: Vector3, half: Vector3) {
    const lo = new Vector3(Infinity, Infinity, Infinity), hi = new Vector3(-Infinity, -Infinity, -Infinity)
    for (const s of of) for (const c of s.corners) { lo.min(c); hi.max(c) }
    lo.subScalar(FAR).max(about.clone().sub(half))
    hi.addScalar(FAR).min(about.clone().add(half))
    this.low = lo
    this.n = [0, 1, 2].map((k) => Math.max(2, Math.ceil((hi.getComponent(k) - lo.getComponent(k)) / CELL) + 1)) as unknown as [number, number, number]
    const [a, b, c] = this.n, p = new Vector3()
    const V = this.v = new Float32Array(a * b * c).fill(FAR)
    for (const s of of) {
      // Only about itself is a thing near.
      const l = new Vector3(Infinity, Infinity, Infinity), h = new Vector3(-Infinity, -Infinity, -Infinity), cell = (w: number, k: number, up: boolean): number => Math.max(0, Math.min(this.n[k]! - 1, (up ? Math.ceil : Math.floor)((w - lo.getComponent(k)) / CELL)))
      for (const q of s.corners) { l.min(q); h.max(q) }
      const [x0, y0, z0] = [0, 1, 2].map((k) => cell(l.getComponent(k) - NEAR, k, false)) as [number, number, number], [x1, y1, z1] = [0, 1, 2].map((k) => cell(h.getComponent(k) + NEAR, k, true)) as [number, number, number]
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
        p.set(lo.x + x * CELL, lo.y + y * CELL, lo.z + z * CELL)
        const i = (x * b + y) * c + z
        V[i] = Math.min(V[i]!, s.distance(p))
      }
    }
    // Farther off, on from cell to cell, there and back: near enough to say which way it is.
    const on = (x: number, y: number, z: number, s: 1 | -1): void => {
      const i = (x * b + y) * c + z
      let d = V[i]!
      if (d < NEAR * 0.98) return
      const from = (ok: boolean, j: number): void => { if (ok) d = Math.min(d, V[j]! + CELL * 0.93) }
      from(s > 0 ? x > 0 : x < a - 1, i - s * b * c)
      from(s > 0 ? y > 0 : y < b - 1, i - s * c)
      from(s > 0 ? z > 0 : z < c - 1, i - s)
      V[i] = d
    }
    for (let x = 0; x < a; x++) for (let y = 0; y < b; y++) for (let z = 0; z < c; z++) on(x, y, z, 1)
    for (let x = a - 1; x >= 0; x--) for (let y = b - 1; y >= 0; y--) for (let z = c - 1; z >= 0; z--) on(x, y, z, -1)
  }
  distance(px: number, py: number, pz: number): number {
    const fx = (px - this.low.x) / CELL, fy = (py - this.low.y) / CELL, fz = (pz - this.low.z) / CELL, x = Math.floor(fx), y = Math.floor(fy), z = Math.floor(fz), [a, b, c] = this.n
    if (x < 0 || y < 0 || z < 0 || x >= a - 1 || y >= b - 1 || z >= c - 1) return FAR
    const u = fx - x, v = fy - y, w = fz - z, i = (x * b + y) * c + z, V = this.v, j = i + b * c
    return ((V[i]! * (1 - w) + V[i + 1]! * w) * (1 - v) + (V[i + c]! * (1 - w) + V[i + c + 1]! * w) * v) * (1 - u) + ((V[j]! * (1 - w) + V[j + 1]! * w) * (1 - v) + (V[j + c]! * (1 - w) + V[j + c + 1]! * w) * v) * u
  }
}
const about = new Vector3(0, 0.07, 0.03).applyQuaternion(start.turn).add(start.at), half = new Vector3(0.12, 0.12, 0.12)
const all = new Field(solids, about, half)
const byName = new Map<string, Field>()
const fieldOf = (n: string): Field => { let f = byName.get(n); if (f === undefined) { const of = solids.filter((s) => s.name.startsWith(n)); if (of.length === 0) throw new Error(`nothing called ${n}: ${solids.map((s) => s.name).join(', ')}`); f = new Field(of, about, half); byName.set(n, f) } return f }

// ---------------------------------------------------------------- the hand as places on its skin: every corner once and the middle of every facet, whose they are, and which are balls
interface Skin { readonly corners: readonly number[]; readonly digit: number }
const first = new Map<string, number>(), skin: Skin[] = [], digitOf = (i: number): number => DIGITS.findIndex((d) => i >= hand.digits[d][0] && i < hand.digits[d][1])
hand.write(spec.pose, spec.arm)
for (let i = 0; i < at.count; i++) { const key = `${at.getX(i).toFixed(6)},${at.getY(i).toFixed(6)},${at.getZ(i).toFixed(6)}`; if (!first.has(key)) { first.set(key, i); skin.push({ corners: [i], digit: digitOf(i) }) } }
for (let i = 0; i < at.count; i += 3) skin.push({ corners: [i, i + 1, i + 2], digit: digitOf(i) })
const balls = DIGITS.map((d) => [...new Set(hand.balls[d])])

// ---------------------------------------------------------------- what is searched: the wrist's six, then every joint
const FINGER_LIMITS = [[-0.3, 0.3], [-0.35, 1.55], [0, 1.9], [-0.05, 1.3]] as const, THUMB_LIMITS = [[0.1, 1.25], [-0.5, 1.5], [-0.15, 1.0], [-0.25, 1.4], [-0.3, 1.2]] as const
type X = Float64Array
const fromPose = (pose: HandPose): X => Float64Array.from([0, 0, 0, 0, 0, 0, ...FINGERS.flatMap((d) => [...pose[d]]), ...pose.thumb])
const poseOf = (x: X): HandPose => ({ index: [x[6]!, x[7]!, x[8]!, x[9]!], middle: [x[10]!, x[11]!, x[12]!, x[13]!], ring: [x[14]!, x[15]!, x[16]!, x[17]!], little: [x[18]!, x[19]!, x[20]!, x[21]!], thumb: [x[22]!, x[23]!, x[24]!, x[25]!, x[26]!] })
const wristOf = (x: X): { at: Vector3; turn: Quaternion } => ({ at: start.at.clone().add(new Vector3(x[0]!, x[1]!, x[2]!)), turn: new Quaternion().setFromEuler(new Euler(x[3]!, x[4]!, x[5]!)).premultiply(start.turn) })
const limits: (readonly [number, number])[] = [[-0.04, 0.04], [-0.04, 0.04], [-0.04, 0.04], [-0.7, 0.7], [-0.7, 0.7], [-0.7, 0.7], ...FINGERS.flatMap(() => [...FINGER_LIMITS]), ...THUMB_LIMITS]
const steps = [0.004, 0.004, 0.004, 0.08, 0.08, 0.08, ...FINGERS.flatMap(() => [0.03, 0.12, 0.12, 0.1]), 0.1, 0.12, 0.1, 0.1, 0.1]
const fixed = new Set<number>([...(spec.wristStays === true ? [0, 1, 2, 3, 4, 5] : []), ...(spec.stays ?? []).flatMap((d) => (d === 'thumb' ? [22, 23, 24, 25, 26] : [0, 1, 2, 3].map((k) => 6 + 4 * FINGERS.indexOf(d) + k)))])
const x0 = fromPose(spec.pose)

const m = new Matrix4(), ONE = new Vector3(1, 1, 1)
interface Said { readonly cost: number; readonly deepest: number; readonly where: string; readonly balls: readonly number[]; readonly palm: number }
/** What is wrong with a hold, in square millimetres or so. */
function weigh(x: X, exact = false): Said {
  const pose = poseOf(x), w = wristOf(x), F = framesOf(pose)
  hand.write(pose, spec.arm)
  const e = m.compose(w.at, w.turn, ONE).elements, a = at.array
  const field = (px: number, py: number, pz: number, of: Field | string): number => {
    const X = e[0]! * px + e[4]! * py + e[8]! * pz + e[12]!, Y = e[1]! * px + e[5]! * py + e[9]! * pz + e[13]!, Z = e[2]! * px + e[6]! * py + e[10]! * pz + e[14]!
    if (!exact) return (typeof of === 'string' ? fieldOf(of) : of).distance(X, Y, Z)
    const p = new Vector3(X, Y, Z)
    let d = Infinity
    for (const s of solids) if (typeof of !== 'string' || s.name.startsWith(of)) d = Math.min(d, s.distance(p))
    return d
  }
  let cost = 0, deepest = 0, where = 'none', palm = Infinity
  const ball = DIGITS.map(() => Infinity)
  for (const s of skin) {
    let px = 0, py = 0, pz = 0
    for (const c of s.corners) { px += a[c * 3]!; py += a[c * 3 + 1]!; pz += a[c * 3 + 2]! }
    const n = s.corners.length, d = field(px / n, py / n, pz / n, all) * 1000
    if (s.digit < 0) palm = Math.min(palm, d)
    if (-d > deepest) { deepest = -d; where = s.digit < 0 ? 'palm' : DIGITS[s.digit]! }
    if (d < -0.2) cost += (d + 0.2) ** 2 * 1.6
    // Skin that lies close by lies on it: the hand is round what it holds and not only at its ends.
    else if (spec.wraps === true && d > 0.5 && d < 7 && s.digit >= 0 && s.digit < 4) cost += 0.0006 * d * d
  }
  DIGITS.forEach((d, i) => {
    const on = spec.balls[d]
    if (on === undefined) return
    for (const k of balls[i]!) ball[i] = Math.min(ball[i]!, Math.abs(field(a[k * 3]!, a[k * 3 + 1]!, a[k * 3 + 2]!, on === '' ? all : on)) * 1000)
    // Far off it matters that it comes nearer, near by that it lies on it.
    const off = Math.max(0, Math.min(ball[i]!, FAR * 1000) - 0.35)
    cost += off < 3 ? 9 * off * off : 81 + 24 * (off - 3)
  })
  if (spec.palm === true) { const off = Math.max(0, Math.min(palm, FAR * 1000) - 0.3); cost += off < 3 ? 6 * off * off : 54 + 16 * (off - 3) }
  // No finger through another, nor the thumb through any.
  const bones = DIGITS.flatMap((d, i) => F[d].bones.map((b, k) => ({ i, a: b.at, b: k < 2 ? F[d].bones[k + 1]!.at : F[d].tip, r: (BONES[d].thick[k]! + BONES[d].thick[k + 1]!) / 2 })))
  for (let i = 0; i < bones.length; i++) for (let j = i + 1; j < bones.length; j++) { const p = bones[i]!, q = bones[j]!; if (p.i === q.i || (q.i === 4 && j % 3 === 0)) continue; const over = (p.r + q.r) * 0.94 - segments(p.a, p.b, q.a, q.b); if (over > 0) cost += (over * 1000) ** 2 * (q.i === 4 ? 1.2 : 0.5) }
  // As a hand likes to be: the last joint goes with the one before it, each finger with its neighbour, and none far from how it was asked to lie.
  FINGERS.forEach((_, f) => {
    const [s, b1, b2, b3] = [6 + 4 * f, 7 + 4 * f, 8 + 4 * f, 9 + 4 * f] as const
    cost += 1.6 * (x[b3]! - 0.62 * x[b2]!) ** 2 + 0.5 * x[s]! ** 2
    if (f > 0 && !(f === 1 && spec.indexAlone === true)) cost += 1.4 * ((x[b1]! - x[b1 - 4]!) ** 2 + (x[b2]! - x[b2 - 4]!) ** 2)
  })
  for (let i = 0; i < x.length; i++) cost += (spec.keeps ?? 0.6) * ((x[i]! - x0[i]!) / (i < 3 ? 0.012 : 0.45)) ** 2
  return { cost, deepest, where, balls: ball, palm }
}
/** How far two stretches are apart. */
function segments(a: Vector3, b: Vector3, c: Vector3, d: Vector3): number {
  const u = b.clone().sub(a), v = d.clone().sub(c), w = a.clone().sub(c), A = u.dot(u), B = u.dot(v), C = v.dot(v), D = u.dot(w), E = v.dot(w), den = A * C - B * B, cl = (t: number): number => Math.max(0, Math.min(1, t))
  let s = den < 1e-12 ? 0 : cl((B * E - C * D) / den)
  const t = cl((B * s + E) / C)
  s = cl((B * t - D) / A)
  return w.addScaledVector(u, s).addScaledVector(v, -t).length()
}

let seed = 7
const dice = (): number => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
/** Each number a little up and a little down, and by smaller and smaller steps, as long as it helps. */
function settle(from: X): { x: X; cost: number } {
  const x = from.slice(), by = steps.slice()
  let best = weigh(x).cost
  for (let round = 0, size = 1; size > 0.02 && round < 260; round++) {
    let better = false
    for (let i = 0; i < x.length; i++) {
      if (fixed.has(i)) continue
      for (const way of [1, -1]) {
        const was = x[i]!, to = Math.max(limits[i]![0], Math.min(limits[i]![1], was + way * by[i]! * size))
        if (to === was) continue
        x[i] = to
        const c = weigh(x).cost
        if (c < best - 1e-4) { best = c; better = true; break }
        x[i] = was
      }
    }
    if (!better) size *= 0.5
  }
  return { x, cost: best }
}
let found = { x: x0, cost: Infinity }
if (args.includes('--as-is')) found = { x: x0, cost: weigh(x0).cost }
else for (let t = 0; t < Number(opt('tries', '8')); t++) {
  const from = x0.slice()
  if (t > 0) for (let i = 0; i < from.length; i++) if (!fixed.has(i)) from[i] = Math.max(limits[i]![0], Math.min(limits[i]![1], from[i]! + (dice() - 0.5) * steps[i]! * 4))
  const got = settle(from)
  if (got.cost < found.cost) found = got
}
const said = weigh(found.x, true), pose = poseOf(found.x), w = wristOf(found.x), r3 = (n: number): number => Math.round(n * 1000) / 1000, r4 = (n: number): number => Math.round(n * 1e4) / 1e4
console.log(`${name}: deepest ${said.deepest.toFixed(1)} mm (${said.where}); balls off it ${DIGITS.map((d, i) => (spec.balls[d] === undefined ? '' : `${d} ${said.balls[i]!.toFixed(1)}`)).filter(Boolean).join(', ')}; palm ${said.palm.toFixed(1)}; cost ${found.cost.toFixed(2)}`)
const out = { at: w.at.toArray().map(r4), turn: w.turn.toArray().map(r4), pose: Object.fromEntries(DIGITS.map((d) => [d, pose[d].map(r3)])) }
console.log(`  at: v(${out.at.join(', ')}), turn: new Quaternion(${out.turn.join(', ')}), pose: { ${DIGITS.map((d) => `${d}: [${(out.pose as Record<Digit, number[]>)[d].join(', ')}]`).join(', ')} }`)
writeFileSync(`${args[0]}.json`, JSON.stringify(out))

// ---------------------------------------------------------------- and three pictures: as the eye has it, from the other side, and along the fingers
hand.write(pose, spec.arm)
const held = new Mesh(hand.mesh.geometry, hand.mesh.material), g = new Group()
held.position.copy(w.at)
held.quaternion.copy(w.turn)
g.add(thing, held)
const S = 300, eyeAt = new Vector3(...spec.eye), middle = new Vector3(0, 0.07, 0.02).applyQuaternion(w.turn).add(w.at), out3 = new Uint8Array(S * S * 9)
const views = [eyeAt, middle.clone().multiplyScalar(2).sub(eyeAt), middle.clone().add(new Vector3(0, 0.32, 0.1).applyQuaternion(w.turn))]
views.forEach((from, i) => {
  const way = from.clone().sub(middle).normalize(), eye = middle.clone().addScaledVector(way, 0.36), side = new Vector3().crossVectors(new Vector3(0, 1, 0), way).normalize()
  const lamp = eye.clone().addScaledVector(side, -0.4).add(new Vector3(0, 0.4, 0)), fill = eye.clone().addScaledVector(side, 0.5)
  out3.set(picture([g], { eye: eye.toArray(), at: middle.toArray(), fov: 36, width: S, height: S, light: 'night', lamps: [[...lamp.toArray(), 0.8], [...fill.toArray(), 0.3]] as never, round: true }), i * S * S * 3)
})
writeFileSync(`${args[0]}.rgb`, out3)
