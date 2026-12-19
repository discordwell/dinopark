export const views = {
  opening: 'The morning',
  gap: 'South fence',
  one: 'Juniper',
  two: 'Moss',
  waiting: 'Copper',
  station: 'Station',
  dome: 'Control room',
  hand: 'Olive in hand',
  quote: 'The ticket',
  star: 'Pippin’s deck',
}
export type View = keyof typeof views

declare global {
  interface Window {
    kitPrint?: { triangles: number; calls: number; half: number }
  }
}
