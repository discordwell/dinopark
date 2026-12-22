/**
 * Round eleven, the built world (src/contract/levels.ts): a pair on its round. It walks the round's way at its pace, stands
 * at each stop and looks about, and begins again; the second walks a little behind the first. Its place is a function of
 * the clock, less the ticks it has been kept from it (`Actor.roundLag`), so a player who has watched one round knows the
 * next. What it sees of you, warning, coming and biting are the hunters' own rules (animals/step.ts).
 */
import type { Actor, PlayerState } from '../../contract/breach.ts'
import type { PackId } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Round, RoundStop } from '../../contract/levels.ts'
import { LEVELS } from '../data/levels/tuning.ts'
import { PLAYER } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, forward, lerp, sub, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { clearSight, worldOf, type Fit } from '../../level/built.ts'

export const roundOf = (level: Pick<BreachLevel, 'levels'>, pack: PackId | null): Round | undefined =>
  pack === null ? undefined : level.levels?.rounds.find((r) => r.pack === pack)

/** Where a pair's round has it at a moment. */
export interface RoundSpot {
  readonly at: Vec2
  readonly feet: number
  readonly facing: number
  /** Walking; else standing at a stop. */
  readonly moving: boolean
  /** The stop it stands at, and the seconds since it came there. */
  readonly stop?: RoundStop
  readonly stood: number
  /** Which leg or stop of which lap this is, for a sound to be made once. */
  readonly key: number
}

interface Leg {
  readonly from: Round['way'][number]
  readonly to: Round['way'][number]
  readonly start: number
  readonly seconds: number
  readonly wait: number
}
const legMemo = new WeakMap<Round, { readonly legs: readonly Leg[]; readonly lap: number }>()

/** The round as legs, each a walk to a point and the wait there, with the second of the lap it starts at. */
function legsOf(r: Round): { readonly legs: readonly Leg[]; readonly lap: number } {
  let made = legMemo.get(r)
  if (made === undefined) {
    let start = 0
    const legs = r.way.map((from, i): Leg => {
      const to = r.way[(i + 1) % r.way.length]!
      const seconds = distance(from.at, to.at) / r.speed
      const wait = to.stop?.wait ?? 0
      const leg = { from, to, start, seconds, wait }
      start += seconds + wait
      return leg
    })
    made = { legs, lap: start }
    legMemo.set(r, made)
  }
  return made
}

/** The seconds of one lap. */
export const lapSeconds = (r: Round): number => legsOf(r).lap

const yawTo = (a: Vec2, b: Vec2): number => {
  const d = sub(b, a)
  return d.x === 0 && d.z === 0 ? 0 : exact.atan2(-d.x, -d.z) + 0
}

/** Where a round has a body at `seconds` of its own clock. */
export function spotAt(r: Round, seconds: number): RoundSpot {
  const { legs, lap } = legsOf(r)
  const laps = Math.floor(seconds / lap)
  const t = seconds - laps * lap
  let i = legs.length - 1
  while (i > 0 && legs[i]!.start > t) i--
  const leg = legs[i]!
  const into = t - leg.start
  const key = laps * legs.length + i
  if (into < leg.seconds) {
    const share = into / leg.seconds
    return { at: lerp(leg.from.at, leg.to.at, share), feet: leg.from.feet + (leg.to.feet - leg.from.feet) * share, facing: yawTo(leg.from.at, leg.to.at), moving: true, stood: 0, key }
  }
  const stood = into - leg.seconds
  const stop = leg.to.stop
  const looks = stop?.look ?? []
  const facing = looks.length === 0 ? yawTo(leg.from.at, leg.to.at) : looks[Math.min(looks.length - 1, Math.floor((stood / Math.max(1e-9, leg.wait)) * looks.length))]!
  return { at: leg.to.at, feet: leg.to.feet, facing, moving: false, ...(stop === undefined ? {} : { stop }), stood, key }
}

/** Where the i-th of a pair is on its round at `tick`, `lag` ticks behind it. */
export const roundSpot = (r: Round, i: number, tick: number, lag = 0): RoundSpot => spotAt(r, Math.max(0, (tick - lag) / TICK_HZ - i * LEVELS.round.behindSeconds + legsOf(r).lap))

