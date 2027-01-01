import { Vector3, type Object3D } from 'three'
import type { AssetDef } from '../../../contract/assets.ts'
import type { Light } from './press.ts'

/** An asset's own lights in a clip at a time of it, and (R226, 2026-12-22) in the variant drawn, where its lamps differ by it. */
export type Fixtures = (clip: string | null, seconds: number, variant: number) => Light[]
export type LitDef = AssetDef & { lights?: Fixtures }

/** Keep lights available to both posed roots and views that have only the asset name.
 * A resolver returns fresh tuples so a proof can adjust its exposure independently. */
export function withLights(def: AssetDef, lights?: Fixtures): LitDef {
  if (!lights) return def
  return {
    ...def,
    lights,
    make(variant = 0, look, traits) {
      const asset = def.make(variant, look, traits)
      if (look !== 'breach') return asset
      const { root, setPose } = asset
      root.userData.lights = lights(null, 0, variant)
      asset.setPose = (clip, t) => {
        setPose(clip, t)
        root.userData.lights = lights(clip, t, variant)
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
  return lights.map(([x, y, z, power, kind, pool]) => {
    p.set(x, y, z).applyMatrix4(root.matrixWorld)
    if (pool) return [p.x, p.y, p.z, power, kind, pool]
    return kind ? [p.x, p.y, p.z, power, kind] : [p.x, p.y, p.z, power]
  })
}

/** Camera-only and local colours have no far mark. The optional sixth field
 * survives placement, and the first five fields remain the signal API. */
// Round eleven, the houses (src/contract/houses.ts): `street`, a lantern over paving.
export type Pool = 'sodium' | 'hall' | 'tunnel' | 'torch' | 'flare' | 'arc' | 'runway' | 'vault' | 'street' | 'ember' | 'exit' | 'cold'
  // R354, the areas' own halls: a brooding lamp low over a tub, the night sky down a shaft, a bare tube on white tile, a lamp on a swivel, its light far and narrow.
  | 'brood' | 'sky' | 'tube' | 'beam'
  // R447: a terminal's green tube, near; and what spits blue where its wires give.
  | 'glass' | 'spit'
  // 2027-01-01: the small lamp over a door to the keepers' room (core/data/room.ts DOWN_LAMP).
  | 'door'

// [reach in metres, peak, quadratic spread, air radius in metres].
// Express the falloff in squared metres so the covered fragments only need
// one reciprocal square root for incidence. The cut-off has zero slope.
// A named pool is as wide and as bright as its name says whatever its lamp's power; under a power of one it is that much weaker (2026-12-27: a lamp over a terminal at a third of itself, a tube that loses its picture, and lamps whose current goes).
export function poolShape(light: Light): [number, number, number, number] {
  const [reach, peak, spread, air] = shapeOf(light), p = Math.abs(light[3])
  return [reach, light[5] !== undefined && p < 1 ? peak * p : peak, spread, air]
}
function shapeOf([, y,, power, mark, pool]: Light): [number, number, number, number] {
  const p = Math.abs(power)
  if (!p) return [1, 0, 0, 1]
  if (pool === 'runway') return [5.4, .98, .086, 1.15]
  if (pool === 'flare') return [7.1, 2.12, .048, .18]
  // 2026-12-23: a tunnel's lamp with a cold tube in it, so that one keepers' way is not lit as the next.
  if (pool === 'sodium' || pool === 'tunnel' || pool === 'cold') return [6.6, 1.29, .076, 1.65]
  // Branch home/room-art: a wide shade under a high ceiling, the keeper room's and a house's: it lights a floor from wall to wall.
  if (pool === 'hall') return [11, 1.75, .026, .8]
  // 2026-12-23: the battery lamp by steps up out of a cut; a heat lamp over a bed, under which what lies there is seen from the fence and nothing else is lit.
  if (pool === 'exit') return [9.2, 1.95, .03, 1.2]
  if (pool === 'door') return [5.6, .92, .065, .8]
  if (pool === 'ember') return [5, .8, .1, .8]
  if (pool === 'brood') return [5.4, 1.75, .085, .7]
  if (pool === 'sky') return [9, 1.5, .034, 1.5]
  if (pool === 'glass') return [4.2, 1.05, .16, .55]
  if (pool === 'spit') return [7.5, 2, .06, .5]
  if (pool === 'tube') return [10, 1.6, .03, .7]
  if (pool === 'beam') return [15, 2.1, .012, .9]
  if (pool === 'street') return [11.5, 1.9, .016, 1.9]
  // Round nine (look, 2026-12-18): a torch lights the same ground at any height, about 6.5 m round its
  // foot. The packet's 3.5 m reach from a banner's 3 m lit under 2 m of ground, so no banner's pool
  // showed from the next post (near-black between pools 85.5%, the photograph 65.7%).
  if (pool === 'torch') return [Math.hypot(y, 6.5), 1.1, .05, .66]
  if (pool === 'arc') return [3.6, .69, .12, .61]
  // Older game views submit untagged walkway posts and relay flashes.
  if (mark === 'walk' || (y === 6.07 && power > 0)) return [10.4, 1.86 * p / 11, .014, 2.35]
  if (mark === 'live' || mark === 'fault' || (power === -7 && y >= 9)) return [13.5, 1.58, .006, 2.5]
  if (mark === 'shelter') return [4.5, .77, .12, .96]
  if (mark === 'staffed') return [5.4, .86, .08, 1.31]
  if (mark === 'command') return [7, .96, .06, 2.3]
  if (mark === 'fence') return p < 1 ? [4.8, .73, .09, 1.19] : [7.7, 1.12, .038, 1.65]
  if (p < 1) return [3.5, p, .17, .7]
  return [Math.min(9, 4 + .6*p), Math.min(1.72, .52 + .14*p), .048, 1.57]
}
