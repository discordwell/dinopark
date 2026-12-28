/**
 * The ground with height as the player builds on it (R255, R263, R315): the night's rule asked by day, in a worker, about a second after what
 * stands last changed; till then the ground stands as it was. What is drawn of it is the banks and the pens' drops
 * (dayRelief.ts), light enough to be there always.
 */
import type { Object3D } from 'three'
import type { EntityView } from '../../contract/view.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { onRelief, reliefAt, type Relief } from '../../core/view/dayRelief.ts'
import { bankLife } from './bankLife.ts'
import { reliefMesh } from './dayRelief.ts'
import { oldCable } from './oldCable.ts'
import type { GroundOf } from '../../core/areas/relief.ts'
import type { GroundAnswer, GroundAsk } from './dayGround.worker.ts'

/** Seconds a place has to stand unchanged before its ground is laid again. */
const SETTLED = 0.6

export interface DayGround {
  readonly group: Object3D
  readonly relief: Relief
  /** The banks alone, for one on his feet (R444). Made when it is first asked for. */
  banks(): Object3D
  /** And the stones and the grass on them, for him (bankLife.ts). */
  life(): Object3D
  /** The day's scenery on it, with a fence on every side of the pens of `fenced`. The same views and the same set give the same answer. */
  on(views: readonly EntityView[], fenced?: ReadonlySet<number>): readonly EntityView[]
  /** Metres it stands over the lawn at a place: whoever is there stands so much higher (D287). */
  up(x: number, z: number): number
}
/** What is drawn of a ground, where it has been worked out already. */
export function made(relief: Relief): DayGround & { dispose(): void } {
  // The high land's old cable is there for one on his feet too.
  const old = relief.cable && oldCable(relief.cable, (x, z) => reliefAt(relief, x, z))
  const land = (from?: boolean): ReturnType<typeof reliefMesh> => { const m = reliefMesh(relief, from); if (old) m.add(old.clone()); return m }
  const group = land(), laid = new WeakMap<readonly EntityView[], { readonly fenced: ReadonlySet<number> | undefined; readonly out: readonly EntityView[] }>()
  let alone: ReturnType<typeof reliefMesh> | null = null, grown: ReturnType<typeof bankLife> | null = null
  return {
    group, relief,
    banks: () => (alone ??= land(false)),
    life: () => (grown ??= bankLife(relief.on)).root,
    on(views, fenced) {
      const was = laid.get(views)
      if (was && was.fenced === fenced) return was.out
      const out = onRelief(relief, views, fenced)
      laid.set(views, { fenced, out })
      return out
    },
    up: (x, z) => reliefAt(relief, x, z),
    dispose() { for (const m of [group, alone]) { m?.removeFromParent(); m?.geometry.dispose() } old?.geometry.dispose(); grown?.dispose() },
  }
}

export interface DayGrounds {
  /** The ground of the place `id` to draw now: the last one laid, null for level. `shape` says what stands there, for as long as that is so; called each frame. */
  of(id: string, shape: string, asked: () => GroundOf): DayGround | null
  dispose(): void
}

/** What of a park shapes its ground: where things stand, not the money or the day. */
export const shapeOf = (p: Pick<FbPark, 'pens' | 'kind' | 'decor'>): string =>
  `${p.pens.map((x) => `${x.id}:${x.corner}:${x.species}:${x.turn}:${x.fence}`).join(',')}|${p.kind.join('')}|${(p.decor ?? []).map((d) => `${d.kind}${d.spot}${d.turn}`).join()}`

const newWorker = (): Worker => new Worker(new URL('./dayGround.worker.ts', import.meta.url), { type: 'module' })

type Made = ReturnType<typeof made>

/** The ground of one place, once, for a picture of it; null where it is level. */
export const groundOnce = (of: GroundOf): Promise<Made | null> => new Promise((done) => {
  const worker = newWorker()
  worker.onmessage = ({ data }: MessageEvent<GroundAnswer>) => { worker.terminate(); done(data.relief && made(data.relief)) }
  worker.onerror = () => { worker.terminate(); done(null) }
  worker.postMessage({ id: '', turn: 0, of } satisfies GroundAsk)
})

export function createDayGrounds(): DayGrounds {
  const worker = newWorker()
  const places = new Map<string, { shape: string; since: number; asked: string; turn: number; ground: Made | null }>()
  worker.onmessage = ({ data }: MessageEvent<GroundAnswer>) => {
    const at = places.get(data.id)
    if (!at || at.turn !== data.turn) return
    at.ground?.dispose()
    at.ground = data.relief && made(data.relief)
  }
  return {
    of(id, shape, asked) {
      const now = performance.now() / 1000
      let at = places.get(id)
      if (!at) places.set(id, (at = { shape, since: -Infinity, asked: '', turn: 0, ground: null }))
      if (at.shape !== shape) { at.shape = shape; at.since = now }
      if (at.asked !== shape && now - at.since >= SETTLED) {
        at.asked = shape
        worker.postMessage({ id, turn: ++at.turn, of: asked() } satisfies GroundAsk)
      }
      return at.ground
    },
    dispose() {
      worker.terminate()
      for (const p of places.values()) p.ground?.dispose()
    },
  }
}
