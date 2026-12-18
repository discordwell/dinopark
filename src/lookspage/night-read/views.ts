// One row per comparison, in reading order. Distances are to the subject's
// plane (front of a wall or window), not the origin behind it.
export const views = {
  palms: 'Heliconia under a palm · detail member · rosette',
  forest: 'Forest heliconia · detail member · low heliconia',
  garden: 'Pen garden at full height · detail member · smaller pen garden',
  verge: 'Balloon · detail member · sign edge · flower bed',
  signs: 'Regulation edge · bins · detail member · rosettes',
  wreck: 'Jeep · detail member · broken alarm post',
  open: 'Pen 05 · open',
  closed: 'Pen 05 · shut',
  break: 'Broken bay · game default → numbered 05',
  loose: 'Broken bay · unnumbered fallback',
  across: 'Open leaves from along the walk',
  dead: 'Dead relay · walk lamp',
  held: 'Halfway through the hold · walk lamp',
  on: 'Restored relay · walk lamp',
  holding: 'Breaker halfway through the hold',
  switch: 'Breaker face',
  inlet: 'Barred station inlet',
  front: 'Strongpoint · entrance',
  east: 'Strongpoint · east wall',
  rear: 'Strongpoint · back wall',
  west: 'Strongpoint · west wall',
  corner: 'Strongpoint · back corner',
  dome: 'Command centre · blank wall',
  watch: 'Station · sentry and rifle',
  issued: 'Station · sentry only',
  stocked: 'Station · unattended rifle',
  oblique: 'Station · approaching from the left',
  back: 'Station · back windows',
  pickup: 'Station · after handoff',
  vacant: 'Station · empty',
  side: 'Station · side windows',
  room: 'Station · inside looking toward the rack',
} as const
export type View = keyof typeof views
export const names = Object.keys(views) as View[]
export function distances(id: View) {
  switch (id) {
    case 'palms': case 'forest': case 'garden': case 'verge': case 'signs': case 'wreck': return [30, 20, 10, 8]
    case 'open': case 'closed': case 'break': case 'loose': case 'across': return [25, 12.5, 6]
    case 'dead': case 'held': case 'on': return [40, 20, 10, 5]
    case 'switch': case 'holding': case 'inlet': return [10, 5, 2, 1]
    case 'front': case 'east': case 'rear': case 'west': case 'corner': case 'dome': return [60, 30, 15]
    case 'room': return [3, 1.5]
    default: return [26, 15, 13, 7.5]
  }
}
export const exposures = names.flatMap(id => distances(id).flatMap(d => [false, true].map(pool =>
  ({ id, d, pool, key: id + '-' + d + (pool ? '-pool' : '-mist') }))))
export type Exposure = typeof exposures[number]
