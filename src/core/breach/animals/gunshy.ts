/**
 * Unit `breach-animals`. What a pair does once one has fallen to his gun (2026-12-24, PROWLERS.gun; the owner: "the enemies should be intelligent"; until then each
 * walked after the last into the same sight). Those who saw it or heard it break off out of that gun's sight and go round by ways it does not see. Two come together, from two
 * sides, neither the one the dead lie on; one alone, or with no way to him, lies where he has to leave and waits him out. They know where the shot was, where the
 * dead lie and what their own eyes and ears tell them since, and never where he is. `goesShy` and `thinkShy` are the pair's mind (prowl.ts asks them); `shyOn` moves one of it.
 */
import type { Actor, BreachEvent, PlayerState } from '../../../contract/breach.ts'
import type { Tick } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { PairMind, Prowling, ShyPost } from '../../../contract/prowl.ts'
import { PLAYER } from '../../data/breach.ts'
import { PROWLERS } from '../../data/prowl.ts'
import { TICK_HZ } from '../../data/scale.ts'
import * as exact from '../../geom/exactMath.ts'
import { distance, type Bounds, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { gunsight, type Gunsight } from '../../ground/gunsight.ts'
import { clear, eyeOf, eyeOver } from '../../ground/sight.ts'
import { fitOf, HUNTER, netOf, openNear, shutIn, walksRound, walksStraight, wayBetween, type Way } from '../../ground/ways.ts'
import { groundAt, spotOf } from '../../ground/world.ts'
import { tickOf } from '../../ids.ts'
import { penGround, within, onFoot } from '../roomPlace.ts'
import { yawOf } from './prowlRounds.ts'

const G = PROWLERS.gun, LEARNS = PROWLERS.learns
const DEGREES = Math.PI / 180
/** What one of them is about (Actor.prowl.stage). */
export const STAGE = { goes: 0, stops: 1, toEdge: 2, peeks: 3, lies: 4 } as const
const { goes: GOES, stops: STOPS, toEdge: TO_EDGE, peeks: PEEKS, lies: LIES } = STAGE
const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)
const after = (t: Tick, seconds: number): Tick => tickOf((t as number) + ticks(seconds))
const off = (p: Vec2, yaw: number, metres: number): Vec2 => ({ x: p.x - exact.sin(yaw) * metres, z: p.z - exact.cos(yaw) * metres })
const between = (a: number, b: number): number => Math.abs(exact.atan2(exact.sin(a - b), exact.cos(a - b)))

/** What whoever fired from `at` has in his sight, standing there. */
export const sightFrom = (level: BreachLevel, at: Spot): Gunsight => gunsight(level, { x: at.x, z: at.z, y: at.y + PLAYER.eyeHeight }, G.sightMetres)

/** The pair knows that gun now. `from`: where it fired, or, come upon a dead one, where whoever it looks for was. */
export function goesShy(tick: Tick, m: PairMind, from: Spot): PairMind {
  const { until: _u, stands: _s, visits: _v, guards: _g, heading: _h, follows: _f, runs: _r, senser: _n, ends: _e, ...rest } = m
  return { ...rest, knows: 'shy', since: tick, sensed: from, sure: Math.min(m.sure, 0.6), gun: { at: from, asked: tick, posts: [], tries: 0 }, until: after(tick, G.mostSeconds) }
}

/** Whether one of a pair that hunts him has gone too far in to turn: coiled or in the air, or in its spring's reach with open ground between. */
export const pressesOn = (level: BreachLevel, pair: readonly Actor[], you: Spot): boolean =>
  pair.some((a) => a.mode === 'crouch' || a.mode === 'leap' || distance(a.at, you) <= G.onHimMetres || (distance(a.at, you) <= G.pressMetres && walksStraight(netOf(level), HUNTER(a.kind), spotOf(level, a), you)))

/** Whether it still minds that gun, and `at` is where that was: it does not go in there again, whatever calls it. */
export const mindsGun = (m: PairMind, at: Vec2, tick: Tick): boolean => m.gun !== undefined && (tick as number) - (m.gun.asked as number) <= ticks(G.mindsSeconds) && distance(m.gun.at, at) <= G.mindsMetres

