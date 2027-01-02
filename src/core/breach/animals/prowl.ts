/**
 * Unit `breach-animals`. R231 to R233 (2026-12-22): the one night's pairs of hunters, those of its pens with them, prowl
 * (src/contract/prowl.ts, notes/design/round-11/prowl.md, round-13/night-rules.md). `thinkProwl` steps what each pair knows from its own two animals'
 * eyes and ears; `prowlOn` moves one animal while its pair is not coming at you. A pair that is sure of you is the night's own
 * hunter (step.ts: it stalks, shows itself, growls and leaps) until it has lost you, and then it searches.
 */
import { shoneOn } from './beam.ts'
import type { Actor, ActorAttention, AnimalTickInput, BreachEvent, BreachState, PlayerState } from '../../../contract/breach.ts'
import type { GameEvent } from '../../../contract/game.ts'
import type { ActorId, PackId, Tick } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { Does, End, MadeSound, PairMind, ProwlEvent, Prowling, ProwlRound } from '../../../contract/prowl.ts'
import type { RoomsNight } from '../../../contract/room.ts'
import { PLAYER } from '../../data/breach.ts'
import { PASSES } from '../../data/stirs.ts'
import { ALONGSIDE, ON_HIGH } from '../../data/ownNight.ts'
import { FODDER } from '../../data/animals.ts'
import { AGAIN, BANG, GRAZE, KNOWS_HIM, PROWLERS } from '../../data/prowl.ts'
import { DOOR_WATCH, KEEPER_EARS, PEN_WAYS } from '../../data/room.ts'
import { HEIGHTS } from '../../data/ground.ts'
import { TICK_HZ, TICK_SECONDS } from '../../data/scale.ts'
import { collidersIn } from '../../geom/colliders.ts'
import * as exact from '../../geom/exactMath.ts'
import { shapeBounds, type Collider } from '../../geom/shapes.ts'
import { add, distance, forward, scale, sub, type Bounds, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { cellCentreWorld, tickOf } from '../../ids.ts'
import { clear, eyeOf, seenShare, topOfYou } from '../../ground/sight.ts'
import { feetOf, groundAt, moveBody, spotOf, worldOf } from '../../ground/world.ts'
import { fitOf, footingOf, HUNTER, netOf, openNear, rings, walksStraight, wayBetween } from '../../ground/ways.ts'
import { inArea } from '../../../level/built.ts'
import { isUp, layAt, penGround, within } from '../roomPlace.ts'
import { coveredByWater } from '../ownScenery.ts'
import { underGround, offTheGround, inATunnel } from '../aloft.ts'
import { atGrate, hadEnough, looksDown, placeAbove, staysAbove, type AtGrate } from './atGrates.ts'
import { AT_GRATE } from '../../data/atGrates.ts'
import { followsIn, openWays, staysInside } from './comesIn.ts'
import { overTheSide } from '../cabin.ts'
import { hearsFar, onHigh } from '../train.ts'
import { followTrains, runOn } from './alongside.ts'
import { banged, kept, knowsHim, needs, takesHim } from './knowsHim.ts'
import { endOn, fleesFrom, goesBackTo, greets, lastEnd, leavesOff, goesRound, inHisPicture, ownWay, thinkEnds, type EndNow } from './ends.ts'
import { temperOf } from './temper.ts'
import { followCables, followOn } from './follows.ts'
import { goesShy, hisBack, homeRound, mindsGun, pressesOn, seesDead, shyOn, thinkShy } from './gunshy.ts'
import { backAt, liesForHim, thinkLearned } from './learned.ts'
import { isLone, lonely } from './lonely.ts'
import { followMotor } from '../../journey/jeepCalls.ts'
import { JEEP } from '../../data/journey.ts'
import { nearestAlong, paceOf, roundOf, slotOf, startAlong, wayMetres, yawOf } from './prowlRounds.ts'
import { feedingSpot, indexInPack } from './spawn.ts'
import { LAND } from '../../data/land.ts'

const P = PROWLERS
const EPSILON = 1e-9
const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)
const after = (t: Tick, seconds: number): Tick => tickOf((t as number) + ticks(seconds))
const DEGREES = Math.PI / 180

/** Each prowling pair's mind as the night begins, or begins again; none on a night they do not prowl. */
export function startMinds(level: BreachLevel, tick: Tick, was: readonly PairMind[] = []): readonly PairMind[] | undefined {
  // Begun again, he has not forgotten how the last one left off.
  const ended = lastEnd(was)
  return level.prowl?.rounds.map((r, k): PairMind => ({ pack: r.pack, knows: 'unaware', since: tick, sure: 0, along: r.habit === 'rounds' ? startAlong(r) : 0, ...(k > 0 || ended === undefined ? {} : { ended }) }))
}

/** R431: whether it has had him before it tonight, and learnt from it. */
const hasLearnt = (m: Pick<PairMind, 'had'>): boolean => (m.had ?? 0) > 0
/** R431: what it keeps after a tick of its having had him before it, and that he got away: how often, and where it lost him. */
function learnt(was: PairMind, now: PairMind): PairMind {
  const hunted = was.knows === 'coming' || was.knows === 'searching' || was.knows === 'shy' || (was.knows === 'ending' && was.ends!.how === 'rings')
  if (!hunted || was.hadYou === undefined || now.knows === 'coming' || now.knows === 'searching' || now.knows === 'shy' || (now.knows === 'ending' && now.ends!.how === 'rings')) return now
  return { ...now, had: (now.had ?? 0) + 1, ...(was.sensed === undefined ? {} : { lost: was.sensed }) }
}

/** R431: one alone that has done with him, or been given up by him, does not walk home before his eyes: it is off at a run, as far as there is a way. */
function slipsOff(level: BreachLevel, input: AnimalTickInput, was: PairMind, now: PairMind, pair: readonly Actor[], events: BreachEvent[]): PairMind {
  const { player } = input, one = pair[0]!
  if (now.knows !== 'givingUp' || was.knows === 'givingUp' || was.ends?.how === 'flees' || pair.length !== 1 || (one.standoff ?? 0) < 0 || roundOf(level, was)!.pen !== undefined || isLone(level, was.pack)
    || underGround(level, player) || player.inside !== null || distance(one.at, player.at) > AGAIN.rings.from) return now
  const off = fleesFrom(level, calmed(now), { tick: input.tick, pair, pen: null, trail: input.trail ?? [], say: (a, what) => say(events, now, a, what), other: false }, { ...player.at, y: feetOf(level, player) })
  return off === null ? now : { ...off, ends: { ...off.ends!, flits: true } }
}

/** Whether `pack` prowls. */
export const prowls = (b: Pick<BreachState, 'prowl'>, pack: PackId | null): boolean => pack !== null && b.prowl !== undefined && b.prowl.some((m) => m.pack === pack)

// ---------------------------------------------------------------- what you give away

/** Whether your feet are on something hard (as the sound engine hears it, scene.ts). */
const onHard = (level: BreachLevel, player: PlayerState): boolean => rings(footingOf(level, player.at, feetOf(level, player)))

/** R232: what you did this tick that can be heard, and how far off: your feet (none crouched), a landing, what you walked into or got up on, a gate, a hatch's wheel and lid, a shot, a lever's horn. */
export function soundsOf(level: BreachLevel, before: PlayerState, player: PlayerState, acts: NonNullable<RoomsNight['acts']>, events: readonly GameEvent[], shotFrom: Vec2 | null, horn: { readonly at: Vec2; readonly metres: number } | null, rooms?: Pick<RoomsNight, 'arches'>): readonly MadeSound[] {
  const out: MadeSound[] = []
  const E = P.ears
  if (player.underground === null) {
    const ground = onHard(level, player) ? 'paving' : 'grass'
    for (const e of events) {
      if (e.kind === 'footstep' && e.stance !== 'crouch') out.push(e.stance === 'sprint' ? { kind: 'run', at: player.at, metres: E.run[ground] } : { kind: 'step', at: player.at, metres: E.step[ground] })
      // 555: over a counter, a sill or a case, his hands and his boots on it, he is heard as a step is.
      else if (e.kind === 'climbs') out.push({ kind: 'step', at: player.at, metres: E.step[ground] })
      else if (e.kind === 'blocked' && e.stance !== 'crouch') out.push({ kind: 'bump', at: player.at, metres: E.bump[e.stance] })
    }
    if (droppedMetres(before, player) >= HEIGHTS.fall.loud) out.push({ kind: 'fall', at: player.at, metres: E.fall })
    if (shotFrom !== null) out.push({ kind: 'shot', at: shotFrom, metres: E.shot })
    const left = inATunnel(level, player) ? throughTheGround(level, player.at, rooms) : 1
    if (left < 1) out.forEach((s, i) => { out[i] = { ...s, metres: s.metres * left } })
  }
  for (const a of acts) out.push(a.what === 'gate' ? { kind: 'gate', at: a.at, metres: E.gate } : { kind: 'arch', at: a.at, metres: KEEPER_EARS.arch.metres })
  if (horn !== null) out.push({ kind: 'horn', ...horn })
  for (const e of events) if (e.kind === 'wakes' && e.kicks === true) out.push({ kind: 'kick', at: e.at, metres: E.kick })
  // Beside his fountain, still running, the water covers it.
  return hushed(out, level.own === undefined || out.length === 0 ? 1 : coveredByWater(level, player.at))
}
/** The share of it that comes up out of a tunnel: all by an iron grate, and by a way in that stands open; through the ground little (LAND.tunnel.heard). */
const throughTheGround = (level: BreachLevel, at: Vec2, rooms: Pick<RoomsNight, 'arches'> | undefined): number => ([...level.land!.below!.grates, ...openWays(level, rooms)].some((g) => distance(g.at, at) <= LAND.tunnel.heard.grate) ? 1 : LAND.tunnel.heard.share)
/** The same with something louder beside him: each reaches but a share as far. A shot is a shot. */
export const hushed = (sounds: readonly MadeSound[], left: number): readonly MadeSound[] => (left === 1 ? sounds : sounds.map((s) => (s.kind === 'shot' || s.kind === 'horn' ? s : { ...s, metres: s.metres * left })))

/** The metres of a drop you landed from this tick; 0 for none. */
export const droppedMetres = (before: Pick<PlayerState, 'fell'>, now: Pick<PlayerState, 'fell'>): number => (now.fell === undefined ? (before.fell ?? 0) : 0)

// ---------------------------------------------------------------- eyes

/** How far off an animal can see you now, in front of it (R232). */
export function reachOf(player: PlayerState, inLight: boolean, still: boolean, hunting: boolean): number {
  const E = P.eyes
  if (player.stance === 'sprint') return E.runMetres
  const crouched = player.stance === 'crouch'
  if (hunting) return (crouched ? P.hunt.crouchMetres : P.hunt.standMetres) * (inLight ? P.hunt.lit : 1)
  return (crouched ? (still ? E.stillMetres : E.crouchMetres) : E.standMetres) * (inLight ? E.lit : 1)
}

/** The share of its reach an eye has `off` radians off the way it faces. */
export function shareAt(off: number): number {
  const E = P.eyes
  const [wide, blind] = [E.wideDegrees * DEGREES, E.blindDegrees * DEGREES]
  const a = Math.abs(off)
  if (a <= wide) return 1
  if (a >= blind) return 0
  return 1 - ((a - wide) / (blind - wide)) * (1 - E.edgeShare)
}

const wrap = (a: number): number => exact.atan2(exact.sin(a), exact.cos(a))

/** Its head: down at its food it sees less, turned to a train it runs beside too; asleep nothing. */
const headShare = (a: Actor): number => (a.prowl?.does === 'sleeps' ? 0 : a.prowl?.does === 'eats' ? P.eyes.eats : a.prowl?.does === 'runs' ? ALONGSIDE.eyes : 1)

/** How many times as far you are seen for standing over it: upright on a crest or on a tower's board, however you stand there; and up on his coaster's climb (R326) farther the higher, crouched less. */
function skyShare(level: BreachLevel, player: PlayerState, over: number): number {
  if (over < P.eyes.skyline.over) return 1
  const high = onHigh(level, player), crouched = player.stance === 'crouch'
  if (high > 0) return (ON_HIGH.share + (ON_HIGH.most - ON_HIGH.share) * high) * (crouched ? ON_HIGH.crouched : 1)
  return !crouched || (player.up !== undefined && player.up.on !== 'cabin') ? P.eyes.skyline.share : 1
}

/** R232, R233: how much of you one animal's eyes have now: the share of you in view, and how near for its reach (0 at the edge, 1 at its nose); null when none. */
export function eyesOn(level: BreachLevel, a: Actor, player: PlayerState, inReach: number): { readonly share: number; readonly near: number } | null {
  const d = distance(a.at, player.at)
  // Ducked in a jeep: its steel is between them, but for a pair one of which puts its head in, and that is every second one.
  if (player.jeep !== undefined && player.stance === 'crouch' && (d > JEEP.ducked.window || (((a.pack ?? a.id) as number) + (player.jeep.since as number)) % 2 === 1)) return null
  const over = feetOf(level, player) - feetOf(level, a)
  const reach = inReach * skyShare(level, player, over)
  const touching = d <= P.eyes.touchMetres && Math.abs(over) <= HEIGHTS.bite
  const far = touching ? P.eyes.touchMetres : reach * shareAt(wrap(yawOf(a.at, player.at) - a.facing)) * headShare(a)
  if (d > far + EPSILON) return null
  // In a cabin of his gondola its side hides who crouches behind it, and its floor whoever is over the eye.
  if (player.up?.on === 'cabin' && !overTheSide(player.up, eyeOf(level, a), topOfYou(level, player))) return null
  const share = seenShare(level, eyeOf(level, a), topOfYou(level, player), P.eyes.halfWidth)
  return share === 0 ? null : { share, near: touching ? 1 : 1 - d / far }
}

// ---------------------------------------------------------------- what a pair knows

export interface Thought {
  readonly minds: readonly PairMind[]
  readonly byPack: ReadonlyMap<PackId, PairMind>
  /** The animals whose own eyes have you this tick. */
  readonly eyes: ReadonlySet<ActorId>
  readonly events: readonly BreachEvent[]
}

