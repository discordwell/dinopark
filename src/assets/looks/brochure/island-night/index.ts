// Import only from the island breach. The registry and day map never
// traverse this module or allocate the distant material.
import type { IslandNightPiece } from '../../../../contract/asset-names.ts'
import type { AssetInstance } from '../../../../contract/assets.ts'
import type { SpeciesId } from '../../../../contract/park.ts'
import type { Terrain, Reserve } from '../island/land.ts'
import { kit } from './stock.ts'
import { plane, strip, type PlaneState } from './plane.ts'
import { pen, type PenState } from './pen.ts'
import type { Job } from './job.ts'
import { workshop } from './workshops.ts'
import { hotel, refuge, stand, guests, other } from './rooms.ts'
import { paths, edge } from './paths.ts'
import { ground, crop, town, type Coast } from './land.ts'

export { planeSockets, planePicture, planeInk } from './plane.ts'
export { routes } from './paths.ts'
export { gateOf } from './pen.ts'
export { workPoints } from './workshops.ts'
export type { IslandNightPiece, Terrain, Reserve, Coast, PlaneState, PenState, Job }
export type NightVariant = {
  plane?: PlaneState
  sockets?: number
  filled?: number
  runway?: boolean
  species?: SpeciesId
  pen?: PenState
  /** Bay centre in local metres along the +Z front, increasing towards +X. */
  gate?: number
  job?: Job
  rounds?: number
  shelf?: 'gun' | 'shell' | 'empty'
  full?: boolean
  boat?: boolean
  grown?: boolean
  terrain?: Terrain
  zone?: number
  clear?: readonly Reserve[]
  coast?: Coast
}
export function islandNight(name: IslandNightPiece, v: NightVariant = {}): AssetInstance {
  switch (name) {
    case 'plane':
      return plane(v.plane ?? 'overrun', v.sockets ?? 4, v.filled ?? 0, !!v.runway)
    case 'runway':
    case 'airstrip':
      return strip(name === 'runway')
    case 'pen':
      return pen(v.species ?? 'gallimimus', v.pen ?? 'held', v.job, v.gate)
    case 'shed':
    case 'fuel':
    case 'stable':
    case 'cargo':
      return workshop(name, v.job)
    case 'resort':
      return hotel(!!v.full, v.job)
    case 'station':
    case 'armoury':
      return refuge(name === 'armoury', v.rounds ?? 0, v.shelf ?? 'gun')
    case 'guestShelter':
      return guests()
    case 'guestEscape':
      return stand(!!v.boat)
    case 'restaurant':
    case 'lodge':
    case 'control':
      return other(name)
    case 'jeep':
      return kit('prop.jeep', 0, 'wreck')
    case 'track':
    case 'locked':
    case 'roam':
    case 'townRoad':
      return paths(name)
    case 'fence':
    case 'moat':
      return edge(name === 'moat')
    case 'town':
      return town()
    case 'ground':
      return ground(v.terrain ?? 'grass', v.zone ?? 0, v.clear ?? [], v.coast ?? false)
    case 'field':
      return crop(!!v.grown)
  }
}
