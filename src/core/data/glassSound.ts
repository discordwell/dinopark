/** Every number of the glass tunnel's sounds (R351; src/game/sound/glassVoices.ts makes them). Levels are measured on the sound page. */
export const GLASS_SOUND = {
  /** What a pane is, whoever strikes it: its thump, and the partials it rings with. */
  lowHz: 96,
  ringHz: [831, 1377, 2210, 3270],
  ringSeconds: 0.5,
  crackHz: [2600, 6400],
  shardHz: [2300, 7200],
  claws: { steps: 9, gap: 0.085 },
  groan: [[118, 92, 0.5], [171, 139, 0.32]],
  givesSeconds: 1.5,
  level: { thud: 0.5, claws: 0.55, spit: 0.32, struck: 0.9, gives: 0.62, gone: 0.95 },
} as const satisfies { readonly crackHz: readonly [number, number]; readonly shardHz: readonly [number, number]; readonly [k: string]: unknown }
