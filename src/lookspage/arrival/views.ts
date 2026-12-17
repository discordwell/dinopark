export const nightViews = ['walk', 'west', 'forecourt', 'kerb', 'stop', 'bays'] as const
export type NightView = typeof nightViews[number]
export const views = [
  'default-before', 'default-after', 'far-before', 'far-after',
  'first', 'court', ...nightViews,
] as const

export function isNight(view: string): view is NightView {
  return nightViews.some(name => name === view)
}
