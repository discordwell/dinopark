/**
 * The houses in the first-person frame and on the paper (src/contract/houses.ts): each house as one entity of `built.house`, its
 * plan the variant; what of the night's own gives way to it; its lamps; and what keeps the rain off. Without
 * `BreachLevel.houses` every function here leaves the frame as it was.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, LampView, OpeningMoment, Vec3 } from '../../contract/view.ts'
import type { House, Mover } from '../../contract/houses.ts'
import { HOUSE_MOVES } from '../data/houses/moves.ts'
import { KEEPER_GATE } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { WARNING } from '../data/look.ts'
import { add, distance, scale, sub, type Bounds, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { PLAN_NAMES } from '../data/houses/names.ts'
import { inArea, placed, planOf, turnOf } from '../../level/built.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import { houseLampsOf, intoBeat, onTheBeat } from '../breach/wayLamps.ts'
import { worldOf } from '../ground/world.ts'
import { yourEye } from '../ground/sight.ts'
import { entity, v3 } from './parkPlan.ts'

/** The houses, one entity each. */
export function houses(level: Pick<BreachLevel, 'houses'>): EntityView[] {
  return (level.houses?.houses ?? []).map((h) => entity(`built:${h.key}`, 'built.house', v3(h.at.x, 0, h.at.z), { facing: turnOf(h), variant: PLAN_NAMES.indexOf(h.plan) }))
}

/** What of the night's own scenery stays where the houses stand: the site's ground, the pens with their fences, the rooms' own, the guard's post. */
const STAYS = /^(ground:site|pen:|room:|zone\d|built:|opening|way:|site:|edge:)/
export const staysByHouses = (level: BreachLevel, e: EntityView): boolean => level.houses === undefined || STAYS.test(e.key) || !inArea(level, e.at)

/** The lamps of the houses. A lamp that hangs in a house has no post of its own. */
export function houseLamps(level: BreachLevel, tick: number): LampView[] {
  return houseLampsOf(level).map((l) => ({ key: `lamp:built:${l.key}`, at: v3(l.at.x, 0, l.at.z), lightY: l.y, colour: 0xffffff, on: l.on && onTheBeat(l.beat, tick), light: LIGHT[l.kind] }))
}
/** Each kind's light as the look takes it: its power (below 0: red) and the shape of its pool. */
const LIGHT = {
  tube: { power: 7.5 },
  bulb: { power: 7, pool: 'hall' },
  lantern: { power: 11, pool: 'street' },
  red: { power: -3 },
  glow: { power: 2.6 },
  ember: { power: 5, pool: 'sodium' },
  beam: { power: 7, pool: 'hall' },
  lit: { power: 4.5, pool: 'hall' },
} as const

/** Whether something keeps the rain off a person's head: a roof or a floor over his eyes, not a glasshouse's ribs. */
export function underRoof(level: BreachLevel, b: Pick<BreachState, 'player'>): boolean {
  if (level.houses === undefined || !inArea(level, b.player.at)) return false
  const eye = yourEye(level, b.player).y
  return collidersIn(worldOf(level).set, { min: b.player.at, max: b.player.at }, (c) => c.band !== undefined && c.band.from >= eye - 0.2 && c.blocksSight)
    .some((c) => signedDistance(c.shape, b.player.at).distance <= 0)
}

// ---------------------------------------------------------------- what moves in them (contract/houses.ts Mover)

interface Moving extends Mover {
  readonly key: string
}
const movers = new WeakMap<object, readonly Moving[]>()
function moversOf(level: Pick<BreachLevel, 'houses'>): readonly Moving[] {
  if (level.houses === undefined) return []
  let all = movers.get(level.houses)
  if (all === undefined) {
    movers.set(level.houses, (all = level.houses.houses.flatMap((h) => (planOf(h).movers ?? []).map((m, i): Moving => ({
      ...m, key: `${h.key}:${i}`, at: placed(h, m.at), turn: m.turn + turnOf(h), ...(m.line === undefined ? {} : { line: m.line.map((p) => placed(h, p)) }),
    })))))
  }
  return all
}

