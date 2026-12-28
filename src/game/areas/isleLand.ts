/**
 * What lies on the island besides its zones and what stands by its roads (roadside.ts): the roads themselves, the woods and stones where nobody owns the land, and round each zone its fence, open at
 * its halt and where a path of his crosses, with an arch there. The island's screen (areasScene.ts) and the paper map (paper/dayScenes.ts) are drawn from the same.
 */
import { islandGrowth, islandRoads, zoneArches, zoneFence } from '../../assets/looks/brochure/areas/isle.ts'
import { rounded, type Line } from '../../assets/looks/brochure/areas/land.ts'
import { crossingsOn } from '../../core/areas/crossings.ts'
import { areaName, waysOn, zonesOn, type Isle } from '../../core/areas/state.ts'
import { TOWN } from '../../core/data/areas.ts'
import type { IsleGround } from '../../core/squares/ground.ts'

type Areas = Pick<Isle, 'areas'>
type Laid = ReturnType<typeof islandRoads>

/** A road as it is drawn and driven: its corners round. */
export const drawnRoad = (line: readonly { readonly x: number; readonly z: number }[]): Line => rounded(line.map((p) => [p.x, p.z] as const), 30)

/** What the fences and arches change with. */
export const fencesKey = (isle: Areas): string => `${zonesOn(isle).map((z) => `${z.id}:${z.squares.join('.')}`).join('|')}#${crossingsOn(isle).map((c) => `${c.at.x},${c.at.z}`).join('|')}#${isle.areas.map((a) => areaName(isle, a.id)).join('|')}`
export function fencesOn(isle: Areas): readonly Laid[] {
  const ways = waysOn(isle), all = crossingsOn(isle)
  return [
    ...zonesOn(isle).map((z) => zoneFence(z.squares, [{ ...ways.halt(z.id), r: 19 }, ...all.filter((c) => c.a.id === z.id || c.b.id === z.id).map((c) => ({ ...c.at, r: 15 }))])),
    zoneArches(all.map((c) => ({ at: c.at, turn: c.down ? 0 : Math.PI / 2, name: areaName(isle, c.a.id), behind: areaName(isle, c.b.id) }))),
  ]
}

/** What the roads and the wild land change with, besides the roads. */
export const wildKey = (isle: Areas): string => zonesOn(isle).flatMap((z) => z.squares).sort((a, b) => a - b).join()
export function wildOn(isle: Areas, ground: IsleGround): { readonly roads: Laid; readonly growth: Laid } {
  const ways = waysOn(isle), zones = zonesOn(isle), roads = ways.roads.filter((r) => !r.hidden).map((r) => drawnRoad(r.line))
  return { roads: islandRoads(roads), growth: islandGrowth({ ground, his: new Set(zones.flatMap((z) => z.squares)), town: TOWN, roads, sits: [...zones.map((z) => ways.sits(z.id)), ways.sits('town')] }) }
}
