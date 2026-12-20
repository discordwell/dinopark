export const zones = ['zoo', 'safari', 'hunt', 'stable', 'aviary', 'breeding'] as const
export type Zone = (typeof zones)[number]
export const beats = [0, 2, 5.6, 17, 21, 46, 106, 160]
export const move = [0, 0.13, 0.3, 0.52, 0.8, 1, 1.1, 1.2, 1.4, 1.64, 1.85, 2]
export const finish = [39.99, 40.02, 45, 60.46, 60.94, 61.23, 61.42, 61.693]
const group = (key: string, times: number[]) => times.map((t) => key + '-' + t)
export const photos = [
  ...group('out', move),
  ...group('back', move),
  'grade',
  'baseline',
  ...zones.flatMap((z) => group(z, beats)),
  'zoo-10',
  'zoo-45',
  'carry',
  'zoo-143.6',
  'units',
  'controls',
  'targets',
  'orders',
  'gates',
  'island',
  'survey',
  'road',
  'near',
  'far',
  'nearOpen',
  'farOpen',
  'net',
  ...group('end', finish),
]
