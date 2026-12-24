/**
 * A scripted player who stands and shoots, for one-night.ts (`--policy=stand`; new-2 at the fence, far-2: "they walk up one by one and stop, a little
 * like targets"). He goes about the night as the sneaker does. Now and again, with hunters about, he takes the best place near by to stand, a
 * wall or a fence at his back, fires a round into the air, and shoots what comes for as long as anything does. He sees what a person sees from there, turns to what
 * he hears on its feet, needs his moment to see, to turn and to settle the sights, and loads as anybody does; only his coat is full of rounds.
 */
import type { Actor, BreachState, FirstPersonInput } from '../../src/contract/breach.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { ActorId } from '../../src/contract/ids.ts'
import { inTheLight } from '../../src/core/breach/wayLamps.ts'
import { HEIGHTS } from '../../src/core/data/ground.ts'
import { PROWLERS } from '../../src/core/data/prowl.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { clear, eyeHeightOf, eyeOf, yourEye } from '../../src/core/ground/sight.ts'
import { netOf, PERSON, walksStraight } from '../../src/core/ground/ways.ts'
import { feetOf, groundAt } from '../../src/core/ground/world.ts'
import { createRng } from '../../src/core/rng.ts'
import { openAhead } from '../../src/core/scripted/feet.ts'
import { withHands } from '../../src/core/scripted/ownHandsBot.ts'
import { FRESH_SNEAK, nextSneakStep, type SneakMind } from '../../src/core/scripted/sneakBot.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { yawOf } from '../../src/core/breach/animals/prowlRounds.ts'
import type { NightPolicy } from './batch.ts'
import { actionsOf } from './nightPlay.ts'

export const STAND = {
  /** Rounds in his coat as the night begins. */
  rounds: 400,
  /** Out of doors for so long, with a hunter this near, he takes a stand; not again for so long after one. */
  firstSeconds: 25, againSeconds: 60, nearMetres: 60,
  /** He looks for his place this far round; and gives up getting there after so long. */
  placeMetres: 9, goesSeconds: 12,
  /** He stands this long at least, so long after the last one fell or was in his sight, and so long at most. */
  leastSeconds: 50, afterSeconds: 35, mostSeconds: 200,
  /** With nothing to shoot at for so long he fires another into the air, twice at most. */
  luresSeconds: 18, lures: 2,
  /** He makes out a hunter this far off in the dark, and in a lamp's light; hears its feet this far. */
  darkMetres: 17, litMetres: 28, hearsMetres: 24,
  /** Half his frame; how quickly he turns; his moment to see one, and to settle the sights on it. */
  frame: 0.66, turnsPerSecond: 4.2, seesSeconds: 0.35, settlesSeconds: 0.45,
  /** How far off his sights are at the worst, radians. */
  errs: 0.05,
} as const

const ticks = (s: number): number => Math.round(s * TICK_HZ)
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const off = (p: Vec2, yaw: number, m: number): Vec2 => ({ x: p.x - Math.sin(yaw) * m, z: p.z - Math.cos(yaw) * m })

/** How good a place is to stand at: the widest stretch behind him nothing walks in by, and how far he sees over the rest; and the way he faces there. */
export function standAt(act: BreachAct, at: Vec2): { readonly score: number; readonly faces: number; readonly back: number } {
  const { level } = act, y = groundAt(level, at), net = netOf(level), eye = { ...at, y: y + 1.65 }
  const N = 24
  const shut = Array.from({ length: N }, (_, k) => { const p = off(at, (k * 2 * Math.PI) / N, 2.4); return !walksStraight(net, PERSON, { ...at, y }, { ...p, y: groundAt(level, p) }) })
  let [best, end] = [0, 0]
  for (let k = 0, run = 0; k < N * 2; k++) {
    run = shut[k % N] ? Math.min(N, run + 1) : 0
    if (run > best) [best, end] = [run, k]
  }
  const faces = ((end - (best - 1) / 2) * 2 * Math.PI) / N + Math.PI
  let sees = 0
  for (let k = 0; k < N; k++) for (const m of [6, 11, 16]) {
    const p = off(at, (k * 2 * Math.PI) / N, m)
    if (Math.abs(wrap((k * 2 * Math.PI) / N - faces)) < Math.PI / 2 && clear(level, eye, { ...p, y: groundAt(level, p) + 1 })) sees++
  }
  return { score: Math.min(best, N / 2) / (N / 2) + sees / (1.5 * N) * 0.8, faces: wrap(faces), back: (best * 360) / N }
}

interface Stands { readonly at: Vec2; readonly faces: number; readonly since: number; there: number | null; hot: number; fired: number; lures: number }

