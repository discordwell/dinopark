/**
 * Unit `scripted`. A builder that plays the seed and build acts by commands, as a persona would:
 * it lays section 8's park for its persona on whatever site the map seed drew, shifted east or
 * west until nothing stands on or beside water, and carries it out one command at a time.
 */
import type { BuilderCommand } from '../../contract/builder.ts'
import type { BuildAct, BuilderInput, SeedAct } from '../../contract/game.ts'
import type { MemberId, PenId, SiteCell } from '../../contract/ids.ts'
import type { FenceTier, ParkState, SpeciesId, ViewKind } from '../../contract/park.ts'
import { SITE } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import { BUILDING_PART, PARTS } from '../data/parts.ts'
import { cellAt, memberId } from '../ids.ts'
import { checkCommand } from '../park/commands.ts'
import { inspectedPens } from '../park/facts.ts'
import { buildingCells, neighbours, penCells, penSide } from '../park/footprint.ts'
import { penWalkAutopilot } from '../park/penWalk.ts'
import type { ParkPlan } from '../../testing/parks.ts'
import type { PersonaPlan } from './personas.ts'

type XY = readonly [number, number]

/** A plan placed on the site: every cell resolved. */
export interface Layout {
  readonly dx: number
  readonly mirror: boolean
  readonly pens: readonly { readonly species: SpeciesId; readonly corner: SiteCell; readonly tier: FenceTier; readonly errand: MemberId | null }[]
  readonly views: readonly { readonly kind: ViewKind; readonly pen: number; readonly cells: readonly SiteCell[] }[]
  readonly walk: readonly SiteCell[]
  readonly visitorCenter: SiteCell
  readonly lab: SiteCell
  readonly bunker: SiteCell
  readonly strongpoint: SiteCell
  readonly stations: readonly SiteCell[]
  readonly inspections: readonly { readonly pen: number; readonly cover: MemberId }[]
}

/** Shifts tried, nearest first. */
const SHIFTS: readonly number[] = Array.from({ length: SITE.width }, (_, i) => (i % 2 === 0 ? i / 2 : -(i + 1) / 2))

/**
 * The plan shifted `dx` cells east, after mirroring it east to west when `mirror`. A block's corner
 * is its north-west cell, so a mirrored block of width `w` takes its corner from its east edge.
 */
function placeAt(plan: ParkPlan, dx: number, mirror: boolean): Layout | null {
  const flip = (x: number, w = 1): number => (mirror ? SITE.width - 1 - (x + w - 1) : x)
  const at = ([x, y]: XY, w = 1): SiteCell | null => cellAt(flip(x, w) + dx, y)
  const all = (xys: readonly XY[]): SiteCell[] | null => {
    const out: SiteCell[] = []
    for (const xy of xys) {
      const c = at(xy)
      if (c === null) return null
      out.push(c)
    }
    return out
  }
  const walkXY: XY[] = []
  plan.walk.forEach(([x, y], i) => {
    const prev = plan.walk[i - 1]
    if (!prev) return void walkXY.push([x, y])
    const steps = Math.abs(x - prev[0]) + Math.abs(y - prev[1])
    for (let k = 1; k <= steps; k++) walkXY.push([prev[0] + Math.sign(x - prev[0]) * k, prev[1] + Math.sign(y - prev[1]) * k])
  })
  const walk = all(walkXY)
  const width = (kind: 'visitorCenter' | 'lab' | 'bunker' | 'strongpoint'): number => PARTS[BUILDING_PART[kind]].footprint?.w ?? 1
  const singles = [at(plan.visitorCenter, width('visitorCenter')), at(plan.lab, width('lab')), at(plan.bunker), at(plan.strongpoint)]
  const stations = all(plan.stations)
  const corners = plan.pens.map((p) => at(p.corner, SPECIES[p.species].builder.side))
  const views = plan.views.map((v) => ({ kind: v.kind, pen: v.pen, cells: all(v.cells) }))
  if (!walk || singles.includes(null) || !stations || corners.includes(null) || views.some((v) => v.cells === null)) return null
  const [visitorCenter, lab, bunker, strongpoint] = singles as [SiteCell, SiteCell, SiteCell, SiteCell]
  const errands = new Map(plan.risk.flatMap((a) => (a.kind === 'errand' && a.pen !== null ? [[a.pen, memberId(a.member)] as const] : [])))
  return {
    dx,
    mirror,
    pens: plan.pens.map((p, i) => ({ species: p.species, corner: corners[i] as SiteCell, tier: p.tier, errand: errands.get(i) ?? null })),
    views: views.map((v) => ({ kind: v.kind, pen: v.pen, cells: v.cells as SiteCell[] })),
    walk,
    visitorCenter,
    lab,
    bunker,
    strongpoint,
    stations,
    inspections: plan.risk.flatMap((a) => (a.kind === 'inspect' && a.pen !== null ? [{ pen: a.pen, cover: memberId(a.member) }] : [])),
  }
}

