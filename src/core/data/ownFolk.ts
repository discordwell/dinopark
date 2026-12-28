/**
 * What he built for those with something of their own to do (data/folk.ts) as the night has it: its bodies, what of it is stood on, and which of the things the night always left by its roads (R386) goes on there. In each piece's own frame,
 * its front along +z, metres, measured from the art's meshes (src/assets/looks/brochure/folk).
 */
import type { StillKind } from '../../contract/journey.ts'
import type { FolkThing } from './folk.ts'
import type { SceneryKind } from './scenery.ts'
import type { OwnSolid } from './ownNight.ts'
import * as exact from '../geom/exactMath.ts'

type At = readonly [number, number]
const post = (at: At, radius: number, from: number, to: number): OwnSolid => ({ at, radius, from, to, open: true })
/** The rail round the telescope's deck and what is under it, along seven of its eight sides, the steps on the eighth. */
const RAIL: readonly OwnSolid[] = [1, 2, 3, 4, 5, 6, 7].flatMap((i) => [-0.62, 0, 0.62].map((t) => { const a = (i * Math.PI) / 4, [s, c] = [exact.sin(a), exact.cos(a)]; return post([2.29 * s + t * c, 2.29 * c - t * s - 0.4], 0.3, 0, 2.15) }))
/** The bandstand stands turned a little on its spot. */
const TURNED = 0.466
const around = (r: number, a: number): At => [r * exact.sin(a), r * exact.cos(a)]
const POSTS: readonly OwnSolid[] = Array.from({ length: 8 }, (_, i) => post(around(4.62, TURNED + 0.393 + (i * Math.PI) / 4), 0.2, 0.83, 5.3))

export const FOLK_SOLIDS: Readonly<Record<FolkThing, readonly OwnSolid[]>> = {
  easel: [{ at: [0, -0.26], half: [2.4, 2.05], from: 0, to: 0.52 }, { at: [0, -2.11], half: [2.29, 0.1], from: 0.54, to: 2.84 }, { at: [-2.27, -0.94], half: [0.1, 1.13], from: 0.54, to: 2.06 }, post([0.45, -1.1], 0.75, 0.54, 3.4), post([-1.72, -1.35], 0.42, 0.54, 1.6)],
  // The second is what is under its steps: with room to stand there the night's walkers went under them and not up.
  telescope: [{ at: [0, -0.4], radius: 1.95, from: 0, to: 1.08 }, { at: [0, 2.2], half: [0.84, 0.4], from: 0, to: 0.58 }, post([0, -0.4], 0.4, 1.1, 3), ...RAIL],
  bandstand: [{ at: [0, 0], radius: 4.85, from: 0, to: 0.81 }, ...POSTS, post([-0.62, 0.445], 0.85, 0.83, 2.2), post([0.42, 0.57], 0.35, 0.83, 1.9)],
  kites: [post([-4.31, -2.58], 0.3, 0, 5.2), { at: [-0.71, -4], half: [2.35, 0.25], from: 0, to: 1.7, open: true }, post([2.3, -3.2], 0.55, 0, 0.95), post([3.5, -1.9], 0.55, 0, 0.95), post([-0.862, 1.872], 0.14, 0, 1)],
  phone: [{ at: [0, -0.8], half: [0.86, 0.08], from: 0, to: 3.2 }, { at: [-0.8, 0], half: [0.08, 0.8], from: 0, to: 3.2, open: true }, { at: [0.8, 0], half: [0.08, 0.8], from: 0, to: 3.2, open: true }, post([-1, 1.1], 0.25, 0, 3)],
  tap: [...[-2.054, 2.054].flatMap((x): OwnSolid[] => [{ at: [x, 0], half: [0.745, 2.28], from: 0, to: 0.5 }, { at: [x, 0], half: [0.7, 2.2], from: 0.5, to: 1.1, soft: true }]), { at: [0, -0.69], half: [1.05, 1.1], from: 0, to: 0.36 }, post([0, -0.86], 0.3, 0.3, 1.6)],
  shelter: [...[-2.3, 2.3].flatMap((x) => [-1.55, 1.55].map((z) => post([x, z], 0.14, 0, 3))), { at: [0, -1.533], half: [2.24, 0.1], from: 0, to: 2.7 }, { at: [-0.14, -0.6], half: [1.98, 0.35], from: 0, to: 0.46, open: true }],
  cycles: [{ at: [0, -0.98], half: [2.8, 0.12], from: 0, to: 0.7, open: true }, { at: [-1.95, 0], half: [0.35, 0.95], from: 0, to: 1.1, open: true }, { at: [1.12, -0.1], half: [1.2, 0.75], from: 0, to: 1.1, open: true }],
  fireplace: [post([0, 0], 1.15, 0, 0.42), post([0, 0], 0.45, 0.42, 2.4), { at: [-2.01, 0.18], half: [0.28, 0.95], from: 0, to: 0.5 }, { at: [2.01, 0.2], half: [0.28, 0.95], from: 0, to: 0.5 }, { at: [0.34, -2], half: [0.95, 0.28], from: 0, to: 0.5 }],
}

