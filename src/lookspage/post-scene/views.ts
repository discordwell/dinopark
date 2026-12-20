import type { SaveClip, SaveHunter } from '../../assets/looks/brochure/save.ts'

export type Study = {
  name: string
  columns: number
  rows: string[]
  frames: string[]
  pair?: { hunter: SaveHunter; clip: SaveClip }
}

export const views: Record<string, Study> = {}
export const route = [0, .56, 1.04, 1.4, 1.83, 2, 2.29, 2.5, 2.8, 3.08, 3.5, 3.85, 4.1, 4.45, 4.72, 5]
views.post = {
  name: 'At the counter', columns: 4, rows: ['Walk', 'Crouch and grip', 'Draw and lower', 'Take the map'],
  frames: route.map(t => t.toFixed(2) + ' s'),
}
for (const hunter of ['animal.velociraptor', 'animal.dilophosaurus', 'animal.apex'] as const) {
  const clips: SaveClip[] = hunter === 'animal.apex' ? ['saveApex'] : ['saveSide', 'saveShoulder', 'saveAhead']
  for (const clip of clips) {
    views[clip + '-' + hunter.slice(7)] = {
      name: clip + ' · ' + hunter.slice(7), columns: 12,
      rows: ['Front 4 m', 'Front 8 m', 'Front 16 m', 'Side 4 m', 'Side 8 m', 'Side 16 m'],
      frames: ['Contact', '.15', '.30', '.45', '.60', '.75', '.90', '1.05', 'Join', 'Fall +.15', 'Fall +.58', 'Down'],
      pair: { hunter, clip },
    }
  }
}
views.shelter = {
  name: 'At the shelter', columns: 3, rows: ['Two sockets', 'Map night'], frames: ['8 m', '20 m', '30 m'],
}
views.paper = {
  name: 'Pencil on five grounds', columns: 3, rows: ['Meadow', 'Walk', 'Water', 'Pen', 'Building'],
  frames: ['60 m · ±90°', '31.5 m · ±49°', '3 m · ±8°'],
}
views.ring = {
  name: 'Marking the airstrip', columns: 3, rows: ['Start', 'Finish'],
  frames: ['0%', '20%', '40%', '60%', '80%', '100%'],
}
views.margin = { name: 'On the margin', columns: 1, rows: ['Held'], frames: ['Lesson'] }
views.park = { ...views.paper, name: 'Across the park', rows: ['North', 'Crossing', 'East', 'Pen', 'Gate'] }
export const gates = [
  ['velociraptor', -24], ['triceratops', -36], ['triceratops', 12],
  ['triceratops', -12], ['diplodocus', 0], ['velociraptor', 32],
] as const
views.gates = {
  name: 'Through the fence', columns: 3, rows: gates.map(([species, gate]) => species + ' · ' + gate + ' m'),
  frames: ['Front', 'Closed', 'Open'],
}
