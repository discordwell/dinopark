export const species = [
  'compy',
  'gallimimus',
  'velociraptor',
  'dilophosaurus',
  'stegosaurus',
  'triceratops',
  'diplodocus',
  'apex',
] as const
export type Species = (typeof species)[number]
export const others = [
  'velociraptor',
  'dilophosaurus',
  'triceratops',
  'stegosaurus',
  'gallimimus',
  'diplodocus',
] as const
export const subjects = [...species, 'bite', 'dome', 'detail', 'roster', 'tracks', 'breakers'] as const
export type Subject = (typeof subjects)[number]
export const dome = [0, 1.37, 1.61, 1.77]
export const bite = [3.4, 3.7, 3.9, 4.33, 5.4, 6.5]
export const detail = [0, 0.16, 0.32, 0.57, 1.14, 6]
export const labels = ['In the mist', 'Under one lamp', 'In the dark']
export function captions(view: Subject) {
  switch (view) {
    case 'dome':
      return dome.map((t) => t + ' s from the cut')
    case 'bite':
      return bite.map((t) => t + ' s outside')
    case 'detail':
      return detail.map((t) => t + ' s from interception')
    case 'roster':
      return ['Okafor', 'Reyes', 'Dana', 'Marsh', 'Abara', 'Lindqvist']
    case 'breakers':
      return others.flatMap((kind) => [kind + ' · 3.7 s', kind + ' · 3.98 s'])
    case 'tracks':
      return [
        'Giltjaw · fallen gallimimus',
        'Raptor · drag across the path',
        'Triceratops · bent grille',
        'Stegosaurus · four tail spikes',
      ]
    default:
      return [
        'Warning · 18 m',
        'Shadow · 10 m',
        view === 'stegosaurus'
          ? 'Swing · 24 m'
          : view === 'gallimimus'
            ? 'Bolt · 8 m'
            : ['compy', 'dilophosaurus', 'velociraptor'].includes(view)
              ? 'Crouch · 8 m'
              : 'Wind-up · 6 m',
        view === 'stegosaurus'
          ? 'Strike · 24 m'
          : view === 'gallimimus'
            ? 'Flight · 10 m'
            : view === 'diplodocus'
              ? 'Stamp · 6 m'
              : ['apex', 'triceratops'].includes(view)
                ? 'Contact · 2.5 m'
                : 'Contact · 1.2 m',
      ]
        .flatMap((row) => labels.map((light) => row + ' / ' + light))
        .concat([
          'Crouched sight line · 9 m / One lamp',
          'Warning · 9 m / Flare',
          'Warning · 36 m / Beyond the draw distance',
          ...labels.map((light) =>
            (['compy', 'gallimimus', 'velociraptor', 'dilophosaurus'].includes(view)
              ? 'Close warning · 8 m / '
              : 'On its ground · 6 m / ') + light,
          ),
        ])
  }
}
