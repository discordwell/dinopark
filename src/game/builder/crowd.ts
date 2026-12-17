/**
 * Unit `park-screens`. Small people drawn as the picked look draws a crowd (brochure.md,
 * "Batching"): a fixed pool of posed copies of one asset in the kit's `batchCopies`, so the draws
 * do not grow with the crowd and the shadow pass over them never needs rebuilding. Copies not in
 * use shrink to nothing.
 */
import type { Object3D } from 'three'
import { batchCopies } from '../../assets/looks/brochure/index.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { GuestView } from '../../contract/view.ts'

export interface Crowd {
  /** Shows `people` (as many of each outfit as the pool holds), walking, drawn `size` times life size. */
  draw(people: readonly GuestView[], seconds: number, size: number): void
  dispose(): void
}

export function createCrowd(parent: Object3D, asset: AssetName, outfits: number, perOutfit: number): Crowd {
  const spec = assetSpec(asset)
  const pool: { variant: number; copy: AssetInstance; phase: number }[] = []
  for (let variant = 0; variant < outfits; variant++) {
    for (let i = 0; i < perOutfit; i++) pool.push({ variant, copy: getAsset(asset, spec.size, variant), phase: (i * 0.37 + variant * 0.21) % 1 })
  }
  // The guest's parts batch by name across outfits (batches.ts); any other asset batches per outfit.
  const batch = batchCopies(pool.map(({ variant, copy }) => ({ key: asset === 'person.guest' ? asset : `${asset}#${variant}`, asset: copy })))
  parent.add(batch.root)
  const walks = spec.clips.includes('walk')
  const bySlot = Array.from({ length: outfits }, (_, v) => pool.filter((p) => p.variant === v))
  return {
    draw(people, seconds, size) {
      const used = new Array<number>(outfits).fill(0)
      for (const person of people) {
        const v = ((person.variant % outfits) + outfits) % outfits
        const slot = bySlot[v]![used[v]!]
        if (!slot) continue
        used[v]!++
        const { root } = slot.copy
        root.position.set(person.x, 0, person.z)
        root.rotation.set(0, person.facing, 0)
        root.scale.setScalar(size)
        if (walks) slot.copy.setPose('walk', seconds + slot.phase)
      }
      bySlot.forEach((slots, v) => {
        for (let i = used[v]!; i < slots.length; i++) slots[i]!.copy.root.scale.setScalar(0)
      })
      batch.update()
    },
    dispose() {
      batch.root.removeFromParent()
      batch.dispose()
      for (const { copy } of pool) copy.dispose()
    },
  }
}
