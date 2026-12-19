// Load directly only after landing. Keep this module off the brochure barrel
// and outside assets/*.ts, whose definitions register eagerly in both looks.
import type { IslandPiece } from '../../../../contract/asset-names.ts'
import type { AssetInstance } from '../../../../contract/assets.ts'
import type { SpeciesId } from '../../../../contract/park.ts'
import { setCoat } from '../coats.ts'
import { islandCoat } from './portraits.ts'
import { Cut, instance, PI } from '../ink.ts'
import { lookStock } from '../press.ts'
import { coastline, turf, type Reserve, type Terrain } from './land.ts'
import { control, crate, plane, resort, strip, town } from './arrival.ts'
import { enclosure, kit, mark, resident } from './animals.ts'
import {
  border,
  escapeStand,
  field,
  fuel,
  lodge,
  paths,
  restaurant,
  saddle,
  shelter,
  stalls,
  taxi,
} from './facilities.ts'
export type { IslandPiece }
export { zoneCentre, terrains, type Terrain, type Reserve } from './land.ts'
export { zoneEdge, type Edge, type Focus } from './edge.ts'
export { settingIcon, settings, settingPin, buildIcon, type Setting, type BuildIcon } from './icons.ts'
export { sign, headIcon, keep, rating, type SignPart, type Count } from './sign.ts'
export { animalHead, islandCoat } from './portraits.ts'
export { hunterFace, rexWish } from './visitors.ts'
export { ridingIcon, wheelZoom, landIcon, type LandMark } from './marks.ts'
export { penSide } from './animals.ts'
export { tourRoute, walkRoute } from './facilities.ts'

export type IslandVariant = {
  far?: boolean
  terrain?: Terrain
  zone?: number
  clear?: readonly Reserve[]
  species?: SpeciesId
  coat?: string | null
  name?: string
  full?: boolean
  runway?: boolean
  grown?: boolean
  boat?: boolean
  outfit?: number
}
export function islandPiece(name: IslandPiece, variant: IslandVariant = {}): AssetInstance {
  const { far = false, terrain = 'grass', species = 'gallimimus' } = variant
  const m = new Cut(lookStock('builder'))
  switch (name) {
    case 'sea':
      coastline(m)
      return instance(m.finish(false))
    case 'ground':
      return instance(turf(m, terrain, variant.zone ?? 0, far, variant.clear ?? []))
    case 'town':
      town(m, far)
      break
    case 'airstrip':
    case 'runway':
      strip(m, name === 'runway')
      return instance(m.finish(false))
    case 'plane':
      plane(m, !!variant.runway)
      break
    case 'control':
      control(m)
      break
    case 'crate':
      return crate(m, variant.name)
    case 'resort':
      resort(m, !!variant.full, far)
      break
    case 'pen': {
      const a = enclosure(m, terrain, species, far)
      if (far) setCoat(a, islandCoat(variant.coat))
      return a
    }
    case 'locked':
    case 'track':
    case 'roam':
      paths(m, name)
      return instance(m.finish(false))
    case 'shed':
      stalls(m, false)
      break
    case 'lodge':
      lodge(m)
      break
    case 'fuel':
      fuel(m)
      break
    case 'station':
    case 'armoury': {
      const a = kit('station.security', name === 'station' ? 0 : 24)
      a.setPose('staffed', 0)
      a.root.scale.setScalar(5.4)
      return a
    }
    case 'jeep':
      taxi(m)
      break
    case 'fence':
    case 'moat':
      border(m, name === 'moat')
      break
    case 'guestShelter':
      shelter(m)
      break
    case 'guestEscape':
      escapeStand(m, !!variant.boat)
      break
    case 'stable': {
      stalls(m, true)
      const root = m.finish()
      const mount = kit('animal.triceratops')
      mount.setPose('idle', 0)
      const seat = new Cut(m.press)
      saddle(seat)
      mount.root.add(seat.finish())
      mount.root.position.set(2, 0, 28)
      mount.root.rotation.y = PI * 0.66
      mount.root.scale.setScalar(4)
      root.add(mount.root)
      return instance(root)
    }
    case 'field':
      field(m, !!variant.grown, far)
      break
    case 'restaurant':
      restaurant(m)
      break
    case 'animal': {
      const a = far ? mark(m, species) : resident(species)
      if (far) a.setPose('idle', 0)
      if (variant.coat) setCoat(a, islandCoat(variant.coat))
      return a
    }
    case 'walker': {
      const a = kit('person.guest', variant.outfit ?? 0)
      a.root.scale.setScalar(far ? 7 : 4.5)
      return a
    }
  }
  return instance(m.finish())
}
