/** R377: what is seen and heard of them after the last sensor (breach/tide.ts): their prints over his ways, the wire by the gate, and far off their calls, one answering another, each time farther on. */
import type { BreachState } from '../../contract/breach.ts'
import type { TideLevel } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, OpeningMoment, SoundCue } from '../../contract/view.ts'
import { nothingAfterHim } from '../breach/mapNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { TIDE } from '../data/tide.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { footingOf, rings } from '../ground/ways.ts'
import { feetOf, groundAt } from '../ground/world.ts'
import { metresOf, offLine, pointAlong } from '../journey/roadLine.ts'
import { rested } from '../land/rests.ts'
import { createRng } from '../rng.ts'
import { entity, v3 } from './parkPlan.ts'
import { underGround } from '../breach/aloft.ts'

/** The park's own toy among what visitors leave (prop.left). */
const PIP = 1
const PRINT = ['raptor', 'crested', 'heavy', 'king', 'many'] as const

export function tideEntities(level: BreachLevel, b: BreachState): EntityView[] {
  const T = level.tide!, p = b.player.at, seen = level.road !== undefined || b.tide !== undefined, on = (x: number, z: number): number => groundAt(level, { x, z })
  const wire = (T.wire?.bays ?? []).flatMap((w, i): EntityView[] => {
    if (distance(w.at, p) > 90) return []
    // The bay they went over lies out from its foot, along the way they went.
    const flat = b.tide !== undefined && i === T.wire!.over
    return [entity(`tide:wire:${i}`, flat ? 'fence.pressed' : 'fence.wire', v3(w.at.x, groundAt(level, w.at), w.at.z), { facing: flat ? outward(level) : w.facing, length: 8 })]
  })
  if (!seen) return wire
  return [
    ...wire,
    ...T.left.map((x) => (x.what === 'kill' ? entity('tide:kill', 'animal.gallimimus', v3(x.at.x, groundAt(level, x.at), x.at.z), { facing: x.facing, clip: 'death', clipTime: 60 }) : rested(on, entity('tide:toy', 'prop.left', v3(x.at.x, 0, x.at.z), { facing: x.facing, variant: PIP })))),
    ...T.prints.flatMap((f, i): EntityView[] => (distance(f.at, p) > TIDE.trails.seen ? [] : [printEntity(level, `tide:print:${i}`, f, i)])),
  ]
}
/** One print, or a piece of trodden ground, as it lies. */
export const printEntity = (level: BreachLevel, key: string, f: TideLevel['prints'][number], i = 0): EntityView =>
  onIt(rested((x, z) => groundAt(level, { x, z }), entity(key, f.of === 'many' ? 'prop.trodden' : 'prop.print', v3(f.at.x, 0, f.at.z), { facing: f.facing, scale: TIDE.prints[f.of].size, variant: f.of === 'many' ? i % 4 : PRINT.indexOf(f.of) })), (f.of === 'many' ? 0.012 : 0.022) + (hard(level, f) ? 0 : 0.05))
/** Whether a print lies on paving or the road: grass and earth are drawn a little over the ground one walks on, and would cover it. */
const lies = new WeakMap<object, boolean>()
function hard(level: BreachLevel, f: TideLevel['prints'][number]): boolean {
  let on = lies.get(f)
  if (on === undefined) lies.set(f, (on = rings(footingOf(level, f.at, groundAt(level, f.at)))))
  return on
}
/** So much over the ground, that the ground does not come through it. */
const onIt = (e: EntityView, by: number): EntityView => ({ ...e, at: { ...e.at, y: e.at.y + by } })
/** The way out of this ground at its gate, as an entity's front looks. */
const outward = (level: BreachLevel): number => { const { yaw } = level.way!.town.gate; return exact.atan2(exact.sin(yaw), exact.cos(yaw)) }

