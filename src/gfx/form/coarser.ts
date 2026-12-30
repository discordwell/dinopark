/**
 * A cut as one sees it from so far off that a dot of the screen is `dot` metres of it (R464). A cut is a heap of bodies, boxes and turned posts and leaves, each of flat faces; most of the faces are
 * smaller than a dot from where one mostly looks, and the card works out every corner of them. Body by body:
 *   thinner than a dot (a rail, a wire, a stem): a stick of three sides with as much surface, so that it covers as much of a dot as before;
 *   smaller than a dot each way (a bolt, a hand): those that lie together in one ink are one speck with the surface of all;
 *   a board thinner than a quarter of a dot: without its edges (of a strap let into a bale one sees nothing but them, so not sooner);
 *   leaves and blades that are each less than a dot: of those that lie together in one ink some, each made as much larger that together they cover what all did (Cook and others, "Stochastic Simplification of Aggregate Detail", 2007);
 *   any other: as many corners as its shape needs (fewer.ts).
 * What is printed or shines is left as it is. Triangles without any surface (a leaf's end is a square drawn to a point) go first, and for everybody: nothing of them is ever to be seen.
 */
import { bodiesIn, weld } from './bodies.ts'
import { add, cross, dot3, fewer, unit, type Face, type V } from './fewer.ts'

/** What a corner is told by, each list so many numbers a corner; three corners are a triangle and share none. `position` and `normal` have three, `paint` four: an ink, and what surface it is. */
export interface Lists { readonly position: Float32Array; readonly normal: Float32Array; readonly paint: Float32Array; readonly uv: Float32Array }

/** In dots: how far a surface may move; how large a leaf is made at least, its area, and of what share of that it is small; how broad one is made before it is made longer as well; across how many dots specks are one, and
 * how large that one is at least; and the share of a stick's surface that its ends may be: they are left out, and a bale of hay is all ends;
 * and how thick a board is that is drawn without edges. */
const FORM = { off: 0.3, leaf: 1, small: 0.7, broad: 0.9, cell: 3, speck: 0.43, ends: 0.12, board: 0.25 } as const

/** `solid`: 1 where it is closed all round and its faces go round the same way seen from without, -1 where they go round so seen from within (all of it is drawn from both sides, so nobody has ever seen
 * which); 0 where neither can be said, and both sides of its faces may be seen. */
interface Body { readonly triangles: readonly number[]; readonly points: readonly V[]; readonly faces: readonly Face[]; readonly open: boolean; readonly solid: -1 | 0 | 1 }
/** Its bodies, each with its corners by number; open: with a border. */
function bodiesOf(p: Float32Array): readonly Body[] {
  const same = weld(p), { of, count } = bodiesIn(same), all: number[][] = Array.from({ length: count }, () => [])
  of.forEach((b, t) => { if (b >= 0) all[b]!.push(t) })
  return all.map((triangles) => {
    const number = new Map<number, number>(), points: V[] = [], edges = new Map<number, [times: number, way: number]>()
    const faces = triangles.map((t): Face => {
      const at = [0, 1, 2].map((k) => { const i = same[3 * t + k]!; let is = number.get(i); if (is === undefined) { number.set(i, (is = points.length)); points.push([p[3 * i]!, p[3 * i + 1]!, p[3 * i + 2]!]) } return is }) as [number, number, number]
      for (const [a, b] of [[at[0], at[1]], [at[1], at[2]], [at[2], at[0]]] as const) { const e = Math.min(a, b) * 1048576 + Math.max(a, b), had = edges.get(e), way = a < b ? 1 : -1; if (had) { had[0]++; had[1] += way } else edges.set(e, [1, way]) }
      return { at, was: t }
    })
    const all = [...edges.values()], mid = points[0]!, volume = faces.reduce((n, f) => { const [a, b, c] = f.at.map((i) => add(points[i]!, mid, -1)) as [V, V, V]; return n + dot3(a, cross(b, c)) }, 0)
    return { triangles, points, faces, open: all.some(([times]) => times === 1), solid: all.some(([times, way]) => times < 2 || way !== 0) || Math.abs(volume) < 1e-9 ? 0 : volume > 0 ? 1 : -1 }
  })
}

