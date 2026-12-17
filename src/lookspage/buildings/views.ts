export const names = [
  'building.lab',
  'building.bunker',
  'station.security',
  'platform.viewing',
  'platform.deck',
  'building.strongpoint',
  'vehicle.helicopter',
] as const
export type Subject = (typeof names)[number]
export const views = [
  ...names.flatMap((name) => [name + '-builder', name + '-breach']),
  'set-builder',
  'set-pair',
]
