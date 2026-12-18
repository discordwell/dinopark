/**
 * What `pnpm proof:shapes` reads from a generated level: the numbers its README tables, and the
 * level drawn in characters (the park, the tour over it, the relays in tour order).
 */
import type { BreachAct } from '../../src/contract/game.ts'
import type { SiteCell } from '../../src/contract/ids.ts'
import type { BreachLevel } from '../../src/contract/level.ts'
import type { ParkState } from '../../src/contract/park.ts'
import { SITE } from '../../src/core/data/scale.ts'
import { cellX, cellY } from '../../src/core/ids.ts'
import { serviceRoads } from '../../src/core/park/facts.ts'
import { deadEnds, walkedAgain } from '../../src/core/park/loop.ts'
import { renderPark } from '../../src/testing/parks.ts'

export interface LevelNumbers {
  /** The tour's walking distance in cells, as the generator prices it (forest and held pens cost more). */
  readonly tourCells: number
  /** Cells the tour steps through, start to end. */
  readonly tourSteps: number
  /** Times the tour changes direction. */
  readonly turns: number
  readonly relays: number
  readonly stations: number
  readonly packs: number
  /** Distinct site cells the tour passes through. */
  readonly distinctTourCells: number
  /** The tour's bounding box, in cells, and its share of the site. */
  readonly spanCells: { readonly w: number; readonly h: number }
  readonly spanShare: number
  /** Share of the site's cells on the tour or beside it (edge to edge). */
  readonly groundShare: number
  /** The farthest relay from the bunker door, straight line in cells. */
  readonly farthestRelayCells: number
  /** R20: public cells, those on the tour or beside it, and the share. */
  readonly publicCells: number
  readonly touredPublicCells: number
  readonly coverageShare: number
  /** The generator's estimate in minutes (section 4, step 9). */
  readonly estimateMinutes: number
}

/** R85: the guests' walk as a route: what it walks twice, and where it turns back. */
export interface WalkNumbers {
  readonly walkCells: number
  /** Walk cells the guests walk a second time or more (r27b). */
  readonly walkedAgain: number
  /** The tips of the walk's spurs (R85: at night each is a dead end). */
  readonly deadEnds: number
  /** Dead ends with no viewing point on their tip: a spur the guests walk out and back for nothing. */
  readonly blindEnds: number
}

export function walkNumbers(park: Pick<ParkState, 'walk' | 'views'>): WalkNumbers {
  const viewCells = new Set<SiteCell>(park.views.flatMap((v) => v.cells))
  const tips = deadEnds(park.walk).map((i) => park.walk[i] as SiteCell)
  return { walkCells: park.walk.length, walkedAgain: walkedAgain(park.walk), deadEnds: tips.length, blindEnds: tips.filter((c) => !viewCells.has(c)).length }
}

/**
 * Why the two parks fail as the shapes they are meant to be, or nothing: a spur that ends at no
 * viewing point in either, and a sprawling park that walks no less of its route twice than the
 * linear one, though its walk is a loop (R85).
 */
export function walkFaults(linear: WalkNumbers, sprawling: WalkNumbers): string[] {
  return [
    ...(linear.blindEnds > 0 ? [`the linear park's walk has ${linear.blindEnds} dead end(s) at no viewing point`] : []),
    ...(sprawling.blindEnds > 0 ? [`the sprawling park's walk has ${sprawling.blindEnds} dead end(s) at no viewing point`] : []),
    ...(sprawling.walkedAgain >= linear.walkedAgain ? [`the sprawling park walks ${sprawling.walkedAgain} cells again, the linear ${linear.walkedAgain}: the loop saves nothing`] : []),
  ]
}

const step = (a: SiteCell, b: SiteCell): readonly [number, number] => [cellX(b) - cellX(a), cellY(b) - cellY(a)]

/** Direction changes along a path of edge-adjacent cells (a cell repeated in place is no step). */
export function turnsOf(cells: readonly SiteCell[]): number {
  let turns = 0
  let last: readonly [number, number] | null = null
  for (let i = 1; i < cells.length; i++) {
    const d = step(cells[i - 1] as SiteCell, cells[i] as SiteCell)
    if (d[0] === 0 && d[1] === 0) continue
    if (last && (last[0] !== d[0] || last[1] !== d[1])) turns++
    last = d
  }
  return turns
}

export function levelNumbers(level: BreachLevel): LevelNumbers {
  const tour = level.tour.cells
  const distinct = new Set(tour)
  const xs = [...distinct].map(cellX)
  const ys = [...distinct].map(cellY)
  const w = Math.max(...xs) - Math.min(...xs) + 1
  const h = Math.max(...ys) - Math.min(...ys) + 1
  const near = new Set<number>()
  for (const c of distinct) {
    const x = cellX(c)
    const y = cellY(c)
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx
      const ny = y + dy
      if (nx >= 0 && ny >= 0 && nx < SITE.width && ny < SITE.height) near.add(ny * SITE.width + nx)
    }
  }
  const site = SITE.width * SITE.height
  const door = level.door
  const farthest = Math.max(...level.relays.map((r) => Math.hypot(cellX(r.cell) - cellX(door), cellY(r.cell) - cellY(door))))
  return {
    tourCells: level.estimate.tourCells,
    tourSteps: tour.length - 1,
    turns: turnsOf(tour),
    relays: level.relays.length,
    stations: level.stations.length,
    packs: level.packs.length,
    distinctTourCells: distinct.size,
    spanCells: { w, h },
    spanShare: (w * h) / site,
    groundShare: near.size / site,
    farthestRelayCells: Math.round(farthest * 10) / 10,
    publicCells: level.coverage.publicCells,
    touredPublicCells: level.coverage.touredPublicCells,
    coverageShare: level.coverage.share,
    estimateMinutes: Math.round(level.estimate.minutes * 10) / 10,
  }
}

/**
 * The level in the document's characters (src/testing/parks.ts `renderPark`: pens by species
 * letter, lowercase when loose, `#` walk, `:` service road, `v` platform, `$` station, `K` bunker,
 * `X` strongpoint), with the tour's other cells as `+` and each relay as its number in tour order.
 */
export function levelMap(act: BreachAct): string[] {
  const { park, level } = act
  const roads = [...serviceRoads(park).values()].flat()
  const loose = new Set<number>(level.animals.filter((a) => a.state !== 'held').map((a) => a.pen))
  const rows = renderPark(park, roads, loose).map((r) => [...r])
  for (const c of level.tour.cells) {
    const row = rows[cellY(c)] as string[]
    if ('.f^'.includes(row[cellX(c)] as string)) row[cellX(c)] = '+'
  }
  level.relays.forEach((r, i) => {
    ;(rows[cellY(r.cell)] as string[])[cellX(r.cell)] = String(i + 1)
  })
  const header = '    ' + Array.from({ length: SITE.width }, (_, x) => x % 10).join('')
  return [header, ...rows.map((r, y) => `${String(y).padStart(3)} ${r.join('')}`)]
}
