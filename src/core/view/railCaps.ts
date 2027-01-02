/**
 * Look round twenty-six, step 1 (stranger U, notes/play/first-half-u: "Fences at night are invisible walls"; 68% of its
 * night lost, 124 s of it in one paddock against rails it could not see): where a rail, a fence or a wall stops the
 * walk, a pale cap runs along it at the height the hand meets it (RAIL_CAP.tops), from the level's own colliders, so
 * what is drawn is what stops you and a gap in it is a gap. Each cap is one straight run, the colliders' pieces along
 * one line joined; its two ends are its posts, so a gate's gap is dark ground between two pale posts.
 */
import type { Collider } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import type { EntityView, GatePost, RailCap } from '../../contract/view.ts'
import { BANK_RAIL, RAIL_CAP } from '../data/look.ts'
import * as exact from '../geom/exactMath.ts'


type Kind = keyof typeof RAIL_CAP.tops
const kindOf = (c: Collider): Kind | null => {
  const k = c.id.split(':')[0]!
  return k in RAIL_CAP.tops ? (k as Kind) : null
}

/** What is left of a wall's line outside every gap. */
function without({ a, b }: { readonly a: Vec2; readonly b: Vec2 }, gaps: readonly { readonly at: Vec2; readonly radius: number }[]): { readonly a: Vec2; readonly b: Vec2 }[] {
  const l = exact.hypot2(b.x - a.x, b.z - a.z), dir = { x: (b.x - a.x) / l, z: (b.z - a.z) / l }, at = (t: number): Vec2 => ({ x: a.x + dir.x * t, z: a.z + dir.z * t })
  let left: [number, number][] = [[0, l]]
  for (const g of gaps) {
    const t = (g.at.x - a.x) * dir.x + (g.at.z - a.z) * dir.z, off = Math.abs((g.at.x - a.x) * dir.z - (g.at.z - a.z) * dir.x)
    if (off >= g.radius) continue
    const half = Math.sqrt(g.radius * g.radius - off * off)
    left = left.flatMap(([u, v]) => ([[u, Math.min(v, t - half)], [Math.max(u, t + half), v]] as [number, number][]).filter(([p, q]) => q - p > 0.05))
  }
  return left.map(([u, v]) => ({ a: at(u), b: at(v) }))
}

/**
 * The caps of every collider that stops the walk and is a rail, a fence or a wall (RAIL_CAP.tops), joined along each line;
 * water has its bank rail instead (bankRails). R213: a ground's fence and a pen's carry their wire under the cap
 * (RAIL_CAP.wire): a mesh, or an electric pen's strands (`fences`: each pen's fence by its id, as the night draws it; a
 * pen not in it, a moat's wall, none).
 */
export function railCaps(colliders: readonly Collider[], fences: ReadonlyMap<number, 'wire' | 'electric' | 'heavy'> = new Map(), gaps: readonly { readonly at: Vec2; readonly radius: number }[] = []): RailCap[] {
  const pieces: RailCap[] = []
  for (const c of colliders) {
    const kind = c.blocksMove ? kindOf(c) : null
    if (kind === null || kind === 'water') continue
    const wire = !RAIL_CAP.wire.on ? undefined : kind === 'groundFence' ? 'mesh' : kind === 'fence' ? WIRES[fences.get(Number(c.id.split(':')[1])) ?? 'heavy'] : undefined
    // The site's edge has no fence where a road goes on through it (`gaps`), nor a cap there.
    if (c.shape.kind === 'wall') for (const { a, b } of kind === 'site' ? without(c.shape, gaps) : [c.shape]) pieces.push({ a, b, y: RAIL_CAP.tops[kind], across: RAIL_CAP.across, ...(wire === undefined ? {} : { wire }) })
  }
  return joined(pieces)
}

const WIRES = { wire: 'mesh', electric: 'strands', heavy: undefined } as const

/**
 * R214 (the coordinating session's, 2026-12-21): a post either side of each gap in a ground's fence, at the end of each
 * gate's leaf by the gap (`groundFence:<ground>:gate:<outside cell>:a|b`): the leaf whose other leaf lies past its `b`
 * end has its post there, and the other at its `a` end.
 */
