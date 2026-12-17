export const signals = ['walk', 'fence', 'fault', 'live', 'staffed', 'shelter', 'command', 'visitor', 'rescue'] as const
export const surfaces = [
  'inside-wall', 'outside', 'dome', 'lab', 'gate', 'electric', 'heavy', 'broken', 'rail', 'wire',
  'rig', 'platform', 'box', 'post', 'apex-hide', 'apex-leg', 'diplodocus-hide', 'diplodocus-leg',
  'triceratops-hide', 'triceratops-leg', 'stegosaurus-hide', 'stegosaurus-leg',
] as const
export const groups = {
  turn: Array.from({ length: 8 }, (_, i) => 'turn-' + i),
  lights: signals.flatMap(kind => [120, 40, 10].map(d => kind + '-' + d)),
  station: ['staffed', 'shelter'].flatMap(kind => ['30', 'door', 'inside'].map(at => kind + '-' + at)),
  relay: ['fault', 'live'].flatMap(kind => ['walk', 'hold', 'feed'].map(at => kind + '-' + at)),
  detail: ['staffed-counter', 'fault-hand', 'live-hand', 'shelter-counter', 'staffed-5', 'shelter-5'],
  landing: ['rescue-680', 'rescue-250', 'rescue-70', 'lock', 'stairs', 'pad'],
  ...Object.fromEntries(surfaces.map(name => [name, [.5, 1, 2].map(d => 'near-' + name + '-' + d)])),
}
export const views = Object.values(groups).flat()
