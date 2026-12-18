/**
 * Unit `park`. R85: a loop. The walk (r18) is the guests' route, a sequence of cells out of the
 * visitor center and back; R78's spurs make it go out to each viewing point and back the same way.
 * A spur is that out-and-back stretch: a dead end, a walk cell whose neighbours in the walk are the
 * same cell (`walk[i - 1] === walk[i + 1]`). A loop is a way round that retraces nothing.
 *
 * Joining two walk cells with laid path (the walk tool's drag, `extendWalk`, on a finished walk) lets
 * the guests go on instead of back: the walk is laid again over the old walk and the new cells, the
 * shortest way from where it starts to each stop in the stops' order and home. Guests walking a cell
 * again cost thrill (r27b), so a join that saves them a walk back shows a gain in the hand.
 */
import type { SiteCell, ViewId } from '../../contract/ids.ts'
import type { ParkState } from '../../contract/park.ts'
import { visitorCenterCells, walkCheck } from './facts.ts'
import { neighbours } from './footprint.ts'

/** r27b: walk cells the guests walk a second time or more (each spur's way back, and the cell it leaves from). */
export const walkedAgain = (walk: readonly SiteCell[]): number => walk.length - new Set(walk).size

/** R85: the walk's dead ends, the tips of its spurs, as walk indexes. */
export const deadEnds = (walk: readonly SiteCell[]): number[] => walk.flatMap((c, i) => (i > 0 && i < walk.length - 1 && walk[i - 1] === walk[i + 1] ? [i] : []))

/** The shortest way over `edges` from `from` to the first cell `goal` accepts, without `from`; null when none. */
function shortest(edges: ReadonlyMap<SiteCell, readonly SiteCell[]>, from: SiteCell, goal: (c: SiteCell) => boolean): SiteCell[] | null {
  if (goal(from)) return []
  const prev = new Map<SiteCell, SiteCell>([[from, from]])
  const queue: SiteCell[] = [from]
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i] as SiteCell
    for (const n of edges.get(c) ?? []) {
      if (prev.has(n)) continue
      prev.set(n, c)
      if (goal(n)) {
        const path: SiteCell[] = [n]
        for (let at = c; at !== from; at = prev.get(at) as SiteCell) path.unshift(at)
        return path
      }
      queue.push(n)
    }
  }
  return null
}

/** R85: the walk with `cells` laid between two of its cells, when that is a join (`joinedRoute`). */
export function joinedWalk(park: ParkState, cells: readonly SiteCell[]): SiteCell[] | null {
  return joinedRoute(park, cells)?.walk ?? null
}

/**
 * R85: the walk and stops with `cells` laid between two of its cells, when that is a join: the walk
 * is finished, `cells` are off it, joined end to end, and both ends touch the walk. The new walk
 * visits the stops the shortest way over the old walk's steps and the new cells, glass tunnels end to
 * end, and comes home: in their order when that walks every cell, else in the first order with one
 * stop moved that does (R78: the stops' order follows the path; two spurs joined at their tips are
 * walked one after the other); null when `cells` are no join, or when no such walk takes in every
 * cell of the old walk and of the join (the path laid is walked, and nothing is left off it).
 */
export function joinedRoute(park: ParkState, cells: readonly SiteCell[]): { walk: SiteCell[]; stops: ViewId[] } | null {
  const walk = park.walk
  const first = cells[0]
  const last = cells[cells.length - 1]
  const start = walk[0]
  if (first === undefined || last === undefined || start === undefined) return null
  const check = walkCheck(park)
  if (!check.ok) return null
  const onWalk = new Set(walk)
  if (cells.some((c) => onWalk.has(c)) || new Set(cells).size !== cells.length) return null
  for (let i = 1; i < cells.length; i++) if (!neighbours(cells[i - 1] as SiteCell).includes(cells[i] as SiteCell)) return null
  const touching = (c: SiteCell): SiteCell[] => neighbours(c).filter((n) => onWalk.has(n))
  if (touching(first).length === 0 || touching(last).length === 0) return null

  const edges = new Map<SiteCell, SiteCell[]>()
  const link = (a: SiteCell, b: SiteCell): void => {
    if (a === b) return
    for (const [x, y] of [[a, b] as const, [b, a] as const]) {
      const list = edges.get(x) ?? []
      if (!list.includes(y)) list.push(y)
      edges.set(x, list)
    }
  }
  for (let i = 1; i < walk.length; i++) link(walk[i - 1] as SiteCell, walk[i] as SiteCell)
  for (let i = 1; i < cells.length; i++) link(cells[i - 1] as SiteCell, cells[i] as SiteCell)
  for (const n of touching(first)) link(first, n)
  for (const n of touching(last)) link(last, n)

  // Each stop in order: a glass tunnel is walked through, in the direction the walk took it.
  const runs = new Map<ViewId, readonly SiteCell[]>()
  for (const stop of check.stops) {
    const view = park.views.find((v) => v.id === stop.view)
    if (!view) continue
    const own = new Set(view.cells)
    let end = stop.at
    while (end + 1 < walk.length && own.has(walk[end + 1] as SiteCell)) end++
    runs.set(stop.view, walk.slice(stop.at, end + 1))
  }
  const vc = visitorCenterCells(park)
  const route = (stops: readonly ViewId[]): SiteCell[] | null => {
    const out: SiteCell[] = [start]
    let at = start
    for (const stop of stops) {
      const run = runs.get(stop)
      const head = run?.[0]
      if (run === undefined || head === undefined) return null
      const way = shortest(edges, at, (c) => c === head)
      if (way === null) return null
      out.push(...way, ...run.slice(1))
      at = run[run.length - 1] as SiteCell
    }
    const home = shortest(edges, at, (c) => neighbours(c).some((n) => vc.includes(n)))
    if (home === null) return null
    out.push(...home)
    const walked = new Set(out)
    if (walk.some((c) => !walked.has(c)) || cells.some((c) => !walked.has(c))) return null
    return walkCheck({ ...park, walk: out, stops: [...stops] }).ok ? out : null
  }
  for (const stops of stopOrders(park.stops)) {
    const out = route(stops)
    if (out !== null) return { walk: out, stops: [...stops] }
  }
  return null
}

/** The stops in their order, then each order with one stop moved to another place. */
function* stopOrders(stops: readonly ViewId[]): Generator<readonly ViewId[]> {
  yield stops
  for (let from = 0; from < stops.length; from++) {
    const rest = stops.filter((_, i) => i !== from)
    for (let to = 0; to < stops.length; to++) {
      if (to === from || to === from + 1) continue
      const at = to > from ? to - 1 : to
      yield [...rest.slice(0, at), stops[from] as ViewId, ...rest.slice(at)]
    }
  }
}