/** The three directions a body is long, broad and thick in, by how its corners lie about their middle (Jacobi's rotations). */
function axesOf(points: readonly V[], mid: V): readonly [V, V, V] {
  const a = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
  for (const p of points) { const d = add(p, mid, -1); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) a[i]![j]! += d[i]! * d[j]! }
  for (let sweep = 0; sweep < 12; sweep++) for (const [i, j] of [[0, 1], [0, 2], [1, 2]] as const) {
    const off = a[i]![j]!
    if (Math.abs(off) < 1e-14) continue
    const th = (a[j]![j]! - a[i]![i]!) / (2 * off), t = Math.sign(th || 1) / (Math.abs(th) + Math.hypot(th, 1)), c = 1 / Math.hypot(t, 1), s = t * c
    for (let k = 0; k < 3; k++) { const x = a[k]![i]!, y = a[k]![j]!; a[k]![i] = c * x - s * y; a[k]![j] = s * x + c * y }
    for (let k = 0; k < 3; k++) { const x = a[i]![k]!, y = a[j]![k]!; a[i]![k] = c * x - s * y; a[j]![k] = s * x + c * y }
    for (let k = 0; k < 3; k++) { const x = v[k]![i]!, y = v[k]![j]!; v[k]![i] = c * x - s * y; v[k]![j] = s * x + c * y }
  }
  const is = [0, 1, 2].sort((x, y) => a[y]![y]! - a[x]![x]!)
  return is.map((i): V => unit([v[0]![i!]!, v[1]![i!]!, v[2]![i!]!])) as [V, V, V]
}

export type Kind = 'left' | 'sticks' | 'specks' | 'boards' | 'leaves' | 'fewer'
/** `solid`: of each triangle, as of its body. */
export interface Coarse extends Lists { readonly solid: Int8Array; readonly kinds: Readonly<Record<Kind, number>> }

