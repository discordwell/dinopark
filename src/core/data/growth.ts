/** What grows and lies on open ground, by day and by night alike (frontback/growth.ts). Metres. Every number a [guess], judged on the screen by day and by the nights' scores. */
export const GROWTH = {
  /** The share of the open squares that have a clump, and how much more of them stand where it gathers than in its clearings. */
  every: 0.3, gather: 0.85,
  /** How far off the middle of its square one may stand, and how far it reaches from its own middle: it keeps inside the square. */
  stray: 2.4, reach: 9,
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
const log = (x: number, z: number, half: number, yaw: number, top: number, radius: number): ClumpPart => ({ kind: 'log', x, z, radius, half, top, yaw })

/**
 * Few and large (the coordinating session, 2026-12-27), as large as a tree or two so that they are seen from the builder's height, and large enough each to lose somebody in: a bed of ferns a man high,
 * boulders with their scree, a great trunk come down among ferns.
 */
export const CLUMPS: readonly (readonly ClumpPart[])[] = [
  [fern(0.3, -0.4, 2.8, 2.3), fern(-4.1, 0.9, 2.6, 2.05), fern(4.3, -1.6, 2.5, 2), fern(1.6, 3.7, 2.5, 1.9), fern(-2.3, -4.1, 2.3, 1.8)],
  [fern(-1.9, -1.3, 2.8, 2.2), fern(2.6, 0.8, 2.8, 2.3), fern(-3.4, 3.2, 2.3, 1.8), fern(6.2, -2.4, 2, 1.7), rock(-5.7, -3.2, 1.5, 1.7)],
  [fern(0, -1.2, 2.8, 2.3), fern(4.2, 1.7, 2.5, 2), fern(-4.4, 1.2, 2.5, 2.05), fern(-0.4, 4.3, 2.2, 1.8), rock(5.9, -3.3, 1.7, 1.9)],
  [rock(-0.9, -0.8, 3.5, 4.2), rock(4.4, 1.3, 2.2, 2.4), rock(-4.9, 2.9, 1.6, 1.5), fern(1.4, 5, 2.4, 1.9)],
  [rock(1.9, 0.3, 3.2, 3.7), rock(-3.2, -2, 2.6, 2.9), rock(-2.2, 3.8, 1.7, 1.6), fern(6.2, 3.6, 2, 1.7)],
  [log(0, 0.2, 6.2, 0.35, 1.7, 0.95), fern(-4.5, -3.2, 2.5, 2), fern(4.8, 3.2, 2.4, 1.9), fern(-0.9, 3.8, 2.2, 1.7)],
  [log(-0.6, -1, 5.8, -0.5, 1.7, 0.95), rock(4.9, 3.3, 2, 2.2), fern(-3.6, 3.7, 2.6, 2.1), fern(1.2, 4.6, 2.1, 1.7)],
]
