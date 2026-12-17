export const ranges = {
  compy: [8, 10, 12],
  gallimimus: [12, 15, 18],
  stegosaurus: [15, 22, 30],
  triceratops: [15, 22, 30],
  diplodocus: [15, 22, 30],
  stamp: [15, 5.5],
  velociraptor: [12, 18],
} as const
export type View = keyof typeof ranges
export const stampTimes = [0, 0.16, 0.32, 0.48, 17 / 30, 0.6]
