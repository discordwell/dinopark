/**
 * Unit `breach-animals`. R372 (2026-12-25, PROWLERS.learns): what they do that know his gun. The owner: "They'll retreat quickly", "they're not eager to get into a fight and would
 * prefer easy prey". Until then each walked up to him and barked, and he shot it: "from about 26:00 I was more a hunter than a hunted man, as long as I heard them first"
 * (far-5, some 25 dead). Once he has shot some of theirs none does that any more. One that is sure of him goes out of his sight, and they lie where he has to pass, or, where he
 * stands, one lets itself be seen while the other comes by his side; and they are on him as he looks away, has his gun open, or runs. They say nothing of it, and still each step,
 * breath and growl of it is where it is. Built on what a pair does that saw one fall (gunshy.ts): `liesForHim` begins it, `thinkLearned` takes it on, `shyOn` moves each of them.
 */
import type { Actor, BreachState, Learned, PlayerState } from '../../../contract/breach.ts'
import type { Tick } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { HandsState } from '../../../contract/ownHands.ts'
import type { PairMind } from '../../../contract/prowl.ts'
import { PROWLERS } from '../../data/prowl.ts'
import { TICK_HZ } from '../../data/scale.ts'
import * as exact from '../../geom/exactMath.ts'
import { add, distance, scale, sub, type Bounds, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { clear, eyeOf, eyeOver, yourEye } from '../../ground/sight.ts'
import { fitOf, openNear, PERSON, shutIn, wayBetween } from '../../ground/ways.ts'
import { groundAt, spotOf } from '../../ground/world.ts'
import { tickOf } from '../../ids.ts'
import { metresOf, offLine, pointAlong } from '../../journey/roadLine.ts'
import { within, onFoot } from '../roomPlace.ts'
import { deadAbout, empty, goesShy, outOfSight, placesFor, quietWay, sightFrom, STAGE, type ShyNow } from './gunshy.ts'
import { yawOf } from './prowlRounds.ts'
import { underGround } from '../aloft.ts'

const L = PROWLERS.learns, G = PROWLERS.gun
const DEGREES = Math.PI / 180
const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)
const after = (t: Tick, seconds: number): Tick => tickOf((t as number) + ticks(seconds))
const between = (a: number, b: number): number => Math.abs(exact.atan2(exact.sin(a - b), exact.cos(a - b)))

/** What they have learnt of his guns by now: each that fell counts for half as much after every `L.halves` minutes, so that who goes back to hiding finds them again as they were. */
function learntBy(h: Pick<HandsState, 'fell' | 'fellAt'>, tick: Tick): number {
  let halves = ((tick as number) - ((h.fellAt ?? tick) as number)) / (L.halves * 60 * TICK_HZ), left = h.fell ?? 0
  for (; halves >= 1 && left > 0.01; halves--) left /= 2
  return left * (1 - Math.max(0, Math.min(1, halves)) / 2)
}
/** The hands with so many more of theirs fallen to them. */
export const taught = (h: HandsState, fell: number, tick: Tick): HandsState => ({ ...h, fell: learntBy(h, tick) + fell, fellAt: tick })

/** Whether so many of theirs lie by his gun that the rest know it. */
export const knowTheGun = (b: Pick<BreachState, 'armed' | 'hands' | 'tick'>): boolean => b.armed && b.hands?.fell !== undefined && learntBy(b.hands, b.tick) >= L.after

/** Whether something of theirs has fallen to it lately: fewer than have them know it, enough for the second of two not to stand before it (ducks.ts). */
export const haveSeenIt = (b: Pick<BreachState, 'armed' | 'hands' | 'tick'>): boolean => b.armed && b.hands?.fell !== undefined && learntBy(b.hands, b.tick) >= L.ducks.after

/** What they go by that know it; undefined: they do not. `lit`: whether a place stands in a lamp's light. */
export function learnedOf(level: BreachLevel, b: BreachState, lit: Learned['lit']): Learned | undefined {
  if (!knowTheGun(b)) return undefined
  const h = b.hands!
  return { busy: h.open > 0.2 || h.binding !== undefined || h.arm !== undefined || h.swap !== undefined, lit, ways: () => comesByHere(level, b) }
}

