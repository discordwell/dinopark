/**
 * Unit `breach-animals`. R231 to R233 (2026-12-22, `&prowl=1`): the map's night's pairs of hunters prowl
 * (src/contract/prowl.ts, docs/design/round-11/prowl.md). `thinkProwl` steps what each pair knows from its own two animals'
 * eyes and ears; `prowlOn` moves one animal while its pair is not coming at you. A pair that is sure of you is the night's own
 * hunter (step.ts: it stalks, shows itself, growls and leaps) until it has lost you, and then it searches.
 */
import type { Actor, ActorAttention, AnimalTickInput, BreachEvent, BreachState, PlayerState } from '../../../contract/breach.ts'
import type { GameEvent } from '../../../contract/game.ts'
import type { ActorId, PackId, Tick } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { Does, MadeSound, PairMind, ProwlEvent, Prowling, ProwlRound } from '../../../contract/prowl.ts'
import { levelColliders } from '../../../level/geometry.ts'
import { PROWLERS } from '../../data/prowl.ts'
import { TICK_HZ, TICK_SECONDS } from '../../data/scale.ts'
import { collidersIn } from '../../geom/colliders.ts'
import * as exact from '../../geom/exactMath.ts'
import { moveCircle } from '../../geom/move.ts'
import { shapeBounds } from '../../geom/shapes.ts'
import { add, distance, scale, sub, type Vec2 } from '../../geom/vec2.ts'
import { cellOfWorld, tickOf } from '../../ids.ts'
import { canHide, seenShare } from '../hiding.ts'
import { openNear } from '../way.ts'
import { nearestAlong, roundOf, slotOf, startAlong, wayBetween, wayMetres, yawOf } from './prowlRounds.ts'
import { feedingSpot, indexInPack } from './spawn.ts'

const P = PROWLERS
const EPSILON = 1e-9
const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)
const after = (t: Tick, seconds: number): Tick => tickOf((t as number) + ticks(seconds))
const DEGREES = Math.PI / 180

/** Each prowling pair's mind as the night begins, or begins again; none without the switch. */
export function startMinds(level: BreachLevel, tick: Tick): readonly PairMind[] | undefined {
  return level.prowl?.rounds.map((r): PairMind => ({ pack: r.pack, knows: 'unaware', since: tick, sure: 0, along: r.habit === 'rounds' ? startAlong(r) : 0 }))
}

/** Whether `pack` prowls. */
export const prowls = (b: Pick<BreachState, 'prowl'>, pack: PackId | null): boolean => pack !== null && b.prowl !== undefined && b.prowl.some((m) => m.pack === pack)

/** R233: going down to a crouch, or getting up from one, over a fifth of a second. */
export function stooped(was: PlayerState, stance: PlayerState['stance']): { readonly stoop: number } {
  const step = P.stoop.perSecond * TICK_SECONDS
  const from = was.stoop ?? 0
  return { stoop: stance === 'crouch' ? Math.min(1, from + step) : Math.max(0, from - step) }
}

// ---------------------------------------------------------------- what you give away

const PAVED: ReadonlySet<string> = new Set(['path', 'gate', 'station', 'strongpoint', 'bunker', 'glass'])

/** Whether your feet are on something hard at `at` (as the sound engine hears it, scene.ts). */
export function paved(level: BreachLevel, at: Vec2): boolean {
  const cell = cellOfWorld(at, level.cellWorldMetres)
  return cell !== null && PAVED.has(level.grid[cell] ?? 'open')
}

/** R232: what you did this tick that can be heard, and how far off: your feet (none crouched), what you walked into, a gate, a shot, a lever's horn. */
export function soundsOf(level: BreachLevel, player: PlayerState, events: readonly GameEvent[], shotFrom: Vec2 | null, horn: { readonly at: Vec2; readonly metres: number } | null): readonly MadeSound[] {
  if (player.underground !== null) return []
  const out: MadeSound[] = []
  const E = P.ears
  const ground = paved(level, player.at) ? 'paving' : 'grass'
  for (const e of events) {
    if (e.kind === 'footstep' && e.stance !== 'crouch') out.push(e.stance === 'sprint' ? { kind: 'run', at: player.at, metres: E.run[ground] } : { kind: 'step', at: player.at, metres: E.step[ground] })
    else if (e.kind === 'blocked' && e.stance !== 'crouch') out.push({ kind: 'bump', at: player.at, metres: E.bump[e.stance] })
    else if (e.kind === 'keeperGate') out.push({ kind: 'gate', at: player.at, metres: E.gate })
  }
  if (shotFrom !== null) out.push({ kind: 'shot', at: shotFrom, metres: E.shot })
  if (horn !== null) out.push({ kind: 'horn', ...horn })
  return out
}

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

