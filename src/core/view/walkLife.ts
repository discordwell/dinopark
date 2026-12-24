/**
 * The day's life beside the public walks (art/crowd's 'The ice cream walk', art/left's 'What the day left behind',
 * docs/art/looks/brochure.md): the belongings on their benches, and the flower beds, flags, parasols, bins, ice cream
 * kiosks and Pip signs along the paving. One layout for both looks, laid run after run with one set of reservations,
 * so the night finds the same benches.
 *
 * Ruling S (R212, 2026-12-21): the rules give the night's kiosks, parasols, flags and Pip signs bodies
 * (src/core/breach/bodies.ts), so where they stand is the rules' to know. The layout was art's (src/assets/looks/brochure
 * walk.ts and left.ts, src/game/builder/walkLife.ts); it lives here, in exact steps (src/core/geom/exactMath.ts), and
 * those files take it from here. On the 66 parks the checks use it lays the day and the night to the bit as art's did.
 */
import { assetSpec } from '../../contract/asset-names.ts'
import type { Look } from '../../contract/assets.ts'
import type { Disc, EntityView, MeadowView, Vec3 } from '../../contract/view.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { DRESSING, LEFT_NIGHT } from '../data/look.ts'
import { NIGHT_BODIES, RELAY_PAD } from '../data/level.ts'
import * as exact from '../geom/exactMath.ts'

// ---------------------------------------------------------------- the stops (art/crowd, walk.ts)

const stops = [
  'prop.flowerbed', 'prop.flags', 'prop.parasol', 'prop.bin', 'prop.ices',
  'prop.sign.pip', 'prop.flowerbed', 'prop.parasol', 'prop.flags', 'prop.bin',
] as const
const stopGaps = [11, 14, 9, 8, 13, 10, 16]

// Keep the larger builder footprint free on foot too. A single disc
// including roof and fringe fits in the 8 m strip beside a public walk.
function planSize(asset: EntityView['asset']): number {
  switch (asset) {
    case 'prop.ices': case 'prop.parasol': return 1.24
    case 'prop.bin': return 1.33
    case 'prop.flags': case 'prop.flowerbed': case 'prop.sign.pip': return 1.45
    default: return 1
  }
}

/** Disc enclosing the complete footprint even during flutter. */
export function walkRadius(asset: EntityView['asset']): number {
  const [w, , d] = assetSpec(asset).size
  return exact.hypot2(w, d) * planSize(asset) / 2
}

const distance = (a: Vec2, b: Vec2): number => exact.hypot2(a.x - b.x, a.z - b.z)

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
    return exact.hypot2(p.x - a.x - dx * t, p.z - a.z - dz * t) >= margin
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
        const facing = exact.atan2(-s * dz, s * dx)
        out.push({
          key: ['walk', key, n, asset, at.x, at.y, at.z, facing].join(':'), asset, at, facing,
          variant: 0, tint: 'none', length: null, scale: look === 'builder' ? planSize(asset) : 1,
          clip: flying ? 'flutter' : null, clipTime: flying ? (n % 5) * .4 : 0,
        })
        occupied.push({ at, radius })
        gap = stopGaps[n % stopGaps.length]!
        break
      }
      next += gap
    }
    next -= length
    remaining -= length
  }
  return out
}

// ---------------------------------------------------------------- what the day left (art/left, left.ts)

// Along a public walk, metres between parties. The odd number of gaps
// keeps a particular souvenir from always appearing at the same interval.
const partyGaps = [31, 42, 26, 37, 28]
const order = [0, 1, 4, 2, 3, 5]

/** One ordered, dry, 8 m walk in world metres. Y is the paving surface.
 * Give each stretch a stable key and the same clearance test in both looks.
 * Always test BOTH footprints so a rejected bench cannot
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
    const length = exact.hypot2(b.x - a.x, b.z - a.z)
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
        occupied.some(p => exact.hypot2(p.x - edge.x, p.z - edge.z) < 6)) {
        next += 4
        continue
      }
      occupied.push(edge)
      const base = {
        tint: 'none', length: null, scale: 1, clip: null, clipTime: 0,
        facing: exact.atan2(-side * z, side * x),
      } as const
      const id = 'left:' + key + ':' + count
      if (variant !== 0) pieces.push({ ...base, asset: 'prop.bench', variant: 1, key: id + ':seat', at: edge })
      pieces.push({
        ...base, key: id, asset: 'prop.left', variant,
        at: night ? drop : variant === 0 ? at(side * 3) : at(side * 3.34, .484),
        facing: night ? exact.atan2(-x, -z) + side * .5 - .12 : base.facing,
      })
      next += partyGaps[n % partyGaps.length]!
      count++
    }
    next -= length
  }
  return pieces
}

// ---------------------------------------------------------------- both, run after run (src/game/builder/walkLife.ts)

interface Site {
  readonly width: number
  readonly height: number
  readonly cellWorldMetres: number
}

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
  const touches = (at: Vec3, radius: number, d: Disc) => {
    const dx = at.x - d.x, dz = at.z - d.z, by = d.r + radius
    return Math.abs(dx) < by && Math.abs(dz) < by && exact.hypot2(dx, dz) < by
  }
  return (at, radius) => {
    if (at.x - radius < 0 || at.z - radius < 0 || at.x + radius > site.width * m || at.z + radius > site.height * m) return false
    const home = Math.floor(at.z / m) * site.width + Math.floor(at.x / m)
    for (let j = Math.floor((at.z - radius) / m); j <= Math.floor((at.z + radius) / m); j++) {
      for (let i = Math.floor((at.x - radius) / m); i <= Math.floor((at.x + radius) / m); i++) {
        // The disc reaches into this cell only if the cell's nearest point is inside it.
        const nx = Math.max(i * m, Math.min(at.x, (i + 1) * m))
        const nz = Math.max(j * m, Math.min(at.z, (j + 1) * m))
        if (exact.hypot2(at.x - nx, at.z - nz) >= radius - 1e-6) continue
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
    // The builder's flags keep their `flutter` clip: the plan swings them in a batch of their own (flutter.ts).
    day.push(...seats, ...stops)
    night.push(...fallen, ...after)
  }
  return { day, night }
}

// ---------------------------------------------------------------- as the night leaves it (src/game/scene/walkNight.ts)

/** The pieces of the walk's life that have bodies at night (R212, src/core/breach/bodies.ts). */
const BODIED: ReadonlySet<string> = new Set(['prop.ices', 'prop.parasol', 'prop.flags', 'prop.sign.pip'])

