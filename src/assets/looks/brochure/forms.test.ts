/** The simpler forms (src/gfx/form, R464) of what stands most often in a park: made from the cut that is there, and from as far off as they are drawn from to look at the same. */
import { InstancedMesh, Mesh, type BufferAttribute } from 'three'
import { describe, expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { STEPS } from '../../../gfx/form/bySize.ts'
import { coarser, type Lists } from '../../../gfx/form/coarser.ts'
import { getAsset } from '../../registry.ts'
import { lookStock } from './index.ts'

const MANY: readonly AssetName[] = ['fence.wire', 'fence.heavy', 'prop.lamp', 'prop.bench', 'prop.flowerbed', 'plant.rosette', 'plant.meadow', 'plant.areca', 'plant.sea-almond', 'platform.viewing', 'ground.exhibit', 'person.guest', 'building.yard', 'growth.clump']
const plain = lookStock('builder').stock.userData.plain as ReadonlySet<number>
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

describe.each(MANY)('%s from ever farther off', (name) => {
  const cuts = cutsOf(name), forms = STEPS.map((dot) => cuts.map((c) => coarser(c, dot, (s) => plain.has(Math.round(s)))))
  it('has fewer triangles at each step, or as many', () => {
    const counts = [cuts, ...forms].map((all) => all.reduce((n, c) => n + c.position.length / 9, 0))
    counts.slice(1).forEach((n, i) => expect(n, counts.join(' ')).toBeLessThanOrEqual(counts[i]! * 1.02))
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
  it('leaves what is printed or shines as it was', () => {
    const printed = ({ position, paint, uv }: Lists): string[] => Array.from({ length: position.length / 9 }, (_, t) => t).filter((t) => !plain.has(Math.round(paint[12 * t + 3]!))).map((t) => [...position.subarray(9 * t, 9 * t + 9), ...uv.subarray(6 * t, 6 * t + 6)].map((v) => v.toFixed(4)).join()).sort()
    const dead = (l: Lists): string[] => printed(l).filter((s) => { const p = s.split(',').slice(0, 9); return p.slice(0, 3).join() !== p.slice(3, 6).join() && p.slice(3, 6).join() !== p.slice(6, 9).join() && p.slice(0, 3).join() !== p.slice(6, 9).join() })
    forms.forEach((all) => all.forEach((c, k) => expect(printed(c)).toEqual(dead(cuts[k]!))))
  })
})
