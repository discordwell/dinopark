/**
 * R386 (playtest day-4, on foot along the north road: "no light I walk to has anything in it ... My road is full of things that look like something"): what somebody left a minute ago under a lamp out by
 * the road, and it is still going. As he comes up to it, it stops. Each is drawn in its own frame: its foot on Y 0, its front +Z, no farther than `STILL_REACH` from its middle. What moves is drawn by
 * itself round its own pivot, at [0, 0, 0]; the kit puts it at its place and moves it (assets/prop.still.ts).
 */
import type { StillKind } from '../../../../contract/journey.ts'
import type { Cut } from '../ink.ts'

export const STILL_REACH = 1.25

/** Where the moving part's pivot stands, and what it does there: turns round an axis, swings to and fro about one, or shivers. Seconds; radians. */
export interface StillMotion { readonly pivot: readonly [x: number, y: number, z: number]; readonly how: 'turns' | 'swings' | 'shivers'; readonly axis: 'x' | 'y' | 'z'; /** Radians a second, or how far to each side. */ readonly by: number; /** One swing, seconds. */ readonly beat?: number }
export const STILL_MOTION: Readonly<Record<StillKind, StillMotion>> = {
  bicycle: { pivot: [0.52, 0.82, 0], how: 'turns', axis: 'z', by: 3.4 },
  kettle: { pivot: [0, 0.72, 0], how: 'shivers', axis: 'z', by: 0.07 },
  swing: { pivot: [0, 2.05, 0], how: 'swings', axis: 'x', by: 0.42, beat: 2.7 },
  telephone: { pivot: [0.24, 0.78, 0.12], how: 'swings', axis: 'z', by: 0.3, beat: 1.5 },
  raincoat: { pivot: [0, 1.5, 0], how: 'swings', axis: 'y', by: 0.35, beat: 3.6 },
  telescope: { pivot: [0, 1.28, 0], how: 'swings', axis: 'y', by: 0.55, beat: 7.5 },
  easel: { pivot: [0, 1.52, 0.06], how: 'swings', axis: 'x', by: 0.12, beat: 0.9 },
  gramophone: { pivot: [0, 0.56, 0], how: 'turns', axis: 'y', by: 4.6 },
  tap: { pivot: [0.12, 0.74, 0.16], how: 'shivers', axis: 'y', by: 0.2 },
  kite: { pivot: [0, 0.12, 0], how: 'swings', axis: 'z', by: 0.09, beat: 4.4 },
}
/** The most triangles of what stands and of what moves. */
export const STILL_COST = { stands: 260, moves: 120 } as const

export interface StillHand {
  /** What stands there and does not move. `over`: it has stopped (a flame is out, water runs no more). */
  stands(m: Cut, kind: StillKind, over: boolean): void
  /** What moves, about its own pivot. */
  moves(m: Cut, kind: StillKind): void
}
