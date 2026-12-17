/**
 * Table 3.5 of docs/design/01-mechanics.md: the species. Every row carries its builder meaning and
 * its breach meaning. Six species after ruling R1; the lab's compys are a pack row.
 */
import type { PackSpec, SpeciesSpec } from '../../contract/catalog.ts'
import type { PackSpecies, SpeciesId } from '../../contract/park.ts'

export const SPECIES: Readonly<Record<SpeciesId, SpeciesSpec>> = {
  gallimimus: {
    id: 'gallimimus',
    name: 'Gallimimus',
    asset: 'animal.gallimimus',
    builder: { side: 3, diet: 'herb', awe: 3, menace: 1, priceM: 3, starter: true, meaning: 'A cheap, gentle starter: a flock that runs past the fence.' },
    breach: { strength: 1, role: { kind: 'flock' }, getsOutOnTie: false, speedWorld: 8, meaning: 'A harmless flock that flees.' },
  },
  stegosaurus: {
    id: 'stegosaurus',
    name: 'Stegosaurus',
    asset: 'animal.stegosaurus',
    builder: { side: 4, diet: 'herb', awe: 5, menace: 2, priceM: 6, starter: true, meaning: 'A plated giant that wins demo day for a starter.' },
    breach: { strength: 2, role: { kind: 'large', attack: 'tailSwing' }, getsOutOnTie: false, speedWorld: 3.5, meaning: 'Large; swings its tail at anyone within 1 cell and does not chase.' },
  },
  triceratops: {
    id: 'triceratops',
    name: 'Triceratops',
    asset: 'animal.triceratops',
    builder: { side: 4, diet: 'herb', awe: 6, menace: 3, priceM: 8, starter: false, meaning: 'The crowd-pleasing herbivore; makes predators near it hungry.' },
    breach: { strength: 2, role: { kind: 'large', attack: 'charge' }, getsOutOnTie: false, speedWorld: 8, meaning: 'Large; charges in a straight line.' },
  },
  dilophosaurus: {
    id: 'dilophosaurus',
    name: 'Dilophosaurus',
    asset: 'animal.dilophosaurus',
    builder: { side: 3, diet: 'pred', awe: 4, menace: 5, priceM: 5, starter: true, meaning: 'A small predator with a big frill: fear for little money.' },
    breach: { strength: 1, role: { kind: 'fodder', packsWhenLoose: 1 }, getsOutOnTie: false, speedWorld: 6, meaning: 'Fodder: one pack when loose.' },
  },
  velociraptor: {
    id: 'velociraptor',
    name: 'Velociraptor',
    asset: 'animal.velociraptor',
    builder: { side: 3, diet: 'pred', awe: 5, menace: 7, priceM: 9, starter: false, meaning: 'Clever pack hunters behind any fence you can afford.' },
    breach: { strength: 2, role: { kind: 'fodder', packsWhenLoose: 2 }, getsOutOnTie: true, speedWorld: 7, meaning: 'Fodder: two packs when loose; gets out on a tie.' },
  },
  tyrannosaurus: {
    id: 'tyrannosaurus',
    name: 'Tyrannosaurus',
    asset: 'animal.apex',
    builder: { side: 5, diet: 'pred', awe: 9, menace: 9, priceM: 18, starter: false, meaning: 'The headline investors pay for: the biggest multiple in the park.' },
    breach: { strength: 3, role: { kind: 'large', attack: 'hunt' }, getsOutOnTie: false, speedWorld: 5, meaning: 'Large; hunts. As the headline it breaks into the bunker and cannot be killed.' },
  },
}

export const SPECIES_IDS = Object.keys(SPECIES) as readonly SpeciesId[]

export const PACKS: Readonly<Record<PackSpecies, PackSpec>> = {
  compy: { id: 'compy', name: 'Compsognathus', asset: 'animal.compy', strength: 1, speedWorld: 6, meaning: 'Not exhibited: fodder from the lab and the crowd.' },
  dilophosaurus: { id: 'dilophosaurus', name: 'Dilophosaurus', asset: 'animal.dilophosaurus', strength: 1, speedWorld: 6, meaning: 'A loose dilophosaurus pack.' },
  velociraptor: { id: 'velociraptor', name: 'Velociraptor', asset: 'animal.velociraptor', strength: 2, speedWorld: 7, meaning: 'A loose raptor pack.' },
}