/** One tick of every pair's mind, before the animals move. */
export function thinkProwl(level: BreachLevel, input: AnimalTickInput, minds: readonly PairMind[]): Thought {
  const player = input.player
  const speed = input.from === undefined ? 0 : distance(input.from, player.at) / TICK_SECONDS
  // In a tunnel only the light under an iron grate shows him.
  const known = atGrate(level, player, input.sounds, input.rooms), under = known?.lit === true ? known : null
  const hidden = player.inside !== null || (under === null && underGround(level, player)) || input.doorGrace || input.shutIn === true
  // The light you stand in is asked for once something is near enough for it to matter.
  const farthest = Math.max(P.eyes.runMetres, P.eyes.standMetres * P.eyes.lit, P.hunt.standMetres * P.hunt.lit)
  const inLight = under !== null || !hidden && input.actors.some((a) => a.pack !== null && a.mode !== 'dead' && distance(a.at, player.at) <= farthest) && (input.inLight?.() ?? input.lit)
  const eyes = new Set<ActorId>()
  const events: BreachEvent[] = []
  const members = new Map<PackId, Actor[]>()
  // Whom this tick's shot fells, or sends off with a round in its tail or a foot (step.ts, once all have thought): what is left of its pair thinks without it.
  const struck = input.shotHit === null ? undefined : input.actors[input.shotHit], felled = struck !== undefined && struck.pack !== null && struck.rounds === 1 && struck.mode !== 'dead' ? struck : undefined
  for (const a of input.actors) if (a.pack !== null && a.mode !== 'dead' && a.id !== felled?.id && input.out?.has(a.id) !== true) members.set(a.pack, [...(members.get(a.pack) ?? []), a])
  const sounds = input.sounds ?? []
  // R73's "one act wakes one thing", kept for what carries over the whole park: a shot or a horn sends the nearest pair to it, and the next one lifts its head.
  const called = new Map<PackId, 'goes' | 'looks'>()
  const loud = sounds.find((s) => s.kind === 'shot' || s.kind === 'horn')
  if (loud !== undefined) {
    // R372: that bang tells those that know it where he is, from farther off, and two pairs come and lie about him in place of one that walks up to it.
    const knows = input.learned !== undefined && loud.kind === 'shot', heard = knows ? Math.max(loud.metres, P.learns.shotMetres) : loud.metres
    // A pen's pair goes to what is in its pen, and lifts its head at the rest; asleep or eating it is woken by stepPens.
    for (const m of minds) {
      const round = roundOf(level, m)!
      if (round.pen === undefined || m.knows === 'coming' || !isUp(input.rooms, round.pen) || !(members.get(m.pack) ?? []).some((a) => distance(a.at, loud.at) <= loud.metres)) continue
      if (loud.kind === 'shot') called.set(m.pack, within(loud.at, penOf(level, round)!) ? 'goes' : 'looks')
    }
    const near = minds.filter((m) => m.knows !== 'coming' && m.knows !== 'searching' && m.knows !== 'shy' && roundOf(level, m)!.pen === undefined)
      .map((m) => ({ m, d: Math.min(Infinity, ...(members.get(m.pack) ?? []).map((a) => distance(a.at, loud.at))) }))
      .filter((x) => x.d <= heard).sort((x, y) => x.d - y.d || x.m.pack - y.m.pack)
    if (near[0] !== undefined) called.set(near[0].m.pack, 'goes')
    if (near[1] !== undefined && loud.kind === 'shot') called.set(near[1].m.pack, knows ? 'goes' : 'looks')
  }
  // The last end of the night he had: two that leave off in one tick differ as well.
  let last = lastEnd(minds)?.how
  const hits = input.shotHit !== null || input.shotBigOne === true
  const next = minds.map((was): PairMind => {
    const pen = roundOf(level, was)!.pen
    const { gun, ...rest } = was, mind: PairMind = gun !== undefined && was.knows === 'unaware' && !mindsGun(was, gun.at, input.tick) ? rest : was
    const m: PairMind = pen !== undefined && was.up !== true && isUp(input.rooms, pen) ? upNow(mind) : mind
    const pair = members.get(m.pack) ?? []
    // R423: the last of a pair, gone off hurt, has done with him.
    if (pair.length === 0) return felled?.pack === m.pack && input.shotPart !== undefined ? { ...calmed(m), knows: 'givingUp', since: input.tick } : m
    // While one of them is on the man who stepped in, the pair thinks no further; but the other, which lets you be, goes (it turned about every
    // tick, half the one and half the other: scripted nights, 2026-12-23).
    if (pair.some((a) => a.busy !== undefined)) return m.knows === 'coming' && pair.some((a) => (a.standoff ?? 0) < 0) ? { ...calmed(m), knows: 'givingUp', since: input.tick, sensed: { ...player.at, y: feetOf(level, player) } } : m
    // R418: nobody comes over to the one that is alone, and it calls once in the night (lonely.ts).
    const other = pair.length === 1 && !isLone(level, m.pack) && minds.some((x) => overTo(level, input, x, members.get(x.pack), pair[0]!))
    // R381: to those his lamp shines on he stands in light, and to the others in the dark he is in.
    const lit = inLight || (!hidden && pair.some((a) => shoneOn(input.beam, player.at, a.at)))
    const now = stepMind(level, input, m, pair, { player, speed, hidden, under, inLight: lit, eyes, events, sounds, loud, called: called.get(m.pack), felled, hits, last, other })
    if (now.ended?.at === input.tick) last = now.ended.how
    const known = kept(level, m, now, pair, player, loud, input.tick, hits, input.same !== undefined), mind_ = input.same === undefined ? known : slipsOff(level, input, m, learnt(m, known), pair, events)
    return isLone(level, m.pack) ? lonely(level, input.tick, m, mind_, pair[0]!, { at: player.at, out: !underGround(level, player) && player.inside === null }, events) : mind_
  })
  // One alone has called: the nearest calm pair answers, and comes over to it.
  for (const m of next) {
    if (m.ends?.how !== 'calls' || m.ends.since !== input.tick || m.ends.leg !== 0 || (members.get(m.pack) ?? []).length !== 1) continue
    const at = members.get(m.pack)![0]!, over = next.map((x, k) => ({ x, k, first: members.get(x.pack)?.[0] })).filter(({ x }) => overTo(level, input, x, members.get(x.pack), at)).sort((x, y) => distance(x.first!.at, at.at) - distance(y.first!.at, at.at) || x.k - y.k)[0]
    if (over === undefined) continue
    const { stands: _s, ...rest } = over.x
    say(events, over.x, over.first!, 'contact')
    next[over.k] = { ...rest, visits: { at: openNear(level, fitOf(over.first!.kind), { ...at.at, y: feetOf(level, at) }, 4) ?? spotOf(level, at), by: after(input.tick, distance(over.first!.at, at.at) / P.visits.pace + 25) } }
  }
  // R294: a pair that hears his gondola's motor goes by it.
  if (input.hums !== undefined) next.splice(0, next.length, ...followCables(level, input, next, members, eyes as ReadonlySet<number>, events))
  // R326: and what hears the train of his coaster goes along with it.
  if (input.trains !== undefined) next.splice(0, next.length, ...followTrains(level, input, next, members, eyes as ReadonlySet<number>, events))
  // R340: and one that hears a jeep's runs with that.
  next.splice(0, next.length, ...followMotor(level, input.tick, input.motor, next, members, eyes as ReadonlySet<number>, player.at, player.jeep === undefined || (input.motor?.dead ?? 0) > JEEP.smash.soonest, inLight, (m, at, pair) => searching(input.tick, m, at, pair, events), events))
  // A bark brings the nearest other calm pair within reach to look.
  const barked = events.filter((e): e is ProwlEvent => e.kind === 'prowl' && e.what === 'bark')
  for (const bark of barked) {
    const other = next.map((m, k) => ({ m, k, d: Math.min(Infinity, ...(members.get(m.pack) ?? []).map((a) => distance(a.at, bark.at))) }))
      .filter((x) => x.m.pack !== bark.pack && x.m.knows === 'unaware' && x.d <= P.barkHeardMetres && roundOf(level, x.m)!.pen === undefined).sort((x, y) => x.d - y.d || x.k - y.k)[0]
    if (other === undefined) continue
    next[other.k] = noticed(input.tick, other.m, { ...bark.at, y: groundAt(level, bark.at) }, members.get(other.m.pack)!, events)
  }
  // What is heard from where you are: the pair's own quiet clicks near by, its other voices farther off.
  const far = hearsFar(level, player), told = events.filter((e) => e.kind !== 'prowl' || distance(e.at, player.at) <= (e.what === 'contact' ? P.contactHeardMetres : P.voiceHeardMetres) * far)
  // R372: from the third area on, a "huh" cut short, and now and then a bark that is the only one.
  const late = (input.area ?? 1) >= P.late.fromArea, short = (e: ProwlEvent): boolean => e.what === 'huh' || (e.what === 'bark' && (Math.floor((input.tick as number) / TICK_HZ) + (e.pack as number)) % P.late.once === 0)
  return { minds: next, byPack: new Map(next.map((m) => [m.pack, m])), eyes, events: late ? told.map((e) => (e.kind === 'prowl' && short(e) ? { ...e, short: true as const } : e)) : told }
}

/** Whether a pair is calm and free enough, and near enough, to come over to one that calls. */
const overTo = (level: BreachLevel, input: AnimalTickInput, m: PairMind, pair: readonly Actor[] | undefined, caller: Actor): boolean =>
  m.pack !== caller.pack && m.knows === 'unaware' && m.visits === undefined && roundOf(level, m)!.pen === undefined && pair !== undefined && pair.length > 0 && pair[0]!.prowl?.does !== 'sleeps' && (pair[0]!.standoff ?? 0) >= 0 && distance(pair[0]!.at, caller.at) <= P.ends.overMetres

interface Now {
  /** How the last one that left off did it, by what he could hear and see; and whether another pair would come over to one alone. */
  readonly last: End | undefined
  readonly other: boolean
  readonly player: PlayerState
  readonly speed: number
  readonly hidden: boolean
  /** He stands in a tunnel, in the light under this grate. */
  readonly under: AtGrate | null
  readonly inLight: boolean
  readonly eyes: Set<ActorId>
  readonly events: BreachEvent[]
  readonly sounds: readonly MadeSound[]
  readonly loud: MadeSound | undefined
  readonly called: 'goes' | 'looks' | undefined
  /** The one this tick's shot fells. */
  readonly felled: Actor | undefined
  /** This tick's shot hit an animal. */
  readonly hits: boolean
}

const say = (events: BreachEvent[], m: Pick<PairMind, 'pack'>, a: Actor, what: ProwlEvent['what']): void => void events.push({ kind: 'prowl', pack: m.pack, actor: a.id, at: a.at, what })

const nearestTo = (pair: readonly Actor[], p: Vec2): Actor => [...pair].sort((a, b) => distance(a.at, p) - distance(b.at, p) || a.id - b.id)[0]!

/** Down, still and in the dark, it is by his smell at a few metres and no longer by its eyes that he is found out (R369): that is heard. */
const winded = (now: Pick<Now, 'player' | 'speed' | 'inLight'>): boolean => now.player.stance === 'crouch' && now.speed < 0.2 && !now.inLight

/** It half saw or heard something at `at`: both stop, and the nearer goes to look. */
function noticed(tick: Tick, m: PairMind, at: Spot, pair: readonly Actor[], events: BreachEvent[], senser = nearestTo(pair, at), nose = false): PairMind {
  events.push({ kind: 'prowl', pack: m.pack, actor: senser.id, at: senser.at, what: 'huh', ...(nose ? { nose } : {}) })
  const { until: _u, stands: _s, visits: _v, guards: _g, ends: _e, ...rest } = m
  return { ...rest, knows: 'curious', since: tick, sensed: at, senser: senser.id }
}

/** It goes to look for you at `at`. */
function searching(tick: Tick, m: PairMind, at: Spot, pair: readonly Actor[], events: BreachEvent[], what: 'searches' | 'lost' = 'searches'): PairMind {
  const first = nearestTo(pair, at)
  say(events, m, first, what)
  const { stands: _s, visits: _v, guards: _g, ends: _e, ...rest } = m
  return { ...rest, knows: 'searching', since: tick, sensed: at, senser: first.id, sure: Math.min(m.sure, 0.6), until: after(tick, P.search.seconds * (hasLearnt(m) ? AGAIN.learnt.longer : 1) + distance(first.at, at) / P.search.pace) }
}

/** The ground of the pen a pair is kept in; null for one that walks free. */
function penOf(level: BreachLevel, round: ProwlRound): Bounds | null {
  if (round.pen === undefined) return null
  return penGround(level, level.rooms![round.pen.zone]!.pens[round.pen.n]!)
}

/** A place brought inside a pen's wall, as near as what is kept there comes to it. */
function inside(level: BreachLevel, pen: Bounds | null, p: Spot): Spot {
  if (pen === null) return p
  const by = P.penInset
  const at = { x: Math.max(pen.min.x + by, Math.min(pen.max.x - by, p.x)), z: Math.max(pen.min.z + by, Math.min(pen.max.z - by, p.z)) }
  return at.x === p.x && at.z === p.z ? p : { ...at, y: groundAt(level, at) }
}

