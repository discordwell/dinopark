/**
 * R418 (playtest far-10, of its third jeep: "the 3rd time the same joke: no longer funny"; of what ran beside it: "exactly the scene of 1004, 2nd time"): what a car has for him goes by how many he has driven
 * tonight, and not by the road's number. The first is as it always was (jeepCalls.ts, jeepWindow.ts, `crossing` in jeep.ts). The second dies under his hand, and with another battery one alone comes up to his
 * window, looks in and falls back; at its end nobody comes, and its lamps go down by themselves. The third ends at a large one that feeds on the road and does not move. With the fourth there is nobody at all, and
 * a wiper. Nothing that hunts takes up the motor of any but the first. One tick at a time, pure.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { ActorId } from '../../contract/ids.ts'
import type { JeepNight, RoadLevel } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { standGuard } from '../breach/animals/prowl.ts'
import { IGNORING } from '../breach/animals/step.ts'
import { CARS, JEEP } from '../data/journey.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, type Spot, type Vec2 } from '../geom/vec2.ts'
import { openNear } from '../ground/ways.ts'
import { topAt } from '../ground/world.ts'
import { tickOf } from '../ids.ts'
import { offLine, pointAlong, yawAlong } from './roadLine.ts'

/** Which of the night's cars this road's is, from 0: the fourth's scene is every later one's too. A road of a night begun before 2026-12-27 has the first's. */
export const carOf = ({ spec }: Pick<RoadLevel, 'spec'>): 0 | 1 | 2 | 3 => Math.min(3, spec.cars?.drove ?? 0) as 0 | 1 | 2 | 3
/** Whether it is the one with nobody and a wiper: the fourth, or the third on a road that has nothing to feed across it (roadJeeps.ts: the one to the town). */
export const hasWiper = (road: Pick<RoadLevel, 'spec' | 'blocks'>): boolean => carOf(road) === 3 || (carOf(road) === 2 && !road.blocks.some((x) => x.what === 'feeds'))

const since = (b: Pick<BreachState, 'tick'>, t: number): number => ((b.tick as number) - t) / TICK_HZ
const smooth = (t: number): number => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k) }

/** Where the one alone is beside his jeep: metres ahead of its middle, and out to its hand; how much it looks in at him, 0 to 1; null: it is not there. */
export function aloneAt(n: Pick<JeepNight, 'alone'>, tick: number): { readonly ahead: number; readonly aside: number; readonly looks: number } | null {
  const { alone } = n, A = CARS.alone
  if (alone === undefined) return null
  const t = (tick - alone.since) / TICK_HZ, falls = Math.min(A.stays, alone.falls === undefined ? Infinity : (alone.falls - alone.since) / TICK_HZ), left = t - falls
  if (t < 0 || left > A.goes) return null
  const came = smooth(t / A.comes), ahead = A.from + (A.level - A.from) * came - (left > 0 ? A.back * (left / A.goes) * (left / A.goes) : 0)
  // It looks in, looks to the road, and looks in once more.
  const at = (from: number, to: number): number => smooth((t - from) / 0.35) * smooth((to - t) / 0.35)
  return { ahead, aside: alone.hand * (A.wide + (A.off - A.wide) * came), looks: left > 0 ? 0 : Math.max(...A.looks.map(([from, to]) => at(from, to))) }
}

/** What a car's own scene does this tick, after the animals and `crossing` (acts/breach.ts). `events`: this tick's. */
export function stepCarScene(level: BreachLevel, b: BreachState, events: readonly GameEvent[]): BreachState {
  const { road } = level
  if (road === undefined || b.jeeps === undefined) return b
  const car = carOf(road)
  if (car === 0) return b
  let s = b
  // One pair after another: each looks for its way as it sets out, and all of them in one tick were 68 ms of it.
  for (const n of b.jeeps) if (n.caught !== undefined && n.dead === undefined && (b.tick - n.caught) % CARS.off.every === 0) s = outOfTheWay(level, road, s, (b.tick - n.caught) / CARS.off.every)
  b.jeeps.forEach((n, id) => {
    const set = (to: JeepNight): void => { s = { ...s, jeeps: s.jeeps!.map((x, i) => (i === id ? to : x)) } }
    // Nobody comes to where it stands; after a while its lamps go down as a battery's do.
    if (car === 1 && n.dead !== undefined && n.flat === undefined && since(b, n.dead as number) >= CARS.dims.after) set({ ...n, flat: b.tick })
    if (n.road === undefined) return
    const block = road.blocks[n.road.arm]!, left = block.along - n.road.along, his = b.player.jeep?.id === id
    if (car === 1) set(withAlone(road, s.jeeps![id]!, b, left, his))
    if (car === 2 && block.what === 'feeds') s = feeding(level, road, s, id, left, events)
  })
  return s
}

