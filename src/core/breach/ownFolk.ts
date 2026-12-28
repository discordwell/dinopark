/**
 * What he built for those with something of their own to do (13 "People", R452), by night: it stands where he put it, its decks are stood on, and what the night always left by its roads goes on there: the record on the bandstand, the
 * telephone off its hook, the tap, the kettle over the fire. Each is a find like those by a road (journey/finds.ts), with his hand and his eye for it (journey/byHand.ts, breach/scope.ts), drawn by the piece itself; and what stands on his land
 * is by no road any more. Pure.
 */
import type { PlayerState } from '../../contract/breach.ts'
import type { StillKind, Find } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { NightPiece, OwnFloor, OwnTurn } from '../../contract/ownPark.ts'
import type { Area } from '../areas/state.ts'
import { isFolkThing } from '../data/folk.ts'
import { HEIGHTS } from '../data/ground.ts'
import { FOLK_FLOORS, FOLK_IS, FOLK_STILLS } from '../data/ownFolk.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { feetOf, groundAt } from '../ground/world.ts'

const YAW: Readonly<Record<OwnTurn, number>> = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }
/** A place of a piece's own frame, its front along +z, on the ground. */
export function onPiece(p: Pick<NightPiece, 'x' | 'z' | 'turn'>, [x, z]: readonly [number, number]): Vec2 {
  const [a, b] = p.turn === 'south' ? [x, z] : p.turn === 'east' ? [z, -x] : p.turn === 'north' ? [-x, -z] : [-z, x]
  return { x: p.x + a, z: p.z + b }
}

/** What of his pieces is stood on. */
export const folkFloors = (pieces: readonly NightPiece[]): OwnFloor[] => pieces.flatMap((p) => (p.broken === true || !isFolkThing(p.kind) ? [] : (FOLK_FLOORS[p.kind] ?? []).map(({ a, b, half, up }): OwnFloor => {
  const from = onPiece(p, a), to = onPiece(p, b), by = half + 0.3
  return { box: { min: { x: Math.min(from.x, to.x) - by, z: Math.min(from.z, to.z) - by }, max: { x: Math.max(from.x, to.x) + by, z: Math.max(from.z, to.z) + by } }, axis: null, y0: p.y + up[0], y1: p.y + up[1], strip: { a: from, b: to, half }, piece: p.id }
})))

/** What goes on at them, after whatever the night set there itself: those keep their numbers. */
export function withBuilt(level: BreachLevel): BreachLevel {
  const built = (level.own?.pieces ?? []).flatMap((p): Find[] => {
    const s = p.broken !== true && isFolkThing(p.kind) ? FOLK_STILLS[p.kind] : undefined
    return s === undefined ? [] : [{ kind: s.kind, at: onPiece(p, s.at), facing: YAW[p.turn] + s.turn, on: { piece: p.id, up: s.up, size: s.size, ...(s.reach === undefined ? {} : { reach: s.reach }) } }]
  })
  return built.length === 0 ? level : { ...level, finds: [...(level.finds ?? []), ...built] }
}
/** Whether he is so near this find, `metres` by a road, that his hand or his eye gets to it: what is on a deck, from up there; the telephone, from the open side of its box. */
export function inReach(level: BreachLevel, f: Find, player: Pick<PlayerState, 'at' | 'feet'>, metres: number): boolean {
  const { on } = f
  if (distance(f.at, player.at) > (on?.reach ?? metres)) return false
  if (on === undefined) return true
  if (feetOf(level, player) < groundAt(level, f.at) + on.up - HEIGHTS.step) return false
  const [dx, dz] = [player.at.x - f.at.x, player.at.z - f.at.z], [s, c] = [exact.sin(f.facing), exact.cos(f.facing)]
  return f.kind !== 'telephone' || dx * s + dz * c >= Math.abs(dx * c - dz * s)
}
/** The same on a night in which nothing goes on (core/visit): as he keeps it by day, and nobody there. */
export const atRest = (level: BreachLevel): BreachLevel => { if (!level.finds?.some((f) => f.on)) return level; const { finds, ...rest } = level, left = finds.filter((f) => !f.on); return left.length ? { ...rest, finds: left } : rest }

/** Which of the night's ten he has built, on any of his land. */
export function builtKinds(areas: readonly Pick<Area, 'site'>[]): readonly StillKind[] {
  const out = new Set<StillKind>()
  for (const { site } of areas) for (const { kind } of site.decor ?? []) { const is = FOLK_IS[kind]; if (is) out.add(is) }
  return [...out]
}