function stepMind(level: BreachLevel, input: AnimalTickInput, m: PairMind, pair: readonly Actor[], now: Now): PairMind {
  const { tick } = input
  const { player, hidden, eyes, events } = now
  const round = roundOf(level, m)!
  // What is kept in a pen comes at nobody outside it: it watches him from its side of the wall.
  const pen = penOf(level, round)
  const beyond = pen !== null && (!within(player.at, pen) || offTheGround(level, player))
  const asleepIn = round.pen !== undefined && round.habit !== 'rounds' && m.up !== true
  const here = spotOf(level, player)
  const spot = (p: Vec2): Spot => inside(level, pen, { ...p, y: distance(p, player.at) < 3 ? here.y : groundAt(level, p) })
  const letBe = pair.some((a) => (a.standoff ?? 0) < 0)
  // R372: those that know his gun go about him another way, but for what is kept in a pen.
  const learned = pen === null ? input.learned : undefined, stands = now.speed < 0.4
  const endNow = (lead: ActorId | undefined): EndNow => ({ tick, pair: [...pair].sort((a, b) => (a.id === lead ? -1 : b.id === lead ? 1 : a.id - b.id)), pen, trail: input.trail ?? [], say: (a, what) => say(events, m, a, what), other: now.other, look: player.yaw })
  // R401: a bang near by that hits nobody, and it is off, whatever it was about; those that know his gun know better (learned.ts), and what is kept in a pen has nowhere to go.
  if (now.loud?.kind === 'shot' && !now.hits && pen === null && !asleepIn && learned === undefined && (m.knows === 'coming' || m.knows === 'searching' || m.knows === 'curious' || m.knows === 'atGlass' || (m.knows === 'ending' && m.ends!.how !== 'flees'))
    && !pair.some((a) => a.mode === 'leap') && pair.some((a) => distance(a.at, now.loud!.at) <= BANG.metres)) {
    const far = BANG.runs[input.bangs ?? 0], off = far === undefined ? null : fleesFrom(level, calmed(m), endNow(undefined), spot(now.loud.at), far)
    if (off !== null) return off
  }
  // And it runs till it is there, whatever it sees of him on the way.
  if (m.knows === 'ending' && m.ends!.how === 'flees' && m.ends!.leg === 0 && banged(m, tick) && (tick as number) - (m.ends!.since as number) < ticks(BANG.holds)) return thinkEnds(level, m, endNow(m.ends!.lead)) ?? { ...calmed(m), knows: 'givingUp', since: tick }
  // R386: once it has run off, a pair goes its own way (temper.ts); it bites nobody till those seconds are over all the same.
  // Done with it, it is off as the kind that leaves is: left where that ended, a dozen metres from him, it was on him again as soon as it minded him (2026-12-26: nights begun again on the roads, 1 in 23 and then 8 in 24).
  if (letBe && m.knows === 'ending') return thinkEnds(level, m, endNow(m.ends!.lead)) ?? (m.ends!.how === 'flees' || m.ends!.how === 'greets' ? null : fleesFrom(level, calmed(m), endNow(m.ends!.lead), here)) ?? { ...calmed(m), knows: 'givingUp', since: tick }
  if (letBe && m.knows === 'givingUp' && pen === null && m.gun === undefined) {
    // In the moment its run off is over (`offNow`). Counted from the seconds it lets him be, which are other ones after a bite, it came fifteen seconds late: half of them were on their round by then, and strolled past him.
    const into = (tick as number) - (m.since as number) - ticks(P.hunt.offSeconds), own = into >= 0 && into < 6 ? (temperOf(level, m.pack)?.bite ?? null) : null
    const goes = own === null ? null : ownWay(level, { ...calmed(m), sensed: m.sensed ?? here }, endNow(undefined), own)
    if (goes !== null) return goes
  }
  // It has had its blood, or has given you up for a while (FODDER.standoffSeconds): back to its round, and it minds nothing till then.
  if (letBe) return m.knows === 'givingUp' ? resting(level, round, m, pair, tick) : m.knows === 'unaware' ? onRound(level, round, m, pair, tick, events) : { ...calmed(m), knows: 'givingUp', since: tick, sensed: here }

  // Down in his tunnel after him; he up again by a way it can come out at, it looks for him there.
  if (m.inside !== undefined) {
    const on = staysInside(level, input, m, pair, (a, what) => say(events, m, a, what))
    if (on !== 'gone') return on
    const { inside: _i, ...out } = m
    return !underGround(level, player) && player.inside === null ? searching(tick, out, here, pair, events) : { ...calmed(m), knows: 'givingUp', since: tick }
  }
  if ((m.knows === 'coming' || m.knows === 'searching') && pen === null) { const after_ = followsIn(level, input, m, pair); if (after_ !== null) return after_ }

  // R423: alone, and a round of his in it once.
  const careful = pair.every((a) => a.grazed !== undefined)
  // ---- its eyes
  const coming = m.knows === 'coming', learnt_ = hasLearnt(m), far = learnt_ && !coming ? AGAIN.learnt.farther : 1
  // R431: one that has had him before it knows that light for his, from whichever side it sees it.
  const reach = reachOf(player, now.inLight || (learnt_ && !hidden && input.same?.lamp === true), now.speed < 0.4, coming) * far
  let best: { readonly a: Actor; readonly rate: number } | null = null
  // 266: it has stood before him and knows him: it goes about its night with him in it, but where he runs.
  const known = m.his?.met !== undefined && knowsHim(m) && player.stance !== 'sprint' && !coming
  // At the bars lately, it lets him be who stands under them.
  if (!hidden && !known && !(now.under !== null && hadEnough(m.above, tick, AT_GRATE.pair.again))) {
    for (const a of pair) {
      const seen = eyesOn(level, a, player, reach)
      if (seen === null) continue
      eyes.add(a.id)
      const rate = seen.share * (P.sure.slow + (P.sure.quick - P.sure.slow) * seen.near * seen.near) * (careful && !coming ? GRAZE.sure : 1)
      if (best === null || rate > best.rate) best = { a, rate }
    }
  }
  // It has him in its eyes in the tunnel under it: on to the bars, and no farther.
  if (m.knows === 'above') return staysAbove(level, m, pair, best !== null, input, here, events) ?? { ...calmed(m), knows: 'givingUp', since: tick, above: { ...m.above!, left: tick }, wary: after(tick, P.curious.warySeconds) }
  // By a hole it does not look down at him, but comes (comesIn.ts), as it does wherever it has him.
  if (best !== null && now.under?.hole === true && pen === null && m.sure + best.rate * TICK_SECONDS >= P.sure.curious) return { ...m, knows: 'coming', since: m.knows === 'coming' ? m.since : tick, sure: 1, senser: best.a.id, sensed: here, hadYou: tick }
  if (best !== null && now.under !== null) { const sure = Math.min(1, m.sure + best.rate * TICK_SECONDS); return sure >= P.sure.curious ? looksDown({ ...m, sure }, best.a.id, now.under.grate, tick, here) : { ...m, sure } }
  const from = input.from ?? player.at
  const gone = distance(from, player.at)
  const heading = gone > 1e-3 ? scale(sub(player.at, from), 1 / gone) : m.heading
  // ---- its ears: the best heard of what you did near it
  const asleep = pair.every((a) => a.prowl?.does === 'sleeps')
  const eating = pair.every((a) => a.prowl?.does === 'eats')
  const ear = asleep ? P.ears.sleeps : eating ? P.ears.eats : 1
  let heard: { readonly s: MadeSound; readonly share: number } | null = null
  // A pen's sleeper, or one at its kill, stirs before it wakes: what it hears is stepPens' (holders.ts).
  if (!asleepIn && !known) for (const s of now.sounds) {
    if (s.kind === 'shot' || s.kind === 'horn') continue
    const share = Math.min(...pair.map((a) => distance(a.at, s.at))) / (s.metres * ear * far)
    if (share <= 1 && (heard === null || share < heard.share)) heard = { s, share }
  }

  /** It is on him, `first` before the other; `barks`: which of them says so, if any. */
  const onHim = (was: PairMind, senser: Actor, barks: Actor | undefined, first: ActorId): PairMind => {
    if (barks !== undefined) say(events, m, barks, 'bark')
    const { until: _u, ...rest } = was
    return { ...rest, knows: 'coming', since: tick, senser: senser.id, sure: 1, sensed: here, hadYou: tick, leads: first }
  }
  /** Home, with the long call or a snort; without a sound where the last one he heard went so. */
  const goes = (was: PairMind, lead: Actor, how: 'letsGo' | 'givesUp'): PairMind => {
    const quiet = now.last === 'gone', told = !quiet && distance(lead.at, player.at) <= P.voiceHeardMetres
    if (!quiet) say(events, m, lead, how)
    return { ...calmed(was), knows: 'givingUp', since: tick, wary: after(tick, P.curious.warySeconds), ...(quiet || how === 'letsGo' ? {} : { senser: lead.id }), ...(told ? { ended: { how: 'gone', at: tick } } : {}) }
  }
  /** It has nothing of him any more: how it leaves off (ends.ts). */
  const leaves = (was: PairMind, lead: Actor, how: 'letsGo' | 'givesUp'): PairMind => {
    const left = leavesOff(level, was, endNow(lead.id), now.last)
    if (left === null) return goes(was, lead, how)
    const told = Math.min(...pair.map((a) => distance(a.at, player.at))) <= (left.how === 'returns' || left.how === 'calls' ? P.voiceHeardMetres : P.ends.toldMetres), { until: _u, ...mind } = left.mind
    return { ...mind, sure: 0, wary: after(tick, P.curious.warySeconds), ...(told ? { ended: { how: left.how, at: tick } } : {}) }
  }

  // R431: one alone, on a night on which the same ones come again.
  const lonely_ = input.same !== undefined && !input.same.seekers.has(m.pack) && AGAIN.rings.on && pair.length === 1 && pen === null && !isLone(level, m.pack) && !asleepIn && !hidden && pair[0]!.mode !== 'leap'
  /** Round behind him from where it is, if it is no farther off than that; null: it cannot. */
  const round_ = (was: PairMind): PairMind | null => (!lonely_ || distance(pair[0]!.at, player.at) > AGAIN.rings.from || distance(pair[0]!.at, player.at) <= AGAIN.rings.upon ? null : goesRound(level, { ...was, sensed: here, hadYou: tick }, endNow(pair[0]!.id), here))
  // R431: with another to go to that has lost its own as well it does not stay about him.
  if (input.same?.seekers.has(m.pack) === true && best === null && (m.knows === 'shy' || m.knows === 'ending') && (tick as number) - (m.since as number) > ticks(AGAIN.twos.leaves)) return { ...calmed(m), knows: 'givingUp', since: tick }
  // One falls to his gun, its own mate or one it hears fall as it comes, looks for him or is called: no more by that way.
  if (now.felled !== undefined && now.loud !== undefined && !asleepIn && (m.knows !== 'shy' || now.felled.pack === m.pack)) {
    const knows = now.felled.pack === m.pack || now.called === 'goes' || ((coming || m.knows === 'searching') && pair.some((a) => distance(a.at, now.loud!.at) <= now.loud!.metres))
    // R375 (ducks.ts): one that has seen that gun at work does not stand and stare: near enough, with open ground between, it is on him in the moment of the shot, one time in two; else it is off at once.
    const D = P.learns.ducks, rushes = input.wary === true && coming && !beyond && ((tick as number) + (pair[0]!.id as number)) % 2 === 0 && distance(pair[0]!.at, player.at) <= D.rushMetres && walksStraight(netOf(level), HUNTER(pair[0]!.kind), spotOf(level, pair[0]!), here)
    if (knows && !rushes && !(coming && !beyond && pressesOn(level, pair, here))) {
      // R386: what is left of a pair has a way of its own too: back to the one that lies there, or off for good.
      // R423: where the other only went off screaming nothing lies there to come back to, and it stays.
      const own = now.felled.pack === m.pack && pair.length === 1 && pen === null && input.shotPart === undefined ? (temperOf(level, m.pack)?.fall ?? 'shy') : 'shy', gun = spot(now.loud.at)
      if (own === 'stays') { const back = goesBackTo(level, calmed(m), endNow(pair[0]!.id), now.felled.at, gun); if (back !== null) return back }
      if (own === 'runs') { const off = fleesFrom(level, calmed(m), endNow(pair[0]!.id), gun); if (off !== null) return off }
      if (own === 'runs') { const { until: _u, ...off } = goesShy(tick, m, gun); return { ...off, knows: 'givingUp', sure: 0 } }
    }
    if (knows && !rushes && !(coming && !beyond && pressesOn(level, pair, here))) { const round = now.felled.pack === m.pack ? null : round_(calmed(m)); if (round !== null) return round; const shy = goesShy(tick, m, spot(now.loud.at)); return input.wary === true ? { ...shy, gun: { ...shy.gun!, quick: true } } : shy }
  }

  if (coming) {
    // R431: alone, and he has turned to it before it is upon him: it breaks off, out of his eyes, and waits for the next time.
    if (lonely_ && m.leads !== undefined && input.same?.hands !== true && player.stance !== 'sprint' && pair[0]!.toldAt === undefined && distance(pair[0]!.at, player.at) > AGAIN.rings.breaks && inHisPicture(player.at, player.yaw, pair[0]!.at) && (tick as number) - (m.since as number) > ticks(0.25)) {
      const round = goesRound(level, { ...calmed(m), sensed: here, hadYou: tick }, endNow(pair[0]!.id), here)
      if (round !== null) return round
    }
    const heardRun = heard !== null && (heard.s.kind === 'run' || (heard.s.kind === 'step' && m.leads !== undefined)) && Math.min(...pair.map((a) => distance(a.at, player.at))) <= P.hunt.runHeardMetres && !hidden
    if (!beyond && (best !== null || heardRun)) return { ...m, sure: 1, hadYou: tick, sensed: here, ...(heading === undefined ? {} : { heading }) }
    if ((tick as number) - ((m.hadYou ?? m.since) as number) < ticks(m.leads === undefined ? P.hunt.losesSeconds : P.learns.losesSeconds) || pair.some((a) => a.mode === 'leap')) return m
    // It has lost you: it casts about where it last had you, a little on the way you were going.
    const last = inside(level, pen, m.sensed ?? spotOf(level, pair[0]!))
    const on = m.heading === undefined ? last : (openNear(level, fitOf(pair[0]!.kind), { ...add(last, scale(m.heading, 3)), y: last.y }, 3) ?? last)
    return searching(tick, { ...m, sure: 0.4 }, inside(level, pen, on), pair, events, 'lost')
  }

  if (m.knows === 'shy') {
    // On him as it lies or goes round, or come together with its mate, it is on him.
    const comes = m.gun!.both !== undefined && tick >= m.gun!.both, seen = best === null ? m.sure : Math.min(1, m.sure + best.rate * TICK_SECONDS)
    if (best !== null && !beyond && (hisBack(m, best.a, player) || (seen >= 1 - EPSILON && (comes || distance(best.a.at, player.at) <= (best.a.prowl?.does === 'guards' && m.gun!.plan === undefined ? P.gun.springsMetres : P.gun.nearMetres / 2))))) {
      const first = pair.find((a) => a.id !== m.gun!.shows) ?? best.a
      return m.gun!.plan === undefined ? onHim(m, best.a, best.a, best.a.id) : onHim(m, best.a, pair.find((a) => a.id === m.gun!.shows), first.id)
    }
    const strong = heard !== null && heard.share <= P.ears.knowsShare
    const had = best !== null ? here : now.loud?.kind === 'shot' && pair.some((a) => distance(a.at, now.loud!.at) <= now.loud!.metres) ? spot(now.loud.at) : strong ? spot(heard!.s.at) : null
    const mind: PairMind = { ...m, sure: Math.min(seen, best === null ? 0.6 : 1), ...(best === null ? {} : { hadYou: tick }) }, thinks = { tick, pair, actors: input.actors, pen, had, say: (a: Actor, what: ProwlEvent['what']) => say(events, m, a, what) }
    const on = m.gun!.plan === undefined || learned === undefined ? thinkShy(level, mind, thinks)
      : thinkLearned(level, { ...mind, ...(had === null ? {} : { hadYou: tick }), ...(heading === undefined ? {} : { heading }) }, { ...thinks, you: player, stands, learned })
    if (on === 'searches') return searching(tick, m, m.gun!.plan === undefined ? m.gun!.at : (m.sensed ?? m.gun!.at), pair, events)
    if (on === 'givesUp') return { ...goes(m, pair[0]!, 'givesUp'), gun: m.gun!, ...(learned === undefined ? {} : { back: backAt(tick, m) }) }
    // It lay for him, and says nothing: the growl is the first he hears of it. The other, if he sees that, barks.
    return 'comes' in on ? onHim(m, on.comes, pair.find((a) => a.id === m.gun!.shows), on.comes.id) : on
  }

  // A shot or a horn: the nearest pair comes to where it was, the next lifts its head.
  if (now.called !== undefined && now.loud !== undefined) {
    if (mindsGun(m, now.loud.at, tick)) return goesShy(tick, m, spot(now.loud.at))
    // They know what it is: nobody walks up to it any more.
    if (learned !== undefined && now.loud.kind === 'shot' && now.called === 'goes') return round_(calmed(m)) ?? liesForHim(tick, m, pair, spot(now.loud.at), player, stands)
    return now.called === 'goes' ? searching(tick, m, spot(now.loud.at), pair, events) : noticed(tick, m, spot(now.loud.at), pair, events)
  }

  const sure = best === null ? Math.max(0, m.sure - P.sure.fades * TICK_SECONDS) : Math.min(beyond ? 0.95 : 1, m.sure + best.rate * TICK_SECONDS)
  const you = inside(level, pen, here)
  const sensed = best === null ? m : { ...m, sensed: you, hadYou: tick, ...(heading === undefined ? {} : { heading }) }
  const at = { ...sensed, sure }
  // R431: come after him, it has him by the nose.
  if (lonely_ && m.knows === 'unaware' && m.visits?.casts === true && distance(pair[0]!.at, player.at) <= AGAIN.rings.nose) { const round = round_(calmed(m)); if (round !== null) return round }
  // R431: alone it does not walk up to him. As soon as it is half sure of him, or has heard where he is, it is off round him, and waits for its moment there.
  if (lonely_ && (m.knows === 'curious' || m.knows === 'searching') && !(takesHim(m, player, needs(m, input)) !== null)) {
    const one = pair[0]!, d = distance(one.at, player.at), told = heard !== null && heard.share <= P.ears.knowsShare
    if (d > AGAIN.rings.upon && d <= AGAIN.rings.from && ((best !== null && sure >= AGAIN.rings.sure) || told)) {
      const round = goesRound(level, { ...at, sensed: you, hadYou: tick }, endNow(one.id), you)
      if (round !== null) return round
    }
  }
  // Knowing his gun, one that all but has him goes from his sight, unless it is on him already. One who runs has no gun up, and they are after him.
  if (learned !== undefined && !hidden && player.stance !== 'sprint' && m.knows !== 'guarding' && m.knows !== 'following') {
    if (best !== null && sure >= P.learns.sure && !(distance(best.a.at, player.at) <= P.learns.inMetres && walksStraight(netOf(level), HUNTER(best.a.kind), spotOf(level, best.a), here))) return round_(calmed(m)) ?? liesForHim(tick, at, pair, you, player, stands)
  }
  // 266: on its way up to him, or before him: what he does with his feet it lets be, unless he runs.
  if (m.knows === 'ending' && m.ends!.how === 'greets') {
    const lead = pair.find((a) => a.id === m.ends!.lead) ?? pair[0]!
    if (player.stance === 'sprint' && !hidden && distance(lead.at, player.at) < P.hunt.runHeardMetres) return onHim(calmed(m), lead, lead, lead.id)
    return thinkEnds(level, m, endNow(m.ends!.lead)) ?? { ...calmed(m), knows: 'givingUp', since: tick }
  }
  // R431: to and fro behind him.
  if (m.knows === 'ending' && m.ends!.how === 'rings') {
    const lead = pair[0]!, W = AGAIN.rings, d = distance(lead.at, player.at), last = input.trail?.at(-1)?.at, has = !hidden && (best !== null || (last !== undefined && distance(last, player.at) < 3 && d <= (player.stance === 'crouch' && stands ? W.still : W.nose)))
    const mind = has ? { ...at, sensed: you, hadYou: tick } : at, e = m.ends!, sees = inHisPicture(player.at, player.yaw, lead.at), turned_ = e.look !== undefined && Math.abs(wrap(player.yaw - e.look)) > W.turns * DEGREES
    if (has && (input.same?.hands === true || d <= W.upon || (player.stance === 'sprint' && d <= P.hunt.runHeardMetres) || (!sees && e.leg >= W.patient[player.stance === 'crouch' ? 'low' : 'upright']))) return onHim(calmed(mind), lead, lead, lead.id)
    if (!has && (tick as number) - ((m.hadYou ?? m.since) as number) > ticks(W.loses)) return m.sensed === undefined || hidden ? { ...calmed(m), knows: 'givingUp', since: tick } : searching(tick, m, m.sensed, pair, events, 'lost')
    // He has turned to it: round again, and it counts anew.
    if (has && (turned_ || (sees && e.flits === undefined)) && (tick as number) - (e.since as number) > ticks(0.4)) { const round = goesRound(level, mind, endNow(e.lead), here); if (round !== null) return round }
    // It has had enough of it: away at a run, and not home at its ease before his eyes.
    return thinkEnds(level, mind, endNow(m.ends!.lead)) ?? fleesFrom(level, calmed(mind), endNow(m.ends!.lead), here) ?? { ...calmed(mind), knows: 'givingUp', since: tick }
  }
  const settled = m.knows === 'searching' || (m.knows === 'curious' && (tick as number) - (m.since as number) >= ticks(P.sure.leastSeconds))
  if (best !== null && sure >= 1 - EPSILON && settled) {
    const takes = pen !== null ? null : takesHim(m, player, needs(m, input)), up = takes === 'greets' ? greets(level, at, endNow(best.a.id), you) : null
    if (up !== null) return up
    // Where it does not come up to him from here it has had its look at him from where it stands.
    if (takes !== null) return { ...goes(at, best.a, 'letsGo'), his: { times: 0, ...m.his, met: m.his?.met ?? tick } }
    // R423: it knows that gun in its own flesh, and goes about him where he does not see it.
    if (careful && pen === null && distance(best.a.at, player.at) > P.gun.springsMetres) return goesShy(tick, at, you)
    if (lonely_ && input.same?.hands !== true && player.stance !== 'sprint' && distance(best.a.at, player.at) > AGAIN.rings.upon) {
      const round = goesRound(level, at, endNow(best.a.id), you)
      if (round !== null) return round
    }
    say(events, m, best.a, 'bark')
    const { until: _u, stands: _s, visits: _v, guards: _g, ends: _e, leads: _l, ...rest } = at
    return { ...rest, knows: 'coming', since: tick, senser: best.a.id, sure: 1 }
  }
  const wary = m.wary !== undefined && tick < m.wary
  // What is outside its wall it goes to look at from its own side.
  const strong = heard !== null && heard.share <= P.ears.knowsShare && (pen === null || within(heard.s.at, pen))

  switch (m.knows) {
    case 'unaware':
    case 'ending':
    case 'givingUp': {
      const calling = m.knows === 'givingUp' && pair.some((a) => a.prowl?.does === 'calls')
      // Done with that gun it goes home, and minds him no more but where he walks up to it.
      if (m.knows === 'givingUp' && m.gun !== undefined && (tick as number) - (m.since as number) < ticks(P.gun.letsBeSeconds) && !(best !== null && distance(best.a.at, player.at) <= P.gun.nearMetres)) return calling ? m : resting(level, round, m, pair, tick)
      // By the gun that felled one: round it again, and not in.
      if (best !== null && sure >= P.sure.curious && distance(best.a.at, player.at) > P.gun.springsMetres && mindsGun(m, player.at, tick)) return goesShy(tick, at, you)
      if (heard !== null && mindsGun(m, heard.s.at, tick)) return goesShy(tick, at, spot(heard.s.at))
      if (best !== null && sure >= P.sure.curious && !(wary && beyond)) return wary ? searching(tick, at, you, pair, events) : noticed(tick, at, you, pair, events, best.a, winded(now))
      if (heard !== null && !(wary && beyond && !strong)) return strong || wary ? searching(tick, at, spot(heard.s.at), pair, events) : noticed(tick, at, spot(heard.s.at), pair, events)
      // R372: a drop of his blood by its way: it draws that in, and has a nose for the rest.
      if (m.knows === 'unaware' && !wary && best === null && !asleepIn && !asleep && ((tick as number) + (m.pack as number) * 7) % 15 === 0) {
        const { smells, fresh } = P.ends.blood, drop = (input.trail ?? []).slice(-fresh).find((p) => p.blood === true && pair.some((a) => distance(a.at, p.at) <= smells))
        if (drop !== undefined) return noticed(tick, at, spot(drop.at), pair, events, undefined, true)
      }
      if (calling) return at
      // R401: from a bang it is back to see, every second time.
      if (m.knows === 'ending') return thinkEnds(level, at, endNow(m.ends!.lead)) ?? (banged(m, tick) && ((m.pack as number) + (input.bangs ?? 0)) % 2 === 0 ? searching(tick, calmed(m), m.ends!.from, pair, events) : null) ?? (m.ends!.how === 'waits' || m.ends!.how === 'circles' ? fleesFrom(level, calmed(m), endNow(m.ends!.lead), here) : null) ?? { ...calmed(m), knows: 'givingUp', since: tick, ...(m.gun === undefined ? {} : { gun: m.gun }) }
      if (at.up === true && liesAgain(round) && pair.every((a) => distance(a.at, homeSpot(level, round, a, tick)) <= 1.5)) {
        const { up: _up, ...lies } = at
        return { ...lies, knows: 'unaware', since: tick, lay: tick }
      }
      if (m.knows === 'givingUp') return resting(level, round, at, pair, tick, known ? player.at : undefined)
      return learned !== undefined && at.back !== undefined && tick >= at.back && !hidden ? comesBack(level, at, pair[0]!, here, tick) : onRound(level, round, at, pair, tick, events, known ? player.at : undefined)
    }
    case 'curious': {
      if (heard !== null && (strong || (tick as number) - (m.since as number) > ticks(1)) && !beyond) return searching(tick, at, spot(heard.s.at), pair, events)
      const looker = pair.find((a) => a.id === m.senser) ?? pair[0]!
      if (beyond && (tick as number) - (m.since as number) > ticks(P.curious.beyondSeconds)) return leaves(at, looker, 'letsGo')
      if (best === null && sure < P.sure.curious && (looker.prowl?.stage ?? 0) >= 3) {
        return leaves(at, looker, 'letsGo')
      }
      return at
    }
    case 'searching': {
      // Looking for him, it comes on a dead one that lies there.
      if (m.gun === undefined && m.sensed !== undefined && ((tick as number) + (m.pack as number)) % 10 === 0 && seesDead(level, pair, input.actors, m.sensed)) return goesShy(tick, at, m.sensed)
      if (heard !== null && (tick as number) - (m.since as number) > ticks(P.search.againSeconds) && (m.sensed === undefined || distance(m.sensed, heard.s.at) > 2.5)) return searching(tick, at, spot(heard.s.at), pair, events)
      // A glimpse holds it to its search, and not for ever.
      const until = best === null || m.until === undefined ? m.until : tickOf(Math.max(m.until as number, Math.min(tick + ticks(P.search.glimpseSeconds), (m.since as number) + ticks(P.search.mostSeconds * (hasLearnt(m) ? AGAIN.learnt.longer : 1)))))
      const idle = best === null && pair.every((a) => a.prowl !== undefined && a.prowl.does === 'listens' && (a.prowl.spots?.length ?? 0) === 0 && a.prowl.since > m.since)
      if ((until !== undefined && tick >= until) || idle) {
        return leaves(at, pair.find((a) => a.id === m.senser) ?? pair[0]!, 'givesUp')
      }
      return until === undefined ? at : { ...at, until }
    }
    case 'following':
      // Waiting by the stair, a sound near by is him.
      return (m.follows ?? m.runs)?.waits !== undefined && strong && !offTheGround(level, player) ? searching(tick, at, spot(heard!.s.at), pair, events) : at
    case 'guarding': {
      if (best !== null && sure >= P.sure.curious) return noticed(tick, at, you, pair, events, best.a, winded(now))
      if (heard !== null && heard.s.kind !== 'arch') return noticed(tick, at, spot(heard.s.at), pair, events)
      return m.guards === undefined || tick >= m.guards.until ? { ...calmed(at), knows: 'givingUp', since: tick } : at
    }
    default:
      return at
  }
}

