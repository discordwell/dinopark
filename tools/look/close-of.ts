// Run by close.ts beside this, whose options these are.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { Euler, Group, Matrix4, Mesh, Quaternion, Vector3 } from 'three'
import type { Press } from '../../src/assets/looks/brochure/ink.ts'
import { DIGITS, FINGERS, framesOf, type Digit, type HandPose } from '../../src/assets/looks/brochure/ownhands/bones.ts'
import { BONES } from '../../src/assets/looks/brochure/ownhands/bones.ts'
import type { HandMesh } from '../../src/assets/looks/brochure/ownhands/skin.ts'
import { FOUND } from '../../src/assets/looks/brochure/ownhands/found.ts'
import { HOLDS, type FoundHold, type HoldToFind, type Making } from './close-holds.ts'
import { picture } from './cut-view.ts'
import { NEAR, solidsOf, type Solid } from '../../src/assets/looks/brochure/ownhands/measure.ts'

/** Run by close.ts: `<dir>/<name>` its first argument, where the holds found before it lie too. */
const args = process.argv.slice(2), opt = (name: string, or: string): string => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1]! : or)
const name = opt('only', ''), spec: HoldToFind = HOLDS[name]!
if (spec === undefined) throw new Error(`no hold called ${name}: ${Object.keys(HOLDS).join(' ')}`)
const press = { night: true, stock: undefined } as unknown as Press
const { createHand } = (await import(`../../src/assets/looks/brochure/ownhands/${opt('hand', 'drawnHand')}.ts`)) as { createHand: (press: Press, side: 1 | -1) => HandMesh }
const make: Making = {
  press, hand: (side) => createHand(press, side),
  found: (n) => { const file = join(dirname(args[0]!), `${n}.json`), f = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as FoundHold) : (FOUND as Record<string, unknown>)[n] as FoundHold | undefined; if (f === undefined) throw new Error(`${name} stands on ${n}, which is not found yet`); return f },
}
const before = spec.from === undefined ? null : make.found(spec.from), asked = typeof spec.pose === 'function' ? spec.pose(make) : spec.pose, begins: HandPose = before !== null && typeof spec.pose !== 'function' ? before.pose : asked
const hand = createHand(press, spec.side), at = hand.mesh.geometry.getAttribute('position'), thing = new Group()
thing.add(spec.thing(make))
thing.updateMatrixWorld(true)
const solids = solidsOf(thing, () => true, () => false)

