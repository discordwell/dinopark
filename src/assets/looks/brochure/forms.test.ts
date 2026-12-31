/** The simpler forms (src/gfx/form, R464) of what stands most often in a park: made from the cut that is there, and from as far off as they are drawn from to look at the same. */
import { InstancedMesh, Mesh, type BufferAttribute } from 'three'
import { describe, expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { STEPS, plainOf } from '../../../gfx/form/bySize.ts'
import { coarser, type Lists } from '../../../gfx/form/coarser.ts'
import { facing } from '../../../gfx/form/facing.ts'
import type { V } from '../../../gfx/form/fewer.ts'
import { PLAN_LOOK } from '../../../core/data/planLook.ts'
import { getAsset } from '../../registry.ts'
import { brochure, lookStock } from './index.ts'

const MANY: readonly AssetName[] = ['fence.wire', 'fence.heavy', 'prop.lamp', 'prop.bench', 'prop.flowerbed', 'plant.rosette', 'plant.meadow', 'plant.areca', 'plant.sea-almond', 'platform.viewing', 'ground.exhibit', 'person.guest', 'building.yard', 'building.lab', 'growth.clump']
const plain = plainOf(lookStock('builder').stock)!
const cutsOf = (name: AssetName): readonly Lists[] => {
  const out: Lists[] = []
  getAsset(name, assetSpec(name).size, 0, 'builder').root.traverseVisible((o) => {
    if (!(o instanceof Mesh) || o instanceof InstancedMesh) return
    const list = (k: string): Float32Array => (o.geometry.getAttribute(k) as BufferAttribute).array as Float32Array
    out.push({ position: list('position'), normal: list('normal'), paint: list('paint'), uv: list('uv') })
  })
  return out
}
const areaOf = (p: Float32Array, t: number): number => {
  const [ax, ay, az, bx, by, bz] = [0, 1, 2, 3, 4, 5].map((k) => p[9 * t + 3 + k]! - p[9 * t + (k % 3)]!) as [number, number, number, number, number, number]
  return Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) / 2
}
/** Surface by ink, m2. */
const inks = ({ position, paint }: Lists): ReadonlyMap<string, number> => {
  const by = new Map<string, number>()
  for (let t = 0; t < position.length / 9; t++) { const k = [0, 1, 2, 3].map((c) => Math.round(paint[12 * t + c]! * 255)).join(); by.set(k, (by.get(k) ?? 0) + areaOf(position, t)) }
  return by
}
const reach = (p: Float32Array): readonly number[] => [0, 1, 2].flatMap((c) => { let lo = Infinity, hi = -Infinity; for (let i = c; i < p.length; i += 3) { lo = Math.min(lo, p[i]!); hi = Math.max(hi, p[i]!) } return [lo, hi] })