/** Its head: down at its food it sees less, asleep nothing. */
const headShare = (a: Actor): number => (a.prowl?.does === 'sleeps' ? 0 : a.prowl?.does === 'eats' ? P.eyes.eats : 1)

/** R232, R233: how much of you one animal's eyes have now: the share of you in view, and how near for its reach (0 at the edge, 1 at its nose); null when none. */
export function eyesOn(level: BreachLevel, a: Actor, player: PlayerState, reach: number): { readonly share: number; readonly near: number } | null {
  const d = distance(a.at, player.at)
  const touching = d <= P.eyes.touchMetres
  const far = touching ? P.eyes.touchMetres : reach * shareAt(wrap(yawOf(a.at, player.at) - a.facing)) * headShare(a)
  if (d > far + EPSILON) return null
  const you = P.eyes.you[player.stance === 'crouch' ? 'crouch' : 'stand']
  const share = seenShare(level, a.at, P.eyes.height[a.kind] ?? 1.35, player.at, you, P.eyes.halfWidth)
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
  const hidden = player.inside !== null || player.underground !== null || input.doorGrace
  // The light you stand in is asked for once something is near enough for it to matter.
  const farthest = Math.max(P.eyes.runMetres, P.eyes.standMetres * P.eyes.lit, P.hunt.standMetres * P.hunt.lit)
  const inLight = !hidden && input.actors.some((a) => a.pack !== null && a.mode !== 'dead' && distance(a.at, player.at) <= farthest) && (input.inLight?.() ?? input.lit)
  const eyes = new Set<ActorId>()
  const events: BreachEvent[] = []
  const members = new Map<PackId, Actor[]>()
  for (const a of input.actors) if (a.pack !== null && a.mode !== 'dead') members.set(a.pack, [...(members.get(a.pack) ?? []), a])
  const sounds = input.sounds ?? []
  // R73's "one act wakes one thing", kept for what carries over the whole park: a shot or a horn sends the nearest pair to it, and the next one lifts its head.
  const called = new Map<PackId, 'goes' | 'looks'>()
  const loud = sounds.find((s) => s.kind === 'shot' || s.kind === 'horn')
  if (loud !== undefined) {
    const near = minds.filter((m) => m.knows !== 'coming' && m.knows !== 'searching')
      .map((m) => ({ m, d: Math.min(Infinity, ...(members.get(m.pack) ?? []).map((a) => distance(a.at, loud.at))) }))
      .filter((x) => x.d <= loud.metres).sort((x, y) => x.d - y.d || x.m.pack - y.m.pack)
    if (near[0] !== undefined) called.set(near[0].m.pack, 'goes')
    if (near[1] !== undefined && loud.kind === 'shot') called.set(near[1].m.pack, 'looks')
  }
  const next = minds.map((m): PairMind => {
    const pair = members.get(m.pack) ?? []
    if (pair.length === 0 || pair.some((a) => a.busy !== undefined)) return m
    return stepMind(level, input, m, pair, { player, speed, hidden, inLight, eyes, events, sounds, loud, called: called.get(m.pack) })
  })
  // A bark brings the nearest other calm pair within reach to look.
  const barked = events.filter((e): e is ProwlEvent => e.kind === 'prowl' && e.what === 'bark')
  for (const bark of barked) {
    const other = next.map((m, k) => ({ m, k, d: Math.min(Infinity, ...(members.get(m.pack) ?? []).map((a) => distance(a.at, bark.at))) }))
      .filter((x) => x.m.pack !== bark.pack && x.m.knows === 'unaware' && x.d <= P.barkHeardMetres).sort((x, y) => x.d - y.d || x.k - y.k)[0]
    if (other === undefined) continue
    next[other.k] = noticed(input.tick, other.m, bark.at, members.get(other.m.pack)!, events)
  }
  // What is heard from where you are: the pair's own quiet clicks near by, its other voices farther off.
  const told = events.filter((e) => e.kind !== 'prowl' || distance(e.at, player.at) <= (e.what === 'contact' ? P.contactHeardMetres : P.voiceHeardMetres))
  return { minds: next, byPack: new Map(next.map((m) => [m.pack, m])), eyes, events: told }
}

