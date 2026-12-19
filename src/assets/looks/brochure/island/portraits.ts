import type { SpeciesId } from '../../../../contract/park.ts'
import { coatInk, type Coat } from '../coats.ts'
import { cream, path, svg } from '../ui/print.ts'

// Match the main hide on the day rigs. The small sign has its own count
// colours, including red for hunger, so it deliberately stays separate.
export const natural: Record<SpeciesId, string> = {
  gallimimus: '#ffb813',
  velociraptor: '#0875ed',
  triceratops: '#15d4b0',
  tyrannosaurus: '#ff7014',
  dilophosaurus: '#ff9115',
  stegosaurus: '#ac44b7',
  diplodocus: '#258cf6',
}

// One cut for the hide and eye, one cream overprint. Leave enough of the
// neck on the die to tell the seven silhouettes apart in the same tin.
const cuts: Record<SpeciesId, [string, string]> = {
  gallimimus: [
    'M3 28Q12 22 8 15C4 4 16 1 21 9L29 12 30 16 18 16Q22 24 14 30Z M15 10v1',
    'M21 10L29 12 30 16 20 15 23 13Z M9 16L18 17V20L10 19Z M8 7L3 4 11 5',
  ],
  velociraptor: [
    'M2 28L7 17 2 12 8 13 2 4 11 8 9 3 18 8 22 13 30 16 29 21 17 21 12 30Z M16 12v1',
    'M14 17L30 18 28 22 19 22Z M7 18L12 20 6 21 M5 23L10 25 4 26',
  ],
  triceratops: [
    'M7 27L8 23Q1 21 4 16Q0 12 5 9Q4 3 10 5Q14 0 17 7L20 14 29 19 27 25 21 26 16 24 15 29Z M15 17v1',
    'M12 13L25 3 18 14Z M22 17L30 12 28 20Z M28 23L22 22 25 26 M7 10L9 14 M7 17L9 19',
  ],
  tyrannosaurus: [
    'M2 29L4 11 9 4H23L29 7 30 16 15 16 25 22 24 25 14 24 13 30Z M12 10v1 M25 11h.2',
    'M14 16H29L26 21 23 17 20 20 18 16Z M4 15L9 17 4 19 M3 22L8 24 3 26',
  ],
  dilophosaurus: [
    'M3 29L6 17Q2 8 6 3Q12 2 15 9Q19 1 23 4Q25 8 22 13L30 16 28 22 17 21 13 30Z M13 14v1',
    'M5 11Q14 8 22 12 M15 9L15 11 M15 18L29 18 27 22 18 21Z M7 20L12 25',
  ],
  stegosaurus: [
    'M2 26V13L6 5 11 7 14 13 18 9 22 12 22 17Q29 17 30 23L26 27 16 26 13 29Z M20 21h.3',
    'M3 17L10 19 14 14 17 18 22 17 M3 17L8 13 6 6 M16 26L27 26 29 23 M8 23L12 24',
  ],
  diplodocus: [
    'M2 29Q10 26 10 12Q10 3 16 3Q20 3 22 6L30 7 29 13 19 14Q20 26 13 30Z M16 8v.5',
    'M14 29Q20 24 18 13L29 12 30 9 M10 17L13 18 M9 21L12 22 M7 25L10 26',
  ],
}

export function islandCoat(value?: string | null): Coat | null {
  return value && Object.hasOwn(coatInk, value) ? (value as Coat) : null
}

export function profile(species: SpeciesId, coat: Coat | null = null) {
  const [hide, details] = cuts[species]
  return path(coat ? coatInk[coat] : natural[species], hide, 2.5) + path(cream, details, 1.8)
}

const prints = new Map<string, string>()
export function animalHead(species: SpeciesId, value?: string | null) {
  const coat = islandCoat(value)
  const key = species + (coat ?? '')
  let art = prints.get(key)
  if (!art) {
    art = svg(32, 32, profile(species, coat))
    prints.set(key, art)
  }
  return art
}
