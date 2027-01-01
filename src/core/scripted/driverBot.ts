/**
 * Unit `scripted`. The player who sneaks (sneakBot.ts) and, on a road of the journey, takes the jeep that runs (R340), for measuring what one is
 * worth (tools/play/journey.ts, `--policy=driver`; `sneak` is the same player who lets jeeps be): he goes to what it wants and to its door, turns the key, drives to where the road stops it,
 * gets down, and is off the road and down before anything comes to it.
 */
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { wrapAngle } from '../breach/player.ts'
import { usableOf } from '../breach/usable.ts'
import { PROWLERS } from '../data/prowl.ts'
import { seenShare } from '../ground/sight.ts'
import { feetOf, groundAt } from '../ground/world.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { armsByHand, jeepUses, onJeep, signals, wantOf } from '../journey/jeep.ts'
import { forkOf } from '../journey/jeepDrive.ts'
import { JEEP } from '../data/journey.ts'
import { onward, openAhead } from './feet.ts'
import { armFor } from './mapReader.ts'
import { FRESH_SNEAK, nextSneakStep, type SneakMind } from './sneakBot.ts'
import { walksOn } from './walksOn.ts'

export const DRIVER = {
  /** How long he takes to see that one is at his window, seconds. */
  startles: 0.6,
  /** Not at the wheel after so long, he lets it be; how far off the road he hides, and for how long, seconds and metres. */
  tries: 240, hides: 26, hidden: 28, runs: 7, /** Longer while he hears one of them so near, and no longer than this. */ hears: 34, most: 80,
  /** He hears the big one from this far, and gets off its way, out of its sight and down, no farther off than this; and goes on once it is past so far. */
  big: { hears: 46, off: 20, clear: 38, waits: 60, goes: 40 },
} as const

export interface DriverMind {
  readonly sneak: SneakMind
  /** The tick he first wanted this road's jeep, and since when he has been down from it. */
  readonly since?: number
  readonly down?: { readonly at: number; readonly to: Vec2 }
  readonly over?: true
  /** Out of the big one's way: where, and since when. */
  readonly low?: { readonly at: Vec2; readonly since: number }
  /** Till when he goes on whatever it does, unless it is at him. */
  readonly bold?: number
}
export const FRESH_DRIVER: DriverMind = { sneak: FRESH_SNEAK }

const yawTo = (a: Vec2, b: Vec2): number => exact.atan2(a.x - b.x, a.z - b.z)

/** The step toward `to`, the look on it. */
function walks(level: BreachLevel, act: BreachAct, to: Vec2): FirstPersonInput {
  const { breach: b } = act, on = onward(level, b, to, 1)
  return { ...IDLE_INPUT, moveZ: 1, crouch: on.low, yawDelta: wrapAngle(yawTo(b.player.at, distance(b.player.at, to) < 2 ? to : on.at) - b.player.yaw) }
}

/** Where to be while the big one goes by: the nearest place off its way that it cannot see into. Null: nowhere near. */
function outOfItsWay(act: BreachAct): Vec2 | null {
  const { level, breach: b } = act, big = b.headline, you = b.player.at, feet = feetOf(level, b.player)
  const eye = { ...big.at, y: groundAt(level, big.at) + 3.2 }, along = { x: you.x - big.at.x, z: you.z - big.at.z }, l = exact.hypot2(along.x, along.z) || 1
  let best: { at: Vec2; cost: number } | null = null
  for (let k = 0; k < 20; k++) for (const metres of [5, 9, 14, DRIVER.big.off]) {
    const a = (k * Math.PI) / 10, at = { x: you.x + exact.cos(a) * metres, z: you.z + exact.sin(a) * metres }
    const off = Math.abs(((at.x - big.at.x) * along.z - (at.z - big.at.z) * along.x) / l)
    if (off < 5 || distance(at, big.at) < 16 || !openAhead(level, b, at)) continue
    const cost = metres + (seenShare(level, eye, { ...at, y: feet + PROWLERS.eyes.you.crouch }, PROWLERS.eyes.halfWidth) > 0 ? 30 : 0) - Math.min(off, 16) * 0.6
    if (best === null || cost < best.cost) best = { at, cost }
  }
  return best?.at ?? null
}

/** What he does about the big one that comes to meet him: gets out of its way, stays down till it is past, and goes on. Null: it is no matter now. */
function liesLow(act: BreachAct, mind: DriverMind): { readonly input: FirstPersonInput; readonly mind: DriverMind } | null {
  const { level, breach: b } = act, h = b.headline, tick = b.tick as number, L = DRIVER.big
  if (level.bigOne === undefined || b.opening !== null || b.player.underground !== null || b.player.inside !== null || b.player.jeep !== undefined) return null
  const gap = distance(h.at, b.player.at), about = h.phase === 'called' && h.hunt !== undefined
  const { low, ...rest } = mind
  if (low === undefined) {
    if (!about || gap > (tick < (mind.bold ?? 0) ? 17 : L.hears)) return null
    const at = outOfItsWay(act)
    return at === null ? null : liesLow(act, { ...rest, low: { at, since: tick } })
  }
  if (!about || gap > L.hears + 8 || (tick - low.since > 12 * TICK_HZ && gap > L.clear) || tick - low.since > L.waits * TICK_HZ) return null
  return { input: distance(b.player.at, low.at) < 1.4 ? { ...IDLE_INPUT, crouch: true } : { ...walks(level, act, low.at), crouch: true }, mind }
}

