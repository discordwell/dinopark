import { saveBeats, type SaveClip, type SaveHunter } from '../../assets/looks/brochure/save.ts'

export interface View {
  clip: SaveClip
  hunter: SaveHunter
  member: number
  mirror?: boolean
}
export const views = {
  side: { clip: 'saveSide', hunter: 'animal.velociraptor', member: 0 },
  shoulder: { clip: 'saveShoulder', hunter: 'animal.velociraptor', member: 1 },
  ahead: { clip: 'saveAhead', hunter: 'animal.velociraptor', member: 5 },
  right: { clip: 'saveSide', hunter: 'animal.velociraptor', member: 2, mirror: true },
  sails: { clip: 'saveSide', hunter: 'animal.dilophosaurus', member: 3 },
  pass: { clip: 'saveShoulder', hunter: 'animal.dilophosaurus', member: 4 },
  chase: { clip: 'saveAhead', hunter: 'animal.dilophosaurus', member: 0 },
  apex: { clip: 'saveApex', hunter: 'animal.apex', member: 0 },
} satisfies Record<string, View>

export function frames({ clip }: View) {
  const { meet, leap, down } = saveBeats[clip]
  if (clip === 'saveApex') return [-0.5, 0, 0.35, 0.8, 1.38, 2, down, down + 21.85]
  return [-0.5, 0, clip === 'saveAhead' ? 0.32 : 0.245, clip === 'saveShoulder' ? 0.42 : clip === 'saveAhead' ? 1.02 : 0.53,
    leap + (meet - leap) * 0.41, meet + 0.07, meet + 0.55, down]
}
