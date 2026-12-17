export const ranges = {
  compy: [8, 10, 12],
  gallimimus: [12, 15, 18],
  stegosaurus: [15, 22, 30],
  triceratops: [15, 22, 30],
  diplodocus: [15, 22, 30],
  stamp: [15, 5.5],
  slow: [15, 5.5],
  velociraptor: [12, 18],
  closing: [12],
} as const
export type View = keyof typeof ranges
export const stampTimes = [0, 0.16, 0.30, 0.48, 17 / 30, 0.6]
export const slowTimes = [0, 0.2, 0.4, 0.6, 0.8, 1, 1.1, 35 / 30, 1.2]