export function stander(): NightPolicy {
  return {
    name: 'stand', sees: 'the whole state', reactionMs: 0,
    play(night, most) {
      let mind: SneakMind = FRESH_SNEAK
      let stands: Stands | null = null
      let [out, over] = [0, -Infinity]
      let aim: { id: ActorId; since: number } | null = null
      while (!night.over && night.tick < most) {
        const act = night.state as BreachAct, b = act.breach, tick = night.tick
        const outdoors = b.opening === null && b.armed && b.player.inside === null && b.player.underground === null && b.player.up === undefined && b.leaving === undefined && b.rooms?.move === undefined && b.phase === 'crossing'
        out = outdoors ? out + 1 : 0
        if (!outdoors) stands = null
        else if (stands === null && out > ticks(STAND.firstSeconds) && tick - over > ticks(STAND.againSeconds) && tick % 15 === 0) stands = takes(act, tick)
        if (stands === null) {
          const step = nextSneakStep(act, NIGHT_PLAYERS.firstTimer, mind)
          mind = step.mind
          aim = null
          night.act(actionsOf(step.input), 1)
          continue
        }
        const seen = inSight(act)
        if (seen.length > 0) stands.hot = tick
        const since = tick - (stands.there ?? tick)
        if (stands.there !== null && (since > ticks(STAND.mostSeconds) || (since > ticks(STAND.leastSeconds) && tick - stands.hot > ticks(STAND.afterSeconds)))) {
          ;[stands, over, mind] = [null, tick, FRESH_SNEAK]
          continue
        }
        if (stands.there === null && (distance(b.player.at, stands.at) < 0.5 || tick - stands.since > ticks(STAND.goesSeconds) || seen.some((a) => distance(a.at, b.player.at) < 9))) stands = { ...stands, there: tick, hot: tick, fired: tick }
        aim = seen.length === 0 ? null : seen.some((a) => a.id === aim?.id) ? aim : { id: seen[0]!.id, since: tick }
        const input = stands.there === null ? walks(b, stands.at) : aim !== null ? shoots(act, b.actors[aim.id]!, tick - aim.since) : waits(act, stands, tick)
        if (input.fire) stands.fired = tick
        night.act(actionsOf(input), 1)
      }
    },
  }
}

/** With a hunter about: the best place near by, or null. */
function takes(act: BreachAct, tick: number): Stands | null {
  const { level, breach: b } = act
  if (!b.actors.some((a) => a.pack !== null && a.mode !== 'dead' && b.prowl?.some((m) => m.pack === a.pack) && distance(a.at, b.player.at) <= STAND.nearMetres)) return null
  const places = [b.player.at, ...Array.from({ length: 16 }, (_, k) => [3, 6, STAND.placeMetres].map((m) => off(b.player.at, (k * Math.PI) / 8, m))).flat().filter((p) => openAhead(level, b, p) && Math.abs(groundAt(level, p) - feetOf(level, b.player)) < HEIGHTS.fall.loud)]
  const best = places.map((at) => ({ at, ...standAt(act, at) })).sort((x, y) => y.score - x.score)[0]!
  return best.back < 100 ? null : { at: best.at, faces: best.faces, since: tick, there: null, hot: tick, fired: tick, lures: 0 }
}

export const hunters = (b: BreachState): Actor[] => b.actors.filter((a) => a.mode !== 'dead' && a.pack !== null && b.prowl?.some((m) => m.pack === a.pack) === true)

/** The hunters he has before his eyes now, the nearest first. */
export function inSight(act: BreachAct): Actor[] {
  const { level, breach: b, park } = act, eye = yourEye(level, b.player)
  return hunters(b).map((a) => ({ a, d: distance(a.at, b.player.at) })).filter(({ a, d }) => {
    if (d > STAND.litMetres || Math.abs(wrap(yawOf(b.player.at, a.at) - b.player.yaw)) > STAND.frame) return false
    const top = { ...eyeOf(level, a), y: feetOf(level, a) + 0.75 * PROWLERS.eyes.height[a.kind]! }
    return clear(level, eye, top) && (d <= STAND.darkMetres || inTheLight(level, park, b, top, b.tick))
  }).sort((x, y) => x.d - y.d).map((x) => x.a)
}

const turnBy = (b: BreachState, to: number): number => Math.max(-STAND.turnsPerSecond / TICK_HZ, Math.min(STAND.turnsPerSecond / TICK_HZ, wrap(to - b.player.yaw)))
const walks = (b: BreachState, to: Vec2): FirstPersonInput => ({ ...IDLE_INPUT, moveZ: 1, yawDelta: wrap(yawOf(b.player.at, to) - b.player.yaw) })

