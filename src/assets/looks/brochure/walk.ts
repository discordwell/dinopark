import { assetSpec } from '../../../contract/asset-names.ts'
import type { Look } from '../../../contract/assets.ts'
import type { EntityView, Vec3 } from '../../../contract/view.ts'

const stops = [
  'prop.flowerbed', 'prop.flags', 'prop.parasol', 'prop.bin', 'prop.ices',
  'prop.sign.pip', 'prop.flowerbed', 'prop.parasol', 'prop.flags', 'prop.bin',
] as const
const gaps = [11, 14, 9, 8, 13, 10, 16]

// Keep the larger builder footprint free on foot too. A single disc
// including roof and fringe fits in the 8 m strip beside a public walk.
function planSize(asset: EntityView['asset']) {
  switch (asset) {
    case 'prop.ices': case 'prop.parasol': return 1.24
    case 'prop.bin': return 1.33
    case 'prop.flags': case 'prop.flowerbed': case 'prop.sign.pip': return 1.45
    default: return 1
  }
}

/** Disc enclosing the complete footprint even during flutter. */
export function walkRadius(asset: EntityView['asset']) {
  const [w, , d] = assetSpec(asset).size
  return Math.hypot(w, d) * planSize(asset) / 2
}

function distance(a: Vec3, b: Vec3) {
  return Math.hypot(a.x - b.x, a.z - b.z)
}

/** One 8 m public walk in metres. Reserve all gates, viewing sites, entrances,
 * crossings and earlier runs through clear. Supply the builder leftPieces
 * (including seats) in BOTH looks so the footprints survive the cut. */
export function walkPieces(
  key: string, path: readonly Vec3[], look: Look,
  clear: (at: Vec3, radius: number) => boolean,
  seats: readonly EntityView[], first = 0,
): EntityView[] {
  const out: EntityView[] = []
  const occupied = seats.map(e => ({ at: e.at, radius: walkRadius(e.asset) }))
  const segments = path.slice(1).map((b, i) => {
    const a = path[i]!, length = distance(a, b)
    return { a, b, length }
  }).filter(s => s.length > 0)
  // Test against the whole paving, including the other arm of a bend.
  const offWalk = (p: Vec3, margin: number) => segments.every(({ a, b, length }) => {
    const dx = b.x - a.x, dz = b.z - a.z
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (length * length)))
    return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t) >= margin
  })
  const start = Math.abs(Math.trunc(first))
  let next = 8, remaining = segments.reduce((n, s) => n + s.length, 0)
  for (const { a, b, length } of segments) {
    const dx = (b.x - a.x) / length, dz = (b.z - a.z) / length
    while (next <= length && remaining - next >= 6) {
      const n = start + out.length
      const asset = stops[n % stops.length]!
      const radius = walkRadius(asset)
      const side = n % 2 ? -1 : 1
      let gap = 3
      for (const s of [side, -side]) {
        const offset = s * (4.1 + radius)
        const at = {
          x: a.x + next * dx + offset * dz, z: a.z + next * dz - offset * dx,
          y: a.y + next * (b.y - a.y) / length,
        }
        if (!offWalk(at, 4 + radius) || !clear(at, radius) ||
            occupied.some(p => distance(at, p.at) < p.radius + radius + .5)) continue
        const flying = look === 'builder' && asset === 'prop.flags'
        // The scenery cache keys by membership alone. An edit that moves
        // a piece or flips it across the walk must also replace its matrix.
        const facing = Math.atan2(-s * dz, s * dx)
        out.push({
          key: ['walk', key, n, asset, at.x, at.y, at.z, facing].join(':'), asset, at, facing,
          variant: 0, tint: 'none', length: null, scale: look === 'builder' ? planSize(asset) : 1,
          clip: flying ? 'flutter' : null, clipTime: flying ? (n % 5) * .4 : 0,
        })
        occupied.push({ at, radius })
        gap = gaps[n % gaps.length]!
        break
      }
      next += gap
    }
    next -= length
    remaining -= length
  }
  return out
}