/** Where whoever goes through this ground comes by from here: along the road, or to the pens a hall is entered by, and once that is done to the gate. */
export function comesByHere(level: BreachLevel, b: BreachState): readonly Vec2[] {
  const you = b.player.at
  if (level.road !== undefined) return level.road.lines.flatMap((l) => { const at = offLine(l, you); return at.d > 14 ? [] : [30, -30].map((m) => pointAlong(l, Math.max(0, Math.min(metresOf(l), at.along + m))).at) })
  const left = (level.rooms ?? []).flatMap((r, z) => (b.rooms?.zones[z]?.thrownAt === undefined ? r.pens.map((h) => (h.fence === 'broken' ? h.gate.inside : onFoot(h).outside)) : []))
  return left.length > 0 || level.way === undefined ? left : [level.way.town.at]
}

/** One of a pair that knows his gun is sure of him, or has heard it, at `from`: they go out of his sight, and about him. */
export function liesForHim(tick: Tick, m: PairMind, pair: readonly Actor[], from: Spot, you: PlayerState, stands: boolean): PairMind {
  const shy = goesShy(tick, m, from), off = (a: Actor): number => between(you.yaw, yawOf(you.at, a.at))
  // Raptors by two: the one he has before him anyway is the one he sees. The crested ones only wait.
  const shows = pair.length > 1 && pair[0]!.kind === 'velociraptor' ? [...pair].sort((a, b) => off(a) - off(b) || a.id - b.id)[0]!.id : undefined
  return { ...shy, ...(m.heading === undefined ? {} : { heading: m.heading }), gun: { ...shy.gun!, plan: shows !== undefined && stands ? 'sides' : 'waits', ...(shows === undefined ? {} : { shows }) } }
}

// ---------------------------------------------------------------- where to

type Place = { readonly at: Spot; readonly side: boolean; readonly within?: number }

/** Behind what he has to pass, on his way: a place to either side of it that he does not see into before he is all but there. The best first. */
function lairsFor(level: BreachLevel, a: Actor, him: Spot, goes: number, ways: readonly Vec2[], others: readonly Spot[], lit: Learned['lit'], pen: Bounds | null): readonly Place[] {
  const W = L.lair, ahead = ways.filter((p) => distance(p, him) > 6 && between(yawOf(him, p), goes) < 75 * DEGREES).sort((p, q) => distance(p, him) - distance(q, him))[0]
  const out = add(him, { x: -exact.sin(goes) * 24, z: -exact.cos(goes) * 24 }), to = openNear(level, 'person', ahead === undefined ? { ...out, y: groundAt(level, out) } : { ...ahead, y: groundAt(level, ahead) }, 4)
  const way = to === null ? null : wayBetween(level, PERSON, him, to, 5000)
  if (way === null) return []
  // His way, a point a metre.
  const line: Spot[] = [him]
  for (let k = 1; k < way.at.length && line.length <= W.metres[1]!; k++) {
    const [p, q] = [way.at[k - 1]!, way.at[k]!], n = Math.max(1, Math.round(distance(p, q)))
    for (let i = 1; i <= n; i++) line.push({ x: p.x + ((q.x - p.x) * i) / n, z: p.z + ((q.z - p.z) * i) / n, y: p.y + ((q.y - p.y) * i) / n })
  }
  const own = shutIn(level, a.at), all: { at: Spot; score: number; within: number }[] = []
  for (let s = W.metres[0]!; s < Math.min(line.length - 1, W.metres[1]!); s += 1) {
    const p = line[s]!, step = sub(line[s + 1]!, line[s - 1]!), l = Math.max(1e-6, exact.hypot2(step.x, step.z)), u = scale(step, 1 / l)
    for (const metres of W.offMetres) for (const hand of [1, -1]) {
      const by = add(p, { x: -u.z * hand * metres, z: u.x * hand * metres }), at = openNear(level, fitOf(a.kind), { ...by, y: groundAt(level, by) }, 0.6)
      if (at === null || shutIn(level, at) !== own || (pen !== null && !within(at, pen)) || others.some((o) => distance(o, at) < W.apart) || all.some((o) => distance(o.at, at) < 1)) continue
      const head = { ...at, y: at.y + eyeOver(a.kind) * 0.85 }, sees = (k: number): boolean => clear(level, { ...line[k]!, y: line[k]!.y + PROWLERS.eyes.you.stand }, head)
      if ([0, 0.35, 0.7, 1].some((share) => sees(Math.max(0, Math.round((s - W.hidden) * share)))) || lit(at)) continue
      all.push({ at, within: s / W.his, score: -0.2 * Math.abs(s - 15) - 0.25 * metres - 0.04 * distance(a.at, at) })
    }
  }
  const best: Place[] = []
  for (const { at, within: seconds } of all.sort((x, y) => y.score - x.score)) if (best.length < 4 && best.every((o) => distance(o.at, at) > W.apart)) best.push({ at, side: true, within: seconds })
  return best
}

