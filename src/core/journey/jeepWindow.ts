/**
 * What runs beside his jeep is a danger (far-4, 88: "raptors run beside both windows for ten seconds and do nothing: danger never real; steering does almost nothing"). One at a time draws in to a
 * window, barks there, and after a moment has its head in and bites; unless he has turned the wheel by then: into it, and the jeep's side throws it off the road; or away, and its jaws shut on
 * nothing. Whoever is hurt already loses a lamp by it and not his life: no death at a wheel that a player who drives for the first time could not have helped. One tick at a time, pure.
 */
import type { AnimalTickResult, BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { JeepNight } from '../../contract/journey.ts'
import { JEEP } from '../data/journey.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { sub } from '../geom/vec2.ts'
import { byMotor, type Motor } from './jeepCalls.ts'

const W = JEEP.window
type Hits = AnimalTickResult['hits']

/** The jeep he drives a tick later, who is at its window, and the bite if there is one. */
export function atTheWindow(b: BreachState, motor: Motor | undefined, events: GameEvent[]): { readonly state: BreachState; readonly hits: Hits } {
  const id = b.player.jeep?.id, n = id === undefined ? undefined : b.jeeps![id]!
  if (id === undefined || n === undefined || motor === undefined || n.road === undefined) return { state: b, hits: [] }
  const set = (to: JeepNight): BreachState => ({ ...b, jeeps: b.jeeps!.map((x, i) => (i === id ? to : x)) })
  const goes = motor.dead === undefined && motor.pace > W.pace && motor.held !== true, tick = b.tick as number, { window: at, ...rest } = n
  if (at !== undefined) {
    const a = b.actors[at.actor]!, since = (tick - (at.since as number)) / TICK_HZ
    if (!goes || a.mode === 'dead') return { state: set({ ...rest, windowAt: b.tick }), hits: [] }
    // His answer is the wheel, over far enough at any time since it barked.
    const lean = (n.lean ?? 0) * at.hand, turned = at.turned ?? (Math.abs(lean) >= W.leans && since > 0.15 ? (lean > 0 ? 'into' : 'away') : undefined)
    if (turned === 'into') {
      events.push({ kind: 'jeep', id, at: n.at, what: 'struck' }, { kind: 'prowl', pack: a.pack!, actor: a.id, at: a.at, what: 'givesUp' })
      return { state: { ...set({ ...rest, windowAt: b.tick }), prowl: b.prowl!.map((m) => { if (m.pack !== a.pack) return m; const { follows: _f, ...gone } = m; return { ...gone, knows: 'givingUp' as const, since: b.tick } }) }, hits: [] }
    }
    if (since < (n.windowAt === undefined ? W.warnsFirst : W.warns)) return { state: turned === at.turned ? b : set({ ...n, window: { ...at, turned: 'away' } }), hits: [] }
    const done = set({ ...rest, windowAt: b.tick, bitten: (n.bitten ?? 0) + (turned === undefined ? 1 : 0) })
    if (turned !== undefined) return { state: done, hits: [] }
    events.push({ kind: 'jeep', id, at: n.at, what: 'struck' })
    if (b.hurt !== undefined) { events.push({ kind: 'jeep', id, at: n.at, what: 'dark' }); return { state: done, hits: [] } }
    return { state: done, hits: [{ by: a.id, at: a.at, cause: a.cause ?? { kind: 'headline' }, large: false }] }
  }
  if (!goes || motor.left < W.least || tick - ((n.windowAt as number | undefined) ?? (b.player.jeep!.since as number) + W.first * TICK_HZ) < W.again * TICK_HZ) return { state: b, hits: [] }
  // The nearest that runs level with him, on either hand.
  const packs = new Set((b.prowl ?? []).filter(byMotor).map((m) => m.pack)), { ahead } = motor
  const by = b.actors.filter((a) => a.mode !== 'dead' && a.pack !== null && packs.has(a.pack)).map((a) => { const d = sub(a.at, n.at); return { a, along: d.x * ahead.x + d.z * ahead.z, off: d.z * ahead.x - d.x * ahead.z } })
    .filter((x) => x.along > -W.behind && x.along < W.ahead && Math.abs(x.off) < W.beside).sort((x, y) => exact.hypot2(x.along, x.off) - exact.hypot2(y.along, y.off) || x.a.id - y.a.id)[0]
  if (by === undefined) return { state: b, hits: [] }
  events.push({ kind: 'prowl', pack: by.a.pack!, actor: by.a.id, at: by.a.at, what: 'bark' })
  return { state: set({ ...n, window: { actor: by.a.id, hand: by.off > 0 ? 1 : -1, since: b.tick } }), hits: [] }
}
