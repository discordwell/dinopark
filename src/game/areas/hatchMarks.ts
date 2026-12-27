/**
 * Where a pen's hatch, its keepers' gate and its animal's bed stand by night, shown on its ground by day (R428): under a pen in his hand and under the one whose card is
 * open. Three small things in the day's inks (brochure/ways/hatchMarks.ts), a little larger the farther off he looks from.
 */
import { Group, type Object3D } from 'three'
import type { AssetInstance } from '../../contract/assets.ts'
import type { PenWays } from '../../core/areas/hatches.ts'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import { hatchMark, type HatchMark } from '../../assets/looks/brochure/ways/hatchMarks.ts'

/** Pixels of the page each metre of them is to have, and how much larger they may be for it: any more and the three stand in one another. Seconds in which they come up out of the ground. */
const PIXELS = 4, MOST = 1.35, RISES = 0.22
/** Metres the gate stands in from the fence's line, on whose far side a bank may hide it. */
const IN = 0.8

export interface HatchMarks {
  /** `mpp`: metres a pixel of the page has; `up`: how high the ground is drawn at a place. */
  show(ways: PenWays | null, mpp: number, seconds: number, up: (x: number, z: number) => number): void
  dispose(): void
}
export function createHatchMarks(parent: Object3D): HatchMarks {
  const root = new Group()
  root.visible = false
  parent.add(root)
  let made: Readonly<Record<HatchMark, AssetInstance>> | null = null, key = '', t = 0
  const one = (what: HatchMark): AssetInstance => { const a = hatchMark(lookStock('builder'), what); root.add(a.root); return a }
  return {
    show(ways, mpp, seconds, up) {
      root.visible = ways !== null
      if (!ways) { key = ''; return }
      made ??= { hatch: one('hatch'), gate: one('gate'), bed: one('bed') }
      const { hatch, gate, out, bed } = ways, now = `${hatch.x},${hatch.z},${gate.x},${gate.z}`
      if (now !== key) { key = now; t = 0 }
      t += seconds
      const e = Math.min(1, t / RISES), size = Math.min(MOST, Math.max(1, PIXELS * mpp)) * (0.4 + 0.6 * e * e * (3 - 2 * e))
      for (const [what, x, z, facing] of [['hatch', hatch.x, hatch.z, Math.atan2(out.x, out.z)], ['gate', gate.x - out.x * IN, gate.z - out.z * IN, Math.atan2(out.x, out.z)], ['bed', bed.x, bed.z, Math.PI / 4]] as const) {
        const { root: o } = made[what]
        o.position.set(x, up(x, z), z)
        o.rotation.y = facing
        o.scale.setScalar(size)
      }
    },
    dispose() {
      for (const a of Object.values(made ?? {})) a.dispose()
      root.removeFromParent()
    },
  }
}
