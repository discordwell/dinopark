/**
 * R434 (playtest far-11, over the open grass by night: "65 s, NOTHING happens"): what stands by itself in the open land between the roads. Each is drawn in its own frame: its foot on Y 0, its front +Z, its bodies where
 * core/data/field.ts `FIELD_MAKES` has them, for what is drawn between a knee and a head stops a body and nothing else does. It is come upon at night from 25 m, a shape before the low sky, and gone by at five: it must be known for what it
 * is from the first. What moves in the wind is drawn by itself round its own pivot, at [0, 0, 0]; the kit puts it there and moves it (assets/prop.field.ts).
 */
import type { FieldKind } from '../../../../contract/journey.ts'
import type { Cut } from '../ink.ts'

/** Where the moving part's pivot stands, and what it does there: turns round an axis (radians a second), or swings about one, so far to each side in so many seconds; the wind comes in gusts. `gate`: by its clip's time alone, 0 shut to 1 open. */
export interface FieldMotion { readonly pivot: readonly [x: number, y: number, z: number]; readonly how: 'swings' | 'gate'; readonly axis: 'x' | 'y' | 'z'; readonly by: number; readonly beat: number }
export const FIELD_MOTION: Partial<Readonly<Record<FieldKind, FieldMotion>>> = {
  // The coat, about the pole; the sheets, about their line; the gate's leaf, about its hinge; the balloon, about where its string caught; the hat, about its post; the cock, about its rod; the tarpaulin's loose corner; the wire; the umbrella.
  scarecrow: { pivot: [0, 1.62, 0], how: 'swings', axis: 'y', by: 0.22, beat: 3.1 },
  washing: { pivot: [0, 1.95, 0], how: 'swings', axis: 'x', by: 0.5, beat: 2.3 },
  gate: { pivot: [-1.25, 0, 0], how: 'gate', axis: 'y', by: 1.75, beat: 1 },
  balloon: { pivot: [0.7, 1.12, 0], how: 'swings', axis: 'z', by: 0.38, beat: 2.9 },
  hat: { pivot: [1.6, 1.2, 0], how: 'swings', axis: 'z', by: 0.09, beat: 1.4 },
  vane: { pivot: [0, 4.7, 0], how: 'swings', axis: 'y', by: 0.6, beat: 8.6 },
  rick: { pivot: [0, 2.35, 1.35], how: 'swings', axis: 'x', by: 0.3, beat: 1.9 },
  poles: { pivot: [0, 5.75, 0], how: 'swings', axis: 'x', by: 0.12, beat: 3.4 },
  umbrella: { pivot: [0, 0.05, 0], how: 'swings', axis: 'y', by: 0.55, beat: 4.8 },
  // The near wheel, on its hub; the three windmills' sails, about the middle one's pin; the cage's door, on its hinge.
  cart: { pivot: [0.86, 0.72, -0.3], how: 'swings', axis: 'x', by: 0.35, beat: 4.6 },
  whirls: { pivot: [0, 1.05, 0.06], how: 'swings', axis: 'z', by: 2.4, beat: 2.8 },
  cage: { pivot: [0.2, 1.72, 0.3], how: 'swings', axis: 'y', by: 0.9, beat: 3.3 },
}
/** The most triangles of what stands and of what moves. */
export const FIELD_COST = { stands: 420, moves: 160 } as const

export interface FieldHand {
  /** What stands there and does not move. */
  stands(m: Cut, kind: FieldKind): void
  /** What moves, about its own pivot; nothing for a kind that has no `FIELD_MOTION`. */
  moves(m: Cut, kind: FieldKind): void
}
