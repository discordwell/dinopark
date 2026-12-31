/** R377: what is met where his ways are emptiest (data/passing.ts): dealt out over the legs of the night, laid with the ground, and how he comes to one. */
import { onFoot } from '../breach/roomPlace.ts'
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { Journey, PassingPlace } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Isle } from '../areas/state.ts'
import { nothingAfterHim } from '../breach/mapNight.ts'
import { nothingAtAll } from '../breach/silences.ts'
import { bigOneNear } from '../breach/animals/bigOneNight.ts'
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
import type { Gait } from '../ground/ways.ts'
import { walked } from './tide.ts'
import { underGround } from '../breach/aloft.ts'

/** Which a leg has: all the kinds in an order of the island's own, so many an area and so many a road. */
export function passingOf(isle: Pick<Isle, 'seed'>, j: Pick<Journey, 'seen' | 'leg'>): readonly PassingKind[] {
  const deck = [...PASSING_KINDS], rng = createRng(isle.seed).fork('passing'), order: PassingKind[] = []
  while (deck.length > 0) order.push(deck.splice(rng.int(deck.length), 1)[0]!)
  const { area, landing, road } = PASSING, nth = j.seen.length - 1, from = nth === 0 ? 0 : landing + road + (nth - 1) * (area + road), has = nth === 0 ? landing : area
  return j.leg.kind === 'area' ? order.slice(from, from + has) : j.leg.road.to.includes('town') ? [] : order.slice(from + has, from + has + road)
}

/** The places for them, all along the ways he goes. */
export function withPassing(level: BreachLevel, kinds: readonly PassingKind[], by?: Gait): BreachLevel {
  if (kinds.length === 0 || level.way === undefined) return level
  const P = PASSING, { road } = level, gate = level.way.town.at, rng = createRng(level.seed).fork('passing')
  const lines = road !== undefined ? road.lines : (level.rooms ?? []).flatMap((r) => r.pens.map((h) => walked(level, onFoot(h).outside, gate, by)))
  const known: Vec2[] = [gate, ...level.stations.map((s) => cellCentreWorld(s.cell, level.cellWorldMetres)), ...(level.finds ?? []).map((f) => f.at), ...(road?.ends ?? []).map((e) => e.at)], places: PassingPlace[] = []
  for (const line of lines) for (let s = P.every / 2; s < metresOf(line); s += P.every / 3) {
    const { at, along: on } = pointAlong(line, s)
    if (places.every((q) => distance(q.at, at) >= P.every) && known.every((k) => distance(k, at) >= P.off)) places.push({ at, on, hand: rng.next() < 0.5 ? 1 : -1 })
  }
  return places.length === 0 ? level : { ...level, passing: { places, kinds } }
}

/** Whether something living is heard by him this tick: a voice, a call, a thing that stirs, or feet. */
const livingHeard = (b: BreachState, events: readonly GameEvent[]): boolean =>
  bigOneNear(b) || events.some((e) => (e.kind === 'prowl' && distance(e.at, b.player.at) <= PASSING.heard * 1.4) || (e.kind === 'nightStirs' && (e.what === 'call' || e.what === 'small')) || e.kind === 'shot' || e.kind === 'bigOneCalls' || e.kind === 'tell') || b.actors.some((a) => a.pack !== null && a.mode !== 'dead' && ['walks', 'goes', 'runs'].includes(a.prowl?.does ?? '') && distance(a.at, b.player.at) <= PASSING.heard * 0.65)

