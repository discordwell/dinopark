import { residents } from '../exhibits/views.ts'
export const prints = [
  'survey-open',
  'survey-far',
  'survey-wide',
  'park-open',
  'park-six',
  'park-far',
  'flock-open',
  'flock-far',
  'widest',
  'plaque',
  'unseen',
  'deck',
  'browse',
  ...residents.flatMap((s) => [s + '-open', s + '-near']),
  ...residents.map((s) => 'night-' + s),
]

const labels: Record<string, string> = {
  'survey-open': 'First park · opening',
  'survey-far': 'First park · far',
  'survey-wide': 'First park · whole island',
  'park-open': 'Six pens · opening',
  'park-six': 'Six pens · all residents',
  'park-far': 'Six pens · far',
  widest: 'Six pens · whole island',
  'flock-open': 'Flocks · opening',
  'flock-far': 'Flocks · far',
  plaque: 'Gate plaque',
  unseen: 'Unseen pen',
  deck: 'Feeding deck · haunch',
  browse: 'Feeding deck · browse',
}
export function caption(name: string) {
  if (labels[name]) return labels[name]!
  const [a, b] = name.split('-') as [string, string]
  const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
  return a === 'night'
    ? title(b) + ' · empty at night'
    : title(a) + ' · ' + (b === 'open' ? 'opening' : 'near')
}
