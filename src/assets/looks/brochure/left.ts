import type { Look } from '../../../contract/assets.ts'
import type { EntityView, Vec3 } from '../../../contract/view.ts'

// Along a public walk, metres between parties. The odd number of gaps
// keeps a particular souvenir from always appearing at the same interval.
const gaps = [31, 42, 26, 37, 28]
const order = [0, 1, 4, 2, 3, 5]

/** One ordered, dry, 8 m walk in world metres. Y is the paving surface.
 * Give each stretch a stable key and the same clearance test in both looks.
 * No new collision. Always test BOTH footprints so a rejected bench cannot
 * leave a souvenir behind at night. Keep the same benches after the cut. */
export function leftPieces(
  key: string, path: readonly Vec3[], look: Look, first = 0,
  clear: (point: Vec3, radius: number) => boolean = () => true,
): EntityView[] {
  const pieces: EntityView[] = []
  const occupied: Vec3[] = []
  let next = 12, count = 0
  const start = Math.abs(Math.trunc(first))
  const night = look === 'breach'
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!, b = path[i]!
    const length = Math.hypot(b.x - a.x, b.z - a.z)
    if (!length) continue
    const x = (b.x - a.x) / length, z = (b.z - a.z) / length
    while (next <= length) {
      const y = a.y + (b.y - a.y) * next / length
      const at = (offset: number, lift = 0): Vec3 => ({
        x: a.x + next * x + offset * z, y: y + lift, z: a.z + next * z - offset * x,
      })
      const n = start + count
      const variant = order[n % order.length]!
      const side = n % 4 < 2 ? 1 : -1
      const edge = at(side * 3.39), drop = at(side * (n % 3 === 0 ? 1.83 : 2.1))
      // Retry along the same walk past a junction, or a previous visit
      // to a stretch on the return trip. Never shift an existing party.
      if (!clear(edge, 1.1) || !clear(drop, .98) ||
        occupied.some(p => Math.hypot(p.x - edge.x, p.z - edge.z) < 6)) {
        next += 4
        continue
      }
      occupied.push(edge)
      const base = {
        tint: 'none', length: null, scale: 1, clip: null, clipTime: 0,
        facing: Math.atan2(-side * z, side * x),
      } as const
      const id = 'left:' + key + ':' + count
      if (variant !== 0) pieces.push({ ...base, asset: 'prop.bench', variant: 1, key: id + ':seat', at: edge })
      pieces.push({
        ...base, key: id, asset: 'prop.left', variant,
        at: night ? drop : variant === 0 ? at(side * 3) : at(side * 3.34, .484),
        facing: night ? Math.atan2(-x, -z) + side * .5 - .12 : base.facing,
      })
      next += gaps[n % gaps.length]!
      count++
    }
    next -= length
  }
  return pieces
}
