/**
 * What runs beside his jeep is a danger (far-4, 88: "raptors run beside both windows for ten seconds and do nothing: danger never real; steering does almost nothing"). One at a time draws in to a
 * window, barks there, and after a moment has its head in and bites; unless he has turned the wheel by then: into it, and the jeep's side throws it off the road; or away, and its jaws shut on
 * nothing. While the jeep rolls whoever is hurt already loses a lamp by it and not his life: no death at a wheel that a player who drives for the first time could not have helped.
 *
 * R375 (the driver who hides began again in 9 nights of 24, bleeding from a bite at full speed): the first of a drive has run at him as the motor caught, and bites at any pace ("the picture of
 * the night ... fair", far-6). After that a jeep at a fair pace is faster than they are: one gallops at the window, throws itself at the door and is left behind. Where he creeps, by a fork or by
 * his own doing, or stands with the motor running, it bites, and does it again. One tick at a time, pure.
 *
 * R396 (far-8: "half fair: did not know that one can be bitten in there, nor what I could have done"): the first of a drive shuts its jaws on the frame of the window beside his face, and barks again. From then
 * on he knows it, and has as long again: at a fair pace it falls behind there, and by the wheel; its second is in him.
 */
import type { AnimalTickResult, BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { PackId } from '../../contract/ids.ts'
import type { JeepNight } from '../../contract/journey.ts'
import { JEEP } from '../data/journey.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { sub } from '../geom/vec2.ts'
import { byMotor, isBlown, type Motor } from './jeepCalls.ts'

const W = JEEP.sill
type Hits = AnimalTickResult['hits']

/** A pair that is with it no more: it gives the long call, and has no breath for him for a while, so that he sees it stay behind. Until R375 it took the motor up again in the same second. */
function leftBehind(b: BreachState, pack: PackId, events: GameEvent[]): BreachState {
  const lead = b.actors.find((a) => a.pack === pack && a.mode !== 'dead')
  if (lead !== undefined) events.push({ kind: 'prowl', pack, actor: lead.id, at: lead.at, what: 'givesUp' })
  return {
    ...b, actors: b.actors.map((a) => (a.pack === pack && a.mode !== 'dead' ? { ...a, standoff: -JEEP.calls.breath } : a)),
    prowl: b.prowl!.map((m) => { if (m.pack !== pack) return m; const { follows: _f, ...gone } = m; return { ...gone, knows: 'givingUp' as const, since: b.tick } }),
  }
}

/** The jeep he drives a tick later, who is at its window, and the bite if there is one; and those that have run themselves out beside it stay behind. */
export function atTheWindow(given: BreachState, motor: Motor | undefined, events: GameEvent[]): { readonly state: BreachState; readonly hits: Hits } {
  const at = given.player.jeep === undefined ? undefined : given.jeeps![given.player.jeep.id]!.sill?.actor, by = at === undefined ? undefined : given.actors[at]!.pack
  const b = motor === undefined ? given : (given.prowl ?? []).filter((m) => m.pack !== by && isBlown(motor, m, given.tick)).reduce((s, m) => leftBehind(s, m.pack, events), given)
  return windowNow(b, motor, events)
}
function windowNow(b: BreachState, motor: Motor | undefined, events: GameEvent[]): { readonly state: BreachState; readonly hits: Hits } {
  const id = b.player.jeep?.id, n = id === undefined ? undefined : b.jeeps![id]!
  if (id === undefined || n === undefined || motor === undefined || n.road === undefined) return { state: b, hits: [] }
  const set = (to: JeepNight): BreachState => ({ ...b, jeeps: b.jeeps!.map((x, i) => (i === id ? to : x)) })
  const goes = motor.dead === undefined && motor.held !== true, rolls = motor.pace > W.rolls, tick = b.tick as number, { sill: at, ...rest } = n
  if (at !== undefined) {
    const a = b.actors[at.actor]!, since = (tick - (at.since as number)) / TICK_HZ
    // Over its last stretch they hang back: no thump of one that is not there (seen by hand).
    if (!goes || a.mode === 'dead' || motor.left < JEEP.calls.last) return { state: set({ ...rest, sillAt: b.tick }), hits: [] }
    // His answer is the wheel, over far enough at any time since it barked.
    const lean = (n.lean ?? 0) * at.hand, turned = at.turned ?? (rolls && Math.abs(lean) >= W.leans && since > 0.15 ? (lean > 0 ? 'into' : 'away') : undefined)
    const first = n.sillAt === undefined && at.snapped !== true, bites = motor.pace < W.fair || (first && (at.since as number) - (b.player.jeep!.since as number) < W.early * TICK_HZ)
    // Thrown off by the wheel; or too slow for him, once it has done what it can.
    if (turned === 'into' || (!bites && since >= (at.snapped === true ? W.falls : W.gallops))) {
      events.push({ kind: 'jeep', id, at: n.at, what: 'struck' })
      return { state: leftBehind(set({ ...rest, sillAt: b.tick }), a.pack!, events), hits: [] }
    }
    if (!bites || since < (first ? W.warnsFirst : W.warns)) return { state: turned === at.turned ? b : set({ ...n, sill: { ...at, turned: 'away' } }), hits: [] }
    if (first && turned === undefined) {
      events.push({ kind: 'jeep', id, at: n.at, what: 'struck' }, { kind: 'prowl', pack: a.pack!, actor: a.id, at: a.at, what: 'bark' })
      return { state: set({ ...n, sill: { actor: at.actor, hand: at.hand, since: b.tick, snapped: true } }), hits: [] }
    }
    const done = set({ ...rest, sillAt: b.tick, bitten: (n.bitten ?? 0) + (turned === undefined ? 1 : 0) })
    if (turned !== undefined) return { state: done, hits: [] }
    events.push({ kind: 'jeep', id, at: n.at, what: 'struck' })
    if (b.hurt !== undefined && rolls) {
      if (n.dark !== true) events.push({ kind: 'jeep', id, at: n.at, what: 'dark' })
      return { state: { ...done, jeeps: done.jeeps!.map((x, i) => (i === id ? { ...x, dark: true as const } : x)) }, hits: [] }
    }
    return { state: done, hits: [{ by: a.id, at: a.at, cause: a.cause ?? { kind: 'headline' }, large: false }] }
  }
  if (!goes || motor.quiet === true || motor.left < JEEP.calls.last || (motor.fork !== undefined && motor.fork > 0 && motor.fork < W.chooses) || tick - ((n.sillAt as number | undefined) ?? (b.player.jeep!.since as number) + W.first * TICK_HZ) < W.again * TICK_HZ) return { state: b, hits: [] }
  // The nearest that runs level with him, on either hand.
  const packs = new Set((b.prowl ?? []).filter(byMotor).map((m) => m.pack)), { ahead } = motor
  const by = b.actors.filter((a) => a.mode !== 'dead' && a.pack !== null && packs.has(a.pack)).map((a) => { const d = sub(a.at, n.at); return { a, along: d.x * ahead.x + d.z * ahead.z, off: d.z * ahead.x - d.x * ahead.z } })
    .filter((x) => x.along > -W.behind && x.along < W.ahead && Math.abs(x.off) < W.beside).sort((x, y) => exact.hypot2(x.along, x.off) - exact.hypot2(y.along, y.off) || x.a.id - y.a.id)[0]
  if (by === undefined) return { state: b, hits: [] }
  events.push({ kind: 'prowl', pack: by.a.pack!, actor: by.a.id, at: by.a.at, what: 'bark' })
  return { state: set({ ...n, sill: { actor: by.a.id, hand: by.off > 0 ? 1 : -1, since: b.tick } }), hits: [] }
}
