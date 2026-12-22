/**
 * R263, behind the test page's `&night=one`: the ground with height as the player builds it. What the night's land takes from the
 * park (its pens, walks, stations, water) is asked of the same rule by day, so a pen placed is a pen sunk and a path laid is a
 * path between banks before any night comes. It is laid in a worker, about two seconds after what stands last changed; till
 * then the day shows the ground as it was.
 */
import type { LandLevel } from '../../contract/land.ts'
import type { EntityView } from '../../contract/view.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { dayOnLand, dayPieces } from '../../core/view/landView.ts'
import { createLand } from '../scene/land.ts'
import type { DayLandAnswer, DayLandAsk } from './dayLand.worker.ts'
import type { DayGround } from './topDownScene.ts'

/** Seconds a park has to stand unchanged before its ground is laid again. */
const SETTLED = 0.6

export interface DayLand {
  /** The ground to draw now: the last one laid. Called each frame with the park as it stands. */
  of(park: FbPark): DayGround | null
  dispose(): void
}

/** What of a park shapes its land: where things stand, not the money or the day. */
const shapeOf = (p: FbPark): string => `${p.pens.map((x) => `${x.id}:${x.corner}:${x.species}`).join(',')}|${p.kind.join('')}`

function groundOf(land: LandLevel): DayGround & { dispose(): void } {
  const picture = createLand(land, 'builder')
  picture.whole()
  const laid = new WeakMap<readonly EntityView[], readonly EntityView[]>()
  return {
    group: picture.group,
    pieces: dayPieces(land),
    on(views) {
      let out = laid.get(views)
      if (out === undefined) laid.set(views, (out = dayOnLand(land, views)))
      return out
    },
    dispose: () => picture.dispose(),
  }
}

export function createDayLand(seed: number): DayLand {
  const worker = new Worker(new URL('./dayLand.worker.ts', import.meta.url), { type: 'module' })
  let ground: ReturnType<typeof groundOf> | null = null
  let turn = 0
  let seen: { park: FbPark; shape: string; since: number } | null = null
  let asked = ''
  worker.onmessage = ({ data }: MessageEvent<DayLandAnswer>) => {
    if (data.turn !== turn) return
    ground?.dispose()
    ground = data.land === null ? null : groundOf(data.land)
  }
  return {
    of(park) {
      const now = performance.now() / 1000
      if (seen?.park !== park) {
        const shape = shapeOf(park)
        seen = { park, shape, since: seen !== null && seen.shape === shape ? seen.since : now }
      }
      if (seen.shape !== asked && now - seen.since >= SETTLED) {
        asked = seen.shape
        worker.postMessage({ turn: ++turn, park, seed } satisfies DayLandAsk)
      }
      return ground
    },
    dispose() {
      worker.terminate()
      ground?.dispose()
    },
  }
}
