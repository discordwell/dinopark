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
import { rayHit, type Collider } from '../geom/shapes.ts'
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
 */
export function approaches(level: BreachLevel): readonly Approach[] {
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
      const walk = near === null ? 0 : clearTo(line, near, to.at) ? straight : costFrom(line, fieldTo(line, to.at, 1), near)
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
    for (const a of approaches(out)) if (hidden(a)) for (const id of groundBaysAcross(out, a.near!, a.to.at)) bays.add(id)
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
