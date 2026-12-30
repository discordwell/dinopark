/**
 * Draws EntityViews through the asset registry, keyed so an instance lives across frames. Shared
 * by every screen. Written with the contract; owned by unit `fp-view` from here on.
 */
import { Group, Mesh, type Material, type Object3D } from 'three'
import { getAsset, isPlaceholder } from '../../assets/registry.ts'
import type { AssetInstance, Look } from '../../contract/assets.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView } from '../../contract/view.ts'
import { StandingGroup } from '../../gfx/standing.ts'
import { poseShadow } from '../../assets/looks/brochure/motion.ts'
import { WARNING } from '../../core/data/look.ts'
import { TICK_HZ } from '../../core/data/scale.ts'
import { cutKey } from '../../core/data/genes.ts'
import { createInstancedScenery, INSTANCED, type InstancedScenery } from './instanced.ts'

export interface EntityLayer {
  /**
   * Adds, moves, poses and removes instances so the layer shows exactly `entities`, except that a
   * one-shot (`oneShots`) gone from `entities` plays on to its clip's end, `frameSeconds` a frame.
   */
  /** `atOnce`: no more than so many are made in this call; one that waits for the next is not there yet, or stands as it was. Gives back how many wait. */
  /** `sees`: whether anybody at a place could be seen now; who could not stands where he is, and is not posed till he can. `often`: every how manieth picture one at a place is posed in. */
  sync(entities: readonly EntityView[], frameSeconds?: number, atOnce?: number, sees?: (x: number, z: number, r: number) => boolean, often?: (x: number, z: number) => number): number
  dispose(): void
}

export interface EntityLayerOptions {
  /**
   * Entities without a clip share one instance per asset and draw clones of it, which share its
   * geometry and materials; a `span` with a `length` lays whole bays end to end instead of
   * stretching one. For still scenery, where hundreds of tiles, trees and bays repeat a few assets. A test of the asset shares
   * those alone, and draws none of them instanced (a keeper room, which comes and goes among moving things).
   */
  shareStill?: boolean | ((asset: string) => boolean)
  /** Called once on each new instance (or shared template) before it is shown, with its asset name. */
  prepare?: (root: Object3D, asset: string) => void
  /** Which of the game's two pictures the assets are asked for in (R40); the builder's by default. */
  look?: Look
  /** With `shareStill`, the still assets drawn instanced (instanced.ts); INSTANCED by default. */
  instanced?: ReadonlySet<string>
  /** The side of one patch of instances in metres (instanced.ts's own size by default): the view culls whole patches. */
  patchMetres?: number
  /**
   * Assets drawn as one batch for every live instance (the look's `compyPack`): their instances stay
   * detached and posed, and the batch is rebuilt only when the set of their keys changes.
   */
  packs?: Readonly<Partial<Record<string, (animals: readonly AssetInstance[]) => Pack>>>
  /**
   * Effects the view shows only in the frame of the event that made them (a muzzle flash, a spark):
   * each plays its clip from its start to its end, then goes.
   */
  oneShots?: (e: EntityView) => boolean
  /**
   * Called on every entity of a sync once it is placed and posed, before any pack's batch is made
   * from it: a screen may stage it further there (the night's actors, src/game/fp/actors.ts).
   */
  placed?: (e: EntityView, instance: AssetInstance) => void
}

/** A batch of posed, detached instances drawn together (src/assets/looks/brochure/pack-stock.ts). */
export interface Pack {
  readonly root: Object3D
  update(): void
  dispose(): void
}

interface Entry {
  readonly asset: string
  readonly length: number | null
  readonly instance: AssetInstance
  readonly variant: number
  /** What its body was cut by: an animal of its own that has changed is cut again. */
  readonly cut: string
  /** True when the root already covers `length` with bays, so only y and z scale. */
  readonly laid: boolean
  /** It has stood in some pose already. */
  posed?: true
  /** A one-shot's clip and how far it has played. */
  shot?: { readonly clip: string; age: number }
  /** A warned animal's feet (art/truce): its travel along its own +Z since the warning began, where it last stood, and the warning's second it last moved. */
  stride?: { metres: number; x: number; z: number; movedAt: number }
}