/** One that waited for him looks round its corner and sees his back: it comes. */
export const hisBack = (m: PairMind, a: Actor, you: PlayerState): boolean =>
  m.gun?.lain !== undefined && a.prowl?.stage === PEEKS && between(you.yaw, yawOf(you.at, a.at)) > G.backDegrees * DEGREES && distance(a.at, you.at) <= PROWLERS.eyes.standMetres

/** The dead that lie about a place: by their way it does not come. */
export const deadAbout = (actors: readonly Actor[], at: Vec2): readonly Vec2[] => actors.filter((a) => a.mode === 'dead' && a.pack !== null && distance(a.at, at) <= G.bodyNearMetres).map((a) => a.at)

/** Whether one that looks for him at `at` has a dead one before its eyes that lies near there. */
export const seesDead = (level: BreachLevel, pair: readonly Actor[], actors: readonly Actor[], at: Vec2): boolean =>
  actors.some((d) => d.mode === 'dead' && d.pack !== null && distance(d.at, at) <= G.bodyNearMetres && pair.some((a) => distance(a.at, d.at) <= G.bodyMetres && clear(level, eyeOf(level, a), { ...spotOf(level, d), y: spotOf(level, d).y + 0.5 })))

// ---------------------------------------------------------------- where to

const grounds = new WeakMap<BreachLevel['geometry']['colliders'], { readonly key: string; readonly walk: (to: Spot) => number }[]>()
/** How far it is on foot to him, or to the gate he comes out by, from round about; the last few are kept, for each of a pair asks. */
function walkFrom(level: BreachLevel, a: Actor, mid: Spot): (to: Spot) => number {
  const key = `${fitOf(a.kind)}:${mid.x}:${mid.y}:${mid.z}`, of = level.geometry.colliders, had = grounds.get(of) ?? []
  grounds.set(of, had)
  let found = had.find((k) => k.key === key)
  if (found === undefined) {
    had.push((found = { key, walk: walksRound(level, HUNTER(a.kind), mid, G.walkMetres) }))
    if (had.length > 4) had.shift()
  }
  return found.walk
}
/** What they lie about: him; or, where he is shut in, the gate he comes out by. */
const midOf = (level: BreachLevel, gun: Spot, pen: Bounds | null): Spot => { const gate = pen === null ? gateOf(level, gun) : null; return gate === null ? gun : { ...gate, y: groundAt(level, gate) } }

/** The keeper's gate of a pen that is shut, when he fired from inside it: by that he comes out. */
function gateOf(level: BreachLevel, at: Vec2): Vec2 | null {
  for (const r of level.rooms ?? []) for (const h of r.pens) if (h.fence === 'whole' && h.hold !== 'out' && within(at, penGround(level, h)) && distance(onFoot(h).outside, at) <= G.gateMetres) return onFoot(h).outside
  return null
}

/** The way to a place by what the gun does not see; the metres of it that it does, and whether those lead by where one fell, or in at him: breaking off by running past him at five metres it seemed to come for him. */
/** `faces`: he keeps his eyes that way, and what goes by outside of his picture he does not see. */
export function quietWay(level: BreachLevel, a: Actor, to: Spot, view: Gunsight, gun: Vec2, dead: readonly Vec2[], faces?: number): { readonly way: Way; readonly shown: number; readonly wrong: boolean } | null {
  const off = Math.min(G.offMetres, distance(a.at, gun) - 0.5), tall = eyeOver(a.kind), by = (p: Vec2): boolean => dead.some((d) => distance(d, p) < G.byDeadMetres)
  const seen = (p: Spot): boolean => (faces === undefined || between(yawOf(gun, p), faces) < G.pictureDegrees * DEGREES) && view.sees(p, tall)
  const price = (p: Spot): number => (seen(p) ? (by(p) ? 4 : 1) * G.dearMetres : 0) + (distance(p, gun) < off ? 3 * G.dearMetres : 0)
  const way = wayBetween(level, HUNTER(a.kind), spotOf(level, a), to, G.looksFor, price)
  if (way === null || !way.there) return null
  let [shown, wrong] = [0, false]
  for (let k = 1; k < way.at.length; k++) {
    const [p, q] = [way.at[k - 1]!, way.at[k]!], n = Math.max(1, Math.round(distance(p, q) / 0.5))
    for (let i = 1; i <= n; i++) {
      const at = { x: p.x + ((q.x - p.x) * i) / n, z: p.z + ((q.z - p.z) * i) / n, y: p.y + ((q.y - p.y) * i) / n }
      if (!seen(at)) continue
      shown += distance(p, q) / n
      // Away from where it stands beside one: that it has to.
      wrong ||= (by(at) && distance(at, a.at) > G.byDeadMetres) || distance(at, gun) < off - 0.7
    }
  }
  return { way, shown, wrong }
}

