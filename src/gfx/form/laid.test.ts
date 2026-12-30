/** Wide cuts laid by fields (R464): the same triangles, none lost and none cut apart, and a few stretches draw whatever is in the picture. */
import { describe, expect, it } from 'vitest'
import { along, laid, laidCoarser, stretches } from './laid.ts'
import { coarser, type Lists } from './coarser.ts'

/** Boxes of twelve triangles strewn over a ground so many metres wide; each its own ink. */
function strewn(n: number, wide: number): Lists {
  const position: number[] = [], paint: number[] = []
  let r = 7
  const next = (): number => (r = (Math.imul(1664525, r) + 1013904223) >>> 0) / 4294967296
  for (let b = 0; b < n; b++) {
    const x = next() * wide, z = next() * wide, w = 0.5 + next() * 2, h = 0.5 + next() * 3, at = (i: number): [number, number, number] => [x + (i & 1 ? w : 0), i & 2 ? h : 0, z + (i & 4 ? w : 0)]
    for (const f of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) for (const k of [0, 1, 2, 0, 2, 3]) { position.push(...at(f[k]!)); paint.push(b / n, 0, 0, 0) }
  }
  const p = new Float32Array(position)
  return { position: p, normal: new Float32Array(p.length), paint: new Float32Array(paint), uv: new Float32Array((p.length / 3) * 2) }
}
const triangles = (l: Lists): string[] => Array.from({ length: l.position.length / 9 }, (_, t) => `${l.position.subarray(9 * t, 9 * t + 9).join()} ${l.paint[12 * t]}`)

describe('of two in one plane the later is seen', () => {
  // A verge cut in two pieces that touch at a corner, and between them, in the order they were cut, the road over the first of them and under the second.
  const position: number[] = [], paint: number[] = [], strip = (ink: number, x0: number, z0: number, x1: number, z1: number): void => {
    for (const [x, z] of [[x0, z1], [x1, z1], [x1, z0], [x0, z1], [x1, z0], [x0, z0]] as const) { position.push(x, 0, z); paint.push(ink, 0, 0, 0) }
  }
  strip(0.2, 0, 0, 10, 4); strip(0.6, 0, 1, 20, 7); strip(0.2, 10, 4, 20, 8)
  const p = new Float32Array(position), n = p.length / 3, cut: Lists = { position: p, normal: new Float32Array(p.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), paint: new Float32Array(paint), uv: new Float32Array(n * 2) }
  /** The ink on top there: that of the last triangle over it. */
  const top = ({ position: q, paint: inks }: Lists, x: number, z: number): number => {
    let ink = -1
    for (let t = 0; t < q.length / 9; t++) {
      const side = (a: number, b: number): number => (q[9 * t + 3 * b]! - q[9 * t + 3 * a]!) * (z - q[9 * t + 3 * a + 2]!) - (q[9 * t + 3 * b + 2]! - q[9 * t + 3 * a + 2]!) * (x - q[9 * t + 3 * a]!), s = [side(0, 1), side(1, 2), side(2, 0)]
      if (s.every((v) => v >= 0) || s.every((v) => v <= 0)) ink = inks[12 * t]!
    }
    return Math.round(ink * 10)
  }
  it.each([0, 0.1, 0.4])('and still is where a dot is %f m', (dot) => {
    const form = coarser(cut, dot, () => true)
    for (const [x, z, ink] of [[5, 0.5, 2], [5, 2.5, 6], [5, 6, 6], [15, 2.5, 6], [15, 5.5, 2], [15, 7.5, 2]] as const) { expect(top(cut, x, z)).toBe(ink); expect(top(form, x, z), `${x},${z}`).toBe(ink) }
  })
})

describe('a wide cut, by fields', () => {
  const cut = strewn(900, 400), by = laid(cut, 40)
  it('has every triangle it had, each once', () => { expect(triangles(by.lists).sort()).toEqual(triangles(cut).sort()) })
  it('leaves each body whole, in the field of its middle, and says how far that field reaches', () => {
    const field = new Map<number, number>()
    by.fields.forEach((f, k) => {
      expect(f.count % 36).toBe(0)
      for (let i = f.from; i < f.from + f.count; i++) {
        const body = by.lists.paint[4 * i]!
        expect(field.get(body) ?? k).toBe(k)
        field.set(body, k)
        for (let c = 0; c < 3; c++) { expect(by.lists.position[3 * i + c]!).toBeGreaterThanOrEqual(f.box[c]!); expect(by.lists.position[3 * i + c]!).toBeLessThanOrEqual(f.box[c + 3]!) }
      }
      expect(f.box[3] - f.box[0]).toBeLessThan(44)
    })
    expect(field.size).toBe(900)
  })
  it('leaves out what has no surface', () => {
    const p = new Float32Array([...cut.position.subarray(0, 36 * 3), 0, 0, 0, 0, 0, 0, 5, 5, 5]), n = p.length / 3
    expect(laid({ position: p, normal: new Float32Array(p.length), paint: new Float32Array(n * 4), uv: new Float32Array(n * 2) }, 40).lists.position.length).toBe(36 * 3)
  })
  it('draws any window of the ground in a few stretches, and not much besides', () => {
    let all = 0, wanted = 0
    for (let k = 0; k < 60; k++) {
      const x = (k * 37) % 280, z = (k * 71) % 280, there = by.fields.filter((f) => f.box[3] > x && f.box[0] < x + 120 && f.box[5] > z && f.box[2] < z + 120), drawn = stretches(there, 3, 100)
      expect(drawn.length).toBeLessThanOrEqual(3)
      for (const f of there) expect(drawn.some((d) => d.from <= f.from && d.from + d.count >= f.from + f.count)).toBe(true)
      drawn.slice(1).forEach((d, i) => expect(d.from).toBeGreaterThanOrEqual(drawn[i]!.from + drawn[i]!.count))
      all += drawn.reduce((n, d) => n + d.count, 0); wanted += there.reduce((n, f) => n + f.count, 0)
    }
    expect(all / wanted).toBeLessThan(1.7)
  })
  it('has as many fields in its simpler form, in the same order, each where it was', () => {
    const far = laidCoarser(by, 3, () => true)
    expect(far.fields.map((f) => f.box)).toEqual(by.fields.map((f) => f.box))
    expect(far.lists.position.length).toBeLessThan(by.lists.position.length / 2)
    expect(far.fields.reduce((n, f) => n + f.count, 0)).toBe(far.lists.position.length / 3)
  })
  it('goes from neighbour to neighbour along its curve', () => {
    const at = new Map<number, readonly [number, number]>()
    for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) at.set(along(x, y, 4), [x, y])
    expect(at.size).toBe(256)
    for (let d = 1; d < 256; d++) { const [a, b] = [at.get(d - 1)!, at.get(d)!]; expect(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])).toBe(1) }
  })
  it('draws nothing where nothing is seen', () => { expect(stretches([], 3, 100)).toEqual([]); expect(stretches([{ from: 0, count: 0 }], 3, 100)).toEqual([]) })
})
