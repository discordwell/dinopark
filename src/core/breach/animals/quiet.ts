/**
 * Unit `breach-animals`. R215 (the coordinating session's, 2026-12-21, reversible; `QUIET_SENDS` in src/core/data/breach.ts;
 * notes/design/round-9/quiet.md): the quiet sends a pair. A night's own pairs feed where they fed; a player lost off the
 * short way walked past none of them for twenty minutes and heard nothing. Once nothing has been near you or awake to you
 * for `QUIET_SENDS.afterSeconds`, the sleeping pair with the shortest walk to you is roused (warning, as a shot rouses one: it
 * hisses where it stands), walks toward where you stood, searches `QUIET_SENDS.shortMetres` short of it and goes back to its
 * food. Everything after the rousing is the hunt's own rules (step.ts: a search, R59's sight, R81's warning first,
 * R182's growl before a bite).
 */
import type { Actor, ActorAttention, BreachState } from '../../../contract/breach.ts'
import type { PackId } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { JOB, QUIET_SENDS } from '../../data/breach.ts'
import { PROWLERS } from '../../data/prowl.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { distance, scale, sub, type Spot, type Vec2 } from '../../geom/vec2.ts'
import * as exact from '../../geom/exactMath.ts'
import { huntsBySight } from '../sight.ts'
import { holderOf } from '../roomPlace.ts'
import { costFrom, fieldTo, nextPoint, warmField } from '../way.ts'
import { bigOneNear } from './bigOneNight.ts'
import { knowTheGun } from './learned.ts'
import { comesBy, liesStill, passesBy, passesByStill } from './prowl.ts'
import { speedOf } from './spawn.ts'
import { sentHome } from './step.ts'
import { tickOf } from '../../ids.ts'
import { underGround } from '../aloft.ts'

/** The seconds of quiet after which a pair is sent on this night, 0 for never (`QUIET_SENDS.afterSeconds`). */
export const quietAfter = (level: Pick<BreachLevel, 'way'>): number => QUIET_SENDS.afterSeconds[level.way === undefined ? 'today' : 'map']

/**
 * Something that hunts you is heard or about: a hunter within `QUIET_SENDS.nearMetres` (eating, it is heard to there), anything
 * awake to you or searching, the big one coming. A plant-eater or a small one near is not: standing, or running off, it
 * is not heard (tools/play/quiet.ts: a gallimimus 9 to 48 m off held a lost player's quiet at bay for five silent minutes).
 * Nor is a hunter that lies in wait for him, or lay down where it lost him: he knows nothing of it, and stood 60 to 80 s in silence for it (24 nights, 2026-12-24).
 */
function minded(b: BreachState, nearMetres: number): boolean {
  if (bigOneNear(b)) return true
  return b.actors.some((a, id) => {
    if (a.mode === 'dead') return false
    if (a.mode === 'search' || (b.attention[id]?.state ?? 'ignoring') !== 'ignoring') return true
    return huntsBySight(a.kind) && distance(a.at, b.player.at) <= nearMetres && !liesStill(b, a)
  })
}

/** The sleeping pair with the shortest walk to you (`field`): every one of it feeding, ignoring you, not turned or busy, not a held pen's (lane/room). */
function sleepingNearest(level: BreachLevel, b: BreachState, field: Float32Array): { readonly pack: PackId; readonly from: Vec2; readonly walk: number } | null {
  const packs = new Map<PackId, Actor[]>()
  for (const a of b.actors) if (a.pack !== null && huntsBySight(a.kind)) packs.set(a.pack, [...(packs.get(a.pack) ?? []), a])
  let best: { pack: PackId; from: Vec2; walk: number } | null = null
  for (const [pack, members] of packs) {
    if (holderOf(level, pack) !== undefined) continue
    if (!members.every((a) => a.mode === 'feeding' && a.turned === undefined && a.busy === undefined && a.watches === undefined && (b.attention[a.id]?.state ?? 'ignoring') === 'ignoring')) continue
    for (const a of members) {
      const walk = costFrom(level, field, a.at)
      if (Number.isFinite(walk) && (best === null || walk < best.walk)) best = { pack, from: a.at, walk }
    }
  }
  return best
}

/** Where the way from `from` to you (down `field`) first comes within `short` metres of you: the pair comes the way it can walk, and stops there. */
function shortOfYou(level: BreachLevel, field: Float32Array, from: Vec2, you: Vec2, short: number): Vec2 {
  let at = from
  while (distance(at, you) > short) {
    const next = nextPoint(level, field, at, you, 1)
    if (distance(next, you) <= EPSILON || distance(next, at) <= EPSILON) return at
    at = next
  }
  return at
}

const EPSILON = 1e-6

/**
 * One tick of the quiet, after the animals and the jobs have stepped. Off for the night, the state is as given. The clock
 * stands still while you are in a station or below, in the opening or past the crossing, and starts again at a restart.
 */