/**
 * R256: one place is not safe for ever. Come to where it was sent, a pair that casts about for you (`casts`) looks round there as
 * after one it lost.
 */
const comesCasting = (tick: Tick, m: PairMind, at: Spot, pair: readonly Actor[], events: BreachEvent[]): PairMind => searching(tick, m, at, pair, events, 'searches')

/** A pen's pair that lay is up. */
function upNow(m: PairMind): PairMind {
  const { lay: _l, ...rest } = m
  return { ...rest, up: true }
}

/** A mind with what it was after gone. */
export function calmed(m: PairMind): PairMind {
  const { sensed: _a, heading: _b, hadYou: _c, senser: _d, until: _e, stands: _f, visits: _g, guards: _h, gun: _i, ends: _j, leads: _k, glass: _l, inside: _m, ...rest } = m
  return { ...rest, sure: 0 }
}

/** Whether it walks a round now: that is its habit, or it slept or ate in its pen and is up. */
const walksRound = (round: ProwlRound, m: Pick<PairMind, 'up'>): boolean => round.habit === 'rounds' || (m.up === true && !liesAgain(round))

/**
 * A pair that slept or ate where there is no room for a round goes back to it: in a heart's stall the round is a strip of ten metres beside the lid, and a pair the siren woke
 * walked over it for the rest of the night (far-3, 453 to 514 s: he gave the hatch up).
 */
