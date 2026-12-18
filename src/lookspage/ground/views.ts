export const labels = {
  'reserve-wide': 'Day two · widest',
  'reserve-middle': 'Day two · middle',
  'reserve-first': 'Day two · entrance',
  'seed-first': 'First morning · entrance',
  'small-first': 'Small park · entrance',
  'small-middle': 'Small park · middle',
  'small-wide': 'Small park · widest',
  cutting: 'Day two · visitor walk',
  point: 'Detail · east headland',
  'reserve-night': 'Day two · at the gate on foot',
  'small-night': 'Small park · at the loop on foot',
  'reserve-paper-night': 'Day two · map at the gate',
  'small-paper-night': 'Small park · map at the loop',
} as const
export type View = keyof typeof labels
export const views = Object.keys(labels) as View[]
