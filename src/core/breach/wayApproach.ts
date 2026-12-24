/**
 * lane/way, 2026-12-19 (Addendum 30 (2), the brief's step 2 (d); night-local-9: 5.5 minutes to find the one stair to the
 * pad, "The helicopter sign floats over black water"; his side: "the gate must not repeat it: a thing reached by one
 * hidden approach"): how a walker who heads for a place by the map's straight line comes to it, and the cut's mend.
 *
 * For every place the night sends you to (the airstrip's radio, the town's gate, each ringed job's lever, each weapon
 * station) and every place you might set out from (the checkpoint and each of the others), the walker goes along the
 * straight line from there. Where something stops it before it is near, it has met a thing it sees (a fence, a
 * building) and goes round, and comes in again from another side: that approach is not the place's. Where it comes
 * unstopped to WAY_APPROACH.nearMetres off (where the night's fog lets it see the place, MAP_LIE.findMetres), it walks
 * the rest from there, and the approach is hidden when that rest is longer than WAY_APPROACH.mostRatio times the straight
 * metres left (and WAY_APPROACH.leastMetres longer): the place is in sight and reached only round the back.
 *
 * The mend (`mendApproaches`, under the map's night only): where a bay of a ground's fence stands across a hidden
 * approach's last metres, the cut builds a gate in it, as a ground's front and back gates stand (`groundFence:<ground>:
 * gate:<outside cell>:a|b`, LEVEL_WORLD.gateWidth apart): a second way in, part of the park as built, so the pristine
 * paper may draw it (08 section 2.4: "no broken fences") (WayLevel.opened; MapNightView.ways).
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { WayLevel } from '../../contract/way.ts'
import { WAY_APPROACH } from '../data/mapNight.ts'
import { costFrom, fieldTo } from './way.ts'
import { doorRelaysOf } from './power.ts'
import { beforeBodies } from './bodies.ts'
import { cellCentreWorld } from '../ids.ts'
import { distance, sub, type Vec2 } from '../geom/vec2.ts'
import { levelColliders, levelNav } from '../../level/geometry.ts'
import { cellOf } from '../geom/grid.ts'
import { collidersIn } from '../geom/colliders.ts'
import { rayHit, signedDistance, type Collider } from '../geom/shapes.ts'
import { PLAYER } from '../data/breach.ts'
import { LEVEL_WORLD } from '../data/level.ts'
import * as exact from '../geom/exactMath.ts'

export interface WayPlace {
  readonly kind: 'airfield' | 'town' | 'job' | 'station' | 'checkpoint'
  readonly at: Vec2
}

export interface Approach {
  readonly to: WayPlace
  readonly from: WayPlace
  /** Where the walker on the straight line came near, unstopped; null where something stopped it first. */
  readonly near: Vec2 | null
  readonly straight: number
  /** Metres it walks from `near` to the place (the straight metres where nothing stands between); Infinity where no walk joins them. */
  readonly walk: number
}

/** The places the map's night sends you to: the airstrip's radio, the town's gate, each ringed job, each weapon station. */
export function wayPlaces(level: BreachLevel): readonly WayPlace[] {
  const way = level.way
  if (way === undefined) return []
  const m = level.cellWorldMetres
  const jobs = doorRelaysOf(level).flatMap((id) => level.relays.filter((r) => r.id === id).map((r) => ({ kind: 'job' as const, at: r.box })))
  const stations = level.stations.filter((s) => s.cell !== level.strongpoint && s.rounds > 0).map((s) => ({ kind: 'station' as const, at: cellCentreWorld(s.cell, m) }))
  return [{ kind: 'airfield', at: way.airfield.radio }, { kind: 'town', at: way.town.at }, ...jobs, ...stations]
}

function walkable(level: BreachLevel, p: Vec2): boolean {
  const nav = levelNav(level)
  const { i, j } = cellOf(nav, p)
  return i >= 0 && j >= 0 && i < nav.cols && j < nav.rows && nav.blocked[j * nav.cols + i] === 0
}

const STEP_METRES = 0.5

/** Points from `from` toward `to` every STEP_METRES, each with the metres left to `to`. */
function* along(from: Vec2, to: Vec2): Generator<{ readonly p: Vec2; readonly left: number }> {
  const whole = distance(from, to)
  if (whole < 1e-9) return
  for (let d = 0; d <= whole; d += STEP_METRES) yield { p: { x: from.x + ((to.x - from.x) * d) / whole, z: from.z + ((to.z - from.z) * d) / whole }, left: whole - d }
}

