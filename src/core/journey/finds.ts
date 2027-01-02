/**
 * What is set where a night's way is emptiest (R343, 2026-12-24; a playtester's four walks of more than a minute "with nothing in them", notes/play/far-3): a battery lamp still
 * burning by a pushchair on its side, a set somebody left playing, a flare that has just been lit, a balloon tied under the one lamp that stands alone. Seen or heard from
 * a long way off, so that he decides whether to go; as he comes to it one thing happens; and it is over. Few, each in its own place, and each kind once in a whole night, so that there is
 * no saying what comes when. None of it is an animal, and none is explained.
 */
import type { BreachState } from '../../contract/breach.ts'
import { STILL_KINDS, type Find, type FindKind, type Journey } from '../../contract/journey.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Tick } from '../../contract/ids.ts'
import type { Isle } from '../areas/state.ts'
import { FINDS } from '../data/journey.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import type { Collider } from '../geom/shapes.ts'
import { collidersIn } from '../geom/colliders.ts'
import { dealt } from './dealt.ts'
import { FIND_BODIES } from './findPlaces.ts'
import { BY_THE_WAYS, footingOf, onwardTo, openNear, type Gait } from '../ground/ways.ts'
import { groundAt, worldOf } from '../ground/world.ts'
import { cellCentreWorld } from '../ids.ts'
import { createRng } from '../rng.ts'
import { openBetween } from '../ground/sight.ts'
import { underGround } from '../breach/aloft.ts'

/** Which of them an area of the night has: all the kinds over all its areas, in an order of the island's own, the first areas the more; where the areas are more than they, now and then one has none. */
export function findsOf(isle: Pick<Isle, 'seed'>, j: Pick<Journey, 'areas' | 'seen'>): readonly FindKind[] {
  const deck = [...FINDS.kinds], rng = createRng(isle.seed).fork('finds'), order: FindKind[] = []
  while (deck.length > 0) order.push(deck.splice(rng.int(deck.length), 1)[0]!)
  const n = Math.max(1, j.areas.length), k = j.seen.length - 1
  return n > order.length ? dealt(order.length, n, k).map((i) => order[i]!) : order.filter((_, i) => i % n === k)
}

/** Everything of the area that is something to him already: what burns, what stands with a roof, where he goes down, what stirs. */
function known(level: BreachLevel): (p: Vec2) => number {
  const { land, houses, way } = level
  const at: Vec2[] = [
    ...(land?.lamps ?? []).filter((l) => l.on).map((l) => l.at), ...(land?.things ?? []).filter((t) => t.asset === 'prop.ices' || t.asset === 'prop.flags').map((t) => t.at),
    ...(land?.crossings ?? []).map((c) => scale(add(c.a, c.b), 0.5)), ...level.stations.map((s) => cellCentreWorld(s.cell, level.cellWorldMetres)),
    ...(level.rooms ?? []).flatMap((r) => r.pens.flatMap((h) => [h.gate.inside, h.gate.at])), ...(way === undefined ? [] : [way.town.gate.at, way.airfield.radio]),
  ]
  const boxes = houses?.area ?? []
  const toBox = (p: Vec2, b: (typeof boxes)[number]): number => { const x = Math.max(b.min.x - p.x, 0, p.x - b.max.x), z = Math.max(b.min.z - p.z, 0, p.z - b.max.z); return Math.max(x, z) }
  return (p) => Math.min(...at.map((q) => distance(p, q)), ...boxes.map((b) => toBox(p, b)))
}