interface Now {
  readonly player: PlayerState
  readonly speed: number
  readonly hidden: boolean
  readonly inLight: boolean
  readonly eyes: Set<ActorId>
  readonly events: BreachEvent[]
  readonly sounds: readonly MadeSound[]
  readonly loud: MadeSound | undefined
  readonly called: 'goes' | 'looks' | undefined
}

const say = (events: BreachEvent[], m: Pick<PairMind, 'pack'>, a: Actor, what: ProwlEvent['what']): void => void events.push({ kind: 'prowl', pack: m.pack, actor: a.id, at: a.at, what })

const nearestTo = (pair: readonly Actor[], p: Vec2): Actor => [...pair].sort((a, b) => distance(a.at, p) - distance(b.at, p) || a.id - b.id)[0]!

/** It half saw or heard something at `at`: both stop, and the nearer goes to look. */
function noticed(tick: Tick, m: PairMind, at: Vec2, pair: readonly Actor[], events: BreachEvent[], senser = nearestTo(pair, at)): PairMind {
  say(events, m, senser, 'huh')
  const { until: _u, stands: _s, visits: _v, ...rest } = m
  return { ...rest, knows: 'curious', since: tick, sensed: at, senser: senser.id }
}

/** It goes to look for you at `at`. */
function searching(tick: Tick, m: PairMind, at: Vec2, pair: readonly Actor[], events: BreachEvent[], what: 'searches' | 'lost' = 'searches'): PairMind {
  const first = nearestTo(pair, at)
  say(events, m, first, what)
  const { stands: _s, visits: _v, ...rest } = m
  return { ...rest, knows: 'searching', since: tick, sensed: at, senser: first.id, sure: Math.min(m.sure, 0.6), until: after(tick, P.search.seconds + distance(first.at, at) / P.search.pace) }
}

