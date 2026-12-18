export const residents = [
  'gallimimus',
  'stegosaurus',
  'triceratops',
  'diplodocus',
  'dilophosaurus',
  'velociraptor',
  'tyrannosaurus',
  'compy',
] as const
export type Resident = (typeof residents)[number]
export const views = [
  'middle',
  'wide',
  'neighbours',
  ...residents,
  'plaza',
  'command',
  'reach',
  'night-gate',
  ...residents.map((s) => 'night-' + s),
  'night-plaza',
  'night-command',
]
