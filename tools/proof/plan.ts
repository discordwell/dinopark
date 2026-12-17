/**
 * Unit `proof`. The builder half of the proof's own player: section 9's thrill-seeker park as
 * builder commands, so a run reaches operations without the scripted player (unit `scripted`).
 * The seed act places the visitor center, the lab, the stegosaurus demo pen (by errand) and the
 * demo platform; Series A places the rest. View ids are assigned as the views are placed, so
 * `orderStops` maps the plan's view indexes to the ids the park gave.
 */
import type { BuilderCommand } from '../../src/contract/builder.ts'
import type { PenId, SiteCell, ViewId } from '../../src/contract/ids.ts'
import type { ParkState } from '../../src/contract/park.ts'
import { memberId } from '../../src/core/ids.ts'
import { cell, THRILL_SEEKER, type ParkPlan } from '../../src/testing/parks.ts'

/**
 * One builder step, built from the park as it stands: pens and views take their ids from the
 * park's shared counter when placed, so a step names plan pen i and plan view j through `ids`.
 */
export type PlanStep = (ids: PlanIds) => BuilderCommand

export interface PlanIds {
  pen(i: number): PenId
  view(i: number): ViewId
}

type XY = readonly [number, number]
const at = ([x, y]: XY): SiteCell => cell(x, y)

/** The plan's walk as cells, corner to corner. */
function walkCells(corners: readonly XY[]): XY[] {
  const out: XY[] = []
  corners.forEach(([x, y], i) => {
    const prev = corners[i - 1]
    if (!prev) return void out.push([x, y])
    const [px, py] = prev
    const steps = Math.abs(x - px) + Math.abs(y - py)
    for (let k = 1; k <= steps; k++) out.push([px + Math.sign(x - px) * k, py + Math.sign(y - py) * k])
  })
  return out
}

const errandOf = (plan: ParkPlan, pen: number): number | null =>
  plan.risk.find((a) => a.kind === 'errand' && a.pen === pen)?.member ?? null

/** The seed act: the visitor center, the lab, the first pen (the demo pen) and its first platform. */
export function seedSteps(plan: ParkPlan = THRILL_SEEKER): PlanStep[] {
  const pen = plan.pens[0]
  const view = plan.views.findIndex((v) => v.kind === 'platform' && v.pen === 0)
  const platform = plan.views[view]
  if (!pen || !platform) throw new Error(`${plan.name}: no demo pen with a platform`)
  const errand = errandOf(plan, 0)
  return [
    () => ({ kind: 'placeBuilding', building: 'visitorCenter', corner: at(plan.visitorCenter) }),
    () => ({ kind: 'placeBuilding', building: 'lab', corner: at(plan.lab) }),
    () => ({ kind: 'placePen', species: pen.species, corner: at(pen.corner), errand: errand === null ? null : memberId(errand) }),
    ...(pen.tier === 1 ? [] : [(ids: PlanIds) => ({ kind: 'setTier', pen: ids.pen(0), tier: pen.tier }) as const]),
    (ids) => ({ kind: 'placeView', view: 'platform', pen: ids.pen(0), cell: at(platform.cells[0] as XY) }),
  ]
}

/** The index in `plan.views` of the view the seed act placed. */
const seedView = (plan: ParkPlan): number => plan.views.findIndex((v) => v.kind === 'platform' && v.pen === 0)

/**
 * Series A: the other pens, the walk (glass tunnels where the walk passes through them), the other
 * views, the stop order, the stations, the bunker and the strongpoint, then the inspections.
 * `viewIds[i]` is the id the park gave plan view i; the runner fills it as views are placed.
 */
export function seriesASteps(plan: ParkPlan = THRILL_SEEKER): PlanStep[] {
  const steps: PlanStep[] = []
  plan.pens.forEach((pen, i) => {
    if (i === 0) return
    const errand = errandOf(plan, i)
    steps.push(() => ({ kind: 'placePen', species: pen.species, corner: at(pen.corner), errand: errand === null ? null : memberId(errand) }))
    if (pen.tier !== 1) steps.push((ids) => ({ kind: 'setTier', pen: ids.pen(i), tier: pen.tier }))
  })
  const glassAt = new Map<string, number>()
  plan.views.forEach((v, i) => {
    if (v.kind === 'glass') for (const c of v.cells) glassAt.set(String(c), i)
  })
  const walk = walkCells(plan.walk)
  const placed = new Set<number>()
  let run: SiteCell[] = []
  const flush = (): void => {
    const cells = run
    if (cells.length) steps.push(() => ({ kind: 'extendWalk', cells }))
    run = []
  }
  for (let i = 0; i < walk.length; i++) {
    const c = walk[i] as XY
    const glass = glassAt.get(String(c))
    if (glass !== undefined && !placed.has(glass)) {
      flush()
      placed.add(glass)
      const view = plan.views[glass]
      if (!view) throw new Error('glass view missing')
      steps.push((ids) => ({ kind: 'placeGlass', pen: ids.pen(view.pen), cells: view.cells.map(at) }))
      i += view.cells.length - 1
    } else run.push(at(c))
  }
  flush()
  const demo = seedView(plan)
  plan.views.forEach((v, i) => {
    if (v.kind === 'glass' || i === demo) return
    const kind = v.kind
    steps.push((ids) => ({ kind: 'placeView', view: kind, pen: ids.pen(v.pen), cell: at(v.cells[0] as XY) }))
  })
  steps.push((ids) => ({ kind: 'orderStops', stops: plan.views.map((_, i) => ids.view(i)) }))
  for (const s of plan.stations) steps.push(() => ({ kind: 'placeStation', cell: at(s) }))
  steps.push(() => ({ kind: 'placeBuilding', building: 'bunker', corner: at(plan.bunker) }))
  steps.push(() => ({ kind: 'placeBuilding', building: 'strongpoint', corner: at(plan.strongpoint) }))
  for (const a of plan.risk) {
    const pen = a.pen
    if (a.kind === 'inspect' && pen !== null) steps.push((ids) => ({ kind: 'inspect', pen: ids.pen(pen), cover: memberId(a.member) }))
  }
  return steps
}

/**
 * The plan view index each placed view stands for, in placement order: the seed's platform, then
 * glass and views in the order seriesASteps places them.
 */
export function viewOrder(plan: ParkPlan = THRILL_SEEKER): number[] {
  const demo = seedView(plan)
  const glass = plan.views.flatMap((v, i) => (v.kind === 'glass' ? [i] : []))
  const walk = walkCells(plan.walk).map(String)
  glass.sort((a, b) => walk.indexOf(String(plan.views[a]?.cells[0])) - walk.indexOf(String(plan.views[b]?.cells[0])))
  const rest = plan.views.flatMap((v, i) => (v.kind !== 'glass' && i !== demo ? [i] : []))
  return [demo, ...glass, ...rest]
}

/** Plan pen and view indexes to the ids the park gave them, for the pens and views placed so far. */
export function idsOf(park: ParkState, plan: ParkPlan = THRILL_SEEKER): PlanIds {
  const order = viewOrder(plan)
  return {
    pen(i) {
      const pen = park.pens[i]
      if (!pen) throw new Error(`plan pen ${i} is not placed yet`)
      return pen.id
    },
    view(i) {
      const k = order.indexOf(i)
      const view = park.views[k]
      if (!view) throw new Error(`plan view ${i} is not placed yet`)
      return view.id
    },
  }
}
