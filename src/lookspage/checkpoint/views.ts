export type Study = { name: string; frames: number[]; labels: string[]; columns: number }
export const views: Record<string, Study> = {}
function add(key: string, name: string, labels: string[], columns: number, frames = labels.map((_, i) => i)) {
  views[key] = { name, labels, columns, frames }
}
add('pistol', '01   Service pistol', ['Rifle', 'At rest', 'Raised', 'Discharge', 'Locked open', 'Paper up'], 2)
add('paper', '02   Bearings', ['60 m · ±90°', '12 m · ±30°', '3 m · ±8°'], 3)
add(
  'surfaces',
  '02   Ground colours',
  ['Meadow', 'Walk', 'Water', 'Pen', 'Building'].flatMap((g) => ['Wide', 'Walking', 'Still'].map((b) => g + ' · ' + b)),
  3,
)
