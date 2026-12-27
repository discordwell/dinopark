import type { AssetDef } from '../../contract/assets.ts'
import { person, type Wardrobe } from '../kit/people.ts'

const clothes = { role: 'keeper', shirt: '#8ca779', trousers: '#4c6862', accent: '#d9bb67', crown: 'brim' } as const
const anybody = person('person.keeper', { ...clothes, skin: '#ab6f4b', hair: '#513b33', width: .91 })

/**
 * The six by name (R410), in the order of core/data/risk's ROSTER, in the clothes every keeper wears: each has the skin, the hair, the head and the build
 * people/detail.ts gives him, and his own colour at the collar. He carries what a keeper carries.
 */
const SIX: readonly Partial<Wardrobe>[] = [
  { skin: '#945f46', hair: '#443a32', crown: 'brim', accent: '#ffd02c', width: 1.07, stature: 1 },      // Okafor
  { skin: '#774c39', hair: '#392f2b', crown: 'curls', accent: '#83cef5', width: 1.13, stature: .94 },   // Reyes
  { skin: '#c38a67', hair: '#493530', crown: 'boonie', accent: '#b7d842', width: .93, stature: 1.01 },  // Dana
  { skin: '#ad7551', hair: '#6d5141', crown: 'beret', accent: '#ca82d8', width: 1.04, stature: 1.02 },  // Marsh
  { skin: '#9d694e', hair: '#433933', crown: 'swept', accent: '#56d6b2', width: .99, stature: .96 },    // Abara
  { skin: '#d4a181', hair: '#5f392c', crown: 'bun', accent: '#ff284b', width: .90, stature: .99 },      // Lindqvist
]
const six = SIX.map((w) => person('person.keeper', { ...clothes, ...w } as Wardrobe))
/** Variants 0 and 1 are nobody in particular; from `KEEPER_SIX` on, the six. */
export const KEEPER_SIX = 2
export const keeper: AssetDef = { ...anybody, make: (variant = 0) => (six[Math.trunc(variant) - KEEPER_SIX] ?? anybody).make() }
