/**
 * Unit `breach-animals`. What goes along with the train of his coaster (R326; ALONGSIDE in src/core/data/ownNight.ts). By day each animal that answered the
 * train did so along a stretch of it, and the park keeps who and where (`OwnCoaster.answers`). By night the train is let off empty, and they answer it again:
 *
 * - a pair whose pen answered gets to where it always ran, waits low for the train, runs beside it, and after it as far as it can, to the station;
 * - a pair kept in such a pen does so on its own side of the wall; a large animal there comes to its fence; whoever of them slept is up for the night;
 * - any other pair within hearing looks up, and comes to where it last heard it;
 * - the night's big one, if it came to its fence for the train by day, goes there and roars at it;
 * - home again the train stands, and what followed it waits by the stair a while.
 *
 * None of it knows anything of him but by its own eyes, which are on the train; and a pair that is sure of him already is not to be drawn off.
 */
import type { Actor, AnimalTickInput, BreachEvent, BreachState } from '../../../contract/breach.ts'
import type { GameEvent } from '../../../contract/game.ts'
import type { PackId, PenId, Tick } from '../../../contract/ids.ts'
import type { PackSpecies } from '../../../contract/park.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { CoasterWay, OwnCoaster } from '../../../contract/ownPark.ts'
import type { PairMind, Prowling } from '../../../contract/prowl.ts'
import { ALONGSIDE as F, COASTER_HEARD } from '../../data/ownNight.ts'
import { HEIGHTS } from '../../data/ground.ts'
import { PROWLERS } from '../../data/prowl.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { add, distance, scale, sub, type Bounds, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { feetOf, groundAt, spotOf } from '../../ground/world.ts'
import { fitOf, HUNTER, openNear, wayBetween } from '../../ground/ways.ts'
import { tickOf } from '../../ids.ts'
import { onRails } from '../coasters.ts'
import { hatchOfPen, keptPenOf, penGround } from '../roomPlace.ts'
import { besideCar } from '../seat.ts'
import { bigComesTo } from './bigWay.ts'
import type { KeptPlace } from './holders.ts'
import { roundOf, yawOf } from './prowlRounds.ts'
import { speedOf } from './spawn.ts'

/** The train of one of his coasters: the one that is out, or the one that came home last. */
export interface Rumble {
  readonly coaster: number
  /** Its front car, the way that goes on the plan (a unit step), how fast, and the metres along the rails it has come to. */
  readonly at: Spot
  readonly way: Vec2
  readonly speed: number
  readonly m: number
  readonly moves: boolean
  /** R438: its bell rings, and it goes in so many seconds; 0: as soon as he sits. Who is kept in a pen that answered it by day sets out at that; the free pairs hear the train itself. */
  readonly bell?: number
  readonly since: Tick
  /** Times it was let off tonight. */
  readonly runs: number
  readonly stair: Vec2
  /** R438: he sits in it; and it is the first time tonight that he rides. */
  readonly his?: true
  readonly once?: true
}

type Answer = OwnCoaster['answers'][number]
const EPSILON = 1e-9
const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)

// ---------------------------------------------------------------- whose animals they are

const whose = new WeakMap<BreachLevel['packs'], ReadonlyMap<PackId, PenId | null>>()
/**
 * The pen each pack of the night is of: its own; and the packs strewn over the park (their cause names no pen) are of the pens of their kind, turn about,
 * those of the animals he bred first, so that a hunter the player bred is met as often as his grazers are. Null for what no pen of his held. Where each of them is
 * somebody (R427) a strewn pack is of no pen of this ground: whichever one of them leads has it for its cause (hisHunters.ts).
 */
