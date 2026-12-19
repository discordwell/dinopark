/**
 * R150, round twenty: an exhibit animal's painted coat, drawn on the animal in its pen. A stand-in until art gives
 * the animals a coat of their own (asks/art.md, 2026-12-19): the animal's hide is recoloured in place, its pattern
 * kept as light and dark of the new colour, and a coat being painted sweeps on from head to tail.
 */
import { Mesh, type BufferAttribute, type Object3D } from 'three'
import { tile } from '../../assets/looks/brochure/ink.ts'
import { FB_VIEW } from '../../core/data/fbLook.ts'

/** A coat on screen: its colour, the one it is painted over (null: as the animal came), and how far the brush has gone, 0 to 1. */
export interface CoatShown {
  readonly colour: string
  readonly over: string | null
  readonly done: number
}

/** The hide as it came, per paint attribute, and what was last laid on it. */
const kept = new WeakMap<BufferAttribute, { readonly base: Float32Array; readonly mean: number; shown: string }>()
const luma = (r: number, g: number, b: number): number => 0.3 * r + 0.59 * g + 0.11 * b
/** A hex colour as the paint attribute holds it: the bytes over 255, as the look's Cut writes them (ink.ts). */
const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]

/** Lays `coat` on the animal at `root` (null: back to how it came). Cheap when nothing changed since the last call. */
export function paintCoat(root: Object3D, coat: CoatShown | null): void {
  const key = coat ? `${coat.colour}:${coat.over}:${coat.done.toFixed(2)}` : ''
  root.traverse((part) => {
    if (!(part instanceof Mesh)) return
    const paint = part.geometry.getAttribute('paint') as BufferAttribute | undefined
    if (!paint) return
    let k = kept.get(paint)
    if (!k) {
      if (!coat) return
      const base = Float32Array.from(paint.array as ArrayLike<number>)
      let sum = 0, n = 0
      for (let i = 0; i < paint.count; i++) if (base[i * 4 + 3] === tile.hide && base[i * 4]! >= 0) { sum += luma(base[i * 4]!, base[i * 4 + 1]!, base[i * 4 + 2]!); n++ }
      k = { base, mean: n ? sum / n : 1, shown: '' }
      kept.set(paint, k)
    }
    if (k.shown === key) return
    k.shown = key
    const pos = part.geometry.getAttribute('position')
    let lo = Infinity, hi = -Infinity
    for (let i = 0; i < pos.count; i++) { lo = Math.min(lo, pos.getZ(i)); hi = Math.max(hi, pos.getZ(i)) }
    const span = Math.max(1e-6, hi - lo)
    const into = coat ? rgb(coat.colour) : [0, 0, 0], from = coat?.over ? rgb(coat.over) : null
    const arr = paint.array as Float32Array
    for (let i = 0; i < paint.count; i++) {
      const o = i * 4
      const r = k.base[o]!, g = k.base[o + 1]!, b = k.base[o + 2]!
      if (!coat || k.base[o + 3] !== tile.hide || r < 0) { arr[o] = r; arr[o + 1] = g; arr[o + 2] = b; continue }
      // The pattern stays as light and dark of the coat: each vertex keeps its lightness against the hide's mean.
      const shade = Math.min(FB_VIEW.coatShade[1], Math.max(FB_VIEW.coatShade[0], luma(r, g, b) / k.mean))
      // The brush goes from the head (+Z, the asset's front) to the tail.
      const along = (hi - pos.getZ(i)) / span
      const wet = Math.min(1, Math.max(0, (coat.done * (1 + FB_VIEW.coatBrush) - along) / FB_VIEW.coatBrush))
      const under = from ? [from[0] * shade, from[1] * shade, from[2] * shade] : [r, g, b]
      arr[o] = under[0]! + (into[0]! * shade - under[0]!) * wet
      arr[o + 1] = under[1]! + (into[1]! * shade - under[1]!) * wet
      arr[o + 2] = under[2]! + (into[2]! * shade - under[2]!) * wet
    }
    paint.needsUpdate = true
  })
}
