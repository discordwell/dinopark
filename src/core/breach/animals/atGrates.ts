/**
 * Unit `breach-animals`. What is over him while he goes in one of his keepers' tunnels, and knows of him by an iron grate: what walks its round there and sees him in the light that falls through it stops on the bars, looks down at him and growls, and a
 * large one that heard him by it comes and stands over him. None of it gets at him: it is heard first, it darkens the light he stands in, and after some seconds it goes on. In the dark beside a grate, on quiet feet, nobody knows of him.
 */
import type { Actor, AnimalTickInput, BreachEvent, HeadlineState, PlayerState } from '../../../contract/breach.ts'
import type { LandGrate } from '../../../contract/land.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { Above, MadeSound, PairMind } from '../../../contract/prowl.ts'
import type { PenNight, RoomsNight } from '../../../contract/room.ts'
import type { ActorId, PenId, Tick } from '../../../contract/ids.ts'
import { AT_GRATE } from '../../data/atGrates.ts'
import { BREAKS_IN } from '../../data/breaksIn.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { add, distance, scale, sub, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { clear, eyeOf, topOfYou } from '../../ground/sight.ts'
import { grateBy } from '../../ground/throughGrate.ts'
import { groundAt } from '../../ground/world.ts'
import { tickOf } from '../../ids.ts'
import { inATunnel, underGrate } from '../aloft.ts'
import { penGround, within } from '../roomPlace.ts'
import { onOwnSide } from '../tunnels.ts'

const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)
const after = (t: Tick, seconds: number): Tick => tickOf((t as number) + ticks(seconds))
const ago = (t: Tick, since: Tick): number => (t as number) - (since as number)

/** By which grate those over him may know of him this tick: the one in whose light he stands, or one he went by on his feet; `loud`: how. Null: by none. */
export interface AtGrate { readonly grate: LandGrate; readonly lit: boolean; readonly loud: 'step' | 'run' | null; /** It is broken, a hole, and small ones come in by it. */ readonly hole?: true }
const STEPS: Readonly<Partial<Record<MadeSound['kind'], 'step' | 'run'>>> = { step: 'step', run: 'run', bump: 'run', fall: 'run', shot: 'run' }
export function atGrate(level: BreachLevel, player: PlayerState, sounds: readonly MadeSound[] | undefined, rooms?: Pick<RoomsNight, 'grates'>): AtGrate | null {
  if (level.land?.below === undefined || !inATunnel(level, player)) return null
  const lit = underGrate(level, player), grate = lit ?? grateBy(level, player.at)
  if (grate === null) return null
  const did = (sounds ?? []).map((s) => STEPS[s.kind]), loud = did.includes('run') ? 'run' : did.includes('step') ? 'step' : null
  return lit === null && loud === null ? null : { grate, lit: lit !== null, loud, ...(rooms?.grates?.some((g) => g.cell === grate.cell && g.is === 'broken') === true ? { hole: true as const } : {}) }
}

const inPens = new WeakMap<BreachLevel, Map<PenId, readonly LandGrate[]>>()
/** The grates in the ground of a pen, on its animals' side of the glass where a tunnel of glass goes through it. */
export function gratesIn(level: BreachLevel, pen: PenId): readonly LandGrate[] {
  if (level.land?.below === undefined) return []
  let by = inPens.get(level)
  if (by === undefined) inPens.set(level, (by = new Map()))
  let all = by.get(pen)
  if (all === undefined) { const cells = level.animals.find((a) => a.pen === pen)?.cells ?? []; by.set(pen, (all = level.land.below.grates.filter((g) => cells.includes(g.cell) && distance(onOwnSide(level, pen, g.at), g.at) < 0.1))) }
  return all
}
/** The grate of a square. */
export const grateOf = (level: BreachLevel, a: Pick<Above, 'cell'>): LandGrate | undefined => level.land?.below?.grates.find((g) => g.cell === a.cell)
/** How near to its middle one stands that is at it: of one that is broken, at the edge of the hole. */
export const nearIt = (rooms: Pick<RoomsNight, 'grates'> | undefined, g: LandGrate, whole: number): number => (rooms?.grates?.some((x) => x.cell === g.cell && x.is === 'broken') === true ? BREAKS_IN.rim + 0.4 : whole)
/** Whether one has him in its eyes through the bars. */
export const seesUnder = (level: BreachLevel, a: Pick<Actor, 'at' | 'feet' | 'kind'>, player: PlayerState, at: AtGrate | null): boolean => at?.lit === true && clear(level, eyeOf(level, a), topOfYou(level, player))
/** Whether it lets the grate alone for now: it has stood on it lately. */
export const hadEnough = (a: Above | undefined, tick: Tick, seconds: number): boolean => a?.left !== undefined && ago(tick, a.left) < ticks(seconds)

/** Whether one that stands over him growls now: it sees him, and has not lately. */
const growls = (a: Above, sees: boolean, tick: Tick): boolean => sees && (a.growls === undefined || ago(tick, a.growls) >= ticks(AT_GRATE.growls))

// ---------------------------------------------------------------- a pen's large one