/** `lit`: whether a place stands in a lamp's light, for a pair that is to be seen as it goes by (prowl.ts passesBy). */
export function stepQuiet(level: BreachLevel, b: BreachState, lit: (at: Spot) => boolean = () => false): BreachState {
  const V = PROWLERS.visits
  const after = Math.round((level.prowl !== undefined && quietAfter(level) > 0 ? V.afterSeconds : quietAfter(level)) * TICK_HZ)
  if (after <= 0) return b
  const tick = b.tick as number
  const was = b.quiet ?? { since: b.tick, sent: 0 }
  const since = Math.max(was.since as number, (b.wokeAt as number | undefined) ?? -Infinity)
  // R256: how long you have been about one place, above ground and out of a station; a new place, and it is counted again.
  const about = level.prowl === undefined || b.player.inside !== null || underGround(level, b.player) || b.opening !== null
    ? undefined
    : was.about !== undefined && distance(was.about.at, b.player.at) <= PROWLERS.linger.metres ? was.about : { at: b.player.at, since: b.tick }
  const walked = level.prowl === undefined ? undefined : was.walked === undefined || tick - was.walked.since >= 2 * V.overSeconds * TICK_HZ ? { at: b.player.at, since: b.tick } : was.walked
  const clock = (at: number, sent = was.sent): BreachState => ({ ...b, quiet: { since: tickOf(at), sent, ...(about === undefined ? {} : { about }), ...(walked === undefined ? {} : { walked }), ...(was.missed === undefined || sent !== was.sent ? {} : { missed: was.missed }) } })
  const missed = (s: BreachState): BreachState => ({ ...s, quiet: { ...s.quiet!, missed: (was.missed ?? 0) + 1 } })
  warmHome(level, b)
  if (b.player.inside !== null || underGround(level, b.player) || b.opening !== null || b.phase !== 'crossing') return clock(since + 1)
  // One place is not safe for ever: the nearest calm pair comes casting to it, heard on its feet all the way.
  if (about !== undefined && tick - about.since >= Math.round(PROWLERS.linger.seconds * TICK_HZ)) {
    const minds = comesBy(level, b, PROWLERS.linger.shortMetres, true, undefined, was.missed)
    const wait = minds === null ? QUIET_SENDS.againSeconds : PROWLERS.linger.againSeconds
    const again = { at: about.at, since: tickOf(tick - Math.round((PROWLERS.linger.seconds - wait) * TICK_HZ)) }
    return { ...b, quiet: { since: tickOf(tick), sent: was.sent, about: again, ...(minds === null ? { missed: (was.missed ?? 0) + 1 } : {}) }, ...(minds === null ? {} : { prowl: minds }) }
  }
  const walkNow = walked === undefined || tick - walked.since < TICK_HZ ? { x: 0, z: 0 } : scale(sub(b.player.at, walked.at), TICK_HZ / (tick - walked.since))
  const again = walked === undefined || knowTheGun(b) || (level.prowl?.open !== undefined && b.hands?.hurtOne === true) ? null : passesByStill(level, b, walkNow, lit)
  if (again !== null) return { ...clock(tick), prowl: again }
  if (minded(b, level.prowl === undefined ? QUIET_SENDS.nearMetres : V.nearMetres)) return clock(tick)
  // R231: under the prowl the pair that comes knows nothing of you: it comes by, unaware, and goes home (prowl.ts comesBy).
  if (walked !== undefined) {
    if (tick - since < after || tick - walked.since < V.overSeconds * TICK_HZ) return clock(since)
    const walk = scale(sub(b.player.at, walked.at), TICK_HZ / (tick - walked.since))
    // R372: those that know his gun do not walk by before it; they come to look for him.
    // R431: nor does one of so few stroll across the sights of a man who has shot one.
    const knows = knowTheGun(b) || (level.prowl?.open !== undefined && b.hands?.hurtOne === true)
    const minds = (knows ? null : passesBy(level, b, walk, lit, was.missed)) ?? comesBy(level, b, QUIET_SENDS.shortMetres[Math.min(was.sent, QUIET_SENDS.shortMetres.length - 1)] ?? 0, knows, walk, was.missed)
    return minds === null ? missed(clock(tick - after + Math.round(QUIET_SENDS.againSeconds * TICK_HZ))) : { ...clock(tick, was.sent + 1), prowl: minds }
  }
  if (tick - since < after - Math.round(QUIET_SENDS.aheadSeconds * TICK_HZ)) return clock(since)
  const toward = was.toward ?? b.player.at
  if (tick - since < after) {
    warmField(level, toward, 1, undefined, JOB.warmUnitsPerTick)
    return { ...b, quiet: { since: tickOf(since), sent: was.sent, toward } }
  }
  // One field for the choice, for where it stops and for its walk there: the way to where you stood, from everywhere.
  const field = fieldTo(level, toward, 1)
  const pair = sleepingNearest(level, b, field)
  if (pair === null) return clock(tick - after + Math.round(QUIET_SENDS.againSeconds * TICK_HZ))
  const short = QUIET_SENDS.shortMetres[Math.min(was.sent, QUIET_SENDS.shortMetres.length - 1)] ?? 0
  const spot = shortOfYou(level, field, pair.from, toward, short)
  const actors = b.actors.map((a): Actor => {
    if (a.pack !== pair.pack) return a
    const timer = QUIET_SENDS.searchSeconds + pair.walk / speedOf(a.kind)
    // `+ 0`: atan2's -0 is written 0 by JSON, and the state must round-trip (step.ts yawTo).
    return { ...a, mode: 'search', timer, searchAt: spot, sent: toward, facing: exact.atan2(-(spot.x - a.at.x), -(spot.z - a.at.z)) + 0 }
  })
  const attention = b.attention.map((att, id): ActorAttention => (b.actors[id]?.pack === pair.pack ? { state: 'warning', seconds: 0, by: 'shot', noticed: att?.noticed ?? 0 } : att))
  return { ...clock(tick, was.sent + 1), actors, attention }
}

/** While a pair it sent searches, the field of its way home is built a little a tick (`warmField`: invisible to the state). */
function warmHome(level: BreachLevel, b: BreachState): void {
  const out = b.actors.find((a) => a.sent !== undefined && a.mode === 'search')
  const pack = out === undefined ? undefined : level.packs.find((p) => p.id === out.pack)
  if (pack !== undefined) warmField(level, sentHome(level, pack), 1, undefined, JOB.warmUnitsPerTick)
}