export function pensOfPacks(level: Pick<BreachLevel, 'packs' | 'animals'>): ReadonlyMap<PackId, PenId | null> {
  let out = whose.get(level.packs)
  if (out === undefined) {
    const strewn = new Map<string, number>()
    out = new Map(level.packs.map((p) => {
      if (p.cause.kind === 'fence') return [p.id, p.cause.pen] as const
      const kind = level.animals.filter((x) => x.species === p.species), bred = kind.filter((x) => x.genes), of = p.cause.kind === 'scatter' && p.who === undefined ? (bred.length ? bred : kind) : [], n = strewn.get(p.species) ?? 0
      strewn.set(p.species, n + 1)
      return [p.id, of.length ? of[n % of.length]!.pen : null] as const
    }))
    whose.set(level.packs, out)
  }
  return out
}
const coasterOf = (level: BreachLevel, t: Pick<Rumble, 'coaster'>): CoasterWay => level.own!.coasters![t.coaster]!
/** How the animal of a pen answered this train by day, or null. */
const answerOf = (level: BreachLevel, t: Rumble, pen: PenId | null | undefined): Answer | null => (pen == null ? null : (coasterOf(level, t).of.answers.find((a) => a.pen === pen) ?? null))

/** Metres from a place to the ground of a pen. */
const offBox = (b: Bounds, p: Vec2): number => distance(p, { x: Math.max(b.min.x, Math.min(b.max.x, p.x)), z: Math.max(b.min.z, Math.min(b.max.z, p.z)) })
/** The place inside a pen's wall nearest to one outside it. */
const within = (b: Bounds, p: Vec2, by: number): Vec2 => ({ x: Math.max(b.min.x + by, Math.min(b.max.x - by, p.x)), z: Math.max(b.min.z + by, Math.min(b.max.z - by, p.z)) })

// ---------------------------------------------------------------- the pairs

type Pairs = ReadonlyMap<PackId, readonly Actor[]>
const near = (pair: readonly Actor[] | undefined, p: Vec2): number => Math.min(Infinity, ...(pair ?? []).map((a) => distance(a.at, p)))
const lets = (m: PairMind, knows: PairMind['knows'], tick: Tick): PairMind => { const { runs: _r, ...rest } = m; return { ...rest, knows, since: tick } }

/** Beside the rails `m` metres along: the ground under them there, and a step square to them. */
function under(level: BreachLevel, c: CoasterWay, m: number): { readonly at: Spot; readonly aside: Vec2 } {
  const p = onRails(c, m)
  return { at: { x: p.x, z: p.z, y: groundAt(level, p) }, aside: { x: -p.way.z, z: p.way.x } }
}

/** Seconds until its front car is `m` metres along the rails from where it is; 0 once it has been there. */
function secondsTo(c: CoasterWay, t: Rumble, m: number): number {
  const at = (x: number): number => (c.round.find((p) => p.m >= x) ?? c.round.at(-1)!).t
  return Math.max(0, at(m) - at(t.m))
}
/** Where a pair that ran beside the train by day goes for it now: where it always ran (`from`, metres along), till the train is there; then beside it, a little ahead. */
function racesTo(level: BreachLevel, t: Rumble, from: number | null, lead: Actor): Pick<NonNullable<PairMind['runs']>, 'at' | 'aside' | 'low' | 'pace'> {
  const c = coasterOf(level, t)
  if (from !== null) {
    const start = under(level, c, from), left = secondsTo(c, t, from - F.startsMetres)
    // One that would come there too late goes for the train.
    if (left > 0 && (distance(lead.at, start.at) * F.detour) / speedOf(lead.kind) < left + 3) return { ...start, low: true }
  }
  return { ...under(level, c, t.m + F.ahead + t.speed * 0.4), pace: t.speed }
}
const farEnds = new WeakMap<CoasterWay, number>()
/** R438: the metres along its rails at which a coaster is farthest from its station. */
function farEnd(c: CoasterWay): number {
  let m = farEnds.get(c)
  if (m === undefined) farEnds.set(c, (m = c.path.reduce((a, p) => (distance(p, c.station.at) > distance(a, c.station.at) ? p : a)).m))
  return m
}
/** R438: the first place ahead of the train he rides where it goes so low that he sees what runs under it, and that this pair is at before it; null: none. */
function meetsIt(level: BreachLevel, t: Rumble, lead: Actor): number | null {
  const c = coasterOf(level, t), pace = speedOf(lead.kind), { low, high, step } = F.his
  for (let m = Math.max(t.m, F.his.clear) + step; m < c.long - F.his.clear; m += step) {
    const p = onRails(c, m), off = distance(lead.at, p)
    if (off > F.his.goes) continue
    const { at } = under(level, c, m), up = p.y - at.y
    if (up > low && up < high && (off * F.detour) / pace + 1.5 < secondsTo(c, t, m) && openNear(level, fitOf(lead.kind), at, 5) !== null) return m
  }
  return null
}

