/**
 * The species table (section 3 of docs/design/01-mechanics.md). Every row carries its builder
 * meaning and its breach meaning. Six species after ruling R1; the lab's compys are a pack row.
 */
import type { PackSpec, SpeciesSpec } from '../../contract/catalog.ts'
import type { PackSpecies, SpeciesId } from '../../contract/park.ts'

export const SPECIES: Readonly<Record<SpeciesId, SpeciesSpec>> = {
  gallimimus: {
    id: 'gallimimus',
    label: 'Gallimimus',
    asset: 'animal.gallimimus',
    builder: { penSide: 3, diet: 'herbivore', awe: 3, menace: 1, priceM: 3, quirks: ['starter'], meaning: 'A cheap, gentle starter: a flock that runs past the fence.' },
    breach: { strength: 1, role: { kind: 'flock' }, meaning: 'A harmless flock that scatters across the walk.' },
  },
  stegosaurus: {
    id: 'stegosaurus',
    label: 'Stegosaurus',
    asset: 'animal.stegosaurus',
    builder: { penSide: 4, diet: 'herbivore', awe: 5, menace: 2, priceM: 6, quirks: ['starter'], meaning: 'A plated giant that wins demo day for a starter.' },
    breach: { strength: 2, role: { kind: 'large', behaviour: 'slow' }, meaning: 'A large, slow animal that holds its territory and swings its tail.' },
  },
  triceratops: {
    id: 'triceratops',
    label: 'Triceratops',
    asset: 'animal.triceratops',
    builder: { penSide: 4, diet: 'herbivore', awe: 6, menace: 3, priceM: 8, quirks: [], meaning: 'The crowd favourite herbivore; makes predators beside it hungry.' },
    breach: { strength: 2, role: { kind: 'large', behaviour: 'charges' }, meaning: 'A large animal that charges anyone in its territory.' },
  },
  dilophosaurus: {
    id: 'dilophosaurus',
    label: 'Dilophosaurus',
    asset: 'animal.dilophosaurus',
    builder: { penSide: 3, diet: 'predator', awe: 4, menace: 5, priceM: 5, quirks: ['starter'], meaning: 'A small predator with a big frill: fear for little money.' },
    breach: { strength: 1, role: { kind: 'fodder', packs: 1, packSpecies: 'dilophosaurus' }, meaning: 'One fodder pack at its own relay.' },
  },
  velociraptor: {
    id: 'velociraptor',
    label: 'Velociraptor',
    asset: 'animal.velociraptor',
    builder: { penSide: 3, diet: 'predator', awe: 5, menace: 7, priceM: 9, quirks: ['clever'], meaning: 'Clever pack hunters: break out when strength equals the fence tier.' },
    breach: { strength: 2, role: { kind: 'fodder', packs: 2, packSpecies: 'velociraptor' }, meaning: 'Two fodder packs that jump at you; always loose.' },
  },
  tyrannosaurus: {
    id: 'tyrannosaurus',
    label: 'Tyrannosaurus',
    asset: 'animal.apex',
    builder: { penSide: 5, diet: 'predator', awe: 9, menace: 9, priceM: 18, quirks: [], meaning: 'The headline investors pay for: the biggest multiple in the park.' },
    breach: { strength: 3, role: { kind: 'large', behaviour: 'hunts' }, meaning: 'The animal you avoid; as the headline it breaks into the bunker and hunts you.' },
  },
}

export const SPECIES_IDS = Object.keys(SPECIES) as readonly SpeciesId[]

export const PACKS: Readonly<Record<PackSpecies, PackSpec>> = {
  compy: { id: 'compy', label: 'Compsognathus', asset: 'animal.compy', strength: 1, meaning: 'Bred in the lab hatchery; never exhibited. Packs feed on the IPO crowd.' },
  dilophosaurus: { id: 'dilophosaurus', label: 'Dilophosaurus', asset: 'animal.dilophosaurus', strength: 1, meaning: 'A loose dilophosaurus pack.' },
  velociraptor: { id: 'velociraptor', label: 'Velociraptor', asset: 'animal.velociraptor', strength: 2, meaning: 'A loose raptor pack.' },
}