/** The nearest open place to one that is asked for, where he has nothing of `a`: its whole body, and not on the very edge. */
export const outOfSight = (level: BreachLevel, a: Actor, view: Gunsight, pen: Bounds | null) => (p: Vec2): Spot | null => {
  const at = openNear(level, fitOf(a.kind), { ...p, y: groundAt(level, p) }, 0.8), tall = eyeOver(a.kind)
  if (at === null || shutIn(level, at) !== shutIn(level, a.at) || (pen !== null && !within(at, pen))) return null
  return [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].some(([x, z]) => view.sees({ x: at.x + x!, z: at.z + z!, y: at.y }, tall)) ? null : at
}

type Place = { readonly at: Spot; readonly side: boolean }
/** `faces`: how he looks; `shown`: the other of the two lets itself be seen there. Places for one of them out of the gun's sight, the best first: two on a side none fell on and none of the others takes, then the two nearest to where it stands; and where there is none, the dark. */
export function placesFor(level: BreachLevel, a: Actor, gun: Spot, dead: readonly Vec2[], others: readonly Spot[], pen: Bounds | null, waits: boolean, faces?: number, shown = false): readonly Place[] {
  const view = sightFrom(level, gun), mid = midOf(level, gun, pen), walk = walkFrom(level, a, mid)
  const unseen = outOfSight(level, a, view, pen)
  // What keeps it from one keeps it from those beside that.
  const best = (all: { at: Spot; score: number }[], side: boolean, most = 2, apart = 7): Place[] => {
    const out: Place[] = []
    for (const { at } of all.sort((x, y) => y.score - x.score)) if (out.length < most && out.every((o) => distance(o.at, at) > apart)) out.push({ at, side })
    return out
  }
  const round: { at: Spot; score: number }[] = [], fell = dead.map((d) => yawOf(gun, d)), taken = others.map((o) => yawOf(gun, o))
  // One that will only wait keeps farther off: eight metres from a raised gun is no place to look round a corner from.
  for (const metres of waits ? G.postMetres.filter((x) => x >= G.waitsMetres) : G.postMetres) for (let k = 0; k < 24; k++) {
    const at = unseen(off(mid, (k * Math.PI) / 12, metres))
    if (at === null || distance(at, gun) < G.postMetres[0]! - 1 || walk(at) > G.walkMetres) continue
    const yaw = yawOf(gun, at), away = Math.min(Math.PI, ...fell.map((f) => between(f, yaw))), apart = Math.min(Math.PI, ...taken.map((o) => between(o, yaw)))
    // Not both by one new side either: he shot them there one after the other (24 standing nights, 2026-12-24: four and more from one place 7 times, and once without).
    if (away < G.awayDegrees * DEGREES || apart < G.apartDegrees * DEGREES) continue
    round.push({ at, score: 4 * Math.min(away, 2.1) + 3 * Math.min(apart, 2) + (faces === undefined ? 0 : 2 * Math.min(between(yaw, faces), 2.4)) - 0.35 * distance(a.at, at) - 0.4 * Math.abs(metres - 10) })
  }
  const near: { at: Spot; score: number }[] = []
  for (const metres of [0, 3, 6, 9, 13]) for (let k = 0; k < (metres === 0 ? 1 : 16); k++) {
    const at = unseen(off(a.at, (k * Math.PI) / 8, metres))
    if (at !== null && distance(at, gun) > G.peekMetres && !others.some((o) => distance(o, at) < 2)) near.push({ at, score: 0.3 * distance(at, gun) - distance(a.at, at) })
  }
  // Nothing there to be behind: back into the dark, in its pen the far end of that.
  const far: { at: Spot; score: number }[] = [], bearing = yawOf(gun, a.at)
  for (const p of pen !== null ? [pen.min, pen.max, { x: pen.min.x, z: pen.max.z }, { x: pen.max.x, z: pen.min.z }] : [0, 0.5, -0.5, 1, -1, 1.5, -1.5].map((by) => off(gun, bearing + by, G.farMetres))) {
    const at = near.length > 0 ? null : openNear(level, fitOf(a.kind), { ...p, y: groundAt(level, p) }, 5)
    if (at !== null && (pen === null || within(at, pen))) far.push({ at, score: Math.min(G.farMetres, distance(at, gun)) - 0.5 * distance(a.at, at) })
  }
  // While he has the other before him, by his side or not at all: with two tried it went back into the dark behind that one, and came from where he looked, 28 times in 38 (R374, 2026-12-25).
  if (faces !== undefined && shown) {
    const beside = round.filter(({ at }) => between(yawOf(gun, at), faces) > G.besideDegrees * DEGREES)
    return [...best(beside, true, 6, 4), ...best(round, true), ...best(near, false), ...best(far, false)]
  }
  return [...best(round, true), ...best(near, false), ...best(far, false)]
}