/** One tick of who goes with the trains, after the pairs have thought and before they move. */
export function followTrains(level: BreachLevel, input: Pick<AnimalTickInput, 'tick' | 'player' | 'trains'>, minds: readonly PairMind[], pairs: Pairs, eyes: ReadonlySet<number>, events: BreachEvent[]): readonly PairMind[] {
  const { tick, player } = input, trains = input.trains ?? []
  if (!trains.some((t) => t.moves) && !minds.some((m) => m.runs !== undefined)) return minds
  const say = (m: PairMind, a: Actor | undefined, what: Extract<BreachEvent, { kind: 'prowl' }>['what']): void => { if (a !== undefined) events.push({ kind: 'prowl', pack: m.pack, actor: a.id, at: a.at, what }) }
  const penOf = (m: PairMind): Bounds | null => { const pen = roundOf(level, m)!.pen; return pen === undefined ? null : penGround(level, level.rooms![pen.zone]!.hatches[pen.hatch]!) }
  const outOfReach = (m: PairMind): boolean => player.up !== undefined || pairs.get(m.pack)!.every((a) => feetOf(level, player) - feetOf(level, a) > HEIGHTS.bound.most)
  /** It comes to where it last heard the train, stands there and looks round, and goes home. */
  const comesTo = (m: PairMind, lead: Actor, stays?: number): PairMind => {
    const last = m.runs!.train, at = openNear(level, fitOf(lead.kind), { ...last, y: groundAt(level, last) }, 8), walks = distance(lead.at, at ?? last) / PROWLERS.visits.pace
    return at === null ? { ...lets(m, 'givingUp', tick), senser: lead.id } : { ...lets(m, 'unaware', tick), visits: { at, by: tickOf((tick as number) + ticks(walks + 30)), stands: stays === undefined ? F.standSeconds : Math.max(F.standSeconds, stays - walks), ...(stays === undefined ? {} : { far: true }) } }
  }

  const next = minds.map((m): PairMind => {
    if (m.runs === undefined) return m
    if (m.knows !== 'following') return lets(m, m.knows, m.since)
    const pair = pairs.get(m.pack) ?? [], lead = pair[0], t = trains.find((x) => x.coaster === m.runs!.coaster)
    if (lead === undefined || t === undefined) return lead === undefined ? m : lets(m, 'givingUp', tick)
    const pen = penOf(m), sees = pair.some((a) => eyes.has(a.id))
    let r = m.runs
    if (t.moves) {
      const answer = r.ran === true ? answerOf(level, t, pensOfPacks(level).get(m.pack)) : null
      const heard = near(pair, t.at) <= (r.meets !== undefined && t.m < r.meets ? F.his.heard : answer === null && r.ran !== true ? COASTER_HEARD.train : F.ran)
      const { low: _l, pace: _p, ...on } = r, last = heard ? { train: t.at, heard: tick } : {}
      // R438: after the one he rides they go till they no longer have it. Those that were about the station go no farther with it than its far end, and stay there a good while after it is home; of the rest one pair comes in with it.
      if (t.his === true && r.ran === true && pen === null) {
        const c = coasterOf(level, t), left = secondsTo(c, t, Infinity), lost = (tick as number) - (r.heard as number) > ticks(1)
        if (r.near === true && (lost || t.m > farEnd(c))) return comesTo({ ...m, runs: { ...r, ...last } }, lead, left + F.his.away)
        // The second time they have learnt that it only goes round: nobody comes in with it.
        if (lost || (left < F.his.comesIn && t.once !== true) || (left < F.his.comesIn && minds.some((o) => o !== m && o.runs?.coaster === t.coaster && o.runs.ran === true && o.runs.rank < r.rank && roundOf(level, o)!.pen === undefined))) return comesTo({ ...m, runs: r }, lead)
        return { ...m, runs: { ...on, ...last, ...racesTo(level, t, r.meets ?? null, lead) } }
      }
      if (answer !== null) r = { ...on, ...last, ...racesTo(level, t, answer.from, lead) }
      else if (heard) r = { ...on, ...last, ...under(level, coasterOf(level, t), t.m) }
      // Out of its pen's hearing, or of its own, it lets it go; one that only came to see goes to where that was.
      if (pen !== null && answer !== null && t.m > answer.from && offBox(pen, t.at) > F.penMetres * 1.5) return { ...lets(m, 'givingUp', tick), senser: lead.id }
      if (answer === null && ((tick as number) - (r.heard as number) > ticks(1) || distance(lead.at, roundOf(level, m)!.home) > F.roams)) return comesTo({ ...m, runs: r }, lead)
    } else if (t.his === true && pen === null && r.ran === true) {
      // R438: it has stood, and what they ran with sits in it: up the stair they go, and look for him along the cars.
      const front = coasterOf(level, t), at = openNear(level, fitOf(lead.kind), besideCar(front), 2.5)
      return at === null ? { ...lets(m, 'givingUp', tick), senser: lead.id } : { ...lets(m, 'unaware', tick), visits: { at, by: tickOf((tick as number) + ticks(F.his.looks.by)), stands: F.his.looks.stands, hurries: tickOf((tick as number) + ticks(F.his.looks.hurries)), far: true } }
    } else if (r.ran !== true) return comesTo(m, lead)
    else if (pen !== null) return { ...lets(m, 'givingUp', tick), senser: lead.id }
    else if (r.waits === undefined) {
      // Home: by the stair, a little way off, for so long.
      const off = sub(t.stair, t.at), l = distance(t.stair, t.at) || 1, along = (r.rank % 2 === 1 ? 1 : -1) * Math.ceil(r.rank / 2) * F.rankMetres
      const to = add(add(t.stair, scale(off, F.waitsMetres / l)), scale({ x: -off.z, z: off.x }, along / l)), { low: _l, pace: _p, ...on } = r
      r = { ...on, train: t.at, waits: openNear(level, fitOf(lead.kind), { ...to, y: groundAt(level, to) }, 6) ?? { ...t.stair, y: groundAt(level, t.stair) }, until: tickOf((tick as number) + ticks((r.saw === true ? F.sawSeconds : F.waitSeconds) + near(pair, t.stair) / speedOf(lead.kind))) }
    }
    if (sees && m.sure >= 1 - EPSILON && pen === null) {
      const seer = pair.find((a) => eyes.has(a.id))!
      if (!outOfReach(m)) { say(m, seer, 'bark'); return { ...lets(m, 'coming', tick), senser: seer.id, sure: 1 } }
      if (r.saw !== true) { say(m, seer, 'bark'); r = { ...r, saw: true } }
    }
    if (r.until !== undefined && tick >= r.until) { say(m, lead, 'givesUp'); return { ...lets(m, 'givingUp', tick), senser: lead.id, wary: tickOf((tick as number) + ticks(PROWLERS.curious.warySeconds)) } }
    const every = ticks(F.callSeconds), into = (tick as number) - (m.since as number)
    if (r.ran === true && into % every === Math.round(every * 0.4)) say(m, lead, Math.floor(into / every) % 2 === 0 ? 'contact' : 'casts')
    return { ...m, runs: r }
  })

  for (const t of trains) {
    if (!t.moves) continue
    const calm = (m: PairMind): boolean => (m.knows === 'unaware' || m.knows === 'curious' || m.knows === 'searching' || m.knows === 'givingUp') && (pairs.get(m.pack)?.length ?? 0) > 0 && !pairs.get(m.pack)!.some((a) => a.busy !== undefined || (a.standoff ?? 0) < 0)
    const ranks = (): number => { const taken = next.flatMap((o) => (o.runs?.coaster === t.coaster ? [o.runs.rank] : [])); let rank = 0; while (taken.includes(rank)) rank++; return rank }
    const here = under(level, coasterOf(level, t), t.m)
    const found = next.map((m, k) => ({ m, k, pen: penOf(m), d: near(pairs.get(m.pack), t.at), answer: answerOf(level, t, pensOfPacks(level).get(m.pack)) })).filter((x) => calm(x.m)).sort((x, y) => x.d - y.d || x.k - y.k)
    let racing = next.filter((m) => m.runs?.coaster === t.coaster && m.runs.ran === true && roundOf(level, m)!.pen === undefined).length
    for (const { m, k, pen, d, answer } of found) {
      const lead = pairs.get(m.pack)![0]!, ear = lead.prowl?.does === 'sleeps' ? PROWLERS.ears.sleeps : lead.prowl?.does === 'eats' ? PROWLERS.ears.eats : 1
      // R438: the one he rides is the loudest thing on the island: whoever is free and hears it goes to where it will come by low, or after it.
      if (t.his === true && pen === null && m.visits?.far === true) continue
      const meets = t.his === true && pen === null && racing < F.his.most && d <= F.his.heard * ear && (tick as number) % F.his.asks === k % F.his.asks ? meetsIt(level, t, lead) : null
      const races = meets !== null || (t.his === true && pen === null ? racing < F.his.most && d <= F.his.after * ear : answer !== null && (pen === null ? racing < F.most && d <= F.ran : penHears(level, t, answer, lead)))
      if (!races && (pen !== null || d > COASTER_HEARD.train * ear || m.visits?.stands === F.standSeconds)) continue
      if (races && pen === null) racing++
      const { until: _u, stands: _s, visits: _v, guards: _g, heading: _h, follows: _f, ...rest } = m
      say(m, lead, 'huh')
      next[k] = { ...rest, knows: 'following', since: tick, sure: Math.min(m.sure, 0.9), runs: { coaster: t.coaster, train: t.at, heard: tick, ...here, rank: ranks(), ...(races ? { ran: true as const } : {}), ...(meets === null ? {} : { meets }), ...(t.his === true && distance(lead.at, t.stair) < F.his.station ? { near: true as const } : {}) } }
    }
  }
  return next
}

