/**
 * Unit `scripted`. A builder that plays the seed and build acts by commands, as a persona would:
 * it lays section 8's park for its persona on whatever site the map seed drew, shifted east or
 * west until nothing stands on or beside water and its walk leaves from and comes back to the
 * visitor center the game placed (R34), and carries it out one command at a time. R39: before it
 * opens it sits where its temperament says, building a second command center if it must.
 */
import type { BuilderCommand } from '../../contract/builder.ts'
import type { BuildAct, BuilderInput, SeedAct } from '../../contract/game.ts'
import type { PenId, SiteCell } from '../../contract/ids.ts'
import type { FenceTier, ParkState, SpeciesId, ViewKind } from '../../contract/park.ts'
import { SITE } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import { cellAt } from '../ids.ts'
import { checkCommand } from '../park/commands.ts'
import { seatDistance, watchedPens } from '../park/facts.ts'
import { headlinePen } from '../ratings/rate.ts'
import { SEAT } from '../data/risk.ts'
import { buildingCells, neighbours, penCells, penSide, straightCells } from '../park/footprint.ts'
import type { ParkPlan } from '../../testing/parks.ts'
import type { PersonaPlan } from './personas.ts'

type XY = readonly [number, number]

/** A plan placed on the site: every cell resolved. */
export interface Layout {
  readonly dx: number
  readonly mirror: boolean
  readonly pens: readonly { readonly species: SpeciesId; readonly corner: SiteCell; readonly tier: FenceTier }[]
  readonly views: readonly { readonly kind: ViewKind; readonly pen: number; readonly cells: readonly SiteCell[] }[]
  readonly walk: readonly SiteCell[]
  readonly bunker: SiteCell
  readonly strongpoint: SiteCell
  readonly stations: readonly SiteCell[]
}

/** Shifts tried, nearest first. */
const SHIFTS: readonly number[] = Array.from({ length: SITE.width }, (_, i) => (i % 2 === 0 ? i / 2 : -(i + 1) / 2))
/** Rows north (negative) or south tried after every east-west shift fails. */
const ROW_SHIFTS: readonly number[] = [0, 1, -1, 2, -2, 3, -3]

/**
 * The plan shifted `dx` cells east, after mirroring it east to west when `mirror`. A block's corner
 * is its north-west cell, so a mirrored block of width `w` takes its corner from its east edge. The
 * plan's visitor center and lab are left out: the park's own stand where the game put them.
 */
function placeAt(plan: ParkPlan, dx: number, mirror: boolean, dy = 0): Layout | null {
  const flip = (x: number, w = 1): number => (mirror ? SITE.width - 1 - (x + w - 1) : x)
  const at = ([x, y]: XY, w = 1): SiteCell | null => cellAt(flip(x, w) + dx, y + dy)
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
  const walk = all(towardGate(walkXY, plan.visitorCenter[1], dy))
  const bunker = at(plan.bunker)
  const strongpoint = at(plan.strongpoint)
  const stations = all(plan.stations)
  const corners = plan.pens.map((p) => at(p.corner, SPECIES[p.species].builder.side))
  const views = plan.views.map((v) => ({ kind: v.kind, pen: v.pen, cells: all(v.cells) }))
  if (!walk || bunker === null || strongpoint === null || !stations || corners.includes(null) || views.some((v) => v.cells === null)) return null
  return {
    dx,
    mirror,
    pens: plan.pens.map((p, i) => ({ species: p.species, corner: corners[i] as SiteCell, tier: p.tier })),
    views: views.map((v) => ({ kind: v.kind, pen: v.pen, cells: v.cells as SiteCell[] })),
    walk,
    bunker,
    strongpoint,
    stations,
  }
}

/**
 * The walk moved `dy` rows, still leaving from and returning to the visitor center on the south edge
 * (r18, R34): moved south, the cells that would stand on the visitor center's rows are dropped from
 * its two ends; moved north, its first and last cells are joined back to the visitor center straight down.
 */
