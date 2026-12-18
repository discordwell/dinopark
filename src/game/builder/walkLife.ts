/**
 * The day's life beside the public walks (art/crowd's 'The ice cream walk', art/left's 'What the
 * day left behind', docs/art/looks/brochure.md): the belongings on their benches, and the flower
 * beds, flags, parasols, bins, ice cream kiosks and Pip signs along the paving. One layout for both
 * looks, laid run after run with one set of reservations, so the night finds the same benches.
 */
import { leftPieces } from '../../assets/looks/brochure/left.ts'
import { walkPieces, walkRadius } from '../../assets/looks/brochure/walk.ts'
import type { Disc, EntityView, MeadowView, Vec3 } from '../../contract/view.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'

interface Site {
  readonly width: number
  readonly height: number
  readonly cellWorldMetres: number
}

/** The walk's pieces, drawn instanced by asset and variant like the trees. */
export const WALK_LIFE_INSTANCED = ['prop.flowerbed', 'prop.flags', 'prop.parasol', 'prop.bin', 'prop.ices', 'prop.sign.pip', 'prop.left'] as const

/** What the walk carries by day (the builder, the console, the paper map) and at night (the breach). */
export interface WalkLife {
  readonly day: readonly EntityView[]
  readonly night: readonly EntityView[]
}

/**
 * Whether a disc may hold something laid beside the walk: on the site, over the meadow (or, for the
 * cell its middle stands in, the walk's own paving), clear of the junctions, stops and lamps, and of
 * everything laid before it.
 */
function clearance(site: Site, meadow: MeadowView, laid: readonly Disc[]): (at: Vec3, radius: number) => boolean {
  const m = site.cellWorldMetres
  const open = new Set<number>(meadow.clear)
  const paving = new Set<number>()
  for (const run of meadow.walks) for (const p of run.points) paving.add(Math.floor(p.z / m) * site.width + Math.floor(p.x / m))
  const touches = (at: Vec3, radius: number, d: Disc) => Math.hypot(at.x - d.x, at.z - d.z) < d.r + radius
  return (at, radius) => {
    if (at.x - radius < 0 || at.z - radius < 0 || at.x + radius > site.width * m || at.z + radius > site.height * m) return false
    const home = Math.floor(at.z / m) * site.width + Math.floor(at.x / m)
    for (let j = Math.floor((at.z - radius) / m); j <= Math.floor((at.z + radius) / m); j++) {
      for (let i = Math.floor((at.x - radius) / m); i <= Math.floor((at.x + radius) / m); i++) {
        // The disc reaches into this cell only if the cell's nearest point is inside it.
        const nx = Math.max(i * m, Math.min(at.x, (i + 1) * m))
        const nz = Math.max(j * m, Math.min(at.z, (j + 1) * m))
        if (Math.hypot(at.x - nx, at.z - nz) >= radius - 1e-6) continue
        const cell = j * site.width + i
        if (!open.has(cell) && !(cell === home && paving.has(cell))) return false
      }
    }
    return !meadow.keepFree.some((d) => touches(at, radius, d)) && !laid.some((d) => touches(at, radius, d))
  }
}

/** Lays every run in turn, as the handoff orders it: the day's benches first, then the night's fall, then the stops. */
export function walkLife(site: Site, meadow: MeadowView): WalkLife {
  const laid: Disc[] = []
  const clear = clearance(site, meadow, laid)
  const day: EntityView[] = []
  const night: EntityView[] = []
  let party = 0
  let stop = 0
  for (const { key, points } of meadow.walks) {
    const seats = leftPieces(key, points, 'builder', party, clear)
    const fallen = leftPieces(key, points, 'breach', party, clear)
    const stops = walkPieces(key, points, 'builder', clear, seats, stop)
    const after = walkPieces(key, points, 'breach', clear, seats, stop)
    party += seats.filter((e) => e.asset === 'prop.left').length
    stop += stops.length
    for (const e of [...stops, ...seats, ...fallen]) laid.push({ x: e.at.x, z: e.at.z, r: walkRadius(e.asset) })
    // The builder's flags stand still for now: their flutter wants a batch of its own (not drawn yet).
    day.push(...seats, ...stops.map((e) => (e.clip === 'flutter' ? { ...e, clip: null, clipTime: 0 } : e)))
    night.push(...fallen, ...after)
  }
  return { day, night }
}

/** The meadow's and the walk's own flowers and trees step aside for what the day laid beside the walk. */
export function besideLife(scatter: readonly EntityView[], life: readonly EntityView[]): EntityView[] {
  const room = PLAN_LOOK.walkLife.scatterClear
  return scatter.filter((s) => !life.some((e) => Math.hypot(s.at.x - e.at.x, s.at.z - e.at.z) < walkRadius(e.asset) + room))
}

/** A scatter piece: the walk's flowers and trees, or the island's meadow (art/land). */
export const isScatter = (e: EntityView): boolean => e.asset === 'plant.meadow' || (e.key.startsWith('walk:') && (e.key.includes(':flower:') || e.key.includes(':tree:')))
