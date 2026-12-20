export const views = ['ground', 'room', 'fence', 'raptor', 'flash', 'map'] as const
export type View = typeof views[number]

export const labels = {
  ground: 'Open ground',
  room: 'Station room',
  fence: 'Pen fence',
  raptor: 'Raptor · 8 m',
  map: 'Map raised',
  flash: 'Muzzle flash',
}
