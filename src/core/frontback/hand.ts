/**
 * 04 3.8: the hand shows everything before the click. One function answers "what would this click
 * do" by doing it to a copy: the price, the path and the lane it would lay, the stars the part
 * would have, the change in guests as one number, what its viewing spot would see and what would
 * spoil it, or the reason it cannot go there. The scripted players choose by this same function,
 * so they never see more than a person holding the part would.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { ADVISOR, FB_SPECIES, SCENE_SPECIES, TAGS, type Tag } from '../data/frontBack.ts'
import { act, type Action, type Laid, type Refusal } from './actions.ts'
import { endsOf, penEnds, sideOf, type FbPark } from './park.ts'
import { STAR_ROUND, readPark, sceneCount, type ParkReading } from './rules.ts'

/** Gold lines: one scene the spot would count toward, as "have of need" for the screen to word ("Hunters 2 of 3"). */
export interface SceneProgress {
  readonly tag: Tag
  readonly have: number
  readonly need: number
}

export type Preview =
  | {
      readonly ok: true
      readonly priceM: number
      readonly laid: Laid
      /** The stars the pen being placed, moved or towered would have; null for other parts. */
      readonly stars: 0 | 1 | 2 | 3 | null
      /** Guests a day after the click less guests a day now. */
      readonly guestsDelta: number
      /** Red lines: the works cells within 2 of its viewing spot. */
      readonly spoiledBy: readonly number[]
      /** Pens whose third star this click would take away. */
      readonly spoils: readonly number[]
      /**
       * Pens this click would keep (a yard or a lane in reach): their second star, or for a pen broken in
       * the night its mending at the day's end (R128 (3): read by stars, a broken pen was never fed).
       */
      readonly feeds: readonly number[]
      /** Gold lines: for a pen, the scenes its spot would count toward; for a tower, every mark in its view. */
      readonly scenes: readonly SceneProgress[]
      readonly after: FbPark
      readonly reading: ParkReading
    }
  | { readonly ok: false; readonly refusal: Refusal }

const readings = new WeakMap<FbPark, ParkReading>()
/** readPark, remembered per park (parks are values). */
export function reading(park: FbPark): ParkReading {
  let r = readings.get(park)
  if (!r) { r = readPark(park); readings.set(park, r) }
  return r
}

const mendedReadings = new WeakMap<FbPark, ParkReading>()
/**
 * R128 (3): the park as the advisor reads it on the morning after, a broken pen that is seen and kept
 * counted as mended (it mends by itself at the day's end); a broken pen lacking either stays broken.
 * The park itself when nothing is broken or ADVISOR.countsMending is off.
 */
export function mendedReading(park: FbPark): ParkReading {
  const now = reading(park)
  if (!park.broken.length || !ADVISOR.countsMending) return now
  let r = mendedReadings.get(park)
  if (!r) {
    const mending = new Set(now.pens.filter((p) => p.broken && p.seen && p.kept).map((p) => p.pen.id))
    r = mending.size ? readPark({ ...park, broken: park.broken.filter((id) => !mending.has(id)) }) : now
    mendedReadings.set(park, r)
  }
  return r
}

export function preview(park: FbPark, action: Action): Preview {
  const out = act(park, action)
  if (!out.ok) return out
  const before = reading(park), after = reading(out.park)
  const id = action.type === 'pen' ? park.nextId : action.type === 'move' || action.type === 'tower' ? action.id : -1
  const pen = after.pens.find((r) => r.pen.id === id)
  const starsBefore = new Map(before.pens.map((r) => [r.pen.id, r.stars]))
  const keptBefore = new Map(before.pens.map((r) => [r.pen.id, r.kept]))
  const others = after.pens.filter((r) => r.pen.id !== id)
  const scenes: SceneProgress[] = []
  if (pen && park.round >= STAR_ROUND.scenes) {
    const front = penEnds(pen.pen).front
    // R144: a tower's gold lines are every mark in its view; a pen's, its own animal's marks.
    const tags = action.type === 'tower' ? TAGS.filter((t) => sceneCount(out.park, front, t) > 0) : FB_SPECIES[pen.pen.species].tags
    for (const tag of tags) {
      const have = sceneCount(out.park, front, tag)
      scenes.push({ tag, have: Math.min(have, SCENE_SPECIES), need: SCENE_SPECIES })
    }
  }
  return {
    ok: true,
    priceM: out.priceM,
    laid: out.laid,
    stars: pen ? pen.stars : null,
    guestsDelta: after.guests - before.guests,
    spoiledBy: pen ? pen.spoiledBy : [],
    spoils: others.filter((r) => starsBefore.get(r.pen.id) === 3 && r.stars < 3).map((r) => r.pen.id),
    feeds: others.filter((r) => !(keptBefore.get(r.pen.id) ?? false) && r.kept).map((r) => r.pen.id),
    scenes,
    after: out.park,
    reading: after,
  }
}

/** The viewing spot a pen of `species` would have at `corner` turned `turn`. */
export const spotOf = (species: SpeciesId, corner: number, turn: Parameters<typeof endsOf>[2]): number => endsOf(corner, sideOf(species), turn).front