/** How far apart a lift's doors stand, 0 shut on the case to 1 open, `t` seconds into its turn (lit while they are apart). */
function apart(t: number, lit: number): number {
  const by = HOUSE_MOVES.lift.moves
  const k = t < by ? t / by : t < lit - by ? 1 : t < lit ? (lit - t) / by : 0
  return k * k * (3 - 2 * k)
}

/** The point `s` metres along a closed line, and the way it runs there. */
function alongLine(line: readonly Vec2[], s: number): { readonly at: Vec2; readonly on: Vec2 } {
  const legs = line.map((a, i) => ({ a, b: line[(i + 1) % line.length]!, d: distance(a, line[(i + 1) % line.length]!) }))
  let left = s % legs.reduce((t, l) => t + l.d, 0)
  for (const l of legs) {
    if (left <= l.d) return { at: add(l.a, scale(sub(l.b, l.a), left / l.d)), on: scale(sub(l.b, l.a), 1 / l.d) }
    left -= l.d
  }
  return { at: line[0]!, on: { x: 1, z: 0 } }
}

/** The houses past the fog, each its outline (built.far); one that stands no higher than a man has none. */
export function houseOutlines(level: BreachLevel, b: Pick<BreachState, 'player'>): EntityView[] {
  return (level.houses?.houses ?? []).flatMap((h): EntityView[] => {
    const tall = TALL.get(h.plan) ?? planOf(h).parts.some((p) => p.k === 'gable' || (p.k === 'wall' && p.to > 3.6))
    TALL.set(h.plan, tall)
    // In it, or against its wall, it is itself.
    return !tall || distance(h.at, b.player.at) > HOUSE_MOVES.outlineMetres || within(b.player.at, wallsOf(h)) ? [] : [entity(`built:far:${h.key}`, 'built.far', v3(h.at.x, 0, h.at.z), { facing: turnOf(h), variant: PLAN_NAMES.indexOf(h.plan) })]
  })
}
const TALL = new Map<string, boolean>()
const walled = new WeakMap<House, Bounds>()
/** The ground inside a house's walls, and a step round it. */
function wallsOf(h: House): Bounds {
  let box = walled.get(h)
  if (box === undefined) {
    const ends = planOf(h).parts.flatMap((p) => (p.k === 'wall' && p.to - p.from >= 2.6 ? [placed(h, p.a), placed(h, p.b)] : []))
    const [xs, zs] = [ends.map((p) => p.x), ends.map((p) => p.z)]
    walled.set(h, (box = { min: { x: Math.min(...xs) - 1.5, z: Math.min(...zs) - 1.5 }, max: { x: Math.max(...xs) + 1.5, z: Math.max(...zs) + 1.5 } }))
  }
  return box
}
const within = (p: Vec2, b: Bounds): boolean => p.x >= b.min.x && p.x <= b.max.x && p.z >= b.min.z && p.z <= b.max.z

