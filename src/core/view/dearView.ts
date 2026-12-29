/** R381: the shut entrances of his areas by a road, as they stand, and the animal that comes to one (breach/dear.ts): in its own coat, with its marks, as large as it is, and its own voice. */
import type { BreachState } from '../../contract/breach.ts'
import type { RoadLevel } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { EntityView, OpeningMoment, SceneryView, SoundCue } from '../../contract/view.ts'
import { dearsOf, offFence } from '../breach/dear.ts'
import { DEAR } from '../data/dear.ts'
import { bornScale, centsOf, lookOf } from '../data/genes.ts'
import { gateName } from '../data/journey.ts'
import { TICK_HZ } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { fenceOf } from '../journey/shutGates.ts'
import { entity, v3 } from './parkPlan.ts'
import { placeVariant } from './placeName.ts'

/** Nobody sees farther into the dark than this, metres. */
const SEEN = 60
const facingOf = (yaw: number): number => exact.atan2(-exact.sin(yaw), -exact.cos(yaw))

/** Each gate, its leaves shut, and the fence of the ground behind it: the low rail of the walks where a small one is behind that, which the wires cut to pieces. */
export const shutEntrances = (road: RoadLevel): EntityView[] => (road.shut ?? []).flatMap((g, i) => [
  entity(`road:shut:${i}`, 'gate.containment', v3(g.at.x, 0, g.at.z), { facing: facingOf(g.yaw), clip: 'closed', variant: placeVariant(gateName(g.area, road.spec.names), { dark: true }) }),
  ...fenceOf(g).map(([a, b], k) => entity(`road:shut:${i}:fence:${k}`, g.small === true ? 'fence.light' : 'fence.wire', v3((a.x + b.x) / 2, 0, (a.z + b.z) / 2), { facing: exact.atan2(-(b.z - a.z), b.x - a.x), length: distance(a, b) })),
])
/** Its letters over it, their tubes dead. */
export const namesOverShut = (road: RoadLevel, heightAt: (p: Vec2) => number): NonNullable<SceneryView['gateNames']> =>
  (road.shut ?? []).map((g) => ({ text: gateName(g.area, road.spec.names), at: v3(g.at.x, heightAt(g.at), g.at.z), facing: facingOf(g.yaw), fails: false, dark: true as const }))

const key = (gate: number): string => `dear:${gate}`
const clipOf = (does: ReturnType<typeof dearsOf>[number]['does']) => (does === 'comes' || does === 'goes' ? 'walk' as const : does === 'runs' ? 'run' as const : 'idle' as const)

export function dearEntities(level: BreachLevel, b: BreachState): EntityView[] {
  return dearsOf(level, b).flatMap((d): EntityView[] => {
    const g = level.road!.shut![d.gate], own = g?.dear
    if (own === undefined || d.does === 'gone' || distance(d.at, b.player.at) > SEEN) return []
    const traits = own.genes === undefined ? undefined : lookOf(own.species, own.genes), scale = traits === undefined ? 1 : bornScale(traits)
    return [entity(key(d.gate), SPECIES[own.species].asset, v3(d.at.x, groundAt(level, d.at), d.at.z), { facing: d.facing, ...(g?.near === true ? stepsOf(d, own.species, scale, b.tick) : { clip: clipOf(d.does), clipTime: (b.tick - d.since) / TICK_HZ }), ...(traits === undefined ? {} : { traits, scale }) })]
  })
}
/** Its steps by the ground its feet have gone, on its way and as it turns, so that none of them slides. */
function stepsOf(d: ReturnType<typeof dearsOf>[number], species: SpeciesId, scale: number, tick: number): Pick<EntityView, 'clip' | 'clipTime'> {
  const clip = d.turns === true ? 'walk' as const : clipOf(d.does), { walk, run } = DEAR.by.strides
  return { clip, clipTime: clip === 'idle' ? (tick - d.since) / TICK_HZ : (d.went ?? 0) / ((clip === 'run' ? (run[species] ?? walk) : walk) * scale) }
}
/** What each wears, by its key. */
export const dearCoats = (level: BreachLevel, b: BreachState): Readonly<Record<string, string>> =>
  Object.fromEntries(level.road?.shut === undefined ? [] : dearsOf(level, b).flatMap((d) => { const coat = level.road!.shut![d.gate]?.dear?.coat; return coat === undefined ? [] : [[key(d.gate), coat]] }))

/** What is heard of it: its call out of the dark, once; its breath at the fence, and its voice, low, once he has stood before it; its feet as it runs. */
export function dearMoments(level: BreachLevel, b: BreachState): OpeningMoment[] {
  if (level.road?.shut === undefined || b.dears === undefined) return []
  return b.dears.flatMap((d): OpeningMoment[] => {
    const g = level.road!.shut![d.gate], own = g?.dear
    if (g === undefined || own === undefined || d.does === 'gone') return []
    const cents = own.genes === undefined ? 0 : centsOf(lookOf(own.species, own.genes)), at = v3(d.at.x, groundAt(level, d.at) + 1.4, d.at.z), out: OpeningMoment[] = []
    const say = (name: string, sound: SoundCue['sound'], volume: number): void => void out.push({ key: `${key(d.gate)}:${name}`, cue: { sound, at, volume, by: own.species, ...(cents === 0 ? {} : { cents }) } })
    if (d.called !== undefined && b.tick - d.called < 0.5 * TICK_HZ) say('calls', 'animal.call', 1)
    if (d.does === 'stands') {
      const t = (b.tick - d.since) / TICK_HZ, k = Math.floor(t / DEAR.breathes)
      if (t - k * DEAR.breathes < 0.5) say(`breath:${d.since}:${k}`, k % 2 === 0 ? 'animal.snort' : 'animal.breath', 0.7)
      // Since 2026-12-28 to him alone who stands before it, and to nobody who goes by.
      if (d.came !== undefined && (g.near !== true || offFence(g, b.player.at) <= DEAR.peace) && b.tick - d.came >= DEAR.says * TICK_HZ && b.tick - d.came < (DEAR.says + 0.5) * TICK_HZ) say('says', 'animal.call', 0.5)
    }
    return out
  })
}