/** The way home from that gun: out of its sight and off from it first, and from there round it. Empty: by any way. */
export function homeRound(level: BreachLevel, a: Actor, to: Spot, gun: Spot, pen: Bounds | null): readonly Spot[] {
  const view = sightFrom(level, gun), home = quietWay(level, a, to, view, gun, [])
  if (home !== null && home.shown <= G.nearMetres) return home.way.at.slice(1)
  if (distance(a.at, gun) >= G.farMetres - 4) return []
  let best: { readonly way: Way; readonly shown: number } | null = null
  for (const by of [0, 0.6, -0.6]) {
    const p = off(gun, yawOf(gun, a.at) + by, G.farMetres), at = openNear(level, fitOf(a.kind), { ...p, y: groundAt(level, p) }, 5)
    const found = at === null || shutIn(level, at) !== shutIn(level, a.at) || (pen !== null && !within(at, pen)) ? null : quietWay(level, a, at, view, gun, [])
    if (found !== null && (best === null || found.shown < best.shown)) best = found
    if (best !== null && best.shown < 1) break
  }
  return best?.way.at.slice(1) ?? []
}

// ---------------------------------------------------------------- what they think

export interface ShyNow {
  readonly tick: Tick
  readonly pair: readonly Actor[]
  readonly actors: readonly Actor[]
  readonly pen: Bounds | null
  /** Where he is by what one of them has just seen or heard of him; null: nothing. */
  readonly had: Spot | null
  readonly say: (a: Actor, what: Extract<BreachEvent, { kind: 'prowl' }>['what']) => void
}