function stepMind(level: BreachLevel, input: AnimalTickInput, m: PairMind, pair: readonly Actor[], now: Now): PairMind {
  const { tick } = input
  const { player, hidden, eyes, events } = now
  const round = roundOf(level, m.pack)!
  const letBe = pair.some((a) => (a.standoff ?? 0) < 0)
  // It has had its blood, or has given you up for a while (FODDER.standoffSeconds): back to its round, and it minds nothing till then.
  if (letBe) return m.knows === 'givingUp' ? resting(level, round, m, pair, tick) : m.knows === 'unaware' ? onRound(level, round, m, pair, tick, events) : { ...calmed(m), knows: 'givingUp', since: tick }

  // ---- its eyes
  const coming = m.knows === 'coming'
  const reach = reachOf(player, now.inLight, now.speed < 0.4, coming)
  let best: { readonly a: Actor; readonly rate: number } | null = null
  if (!hidden) {
    for (const a of pair) {
      const seen = eyesOn(level, a, player, reach)
      if (seen === null) continue
      eyes.add(a.id)
      const rate = seen.share * (P.sure.slow + (P.sure.quick - P.sure.slow) * seen.near * seen.near)
      if (best === null || rate > best.rate) best = { a, rate }
    }
  }
  const from = input.from ?? player.at
  const gone = distance(from, player.at)
  const heading = gone > 1e-3 ? scale(sub(player.at, from), 1 / gone) : m.heading
  // ---- its ears: the best heard of what you did near it
  const asleep = pair.every((a) => a.prowl?.does === 'sleeps')
  const eating = pair.every((a) => a.prowl?.does === 'eats')
  const ear = asleep ? P.ears.sleeps : eating ? P.ears.eats : 1
  let heard: { readonly s: MadeSound; readonly share: number } | null = null
  for (const s of now.sounds) {
    if (s.kind === 'shot' || s.kind === 'horn') continue
    const share = Math.min(...pair.map((a) => distance(a.at, s.at))) / (s.metres * ear)
    if (share <= 1 && (heard === null || share < heard.share)) heard = { s, share }
  }

  if (coming) {
    const heardRun = heard !== null && heard.s.kind === 'run' && Math.min(...pair.map((a) => distance(a.at, player.at))) <= P.hunt.runHeardMetres && !hidden
    if (best !== null || heardRun) return { ...m, sure: 1, hadYou: tick, sensed: player.at, ...(heading === undefined ? {} : { heading }) }
    if ((tick as number) - ((m.hadYou ?? m.since) as number) < ticks(P.hunt.losesSeconds) || pair.some((a) => a.mode === 'leap')) return m
    // It has lost you: it casts about where it last had you, a little on the way you were going.
    const last = m.sensed ?? pair[0]!.at
    const on = m.heading === undefined ? last : (openNear(level, add(last, scale(m.heading, 3)), 3, pair[0]!.at) ?? last)
    return searching(tick, { ...m, sure: 0.4 }, on, pair, events, 'lost')
  }

  // A shot or a horn: the nearest pair comes to where it was, the next lifts its head.
  if (now.called !== undefined && now.loud !== undefined) {
    return now.called === 'goes' ? searching(tick, m, now.loud.at, pair, events) : noticed(tick, m, now.loud.at, pair, events)
  }

  const quicker = m.knows === 'searching' ? 1.4 : 1
  const sure = best === null ? Math.max(0, m.sure - P.sure.fades * TICK_SECONDS) : Math.min(1, m.sure + best.rate * quicker * TICK_SECONDS)
  const sensed = best === null ? m : { ...m, sensed: player.at, hadYou: tick, ...(heading === undefined ? {} : { heading }) }
  const at = { ...sensed, sure }
  const settled = m.knows === 'searching' || (m.knows === 'curious' && (tick as number) - (m.since as number) >= ticks(P.sure.leastSeconds))
  if (best !== null && sure >= 1 - EPSILON && settled) {
    say(events, m, best.a, 'bark')
    const { until: _u, stands: _s, visits: _v, ...rest } = at
    return { ...rest, knows: 'coming', since: tick, senser: best.a.id, sure: 1 }
  }
  const wary = m.wary !== undefined && tick < m.wary
  const strong = heard !== null && heard.share <= P.ears.knowsShare

  switch (m.knows) {
    case 'unaware':
    case 'givingUp': {
      const calling = m.knows === 'givingUp' && pair.some((a) => a.prowl?.does === 'calls')
      if (best !== null && sure >= P.sure.curious) return wary ? searching(tick, at, player.at, pair, events) : noticed(tick, at, player.at, pair, events, best.a)
      if (heard !== null) return strong || wary ? searching(tick, at, heard.s.at, pair, events) : noticed(tick, at, heard.s.at, pair, events)
      if (calling) return at
      return m.knows === 'givingUp' ? resting(level, round, at, pair, tick) : onRound(level, round, at, pair, tick, events)
    }
    case 'curious': {
      if (heard !== null && (strong || (tick as number) - (m.since as number) > ticks(1))) return searching(tick, at, heard.s.at, pair, events)
      const looker = pair.find((a) => a.id === m.senser) ?? pair[0]!
      if (best === null && sure < P.sure.curious && (looker.prowl?.stage ?? 0) >= 3) {
        say(events, m, looker, 'letsGo')
        return { ...calmed(at), knows: 'givingUp', since: tick, wary: after(tick, P.curious.warySeconds) }
      }
      return at
    }
    case 'searching': {
      if (heard !== null && (tick as number) - (m.since as number) > ticks(P.search.againSeconds) && (m.sensed === undefined || distance(m.sensed, heard.s.at) > 2.5)) return searching(tick, at, heard.s.at, pair, events)
      const until = best === null || m.until === undefined ? m.until : tickOf(Math.max(m.until as number, tick + ticks(P.search.glimpseSeconds)))
      const idle = best === null && pair.every((a) => a.prowl !== undefined && a.prowl.does === 'listens' && (a.prowl.spots?.length ?? 0) === 0 && a.prowl.since > m.since)
      if ((until !== undefined && tick >= until) || idle) {
        const caller = pair[0]!
        say(events, m, caller, 'givesUp')
        return { ...calmed(at), knows: 'givingUp', since: tick, senser: caller.id, wary: after(tick, P.curious.warySeconds) }
      }
      return until === undefined ? at : { ...at, until }
    }
    default:
      return at
  }
}