const liesAgain = (round: ProwlRound): boolean => round.pen !== undefined && round.habit !== 'rounds' && round.metres < PEN_WAYS.pair.leastRoundMetres

/** It has just had its blood (hits.ts `letsBe`): for these seconds it only gets away from you. */
const offNow = (a: Actor, m: PairMind, tick: Tick): boolean => (a.standoff ?? 0) < 0 && m.knows === 'givingUp' && (tick as number) - (m.since as number) < ticks(P.hunt.offSeconds)

/** Where it gets away to from `you`: open ground a run off, away from you or as near to that as there is. */
function awayFrom(level: BreachLevel, a: Actor, you: Vec2, pen: Bounds | null): Spot | null {
  const out = distance(a.at, you) < 0.1 ? { x: 0, z: 1 } : scale(sub(a.at, you), 1 / distance(a.at, you))
  for (const degrees of [0, 40, -40, 80, -80]) {
    const [c, s] = [exact.cos(degrees * DEGREES), exact.sin(degrees * DEGREES)]
    const to = add(a.at, scale({ x: out.x * c - out.z * s, z: out.x * s + out.z * c }, P.hunt.offMetres))
    const spot = openNear(level, fitOf(a.kind), inside(level, pen, { ...to, y: groundAt(level, to) }), 5)
    if (spot !== null && distance(spot, a.at) > P.hunt.offMetres / 3) return spot
  }
  return null
}

/** Walking back: once the first of the pair is on its round, or home, it is on its round again. */
function resting(level: BreachLevel, round: ProwlRound, m: PairMind, pair: readonly Actor[], tick: Tick, about?: Vec2): PairMind {
  const first = pair[0]!
  if (pair.some((a) => offNow(a, m, tick))) return m
  const along = walksRound(round, m) ? nearestAlong(round.ring, spotOf(level, first)) : 0
  const to = walksRound(round, m) ? slotOf(round, along, 0) : homeSpot(level, round, first, tick)
  return distance(first.at, to) <= 1.5 + byHim(to, about) ? { ...m, knows: 'unaware', since: tick, along } : m
}
/** 266: by how much farther off a place on its way counts as reached where he stands on it, `about` whom one goes that knows him (knowsHim.ts goesAbout). */
const byHim = (place: Vec2, about: Vec2 | undefined): number => (about !== undefined && distance(place, about) < KNOWS_HIM.asideMetres + 1.2 ? 2 * KNOWS_HIM.asideMetres : 0)

/** Where one of a pair that eats or sleeps has its place. */
function homeSpot(level: BreachLevel, round: ProwlRound, a: Actor, tick: Tick): Spot {
  if (round.pen !== undefined) {
    const at = layAt(level.rooms![round.pen.zone]!.pens[round.pen.n]!, indexInPack(level, a))
    return { ...at, y: round.home.y }
  }
  const pack = level.packs.find((p) => p.id === round.pack)
  const at = pack === undefined ? round.home : feedingSpot(level, pack, indexInPack(level, a), tick)
  return { x: at.x, z: at.z, y: round.home.y }
}

/** On its round: the first one's place on it moves on while it keeps up with it, and stops at each place. */
function onRound(level: BreachLevel, round: ProwlRound, m: PairMind, pair: readonly Actor[], tick: Tick, events: BreachEvent[], about?: Vec2): PairMind {
  if (m.visits !== undefined) return visiting(m, m.visits, pair, tick, events)
  if (!walksRound(round, m)) return m
  if (m.stands !== undefined) {
    if (tick < m.stands.until) return m
    const { stands: _s, ...rest } = m
    return rest
  }
  const first = pair[0]!
  const slot = slotOf(round, m.along, 0)
  if (distance(first.at, slot) > 1 + byHim(slot, about)) return m
  const step = paceOf(round) * TICK_SECONDS
  const on = m.along + step
  const place = round.places.findIndex((p) => (p.along > m.along + EPSILON && p.along <= on + EPSILON) || (p.along + round.metres > m.along + EPSILON && p.along + round.metres <= on + EPSILON))
  if (place < 0) return { ...m, along: on % round.metres }
  const p = round.places[place]!
  say(events, m, first, 'contact')
  return { ...m, along: p.along, stands: { place, until: after(tick, p.seconds) } }
}

/** Coming by: there, it stands and looks round a while, and then goes home; or its time is up. */
function visiting(m: PairMind, v: NonNullable<PairMind['visits']>, pair: readonly Actor[], tick: Tick, events: BreachEvent[]): PairMind {
  if (tick >= (v.until ?? v.by)) return { ...calmed(m), knows: 'givingUp', since: tick }
  if (v.until !== undefined || distance(pair[0]!.at, v.at) > 1.2) return m
  if (v.casts === true) return comesCasting(tick, m, v.at, pair, events)
  say(events, m, pair[0]!, 'contact')
  return { ...m, visits: { ...v, until: after(tick, v.stands ?? P.visits.standSeconds) } }
}

/**
 * R215 under the prowl: the calm pair nearest you sets off to come by, `short` metres off from where you stand, by the way it
 * can walk; `walk`, your own metres a second, off from where that takes you while it comes. It knows nothing of you: it walks as it walks its round,
 * and you hear it and see it. Null when none can come.
 */
export function comesBy(level: BreachLevel, b: BreachState, short: number, casts = false, walk: Vec2 = { x: 0, z: 0 }, missed = 0): readonly PairMind[] | null {
  const pace = exact.hypot2(walk.x, walk.z)
  // The nearest to where you will soon be, not to where you were.
  const soon = add(b.player.at, scale(walk, P.visits.soonSeconds))
  const calm = (b.prowl ?? []).flatMap((m) => {
    const first = b.actors.find((a) => a.pack === m.pack && a.mode !== 'dead')
    return m.knows !== 'unaware' || m.visits !== undefined || roundOf(level, m)!.pen !== undefined || first === undefined || (first.standoff ?? 0) < 0 ? [] : [{ m, first, d: distance(first.at, soon) }]
  }).filter((x) => x.d <= P.visits.fromMetres).sort((x, y) => x.d - y.d || x.m.pack - y.m.pack)
  // One pair's way is looked for in a tick, for it may be half a park long: the nearest's, and where that had none (`missed` times), the next's.
  const turn = missed % Math.max(1, Math.min(3, calm.length))
  for (const { m, first, d } of calm.slice(turn, turn + 1)) {
    const on = Math.min(P.visits.aheadMetres, (pace * d) / P.visits.pace)
    const met = on < 10 ? null : openNear(level, fitOf(first.kind), { ...spotOf(level, b.player), ...add(b.player.at, scale(walk, on / pace)) }, 8)
    const way = wayBetween(level, HUNTER(first.kind, true), spotOf(level, first), met ?? spotOf(level, b.player), P.looksFor)
    if (way === null || !way.there) continue
    const metres = way.metres - short
    const to = shortened(way.at[0]!, way.at.slice(1), metres).at(-1)
    if (metres < 5 || to === undefined) continue
    const { stands: _s, ...rest } = m
    const comes: PairMind = { ...rest, visits: { at: to, by: after(b.tick, metres / P.visits.pace + 25), ...(casts ? { casts: true as const } : {}) } }
    return b.prowl!.map((x) => (x.pack === m.pack ? comes : x))
  }
  return null
}

/** R372: one that fled from his gun comes for him again, as one that was sent: to near where he is, by the ways, and there it casts about. Where it has no way to him now it tries again. */
function comesBack(level: BreachLevel, m: PairMind, first: Actor, you: Spot, tick: Tick): PairMind {
  const B = P.learns.back, { back: _b, stands: _s, gun: _g, ...rest } = m
  const way = distance(first.at, you) > B.fromMetres ? null : wayBetween(level, HUNTER(first.kind, true), spotOf(level, first), you, P.looksFor)
  if (way === null || !way.there) return { ...m, back: after(tick, B.againSeconds) }
  const metres = way.metres - B.shortMetres, to = shortened(way.at[0]!, way.at.slice(1), metres).at(-1)
  return metres < 5 || to === undefined ? rest : { ...rest, visits: { at: to, by: after(tick, metres / P.visits.pace + 25), casts: true } }
}

/** The calm free pairs, nearest `to` first. */
function calmPairs(level: BreachLevel, b: BreachState, to: Vec2, metres: number): readonly { readonly m: PairMind; readonly first: Actor; readonly d: number }[] {
  return (b.prowl ?? []).flatMap((m) => {
    const first = b.actors.find((a) => a.pack === m.pack && a.mode !== 'dead')
    return m.knows !== 'unaware' || m.visits !== undefined || roundOf(level, m)!.pen !== undefined || first === undefined || (first.standoff ?? 0) < 0 || first.prowl?.does === 'sleeps' ? [] : [{ m, first, d: distance(first.at, to) }]
  }).filter((x) => x.d <= metres).sort((x, y) => x.d - y.d || x.m.pack - y.m.pack)
}

/** `m` sent by `at` by the way it can walk: hurrying till it is `PASSES.walksMetres` of its way from there. Null: it has none. */
function sentBy(level: BreachLevel, b: BreachState, m: PairMind, first: Actor, at: Spot, clearOf?: { readonly at: Vec2; readonly metres: number }): PairMind | null {
  const way = wayBetween(level, HUNTER(first.kind, true), spotOf(level, first), at, P.looksFor)
  if (way === null || !way.there || (clearOf !== undefined && way.at.some((p) => distance(p, clearOf.at) < clearOf.metres))) return null
  const quick = Math.max(0, way.metres - PASSES.walksMetres) / PASSES.hurryPace
  const { stands: _s, ...rest } = m
  return { ...rest, visits: { at, by: after(b.tick, quick + PASSES.walksMetres / P.visits.pace + 20), stands: PASSES.standSeconds, ...(quick > 0 ? { hurries: after(b.tick, quick) } : {}) } }
}

/** 2026-12-23 (stirs.ts): something fell over or played a tune at `at`: the nearest calm pair goes there to look, knowing nothing of you. */
export function goesToLook(level: BreachLevel, b: BreachState, at: Spot, metres: number): readonly PairMind[] | null {
  for (const { m, first } of calmPairs(level, b, at, metres).slice(0, 1)) {
    const spot = openNear(level, fitOf(first.kind), at, 5)
    const sent = spot === null ? null : sentBy(level, b, m, first, spot)
    if (sent !== null) return b.prowl!.map((x) => (x.pack === m.pack ? sent : x))
  }
  return null
}

/** R430: a calm pair no farther than `metres` from a car goes to look at it, as one that was sent; there it casts about. `due`: whether one so far off has to set out now. Null: none is there yet, or it is not time; 'none': nobody will. */
export function looksAtCar(level: BreachLevel, b: BreachState, at: Vec2, metres: number, due: (metres: number) => boolean): readonly PairMind[] | 'none' | null {
  // Those that lifted their heads at the groan of it as well: they come all the same.
  const pairs = calmPairs(level, { ...b, prowl: b.prowl!.map((m) => (m.knows === 'curious' || m.knows === 'givingUp' ? { ...calmed(m), knows: 'unaware' as const, since: b.tick } : m)) }, at, metres).filter(({ m }) => m.looked === undefined)
  if (pairs.length === 0) return 'none'
  if (!due(pairs[0]!.d)) return null
  for (const { m, first } of pairs.slice(0, 3)) {
    const spot = openNear(level, fitOf(first.kind), { ...at, y: groundAt(level, at) }, 5), sent = spot === null ? null : sentBy(level, b, m, first, spot)
    if (sent !== null) return b.prowl!.map((x) => (x.pack === m.pack ? { ...sent, visits: { ...sent.visits!, casts: true as const } } : x))
  }
  return 'none'
}

/** R389: a pair that is out goes home to look: by its own way to near a place, as fast as it can while he cannot hear it. Null: it has other business, or no way there. */
export function comesHome(level: BreachLevel, b: BreachState, pack: PackId, at: Vec2, seconds: number): readonly PairMind[] | null {
  const m = b.prowl?.find((x) => x.pack === pack), first = b.actors.find((a) => a.pack === pack && a.mode !== 'dead')
  if (m === undefined || first === undefined || m.knows !== 'unaware' || m.visits !== undefined) return null
  const spot = openNear(level, fitOf(first.kind), { ...at, y: groundAt(level, at) }, 6), sent = spot === null ? null : sentBy(level, b, m, first, spot)
  return sent === null ? null : b.prowl!.map((x) => (x.pack === pack ? { ...sent, visits: { ...sent.visits!, hurries: after(b.tick, seconds) } } : x))
}

/** R384: a trolley under the ground is heard over it, `metres` off: the nearest calm pair, or the one that goes along with it already, makes for over where it will be, as fast as it can. Null: nobody does. */
export function goesAlong(level: BreachLevel, b: BreachState, at: Vec2, metres: number): readonly PairMind[] | null {
  const had = b.prowl?.find((m) => m.visits?.under === true && m.knows === 'unaware'), of = had ?? calmPairs(level, b, b.player.at, metres)[0]?.m
  const first = of === undefined ? undefined : b.actors.find((a) => a.pack === of.pack && a.mode !== 'dead')
  if (of === undefined || first === undefined) return null
  const spot = openNear(level, fitOf(first.kind), { ...at, y: groundAt(level, at) }, 7), sent = spot === null ? null : sentBy(level, b, of, first, spot)
  return sent === null ? null : b.prowl!.map((m) => (m.pack === of.pack ? { ...sent, visits: { ...sent.visits!, under: true, hurries: after(b.tick, 30) } } : m))
}