/** Every cell the layout stands on is dry and on the site, and no pen touches water (r2, r9). */
function fits(layout: Layout, terrain: ParkState['terrain']): boolean {
  const wet = (c: SiteCell): boolean => terrain[c] === 'water'
  for (const pen of layout.pens) {
    const cells = penCells(pen)
    // Off-site cells drop out of a footprint, so a pen cut by the site's edge comes up short.
    if (cells.length !== penSide(pen) ** 2) return false
    if (cells.some(wet) || cells.flatMap(neighbours).some(wet)) return false
  }
  const buildings = [
    ...buildingCells('visitorCenter', layout.visitorCenter),
    ...buildingCells('lab', layout.lab),
    ...buildingCells('bunker', layout.bunker),
    ...buildingCells('strongpoint', layout.strongpoint),
  ]
  if (buildingCells('visitorCenter', layout.visitorCenter).length !== 4 || buildingCells('lab', layout.lab).length !== 4) return false
  return ![...layout.walk, ...layout.stations, ...buildings].some(wet)
}

// The layout depends only on the plan and the terrain, so the memo is invisible.
const layoutMemo = new Map<string, Layout | null>()

/** The persona's park on this site: the smallest east-west shift that fits, mirrored if need be, or null when none does. */
export function layoutOf(park: Pick<ParkState, 'mapSeed' | 'terrain'>, plan: ParkPlan): Layout | null {
  const key = `${plan.name}:${park.mapSeed}`
  if (layoutMemo.has(key)) return layoutMemo.get(key) ?? null
  let found: Layout | null = null
  search: for (const mirror of [false, true]) {
    for (const dx of SHIFTS) {
      const layout = placeAt(plan, dx, mirror)
      if (layout && fits(layout, park.terrain)) {
        found = layout
        break search
      }
    }
  }
  layoutMemo.set(key, found)
  return found
}

const command = (c: BuilderCommand): BuilderInput => ({ kind: 'command', command: c })

/** The actual pen standing where the layout's pen `i` goes. */
const penAt = (park: ParkState, layout: Layout, i: number): PenId | null => {
  const want = layout.pens[i]
  return park.pens.find((p) => want && p.species === want.species && p.corner === want.corner)?.id ?? null
}

/** The seed act (r4, r5, r7): visitor center, lab, the demo pen and its platform, the walk, present. */
function seedSteps(act: SeedAct, layout: Layout): BuilderCommand[] {
  const park = act.park
  const out: BuilderCommand[] = []
  if (park.visitorCenter === null) out.push({ kind: 'placeBuilding', building: 'visitorCenter', corner: layout.visitorCenter })
  if (park.lab === null) out.push({ kind: 'placeBuilding', building: 'lab', corner: layout.lab })
  const demo = layout.pens[0]
  // A demo pen somewhere else (a random player's) comes up first: the seed round refunds in full.
  const stray = park.pens.find((p) => penAt(park, layout, 0) !== p.id)
  if (stray) out.push({ kind: 'remove', target: { kind: 'pen', pen: stray.id } })
  if (park.pens.length === 0 && demo) out.push({ kind: 'placePen', species: demo.species, corner: demo.corner, errand: demo.errand })
  const pen = park.pens[0]
  if (pen && park.views.length === 0) {
    // The demo moment: the plan's first platform on the demo pen, at the fence if it has one there.
    const view = layout.views.find((v) => v.pen === 0 && v.kind === 'platform') ?? layout.views.find((v) => v.pen === 0 && v.kind !== 'glass')
    const cell = view?.cells[0]
    if (cell !== undefined) out.push({ kind: 'placeView', view: 'platform', pen: pen.id, cell })
  }
  if (!act.demoWalked && pen) out.push({ kind: 'demoWalk' })
  out.push({ kind: 'presentDemo' })
  return out
}