/** A mind with what it was after gone. */
function calmed(m: PairMind): PairMind {
  const { sensed: _a, heading: _b, hadYou: _c, senser: _d, until: _e, stands: _f, visits: _g, ...rest } = m
  return { ...rest, sure: 0 }
}

/** Walking back: once the first of the pair is on its round, or home, it is on its round again. */
function resting(level: BreachLevel, round: ProwlRound, m: PairMind, pair: readonly Actor[], tick: Tick): PairMind {
  const first = pair[0]!
  const along = round.habit === 'rounds' ? nearestAlong(round.ring, first.at) : 0
  const to = round.habit === 'rounds' ? slotOf(round, along, 0) : homeSpot(level, round, first, tick)
  return distance(first.at, to) <= 1.5 ? { ...m, knows: 'unaware', since: tick, along } : m
}

/** Where one of a pair that eats or sleeps has its place. */
function homeSpot(level: BreachLevel, round: ProwlRound, a: Actor, tick: Tick): Vec2 {
  const pack = level.packs.find((p) => p.id === round.pack)
  return pack === undefined ? round.home : feedingSpot(level, pack, indexInPack(level, a), tick)
}

/** On its round: the first one's place on it moves on while it keeps up with it, and stops at each place. */
function onRound(level: BreachLevel, round: ProwlRound, m: PairMind, pair: readonly Actor[], tick: Tick, events: BreachEvent[]): PairMind {
  if (m.visits !== undefined) return visiting(m, m.visits, pair, tick, events)
  if (round.habit !== 'rounds') return m
  if (m.stands !== undefined) {
    if (tick < m.stands.until) return m
    const { stands: _s, ...rest } = m
    return rest
  }
  const first = pair[0]!
  if (distance(first.at, slotOf(round, m.along, 0)) > 1) return m
  const step = P.round.pace * TICK_SECONDS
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
  say(events, m, pair[0]!, 'contact')
  return { ...m, visits: { ...v, until: after(tick, P.visits.standSeconds) } }
}

/**
 * R215 under the prowl: the calm pair nearest you sets off to come by, `short` metres off from where you stand, by the way it
 * can walk. It knows nothing of you: it walks as it walks its round, and you hear it and see it. Null when none can come.
 */
export function comesBy(level: BreachLevel, b: BreachState, short: number): readonly PairMind[] | null {
  const calm = (b.prowl ?? []).flatMap((m) => {
    const first = b.actors.find((a) => a.pack === m.pack && a.mode !== 'dead')
    return m.knows !== 'unaware' || m.visits !== undefined || first === undefined || (first.standoff ?? 0) < 0 ? [] : [{ m, first, d: distance(first.at, b.player.at) }]
  }).filter((x) => x.d <= P.visits.fromMetres).sort((x, y) => x.d - y.d || x.m.pack - y.m.pack)
  for (const { m, first } of calm.slice(0, 3)) {
    const way = wayBetween(level, first.at, b.player.at)
    if (way === null) continue
    const metres = wayMetres(way) - short
    const to = shortened(way[0]!, way.slice(1), metres).at(-1)
    if (metres < 5 || to === undefined) continue
    const { stands: _s, ...rest } = m
    const comes: PairMind = { ...rest, visits: { at: to, by: after(b.tick, metres / P.visits.pace + 25) } }
    return b.prowl!.map((x) => (x.pack === m.pack ? comes : x))
  }
  return null
}

// ---------------------------------------------------------------- one animal, while its pair is not coming

const ignoring: ActorAttention = { state: 'ignoring', seconds: 0, by: null, noticed: 0 }

/** What the rest of the night reads of a prowling pair (sound, hands, a hurt's mending, the first sure shot): it is awake to you only while it comes. */
export function attentionOf(m: PairMind, was: ActorAttention | undefined): ActorAttention {
  if (m.knows === 'coming') return { state: 'hostile', seconds: 30, by: 'sight', noticed: 5, ...(was?.warned === undefined ? {} : { warned: was.warned }) }
  return m.knows === 'curious' || m.knows === 'searching' ? { ...ignoring, noticed: TICK_SECONDS } : ignoring
}

/** Turned toward `want` by at most `degrees` a second. */
function turned(from: number, want: number, degrees: number): number {
  const off = wrap(want - from)
  const most = degrees * DEGREES * TICK_SECONDS
  return Math.abs(off) <= most ? wrap(want) + 0 : wrap(from + Math.sign(off) * most) + 0
}