export function createEntityLayer(parent: Object3D, { shareStill = false, prepare, look = 'builder', instanced: drawnInstanced = INSTANCED, patchMetres, packs = {}, oneShots, placed }: EntityLayerOptions = {}): EntityLayer {
  const live = new Map<string, Entry>()
  const batches = new Map<string, { readonly from: readonly AssetInstance[]; readonly pack: Pack }>()
  const templates = new Map<string, AssetInstance>()
  let instanced: { readonly keys: string; readonly scenery: InstancedScenery } | null = null
  /** The views last given, where all of them stand still and none waits: given again, there is nothing to do. */
  let settled: readonly EntityView[] | null = null
  const stands = parent instanceof StandingGroup ? parent : null
  let beat = 0

  const templateOf = (e: EntityView): AssetInstance => {
    const variant = e.variant ?? 0
    const shared = `${e.asset}#${variant}`
    let template = templates.get(shared)
    if (!template) {
      template = getAsset(e.asset, assetSpec(e.asset).size, variant, look)
      prepare?.(template.root, e.asset)
      templates.set(shared, template)
    }
    return template
  }

  const shares = typeof shareStill === 'function' ? shareStill : () => shareStill

  const make = (e: EntityView): Entry => {
    const spec = assetSpec(e.asset)
    const variant = e.variant ?? 0
    if (!shares(e.asset) || e.clip !== null) {
      const instance = seeThrough(e, getAsset(e.asset, spec.size, variant, look, e.traits))
      prepare?.(instance.root, e.asset)
      return { asset: e.asset, variant, cut: cutKey(e.traits), length: e.length, instance, laid: false }
    }
    const template = templateOf(e)
    const still = (root: Object3D): AssetInstance => ({ root, clips: [], setPose() {}, clipLength: () => 0, dispose() {} })
    if (spec.pivot !== 'span' || e.length === null) return { asset: e.asset, variant, cut: '', length: e.length, instance: still(template.root.clone()), laid: false }
    const bays = Math.max(1, Math.round(e.length / spec.size[0]))
    const bay = e.length / bays
    const row = new Group()
    for (let i = 0; i < bays; i++) {
      const piece = template.root.clone()
      piece.position.x = (i - (bays - 1) / 2) * bay
      piece.scale.x = bay / spec.size[0]
      row.add(piece)
    }
    return { asset: e.asset, variant, cut: '', length: e.length, instance: still(row), laid: true }
  }
  const remove = (key: string): void => {
    const entry = live.get(key)
    if (!entry) return
    entry.instance.root.removeFromParent()
    entry.instance.dispose()
    live.delete(key)
  }
  return {
    sync(all, frameSeconds = 0, atOnce = Infinity, sees, often) {
      if (all === settled) return 0
      let fresh = 0
      beat++
      // Still repeated scenery goes to instanced patches, rebuilt only when its set changes.
      const repeated = shareStill === true ? all.filter((e) => e.clip === null && drawnInstanced.has(e.asset)) : []
      const entities = repeated.length > 0 ? all.filter((e) => e.clip !== null || !drawnInstanced.has(e.asset)) : all
      const keys = repeated.map((e) => e.key).join('|')
      if (instanced?.keys !== keys) {
        instanced?.scenery.dispose()
        instanced = repeated.length > 0 ? { keys, scenery: createInstancedScenery(parent, repeated, templateOf, patchMetres) } : null
      }
      const seen = new Set<string>()
      for (const e of entities) {
        seen.add(e.key)
        let entry = live.get(e.key)
        const other = entry !== undefined && (entry.asset !== e.asset || entry.variant !== (e.variant ?? 0) || (e.clip !== null && entry.cut !== cutKey(e.traits)) || (entry.laid && entry.length !== e.length))
        if (other) {
          if (fresh < atOnce) {
            remove(e.key)
            entry = undefined
          } else fresh++
        }
        if (!entry) {
          if (fresh++ >= atOnce) continue
          entry = make(e)
          entry.instance.root.name = e.asset
          live.set(e.key, entry)
          if (!packs[e.asset]) parent.add(entry.instance.root)
        }
        const { root } = entry.instance
        root.userData.clip = e.clip
        root.position.set(e.at.x, e.at.y, e.at.z)
        root.rotation.set(-(e.tilt ?? 0), e.facing, e.roll ?? 0, 'YXZ')
        const along = entry.laid ? e.scale : e.length === null ? e.scale : e.length / assetSpec(e.asset).size[0]
        root.scale.set(along, e.scale, e.scale)
        if (e.clip) {
          // A view may ask for a clip an asset lacks (a stunned clip on an older model): idle, or no pose.
          const { clips } = entry.instance
          const clip = clips.includes(e.clip) ? e.clip : clips.includes('idle') ? 'idle' : null
          if (clip === 'warn') shadowFeet(entry, e)
          else {
            entry.stride = undefined
            if (clip && !(entry.posed && ((sees && !sees(e.at.x, e.at.z, e.scale * Math.max(...assetSpec(e.asset).size) + e.at.y)) || (often && (beat + seen.size) % often(e.at.x, e.at.z) !== 0)))) { entry.instance.setPose(clip, e.clipTime); entry.posed = true }
          }
          if (clip && oneShots?.(e)) entry.shot ??= { clip, age: e.clipTime }
        }
        placed?.(e, entry.instance)
      }
      // A one-shot the view no longer shows plays on to its clip's end.
      for (const [key, entry] of live) {
        if (seen.has(key) || !entry.shot) continue
        entry.shot.age += frameSeconds
        if (entry.shot.age >= entry.instance.clipLength(entry.shot.clip)) continue
        entry.instance.setPose(entry.shot.clip, entry.shot.age)
        seen.add(key)
      }
      // A pack's batch goes before the instances it was made from, and is made again when they change.
      const packed = new Map<string, AssetInstance[]>()
      for (const [key, entry] of live) if (seen.has(key) && packs[entry.asset]) packed.set(entry.asset, [...(packed.get(entry.asset) ?? []), entry.instance])
      for (const [asset, batch] of batches) {
        const now = packed.get(asset) ?? []
        if (now.length === batch.from.length && now.every((instance, i) => instance === batch.from[i])) continue
        batch.pack.root.removeFromParent()
        batch.pack.dispose()
        batches.delete(asset)
      }
      for (const key of [...live.keys()]) if (!seen.has(key)) remove(key)
      for (const [asset, from] of packed) {
        const batch = batches.get(asset)
        if (batch) {
          batch.pack.update()
          continue
        }
        const pack = packs[asset]!(from)
        pack.root.name = `${asset}@pack`
        batches.set(asset, { from, pack })
        parent.add(pack.root)
      }
      stands?.moved()
      settled = placed === undefined && oneShots === undefined && fresh <= atOnce && all.every((e) => e.clip === null) ? all : null
      return Math.max(0, fresh - atOnce)
    },
    dispose() {
      for (const batch of batches.values()) {
        batch.pack.root.removeFromParent()
        batch.pack.dispose()
      }
      batches.clear()
      for (const key of [...live.keys()]) remove(key)
      instanced?.scenery.dispose()
      instanced = null
      for (const template of templates.values()) template.dispose()
      templates.clear()
    },
  }
}