interface Call { readonly at: number; readonly voice: number; /** How far on their way, over the one that calls first; and to which side of it. */ readonly on: number; readonly aside: number; readonly heavy: boolean }
const known = new WeakMap<TideLevel, readonly Call[]>()
/** All the calls there will be, seconds from the first moment he can hear them, in twelve minutes. */
function callsOf(T: TideLevel, seed: number): readonly Call[] {
  let all = known.get(T)
  if (all === undefined) {
    const C = TIDE.calls, rng = createRng(seed).fork('calls'), out: Call[] = [], voice = (k: TideLevel['kinds'][number]): number => (k === 'velociraptor' ? 1 : k === 'dilophosaurus' ? 2 : k === 'tyrannosaurus' ? 4 : 3)
    const hunts = T.kinds.filter((k) => voice(k) < 3), heavy = T.kinds.filter((k) => voice(k) > 2), between = ([from, to]: readonly [number, number]): number => from + (to - from) * rng.next()
    for (let t = 0, k = 0; t < 720; t += between(C.gaps), k++) {
      const big = heavy.length > 0 && k % C.heavy === 1, first = big ? heavy[rng.int(heavy.length)]! : (hunts[rng.int(Math.max(1, hunts.length))] ?? 'velociraptor'), side = (rng.next() * 2 - 1) * C.wide
      out.push({ at: t, voice: voice(first), on: 0, aside: side, heavy: big })
      if (k % C.alone === C.alone - 1) continue
      const other = hunts.find((h) => h !== first) ?? hunts[0] ?? first, after = between(C.answers), on = between(C.on)
      out.push({ at: t + after, voice: voice(other), on, aside: -side * (0.4 + 0.6 * rng.next()), heavy: false })
      if (big || rng.next() < 0.35) out.push({ at: t + after + between(C.answers), voice: voice(first), on: on + between(C.on), aside: side * 0.6, heavy: false })
    }
    known.set(T, (all = out))
  }
  return all
}

/** How far along their way they are by now, and how loud; null: he hears nothing of them. */
function whereNow(level: BreachLevel, T: TideLevel, b: BreachState): { readonly since: number; readonly along: number } | null {
  if (level.road === undefined) {
    if (b.tide?.up === undefined) return null
    const since = (b.tick - b.tide.up) / TICK_HZ - TIDE.calls.first, gate = offLine(T.way, level.way!.town.gate.at).along
    return { since, along: gate + Math.min(TIDE.calls.most, TIDE.calls.ahead + TIDE.calls.pace * Math.max(0, since)) }
  }
  const R = TIDE.road, line = T.way, since = b.tick / TICK_HZ - R.first
  if (distance(b.player.at, level.way!.town.gate.at) < R.still) return null
  return { since, along: Math.min(metresOf(line) - 10, Math.max(offLine(line, b.player.at).along + R.ahead, R.ahead + R.pace * Math.max(0, since))) }
}

export function tideMoments(level: BreachLevel, b: BreachState): OpeningMoment[] {
  const T = level.tide
  if (T === undefined || underGround(level, b.player)) return []
  const out: OpeningMoment[] = [], now = whereNow(level, T, b), C = TIDE.calls, you = b.player.at
  const put = (key: string, sound: SoundCue['sound'], at: Vec2, volume: number, count?: number): void => void out.push({ key: `tide:${key}`, cue: { sound, at: v3(at.x, groundAt(level, at) + 2, at.z), volume, ...(count === undefined ? {} : { count }) } })
  // While something is after him he has no ear for them.
  if (now !== null && now.since >= 0 && nothingAfterHim(b)) callsOf(T, level.seed).forEach((c, i) => {
    const steps = c.heavy ? C.treads : null, own = (i * 0.618 + 0.31) % 1, first = steps === null ? 0 : c.at + (i % 2 === 0 ? 1 : -1) * (steps.off[0] + (steps.off[1] - steps.off[0]) * own)
    if (now.since < Math.min(c.at, steps === null ? c.at : first)) return
    const q = pointAlong(T.way, now.along + c.on), side = { x: -q.along.z, z: q.along.x }, from = add(q.at, scale(side, c.aside)), d = Math.max(1, distance(from, you))
    // Heard from where it is, no nearer and no fainter than this.
    const as = Math.max(C.near, Math.min(C.far, d)), at = add(you, scale(sub(from, you), as / d)), loud = C.loud + (C.loudLast - C.loud) * Math.min(1, now.since / C.fades)
    if (now.since < c.at + 0.5) put(`call:${i}`, 'far.call', at, loud, c.voice)
    if (steps !== null && d <= steps.most) for (let k = 0; k < 2 + (i % 2); k++) { const t = first + k * (steps.every[0] + (steps.every[1] - steps.every[0]) * own); if (now.since >= t && now.since < t + 0.5) put(`tread:${i}:${k}`, 'felt.tread', d < 26 ? add(you, scale(sub(from, you), 26 / d)) : from, steps.loud) }
  })
  // The one by the gate breathes.
  const one = b.tide?.one, a = one === undefined ? undefined : b.actors[one.id]
  if (a !== undefined && a.mode === 'prowl' && a.prowl?.does === 'listens' && distance(a.at, you) <= TIDE.one.breath) {
    const t = b.tick / TICK_HZ, k = Math.floor(t / TIDE.one.breathEvery)
    if (t - k * TIDE.one.breathEvery < 0.5) out.push({ key: `tide:breath:${k}`, cue: { sound: 'animal.breath', at: v3(a.at.x, feetOf(level, a) + 1.6, a.at.z), volume: 0.6 } })
  }
  return out
}
