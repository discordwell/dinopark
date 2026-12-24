/**
 * A corner all of a piece (R350): the walk before a pen wears what the pen wears. What it costs, how far it goes, and the one
 * number by which a piece of a walk says what it wears: the rules write it (core/frontback/corners.ts) and the art reads it
 * (assets/looks/brochure/corner), by day and by night. No number of the day's changes with any of it.
 */
import type { SpeciesId } from '../../contract/park.ts'

export const WALK = {
  /** $M for the walk to a pen, once; all of it back on the day it was laid, half later (SCENERY_SELLS). [guess] */
  priceM: 0.4,
  /** Squares of walk it goes from the pen's rail, where no other pen's rail is nearer. */
  reach: 5,
} as const

/** What of a walk can be chosen by hand, and among how many: a colour of the garden's six, or a ground of the pens' five. 0 is as walks come. */
export const WALK_PIECES = ['roof', 'paving', 'lamps', 'stall'] as const
export type WalkPiece = (typeof WALK_PIECES)[number]
export const WALK_CHOICES: Readonly<Record<WalkPiece, number>> = { roof: 6, paving: 5, lamps: 6, stall: 6 }

/** Whose pens there are, in the order the codes below count them. */
const WHO: readonly SpeciesId[] = ['gallimimus', 'stegosaurus', 'triceratops', 'diplodocus', 'dilophosaurus', 'velociraptor', 'tyrannosaurus']

/** What one piece of a walk wears: its pen's four choices (PenLook), and, chosen by hand, one of the garden's six colours (1 to 6; 0: the pen's own). */
export interface Wear {
  readonly species: SpeciesId
  readonly fence: number
  readonly ground: number
  readonly plants: number
  readonly sign: number
  readonly ink: number
}
/** A wear as one number, 1 and up; 0 is a piece as walks come. */
export const wearCode = (w: Wear): number => 1 + WHO.indexOf(w.species) + 7 * (w.ground + 6 * (w.plants + 5 * (w.fence + 6 * (w.sign + 4 * w.ink))))
export function readWear(code: number): Wear | null {
  if (code <= 0) return null
  let v = code - 1
  const next = (n: number): number => { const at = v % n; v = Math.floor(v / n); return at }
  return { species: WHO[next(7)]!, ground: next(6), plants: next(5), fence: next(6), sign: next(4), ink: next(7) }
}
/** No wear's code reaches this: what a variant already says stands over it. */
export const WEARS = 1 + 7 * 6 * 5 * 6 * 4 * 7

/** The stones of a walk: 0 as walks come, 1 to 5 a ground of the pens', 6 and up an animal's own ground as its pen comes. */
export const stonesOf = (w: Pick<Wear, 'species' | 'ground'>): number => (w.ground > 0 ? w.ground : 6 + WHO.indexOf(w.species))
export const stonesAre = (stones: number): Pick<Wear, 'species' | 'ground'> | null =>
  stones <= 0 ? null : stones < 6 ? { species: WHO[0]!, ground: stones } : { species: WHO[stones - 6]!, ground: 0 }

/** The stones of one square of walk: its own, and those of the squares it borders on (north, east, south, west), into which it goes over. */
export interface Paving { readonly own: number; readonly beside: readonly [number, number, number, number] }
/** `ground.path`'s variant: the sides that join (bits 0 to 3), the night's leaflets (bit 4), then five kinds of stone, four bits each. */
export const pavingCode = (p: Paving): number => 32 * [p.own, ...p.beside].reduceRight((v, n) => v * 16 + n, 0)
export function readPaving(variant: number): Paving | null {
  let v = Math.floor(variant / 32)
  if (v === 0) return null
  const next = (): number => { const at = v % 16; v = Math.floor(v / 16); return at }
  return { own: next(), beside: [next(), next(), next(), next()] }
}

/**
 * Whose stone lies at a place of a square of walk, -12 to 12 metres from its middle, `roll` its own draw, 0 to 1. Toward a square
 * of other stones they lie among each other more and more, half and half at the edge, so that both squares agree there. Where
 * two pens look over one square from either side, each has the stones on its own.
 */
export function stoneAt(p: Paving, joins: number, x: number, z: number, roll: number): number {
  const toward = [-z, x, z, -x]
  let stones = p.own, most = 0
  for (let side = 0; side < 4; side++) {
    if (p.beside[side] === p.own) continue
    const share = (joins >> side) & 1 ? 0.5 * Math.max(0, 1 - (12 - toward[side]!) / BLEND) : 0.5 + toward[side]! / 5
    if (share > most) { most = share; if (roll < share) stones = p.beside[side]! }
  }
  return stones
}
/** Metres before the edge of a square over which its stones go over into the next one's. */
const BLEND = 10
