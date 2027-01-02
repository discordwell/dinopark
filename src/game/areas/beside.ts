/**
 * The zones that live beside the one in view (R449, notes/design/13 "From zone to zone"): while the view is near enough for people to be seen on their feet, those of his in the window are drawn
 * whole and alive, up to four with the one he is in, and only the rest are the pictures they were (areasScene.ts). Which they are, and who is about in each: its own animals and its own guests, as
 * the zone in view has them (areasGame.ts). A zone is at most three squares by two, so four of them fill a window at any height from which a guest is a guest.
 */
import { walkOf, type IsleRun } from '../../core/areas/run.ts'
import { zonesOn, type Isle } from '../../core/areas/state.ts'
import { SQUARE_M, type HeartId } from '../../core/data/areas.ts'
import { colOf, rowOf } from '../../core/data/squares.ts'
import type { createPeople } from '../running/people.ts'
import type { createLife } from '../running/life.ts'
import type { FolkNow, FolkShow } from '../running/folk.ts'
import type { AreaLines } from './areaLine.ts'
import type { About, Also } from './areaStage.ts'
import type { IslandView } from './areasScene.ts'

/** So many beside the one in view, from no higher than this: half the view's height in metres, from where the crowd is drawn (areaStage.ts). */
export const BESIDE = { most: 3, half: 330 } as const

/** His zones in the window but the one in view, the nearest to its middle first. */
export function zonesBeside(isle: Pick<Isle, 'areas'>, active: HeartId, view: IslandView, aspect: number): readonly HeartId[] {
  if (view.half > BESIDE.half) return []
  /** A square seen from the iso camera: half its width on the page is its half diagonal, half its height the half of that. */
  const wide = view.half * aspect + SQUARE_M * Math.SQRT1_2, high = view.half + (SQUARE_M * Math.SQRT1_2) / 2
  return zonesOn(isle).flatMap(({ id, squares }) => {
    if (id === active) return []
    let near = Infinity
    for (const q of squares) {
      const dx = (colOf(q) + 0.5) * SQUARE_M - view.x, dz = (rowOf(q) + 0.5) * SQUARE_M - view.z, x = Math.abs(dx - dz) * Math.SQRT1_2, y = (Math.abs(dx + dz) * Math.SQRT1_2) / 2
      if (x < wide && y < high) near = Math.min(near, Math.hypot(x, y))
    }
    return near < Infinity ? [{ id, near }] : []
  }).sort((a, b) => a.near - b.near).slice(0, BESIDE.most).map((z) => z.id)
}

/** `at`: the seconds since it was drawn last, of the page and of the island's life; null: it stands this frame as it was drawn in the one before. */
export interface Beside { readonly id: HeartId; readonly about: About | null; readonly also: Also | null; readonly at: { readonly seconds: number; readonly life: number } | null }

/**
 * Whose turn it is: more than one zone beside the one in view are drawn by turns, each every second frame, so that four alive cost little more than two. One that comes into the window is drawn at once,
 * and one a frame: the first time that is a zone built from nothing, and two or three of them in one picture were seen as a halt. The others are the pictures they were till then.
 */
export function createTurns(): (ids: readonly HeartId[], seconds: number, life: number) => readonly { readonly id: HeartId; readonly at: Beside['at'] }[] {
  let waits = new Map<HeartId, { readonly seconds: number; readonly life: number }>(), beat = 0
  return (ids, seconds, life) => {
    beat++
    const next: typeof waits = new Map(), comes = ids.find((id) => !waits.has(id)), out = ids.flatMap((id, i) => {
      const was = waits.get(id), at = { seconds: (was?.seconds ?? 0) + seconds, life: (was?.life ?? 0) + life }
      if (was === undefined && id !== comes) return []
      // While one is built the others that are due wait a frame more.
      const due = comes === undefined ? ids.length < 2 || (beat + i) % 2 === 0 : id === comes
      next.set(id, due ? { seconds: 0, life: 0 } : at)
      return [{ id, at: due ? at : null }]
    })
    waits = next
    return out
  }
}

/** Those of the ten who are in one (R443): their show, what there is of the zone for it, and whether a place of it is on the page. */
export interface BesideTen { readonly show: FolkShow; readonly now: FolkNow | null; readonly on: (x: number, z: number) => boolean }

/** Who is about in the zones beside, each with its own day; `life` and `folk` are the page's own, so that a zone gone into goes on as it was seen. `rides`: its gondolas and coasters, as they go. */
export function aboutBeside(r: IsleRun, id: HeartId, at: { readonly life: number; readonly seconds: number; readonly owed: number; readonly half: number }, lives: ReturnType<typeof createLife>, folk: ReturnType<typeof createPeople>, rides: ReturnType<AreaLines['beside']>, ten: BesideTen): Beside {
  const run = walkOf(r, id), also = rides?.also ?? null
  const { life, seconds } = at
  if (!run) return { id, about: null, also, at: { life, seconds } }
  const out = r.escape?.area === id ? r.escape.case.pens : [], trains = rides?.trains ?? [], poses = lives.frame(run, at.life, trains, at.seconds, rides?.glass ?? [], [])
  ten.show.frame(ten.now, at.life, at.seconds, at.half, ten.on)
  const seen = folk.frame(run, at.owed, at.life, new Set(lives.called().map((c) => c.pen)), undefined, !r.isle.crew, at.half, ten.show.has(), out)
  // What is heard of them is heard in the zone he is in.
  lives.sparks(); lives.knocks(); lives.cries()
  return { id, about: { ...seen, play: ten.show.swings(seen.play), poses, out, trains, more: ten.show.views() }, also, at: { life, seconds } }
}
