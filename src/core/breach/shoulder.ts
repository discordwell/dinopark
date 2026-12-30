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
import { feetOf, groundAt, stopsAt, underFoot, worldOf } from '../ground/world.ts'
import type { Collider } from '../geom/shapes.ts'
import { levelColliders } from '../../level/geometry.ts'
import { bodyOf, wrapAngle } from './player.ts'
import { underGround } from './aloft.ts'

/** A large animal's body on the ground as he meets it (player.ts bodyOf). Null: it is none. */
export const trunkOf = (kind: Actor['kind']): ReturnType<typeof bodyOf> => (kind === 'velociraptor' || kind === 'dilophosaurus' ? null : bodyOf(kind))

interface Large { readonly at: Vec2; readonly was: Vec2; readonly facing: number; readonly kind: SpeciesId; readonly feet: number }

/** How deep `p` stands in it, metres (0 or less: clear), and the way out: off its flank, or from before it to a side. */
function inIt(l: Large, at: Vec2, p: Vec2): { readonly deep: number; readonly out: Vec2 } {
  const { wide, half } = trunkOf(l.kind)!, ahead = forward(l.facing), side = { x: -ahead.z, z: ahead.x }, off = sub(p, at)
  const along = dot(off, ahead), across = dot(off, side), on = Math.max(-half, Math.min(half, along)), away = sub(off, scale(ahead, on)), gap = Math.sqrt(away.x * away.x + away.z * away.z)
  const hand = across >= 0 ? 1 : -1, off_ = gap > 0.05 ? scale(away, 1 / gap) : scale(side, hand)
  // Before its face or behind its tail it goes by him: out of it, and to a side.
  const past = Math.abs(along) > half ? SHOULDER.aside : 0
  const out = { x: off_.x + side.x * hand * past, z: off_.z + side.z * hand * past }, long = Math.sqrt(out.x * out.x + out.z * out.z)
  return { deep: wide + PLAYER.radius - gap, out: scale(out, 1 / long) }
}

/** Whether whoever stands before it has no step to take: a wall, or its body, whichever way he goes. One who works a wheel there, or creeps by, has. */
export function shutInBy(level: BreachLevel, a: Pick<Actor, 'at' | 'facing' | 'kind'> & { readonly feet?: number }, player: PlayerState): boolean {
  const feet = feetOf(level, player), l = { at: a.at, was: a.at, facing: a.facing, kind: a.kind as SpeciesId, feet: a.feet ?? feet }, deep = inIt(l, a.at, player.at).deep, world = level.heights === undefined ? null : worldOf(level)
  const stops = world === null ? (c: Collider): boolean => c.blocksMove : stopsAt(world, player.at, feet, HEIGHTS.you.crouch)
  return Array.from({ length: 12 }, (_, k) => forward((k * Math.PI) / 6)).every((way) => {
    const to = moveCircle(world?.set ?? levelColliders(level), player.at, scale(way, SHOULDER.step), PLAYER.radius, stops).position
    return distance(to, player.at) < SHOULDER.step * 0.6 || inIt(l, a.at, to).deep > Math.max(0, deep) + 0.05
  })
}

export interface Shouldered { readonly player: PlayerState; readonly actors: readonly Actor[]; readonly headline: HeadlineState }

