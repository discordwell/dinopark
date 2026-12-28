/**
 * His glass tunnels in the night's frame (R351): what an animal does at a pane or in a gap, what a pane's breaking sounds like, and his fences where a gateway stands in them.
 * What stands still of them is the scene's (src/game/scene/tunnelNight.ts).
 */
import type { Actor } from '../../contract/breach.ts'
import type { AssetName, ClipName } from '../../contract/asset-names.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { GlassEvent } from '../../contract/ownPark.ts'
import type { EntityView, SoundCue } from '../../contract/view.ts'
import { GLASS_NIGHT as G } from '../data/ownNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance } from '../geom/vec2.ts'
import { besideGates, glassOf, inHisWay } from '../breach/tunnels.ts'
import { v3 } from './parkPlan.ts'

type ClipOf = (asset: AssetName, ...of: readonly ClipName[]) => ClipName | null
/** What one at the glass is drawn doing; null for one that has nothing to do with it, or is on its way. */
export function panePose(level: BreachLevel, asset: AssetName, a: Actor, seconds: number, clipOf: ClipOf): { readonly clip: ClipName | null; readonly clipTime: number } | null {
  if (a.through !== undefined) return { clip: clipOf(asset, 'leap', 'run'), clipTime: 0.2 }
  if (a.atPane === undefined) return null
  const g = glassOf(level)[a.atPane.glass]
  if (g === undefined || a.penned === 'runs') return null
  const does = G.blows[a.kind === 'velociraptor' ? 'leaps' : a.kind === 'dilophosaurus' ? 'spits' : g.of.does]
  if (does.hard === 0) return null
  const left = a.atPane.next / TICK_HZ - seconds, since = does.every - left
  // Back, and at it; and between two blows it stands and looks in.
  if (left < does.draws) return { clip: clipOf(asset, 'attack'), clipTime: does.draws - left }
  if (since >= 0 && since < 0.5) return { clip: clipOf(asset, 'attack'), clipTime: does.draws + since }
  return { clip: clipOf(asset, 'warn', 'idle'), clipTime: seconds + a.id * 0.37 }
}

/** What one pane's doing sounds like, from where it is. */
export function paneCues(e: GlassEvent): SoundCue[] {
  const at = { x: e.at.x, y: e.at.y, z: e.at.z }
  if (e.what === 'struck') return [{ sound: 'pane.struck', at, volume: 1, count: Math.min(2, e.broken) }]
  return [{ sound: e.what === 'gives' ? 'pane.gives' : 'pane.gone', at, volume: 1 }]
}

/** A pen's drawn things, its fence open where a gateway of his stands in it, and nothing growing or standing where he walks through. */
export function glassGaps(level: BreachLevel, entities: readonly EntityView[]): EntityView[] {
  const pens = new Set(glassOf(level).map((g) => g.of.pen as number))
  if (pens.size === 0) return [...entities]
  return entities.flatMap((e) => {
    const m = /^pen:(\d+):(?:fence|moat):/.exec(e.key)
    if (m === null || e.length === null || !pens.has(Number(m[1]))) return e.asset.startsWith('ground.') || !inHisWay(level, { x: e.at.x, z: e.at.z }) ? [e] : []
    const x = exact.cos(e.facing) * (e.length / 2), z = -exact.sin(e.facing) * (e.length / 2)
    const left = besideGates(level, Number(m[1]) as never, { x: e.at.x - x, z: e.at.z - z }, { x: e.at.x + x, z: e.at.z + z })
    return left.length === 1 && Math.abs(distance(left[0]![0], left[0]![1]) - e.length) < 1e-3 ? [e] : left.map(([a, b], i) => {
      // What goes on to a gateway's pier leaves the fence's own line.
      const long = distance(a, b), on = ((b.x - a.x) * x + (b.z - a.z) * z) / Math.max(1e-6, long * (e.length! / 2)), facing = Math.abs(on) > 0.999 ? e.facing : exact.atan2(-(b.z - a.z), b.x - a.x)
      return { ...e, key: `${e.key}:glass${i}`, at: v3((a.x + b.x) / 2, e.at.y, (a.z + b.z) / 2), facing, length: long }
    })
  })
}
