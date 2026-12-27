/**
 * Unit `breach-animals`. R431: the same ones come again. No hunter by night is a stranger (hisHunters.ts), so where he owns fewer than the night has places for, some places have nobody
 * (`ProwlLevel.open`), and those he has go on to them: a pair that is left behind, out of his sight and hearing for a while, takes a place that lies ahead of him and walks there, by a way there is, wide
 * of him, as fast as it can while he cannot hear it. It is one body all the while: it is in one place, it is there no sooner than it can be, it lies where it fell, and it limps with the round he put in it. What it has
 * had of him it has not forgotten (`PairMind.his`): one that was after him and lost him goes to look at the first thing it notices, and does not let it go with a sniff.
 *
 * And who comes over from the ground he was on last (journey/cameAlong.ts) and cannot be here yet is nowhere until then, and at no place that he sees or hears as it comes.
 */
import type { Actor, BreachState } from '../../../contract/breach.ts'
import type { PackId, Tick } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { PairMind, ProwlRound } from '../../../contract/prowl.ts'
import { AGAIN, PROWLERS } from '../../data/prowl.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { PASSES } from '../../data/stirs.ts'
import { distance, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { clear, eyeOf, yourEye } from '../../ground/sight.ts'
import { fitOf, HUNTER, wayBetween } from '../../ground/ways.ts'
import { spotOf } from '../../ground/world.ts'
import { tickOf } from '../../ids.ts'
import { metresOf, offLine, pointAlong } from '../../journey/roadLine.ts'
import { knowsHim } from './knowsHim.ts'
import { comesByHere } from './learned.ts'
import { isLone } from './lonely.ts'
import { nearestAlong, prowlStart, roundOf, startAlong } from './prowlRounds.ts'
import { spawnActors } from './spawn.ts'

const A = AGAIN
const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)
const after = (t: Tick, seconds: number): Tick => tickOf((t as number) + ticks(seconds))
const every = (tick: Tick, n: number, at: number): boolean => (tick as number) % n === at

/** Where he comes in to this ground: by the first gate of a road, by an area's own. */
export const comesInAt = (level: BreachLevel): Vec2 => level.road?.ends[0]!.at ?? level.way!.town.gate.at

/** One tick of it, after the animals have stepped. `level` with its `prowl`; a night whose hunters are made up for him never asks. */
export function stepAgain(level: BreachLevel, given: BreachState): BreachState {
  if (given.prowl === undefined || given.phase !== 'crossing' || given.opening !== null) return given
  let b = given
  if (every(b.tick, A.looks, 0)) b = { ...b, prowl: aboutHim(level, b) }
  // After the last siren none of them stays on this ground (R377).
  if (b.tide !== undefined) return b
  if (every(b.tick, A.looks, 7) && b.actors.some((a) => a.gone?.until !== undefined)) b = come(level, b)
  if (level.prowl?.open !== undefined && every(b.tick, A.sets * TICK_HZ, 11)) b = goesOn(level, b)
  return b
}

/** Whether what stands at `p`, `high` over the ground, could be seen by him, or heard. */
function near(level: BreachLevel, b: BreachState, p: Spot, metres: number): boolean {
  const you = b.player, d = distance(p, you.at)
  // Below the ground he hears what treads over him, and in a hut he sees nothing.
  if (you.underground !== null || you.inside !== null) return d <= A.below
  return d <= metres || (d <= A.sees && clear(level, yourEye(level, you), p))
}

/** Each pair's mind, with this tick for one that is about him. */
function aboutHim(level: BreachLevel, b: BreachState): readonly PairMind[] {
  return b.prowl!.map((m) => {
    const pair = b.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead')
    if (pair.length === 0) return m
    const knows = m.knows !== 'unaware' && m.knows !== 'givingUp' && m.knows !== 'guarding'
    return knows || pair.some((a) => near(level, b, eyeOf(level, a), A.hears)) ? { ...m, about: b.tick } : m
  })
}

// ---------------------------------------------------------------- places

