/**
 * What moves in the hatchery (R278): the young behind their keeper round the yard, at the bowls and the pond between
 * walks, running to the rail when a grown one of their kind calls; the eggs on their tables, rocking as they come due;
 * and the pose of the one that calls, from the fence of its own pen. Drawn only: which there are is the rules'.
 */
import { Group, type Object3D } from 'three'
import { batchCopies, lookStock, setCoat } from '../../assets/looks/brochure/index.ts'
import { EGG_TABLES, TABLE_HIGH, egg, hatchling } from '../../assets/looks/brochure/areas/hatchery.ts'
import { Cut, instance } from '../../assets/looks/brochure/ink.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { PenPlan } from '../../contract/view.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
import { HEART } from '../../core/data/areas.ts'
import { xOf, yOf } from '../../core/frontback/park.ts'
import type { AnimalPose } from '../builder/roam.ts'

/** Seconds of the yard's round: the walk behind the keeper, the play after it; and of a call, on its own beat. */
const WALK = 26, PLAY = 15, LAP = WALK + PLAY
const CALL = { every: 21, walk: 3.5, calls: 5.5 }
/** The ring the keeper walks, metres from the yard's middle. */
const RING = { x: 37, z: 25 }

/** Where the young go when they are let go, metres from the yard's middle: the bowls, the pond, the ball, the logs, the hut. */
const PLACES: readonly Spot[] = [
  { x: 42, z: -10, facing: 1.57, clip: 'idle' }, { x: 27, z: 6, facing: -1.2, clip: 'idle' }, { x: -34, z: 22, facing: 0.4, clip: 'call' }, { x: 42, z: 6, facing: 1.57, clip: 'idle' },
  { x: 4, z: 14, facing: 0.5, clip: 'idle' }, { x: -34, z: -20, facing: 0.9, clip: 'idle' }, { x: 10, z: -22, facing: 3, clip: 'call' },
]
/** The mouth of their sleeping hut. */
const HUT = { x: -38, z: -25 }
interface Spot { readonly x: number; readonly z: number; readonly facing: number; readonly clip: 'walk' | 'idle' | 'call' }

/** How far into its call a pen's animal is, seconds; less than nothing between calls. */
export const callAt = (pen: number, seconds: number): number => {
  const t = (seconds + pen * 6.7) % CALL.every
  return t < CALL.walk * 2 + CALL.calls ? t : -1
}

/** Where a pen's animal stands while it calls over the yard at `to`: from where its own day has it (`own`) to its fence, there, and back. */
export function callPose(pen: PenPlan, seconds: number, own: AnimalPose, to: { readonly x: number; readonly z: number }): AnimalPose | null {
  const t = callAt(pen.pen as number, seconds)
  if (t < 0) return null
  const room = pen.span * 0.2
  const at = { x: Math.max(pen.x + room, Math.min(pen.x + pen.span - room, to.x)), z: Math.max(pen.z + room, Math.min(pen.z + pen.span - room, to.z)) }
  const facing = Math.atan2(to.x - at.x, to.z - at.z)
  const between = (k: number, away: boolean): AnimalPose => {
    const e = k * k * (3 - 2 * k), x = own.x + (at.x - own.x) * e, z = own.z + (at.z - own.z) * e
    return { x, z, facing: Math.atan2(at.x - own.x, at.z - own.z) + (away ? Math.PI : 0), clip: 'walk', held: false }
  }
  if (t < CALL.walk) return between(t / CALL.walk, false)
  if (t < CALL.walk + CALL.calls) return { ...at, facing, clip: pen.species === 'velociraptor' || pen.species === 'dilophosaurus' ? 'warn' : 'roar', held: true }
  return between((CALL.walk * 2 + CALL.calls - t) / CALL.walk, true)
}

const pieceMid = (area: AreaReading, what: string): { x: number; z: number } | null => {
  const p = HEART[area.area.id].pieces.find((q) => q.what === what)
  return p ? { x: (p.x + p.w / 2) * M, z: (p.y + p.d / 2) * M } : null
}
export const yardMid = (area: AreaReading): { x: number; z: number } | null => pieceMid(area, 'nursery')

/** `open`: by day. At dusk the young go into their hut, and the keeper home. */
export interface Yard { draw(area: AreaReading, seconds: number, grow: number, open: boolean): boolean; dispose(): void }

