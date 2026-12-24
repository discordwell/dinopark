/**
 * Unit `breach-animals`. What lives where a glass tunnel of his goes through, at night, with him in the glass (R351; ../tunnels.ts): it goes to the pane he comes to, on its own side of
 * it, and does there what it did by day. A hunter and a horned one strike it, blow after blow, till it is gone; then what is small enough comes in by the gap, and what is not
 * reaches through. What only came to look looks. step.ts asks here first of all, and does the walking and the bite.
 */
import type { Actor, AnimalTickInput, BreachEvent, PlayerState } from '../../../contract/breach.ts'
import type { PenId } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { GlassBlow, GlassWay } from '../../../contract/ownPark.ts'
import { REACH } from '../../data/animals.ts'
import { GLASS_NIGHT as G, GLASS_STANDS as S } from '../../data/ownNight.ts'
import { TICK_HZ, TICK_SECONDS } from '../../data/scale.ts'
import * as exact from '../../geom/exactMath.ts'
import { distance, type Bounds, type Vec2 } from '../../geom/vec2.ts'
import { cellCentreWorld, tickOf } from '../../ids.ts'
import { isUp, keptPenOf } from '../roomPlace.ts'
import { alongGlass, beforePane, glassAt, glassOf, paneAt, paneOf, panesOf } from '../tunnels.ts'
import { speedOf } from './spawn.ts'

/** What of a tick is asked for here. */
export interface PaneTick {
  readonly level: BreachLevel
  readonly input: AnimalTickInput
  readonly player: PlayerState
  readonly safe: boolean
  readonly events: BreachEvent[]
  readonly blows: GlassBlow[]
  /** Which of his he is in. */
  readonly glass: number | null
}
/** What step.ts does for it: a tick's walk to a place, whether it is after him, and its bite. */
export interface PaneSteps {
  walk(a: Actor, to: Vec2, speed: number): Actor
  readonly minds: boolean
  bites(a: Actor): Actor
}

const boxes = new WeakMap<BreachLevel, Map<PenId, Bounds>>()
/** The square of the pen one of them goes through. */
function penBox(level: BreachLevel, pen: PenId): Bounds {
  let by = boxes.get(level)
  if (by === undefined) boxes.set(level, (by = new Map()))
  let box = by.get(pen)
  if (box === undefined) {
    const at = (level.animals.find((a) => a.pen === pen)?.cells ?? []).map((c) => cellCentreWorld(c, level.cellWorldMetres)), h = level.cellWorldMetres / 2
    by.set(pen, (box = { min: { x: Math.min(...at.map((p) => p.x)) - h, z: Math.min(...at.map((p) => p.z)) - h }, max: { x: Math.max(...at.map((p) => p.x)) + h, z: Math.max(...at.map((p) => p.z)) + h } }))
  }
  return box
}
const isIn = (b: Bounds, p: Vec2): boolean => p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z

/** Which side of a tunnel something in its pen is on: 0 within the glass, null in neither. */
function sideOf(level: BreachLevel, g: GlassWay, p: Vec2): 1 | 0 | -1 | null {
  const { m, off } = alongGlass(g, p)
  if (Math.abs(off) < S.half) return m > 0.05 && m < g.long - 0.05 ? 0 : null
  return isIn(penBox(level, g.of.pen), p) ? (off > 0 ? 1 : -1) : null
}
const isGone = (t: PaneTick, k: number, pane: number): boolean => (t.input.glass?.[k]?.hurt[pane] ?? 0) >= G.holds
const yawTo = (a: Vec2, b: Vec2): number => (a.x === b.x && a.z === b.z ? 0 : exact.atan2(a.x - b.x, a.z - b.z) + 0)
/** What comes in where a pane was: a hunter of a pack, and nothing larger. */
const small = (a: Actor): boolean => a.pack !== null
const standsOff = (a: Actor, gone = false): number => S.half + (gone && !small(a) ? G.reaches : ((G.stands as Partial<Record<Actor['kind'], number>>)[a.kind] ?? 2.5))
/** On through a gap by its own legs: the walking net knows of none. */
function through(a: Actor, g: GlassWay): Actor {
  const { pane, to } = a.through!, goal = beforePane(g, pane, to === 'in' ? S.half - 1.1 : S.half + 1.1), gap = distance(a.at, goal), step = G.comes * TICK_SECONDS
  const { through: _t, ...rest } = a
  return gap <= step ? { ...rest, at: goal } : { ...a, at: { x: a.at.x + ((goal.x - a.at.x) * step) / gap, z: a.at.z + ((goal.z - a.at.z) * step) / gap }, facing: yawTo(a.at, goal) }
}
/** The gap in a side nearest a place along the tunnel. */
function gapBy(t: PaneTick, k: number, g: GlassWay, side: 1 | -1, m: number): number | null {
  let best: number | null = null, near = Infinity
  for (let p = side > 0 ? 0 : 1; p < panesOf(g); p += 2) {
    const off = Math.abs((g.ribs[p >> 1]!.m + g.ribs[(p >> 1) + 1]!.m) / 2 - m)
    if (off < near && isGone(t, k, p)) [best, near] = [p, off]
  }
  return best
}
export const without = (a: Actor): Actor => { const { atPane: _p, ...rest } = a; return rest }

