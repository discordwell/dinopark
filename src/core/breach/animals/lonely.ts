/**
 * R418 (playtest far-10, of its seventh and eighth pair, 2026-12-27: "still mind that it is always two. I think somebody sends them"): once in a night, on one of its roads, there is one alone (LevelPack.lone,
 * journey/road.ts). It was alone before he came, and nothing says why. It calls the other to it, with the two short calls that all of them have for that, stands with its head up and waits, and nobody comes; then it
 * goes on. It is no hunter by itself: what it notices of him it calls about, and waits, and lets him be. Only who walks into it, or fires, has it as any other.
 */
import type { Actor, BreachEvent } from '../../../contract/breach.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { PackId, Tick } from '../../../contract/ids.ts'
import type { PairMind } from '../../../contract/prowl.ts'
import { PROWLERS } from '../../data/prowl.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { distance, type Vec2 } from '../../geom/vec2.ts'
import { spotOf } from '../../ground/world.ts'
import { tickOf } from '../../ids.ts'

const L = PROWLERS.lone

export const isLone = (level: Pick<BreachLevel, 'packs'>, pack: PackId): boolean => level.packs.some((p) => p.id === pack && p.lone === true)

/** A mind with what it was after gone. */
const calm = ({ sensed: _a, heading: _b, hadYou: _c, senser: _d, until: _e, stands: _f, visits: _g, guards: _h, follows: _i, ...rest }: PairMind): PairMind => ({ ...rest, sure: 0 })

/** Its mind after a tick of a pair's own (`now`; `was` before it): what that has made of him is turned into a call. `events`: this tick's, of which what it said of him is taken back. */
export function lonely(level: BreachLevel, tick: Tick, was: PairMind, now: PairMind, one: Actor, you: { readonly at: Vec2; readonly out: boolean }, events: BreachEvent[]): PairMind {
  const metres = distance(one.at, you.at), said = was.lone, since = said === undefined ? Infinity : ((tick as number) - (said.at as number)) / TICK_HZ
  if (now.knows === 'shy' || now.knows === 'ending' || now.gun !== undefined || (one.standoff ?? 0) < 0 || (metres < L.upon && now.knows === 'coming')) return now
  const notices = now.knows === 'coming' || now.knows === 'searching' || now.knows === 'curious'
  const unsaid = (): void => { for (let i = events.length - 1; i >= 0; i--) { const e = events[i]!; if (e.kind === 'prowl' && e.pack === now.pack && e.what !== 'contact') events.splice(i, 1) } }
  /** It stands where it called from, its head up and round, and listens for the other. */
  const waits = (lone: NonNullable<PairMind['lone']>): PairMind => ({ ...calm(now), lone, knows: 'guarding', since: lone.at, guards: { zone: 0, hatch: 0, at: [lone.from], looks: you.at, until: tickOf((lone.at as number) + L.waits * TICK_HZ) } })
  if (said !== undefined && since < L.waits) { unsaid(); return waits(said) }
  // Nobody has come: it goes on its way, minds nothing, and does not call a second time (seen 2026-12-27 in a scripted night: twice on one road).
  if (said !== undefined) { if (!notices) return now; unsaid(); return { ...calm(now), knows: 'givingUp', since: was.knows === 'givingUp' ? was.since : tick } }
  // The first time it calls by itself, as he comes into its hearing.
  if (!notices && !(said === undefined && now.knows === 'unaware' && you.out && metres <= L.heard)) return now
  unsaid()
  events.push({ kind: 'prowl', pack: now.pack, actor: one.id, at: one.at, what: 'calls' })
  return waits({ at: tick, from: spotOf(level, one) })
}
