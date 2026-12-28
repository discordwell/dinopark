/** What grows and lies on open ground, by day and by night alike (frontback/growth.ts). Metres. Every number a [guess], judged on the screen by day and by the nights' scores. */
export const GROWTH = {
  /**
   * The coordinating session, 2026-12-27: "fewer and larger ... about one open square in six or seven ... each a thing of its own ... now and then two of them near each other, so that he can go from one to the
   * next; and long stretches with nothing." The share of the open squares that begin one, how much more of them where it gathers than in its clearings, and the share of those that have a second beside them.
   */
  every: 0.115, gather: 0.95, second: 0.36,
  /** Which kind it is by the land about it, so many squares round: rock by ridges, thicket by water and woods, dry wood where there is neither; and how much each such square weighs. */
  about: 4, ridge: 5, wet: 0.6, plain: 1.6,
  /** How far off the middle of its square one may stand, and how far it reaches from its own middle: it keeps inside the square. */
  stray: 1.4, reach: 10,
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

/** Of each kind of land its own, each large enough to lose somebody in: boulders, the greatest over a man's head and one as high as his shoulder; a thicket higher than he is; a great trunk he crouches behind along its whole length. */
const KINDS = {
  rock: [
    [rock(-1.8, -0.8, 4.4, 3.6), rock(4.6, 1.6, 2.9, 1.55), rock(0.7, 5.4, 1.8, 1)],
    [rock(2.4, 0.3, 4, 3.1), rock(-4.2, -1.9, 3.1, 2.3), rock(-2.4, 4.6, 2.3, 1.5)],
    [rock(-3.6, 1.1, 3.7, 2.9), rock(3.7, -1.4, 3.7, 3.4), rock(1.4, 5.2, 2, 1.45)],
  ],
  thicket: [
    [fern(0, 0, 3, 2.5), fern(-3.9, 1.2, 2.9, 2.3), fern(3.9, -1, 2.9, 2.4), fern(1.3, 4, 2.8, 2.2), fern(-1.7, -4, 2.8, 2.2), fern(5.4, 3.3, 2.2, 1.9), fern(-5.6, -3, 2.2, 1.9)],
    [fern(-1.5, 0.4, 3, 2.5), fern(2.8, 1, 3, 2.4), fern(-5.2, -0.8, 2.7, 2.2), fern(6.3, 0.1, 2.5, 2), fern(0.4, -3.6, 2.7, 2.2), fern(-3, 4.1, 2.5, 2.1)],
  ],
  wood: [
    [log(-0.3, 0, 7.6, 0.35, 1.5, 0.85), fern(6.2, 2.4, 2.2, 1.7)],
    [log(0.3, -1.7, 7.2, -0.5, 1.5, 0.85), log(1.6, 3.2, 4.4, -0.15, 1.25, 0.65)],
  ],
} as const satisfies Readonly<Record<string, readonly (readonly ClumpPart[])[]>>
export type GrowthKind = keyof typeof KINDS
/** All of them, by number (`Growth.look`), and the numbers of each kind. */
export const CLUMPS: readonly (readonly ClumpPart[])[] = Object.values(KINDS).flat()
export const LOOKS: Readonly<Record<GrowthKind, readonly number[]>> = { rock: [0, 1, 2], thicket: [3, 4], wood: [5, 6] }
