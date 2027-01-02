/**
 * The houses in the first-person frame and on the paper (src/contract/houses.ts): each house as one entity of `built.house`, its
 * plan the variant; what of the night's own gives way to it; its lamps; and what keeps the rain off. Without
 * `BreachLevel.houses` every function here leaves the frame as it was.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, LampView, NameSpot, OpeningMoment, SceneryView, Vec3 } from '../../contract/view.ts'
import { movesTonight, moversOf } from '../breach/houseMovers.ts'
import { HOUSE_MOVES } from '../data/houses/moves.ts'
import { KEEPER_GATE } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { WARNING } from '../data/look.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { PLAN_NAMES } from '../data/houses/names.ts'
import { inArea, placed, planOf, turnOf } from '../../level/built.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import { halfDoorsShut } from '../breach/shutThings.ts'
import { houseLampsOf, intoBeat, onTheBeat } from '../breach/wayLamps.ts'
import { groundAt, worldOf } from '../ground/world.ts'
import { yourEye } from '../ground/sight.ts'
import { entity, v3 } from './parkPlan.ts'

/** The houses, one entity each. */
export function houses(level: Pick<BreachLevel, 'houses'>): EntityView[] {
  return (level.houses?.houses ?? []).map((h) => entity(`built:${h.key}`, 'built.house', v3(h.at.x, 0, h.at.z), { facing: turnOf(h), variant: PLAN_NAMES.indexOf(h.plan) }))
}

/** The boards over their doors, on those he gave a name by day (D363). */
export const houseNames = (level: Pick<BreachLevel, 'houses'>): NameSpot[] =>
  (level.houses?.houses ?? []).flatMap((h) => {
    const { board } = planOf(h)
    if (board === undefined || h.name === undefined) return []
    const at = placed(h, board.at)
    return [{ pen: -1, at: v3(at.x, board.y, at.z), facing: turnOf(h), width: board.width, height: board.height, door: { name: h.name, kind: null, home: null } }]
  })

/** The houses' roofs and upper floors, for the rain (SceneryView.roofs): not a glasshouse's ribs. */
export const roofsOf = (level: Pick<BreachLevel, 'houses'>): NonNullable<SceneryView['roofs']> =>
  (level.houses?.houses ?? []).flatMap((h) => planOf(h).parts.flatMap((p) => {
    if (!((p.k === 'slab' && p.top - p.thick > 1.8) || (p.k === 'gable' && p.skin === 'sheet'))) return []
    const [a, b] = [placed(h, p.min), placed(h, p.max)]
    return [{ min: { x: Math.min(a.x, b.x), z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), z: Math.max(a.z, b.z) }, top: p.top }]
  }))

/** What of the night's own scenery stays where the houses stand: the site's ground, the pens with their fences, the rooms' own, the guard's post. */
const STAYS = /^(ground:site|pen:|room:|zone\d|built:|opening|way:|site:|edge:)/
export const staysByHouses = (level: BreachLevel, e: EntityView): boolean => level.houses === undefined || STAYS.test(e.key) || !inArea(level, e.at)

/** The lamps of the houses. A lamp that hangs in a house has no post of its own. */
export function houseLamps(level: BreachLevel, tick: number): LampView[] {
  return houseLampsOf(level).map((l) => ({ key: `lamp:built:${l.key}`, at: v3(l.at.x, 0, l.at.z), lightY: l.y, colour: 0xffffff, on: l.on && onTheBeat(l.beat, tick), light: LIGHT[l.kind], ...(l.kind === 'nail' ? { far: true as const } : {}) }))
}
/** Each kind's light as the look takes it: its power (below 0: red) and the shape of its pool. */
const LIGHT = {
  tube: { power: 7.5 },
  bulb: { power: 7, pool: 'hall' },
  lantern: { power: 11, pool: 'street' },
  /** Its pool is what the picture goes by, and no power: five metres round it (lights.ts poolShape). */ nail: { power: 1.9, pool: 'ember' },
  red: { power: -3 },
  glow: { power: 2.6 },
  ember: { power: 7.5, pool: 'hall' },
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
    const tall = TALL.get(h.plan) ?? planOf(h).parts.some((p) => p.k === 'gable' || (p.k === 'wall' && p.to > 3.6) || (p.k === 'prop' && (p.what === 'crag' || p.what === 'cragMast')))
    TALL.set(h.plan, tall)
    return !tall || distance(h.at, b.player.at) > HOUSE_MOVES.outlineMetres ? [] : [entity(`built:far:${h.key}`, 'built.far', v3(h.at.x, -HOUSE_MOVES.outlineFootMetres, h.at.z), { facing: turnOf(h), variant: PLAN_NAMES.indexOf(h.plan) })]
  })
}
const TALL = new Map<string, boolean>()