/** One tick of one of a pair that goes with a train; `walk` takes it a step down a way (prowl.ts `down`). */
export function runOn(level: BreachLevel, a: Actor, mind: PairMind, i: number, tick: Tick, walk: (a: Actor, way: readonly Spot[], pace: number) => { readonly a: Actor; readonly way: readonly Spot[] }, turn: (from: number, to: number) => number): Actor {
  const r = mind.runs!, round = roundOf(level, mind)!, pen = round.pen === undefined ? null : penGround(level, level.rooms![round.pen.zone]!.hatches[round.pen.hatch]!)
  const inMode = (x: Actor, prowl: Prowling): Actor => ({ ...x, mode: 'prowl', timer: 0, prowl })
  const since = (does: Prowling['does']): Tick => (a.prowl?.does === does ? a.prowl.since : tick)
  const looks = (): Actor => inMode({ ...a, facing: turn(a.facing, yawOf(a.at, r.train)) }, { does: 'looks', since: since('looks'), stage: 3 })
  if (r.ran !== true && (tick as number) - (mind.since as number) < ticks(F.looks)) return looks()
  // One of them on each side of the rails; and behind whoever came to the train before them.
  const back = { x: r.aside.z, z: -r.aside.x }, side = r.waits !== undefined || r.ran !== true ? 0 : (i % 2 === 0 ? 1 : -1) * F.aside
  const beside = add(r.at, add(scale(r.aside, side), scale(back, r.rank * F.rankMetres)))
  const to: Vec2 = r.waits ?? (pen === null ? beside : within(pen, add(r.at, scale(back, i * 3.5)), PROWLERS.penInset))
  const gap = distance(a.at, to), stops = r.waits !== undefined ? 1.2 + i * 2.2 : r.low === true ? 1 : r.ran === true ? 0.6 : 5 + i * 2
  if (gap <= stops) return looks()
  const runs = r.ran === true && (r.waits === undefined || gap > 12), most = speedOf(a.kind)
  // It falls in beside a train it can keep up with, and runs flat out after one it cannot.
  const pace = !runs ? F.pace : r.pace !== undefined && gap < 4 ? Math.min(most, Math.max(2, r.pace + 0.8)) : most
  let way = a.prowl?.way ?? []
  // A way it has not got (none at all) is not asked for again before its turn: asked every tick it is the whole of the tick.
  if (a.prowl?.way === undefined || ((tick as number) + (a.id as number) * 7) % (gap > 30 ? TICK_HZ : Math.round(TICK_HZ / 2)) === 0) {
    const p = openNear(level, fitOf(a.kind), { ...to, y: groundAt(level, to) }, 7)
    way = p === null ? [] : (wayBetween(level, HUNTER(a.kind), spotOf(level, a), p, PROWLERS.looksFor)?.at.slice(1) ?? [])
  }
  if (way.length === 0) { const x = looks(); return { ...x, prowl: { ...x.prowl!, way: [] } } }
  const on = walk(a, way, pace), does = runs ? 'runs' : 'goes'
  return inMode(on.a, { does, since: since(does), way: on.way })
}

