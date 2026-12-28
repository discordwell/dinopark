/**
 * The ten people with something of their own to do, and what may be built for each (13, "People"; core/data/folk.ts), as things to draw. By day they are found by looking, from above and aslant; by night the
 * things stand where they were built, and one walks up to them. Every thing stands on one spot of the garden, 6 m square, its middle at the origin on the ground, its front to +Z, in true metres; the bandstand
 * and the kite meadow on two by two spots, 12 m square. `col`: one of the garden's six colours (garden/seam.ts GARDEN_INKS), as a bench has it.
 * What moves is drawn by itself about its own pivot, at [0, 0, 0], and moved by FOLK_MOTION.
 */
import type { FolkThing } from '../../../../core/data/folk.ts'
import type { Cut, V } from '../ink.ts'

/** Those who are new: the painter, the child with the kite and the two with the kettle are drawn already (assets/person.camp.ts). `minder`: whoever has come along with the small child. */
export const FOLK_FIGURES = ['gazer', 'small', 'minder', 'bandmaster', 'reporter', 'gardener', 'walker', 'postman'] as const
export type FolkFigure = (typeof FOLK_FIGURES)[number]
/** What stands or lies by somebody for whom nothing is built yet. */
export const FOLK_PROPS = ['stove', 'stand', 'case', 'patch', 'pack', 'chart'] as const
export type FolkProp = (typeof FOLK_PROPS)[number]

export interface FolkMotion { readonly pivot: Readonly<V>; readonly how: 'turns' | 'swings' | 'shivers'; readonly axis: 'x' | 'y' | 'z'; /** Radians a second, or how far to each side. */ readonly by: number; /** One swing, seconds. */ readonly beat?: number }
/** What a figure is made of (staff.ts). */
export interface FolkKit { readonly size: V; readonly skin: string; readonly hair: string; readonly trousers: string; readonly shirt: string; readonly accent: string; readonly beard?: true; hat(m: Cut): void; gear(m: Cut): void }

/** How somebody stands, at the angle `a` of a beat (0 to 2 pi, over and over): radians of the body and the head, where each wrist is in the chest's own frame, metres; whether he stands, sits or kneels. */
export interface FolkPose { readonly body: V; readonly head: V; readonly right: V; readonly left: V; readonly legs?: 'stands' | 'sits' | 'kneels' }
export const FOLK_CLIPS = ['gaze', 'peer', 'conduct', 'phone', 'write', 'water', 'strike', 'swung', 'swings', 'steady', 'ropes'] as const
export type FolkClip = (typeof FOLK_CLIPS)[number]
/** Seconds of one beat of each. */
export const FOLK_BEATS: Readonly<Record<FolkClip, number>> = { gaze: 5.2, peer: 6.4, conduct: 2.4, phone: 3.1, write: 1.9, water: 3.6, strike: 2.2, swung: 1.8, swings: 1.8, steady: 4, ropes: 2.1 }

/** A place for somebody on or by a thing, metres of its own frame, `y` his feet, `facing` from its front. The first is his whose thing it is; the others are for guests. */
export interface FolkPlace { readonly x: number; readonly y: number; readonly z: number; readonly facing: number; readonly clip: FolkClip | 'idle' | 'sit' | 'paint' | 'fly' }

export interface FolkHand {
  stands(m: Cut, thing: FolkThing, col: string): void
  moves(m: Cut, thing: FolkThing, col: string): void
  readonly motion: Readonly<Record<FolkThing, FolkMotion>>
  /** What is there in place of what moves when it is over, from the same pivot: the receiver on its hook, and of a tap that is shut nothing. The others stand still as they are. */
  readonly over?: Readonly<Partial<Record<FolkThing, ((m: Cut) => void) | null>>>
  /** A second thing that moves of one: the kite that is up. */
  readonly also?: Readonly<Partial<Record<FolkThing, { readonly motion: FolkMotion; draw(m: Cut, col: string): void }>>>
  readonly places: Readonly<Record<FolkThing, readonly FolkPlace[]>>
  prop(m: Cut, prop: FolkProp): void
  propMoves(m: Cut, prop: FolkProp): void
  readonly propMotion: Readonly<Record<FolkProp, FolkMotion>>
  readonly kits: Readonly<Record<FolkFigure, FolkKit>>
  readonly poses: Readonly<Record<FolkClip, (a: number) => FolkPose>>
}
/** The most triangles: of a thing standing and moving, of a prop, and of a figure's hat and gear. */
export const FOLK_COST = { stands: 760, moves: 340, prop: 200, figure: 300 } as const
