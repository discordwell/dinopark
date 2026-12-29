/**
 * The ground he walks on by day (footing.ts), read a little in each picture and read again when something else has come to stand there: that of the zone he is in and of those near him, each by its own
 * metres and kept as long as he is near, so that he goes from one onto the next with nothing read or thrown away at the line.
 */
import type { Object3D } from 'three'
import type { DrawnWorld } from '../../core/geom/drawnWorld.ts'
import { areaSpec, type HeartId } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { H, W } from '../../core/frontback/park.ts'
import { footing } from './footing.ts'

/** A zone's ground as it is drawn now. */
export interface Lies {
  readonly id: HeartId
  /** Its stage, by its own metres; and what stands on its edge or over it and hangs in none. */
  readonly root: Object3D
  readonly more: readonly Object3D[]
  /** What stands there, in one word: another word, and something else does. */
  readonly laid: string
}
export interface Grounds {
  /** What there is of it where he is, by the metres of the zone he is in, those near him beside it; `now`: read to the end at once where it is not. */
  world(on: HeartId, now?: boolean): DrawnWorld | null
  /** One zone's alone; null while it is not read. */
  of(id: HeartId): DrawnWorld | null
  /** Reads on for so many milliseconds, after they have been drawn, the first of them first. Those that are not among them are forgotten. */
  frame(near: readonly Lies[], ms: number): void
  /** He is up again. */
  drop(): void
}

interface Read { world: DrawnWorld | null; laid: string; reads: ReturnType<typeof footing> | null }
export function createGrounds(): Grounds {
  const all = new Map<HeartId, Read>()
  let whole: { readonly on: HeartId; readonly of: readonly (DrawnWorld | null)[]; readonly world: DrawnWorld } | null = null
  const on = (r: Read, until: () => boolean): void => {
    while (r.reads) {
      const next = r.reads.next()
      if (next.done) { r.world = next.value; r.reads = null } else if (until()) return
    }
  }
  return {
    world(id, now) {
      const own = all.get(id)
      if (!own) return null
      if (now && !own.world) on(own, () => false)
      if (!own.world) return null
      const ids = [...all.keys()], of = ids.map((k) => all.get(k)!.world)
      if (whole?.on === id && whole.of.length === of.length && whole.of.every((w, i) => w === of[i])) return whole.world
      const at = areaSpec(id), beside = ids.flatMap((k) => { const w = all.get(k)!.world, s = areaSpec(k); return k === id || !w ? [] : [{ w, x: s.x - at.x, z: s.z - at.z }] })
      whole = { on: id, of, world: { ...own.world, beside } }
      return whole.world
    },
    of: (id) => all.get(id)?.world ?? null,
    frame(near, ms) {
      for (const id of [...all.keys()]) if (!near.some((n) => n.id === id)) all.delete(id)
      const from = performance.now(), over = (): boolean => performance.now() - from > ms
      for (const { id, root, more, laid } of near) {
        let r = all.get(id)
        if (!r) all.set(id, (r = { world: null, laid: '', reads: null }))
        if (laid !== r.laid) { r.laid = laid; r.reads = footing(root, { x0: 0, z0: 0, x1: W * M, z1: H * M }, more, areaSpec(id)) }
        if (!over()) on(r, over)
      }
    },
    drop() { all.clear(); whole = null },
  }
}