/** R438: one of those that run beneath the train he rides springs at his car, once in a ride, from before it and to one side, where he sees it; it falls short (view/seatView.ts springsSeen). */
export function springsAtHim(level: BreachLevel, b: BreachState, trains: readonly Rumble[] | undefined, events: BreachEvent[]): BreachState {
  const t = trains?.find((x) => x.his === true && x.moves), n = t === undefined ? undefined : b.coasters![t.coaster]!
  if (t === undefined || n!.springs !== undefined) return b
  const { ahead: [near, far], aside, up: [low, high] } = F.his.springs, before = near + t.speed * 0.35, a = b.actors.find((x) => {
    if (x.mode === 'dead' || x.pack === null || !(x.kind in PACKS_SPRING) || b.prowl?.find((m) => m.pack === x.pack)?.runs?.ran !== true) return false
    const d = sub(x.at, t.at), on = d.x * t.way.x + d.z * t.way.z, off = d.z * t.way.x - d.x * t.way.z, over = t.at.y - feetOf(level, x)
    return on > before && on < far + t.speed * 0.35 && Math.abs(off) < aside && Math.abs(off) > 1 && over > low && over < high
  })
  if (a === undefined) return b
  events.push({ kind: 'coaster', coaster: t.coaster, at: { x: a.at.x, z: a.at.z, y: t.at.y - 0.8 }, what: 'springs', by: a.kind as PackSpecies })
  return { ...b, coasters: b.coasters!.map((x, i) => (i === t.coaster ? { ...x, springs: { actor: a.id, at: b.tick } } : x)) }
}
const PACKS_SPRING = { velociraptor: 1, dilophosaurus: 1 } as const