/** How far off, along the way to the eye, the first thing is that each of these lines of sight meets; -Infinity where it meets none. */
function met(p: Float32Array, to: V, lines: number, box: readonly number[]): readonly number[] {
  const flat = Math.hypot(to[0], to[2]) || 1, right: V = [to[2] / flat, 0, -to[0] / flat], up: V = [to[1] * right[2] - to[2] * right[1], to[2] * right[0] - to[0] * right[2], to[0] * right[1] - to[1] * right[0]], out: number[] = [], mid = [0, 1, 2].map((c) => (box[2 * c]! + box[2 * c + 1]!) / 2), reach = Math.hypot(...[0, 1, 2].map((c) => (box[2 * c + 1]! - box[2 * c]!) / 2))
  const n = p.length / 9, q = new Float64Array(n * 9)
  for (let i = 0; i < n * 3; i++) { const v = [0, 1, 2].map((c) => p[3 * i + c]! - mid[c]!) as [number, number, number]; [right, up, to].forEach((w, k) => { q[3 * i + k] = v[0] * w[0] + v[1] * w[1] + v[2] * w[2] }) }
  let r = 5
  const next = (): number => (r = (Math.imul(1664525, r) + 1013904223) >>> 0) / 4294967296
  for (let k = 0; k < lines; k++) {
    const x = (next() - 0.5) * 2 * reach, y = (next() - 0.5) * 2 * reach
    let best = -Infinity
    for (let t = 0; t < n; t++) {
      const ax = q[9 * t]!, ay = q[9 * t + 1]!, bx = q[9 * t + 3]!, by = q[9 * t + 4]!, cx = q[9 * t + 6]!, cy = q[9 * t + 7]!, d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
      if (Math.abs(d) < 1e-9) continue
      const u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / d, v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / d
      if (u < 0 || v < 0 || u + v > 1) continue
      best = Math.max(best, q[9 * t + 2]! + u * (q[9 * t + 5]! - q[9 * t + 2]!) + v * (q[9 * t + 8]! - q[9 * t + 2]!))
    }
    out.push(best)
  }
  return out
}
/** How high the topmost thing is over each of these places, x and z by turns; -Infinity over nothing. */
function tops(p: Float32Array, places: readonly number[]): readonly number[] {
  const out = Array.from({ length: places.length / 2 }, () => -Infinity)
  for (let t = 0; t < p.length; t += 9) {
    const ax = p[t]!, az = p[t + 2]!, bx = p[t + 3]!, bz = p[t + 5]!, cx = p[t + 6]!, cz = p[t + 8]!, d = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
    if (Math.abs(d) < 1e-9) continue
    const x0 = Math.min(ax, bx, cx), x1 = Math.max(ax, bx, cx), z0 = Math.min(az, bz, cz), z1 = Math.max(az, bz, cz)
    for (let k = 0; k < out.length; k++) {
      const x = places[2 * k]!, z = places[2 * k + 1]!
      if (x < x0 || x > x1 || z < z0 || z > z1) continue
      const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / d, v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / d
      if (u >= 0 && v >= 0 && u + v <= 1) out[k] = Math.max(out[k]!, p[t + 1]! + u * (p[t + 4]! - p[t + 1]!) + v * (p[t + 7]! - p[t + 1]!))
    }
  }
  return out
}
const YAW = (PLAN_LOOK.iso.yawDegrees * Math.PI) / 180, PITCH = (PLAN_LOOK.iso.pitchDegrees * Math.PI) / 180

describe('only what faces the builder', () => {
  // What is held before one's own eyes is never seen from there.
  const all = brochure.map((d) => d.name).filter((n) => !n.startsWith('fp.'))
  it.each(all)('%s: every line of sight meets the same thing first, however it stands', (name) => {
    const other: string[] = []
    let hits = 0, cuts = 0
    for (const cut of cutsOf(name)) {
      const whole = coarser(cut, 0, (s) => plain.has(Math.round(s))), box = reach(cut.position)
      if (whole.position.length < 9) continue
      cuts++
      for (const turn of [0, 1, 2, 3.4]) {
        const a = YAW + (turn * Math.PI) / 2, to: V = [Math.sin(a) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(a) * Math.cos(PITCH)], lines = 60, first = met(cut.position, to, lines, box)
        for (const eye of [{ to, turns: false }, { to, turns: true }]) {
          const now = met(facing(whole, eye).position, to, lines, box)
          first.forEach((v, i) => { if (v > -Infinity) hits++; if (v !== now[i] && !(Math.abs(v - now[i]!) < 0.02)) other.push(`turned ${turn}, line ${i}: ${v} and now ${now[i]}`) })
        }
      }
    }
    expect(other).toEqual([])
    if (cuts) expect(hits).toBeGreaterThan(0)
  })
  it('leaves out some two fifths of what is closed', () => {
    const c = coarser(cutsOf('building.yard')[0]!, 0, (s) => plain.has(Math.round(s))), to: V = [Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH)]
    expect(facing(c, { to, turns: false }).position.length / c.position.length).toBeLessThan(0.7)
    expect(facing(c, { to, turns: true }).position.length / c.position.length).toBeLessThan(0.95)
  })
})

