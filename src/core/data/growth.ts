/** What grows and lies on open ground, by day and by night alike (frontback/growth.ts). Metres. Every number a [guess], judged on the screen by day and by the nights' scores. */
export const GROWTH = {
  /** The share of the open squares that have a clump, and how much more of them stand where it gathers than in its clearings. */
  every: 0.3, gather: 0.85,
  /** How far off the middle of its square one may stand, and how far it reaches from its own middle: it keeps inside the square. */
  stray: 5.5, reach: 5.5,
} as const

export interface ClumpPart {
  readonly kind: 'thicket' | 'rock' | 'log'
  readonly x: number
  readonly z: number
  readonly radius: number
  /** A trunk: half its length, along its own X. */
  readonly half?: number
  readonly top: number
  readonly yaw: number
}

const fern = (x: number, z: number, radius: number, top: number): ClumpPart => ({ kind: 'thicket', x, z, radius, top, yaw: x + z })
const rock = (x: number, z: number, radius: number, top: number): ClumpPart => ({ kind: 'rock', x, z, radius, top, yaw: x - z })
const log = (x: number, z: number, half: number, yaw: number, top = 1.15): ClumpPart => ({ kind: 'log', x, z, radius: 0.55, half, top, yaw })

/** Large enough each to lose somebody in: two or three beds of fern a man high, a boulder with its scree, a trunk come down among ferns. */
export const CLUMPS: readonly (readonly ClumpPart[])[] = [
  [fern(-2.1, 0.3, 2.4, 2), fern(1.7, -0.9, 2.2, 1.8), fern(0.9, 2.3, 1.7, 1.5)],
  [fern(-1.5, -1.6, 2.1, 1.8), fern(1.9, 0.4, 2.5, 2.05), fern(-1.6, 2.2, 1.6, 1.5)],
  [fern(0, -0.6, 2.6, 2.05), fern(2.9, 1.5, 1.6, 1.5), fern(-2.8, 1.6, 1.7, 1.6)],
  [rock(-0.6, -0.4, 2.1, 2.6), rock(2.5, 0.9, 1.2, 1.35), fern(-1.6, 2.7, 1.7, 1.6)],
  [rock(0.9, 0, 1.9, 2.3), rock(-1.9, -1.2, 1.4, 1.6), rock(-1.3, 2.1, 0.9, 0.9)],
  [log(0, 0.2, 3.4, 0.35), fern(-2.6, -2.1, 1.8, 1.7), fern(2.9, 2.1, 1.6, 1.5)],
  [log(-0.4, -0.6, 3.1, -0.5, 1.2), rock(2.9, 1.9, 1.3, 1.5), fern(-1.9, 2.3, 1.8, 1.6)],
]
