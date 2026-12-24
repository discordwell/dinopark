/**
 * The second sheet of the paper map (R342): the island, his areas by their names, the roads between them and the town. Drawn from the island's own plan
 * (data/areas.ts) and from which areas are his and which the night goes through; nothing the night did is on it, for it was printed before. Pure.
 */
import type { Journey } from '../../contract/journey.ts'
import type { IslePaper } from '../../contract/paper.ts'
import { AREAS, TOWN, type HeartId } from '../data/areas.ts'
import { ISLE_ROADS } from '../data/isleRoads.ts'

const known = new WeakMap<Journey['areas'], IslePaper>()

export function isleSheetOf(j: Pick<Journey, 'areas' | 'owns'>): IslePaper {
  let sheet = known.get(j.areas)
  if (sheet === undefined) known.set(j.areas, (sheet = {
    areas: AREAS.map((a) => ({ id: a.id, name: a.name, at: { x: a.x, z: a.z }, land: a.land, own: j.owns.includes(a.id as HeartId), hall: j.areas.includes(a.id as HeartId) })),
    size: { x: 720, z: 480 }, roads: ISLE_ROADS.map((l) => l.map(([x, z]) => ({ x, z }))), town: { x: TOWN.x, z: TOWN.z },
  }))
  return sheet
}