/** What moves in the houses near you this tick, by the clock alone. */
export function houseMovers(level: BreachLevel, b: Pick<BreachState, 'player' | 'tick' | 'rooms'>): EntityView[] {
  const M = HOUSE_MOVES
  const seconds = b.tick / TICK_HZ
  const out: EntityView[] = moversOf(level).flatMap((m): EntityView[] => {
    if (distance(m.at, b.player.at) > M.seenMetres && (m.line === undefined || distance(m.line[0]!, b.player.at) > M.seenMetres)) return []
    const base = m.base ?? 0
    if (m.what === 'lift') {
      const open = apart(intoBeat(m.beat!, b.tick), m.beat!.lit)
      const side = { x: exact.cos(m.turn), z: -exact.sin(m.turn) }
      // Shut, they stand a case's width apart, on the case.
      return [...[-1, 1].map((s) => entity(`mover:${m.key}:${s}`, 'built.mover', on3(add(m.at, scale(side, s * (M.lift.leaf / 2 + M.lift.case / 2 + open * (M.lift.leaf - M.lift.case / 2)))), base), { facing: m.turn, variant: s < 0 ? 0 : 1 })),
        entity(`mover:${m.key}:case`, 'built.mover', on3(m.at, base), { facing: m.turn + 0.2, variant: 2 })]
    }
    if (m.what === 'belt') {
      const total = m.line!.reduce((t, p, i) => t + distance(p, m.line![(i + 1) % m.line!.length]!), 0)
      return Array.from({ length: m.count ?? 5 }, (_, i) => {
        const { at, on } = alongLine(m.line!, (i * total) / (m.count ?? 5) + (i % 3) * 0.7 + seconds * M.belt.pace)
        return entity(`mover:${m.key}:${i}`, 'built.mover', on3(at, base), { facing: exact.atan2(on.x, on.z) + 0.3 * ((i * 5) % 3 - 1), variant: 2 + (i % 6) })
      })
    }
    return [entity(`mover:${m.key}`, 'built.mover', on3(m.at, base), { facing: m.turn + M.swings.turns * exact.sin(seconds * 0.7), variant: 8 })]
  })
  // The half door of a stall you have just gone through, or its bent one where nothing is kept.
  level.rooms?.forEach((r, z) => r.hatches.forEach((h, i) => {
    if (h.stall === undefined || distance(h.gate.at, b.player.at) > M.seenMetres) return
    const swung = b.rooms?.zones[z]?.gates[i]
    const since = swung === null || swung === undefined ? Infinity : (b.tick - swung) / TICK_HZ
    const open = h.hold === 'out' ? 1 : since < KEEPER_GATE.openSeconds ? 1 - since / KEEPER_GATE.openSeconds : 0
    out.push(entity(`mover:stall:${z}:${i}`, 'built.mover', on3(add(h.gate.at, scale({ x: exact.cos(h.gate.facing), z: -exact.sin(h.gate.facing) }, -M.stallDoor / 2)), 0), { facing: h.gate.facing + 1.5 * open, variant: 9 }))
  }))
  return out
}
const on3 = (p: Vec2, y: number): Vec3 => v3(p.x, y, p.z)

/** What the houses' moving things say, each from where it stands (a lift's doors meeting on a case, a belt's slats, a chain). */
export function houseMoments(level: BreachLevel, b: Pick<BreachState, 'player' | 'tick'>): OpeningMoment[] {
  const M = HOUSE_MOVES
  const out: OpeningMoment[] = []
  const seconds = b.tick / TICK_HZ
  const every = (key: string, period: number, offset: number, cue: () => OpeningMoment['cue']): void => {
    const n = Math.floor((seconds - offset) / period)
    if (seconds - offset - n * period < WARNING.momentWindow) out.push({ key: `${key}:${n}`, cue: cue() })
  }
  for (const m of moversOf(level)) {
    if (distance(m.at, b.player.at) > M.heardMetres && (m.line === undefined || distance(m.line[0]!, b.player.at) > M.heardMetres)) continue
    const at = on3(m.at, (m.base ?? 0) + 1.2)
    if (m.what === 'lift') {
      const { every: turn, lit, at: from = 0 } = m.beat!
      every(`${m.key}:opens`, turn, from, () => ({ sound: 'house.lift.opens', at, volume: M.lift.volume }))
      every(`${m.key}:shuts`, turn, from + lit - M.lift.moves, () => ({ sound: 'house.lift.shuts', at, volume: M.lift.volume }))
    } else if (m.what === 'belt') every(m.key, M.belt.everySeconds, 0, () => ({ sound: 'house.belt', at: on3(m.line![2]!, 0.6), volume: M.belt.volume }))
    else every(m.key, M.swings.everySeconds, 0.6, () => ({ sound: 'house.creaks', at, volume: M.swings.volume }))
  }
  return out
}