/**
 * Where a walker going straight from `from` toward `to` first comes within `near` metres of it, every step on open
 * ground once it has left where it starts (a lever's case, a station's walls); null where something stops it first.
 */
function comesNear(level: BreachLevel, from: Vec2, to: Vec2, near: number): Vec2 | null {
  let out = true
  for (const { p, left } of along(from, to)) {
    const open = walkable(level, p)
    if (out && open) out = false
    else if (!out && !open) return null
    if (!out && left <= near) return p
  }
  return null
}

/** Whether the straight line from `near` reaches within WAY_APPROACH.reachMetres of `to` on open ground. */
const clearTo = (level: BreachLevel, near: Vec2, to: Vec2): boolean => {
  for (const { p, left } of along(near, to)) {
    if (left <= WAY_APPROACH.reachMetres) return true
    if (!walkable(level, p)) return false
  }
  return true
}

/**
 * Every approach to every place, from the checkpoint and from each other place. R212 (ruling S): what this measures is the
 * park's layout (a fence or a building that sends you round the back), and the night's bodies are not that: the walker on
 * the straight line steps round a kiosk, a parasol's table, a post or a palm and goes on, and a station is reached by its
 * open front once you are at it. So both the line and the walk from where it came near are read on the level as it stood
 * before them (beforeBodies); src/core/breach/bodiesReach.test.ts holds that the bodies cut no place off. (With the walk
 * read round them, careful 70's station, 56.8 m round for 29.6 straight before, came to 61.3, past twice the straight.)
 * `asks`: only of these that come near and find something in the way is it worked out how far round it is.
 */
export function approaches(level: BreachLevel, asks: (near: Vec2, to: Vec2) => boolean = () => true): readonly Approach[] {
  const way = level.way
  if (way === undefined) return []
  const places = wayPlaces(level)
  const froms: readonly WayPlace[] = [{ kind: 'checkpoint', at: way.checkpoint.desk }, ...places]
  const out: Approach[] = []
  const line = beforeBodies(level)
  for (const to of places) {
    for (const from of froms) {
      if (from === to || distance(from.at, to.at) < 1e-6) continue
      const near = comesNear(line, from.at, to.at, WAY_APPROACH.nearMetres)
      const straight = near === null ? 0 : distance(near, to.at)
      const clear = near === null || clearTo(line, near, to.at)
      if (!clear && !asks(near, to.at)) continue
      const walk = near === null ? 0 : clear ? straight : costFrom(line, fieldTo(line, to.at, 1), near)
      out.push({ to, from, near, straight, walk })
    }
  }
  return out
}

/** An approach is hidden when the walk from near is longer than WAY_APPROACH.mostRatio times the straight metres and WAY_APPROACH.leastMetres longer. */
export const hidden = (a: Approach): boolean => a.near !== null && a.walk > a.straight * WAY_APPROACH.mostRatio && a.walk - a.straight > WAY_APPROACH.leastMetres

/** The bays of a ground's fence the segment from `a` to `b` crosses. */
function groundBaysAcross(level: BreachLevel, a: Vec2, b: Vec2): readonly string[] {
  const span = { min: { x: Math.min(a.x, b.x), z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), z: Math.max(a.z, b.z) } }
  return collidersIn(levelColliders(level), span, (c) => c.id.startsWith('groundFence:') && !/^groundFence:\d+:gate:/.test(c.id))
    .filter((c) => rayHit(c.shape, a, sub(b, a), 1) !== null)
    .map((c) => c.id)
}

/** A ground's fence bay as a gate: its two leaves either side of a LEVEL_WORLD.gateWidth gap, named as the cut names a ground's gates. */
function gateIn(c: Collider): Collider[] {
  const parts = /^groundFence:(\d+):(\d+):(\d+)$/.exec(c.id)
  if (parts === null || c.shape.kind !== 'wall') return [c]
  const { a, b } = c.shape
  const len = exact.hypot2(b.x - a.x, b.z - a.z)
  const t = Math.max(0, (len - LEVEL_WORLD.gateWidth) / 2 / len)
  const id = `groundFence:${parts[1]}:gate:${parts[3]}`
  return [
    { ...c, id: `${id}:a`, shape: { ...c.shape, a, b: { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t } } },
    { ...c, id: `${id}:b`, shape: { ...c.shape, a: { x: b.x - (b.x - a.x) * t, z: b.z - (b.z - a.z) * t }, b } },
  ]
}

/**
 * Under the map's night: the level with a gate built in each bay of a ground's fence that stands across a hidden
 * approach's last metres (from where the walker came near to the place), until no approach is hidden that such a bay
 * closes, at most WAY_APPROACH.mendPasses times over. Returns the level as it was when nothing is hidden.
 */