export function shoots(act: BreachAct, a: Actor, since: number): FirstPersonInput {
  const { level, breach: b } = act, d = distance(a.at, b.player.at)
  // His sights wander about it, slowly.
  const slip = createRng(level.seed).fork(`stand:${a.id}:${Math.floor((b.tick as number) / ticks(0.6))}`).next() * 2 - 1
  const yaw = yawOf(b.player.at, a.at) + slip * STAND.errs
  const mid = feetOf(level, a) + 0.6 * PROWLERS.eyes.height[a.kind]! + (a.mode === 'leap' ? 0.5 : 0)
  const pitch = Math.atan2(mid - feetOf(level, b.player) - eyeHeightOf(b.player), d)
  const [turn, tilt] = since < ticks(STAND.seesSeconds) ? [0, 0] : [turnBy(b, yaw), pitch - b.player.pitch]
  const on = Math.abs(wrap(yaw - b.player.yaw - turn)) < 0.02 && since > ticks(STAND.seesSeconds + STAND.settlesSeconds)
  return withHands(b, { ...IDLE_INPUT, yawDelta: turn, pitchDelta: tilt, aim: true, fire: on && b.player.cooldown === 0 }, d)
}

/** Nothing in his sight: to what he hears on its feet, or from side to side over what lies open before him; loading; and now and again a round into the air. */
function waits(act: BreachAct, s: Stands, tick: number): FirstPersonInput {
  const b = act.breach
  const heard = hunters(b).filter((a) => distance(a.at, b.player.at) <= STAND.hearsMetres && (a.mode === 'stalk' || a.mode === 'crouch' || a.prowl?.does === 'walks' || a.prowl?.does === 'goes'))
    .sort((x, y) => distance(x.at, b.player.at) - distance(y.at, b.player.at))[0]
  const look = heard !== undefined ? yawOf(b.player.at, heard.at) : s.faces + Math.sin(((tick - s.since) / TICK_HZ) * 0.7) * 0.9
  const base = { ...IDLE_INPUT, yawDelta: turnBy(b, look) * (heard === undefined ? 0.4 : 1), pitchDelta: -b.player.pitch * 0.2 }
  if (s.lures <= STAND.lures && (s.lures === 0 || (tick - s.fired > ticks(STAND.luresSeconds) && tick - s.hot > ticks(STAND.luresSeconds))) && b.rounds > 0) {
    const input = withHands(b, { ...base, yawDelta: 0, pitchDelta: 0.9 - b.player.pitch, aim: true, fire: b.player.pitch > 0.7 && b.player.cooldown === 0 }, null)
    if (input.fire) s.lures++
    return input
  }
  return withHands(b, base, null)
}

/** The night with his coat full. */
export const coatFull = (act: BreachAct): BreachAct => (act.breach.hands === undefined ? act : { ...act, breach: { ...act.breach, hands: { ...act.breach.hands, loose: STAND.rounds } } })

/** What fell from one place he stood at: within METRES of the first, no more than SECONDS between two. `again`: of the third and later, those that fell where, or by the way, an earlier one had. */
export interface FromOnePlace { readonly fell: number; readonly again: number; readonly seconds: number }
export const ONE_PLACE = { metres: 6, seconds: 60, sameMetres: 6, sameDegrees: 30 } as const

export function fellCounter() {
  const all: { at: Vec2; first: number; last: number; again: number; bodies: { at: Vec2; yaw: number }[] }[] = []
  return {
    tick(state: BreachAct, events: readonly { readonly kind: string }[], tick: number): void {
      const b = state.breach
      for (const e of events as readonly { kind: string; actor?: ActorId; by?: string }[]) {
        if (e.kind !== 'actorDown' || e.by !== 'you') continue
        const a = b.actors[e.actor as unknown as number]
        if (a === undefined || a.pack === null) continue
        const last = all.at(-1), body = { at: a.at, yaw: yawOf(b.player.at, a.at) }
        if (last === undefined || distance(last.at, b.player.at) > ONE_PLACE.metres || tick - last.last > ONE_PLACE.seconds * TICK_HZ) { all.push({ at: b.player.at, first: tick, last: tick, again: 0, bodies: [body] }); continue }
        const same = last.bodies.some((o) => distance(o.at, body.at) < ONE_PLACE.sameMetres || Math.abs(wrap(o.yaw - body.yaw)) < (ONE_PLACE.sameDegrees * Math.PI) / 180)
        if (last.bodies.length >= 2 && same) last.again++
        last.bodies.push(body)
        last.last = tick
      }
    },
    row: (): FromOnePlace[] => all.map((x) => ({ fell: x.bodies.length, again: x.again, seconds: Math.round((x.last - x.first) / TICK_HZ) })),
  }
}
