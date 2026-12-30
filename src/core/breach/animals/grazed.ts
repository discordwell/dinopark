/**
 * Unit `breach-animals`. R423: a round in the tail behind the hips, or in a foot below the knee, does not kill (GRAZE; nightBody.ts says what of it a round meets). It screams and throws itself round, its head
 * at him, once; and it goes, out of this hunt and out of its pair, which hears that as it hears a death (prowl.ts). It runs, drags itself on, and lies where it can: whoever goes by its blood finds it there, and
 * it gets up and goes farther. Minutes later it is one of its pair again, and more careful for the rest of the night. Until then `Actor.pack` is null, so that nothing that asks for the pair counts it.
 */
import type { Actor, Grazed, PlayerState } from '../../../contract/breach.ts'
import type { Tick } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { Does, Prowling } from '../../../contract/prowl.ts'
import { AGAIN, GRAZE as G, PROWLERS } from '../../data/prowl.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { distance, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { clear, eyeOf } from '../../ground/sight.ts'
import { HUNTER, netOf, walksStraight, wayBetween } from '../../ground/ways.ts'
import { groundAt, spotOf } from '../../ground/world.ts'
import { tickOf } from '../../ids.ts'
import { createRng } from '../../rng.ts'
import { placeOff } from './ends.ts'
import { yawOf } from './prowlRounds.ts'
import { speedOf } from './spawn.ts'
import { underGround } from '../aloft.ts'

type Away = NonNullable<Grazed['away']>
/** What takes one a step down a way, and what turns it (prowl.ts). */
export interface Steps {
  readonly tick: Tick
  readonly player: PlayerState
  /** Where he fired from this tick. */
  readonly shotFrom: Vec2 | null
  readonly down: (level: BreachLevel, a: Actor, way: readonly Spot[], speed: number, turn: number, tick: Tick) => { readonly a: Actor; readonly way: readonly Spot[] }
  readonly turned: (from: number, want: number, degrees: number) => number
}

const seconds = (now: Tick, since: Tick): number => ((now as number) - (since as number)) / TICK_HZ
const DRAWN: Readonly<Record<Away['does'], Does>> = { turns: 'screams', runs: 'runs', limps: 'walks', lies: 'lies' }

/** With nothing on its mind but its hurt. */
function by(a: Actor, away: Away, way?: readonly Spot[]): Actor {
  const { shown: _a, struck: _b, sensedAt: _c, searchAt: _d, sent: _e, toldAt: _f, toldSeen: _g, heldSince: _h, framed: _i, wire: _j, ducks: _k, rushes: _l, waits: _m, busy: _n, standoff: _o, atPane: _p, through: _q, watches: _r, penned: _s, ...rest } = a
  const prowl: Prowling = { does: DRAWN[away.does], since: away.since, ...(way === undefined ? {} : { way }) }
  return { ...rest, pack: null, mode: 'prowl', timer: 0, prowl, grazed: { ...a.grazed!, away } }
}

/** It has a round in `where`, fired from `gun`. `leaves`: it is one of those that hunt him, and is out of that for a while; any other is only hurt. */
export function graze(level: BreachLevel, a: Actor, where: Grazed['where'], gun: Vec2, tick: Tick, leaves: boolean, few = false): Actor {
  const was = a.grazed, pack = was?.away?.pack ?? a.pack
  const hurt: Actor = { ...a, grazed: { where, at: tick, times: (was?.times ?? 0) + 1, drops: was?.drops ?? [], ...(was?.away === undefined ? {} : { away: was.away }) } }
  if (!leaves || pack === null) return hurt
  const [least, most] = G.back.seconds, back = tickOf((tick as number) + Math.round((least + (most - least) * createRng(level.seed).fork(`grazed:${a.id}:${tick}`).next()) * (few ? AGAIN.fewUp : 1) * TICK_HZ))
  return by(hurt, { pack, does: 'turns', since: tick, gun, back })
}

/** Dead, it is its pair's again. */
export function fallen(a: Actor): Actor {
  if (a.grazed?.away === undefined) return a
  const { away, ...grazed } = a.grazed
  return { ...a, pack: away.pack, grazed }
}

/** Stood at its place again as a night begins again, or on ground laid anew: with its hurt, and one of its pair; where it lay and bled is no more. */
export const hurtStill = ({ grazed: g }: Pick<Actor, 'grazed'>): Pick<Actor, 'grazed'> => (g === undefined ? {} : { grazed: { where: g.where, at: g.at, times: g.times, drops: [] } })