/** A strip of floor from `a` to `b`, so wide to each side of it, and how high it is over the ground at either end. */
export interface FolkFloor { readonly a: At; readonly b: At; readonly half: number; readonly up: readonly [number, number] }
const flat = (half: number, z0: number, z1: number, up: number): FolkFloor => ({ a: [0, z0], b: [0, z1], half, up: [up, up] })
/** What of it is stood on: the decks, and the steps to them, which rise no more than HEIGHTS.netStep a step of the net, or the night takes them for a wall. */
export const FOLK_FLOORS: Readonly<Partial<Record<FolkThing, readonly FolkFloor[]>>> = {
  easel: [flat(2.4, -2.31, 1.8, 0.54), { a: [-0.42, 1.79], b: [-0.42, 2.57], half: 0.98, up: [0.54, 0.1] }],
  telescope: [flat(0.95, -2.69, 1.92, 1.1), flat(2.29, -1.35, 0.55, 1.1), flat(1.75, -2.1, 1.3, 1.1), { a: [0, 1.85], b: [0, 3.3], half: 0.84, up: [1.1, 0.08] }],
  bandstand: [flat(1.9, -4.5, 4.5, 0.83), flat(4.5, -1.9, 1.9, 0.83), flat(3.4, -3.4, 3.4, 0.83), { a: around(4.2, TURNED), b: around(5.95, TURNED), half: 1.55, up: [0.83, 0.1] }],
}

/** One of the night's ten where it is on his own thing: how high over the ground, how large beside the one by a road, and how it is turned. */
export interface FolkStill { readonly kind: StillKind; readonly at: At; readonly up: number; readonly size: number; readonly turn: number; /** Over its basin his hand goes farther, metres. */ readonly reach?: number }
export const FOLK_STILLS: Readonly<Partial<Record<FolkThing, FolkStill>>> = {
  easel: { kind: 'easel', at: [0.45, -1.02], up: 0.54, size: 1.75, turn: 0 },
  // Where its eyepiece is, and the way of whoever stands at it is along the tube.
  telescope: { kind: 'telescope', at: [-1.25, -0.4], up: 1.1, size: 1, turn: -Math.PI / 2 },
  bandstand: { kind: 'gramophone', at: [-0.62, 0.445], up: 0.83, size: 1.96, turn: 0 },
  kites: { kind: 'kite', at: [-0.862, 1.872], up: 0.8, size: 1, turn: 0 },
  phone: { kind: 'telephone', at: [-0.237, -0.564], up: 0.103, size: 1.18, turn: 0 },
  tap: { kind: 'tap', at: [0, -0.859], up: 0.144, size: 1.363, turn: 0, reach: 2.1 },
  cycles: { kind: 'bicycle', at: [-1.986, -0.6], up: 0, size: 1, turn: 0 },
  fireplace: { kind: 'kettle', at: [0, 0], up: 0.45, size: 1.66, turn: 0 },
}
/** What of the night's own by its roads each of his kinds is; a swing and a shelter for the wet coat with them. */
export const FOLK_IS: Readonly<Partial<Record<SceneryKind, StillKind>>> = {
  easel: 'easel', telescope: 'telescope', bandstand: 'gramophone', kites: 'kite', phone: 'telephone', tap: 'tap', shelter: 'raincoat', cycles: 'bicycle', fireplace: 'kettle', swing: 'swing',
}
/**
 * What burns on of them: the fire under the kettle, the lantern on its hook, the bandstand's lamp, the light in the ceiling of the box. The other five are dark, and three of those are heard: with no light at all the first night looked at had
 * a gramophone nobody could find by its sound. Metres in the piece's frame, how high, and how strong. */
export const FOLK_LIGHTS: Readonly<Partial<Record<FolkThing, { readonly at: At; readonly up: number; readonly power: number; readonly colour: number }>>> = {
  fireplace: { at: [0, 0.2], up: 0.75, power: 4.2, colour: 0xff9a45 },
  shelter: { at: [1.768, -1.0], up: 1.75, power: 3.2, colour: 0xffd7a0 },
  bandstand: { at: [0, 0], up: 4.2, power: 4.2, colour: 0xffd7a0 },
  phone: { at: [0, 0], up: 2.95, power: 2.2, colour: 0xf4ecd0 },
}