/** An animal's tick where it has to do with the glass; null: it has not, and does what it would. */
export function atPanes(t: PaneTick, given: Actor, steps: PaneSteps): Actor | null {
  const ways = glassOf(t.level)
  if (ways.length === 0 || t.input.glass === undefined || given.mode === 'dead') return null
  if (given.through !== undefined) return ways[given.through.glass] === undefined ? null : through(given, ways[given.through.glass]!)
  if (given.mode === 'stunned' || given.mode === 'leap' || given.busy !== undefined) return null
  if (t.glass === null || t.safe) return leaves(t, given, steps) ?? (given.atPane === undefined ? null : { ...without(given), mode: given.pack === null ? homeMode(t, given) : given.mode })
  const k = t.glass, g = ways[k]!, side = sideOf(t.level, g, given.at)
  if (side === null || side === 0) return null
  const own = given.pen === g.of.pen, kept = own && given.pack === null ? keptPenOf(t.level, given) : null, blow = G.blows[g.of.does]
  // A pair once it is sure of him; one of its own when it is up; and what only came to look comes to look.
  const hard = given.pack !== null ? (given.kind === 'dilophosaurus' ? G.blows.spits : G.blows.leaps) : blow
  if (given.pack !== null ? !steps.minds : !own || (kept !== null ? !isUp(t.input.rooms, kept) || given.mode === 'rest' : hard.hard > 0)) return null

  const you = alongGlass(g, t.player.at), from = t.input.from === undefined ? you.m : alongGlass(g, t.input.from).m, goes = Math.abs(you.m - from) < 0.01 ? 0 : Math.sign(you.m - from)
  const tick = t.input.tick as number, middle = (p: number): number => (g.ribs[p >> 1]!.m + g.ribs[(p >> 1) + 1]!.m) / 2
  // By a gap near him what is small comes in, and what is not stands at it.
  const gap = hard.hard > 0 ? gapBy(t, k, g, side, you.m) : null
  const others = given.pack === null ? [] : t.input.actors.filter((x) => x.pack === given.pack && x.mode !== 'dead' && x.id !== given.id), second = others.some((x) => x.id < given.id)
  if (gap !== null && small(given) && Math.abs(middle(gap) - you.m) < G.far * 1.5) {
    const before = beforePane(g, gap, standsOff(given))
    // One after the other.
    if (distance(given.at, before) < 1.6 && others.some((x) => x.through !== undefined || (!second && distance(x.at, before) < distance(given.at, before) - 0.3))) return { ...without(given), mode: 'stalk', timer: 0, facing: yawTo(given.at, t.player.at) }
    if (distance(given.at, before) < 1.2) return { ...without(given), mode: 'stalk', timer: 0, through: { glass: k, pane: gap, to: 'in' } }
    return { ...steps.walk(without(given), before, speedOf(given.kind)), mode: 'stalk', timer: 0 }
  }
  let at = given.atPane?.glass === k && paneOf(given.atPane.pane).side === side ? given.atPane : undefined
  // Past it, or far from it, or standing by one that is whole while he is at one that is gone: to another.
  if (at !== undefined) { const off = (you.m - middle(at.pane)) * (goes === 0 ? Math.sign(you.m - middle(at.pane)) : goes); if (off > G.past || Math.abs(you.m - middle(at.pane)) > G.far) at = undefined }
  if (at === undefined) {
    // The two of a pair to two panes side by side.
    const beside = second ? 3 : 0
    at = { glass: k, pane: paneAt(g, Math.max(0.1, Math.min(g.long - 0.1, you.m + goes * (hard.hard > 0 ? G.ahead - beside : 4))), side), next: tickOf(tick + Math.round(hard.every * 0.6 * TICK_HZ)) }
  }
  // Two at one pane stand side by side at it.
  const mid = beforePane(g, at.pane, standsOff(given, isGone(t, k, at.pane))), on = g.ribs[at.pane >> 1]!.ahead, aside = others.length === 0 ? 0 : second ? G.abreast : -G.abreast, spot = { x: mid.x + on.x * aside, z: mid.z + on.z * aside }, a: Actor = { ...given, atPane: at, timer: 0, mode: given.pack === null ? homeMode(t, given) : 'stalk' }, { penned: _p, planted: _q, searchAt: _s, ...bare } = a
  if (distance(a.at, spot) > 0.9) {
    const moved = steps.walk(bare, spot, speedOf(a.kind))
    // As near as it gets, it is there.
    if (distance(moved.at, a.at) > 1e-3 || distance(a.at, spot) > 4) return { ...moved, atPane: { ...at, next: tickOf(Math.max(at.next as number, tick + Math.round(hard.draws * TICK_HZ))) }, ...(a.pack === null ? { penned: 'runs' as const } : {}) }
  }
  const stands: Actor = { ...bare, facing: yawTo(a.at, hard.hard > 0 && !isGone(t, k, at.pane) ? beforePane(g, at.pane, 0) : t.player.at), ...(a.pack === null ? { penned: 'listens' as const } : {}) }
  if (hard.hard === 0) return stands
  if (isGone(t, k, at.pane)) return distance(a.at, t.player.at) <= REACH.largeMetres + 1.2 ? steps.bites(stands) : stands
  if (tick < (at.next as number)) return stands
  t.blows.push({ glass: k, pane: at.pane, hard: hard.hard, by: a.id })
  return { ...stands, atPane: { ...at, next: tickOf(tick + Math.round(hard.every * TICK_HZ)) } }
}
/** One that is in the glass, or out by it, with nothing to hunt: back to its own ground by the gap it came through, while there is one. */
function leaves(t: PaneTick, a: Actor, steps: PaneSteps): Actor | null {
  if (steps.minds || a.pack === null) return null
  const kept = keptPenOf(t.level, a)
  if (kept === null) return null
  for (const [k, g] of glassOf(t.level).entries()) {
    if (g.of.pen !== kept.at.pen) continue
    const side = sideOf(t.level, g, a.at), home = sideOf(t.level, g, kept.at.keeps!.at) === 1 ? 1 : -1
    if (side === home) return null
    const gap = gapBy(t, k, g, home, alongGlass(g, a.at).m)
    if (gap === null) return null
    const inside = beforePane(g, gap, S.half - 1.1)
    if (distance(a.at, inside) < 1.2) return { ...without(a), through: { glass: k, pane: gap, to: 'out' } }
    return { ...steps.walk(without(a), inside, speedOf(a.kind) * 0.5), mode: 'stalk', timer: 0 }
  }
  return null
}
/** What a penned one is in while it minds nothing: a zone's own is 'home', any other wanders. */
const homeMode = (t: PaneTick, a: Actor): Actor['mode'] => (keptPenOf(t.level, a) === null ? 'wander' : 'home')

/** Which glass he is in, for a tick of the animals. */
export const inWhichGlass = (level: BreachLevel, input: Pick<AnimalTickInput, 'glass' | 'player'>): number | null => (input.glass === undefined ? null : glassAt(level, input.player))