/** The walk's life at night (SceneryView.life): the pieces that stand, and the banners a standing kiosk takes down. */
export interface NightLife {
  /** The night's walk pieces that stand, keyed as the day laid them. */
  readonly laid: readonly EntityView[]
  /** The keys of the scenery's banner posts that come down beside a standing kiosk. */
  readonly down: readonly string[]
}

/**
 * The night's walk pieces as the night leaves them, from the scenery that stands (`given`): a piece that would stand
 * in a fixture only the night has (within LEFT_NIGHT.clearMetres of it) is left out, never moved, so the layout stays
 * the day's. A kiosk at night is lit (prop.ices casts its own pool), so a banner post the survey put up within
 * `DRESSING.banner.clearOfPool` of a standing kiosk comes down and the kiosk stays: round nine's debt, the survey
 * (dressing.ts bannerPosts) never sees the walk's kiosks. `boxes`: the jobs' boxes, which the night draws each frame
 * and so are not among `given` (R212: on sprawling a Pip sign stood in job 0's case, and its body would have closed it);
 * a piece with a body keeps its whole footprint off a box's pad.
 *
 * Map night round four (the coordinating session's ruling O, R208): and none where `keepOut` holds (in front of the town
 * gate's names under the map's night, src/core/breach/wayBodies.ts beforeTheGatesName), where bunting and its two
 * swallowtails stood 7 m before the lintel's name on compact and exposed. Left out here, not where the night is drawn,
 * so what R212 gives a body is what the night draws.
 */
export function nightLife(site: Site, meadow: MeadowView, given: readonly EntityView[], boxes: readonly Vec2[], keepOut: (p: Vec2, e: EntityView) => boolean = () => false): NightLife {
  const life = walkLife(site, meadow)
  const isFixture = (e: EntityView) => !e.asset.startsWith('ground.') && !e.asset.startsWith('plant.') && !e.asset.startsWith('tile.') && !e.asset.startsWith('fence.')
  const isBanner = (e: EntityView) => e.key.startsWith('banner:')
  const clearOf = (fixtures: readonly Vec2[]) => (p: EntityView) => fixtures.every((e) => exact.hypot2(e.x - p.at.x, e.z - p.at.z) > LEFT_NIGHT.clearMetres)
  const at = (e: EntityView): Vec2 => ({ x: e.at.x, z: e.at.z })
  // The kiosks that stand clear of every fixture but the banners, each a pool of its own.
  const kiosks = life.night.filter((e) => e.asset === 'prop.ices').filter(clearOf([...given.filter((e) => isFixture(e) && !isBanner(e)).map(at), ...boxes]))
  const down = given.filter((e) => isBanner(e) && kiosks.some((k) => exact.hypot2(k.at.x - e.at.x, k.at.z - e.at.z) < DRESSING.banner.clearOfPool)).map((e) => e.key)
  const gone = new Set(down)
  // R212: a piece with a body keeps its whole footprint off a job's pad (RELAY_PAD.clearMetres round the box), as the
  // pad promises; it stood up to 0.05 m from a box on the 63 way parks.
  const offPads = (e: EntityView): boolean => {
    if (!NIGHT_BODIES.on || !BODIED.has(e.asset)) return true
    const [w, , d] = assetSpec(e.asset).size
    return boxes.every((b) => exact.hypot2(b.x - e.at.x, b.z - e.at.z) > RELAY_PAD.clearMetres + exact.hypot2(w, d) / 2)
  }
  // R212: nor through an exhibit sign's board, which has a body too (a kiosk stood through one on optimiser 59 once the
  // sign stood off the walk's line, geometry.ts exhibitSignSpot).
  const signs = given.filter((e) => e.asset === 'prop.sign.exhibit')
  const offSigns = (e: EntityView): boolean => {
    if (!NIGHT_BODIES.on || !BODIED.has(e.asset)) return true
    const [w, , d] = assetSpec(e.asset).size
    return signs.every((g) => exact.hypot2(g.at.x - e.at.x, g.at.z - e.at.z) > NIGHT_BODIES.exhibit.half + exact.hypot2(w, d) / 2)
  }
  const laid = life.night.filter(clearOf([...given.filter((e) => isFixture(e) && !gone.has(e.key)).map(at), ...boxes])).filter(offPads).filter(offSigns).filter((e) => !keepOut(at(e), e))
  return { laid, down }
}
