/**
 * Look round twenty (05 rule 3, the owner, 2026-12-19: "there's a sudden gunshot and the guard runs in"): each shot of
 * the man who saves you flashes at his own muzzle (the kit's `saveFlash`), from his side of the frame, for the muzzle's
 * fire clip on the screen's clock, so the shot has a source a player can see at any frame rate. Actors report the shot
 * the frame its beat is crossed (`Actors.shots()`); the flash then follows his rifle until its clip has run.
 */
import { COMFORT } from '../../core/view/comfort.ts'
import type { Object3D } from 'three'
import { saveFlash, type Light } from '../../assets/looks/brochure/index.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance, Look } from '../../contract/assets.ts'

export interface ManFlash {
  /** `shots`: this frame's (Actors.shots()); `seconds` the screen's clock. Returns the lit flashes' lights. */
  frame(shots: readonly AssetInstance[], seconds: number): readonly Light[]
  dispose(): void
}

export function createManFlash(parent: Object3D, look: Look, prepare?: (root: Object3D, asset: string) => void): ManFlash {
  const firing = new Map<AssetInstance, { flash: AssetInstance; from: number }>()
  const spare: AssetInstance[] = []
  const all: AssetInstance[] = []
  const fresh = (): AssetInstance => {
    const flash = getAsset('fx.muzzle', assetSpec('fx.muzzle').size, 0, look)
    prepare?.(flash.root, 'fx.muzzle')
    parent.add(flash.root)
    all.push(flash)
    return flash
  }
  return {
    frame(shots, seconds) {
      for (const man of shots) {
        const was = firing.get(man)
        firing.set(man, { flash: was?.flash ?? spare.pop() ?? fresh(), from: seconds })
      }
      const lights: Light[] = []
      for (const [man, { flash, from }] of firing) {
        const age = seconds - from
        if (age > flash.clipLength('fire') || !man.root.visible) {
          flash.root.visible = false
          firing.delete(man)
          spare.push(flash)
          continue
        }
        const spill = saveFlash(man, flash, true)
        if (age > 0) flash.setPose('fire', age)
        for (const l of spill) { const [x, y, z, power, ...rest] = l; lights.push([x, y, z, power * COMFORT.flash, ...rest]) }
      }
      return lights
    },
    dispose() {
      for (const flash of all) {
        flash.root.removeFromParent()
        flash.dispose()
      }
      firing.clear()
    },
  }
}
