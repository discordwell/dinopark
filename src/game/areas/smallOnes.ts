/**
 * R389, 332: the small ones of the night he did something for (areas/state.ts `Area.small`), who have stayed about the door of the area's oldest house since: the calf from the sling, the chick from the great tree, the
 * one from under the net, the runner from the crate, the plated one from under the coat. They potter about there by day and lie there by night. No card, no word: he knows who they are.
 */
import type { Object3D } from 'three'
import type { AssetInstance } from '../../contract/assets.ts'
import type { AssetName } from '../../contract/asset-names.ts'
import type { SmallOne } from '../../core/areas/state.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { buildingsOf, doorOf, xOf, yOf } from '../../core/frontback/park.ts'
import { getAsset } from '../../assets/registry.ts'

/** Whom each is drawn as, its size beside a grown one's as the plan draws the young (brood.ts), and how far it strays from its place there, metres. */
const WHO: Readonly<Record<SmallOne, { readonly asset: AssetName; readonly variant: number; readonly scale: number; readonly strays: number; readonly lies: string }>> = {
  sling: { asset: 'animal.triceratops', variant: 0, scale: 0.95, strays: 5, lies: 'stunned' },
  hollow: { asset: 'animal.gallimimus', variant: 0, scale: 0.75, strays: 7, lies: 'stunned' },
  crate: { asset: 'animal.gallimimus', variant: 0, scale: 1.25, strays: 9, lies: 'stunned' },
  coat: { asset: 'animal.stegosaurus', variant: 0, scale: 0.95, strays: 5, lies: 'stunned' },
  net: { asset: 'prop.unasked', variant: 2, scale: 2.6, strays: 0, lies: 'hold' },
}

export function createSmallOnes(root: Object3D) {
  let made = '', clock = 0
  let ones: { readonly what: SmallOne; readonly asset: AssetInstance; readonly x: number; readonly z: number }[] = []
  const clear = (): void => { for (const o of ones) { o.asset.root.removeFromParent(); o.asset.dispose() } ones = [] }
  const sync = (a: AreaReading): boolean => {
    const small = a.area.small ?? [], { site } = a.area, house = buildingsOf(site, 'control')[0] ?? site.buildings[0], key = house === undefined ? '' : `${small.join()}|${house.id}:${house.corner}`
    if (key === made) return false
    made = key
    clear()
    if (house === undefined) return true
    // Beside its door, clear of the walk that comes to it.
    const door = doorOf(house), at = { x: (xOf(door) + 0.5) * M, z: (yOf(door) + 0.5) * M }
    ones = small.map((what, i) => {
      const w = WHO[what], asset = getAsset(w.asset, assetSpec(w.asset).size, w.variant, 'builder')
      root.add(asset.root)
      return { what, asset, x: at.x + (i % 2 === 0 ? 11 : -11), z: at.z + 7 * Math.floor(i / 2) }
    })
    return true
  }
  return {
    /** `up`: metres the ground stands over the lawn at a place. */
    draw(a: AreaReading, seconds: number, grow: number, open: boolean, up: (x: number, z: number) => number): boolean {
      const changed = sync(a)
      clock += seconds
      ones.forEach((o, i) => {
        const w = WHO[o.what], big = Math.min(2.1, Math.max(1, grow)), t = clock * 0.23 + i * 2.1
        // A little way, a stop, a little way.
        const goes = (u: number): { readonly x: number; readonly z: number } => ({ x: Math.sin(u) * w.strays, z: Math.sin(u * 1.7 + 0.6) * w.strays * 0.6 }), stops = Math.sin(t * 2.3) > 0.2, u = t - (stops ? 0 : 0.0), p = goes(u), q = goes(u + 0.05)
        const { root: r } = o.asset
        const x = o.x + (open ? p.x : 0), z = o.z + (open ? p.z : 0)
        r.position.set(x, 0.12 + up(x, z), z)
        r.rotation.y = open && w.strays > 0 ? Math.atan2(q.x - p.x, q.z - p.z) : 0.7 + i
        r.scale.setScalar(w.scale * big)
        if (o.what === 'net') o.asset.setPose('hold', clock)
        else if (open) o.asset.setPose('walk', clock * 1.1 + i)
        else o.asset.setPose(w.lies, o.asset.clipLength(w.lies))
      })
      return changed || ones.length > 0
    },
    dispose(): void { clear() },
  }
}
