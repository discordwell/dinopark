/**
 * Unit `breach-animals`. R215 (the coordinating session's, 2026-12-21, reversible; `QUIET_SENDS` in src/core/data/breach.ts;
 * docs/design/round-9/quiet.md): the quiet sends a pair. A night's own pairs feed where they fed; a player lost off the
 * short way walked past none of them for twenty minutes and heard nothing. Once nothing has been near you or awake to you
 * for `QUIET_SENDS.afterSeconds`, the nearest sleeping pair is roused (warning, as a shot rouses one: it hisses where it
 * stands) and searches round the point the sent's `QUIET_SENDS.shortMetres` short of where you stood, then goes back to its
 * food. Everything after the rousing is the hunt's own rules (step.ts: a search, R59's sight, R81's warning first,
 * R182's growl before a bite).
 */
import type { Actor, ActorAttention, BreachState } from '../../../contract/breach.ts'
import type { PackId } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { QUIET_SENDS } from '../../data/breach.ts'
import { RELAY_SEARCH } from '../../data/animals.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { add, distance, scale, sub, type Vec2 } from '../../geom/vec2.ts'
import * as exact from '../../geom/exactMath.ts'
import { huntsBySight } from '../sight.ts'
import { holderOf } from '../roomPlace.ts'
import { speedOf } from './spawn.ts'
import { tickOf } from '../../ids.ts'

/** The seconds of quiet after which a pair is sent on this night, 0 for never (`QUIET_SENDS.afterSeconds`). */
export const quietAfter = (level: Pick<BreachLevel, 'way'>): number => QUIET_SENDS.afterSeconds[level.way === undefined ? 'today' : 'map']

/**
 * Something that hunts you is heard or about: a hunter within `QUIET_SENDS.nearMetres` (eating, it is heard to there), anything
 * awake to you or searching, the big one coming. A plant-eater or a small one near is not: standing, or running off, it
 * is not heard (tools/play/quiet.ts: a gallimimus 9 to 48 m off held a lost player's quiet at bay for five silent minutes).
 */
function minded(b: BreachState): boolean {
  if (b.headline.phase === 'called' || b.headline.phase === 'striking') return true
  return b.actors.some((a, id) => {
    if (a.mode === 'dead') return false
    if (a.mode === 'search' || (b.attention[id]?.state ?? 'ignoring') !== 'ignoring') return true
    return huntsBySight(a.kind) && distance(a.at, b.player.at) <= QUIET_SENDS.nearMetres
  })
}

/** The sleeping pair nearest you: every one of it feeding, ignoring you, not turned or busy, not a held pen's (lane/room). */
function sleepingNearest(level: BreachLevel, b: BreachState): { readonly pack: PackId; readonly members: readonly Actor[]; readonly gap: number } | null {
  const packs = new Map<PackId, Actor[]>()
  for (const a of b.actors) if (a.pack !== null && huntsBySight(a.kind)) packs.set(a.pack, [...(packs.get(a.pack) ?? []), a])
  let best: { pack: PackId; members: Actor[]; gap: number } | null = null
  for (const [pack, members] of packs) {
    if (holderOf(level, pack) !== undefined) continue
    if (!members.every((a) => a.mode === 'feeding' && a.turned === undefined && a.busy === undefined && (b.attention[a.id]?.state ?? 'ignoring') === 'ignoring')) continue
    const gap = Math.min(...members.map((a) => distance(a.at, b.player.at)))
    if (best === null || gap < best.gap || (gap === best.gap && pack < best.pack)) best = { pack, members, gap }
  }
  return best
}

/**
 * One tick of the quiet, after the animals and the jobs have stepped. Off for the night, the state is as given. The clock
 * stands still while you are in a station or below, in the opening or past the crossing, and starts again at a restart.
 */
export function stepQuiet(level: BreachLevel, b: BreachState): BreachState {
  const after = quietAfter(level)
  if (after <= 0) return b
  const was = b.quiet ?? { since: b.tick, sent: 0 }
  const since = Math.max(was.since as number, (b.wokeAt as number | undefined) ?? -Infinity)
  const clock = (at: number, sent = was.sent): BreachState => ({ ...b, quiet: { since: tickOf(at), sent } })
  if (b.player.inside !== null || b.player.underground !== null || b.opening !== null || b.phase !== 'crossing') return clock(since + 1)
  if (minded(b)) return clock(b.tick as number)
  if ((b.tick as number) - since < Math.round(after * TICK_HZ)) return clock(since)
  const pair = sleepingNearest(level, b)
  if (pair === null) return clock(since)
  // Where it searches: this sending's `shortMetres` short of you, on the line to its animal nearest you.
  const short = QUIET_SENDS.shortMetres[Math.min(was.sent, QUIET_SENDS.shortMetres.length - 1)] ?? 0
  const from = pair.members.reduce((n, a) => (distance(a.at, b.player.at) < distance(n.at, b.player.at) ? a : n)).at
  const spot: Vec2 = add(b.player.at, scale(sub(from, b.player.at), Math.min(1, short / pair.gap)))
  const ids = new Set(pair.members.map((a) => a.id))
  const actors = b.actors.map((a) => {
    if (!ids.has(a.id)) return a
    const timer = QUIET_SENDS.searchSeconds + (RELAY_SEARCH.travelSlack * distance(a.at, spot)) / speedOf(a.kind)
    // `+ 0`: atan2's -0 is written 0 by JSON, and the state must round-trip (step.ts yawTo).
    return { ...a, mode: 'search' as const, timer, searchAt: spot, facing: exact.atan2(-(spot.x - a.at.x), -(spot.z - a.at.z)) + 0 }
  })
  const attention = b.attention.map((att, id): ActorAttention => (ids.has(b.actors[id]!.id) ? { state: 'warning', seconds: 0, by: 'shot', noticed: att?.noticed ?? 0 } : att))
  return { ...clock(b.tick as number, was.sent + 1), actors, attention }
}
