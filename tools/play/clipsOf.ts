// What clips.ts counts, over one night as it is played. Reached through Vite's loader, for it builds the night's own meshes. What is measured is what is drawn: the triangles of the land, the houses, the gates and doors as they
// stand that moment (wallsOf.ts), the animals' skin as the screen has them posed (tools/actors/drawnBody.ts), his hands and his gun as the screen's own layer has them (src/game/fp/ownHands.ts).
import * as T from 'three'
import type { BreachAct, GameEvent } from '../../src/contract/game.ts'
import type { EntityView, FirstPersonView } from '../../src/contract/view.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { floorAt, worldOf } from '../../src/core/ground/world.ts'
import { createLand } from '../../src/game/scene/land.ts'
import { createOwnHandsLayer } from '../../src/game/fp/ownHands.ts'
import { gunAt } from '../../src/assets/looks/brochure/ownhands/measure.ts'
import { drawnNight, type Skin } from '../actors/drawnBody.ts'
import { drawnStills, landSoup, placed, standsDrawn, type Soup } from './wallsOf.ts'

export const CLIPS = {
  /** Every so many ticks it looks. */
  every: 3,
  /** Animals and things are looked at within so far of him, metres; what is seen within so far counts as seen. */
  near: 16, seen: 10,
  /** Less than this is a touch: his hand and gun, an animal in a thing, in another, and its feet under or over the ground. */
  hand: 0.02, animal: 0.04, other: 0.05, sunk: 0.07, over: 0.09,
  /** The lens cuts what is nearer than this, straight ahead (NIGHT_PRINT.near). */
  lens: 0.09, fov: 52, wide: 16 / 9,
} as const

/** One thing through another: `kind`, and what in what; for how many ticks, for how many of them he had it on the screen; how deep, metres, at the worst and in sum; and where the worst was. */
export interface Clip { readonly kind: string; readonly what: string; ticks: number; seen: number; worst: number; sum: number; at: string }
export type Clips = Map<string, Clip>

interface Near { readonly tri: number[]; readonly what: string[] }
type Box = { readonly min: { x: number; y: number; z: number }; readonly max: { x: number; y: number; z: number } }

/** The night's still triangles by squares of the ground, taken up as he comes to them. */
function stillsOf(act: BreachAct) {
  const { stills, scenery } = drawnStills(act), S = 6, squares = new Map<string, Near>(), patches = new Map<string, Soup>()
  const land = act.level.land === undefined ? null : createLand(act.level.land, scenery.wells)
  const takes = (s: Soup, x0: number, z0: number, into: Near): void => {
    if (s.box.max.x < x0 || s.box.min.x > x0 + S || s.box.max.z < z0 || s.box.min.z > z0 + S) return
    const t = s.at
    for (let i = 0; i < t.length; i += 9) {
      if (Math.max(t[i]!, t[i + 3]!, t[i + 6]!) < x0 || Math.min(t[i]!, t[i + 3]!, t[i + 6]!) > x0 + S || Math.max(t[i + 2]!, t[i + 5]!, t[i + 8]!) < z0 || Math.min(t[i + 2]!, t[i + 5]!, t[i + 8]!) > z0 + S) continue
      for (let k = 0; k < 9; k++) into.tri.push(t[i + k]!)
      into.what.push(s.what)
    }
  }
  const square = (i: number, j: number): Near => {
    const key = `${i},${j}`
    let n = squares.get(key)
    if (n === undefined) {
      squares.set(key, (n = { tri: [], what: [] }))
      for (const s of stills) takes(s, i * S, j * S, n)
      if (land !== null) {
        land.follow((i + 0.5) * S, (j + 0.5) * S, true, Infinity)
        for (const patch of land.group.children) { let s = patches.get(patch.name); if (s === undefined) patches.set(patch.name, (s = landSoup(patch))); takes(s, i * S, j * S, n) }
      }
    }
    return n
  }
  return {
    gather(b: Box, into: Near): void {
      for (let i = Math.floor(b.min.x / S); i <= Math.floor(b.max.x / S); i++) for (let j = Math.floor(b.min.z / S); j <= Math.floor(b.max.z / S); j++) pick(square(i, j), b, into)
    },
    dispose() { land?.dispose() },
  }
}
/** Of `from`, the triangles that come into a box. */
function pick(from: Near, b: Box, into: Near): void {
  const t = from.tri
  for (let i = 0, n = 0; i < t.length; i += 9, n++) {
    if (Math.max(t[i]!, t[i + 3]!, t[i + 6]!) < b.min.x || Math.min(t[i]!, t[i + 3]!, t[i + 6]!) > b.max.x || Math.max(t[i + 1]!, t[i + 4]!, t[i + 7]!) < b.min.y || Math.min(t[i + 1]!, t[i + 4]!, t[i + 7]!) > b.max.y || Math.max(t[i + 2]!, t[i + 5]!, t[i + 8]!) < b.min.z || Math.min(t[i + 2]!, t[i + 5]!, t[i + 8]!) > b.max.z) continue
    for (let k = 0; k < 9; k++) into.tri.push(t[i + k]!)
    into.what.push(from.what[n]!)
  }
}
const around = (x: number, y: number, z: number, r: number): Box => ({ min: { x: x - r, y: y - r, z: z - r }, max: { x: x + r, y: y + r, z: z + r } })

