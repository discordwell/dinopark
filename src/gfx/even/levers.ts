/**
 * What each step of detail is that a slow computer gives up (decide.ts says how many), by where he is: over his park, on foot in it or in a cabin of it, or in the night. In the order of what saves the most
 * and is seen the least. Never among them: the animals, their eyes and their shapes in the dark, lamps, doors, whatever a hand can take, the ring under a chosen thing, letters and numbers. The night has no
 * steps: its picture keeps its height and its look, and what lies out of sight or behind the mist costs it next to nothing (measured 2026-12-29: posing all that moves, 0.26 ms of its page's 2.8). Where it
 * cannot have sixty it has an even thirty.
 */
import type { Levers } from './decide.ts'

export type Where = 'above' | 'foot' | 'night'

/** What the page works out of what is far off, and how often. */
export interface Detail {
  /** Metres from him within which a zone he sees is drawn in every picture; one farther off takes its turn with the others. */
  readonly near: number
  /** The share of the way (nearby.ts ROUND) out to which his other zones live; beyond it they stand still. */
  readonly lives: number
  /** Metres from his eyes, or half the view's height from above, from where on people and animals are posed only in every so manieth picture. */
  readonly far: number
  readonly poses: number
  /** Dots on the page: what stands many times over in a patch (flowers, litter, bins) and is lower than this there is not drawn. */
  readonly least: number
}

const FULL: Detail = { near: 110, lives: 1, far: Infinity, poses: 1, least: 0 }
/** The page's steps, each on top of the one before. */
export const DETAIL: Readonly<Record<Where, readonly Detail[]>> = {
  above: [FULL, { ...FULL, far: 60, poses: 2 }, { ...FULL, far: 0, poses: 3 }],
  foot: [
    FULL,
    { ...FULL, near: 60, far: 40, poses: 2 },
    { near: 40, lives: 0.7, far: 30, poses: 3, least: 3 },
    { near: 25, lives: 0.5, far: 20, poses: 4, least: 6 },
  ],
  night: [FULL],
}
/** The card's: the share of the screen's own dots drawn each way. The page's words are not among them, they are the browser's. */
export const DOTS: Readonly<Record<Where, readonly number[]>> = { above: [1, 0.86, 0.74, 0.62, 0.5], foot: [1, 0.86, 0.74, 0.62, 0.5], night: [1] }
/** And how many of those dots count for one at each step, when it is asked how many corners of a thing are to be seen (src/gfx/form): 1 is what nobody can tell from the whole. What is printed or shines keeps all of its own. */
export const PER: Readonly<Record<Where, readonly number[]>> = { above: [1, 1.25, 1.5, 1.9, 2.4], foot: [1, 1.25, 1.5, 1.9, 2.4], night: [1] }
/** On a screen of plain dots no fewer than this of them, or a board's letters are lost; on a fine one, half. */
const FEWEST = 0.7
/** Dots a page's dot for a screen that has `own`: at most two, or a fine screen is given four times the work. */
export const ratioOf = (own: number, share: number): number => { const full = Math.min(own, 2); return Math.max(full * share, Math.min(full, FEWEST)) }

/** What is left of each side's work at each step, to begin with: the page's as it was measured on a fast machine, the card's where a processor did the drawing (tools/look/even.ts, 2026-12-29); and learnt on every other as it goes. `form`: of the card's
 * work, where a processor did the drawing (2026-12-30): a quarter less in the full zone and on foot. */
export const LEVERS: Readonly<Record<Where, Levers>> = {
  above: { page: [1, 0.94, 0.9], form: [1, 0.78], card: [1, 0.88, 0.8, 0.66, 0.61] },
  foot: { page: [1, 0.93, 0.89, 0.84], form: [1, 0.76], card: [1, 0.88, 0.8, 0.66, 0.61] },
  night: { page: [1], form: [1], card: [1] },
}