// ---------------------------------------------------------------- the things as a field: how far every place about the hand is from them, once, and read between the places from then on
const start = before === null ? { at: new Vector3(...spec.wrist), turn: spec.turn } : { at: new Vector3(...before.at), turn: new Quaternion(...before.turn).normalize() }
const CELL = 0.0016, FAR = 0.045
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
      // How far it is off its skin everywhere near; whether in or out is asked right at the skin alone, and farther off goes with the neighbour that is nearer to it.
      const [m, n, k] = [x1 - x0 + 1, y1 - y0 + 1, z1 - z0 + 1], own = new Float32Array(m * n * k).fill(FAR), sign = new Int8Array(m * n * k), near: number[] = [], stand = (i: number): Vector3 => { const z = i % k, y = Math.floor(i / k) % n, x = Math.floor(i / (n * k)); return p.set(lo.x + (x0 + x) * CELL, lo.y + (y0 + y) * CELL, lo.z + (z0 + z) * CELL) }
      for (let i = 0; i < own.length; i++) { const d = s.apart(stand(i)); if (d < Infinity) { own[i] = d; near.push(i) } }
      near.sort((i, j) => own[i]! - own[j]!)
      const about6 = (i: number, each: (j: number) => void): void => { const z = i % k, y = Math.floor(i / k) % n, x = Math.floor(i / (n * k)); if (x > 0) each(i - n * k); if (x < m - 1) each(i + n * k); if (y > 0) each(i - k); if (y < n - 1) each(i + k); if (z > 0) each(i - 1); if (z < k - 1) each(i + 1) }
      const signAt = (i: number): void => {
        if (own[i]! < 1.3 * CELL) { sign[i] = s.inside(stand(i)) ? -1 : 1; return }
        let least = Infinity
        about6(i, (j) => { if (sign[j] !== 0 && own[j]! < least) { least = own[j]!; sign[i] = sign[j]! } })
        // Where a thing has a side left open the skin alone does not say it: what is called in it is asked again.
        if (sign[i] !== 1) sign[i] = s.inside(stand(i)) ? -1 : 1
      }
      near.forEach(signAt)
      // Too deep in it to be near any of its skin: in it all the same, on from the cells that are.
      const deep = near.filter((i) => sign[i]! < 0)
      for (let q = deep.pop(); q !== undefined; q = deep.pop()) about6(q, (j) => { if (sign[j] === 0) { sign[j] = -1; deep.push(j) } })
      for (let i = 0; i < own.length; i++) { const z = i % k, y = Math.floor(i / k) % n, x = Math.floor(i / (n * k)), j = ((x0 + x) * b + y0 + y) * c + z0 + z; V[j] = Math.min(V[j]!, own[i]! * (sign[i]! < 0 ? -1 : 1)) }
    }
    // Farther off, on from cell to cell, there and back: near enough to say which way it is.
    const on = (x: number, y: number, z: number, s: 1 | -1): void => {
      const i = (x * b + y) * c + z
      let d = V[i]!
      if (Math.abs(d) < NEAR * 0.98) return
      const deep = d < 0, from = (ok: boolean, j: number): void => { if (ok) d = deep ? Math.max(d, V[j]! - CELL * 0.93) : Math.min(d, V[j]! + CELL * 0.93) }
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
const about = new Vector3(0, 0.09, 0.02).applyQuaternion(start.turn).add(start.at), half = new Vector3(0.135, 0.135, 0.135)
const all = new Field(solids, about, half)
const byName = new Map<string, Field>()
const fieldOf = (n: string): Field => { let f = byName.get(n); if (f === undefined) { const of = solids.filter((s) => s.name.startsWith(n)); if (of.length === 0) throw new Error(`nothing called ${n}: ${solids.map((s) => s.name).join(', ')}`); f = new Field(of, about, half); byName.set(n, f) } return f }

// ---------------------------------------------------------------- the hand as places on its skin: every corner once and the middle of every facet, whose they are, and which are balls
interface Skin { readonly corners: readonly number[]; readonly digit: number }
const first = new Map<string, number>(), skin: Skin[] = [], digitOf = (i: number): number => DIGITS.findIndex((d) => i >= hand.digits[d][0] && i < hand.digits[d][1])
hand.write(begins, spec.arm)
for (let i = 0; i < at.count; i++) { const key = `${at.getX(i).toFixed(6)},${at.getY(i).toFixed(6)},${at.getZ(i).toFixed(6)}`; if (!first.has(key)) { first.set(key, i); skin.push({ corners: [i], digit: digitOf(i) }) } }
for (let i = 0; i < at.count; i += 3) skin.push({ corners: [i, i + 1, i + 2], digit: digitOf(i) })
// And the middle of every edge, once: a thing's own edge can lie between two corners.
const edges = new Set<string>(), nameOf = (i: number): string => `${at.getX(i).toFixed(6)},${at.getY(i).toFixed(6)},${at.getZ(i).toFixed(6)}`
for (let i = 0; i < at.count; i++) { const j = i % 3 === 2 ? i - 2 : i + 1, key = [nameOf(i), nameOf(j)].sort().join(' '); if (!edges.has(key)) { edges.add(key); skin.push({ corners: [i, j], digit: digitOf(i) }) } }
const balls = DIGITS.map((d) => [...new Set(hand.balls[d])])
/** Its inner side, all of it past the last joint and before it. */
const wholes = DIGITS.map((d, i) => skin.filter((s) => s.digit === i && s.corners.length === 1).map((s) => s.corners[0]!))

// ---------------------------------------------------------------- what is searched: the wrist's six, then every joint
const FINGER_LIMITS = [[-0.3, 0.3], [-0.35, 1.55], [0, 1.9], [-0.05, 1.3]] as const, THUMB_LIMITS = [[0.1, 1.25], [-0.5, 1.5], [-0.15, 1.0], [-0.25, 1.4], [-0.3, 1.2]] as const
type X = Float64Array
const fromPose = (pose: HandPose): X => Float64Array.from([0, 0, 0, 0, 0, 0, ...FINGERS.flatMap((d) => [...pose[d]]), ...pose.thumb])
const poseOf = (x: X): HandPose => ({ index: [x[6]!, x[7]!, x[8]!, x[9]!], middle: [x[10]!, x[11]!, x[12]!, x[13]!], ring: [x[14]!, x[15]!, x[16]!, x[17]!], little: [x[18]!, x[19]!, x[20]!, x[21]!], thumb: [x[22]!, x[23]!, x[24]!, x[25]!, x[26]!] })
const wristOf = (x: X): { at: Vector3; turn: Quaternion } => ({ at: start.at.clone().add(new Vector3(x[0]!, x[1]!, x[2]!)), turn: new Quaternion().setFromEuler(new Euler(x[3]!, x[4]!, x[5]!)).premultiply(start.turn) })
const limits: (readonly [number, number])[] = [[-0.04, 0.04], [-0.04, 0.04], [-0.04, 0.04], [-0.7, 0.7], [-0.7, 0.7], [-0.7, 0.7], ...FINGERS.flatMap(() => [...FINGER_LIMITS]), ...THUMB_LIMITS]
const steps = [0.004, 0.004, 0.004, 0.08, 0.08, 0.08, ...FINGERS.flatMap(() => [0.03, 0.12, 0.12, 0.1]), 0.1, 0.12, 0.1, 0.1, 0.1]
const fixed = new Set<number>([...(spec.wristStays === true ? [0, 1, 2, 3, 4, 5] : []), ...(spec.stays ?? []).flatMap((d) => (d === 'thumb' ? [22, 23, 24, 25, 26] : [0, 1, 2, 3].map((k) => 6 + 4 * FINGERS.indexOf(d) + k)))])
const x0 = fromPose(begins)

/** The corners of the things about the hand, and one corner of its mesh at every place of its skin, with the way that looks. */
const corners = solids.flatMap((s) => s.corners).filter((c) => c.distanceTo(about) < 0.17), once = skin.filter((s) => s.corners.length === 1).map((s) => s.corners[0]!), normals = hand.mesh.geometry.getAttribute('normal')
const box_ = { lx: 0, ly: 0, lz: 0, hx: 0, hy: 0, hz: 0 }
const m = new Matrix4(), ONE = new Vector3(1, 1, 1)
interface Said { readonly cost: number; readonly deepest: number; readonly where: string; readonly balls: readonly number[]; readonly palm: number }
/** What is wrong with a hold, in square millimetres or so. */
function weigh(x: X, exact = false, sharp = false): Said {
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
  if (sharp || exact) { box_.lx = box_.ly = box_.lz = Infinity; box_.hx = box_.hy = box_.hz = -Infinity; for (const k of once) { const [x, y, z] = [a[k * 3]!, a[k * 3 + 1]!, a[k * 3 + 2]!]; box_.lx = Math.min(box_.lx, x); box_.ly = Math.min(box_.ly, y); box_.lz = Math.min(box_.lz, z); box_.hx = Math.max(box_.hx, x); box_.hy = Math.max(box_.hy, y); box_.hz = Math.max(box_.hz, z) } }
  let cost = 0, deepest = 0, where = 'none', palm = Infinity
  const ball = DIGITS.map(() => Infinity)
  for (const s of skin) {
    let px = 0, py = 0, pz = 0
    for (const c of s.corners) { px += a[c * 3]!; py += a[c * 3 + 1]!; pz += a[c * 3 + 2]! }
    const n = s.corners.length, d = field(px / n, py / n, pz / n, all) * 1000
    if (s.digit < 0) palm = Math.min(palm, d)
    if (-d > deepest) { deepest = -d; where = s.digit < 0 ? 'palm' : DIGITS[s.digit]! }
    if (d < -0.15) cost += (d + 0.15) ** 2 * 4
    // Skin that lies close by lies on it: the hand is round what it holds and not only at its ends.
    else if (spec.wraps === true && d > 0.5 && d < 7 && s.digit >= 0 && s.digit < 4) cost += 0.0006 * d * d
  }
  if (sharp || exact) {
    const back = new Matrix4().copy(m).invert().elements, N = normals.array
    for (const c of corners) {
      const px = back[0]! * c.x + back[4]! * c.y + back[8]! * c.z + back[12]!, py = back[1]! * c.x + back[5]! * c.y + back[9]! * c.z + back[13]!, pz = back[2]! * c.x + back[6]! * c.y + back[10]! * c.z + back[14]!
      if (px < box_.lx || px > box_.hx || py < box_.ly || py > box_.hy || pz < box_.lz || pz > box_.hz) continue
      let least = 6.4e-5, i = -1
      for (const k of once) { const dx = px - a[k * 3]!, dy = py - a[k * 3 + 1]!, dz = pz - a[k * 3 + 2]!, d = dx * dx + dy * dy + dz * dz; if (d < least) { least = d; i = k } }
      if (i < 0) continue
      const deep = ((a[i * 3]! - px) * N[i * 3]! + (a[i * 3 + 1]! - py) * N[i * 3 + 1]! + (a[i * 3 + 2]! - pz) * N[i * 3 + 2]!) * 1000
      if (deep > deepest) { deepest = deep; where = `a corner in ${digitOf(i) < 0 ? 'palm' : DIGITS[digitOf(i)]!}` }
      if (deep > 0.15) cost += (deep - 0.15) ** 2 * 4
    }
  }
  DIGITS.forEach((d, i) => {
    const on = spec.balls[d]
    if (on === undefined) return
    for (const k of spec.anywhere?.includes(d) === true ? wholes[i]! : balls[i]!) ball[i] = Math.min(ball[i]!, Math.abs(field(a[k * 3]!, a[k * 3 + 1]!, a[k * 3 + 2]!, on === '' ? all : on)) * 1000)
    // Far off it matters that it comes nearer, near by that it lies on it.
    const off = Math.max(0, Math.min(ball[i]!, FAR * 1000) - 0.35)
    cost += off < 3 ? 9 * off * off : 81 + 24 * (off - 3)
  })
  // Near the place they were asked to be: each ball, and what of the hand is to meet what of the thing.
  const met = (hx: number, hy: number, hz: number, to: readonly [number, number, number], within: number): number => {
    const X = e[0]! * hx + e[4]! * hy + e[8]! * hz + e[12]! - to[0], Y = e[1]! * hx + e[5]! * hy + e[9]! * hz + e[13]! - to[1], Z = e[2]! * hx + e[6]! * hy + e[10]! * hz + e[14]! - to[2]
    return Math.max(0, Math.sqrt(X * X + Y * Y + Z * Z) * 1000 - within)
  }
  DIGITS.forEach((d, i) => {
    const n = spec.near?.[d]
    if (n === undefined) return
    let hx = 0, hy = 0, hz = 0
    for (const k of balls[i]!) { hx += a[k * 3]!; hy += a[k * 3 + 1]!; hz += a[k * 3 + 2]! }
    const c = balls[i]!.length
    cost += 0.7 * met(hx / c, hy / c, hz / c, [n[0], n[1], n[2]], n[3]) ** 2
  })
  for (const { hand: h, thing: t, within } of spec.meets ?? []) cost += 0.7 * met(h[0] * spec.side, h[1], h[2], t, within) ** 2
  if (spec.pinches !== undefined) {
    // The place of each ball that is nearest to the thing, as seen along it from its middle: they stand over against one another.
    const { at: c, along } = spec.pinches, axis = new Vector3(...along).normalize(), out = ([4, 0] as const).map((i) => {
      const q = new Vector3(), best = new Vector3()
      let least = Infinity
      for (const k of balls[i]!) { q.set(a[k * 3]!, a[k * 3 + 1]!, a[k * 3 + 2]!).applyMatrix4(m).sub(new Vector3(...c)); q.addScaledVector(axis, -q.dot(axis)); const l = q.length(); if (l < least) { least = l; best.copy(q) } }
      return best.normalize()
    })
    cost += 40 * Math.max(0, out[0]!.dot(out[1]!) + 0.85) ** 2
  }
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
  // How far it may be turned from the way his arm comes.
  if (spec.stiff !== undefined) cost += spec.stiff * ((x[3]! / 0.3) ** 2 + (x[4]! / 0.3) ** 2 + (x[5]! / 0.3) ** 2)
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
function settle(from: X, sharp = false): { x: X; cost: number } {
  const x = from.slice(), by = steps.slice()
  let best = weigh(x, false, sharp).cost
  for (let round = 0, size = sharp ? 0.3 : 1; size > 0.02 && round < 260; round++) {
    let better = false
    for (let i = 0; i < x.length; i++) {
      if (fixed.has(i)) continue
      for (const way of [1, -1]) {
        const was = x[i]!, to = Math.max(limits[i]![0], Math.min(limits[i]![1], was + way * by[i]! * size))
        if (to === was) continue
        x[i] = to
        const c = weigh(x, false, sharp).cost
        if (c < best - 1e-4) { best = c; better = true; break }
        x[i] = was
      }
    }
    if (!better) size *= 0.5
  }
  return { x, cost: best }
}
let found = { x: x0, cost: Infinity }
// What was found before is one of the places to begin from: a run only ever betters it.
const last = (FOUND as Record<string, FoundHold | undefined>)[name]
if (last !== undefined && !args.includes('--as-is') && !args.includes('--anew')) {
  const e = new Euler().setFromQuaternion(new Quaternion(...last.turn).normalize().multiply(start.turn.clone().invert())), d = new Vector3(...last.at).sub(start.at), was = fromPose(last.pose)
  ;[d.x, d.y, d.z, e.x, e.y, e.z].forEach((v, i) => { was[i] = v })
  for (let i = 0; i < was.length; i++) was[i] = fixed.has(i) ? x0[i]! : Math.max(limits[i]![0], Math.min(limits[i]![1], was[i]!))
  found = settle(was)
}
if (args.includes('--as-is')) found = { x: x0, cost: weigh(x0).cost }
else for (let t = 0; t < Number(opt('tries', '8')); t++) {
  // Good enough is good enough: what is left then is only how it likes to lie.
  if (found.cost < 22 && t > 1) break
  const from = x0.slice()
  if (t > 0) {
    // From outside, as a hand comes: a little way off on its back's side, the fingers not yet shut.
    const open = 0.45 + 0.5 * dice(), off = new Vector3(0, 0, -0.006 - 0.022 * dice()).applyQuaternion(start.turn)
    for (let i = 0; i < from.length; i++) from[i]! += (dice() - 0.5) * steps[i]! * 3
    for (const [i, d] of [off.x, off.y, off.z].entries()) from[i]! += d
    for (let f = 0; f < 4; f++) for (let k = 1; k < 4; k++) from[6 + 4 * f + k]! *= open
    for (let i = 0; i < from.length; i++) from[i] = fixed.has(i) ? x0[i]! : Math.max(limits[i]![0], Math.min(limits[i]![1], from[i]!))
  }
  const got = settle(from)
  if (got.cost < found.cost) found = got
}
// At the last with the things' own corners, which may stand between two places of his skin.
if (!args.includes('--as-is')) found = settle(found.x, true)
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
