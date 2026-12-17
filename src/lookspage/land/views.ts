export const labels = {
  'reserve-wide': 'Day two · whole reserve',
  'reserve-middle': 'Day two · middle',
  'reserve-first': 'Day two · entrance',
  'seed-first': 'First morning · entrance',
  'small-first': 'Small park · entrance',
  'small-middle': 'Small park · middle',
  'small-wide': 'Small park · whole island',
  'river-bend': 'Day · river bend',
  meadow: 'Night · meadow',
  river: 'Night · river',
  moat: 'Night · moat',
} as const
export type View = keyof typeof labels
export const views = Object.keys(labels) as View[]