/** As he comes to a place, having heard and met nothing living for a while: the next of the leg's things that can be there. From then on it does it (view/passingView.ts). */
export function stepPassing(level: BreachLevel, b: BreachState, events: readonly GameEvent[]): BreachState {
  const { passing } = level, { player } = b, P = PASSING
  if (passing === undefined || b.opening !== null) return b
  const was = b.passed ?? { quiet: b.tick, met: [] }
  if (underGround(level, player) || player.inside !== null || player.jeep !== undefined || player.up !== undefined || b.tide !== undefined || !nothingAfterHim(b) || livingHeard(b, events)) return { ...b, passed: { ...was, quiet: b.tick } }
  if (was.met.length >= passing.kinds.length || (b.tick as number) % 5 !== 0 || b.tick - was.quiet < P.quiet * TICK_HZ || nothingAtAll(level, b)) return b.passed === undefined ? { ...b, passed: was } : b
  const place = passing.places.findIndex((x) => distance(x.at, player.at) <= P.near)
  if (place < 0 || b.actors.some((a) => a.pack !== null && a.mode !== 'dead' && distance(a.at, player.at) < P.clear)) return b
  const it = passing.places[place]!, back = (b.trail.at(-6) !== undefined ? (player.at.x - b.trail.at(-6)!.at.x) * it.on.x + (player.at.z - b.trail.at(-6)!.at.z) * it.on.z : 1) < 0
  const what = passing.kinds.find((k) => was.met.every((m) => m.what !== k) && (k === 'lamp' ? lampBefore(level, it, back) >= 0 : unseen(level, it, k, back)))
  return what === undefined ? b : { ...b, passed: { quiet: b.tick, met: [...was.met, { what, place, since: b.tick, from: player.walkedMetres, back }] } }
}

/** The one that goes on now, and the seconds since he came to it. */
export function passingNow(level: Pick<BreachLevel, 'passing'>, b: Pick<BreachState, 'passed' | 'tick'>): { readonly it: PassingPlace; readonly what: PassingKind; readonly n: number; readonly seconds: number; readonly back: boolean; readonly from: number } | null {
  const n = (b.passed?.met.length ?? 0) - 1, m = b.passed?.met[n]
  return m === undefined || b.tick - m.since > 30 * TICK_HZ ? null : { it: level.passing!.places[m.place]!, what: m.what, n, seconds: (b.tick - m.since) / TICK_HZ, back: m.back, from: m.from }
}

/** So far on along his way from `from` and so far to the place's side. */
export function besideHim(it: PassingPlace, back: boolean, from: Vec2, ahead: number, aside: number): Vec2 {
  const on = back ? -ahead : ahead
  return { x: from.x + it.on.x * on - it.on.z * it.hand * aside, z: from.z + it.on.z * on + it.on.x * it.hand * aside }
}

/** Whether what makes `what` would be out of his sight all the while, walking on past `it`. */
const hidden = new WeakMap<PassingPlace, Map<string, boolean>>()
function unseen(level: BreachLevel, it: PassingPlace, what: PassingKind, back: boolean): boolean {
  let known = hidden.get(it)
  if (known === undefined) hidden.set(it, (known = new Map()))
  const key = `${what}${back}`, was = known.get(key)
  if (was !== undefined) return was
  const { near, paces } = PASSING, he = (seconds: number): Vec2 => besideHim(it, back, it.at, seconds * PLAYER.walk - near, 0)
  const from: (readonly [Vec2, Vec2])[] = what === 'paces' ? [0, 2, 4].map((s) => [he(s), besideHim(it, back, he(s), -paces.behind, paces.aside)] as const) : PASSING.beats[what].map(([s, , ahead, aside]) => [he(s), besideHim(it, back, it.at, ahead, aside)] as const)
  const is = from.every(([eye, at]) => !clear(level, { ...eye, y: groundAt(level, eye) + PLAYER.eyeHeight }, { ...at, y: groundAt(level, at) + 0.8 }))
  known.set(key, is)
  return is
}

/** The nearest of the land's lamps that burns before him as he comes to `it`, in sight; -1: none. */
const before = new WeakMap<PassingPlace, readonly [number, number]>()
function lampBefore(level: BreachLevel, it: PassingPlace, back: boolean): number {
  let both = before.get(it)
  if (both === undefined) {
    const L = PASSING.lamp, eye = { ...it.at, y: groundAt(level, it.at) + PLAYER.eyeHeight }
    const one = (way: number): number => {
      let best = -1, near: number = L.to
      ;(level.land?.lamps ?? []).forEach((l, k) => {
        const dx = l.at.x - it.at.x, dz = l.at.z - it.at.z, d = exact.hypot2(dx, dz)
        if (l.on && d >= L.from && d < near && ((dx * it.on.x + dz * it.on.z) * way) / d > L.within && clear(level, eye, { ...l.at, y: groundAt(level, l.at) + LAND.lamp.head })) [best, near] = [k, d]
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
  if (now === null || now.what !== 'lamp' || now.seconds > L.seconds || L.stutters.some(([from, to]) => now.seconds >= from && now.seconds < to)) return false
  return lampBefore(level, now.it, now.back) === i
}
