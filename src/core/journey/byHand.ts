/**
 * What a man does by hand at the things somebody left by the road (journey/atLights.ts), 2026-12-27, all of it from one playtester (far-11), who mends lifts: 570, of the telephone: "I got out to put it back on its hook,
 * nobody asked. I cannot hang it up. Beautifully made, and dead to my hand"; 602, of the standpipe: "I could not turn off the tap. That hurt me more than it should: a man turns off a tap"; 560, of the gramophone: "I
 * WANTED TO WIND IT". He hangs up the one, and it is quiet; turns off the other, and it drips and is quiet; winds the third, and it plays its record once more, and whatever hears it goes to look at it and not at him.
 * Nobody says a word about any of it, and nothing comes of it.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { Find, LeftKind } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Vec3 } from '../../contract/view.ts'
import { goesToLook } from '../breach/animals/prowl.ts'
import { inReach } from '../breach/ownFolk.ts'
import { BY_HAND as H } from '../data/journey.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { underGround } from '../breach/aloft.ts'

export interface LeftAt { readonly find: number; readonly what: LeftKind; readonly at: Vec3; /** How far it is wound, 0 to 1. */ readonly share: number }

const KINDS: readonly string[] = ['telephone', 'tap', 'gramophone'] satisfies readonly LeftKind[]
const isLeft = (k: string): k is LeftKind => KINDS.includes(k)
/** A point of a find's own frame in the world, `y` over its ground: +Z before it. */
const placed = (level: BreachLevel, f: Pick<Find, 'at' | 'facing' | 'on'>, [x, y, z]: readonly [number, number, number]): Vec3 => {
  const [c, s] = [exact.cos(f.facing), exact.sin(f.facing)], k = f.on?.size ?? 1
  return { x: f.at.x + (x * c + z * s) * k, y: groundAt(level, f.at) + (f.on?.up ?? 0) + y * k, z: f.at.z + (z * c - x * s) * k }
}

/** Seconds since he did it at the `i`th of the finds: hung it up, shut it, had it wound; null: he has not. */
export function sinceDone(b: Pick<BreachState, 'handled' | 'tick'>, i: number): number | null {
  const h = b.handled?.find((x) => x.find === i && x.done !== undefined)
  return h === undefined ? null : Math.max(0, (b.tick - h.done!) / TICK_HZ)
}

/** The one before him that his hand can do something for, and where his hand is on it now; null: none. */
export function leftAt(level: BreachLevel, b: Pick<BreachState, 'player' | 'handled' | 'tick' | 'rooms'>): LeftAt | null {
  const { player } = b
  if (level.finds === undefined || underGround(level, player) || player.jeep !== undefined || player.up !== undefined) return null
  for (const [find, f] of level.finds.entries()) {
    if (!isLeft(f.kind) || !inReach(level, f, player, H.reach) || sinceDone(b, find) !== null) continue
    const share = b.handled?.find((x) => x.find === find)?.share ?? 0
    if (f.kind !== 'gramophone') return { find, what: f.kind, at: placed(level, f, H.at[f.kind]), share }
    // Round with its crank's handle.
    const [x, y, z] = H.at.gramophone, a = 2 * Math.PI * H.winds.turns * share
    return { find, what: f.kind, at: placed(level, f, [x, y - H.winds.radius * exact.cos(a), z + H.winds.radius * exact.sin(a)]), share }
  }
  return null
}

/** One tick of his hand at it: `use` E is down, `pressed` since this tick. */
export function stepLeft(level: BreachLevel, b: BreachState, use: boolean, pressed: boolean, events: GameEvent[]): BreachState {
  if (!use) return b
  const l = leftAt(level, b)
  if (l === null) return b
  const place = { x: l.at.x, z: l.at.z }, with_ = (h: NonNullable<BreachState['handled']>[number]): BreachState => ({ ...b, handled: [...(b.handled ?? []).filter((x) => x.find !== l.find), h] })
  if (l.what !== 'gramophone') {
    if (!pressed) return b
    events.push({ kind: 'handled', what: l.what, at: place })
    return with_({ find: l.find, share: 1, done: b.tick })
  }
  const share = Math.min(1, l.share + TICK_SECONDS / H.winds.seconds)
  events.push({ kind: 'winds', share, at: place })
  if (share < 1) return with_({ find: l.find, share })
  events.push({ kind: 'handled', what: 'gramophone', at: place })
  const f = level.finds![l.find]!, drawn = goesToLook(level, b, { ...f.at, y: groundAt(level, f.at) }, H.winds.draws)
  return { ...with_({ find: l.find, share, done: b.tick }), ...(drawn === null ? {} : { prowl: drawn }) }
}
