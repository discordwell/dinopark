/**
 * Draws EntityViews through the asset registry, keyed so an instance lives across frames. Shared
 * by every screen. Written with the contract; owned by unit `fp-view` from here on.
 */
import { Mesh, type Material, type Object3D } from 'three'
import { getAsset, isPlaceholder } from '../../assets/registry.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView } from '../../contract/view.ts'

export interface EntityLayer {
  /** Adds, moves, poses and removes instances so the layer shows exactly `entities`. */
  sync(entities: readonly EntityView[]): void
  dispose(): void
}

export interface EntityLayerOptions {
  /**
   * Entities without a clip share one instance per asset and draw clones of it, which share its
   * geometry and materials. For still scenery, where hundreds of tiles and trees repeat a few assets.
   */
  shareStill?: boolean
}

export function createEntityLayer(parent: Object3D, { shareStill = false }: EntityLayerOptions = {}): EntityLayer {
  const live = new Map<string, { asset: string; instance: AssetInstance }>()
  const templates = new Map<string, AssetInstance>()
  const make = (e: EntityView): AssetInstance => {
    if (!shareStill || e.clip !== null) return seeThrough(e, getAsset(e.asset, assetSpec(e.asset).size))
    let template = templates.get(e.asset)
    if (!template) {
      template = getAsset(e.asset, assetSpec(e.asset).size)
      templates.set(e.asset, template)
    }
    return { root: template.root.clone(), clips: [], setPose() {}, clipLength: () => 0, dispose() {} }
  }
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
          entry = { asset: e.asset, instance: make(e) }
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
      for (const template of templates.values()) template.dispose()
      templates.clear()
    },
  }
}

/** A placeholder box for an effect (a flare's glow, dust) would hide the scene; draw it faint until the effect exists. */
function seeThrough(e: EntityView, instance: AssetInstance): AssetInstance {
  if (assetSpec(e.asset).pivot !== 'centre' || !isPlaceholder(instance)) return instance
  instance.root.traverse((node) => {
    if (!(node instanceof Mesh)) return
    for (const material of [node.material].flat() as Material[]) {
      material.transparent = true
      material.opacity = 0.2
      material.depthWrite = false
    }
  })
  return instance
}
