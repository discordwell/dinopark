export const views = { heads: 'Crates & lots', map: 'Herds & pens', visitors: 'Letters & guests', land: 'Survey', tools: 'On the ground' }
export type View = keyof typeof views
export const kinds = [
  'gallimimus', 'velociraptor', 'dilophosaurus', 'triceratops', 'stegosaurus', 'diplodocus', 'tyrannosaurus',
] as const

declare global {
  interface Window {
    marksPrint: { calls: number; triangles: number }
  }
}
