/**
 * The iron grates over his keepers' tunnels in the night's frame, and what a heavy one makes of them (breach/breaksIn.ts): the iron, that sags where it has been trodden on, with the earth on the floor under it; the earth that trickles as it gives way; the foot
 * that comes through; and the hole that stays, its edge, the heap under it and the lamp it cost. By its frame's stones alone (game/scene/below.ts) it is the ground's.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { GrateNight, Heavy } from '../../contract/room.ts'
import type { AssetName } from '../../contract/asset-names.ts'
import type { EntityView } from '../../contract/view.ts'
import { lampBy } from '../breach/breaksIn.ts'
import { holesIn } from '../breach/holes.ts'
import { BREAKS_IN } from '../data/breaksIn.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { lampsBelow } from '../land/place/below.ts'
import { inATunnel } from '../breach/aloft.ts'
import { entity, v3 } from './parkPlan.ts'

/** So far off he sees a grate at all, from its tunnel and from the ground. */
const SEEN = { below: 34, above: 30 } as const
/** From so much borne on there is earth under it, and more of it; and it sags, the more. */
const SHOWS = { earth: [0.15, 0.55], sags: [0.3, 0.7] } as const
const step = (at: readonly [number, number], borne: number): number => (borne >= at[1] ? 2 : borne >= at[0] ? 1 : 0)
/** Whose leg it is (assets/grate.foot.ts). */
const LEGS: Readonly<Partial<Record<string, number>>> = { stegosaurus: 0, triceratops: 1, diplodocus: 2, tyrannosaurus: 3 }
const kindOf = (level: BreachLevel, b: Pick<BreachState, 'actors'>, who: Heavy): string => (who === 'headline' ? (level.bigOne?.species ?? '') : (b.actors.find((a) => a.id === who)?.kind ?? ''))
const seconds = (b: Pick<BreachState, 'tick'>, since: number): number => ((b.tick as number) - since) / TICK_HZ

export function grateThings(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms' | 'actors' | 'tick'>): EntityView[] {
  const dug = level.land?.below, you = b.player
  if (dug === undefined || you.underground !== null) return []
  const reach = inATunnel(level, you) ? SEEN.below : SEEN.above, holes = holesIn(level, b.rooms), out: EntityView[] = []
  for (const g of dug.grates) {
    if (distance(g.at, you.at) > reach) continue
    const s: GrateNight = b.rooms?.grates?.find((x) => x.cell === g.cell) ?? { cell: g.cell, is: 'bears', borne: 0 }, facing = g.northSouth ? 0 : Math.PI / 2
    const put = (what: 'iron' | 'earth' | 'hole' | 'trickle' | 'foot' | 'lamp', at: Vec2, y: number, extra: Partial<EntityView> = {}): void => void out.push(entity(`grate:${what}:${g.cell}`, `grate.${what}` as AssetName, v3(at.x, y, at.z), { facing, ...extra }))
    if (s.is !== 'broken') {
      const borne = s.is === 'gives' ? 1 : s.borne, earth = step(SHOWS.earth, borne)
      if (earth > 0) put('earth', g.at, g.floor, { variant: earth - 1 })
      put('iron', g.at, g.top + 0.03, { variant: step(SHOWS.sags, borne), ...(s.is === 'gives' ? { clip: 'on', clipTime: seconds(b, s.since) } : {}) })
      if (s.is === 'gives') put('trickle', g.at, g.floor, { clip: 'on', clipTime: seconds(b, s.since) })
      continue
    }
    const hole = holes.find((h) => h.g === g)!, since = (s.at as number) === 0 ? 1e3 : seconds(b, s.at), { at, wall } = hole.earth, lamp = lampBy(level, g)
    put('hole', g.at, g.floor)
    put('earth', at, at.y, { variant: wall === null ? 3 : 2, facing: wall === null ? facing : exact.atan2(-wall.z, wall.x), clip: 'on', clipTime: since })
    if (since < 1.1 && s.by !== undefined) put('foot', g.at, g.floor, { variant: LEGS[kindOf(level, b, s.by)] ?? 0, facing: s.facing ?? 0, clip: 'on', clipTime: since })
    if (lamp !== null) put('lamp', lamp.at, lampsBelow(dug)[lamp.n]!.y - 1)
  }
  return out
}

/** How much of its light a lamp by one of them has: none that a hole cost; and it jumps while one gives way over it, from the iron's groan on. */
export function lampLight(level: BreachLevel, b: Pick<BreachState, 'rooms' | 'tick'>): (n: number) => number {
  const by = new Map<number, number>()
  for (const s of b.rooms?.grates ?? []) {
    if (s.is === 'bears') continue
    const g = level.land!.below!.grates.find((x) => x.cell === s.cell), lamp = g === undefined ? null : lampBy(level, g)
    if (lamp === null) continue
    const t = s.is === 'gives' ? seconds(b, s.since) - BREAKS_IN.groans : 0
    by.set(lamp.n, Math.min(by.get(lamp.n) ?? 1, s.is === 'broken' ? 0 : t < 0 ? 1 : JUMPS[Math.floor(t * 11) % JUMPS.length]!))
  }
  return (n) => by.get(n) ?? 1
}
const JUMPS = [0.35, 1, 0.8, 0.15, 1, 1, 0.5, 0.9, 0.1, 0.7, 1, 0.25, 0.85] as const
