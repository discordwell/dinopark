import { Vector3, type Object3D } from 'three'
import type { AssetDef } from '../../../contract/assets.ts'
import type { Light } from './press.ts'

export type Fixtures = (clip: string | null, seconds: number) => Light[]
export type LitDef = AssetDef & { lights?: Fixtures }

/** Keep lights available to both posed roots and views that have only the asset name.
 * A resolver returns fresh tuples so a proof can adjust its exposure independently. */
export function withLights(def: AssetDef, lights?: Fixtures): LitDef {
  if (!lights) return def
  return {
    ...def,
    lights,
    make(variant, look) {
      const asset = def.make(variant, look)
      if (look !== 'breach') return asset
      const { root, setPose } = asset
      root.userData.lights = lights(null, 0)
      asset.setPose = (clip, t) => {
        setPose(clip, t)
        root.userData.lights = lights(clip, t)
      }
      return asset
    },
  }
}

/** Apply placement once, after posing. Power is independent of the model's scale. */
export function worldLights(root: Object3D, lights: readonly Light[] = root.userData.lights ?? []): Light[] {
  if (!lights.length) return []
  root.updateWorldMatrix(true, false)
  const p = new Vector3()
  return lights.map(([x, y, z, power, kind]) => {
    p.set(x, y, z).applyMatrix4(root.matrixWorld)
    return kind ? [p.x, p.y, p.z, power, kind] : [p.x, p.y, p.z, power]
  })
}