function towardGate(walk: readonly XY[], gateRow: number, dy: number): XY[] {
  const moved: XY[] = walk.map(([x, y]) => [x, y])
  if (dy > 0) {
    const onGate = (xy: XY | undefined): boolean => xy !== undefined && xy[1] + dy >= gateRow
    while (onGate(moved[0])) moved.shift()
    while (onGate(moved.at(-1))) moved.pop()
    return moved
  }
  const first = moved[0]
  const last = moved.at(-1)
  if (dy === 0 || first === undefined || last === undefined) return moved
  const down = ([x, y]: XY): XY[] => Array.from({ length: -dy }, (_, k) => [x, y + 1 + k] as XY)
  return [...down(first).reverse(), ...moved, ...down(last)]
}

/** The park as the game laid it before the seed act: its terrain and the two buildings it placed (R34). */
type Site = Pick<ParkState, 'mapSeed' | 'terrain' | 'visitorCenter' | 'lab'>

/**
 * Every cell the layout stands on is dry, on the site and clear of the visitor center and the lab;
 * no pen touches water or those two (r2, r9); the walk leaves from and returns to the visitor center (r18).
 */
function fits(layout: Layout, site: Site): boolean {
  const wet = (c: SiteCell): boolean => site.terrain[c] === 'water'
  const gate = new Set(buildingCells('visitorCenter', site.visitorCenter))
  const taken = new Set([...gate, ...buildingCells('lab', site.lab)])
  const clear = (c: SiteCell): boolean => !wet(c) && !taken.has(c)
  for (const pen of layout.pens) {
    const cells = penCells(pen)
    // Off-site cells drop out of a footprint, so a pen cut by the site's edge comes up short.
    if (cells.length !== penSide(pen) ** 2) return false
    if (![...cells, ...cells.flatMap(neighbours)].every(clear)) return false
  }
  const buildings = [...buildingCells('bunker', layout.bunker), ...buildingCells('strongpoint', layout.strongpoint)]
  if (![...layout.walk, ...layout.stations, ...buildings, ...layout.views.flatMap((v) => v.cells)].every(clear)) return false
  const atGate = (c: SiteCell | undefined): boolean => c !== undefined && neighbours(c).some((n) => gate.has(n))
  return atGate(layout.walk[0]) && atGate(layout.walk.at(-1))
}

// The layout depends only on the plan and the terrain, so the memo is invisible.
const layoutMemo = new Map<string, Layout | null>()