/** Where the one that lets itself be seen looks round something: out of his sight, before him, near where it is. */
function showsFrom(level: BreachLevel, a: Actor, him: Spot, faces: number, pen: Bounds | null): readonly Place[] {
  const hidden = outOfSight(level, a, sightFrom(level, him), pen), [least, most] = L.shows.metres, all: { at: Spot; score: number }[] = []
  const look = (from: Vec2, by: number, metres: number): void => {
    const at = hidden({ x: from.x - exact.sin(by) * metres, z: from.z - exact.cos(by) * metres })
    if (at !== null && distance(at, him) >= least! && distance(at, him) <= most!) all.push({ at, score: -distance(a.at, at) - 6 * between(faces, yawOf(him, at)) })
  }
  for (const metres of [0, 3, 6, 9, 13]) for (let k = 0; k < (metres === 0 ? 1 : 16); k++) look(a.at, (k * Math.PI) / 8, metres)
  // From farther off it comes to where he looks.
  if (distance(a.at, him) > most!) for (const metres of [12, 16, 20]) for (const by of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) look(him, faces + by, metres)
  return all.sort((x, y) => y.score - x.score).slice(0, 3).map(({ at }) => ({ at, side: false }))
}

// ---------------------------------------------------------------- what they think

export interface LearnedNow extends ShyNow {
  readonly you: PlayerState
  /** He has not gone two steps in as many seconds. */
  readonly stands: boolean
  readonly learned: Learned
}