/** So near its middle a large one stands on it. */
const ON = 0.6
interface LargeSteps { walk(a: Actor, to: Vec2, speed: number): Actor; readonly pace: number; faces(a: Actor, to: Vec2): number }
/**
 * One tick of a large animal of a pen that is up and has nothing else to do with him: at a grate of its own ground, or on its way there. Null: it goes on with its round.
 */
export function overHim(level: BreachLevel, input: Pick<AnimalTickInput, 'tick' | 'player' | 'rooms'>, at: AtGrate | null, given: Actor, pen: PenNight, steps: LargeSteps, events: BreachEvent[]): Actor | null {
  const { tick, player } = input, L = AT_GRATE.large, H = AT_GRATE.hears.pen, was = given.above
  if (was === undefined || was.left !== undefined) {
    if (at === null || hadEnough(was, tick, L.again) || !within(at.grate.at, penGround(level, pen))) return null
    const gap = distance(given.at, at.grate.at)
    if (!(at.loud !== null && gap <= H[at.loud]) && !(gap <= L.eyes && seesUnder(level, given, player, at))) return null
    return overHim(level, input, at, { ...given, above: { cell: at.grate.cell, since: tick } }, pen, steps, events)
  }
  const { searchAt: _s, watches: _w, ...a } = given, g = grateOf(level, was), leaves = (): Actor => ({ ...a, above: { ...was, left: tick } })
  if (g === undefined) return leaves()
  if (was.until === undefined) {
    if (ago(tick, was.since) > ticks(L.way)) return leaves()
    if (distance(a.at, g.at) > nearIt(input.rooms, g, ON)) { const moved = steps.walk(a, g.at, Math.min(L.pace, steps.pace)); return { ...moved, mode: 'home', timer: 0, penned: distance(moved.at, a.at) < 1e-3 ? 'listens' : 'walks' } }
    return { ...a, mode: 'home', timer: 0, penned: 'listens', above: { ...was, since: tick, until: after(tick, L.stands) } }
  }
  if (tick >= was.until) return leaves()
  const sees = seesUnder(level, a, player, at), now = growls(was, sees, tick), most = (was.since as number) + ticks(L.most)
  if (now) events.push({ kind: 'growlsDown', by: a.id, at: a.at })
  return { ...a, mode: 'home', timer: 0, penned: 'listens', ...(sees ? { facing: steps.faces(a, player.at) } : {}), above: { ...was, ...(now ? { growls: tick } : {}), until: sees ? tickOf(Math.min(most, Math.max(was.until as number, after(tick, L.sees) as number))) : was.until } }
}

// ---------------------------------------------------------------- the large one that goes about (bigOneNight.ts asks)

/** Whether it hears him by the grate he goes by. */
export const bigHearsUnder = (at: AtGrate | null, h: Pick<HeadlineState, 'at'>): boolean => at !== null && at.loud !== null && distance(h.at, at.grate.at) <= AT_GRATE.hears.big[at.loud]
/** What it does as it stands there. */
export const bigGrowls = (above: Above, sees: boolean, tick: Tick): boolean => growls(above, sees, tick)

// ---------------------------------------------------------------- a pair

/** What a pair's mind is once one of the two has him in its eyes through the bars. */
export const looksDown = (m: PairMind, senser: ActorId, g: LandGrate, tick: Tick, you: Spot): PairMind => {
  const { until: _u, stands: _s, visits: _v, guards: _g, ends: _e, leads: _l, gun: _n, ...rest } = m
  return { ...rest, knows: 'above', since: tick, senser, sensed: you, hadYou: tick, above: { cell: g.cell, since: tick } }
}
/** Its next tick there; null: it has done with him. */
export function staysAbove(level: BreachLevel, m: PairMind, pair: readonly Actor[], sees: boolean, input: Pick<AnimalTickInput, 'tick' | 'player' | 'rooms'>, you: Spot, events: BreachEvent[]): PairMind | null {
  const { tick, player } = input, P = AT_GRATE.pair, was = m.above!, g = grateOf(level, was), lead = pair.find((a) => a.id === m.senser) ?? pair[0]!
  if (g === undefined || !inATunnel(level, player) || ago(tick, m.since) > ticks(P.most) || ago(tick, m.hadYou ?? m.since) > ticks(P.keeps)) return null
  const now = distance(lead.at, g.at) <= nearIt(input.rooms, g, 1.2) && growls(was, sees, tick)
  if (now) events.push({ kind: 'growlsDown', by: lead.id, at: lead.at })
  return { ...m, senser: lead.id, ...(sees ? { sensed: you, hadYou: tick } : {}), ...(now ? { above: { ...was, growls: tick } } : {}) }
}
/** Where one of it stands there: the one that saw him on the bars, the other beside them, on the side it comes from. */
export function placeAbove(level: BreachLevel, a: Actor, m: PairMind): Spot | null {
  const g = grateOf(level, m.above!)
  if (g === undefined) return null
  if (a.id === m.senser) return { ...g.at, y: g.top }
  const off = distance(a.at, g.at), way = off < 0.1 ? { x: 1, z: 0 } : scale(sub(a.at, g.at), 1 / off), p = add(g.at, scale(way, AT_GRATE.pair.beside))
  return { ...p, y: groundAt(level, p) }
}