/** The lag that puts the i-th of a pair, at `tick`, at the place of its round nearest `at`: it takes the round up again there. */
export function lagAt(r: Round, i: number, tick: number, at: Vec2, feet: number): number {
  const { legs, lap } = legsOf(r)
  let best = { d: Infinity, seconds: 0 }
  for (const leg of legs) {
    const len = distance(leg.from.at, leg.to.at)
    const d = sub(leg.to.at, leg.from.at)
    const share = len === 0 ? 0 : Math.max(0, Math.min(1, ((at.x - leg.from.at.x) * d.x + (at.z - leg.from.at.z) * d.z) / (len * len)))
    const here = lerp(leg.from.at, leg.to.at, share)
    const high = leg.from.feet + (leg.to.feet - leg.from.feet) * share
    const off = distance(here, at) + 4 * Math.abs(high - feet)
    if (off < best.d) best = { d: off, seconds: leg.start + leg.seconds * share }
  }
  // roundSpot reads (tick - lag) / hz - i x behind + lap, a lap's multiple of it alike.
  const now = tick / TICK_HZ - i * LEVELS.round.behindSeconds + lap
  const lag = (((now - best.seconds) % lap) + lap) % lap
  return Math.round(lag * TICK_HZ)
}

/**
 * Where a warned pair holds to: the place of its round nearest where it stands that keeps LEVELS.round.holdsMetres between
 * it and you. A round runs through doors: held to the place of it nearest you, a pair hissed at you a metre off in the
 * doorway and its bodies shut you in (the straight walk, 2026-12-22).
 */
export function roundHome(r: Round, player: Vec2, from: Vec2): Vec2 {
  let best: { at: Vec2; d: number } | null = null
  let far = { at: r.way[0]!.at, d: -1 }
  for (const leg of legsOf(r).legs) {
    const n = Math.max(1, Math.ceil(distance(leg.from.at, leg.to.at)))
    for (let k = 0; k < n; k++) {
      const at = lerp(leg.from.at, leg.to.at, k / n)
      const off = distance(at, player)
      if (off > far.d) far = { at, d: off }
      if (off < LEVELS.round.holdsMetres) continue
      const d = distance(at, from)
      if (best === null || d < best.d) best = { at, d }
    }
  }
  return (best ?? far).at
}

// ---------------------------------------------------------------- bodies, eyes and sight

export const feetOf = (x: { readonly feet?: number }): number => x.feet ?? 0
/** Your eyes over the ground. */
export const eyeOf = (p: Pick<PlayerState, 'feet' | 'eye'>): number => (p.feet ?? 0) + (p.eye ?? PLAYER.eyeHeight)
/** How a kind goes about the houses. */
export const fitOf = (kind: Actor['kind']): Fit => (kind === 'velociraptor' || kind === 'compy' ? 'small' : 'big')

/** Whether an animal's eyes have a clear line to yours (each at its own height). */
export function eyesMeet(level: BreachLevel, a: Pick<Actor, 'kind' | 'at' | 'feet'>, player: PlayerState): boolean {
  return clearSight(worldOf(level), { x: a.at.x, y: feetOf(a) + LEVELS.fits[fitOf(a.kind)].eye, z: a.at.z }, { x: player.at.x, y: eyeOf(player), z: player.at.z })
}

/**
 * Whether a hunter could notice you now, distance apart: its eyes meet yours, and you are before it, or it has already
 * looked round to you (`noticed`), or you are very near, or near and walking upright, whose steps it hears.
 */
export function mayNotice(level: BreachLevel, a: Actor, player: PlayerState, noticed: number, walking: boolean): boolean {
  if (!eyesMeet(level, a, player)) return false
  if (noticed > 0) return true
  const gap = distance(a.at, player.at)
  const R = LEVELS.round
  if (gap <= R.nearMetres || (walking && player.stance !== 'crouch' && gap <= R.hearsWalkMetres)) return true
  const look = forward(a.facing)
  return (look.x * (player.at.x - a.at.x) + look.z * (player.at.z - a.at.z)) / gap >= exact.cos((R.halfAngleDegrees * Math.PI) / 180)
}
