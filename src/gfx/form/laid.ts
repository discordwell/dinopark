/**
 * A wide cut (the ways of a zone, the shadows of all that stands in it, an island's woods) laid by fields of the ground, so that of all its corners those are worked out whose field can be seen. The fields
 * follow one another along a curve that never leaves a neighbourhood before it is done with it (Hilbert's): what is in the picture is then a few unbroken stretches of one list, and as many calls,
 * however small the fields are.
 */
import { bodiesIn, weld } from './bodies.ts'
import { coarser, type Lists } from './coarser.ts'
import { facing, type Eye } from './facing.ts'

/** So many corners from this one on; and the box they lie in, metres of the cut: low x, y, z, high x, y, z. */
export interface Field { readonly from: number; readonly count: number; readonly box: readonly [number, number, number, number, number, number] }
export interface Laid { readonly lists: Lists; readonly fields: readonly Field[] }

/** How far along the curve a square lies, in a ground of 2^bits squares each way. */
export function along(x: number, y: number, bits: number): number {
  let d = 0
  for (let s = 1 << (bits - 1); s > 0; s >>= 1) {
    const rx = (x & s) > 0 ? 1 : 0, ry = (y & s) > 0 ? 1 : 0
    d += s * s * ((3 * rx) ^ ry)
    if (ry === 0) { if (rx === 1) { x = (1 << bits) - 1 - x; y = (1 << bits) - 1 - y } const t = x; x = y; y = t }
  }
  return d
}

const WIDE = { position: 3, normal: 3, paint: 4, uv: 2 } as const
const NAMES = Object.keys(WIDE) as (keyof typeof WIDE)[]
const boxOf = (p: Float32Array, from: number, count: number): Field['box'] => {
  const b: [number, number, number, number, number, number] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (let i = from; i < from + count; i++) for (let k = 0; k < 3; k++) { const v = p[3 * i + k]!; if (v < b[k]!) b[k] = v; if (v > b[k + 3]!) b[k + 3] = v }
  return b
}

/** The same cut, whole, without what has no surface, field after field. A body lies in one field, by its middle; within a field all keep their order, for of two faces in one plane the later one is seen. */
export function laid(lists: Lists, square: number): Laid {
  const p = lists.position, n = p.length / 9, { of, count } = bodiesIn(weld(p)), x = new Float64Array(count), z = new Float64Array(count), many = new Int32Array(count)
  let lowX = Infinity, lowZ = Infinity, highX = -Infinity, highZ = -Infinity
  for (let t = 0; t < n; t++) { const b = of[t]!; if (b < 0) continue; x[b]! += p[9 * t]! + p[9 * t + 3]! + p[9 * t + 6]!; z[b]! += p[9 * t + 2]! + p[9 * t + 5]! + p[9 * t + 8]!; many[b]!++ }
  for (let b = 0; b < count; b++) { x[b]! /= 3 * many[b]!; z[b]! /= 3 * many[b]!; lowX = Math.min(lowX, x[b]!); highX = Math.max(highX, x[b]!); lowZ = Math.min(lowZ, z[b]!); highZ = Math.max(highZ, z[b]!) }
  const bits = Math.max(1, Math.ceil(Math.log2(Math.max(highX - lowX, highZ - lowZ, square) / square + 1))), at = new Map<number, number>(), key = new Int32Array(count)
  for (let b = 0; b < count; b++) { const k = along(Math.floor((x[b]! - lowX) / square), Math.floor((z[b]! - lowZ) / square), bits); key[b] = k; at.set(k, (at.get(k) ?? 0) + many[b]!) }
  const order = [...at.keys()].sort((a, b) => a - b), next = new Map<number, number>(), fields: Field[] = []
  let from = 0
  for (const k of order) { next.set(k, from); from += at.get(k)! }
  const out = Object.fromEntries(NAMES.map((name) => [name, new Float32Array(from * 3 * WIDE[name])])) as unknown as Record<keyof Lists, Float32Array>
  for (let t = 0; t < n; t++) {
    const b = of[t]!
    if (b < 0) continue
    const to = next.get(key[b]!)!
    next.set(key[b]!, to + 1)
    for (const name of NAMES) { const w = 3 * WIDE[name]; out[name].set(lists[name].subarray(t * w, (t + 1) * w), to * w) }
  }
  from = 0
  for (const k of order) { const c = at.get(k)! * 3; fields.push({ from, count: c, box: boxOf(out.position, from, c) }); from += c }
  return { lists: out, fields }
}

/** What is laid so, in a simpler form (`dot` 0: as it is), and only what can be seen from `eye`, field for field. */
export function laidCoarser({ lists, fields }: Laid, dot: number, plain: (surface: number) => boolean, eye: Eye | null = null): Laid {
  const forms = fields.map(({ from, count }) => coarser(Object.fromEntries(NAMES.map((name) => [name, lists[name].subarray(from * WIDE[name], (from + count) * WIDE[name])])) as unknown as Lists, dot, plain)).map((c) => (eye ? facing(c, eye) : c))
  const all = Object.fromEntries(NAMES.map((name) => { const list = new Float32Array(forms.reduce((n, f) => n + f[name].length, 0)); let at = 0; for (const f of forms) { list.set(f[name], at); at += f[name].length } return [name, list] })) as unknown as Lists
  let from = 0
  // Culled by where the whole one lies.
  return { lists: all, fields: forms.map((f, i) => { const count = f.position.length / 3, is = { from, count, box: fields[i]!.box }; from += count; return is }) }
}

/** The stretches that draw all of these fields, no more than \`most\` of them: the shortest of what lies between is drawn as well. In the order they lie. */
export type Stretch = Pick<Field, 'from' | 'count'>
export function stretches(these: readonly Stretch[], most: number, least: number): readonly Stretch[] {
  const all: { from: number; to: number }[] = []
  for (const f of these) { const last = all.at(-1); if (last && f.from - last.to <= least) last.to = f.from + f.count; else if (f.count) all.push({ from: f.from, to: f.from + f.count }) }
  while (all.length > most) {
    let k = 1
    for (let i = 2; i < all.length; i++) if (all[i]!.from - all[i - 1]!.to < all[k]!.from - all[k - 1]!.to) k = i
    all[k - 1]!.to = all[k]!.to
    all.splice(k, 1)
  }
  return all.map(({ from, to }) => ({ from, count: to - from }))
}
