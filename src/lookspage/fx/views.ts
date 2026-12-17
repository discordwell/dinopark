export const subjects = [
  'fx.muzzle',
  'fx.tracer',
  'fx.flare-glow',
  'fx.spark',
  'fx.blood',
  'fx.dust',
  'fx.stun',
  'marker.team',
  'marker.incident',
  'marker.relay',
] as const

export const views = [
  'fx-night',
  'console-day',
  'set-pair',
  'set-builder',
  ...subjects.flatMap((name) => [name + '-builder', name + '-breach']),
]
