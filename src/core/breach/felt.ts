/** R371, 158: the one time in an area that its largest hunter is felt (data/felt.ts): which way, when, and what of it is where. Nothing here moves it but its own errands (animals/bigOneNight.ts). */
import type { BigHunt, BreachState, HeadlineState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { Journey } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { LandStand } from '../../contract/land.ts'
import { FELT, type FeltWay } from '../data/felt.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, scale, sub, add, type Vec2 } from '../geom/vec2.ts'
import { feetOf } from '../ground/world.ts'
import { tickOf } from '../ids.ts'
import { createRng } from '../rng.ts'
import { bigOneWalks, crossesOver, holdsBack, huntsTheNight } from './animals/bigOneNight.ts'
import { hasItBefore, heGoesTo, setsOutBefore, shownFrom, turnedAway } from './animals/bigShown.ts'
import { standGuard } from './animals/prowl.ts'
import { yawOf } from './animals/prowlRounds.ts'
import { HAPPENS } from '../data/tunnelHappens.ts'
import { nothingAfterHim } from './mapNight.ts'
import { huntsBySight } from './sight.ts'
import { goesOver } from './tunnelHappens.ts'
import { underGround } from './aloft.ts'

const secondsSince = (b: Pick<BreachState, 'tick'>, t: number): number => ((b.tick as number) - t) / TICK_HZ

/** The way it is felt in the area he is in: where it is to go by before him (journey/goesBy.ts) that, and in each other area by road another. */
export function feltWayOf(level: Pick<BreachLevel, 'seed' | 'goesBy'>, { seen, goneBy }: Pick<Journey, 'seen' | 'goneBy'>): FeltWay {
  if (level.goesBy === true) return 'crosses'
  const quiet: readonly FeltWay[] = createRng(level.seed).fork('felt').next() < 0.5 ? ['treads', 'hush', 'calls'] : ['hush', 'treads', 'calls']
  return quiet[Math.max(0, Math.min(2, seen.length - 2 - (goneBy === true ? 1 : 0)))]!
}
/** Whether it has gone by before him on this ground, and he saw it. */
export const hasGoneBy = (b: Pick<BreachState, 'felt'>): boolean => (b.felt?.seen ?? 0) >= FELT.shown.seen

/** It goes by, or has: he has it before him so long; or he looked away before it set out, or all the while, and it is for another time. */
function goesOn(level: BreachLevel, b: BreachState, h: HeadlineState, hunt: BigHunt, felt: NonNullable<BreachState['felt']>): BreachState {
  const seen = felt.seen ?? 0, sets = (hunt.sets ?? hunt.since) as number
  if (hunt.leg === 'crosses' && b.tick >= sets) return hasItBefore(level, b.player, h.at) ? { ...b, felt: { ...felt, seen: seen + 6 / TICK_HZ } } : b
  if (seen >= FELT.shown.seen || (hunt.leg === 'crosses' && (b.tick < sets - 6 || !turnedAway(b.player, h.at, hunt.over!.to)))) return b
  const { went: _w, seen: _s, ...again } = felt
  return { ...b, headline: holdsBack(b, h, hunt), felt: { ...again, rests: tickOf(b.tick + FELT.shown.rests * TICK_HZ), held: b.player.at } }
}

/** One tick of it, on the journey alone. */
export function stepFelt(level: BreachLevel, b: BreachState, journey: Journey | undefined, events: GameEvent[]): BreachState {
  // Another than a tyrannosaur is only ever seen (FELT.goesBy): its tread and its breath are a tyrannosaur's.
  if (journey === undefined || level.byRoad !== true || (level.bigOne?.species !== 'tyrannosaurus' && level.goesBy !== true) || !huntsTheNight(level) || (b.tick as number) % 6 !== 0) return b
  const { headline: h, player, felt } = b
  if (felt !== undefined) {
    if (felt.went === true && h.hunt !== undefined && h.hunt.shows !== true && h.phase === 'called') return goesOn(level, b, h, h.hunt, felt)
    // It was to cross his way: it has; or it does as soon as he would see it whole from where he is; or after so long it only calls.
    if (felt.way !== 'crosses' || h.hunt?.shows !== true || h.phase !== 'called' || (felt.rests !== undefined && b.tick < felt.rests) || !quietly(level, b, true)) return b
    const turn = (b.tick as number) / 6, line = shownFrom(level, player, h.at, turn % 2 === 0 ? 0 : 1)
    if (line !== null) return { ...b, headline: crossesOver(b, h, h.hunt, line), felt: { ...felt, went: true } }
    // From where it is there is none: from somewhere before him, where it is set down unseen.
    // By turns before him as he looks now, and as he will a few steps down his way; not that while he stands where it was held back: it set out eleven times in three minutes for one who looked another way than he would have walked, two
    // treads each time and nothing there (2026-12-29).
    const stands = felt.held !== undefined && distance(felt.held, player.at) < FELT.shown.then / 3
    const now = setsOutBefore(level, turn % 2 === 0 || stands ? player :{ ...player, yaw: heGoesTo(level, b, FELT.shown.then).yaw }, h.at, Math.floor(turn / 2))
    if (now !== null) { const { feet: _f, ...off } = h; return { ...b, headline: crossesOver(b, { ...off, at: now.from, facing: yawOf(now.from, now.line.to) }, h.hunt, now.line), felt: { ...felt, went: true } } }
    if (secondsSince(b, felt.since) < FELT.crossSeconds) return b
    const { shows: _s, ...hunt } = h.hunt
    events.push({ kind: 'bigOneCalls', from: h.at })
    return { ...b, headline: { ...h, hunt }, felt: { way: 'calls', since: b.tick, from: h.at } }
  }
  const metres = distance(h.at, player.at)
  const way = feltWayOf(level, journey), shows = way === 'crosses'
  if (secondsSince(b, 0) < (shows ? FELT.shown.first : FELT.firstSeconds) || h.phase !== 'called' || h.hunt?.leg !== 'about' || metres < FELT.metres[0]! || (metres > FELT.metres[1]! && !shows) || !quietly(level, b, shows)) return b
  const next: BreachState = { ...b, felt: { way, since: b.tick, from: h.at } }
  if (shows) return { ...next, headline: { ...h, hunt: { ...h.hunt, shows: true } } }
  if (way !== 'hush' || b.prowl === undefined || level.rooms === undefined) return next
  // What hunts by him lies down where it is.
  let prowl = b.prowl
  for (const m of b.prowl) {
    const own = b.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead')
    if (own.length > 0 && (m.knows === 'unaware' || m.knows === 'givingUp') && distance(own[0]!.at, player.at) <= FELT.hush.lies) prowl = standGuard(prowl, m.pack, { zone: 0, n: 0, at: own.map((a) => ({ ...a.at, y: feetOf(level, a) })), until: tickOf(b.tick + Math.round(FELT.hush.seconds * TICK_HZ)) }, b.tick)
  }
  return { ...next, prowl }
}

/**
 * He is out in the open and has it to himself: nothing after him nor awake by him, no map up, some time after he came up. `shows`: it is to go by before him, which needs less: whatever small thing stirs by him meanwhile (it
 * stood before him for 14 seconds while a frog did), and a hunter that is awake and knows nothing of him, but close by.
 */
function quietly(level: BreachLevel, b: BreachState, shows = false): boolean {
  const { player } = b
  if (underGround(level, player) || player.inside !== null || player.fell !== undefined || !nothingAfterHim(b) || (b.map?.raisedSeconds ?? 0) > 0 || (!shows && b.stirs?.on !== undefined)) return false
  if (b.rooms?.move !== undefined) return false
  return !b.actors.some((a) => a.mode !== 'dead' && a.pack !== null && a.prowl?.does !== 'sleeps' && (!shows || huntsBySight(a.kind)) && distance(a.at, player.at) < (shows ? FELT.shown.clearMetres : FELT.clearMetres))
}

/** Seconds since it is felt that way, or null. */
export const feltFor = (b: Pick<BreachState, 'felt' | 'tick'>, way: FeltWay): number | null => (b.felt?.way === way ? secondsSince(b, b.felt.since) : null)

/** Whether all that lives by him is still because it goes by. */
export const hushes = (b: Pick<BreachState, 'felt' | 'tick'>): boolean => { const t = feltFor(b, 'hush'); return t !== null && t < FELT.hush.seconds }

/** How far down the ground has him now for a tread of it, 0 to 1. */
export function trembles(b: Pick<BreachState, 'felt' | 'tick' | 'rooms'>): number {
  // R377: all of them go over him.
  const over = goesOver(b)
  if (over !== null) {
    const last = HAPPENS.goes.shakes.findLast(([at]) => over >= at), into = last === undefined ? 1 : (over - last[0]) / FELT.treads.dipSeconds
    return into >= 1 ? 0 : last![1] * exact.sin(3 * Math.PI * into) * (1 - into) * (1 - into)
  }
  const t = feltFor(b, 'treads'), T = FELT.treads
  if (t === null) return 0
  const i = T.at.findLastIndex((at) => t >= at), into = i < 0 ? 1 : (t - T.at[i]!) / T.dipSeconds
  // Down, and up again past where he stood, and still.
  return into >= 1 ? 0 : T.loud[i]! * exact.sin(3 * Math.PI * into) * (1 - into) * (1 - into)
}
/** Whether a lamp by him gives for a tread of it. */
export function lampGives(b: Pick<BreachState, 'felt' | 'tick' | 'player'>, at: Vec2): boolean {
  const t = feltFor(b, 'treads'), T = FELT.treads
  return t !== null && T.at.some((s) => t >= s && t < s + T.lamps.seconds) && distance(at, b.player.at) <= T.lamps.metres
}

/** How far the air opens for it as it crosses his way, 0 to FELT.opens.share: it is seen whole, and only as a shape. */
export function opensFor(level: Pick<BreachLevel, 'byRoad' | 'land'>, { headline: h, player, tick }: Pick<BreachState, 'headline' | 'player' | 'tick'>): number {
  if (level.byRoad !== true || h.phase !== 'called' || h.hunt?.leg !== 'crosses' || h.hunt.over === undefined || underGround(level, player)) return 0
  const O = FELT.opens, eased = (x: number): number => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }
  return O.share * eased(secondsSince({ tick }, h.hunt.sets ?? h.hunt.since) / O.seconds) * eased(distance(h.at, h.hunt.over.to) / O.metres)
}

/** A place `metres` from him the way it is. */
export const towardIt = (b: Pick<BreachState, 'headline' | 'player'>, metres: number): Vec2 => { const d = sub(b.headline.at, b.player.at), long = Math.max(1e-6, distance(b.headline.at, b.player.at)); return add(b.player.at, scale(d, Math.min(1, metres / long))) }

/** The trees it goes by now, where he may see them. */
export const shaken = (level: BreachLevel, b: Pick<BreachState, 'headline' | 'player' | 'tick'>): readonly LandStand[] =>
  level.land === undefined || !bigOneWalks(b.headline, b.tick) || distance(b.headline.at, b.player.at) > FELT.trees.seen ? [] : level.land.stands.filter((s) => s.kind === 'tree' && distance(s.at, b.headline.at) < FELT.trees.metres)
