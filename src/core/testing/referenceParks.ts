/**
 * The test door's reference parks: their names and the one line the test page says of each. Each is
 * built by its scripted player (tools/test-door/parks.ts) where it is used, by the test page at load
 * and by the tests, always from the rules of the same build, so no copy of one can go stale.
 */
export const REFERENCE_PARKS = {
  compact: 'A linear park: one walk out from the gate and back, three animals, every relay a short way from the door.',
  sprawling: 'The same three animals on a loop round the whole map, stations and relays at its far corners.',
  exposed: 'A badly defended park: a T. rex, dilophosaurus and stegosaurus all behind wire, one station at the far end of the walk.',
} as const

export type ReferenceParkName = keyof typeof REFERENCE_PARKS

export const REFERENCE_PARK_NAMES = Object.keys(REFERENCE_PARKS) as ReferenceParkName[]

export const isReferencePark = (name: string | null): name is ReferenceParkName => name !== null && Object.hasOwn(REFERENCE_PARKS, name)
