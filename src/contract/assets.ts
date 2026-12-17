import type { Object3D } from 'three'
import type { AssetName, Size } from './asset-names.ts'

export type { Size }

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
   */
  make(variant?: number): AssetInstance
}
