/**
 * One body of flat faces with as few corners as its shape needs: edges are drawn together one after the other, always the one that moves the surface least, as long as no
 * corner comes to lie more than `off` metres from any of the faces it was a corner of (Ronfard and Rossignac, 1996). A border, and a line between two inks, are held like a face that stands on them.
 * By the worst of them and not by their mean: where all the leaves of a plant meet, the mean says nothing of the one that is lost.
 * What is level stays at its height: things are laid in thin layers, a lid on a drum, paint and shadows on paving, and one that sinks by a finger's breadth is under the next.
 */
export type V = readonly [number, number, number]
export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const dot3 = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }

/** A face: its three corners, and which of the old ones it was. */
export interface Face { readonly at: readonly [number, number, number]; readonly was: number }

/** Planes, each its way and how far along it. */
type Planes = (readonly [number, number, number, number])[]
const plane = (into: Planes, along: V, on: V, weight = 1): void => {
  const n: V = [along[0] * weight, along[1] * weight, along[2] * weight], d = -dot3(n, on)
  if (!into.some((p) => Math.abs(p[0] - n[0]) + Math.abs(p[1] - n[1]) + Math.abs(p[2] - n[2]) + Math.abs(p[3] - d) < 1e-4)) into.push([...n, d])
}
const offOf = (planes: Planes, q: V): number => planes.reduce((most, p) => Math.max(most, Math.abs(p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3])), 0)

/** How far a face may turn from how it lay at first, as the cosine: its light goes by that; and the share of the surface round an edge that may be lost with it: a leaf's tip drawn to its foot lies in the leaf's own plane, and the leaf is gone. So for each ink there, and for
 * the body as a whole: a slat pressed flat is nothing any more from its side. */
const TURNS = 0.9, LOST = 0.15, LOST_IN_ALL = 0.06
/** How far a level face may rise or sink, metres; and how level that is, as the cosine. */
const SINKS = 0.002, LEVEL = 0.9999