/** How far along from a to b (1: at b) the first of the triangles is met, and its number; null: none is. */
function meets(n: Near, a: readonly [number, number, number], b: readonly [number, number, number], from = 0, to = 1): { readonly t: number; readonly i: number } | null {
  const t = n.tri, [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  let best = to, hit = -1
  for (let i = 0, k = 0; i < t.length; i += 9, k++) {
    const [e1x, e1y, e1z] = [t[i + 3]! - t[i]!, t[i + 4]! - t[i + 1]!, t[i + 5]! - t[i + 2]!], [e2x, e2y, e2z] = [t[i + 6]! - t[i]!, t[i + 7]! - t[i + 1]!, t[i + 8]! - t[i + 2]!]
    const [px, py, pz] = [dy * e2z - dz * e2y, dz * e2x - dx * e2z, dx * e2y - dy * e2x], det = e1x * px + e1y * py + e1z * pz
    if (Math.abs(det) < 1e-12) continue
    const [sx, sy, sz] = [a[0] - t[i]!, a[1] - t[i + 1]!, a[2] - t[i + 2]!], u = (sx * px + sy * py + sz * pz) / det
    if (u < 0 || u > 1) continue
    const [qx, qy, qz] = [sy * e1z - sz * e1y, sz * e1x - sx * e1z, sx * e1y - sy * e1x], v = (dx * qx + dy * qy + dz * qz) / det
    if (v < 0 || u + v > 1) continue
    const at = (e2x * qx + e2y * qy + e2z * qz) / det
    if (at > from && at < best) { best = at; hit = k }
  }
  return hit < 0 ? null : { t: best, i: hit }
}

/** An animal of this frame: its skin, corner by corner, whether each three are of a leg, its box, its length and the way it looks. */
interface Animal { readonly key: string; readonly kind: string; readonly mode: string; readonly does: string; readonly at: { x: number; y: number; z: number }; readonly facing: number; readonly skin: Float64Array; readonly leg: Uint8Array; readonly box: Box; readonly long: number }
function animalOf(e: EntityView, mode: string, parts: readonly { readonly leg: boolean; readonly corners: Skin }[]): Animal | null {
  const n = parts.reduce((s, p) => s + p.corners.length, 0)
  if (n === 0) return null
  const skin = new Float64Array(n), leg = new Uint8Array(n / 9), min = { x: Infinity, y: Infinity, z: Infinity }, max = { x: -Infinity, y: -Infinity, z: -Infinity }
  let k = 0, [back, ahead] = [0, 0]
  // A hunter near him is drawn the way its body lies, which is not always the way it faces.
  const facing = e.lies ?? e.facing, [s, c] = [Math.sin(facing), Math.cos(facing)]
  for (const p of parts) {
    skin.set(p.corners, k)
    if (p.leg) leg.fill(1, k / 9, (k + p.corners.length) / 9)
    k += p.corners.length
  }
  for (let i = 0; i < n; i += 3) {
    const [x, y, z] = [skin[i]!, skin[i + 1]!, skin[i + 2]!], on = (x - e.at.x) * s + (z - e.at.z) * c
    min.x = Math.min(min.x, x); min.y = Math.min(min.y, y); min.z = Math.min(min.z, z); max.x = Math.max(max.x, x); max.y = Math.max(max.y, y); max.z = Math.max(max.z, z)
    back = Math.min(back, on); ahead = Math.max(ahead, on)
  }
  return { key: e.key, kind: e.asset.replace('animal.', ''), mode, does: e.clip ?? 'still', at: e.at, facing, skin, leg, box: { min, max }, long: ahead - back }
}
/** Which part of it a place of its skin is. */
function partOf(a: Animal, i: number): string {
  if (a.leg[Math.floor(i / 9)] === 1) return 'leg'
  const on = ((a.skin[i]! - a.at.x) * Math.sin(a.facing) + (a.skin[i + 2]! - a.at.z) * Math.cos(a.facing)) / a.long
  return on > 0.24 ? 'head and neck' : on < -0.2 ? 'tail' : 'body'
}

/** How deep an animal is through one drawn triangle: how far the lesser part of it that stands before that triangle is on its other side. */
function through(a: Animal, t: readonly number[], i: number): { readonly deep: number; readonly at: number } | null {
  const [ax, ay, az, bx, by, bz, cx, cy, cz] = [t[i]!, t[i + 1]!, t[i + 2]!, t[i + 3]!, t[i + 4]!, t[i + 5]!, t[i + 6]!, t[i + 7]!, t[i + 8]!]
  let [nx, ny, nz] = [(by - ay) * (cz - az) - (bz - az) * (cy - ay), (bz - az) * (cx - ax) - (bx - ax) * (cz - az), (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)]
  const l = Math.hypot(nx, ny, nz)
  if (l < 1e-9) return null
  nx /= l; ny /= l; nz /= l
  const inside = (x: number, y: number, z: number): boolean => {
    const side = (px: number, py: number, pz: number, qx: number, qy: number, qz: number): number => ((qy - py) * (z - pz) - (qz - pz) * (y - py)) * nx + ((qz - pz) * (x - px) - (qx - px) * (z - pz)) * ny + ((qx - px) * (y - py) - (qy - py) * (x - px)) * nz
    return side(ax, ay, az, bx, by, bz) >= 0 && side(bx, by, bz, cx, cy, cz) >= 0 && side(cx, cy, cz, ax, ay, az) >= 0
  }
  let [over, under, atOver, atUnder] = [0, 0, -1, -1]
  let crosses = false
  const s = a.skin
  for (let k = 0; k < s.length; k += 9) {
    const d = [0, 3, 6].map((o) => (s[k + o]! - ax) * nx + (s[k + o + 1]! - ay) * ny + (s[k + o + 2]! - az) * nz) as [number, number, number]
    if (!crosses && Math.min(...d) < 0 && Math.max(...d) > 0) {
      // Where its skin comes through the plane, and whether that is within the triangle.
      for (const [p, q] of [[0, 1], [1, 2], [2, 0]] as const) if (d[p] * d[q] < 0) { const u = d[p] / (d[p] - d[q]), [o, w] = [k + 3 * p, k + 3 * q]; if (inside(s[o]! + (s[w]! - s[o]!) * u, s[o + 1]! + (s[w + 1]! - s[o + 1]!) * u, s[o + 2]! + (s[w + 2]! - s[o + 2]!) * u)) { crosses = true; break } }
    }
    for (let q = 0; q < 3; q++) {
      if (Math.abs(d[q]!) < Math.min(over, under) || !inside(s[k + 3 * q]!, s[k + 3 * q + 1]!, s[k + 3 * q + 2]!)) continue
      if (d[q]! > over) { over = d[q]!; atOver = k + 3 * q } else if (-d[q]! > under) { under = -d[q]!; atUnder = k + 3 * q }
    }
  }
  if (!crosses) return null
  // What it stands on is a floor: a foot's breadth in that is asked of the ground below.
  if (Math.abs(ny) > 0.75 && Math.min(over, under) < 0.14) return null
  return over < under ? { deep: over, at: atOver } : { deep: under, at: atUnder }
}

/** How often a line straight up from a place goes out of a skin less than into it: not 0, it is inside (its parts are shut and may lie in one another). */
function insideSkin(s: Float64Array, x: number, y: number, z: number): boolean {
  let n = 0
  for (let k = 0; k < s.length; k += 9) {
    const [ax, az, bx, bz, cx, cz] = [s[k]! - x, s[k + 2]! - z, s[k + 3]! - x, s[k + 5]! - z, s[k + 6]! - x, s[k + 8]! - z]
    const [u, v, w] = [ax * bz - az * bx, bx * cz - bz * cx, cx * az - cz * ax]
    if (!((u > 0 && v > 0 && w > 0) || (u < 0 && v < 0 && w < 0))) continue
    const sum = u + v + w, h = (s[k + 1]! * v + s[k + 4]! * w + s[k + 7]! * u) / sum
    if (h > y) n += sum > 0 ? 1 : -1
  }
  return n !== 0
}

const HELD: Readonly<Record<string, string>> = { 'left hand': 'his left hand', 'right hand': 'his right hand', 'left sleeve': 'his left sleeve', 'right sleeve': 'his right sleeve', 'right forearm': 'his right arm', bottle: 'the bottle' }

const GUN = gunAt(0, 0)

/** What he has before him at a look, for whoever wants a picture of it (reaches.ts): the view, his eye, his hands as they are drawn, and the triangles of the world within a box. */
export interface Sight { readonly view: FirstPersonView; readonly camera: T.PerspectiveCamera; readonly hands: T.Object3D; readonly world: (box: Box) => Near }

/** Looks at the night it is given tick by tick. */
export function clipper(first: BreachAct, clips: Clips, see?: (s: Sight) => void) {
  const still = stillsOf(first), drawn = drawnNight(first), camera = new T.PerspectiveCamera(CLIPS.fov, CLIPS.wide, CLIPS.lens, 40), eyeGroup = new T.Group()
  camera.add(eyeGroup)
  const own = createOwnHandsLayer(eyeGroup, () => {}, () => {})
  let t = 0
  const half = Math.tan((CLIPS.fov / 2) * (Math.PI / 180)), p = new T.Vector3()
  return {
    looks(act: BreachAct, events: readonly GameEvent[], where: string): void {
      if (t++ % CLIPS.every !== 0) return
      const seconds = (t * 1) / TICK_HZ, b = act.breach, you = b.player.at
      const isNear = (e: EntityView): boolean => e.asset.startsWith('animal.') && Math.hypot(e.at.x - you.x, e.at.z - you.z) < CLIPS.near
      const view: FirstPersonView = drawn.frame(act, isNear, seconds, events), eye = view.camera.at
      camera.position.set(eye.x, eye.y, eye.z)
      camera.rotation.set(view.camera.pitch, view.camera.yaw, 0, 'YXZ')
      camera.updateMatrixWorld(true)
      // ---- what moves and is no animal, as it stands now
      const moving: Near = { tri: [], what: [] }
      for (const e of view.entities) if (standsDrawn(e) && !e.asset.startsWith('animal.') && Math.hypot(e.at.x - eye.x, e.at.z - eye.z) < CLIPS.near) { const s = placed(e); for (let i = 0; i < s.at.length; i++) moving.tri.push(s.at[i]!); for (let i = 0; i < s.at.length; i += 9) moving.what.push(e.asset) }
      const world = (box: Box): Near => { const n: Near = { tri: [], what: [] }; still.gather(box, n); pick(moving, box, n); return n }

      const onScreen = (x: number, y: number, z: number): boolean => {
        p.set(x, y, z).applyMatrix4(camera.matrixWorldInverse)
        const far = p.length()
        if (p.z > -CLIPS.lens || Math.abs(p.x) > -p.z * half * CLIPS.wide || Math.abs(p.y) > -p.z * half || far > CLIPS.seen) return false
        const to = [x, y, z] as const, n = world({ min: { x: Math.min(x, eye.x), y: Math.min(y, eye.y), z: Math.min(z, eye.z) }, max: { x: Math.max(x, eye.x), y: Math.max(y, eye.y), z: Math.max(z, eye.z) } })
        return meets(n, [eye.x, eye.y, eye.z], to, 0, Math.max(0, 1 - 0.3 / far)) === null
      }
      const count = (kind: string, what: string, deep: number, seen: boolean, at: { x: number; y: number; z: number }): void => {
        const key = `${kind}|${what}`
        let c = clips.get(key)
        if (c === undefined) clips.set(key, (c = { kind, what, ticks: 0, seen: 0, worst: 0, sum: 0, at: '' }))
        c.ticks += CLIPS.every
        c.sum += deep * CLIPS.every
        if (seen) c.seen += CLIPS.every
        // The worst he had before him, if he had any.
        if (deep > c.worst && (seen || c.seen === 0)) { c.worst = deep; c.at = `${where} ${seconds.toFixed(1)} s at ${at.x.toFixed(1)},${at.y.toFixed(1)},${at.z.toFixed(1)}, he at ${eye.x.toFixed(1)},${eye.z.toFixed(1)} ${((view.camera.yaw * 180) / Math.PI).toFixed(0)}` }
      }

      // ---- the animals
      const animals = drawn.bodies().flatMap(({ key, parts }) => {
        const e = view.entities.find((q) => q.key === key), id = Number(/^actor:(\d+)/.exec(key)?.[1] ?? -1), a = b.actors[id]
        const one = e === undefined ? null : animalOf(e, a === undefined ? 'still' : a.mode === 'dead' ? 'dead' : 'alive', parts)
        return one === null ? [] : [one]
      })
      for (const a of animals) {
        const n = world(a.box), worst = new Map<string, { deep: number; at: number }>()
        for (let i = 0, k = 0; i < n.tri.length; i += 9, k++) {
          const hit = through(a, n.tri, i)
          if (hit === null || hit.deep < CLIPS.animal) continue
          const what = `${a.mode === 'dead' ? 'dead ' : ''}${a.kind}: ${partOf(a, hit.at)} in ${n.what[k]!}`
          if (hit.deep > (worst.get(what)?.deep ?? 0)) worst.set(what, hit)
        }
        for (const [what, { deep, at }] of worst) { const q = { x: a.skin[at]!, y: a.skin[at + 1]!, z: a.skin[at + 2]! }; count('animal in a thing', what, deep, onScreen(q.x, q.y, q.z), q) }
        // Its feet, and whatever else of it, under the ground or over it.
        if (b.player.underground === null) {
          const w = worldOf(act.level)
          let [sunk, atSunk, lowest, atLow] = [0, 0, Infinity, 0]
          for (let i = 0; i < a.skin.length; i += 27) {
            const [x, y, z] = [a.skin[i]!, a.skin[i + 1]!, a.skin[i + 2]!], over = y - floorAt(w, { x, z }, a.at.y + 0.4)
            if (-over > sunk) { sunk = -over; atSunk = i }
            if (over < lowest) { lowest = over; atLow = i }
          }
          const name = `${a.mode === 'dead' ? 'dead ' : ''}${a.kind}`
          if (sunk > CLIPS.sunk) { const q = { x: a.skin[atSunk]!, y: a.skin[atSunk + 1]!, z: a.skin[atSunk + 2]! }; count('animal in the ground', `${name}: ${partOf(a, atSunk)}${a.mode === 'dead' ? '' : ` (${a.does})`}`, sunk, onScreen(q.x, q.y + sunk + 0.05, q.z), q) }
          if (lowest > CLIPS.over && Number.isFinite(lowest)) { const q = { x: a.skin[atLow]!, y: a.skin[atLow + 1]!, z: a.skin[atLow + 2]! }; count('animal over the ground', a.mode === 'dead' ? name : `${name} (${a.does})`, lowest, onScreen(q.x, q.y, q.z), q) }
        }
      }
      for (let i = 0; i < animals.length; i++) for (let j = 0; j < animals.length; j++) {
        const [a, o] = [animals[i]!, animals[j]!]
        if (i === j || a.box.max.x < o.box.min.x || a.box.min.x > o.box.max.x || a.box.max.y < o.box.min.y || a.box.min.y > o.box.max.y || a.box.max.z < o.box.min.z || a.box.min.z > o.box.max.z) continue
        let [deep, at] = [0, -1]
        for (let k = 0; k < a.skin.length; k += 9) {
          const [x, y, z] = [a.skin[k]!, a.skin[k + 1]!, a.skin[k + 2]!]
          if (x < o.box.min.x || x > o.box.max.x || y < o.box.min.y || y > o.box.max.y || z < o.box.min.z || z > o.box.max.z || !insideSkin(o.skin, x, y, z)) continue
          let d = Infinity
          for (let q = 0; q < o.skin.length; q += 3) d = Math.min(d, (o.skin[q]! - x) ** 2 + (o.skin[q + 1]! - y) ** 2 + (o.skin[q + 2]! - z) ** 2)
          if (Math.sqrt(d) > deep) [deep, at] = [Math.sqrt(d), k]
        }
        if (deep > CLIPS.other) { const q = { x: a.skin[at]!, y: a.skin[at + 1]!, z: a.skin[at + 2]! }; count('animal in another', `${a.mode === 'dead' ? 'dead ' : ''}${a.kind}: ${partOf(a, at)} in ${o.mode === 'dead' ? 'dead ' : ''}${o.kind}`, deep, onScreen(q.x, q.y, q.z), q) }
      }

      // ---- his eye: what the lens cuts
      const close = world(around(eye.x, eye.y, eye.z, 1.1))
      const cut = (tri: ArrayLike<number>, i: number): number => {
        // The nearest that a triangle comes before the lens within its sight.
        let least = Infinity
        const c = [0, 3, 6].map((o) => new T.Vector3(tri[i + o]!, tri[i + o + 1]!, tri[i + o + 2]!).applyMatrix4(camera.matrixWorldInverse)) as [T.Vector3, T.Vector3, T.Vector3]
        if (Math.min(-c[0].z, -c[1].z, -c[2].z) > CLIPS.lens || Math.max(-c[0].z, -c[1].z, -c[2].z) < 0) return Infinity
        for (let u = 0; u <= 24; u++) for (let v = 0; v <= 24 - u; v++) { p.set(0, 0, 0).addScaledVector(c[0], u / 24).addScaledVector(c[1], v / 24).addScaledVector(c[2], 1 - (u + v) / 24); const d = -p.z; if (d > 0.005 && d < CLIPS.lens && Math.abs(p.x) < d * half * CLIPS.wide && Math.abs(p.y) < d * half) least = Math.min(least, d) }
        return least
      }
      const cuts = new Map<string, number>()
      for (let i = 0, k = 0; i < close.tri.length; i += 9, k++) { const d = cut(close.tri, i); if (d < CLIPS.lens) cuts.set(close.what[k]!, Math.min(cuts.get(close.what[k]!) ?? 1, d)) }
      for (const [what, d] of cuts) count('his eye in a thing', what, CLIPS.lens - d, true, eye)
      for (const a of animals) {
        if (eye.x < a.box.min.x - 0.1 || eye.x > a.box.max.x + 0.1 || eye.y < a.box.min.y - 0.1 || eye.y > a.box.max.y + 0.1 || eye.z < a.box.min.z - 0.1 || eye.z > a.box.max.z + 0.1) continue
        let d = Infinity
        for (let i = 0; i < a.skin.length; i += 9) d = Math.min(d, cut(a.skin, i))
        if (d < CLIPS.lens || insideSkin(a.skin, eye.x, eye.y, eye.z)) count('his eye in an animal', `${a.mode === 'dead' ? 'dead ' : ''}${a.kind}`, CLIPS.lens - Math.min(d, CLIPS.lens), true, eye)
      }

      // ---- his hands and what is in them: they are drawn over the world, so whatever of them is behind something drawn is through it
      own.draw(view.hands === undefined || view.way?.scene != null ? null : view.hands, camera, CLIPS.every / TICK_HZ)
      see?.({ view, camera, hands: own.root, world })
      if (view.hands != null && close.tri.length > 0) {
        const worst = new Map<string, { deep: number; at: { x: number; y: number; z: number } }>(), touches = view.hands.reach?.at, mine: Near = { tri: [], what: [] }
        own.root.updateMatrixWorld(true)
        // His hands hide their own farther side: fingers round a rim are behind it, and behind his hand.
        own.root.traverseVisible((o) => { const mesh = o as T.Mesh; if (!mesh.isMesh || /flash|smoke|fallen/.test(mesh.name) || mesh.name === '') return; const at = mesh.geometry.getAttribute('position'); for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld); mine.tri.push(p.x, p.y, p.z); if (i % 3 === 0) mine.what.push('') } })
        own.root.traverseVisible((o) => {
          const mesh = o as T.Mesh
          // His arm in behind a terminal is drawn at the depth it is at (R447), and hidden as anything is.
          if (!mesh.isMesh || /flash|smoke|fallen/.test(mesh.name) || mesh.name === '' || (mesh.userData.unheld !== undefined && mesh.material === mesh.userData.unheld)) return
          const at = mesh.geometry.getAttribute('position')
          for (let i = 0; i < at.count; i += Math.max(1, Math.floor(at.count / 220))) {
            p.fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld)
            const q = { x: p.x, y: p.y, z: p.z }
            p.applyMatrix4(camera.matrixWorldInverse)
            if (p.z > -CLIPS.lens || Math.abs(p.x) > -p.z * half * CLIPS.wide || Math.abs(p.y) > -p.z * half || p.lengthSq() < 1e-4) continue
            const hit = meets(close, [eye.x, eye.y, eye.z], [q.x, q.y, q.z])
            if (hit === null) continue
            const deep = (1 - hit.t) * p.length()
            // On what he takes hold of, and on the wheel he drives by, a finger's breadth is a hold.
            if (deep < (close.what[hit.i] === 'jeep.wheel' || (touches !== undefined && Math.hypot(touches.x - q.x, touches.y - q.y, touches.z - q.z) < 0.3) ? 0.05 : CLIPS.hand)) continue
            if (meets(mine, [eye.x, eye.y, eye.z], [q.x, q.y, q.z], 0, 1 - 0.004 / Math.max(0.05, Math.hypot(q.x - eye.x, q.y - eye.y, q.z - eye.z))) !== null) continue
            const what = `${HELD[mesh.name] ?? (view.hands!.gun === 'rifle' ? 'the rifle' : 'the revolver')} behind ${close.what[hit.i]!}`
            if (deep > (worst.get(what)?.deep ?? 0)) worst.set(what, { deep, at: q })
          }
        })
        // His own arm in his own gun, shut and in his right hand.
        const gun = own.root.getObjectByName('revolver')
        if (gun?.visible === true && view.hands.open === 0) {
          const back = gun.matrixWorld.clone().invert(), parts = Object.entries(GUN).filter(([part]) => part !== 'his right hand' && part !== 'rod')
          for (const name of ['left hand', 'left sleeve']) {
            const mesh = own.root.getObjectByName(name) as T.Mesh | undefined
            if (mesh?.visible !== true || view.hands.raised > 0.05) continue
            const at = mesh.geometry.getAttribute('position')
            let [deep, by, spot] = [0, '', { x: 0, y: 0, z: 0 }]
            for (let i = 0; i < at.count; i += 2) { p.fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld); const q = { x: p.x, y: p.y, z: p.z }; p.applyMatrix4(back); for (const [part, solid] of parts) if (-solid(p) > deep) [deep, by, spot] = [-solid(p), part, q] }
            if (deep > 0.006) count('his arm in his gun', `${HELD[name]} in the revolver (${view.hands.reach?.grip ?? 'no reach'})`, deep, true, spot)
            void by
          }
        }
        for (const [what, { deep, at }] of worst) count(touches === undefined ? 'his hands through a thing' : 'his hands at what he works', what, deep, true, at)
      }
    },
    dispose() { still.dispose(); drawn.dispose(); own.dispose() },
  }
}
