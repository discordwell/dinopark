/**
 * The pens' own looks (R301): the grounds, plantings, fences and signs a player chooses among, 0 always the pen as it
 * comes. Colours only: what a fence is made of, and what holds an animal, is seen as before.
 */
import { blue, gold, ink, paper, red, sea } from './ink.ts'

export interface GroundLook {
  readonly floor: string
  readonly bed: string
  readonly trail: string
  readonly dust: string
  readonly light: string
  readonly shade: string
  readonly rock: readonly [string, string, string]
}
export interface PlantLook {
  readonly leaves: readonly [string, string, string]
  readonly flower: string
  readonly crown: 'fan' | 'pine' | 'fern' | 'thorn' | 'orchard'
}
/** A fence's five inks: its posts, the band along its top and that band's upper face, the cap on a post, its foot. */
export interface FenceLook {
  readonly post: string
  readonly band: string
  readonly crest: string
  readonly cap: string
  readonly foot: string
}
export interface SignLook {
  readonly field: string
  readonly line: string
}

export const PEN_LOOKS = {
  ground: [
    null,
    { floor: '#8fd44f', bed: '#5fae47', trail: '#c7e26a', dust: '#f2e08a', light: '#aee35c', shade: '#74c04a', rock: ['#6f6a5c', '#a39a80', '#e3d6b0'] },
    { floor: '#e08a4a', bed: '#b8592f', trail: '#f3b06a', dust: '#ffdc9a', light: '#eda05c', shade: '#cc7440', rock: ['#7e3f34', '#b8623f', '#f2a067'] },
    { floor: '#f6dc9a', bed: '#dcb870', trail: '#ffeebf', dust: '#fff7dc', light: '#fde8b0', shade: '#e8c983', rock: ['#a47d56', '#d2a874', '#f7dcae'] },
    { floor: '#a98bd6', bed: '#7d63b4', trail: '#cdb4ea', dust: '#f0dcf5', light: '#bda1e4', shade: '#9276c6', rock: ['#54506e', '#8680a2', '#cfc7e2'] },
    { floor: '#dfeef2', bed: '#a9c9d6', trail: '#f4fbfc', dust: '#ffffff', light: '#eef8fa', shade: '#c6dde6', rock: ['#5b7386', '#8fa9ba', '#d8e8ee'] },
  ] as readonly (GroundLook | null)[],
  plants: [
    null,
    { leaves: ['#136855', '#18946b', '#77d76b'], flower: '#fffaba', crown: 'fan' },
    { leaves: ['#1c5a4c', '#2c7f58', '#5cae57'], flower: '#ff793a', crown: 'pine' },
    { leaves: ['#b0457f', '#f0719f', '#ffb3cd'], flower: '#ff6fa3', crown: 'orchard' },
    { leaves: ['#8c3a2c', '#d9622b', '#ffb03a'], flower: '#ffd257', crown: 'orchard' },
  ] as readonly (PlantLook | null)[],
  fence: [
    null,
    { post: '#b0683a', band: '#8a4a2a', crest: '#d98f52', cap: '#d98f52', foot: '#5f3220' },
    { post: paper, band: red, crest: '#ff7a63', cap: red, foot: '#ae3537' },
    { post: '#ffffff', band: '#ffffff', crest: '#ffffff', cap: '#dfe9ee', foot: '#b9c8d2' },
    { post: ink, band: ink, crest: '#2f5a70', cap: gold, foot: ink },
    { post: '#fff5d5', band: '#8f63d9', crest: '#b592ef', cap: '#ff6fa3', foot: '#5f3fa0' },
  ] as readonly (FenceLook | null)[],
  sign: [
    null,
    { field: red, line: paper },
    { field: '#2f9e4b', line: '#d9f06a' },
    { field: '#8f63d9', line: '#ff9dc0' },
  ] as readonly (SignLook | null)[],
} as const

/** The wire fence as it comes, in the same five inks. */
export const WIRE_AS_IT_COMES: FenceLook = { post: paper, band: sea, crest: blue, cap: gold, foot: sea }
export const ELECTRIC_AS_IT_COMES: FenceLook = { post: paper, band: gold, crest: gold, cap: gold, foot: sea }

/** A fence bay's variant for a look, near or as the wide plan folds it (81 as it comes). */
export const fenceVariant = (look: number, far = false): number => (look ? (far ? 300 : 200) + look : far ? 81 : 0)
export const fenceLook = (variant: number): { readonly look: FenceLook | null; readonly far: boolean } =>
  variant > 200 && variant < 400 ? { look: PEN_LOOKS.fence[variant % 100] ?? null, far: variant >= 300 } : { look: null, far: variant === 81 }
