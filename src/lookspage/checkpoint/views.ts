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
add('ground', '02   Ink on the park', ['Unmarked', 'Meadow', 'Walk', 'Water', 'Pen', 'Building'], 3)
add(
  'edges',
  '02   Forest and road',
  ['Forest', 'Road'].flatMap((g) => ['Wide', 'Walking', 'Still'].map((b) => g + ' · ' + b)),
  3,
)
add(
  'raise',
  '02   Raising the map',
  ['0.00 s', '0.10 s', '0.20 s', '0.30 s', '0.40 s', '0.50 s'],
  3,
  [0, 0.1, 0.2, 0.3, 0.4, 0.5],
)
add('deskDay', '03   Tunnel in plan', ['12 m half-height', '40 m half-height'], 1, [12, 40])
add('desk', '03   Tunnel at night', ['4 m', '8 m', '20 m'], 3, [4, 8, 20])
const beats = (key: string, name: string, frames: number[]) =>
  add(
    key,
    name,
    frames.map((t) => t.toFixed(2) + ' s'),
    4,
    frames,
  )
beats('takePistol', '03   Under the counter', [0, 0.24, 0.42, 0.5, 0.69, 0.84, 1.08, 1.5])
beats('takeMap', '03   From the wall', [0, 0.16, 0.34, 0.6, 0.76, 0.94, 1.18, 1.5])
add('wrecks', '04   Broken flight line', ['30 m', '20 m', '8 m · rolled', '8 m · nose down'], 2, [30, 20, 8, -8])
add(
  'barrier',
  '05   Containment',
  ['Shut · 30 m', 'Open · 30 m', 'Shut · 20 m', 'Open · 20 m', 'Shut · 8 m', 'Open · 8 m'],
  2,
  [30, -30, 20, -20, 8, -8],
)
add('gateDay', '05   Town road in plan', ['Shut', 'Open'], 1, [18, -18])
add(
  'surveyDay',
  '03 / 05   Builder distance',
  ['Desk · 135 m', 'Barrier · 135 m', 'Desk · 273 m', 'Barrier · 273 m'],
  2,
  [135, -135, 273, -273],
)
