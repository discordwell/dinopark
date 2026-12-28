/**
 * What moves in the hatchery and in a nursery (R278, R291): the young behind their keeper round the yard, at the bowls and the pond between
 * walks, running to the rail when a grown one of their kind calls; the eggs on their tables, rocking as they come due;
 * and the pose of the one that calls, from the fence of its own pen. Drawn only: which there are is the rules'.
 */
import { Group, type Object3D } from 'three'
import { batchCopies, lookStock, pressOf, setCoat } from '../../assets/looks/brochure/index.ts'
import { EGG_TABLES, TABLE_HIGH, egg, hatchling } from '../../assets/looks/brochure/areas/hatchery.ts'
import { LAMP_TABLES } from '../../assets/looks/brochure/areas/lampHouse.ts'
import { Cut, instance } from '../../assets/looks/brochure/ink.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { PenPlan } from '../../contract/view.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
import { nurseryCells } from '../../core/areas/site.ts'
import { along, drawnScale, lookOf } from '../../core/data/genes.ts'
import { heartOf } from '../../core/data/areas.ts'
import { xOf, yOf } from '../../core/frontback/park.ts'
import type { AnimalPose } from '../builder/roam.ts'
import { YAW } from '../../core/frontback/meadow.ts'

/** Seconds of the yard's round: the walk behind the keeper, the play after it; and of a call, on its own beat. */
const WALK = 26, PLAY = 15, LAP = WALK + PLAY
const CALL = { every: 21, walk: 3.5, calls: 5.5 }
/** The ring the keeper walks, metres from the yard's middle, in the hatchery's yard. */
const RING = { x: 37, z: 25 }
/** A nursery's yard is this much of it (NURSERY.side by two squares), and its ring. */
const SMALL = 0.52

/** Where the young go when they are let go, metres from the yard's middle: the bowls, the pond, the ball, the logs, the hut. */
const PLACES: readonly Spot[] = [
  { x: 42, z: -10, facing: 1.57, clip: 'idle' }, { x: 27, z: 6, facing: -1.2, clip: 'idle' }, { x: -34, z: 22, facing: 0.4, clip: 'call' }, { x: 42, z: 6, facing: 1.57, clip: 'idle' },
  { x: 4, z: 14, facing: 0.5, clip: 'idle' }, { x: -34, z: -20, facing: 0.9, clip: 'idle' }, { x: 10, z: -22, facing: 3, clip: 'call' },
]
/** R389, 332: where the one of the night's lamp has its straw and the lamp over it, by day and by night (areas/state.ts `Brood.lamp`), and how large that is drawn. */
const LAMP = { x: -45, z: 5, facing: 1.2, scale: 3 }
/**
 * R433: one that had a bottle from him in the night (Young.knows) comes to the corner of the rail nearest to him, who looks from the south-east, once he has looked into the yard from near for a moment; it stands there and
 * looks at him, longer than one stands for anybody, and after a while it does so again. Metres from the yard's middle; half the view's height, and how far from the yard's middle the view's is.
 */
const RAIL = { x: 48, z: 36.5, facing: Math.PI / 4, half: 95, within: 62, after: 1.4, stays: 24, again: 19 } as const
/** Whether it is there, `seconds` after he began to look. */
export const atTheRail = (seconds: number): boolean => seconds > RAIL.after && (seconds - RAIL.after) % (RAIL.stays + RAIL.again) < RAIL.stays
/** Whether he looks into a yard about `mid`, `k` as large as the hatchery's, from near: `looks` the middle of his view, `half` half its height. */
export const looksIn = (mid: { readonly x: number; readonly z: number }, k: number, looks: { readonly x: number; readonly z: number; readonly half: number } | null): boolean =>
  looks !== null && looks.half <= RAIL.half && Math.hypot(looks.x - mid.x, looks.z - mid.z) <= RAIL.within * k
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
  const p = heartOf(area.area).pieces.find((q) => q.what === what)
  return p ? { x: (p.x + p.w / 2) * M, z: (p.y + p.d / 2) * M } : null
}
/** The middle of the yard and how large it is of the hatchery's; and of a nursery's lamp room, how it is turned. */
interface Ground { readonly x: number; readonly z: number; readonly k: number; readonly hall: { readonly x: number; readonly z: number; readonly turn: number } }
function groundOf(a: AreaReading): Ground | null {
  const n = a.area.nursery
  if (!n) { const mid = pieceMid(a, 'nursery'), hall = pieceMid(a, 'incubator'); return mid && hall ? { ...mid, k: 1, hall: { ...hall, turn: 0 } } : null }
  const middle = (cells: readonly number[]): { x: number; z: number } => ({ x: (cells.reduce((t, c) => t + xOf(c) + 0.5, 0) / cells.length) * M, z: (cells.reduce((t, c) => t + yOf(c) + 0.5, 0) / cells.length) * M })
  const { yard, room } = nurseryCells(n)
  return { ...middle(yard), k: SMALL, hall: { ...middle(room), turn: YAW[n.turn] } }
}
export const yardMid = (area: AreaReading): { x: number; z: number } | null => groundOf(area)

