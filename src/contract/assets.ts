import type { Object3D } from 'three'
import type { AssetName, Size } from './asset-names.ts'
import type { Look as Traits } from '../core/data/genes.ts'

export type { Size }

/**
 * The game's two pictures (R40). Every asset of the picked look has a form for each, plainly the same
 * thing: `builder` is the bright isometric park, `breach` is the same park from the ground at night.
 */
export type Look = 'builder' | 'breach'

export interface AssetInstance {
  /** Pivot at the origin, on the ground, facing +Z. Units are metres. */
  root: Object3D
  /** Animation names this asset supports, such as 'idle', 'walk', 'run', 'attack', 'death'. */
  clips: readonly string[]
  /** Poses the asset at absolute time `t` seconds of `clip`. A pure function of (clip, t) with no internal clock. */
  setPose(clip: string, t: number): void
  /** Duration in seconds. Static assets and unsupported clips return zero. */
  clipLength(clip: string): number
  dispose(): void
}

export interface AssetDef {
  /** A name from the list in asset-names.ts; the compiler refuses any other. */
  name: AssetName
  size: Size
  /**
   * Builds one instance. `variant` chooses among an asset's looks (the six members of the detail by
   * MemberId, the guests' three outfits); an asset with one look ignores it, and any integer is valid.
   * `look` chooses the form (default `builder`). The retired assets have one form and ignore it; they
   * stand in until the picked look's asset of the same name replaces them (R47). `traits` is what one
   * animal's genes show of it; without it an animal is its kind's own, and other assets ignore it.
   */
  make(variant?: number, look?: Look, traits?: Traits): AssetInstance
}