export function createYard(parent: Object3D): Yard {
  const root = new Group()
  parent.add(root)
  interface One { readonly key: string; readonly asset: AssetInstance; x: number; z: number; facing: number }
  let young: One[] = [], eggs: { readonly key: number; readonly root: Object3D; readonly asset: AssetInstance }[] = []
  let keeper: AssetInstance | null = null
  let batch: ReturnType<typeof batchCopies> | null = null
  let made = '', clock = 0
  const clear = (): void => {
    batch?.root.removeFromParent(); batch?.dispose(); batch = null
    for (const y of young) y.asset.dispose()
    for (const e of eggs) { e.root.removeFromParent(); e.asset.dispose() }
    keeper?.dispose()
    young = []; eggs = []; keeper = null
  }
  const sync = (a: AreaReading): boolean => {
    const b = a.brood!
    const key = `${b.young.map((y) => `${y.young.key}${y.young.coat ?? ''}${y.hides}`).join()}|${b.eggs.map((e) => e.egg.key).join()}`
    if (key === made && keeper) return false
    made = key
    const was = young.map(({ key: k, x, z, facing }) => ({ k, x, z, facing }))
    clear()
    const mid = pieceMid(a, 'nursery')!
    keeper = getAsset('person.keeper', assetSpec('person.keeper').size, 0, 'builder')
    young = b.young.filter((y) => y.hides === null).map((y, i) => {
      const asset = hatchling(lookStock('builder'), y.young.species)
      setCoat(asset, y.young.coat ?? null)
      const old = was.find((w) => w.k === String(y.young.key))
      return { key: String(y.young.key), asset, x: old?.x ?? mid.x - 34 + i * 3, z: old?.z ?? mid.z - 12, facing: old?.facing ?? 0 }
    })
    // Every egg on a table of its own while there are tables; the rest wait under straw.
    const hall = pieceMid(a, 'incubator')!
    eggs = b.eggs.slice(0, EGG_TABLES.length).map((e, i) => {
      const m = new Cut(lookStock('builder')), [x, z] = EGG_TABLES[i]!
      egg(m, e.egg.species)
      const asset = instance(m.finish(false))
      asset.root.position.set(hall.x + x, TABLE_HIGH, hall.z + z)
      root.add(asset.root)
      return { key: e.egg.key, root: asset.root, asset }
    })
    batch = batchCopies([{ key: 'keeper', asset: keeper }, ...young.map((y) => ({ key: `y:${y.key}`, asset: y.asset }))])
    root.add(batch.root)
    return true
  }
  const ring = (u: number): { x: number; z: number; facing: number } => ({ x: Math.sin(u) * RING.x, z: Math.cos(u) * RING.z, facing: Math.atan2(Math.cos(u) * RING.x, -Math.sin(u) * RING.z) })
  return {
    draw(a, seconds, grow, open) {
      if (!a.brood) return false
      const changed = sync(a)
      clock += seconds
      const mid = pieceMid(a, 'nursery')!
      const t = clock % LAP, lap = Math.floor(clock / LAP), walking = t < WALK
      const u = lap * 2 * Math.PI + (Math.min(t, WALK) / WALK) * 2 * Math.PI
      const lead = ring(u)
      const big = Math.min(2.1, Math.max(1, grow))
      keeper!.root.position.set(mid.x + lead.x, 0.1, mid.z + lead.z)
      keeper!.root.rotation.y = walking ? lead.facing : lead.facing + Math.PI / 2
      keeper!.root.scale.setScalar(open ? 2.6 * big : 0)
      keeper!.setPose(walking ? 'walk' : 'interact', clock * 1.2)
      let back = 0.24
      const bodies = a.brood.young.filter((y) => y.hides === null)
      young.forEach((y, i) => {
        const row = bodies[i]!
        const long = (6.4 + 4.6 * row.age) * big
        const caller = row.calls === null ? null : a.area.site.pens.find((p) => p.id === row.calls)
        const call = row.calls === null ? -1 : callAt(row.calls, clock)
        let to: Spot
        if (!open) to = { ...HUT, facing: 0, clip: 'idle' }
        else if (caller && call >= CALL.walk * 0.6) {
          // To the rail nearest the one that calls, side by side.
          const px = (xOf(caller.corner) + 2) * M - mid.x, pz = (yOf(caller.corner) + 2) * M - mid.z
          const k = Math.min(49 / Math.max(1, Math.abs(px)), 37 / Math.max(1, Math.abs(pz)))
          const side = (i - (young.length - 1) / 2) * long * 0.8, d = Math.hypot(px, pz) || 1
          to = { x: px * k - (pz / d) * side, z: pz * k + (px / d) * side, facing: Math.atan2(px, pz), clip: 'call' }
          to = { ...to, x: Math.max(-50, Math.min(50, to.x)), z: Math.max(-38, Math.min(38, to.z)) }
        } else if (walking) {
          back += (long * 0.9) / 31
          const at = ring(u - back - Math.sin(clock * 0.7 + i * 2) * 0.03)
          to = { x: at.x + Math.sin(clock * 1.3 + i * 1.9) * 2, z: at.z + Math.cos(clock * 1.1 + i * 2.3) * 2, facing: at.facing, clip: 'walk' }
        } else {
          // Let go: bowls, pond, logs and ball, each to its own.
          const p = PLACES[(Number(y.key) + lap) % PLACES.length]!
          to = { ...p, x: p.x + (i % 2) * 4, z: p.z - (i % 3) * 2 }
        }
        // It runs to where it is wanted, as fast as it has far to go.
        const wx = mid.x + to.x - y.x, wz = mid.z + to.z - y.z, d = Math.hypot(wx, wz)
        const pace = Math.min(d, Math.max(9, d * 1.4) * Math.min(0.2, seconds))
        const goes = d > 1.6
        if (d > 1e-3) { y.x += (wx / d) * pace; y.z += (wz / d) * pace }
        const want = goes ? Math.atan2(wx, wz) : to.facing
        y.facing += Math.atan2(Math.sin(want - y.facing), Math.cos(want - y.facing)) * Math.min(1, seconds * 6)
        const r = y.asset.root
        r.position.set(y.x, 0.12, y.z)
        r.rotation.y = y.facing
        r.scale.setScalar(!open && Math.hypot(mid.x + HUT.x - y.x, mid.z + HUT.z - y.z) < 6 ? 0 : long)
        y.asset.setPose(goes ? 'walk' : to.clip === 'walk' ? 'walk' : to.clip, clock * (goes ? 1.7 : 1) + i * 0.8)
      })
      a.brood.eggs.slice(0, eggs.length).forEach((e, i) => {
        const near = Math.max(0, e.warm - 0.55) / 0.45, beat = Math.max(0, Math.sin(clock * 2.1 + i * 1.7)) ** 6
        const o = eggs[i]!.root
        o.rotation.set(Math.sin(clock * 19 + i) * 0.2 * near * beat, i * 1.3, Math.cos(clock * 17 + i) * 0.26 * near * beat)
        o.scale.setScalar(Math.min(1.35, 0.9 + 0.2 * grow))
      })
      batch?.update()
      return changed
    },
    dispose() { clear(); root.removeFromParent() },
  }
}