describe.each(MANY)('%s from ever farther off', (name) => {
  const cuts = cutsOf(name), forms = STEPS.map((dot) => cuts.map((c) => coarser(c, dot, (s) => plain.has(Math.round(s)))))
  it('has fewer triangles at each step, or as many', () => {
    const counts = [cuts, ...forms].map((all) => all.reduce((n, c) => n + c.position.length / 9, 0))
    counts.slice(1).forEach((n, i) => expect(n, counts.join(' ')).toBeLessThanOrEqual(counts[i]! * 1.05))
  })
  it('keeps the surface of each of its inks', () => {
    forms.forEach((all, i) => {
      const dot = STEPS[i]!, was = new Map<string, number>(), is = new Map<string, number>()
      for (const c of cuts) for (const [k, v] of inks(c)) was.set(k, (was.get(k) ?? 0) + v)
      for (const c of all) for (const [k, v] of inks(c)) is.set(k, (is.get(k) ?? 0) + v)
      // Of an ink that is a few dots in all there is nothing to be held to.
      for (const [k, v] of was) if (v > 12 * dot * dot) { expect((is.get(k) ?? 0) / v, `${k} at ${dot} m a dot`).toBeGreaterThan(0.75); expect((is.get(k) ?? 0) / v, `${k} at ${dot} m a dot`).toBeLessThan(1.25) }
    })
  })
  it('reaches no farther than it did by more than a dot', () => {
    forms.forEach((all, i) => all.forEach((c, k) => { if (!c.position.length) return; const was = reach(cuts[k]!.position), is = reach(c.position); was.forEach((v, j) => expect((j % 2 ? 1 : -1) * (is[j]! - v), `${name} at ${STEPS[i]} m a dot`).toBeLessThan(STEPS[i]!)) }))
  })
  // A shadow came up through a yard's paving that lay some millimetres above it, and a gold drum through its black lid, as both sank to their own undersides (2026-12-30).
  it('lets nothing sink that is level', () => {
    const SIDE = 24, sunk: string[] = []
    let held = 0
    for (const [k, { position: p }] of cuts.entries()) {
      const [x0, x1, , , z0, z1] = reach(p) as [number, number, number, number, number, number]
      forms.forEach((all, i) => {
        // Places with the same height half a dot round them: an edge may move, sideways.
        const off = STEPS[i]! / 2, places = Array.from({ length: SIDE * SIDE }, (_, j) => [x0 + ((j % SIDE) + 0.5) * ((x1 - x0) / SIDE), z0 + (Math.floor(j / SIDE) + 0.5) * ((z1 - z0) / SIDE)] as const)
        const round = tops(p, places.flatMap(([x, z]) => [x, z, x - off, z, x + off, z, x, z - off, x, z + off])), on = places.flatMap((at, j) => { const y = round.slice(5 * j, 5 * j + 5); return y[0]! > -Infinity && Math.max(...y) - Math.min(...y) < 1e-3 ? [{ at, y: y[0]! }] : [] })
        // A few such places are a leaf or two that happen to lie level.
        if (on.length < 30) return
        const is = tops(all[k]!.position, on.flatMap(({ at }) => at)), lower = on.map(({ y }, j) => y - is[j]!).filter((by) => by > 0.003)
        held += on.length
        if (lower.length) sunk.push(`cut ${k} at ${STEPS[i]} m a dot: ${lower.length} of ${on.length}, by up to ${Math.max(...lower).toFixed(3)} m`)
      })
    }
    expect(sunk).toEqual([])
    if (name === 'building.yard' || name === 'building.lab') expect(held).toBeGreaterThan(300)
  })
  it('leaves what is printed or shines as it was', () => {
    const printed = ({ position, paint, uv }: Lists): string[] => Array.from({ length: position.length / 9 }, (_, t) => t).filter((t) => !plain.has(Math.round(paint[12 * t + 3]!))).map((t) => [...position.subarray(9 * t, 9 * t + 9), ...uv.subarray(6 * t, 6 * t + 6)].map((v) => v.toFixed(4)).join()).sort()
    const dead = (l: Lists): string[] => printed(l).filter((s) => { const p = s.split(',').slice(0, 9); return p.slice(0, 3).join() !== p.slice(3, 6).join() && p.slice(3, 6).join() !== p.slice(6, 9).join() && p.slice(0, 3).join() !== p.slice(6, 9).join() })
    forms.forEach((all) => all.forEach((c, k) => expect(printed(c)).toEqual(dead(cuts[k]!))))
  })
})
