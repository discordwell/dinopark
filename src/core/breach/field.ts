/**
 * R434: what lives and moves in the open land between the roads of the night (journey/fieldPlaces.ts lays it, data/field.ts has every number). His own that got out tonight and is out there by itself: it feeds; it hears him, and has its head
 * up; he may go by. One that knows him comes along beside him for a bit, stands, and looks after him. It wants nothing and does nothing; from a shot, and from what hunts him, it runs. While he is by it no hunter sees him. And the field gate,
 * which gives as he walks at it and swings to behind him.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { FieldKind, FieldNight, HisOutAt, HisOutNight } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { FIELD_GATE as G, HIS_OUT as O } from '../data/field.ts'
import { HEIGHTS } from '../data/ground.ts'
import { PLAYER } from '../data/breach.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { openBetween } from '../ground/sight.ts'
import { stepToward, type Gait } from '../ground/ways.ts'
import { feetOf, groundAt, moveBody, worldOf } from '../ground/world.ts'
import { nothingAfterHim } from './mapNight.ts'
import { underGround } from './aloft.ts'

/** It goes where a large one fits and jumps off nothing. */
const WALKS: Gait = { fit: 'big', bounds: false }
/** What he has come by lies no farther from him than this. */
const BY = 14

const fresh = (his: readonly HisOutAt[]): FieldNight => ({ his: his.map((h) => ({ does: 'feeds', since: 0 as HisOutNight['since'], at: h.at, facing: h.facing, went: 0 })), gates: {}, by: [] })
/** How it all stands: as the state has it, or as it was laid. */
export const fieldNight = (level: Pick<BreachLevel, 'road'>, b: Pick<BreachState, 'field'>): FieldNight => b.field ?? fresh(level.road?.field?.his ?? [])

/** Whether he is by one of his that is out: no hunter sees him then. */
export const byHisOwn = (level: BreachLevel, b: BreachState): boolean => level.road?.field !== undefined && fieldNight(level, b).his.some((h) => ['looks', 'along', 'stands'].includes(h.does) && distance(h.at, b.player.at) <= O.peace)

/** What he has come by out there, a kind for each time: the next road knows of it. */
export const cameBy = (level: Pick<BreachLevel, 'road'>, b: Pick<BreachState, 'field'>): readonly FieldKind[] => (b.field?.by ?? []).flatMap((i) => level.road?.field?.things[i]?.kind ?? [])

/** Whether he has come by the one that somebody rode away on: it has had him in its eye. */
export const rodeMet = (level: Pick<BreachLevel, 'road'>, b: Pick<BreachState, 'field'>): boolean => level.road?.field?.his.some((h, i) => h.saddled === true && b.field?.his[i]?.met !== undefined) === true

const toward = (a: Vec2, b: Vec2): number => exact.atan2(b.x - a.x, b.z - a.z)
const off = (a: number, b: number): number => exact.atan2(exact.sin(b - a), exact.cos(b - a))
const turned = (from: number, to: number, rate: number): number => { const most = rate * TICK_SECONDS; return from + Math.max(-most, Math.min(most, off(from, to))) }

export function stepField(level: BreachLevel, b: BreachState, shot: boolean): BreachState {
  const laid = level.road?.field
  if (laid === undefined || underGround(level, b.player)) return b
  const was = fieldNight(level, b), you = b.player, his = was.his.map((h, i) => (h.does === 'gone' ? h : stepped(level, b, laid.his[i]!, h, shot)))
  let { gates, by } = was
  laid.things.forEach((t, i) => {
    const d = distance(t.at, you.at)
    if (d <= BY && !by.includes(i)) by = [...by, i]
    if (t.kind !== 'gate' || (d > 9 && gates[i] === undefined)) return
    const next = swung(t.at, t.facing, gates[i], b)
    if (next !== undefined && next !== gates[i]) gates = { ...gates, [i]: next }
  })
  const him = his.reduce((p, h, i) => (h.does === 'gone' ? p : beside(level, p, laid.his[i]!, h)), you)
  if (him === you && gates === was.gates && by === was.by && his.every((h, i) => h === was.his[i])) return b
  return { ...b, ...(him === you ? {} : { player: him }), field: { his, gates, by } }
}

/** The leaf goes before him as he walks at it, to the side he goes to; it stands till he is out of its swing, and swings to. */
function swung(at: Vec2, facing: number, g: FieldNight['gates'][number] | undefined, b: BreachState): FieldNight['gates'][number] | undefined {
  const [c, s] = [exact.cos(facing), exact.sin(facing)], q = sub(b.player.at, at), x = q.x * c - q.z * s, z = q.x * s + q.z * c, on = b.player.jeep === undefined
  if (g === undefined || g.fell !== undefined) return on && Math.abs(x) < G.half && Math.abs(z) < G.near ? { open: 0.02, to: z > 0 ? -1 : 1, gave: b.tick } : g
  // While he is in the way of it, it stands as far open as he has pushed it.
  if (on && Math.abs(x) < G.half + 0.3 && Math.abs(z) < G.clear) { const open = Math.min(1, g.open + TICK_SECONDS * 2.6); return open === g.open && g.left === undefined ? g : { open, to: g.to, gave: g.gave } }
  if (g.left === undefined) return { ...g, left: b.tick }
  if (b.tick - g.left < G.waits * TICK_HZ) return g
  const open = g.open - TICK_SECONDS / G.shuts
  return open <= 0 ? { open: 0, to: g.to, gave: g.gave, fell: b.tick } : { ...g, open }
}