// ---------------------------------------------------------------- the pens' own

/**
 * Out, or about to be. Asked only once it moved, a diplodocus whose pen lies by the station was seventy metres from its fence as the bell rang, and turned round half way there as the train had gone by; it is the one he has before him at
 * the brake (zoo 30 of the coaster's tests, 2026-12-29; the bell rang as the train left until R438 put it ten seconds before).
 */
const calls = (t: Rumble): boolean => t.moves || t.bell !== undefined
/** Whether an animal kept in a pen is to go to its fence for this train now: it knows the bell, and is there as the train comes, and until that is gone by. */
const penHears = (level: BreachLevel, t: Rumble, answer: Answer, a: Actor): boolean => {
  const c = coasterOf(level, t), start = onRails(c, answer.from)
  return t.m < answer.to + F.penMetres && (t.bell ?? 0) + secondsTo(c, t, answer.from) <=(distance(a.at, start) * F.detour) / speedOf(a.kind) + 5
}
/** The train a pen's animal has to do with now. */
function trainAt(level: BreachLevel, trains: readonly Rumble[] | undefined, pen: PenId, a: Actor): { readonly t: Rumble; readonly answer: Answer } | null {
  for (const t of trains ?? []) {
    const answer = calls(t) ? answerOf(level, t, pen) : null
    if (answer !== null && penHears(level, t, answer, a)) return { t, answer }
  }
  return null
}

