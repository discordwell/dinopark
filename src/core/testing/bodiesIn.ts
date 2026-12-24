/** How far a living animal's body, as long as it is drawn, lies in what has a body itself: far-3 saw a raptor stand with its head and shoulders in a jeep (2026-12-23). For tests and tools/play/inThings.ts. */
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { Actor, BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { LONG } from '../data/animals.ts'
import { JEEP } from '../data/journey.ts'
import * as exact from '../geom/exactMath.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance, type Collider } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { groundAt, isBore, isEdge, worldOf } from '../ground/world.ts'

export interface BodyIn { readonly part: 'middle' | 'front' | 'back'; readonly by: string; readonly metres: number }

/** Its trunk's height, a share of its own: what stands lower it steps over, and what hangs higher is over it. */
const TRUNK = [0.42, 0.72] as const

/** The deepest that any of its trunk, neck and tail lies in something, metres; null: it stands clear. */
export function bodyIn(level: BreachLevel, b: Pick<BreachState, 'jeeps'>, a: Actor): BodyIn | null {
  const tall = assetSpec(`animal.${a.kind}` as AssetName).size[1] as number, { nose, tail } = LONG[a.kind as keyof typeof LONG]
  const feet = a.feet ?? groundAt(level, a.at), [low, high] = [feet + tall * TRUNK[0], feet + tall * TRUNK[1]], { set } = worldOf(level)
  const solid = (c: Collider): boolean => c.blocksMove && c.lets === undefined && !isBore(c) && !isEdge(c) && (c.band === undefined || (c.band.from < high && c.band.to > low))
  let worst: BodyIn | null = null
  const lies = a.lies ?? a.facing
  const n = Math.ceil((nose + tail) / 0.2)
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * (nose + tail) - tail
    const p: Vec2 = { x: a.at.x - exact.sin(lies) * s, z: a.at.z - exact.cos(lies) * s }
    const part = Math.abs(s) <= 0.4 ? 'middle' : s > 0 ? 'front' : 'back'
    const put = (metres: number, by: string): void => { if (metres > (worst?.metres ?? 0.05)) worst = { part, by, metres } }
    for (const c of collidersIn(set, { min: p, max: p }, solid)) put(-signedDistance(c.shape, p).distance, c.id)
    b.jeeps?.forEach((j, id) => {
      const [x, z] = [p.x - j.at.x, p.z - j.at.z], along = -x * exact.sin(j.yaw) - z * exact.cos(j.yaw), aside = x * exact.cos(j.yaw) - z * exact.sin(j.yaw)
      put(Math.min(JEEP.half.long - Math.abs(along), JEEP.half.wide - Math.abs(aside)), `jeep:${id}`)
    })
  }
  return worst
}