/** One tick down its way at `speed`: it turns its body to the way before it walks it. */
function down(level: BreachLevel, a: Actor, way: readonly Vec2[], speed: number, turn: number): { readonly a: Actor; readonly way: readonly Vec2[] } {
  let left = way
  while (left.length > 0 && distance(a.at, left[0]!) <= 0.35) left = left.slice(1)
  const to = left[0]
  if (to === undefined) return { a, way: left }
  const want = yawOf(a.at, to)
  const facing = turned(a.facing, want, turn)
  const off = Math.abs(wrap(want - facing))
  const pace = off > 1.2 ? 0 : off > 0.5 ? speed * 0.5 : speed
  const metres = Math.min(pace * TICK_SECONDS, distance(a.at, to))
  const at = metres <= 0 ? a.at : moveCircle(levelColliders(level), a.at, scale(sub(to, a.at), metres / distance(a.at, to)), 0.25).position
  return { a: { ...a, at, facing }, way: left }
}

const wayTo = (level: BreachLevel, from: Vec2, to: Vec2): readonly Vec2[] => wayBetween(level, from, to)?.slice(1) ?? []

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
  const round = roundOf(level, mind.pack)!
  const begun = mind.since === tick || a.prowl === undefined
  switch (mind.knows) {
    case 'curious':
      return curiousOn(level, a, mind, tick, begun, events)
    case 'searching':
      return searchOn(level, a, mind, tick, begun, events)
    case 'givingUp':
      return homeOn(level, a, mind, round, i, tick, begun)
    default:
      return calmOn(level, a, mind, round, i, tick, events)
  }
}

