/** R430, for tests and tools: he sits in a car that does not go, and whoever hunts by that road is put about it as one asks. */
import { IDLE_INPUT, type Actor, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { JeepNight, RoadSpec } from '../../contract/journey.ts'
import type { PackSpecies } from '../../contract/park.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { JEEP } from '../data/journey.ts'
import { groundAt } from '../ground/world.ts'
import * as exact from '../geom/exactMath.ts'
import { distance } from '../geom/vec2.ts'
import { openNear, fitOf } from '../ground/ways.ts'
import { onJeep } from '../journey/jeep.ts'
import { roadNight } from '../journey/road.ts'
import { oneNight } from './oneNight.ts'
import { AT, ZONES } from './zonesThere.ts'

export interface DeadCar {
  readonly seed: number
  /** The tick he sits there at: the night's own chance goes by it. */
  readonly tick?: number
  readonly hunters?: PackSpecies
  /** Its battery flat under his hand, or stopped for good at the end of its road. */
  readonly how?: 'flat' | 'stopped'
  /** How the first pair stands to him, and how far from the car, by how many of them; the others of the road are far off and calm. */
  readonly pair?: { readonly knows: 'coming' | 'searching' | 'unaware'; readonly metres: number; readonly n?: 1 | 2 } | null
  /** So many pairs of them, one behind the other (one); and the large one of that road, after him already, so far from him. */
  readonly pairs?: 1 | 2
  readonly large?: number | undefined
  /** Hurt already; and with no man of his near. */
  readonly hurt?: true
  /** Its door as he sits there: open, as he found it, or pulled to. */
  readonly door?: 'open' | 'shut'
  /** He has not turned the key yet, and everybody is where the night has them. */
  readonly turns?: true
}
/** A road takes seconds to lay: each once. */
const roads = new Map<string, BreachAct>()
function roadOf(seed: number, hunters: PackSpecies): BreachAct {
  const spec: RoadSpec = { seed: seed * 16 + 2, zones: ZONES, from: AT.stables, to: [AT.high, AT.hatchery], late: 1, bad: [1, 1], hunters: [hunters], wild: 'triceratops', strays: [], cars: { drove: 1 } }, key = `${seed} ${hunters}`, had = roads.get(key) ?? roadNight(spec, oneNight('compact'))
  roads.set(key, had)
  return had
}
/** The car he sits in, or sat in. */
export const deadCarOf = (act: BreachAct): JeepNight => act.breach.jeeps![0]!

/** The second road of a night, its car's battery just gone. */
export function inDeadCar({ seed, tick = 6000, hunters = 'velociraptor', how = 'flat', pair = null, pairs = 1, large, hurt, door = 'open', turns }: DeadCar): BreachAct {
  const TICK = tick as Tick, act = roadOf(seed, hunters), { level } = act, b = act.breach, id = 0, n = b.jeeps![id]!, seat = onJeep(n, JEEP.seat), packs = b.prowl!.filter((m) => b.actors.some((a) => a.pack === m.pack && a.mode !== 'dead')).slice(0, pairs).map((m) => m.pack)
  const spot = (metres: number, i: number): { readonly x: number; readonly z: number } => {
    // Up the road from it, or back along it, wherever a body can stand.
    for (const k of [0, 0.4, -0.4, Math.PI, 0.9, -0.9]) { const p = { x: n.at.x - exact.sin(n.yaw + k) * (metres + i * 1.8), z: n.at.z - exact.cos(n.yaw + k) * (metres + i * 1.8) }, at = openNear(level, fitOf(hunters), { ...p, y: groundAt(level, p) }, 5); if (at !== null) return at }
    return { x: n.at.x, z: n.at.z - metres }
  }
  const count = new Map<number, number>(), beast = large === undefined ? undefined : b.actors.find((a) => a.pack === null && a.mode !== 'dead')
  const actors = b.actors.map((a): Actor => {
    if (turns === true) return a
    if (a.id === beast?.id) { const at = spot(large!, 0); return { ...a, at: { x: at.x, z: at.z }, feet: groundAt(level, at), facing: exact.atan2(at.x - n.at.x, at.z - n.at.z), mode: 'charge', timer: 3 } }
    if (a.pack === null || !packs.includes(a.pack) || pair === null) return a.pack === null || distance(a.at, n.at) > 90 ? a : { ...a, mode: 'dead' }
    const k = count.get(a.pack) ?? 0, at = spot(pair.metres + 5 * packs.indexOf(a.pack), k)
    count.set(a.pack, k + 1)
    if (k >= (pair.n ?? 2)) return { ...a, mode: 'dead' }
    return { ...a, at: { x: at.x, z: at.z }, feet: groundAt(level, at), facing: exact.atan2(at.x - n.at.x, at.z - n.at.z), mode: pair.knows === 'coming' ? 'stalk' : 'prowl', timer: 0 }
  })
  const you = { x: n.at.x, z: n.at.z, y: groundAt(level, n.at) }
  return {
    ...act,
    breach: {
      ...b, tick: TICK, opening: null, armed: true, phase: 'crossing', actors,
      attention: b.attention.map((x, k) => (beast !== undefined && b.actors[k]!.id === beast.id ? { state: 'hostile' as const, seconds: 60, by: 'sight' as const, noticed: 4 } : x)),
      prowl: b.prowl!.map((m) => (!packs.includes(m.pack) || pair === null || pair.knows === 'unaware' ? m : { ...m, knows: pair.knows, since: (TICK - 60) as Tick, sure: pair.knows === 'coming' ? 1 : 0.5, sensed: you, hadYou: TICK, ...(pair.knows === 'searching' ? { until: (TICK + 1200) as Tick } : {}) })),
      jeeps: [{ ...n, took: true as const, shells: true as const, ...(turns === true ? {} : how === 'flat' ? { called: true as const, flat: (TICK - 90) as Tick } : { has: true as const, dead: (TICK - 2400) as Tick, struck: 6 }), ...(door === 'shut' ? { door: { shut: 1 } } : {}) }],
      ...(hurt === true ? { hurt: { at: (TICK - 900) as Tick, by: 'headline' as const } } : {}),
      player: { ...b.player, at: seat, feet: groundAt(level, seat), yaw: n.yaw, pitch: 0, underground: null, inside: null, stance: 'walk', stoop: 0, jeep: { id, since: (TICK - 120) as Tick, door: onJeep(n, JEEP.door) } },
    },
  }
}

/** At the wheel of the night's first car, its key not turned, everybody where the night has them. */
export function atItsWheel(seed: number): BreachAct {
  const act = roadNight({ seed: seed * 16 + 1, zones: ZONES, from: 'landing', to: [AT.stables, AT.hatchery], late: 0, bad: [1, 1], hunters: [seed % 2 === 0 ? 'dilophosaurus' : 'velociraptor'], wild: 'triceratops', strays: [], cars: { drove: 0 } }, oneNight('compact'))
  const b = act.breach, n = b.jeeps![0]!, tick = 6000, seat = onJeep(n, JEEP.seat)
  return { ...act, breach: { ...b, tick: tick as Tick, opening: null, armed: true, phase: 'crossing', player: { ...b.player, at: seat, feet: groundAt(act.level, seat), yaw: n.yaw, pitch: 0, underground: null, inside: null, stance: 'walk', stoop: 0, jeep: { id: 0, since: (tick - 60) as Tick, door: onJeep(n, JEEP.door) } } } }
}

export interface Did { readonly act: BreachAct; readonly events: readonly GameEvent[]; readonly ended: boolean }
/** Plays on for so many ticks: what he does at each, and what came of it. */
export function sitting(from: BreachAct, ticks: number, does: (tick: number, act: BreachAct) => Partial<FirstPersonInput>, told?: (tick: number, act: BreachAct, events: readonly GameEvent[]) => void): Did {
  let act = from
  const events: GameEvent[] = []
  for (let t = 0; t < ticks; t++) {
    const r = advanceBreach(act, { ...IDLE_INPUT, ...does(t, act) })
    if (!r.ok) throw new Error('refused')
    events.push(...r.events)
    if (r.state.act !== 'breach' || r.events.some((e) => e.kind === 'reloaded')) return { act, events, ended: true }
    act = r.state
    told?.(t, act, r.events)
  }
  return { act, events, ended: false }
}