/** What moves in the houses near you this tick, by the clock alone. */
export function houseMovers(level: BreachLevel, b: Pick<BreachState, 'player' | 'tick' | 'rooms'>): EntityView[] {
  const M = HOUSE_MOVES
  const seconds = b.tick / TICK_HZ
  const out: EntityView[] = moversOf(level).flatMap((m): EntityView[] => {
    const off = distance(m.at, b.player.at)
    if (off > M.seenMetres && (m.line === undefined || distance(m.line[0]!, b.player.at) > M.seenMetres)) return []
    const base = m.base ?? 0, moves = movesTonight(b, m)
    if (m.what === 'lift') {
      const open = moves ? apart(intoBeat(m.beat!, b.tick), m.beat!.lit) : 0
      const side = { x: exact.cos(m.turn), z: -exact.sin(m.turn) }
      // Shut, they stand a case's width apart, on the case.
      return [...[-1, 1].map((s) => entity(`mover:${m.key}:${s}`, 'built.mover', on3(add(m.at, scale(side, s * (M.lift.leaf / 2 + M.lift.case / 2 + open * (M.lift.leaf - M.lift.case / 2)))), base), { facing: m.turn, variant: s < 0 ? 0 : 1 })),
        entity(`mover:${m.key}:case`, 'built.mover', on3(m.at, base), { facing: m.turn + 0.2, variant: 2 })]
    }
    if (m.what === 'belt') {
      const total = m.line!.reduce((t, p, i) => t + distance(p, m.line![(i + 1) % m.line!.length]!), 0)
      return Array.from({ length: m.count ?? 5 }, (_, i) => {
        const { at, on } = alongLine(m.line!, (i * total) / (m.count ?? 5) + (i % 3) * 0.7 + (moves ? seconds * M.belt.pace : 0))
        return entity(`mover:${m.key}:${i}`, 'built.mover', on3(at, base), { facing: exact.atan2(on.x, on.z) + 0.3 * ((i * 5) % 3 - 1), variant: 2 + (i % 6) })
      })
    }
    if (m.what === 'flyer' || m.what === 'young') {
      const k = Math.min(1, Math.max(0, (M.watches.from - off) / (M.watches.from - M.watches.whole)))
      const by = exact.atan2(b.player.at.x - m.at.x, b.player.at.z - m.at.z) - m.turn
      return [entity(`mover:${m.key}`, 'built.mover', on3(m.at, base), { facing: m.turn + k * k * (3 - 2 * k) * exact.atan2(exact.sin(by), exact.cos(by)), variant: m.what === 'flyer' ? 12 : 13 })]
    }
    return [entity(`mover:${m.key}`, 'built.mover', on3(m.at, base), { facing: m.turn + M.swings.turns * exact.sin(seconds * 0.7), variant: 8 })]
  })
  // The glass of a lamp that comes and goes, while it burns.
  for (const l of houseLampsOf(level)) if (l.beat !== undefined && l.on && (l.kind === 'bulb' || l.kind === 'tube') && onTheBeat(l.beat, b.tick) && distance(l.at, b.player.at) <= M.seenMetres) out.push(entity(`mover:lamp:${l.key}`, 'built.mover', on3(l.at, l.y), { facing: 0, variant: l.kind === 'bulb' ? 10 : 11 }))
  // The half door of a stall, swung as you go through it.
  level.rooms?.forEach((r, z) => r.pens.forEach((h, i) => {
    if (h.stall === undefined || distance(h.gate.at, b.player.at) > M.seenMetres) return
    const swung = b.rooms?.zones[z]?.gates[i]
    const since = swung === null || swung === undefined ? Infinity : (b.tick - swung) / TICK_HZ
    const open = since < KEEPER_GATE.openSeconds ? 1 - since / KEEPER_GATE.openSeconds : 0
    out.push(entity(`mover:stall:${z}:${i}`, 'built.mover', on3(add(h.gate.at, scale({ x: exact.cos(h.gate.facing), z: -exact.sin(h.gate.facing) }, -M.stallDoor / 2)), groundAt(level, h.gate.at)), { facing: h.gate.facing + 1.5 * open, variant: 9 }))
  }))
  // And the half doors with no stall behind them, which stay shut.
  for (const d of halfDoorsShut(level)) if (distance(d.at, b.player.at) <= M.seenMetres) out.push(entity(`mover:half:${d.id}`, 'built.mover', on3(sub(d.at, scale(d.along, M.stallDoor / 2)), d.y), { facing: exact.atan2(-d.along.z, d.along.x), variant: 9 }))
  return out
}
const on3 = (p: Vec2, y: number): Vec3 => v3(p.x, y, p.z)

/** What the houses' moving things say, each from where it stands (a lift's doors meeting on a case, a belt's slats, a chain). */
export function houseMoments(level: BreachLevel, b: Pick<BreachState, 'player' | 'tick' | 'rooms'>): OpeningMoment[] {
  const M = HOUSE_MOVES
  const out: OpeningMoment[] = []
  const seconds = b.tick / TICK_HZ
  const every = (key: string, period: number, offset: number, cue: () => OpeningMoment['cue']): void => {
    const n = Math.floor((seconds - offset) / period)
    if (seconds - offset - n * period < WARNING.momentWindow) out.push({ key: `${key}:${n}`, cue: cue() })
  }
  for (const m of moversOf(level)) {
    if (distance(m.at, b.player.at) > M.heardMetres && (m.line === undefined || distance(m.line[0]!, b.player.at) > M.heardMetres)) continue
    if (m.what === 'flyer' || m.what === 'young' || !movesTonight(b, m)) continue
    const near = Math.min(distance(m.at, b.player.at), ...(m.line ?? []).map((p) => distance(p, b.player.at))) <= M.tells.near
    if (!near && (seconds - M.tells.from[m.what] + M.tells.every) % M.tells.every >= M.tells.seconds) continue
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
