/** 2026-12-23: what the night does where nothing hunts near you (src/core/breach/stirs.ts). */
import type { Vec2 } from '../core/geom/vec2.ts'
import type { Tick } from './ids.ts'
import type { SpeciesId } from './park.ts'

/**
 * - `stall`: an ice cream stall's tune on the last of its battery. `flag`: a flag's rope ringing on its pole. `bin`: a bin goes over.
 * - `bough`: wood cracks in a tree and something comes down through the leaves. `fence`: a pen's wires shake.
 * - `lamp`: a lamp gutters. `call`: an animal of one of his pens, from its pen. `small`: the small ones run across in front of you.
 */
export type StirKind = 'stall' | 'flag' | 'bin' | 'bough' | 'fence' | 'lamp' | 'call' | 'small'

export interface StirsState {
  /** The last tick something was heard or seen that was not you, and what the next waits for from there, ticks. */
  readonly since: Tick
  readonly waits: number
  readonly count: number
  /** What has stirred, by id, and the last kinds. */
  readonly used: readonly string[]
  readonly last: readonly StirKind[]
  /** What goes on now: a lamp guttering (`lamp`, its place in the land's), the small ones on their way. */
  readonly on?:
    | { readonly what: 'lamp'; readonly lamp: number; readonly since: Tick }
    | { readonly what: 'small'; readonly since: Tick; readonly way: readonly Vec2[]; readonly count: number }
}

export interface StirEvent {
  readonly kind: 'nightStirs'
  readonly what: StirKind
  readonly at: Vec2
  /** Whose voice. */
  readonly by?: SpeciesId
}
