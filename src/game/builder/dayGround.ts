/**
 * The ground with height as the player builds on it (R255, R263, R315): the night's rule asked by day, in a worker, about a second after what
 * stands last changed; till then the ground stands as it was. What is drawn of it is the banks and the pens' drops
 * (dayRelief.ts), light enough to be there always.
 */
import type { Object3D } from 'three'
import type { EntityView } from '../../contract/view.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { levelled, onRelief, reliefAt, type Relief } from '../../core/view/dayRelief.ts'
import { reliefCut, reliefMesh } from './dayRelief.ts'
import { oldCable } from './oldCable.ts'
import { underArches } from '../../core/frontback/staffWay.ts'
import type { GroundOf } from '../../core/areas/relief.ts'
import type { GroundAnswer, GroundAsk } from './dayGround.worker.ts'

/** Seconds a place has to stand unchanged before its ground is laid again. */
const SETTLED = 0.6

export interface DayGround {
  readonly group: Object3D
  readonly relief: Relief
  /** The banks alone, for one on his feet (R444). Made when it is first asked for. */
  banks(): Object3D
  /** Makes them ahead of that, a piece at each asking. */
  cut(): Generator<undefined, void>
  /** He is up again: they are let go. */
  uncut(): void
  /** What the land itself has standing there, for him: the high land's old cable. */
  readonly old: Object3D | undefined
  /** The day's scenery on it, with a fence on every side of the pens of `fenced`. The same views and the same set give the same answer. */
  on(views: readonly EntityView[], fenced?: ReadonlySet<number>): readonly EntityView[]
  /** Metres it stands over the lawn at a place: whoever is there stands so much higher (D287). */
  up(x: number, z: number): number
}
/** What is drawn of a ground, where it has been worked out already. */
export function made(relief: Relief): DayGround & { dispose(): void } {
  const old = relief.cable && oldCable(relief.cable, (x, z) => reliefAt(relief, x, z)), group = reliefMesh(relief), laid = new WeakMap<readonly EntityView[], { readonly fenced: ReadonlySet<number> | undefined; readonly out: readonly EntityView[] }>()
  let alone: ReturnType<typeof reliefMesh> | null = null
  if (old) group.add(old.clone())
  return {
    group, relief, old,
    banks: () => (alone ??= reliefMesh(relief, false)),
    *cut() { if (alone) return; const cut = yield* reliefCut(relief, false); if (alone) cut.geometry.dispose(); else alone = cut },
    uncut() { alone?.removeFromParent(); alone?.geometry.dispose(); alone = null },
    on(views, fenced) {
      const was = laid.get(views)
      if (was && was.fenced === fenced) return was.out
      const out = onRelief(relief, views, fenced)
      laid.set(views, { fenced, out })
      return out
    },
    up: (x, z) => reliefAt(relief, x, z),
    dispose() { for (const m of [group, alone]) { m?.removeFromParent(); m?.geometry.dispose() } old?.removeFromParent(); old?.geometry.dispose() },
  }
}

export interface DayGrounds {
  /**
   * The ground of the place `id` to draw now: the last one laid, null for level. `shape` says what stands there, for as long as that is so; called each frame. `holds`: he stands there and looks at it, and
   * a hill that has been worked out meanwhile does not spring up before him: it waits till he does not.
   * `stands`: what lies level there now; till the new ground has come the old one gives way to it.
   */
  of(id: string, shape: string, asked: () => GroundOf, holds?: boolean, stands?: () => { readonly site: FbPark; readonly level: readonly number[] }): DayGround | null
  dispose(): void
}

/** What of a park shapes its ground: where things stand, not the money or the day. */
export const shapeOf = (p: Pick<FbPark, 'pens' | 'kind' | 'decor' | 'buildings' | 'below'>): string =>
  `${p.pens.map((x) => `${x.id}:${x.corner}:${x.species}:${x.turn}:${x.fence}`).join(',')}|${p.kind.join('')}|${(p.decor ?? []).map((d) => `${d.kind}${d.spot}${d.turn}`).join()}${p.below ? `|${underArches(p).join()}` : ''}`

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
  /** `comes`: what has been worked out and is not drawn yet. */
  const places = new Map<string, { shape: string; since: number; asked: string | null; turn: number; ground: Made | null; comes?: GroundAnswer['relief'] }>()
  worker.onmessage = ({ data }: MessageEvent<GroundAnswer>) => {
    const at = places.get(data.id)
    if (at?.turn === data.turn) at.comes = data.relief
  }
  return {
    of(id, shape, asked, holds = false, stands) {
      const now = performance.now() / 1000
      let at = places.get(id)
      if (!at) places.set(id, (at = { shape, since: -Infinity, asked: null, turn: 0, ground: null }))
      if (at.shape !== shape) {
        at.shape = shape
        at.since = now
        // An answer that is on its way yet is about the ground before this.
        at.turn++
        at.asked = null
        delete at.comes
        // What is new is seen at once: a trail under the old banks was gone for some seconds after it was paid for.
        if (at.ground && !holds && stands) { const { site, level } = stands(), was = at.ground; at.ground = made(levelled(was.relief, site, level)); was.dispose() }
      }
      if (at.asked !== shape && now - at.since >= SETTLED) {
        at.asked = shape
        worker.postMessage({ id, turn: ++at.turn, of: asked() } satisfies GroundAsk)
      }
      if (at.comes !== undefined && !holds) {
        const { comes } = at
        delete at.comes
        at.ground?.dispose()
        at.ground = comes && made(comes)
      }
      return at.ground
    },
    dispose() {
      worker.terminate()
      for (const p of places.values()) p.ground?.dispose()
    },
  }
}