/** One tick of a pair that knows that gun. 'comes', 'searches', 'givesUp': it is done with it, and goes on so. */
export function thinkShy(level: BreachLevel, m: PairMind, now: ShyNow): PairMind | 'searches' | 'givesUp' {
  const { tick, pair, actors, pen, had, say } = now, g = m.gun!, age = (tick as number) - (m.since as number)
  if (m.until !== undefined && tick >= m.until) return 'givesUp'
  if (g.both !== undefined) {
    if ((g.both as number) - (tick as number) === ticks(G.comesSeconds) - ticks(G.answersSeconds) && pair[1] !== undefined) say(pair[1], 'contact')
    if (tick < g.both) return m
    // At the place, and he is not there: they look for him from there.
    return pair.some((a) => distance(a.at, g.at) <= 2) || (tick as number) - (g.both as number) > ticks(8) ? 'searches' : m
  }
  if (had !== null && distance(had, g.at) > G.movedMetres && (tick as number) - (g.asked as number) >= ticks(G.againSeconds)) return { ...m, sensed: had, gun: { at: had, asked: tick, posts: [], tries: 0 } }
  const but = (more: Partial<typeof g>): PairMind => ({ ...m, gun: { ...g, ...more } })
  // One thing is worked out in a tick: his sight, the ground about him, then a way for each.
  const next = pair.find((a) => !g.posts.some((p) => p.actor === a.id)), begun = (tick as number) - (g.asked as number)
  if (begun === 1) sightFrom(level, g.at)
  if (begun === 2) walkFrom(level, pair[0]!, midOf(level, g.at, pen))
  if (next !== undefined) {
    if (begun < 3 || (g.quick !== true && age < ticks(G.staresSeconds))) return m
    const dead = deadAbout(actors, g.at), place = placesFor(level, next, g.at, dead, g.posts.filter((p) => pair.some((a) => a.id === p.actor)).map((p) => p.at), pen, pair.length < 2 || dead.length >= G.deadEnough)[g.tries]
    if (place === undefined) return 'givesUp'
    const found = quietWay(level, next, place.at, sightFrom(level, g.at), g.at, dead)
    if (found === null || (place.side && (found.wrong || found.shown > G.shownMetres || found.way.metres > G.roundMetres))) return but({ tries: g.tries + 1 })
    return but({ tries: 0, posts: [...g.posts, { actor: next.id, at: place.at, ...(place.side ? { side: true as const } : {}), way: found.way.at.slice(1), since: tick }] })
  }
  if (g.comes === undefined) return but({ comes: pair.length > 1 && g.posts.every((p) => p.side === true) && deadAbout(actors, g.at).length < G.deadEnough && shutIn(level, pair[0]!.at) === shutIn(level, g.at) && (pen === null || within(g.at, pen)) })
  const lying = pair.filter((a) => a.prowl?.stage === LIES)
  if (g.comes && pair.length > 1) {
    // Both in place, or not at all: the first calls, the other answers, and they come.
    if (deadAbout(actors, g.at).length >= G.deadEnough) return but({ comes: false })
    if (lying.length === pair.length) {
      say(pair[0]!, 'contact')
      return but({ both: after(tick, G.comesSeconds) })
    }
    return lying.some((a) => (tick as number) - (a.prowl!.since as number) > ticks(G.patienceSeconds)) ? 'givesUp' : m
  }
  // It has looked round its corner, and he is not there: he has gone, and it looks for him from where he was.
  const looked = pair.find((a) => a.prowl?.stage === PEEKS && a.prowl.until === tick)
  if (g.lain !== undefined && looked !== undefined && distance(looked.at, g.at) < PROWLERS.eyes.standMetres - 2 && ((m.hadYou ?? -1) as number) < (looked.prowl!.since as number) && empty(level, looked, g.at)) return 'searches'
  if (g.lain === undefined) return lying.length < pair.length ? m : but({ lain: tick, ...(deadAbout(actors, g.at).length >= G.deadEnough ? { still: true as const } : {}) })
  return (tick as number) - (g.lain as number) >= ticks(G.waitsSeconds) ? 'givesUp' : m
}

// ---------------------------------------------------------------- what each does

/** A way's end counts as reached this near it (prowl.ts `down`). */
const ARRIVES = 0.35
/** As prowl.ts has it: what it was about as it hunted him is over. */
const inMode = (a: Actor, prowl: Prowling): Actor => {
  const { shown: _s, struck: _t, sensedAt: _a, searchAt: _b, sent: _c, ...rest } = a
  return { ...rest, mode: 'prowl', timer: 0, prowl }
}

/** Whether whoever stands where the gun fired has its head in his sight. */
const inSight = (level: BreachLevel, a: Pick<Actor, 'at' | 'feet' | 'kind'>, gun: Spot): boolean => clear(level, { x: gun.x, z: gun.z, y: gun.y + PLAYER.eyeHeight }, eyeOf(level, a))