/** The persona's park on this site: the smallest east-west shift that fits, mirrored if need be, or null when none does. */
export function layoutOf(park: Site, plan: ParkPlan): Layout | null {
  const key = `${plan.name}:${park.mapSeed}:${park.visitorCenter}:${park.lab}`
  if (layoutMemo.has(key)) return layoutMemo.get(key) ?? null
  let found: Layout | null = null
  // East and west first; then a row or two north or south, where a river crosses the plan's rows (seed 19).
  search: for (const dy of ROW_SHIFTS) {
    for (const mirror of [false, true]) {
      for (const dx of SHIFTS) {
        const layout = placeAt(plan, dx, mirror, dy)
        if (layout && fits(layout, park)) {
          found = layout
          break search
        }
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

/** The seed act (r4, r7, R34): the demo pen and its platform, then present. */
function seedSteps(act: SeedAct, layout: Layout): BuilderCommand[] {
  const park = act.park
  const out: BuilderCommand[] = []
  const demo = layout.pens[0]
  // A demo pen somewhere else (a random player's) comes up first: the seed round refunds in full.
  const stray = park.pens.find((p) => penAt(park, layout, 0) !== p.id)
  if (stray) out.push({ kind: 'remove', target: { kind: 'pen', pen: stray.id } })
  if (park.pens.length === 0 && demo) out.push({ kind: 'placePen', species: demo.species, corner: demo.corner })
  const pen = park.pens[0]
  if (pen && park.views.length === 0) {
    // The demo moment: the plan's first platform on the demo pen, at the fence if it has one there.
    const view = layout.views.find((v) => v.pen === 0 && v.kind === 'platform') ?? layout.views.find((v) => v.pen === 0 && v.kind !== 'glass')
    const cell = view?.cells[0]
    if (cell !== undefined) out.push({ kind: 'placeView', view: 'platform', pen: pen.id, cell })
  }
  out.push({ kind: 'presentDemo' })
  return out
}

/** Series A and the bridge round: pens, fences, the walk and glass, views, stations, buildings, stops, the seat, open. */
function buildSteps(act: BuildAct, layout: Layout, tunnels: readonly number[], seat: PersonaPlan['seat']): BuilderCommand[] {
  const park = act.park
  const out: BuilderCommand[] = []
  // A view the plan does not have (a random player's demo view, say) comes up first: it may stand off the walk.
  for (const view of park.views) {
    const planned = layout.views.some((v) => penAt(park, layout, v.pen) === view.pen && v.kind === view.kind && v.cells[0] === view.cells[0])
    if (!planned) out.push({ kind: 'remove', target: { kind: 'view', view: view.id } })
  }
  layout.pens.forEach((pen, i) => {
    if (penAt(park, layout, i) === null) out.push({ kind: 'placePen', species: pen.species, corner: pen.corner })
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
  // R39: once every pen stands, sit where the temperament says.
  if (layout.pens.every((_, i) => penAt(park, layout, i) !== null)) out.push(...seatSteps(act, seat))
  out.push({ kind: 'openPark' })
  return out
}

/** Whether a seat at `corner` suits the temperament: watching the headline's pen, or watching no pen. */
function suits(park: ParkState, corner: SiteCell, seat: PersonaPlan['seat']): boolean {
  const watched = watchedPens(park, corner)
  const head = headlinePen(park)
  return seat === 'near' ? head !== null && watched.some((p) => p.id === head.id) : watched.length === 0
}

/**
 * R39: move into a command center that suits the temperament, or build one: near, the free cell
 * closest to the headline's pen; far, the free cell nearest the plan's own that watches no pen.
 * Nothing when the occupied one already suits. A built one is moved into on the next call.
 */
export function seatSteps(act: BuildAct, seat: PersonaPlan['seat']): BuilderCommand[] {
  const park = act.park
  if (seat === 'stay' || park.bunker === null || suits(park, park.bunker, seat)) return []
  const spare = park.otherCenters.find((c) => suits(park, c, seat))
  if (spare !== undefined) return [{ kind: 'occupy', corner: spare }]
  const head = headlinePen(park)
  if (head === null) return []
  const nearest = (c: SiteCell): number => Math.min(...park.pens.map((p) => seatDistance(c, p)))
  const from = park.bunker
  const score = (c: SiteCell): number => (seat === 'near' ? seatDistance(c, head) : straightCells(c, from))
  const cells = Array.from({ length: SITE.width * SITE.height }, (_, i) => i as SiteCell)
    .filter((c) => (seat === 'near' ? seatDistance(c, head) <= SEAT.watchCells : nearest(c) > SEAT.watchCells))
    .sort((a, b) => score(a) - score(b) || a - b)
  const corner = cells.find((c) => checkCommand(park, act.risk, { kind: 'placeBuilding', building: 'bunker', corner: c }, act.round).ok)
  return corner === undefined ? [] : [{ kind: 'placeBuilding', building: 'bunker', corner }]
}

/**
 * The next input: place, sit, present, open. Pure: the same state gives the same input. It
 * reads only the state and the public functions (checkCommand). Of the steps still to do it takes
 * the first the act accepts; null when none is accepted.
 */
export function nextBuilderInput(state: SeedAct | BuildAct, plan: PersonaPlan): BuilderInput | null {
  const own = layoutOf(state.park, plan.park)
  const layout = own ?? plan.fallbackParks.reduce<Layout | null>((found, park) => found ?? layoutOf(state.park, park), null)
  if (!layout) return null
  const round = state.act === 'seed' ? 'seed' : state.round
  const steps = state.act === 'seed' ? seedSteps(state, layout) : buildSteps(state, layout, own ? (plan.keeperTunnels ?? []) : [], plan.seat)
  for (const step of steps) {
    if (checkCommand(state.park, state.risk, step, round).ok) return command(step)
  }
  return null
}