/** One tick of a pair that knows his gun, about him. `comes`: that one is on him now. */
export function thinkLearned(level: BreachLevel, m: PairMind, now: LearnedNow): PairMind | 'searches' | 'givesUp' | { readonly comes: Actor } {
  const { tick, pair, actors, pen, had, say, you, learned } = now, g = m.gun!, S = L.shows, since = (t: Tick): number => (tick as number) - (t as number)
  if (m.until !== undefined && tick >= m.until) return 'givesUp'
  if (g.both !== undefined) return tick < g.both || (!pair.some((a) => distance(a.at, g.at) <= 2) && since(g.both) <= ticks(8)) ? m : 'searches'
  const flank = pair.filter((a) => a.id !== g.shows), shows = pair.find((a) => a.id === g.shows), there = (a: Actor): boolean => a.prowl?.stage !== undefined && a.prowl.stage >= STAGE.toEdge
  const fresh = m.hadYou !== undefined && since(m.hadYou) <= ticks(L.freshSeconds)
  /** It is his back or his side, or he has his hands full, or runs. */
  const bare = (a: Actor): boolean => learned.busy || you.stance === 'sprint' || between(you.yaw, yawOf(you.at, a.at)) > L.backDegrees * DEGREES
  if (fresh) for (const a of flank) if (there(a) && (distance(a.at, you.at) <= L.springsMetres || (distance(a.at, you.at) <= L.opensMetres && bare(a)))) return { comes: a }
  // The click of a gun taken open, cloth torn: that near it hears what his hands are at.
  if (learned.busy && !underGround(level, you) && you.inside === null) for (const a of flank) if (there(a) && distance(a.at, you.at) <= L.opensMetres) return { comes: a }
  const lair = g.posts.find((p) => p.actor !== g.shows)
  // He has come round to where he has it before him: it does not lie there to be shot at.
  const bared = had !== null && m.sure >= 0.95 && flank.some((a) => there(a) && distance(a.at, you.at) > L.springsMetres && !bare(a) && clear(level, yourEye(level, you), eyeOf(level, a)))
  if (had !== null && (bared || distance(had, g.at) > G.movedMetres) && since(g.asked) >= ticks(G.againSeconds) && (bared || lair === undefined || distance(had, lair.at) > L.lair.leftMetres || (g.plan === 'sides' && distance(had, g.at) > 2 * G.movedMetres)))
    return { ...m, sensed: had, gun: { at: had, asked: tick, posts: [], tries: 0, plan: g.shows !== undefined && now.stands ? 'sides' : 'waits', ...(g.shows === undefined ? {} : { shows: g.shows }) } }
  const but = (more: Partial<typeof g>): PairMind => ({ ...m, gun: { ...g, ...more } })
  // One thing is worked out in a tick: his sight, places for one of them, then a way to each.
  const next = [...flank, ...(shows === undefined ? [] : [shows])].find((a) => !g.posts.some((p) => p.actor === a.id))
  if (next !== undefined) {
    if (since(g.asked) === 0) return m
    const view = sightFrom(level, g.at), taken = g.posts.map((p) => p.at), dead = deadAbout(actors, g.at)
    if (since(g.asked) === 1) return m
    if (g.places === undefined) {
      const goes = m.heading === undefined || g.plan === 'sides' ? you.yaw : exact.atan2(-m.heading.x, -m.heading.z)
      const lairs = g.plan === 'waits' && next.id !== g.shows ? lairsFor(level, next, g.at, goes, learned.ways(), taken, learned.lit, pen) : []
      return but({ tries: 0, places: next.id === g.shows ? showsFrom(level, next, g.at, you.yaw, pen) : [...lairs, ...placesFor(level, next, g.at, dead, taken, pen, flank.length < 2 && shows === undefined, you.yaw, g.plan === 'sides')] })
    }
    const { places, ...rest } = g, place = places[g.tries], taking = (post: Omit<(typeof g.posts)[number], 'actor' | 'since'>): PairMind => ({ ...m, gun: { ...rest, tries: 0, posts: [...g.posts, { actor: next.id, since: tick, ...post }] } })
    // Nowhere to lie: the one that shows itself stays as it is; else it comes on as ever, from so near, or looks for him.
    if (place === undefined) return next.id === g.shows || g.posts.length > 0 ? taking({ at: spotOf(level, next), way: [] }) : distance(next.at, you.at) <= PROWLERS.eyes.standMetres && fresh ? { comes: next } : 'searches'
    const round = g.plan === 'sides' && next.id !== g.shows, found = quietWay(level, next, place.at, view, g.at, dead, round ? you.yaw : undefined)
    if (found === null || found.wrong || found.shown > (round ? G.shownBesideMetres : G.shownMetres) || found.way.metres > G.roundMetres || (place.within !== undefined && found.way.metres / L.lair.pace > place.within)) return but({ tries: g.tries + 1 })
    return taking({ at: place.at, ...(place.side ? { side: true as const } : {}), way: found.way.at.slice(1) })
  }
  const first = flank[0]
  if (g.plan === 'sides' && shows !== undefined && first !== undefined) {
    // The one he looks at calls, and the other is on its way.
    if (first.prowl?.stage !== STAGE.lies || !there(shows)) return m
    const lies = since(first.prowl.since)
    if (lies < ticks(1) || !((fresh && bare(first)) || lies > ticks(S.patienceSeconds))) return m
    say(shows, 'contact')
    return but({ both: after(tick, S.callsSeconds) })
  }
  // It has looked round its corner, and he is not there: they look for him from where he was.
  const looked = pair.find((a) => a.prowl?.stage === STAGE.peeks && a.prowl.until === tick)
  if (g.lain !== undefined && looked !== undefined && !fresh && distance(looked.at, g.at) < PROWLERS.eyes.standMetres - 2 && empty(level, looked, g.at)) return 'searches'
  if (g.lain === undefined) return flank.every(there) ? but({ lain: tick }) : m
  // He did not come by: they are after him, and lie for him farther on. After so long at it they leave him, as any do.
  return since(g.lain) >= ticks(L.lair.waitsSeconds) && !fresh ? 'searches' : m
}

/** When one that fled from his gun is back. */
export const backAt = (tick: Tick, m: PairMind): Tick => { const [least, most] = L.back.seconds; return after(tick, least! + (((tick as number) * 7 + (m.pack as number) * 31) % 97) / 97 * (most! - least!)) }
