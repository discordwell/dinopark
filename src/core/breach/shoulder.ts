/**
 * R371, 2026-12-25 (playtest far-5, 2708 to 2716: a triceratops' face three metres off, "best picture of the night", and then it walked on and he stood inside its neck: "cheap"): a large
 * animal has a body for him whoever of the two comes on. What walks on shoulders him aside: off to the side he stands on, out of its way and stumbling, and unhurt, for that is its attack's to do
 * (hits.ts). Where he has nowhere to go it stops short of him. Every large one, awake or asleep, at every pace, the opening's animal as well. Asked after the animals' step
 * (acts/breach.ts); that his own step ends at a body is player.ts `stopAtBodies`.
 */
import type { Actor, BreachState, HeadlineState, PlayerState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { PLAYER } from '../data/breach.ts'
import { SHOULDER } from '../data/animals.ts'
import { HEIGHTS } from '../data/ground.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { moveCircle } from '../geom/move.ts'
import { distance, dot, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { feetOf, groundAt, stopsAt, worldOf } from '../ground/world.ts'
import { levelColliders } from '../../level/geometry.ts'
import { bodyOf } from './player.ts'

/** A large animal's body on the ground as he meets it: how wide to each side of its middle line, and how far that runs before and behind its middle. Null: it is none. */
export const trunkOf = (kind: Actor['kind']): { readonly wide: number; readonly half: number } | null =>
  kind === 'diplodocus' ? SHOULDER.legs : kind === 'velociraptor' || kind === 'dilophosaurus' ? null : bodyOf(kind)

interface Large { readonly at: Vec2; readonly was: Vec2; readonly facing: number; readonly kind: SpeciesId; readonly feet: number }

/** How deep `p` stands in it, metres (0 or less: clear), and the way out: off its flank, and hardly ever along it. */
function inIt(l: Large, at: Vec2, p: Vec2): { readonly deep: number; readonly out: Vec2 } {
  const { wide, half } = trunkOf(l.kind)!, ahead = forward(l.facing), side = { x: -ahead.z, z: ahead.x }, off = sub(p, at)
  const along = dot(off, ahead), across = dot(off, side), on = Math.max(-half, Math.min(half, along)), away = sub(off, scale(ahead, on)), gap = Math.sqrt(away.x * away.x + away.z * away.z)
  const hand = across >= 0 ? 1 : -1
  // Before its face it goes by him: to a side, and a little back from it.
  const lean = Math.abs(along) > half ? SHOULDER.back * Math.sign(along) : 0
  const out = { x: side.x * hand + ahead.x * lean, z: side.z * hand + ahead.z * lean }, long = Math.sqrt(out.x * out.x + out.z * out.z)
  return { deep: wide + PLAYER.radius - gap, out: scale(out, 1 / long) }
}

export interface Shouldered { readonly player: PlayerState; readonly actors: readonly Actor[]; readonly headline: HeadlineState }

/** `before`: the night as this tick's animals set out; the rest as they stand now. */
export function shouldered(level: BreachLevel, before: Pick<BreachState, 'actors' | 'headline'>, now: Shouldered, tick: Tick, events: GameEvent[]): Shouldered {
  let { player, actors, headline } = now
  if (player.underground !== null || player.up !== undefined || player.jeep !== undefined) return now
  const feet = feetOf(level, player)
  const meet = (l: Large, stops: () => void): void => {
    if (distance(l.at, player.at) > SHOULDER.near || Math.abs(l.feet - feet) > HEIGHTS.you.stand) return
    const first = inIt(l, l.at, player.at)
    if (first.deep <= SHOULDER.give) return
    // It came on, or turned: he is put aside as fast as it takes, no faster than one stumbles.
    const step = Math.min(first.deep, SHOULDER.pace * TICK_SECONDS), world = level.heights === undefined ? null : worldOf(level)
    const tries = [first.out, scale(first.out, -1)].map((way) => moveCircle(world?.set ?? levelColliders(level), player.at, scale(way, step), PLAYER.radius, world === null ? (c) => c.blocksMove : stopsAt(world, player.at, feet, HEIGHTS.you.crouch)).position)
    const at = tries.find((p) => inIt(l, l.at, p).deep < first.deep - step * 0.4)
    if (at === undefined) return stops()
    const again = player.shoved !== undefined && tick - player.shoved.at < SHOULDER.againSeconds * TICK_HZ
    // Off one that only stands there he slides, and is not thrown.
    const goes = distance(l.at, l.was) > SHOULDER.moves * TICK_SECONDS
    if (goes && !again) events.push({ kind: 'shouldered', by: l.kind, at: l.at })
    const { fell: _f, ...body } = player
    player = { ...body, at, ...(body.feet === undefined ? {} : { feet: level.heights === undefined ? body.feet : groundUnder(level, at, body.feet) }), ...(goes && !again ? { shoved: { at: tick } } : {}) }
  }
  actors.forEach((a, i) => {
    if (a.mode === 'dead' || a.pack !== null || trunkOf(a.kind) === null) return
    const was = before.actors[i]?.at ?? a.at
    meet({ at: a.at, was, facing: a.facing, kind: a.kind as SpeciesId, feet: feetOf(level, a) }, () => { actors = actors.map((x, k) => (k === i ? { ...x, at: was, ...(before.actors[i]?.feet === undefined ? {} : { feet: before.actors[i]!.feet! }) } : x)) })
  })
  // The opening's animal, where it is about at all.
  if (headline.phase === 'striking' || headline.phase === 'called' || headline.hunt !== undefined) {
    const was = before.headline.at
    meet({ at: headline.at, was, facing: headline.facing, kind: level.headline.species, feet: groundAt(level, headline.at) }, () => { headline = { ...headline, at: was } })
  }
  return { player, actors, headline }
}

/** The ground he is put on, where that is no farther than a step up or down; else his feet stay as they were, and the next tick has him fall. */
const groundUnder = (level: BreachLevel, at: Vec2, feet: number): number => { const y = groundAt(level, at); return Math.abs(y - feet) <= HEIGHTS.step ? y : feet }

/** How far down a shoulder has him now, 0 to 1: at once, and up again. */
export function reeling(b: Pick<BreachState, 'player' | 'tick'>): number {
  const { shoved } = b.player, t = shoved === undefined ? Infinity : (b.tick - shoved.at) / TICK_HZ
  if (t >= SHOULDER.seconds) return 0
  const up = Math.max(0, (t - 0.12) / (SHOULDER.seconds - 0.12))
  return t < 0.12 ? t / 0.12 : 1 - up * up * (3 - 2 * up)
}
