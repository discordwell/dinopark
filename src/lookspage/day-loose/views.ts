import { residents } from '../exhibits/views.ts'

export const pairs = [
  ...residents.flatMap((s) => [s + '-40', s + '-60']),
  'velociraptor-90',
  'velociraptor-135',
  'velociraptor-200',
  'river-273',
  'river-legacy',
]
export const views = [
  ...pairs,
  'gate',
  'bay',
  'scatter',
  'leaving',
  'crossing',
  'arriving',
  'stun',
  'home',
  'injured',
  'lethal',
  'watched',
  'unwatched',
]