export function gatePosts(colliders: readonly Collider[]): GatePost[] {
  const leaves = new Map<string, { a?: Collider; b?: Collider }>()
  for (const c of colliders) {
    const m = /^(groundFence:\d+:gate:\d+):([ab])$/.exec(c.id)
    if (m === null || !c.blocksMove || c.shape.kind !== 'wall') continue
    const gate = leaves.get(m[1]!) ?? {}
    gate[m[2] as 'a' | 'b'] = c
    leaves.set(m[1]!, gate)
  }
  const out: GatePost[] = []
  for (const { a, b } of leaves.values()) {
    if (a?.shape.kind !== 'wall' || b?.shape.kind !== 'wall') continue
    // The two ends that face each other across the gap.
    const ends = [[a.shape.a, b.shape.a], [a.shape.a, b.shape.b], [a.shape.b, b.shape.a], [a.shape.b, b.shape.b]] as const
    const [p, q] = ends.reduce((best, e) => (exact.hypot2(e[0].x - e[1].x, e[0].z - e[1].z) < exact.hypot2(best[0].x - best[1].x, best[0].z - best[1].z) ? e : best))
    out.push({ x: p.x, z: p.z }, { x: q.x, z: q.z })
  }
  return out
}

/**
 * Look round twenty-eight, step 5 (art/night-bodies, docs/art/looks/brochure.md "Look lane · water"): the timber bank rail
 * on the dry side of every blocking water box. A box's sides are taken a metre at a time where the ground beyond is not
 * water too, joined along each line, and set BANK_RAIL.out metres out; where two runs meet at a corner both are cut or
 * carried on to where their lines cross and a turn sleeve stands there, and an end that meets nothing gets an end sleeve.
 */
export function bankRails(colliders: readonly Collider[]): EntityView[] {
  const water = colliders.flatMap((c) => (c.blocksMove && kindOf(c) === 'water' && c.shape.kind === 'box' ? [c.shape] : []))
  const wet = (p: Vec2) => water.some((s) => p.x > s.min.x && p.x < s.max.x && p.z > s.min.z && p.z < s.max.z)
  // The dry sides on the water's face, by the way they face.
  const facing = new Map<string, { normal: Vec2; pieces: RailCap[] }>()
  for (const s of water) {
    const corners: Vec2[] = [s.min, { x: s.max.x, z: s.min.z }, s.max, { x: s.min.x, z: s.max.z }]
    corners.forEach((p, i) => {
      const q = corners[(i + 1) % 4]!
      const length = exact.hypot2(q.x - p.x, q.z - p.z)
      const normal = { x: (q.z - p.z) / length, z: -(q.x - p.x) / length }
      const n = Math.max(1, Math.round(length))
      const side = facing.get(`${normal.x},${normal.z}`) ?? { normal, pieces: [] }
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n
        if (wet({ x: p.x + (q.x - p.x) * t + normal.x * 0.1, z: p.z + (q.z - p.z) * t + normal.z * 0.1 })) continue
        const at = (u: number) => ({ x: p.x + (q.x - p.x) * u, z: p.z + (q.z - p.z) * u })
        side.pieces.push({ a: at(k / n), b: at((k + 1) / n), y: 0, across: 0 })
      }
      facing.set(`${normal.x},${normal.z}`, side)
    })
  }
  const runs = [...facing.values()].flatMap(({ normal, pieces }) => joined(pieces).map(({ a, b }) => ({ a, b, normal })))
  const out = BANK_RAIL.out
  const near = (p: Vec2, q: Vec2) => exact.hypot2(p.x - q.x, p.z - q.z) < 1e-3
  const sleeves = new Map<string, EntityView>()
  const sleeve = (at: Vec2, variant: number) => {
    const key = `bankRail:${variant}:${at.x.toFixed(2)},${at.z.toFixed(2)}`
    sleeves.set(key, rail(key, at, 0, null, variant))
  }
  const bays = runs.map(({ a, b, normal }, i) => {
    // Each end: where it meets another run's end, the point where their offset lines cross; else out along its own.
    const [p, q] = [a, b].map((end, k) => {
      // The run that turns off this one here; where two bodies of water touch at a corner, the one round this body's
      // corner (its face turned the way this run goes) before the other body's.
      const on = { x: (k === 0 ? a.x - b.x : b.x - a.x), z: (k === 0 ? a.z - b.z : b.z - a.z) }
      const turns = runs.filter((r, j) => j !== i && Math.abs(r.normal.x * normal.x + r.normal.z * normal.z) < 1e-6 && (near(r.a, end) || near(r.b, end)))
      const other = turns.find((r) => r.normal.x * on.x + r.normal.z * on.z > 0) ?? turns[0]
      const at = { x: end.x + normal.x * out, z: end.z + normal.z * out }
      if (!other) {
        sleeve(at, BANK_RAIL.end)
        return at
      }
      const corner = { x: at.x + other.normal.x * out, z: at.z + other.normal.z * out }
      sleeve(corner, BANK_RAIL.turn)
      return corner
    }) as [Vec2, Vec2]
    const length = exact.hypot2(q.x - p.x, q.z - p.z)
    return rail(`bankRail:${i}`, { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 }, exact.atan2(-(q.z - p.z) / length, (q.x - p.x) / length), length, BANK_RAIL.bay)
  })
  return [...bays, ...sleeves.values()]
}