/** `open`: by day. At dusk the young go into their hut, and the keeper home. `looks`: the middle of his view, in the site's metres, and half its height; null: nobody looks on. */
export interface Yard { draw(area: AreaReading, seconds: number, grow: number, open: boolean, looks?: { readonly x: number; readonly z: number; readonly half: number } | null): boolean; /** Where a young one is now, by its key, in the site's metres. */ at(key: number): { readonly x: number; readonly z: number } | null; dispose(): void }

export function createYard(parent: Object3D): Yard {
  const root = new Group()
  parent.add(root)
  interface One { readonly key: string; readonly asset: AssetInstance; x: number; z: number; facing: number }
  let young: One[] = [], eggs: { readonly key: string; readonly clutch: number; readonly root: Object3D; readonly asset: AssetInstance }[] = []
  let keeper: AssetInstance | null = null, bed: AssetInstance | null = null
  let batch: ReturnType<typeof batchCopies> | null = null
  let made = '', clock = 0, looked = 0
  const clear = (): void => {
    batch?.root.removeFromParent(); batch?.dispose(); batch = null
    for (const y of young) y.asset.dispose()
    for (const e of eggs) { e.root.removeFromParent(); e.asset.dispose() }
    keeper?.dispose()
    bed?.root.removeFromParent(); bed?.dispose()
    young = []; eggs = []; keeper = null; bed = null
  }
  const sync = (a: AreaReading): boolean => {
    const b = a.brood!
    const key = `${b.young.map((y) => `${y.young.key}${y.young.coat ?? ''}${y.hides}`).join()}|${b.clutches.map((c) => `${c.clutch.key}x${c.clutch.eggs.length}`).join()}|${a.area.nursery ? `${a.area.nursery.corner}${a.area.nursery.turn}` : ''}|${a.area.brood?.lamp ?? ''}`
    if (key === made && keeper) return false
    made = key
    const was = young.map(({ key: k, x, z, facing }) => ({ k, x, z, facing }))
    clear()
    const mid = groundOf(a)!
    keeper = getAsset('person.keeper', assetSpec('person.keeper').size, 0, 'builder')
    if (b.young.some((y) => y.hides === null && y.young.key === a.area.brood?.lamp)) {
      bed = getAsset('keeper.bed', assetSpec('keeper.bed').size, 0, 'builder')
      bed.root.position.set(mid.x + LAMP.x * mid.k, 0.08, mid.z + LAMP.z * mid.k)
      bed.root.rotation.y = LAMP.facing
      bed.root.scale.setScalar(LAMP.scale * mid.k)
      root.add(bed.root)
    }
    young = b.young.filter((y) => y.hides === null).map((y, i) => {
      const asset = hatchling(pressOf('builder', y.young.genes && lookOf(y.young.species, y.young.genes)), y.young.species)
      setCoat(asset, y.young.coat ?? null)
      const old = was.find((w) => w.k === String(y.young.key))
      return { key: String(y.young.key), asset, x: old?.x ?? mid.x - 34 + i * 3, z: old?.z ?? mid.z - 12, facing: old?.facing ?? 0 }
    })
    // Every clutch on a table of its own while there are tables, its eggs in a ring; the rest wait under straw.
    const tables = a.area.nursery ? LAMP_TABLES : EGG_TABLES, sin = Math.sin(mid.hall.turn), cos = Math.cos(mid.hall.turn)
    eggs = b.clutches.slice(0, tables.length).flatMap(({ clutch }, t) => clutch.eggs.map((_, i) => {
      const m = new Cut(lookStock('builder')), [x, z] = tables[t]!, n = clutch.eggs.length, u = (i / n) * 2 * Math.PI, r = n > 1 ? 3.1 : 0
      egg(m, clutch.species)
      const asset = instance(m.finish(false)), px = x + Math.sin(u) * r, pz = z + Math.cos(u) * r
      asset.root.position.set(mid.hall.x + px * cos + pz * sin, TABLE_HIGH, mid.hall.z - px * sin + pz * cos)
      root.add(asset.root)
      return { key: `${clutch.key}:${i}`, clutch: clutch.key, root: asset.root, asset }
    }))
    batch = batchCopies([{ key: 'keeper', asset: keeper }, ...young.map((y) => ({ key: `y:${y.key}`, asset: y.asset }))])
    root.add(batch.root)
    return true
  }
  const ring = (u: number): { x: number; z: number; facing: number } => ({ x: Math.sin(u) * RING.x, z: Math.cos(u) * RING.z, facing: Math.atan2(Math.cos(u) * RING.x, -Math.sin(u) * RING.z) })
  return {
    draw(a, seconds, grow, open, looks = null) {
      if (!a.brood) return false
      const changed = sync(a)
      clock += seconds
      const mid = groundOf(a)!, { k } = mid
      looked = looksIn(mid, k, looks) ? looked + seconds : 0
      const t = clock % LAP, lap = Math.floor(clock / LAP), walking = t < WALK
      const u = lap * 2 * Math.PI + (Math.min(t, WALK) / WALK) * 2 * Math.PI
      const lead = ring(u)
      const big = Math.min(2.1, Math.max(1, grow))
      keeper!.root.position.set(mid.x + lead.x * k, 0.1, mid.z + lead.z * k)
      keeper!.root.rotation.y = walking ? lead.facing : lead.facing + Math.PI / 2
      keeper!.root.scale.setScalar(open ? 2.6 * big : 0)
      keeper!.setPose(walking ? 'walk' : 'interact', clock * 1.2)
      let back = 0.24
      const bodies = a.brood.young.filter((y) => y.hides === null)
      young.forEach((y, i) => {
        const row = bodies[i]!
        const long = (6.4 + 4.6 * row.age) * big * (k < 1 ? 0.8 : 1) * drawnScale(row.young.genes)
        const caller = row.calls === null ? null : a.area.site.pens.find((p) => p.id === row.calls)
        const call = row.calls === null ? -1 : callAt(row.calls, clock)
        let to: Spot
        const lamp = bed !== null && row.young.key === a.area.brood?.lamp
        if (row.young.knows === true && open && atTheRail(looked)) to = { x: RAIL.x, z: RAIL.z, facing: RAIL.facing, clip: 'idle' }
        // It goes round with the others behind their keeper; whenever they are let go, and all night, it is under its lamp.
        else if (lamp && (!open || !walking)) to = { x: LAMP.x, z: LAMP.z, facing: LAMP.facing + Math.PI, clip: 'idle' }
        else if (!open) to = { ...HUT, facing: 0, clip: 'idle' }
        else if (caller && call >= CALL.walk * 0.6) {
          // To the rail nearest the one that calls, side by side.
          const px = (xOf(caller.corner) + 2) * M - mid.x, pz = (yOf(caller.corner) + 2) * M - mid.z
          const f = Math.min(49 / Math.max(1, Math.abs(px)), 37 / Math.max(1, Math.abs(pz)))
          const side = (i - (young.length - 1) / 2) * long * 0.8, d = Math.hypot(px, pz) || 1
          to = { x: px * f - (pz / d) * side, z: pz * f + (px / d) * side, facing: Math.atan2(px, pz), clip: 'call' }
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
        const wx = mid.x + to.x * k - y.x, wz = mid.z + to.z * k - y.z, d = Math.hypot(wx, wz)
        const pace = Math.min(d, Math.max(9, d * 1.4) * Math.min(0.2, seconds))
        const goes = d > 1.6
        if (d > 1e-3) { y.x += (wx / d) * pace; y.z += (wz / d) * pace }
        const want = goes ? Math.atan2(wx, wz) : to.facing
        y.facing += Math.atan2(Math.sin(want - y.facing), Math.cos(want - y.facing)) * Math.min(1, seconds * 6)
        const r = y.asset.root
        r.position.set(y.x, 0.12, y.z)
        r.rotation.y = y.facing
        r.scale.setScalar(!open && !lamp && Math.hypot(mid.x + HUT.x * k - y.x, mid.z + HUT.z * k - y.z) < 6 ? 0 : long)
        y.asset.setPose(goes ? 'walk' : to.clip === 'walk' ? 'walk' : to.clip, clock * (goes ? 1.7 : 1) + i * 0.8)
      })
      const warm = new Map(a.brood.clutches.map((c) => [c.clutch.key, c]))
      eggs.forEach((e, i) => {
        // As they come due they rock, a fierce one's harder: temper is felt through the shell.
        const c = warm.get(e.clutch), n = Number(e.key.split(':')[1]), genes = c?.clutch.eggs[n]?.genes
        const near = Math.max(0, (c?.warm ?? 0) - 0.55) / 0.45, beat = Math.max(0, Math.sin(clock * 2.1 + i * 1.7)) ** 6, wild = 1 + 0.35 * along(genes, 'temper')
        e.root.rotation.set(Math.sin(clock * 19 + i) * 0.2 * near * beat * wild, i * 1.3, Math.cos(clock * 17 + i) * 0.26 * near * beat * wild)
        e.root.scale.setScalar(Math.min(1.35, 0.9 + 0.2 * grow) * (c && c.clutch.eggs.length > 1 ? 0.78 : 1) * drawnScale(genes))
      })
      batch?.update()
      return changed
    },
    at(key) { const y = young.find((q) => q.key === String(key)); return y ? { x: y.x, z: y.z } : null },
    dispose() { clear(); root.removeFromParent() },
  }
}
