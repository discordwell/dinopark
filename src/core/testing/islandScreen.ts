/**
 * 07's build order, step 7's check made runnable: a scripted follower on the island's first screen (locked land only),
 * who sees only what `islandView` gives and clicks only through `islandClick`. It does what the assistant's first line
 * says (07 section 2: "This one's ours. Drop the crates here."): every crate it can pay for onto the landing, then the
 * months run. 07's check: it meets the council by month 4 on 15 seeds of 20.
 */
import { LETTERS } from '../data/island.ts'
import { zooOf } from '../island/play.ts'
import { islandStart } from '../island/start.ts'
import type { Island } from '../island/state.ts'
import { islandClick, islandView, type IslandClick, type IslandView } from '../island/view.ts'
import { zooSourceLive } from '../island/zoo.ts'

/** The follower's next click, from the screen alone. */
export function followerClick(v: IslandView): IslandClick {
  for (const c of v.crates) {
    const d = c.drop.find((x) => x.zone === v.landing.zone)
    if (d?.offer.ok) return { do: 'pen', zone: d.zone, crate: c.crate }
  }
  return { do: 'endMonth' }
}

export interface ScreenRun {
  readonly seed: number
  /** Every click made, in order, with what it cost; refused clicks are not made. */
  readonly clicks: readonly IslandClick[]
  /** The month the council's letter was met (months from the landing), or null by `months`. */
  readonly councilMet: number | null
  readonly island: Island
}

/** The follower on the first screen from the landing to the end of month `months`, on today's zoo for that seed. */
export function followOnScreen(seed: number, months = LETTERS[0]!.by): ScreenRun {
  let island = islandStart(seed, zooOf('follower', seed, zooSourceLive('follower', seed)))
  const clicks: IslandClick[] = []
  let councilMet: number | null = null
  while (island.month <= months && !island.cut) {
    const click = followerClick(islandView(island))
    const r = islandClick(island, click)
    if (!r.ok) throw new Error(`the follower's click was refused: ${JSON.stringify(click)} ${JSON.stringify(r.refusal)}`)
    clicks.push(click)
    if (r.month?.letter?.id === 'council' && r.month.letter.how === 'first') councilMet = r.month.month
    island = r.island
    if (click.do === 'endMonth' && r.month!.month >= months) break
  }
  return { seed, clicks, councilMet, island }
}
