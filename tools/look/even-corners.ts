/** What the triangles of one picture are spent on, by kind of thing: how many, how many of them are smaller than a dot, and how high such a thing stands there (tools/look/even.ts --do=corners). */
import type { Page } from 'playwright'
import { tile } from '../../src/assets/looks/brochure/ink.ts'

export interface Kind {
  readonly name: string
  readonly calls: number
  readonly copies: number
  readonly triangles: number
  /** Of those: beyond the picture's edges; and of the ones in it, those under half a dot, one, two and eight dots large. */
  readonly out: number
  readonly under: readonly [number, number, number, number]
  /** How high a copy stands, dots: the middle one, and the tenth and ninetieth of a hundred. For what is laid together in one cut that is the whole cut. */
  readonly high: readonly [number, number, number]
  /** Metres to the middle triangle. */
  readonly away: number
  /** By what its surfaces are of: triangles in the picture, and those under a dot. */
  readonly of: readonly (readonly [string, number, number])[]
}

/** Dots a triangle covers, under which it is told apart. */
export const UNDER = [0.5, 1, 2, 8] as const

export const corners = (page: Page): Promise<Kind[]> => page.evaluate(({ tiles, UNDER }) => {
  interface List { readonly count: number; readonly itemSize: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number; getW(i: number): number }
  interface Matrix { readonly elements: ArrayLike<number> }
  interface Cut { readonly index: List | null; readonly attributes: Record<string, List | undefined>; readonly drawRange: { readonly start: number; readonly count: number } }
  interface Thing { readonly name: string; readonly type: string; readonly parent: Thing | null; readonly matrixWorld: Matrix; readonly count?: number; readonly instanceMatrix?: { readonly array: ArrayLike<number> } }
  interface Ink { readonly defines?: Record<string, unknown>; readonly uniforms?: Record<string, { readonly value: unknown }>; readonly stencilWrite: boolean; readonly transparent: boolean }
  interface Eye { readonly projectionMatrix: Matrix; readonly matrixWorldInverse: Matrix }
  interface Row { calls: number; copies: number; triangles: number; out: number; under: number[]; high: number[]; away: number[]; of: Map<number, [number, number]> }
  const w = window as unknown as { __three: { renderer: unknown }; __hand(dt: number): void; __step(dt: number): void }
  const r = w.__three.renderer as { renderBufferDirect(...a: unknown[]): void; getContext(): WebGL2RenderingContext }, was = r.renderBufferDirect, rows = new Map<string, Row>(), gl = r.getContext()
  const times = (a: ArrayLike<number>, b: ArrayLike<number>, at = 0): Float64Array => { const o = new Float64Array(16); for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) o[c * 4 + k] = a[k]! * b[at + c * 4]! + a[4 + k]! * b[at + c * 4 + 1]! + a[8 + k]! * b[at + c * 4 + 2]! + a[12 + k]! * b[at + c * 4 + 3]!; return o }
  const count = (eye: Eye, cut: Cut, ink: Ink, o: Thing, group: { readonly start: number; readonly count: number } | null): void => {
    const pos = cut.attributes.position
    if (!pos || pos.itemSize !== 3) return
    const names: string[] = [], W = gl.drawingBufferWidth, H = gl.drawingBufferHeight
    for (let p: Thing | null = o; p && names.length < 2; p = p.parent) if (p.name) names.unshift(p.name.replace(/@.*/, '').replace(/patch:.*/, 'patch'))
    const name = `${ink.stencilWrite && ink.transparent ? 'shadow of ' : ''}${names.join(' > ') || o.type}`
    let row = rows.get(name)
    if (!row) rows.set(name, (row = { calls: 0, copies: 0, triangles: 0, out: 0, under: UNDER.map(() => 0), high: [], away: [], of: new Map() }))
    row.calls++
    const places = ink.defines?.MOVES ? (ink.uniforms!.places!.value as { image: { data: Float32Array } }).image.data : null, of = places ? cut.attributes.of! : null, paint = cut.attributes.paint
    const seen = times(eye.projectionMatrix.elements, eye.matrixWorldInverse.elements), stands = times(seen, o.matrixWorld.elements), n = pos.count
    const from = Math.max(cut.drawRange.start, group?.start ?? 0), all = cut.index?.count ?? n, to = Math.min(all, cut.drawRange.start + cut.drawRange.count, group ? group.start + group.count : Infinity)
    const x = new Float32Array(n), y = new Float32Array(n), d = new Float32Array(n), mats = new Map<number, Float64Array>()
    for (let j = 0; j < (o.instanceMatrix ? o.count! : 1); j++) {
      const m = o.instanceMatrix ? times(stands, o.instanceMatrix.array, j * 16) : stands
      let low = Infinity, top = -Infinity
      for (let i = 0; i < n; i++) {
        let t = m
        if (of) { const k = of.getX(i); t = mats.get(k)!; if (!t) mats.set(k, (t = times(m, places!, k * 16))) }
        const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i), far = t[3]! * px + t[7]! * py + t[11]! * pz + t[15]!
        d[i] = far
        x[i] = ((t[0]! * px + t[4]! * py + t[8]! * pz + t[12]!) / far) * W * 0.5
        y[i] = ((t[1]! * px + t[5]! * py + t[9]! * pz + t[13]!) / far) * H * 0.5
        if (far > 0) { low = Math.min(low, y[i]!); top = Math.max(top, y[i]!) }
      }
      const nowhere = !of && m[0] === 0 && m[1] === 0 && m[4] === 0 && m[5] === 0 && m[8] === 0
      row.copies++
      if (!nowhere && top > low) row.high.push(top - low)
      for (let i = from; i + 2 < to; i += 3) {
        const a = cut.index ? cut.index.getX(i) : i, b = cut.index ? cut.index.getX(i + 1) : i + 1, c = cut.index ? cut.index.getX(i + 2) : i + 2
        row.triangles++
        const front = d[a]! > 0 && d[b]! > 0 && d[c]! > 0, X = W / 2, Y = H / 2
        if ((d[a]! <= 0 && d[b]! <= 0 && d[c]! <= 0) || (front && ((x[a]! > X && x[b]! > X && x[c]! > X) || (x[a]! < -X && x[b]! < -X && x[c]! < -X) || (y[a]! > Y && y[b]! > Y && y[c]! > Y) || (y[a]! < -Y && y[b]! < -Y && y[c]! < -Y)))) { row.out++; continue }
        const area = front ? Math.abs((x[b]! - x[a]!) * (y[c]! - y[a]!) - (x[c]! - x[a]!) * (y[b]! - y[a]!)) / 2 : Infinity
        UNDER.forEach((u, k) => { if (area < u) row.under[k]!++ })
        if (row.triangles % 16 === 0) row.away.push(d[a]!)
        if (paint) { const kind = Math.round(paint.getW(a)), had = row.of.get(kind) ?? [0, 0]; had[0]++; if (area < 1) had[1]++; row.of.set(kind, had) }
      }
    }
  }
  r.renderBufferDirect = (...a) => { count(a[0] as Eye, a[2] as Cut, a[3] as Ink, a[4] as Thing, a[5] as { start: number; count: number } | null); was.apply(r, a) }
  w.__hand(1 / 60); w.__step(1 / 60)
  r.renderBufferDirect = was
  const at = (all: number[], q: number): number => { const s = all.sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))]! : 0 }
  return [...rows].map(([name, k]) => ({
    name, calls: k.calls, copies: k.copies, triangles: k.triangles, out: k.out, under: k.under as [number, number, number, number], high: [at(k.high, 0.5), at(k.high, 0.1), at(k.high, 0.9)] as const, away: at(k.away, 0.5),
    of: [...k.of].sort((a, b) => b[1][0] - a[1][0]).slice(0, 6).map(([kind, [n, small]]) => [tiles[kind] ?? String(kind), n, small] as const),
  })).sort((a, b) => b.under[1] - a.under[1])
}, { tiles: Object.fromEntries(Object.entries(tile).map(([k, v]) => [v, k])), UNDER })
