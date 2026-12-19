export const day = ['map', 'out', 'three', 'paint', 'repair'] as const
export type Day = typeof day[number]

export const night = ['near', 'middle', 'far', 'turn'] as const
export type Night = typeof night[number]
