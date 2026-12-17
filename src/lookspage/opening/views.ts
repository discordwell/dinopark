export const names = [
  'opening.dome',
  'opening.claw',
  'opening.tunnel',
  'opening.door',
  'opening.map',
  'fp.map',
  'fp.hands',
  'fp.rifle',
  'fp.flare',
] as const
export const views = [
  'scene-cut',
  'scene-tear',
  'scene-grab',
  'scene-tunnel',
  'scene-run',
  'scene-door',
  'scene-map',
  ...names.flatMap((name) => [name + '-breach', name + '-builder']),
  'set-pair',
  'set-builder',
]