export function fewer(points: readonly V[], faces: readonly Face[], inkOf: (was: number) => string, off: number): { readonly points: readonly V[]; readonly faces: readonly Face[] } {
  const at = [...points], q: Planes[] = at.map(() => []), live = faces.map((f) => ({ at: [...f.at] as [number, number, number], was: f.was, on: true }))
  const normal = (a: V, b: V, c: V): V => cross(add(b, a, -1), add(c, a, -1)), around: Set<number>[] = at.map(() => new Set())
  const lay = faces.map((f) => unit(normal(at[f.at[0]]!, at[f.at[1]]!, at[f.at[2]]!))), edges = new Map<string, number[]>(), key = (a: number, b: number): string => (a < b ? `${a},${b}` : `${b},${a}`)
  live.forEach((f, i) => {
    const [a, b, c] = f.at, n = unit(normal(at[a]!, at[b]!, at[c]!))
    const weight = Math.abs(n[1]) > LEVEL ? Math.max(1, off / SINKS) : 1
    for (const v of f.at) { around[v]!.add(i); plane(q[v]!, n, at[v]!, weight) }
    for (const [u, v] of [[a, b], [b, c], [c, a]] as const) edges.set(key(u, v), [...(edges.get(key(u, v)) ?? []), i])
  })
  for (const [k, of] of edges) {
    if (of.length === 2 && inkOf(live[of[0]!]!.was) === inkOf(live[of[1]!]!.was)) continue
    const [u, v] = k.split(',').map(Number) as [number, number], way = add(at[v]!, at[u]!, -1)
    for (const i of of) { const [a, b, c] = live[i]!.at, n = unit(cross(way, normal(at[a]!, at[b]!, at[c]!))); for (const p of [u, v]) plane(q[p]!, n, at[u]!) }
  }
  /** What a face would be with two corners drawn together at `to`: null when it is gone by that, false when it would turn over. */
  const turned = (i: number, u: number, v: number, to: V): boolean => {
    const f = live[i]!.at
    if (f.includes(u) && f.includes(v)) return false
    const [a, b, c] = f.map((p) => (p === u || p === v ? to : at[p]!)) as [V, V, V], is = normal(a, b, c), l = Math.hypot(...is)
    return l < 1e-12 || dot3(lay[i]!, is) / l < TURNS
  }
  /** Of two that move it as little, the shorter edge first. */
  /** The surface round an edge, with both its ends where they are or at `to`. */
  const surface = (these: readonly number[], u: number, v: number, to: V | null): number => these.reduce((n, i) => { const [a, b, c] = live[i]!.at.map((p) => (to && (p === u || p === v) ? to : at[p]!)) as [V, V, V]; return n + Math.hypot(...normal(a, b, c)) }, 0)
  const total = surface(live.map((_, i) => i), -1, -1, null), inks = new Map<number, string>(live.map((f, i) => [i, inkOf(f.was)])), several = new Set(inks.values()).size > 1
  let gone = 0
  const lost = (beside: readonly number[], u: number, v: number, to: V): number => surface(beside, u, v, null) - surface(beside, u, v, to)
  const costs = new Map<string, { readonly off: number; readonly to: V; readonly lost: number }>()
  const cost = (u: number, v: number): void => {
    let best: { off: number; to: V; lost: number } | null = null
    const long = Math.hypot(...add(at[u]!, at[v]!, -1)) * 1e-3
    // Against the faces that change by it: where one end stays, those of the other.
    for (const [to, moves] of [[at[u]!, [v]], [at[v]!, [u]], [add(at[u]!, add(at[v]!, at[u]!, -1), 0.5), [u, v]]] as const) {
      const far = Math.max(offOf(q[u]!, to), offOf(q[v]!, to)), o = far + long
      if (far >= off || (best && o >= best.off)) continue
      const beside = [...new Set(moves.flatMap((p) => [...around[p]!]))]
      const less = lost(beside, u, v, to)
      if (less > surface(beside, u, v, null) * LOST || beside.some((i) => turned(i, u, v, to))) continue
      if (several && [...new Set(beside.map((i) => inks.get(i)!))].some((ink) => { const own = beside.filter((i) => inks.get(i) === ink); return lost(own, u, v, to) > surface(own, u, v, null) * LOST })) continue
      best = { off: o, to, lost: less }
    }
    if (best) costs.set(key(u, v), best); else costs.delete(key(u, v))
  }
  for (const k of edges.keys()) { const [u, v] = k.split(',').map(Number) as [number, number]; cost(u, v) }
  while (costs.size) {
    let least: string | null = null, low = Infinity
    for (const [k, c] of costs) if (c.off < low) { low = c.off; least = k }
    const [u, v] = least!.split(',').map(Number) as [number, number], { to, lost: less } = costs.get(least!)!
    if (gone + less > total * LOST_IN_ALL) { costs.delete(least!); continue }
    gone += less
    // Four faces make a body; a sheet is two.
    const both = [...around[u]!].filter((i) => around[v]!.has(i)), left = live.reduce((n, f) => n + Number(f.on), 0)
    if (left - both.length < 2) break
    at[u] = to
    for (const p of q[v]!) if (!q[u]!.some((o) => o.every((x, i) => Math.abs(x - p[i]!) < 1e-4))) q[u]!.push(p)
    for (const i of both) { live[i]!.on = false; for (const p of live[i]!.at) around[p]!.delete(i) }
    for (const i of around[v]!) { const f = live[i]!.at; f[f.indexOf(v)] = u; around[u]!.add(i) }
    around[v]!.clear()
    for (const k of [...costs.keys()]) { const [a, b] = k.split(',').map(Number); if (a === v || b === v || a === u || b === u) costs.delete(k) }
    const beside = new Set([...around[u]!].flatMap((i) => live[i]!.at))
    // Those beside it have other faces now, too.
    for (const p of beside) for (const i of around[p]!) for (const o of live[i]!.at) if (o !== p && (p === u || o === u || beside.has(o))) cost(Math.min(p, o), Math.max(p, o))
  }
  return { points: at, faces: live.filter((f) => f.on).map(({ at, was }) => ({ at, was })) }
}
