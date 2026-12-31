/**
 * Unit `park-screens`. The walk's flags in the wind (art/crowd, brochure.md 'The ice cream walk'):
 * posed copies in one of the kit's batches, rebuilt only when the flags laid change, so a frame only
 * swings the cloth.
 */
import type { Object3D } from 'three'
import { batchCopies } from '../../assets/looks/brochure/index.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { EntityView } from '../../contract/view.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'

/** How far what grows goes with the wind in a view so many metres half-height (PLAN_LOOK.wind). */
export const windAt = (half: number): number => { const { all, none } = PLAN_LOOK.wind; return Math.min(1, Math.max(0, (none - half) / (none - all))) }

export interface Flutter {
  /** Shows `flags` swinging `seconds` into the day; true when the batch was rebuilt. */
  draw(flags: readonly EntityView[], seconds: number): boolean
  dispose(): void
}

export function createFlutter(parent: Object3D): Flutter {
  let batch: ReturnType<typeof batchCopies> | null = null
  let copies: { e: EntityView; copy: AssetInstance }[] = []
  let laid = ''
  const release = () => {
    batch?.root.removeFromParent()
    batch?.dispose()
    batch = null
    for (const { copy } of copies) copy.dispose()
    copies = []
  }
  return {
    draw(flags, seconds) {
      const next = flags.map((e) => e.key).join('|')
      const rebuilt = next !== laid
      if (rebuilt) {
        laid = next
        release()
        copies = flags.map((e) => {
          const copy = getAsset(e.asset, assetSpec(e.asset).size, e.variant ?? 0, 'builder')
          copy.root.position.set(e.at.x, e.at.y, e.at.z)
          copy.root.rotation.set(0, e.facing, 0)
          copy.root.scale.setScalar(e.scale)
          return { e, copy }
        })
        if (copies.length > 0) {
          batch = batchCopies(copies.map(({ e, copy }) => ({ key: e.asset, asset: copy })))
          parent.add(batch.root)
        }
      }
      for (const { e, copy } of copies) copy.setPose('flutter', seconds + e.clipTime)
      batch?.update()
      return rebuilt
    },
    dispose: release,
  }
}
