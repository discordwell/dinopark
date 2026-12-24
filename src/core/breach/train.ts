/**
 * Unit `breach-core`. The train of his own coaster, let off its brake at night (R326; docs/design/round-13/coaster-night.md): the lever under the hand, the one
 * round it goes, empty and lit, and the air its brake has to have again before it can go once more. Where each train is, is worked out from the state and
 * the tick alone (`trainFronts`), and nobody is in it: he cannot get to it, and it touches nothing.
 *
 * Geometry: coasters.ts. What runs along with it: animals/alongside.ts.
 */
import type { BreachEvent, BreachState, PlayerState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { CoasterNight, CoasterWay } from '../../contract/ownPark.ts'
import { JOB, PLAYER } from '../data/breach.ts'
import { HEIGHTS } from '../data/ground.ts'
import { COASTER_HEARD, COASTER_RUNS as R, COASTER_STANDS as K, ON_HIGH } from '../data/ownNight.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { distance, dot, sub, type Vec2 } from '../geom/vec2.ts'
import { feetOf } from '../ground/world.ts'
import type { MadeSound } from '../../contract/prowl.ts'
import type { Rumble } from './animals/alongside.ts'
import { onCoaster, onRails } from './coasters.ts'
import { pulledBy, sprungBack } from './ownHands.ts'
import { glassAt, glassOf } from './tunnels.ts'
import type { Usable } from './usable.ts'

export const coastersOf = (level: Pick<BreachLevel, 'own'>): readonly CoasterWay[] => level.own?.coasters ?? []
const secondsIn = (n: CoasterNight, tick: number): number => (tick - (n.since as number)) / TICK_HZ

/** Every train standing where the day left it, the brakes full. */
export const startCoasters = (level: BreachLevel, tick: Tick): readonly CoasterNight[] | undefined =>
  coastersOf(level).length === 0 ? undefined : coastersOf(level).map(() => ({ phase: 'stands', since: tick, first: 0, runs: 0 }))
/** Those of a night begun again: home, and the brakes full. */
export const stoodAgain = (coasters: readonly CoasterNight[], tick: Tick): readonly CoasterNight[] => coasters.map(({ first, runs }) => ({ phase: 'stands', since: tick, first, runs }))

/** Seconds its train is out. */
export const roundSeconds = (c: CoasterWay): number => c.round.at(-1)!.t
/** The metres along the rails its front car has come to, so many seconds after the brake was let off. */
function goneBy(c: CoasterWay, seconds: number): number {
  const { round } = c
  if (seconds <= 0) return round[0]!.m
  let [lo, hi] = [0, round.length - 1]
  if (seconds >= round[hi]!.t) return round[hi]!.m
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (round[mid]!.t <= seconds) lo = mid; else hi = mid }
  const [a, b] = [round[lo]!, round[hi]!]
  return a.m + ((b.m - a.m) * (seconds - a.t)) / Math.max(1e-9, b.t - a.t)
}

/** Where the front car of each of its trains is now, metres along the rails, by train: the one that is out, and those behind it, which move up. */
export function trainFronts(c: CoasterWay, n: CoasterNight, tick: number): number[] {
  const trains = c.stands.length, into = secondsIn(n, tick)
  return c.stands.map((_, k) => {
    const place = (k - n.first + trains) % trains, stands = c.stands[place]!
    if (n.phase !== 'runs') return stands
    if (place === 0) return goneBy(c, into)
    // From behind the station the way to it goes over the end of the rails.
    const to = place === 1 ? c.stands[0]! + c.long : c.stands[place - 1]!
    return Math.min(to, stands + Math.max(0, into - R.nextSeconds) * R.nextPace)
  })
}
/** Whether the lamps of the train that was let off burn. */
export const trainLit = (n: CoasterNight, tick: number): boolean => n.phase === 'runs' || (n.phase === 'fills' && secondsIn(n, tick) < R.darkSeconds)
/** The train that is out, or was last; and before it ever was, the one at the platform. */
export const outOf = (c: CoasterWay, n: CoasterNight): number => (n.phase === 'fills' ? (n.first + c.stands.length - 1) % c.stands.length : n.first)
/** How far down the brake's lever hangs, 0 to 1: under his hands; down while the train is out; and coming back up as the air does. */
export const brakeDown = (n: CoasterNight, tick: number): number =>
  n.phase === 'stands' ? Math.min(1, (n.pull ?? 0) / JOB.pullSeconds) : n.phase === 'runs' ? 1 : Math.max(0, 1 - secondsIn(n, tick) / R.fillSeconds)

/**
 * One who stands on the rails in his glass as the train comes through (R351): it puts him to the side he is nearer, where there is room between it and the panes. Everywhere else its rails are over his head or behind gates.
 */