/** Whether it has that place wholly before its eyes, a step to every side of it: he had shifted half a step, and it took him for gone. */
export const empty = (level: BreachLevel, a: Actor, gun: Spot): boolean => [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].every(([x, z]) => inSight(level, a, { x: gun.x + x!, z: gun.z + z!, y: gun.y }))

/** The nearest place to where it lies from which it has that place before its eyes, a step or three off. */
function edgeOf(level: BreachLevel, a: Actor, gun: Spot): Spot | null {
  const from = spotOf(level, a)
  /** Its head in his sight there, and a little to spare. */
  const shows = (p: Vec2): boolean => inSight(level, { at: p, feet: groundAt(level, p) - 0.2, kind: a.kind }, gun)
  for (const metres of [0.8, 1.4, 2, 2.8, 3.6]) for (let k = 0; k < 16; k++) {
    const yaw = yawOf(a.at, gun) + (k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 8), p = off(a.at, yaw, metres + ARRIVES), at = { ...p, y: groundAt(level, p) }
    if (shows(off(a.at, yaw, metres)) && shows(p) && walksStraight(netOf(level), HUNTER(a.kind), from, at)) return at
  }
  return null
}

/** Off across his gun's sight and away from it, by the side of its own that is open. */
function dash(level: BreachLevel, a: Actor, gun: Spot): readonly Spot[] {
  const yaw = yawOf(gun, a.at), hand = (a.id as number) % 2 === 0 ? 1 : -1
  for (const by of [1.1 * hand, -1.1 * hand, 0.5 * hand, -0.5 * hand, 0]) {
    const p = off(a.at, yaw + by, 8), at = { ...p, y: groundAt(level, p) }
    if (walksStraight(netOf(level), HUNTER(a.kind), spotOf(level, a), at)) return [at]
  }
  return []
}

/** How fast it goes now, for its steps as they are heard. */
export const shyPace = (m: PairMind, a: Actor, tick: Tick): number => (m.gun?.both !== undefined && tick >= m.gun.both ? G.comesPace : a.prowl?.does === 'runs' ? G.dashPace : a.prowl?.stage === TO_EDGE ? G.peekPace : goesAt(m, a))
/** Out of his sight: one that has to be there before him makes haste (R372), and is heard for it. */
const goesAt = ({ gun }: PairMind, a: Actor): number => (gun?.plan !== undefined && distance(a.at, gun.at) > G.postMetres[1]! ? LEARNS.lair.pace : G.roundPace)