/** The way from where it stands to a place so far off, away from `from`; empty: there is none. */
function wayOff(level: BreachLevel, a: Actor, from: Vec2, far: readonly number[]): readonly Spot[] {
  const here = spotOf(level, a), away = yawOf(from, a.at)
  for (const metres of far) {
    const to = placeOff(level, a, here, metres, [0, 0.6, -0.6, 1.2, -1.2].map((turn) => away + turn))
    if (to !== null) return wayBetween(level, HUNTER(a.kind), here, to, PROWLERS.gun.looksFor)?.at.slice(1) ?? []
  }
  return []
}

/** One tick of one that is away by itself with its hurt. */
export function awayOn(level: BreachLevel, a: Actor, s: Steps): Actor {
  const { away, ...grazed } = a.grazed!, { tick, player } = s, spent = seconds(tick, away!.since), him = player.at, gap = distance(a.at, him)
  const next = (does: Away['does'], gun: Vec2, way: readonly Spot[]): Actor => by(a, { ...away!, does, since: tick, gun }, way)
  /** Off from `gun`, and on its own ground where there is no way. */
  const off = (gun: Vec2, far: readonly number[]): Actor => { const way = wayOff(level, a, gun, far); return way.length === 0 ? by(a, { ...away!, does: 'lies', since: tick, gun }) : next('runs', gun, way) }
  switch (away!.does) {
    case 'turns': {
      const T = G.turns
      if (spent >= T.seconds) return off(him, G.runs.metres)
      const round: Actor = { ...a, facing: s.turned(a.facing, yawOf(a.at, him), T.degrees) }
      if (spent < T.at || gap > T.from || gap <= T.metres || underGround(level, player) || !walksStraight(netOf(level), HUNTER(a.kind), spotOf(level, a), { ...him, y: groundAt(level, him) })) return round
      const { facing: _f, ...moved } = s.down(level, { ...a, facing: yawOf(a.at, him) }, [{ ...him, y: groundAt(level, him) }], T.pace, T.degrees, tick).a
      return { ...moved, facing: round.facing }
    }
    case 'runs': {
      const on = s.down(level, a, a.prowl?.way ?? [], speedOf(a.kind) * G.runs.share, PROWLERS.turn.quick, tick)
      if (on.way.length > 0 && spent < 30) return by(on.a, away!, on.way)
      const way = wayOff(level, on.a, away!.gun, G.limps.metres)
      return way.length === 0 ? by(on.a, { ...away!, does: 'lies', since: tick }) : by(on.a, { ...away!, does: 'limps', since: tick }, way)
    }
    case 'limps': {
      if (minds(level, a, s)) return off(him, G.lies.metres)
      const on = s.down(level, a, a.prowl?.way ?? [], G.limps.pace, PROWLERS.turn.easy, tick)
      return on.way.length > 0 && spent < 40 ? by(on.a, away!, on.way) : by(on.a, { ...away!, does: 'lies', since: tick })
    }
    case 'lies': {
      // One of its pair again, once he is nowhere near.
      if (tick >= away!.back && gap > G.back.metres) return { ...a, pack: away!.pack, grazed, prowl: { does: 'listens', since: tick } }
      if (spent >= G.lies.after && minds(level, a, s)) return off(him, G.lies.metres)
      return gap > PROWLERS.eyes.standMetres ? a : { ...a, facing: s.turned(a.facing, yawOf(a.at, him), PROWLERS.turn.easy) }
    }
  }
}

/** He has come upon it, or fires near it. */
function minds(level: BreachLevel, a: Actor, { player, shotFrom }: Steps): boolean {
  if (shotFrom !== null && distance(shotFrom, a.at) <= G.lies.shot) return true
  if (underGround(level, player) || player.inside !== null || distance(player.at, a.at) > G.lies.minds) return false
  const you = spotOf(level, player)
  return clear(level, eyeOf(level, a), { ...you, y: you.y + 1 })
}

/** What it loses on its way: `was` before this tick, `now` after it. */
export function bleeds(was: Actor, now: Actor, tick: Tick): Actor {
  const D = G.drops, g = now.grazed
  if (g === undefined || now.mode === 'dead' || seconds(tick, g.at) > D.seconds || (was.at.x === now.at.x && was.at.z === now.at.z)) return now
  const last = g.drops.at(-1)
  if (last !== undefined && distance(last, now.at) < D.every[g.drops.length < D.first ? 0 : 1]!) return now
  return { ...now, grazed: { ...g, drops: [...g.drops, now.at].slice(-D.most) } }
}