/** Where whoever goes through this ground is bound for from here. */
function boundFor(level: BreachLevel, b: BreachState): readonly Vec2[] {
  if (level.road === undefined) return comesByHere(level, b)
  return level.road.lines.flatMap((l) => { const on = offLine(l, b.player.at); return on.d > A.offRoad ? [] : [pointAlong(l, Math.min(metresOf(l), on.along + A.ahead.road)).at] })
}

/** How little a place lies ahead of him: the metres it is out of his way, and how much nearer or farther off it is than is best. */
function off(place: Vec2, you: Vec2, bound: readonly Vec2[]): number {
  const d = distance(place, you), out = bound.length === 0 ? 0 : Math.min(...bound.map((to) => d + distance(place, to) - distance(you, to)))
  return out + Math.abs(d - A.ahead.best) * (d > A.ahead.best ? A.ahead.farther : 0.3)
}

/** The rounds one can take up, wide enough for `fit`, that no living pair has. */
function free(level: BreachLevel, b: BreachState, kind: Actor['kind']): readonly ProwlRound[] {
  const lives = new Set(b.actors.flatMap((a) => (a.pack !== null && (a.mode !== 'dead' || a.gone?.until !== undefined) ? [a.pack] : a.grazed?.away === undefined ? [] : [a.grazed.away.pack])))
  const taken = new Set(b.prowl!.flatMap((m) => (lives.has(m.pack) ? [m.on ?? m.pack] : []))), wide = fitOf(kind) === 'big'
  const own = level.prowl!.rounds.filter((r) => !wide || fitOf(level.packs.find((p) => p.id === r.pack)!.species) === 'big')
  return [...own, ...(level.prowl!.open ?? []).filter((r) => !wide || r.fit === 'big')].filter((r) => r.habit === 'rounds' && r.pen === undefined && !taken.has(r.pack))
}

// ---------------------------------------------------------------- on the same ground

/** Metres of `p` from the way `at`. */
const offWay = (at: readonly Vec2[], p: Vec2): number => offLine(at, p).d

/** Which of those he has left behind could set off now, and for which places, the best first. */
export function couldGo(level: BreachLevel, b: BreachState): { readonly left: readonly { readonly m: PairMind; readonly now: number }[]; readonly goes: readonly { readonly m: PairMind; readonly first: Actor; readonly round: ProwlRound; readonly cost: number }[] } {
  const you = b.player.at, bound = boundFor(level, b)
  const left = b.prowl!.flatMap((m) => {
    const pair = b.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead'), first = pair[0]
    // Calm, on its round or on its way back to it.
    if (first === undefined || (m.knows !== 'unaware' && m.knows !== 'givingUp') || first.prowl?.does === 'calls' || m.visits !== undefined || (b.tick as number) - ((m.about ?? 0) as number) < ticks(A.behind)) return []
    const round = roundOf(level, m)!
    return round.pen !== undefined || isLone(level, m.pack) || pair.some((a) => (a.standoff ?? 0) < 0 || a.busy !== undefined) ? []
      // Whose place lies near him already stays by it.
      : [{ m, first, now: distance(round.home, you) < A.ahead.least ? 0 : off(round.home, you, bound) }]
  })
  const goes = left.flatMap(({ m, first, now }) => free(level, b, first.kind).flatMap((round) => {
    const to = off(round.home, you, bound)
    return distance(round.home, you) < A.ahead.least || to + A.ahead.gain > now ? [] : [{ m, first, round, cost: to + distance(first.at, round.home) * 0.15 + (offWay([first.at, round.home], you) < A.wide ? 50 : 0) }]
  })).sort((p, q) => p.cost - q.cost || (p.m.pack as number) - (q.m.pack as number) || (p.round.pack as number) - (q.round.pack as number))
  return { left, goes }
}

