import type { SpeciesId } from '../../../../contract/park.ts'
import { coatInk, coatTin, type Coat } from '../coats.ts'
import { coatParts, isMixed } from '../../../../core/data/coatMix.ts'
import { cutKey, lookOf, type Genes } from '../../../../core/data/genes.ts'
import { cream, path, svg } from '../ui/print.ts'
import { ownHead } from './ownHeads.ts'

// Match the main hide on the day rigs. The small sign has its own count
// colours, including red for hunger, so it deliberately stays separate.
export const natural: Record<SpeciesId, string> = {
  gallimimus: '#ff8c0b',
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
    'M3 27Q12 24 7 14C2 3 15 0 21 8Q30 10 30 16L18 15Q23 22 14 30Q7 31 3 27Z M14 9h.7v1h-.7Z',
    'M21 9Q28 10 30 16L19 14 22 12Z M8 16L18 17 19 20 9 19Z M7 7L2 4 10 5',
  ],
  velociraptor: [
    'M2 27L7 17 2 12 9 13 2 4 11 8 9 3Q16 4 21 12L29 15Q32 22 24 22L17 21 12 30Z M15 11h1v1h-1Z',
    'M14 16L30 17Q30 25 14 16Z M7 18L11 20 6 21 M5 24L9 25',
  ],
  triceratops: [
    'M7 28L8 23Q0 22 4 16Q0 12 5 9Q4 3 10 5Q14 0 17 7L20 14 29 19 27 25Q23 28 16 24L15 30Z M14 17h.6v1h-.6Z',
    'M11 12L21 2 17 14Z M22 17L30 12 28 20Z M28 23L22 22 25 26 M7 10L9 14 M7 18L9 20',
  ],
  tyrannosaurus: [
    'M2 28L4 12Q4 3 12 3L24 4Q30 4 30 15L14 15 23 22Q22 27 14 25L12 30Z M11 9h1v1h-1Z M25 10h.2',
    'M14 15H29L26 21 23 16 20 20 17 15Z M4 15L8 17 4 19 M3 21L7 23 3 25',
  ],
  dilophosaurus: [
    'M3 28L6 17Q1 8 6 3Q12 1 15 9C19 -1 26 3 22 13L30 16Q30 24 17 21L12 30Z M12 14h.6v1h-.6Z',
    'M5 11Q14 8 22 12 M15 9V11 M15 18H29Q26 26 15 18Z M7 20L12 25',
  ],
  stegosaurus: [
    'M2 26V11L7 3 12 6 13 13 18 7 22 11 21 16Q29 16 30 23Q30 28 16 26L13 29Z M20 20h1v1h-1Z',
    'M2 16L8 14 13 17 16 15 21 16 M16 26L27 26 29 23 M7 20L11 23',
  ],
  diplodocus: [
    'M2 28Q10 25 10 12Q10 3 16 3Q20 3 22 6L29 7Q32 13 26 14L19 14Q20 26 13 30Z M15 8h.7v.7h-.7Z',
    'M14 29Q20 24 18 12L29 11 M10 17L13 18 M9 21L12 22 M7 25L10 26',
  ],
}

// A white glint off the shoulder separates a chosen colour from a
// similar native hide (especially ochre on the gold runner).
function glint(species: SpeciesId) {
  const top = species === 'triceratops' || species === 'stegosaurus'
  return ` M27 ${top ? 1 : 24}l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1Z`
}

export function islandCoat(value?: string | null): Coat | null {
  return coatTin(value)
}

export function profile(species: SpeciesId, coat: Coat | null = null) {
  const [hide, details] = cuts[species]
  return path(coat ? coatInk[coat] : natural[species], hide, 2.5) + path(cream, details + (coat ? glint(species) : ''), 1.6)
}

/** A head in two coats: its body's ink, and its back's over the crown. */
function halves(species: SpeciesId, value: string) {
  const [hide, details] = cuts[species], p = coatParts(value)
  const tin = (c: string | null): string => (c && Object.hasOwn(coatInk, c) ? coatInk[c as Coat] : natural[species])
  const id = `h${species}${value.replace('+', '-')}`
  return `<clipPath id="${id}"><path d="M0 0H32V11L0 19Z"/></clipPath>` + path(tin(p.body), hide, 2.5) + `<g clip-path="url(#${id})">${path(tin(p.back), hide, 2.5)}</g>` + path(cream, details, 1.6)
}

const prints = new Map<string, string>()
/** A kind's head in a coat, and, for an animal of its own, with the crown and the marking it was born with. */
export function animalHead(species: SpeciesId, value?: string | null, genes?: Genes) {
  const coat = islandCoat(value)
  const look = genes && lookOf(species, genes)
  const key = species + (value ?? '') + cutKey(look)
  let art = prints.get(key)
  if (!art) {
    const print = isMixed(value) ? halves(species, value!) : profile(species, coat)
    const back = coatParts(value).back
    art = svg(32, 32, look ? ownHead(species, look, print, cuts[species][0].split('Z')[0]! + 'Z', back && Object.hasOwn(coatInk, back) ? coatInk[back as Coat] : '#fa5334') : print)
    prints.set(key, art)
  }
  return art
}
