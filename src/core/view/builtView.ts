/**
 * Round eleven, the built world in the first-person frame and on the paper (src/contract/levels.ts): each house as one
 * entity of `built.house`, its plan the variant; what of the night's own gives way to it; its lamps; the height a thing is
 * drawn at; and a pair on its round, walking or stopped to listen, heard on its feet and by its call. Without
 * `BreachLevel.levels` every function here leaves the frame as it was.
 */
import type { ClipName } from '../../contract/asset-names.ts'
import type { Actor, BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, LampView, OpeningMoment } from '../../contract/view.ts'
import { PLAN_NAMES } from '../data/levels/names.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance } from '../geom/vec2.ts'
import { inArea, turnOf, worldOf } from '../../level/built.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import { builtLamps } from '../breach/builtLamps.ts'
import { indexInPack } from '../breach/animals/spawn.ts'
import { eyeOf, feetOf, roundOf, roundSpot } from '../breach/rounds.ts'
import { entity, v3 } from './parkPlan.ts'

/** The houses, one entity each. */
export function houses(level: Pick<BreachLevel, 'levels'>): EntityView[] {
  return (level.levels?.houses ?? []).map((h) => entity(`built:${h.key}`, 'built.house', v3(h.at.x, 0, h.at.z), { facing: turnOf(h), variant: PLAN_NAMES.indexOf(h.plan) }))
}

/** What of the night's own scenery stays where the houses stand: the site's ground, the pens with their fences, the room's own, the guard's post. */
const STAYS = /^(ground:site|pen:|room:|built:|opening|way:|site:|edge:)/
export const staysByHouses = (level: BreachLevel, e: EntityView): boolean => level.levels === undefined || STAYS.test(e.key) || !inArea(level, e.at)

/** The lamps of the houses. A lamp that hangs in a house has no post of its own. */
export function houseLamps(level: BreachLevel): LampView[] {
  return builtLamps(level).map((l) => ({ key: `lamp:built:${l.key}`, at: v3(l.at.x, 0, l.at.z), lightY: l.y, colour: 0xffffff, on: l.on, light: LIGHT[l.kind] }))
}
/** Each kind's light as the look takes it: its power (below 0: red) and the shape of its pool. */
const LIGHT = {
  tube: { power: 7.5 },
  bulb: { power: 7, pool: 'hall' },
  lantern: { power: 11, pool: 'street' },
  red: { power: -3 },
  glow: { power: 2.6 },
} as const

/** Whether something keeps the rain off a person's head: a roof or a floor over his eyes, not a glasshouse's ribs. */
export function underRoof(level: BreachLevel, b: Pick<BreachState, 'player'>): boolean {
  if (level.levels === undefined || !inArea(level, b.player.at)) return false
  const eye = eyeOf(b.player)
  return collidersIn(worldOf(level).set, { min: b.player.at, max: b.player.at }, (c) => c.band !== undefined && c.band.from >= eye - 0.2 && c.blocksSight)
    .some((c) => signedDistance(c.shape, b.player.at).distance <= 0)
}

/** The clip of a pair on its round: walking it, or stopped at a place of it with its head up. Null for any other animal. */
export function roundClip(level: BreachLevel, a: Actor, tick: number): { readonly wanted: readonly ClipName[]; readonly time: number } | null {
  if (a.mode !== 'feeding') return null
  const round = roundOf(level, a.pack)
  if (round === undefined) return null
  const spot = roundSpot(round, indexInPack(level, a), tick, a.roundLag ?? 0)
  const on = distance(spot.at, a.at) < 0.6
  if (on && !spot.moving) return { wanted: spot.stop !== undefined && spot.stop.look.length > 1 ? ['listen', 'watch', 'idle'] : ['sniff', 'idle'], time: spot.stood }
  return { wanted: ['walk'], time: tick / TICK_HZ + (a.id as number) * 0.37 }
}

/** Metres a pair's feet are heard among the houses: farther than in the open (FOOTFALLS), for they walk on boards and tiles. */
export const HOUSE_STEPS_METRES = 22

/** Each call a round's walker gives as it comes to a stop that has one. */
export function roundCalls(level: BreachLevel, b: BreachState): OpeningMoment[] {
  const out: OpeningMoment[] = []
  for (const a of b.actors) {
    const round = a.mode === 'feeding' ? roundOf(level, a.pack) : undefined
    if (round === undefined || indexInPack(level, a) !== 0 || (b.attention[a.id]?.noticed ?? 0) > 0) continue
    const spot = roundSpot(round, 0, b.tick, a.roundLag ?? 0)
    if (spot.stop?.calls !== true || spot.stood > 0.25) continue
    out.push({ key: `round:${a.id}:${spot.key}`, cue: { sound: 'animal.call', at: v3(a.at.x, feetOf(a) + 1, a.at.z), volume: 0.42 } })
  }
  return out
}

/** How far over the ground the eye stands: the rules' own, with the houses' floors and your crouch. */
export const eyeHeight = (level: BreachLevel, b: Pick<BreachState, 'player'>, standing: number): number => (level.levels === undefined ? standing : b.player.underground !== null ? standing : eyeOf(b.player))