/** A placeholder box for an effect (a flare's glow, dust) would hide the scene; draw it faint until the effect exists. */
/**
 * R55: a warned animal shadowing you steps only as far as it really travels, and when it stops its
 * lifted foot comes down in WARNING.footDownSeconds and stays planted while it breathes on
 * (docs/art/looks/brochure.md, Feet). Positions change once a tick, so it counts as stopped only a
 * tick after its last move.
 */
function shadowFeet(entry: Entry, e: EntityView): void {
  const s = (entry.stride ??= { metres: 0, x: e.at.x, z: e.at.z, movedAt: -Infinity })
  const dx = e.at.x - s.x
  const dz = e.at.z - s.z
  if (dx * dx + dz * dz > 1e-8) {
    s.metres += (dx * Math.sin(e.facing) + dz * Math.cos(e.facing)) / e.scale
    s.x = e.at.x
    s.z = e.at.z
    s.movedAt = e.clipTime
  }
  const stopped = e.clipTime - s.movedAt - 1 / TICK_HZ
  poseShadow(entry.instance, e.clipTime, s.metres, stopped <= 0 ? 1 : 1 - stopped / WARNING.footDownSeconds)
}

function seeThrough(e: EntityView, instance: AssetInstance): AssetInstance {
  if (assetSpec(e.asset).pivot !== 'centre' || !isPlaceholder(instance)) return instance
  instance.root.traverse((node) => {
    if (!(node instanceof Mesh)) return
    for (const material of [node.material].flat() as Material[]) {
      material.transparent = true
      material.opacity = 0.2
      material.depthWrite = false
    }
  })
  return instance
}