export function nextDriverStep(act: BreachAct, skill: number, given: DriverMind, drives = true): { readonly input: FirstPersonInput; readonly mind: DriverMind } {
  const on = walksOn(act)
  if (on !== null) return { input: on, mind: given }
  const down = liesLow(act, given)
  if (down !== null) return down
  const { low, ...up } = given, mind: DriverMind = low === undefined ? up : { ...up, bold: (act.breach.tick as number) + DRIVER.big.goes * TICK_HZ }
  const { level, breach: b } = act, { road } = level, tick = b.tick as number
  // R375: hurt, with a dressing in his coat and nothing about that he knows of, he winds that on wherever he stands (breachBot.ts), and goes or hides on after it.
  const winds = b.hurt !== undefined && b.hands?.roll === true && usableOf(level, b)?.kind === 'arm'
  const sneaks = (m: DriverMind, way?: FirstPersonInput): { input: FirstPersonInput; mind: DriverMind } => { const s = nextSneakStep(act, skill, m.sneak, winds ? undefined : way); return { input: s.input, mind: { ...m, sneak: s.mind } } }
  if (road === undefined || b.jeeps === undefined || b.jeeps.length === 0 || mind.over === true || !drives) return sneaks(mind)
  const n = b.jeeps[0]!, sits = b.player.jeep, over: DriverMind = { sneak: mind.sneak, over: true }
  if (sits !== undefined) {
    if (sits.leaves !== undefined) return { input: IDLE_INPUT, mind }
    if (n.dead !== undefined) return { input: { ...IDLE_INPUT, use: tick % 2 === 0 }, mind }
    // Hurt, he winds on what lay on the seat first; then lets go of the key that did it, and turns the jeep's.
    if (!n.runs) return { input: { ...IDLE_INPUT, use: n.wound !== true || b.hurt !== undefined }, mind }
    // As the arrow blinks he presses to the hand of the arm he wants, till it shows that one (R396).
    const hands = armsByHand(road), k = hands.indexOf(armFor(road, n.at)), last = hands.length - 1, r = n.road, asked = r !== undefined && r.along < forkOf(road) && signals(road, n) !== null
    const shows = r?.to === undefined ? -1 : hands.indexOf(r.to.arm), press = !asked || shows === k || tick % 6 > 2 ? 0 : shows >= 0 ? Math.sign(k - shows) : k === 0 ? -1 : k === last ? 1 : 0
    // One has barked at his window: two times in three he has the wheel over in time, into it.
    if (n.sill !== undefined && (n.sill.since as number) % 3 !== 0 && tick - (n.sill.since as number) > DRIVER.startles * TICK_HZ) return { input: { ...IDLE_INPUT, moveZ: 1, moveX: n.sill.hand }, mind }
    return { input: { ...IDLE_INPUT, moveZ: 1, moveX: press }, mind }
  }
  if (n.dead !== undefined) {
    // Driven to the very gate, he goes in at it.
    if (n.road !== undefined && road.blocks[n.road.arm]!.what === 'gate') return sneaks(over)
    // Down from it: off the road by the shortest open way that is out of its lamps, and flat till they have been.
    if (mind.down === undefined) {
      // On the side he got down on: the jeep is between him and the other.
      const his = distance(b.player.at, onJeep(n, { ahead: 0, right: 1 })) < distance(b.player.at, onJeep(n, { ahead: 0, right: -1 })) ? 1 : -1
      const all = [his, -his].flatMap((hand) => [0, 0.5, 1].map((back) => onJeep(n, { ahead: -back * DRIVER.hides, right: hand * DRIVER.hides })))
      const to = all.find((p) => openAhead(level, b, p)) ?? all[0]!
      return sneaks({ ...mind, down: { at: tick, to } }, walks(level, act, to))
    }
    const there = distance(b.player.at, mind.down.to) < 3, since = tick - mind.down.at
    const about = b.actors.some((a) => a.pack !== null && a.mode !== 'dead' && a.mode !== 'rest' && distance(a.at, b.player.at) < DRIVER.hears)
    if (since > DRIVER.most * TICK_HZ || (since > DRIVER.hidden * TICK_HZ && !about)) return sneaks(over)
    // They were beside it a moment ago: he runs for it, whoever is about, and only then thinks of being seen.
    if (!there && since < DRIVER.runs * TICK_HZ) return { input: { ...walks(level, act, mind.down.to), sprint: true, crouch: false }, mind }
    return sneaks(mind, there ? { ...IDLE_INPUT, crouch: true } : walks(level, act, mind.down.to))
  }
  const since = mind.since ?? tick
  if (tick - since > DRIVER.tries * TICK_HZ) return sneaks(over)
  const want = wantOf(road, n, 0), spec = road.jeeps[0]!
  const to = want !== null && b.part === undefined ? (spec.wants!.under?.stand ?? spec.wants!.at) : want !== null && want !== 'key' ? onJeep(n, { ahead: JEEP.half.long + 0.9, right: 0 }) : onJeep(n, JEEP.door)
  const use = jeepUses(level, b)[0], can = use !== undefined && !(use.does === 'in' && want !== null && (b.part === undefined || want !== 'key'))
  if (can) {
    const off = wrapAngle(yawTo(b.player.at, use.at) - b.player.yaw)
    return sneaks({ ...mind, since }, { ...IDLE_INPUT, yawDelta: off, use: Math.abs(off) < 0.2 && b.useHeld !== true })
  }
  return sneaks({ ...mind, since }, walks(level, act, to))
}