function calmOn(level: BreachLevel, a: Actor, mind: PairMind, round: ProwlRound, i: number, tick: Tick, events: BreachEvent[]): Actor {
  if (mind.visits !== undefined) {
    const v = mind.visits
    const near = distance(a.at, v.at) <= 0.8 + i * P.round.gapMetres
    if (near || (v.until !== undefined && (a.prowl?.way?.length ?? 0) === 0)) {
      const into = v.until === undefined ? 0 : 1 - ((v.until as number) - (tick as number)) / ticks(P.visits.standSeconds)
      const side = into < 1 / 3 ? 0 : into < 2 / 3 ? 1 : -1
      return inMode({ ...a, facing: turned(a.facing, yawOf(round.home, v.at) + (side * (i % 2 === 0 ? 1 : -1) + i * 0.4) * P.round.turnsDegrees * DEGREES, P.turn.easy) }, doing(a, 'listens', tick))
    }
    const kept = a.prowl?.does === 'walks' && a.prowl.way !== undefined && a.prowl.way.length > 0 && distance(a.prowl.way.at(-1)!, v.at) < 1.5 ? a.prowl.way : [...wayTo(level, a.at, v.at), v.at]
    const on = down(level, a, kept, P.visits.pace, P.turn.easy)
    return inMode(on.a, doing(a, 'walks', tick, { way: on.way }))
  }
  if (round.habit !== 'rounds') {
    const spot = homeSpot(level, round, a, tick)
    const off = distance(a.at, spot)
    if (off > 0.6) {
      const kept = a.prowl?.way !== undefined && a.prowl.way.length > 0 ? a.prowl.way : off > 6 ? wayTo(level, a.at, spot) : [spot]
      const on = down(level, a, kept.length === 0 ? [spot] : kept, P.round.pace, P.turn.easy)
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
    const kept = a.prowl?.way !== undefined && a.prowl.way.length > 0 && off > 4 ? a.prowl.way : off > 4 ? wayTo(level, a.at, slot) : [slot]
    // It keeps its place on the round, a little quicker while it is behind it.
    const on = down(level, a, kept.length === 0 ? [slot] : kept, P.round.pace * (off > 1 ? 1.35 : 1.1), P.turn.easy)
    return inMode(on.a, doing(a, 'walks', tick, off > 4 ? { way: on.way } : {}))
  }
  const place = mind.stands === undefined ? undefined : round.places[mind.stands.place]
  if (place === undefined) return inMode({ ...a, facing: turned(a.facing, yawOf(a.at, slotOf(round, mind.along + 1.5, i)), P.turn.easy) }, doing(a, 'walks', tick))
  // It stands and looks: out, then to one side, then to the other; the second the other way about.
  const left = ((mind.stands!.until as number) - (tick as number)) / ticks(place.seconds)
  const side = left > 2 / 3 ? 0 : left > 1 / 3 ? 1 : -1
  const face = place.faces + side * (i % 2 === 0 ? 1 : -1) * P.round.turnsDegrees * DEGREES
  return inMode({ ...a, facing: turned(a.facing, face, P.turn.easy) }, doing(a, 'listens', tick))
}

function curiousOn(level: BreachLevel, a: Actor, mind: PairMind, tick: Tick, begun: boolean, events: BreachEvent[]): Actor {
  const C = P.curious
  const at = mind.sensed ?? a.at
  const toward = turned(a.facing, yawOf(a.at, at), P.turn.quick)
  if (a.id !== mind.senser) return inMode({ ...a, facing: toward }, doing(a, 'looks', tick, { stage: 3 }))
  const was = a.prowl
  // Seeing you still, it stands and looks harder; nothing there, it goes on with what it was about.
  const sees = mind.hadYou === tick
  if (begun || was === undefined || was.stage === undefined) return inMode({ ...a, facing: toward }, { does: 'looks', since: tick, stage: 0, until: after(tick, C.looksSeconds) })
  if (was.stage === 0) {
    const until = sees ? after(tick, Math.max(C.looksSeconds / 2, ((was.until as number) - (tick as number)) / TICK_HZ)) : was.until!
    if (tick < until) return inMode({ ...a, facing: toward }, { ...was, until })
    const gap = distance(a.at, at)
    const way = wayTo(level, a.at, at)
    return inMode({ ...a, facing: toward }, { does: 'goes', since: tick, stage: 1, way: shortened(a.at, way, Math.min(C.comesMetres, Math.max(0, gap - 2))) })
  }
  if (was.stage === 1) {
    const on = sees ? { a: { ...a, facing: toward }, way: [] as readonly Vec2[] } : down(level, a, was.way ?? [], C.pace, P.turn.quick)
    if (on.way.length > 0) return inMode(on.a, { ...was, way: on.way })
    say(events, mind, a, 'sniff')
    return inMode(on.a, { does: 'sniffs', since: tick, stage: 2, until: after(tick, C.looksAgainSeconds) })
  }
  if (was.stage === 2 && tick < was.until!) {
    // Nose down a moment, then its head up, left and right of where it was.
    const into = ((tick as number) - (was.since as number)) / ticks(C.looksAgainSeconds)
    const sway = into < 0.4 ? 0 : into < 0.7 ? 0.7 : -0.7
    return inMode({ ...a, facing: turned(a.facing, yawOf(a.at, at) + sway, P.turn.easy) }, was)
  }
  return inMode({ ...a, facing: toward }, { does: 'looks', since: tick, stage: 3 })
}

/** The first `metres` of a way. */
function shortened(from: Vec2, way: readonly Vec2[], metres: number): readonly Vec2[] {
  const out: Vec2[] = []
  let left = metres
  let at = from
  for (const p of way) {
    const d = distance(at, p)
    if (d >= left) {
      if (left > 0.2) out.push(add(at, scale(sub(p, at), left / d)))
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
export function searchSpots(level: BreachLevel, at: Vec2, heading: Vec2 | undefined): readonly { readonly at: Vec2; readonly toward: Vec2 }[] {
  const S = P.search
  const set = levelColliders(level)
  const r = S.nearMetres
  const box = { min: { x: at.x - r, z: at.z - r }, max: { x: at.x + r, z: at.z + r } }
  const mids = new Map<string, { mid: Vec2; half: number }>()
  for (const c of collidersIn(set, box, (x) => canHide(x) && (x.tall === undefined || x.tall >= P.eyes.you.crouch) && !x.id.startsWith('site:'))) {
    const b = shapeBounds(c.shape)
    const mid = { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 }
    const key = c.id.split('#')[0] as string
    const half = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2
    const was = mids.get(key)
    mids.set(key, was === undefined ? { mid, half } : { mid: scale(add(was.mid, mid), 0.5), half: Math.max(was.half, half) })
  }
  const out: { at: Vec2; toward: Vec2 }[] = []
  const take = (p: Vec2, toward: Vec2): void => {
    const spot = openNear(level, p, 3, at)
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
  const at = mind.sensed ?? a.at
  if (mind.hadYou === tick) {
    // A glimpse: it stands and stares, and keeps what it still had to look behind.
    const { until: _u, ...had } = a.prowl ?? { since: tick }
    return inMode({ ...a, facing: turned(a.facing, yawOf(a.at, at), P.turn.quick) }, { ...had, does: 'looks', since: a.prowl?.does === 'looks' ? a.prowl.since : tick })
  }
  if (begun || a.prowl === undefined || (a.prowl.spots === undefined && a.prowl.does !== 'listens')) {
    // The nearer goes to the place itself; the two share out what lies round it.
    const first = a.id === mind.senser
    const round = searchSpots(level, at, mind.heading).filter((_, k) => k % 2 === (first ? 1 : 0)).slice(0, S.spotsEach)
    const spots = first ? [{ at: openNear(level, at, 3, a.at) ?? at, toward: add(at, mind.heading ?? { x: 0, z: 0 }) }, ...round] : round
    return go(level, { ...a, facing: turned(a.facing, yawOf(a.at, at), P.turn.quick) }, spots, tick, S.pace)
  }
  const was = a.prowl
  if (was.does === 'looks' && was.until === undefined) {
    // The glimpse is over: the nearer goes to where that was, the other on to where it was going.
    const to = a.id === mind.senser ? { at: openNear(level, at, 3, a.at) ?? at, toward: add(at, mind.heading ?? { x: 0, z: 0 }) } : was.way === undefined || was.way.length === 0 ? null : { at: was.way.at(-1)!, toward: was.toward ?? at }
    return go(level, a, [...(to === null ? [] : [to]), ...(was.spots ?? [])], tick, S.pace)
  }
  if (was.does === 'goes') {
    const on = down(level, a, was.way ?? [], S.pace, P.turn.quick)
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

/** On to the next of the places left; with none, it stands and listens until its pair is done. */
function go(level: BreachLevel, a: Actor, spots: readonly { readonly at: Vec2; readonly toward: Vec2 }[], tick: Tick, pace: number): Actor {
  const [next, ...left] = spots
  if (next === undefined) return inMode(a, { does: 'listens', since: tickOf((tick as number) + 1), spots: [] })
  const way = distance(a.at, next.at) <= 0.5 ? [next.at] : wayTo(level, a.at, next.at)
  const on = down(level, a, way, pace, P.turn.quick)
  return inMode(on.a, { does: 'goes', since: tick, way: on.way.length === 0 ? [next.at] : on.way, spots: left, toward: next.toward })
}

function homeOn(level: BreachLevel, a: Actor, mind: PairMind, round: ProwlRound, i: number, tick: Tick, begun: boolean): Actor {
  const was = a.prowl
  if (begun && mind.senser !== undefined) {
    // The long call, the other beside it with its head up.
    return inMode(a, { does: a.id === mind.senser ? 'calls' : 'listens', since: tick, until: after(tick, P.givesUp.callSeconds) })
  }
  if (was !== undefined && was.until !== undefined && (was.does === 'calls' || was.does === 'listens') && tick < was.until) return inMode(a, was)
  const to = round.habit === 'rounds' ? slotOf(round, nearestAlong(round.ring, a.at), 0) : homeSpot(level, round, a, tick)
  if (was?.does !== 'walks' || was.way === undefined) {
    const way = distance(a.at, to) <= 0.6 ? [to] : wayTo(level, a.at, to)
    return inMode(a, { does: 'walks', since: tick, way })
  }
  const on = down(level, a, was.way, P.round.pace * (i === 0 ? 1.1 : 1.2), P.turn.easy)
  return inMode(on.a, { ...was, way: on.way })
}

/** Whether a prowling pair is after you now, near enough that a hurt does not mend and your hands stay ready (hits.ts, the view). */
export const prowlersMind = (b: Pick<BreachState, 'prowl' | 'actors' | 'player'>, metres = 45): boolean =>
  b.prowl !== undefined && b.prowl.some((m) => (m.knows === 'searching' || m.knows === 'coming') && b.actors.some((a) => a.pack === m.pack && a.mode !== 'dead' && distance(a.at, b.player.at) <= metres))
