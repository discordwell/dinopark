/**
 * Unit `breach-core`. 05 rule 6 (step 5): the lead. Round sixteen (stranger P, notes/play/breach-p: "thirteen minutes to
 * the first relay"; "the arrow took me to a rack when I was low, so maybe it points at whatever I need most, not at the
 * job"; "in neither night did the arrow take me round that ring in order"): the lead always names something the player
 * can act on now. The next job by the night's order (the band's tour, `doorRelaysOf`), going on round from the last
 * one pulled and passing over any the way cannot reach; a rack only once the rifle is dry
 * (`JOB.leadRackAtRounds`); home to the shelter once its door is open. The way there is the walkable way, and the lead
 * offers that way's next turn from where you stand, never the straight line (stranger K: "The edge-arrow points through
 * fences and water: a 45 s loop back to the same rope, a run into the sea"); it holds the way it chose round an
 * obstacle until the other is shorter by `JOB.leadHoldMetres` (`BreachState.leadHeld`).
 */
import type { BreachState } from '../../contract/breach.ts'
import type { RelayId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { AMMO, JOB, LEAD_WORLD, PLAYER, SHELTER_STAIR } from '../data/breach.ts'
import { NIGHT_BODIES } from '../data/level.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import { distance, lerp, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld, cellOfWorld } from '../ids.ts'
import { doorOpen, doorRelaysOf, rackAt } from './power.ts'
import { openingPoint } from './opening.ts'
import { OPENING_PLAN } from '../data/opening.ts'
import { levelColliders, levelNav } from '../../level/geometry.ts'
import { clearLine, costFrom, fieldTo, navCellCentre, nextPoint, warmField, wayCells } from './way.ts'

export interface Lead {
  /** The map at the door (and the rifle with it) until it is taken; then a job to pull, a rack to draw (only with the rifle dry), or the shelter's open door. */
  readonly kind: 'map' | 'job' | 'rack' | 'home'
  /** Where it happens: the map where it lies at the door, the job's lever, the station's cell middle, the shelter's cell middle. */
  readonly at: Vec2
  /** The job, when `kind` is 'job'. */
  readonly job?: RelayId
  /** The station, when `kind` is 'rack'. */
  readonly station?: SiteCell
  /** Where to head now: the next turn of the walkable way to `at` from where you stand (`at` itself when it is a straight walk). */
  readonly toward: Vec2
  /**
   * R157 (2): the park's path lamps that burn, the site cells with a lamp (a relay's `lamps`) that the way to `at` passes
   * through, nearest you first; every other path lamp is dark. Absent with `LEAD_WORLD` off: every lamp lit.
   */
  readonly lamps?: readonly SiteCell[]
  /**
   * R157 (2): where the way leaves the park's lit paths (a gap between barriers, the ground from a job's box to its
   * path), a lamp stands every `JOB.leadMarkMetres` of it for the night: these points, nearest you first. Absent with
   * `LEAD_WORLD` off.
   */
  readonly marks?: readonly Vec2[]
}

type Place = Omit<Lead, 'toward' | 'lamps' | 'marks'>

/** R157 (2): the lead's walking-cost field to a place: the walkable way, off squeezes while the way is shown in the world. */
const leadField = (level: BreachLevel, at: Vec2): Float32Array => fieldTo(level, at, JOB.leadOffWalkCost, [], LEAD_WORLD ? JOB.leadNarrow : undefined)

/**
 * Round twenty-two (the hitch: the first tick a place was led to built its field whole, 70 to 130 ms on one site): each
 * tick, opening included, `JOB.warmUnitsPerTick` of the work of the fields the lead will ask for, in the order it asks:
 * the map's, the jobs' in the night's order, home, then the racks'. The lead reads the same fields, so nothing it does
 * changes; it only finds them made.
 */
export function warmLead(level: BreachLevel): void {
  let units: number = JOB.warmUnitsPerTick
  const m = level.cellWorldMetres
  const places = [
    openingPoint(level, OPENING_PLAN.map),
    ...doorRelaysOf(level).flatMap((id) => level.relays.find((r) => r.id === id)?.box ?? []),
    stairFootOf(level),
    ...level.stations.filter((s) => s.cell !== level.strongpoint && s.rounds > 0).map((s) => cellCentreWorld(s.cell, m)),
  ]
  for (const at of places) {
    units = warmField(level, at, JOB.leadOffWalkCost, LEAD_WORLD ? JOB.leadNarrow : undefined, units)
    if (units <= 0) return
  }
}

const lampCellsMemo = new WeakMap<BreachLevel, ReadonlySet<SiteCell>>()

/** R157 (2): what is lit on the way from `from`, in the order it is walked. */
interface LitWay {
  readonly lamps: readonly SiteCell[]
  readonly marks: readonly Vec2[]
  /** Both, as points in the order they are walked to: a path lamp's cell middle, a mark itself. */
  readonly order: readonly Vec2[]
}

/**
 * R157 (2): the path lamps along the field's way from `from`, nearest first; and, where the way leaves the park's
 * lamp-lit paths (a gap, the ground between a box and its path), a mark every `JOB.leadMarkMetres` of it, where a lamp
 * stands for the night.
 */
function litWay(level: BreachLevel, field: Float32Array, from: Vec2): LitWay {
  let lit = lampCellsMemo.get(level)
  if (!lit) {
    lit = new Set(level.relays.flatMap((r) => r.lamps))
    lampCellsMemo.set(level, lit)
  }
  const lamps: SiteCell[] = []
  const marks: Vec2[] = []
  const order: Vec2[] = []
  // An off-path stretch is counted from its far end (the next path lamp, or the job), which the way reaches from
  // anywhere along it, so its marks stand for the night as you walk it (look's 11:07Z ask).
  let stretch: { at: Vec2; walked: number }[] = []
  const flush = (): void => {
    const end = stretch.at(-1)?.walked ?? 0
    // A thousandth of a metre so a sum of the same steps begun elsewhere falls in the same band.
    const band = (i: number): number => Math.floor((end - stretch[i]!.walked) / JOB.leadMarkMetres + 1e-3)
    for (let i = 1; i < stretch.length; i++) {
      if (band(i) < band(i - 1)) {
        marks.push(stretch[i]!.at)
        order.push(stretch[i]!.at)
      }
    }
    stretch = []
  }
  let walked = 0
  let last: Vec2 | null = null
  for (const k of wayCells(level, field, from)) {
    const at = navCellCentre(level, k)
    walked += last === null ? 0 : distance(last, at)
    last = at
    const cell = cellOfWorld(at, level.cellWorldMetres)
    if (cell !== null && lit.has(cell)) {
      stretch.push({ at, walked })
      flush()
      if (!lamps.includes(cell)) {
        lamps.push(cell)
        order.push(cellCentreWorld(cell, level.cellWorldMetres))
      }
      stretch.push({ at, walked })
      continue
    }
    stretch.push({ at, walked })
  }
  flush()
  return { lamps, marks, order }
}

/** R157 (2): the lit way of the lead from where you stand, in the order it is walked (a path lamp's cell middle, a mark); none with `LEAD_WORLD` off. */
export function litWayOf(level: BreachLevel, b: Seen): readonly Vec2[] {
  const lead = leadOf(level, b)
  if (lead === null || !LEAD_WORLD) return []
  return litWay(level, leadField(level, lead.at), b.player.at).order
}

const withLamps = (level: BreachLevel, lead: Omit<Lead, 'lamps' | 'marks'>, field: Float32Array, from: Vec2): Lead => {
  if (!LEAD_WORLD) return lead
  const { lamps, marks } = litWay(level, field, from)
  return { ...lead, lamps, marks }
}

/** A lead's place as `BreachState.leadHeld` names it. */
export const leadPlaceOf = (lead: Place): string => (lead.kind === 'job' ? `job:${lead.job}` : lead.kind === 'rack' ? `rack:${lead.station}` : lead.kind)

type Seen = Pick<BreachState, 'phase' | 'player' | 'relaysOn' | 'rounds' | 'racksTaken' | 'racksLeft'> & Partial<Pick<BreachState, 'pulls' | 'leadHeld' | 'opening'>>

/**
 * The lead from where you stand; null inside the opening until you are out of the door, and once the night has ended.
 * Round sixteen (the coordinator on the live site, 06:45Z: walked off from the door without E at the map, "for 78
 * seconds: bare fists, no rounds strip, no crosshair, no lead"): out of the door with the map not yet taken, the lead
 * is the map, from wherever you have wandered.
 */
export function leadOf(level: BreachLevel, b: Seen): Lead | null {
  if (b.opening?.beat === 'map') {
    const at = openingPoint(level, OPENING_PLAN.map)
    const field = leadField(level, at)
    return withLamps(level, { kind: 'map', at, toward: leadToward(level, field, b.player.at, at) }, field, b.player.at)
  }
  if (b.phase !== 'crossing' && b.phase !== 'atStrongpoint') return null
  const m = level.cellWorldMetres
  const reach = (place: Place): { place: Place; field: Float32Array; cost: number } | null => {
    const field = leadField(level, place.at)
    const cost = costFrom(level, field, b.player.at)
    return Number.isFinite(cost) ? { place, field, cost } : null
  }
  const held = b.leadHeld?.place
  /** The nearest by the way, keeping the one held unless another is shorter by `leadHoldMetres`. */
  const nearest = (places: readonly Place[]): { place: Place; field: Float32Array } | null => {
    const ways = places.flatMap((p) => reach(p) ?? [])
    const best = ways.reduce<(typeof ways)[number] | null>((a, w) => (a === null || w.cost < a.cost ? w : a), null)
    const kept = ways.find((w) => leadPlaceOf(w.place) === held)
    return kept !== undefined && best !== null && kept.cost <= best.cost + JOB.leadHoldMetres ? kept : best
  }
  const home: Place = { kind: 'home', at: stairFootOf(level) }
  const dry = b.rounds <= JOB.leadRackAtRounds && b.rounds < AMMO.doorRifle.holds
  const racks: Place[] = level.stations
    .filter((s) => s.cell !== level.strongpoint && rackAt(level, b, s.cell) > 0)
    .map((s) => ({ kind: 'rack', at: cellCentreWorld(s.cell, m), station: s.cell }))
  const to = doorOpen(level, b.relaysOn) ? reach(home) : ((dry ? nearest(racks) : null) ?? nextJob(level, b, reach) ?? reach(home))
  if (to === null) return null
  return withLamps(level, { ...to.place, toward: heldWay(level, b, to.place, to.field) }, to.field, b.player.at)
}

/**
 * Round twenty (look's 16:45Z name): where a walker must go to be taken out, the foot of the shelter's flight, inside its
 * open door: `SHELTER_STAIR.footMetres` from the shelter's middle toward the step its walls leave open.
 */
export function stairFootOf(level: BreachLevel): Vec2 {
  const m = level.cellWorldMetres
  const sp = cellCentreWorld(level.strongpoint, m)
  const step = cellCentreWorld(level.strongpointStep, m)
  const d = distance(sp, step)
  if (d === 0) return sp
  return { x: sp.x + ((step.x - sp.x) / d) * SHELTER_STAIR.footMetres, z: sp.z + ((step.z - sp.z) / d) * SHELTER_STAIR.footMetres }
}

/** The night's order: the jobs in `doorRelaysOf`'s order, round from the one after the last pulled; the first the way reaches. */
function nextJob<T>(level: BreachLevel, b: Seen, reach: (place: Place) => T | null): T | null {
  const order = doorRelaysOf(level)
  const last = b.pulls?.[b.pulls.length - 1]?.job
  const from = last === undefined ? 0 : order.indexOf(last) + 1
  for (let i = 0; i < order.length; i++) {
    const id = order[(from + i) % order.length] as RelayId
    if (b.relaysOn[id] === true) continue
    const relay = level.relays.find((r) => r.id === id)
    const way = relay === undefined ? null : reach({ kind: 'job', at: relay.box, job: id })
    if (way !== null) return way
  }
  return null
}

/**
 * The farthest point of the way to `goal` a straight walk from `from` reaches, up to `JOB.leadAimMetres`. Round
 * twenty-two (look's 16:59Z): where that is a turn within `JOB.leadNearestMetres`, it slides on past the turn along the
 * way's next stretch, as far as you can still walk straight to it: the arrow comes round the corner with you.
 */
function leadToward(level: BreachLevel, field: Float32Array, from: Vec2, goal: Vec2): Vec2 {
  const nav = levelNav(level)
  const ahead = Math.round(JOB.leadAimMetres / nav.cellSize)
  const turn = nextPoint(level, field, from, goal, ahead)
  if (distance(from, turn) >= JOB.leadNearestMetres || distance(turn, goal) === 0) return turn
  // Pressed against a wall, your own cell is solid and the turn is the open cell beside you: the way goes on from there.
  // (clearLine counts every cell but the first, so the line back from the turn tells whether yours is open.)
  const eye = clearLine(nav, turn, from) ? from : turn
  let toward = turn
  // R212: round a body of the night's the way turns in short stretches; while the aim is still within a stride, it
  // slides on along the next stretch too (NIGHT_BODIES.stretches of them at most).
  let start = turn
  for (let stretch = 0; stretch < (NIGHT_BODIES.on ? NIGHT_BODIES.stretches : 1); stretch++) {
    if (stretch > 0 && distance(from, toward) >= JOB.leadNearestMetres) break
    const past = nextPoint(level, field, start, goal, ahead)
    const length = distance(start, past)
    let whole = length > 0
    for (let s = JOB.leadPastStepMetres; s <= length; s += JOB.leadPastStepMetres) {
      const p = lerp(start, past, s / length)
      if (!clearLine(nav, eye, p) && !(NIGHT_BODIES.on && walksStraight(level, eye, p))) {
        whole = false
        break
      }
      toward = p
    }
    if (!whole || !NIGHT_BODIES.on || !(clearLine(nav, eye, past) || walksStraight(level, eye, past))) break
    toward = past
    start = past
  }
  return toward
}

/**
 * R212 (ruling S): whether a walker of PLAYER.radius goes straight from `a` to `b` touching nothing that stops a walk
 * (once clear of what it stands against at `a`). The way now turns round the night's kiosks, tables, posts and palms, and
 * the walking grid, clear by 1.1 m of everything, closed the line past such a turn that a person walks: the aim stayed on
 * the turn a stride off ten times as often (29 of 8932 points of compact's way, 3 before).
 */
export function walksStraight(level: BreachLevel, a: Vec2, b: Vec2): boolean {
  const set = levelColliders(level)
  const whole = distance(a, b)
  const r = PLAYER.radius
  for (let d = r; d <= whole; d += r / 2) {
    const p = lerp(a, b, d / whole)
    const near = collidersIn(set, { min: { x: p.x - r, z: p.z - r }, max: { x: p.x + r, z: p.z + r } }, (c) => c.blocksMove)
    if (near.some((c) => signedDistance(c.shape, p).distance < r)) return false
  }
  return true
}

/**
 * The way's next turn from where you stand; or the turn aimed at last (`leadHeld.via`) while it is still a straight
 * walk away, still ahead on the way and not yet reached, and the way through it is no more than `leadHoldMetres` longer
 * than the best.
 */
function heldWay(level: BreachLevel, b: Seen, place: Place, field: Float32Array): Vec2 {
  const nav = levelNav(level)
  const fresh = leadToward(level, field, b.player.at, place.at)
  const held = b.leadHeld
  if (held === undefined || held.place !== leadPlaceOf(place)) return fresh
  const to = distance(b.player.at, held.via)
  if (to <= JOB.leadReachedMetres || !clearLine(nav, b.player.at, held.via)) return fresh
  const here = costFrom(level, field, b.player.at)
  const on = costFrom(level, field, held.via)
  // Still ahead on the way (not passed), and the way through it no more than the margin longer than the best.
  return on < here - JOB.leadReachedMetres && to + on <= here + JOB.leadHoldMetres ? held.via : fresh
}