/** Whoever slept or ate in a pen that answered the train is up as it comes by. */
export function trainWakes(level: BreachLevel, b: BreachState, trains: readonly Rumble[] | undefined, events: GameEvent[]): BreachState {
  if (b.rooms === undefined || level.rooms === undefined || !trains?.some(calls)) return b
  const zones = b.rooms.zones.map((zone, z) => {
    let woke = false
    const risen = zone.risen.map((r, i) => {
      const h = level.rooms![z]!.hatches[i]!
      if (r !== null || h.keeps === undefined || h.stall !== undefined) return r
      const lead = b.actors.find((a) => a.mode !== 'dead' && keptPenOf(level, a)?.at === h)
      if (lead === undefined || trainAt(level, trains, h.pen, lead) === null) return r
      events.push({ kind: 'wakes', actor: lead.id, at: lead.at })
      woke = true
      return b.tick
    })
    return woke ? { ...zone, risen, stirred: zone.stirred.map((s, i) => (risen[i] === zone.risen[i] ? s : 0)) } : zone
  })
  return zones.some((zone, z) => zone !== b.rooms!.zones[z]) ? { ...b, rooms: { ...b.rooms, zones } } : b
}

/** Where a pen's one large animal goes for a train that it answered by day: along its fence with it, or to where it stood and looked; null when there is none. */
export function trainPlace(level: BreachLevel, trains: readonly Rumble[] | undefined, a: Actor): KeptPlace | null {
  if (a.pen === null || !trains?.some(calls)) return null
  const h = hatchOfPen(level, a.pen)?.at, found = h === undefined || h.stall !== undefined || h.hold === 'out' ? null : trainAt(level, trains, a.pen, a)
  if (found === null) return null
  const box = penGround(level, h!)
  const { t, answer } = found, runs = answer.does === 'charges' || answer.does === 'runs' || answer.does === 'races'
  const m = runs ? Math.max(answer.from, Math.min(answer.to, t.m + F.ahead)) : (answer.from + answer.to) / 2
  const at = within(box, onRails(coasterOf(level, t), m), PROWLERS.penInset + 1.5)
  // The swinging tail is turned to it, all else its face.
  const toward = answer.does === 'swings' ? add(at, sub(at, t.at)) : { x: t.at.x, z: t.at.z }
  return { at, pace: runs ? speedOf(a.kind) : Math.max(3, speedOf(a.kind)), does: 'guards', toward }
}

/** Where the night's big one goes for a train that it came to its fence for by day, if it can be there before that is: beside the rails; and where the train is. Null: no such train, or it is gone by. */
export function bigAnswers(level: BreachLevel, trains: readonly Rumble[] | undefined, from: Vec2, pace: number): { readonly at: Vec2; readonly train: Vec2 } | null {
  for (const t of trains ?? []) {
    const answer = t.moves ? answerOf(level, t, level.bigOne?.pen) : null
    if (answer === null || t.m > answer.to + F.penMetres) continue
    const c = coasterOf(level, t), at = bigStand(level, c, answer)
    if (at !== null && bigComesTo(level, from) !== null && (distance(from, at) * F.detour) / pace < secondsTo(c, t, answer.to) + 8) return { at, train: { x: t.at.x, z: t.at.z } }
  }
  return null
}
const stands = new WeakMap<Answer, { readonly of: BreachLevel['geometry']; readonly at: Vec2 }>()
/** Ground beside the rails it can come to, where it was at its best by day or as near that as there is any; null: none, or its ways are not worked out yet. */
function bigStand(level: BreachLevel, c: CoasterWay, answer: Answer): Vec2 | null {
  const had = stands.get(answer)
  if (had?.of === level.geometry) return had.at
  const middle = (answer.from + answer.to) / 2, step = F.aside * 1.6
  for (let off = 0; off <= (answer.to - answer.from) / 2; off += step) for (const m of off === 0 ? [middle] : [middle - off, middle + off]) {
    const { at, aside } = under(level, c, m)
    const spots = [1, -1].flatMap((k) => { const p = bigComesTo(level, add(at, scale(aside, k * step))); return p === null ? [] : [p] }).sort((p, q) => distance(p, at) - distance(q, at))
    if (spots[0] === undefined) continue
    stands.set(answer, { of: level.geometry, at: spots[0] })
    return spots[0]
  }
  return null
}