export function asideOfTrain(level: BreachLevel, b: BreachState, player: PlayerState): PlayerState {
  const k = b.coasters === undefined || b.glass === undefined ? null : glassAt(level, player), g = k === null ? undefined : glassOf(level)[k]!
  const i = g === undefined ? -1 : coastersOf(level).findIndex((c) => c.of.id === g.of.ride)
  if (i < 0 || b.coasters![i]!.phase !== 'runs') return player
  const c = coastersOf(level)[i]!, wide = K.car.wide / 2 + PLAYER.radius
  for (const front of trainFronts(c, b.coasters![i]!, b.tick)) for (let j = 0; j < c.of.cars; j++) {
    const p = onRails(c, front - j * K.car.apart), d = sub(player.at, p), on = dot(d, p.way), off = d.x * -p.way.z + d.z * p.way.x
    if (Math.abs(on) > K.car.long / 2 + PLAYER.radius || Math.abs(off) >= wide || p.y - feetOf(level, player) > HEIGHTS.you.stand) continue
    const by = (off >= 0 ? wide : -wide) - off
    return { ...player, at: { x: player.at.x - p.way.z * by, z: player.at.z + p.way.x * by } }
  }
  return player
}

/** One tick of the brakes and the trains; `works`: the thing his hands are on. */
export function stepCoasters(level: BreachLevel, b: BreachState, works: Usable | null, events: GameEvent[]): BreachState {
  if (b.coasters === undefined) return b
  const coasters = b.coasters.map((n, i): CoasterNight => {
    const c = coastersOf(level)[i]!, into = secondsIn(n, b.tick)
    const say = (what: Extract<BreachEvent, { kind: 'coaster' }>['what'], m: number): void => { const p = onRails(c, m); events.push({ kind: 'coaster', coaster: i, at: { x: p.x, z: p.z, y: p.y }, what }) }
    if (n.phase === 'runs') {
      const [now, was] = [goneBy(c, into), goneBy(c, into - TICK_SECONDS)]
      // Over a crest: from there on it falls.
      if (onRails(c, was).climbs > -0.04 && onRails(c, now).climbs <= -0.04) say('falls', now)
      if (into < roundSeconds(c)) return n
      say('stands', now)
      return { phase: 'fills', since: b.tick, first: (n.first + 1) % c.stands.length, runs: n.runs }
    }
    if (n.phase === 'fills') {
      if (into < R.fillSeconds) return n
      say('ready', c.stands[0]!)
      return { phase: 'stands', since: b.tick, first: n.first, runs: n.runs }
    }
    const { pull = 0, ...held } = n
    if (works?.kind !== 'brake' || works.coaster !== i) {
      const seconds = sprungBack(pull, TICK_SECONDS)
      return seconds <= 0 ? (n.pull === undefined ? n : held) : { ...held, pull: seconds }
    }
    const lean = pulledBy(pull, TICK_SECONDS)
    if (lean.event !== null) events.push({ kind: 'hands', did: lean.event, gun: b.mapNight?.gun ?? 'rifle' })
    if (lean.seconds + 1e-9 < JOB.pullSeconds) return { ...held, pull: lean.seconds }
    say('off', c.stands[0]!)
    say('goes', c.stands[0]!)
    return { phase: 'runs', since: b.tick, first: n.first, runs: n.runs + 1 }
  })
  return { ...b, coasters }
}

// ---------------------------------------------------------------- what is heard and seen of it

/** Each of his coasters' trains as an animal has it: the one that is out, or the one that came home last. */
export function rumblesOf(level: BreachLevel, b: Pick<BreachState, 'coasters' | 'tick'>): readonly Rumble[] | undefined {
  return b.coasters?.map((n, coaster): Rumble => {
    const c = coastersOf(level)[coaster]!, m = trainFronts(c, n, b.tick)[outOf(c, n)]!, p = onRails(c, m)
    return { coaster, at: { x: p.x, z: p.z, y: p.y }, way: p.way, speed: n.phase === 'runs' ? p.v : 0, m, moves: n.phase === 'runs', since: n.since, runs: n.runs, stair: c.station.stair.foot }
  })
}

/** What is left of the noise he makes while a train of his goes by near him (COASTER_HEARD.drowns), as far as an animal's ears go; a shot is a shot. */
export const drowned = (sounds: readonly MadeSound[], trains: readonly Rumble[] | undefined, at: Vec2): readonly MadeSound[] =>
  trains?.some((t) => t.moves && distance(t.at, at) < COASTER_HEARD.drowns) === true ? sounds.map((s) => (s.kind === 'shot' || s.kind === 'horn' ? s : { ...s, metres: s.metres * COASTER_HEARD.leaves })) : sounds
/** Whether he stands in the light of the lamp over a brake. */
export const inBrakeLight = (level: BreachLevel, you: { readonly at: Vec2; readonly feet?: number }): boolean =>
  coastersOf(level).some(({ station: s }) => Math.abs((you.feet ?? -9) - s.deck) < 0.7 && distance(s.lamp, you.at) < LAMP_SHOWS)
const LAMP_SHOWS = 4.5

/** How high he stands on a coaster of his, 0 on its platform and under, 1 near the head of its climb. */
export const onHigh = (level: BreachLevel, you: Parameters<typeof onCoaster>[1]): number => Math.min(1, Math.max(0, (onCoaster(level, you) - ON_HIGH.from) / (ON_HIGH.to - ON_HIGH.from)))
/** How many times as far he hears from where he stands. */
export const hearsFar = (level: BreachLevel, you: Parameters<typeof onCoaster>[1]): number => 1 + (ON_HIGH.hears - 1) * onHigh(level, you)
