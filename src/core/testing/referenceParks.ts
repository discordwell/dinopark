/**
 * The test door's reference parks: their names, where the built page finds them, and the one line
 * the test page says of each. The parks themselves are saves (src/core/save.ts) in
 * public/test/parks/, written by `node tools/reference-parks.ts`, and load as a saved game does.
 */
export const REFERENCE_PARKS = {
  compact: 'A linear park: one walk out from the gate and back, three animals, every relay a short way from the door.',
  sprawling: 'The same three animals on a loop round the whole map, stations and relays at its far corners.',
  exposed: 'A badly defended park: a T. rex, dilophosaurus and stegosaurus all behind wire, one station at the far end of the walk.',
} as const

export type ReferenceParkName = keyof typeof REFERENCE_PARKS

export const REFERENCE_PARK_NAMES = Object.keys(REFERENCE_PARKS) as ReferenceParkName[]

export const isReferencePark = (name: string | null): name is ReferenceParkName => name !== null && Object.hasOwn(REFERENCE_PARKS, name)

/** A park's file, relative to the game's page (index.html): public/test/parks/<name>.json in the repository. */
export const referenceParkFile = (name: ReferenceParkName): string => `test/parks/${name}.json`