/** `dot` 0: as it is, but for what has no surface. `plain`: whether a surface may be made anew; what is printed on has its own places on the print and is left as it is. */
export function coarser({ position: p, normal, paint, uv }: Lists, dot: number, plain: (surface: number) => boolean): Coarse {
  const out = { position: [] as number[], normal: [] as number[], paint: [] as number[], uv: [] as number[], solid: [] as number[], was: [] as number[] }, kinds: Record<Kind, number> = { left: 0, sticks: 0, specks: 0, boards: 0, leaves: 0, fewer: 0 }
  const at = (i: number): V => [p[3 * i]!, p[3 * i + 1]!, p[3 * i + 2]!], facing = (t: number): V => [normal[9 * t]!, normal[9 * t + 1]!, normal[9 * t + 2]!]
  const areaOf = (t: number): number => Math.hypot(...cross(add(at(3 * t + 1), at(3 * t), -1), add(at(3 * t + 2), at(3 * t), -1))) / 2, inkOf = (t: number): string => `${Math.round(paint[12 * t]! * 255)},${Math.round(paint[12 * t + 1]! * 255)},${Math.round(paint[12 * t + 2]! * 255)},${paint[12 * t + 3]}`
  let solid: -1 | 0 | 1 = 0
  const keep = (t: number, kind: Kind): void => {
    out.solid.push(solid)
    out.was.push(t)
    for (const [into, from, n] of [[out.position, p, 3], [out.normal, normal, 3], [out.paint, paint, 4], [out.uv, uv, 2]] as const) for (let k = 3 * t * n; k < 3 * (t + 1) * n; k++) into.push(from[k]!)
    kinds[kind]++
  }
  /** A new face, with the inks of an old one and by its light, or by its own. */
  const face = (corners: readonly [V, V, V], like: number, kind: Kind, own = false): void => {
    out.solid.push(solid)
    out.was.push(like)
    const n = own ? unit(cross(add(corners[1], corners[0], -1), add(corners[2], corners[0], -1))) : facing(like)
    corners.forEach((q, k) => { out.position.push(...q); out.normal.push(...n); for (let j = 0; j < 4; j++) out.paint.push(paint[12 * like + 4 * k + j]!); out.uv.push(uv[6 * like + 2 * k]!, uv[6 * like + 2 * k + 1]!) })
    kinds[kind]++
  }
  /** Of a body's triangles the one that is most to be seen from that way. */
  const seen = (all: readonly number[], way: V): number => { let best = all[0]!, most = -1; for (const t of all) { const v = areaOf(t) * Math.max(0.001, dot3(facing(t), way)) ** 3; if (v > most) { most = v; best = t } } return best }
  const byInk = (body: readonly number[]): ReadonlyMap<string, readonly number[]> => { const by = new Map<string, number[]>(); for (const t of body) { const k = inkOf(t), had = by.get(k); if (had) had.push(t); else by.set(k, [t]) } return by }
  /** Some of these leaves for all of them: one for each so much of their surface, the way they lie. */
  const leaves = (all: readonly number[]): void => {
    const areas = all.map(areaOf), sum = areas.reduce((n, v) => n + v, 0), each = sum / Math.max(1, Math.round(sum / (FORM.leaf * dot * dot)))
    let past = 0, next = each / 2
    all.forEach((t, i) => {
      const area = areas[i]!, from = past
      past += area
      let times = 0
      while (next < past) { times++; next += each }
      if (!times || area <= 0) return
      const grow = (times * each) / area
      if (grow <= 1.02) return keep(t, 'leaves')
      // Broader first, across its longest side, and only then larger both ways.
      const q = [at(3 * t), at(3 * t + 1), at(3 * t + 2)] as const, mid = q.reduce((m, c) => add(m, c, 1 / 3), [0, 0, 0] as V), sides = [0, 1, 2].map((k) => add(q[(k + 1) % 3]!, q[k]!, -1)), long = sides.reduce((a, b) => (Math.hypot(...b) > Math.hypot(...a) ? b : a))
      const along = unit(long), high = (2 * area) / Math.hypot(...long), broader = Math.min(grow, Math.max(1, (FORM.broad * dot) / high)), larger = Math.sqrt(grow / broader)
      face(q.map((c) => { const d = add(c, mid, -1), a = dot3(d, along), over = add(d, along, -a); return add(add(mid, along, a * larger), over, broader * larger) }) as unknown as readonly [V, V, V], t, 'leaves')
      void from
    })
  }
  const less = (points: readonly V[], faces: readonly Face[], kind: Kind): void => {
    const r = fewer(points, faces, inkOf, FORM.off * dot)
    if (r.faces.length === faces.length) { for (const f of faces) keep(f.was, kind === 'fewer' ? 'left' : kind); return }
    for (const f of r.faces) face(f.at.map((i) => r.points[i]!) as unknown as readonly [V, V, V], f.was, kind, true)
  }
  interface Speck { readonly mid: V; readonly area: number; readonly of: readonly number[] }
  const specks = new Map<string, Speck[]>(), blades = new Map<string, number[]>(), cellOf = (q: V): string => `${Math.floor(q[0] / (FORM.cell * dot))},${Math.floor(q[1] / (FORM.cell * dot))},${Math.floor(q[2] / (FORM.cell * dot))}`
  /** A new face of a body that was closed, away from its middle on that side. */
  const outer = (corners: readonly [V, V, V], way: V, like: number, kind: Kind): void => { solid = dot3(cross(add(corners[1], corners[0], -1), add(corners[2], corners[0], -1)), way) >= 0 ? 1 : -1; face(corners, like, kind) }
  for (const { triangles: body, points, faces, open, solid: is } of bodiesOf(p)) {
    solid = 0
    if (body.some((t) => !plain(paint[12 * t + 3]!) || uv[6 * t] !== uv[6 * t + 2] || uv[6 * t + 1] !== uv[6 * t + 3])) { for (const t of body) keep(t, 'left'); continue }
    solid = is
    if (dot <= 0) { for (const t of body) keep(t, 'left'); continue }
    const mid = points.reduce((m, q) => add(m, q, 1 / points.length), [0, 0, 0] as V), axes = axesOf(points, mid)
    const spans = axes.map((x) => { let lo = Infinity, hi = -Infinity; for (const q of points) { const k = dot3(add(q, mid, -1), x); lo = Math.min(lo, k); hi = Math.max(hi, k) } return [lo, hi] as const }), [long, broad, thick] = spans.map(([lo, hi]) => hi - lo) as [number, number, number], area = body.reduce((n, t) => n + areaOf(t), 0)
    // All that is open and small goes by where each leaf lies and by its ink, whatever it hangs on.
    if (open && area / body.length < FORM.leaf * FORM.small * dot * dot) {
      for (const t of body) { const key = `${cellOf(add(add(at(3 * t), at(3 * t + 1)), at(3 * t + 2)).map((v) => v / 3) as unknown as V)}|${inkOf(t)}`, had = blades.get(key); if (had) had.push(t); else blades.set(key, [t]) }
      continue
    }
    if (long < dot) {
      // By where it lies, in cells of some dots, and by its ink.
      for (const of of byInk(body).values()) {
        const ink = [0, 1, 2].map((k) => Math.round(paint[12 * of[0]! + k]! * 12)).join(), key = `${cellOf(mid)}|${ink}|${paint[12 * of[0]! + 3]}`, had = specks.get(key), speck = { mid, area: of.reduce((n, t) => n + areaOf(t), 0) * (open ? 2 : 1), of }
        if (had) had.push(speck); else specks.set(key, [speck])
      }
      continue
    }
    if (broad < dot && body.length > 6 && !open && byInk(body).size === 1 && body.reduce((n, t) => n + (Math.abs(dot3(facing(t), axes[0])) > 0.7 ? areaOf(t) : 0), 0) < area * FORM.ends) {
      const side = area / (3 * long), wide = side / Math.sqrt(3), [x] = axes, up: V = Math.abs(x[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], y = unit(add(up, x, -dot3(up, x))), z = cross(x, y)
      const rim = [0, 1, 2].map((k): V => { const a = (k * 2 * Math.PI) / 3 + Math.PI; return add([y[0] * wide * Math.cos(a), y[1] * wide * Math.cos(a), y[2] * wide * Math.cos(a)], z, wide * Math.sin(a)) }), [low, high] = spans[0]!.map((k) => add(mid, x, k)) as [V, V]
      for (let k = 0; k < 3; k++) {
        const a = rim[k]!, b = rim[(k + 1) % 3]!, way = unit(add(a, b)), like = seen(body, way), [q, r, s, t] = [add(low, a), add(low, b), add(high, b), add(high, a)] as const
        outer([q, r, s], way, like, 'sticks'); outer([q, s, t], way, like, 'sticks')
      }
      continue
    }
    const flat = thick < dot * FORM.board ? faces.filter((f) => Math.abs(dot3(facing(f.was), axes[2])) > 0.5) : []
    if (flat.length) less(points, flat, 'boards'); else less(points, faces, 'fewer')
  }
  solid = 0
  for (const all of blades.values()) leaves(all)
  // As much is to be seen of a small body, whichever way it is turned, as a quarter of its surface: a cap of three sides of that size each is seen as much.
  for (const near of specks.values()) {
    solid = 0
    let from = 0, sum = 0
    near.forEach((s, i) => {
      sum += s.area / 4
      if (sum < FORM.speck * dot * dot && i < near.length - 1) return
      const all = near.slice(from, i + 1)
      if (all.reduce((n, q) => n + q.of.length, 0) <= 3) for (const q of all) for (const t of q.of) keep(t, 'specks')
      else {
        const { mid, of } = all[all.length >> 1]!, edge = Math.sqrt((sum * 4) / Math.sqrt(3)), r = edge / Math.sqrt(3), high = edge * Math.sqrt(2 / 3), top: V = [mid[0], mid[1] + high * 0.6, mid[2]]
        const foot = [0, 1, 2].map((k): V => [mid[0] + r * Math.sin((k * 2 * Math.PI) / 3), mid[1] - high * 0.4, mid[2] + r * Math.cos((k * 2 * Math.PI) / 3)])
        for (let k = 0; k < 3; k++) { const a = foot[k]!, b = foot[(k + 1) % 3]!, way = unit([(a[0] + b[0]) / 2 - mid[0], high * 0.35, (a[2] + b[2]) / 2 - mid[2]]); outer([a, b, top], way, seen(of, way), 'specks') }
      }
      solid = 0
      from = i + 1
      sum = 0
    })
  }
  // Each where that one was which it is made from: of two in one plane the later is seen (a road and its verge), and what hangs together is not always cut one after the other.
  const order = Int32Array.from(out.was, (_, i) => i).sort((a, b) => out.was[a]! - out.was[b]! || a - b)
  const put = (list: readonly number[], wide: number): Float32Array => { const l = new Float32Array(list.length); order.forEach((from, to) => { for (let k = 0; k < wide; k++) l[to * wide + k] = list[from * wide + k]! }); return l }
  return { position: put(out.position, 9), normal: put(out.normal, 9), paint: put(out.paint, 12), uv: put(out.uv, 6), solid: Int8Array.from(order, (i) => out.solid[i]!), kinds }
}