/** A calm pair he has left behind sets off for a place ahead of him. One way is looked for at a time, and the next time another where that one had none. */
function goesOn(level: BreachLevel, b: BreachState): BreachState {
  const { goes } = couldGo(level, b), you = b.player.at
  const turn = goes[Math.floor((b.tick as number) / (A.sets * TICK_HZ)) % Math.max(1, Math.min(A.tries, goes.length))]
  if (turn === undefined) return b
  // Round him, and not by him.
  const by = (p: Vec2): number => (distance(p, you) < A.wide + 3 ? A.dear : 0)
  const { m, first, round } = turn, at = round.places[0]?.at ?? round.ring[0]!, way = wayBetween(level, HUNTER(first.kind, true), spotOf(level, first), at, A.looksFor, by)
  if (way === null || !way.there || offWay(way.at, you) < A.wide) return b
  const quick = Math.max(0, way.metres - PASSES.walksMetres) / PASSES.hurryPace, { stands: _s, sensed: _a, heading: _b, hadYou: _c, senser: _d, gun: _g, ...rest } = m
  const sent: PairMind = {
    ...rest, knows: 'unaware', ...(m.knows === 'unaware' ? {} : { since: b.tick }), on: round.pack, along: nearestAlong(round.ring, at), ...(hasLostHim(m) ? { wary: after(b.tick, A.waryMinutes * 60) } : {}),
    visits: { at, by: after(b.tick, quick + PASSES.walksMetres / PROWLERS.visits.pace + 20), stands: A.stands, hurries: after(b.tick, quick) },
  }
  // The way that was found is the one they take, both of them: looked for again from where each stands it led by him, or came to its end in a cutting (`PROWLERS.looksFor`).
  const goes_ = b.actors.map((a): Actor => (a.pack !== m.pack || a.mode === 'dead' ? a : { ...a, prowl: { does: 'walks', since: b.tick, way: [...way.at, at] } }))
  return { ...b, actors: goes_, prowl: b.prowl!.map((x) => (x.pack === m.pack ? sent : x)) }
}

/** Whether it has been after him tonight, and he got away. */
export const hasLostHim = (m: Pick<PairMind, 'his'>): boolean => (m.his?.times ?? 0) > 0 && !knowsHim(m)

// ---------------------------------------------------------------- from the ground before

/** Those that have had the time to come over from where he left them stand at their place now, or at another that he neither sees nor hears, if they could be there. */
function come(level: BreachLevel, given: BreachState): BreachState {
  let b = given
  const from = comesInAt(level)
  for (const m of given.prowl!) {
    const pair = b.actors.filter((a) => a.pack === m.pack && a.gone?.until !== undefined), until = Math.max(...pair.map((a) => a.gone!.until as number))
    if (pair.length === 0 || until > (b.tick as number)) continue
    const own = roundOf(level, m)!, kind = pair[0]!.kind, unseen = (r: ProwlRound): boolean => [r.home, ...r.places.map((p) => p.at)].every((p) => !near(level, b, { ...p, y: p.y + 1.5 }, A.comes))
    /** To a place farther on it is longer on its way. */
    const longer = (r: ProwlRound): number => ticks((Math.max(0, distance(r.home, from) - distance(own.home, from)) * A.winds) / PASSES.hurryPace)
    const bound = own.pen === undefined && !unseen(own) ? boundFor(level, b) : []
    const round = unseen(own) ? own : own.pen !== undefined ? undefined
      : [...free(level, b, kind)].map((r) => ({ r, to: off(r.home, b.player.at, bound) })).filter(({ r }) => until + longer(r) <= (b.tick as number) && unseen(r)).sort((p, q) => p.to - q.to || (p.r.pack as number) - (q.r.pack as number))[0]?.r
    if (round === undefined) continue
    b = standsAt(level, b, m.pack, pair, round, own)
  }
  return b
}

function standsAt(level: BreachLevel, b: BreachState, pack: PackId, pair: readonly Actor[], round: ProwlRound, own: ProwlRound): BreachState {
  const fresh = spawnActors(level), ids = pair.map((a) => a.id)
  const actors = b.actors.map((a): Actor => {
    const i = ids.indexOf(a.id)
    if (i < 0) return a
    return { ...fresh[a.id]!, ...(a.grazed === undefined ? {} : { grazed: a.grazed }), ...(round === own ? {} : { ...prowlStart(round, i), mode: 'prowl' as const }) }
  })
  return { ...b, actors, prowl: b.prowl!.map((m): PairMind => (m.pack !== pack ? m : { ...m, ...(round === own ? {} : { on: round.pack }), since: b.tick, along: round.habit === 'rounds' ? startAlong(round) : 0 })) }
}