/** Series A and the bridge round: pens, fences, the walk and glass, views, stations, buildings, stops, inspections, open. */
function buildSteps(act: BuildAct, layout: Layout, tunnels: readonly number[]): BuilderCommand[] {
  const park = act.park
  const out: BuilderCommand[] = []
  // A view the plan does not have (a random player's demo view, say) comes up first: it may stand off the walk.
  for (const view of park.views) {
    const planned = layout.views.some((v) => penAt(park, layout, v.pen) === view.pen && v.kind === view.kind && v.cells[0] === view.cells[0])
    if (!planned) out.push({ kind: 'remove', target: { kind: 'view', view: view.id } })
  }
  layout.pens.forEach((pen, i) => {
    if (penAt(park, layout, i) === null) out.push({ kind: 'placePen', species: pen.species, corner: pen.corner, errand: pen.errand })
  })
  layout.pens.forEach((want, i) => {
    const id = penAt(park, layout, i)
    const pen = park.pens.find((p) => p.id === id)
    if (pen && pen.tier !== want.tier) out.push({ kind: 'setTier', pen: pen.id, tier: want.tier })
  })
  // The walk grows from its end: the next run of path up to a glass tunnel, or the tunnel itself.
  const walk = park.walk
  const shared = walk.findIndex((c, i) => layout.walk[i] !== c)
  // Cells laid off the plan (a random player's) come up again before the walk goes on.
  if (shared >= 0) out.push({ kind: 'trimWalk', count: walk.length - shared })
  else if (walk.length < layout.walk.length) {
    const next = layout.walk[walk.length] as SiteCell
    const glass = layout.views.find((v) => v.kind === 'glass' && v.cells[0] === next)
    const pen = glass ? penAt(park, layout, glass.pen) : null
    if (glass && pen !== null) out.push({ kind: 'placeGlass', pen, cells: glass.cells })
    else {
      const glassStarts = new Set(layout.views.filter((v) => v.kind === 'glass').map((v) => v.cells[0]))
      const run: SiteCell[] = []
      for (let i = walk.length; i < layout.walk.length; i++) {
        const c = layout.walk[i] as SiteCell
        if (run.length > 0 && glassStarts.has(c)) break
        run.push(c)
      }
      out.push({ kind: 'extendWalk', cells: run })
    }
  }
  for (const view of layout.views) {
    if (view.kind === 'glass') continue
    const pen = penAt(park, layout, view.pen)
    const cell = view.cells[0]
    if (pen === null || cell === undefined) continue
    if (!park.views.some((v) => v.pen === pen && v.cells[0] === cell && v.kind === view.kind)) out.push({ kind: 'placeView', view: view.kind, pen, cell })
  }
  for (const cell of layout.stations) if (!park.stations.includes(cell)) out.push({ kind: 'placeStation', cell })
  if (park.bunker === null) out.push({ kind: 'placeBuilding', building: 'bunker', corner: layout.bunker })
  if (park.strongpoint === null) out.push({ kind: 'placeBuilding', building: 'strongpoint', corner: layout.strongpoint })
  for (const i of tunnels) {
    const pen = penAt(park, layout, i)
    if (pen !== null && !park.keeperTunnels.some((t) => t.pen === pen)) out.push({ kind: 'placeTunnel', pen })
  }
  // r18: the stops in the plan's order, then any view the plan does not know (the seed's, if moved).
  const ordered = layout.views.flatMap((view) => {
    const pen = penAt(park, layout, view.pen)
    const found = park.views.find((v) => v.pen === pen && v.kind === view.kind && v.cells[0] === view.cells[0])
    return found ? [found.id] : []
  })
  const stops = [...ordered, ...park.stops.filter((s) => !ordered.includes(s))]
  if (stops.length === park.stops.length && stops.some((s, i) => park.stops[i] !== s)) out.push({ kind: 'orderStops', stops })
  const inspected = inspectedPens(act.risk)
  for (const inspection of layout.inspections) {
    const pen = penAt(park, layout, inspection.pen)
    if (pen !== null && !inspected.has(pen)) out.push({ kind: 'inspect', pen, cover: inspection.cover })
  }
  out.push({ kind: 'openPark' })
  return out
}

/**
 * The next input: place, walk into the pen, present, open. Pure: the same state gives the same
 * input. It reads only the state and the public functions (checkCommand, penWalkAutopilot). Of
 * the steps still to do it takes the first the act accepts; null when none is accepted.
 */
export function nextBuilderInput(state: SeedAct | BuildAct, plan: PersonaPlan): BuilderInput | null {
  if (state.walk) return { kind: 'walk', input: penWalkAutopilot(state.walk) }
  const own = layoutOf(state.park, plan.park)
  const layout = own ?? plan.fallbackParks.reduce<Layout | null>((found, park) => found ?? layoutOf(state.park, park), null)
  if (!layout) return null
  const round = state.act === 'seed' ? 'seed' : state.round
  const steps = state.act === 'seed' ? seedSteps(state, layout) : buildSteps(state, layout, own ? (plan.keeperTunnels ?? []) : [])
  for (const step of steps) {
    // The act checks the pen walks and presenting itself (demoWalk, inspect, presentDemo, openPark).
    if (step.kind === 'presentDemo' && state.act === 'seed' && !state.demoWalked) continue
    if (checkCommand(state.park, state.risk, step, round).ok) return command(step)
  }
  return null
}