/** R384: a pair that is about nothing and near `at`: the nearest within `metres`; where none is, the nearest of them all, set down `brought` metres from there, for he is under the ground and sees nothing of it. R431: only one that has had the time to come there since it was last about him. */
export function bringsNear(level: BreachLevel, b: BreachState, at: Spot, metres: number, brought: number): { readonly state: BreachState; readonly pack: PackId } | null {
  const intime = ({ m, d }: { readonly m: PairMind; readonly d: number }): boolean => d <= metres || (d * AGAIN.winds) / PASSES.hurryPace <= ((b.tick as number) - ((m.about ?? 0) as number)) / TICK_HZ
  const near = calmPairs(level, b, at, Infinity).find(intime)
  if (near === undefined) return null
  if (near.d <= metres) return { state: b, pack: near.m.pack }
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6, p = { x: at.x + exact.sin(a) * brought, z: at.z + exact.cos(a) * brought }, spot = openNear(level, fitOf(near.first.kind), { ...p, y: groundAt(level, p) }, 8)
    if (spot === null || sentBy(level, b, near.m, { ...near.first, at: spot, feet: spot.y }, at) === null) continue
    let n = 0
    return { pack: near.m.pack, state: { ...b, actors: b.actors.map((x) => (x.pack !== near.m.pack || x.mode === 'dead' ? x : ((i) => ({ ...x, at: { x: spot.x + i * 1.4, z: spot.z }, feet: groundAt(level, { x: spot.x + i * 1.4, z: spot.z }) }))(n++))) } }
  }
  return null
}

const passing = new WeakMap<BreachLevel, readonly Vec2[]>()
/** Places a body is seen at from round about: by a lamp, on a footbridge, on a mound's top or a bank's, before a stall. */
function seenPlaces(level: BreachLevel): readonly Vec2[] {
  let all = passing.get(level)
  if (all === undefined) {
    const land = level.land
    all = land === undefined ? [] : [
      ...land.lamps.filter((l) => l.on).map((l) => l.at),
      ...level.stations.map((s) => cellCentreWorld(s.cell, level.cellWorldMetres)),
      ...land.crossings.map((c) => scale(add(c.a, c.b), 0.5)),
      ...land.mounds.map((m) => m.at),
      ...land.things.filter((t) => t.asset === 'prop.ices').map((t) => t.at),
      ...land.stops.map((s) => s.at),
    ]
    passing.set(level, all)
  }
  return all
}

/** A place you see from `you` a body can stand at, the one `from` comes to soonest: where a thing stands that shows it, or open ground; in the light, or against the sky. */
function inYourSight(level: BreachLevel, kind: Actor['kind'], you: Spot, heading: Vec2, from: Vec2, lit: (at: Spot) => boolean): Spot | null {
  const eye = { x: you.x, z: you.z, y: you.y + PLAYER.eyeHeight }
  const [least, most] = PASSES.metres
  const open = [-95, -70, -50, -30, -12, 12, 30, 50, 70, 95].flatMap((degrees) => [12, 16, 20].map((metres): Vec2 => {
    const [c, s] = [exact.cos(degrees * DEGREES), exact.sin(degrees * DEGREES)]
    return add(you, scale({ x: heading.x * c - heading.z * s, z: heading.x * s + heading.z * c }, metres))
  }))
  let best: { readonly spot: Spot; readonly score: number } | null = null
  for (const [places, by] of [[seenPlaces(level), 0], [open, 14]] as const) for (const p of places) {
    const d = distance(p, you)
    if (d < least || d > most) continue
    const off = exact.atan2(heading.x * (p.z - you.z) - heading.z * (p.x - you.x), heading.x * (p.x - you.x) + heading.z * (p.z - you.z))
    if (Math.abs(off) > PASSES.aheadDegrees * DEGREES) continue
    const spot = openNear(level, fitOf(kind), { ...p, y: groundAt(level, p) }, 3)
    if (spot === null) continue
    const top = { ...spot, y: spot.y + 1.2 }
    // The middle of his look first, and not far out of the pair's way.
    const score = by + Math.abs(off) * 8 + distance(from, spot) * 0.5
    if ((best !== null && score >= best.score) || !clear(level, eye, top)) continue
    const past = 1 + 30 / d
    if (lit(top) || clear(level, eye, { x: eye.x + (top.x - eye.x) * past, y: eye.y + (top.y - eye.y) * past, z: eye.z + (top.z - eye.z) * past })) best = { spot, score }
  }
  return best?.spot ?? null
}

/** `m` on its way by you from where it is now: hurrying to within hearing of where you will be, and from there across a place you see. */
function aimedBy(level: BreachLevel, b: BreachState, m: PairMind, first: Actor, walk: Vec2, lit: (at: Spot) => boolean): PairMind | null {
  const d = distance(first.at, b.player.at)
  const near = d <= PASSES.nearMetres
  const pace = exact.hypot2(walk.x, walk.z)
  const seconds = near ? 4 : Math.min(14, (d - PASSES.shortMetres) / PASSES.hurryPace + 3)
  const ahead = pace < 0.3 ? b.player.at : add(b.player.at, scale(walk, seconds))
  const you = openNear(level, 'small', { ...ahead, y: groundAt(level, ahead) }, 8) ?? spotOf(level, b.player)
  const heading = pace < 0.3 ? { x: -exact.sin(b.player.yaw), z: -exact.cos(b.player.yaw) } : scale(walk, 1 / pace)
  const passes = (sent: PairMind | null): PairMind | null => (sent === null ? null : { ...sent, visits: { ...sent.visits!, passes: true } })
  if (near) {
    const spot = inYourSight(level, first.kind, you, heading, first.at, lit)
    const over = spot === null ? null : passes(sentBy(level, b, m, first, spot, { at: you, metres: PASSES.metres[0] - 3 }))
    if (over !== null) return over
  }
  const way = wayBetween(level, HUNTER(first.kind, true), spotOf(level, first), you, P.looksFor)
  if (way === null) return null
  const to = shortened(way.at[0]!, way.at.slice(1), way.metres - (near ? PASSES.metres[1] - 4 : PASSES.shortMetres)).at(-1)
  if (to === undefined || distance(to, you) > d) return null
  const { stands: _s, ...rest } = m
  return passes({ ...rest, visits: { at: to, by: after(b.tick, way.metres / P.visits.pace + 20), stands: PASSES.standSeconds, ...(near ? {} : { hurries: after(b.tick, (way.metres - PASSES.shortMetres) / PASSES.hurryPace) }) } })
}

/**
 * 2026-12-23 (PASSES; playtest one-3: "in twelve minutes no hunter ever showed itself"): a calm pair sent by you: heard coming, then across a place you see, in the
 * light or against the sky. It knows nothing of you. Null: none has a way.
 */
export function passesBy(level: BreachLevel, b: BreachState, walk: Vec2, lit: (at: Spot) => boolean, missed = 0): readonly PairMind[] | null {
  const pairs = calmPairs(level, b, b.player.at, PASSES.fromMetres)
  const pair = pairs[missed % Math.max(1, Math.min(3, pairs.length))]
  const sent = pair === undefined ? null : aimedBy(level, b, pair.m, pair.first, walk, lit)
  return sent === null ? null : b.prowl!.map((x) => (x.pack === sent.pack ? sent : x))
}

/** A pair on its way by that you have not in sight yet, sent where you will be now (PASSES.againSeconds). Null: none is, or it goes on where it was going. */
export function passesByStill(level: BreachLevel, b: BreachState, walk: Vec2, lit: (at: Spot) => boolean): readonly PairMind[] | null {
  if ((b.tick as number) % ticks(PASSES.againSeconds) !== 0) return null
  const m = b.prowl?.find((x) => x.knows === 'unaware' && x.visits?.passes === true)
  const first = m === undefined ? undefined : b.actors.find((a) => a.pack === m.pack && a.mode !== 'dead')
  if (m === undefined || first === undefined || (b.tick as number) >= (m.visits!.by as number)) return null
  const eye = { ...spotOf(level, b.player), y: feetOf(level, b.player) + PLAYER.eyeHeight }
  if (distance(first.at, b.player.at) <= PASSES.metres[1] + 2 && clear(level, eye, { ...spotOf(level, first), y: feetOf(level, first) + 1.2 })) return null
  // As long as it was given to come by, and no longer, however often it is sent on.
  const sent = aimedBy(level, b, m, first, walk, lit)
  return sent === null ? null : b.prowl!.map((x) => (x.pack === sent.pack ? { ...sent, visits: { ...sent.visits!, by: m.visits!.by } } : x))
}

// ---------------------------------------------------------------- one animal, while its pair is not coming

const ignoring: ActorAttention = { state: 'ignoring', seconds: 0, by: null, noticed: 0 }

/** What the rest of the night reads of a prowling pair (sound, hands, a hurt's mending, the first sure shot): it is awake to you only while it comes. */
export function attentionOf(m: PairMind, was: ActorAttention | undefined): ActorAttention {
  if (m.knows === 'coming') return { state: 'hostile', seconds: 30, by: 'sight', noticed: 5, ...(was?.warned === undefined ? {} : { warned: was.warned }) }
  return m.knows === 'curious' || m.knows === 'searching' || m.knows === 'shy' ? { ...ignoring, noticed: TICK_SECONDS } : ignoring
}

/** Turned toward `want` by at most `degrees` a second. */
export function turned(from: number, want: number, degrees: number): number {
  const off = wrap(want - from)
  const most = degrees * DEGREES * TICK_SECONDS
  return Math.abs(off) <= most ? wrap(want) + 0 : wrap(from + Math.sign(off) * most) + 0
}

/** One tick down its way at `speed`: it turns its body to the way before it walks it. */
export function down(level: BreachLevel, a: Actor, way: readonly Spot[], speed: number, turn: number, tick: Tick): { readonly a: Actor; readonly way: readonly Spot[] } {
  let left = way
  while (left.length > 0 && distance(a.at, left[0]!) <= 0.35) left = left.slice(1)
  const to = left[0]
  if (to === undefined) return { a, way: left }
  const want = yawOf(a.at, to)
  const facing = turned(a.facing, want, turn)
  const off = Math.abs(wrap(want - facing))
  const pace = off > 1.2 ? 0 : off > 0.5 ? speed * 0.5 : speed
  const metres = Math.min(pace * TICK_SECONDS, distance(a.at, to))
  if (metres <= 0) return { a: { ...a, facing }, way: left }
  const moved = moveBody(worldOf(level), a.at, feetOf(level, a), scale(sub(to, a.at), metres / distance(a.at, to)), P.bodyMetres, HEIGHTS.fits[fitOf(a.kind)].tall, TICK_SECONDS, true)
  // Held by something its way did not have, it steps aside, now to one hand and now to the other, and finds its way again from there, twice a second.
  const held = distance(moved.at, a.at) < metres * 0.2 && ((tick as number) + (a.id as number)) % (TICK_HZ / 2) === 0
  const again = held ? stepsAside(level, a, to, left[left.length - 1]!, tick) : []
  return { a: { ...a, at: moved.at, feet: moved.feet, facing }, way: again.length > 0 ? again : left }
}

/** From where it is held on its way to `next`, a step back and to one side, and on to `end` from there. */
function stepsAside(level: BreachLevel, a: Actor, next: Vec2, end: Spot, tick: Tick): readonly Spot[] {
  const way = scale(sub(next, a.at), 1 / Math.max(distance(a.at, next), EPSILON))
  const side = Math.floor((tick as number) / (TICK_HZ / 2)) % 2 === 0 ? 1 : -1
  const from = openNear(level, fitOf(a.kind), { ...add(a.at, { x: -way.z * side - way.x * 0.5, z: way.x * side - way.z * 0.5 }), y: feetOf(level, a) }, 1.5)
  if (from === null) return wayTo(level, a, end, false)
  return [from, ...(wayBetween(level, HUNTER(a.kind, false), from, end, P.looksFor)?.at.slice(1) ?? [end])]
}

/** The way it walks to a place, or as near as it gets: by the ways where nothing hurries it. */
const wayTo = (level: BreachLevel, a: Actor, to: Spot, easy = true): readonly Spot[] => wayBetween(level, HUNTER(a.kind, easy), spotOf(level, a), to, P.looksFor)?.at.slice(1) ?? []

/** The mode the rest of the rules read: eating is `feeding` as it always was, all else of a prowling animal `prowl`. */
const inMode = (a: Actor, prowl: Prowling): Actor => {
  const { shown: _s, struck: _t, sensedAt: _a, searchAt: _b, sent: _c, ...rest } = a
  return { ...rest, mode: prowl.does === 'eats' ? 'feeding' : 'prowl', timer: 0, prowl }
}

/** `does`, begun now unless it was doing it already. */
const doing = (a: Actor, does: Does, tick: Tick, rest: Omit<Prowling, 'does' | 'since'> = {}): Prowling => ({ does, since: a.prowl?.does === does ? a.prowl.since : tick, ...rest })

/**
 * R231, R232: one tick of one animal of a pair that is not coming at you. `mind` is this tick's (thinkProwl); its `since` at
 * this tick says it has just changed, and the animal takes up what that asks of it. `i`: 0 the first of the pair alive, 1 the second.
 */
export function prowlOn(level: BreachLevel, given: Actor, mind: PairMind, i: number, tick: Tick, events: BreachEvent[]): Actor {
  const standoff = given.standoff ?? 0
  const { standoff: _so, ...bare } = given
  const a: Actor = standoff < 0 ? (standoff + TICK_SECONDS >= 0 ? bare : { ...given, standoff: standoff + TICK_SECONDS }) : bare
  const round = roundOf(level, mind)!
  const begun = mind.since === tick || a.prowl === undefined
  switch (mind.knows) {
    case 'curious':
      return curiousOn(level, a, mind, tick, begun, events)
    case 'searching':
      return searchOn(level, a, mind, tick, begun, events)
    case 'givingUp':
      return homeOn(level, a, mind, round, i, tick, begun)
    case 'guarding':
      return guardOn(level, a, mind, i, tick)
    case 'atGlass':
      return toTheGlass(level, a, mind, i, tick)
    case 'above':
      return aboveOn(level, a, mind, tick)
    case 'ending':
      return endOn(level, a, mind, tick, paceOf(round), (x, way, pace) => down(level, x, way, pace, P.turn.quick, tick), (from, to) => turned(from, to, P.turn.easy), inMode)
    case 'shy':
      return shyOn(level, a, mind, tick, (x, way, pace) => down(level, x, way, pace, P.turn.quick, tick), (from, to) => turned(from, to, P.turn.quick))
    case 'following':
      return (mind.runs === undefined ? followOn : runOn)(level, a, mind, i, tick, (x, way, pace) => down(level, x, way, pace, P.turn.quick, tick), (from, to) => turned(from, to, P.turn.quick))
    default:
      return calmOn(level, a, mind, round, i, tick, events)
  }
}