const rail = (key: string, at: Vec2, facing: number, length: number | null, variant: number): EntityView => ({
  key, asset: BANK_RAIL.asset, at: { x: at.x, y: 0, z: at.z }, facing, clip: null, clipTime: 0, scale: 1, length, tint: 'none', variant,
})

/** Pieces on one line at one height, end to end or overlapping, as one cap. */
function joined(pieces: readonly RailCap[]): RailCap[] {
  const lines = new Map<string, { dir: Vec2; base: Vec2; y: number; across: number; posts?: number; wire?: RailCap['wire']; spans: [number, number][] }>()
  const r = (v: number) => Math.round(v * 100) / 100
  for (const p of pieces) {
    const length = exact.hypot2(p.b.x - p.a.x, p.b.z - p.a.z)
    if (length < 1e-6) continue
    let dir = { x: (p.b.x - p.a.x) / length, z: (p.b.z - p.a.z) / length }
    if (dir.x < -1e-9 || (Math.abs(dir.x) <= 1e-9 && dir.z < 0)) dir = { x: -dir.x, z: -dir.z }
    // The line's foot nearest the origin names it.
    const along = (v: Vec2) => v.x * dir.x + v.z * dir.z
    const base = { x: p.a.x - dir.x * along(p.a), z: p.a.z - dir.z * along(p.a) }
    const key = `${r(dir.x)},${r(dir.z)},${r(base.x)},${r(base.z)},${p.y},${p.across},${p.posts ?? ''},${p.wire ?? ''}`
    const line = lines.get(key) ?? { dir, base, y: p.y, across: p.across, ...(p.posts === undefined ? {} : { posts: p.posts }), ...(p.wire === undefined ? {} : { wire: p.wire }), spans: [] }
    const [u, v] = [along(p.a), along(p.b)]
    line.spans.push([Math.min(u, v), Math.max(u, v)])
    lines.set(key, line)
  }
  const out: RailCap[] = []
  for (const { dir, base, y, across, posts, wire, spans } of lines.values()) {
    spans.sort((a, b) => a[0] - b[0])
    let [from, to] = spans[0]!
    const emit = () => out.push({ a: { x: base.x + dir.x * from, z: base.z + dir.z * from }, b: { x: base.x + dir.x * to, z: base.z + dir.z * to }, y, across, ...(posts === undefined ? {} : { posts }), ...(wire === undefined ? {} : { wire }) })
    for (const [u, v] of spans.slice(1)) {
      if (u <= to + 1e-6) to = Math.max(to, v)
      else {
        emit()
        ;[from, to] = [u, v]
      }
    }
    emit()
  }
  return out
}