/** One tick of one of a pair that knows that gun; `walk` takes it a step down a way (prowl.ts `down`), `turn` turns it. */
export function shyOn(level: BreachLevel, a: Actor, mind: PairMind, tick: Tick, walk: (a: Actor, way: readonly Spot[], pace: number) => { readonly a: Actor; readonly way: readonly Spot[] }, turn: (from: number, to: number) => number): Actor {
  const g = mind.gun!, post = g.posts.find((p) => p.actor === a.id), was = a.prowl, toward = (x: Actor): Actor => ({ ...x, facing: turn(x.facing, yawOf(x.at, g.at)) })
  const doing = (does: Prowling['does'], rest: Omit<Prowling, 'does' | 'since'>): Prowling => ({ does, since: was?.does === does && was.stage === rest.stage ? was.since : tick, ...rest })
  // The one he looks at stays where he sees it, a beat longer than the one that is on its way (R372).
  const starts = g.both === undefined ? undefined : g.shows === a.id ? after(g.both, 1.5) : g.both
  if (starts !== undefined && tick >= starts) {
    const way = tick === starts || was?.way === undefined || was.way.length === 0 ? (wayBetween(level, HUNTER(a.kind), spotOf(level, a), g.at, 3000)?.at.slice(1) ?? []) : was.way
    const on = walk(a, way, G.comesPace)
    return on.way.length === 0 ? inMode(toward(on.a), doing('looks', { stage: GOES })) : inMode(on.a, doing('runs', { stage: GOES, way: on.way }))
  }
  // R375: one that had seen that gun before is off to its side, or the other, in the same moment, while the pair thinks where to.
  if (post === undefined && g.quick === true) {
    const way = was?.stage === GOES && was.does === 'runs' && was.way !== undefined ? was.way : dash(level, a, g.at)
    const on = walk(a, way, G.dashPace)
    if (way.length > 0) return inMode(on.a, doing('runs', { stage: GOES, way: on.way }))
  }
  // It has seen the other fall: a beat of staring.
  if (post === undefined) return inMode(toward(a), doing('looks', { stage: STOPS }))
  const now: Prowling = post.since === tick || was === undefined ? { does: 'goes', since: tick, stage: GOES, way: post.way } : was, edge = now.spots?.[0]?.at
  const kept = now.way === undefined ? {} : { way: now.way }, peeks = (): Prowling | null => {
    const at = edgeOf(level, a, g.at)
    return at === null ? null : { does: 'goes', since: tick, stage: TO_EDGE, ...kept, spots: [{ at, toward: g.at }] }
  }
  switch (now.stage) {
    case STOPS:
      return inMode(toward(a), now.until !== undefined && tick < now.until ? now : (peeks() ?? { does: 'goes', since: tick, stage: GOES, ...kept, spots: [] }))
    case TO_EDGE: {
      const on = walk(a, edge === undefined ? [] : [edge], G.peekPace)
      return on.way.length > 0 && (tick as number) - (now.since as number) < ticks(3) ? inMode(on.a, now) : inMode(on.a, { does: 'looks', since: tick, stage: PEEKS, until: after(tick, g.shows === a.id ? LEARNS.shows.seconds : G.peeksSeconds), ...kept })
    }
    case PEEKS:
      if (tick < now.until!) return inMode(toward(a), now)
      return inMode(a, { does: 'goes', since: tick, stage: GOES, way: (now.way?.length ?? 0) > 0 ? now.way! : [post.at], spots: [] })
    case LIES: {
      const into = g.lain === undefined ? 0 : (tick as number) - (g.lain as number) + (a.id as number) * 11
      // Not nearer than that; and not where two lie dead: there it only listens.
      // R372: the one that is to be seen is, again and again; one that lies where he has to pass is not.
      if (g.shows === a.id ? (tick as number) - (now.since as number) >= ticks(LEARNS.shows.everySeconds) : g.plan === undefined && into > 0 && into % ticks(G.peeksEverySeconds) === 0 && into <= G.peeks * ticks(G.peeksEverySeconds) && distance(a.at, g.at) >= G.peekMetres && g.still !== true) {
        const to = peeks()
        if (to !== null) return inMode(a, to)
      }
      return inMode(toward(a), now)
    }
    default: {
      const here = spotOf(level, a), seen = inSight(level, a, g.at), fresh = now.spots === undefined || now.spots.length > 0
      // Gone out of his sight: it stops there, and looks back once.
      if (!seen && g.quick !== true && edge !== undefined && (now.way?.length ?? 0) > 0 && distance(here, g.at) > G.peekMetres && (g.plan === undefined || g.shows === a.id)) return inMode(toward(a), { does: 'looks', since: tick, stage: STOPS, until: after(tick, G.stopsSeconds), ...kept })
      // Once it runs it runs on a little, and does not change its step at every post it passes behind.
      const runs = seen || (now.does === 'runs' && (tick as number) - (now.since as number) < ticks(0.7))
      const on = walk(a, now.way ?? [], runs ? G.dashPace : goesAt(mind, a))
      if (on.way.length === 0) return inMode(on.a, { does: g.plan === undefined || g.shows === a.id ? 'guards' : 'lies', since: tick, stage: LIES })
      return inMode(on.a, doing(runs ? 'runs' : 'goes', { stage: GOES, way: on.way, ...(seen && fresh ? { spots: [{ at: here, toward: g.at }] } : now.spots === undefined ? {} : { spots: now.spots }) }))
    }
  }
}
