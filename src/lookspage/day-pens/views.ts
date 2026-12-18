import { residents } from '../exhibits/views.ts'
export const prints = [
  'park-open',
  'park-far',
  'widest',
  'plaque',
  'unseen',
  'deck',
  ...residents.flatMap((s) => [s + '-open', s + '-near']),
  ...residents.map((s) => 'night-' + s),
]