function stepped(level: BreachLevel, b: BreachState, own: HisOutAt, h: HisOutNight, shot: boolean): HisOutNight {
  const you = b.player.at, d = distance(h.at, you), afoot = b.player.jeep === undefined
  if (h.does === 'runs') {
    if (d > 70 || h.went >= O.runs) return { ...h, does: d > 45 ? 'gone' : 'stands', since: b.tick }
    return walked(level, h, add(h.at, scale(unit(sub(h.at, you)), 8)), O.pace.runs)
  }
  if (d < 60 && (shot || (d < O.peace * 1.5 && !nothingAfterHim(b)))) return { ...h, does: 'runs', since: b.tick, went: 0 }
  switch (h.does) {
    case 'feeds': return afoot && d <= O.lifts && (b.tick as number) % 6 === 0 && openBetween(level, you, h.at, 1.6) ? { ...h, does: 'looks', since: b.tick, met: h.met ?? b.tick } : h
    case 'looks': case 'stands': {
      if (d > O.sinks) return { ...h, does: 'feeds', since: b.tick }
      // It knows him, and he has been by it and goes on: it goes along.
      if (h.does === 'looks' && (own.along === true || own.saddled === true) && afoot && d <= O.near && b.player.walkedMetres > 0 && b.tick - h.since > 1.6 * TICK_HZ) return { ...h, does: 'along', since: b.tick, went: 0, hand: handOf(b, h.at) }
      // Its body comes round to him only where he has gone behind it.
      const way = toward(h.at, you), to = Math.abs(off(h.facing, way)) > 1.9 ? turned(h.facing, way, 0.5) : h.facing
      return to === h.facing ? h : { ...h, facing: to }
    }
    case 'along': {
      if (h.went >= (own.saddled === true ? O.steps : O.along) || d > O.sinks || !afoot) return { ...h, does: 'stands', since: b.tick }
      // Beside him and a little behind his shoulder, on the side it came from.
      const { yaw } = b.player, on = { x: -exact.sin(yaw), z: -exact.cos(yaw) }, side = { x: -on.z, z: on.x }, to = add(you, add(scale(side, (h.hand ?? 1) * (O.beside + long(own) * 0.16)), scale(on, -1.5)))
      return distance(h.at, to) < 1.2 ? { ...h, facing: turned(h.facing, toward({ x: 0, z: 0 }, on), 0.8) } : walked(level, h, to, distance(h.at, to) > 5 ? O.pace.walks * 1.5 : O.pace.walks)
    }
    default: return h
  }
}
const unit = (v: Vec2): Vec2 => scale(v, 1 / Math.max(1e-6, exact.hypot2(v.x, v.z)))
const long = (own: HisOutAt): number => assetSpec(SPECIES[own.species].asset).size[2]
/** The side of him it is on, as he looks. */
const handOf = (b: BreachState, at: Vec2): 1 | -1 => { const { yaw } = b.player, on = { x: -exact.sin(yaw), z: -exact.cos(yaw) }, q = sub(at, b.player.at); return q.x * -on.z + q.z * on.x >= 0 ? 1 : -1 }

/** A step of its way, round what stands there; it turns to it first. */
function walked(level: BreachLevel, h: HisOutNight, to: Vec2, pace: number): HisOutNight {
  const feet = groundAt(level, h.at), at = { x: h.at.x, z: h.at.z, y: feet }, goal = { x: to.x, z: to.z, y: groundAt(level, to) }
  const next = stepToward(level, WALKS, at, goal, pace * TICK_SECONDS, TICK_SECONDS, h.facing)
  if (next === null) return h
  const way = toward(h.at, next.aim), facing = turned(h.facing, way, pace > 3 ? 2.6 : 1.3)
  if (Math.abs(off(facing, way)) > 0.9) return { ...h, facing }
  return { ...h, at: next.at, facing, went: h.went + distance(next.at, h.at) }
}

/** He does not walk through it: it is as long and as wide as it is drawn. */
function beside(level: BreachLevel, p: BreachState['player'], own: HisOutAt, h: HisOutNight): BreachState['player'] {
  if (p.jeep !== undefined || distance(p.at, h.at) > 9) return p
  const [wide, , deep] = assetSpec(SPECIES[own.species].asset).size, body = Math.min(deep, 8), half = Math.max(0, body / 2 - wide / 2 - 0.4), on = { x: exact.sin(h.facing), z: exact.cos(h.facing) }, q = sub(p.at, h.at)
  const t = Math.max(-half, Math.min(half, q.x * on.x + q.z * on.z)), near = add(h.at, scale(on, t)), d = distance(p.at, near), room = wide / 2 - 0.15 + PLAYER.radius
  if (d >= room || d < 1e-6) return p
  const w = worldOf(level), feet = feetOf(level, p), out = moveBody(w, p.at, feet, scale(sub(p.at, near), (room - d) / d), PLAYER.radius, HEIGHTS.fits.person.tall, TICK_SECONDS, false)
  return { ...p, at: out.at }
}
