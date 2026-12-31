/**
 * Unit `park-screens`. Small people drawn as the picked look draws a crowd (brochure.md,
 * "Batching"): posed copies of one asset in the kit's `batchCopies`, one copy for each person shown.
 * The batch is rebuilt only when how many people of each outfit changes (the walk changed), so a
 * frame poses and moves them and nothing else; with nobody to show it costs nothing.
 */
import type { Object3D } from 'three'
import { batchCopies, type Often, type Sees } from '../../assets/looks/brochure/index.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { GuestView } from '../../contract/view.ts'

/** A person to draw: where on the ground (or at height `y`, a step or a rise), and, for a walk or a clip of the caller's own, its clip time. */
export interface Walker extends GuestView {
  readonly y?: number
  readonly clipTime?: number
  /** Radians he leans back, his front raised (EntityView's own `tilt`): on a swing as it goes forward. */
  readonly tilt?: number
  /** Nobody stands here now: the copy is kept, unseen and unposed, so people who come and go never make the batch again (the running zoo's pool). */
  readonly hidden?: boolean
  /** Of the size of the others; a child is smaller. */
  readonly size?: number
  /** Goes with what it sits in or on: a cabin, a swing, a bench. */
  readonly sits?: true
}

export interface Crowd {
  /**
   * Shows `people` (at most `most` of them), walking, drawn `size` times life size. True when the batch was rebuilt.
   * `sees`: whether anybody at a place could be seen now; who could not is neither posed nor drawn. Without it everybody is. `often`: every how manieth picture somebody at a place takes a step in.
   */
  draw(people: readonly Walker[], seconds: number, size: number, sees?: Sees, often?: Often): boolean
  /** Makes `by` more copies ahead of a crowd of so many, of which the first is dressed as 0 is, the next as 1; false once there are enough. */
  warm(people: number, by: number): boolean
  /** Lets go of the copies nobody has been drawn by since: a crowd that was larger does not come again. */
  trim(): void
  dispose(): void
}

/** Pictures from one pose of somebody who only stands there to the next; and of anybody, once people are drawn so many times life size: from as high as that nobody goes as far as a dot of the page in one. */
const CALM = 4, FROM_HIGH = { size: 3, every: 2 } as const
/** Metres round a person's feet within which all of one of life size is, and the shadow. */
const TALL = 3.2

export function createCrowd(parent: Object3D, asset: AssetName, outfits: number, most: number): Crowd {
  const spec = assetSpec(asset)
  const walks = spec.clips.includes('walk')
  /** Copies kept by outfit, so a rebuild reuses what it can. */
  const spare = Array.from({ length: outfits }, () => [] as AssetInstance[])
  let batch: ReturnType<typeof batchCopies> | null = null
  let copies: { copy: AssetInstance; phase: number }[] = []
  let shape = '', beat = 0
  /** Who was drawn in the last picture. */
  let there: readonly boolean[] = []
  /** Each as he was posed last, and how large. */
  let drawn: Walker[] = [], sized = 0
  const release = () => {
    batch?.root.removeFromParent()
    batch?.dispose()
    batch = null
  }
  return {
    draw(people, seconds, size, sees, often) {
      const shown = people.slice(0, most)
      const outfit = (p: GuestView) => ((p.variant % outfits) + outfits) % outfits
      const next = shown.map(outfit).join(',')
      let rebuilt = false
      if (next !== shape) {
        shape = next
        release()
        for (const { copy } of copies) spare[Number(copy.root.userData.outfit)]!.push(copy)
        copies = shown.map((p, i) => {
          const v = outfit(p)
          const copy = spare[v]!.pop() ?? getAsset(asset, spec.size, v)
          copy.root.userData.outfit = v
          return { copy, phase: (i * 0.37) % 1 }
        })
        if (copies.length > 0) {
          // The guest's parts batch by name across outfits (batches.ts); any other asset batches per outfit.
          batch = batchCopies(copies.map(({ copy }) => ({ key: asset === 'person.guest' ? asset : `${asset}#${copy.root.userData.outfit}`, asset: copy })))
          parent.add(batch.root)
        }
        rebuilt = true
        drawn = []
      }
      const tall = size * TALL, unseen = shown.map((p) => p.hidden === true || (sees !== undefined && !sees(p.x, p.z, tall + (p.y ?? 0))))
      beat++
      // Whoever only stands or sits is posed every so manieth picture; among them on foot one would see it.
      const calm = (p: Walker, i: number): boolean => { const o = drawn[i]; return o !== undefined && size > 1.01 && (p.clip === 'idle' || p.clip === 'sit') && (o === p || o.clip === p.clip && Math.abs(o.x - p.x) + Math.abs(o.z - p.z) + Math.abs(o.facing - p.facing) < 0.004) }
      const every = size >= FROM_HIGH.size ? FROM_HIGH.every : 1
      const stays = rebuilt || size !== sized ? null : shown.map((p, i) => there[i] === true && (beat + i) % Math.max(often?.(p.x, p.z) ?? 1, calm(p, i) ? CALM * every : p.sits ? 1 : every) !== 0)
      sized = size
      there = unseen.map((u) => !u)
      shown.forEach((person, i) => {
        if (unseen[i] || stays?.[i]) return
        drawn[i] = person
        const { copy, phase } = copies[i]!
        copy.root.position.set(person.x, person.y ?? 0, person.z)
        copy.root.rotation.set(-(person.tilt ?? 0), person.facing, 0, 'YXZ')
        copy.root.scale.setScalar(size * (person.size ?? 1))
        if (person.clip && spec.clips.includes(person.clip)) copy.setPose(person.clip, person.clipTime ?? seconds + phase)
        else if (walks) copy.setPose('walk', person.clipTime ?? seconds + phase)
      })
      batch?.update((i) => unseen[i]!, stays === null ? undefined : (i) => stays[i]!)
      return rebuilt
    },
    warm(people, by) {
      const has = spare.map((s) => s.length)
      for (const { copy } of copies) has[Number(copy.root.userData.outfit)]!++
      for (let i = 0; i < Math.min(people, most); i++) {
        const v = i % outfits
        if (has[v]! > 0) { has[v]!--; continue }
        if (by-- <= 0) return true
        spare[v]!.push(getAsset(asset, spec.size, v))
      }
      return false
    },
    trim() { for (const list of spare) for (const copy of list.splice(0)) copy.dispose() },
    dispose() {
      release()
      for (const { copy } of copies) copy.dispose()
      for (const list of spare) for (const copy of list) copy.dispose()
    },
  }
}