/** `before`: the night as this tick's animals set out; the rest as they stand now. */
export function shouldered(level: BreachLevel, before: Pick<BreachState, 'actors' | 'headline'>, now: Shouldered, tick: Tick, events: GameEvent[]): Shouldered {
  let { player, actors, headline } = now
  if (underGround(level, player) || player.up !== undefined || player.jeep !== undefined) return now
  const feet = feetOf(level, player)
  const meet = (l: Large, stops: () => void, thrown: () => void = () => {}): void => {
    // Falling from a wall over it he goes over its back, to whichever side there is room on, before he is down.
    const falls = player.fell !== undefined && feet > l.feet
    if (distance(l.at, player.at) > SHOULDER.near || (falls ? feet - l.feet > SHOULDER.falls : Math.abs(l.feet - feet) > HEIGHTS.you.stand)) return
    const first = inIt(l, l.at, player.at)
    if (first.deep <= SHOULDER.give) return
    // It came on, or turned: he is put aside as fast as it takes, no faster than one stumbles.
    const step = falls ? SHOULDER.pace * TICK_SECONDS : Math.min(first.deep, SHOULDER.pace * TICK_SECONDS), world = level.heights === undefined ? null : worldOf(level)
    const goesTo = (way: Vec2, by: number): Vec2 => moveCircle(world?.set ?? levelColliders(level), player.at, scale(way, by), PLAYER.radius, world === null ? (c) => c.blocksMove : stopsAt(world, player.at, feet, HEIGHTS.you.crouch)).position
    const tries = [first.out, scale(first.out, -1)].map((way) => goesTo(way, step))
    // Into no wall, and over no edge: to its other side then, or it stops.
    const over = (p: Vec2): boolean => world !== null && underFoot(world, p, feet) < feet - HEIGHTS.lip.from && underFoot(world, player.at, feet) >= feet - HEIGHTS.lip.from
    // Come down off a wall between it and that wall, he works his way along it to its nearer end, or the other: never from before its face to under it.
    const ahead = forward(l.facing), end = (player.at.x - l.at.x) * ahead.x + (player.at.z - l.at.z) * ahead.z >= 0 ? 1 : -1, slides = SHOULDER.slides * TICK_SECONDS
    const aside = tries.find((p) => (falls ? distance(p, player.at) > step * 0.5 : inIt(l, l.at, p).deep < first.deep - step * 0.2 && !over(p)))
    const at = aside ?? (first.deep <= SHOULDER.wedged ? undefined : [end, -end].map((s) => goesTo(scale(ahead, s), slides)).find((p) => distance(p, player.at) > slides * 0.5 && inIt(l, l.at, p).deep < first.deep + 0.01 && !over(p)))
    if (at === undefined) return stops()
    // And as long as he does it goes no farther: one that ran on went through him the while.
    if (aside === undefined) stops()
    const again = player.shoved !== undefined && tick - player.shoved.at < SHOULDER.againSeconds * TICK_HZ
    // Off one that only stands there he slides, and is not thrown.
    const goes = distance(l.at, l.was) > SHOULDER.moves * TICK_SECONDS
    if (goes && !again) { events.push({ kind: 'shouldered', by: l.kind, at: l.at }); thrown() }
    const { fell, ...body } = player
    player = { ...body, ...(falls ? { fell: fell! } : {}), at, ...(body.feet === undefined || falls ? {} : { feet: level.heights === undefined ? body.feet : groundUnder(level, at, body.feet) }), ...(goes && !again ? { shoved: { at: tick } } : {}) }
  }
  // Beside him one that turns where it stands comes round as heavy as it is: at a stroke, as its look goes, its whole length went through him.
  actors = actors.map((a, i): Actor => {
    const had = before.actors[i]?.facing, charges = a.mode === 'charge', heavy = (charges ? SHOULDER.squares : SHOULDER.turns) * TICK_SECONDS
    // Running it goes where it runs; before that it comes round to him, quicker than one that only looks.
    if (had === undefined || a.mode === 'dead' || (charges && distance(a.at, before.actors[i]!.at) > 0.02) || a.mode === 'swing' || a.pack !== null || trunkOf(a.kind) === null || distance(a.at, player.at) > SHOULDER.near) return a
    const by = wrapAngle(a.facing - had)
    return Math.abs(by) <= heavy ? a : { ...a, facing: wrapAngle(had + heavy * Math.sign(by)) }
  })
  actors.forEach((a, i) => {
    if (a.mode === 'dead' || a.pack !== null || trunkOf(a.kind) === null) return
    const was = before.actors[i]?.at ?? a.at
    meet({ at: a.at, was, facing: a.facing, kind: a.kind as SpeciesId, feet: feetOf(level, a) }, () => {
      const facing = before.actors[i]?.facing ?? a.facing, l = { at: was, was, facing, kind: a.kind as SpeciesId, feet: feetOf(level, a) }
      // One that goes from him has no room to turn: it backs away, its head to him. Until 2026-12-25 it stood, and he in the corner of a barn before it, for the rest of the night (a scripted night, seed 21).
      const backs = distance(a.at, player.at) > distance(was, player.at) + 1e-6 && inIt(l, a.at, player.at).deep <= inIt(l, was, player.at).deep
      actors = actors.map((x, k) => (k !== i ? x : { ...x, facing, ...(backs ? {} : { at: was, ...(before.actors[i]?.feet === undefined ? {} : { feet: before.actors[i]!.feet! }) }) }))
    }, a.pen === null ? undefined : () => { actors = actors.map((x, k) => (k !== i ? x : { ...x, shoves: (x.shoves ?? 0) + 1 })) })
  })
  // The big one, where the night has a large one and it is about at all.
  const { species } = level.bigOne ?? level.headline
  if (trunkOf(species) !== null && (headline.phase === 'striking' || headline.phase === 'called' || headline.hunt !== undefined)) {
    const was = before.headline.at
    meet({ at: headline.at, was, facing: headline.facing, kind: species, feet: headline.feet ?? groundAt(level, headline.at) }, () => { headline = { ...headline, at: was, facing: before.headline.facing } }, headline.phase !== 'striking' ? undefined : () => { headline = { ...headline, shoves: (headline.shoves ?? 0) + 1 } })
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