/** They are set by the ways he goes on foot between the gate and every pen's door, and on the landing the airfield and the chair, where those are farthest from anything. */
export function layFinds(level: BreachLevel, kinds: readonly FindKind[], by: Gait = BY_THE_WAYS): readonly Find[] {
  const { way } = level, pens = (level.rooms ?? []).flatMap((r) => r.pens.map((h) => h.gate.inside))
  if (kinds.length === 0 || way === undefined || level.land === undefined || pens.length === 0) return []
  const spot = (p: Vec2): { x: number; z: number; y: number } => ({ x: p.x, z: p.z, y: groundAt(level, p) })
  const to = [way.town.at, ...(level.byRoad === true ? [] : [way.airfield.radio])]
  const off = known(level), along: { readonly at: Vec2; readonly on: Vec2; readonly gap: number }[] = []
  // The ways to one place are read off one field: every pen's door to the gate, and on the landing to the airfield too.
  for (const b of to) for (const a of [...pens, ...(level.byRoad === true ? [] : [cellCentreWorld(level.door, level.cellWorldMetres)])]) {
    if (distance(a, b) < FINDS.clear * 2) continue
    const goal = spot(b)
    for (let p = spot(a), k = 0; k < 120; k++) {
      const on = onwardTo(level, p, goal, FINDS.every, by)
      if (on === null || on.metres < FINDS.every || distance(on.aim, p) < 0.5) break
      const at = { x: on.aim.x, z: on.aim.z }
      along.push({ at, on: scale(sub(at, p), 1 / distance(at, p)), gap: off(at) })
      p = on.aim
    }
  }
  // Nothing stands within so far of it, and no fern before it.
  const leaves = level.land.stands, set = worldOf(level).set, open = (p: Vec2, room: number): boolean => collidersIn(set, { min: { x: p.x - room, z: p.z - room }, max: { x: p.x + room, z: p.z + room } }, (c) => c.blocksMove).length === 0 && !leaves.some((s) => distance(s.at, p) < s.radius + (s.half ?? 0) + room * 0.7)
  const out: Find[] = []
  for (const kind of kinds) {
    const free = (p: Vec2): number => Math.min(...out.map((f) => distance(f.at, p) * 0.5), Infinity)
    const best = [...along].map((w) => ({ ...w, gap: Math.min(w.gap, free(w.at)) })).filter((w) => w.gap >= FINDS.clear).sort((x, y) => y.gap - x.gap)
    // Beside his way and not on it, on open ground, in plain sight of it.
    // The emptiest first; where the ground is all ferns, a smaller clearing.
    for (const { w, room } of FINDS.room.flatMap((room) => best.slice(0, FINDS.tries).map((w) => ({ w, room })))) {
      const side = { x: -w.on.z, z: w.on.x }
      const at = [1, -1].flatMap((h) => FINDS.aside.map((m) => add(w.at, scale(side, h * m)))).flatMap((p): Vec2[] => { const o = openNear(level, 'person', spot(p), 1.5); return o === null ? [] : [{ x: o.x, z: o.z }] })
        .find((p) => off(p) >= FINDS.clear * 0.8 && open(p, room) && !['water', 'thicket', 'mud'].includes(footingOf(level, p, groundAt(level, p))) && Math.abs(groundAt(level, p) - groundAt(level, w.at)) < 1.2 && openBetween(level, w.at, p, 0.3))
      if (at === undefined) continue
      const to = sub(w.at, at)
      out.push({ kind, at, facing: exact.atan2(to.x, to.z) })
      break
    }
  }
  return out
}

/** The area with them set in it, what stands of them with its body. */
export const withFinds = (level: BreachLevel, kinds: readonly FindKind[], by?: Gait): BreachLevel => setDown(level, layFinds(level, kinds, by))
/** Those finds on it, each with its body. */
export function setDown(level: BreachLevel, finds: readonly Find[]): BreachLevel {
  if (finds.length === 0) return level
  const bodies = finds.flatMap((f, i) => FIND_BODIES[f.kind].map((b, k): Collider => {
    const [c, s] = [exact.cos(f.facing), exact.sin(f.facing)], [x, z] = b.at, center = { x: f.at.x + x * c + z * s, z: f.at.z - x * s + z * c }, y = groundAt(level, center)
    return { id: `find:${i}:${k}`, shape: { kind: 'circle', center, radius: b.radius }, blocksMove: true, blocksSight: false, band: { from: y - 0.5, to: y + b.high } }
  }))
  return { ...level, finds, geometry: { ...level.geometry, colliders: [...level.geometry.colliders, ...bodies] } }
}

/** Whether he has come to one of them, by the tick: from there on it does its one thing (view/findsView.ts). */
export function stepFinds(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState {
  const { finds } = level
  if (finds === undefined || finds.length === 0 || underGround(level, b.player)) return b
  const met = b.finds ?? finds.map(() => null), now = finds.map((f, i): Tick | null => met[i] ?? (distance(f.at, b.player.at) <= FINDS.near[f.kind] ? b.tick : null))
  finds.forEach((f, i) => { if ((met[i] ?? null) === null && now[i] !== null) events.push({ kind: 'find', what: f.kind, at: f.at }) })
  if (now.every((t, i) => t === (met[i] ?? null))) return b
  // 388, 392 (playtest far-8: the tap, the easel, the kite, the telephone and the tune all stopped as it came: "the fifth of the kind"): the first of them in a night does, and no other.
  const first = b.stopped === undefined ? finds.findIndex((f, i) => canStop(f.kind) && f.over !== true && (met[i] ?? null) === null && now[i] !== null) : -1
  return { ...b, finds: now, ...(first < 0 ? {} : { stopped: first }) }
}
/** Whether it goes on by itself and may stop as he comes to it: what somebody left at a light, and the set that plays; a telephone is hung up and a tap turned off by his hand (byHand.ts). */
export const canStop = (k: FindKind): boolean => k === 'radio' || (k !== 'telephone' && k !== 'tap' && (STILL_KINDS as readonly FindKind[]).includes(k))

/** Seconds since he came to the `i`th; null: he has not. */
export const metFor = (b: Pick<BreachState, 'finds' | 'tick'>, i: number): number | null => { const t = b.finds?.[i] ?? null; return t === null ? null : (b.tick - t) / TICK_HZ }
