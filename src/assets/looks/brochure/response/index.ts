import { Group } from 'three'
import type { ResponsePiece } from '../../../../contract/asset-names.ts'
import type { AssetInstance } from '../../../../contract/assets.ts'
import type { SpeciesId } from '../../../../contract/park.ts'
import { Cut, instance } from '../ink.ts'
import { lookStock } from '../press.ts'
import { enclosure, kit } from '../island/animals.ts'
import { islandCoat } from '../island/portraits.ts'
import type { Terrain } from '../island/land.ts'
import { crew, truck, rotorcraft } from './crews.ts'
import { bentGate, gates, pad, flightCage, hatchery } from './places.ts'

export type { ResponsePiece }
export type ResponseVariant = {
  count?: 2 | 4
  storm?: boolean
  outfit?: number
  far?: boolean
  torn?: boolean
}

export function responsePiece(piece: ResponsePiece, v: ResponseVariant = {}): AssetInstance {
  const { count = 4, far = false } = v
  const press = lookStock(piece === 'aviary' && v.torn ? 'breach' : 'builder')
  switch (piece) {
    case 'keepers':
      return crew(press, true, 2)
    case 'team':
      return crew(press, false, count)
    case 'van':
      return truck(press, 2, true)
    case 'truck':
      return truck(press, count, false)
    case 'helicopter':
      return rotorcraft(press, !!v.storm)
    case 'tracks':
      return bentGate(new Cut(press))
    case 'gates':
      return gates(press)
    case 'helipad':
      return pad(new Cut(press), far)
    case 'aviary':
      return flightCage(new Cut(press), !v.torn && far)
    case 'hatchery':
      return hatchery(new Cut(press), far)
    case 'guest': {
      const a = kit('person.guest', v.outfit ?? 0)
      a.root.scale.setScalar(4.5)
      return instance(a.root, { walk: 0.92, fall: 0.7 }, (clip, t) => {
        const hurt = clip === 'fall'
        const u = hurt ? Math.max(0, Math.min(1, t / 0.7)) : 0
        a.setPose(hurt ? 'death' : 'walk', hurt ? u : t)
        a.root.scale.setScalar(4.5 + u * 2.1)
        let side = -1
        a.root.traverse((node) => {
          if (node.name === 'arm') {
            node.rotation.z += side * 1.05 * u
            side = -side
          }
        })
      })
    }
  }
}

export function openPen(species: SpeciesId, terrain: Terrain, coat?: string | null) {
  const replacement = new Group()
  replacement.add(responsePiece('tracks').root)
  return enclosure(new Cut(lookStock('builder')), terrain, species, false, islandCoat(coat), replacement)
}