function calmOn(level: BreachLevel, a: Actor, mind: PairMind, round: ProwlRound, i: number, tick: Tick, events: BreachEvent[]): Actor {
  if (mind.visits !== undefined) {
    const v = mind.visits
    const near = distance(a.at, v.at) <= 0.8 + i * P.round.gapMetres
    if (near || (v.until !== undefined && (a.prowl?.way?.length ?? 0) === 0)) {
      const into = v.until === undefined ? 0 : 1 - ((v.until as number) - (tick as number)) / ticks(v.stands ?? P.visits.standSeconds)
      const side = into < 1 / 3 ? 0 : into < 2 / 3 ? 1 : -1
      return inMode({ ...a, facing: turned(a.facing, yawOf(round.home, v.at) + (side * (i % 2 === 0 ? 1 : -1) + i * 0.4) * P.round.turnsDegrees * DEGREES, P.turn.easy) }, doing(a, 'listens', tick))
    }
    const kept = a.prowl?.does === 'walks' && a.prowl.way !== undefined && a.prowl.way.length > 0 && distance(a.prowl.way.at(-1)!, v.at) < 1.5 ? a.prowl.way : [...wayTo(level, a, v.at), v.at]
    const hurries = v.hurries !== undefined && tick < v.hurries
    const on = down(level, a, kept, hurries ? PASSES.hurryPace : P.visits.pace, hurries ? P.turn.quick : P.turn.easy, tick)
    return inMode(on.a, doing(a, 'walks', tick, { way: on.way }))
  }
  if (!walksRound(round, mind)) {
    const spot = homeSpot(level, round, a, tick)
    const off = distance(a.at, spot)
    if (off > 0.6) {
      const kept = a.prowl?.way !== undefined && a.prowl.way.length > 0 ? a.prowl.way : off > 6 ? wayTo(level, a, spot) : [spot]
      const on = down(level, a, kept.length === 0 ? [spot] : kept, P.round.pace, P.turn.easy, tick)
      return inMode(on.a, doing(a, 'walks', tick, { way: on.way }))
    }
    const facing = turned(a.facing, yawOf(a.at, round.home), P.turn.easy)
    if (round.habit === 'sleeps') return inMode({ ...a, facing: a.prowl?.does === 'sleeps' ? a.facing : facing }, doing(a, 'sleeps', tick))
    // Eating, now one and now the other lifts its head and looks about.
    const cycle = ticks(11)
    const at = ((tick as number) + i * ticks(5.5) + (round.pack as number) * 37) % cycle
    if (at < ticks(2.4)) {
      const out = yawOf(round.home, a.at)
      return inMode({ ...a, facing: turned(a.facing, out + (at < ticks(1.2) ? 0.6 : -0.6), P.turn.easy) }, doing(a, 'listens', tick))
    }
    return inMode({ ...a, facing }, doing(a, 'eats', tick))
  }
  const slot = slotOf(round, mind.along, i)
  const off = distance(a.at, slot)
  if (off > 0.4) {
    // Near its place it walks straight to it, unless something it was held by stands between (`down`): then round that first.
    const had = a.prowl?.way ?? []
    const kept = had.length > (off > 4 ? 0 : 1) ? had : off > 4 ? wayTo(level, a, slot) : [slot]
    // It keeps its place on the round, a little quicker while it is behind it.
    const on = down(level, a, kept.length === 0 ? [slot] : kept, paceOf(round) * (off > 1 ? 1.35 : 1.1), P.turn.easy, tick)
    return inMode(on.a, doing(a, 'walks', tick, off > 4 || on.way.length > 1 ? { way: on.way } : {}))
  }
  const place = mind.stands === undefined ? undefined : round.places[mind.stands.place]
  if (place === undefined) return inMode({ ...a, facing: turned(a.facing, yawOf(a.at, slotOf(round, mind.along + 1.5, i)), P.turn.easy) }, doing(a, 'walks', tick))
  // It stands and looks: out, then to one side, then to the other; the second the other way about.
  const left = ((mind.stands!.until as number) - (tick as number)) / ticks(place.seconds)
  const side = left > 2 / 3 ? 0 : left > 1 / 3 ? 1 : -1
  const looks = place.looks
  if (looks !== undefined) return inMode({ ...a, facing: turned(a.facing, looks[Math.max(0, Math.min(looks.length - 1, Math.floor((1 - left) * looks.length)))]! + i * 0.5, P.turn.easy) }, doing(a, 'listens', tick))
  const face = place.faces + side * (i % 2 === 0 ? 1 : -1) * P.round.turnsDegrees * DEGREES
  return inMode({ ...a, facing: turned(a.facing, face, P.turn.easy) }, doing(a, 'listens', tick))
}

function curiousOn(level: BreachLevel, a: Actor, mind: PairMind, tick: Tick, begun: boolean, events: BreachEvent[]): Actor {
  const C = P.curious
  const at = mind.sensed ?? spotOf(level, a)
  const toward = turned(a.facing, yawOf(a.at, at), P.turn.quick)
  if (a.id !== mind.senser) {
    const aside = [0, 0.7, 0, -0.7][Math.floor(((tick as number) - (mind.since as number)) / ticks(C.asideSeconds)) % 4]!
    return inMode({ ...a, facing: turned(a.facing, yawOf(a.at, at) + aside, P.turn.easy) }, doing(a, 'looks', tick, { stage: 3 }))
  }
  const was = a.prowl
  // Seeing you still, it stands and looks harder, then comes nearer and looks again; nothing there, it goes on with what it was about.
  const sees = mind.hadYou === tick
  if (begun || was === undefined || was.stage === undefined) return inMode({ ...a, facing: toward }, { does: 'looks', since: tick, stage: 0, until: after(tick, C.looksSeconds) })
  // Among houses it stops farther off: a body in a doorway shuts you in (the straight walk of home/world-levels, 2026-12-22).
  const nearer = (metres: number): readonly Spot[] => shortened(spotOf(level, a), wayTo(level, a, at, false), Math.min(metres, Math.max(0, distance(a.at, at) - (inArea(level, at) ? C.holdsMetres.houses : C.holdsMetres.open))))
  if (was.stage === 0) {
    const until = sees ? after(tick, Math.max(C.looksSeconds / 2, ((was.until as number) - (tick as number)) / TICK_HZ)) : was.until!
    if (tick < until && (tick as number) - (was.since as number) < ticks(C.looksSeconds + C.harderSeconds)) return inMode({ ...a, facing: toward }, { ...was, until })
    return inMode({ ...a, facing: toward }, { does: 'goes', since: tick, stage: sees ? 4 : 1, way: nearer(sees ? C.nearerMetres : C.comesMetres) })
  }
  if (was.stage === 1 || was.stage === 4) {
    const on = sees && was.stage === 1 ? { a: { ...a, facing: toward }, way: [] as readonly Spot[] } : down(level, a, was.way ?? [], C.pace, P.turn.quick, tick)
    if (on.way.length > 0) return inMode(on.a, { ...was, way: on.way })
    say(events, mind, a, 'sniff')
    return inMode(on.a, { does: 'sniffs', since: tick, stage: was.stage + 1, until: after(tick, C.looksAgainSeconds) })
  }
  if ((was.stage === 2 || was.stage === 5) && tick < was.until!) {
    // Nose down a moment, then its head up, left and right of where it was.
    const into = ((tick as number) - (was.since as number)) / ticks(C.looksAgainSeconds)
    const sway = into < 0.4 ? 0 : into < 0.7 ? 0.7 : -0.7
    return inMode({ ...a, facing: turned(a.facing, yawOf(a.at, at) + sway, P.turn.easy) }, was)
  }
  if (was.stage !== 3) return inMode({ ...a, facing: toward }, { does: 'looks', since: tick, stage: 3, until: after(tick, C.harderSeconds) })
  if (tick < was.until!) return inMode({ ...a, facing: toward }, was)
  return inMode({ ...a, facing: toward }, { does: 'goes', since: tick, stage: 4, way: nearer(C.nearerMetres) })
}

/** The first `metres` of a way. */
function shortened(from: Spot, way: readonly Spot[], metres: number): readonly Spot[] {
  const out: Spot[] = []
  let left = metres
  let at = from
  for (const p of way) {
    const d = distance(at, p)
    if (d >= left) {
      if (left > 0.2) out.push({ ...add(at, scale(sub(p, at), left / d)), y: at.y + ((p.y - at.y) * left) / d })
      return out
    }
    out.push(p)
    left -= d
    at = p
  }
  return out
}

/**
 * R232: where a pair looks for you round `at`, nearest first, the same list for both of it, who share it out: beyond each thing near there that could hide you, where it can
 * see what the thing hid from where you were lost; then farther out, first the way you were going.
 */
export function searchSpots(level: BreachLevel, kind: Actor['kind'], at: Spot, heading: Vec2 | undefined): readonly { readonly at: Spot; readonly toward: Vec2 }[] {
  const S = P.search
  const set = worldOf(level).set
  /** Whether a person crouched behind it is hidden: it stands high enough, on this floor. */
  const hides = (c: Collider): boolean => c.blocksSight && !c.id.startsWith('site:') && (c.band === undefined || (c.band.to >= at.y + P.eyes.you.crouch && c.band.from <= at.y + 0.5))
  const r = S.nearMetres
  const box = { min: { x: at.x - r, z: at.z - r }, max: { x: at.x + r, z: at.z + r } }
  const mids = new Map<string, { mid: Vec2; half: number }>()
  for (const c of collidersIn(set, box, hides)) {
    const b = shapeBounds(c.shape)
    const mid = { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 }
    // The pieces of one thing go together; a house's walls and what stands in it are looked behind one by one.
    const key = c.id.startsWith('built:') ? c.id.slice(0, c.id.lastIndexOf('.')) : (c.id.split('#')[0] as string)
    const half = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2
    const was = mids.get(key)
    mids.set(key, was === undefined ? { mid, half } : { mid: scale(add(was.mid, mid), 0.5), half: Math.max(was.half, half) })
  }
  const out: { at: Spot; toward: Vec2 }[] = []
  const take = (p: Vec2, toward: Vec2): void => {
    const spot = openNear(level, fitOf(kind), { ...p, y: inArea(level, p) ? at.y : groundAt(level, p) }, 3)
    if (spot === null || distance(spot, at) > S.widerMetres[1]! + 4 || out.some((o) => distance(o.at, spot) < 4)) return
    out.push({ at: spot, toward })
  }
  for (const t of [...mids.values()].sort((x, y) => distance(x.mid, at) - distance(y.mid, at) || x.mid.x - y.mid.x || x.mid.z - y.mid.z)) {
    if (out.length >= S.spotsEach + 1) break
    const d = distance(t.mid, at)
    const off = d < 0.5 ? (heading ?? { x: 0, z: 1 }) : scale(sub(t.mid, at), 1 / d)
    const reach = Math.min(t.half, 6) + 2.4
    // Round the side of it, where its far face comes into view.
    take(add(t.mid, add(scale(off, reach * 0.6), scale({ x: -off.z, z: off.x }, reach * 0.8))), add(t.mid, scale(off, Math.min(t.half, 6) + 0.6)))
  }
  const ahead = heading ?? { x: 0, z: 1 }
  const turn = (v: Vec2, a: number): Vec2 => ({ x: v.x * exact.cos(a) - v.z * exact.sin(a), z: v.x * exact.sin(a) + v.z * exact.cos(a) })
  for (const [metres, angle] of [[S.widerMetres[0]!, 0.35], [S.widerMetres[0]!, -0.9], [S.widerMetres[1]!, -0.2], [S.widerMetres[1]!, 1.2]] as const) {
    const p = add(at, scale(turn(ahead, angle), metres))
    take(p, add(p, scale(turn(ahead, angle), 6)))
  }
  return out
}

function searchOn(level: BreachLevel, a: Actor, mind: PairMind, tick: Tick, begun: boolean, events: BreachEvent[]): Actor {
  const S = P.search
  const at = mind.sensed ?? spotOf(level, a)
  if (mind.hadYou === tick) {
    // A glimpse: it stands and stares, and keeps what it still had to look behind.
    const { until: _u, ...had } = a.prowl ?? { since: tick }
    return inMode({ ...a, facing: turned(a.facing, yawOf(a.at, at), P.turn.quick) }, { ...had, does: 'looks', since: a.prowl?.does === 'looks' ? a.prowl.since : tick })
  }
  if (begun || a.prowl === undefined || (a.prowl.spots === undefined && a.prowl.does !== 'listens')) {
    // The nearer goes to the place itself; the two share out what lies round it.
    const first = a.id === mind.senser
    const pen = penOf(level, roundOf(level, mind)!)
    const round = searchSpots(level, a.kind, at, mind.heading).filter((s) => pen === null || within(s.at, pen)).filter((_, k) => k % 2 === (first ? 1 : 0)).slice(0, S.spotsEach + (hasLearnt(mind) ? AGAIN.learnt.things : 0))
    // R431: before all else behind the thing he hid by the last time.
    const by = first && mind.lost !== undefined && distance(mind.lost, at) <= AGAIN.learnt.near ? searchSpots(level, a.kind, mind.lost, undefined).filter((s) => pen === null || within(s.at, pen)).slice(0, 1) : []
    const spots = first ? [{ at: openNear(level, fitOf(a.kind), at, 3) ?? at, toward: add(at, mind.heading ?? { x: 0, z: 0 }) }, ...by, ...round.filter((s) => by.every((q) => distance(q.at, s.at) > 2))] : round
    return go(level, { ...a, facing: turned(a.facing, yawOf(a.at, at), P.turn.quick) }, spots, tick, S.pace)
  }
  const was = a.prowl
  if (was.does === 'looks' && was.until === undefined) {
    // The glimpse is over: the nearer goes to where that was, the other on to where it was going.
    const near = a.id === mind.senser ? openNear(level, fitOf(a.kind), at, 3) ?? at : null
    const to = near !== null && !asNearAsItGets(a, near, wayTo(level, a, near, false)) ? { at: near, toward: add(at, mind.heading ?? { x: 0, z: 0 }) } : was.way === undefined || was.way.length === 0 ? null : { at: was.way.at(-1)!, toward: was.toward ?? at }
    return go(level, a, [...(to === null ? [] : [to]), ...(was.spots ?? [])], tick, S.pace)
  }
  if (was.does === 'goes') {
    const on = down(level, a, was.way ?? [], S.pace, P.turn.quick, tick)
    if (on.way.length > 0) return inMode(on.a, { ...was, way: on.way })
    // Come to the first of them, where you were, it puts its nose down; behind a thing it stands and looks.
    const nose = a.id === mind.senser && distance(a.at, at) < 4
    if (nose) say(events, mind, a, 'sniff')
    return inMode(on.a, { does: nose ? 'sniffs' : 'looks', since: tick, until: after(tick, nose ? S.sniffSeconds : S.looksSeconds), spots: was.spots ?? [], ...(was.toward === undefined ? {} : { toward: was.toward }) })
  }
  if (was.does === 'listens') return inMode({ ...a, facing: turned(a.facing, yawOf(at, a.at) + ((((tick as number) - (was.since as number)) / TICK_HZ) % 4 < 2 ? 0.6 : -0.6), P.turn.easy) }, was)
  if (was.until !== undefined && tick < was.until) {
    const look = was.toward ?? at
    const into = ((tick as number) - (was.since as number)) / TICK_HZ
    const want = distance(look, a.at) < 0.3 ? a.facing : yawOf(a.at, look)
    return inMode({ ...a, facing: turned(a.facing, want + (was.does === 'sniffs' ? (into % 1.6 < 0.8 ? 0.5 : -0.5) : 0), P.turn.quick) }, was)
  }
  // Still at it: the one that leads clicks in its throat as it goes on to the next.
  if (a.id === mind.senser && (was.spots?.length ?? 0) > 0) say(events, mind, a, 'casts')
  return go(level, a, was.spots ?? [], tick, S.pace)
}

