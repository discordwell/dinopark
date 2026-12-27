/**
 * Where a pen's hatch, its keepers' gate and its animal's bed stand by night, shown on its ground by day (R428): under a pen in his hand and under the one whose card is
 * open. The night's own three pieces, small, in the day's inks, each as large as it has to be to be made out from where he looks.
 */
import { Group, type Object3D } from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { PenWays } from '../../core/areas/hatches.ts'
import { getAsset } from '../../assets/registry.ts'

/** Each with its width in metres, and the pixels of the page it is to have at the least. */
const PIECES = { hatch: { asset: 'zone.hatch', wide: 4, pixels: 30 }, gate: { asset: 'gate.wicket', wide: 8, pixels: 34 }, bed: { asset: 'keeper.bed', wide: 4.8, pixels: 26 } } as const satisfies Record<string, { asset: AssetName; wide: number; pixels: number }>
type Piece = keyof typeof PIECES
/** No piece is drawn larger than this many times its size: from farther off the pen itself is small. Seconds in which they come up out of the ground. */
const MOST = 4.2, RISES = 0.22

export interface HatchMarks {
  /** `mpp`: metres a pixel of the page has; `up`: how high the ground is drawn at a place. */
  show(ways: PenWays | null, mpp: number, seconds: number, up: (x: number, z: number) => number): void
  dispose(): void
}
export function createHatchMarks(parent: Object3D): HatchMarks {
  const root = new Group()
  root.visible = false
  parent.add(root)
  let made: Readonly<Record<Piece, AssetInstance>> | null = null, key = '', t = 0
  const make = (): NonNullable<typeof made> => {
    const one = (p: Piece): AssetInstance => { const { asset } = PIECES[p], a = getAsset(asset, assetSpec(asset).size, 0, 'builder'); root.add(a.root); return a }
    return { hatch: one('hatch'), gate: one('gate'), bed: one('bed') }
  }
  return {
    show(ways, mpp, seconds, up) {
      root.visible = ways !== null
      if (!ways) { key = ''; return }
      made ??= make()
      const { hatch, gate, out, bed } = ways, now = `${hatch.x},${hatch.z},${gate.x},${gate.z}`
      if (now !== key) { key = now; t = 0 }
      t += seconds
      const e = Math.min(1, t / RISES), rises = e * e * (3 - 2 * e)
      for (const [p, at, facing] of [['hatch', hatch, Math.atan2(gate.x - hatch.x, gate.z - hatch.z)], ['gate', gate, Math.atan2(out.x, out.z)], ['bed', bed, Math.atan2(hatch.x - bed.x, hatch.z - bed.z)]] as const) {
        const { root: o } = made[p], { wide, pixels } = PIECES[p]
        o.position.set(at.x, up(at.x, at.z) + 0.1, at.z)
        o.rotation.y = facing
        o.scale.setScalar(Math.max(1, Math.min(MOST, (pixels * mpp) / wide)) * (0.4 + 0.6 * rises))
      }
    },
    dispose() {
      for (const a of Object.values(made ?? {})) a.dispose()
      root.removeFromParent()
    },
  }
}
