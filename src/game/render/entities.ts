/**
 * Draws EntityViews through the asset registry, keyed so an instance lives across frames. Shared
 * by every screen. Written with the contract; owned by unit `fp-view` from here on.
 */
import type { Object3D } from 'three'
import { getAsset } from '../../assets/registry.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView } from '../../contract/view.ts'

export interface EntityLayer {
  /** Adds, moves, poses and removes instances so the layer shows exactly `entities`. */
  sync(entities: readonly EntityView[]): void
  dispose(): void
}

export function createEntityLayer(parent: Object3D): EntityLayer {
  const live = new Map<string, { asset: string; instance: AssetInstance }>()
  const remove = (key: string): void => {
    const entry = live.get(key)
    if (!entry) return
    entry.instance.root.removeFromParent()
    entry.instance.dispose()
    live.delete(key)
  }
  return {
    sync(entities) {
      const seen = new Set<string>()
      for (const e of entities) {
        seen.add(e.key)
        let entry = live.get(e.key)
        if (entry && entry.asset !== e.asset) {
          remove(e.key)
          entry = undefined
        }
        if (!entry) {
          entry = { asset: e.asset, instance: getAsset(e.asset, assetSpec(e.asset).size) }
          live.set(e.key, entry)
          parent.add(entry.instance.root)
        }
        const { root } = entry.instance
        root.position.set(e.at.x, e.at.y, e.at.z)
        root.rotation.set(0, e.facing, 0)
        const along = e.length === null ? e.scale : e.length / assetSpec(e.asset).size[0]
        root.scale.set(along, e.scale, e.scale)
        if (e.clip) entry.instance.setPose(e.clip, e.clipTime)
      }
      for (const key of [...live.keys()]) if (!seen.has(key)) remove(key)
    },
    dispose() {
      for (const key of [...live.keys()]) remove(key)
    },
  }
}