export function mendApproaches(level: BreachLevel & { readonly way: WayLevel }): BreachLevel & { readonly way: WayLevel } {
  let out = level
  for (let pass = 0; pass < WAY_APPROACH.mendPasses; pass++) {
    const bays = new Set<string>()
    for (const a of approaches(out, (near, to) => groundBaysAcross(out, near, to).length > 0)) if (hidden(a)) for (const id of groundBaysAcross(out, a.near!, a.to.at)) bays.add(id)
    const colliders = out.geometry.colliders
    const gated = colliders.filter((c) => bays.has(c.id) && c.shape.kind === 'wall' && gateIn(c).length === 2)
    if (gated.length === 0) break
    const opened = gated.map((c) => {
      const w = c.shape as Extract<Collider['shape'], { kind: 'wall' }>
      return { id: c.id, at: { x: (w.a.x + w.b.x) / 2, z: (w.a.z + w.b.z) / 2 } }
    })
    const ids = new Set(gated.map((c) => c.id))
    out = { ...out, geometry: { ...out.geometry, colliders: colliders.flatMap((c) => (ids.has(c.id) ? gateIn(c) : [c])) }, way: { ...out.way, opened: [...(out.way.opened ?? []), ...opened] } }
  }
  return out
}

/** A piece of a ground's fence on one straight line: its ground, its id, its ends along the line, and its outside cell. */
interface FencePiece {
  readonly ground: number
  readonly c: Collider
  readonly lo: number
  readonly hi: number
  readonly outside: string
}

/** A ground's fence's pieces by line: along X (`z` fixed) or along Z (`x` fixed), with the side its outside faces (+1, -1). */
function fenceLines(level: BreachLevel): Map<string, { readonly ground: number; readonly alongX: boolean; readonly at: number; readonly out: number; readonly pieces: FencePiece[] }> {
  const m = level.cellWorldMetres
  const lines = new Map<string, { ground: number; alongX: boolean; at: number; out: number; pieces: FencePiece[] }>()
  for (const c of level.geometry.colliders) {
    const bay = /^groundFence:(\d+):(\d+):(\d+|edge)$/.exec(c.id)
    const leaf = /^groundFence:(\d+):gate:(\d+):[ab]$/.exec(c.id)
    if ((bay === null && leaf === null) || c.shape.kind !== 'wall') continue
    const { a, b } = c.shape
    const alongX = Math.abs(b.x - a.x) >= Math.abs(b.z - a.z)
    const at = alongX ? a.z : a.x
    // The outside: away from the bay's own cell, toward a gate's outside cell.
    const cell = Number(bay !== null ? bay[2] : leaf![2])
    const middle = cellCentreWorld(cell as never, m)
    const side = Math.sign((alongX ? middle.z : middle.x) - at)
    const out = bay !== null ? -side : side
    const ground = Number((bay ?? leaf)![1])
    const key = `${ground}:${alongX ? 'x' : 'z'}:${at}:${out}`
    const line = lines.get(key) ?? { ground, alongX, at, out, pieces: [] }
    const [u, v] = alongX ? [a.x, b.x] : [a.z, b.z]
    line.pieces.push({ ground, c, lo: Math.min(u, v), hi: Math.max(u, v), outside: bay !== null ? bay[3]! : leaf![2]! })
    lines.set(key, line)
  }
  return lines
}

/**
 * R214 (the coordinating session's, 2026-12-21): under the map's night, a ground's way out where a walker inside comes to
 * its fence on the way to a ringed place (`places`). A walker heading for a place slides along the fence it presses to the
 * point of that straight run nearest the place, and stays there unless a way through is beside it
 * (src/core/testing/headlong.ts). So each run of a ground's fence with a place on its outside, whose point nearest the
 * place is neither within WAY_APPROACH.waysOut.nearMetres of a gap along the run nor the run's open end, has a gate built
 * in the bay there, its gap as near that point as leaves of waysOut.leafMetres allow (`groundFence:<ground>:gate:<outside
 * cell>:a|b`, as the cut names a ground's gates), recorded with the approaches' gates (WayLevel.opened). The site's edge
 * is not gated (the site's own edge stands behind it).
 */