/**
 * Whether its feet take it no nearer to a place than where it stands: on the edge of the yard he creeps in. Each glimpse sent it there again, a step along the edge and back, for
 * twenty seconds and more (far-3, 1199 to 1216: "very tense at first, then it felt stuck").
 */
function asNearAsItGets(a: Actor, to: Vec2, way: readonly Spot[]): boolean {
  const end = way.at(-1)
  return distance(a.at, to) > 2.5 && (end === undefined || (distance(end, to) > 2.5 && distance(a.at, end) < 2))
}

/** On to the next of the places left; with none, it stands and listens until its pair is done. */
function go(level: BreachLevel, a: Actor, spots: readonly { readonly at: Spot; readonly toward: Vec2 }[], tick: Tick, pace: number): Actor {
  const [next, ...left] = spots
  if (next === undefined) return inMode(a, { does: 'listens', since: tickOf((tick as number) + 1), spots: [] })
  const way = distance(a.at, next.at) <= 0.5 ? [next.at] : wayTo(level, a, next.at, false)
  // From the edge it stands on it looks over, and has done with that place.
  if (asNearAsItGets(a, next.at, way)) return inMode({ ...a, facing: turned(a.facing, yawOf(a.at, next.at), P.turn.quick) }, { does: 'looks', since: tick, until: after(tick, P.search.looksSeconds), spots: left, toward: next.at })
  const on = down(level, a, way, pace, P.turn.quick, tick)
  return inMode(on.a, { does: 'goes', since: tick, way: on.way.length === 0 ? [next.at] : on.way, spots: left, toward: next.toward })
}

function homeOn(level: BreachLevel, a: Actor, mind: PairMind, round: ProwlRound, i: number, tick: Tick, begun: boolean): Actor {
  const was = a.prowl
  // Its blood had, it is off at a run, with no call and no look back.
  const off = offNow(a, mind, tick)
  if (begun && mind.senser !== undefined && !off) {
    // The long call, the other beside it with its head up.
    return inMode(a, { does: a.id === mind.senser ? 'calls' : 'listens', since: tick, until: after(tick, P.givesUp.callSeconds) })
  }
  if (was !== undefined && was.until !== undefined && (was.does === 'calls' || was.does === 'listens') && tick < was.until) return inMode(a, was)
  if (off && was?.does === 'goes' && was.way !== undefined && was.way.length > 0) {
    const on = down(level, a, was.way, P.hunt.offPace, P.turn.quick, tick)
    return inMode(on.a, { ...was, way: on.way })
  }
  const flees = off && mind.sensed !== undefined ? awayFrom(level, a, mind.sensed, penOf(level, round)) : null
  // Where no way leads off it stands and looks about, and is not heard running on the spot (compact, by the town's gate: 25 s).
  const flight = flees === null ? [] : wayTo(level, a, flees, false)
  if (flight.length > 0) return inMode(a, { does: 'goes', since: tick, way: flight })
  if (flees !== null) return inMode(a, { does: 'listens', since: tick, until: after(tick, 2) })
  const to = walksRound(round, mind) ? slotOf(round, nearestAlong(round.ring, spotOf(level, a)), 0) : homeSpot(level, round, a, tick)
  // Home, or as near as it gets, before its mate is: it stands and looks about, and is not heard walking on the spot (one-4, 405 to 520 s).
  if (distance(a.at, to) <= 0.6 || (was?.does === 'listens' && was.until !== undefined && tick < was.until)) {
    const into = ((tick as number) - ((was?.does === 'listens' ? was.since : tick) as number)) / TICK_HZ
    return inMode({ ...a, facing: turned(a.facing, yawOf(to, a.at) + (into % 6 < 3 ? 0.7 : -0.7), P.turn.easy) }, doing(a, 'listens', tick, was?.until === undefined ? {} : { until: was.until }))
  }
  if (was?.does !== 'walks' || was.way === undefined) {
    const quiet = mind.gun === undefined ? [] : homeRound(level, a, to, mind.gun.at, penOf(level, round)), way = quiet.length > 0 ? quiet : wayTo(level, a, to)
    return inMode(a, way.length === 0 ? { does: 'listens', since: tick, until: after(tick, 3) } : { does: 'walks', since: tick, way })
  }
  const on = down(level, a, was.way, P.round.pace * (i === 0 ? 1.1 : 1.2), P.turn.easy, tick)
  return inMode(on.a, on.way.length === 0 ? { does: 'listens', since: tick, until: after(tick, 3) } : { ...was, way: on.way })
}

/** One that lies as near its place at a hatch as it gets lies there, metres: in a stall it set out anew each tick and trod on the spot. */
const GUARDS_NEAR = 6

/** 09 rule 7: at the hatch it saw you go down, or that the horns over its pen brought it to: it goes there and lies with its eyes on it. */
function guardOn(level: BreachLevel, a: Actor, mind: PairMind, i: number, tick: Tick): Actor {
  const g = mind.guards!
  // R377: it goes after the others (breach/tide.ts has its steps).
  if (a.prowl?.does === 'runs') return a
  const to = g.at[i] ?? g.at[0]!
  // R418: on a road there is no hatch, and a pair is only sent out of the way there (journey/carScenes.ts).
  const by = g.looks ?? level.rooms?.[g.zone]?.pens[g.n]?.gate.inside ?? add(to, forward(a.facing))
  if (g.eats === true && (distance(a.at, to) <= 0.6 || (a.prowl?.does === 'eats' && distance(a.at, to) <= GUARDS_NEAR))) return inMode(a, doing(a, 'eats', tick))
  if (distance(a.at, to) <= 0.6 || (a.prowl?.does === 'guards' && distance(a.at, to) <= GUARDS_NEAR)) return inMode({ ...a, facing: turned(a.facing, yawOf(a.at, by), P.turn.easy) }, doing(a, g.looks === undefined ? 'guards' : 'listens', tick))
  const kept = a.prowl?.does === 'goes' && a.prowl.way !== undefined && a.prowl.way.length > 0 && distance(a.prowl.way.at(-1)!, to) < 1.5 ? a.prowl.way : [...wayTo(level, a, to, false), to]
  const on = down(level, a, kept, P.search.pace, P.turn.quick, tick)
  // As near as it gets: it lies there.
  return on.way.length === 0 ? inMode(on.a, doing(a, g.eats === true ? 'eats' : 'guards', tick)) : inMode(on.a, doing(a, 'goes', tick, { way: on.way }))
}

/** Over him at an iron grate: the one that saw him goes on to the bars and stands there with its head down, the other stands beside them. */
function aboveOn(level: BreachLevel, a: Actor, mind: PairMind, tick: Tick): Actor {
  const to = placeAbove(level, a, mind), you = mind.sensed ?? spotOf(level, a), faces = distance(a.at, you) < 0.3 ? a.facing : turned(a.facing, yawOf(a.at, you), P.turn.quick)
  // As near as it gets it stands there, for good.
  const there = a.prowl?.stage === 0 || to === null || distance(a.at, to) <= 0.45 || (a.prowl?.does === 'goes' && (a.prowl.way?.length ?? 0) === 0)
  if (there) return inMode({ ...a, facing: faces }, doing(a, a.id === mind.senser ? 'sniffs' : 'looks', tick, { stage: 0 }))
  const kept = a.prowl?.does === 'goes' && a.prowl.stage === 1 && a.prowl.way !== undefined ? a.prowl.way : distance(a.at, to) < 4 ? [to] : [...wayTo(level, a, to, false), to], on = down(level, a, kept, AT_GRATE.pair.pace, P.turn.quick, tick)
  return inMode(on.a, doing(a, 'goes', tick, { way: on.way, stage: 1 }))
}

/** R430: one of a pair on its way to a car he sits in, or off again from it; at the car journey/atTheGlass.ts moves it. */
function toTheGlass(level: BreachLevel, a: Actor, mind: PairMind, i: number, tick: Tick): Actor {
  const to = mind.glass?.to[i] ?? null
  if (to === null) return inMode(a, doing(a, a.prowl?.does ?? 'looks', tick))
  if (distance(a.at, to) <= 0.6) return inMode(a, doing(a, 'listens', tick))
  const kept = (a.prowl?.does === 'goes' || a.prowl?.does === 'walks') && a.prowl.way !== undefined && a.prowl.way.length > 0 && distance(a.prowl.way.at(-1)!, to) < 0.5 ? a.prowl.way : [...wayTo(level, a, to, false), to]
  const { pace } = mind.glass!, on = down(level, a, kept, pace, pace > 2 ? P.turn.quick : P.turn.easy, tick)
  return inMode(on.a, on.way.length === 0 ? doing(a, 'listens', tick) : doing(a, pace > 2 ? 'goes' : 'walks', tick, { way: on.way }))
}

/** `pack` set to guard a hatch, until `until`. */
export const standGuard = (minds: readonly PairMind[], pack: PackId, guards: NonNullable<PairMind['guards']>, tick: Tick): readonly PairMind[] =>
  minds.map((m) => (m.pack !== pack ? m : m.guards?.zone === guards.zone && m.guards.n === guards.n && m.guards.eats === guards.eats ? { ...m, guards: { ...m.guards, until: guards.until } } : { ...calmed(m), knows: 'guarding' as const, since: tick, guards }))

/** A pen's pair that something woke, or up already: it goes to where the sound was. */
export function setLooking(level: BreachLevel, minds: readonly PairMind[], pack: PackId, at: Vec2, pair: readonly Actor[], tick: Tick, events: GameEvent[]): readonly PairMind[] {
  const said: BreachEvent[] = []
  const next = minds.map((m) => (m.pack === pack && m.knows !== 'coming' && pair.length > 0 ? searching(tick, upNow(m), inside(level, penOf(level, roundOf(level, pack)!), { ...at, y: groundAt(level, at) }), pair, said) : m))
  events.push(...said)
  return next
}

/** R436: those that killed him look for him where he fell, `sure` of him by so much already. */
export const looksWhereHeFell = (minds: readonly PairMind[], pack: PackId, at: Spot, sure: number, pair: readonly Actor[], tick: Tick): readonly PairMind[] =>
  minds.map((m) => (m.pack === pack && pair.length > 0 ? { ...searching(tick, m, at, pair, []), sure } : m))

/** You came up out of a hatch beside a pair that lay at it: it is up, and sure enough of you to need no more than its warning (R81). */
export const sprung = (level: BreachLevel, minds: readonly PairMind[], pack: PackId, at: Vec2, pair: readonly Actor[], tick: Tick, events: GameEvent[]): readonly PairMind[] => {
  const said: BreachEvent[] = []
  const next = minds.map((m) => (m.pack === pack && pair.length > 0 ? { ...noticed(tick, m, { ...at, y: groundAt(level, at) }, pair, said), sure: DOOR_WATCH.sure } : m))
  events.push(...said)
  return next
}

/** Where the first of a pair on its round will be `seconds` on, left alone and standing nowhere; null for one that is not on it. */
export function roundLater(level: BreachLevel, m: PairMind, seconds: number): Spot | null {
  const round = roundOf(level, m)!
  return m.knows === 'unaware' && m.visits === undefined && walksRound(round, m) ? slotOf(round, m.along + paceOf(round) * seconds, 0) : null
}

/** Whether one lies or stands where he cannot know of it: out of his gun's sight, or as it leaves off. */
export const liesStill = (b: Pick<BreachState, 'prowl'>, a: Actor): boolean => {
  const does = a.prowl?.does
  return does !== undefined && does !== 'walks' && does !== 'goes' && does !== 'runs' && b.prowl?.some((m) => m.pack === a.pack && (m.knows === 'shy' || m.knows === 'ending')) === true
}

/** 637: whether something runs at you now: a pair that is sure of you, a large one in its charge, the big one. */
export const runsAtYou = (b: Pick<BreachState, 'prowl' | 'actors' | 'player' | 'headline'>): boolean =>
  b.headline.phase === 'striking' || b.actors.some((a) => a.mode !== 'dead' && distance(a.at, b.player.at) <= 45 && (a.mode === 'charge' || (a.pack !== null && b.prowl?.some((m) => m.pack === a.pack && m.knows === 'coming') === true)))

/** Whether a prowling pair is after you now, near enough that a hurt does not mend and your hands stay ready (hits.ts, the view). */
export const prowlersMind = (b: Pick<BreachState, 'prowl' | 'actors' | 'player'>, metres = 45): boolean =>
  b.prowl !== undefined && b.prowl.some((m) => (m.knows === 'searching' || m.knows === 'coming' || m.knows === 'shy' || m.knows === 'atGlass') && b.actors.some((a) => a.pack === m.pack && a.mode !== 'dead' && distance(a.at, b.player.at) <= metres))
