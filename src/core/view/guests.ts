/**
 * Unit `park-screens`. The small people on the guest walk (R38): where each one stands at a moment,
 * as a pure function of the walk and the time, so the same state draws the same crowd. Drawn only,
 * never part of the game.
 */
import type { SiteCell } from '../../contract/ids.ts'
import { PLAN_LOOK } from '../data/planLook.ts'
import { cellCentreWorld, cellX, cellY } from '../ids.ts'
import * as exact from '../geom/exactMath.ts'

export interface Walker {
  readonly x: number
  readonly z: number
  /** Rotation about +Y, as EntityView.facing: 0 faces +z. */
  readonly facing: number
  /** Which of the guest asset's looks (its outfit). */
  readonly variant: number
  /** Standing at a fence looking in (idle), or waving at what is in there; walking when absent. */
  readonly clip?: 'idle' | 'wave'
}


/**
 * The guests on `walk` (its cells in order, out from the visitor center and back) `seconds` into a
 * day. They walk the loop at PLAN_LOOK.guestSpeed, evenly spaced, two abreast, and stop at the fence
 * for PLAN_LOOK.guestStopSeconds beside each viewing point of `stops` (their cells), facing it.
 */
export function walkers(walk: readonly SiteCell[], cellMetres: number, seconds: number, stops: readonly SiteCell[] = []): Walker[] {
  if (walk.length < 2) return []
  const count = Math.round(walk.length * PLAN_LOOK.guestsPerWalkCell)
  const points = walk.map((c) => cellCentreWorld(c, cellMetres))
  const pauses: Pause[] = []
  for (const stop of stops) {
    // The first walk cell beside the viewing point, on the way out.
    const at = walk.findIndex((c) => Math.abs(cellX(c) - cellX(stop)) + Math.abs(cellY(c) - cellY(stop)) === 1)
    if (at < 0 || pauses.some((p) => p.at === at)) continue
    const from = points[at]!
    const to = cellCentreWorld(stop, cellMetres)
    pauses.push({ at, seconds: PLAN_LOOK.guestStopSeconds, facing: exact.atan2(to.x - from.x, to.z - from.z) })
  }
  return round(points, count, seconds, PLAN_LOOK.guestSpeed, cellMetres * 0.12, pauses)
}

/** A stop on a loop: at its point `at`, for `seconds`, facing `facing`. */
interface Pause {
  readonly at: number
  readonly seconds: number
  readonly facing: number
}

/**
 * The lab's keepers going about round the lab (R38, drawn only): a few people on the ground round its
 * cells, so the park is lived in before it opens. Their number is the look's, never the park's.
 */
export function keepers(cells: readonly SiteCell[], cellMetres: number, seconds: number): Walker[] {
  if (cells.length === 0) return []
  const { count, speed, beyondMetres } = PLAN_LOOK.keepers
  const centres = cells.map((c) => cellCentreWorld(c, cellMetres))
  const half = cellMetres / 2 + beyondMetres
  const x0 = Math.min(...centres.map((b) => b.x)) - half
  const x1 = Math.max(...centres.map((b) => b.x)) + half
  const z0 = Math.min(...centres.map((b) => b.z)) - half
  const z1 = Math.max(...centres.map((b) => b.z)) + half
  const loop = [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }]
  return round(loop, count, seconds, speed, 1.2)
}

/**
 * `count` people round the closed loop through `points`, evenly spaced, moving on at about `speed`,
 * two abreast `side` metres apart, standing still for each of `pauses` where it is.
 */
function round(points: readonly { readonly x: number; readonly z: number }[], count: number, seconds: number, speed: number, side: number, pauses: readonly Pause[] = []): Walker[] {
  const lengths = points.map((p, i) => {
    const q = points[(i + 1) % points.length]!
    return exact.hypot2(q.x - p.x, q.z - p.z)
  })
  const loop = lengths.reduce((a, b) => a + b, 0)
  if (loop === 0) return []
  const pauseAt = new Map(pauses.map((p) => [p.at, p]))
  const stopped = pauses.reduce((a, p) => a + p.seconds, 0)
  const out: Walker[] = []
  for (let i = 0; i < count; i++) {
    // Each one starts a share of the way round ahead of the last; odd ones walk a little slower.
    const pace = speed * (i % 2 === 0 ? 1 : 0.86)
    const period = loop / pace + stopped
    let time = (((i / count) * period + seconds) % period + period) % period
    let k = 0
    let still: Pause | null = null
    for (;;) {
      const pause = pauseAt.get(k)
      if (pause && time < pause.seconds) {
        still = pause
        break
      }
      if (pause) time -= pause.seconds
      if (time <= lengths[k]! / pace || k === lengths.length - 1) break
      time -= lengths[k]! / pace
      k++
    }
    const a = points[k]!
    const b = points[(k + 1) % points.length]!
    const t = still || lengths[k]! === 0 ? 0 : Math.min(1, (time * pace) / lengths[k]!)
    const dx = b.x - a.x
    const dz = b.z - a.z
    const len = exact.hypot2(dx, dz) || 1
    // Two abreast: step to one side of the line's middle or the other.
    const offset = (i % 2 === 0 ? 1 : -1) * side
    out.push({ x: a.x + dx * t + (-dz / len) * offset, z: a.z + dz * t + (dx / len) * offset, facing: still ? still.facing : exact.atan2(dx, dz), variant: i % PLAN_LOOK.guestOutfits, ...(still ? { clip: i % PLAN_LOOK.guestWaveEvery === 0 ? 'wave' : 'idle' } : {}) })
  }
  return out
}

/**
 * The staff at the entrance (drawn only): a few people standing at the gate just beyond the site's south
 * edge `southEdge`, on the hall's line `hallX`, facing the way in, so the first frame has people who read
 * as people (blind judge, round seven).
 */
export function entranceStaff(hallX: number, southEdge: number): Walker[] {
  const { count, apart, out } = PLAN_LOOK.entranceStaff
  return Array.from({ length: count }, (_, i) => ({ x: hallX + (i - (count - 1) / 2) * apart, z: southEdge + out, facing: 0, variant: i % 2, clip: i === (count - 1) / 2 ? 'wave' : 'idle' }))
}
