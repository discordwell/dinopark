/** R377: what is met where his ways are emptiest (data/passing.ts): dealt out over the legs of the night, laid with the ground, and how he comes to one. */
import type { BreachState } from '../../contract/breach.ts'
import type { Journey, Passing } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Isle } from '../areas/state.ts'
import { nothingAfterHim } from '../breach/mapNight.ts'
import { nothingAtAll } from '../breach/sirens.ts'
import { PASSING, PASSING_KINDS, type PassingKind } from '../data/passing.ts'
import { TICK_HZ } from '../data/scale.ts'
import { PLAYER } from '../data/breach.ts'
import { LAND } from '../data/land.ts'
import * as exact from '../geom/exactMath.ts'
import { clear } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { createRng } from '../rng.ts'
import { metresOf, pointAlong } from './roadLine.ts'
import { walked } from './tide.ts'

/** Which a leg has: all the kinds in an order of the island's own, so many an area and so many a road. */
export function passingOf(isle: Pick<Isle, 'seed'>, j: Pick<Journey, 'seen' | 'leg'>): readonly PassingKind[] {
  const deck = [...PASSING_KINDS], rng = createRng(isle.seed).fork('passing'), order: PassingKind[] = []
  while (deck.length > 0) order.push(deck.splice(rng.int(deck.length), 1)[0]!)
  const both = PASSING.area + PASSING.road, from = (j.seen.length - 1) * both
  return j.leg.kind === 'area' ? order.slice(from, from + PASSING.area) : order.slice(from + PASSING.area, from + both)
}

/** Where they lie: on the ways he goes, the more of them go by the better, farthest from whoever walks a round there and from all that is something to him. */
export function withPassing(level: BreachLevel, kinds: readonly PassingKind[]): BreachLevel {
  if (kinds.length === 0 || level.way === undefined) return level
  const P = PASSING, { road } = level, gate = level.way.town.at
  const lines = road !== undefined ? road.lines : (level.rooms ?? []).flatMap((r) => r.hatches.map((h) => walked(level, h.gate.outside, gate)))
  const known: Vec2[] = [gate, ...level.stations.map((s) => cellCentreWorld(s.cell, level.cellWorldMetres)), ...(level.rooms ?? []).flatMap((r) => r.hatches.map((h) => h.at)), ...(level.finds ?? []).map((f) => f.at), ...(road?.ends ?? []).map((e) => e.at)]
  const rounds = (level.prowl?.rounds ?? []).flatMap((r) => [r.home, ...r.ring]), at: { readonly p: Vec2; readonly on: Vec2; readonly worth: number }[] = []
  for (const line of lines) for (let s = P.every; s < metresOf(line) - P.every; s += P.every) {
    const { at: p, along: on } = pointAlong(line, s)
    if (at.some((q) => distance(q.p, p) < P.every * 0.7) || known.some((k) => distance(k, p) < P.off)) continue
    const gone = lines.filter((l) => l.some((q) => distance(q, p) < 10)).length / lines.length
    at.push({ p, on, worth: Math.min(90, ...rounds.map((q) => distance(q, p))) * (0.5 + gone) })
  }
  at.sort((a, b) => b.worth - a.worth)
  const passing: Passing[] = [], rng = createRng(level.seed).fork('passing')
  for (const what of kinds) {
    const hand = rng.next() < 0.5 ? 1 : -1, put = (q: (typeof at)[number]): Passing => ({ what, at: q.p, on: q.on, hand })
    const q = at.find((x) => passing.every((o) => distance(o.at, x.p) >= P.apart) && (what !== 'lamp' || lampBefore(level, put(x), false) >= 0 || lampBefore(level, put(x), true) >= 0))
    if (q !== undefined) passing.push(put(q))
  }
  return passing.length === 0 ? level : { ...level, passing }
}

/** Whether he has come to one, with nothing else about: from then on it does its one thing (view/passingView.ts). */
export function stepPassing(level: BreachLevel, b: BreachState): BreachState {
  const { passing } = level, { player } = b, P = PASSING
  if (passing === undefined || (b.tick as number) % 5 !== 0 || player.underground !== null || player.inside !== null || player.jeep !== undefined || player.up !== undefined || b.opening !== null) return b
  const i = passing.findIndex((x, k) => (b.passed?.[k] ?? null) === null && distance(x.at, player.at) <= P.near)
  const it = passing[i], back = it !== undefined && (player.at.x - it.at.x) * it.on.x + (player.at.z - it.at.z) * it.on.z > 0
  if (it === undefined || (it.what === 'lamp' && lampBefore(level, it, back) < 0) || !nothingAfterHim(b) || nothingAtAll(level, b) || b.tide !== undefined || b.actors.some((a) => a.pack !== null && a.mode !== 'dead' && distance(a.at, player.at) < P.clear)) return b
  return { ...b, passed: passing.map((_, k) => (k === i ? { since: b.tick, from: player.walkedMetres, back } : (b.passed?.[k] ?? null))) }
}

/** The one that goes on now: which, and the seconds since he came to it. */
export function passingNow(level: Pick<BreachLevel, 'passing'>, b: Pick<BreachState, 'passed' | 'tick'>): { readonly i: number; readonly it: Passing; readonly seconds: number; readonly back: boolean; readonly from: number } | null {
  const i = b.passed?.findLastIndex((p) => p !== null && b.tick - p.since < 30 * TICK_HZ) ?? -1
  return i < 0 ? null : { i, it: level.passing![i]!, seconds: (b.tick - b.passed![i]!.since) / TICK_HZ, back: b.passed![i]!.back, from: b.passed![i]!.from }
}

/** The nearest of the land's lamps that burns before him as he comes to `it`, in sight; -1: none. */
const before = new WeakMap<Passing, readonly [number, number]>()
function lampBefore(level: BreachLevel, it: Passing, back: boolean): number {
  let both = before.get(it)
  if (both === undefined) {
    const L = PASSING.lamp, eye = { ...it.at, y: groundAt(level, it.at) + PLAYER.eyeHeight }
    const one = (way: number): number => {
      let best = -1, near: number = L.to
      ;(level.land?.lamps ?? []).forEach((l, k) => {
        const dx = l.at.x - it.at.x, dz = l.at.z - it.at.z, d = exact.hypot2(dx, dz)
        if (l.on && d >= L.from && d < near && ((dx * it.on.x + dz * it.on.z) * way) / d > 1 - L.within && clear(level, eye, { ...l.at, y: groundAt(level, l.at) + LAND.lamp.head })) [best, near] = [k, d]
      })
      return best
    }
    before.set(it, (both = [one(1), one(-1)]))
  }
  return both[back ? 1 : 0]
}

/** Whether the land's lamp `i` is out for `lamp` now. */
export function lampPassed(level: BreachLevel, b: Pick<BreachState, 'passed' | 'tick'>, i: number): boolean {
  const now = passingNow(level, b), L = PASSING.lamp
  if (now === null || now.it.what !== 'lamp' || now.seconds > L.seconds || L.stutters.some(([from, to]) => now.seconds >= from && now.seconds < to)) return false
  return lampBefore(level, now.it, now.back) === i
}