/** As its motor catches whatever hunts by this road, and is not at him already, goes off it for as long as he drives: it had noticed him from beside the road, and run after him (2026-12-27). `k`: which of them this tick. */
function outOfTheWay(level: BreachLevel, road: RoadLevel, b: BreachState, k: number): BreachState {
  const O = CARS.off, m = b.prowl?.[k], one = m === undefined ? undefined : b.actors.find((a) => a.pack === m.pack && a.mode !== 'dead'), { bounds } = level.geometry
  if (m === undefined || one === undefined || m.knows === 'coming' || distance(one.at, b.player.at) < O.near) return b
  const off = (p: Vec2): number => Math.min(...road.lines.map((l) => offLine(l, p).d))
  let best: { readonly at: Spot; readonly cost: number } | null = null
  for (const metres of O.tries) for (let i = 0; i < (metres === 0 ? 1 : 12); i++) {
    const p = add(one.at, { x: metres * exact.cos((i * Math.PI) / 6), z: metres * exact.sin((i * Math.PI) / 6) })
    if (p.x < bounds.min.x + O.in || p.x > bounds.max.x - O.in || p.z < bounds.min.z + O.in || p.z > bounds.max.z - O.in) continue
    const cost = metres + 6 * Math.max(0, O.metres - off(p))
    if (best !== null && best.cost <= cost) continue
    const at = openNear(level, 'big', { ...p, y: topAt(level, p) }, 4)
    if (at !== null) best = { at, cost }
  }
  return best === null ? b : { ...b, prowl: standGuard(b.prowl!, m.pack, { zone: 0, hatch: 0, at: [best.at, { ...best.at, x: best.at.x + 1.6 }], until: tickOf((b.tick as number) + O.seconds * TICK_HZ) }, b.tick) }
}

function withAlone(road: RoadLevel, n: JeepNight, b: BreachState, left: number, his: boolean): JeepNight {
  const A = CARS.alone, { alone } = n, pace = n.road!.pace
  if (alone !== undefined) {
    // Whoever slows down, stops or gets down loses it.
    const goes = !his || n.dead !== undefined || pace < A.leaves || left < JEEP.calls.last / 2
    return goes && alone.falls === undefined && since(b, alone.since as number) < A.stays ? { ...n, alone: { ...alone, falls: b.tick } } : n
  }
  const fork = road.fork === null ? Infinity : offLine(road.lines[n.road!.arm]!, road.fork).along - n.road!.along
  if (!his || !n.runs || since(b, b.player.jeep!.since as number) < A.after || pace < A.pace || left < A.stays * pace + JEEP.calls.last / 2 || (fork > 0 && fork < A.stays * pace)) return n
  // On the hand where more of the road is.
  return { ...n, alone: { since: b.tick, hand: n.road!.off > 0 ? -1 : 1 } }
}

/** The large one that feeds across the road: put there while he is far off, kept there while nothing is done to it. A man who walks is nothing to it; the horn has it look round; a shot, or a round in it, sets it free. */
function feeding(level: BreachLevel, road: RoadLevel, b: BreachState, id: number, left: number, events: readonly GameEvent[]): BreachState {
  const F = CARS.feeds, n = b.jeeps![id]!, block = road.blocks[n.road!.arm]!, q = pointAlong(road.lines[n.road!.arm]!, block.along + F.beyond)
  const set = (to: JeepNight['feeds']): BreachState => ({ ...b, jeeps: b.jeeps!.map((x, i) => (i === id ? { ...x, ...(to === undefined ? {} : { feeds: to }) } : x)) })
  if (n.feeds === undefined) {
    if (left > F.seen || left < F.unseen) return b
    const one = b.actors.filter((a) => a.pack === null && a.mode !== 'dead' && a.mode !== 'stunned' && a.mode !== 'charge' && distance(a.at, b.player.at) > F.away).sort((x, y) => (y.pen as number) - (x.pen as number) || x.id - y.id)[0]
    return one === undefined ? b : set({ actor: one.id })
  }
  if (n.feeds.free === true) return b
  const one = b.actors[n.feeds.actor as number]!, freed = one.mode === 'dead' || one.mode === 'stunned' || one.struck !== undefined || events.some((e) => e.kind === 'shot' && distance(b.player.at, one.at) < F.shot)
  if (freed) return { ...set({ ...n.feeds, free: true }), actors: b.actors.map((a) => { if (a.id !== one.id) return a; const { busy: _b, ...rest } = a; return rest }) }
  const horn = events.some((e) => e.kind === 'jeep' && e.what === 'horn'), looks = horn ? b.tick : n.feeds.looks, round = looks !== undefined && since(b, looks as number) < F.looks
  return kept(level, horn ? set({ ...n.feeds, looks: b.tick }) : b, one.id, q.at, yawAlong({ x: -q.along.z, z: q.along.x }), round)
}
/** Side on across the road, its head down in what lies there; or up, and round to the noise. */
function kept(level: BreachLevel, b: BreachState, id: ActorId, at: Vec2, across: number, round: boolean): BreachState {
  return {
    ...b, attention: b.attention.map((x, i) => (b.actors[i]!.id === id ? IGNORING : x)),
    actors: b.actors.map((a) => (a.id === id ? { ...a, at, feet: topAt(level, at), facing: across + (round ? CARS.feeds.turns : 0), mode: round ? 'rest' as const : 'feeding' as const, timer: 0, busy: { seconds: 0.5, dies: false } } : a)),
  }
}

/** How far the wiper of the fourth car stands over, 0 to 1 of its way: up, back, and up again half way, where it stays; by the seconds since the motor caught. */
export function wiperAt(seconds: number): number {
  const W = CARS.wiper, t = (seconds - W.after) / W.stroke
  return t <= 0 ? 0 : t < 1 ? smooth(t) : t < 2 ? smooth(2 - t) : smooth(Math.min(1, t - 2)) * W.stops
}
