/**
 * Look round twenty-six, step 1 (stranger U, docs/play/first-half-u: "Fences at night are invisible walls"; 68% of its
 * night lost, 124 s of it in one paddock against rails it could not see): where a rail, a fence or a wall stops the
 * walk, a pale cap runs along it at the height the hand meets it (RAIL_CAP.tops), from the level's own colliders, so
 * what is drawn is what stops you and a gap in it is a gap. Each cap is one straight run, the colliders' pieces along
 * one line joined; its two ends are its posts, so a gate's gap is dark ground between two pale posts.
 */
import type { Collider } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import type { RailCap } from '../../contract/view.ts'
import { RAIL_CAP, SITE_EDGE } from '../data/look.ts'
import { assetSpec } from '../../contract/asset-names.ts'


type Kind = keyof typeof RAIL_CAP.tops
const kindOf = (c: Collider): Kind | null => {
  const k = c.id.split(':')[0]!
  return k in RAIL_CAP.tops ? (k as Kind) : null
}

/** The caps of every collider that stops the walk and is a rail, a fence or a wall (RAIL_CAP.tops), joined along each line. */
export function railCaps(colliders: readonly Collider[]): RailCap[] {
  const pieces: RailCap[] = []
  const water = colliders.filter((c) => c.blocksMove && kindOf(c) === 'water' && c.shape.kind === 'box')
  const wet = (p: Vec2) => water.some((c) => c.shape.kind === 'box' && p.x > c.shape.min.x && p.x < c.shape.max.x && p.z > c.shape.min.z && p.z < c.shape.max.z)
  for (const c of colliders) {
    const kind = c.blocksMove ? kindOf(c) : null
    if (kind === null) continue
    const y = RAIL_CAP.tops[kind]
    const s = c.shape
    if (s.kind === 'wall') pieces.push({ a: s.a, b: s.b, y, across: RAIL_CAP.across })
    else if (s.kind === 'box') {
      // A run of water: its sides where the ground beyond is not water too, a metre at a time, on the bank's rail
      // (dressing.ts: SITE_EDGE.gap out from the water's edge).
      const rail = assetSpec(SITE_EDGE.asset).size[2]
      const out = SITE_EDGE.gap + rail / 2
      const corners: Vec2[] = [s.min, { x: s.max.x, z: s.min.z }, s.max, { x: s.min.x, z: s.max.z }]
      corners.forEach((p, i) => {
        const q = corners[(i + 1) % 4]!
        const length = Math.hypot(q.x - p.x, q.z - p.z)
        const [ox, oz] = [(q.z - p.z) / length, -(q.x - p.x) / length]
        const n = Math.max(1, Math.round(length))
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n
          const mid = { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t }
          if (wet({ x: mid.x + ox * 0.1, z: mid.z + oz * 0.1 })) continue
          const at = (u: number) => ({ x: p.x + (q.x - p.x) * u + ox * out, z: p.z + (q.z - p.z) * u + oz * out })
          pieces.push({ a: at(k / n), b: at((k + 1) / n), y, across: RAIL_CAP.across, posts: RAIL_CAP.waterPosts })
        }
      })
    }
  }
  return joined(pieces)
}

/** Pieces on one line at one height, end to end or overlapping, as one cap. */
function joined(pieces: readonly RailCap[]): RailCap[] {
  const lines = new Map<string, { dir: Vec2; base: Vec2; y: number; across: number; posts?: number; spans: [number, number][] }>()
  const r = (v: number) => Math.round(v * 100) / 100
  for (const p of pieces) {
    const length = Math.hypot(p.b.x - p.a.x, p.b.z - p.a.z)
    if (length < 1e-6) continue
    let dir = { x: (p.b.x - p.a.x) / length, z: (p.b.z - p.a.z) / length }
    if (dir.x < -1e-9 || (Math.abs(dir.x) <= 1e-9 && dir.z < 0)) dir = { x: -dir.x, z: -dir.z }
    // The line's foot nearest the origin names it.
    const along = (v: Vec2) => v.x * dir.x + v.z * dir.z
    const base = { x: p.a.x - dir.x * along(p.a), z: p.a.z - dir.z * along(p.a) }
    const key = `${r(dir.x)},${r(dir.z)},${r(base.x)},${r(base.z)},${p.y},${p.across},${p.posts ?? ''}`
    const line = lines.get(key) ?? { dir, base, y: p.y, across: p.across, ...(p.posts === undefined ? {} : { posts: p.posts }), spans: [] }
    const [u, v] = [along(p.a), along(p.b)]
    line.spans.push([Math.min(u, v), Math.max(u, v)])
    lines.set(key, line)
  }
  const out: RailCap[] = []
  for (const { dir, base, y, across, posts, spans } of lines.values()) {
    spans.sort((a, b) => a[0] - b[0])
    let [from, to] = spans[0]!
    const emit = () => out.push({ a: { x: base.x + dir.x * from, z: base.z + dir.z * from }, b: { x: base.x + dir.x * to, z: base.z + dir.z * to }, y, across, ...(posts === undefined ? {} : { posts }) })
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
