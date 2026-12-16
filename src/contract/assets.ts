import type { Object3D } from 'three'

/** Width (x), height (y) and depth (z) in metres. */
export type Size = [number, number, number]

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
  name: string
  size: Size
  make(): AssetInstance
}