export function groundWaysOut(level: BreachLevel & { readonly way: WayLevel }, places: readonly Vec2[]): BreachLevel & { readonly way: WayLevel } {
  if (!WAY_APPROACH.waysOut.on) return level
  const { nearMetres, leafMetres } = WAY_APPROACH.waysOut
  const width = LEVEL_WORLD.gateWidth
  let out = level
  // A gate's id names its outside cell: two bays of a ground round one outside cell (a notch) take one gate between them.
  const gateId = (c: Collider): string => `${c.id.replace(/^(groundFence:\d+):\d+:(\d+)$/, '$1:gate:$2')}:a`
  const taken = new Set(level.geometry.colliders.filter((c) => /^groundFence:\d+:gate:/.test(c.id)).map((c) => c.id.replace(/:b$/, ':a')))
  for (const place of places) {
    const laid = out
    const lines = fenceLines(out)
    const gates: { bay: Collider; centre: number; alongX: boolean }[] = []
    for (const line of lines.values()) {
      // The place on the run's outside.
      if (Math.sign((line.alongX ? place.z : place.x) - line.at) !== line.out) continue
      const pieces = [...line.pieces].sort((p, q) => p.lo - q.lo)
      const foot = line.alongX ? place.x : place.z
      // The runs: pieces end to end; a gap between two is a way through.
      const runs: FencePiece[][] = []
      for (const p of pieces) {
        const last = runs[runs.length - 1]
        if (last !== undefined && p.lo <= last[last.length - 1]!.hi + 1e-6) last.push(p)
        else runs.push([p])
      }
      for (const run of runs) {
        const lo = run[0]!.lo
        const hi = run[run.length - 1]!.hi
        const rest = Math.max(lo, Math.min(hi, foot))
        // An end of the run with no fence of the same ground across it there is open: the walker slides off it.
        const end = rest === lo ? lo : rest === hi ? hi : null
        if (end !== null && !cornerAt(lines, line.ground, line.alongX, line.at, end)) continue
        // A gap along the line within nearMetres of where the walker comes to rest.
        const gapNear = runs.some((r) => r !== run && (Math.abs(r[0]!.lo - rest) <= nearMetres || Math.abs(r[r.length - 1]!.hi - rest) <= nearMetres))
        if (gapNear) continue
        // The gap nearest that point, in a bay of the run, with open ground either side of it all across.
        const at = (u: number, off: number): Vec2 => (line.alongX ? { x: u, z: line.at + off * line.out } : { x: line.at + off * line.out, z: u })
        // Nothing else stands on the line across the gap (a pen's fence along the ground's: careful 10), and open ground lies either side.
        const shut = (centre: number, bay: Collider): boolean => {
          const r = width / 2 + PLAYER.radius
          const middle = at(centre, 0)
          const near = collidersIn(levelColliders(laid), { min: { x: middle.x - r, z: middle.z - r }, max: { x: middle.x + r, z: middle.z + r } }, (c) => c.blocksMove && c.id !== bay.id)
          return [-2, -1, 0, 1, 2].some((k) => near.some((c) => signedDistance(c.shape, at(centre + k, 0)).distance < PLAYER.radius))
        }
        const clear = (centre: number, bay: Collider): boolean => !shut(centre, bay) && [-1, 0, 1].every((k) => [-1.5, 1.5].every((off) => walkable(laid, at(centre + (k * width) / 3, off))))
        const spots = run.flatMap((p) => {
          if (!/^groundFence:\d+:\d+:\d+$/.test(p.c.id) || p.hi - p.lo < width + 2 * leafMetres || taken.has(gateId(p.c))) return []
          const lo = p.lo + leafMetres + width / 2
          const hi = p.hi - leafMetres - width / 2
          const best = Math.max(lo, Math.min(hi, rest))
          // From the nearest, a metre at a time either way along the bay.
          const tries = [best, ...Array.from({ length: Math.ceil(hi - lo) }, (_, i) => [best + i + 1, best - i - 1]).flat()].filter((u) => u >= lo - 1e-6 && u <= hi + 1e-6)
          const centre = tries.find((u) => clear(u, p.c))
          return centre === undefined ? [] : [{ p, centre }]
        }).sort((x, y) => Math.abs(x.centre - rest) - Math.abs(y.centre - rest))
        const spot = spots[0]
        if (spot === undefined) continue
        taken.add(gateId(spot.p.c))
        gates.push({ bay: spot.p.c, centre: spot.centre, alongX: line.alongX })
      }
    }
    if (gates.length === 0) continue
    const ids = new Set(gates.map((g) => g.bay.id))
    const opened = gates.map((g) => {
      const w = g.bay.shape as Extract<Collider['shape'], { kind: 'wall' }>
      return { id: g.bay.id, at: g.alongX ? { x: g.centre, z: w.a.z } : { x: w.a.x, z: g.centre } }
    })
    const built = (c: Collider): Collider[] => {
      const g = gates.find((x) => x.bay.id === c.id)!
      return gateAt(c, g.centre, g.alongX)
    }
    out = { ...out, geometry: { ...out.geometry, colliders: out.geometry.colliders.flatMap((c) => (ids.has(c.id) ? built(c) : [c])) }, way: { ...out.way, opened: [...(out.way.opened ?? []), ...opened] } }
  }
  return out
}

/** Whether a piece of the same ground's fence across the line (the other way) has an end at `end` on it. */
function cornerAt(lines: ReturnType<typeof fenceLines>, ground: number, alongX: boolean, at: number, end: number): boolean {
  for (const line of lines.values()) {
    if (line.ground !== ground || line.alongX === alongX) continue
    if (Math.abs(line.at - end) > 1e-6) continue
    if (line.pieces.some((p) => Math.abs(p.lo - at) < 1e-6 || Math.abs(p.hi - at) < 1e-6 || (p.lo < at && at < p.hi))) return true
  }
  return false
}

/** A ground's fence bay as a gate whose gap is centred `centre` along its line: its two leaves, named as `gateIn` names them. */
function gateAt(c: Collider, centre: number, alongX: boolean): Collider[] {
  const parts = /^groundFence:(\d+):(\d+):(\d+)$/.exec(c.id)
  if (parts === null || c.shape.kind !== 'wall') return [c]
  const { a, b } = c.shape
  const half = LEVEL_WORLD.gateWidth / 2
  const lo = alongX ? Math.min(a.x, b.x) : Math.min(a.z, b.z)
  const hi = alongX ? Math.max(a.x, b.x) : Math.max(a.z, b.z)
  const at = (u: number): Vec2 => (alongX ? { x: u, z: a.z } : { x: a.x, z: u })
  const id = `groundFence:${parts[1]}:gate:${parts[3]}`
  return [
    { ...c, id: `${id}:a`, shape: { ...c.shape, a: at(lo), b: at(centre - half) } },
    { ...c, id: `${id}:b`, shape: { ...c.shape, a: at(centre + half), b: at(hi) } },
  ]
}

/** How a walker leaving the checkpoint on the straight line toward a first ring fares (round three, step 4). */
export interface Leaving {
  readonly to: WayPlace
  /** Metres along the straight line before something stops it; null where it comes near unstopped. */
  readonly stoppedAfter: number | null
  /** What stopped it: water, or anything else (a fence, a wall, a building). */
  readonly by: 'water' | 'other' | null
  /** Straight metres from the checkpoint's back to the place, and the walk there. */
  readonly straight: number
  readonly walk: number
}

/**
 * Round three, step 4 (round two on exposed: the straight line to a ring ran into water three times): from where control
 * comes back at the checkpoint (WayLevel.checkpoint.back, else the booth), the straight line toward each first ring (the
 * airstrip's radio, the town's gate): where something stops it first, and whether that is water.
 */
export function leavings(level: BreachLevel): readonly Leaving[] {
  const way = level.way
  if (way === undefined) return []
  const from = way.checkpoint.back?.at ?? way.checkpoint.desk
  // R212: a body of the night's (a post, a palm, a kiosk, a station's walls) is stepped round, as `approaches` reads it.
  const set = levelColliders(beforeBodies(level))
  const firsts: readonly WayPlace[] = [{ kind: 'airfield', at: way.airfield.radio }, { kind: 'town', at: way.town.at }]
  return firsts.map((to) => {
    const straight = distance(from, to.at)
    const ray = sub(to.at, from)
    const span = { min: { x: Math.min(from.x, to.at.x), z: Math.min(from.z, to.at.z) }, max: { x: Math.max(from.x, to.at.x), z: Math.max(from.z, to.at.z) } }
    let first: { t: number; id: string } | null = null
    for (const c of collidersIn(set, span, (c) => c.blocksMove)) {
      const t = rayHit(c.shape, from, ray, 1)
      if (t !== null && (first === null || t < first.t)) first = { t, id: c.id }
    }
    // Stopped only before it is near (where the fog lets it see the place, as `comesNear`).
    const stop = first !== null && first.t * straight < straight - WAY_APPROACH.nearMetres ? first : null
    return { to, stoppedAfter: stop === null ? null : Math.round(stop.t * straight), by: stop === null ? null : stop.id.startsWith('water:') ? 'water' : 'other', straight, walk: costFrom(level, fieldTo(level, to.at, 1), from) }
  })
}
