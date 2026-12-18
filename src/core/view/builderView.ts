/**
 * Unit `park-screens`. The builder's view model: the site, everything placed as entities for the
 * top-down rig, the ghost under the cursor with its refusals, the walk and its moments, the
 * regulation overlay, the ratings panel with the two gaps to the next gate, the palette, and the
 * command centers with the one the player occupies and what it watches (R39).
 */
import { handRisk } from '../ops/weekRisk.ts'
import type { BuildRound, BuilderCommand, PlacedRef, Refusal } from '../../contract/builder.ts'
import type { BuildAct, GameEvent, OperationsAct, SeedAct } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { FenceTier, ParkState, RiskRecord } from '../../contract/park.ts'
import type { Gate, GateReport, ValueChange, ValueGauge } from '../../contract/ratings.ts'
import { shownValue, type ShownValue } from '../ratings/shown.ts'
import type { BuilderCursor, BuilderTool, BuilderView, GhostView, PaletteEntry, RatingsPanel, SeatReach, SoundCue, WalkMarker } from '../../contract/view.ts'
import { BUILDING_PART, FENCES, PARTS } from '../data/parts.ts'
import { CELL_WORLD_METRES, SITE } from '../data/scale.ts'
import { SPECIES, SPECIES_IDS } from '../data/species.ts'
import { cellAt, cellX, cellY } from '../ids.ts'
import { applyCommand, buildingRefusals, checkCommand, describeRefusal, spurTo } from '../park/commands.ts'
import { allPenFacts, gapBetween, networkCells, walkCheck, watchedPens } from '../park/facts.ts'
import { buildingCells, cashOf, neighbours, penCells, penSide } from '../park/footprint.ts'
import { regulationOverlay } from '../park/regulation.ts'
import { demoDay, gateReport, seriesBToSpend } from '../ratings/funding.ts'
import { ratePark } from '../ratings/rate.ts'
import { valueChange } from '../ratings/valueChange.ts'
import { builderAdvice, introduced, pensOnWalk } from './advisor.ts'
import { allStationStaff } from './staff.ts'
import { soundsFor } from './sounds.ts'

import { centerAt, commandCenters, daysAheadOf, meadowOf, openingGround, parkEntities, penLabel, penPlans, penPrice } from './parkPlan.ts'

const M = CELL_WORLD_METRES

/** R39: what a command center placed or moved into by `command` would watch, for its reach on the plan; null for any other part. */
function seatOf(park: ParkState, command: BuilderCommand): SeatReach | null {
  const corner = command.kind === 'occupy' ? command.corner : command.kind === 'placeBuilding' && command.building === 'bunker' ? command.corner : null
  if (corner === null) return null
  const watched = watchedPens({ bunker: corner, pens: park.pens }, corner)
  return { center: centerAt(corner), watched: watched.map((p) => ({ x: cellX(p.corner) * M, z: cellY(p.corner) * M, span: penSide(p) * M })) }
}

// ---------------------------------------------------------------- rounds, the palette and the ghost

export function roundOf(state: SeedAct | BuildAct | OperationsAct): BuildRound {
  switch (state.act) {
    case 'seed':
      return 'seed'
    case 'build':
      return state.round
    case 'operations':
      return 'betweenDays'
  }
}

/** R34: the game places the visitor center and the lab; these are the player's. */
const LATER_BUILDINGS = ['bunker', 'strongpoint'] as const

const partCost = (kind: keyof typeof PARTS): number => {
  const cost = PARTS[kind].cost
  return cost.per === 'side' ? 0 : cost.costM
}


/** Why a palette entry is shut in this round, in a few words. */
const LATER_ONLY = 'From Series A'

function palette(park: ParkState, round: BuildRound): PaletteEntry[] {
  const cash = cashOf(park)
  const seed = round === 'seed'
  const entry = (tool: BuilderTool, group: PaletteEntry['group'], label: string, costM: number, why: string | null, warning: string | null = null): PaletteEntry => ({
    tool,
    group,
    label,
    costM,
    affordable: costM <= cash,
    allowed: why === null,
    why,
    warning,
    shown: false,
  })
  const later = seed ? LATER_ONLY : null
  const out: PaletteEntry[] = []
  // R34: the visitor center and the lab stand from the start; the palette offers the two placed later.
  for (const building of LATER_BUILDINGS) {
    // R39: as many command centers as the player likes; one strongpoint.
    const why = building === 'strongpoint' && park.strongpoint !== null ? 'Already placed' : later
    out.push(entry({ tool: 'building', building }, 'buildings', PARTS[BUILDING_PART[building]].name, partCost(BUILDING_PART[building]), why))
  }
  for (const species of SPECIES_IDS) {
    const spec = SPECIES[species]
    out.push(entry({ tool: 'pen', species }, 'pens', `${spec.name} pen (${spec.builder.side}x${spec.builder.side})`, penPrice(species), !seed || spec.builder.starter ? null : 'Not a starter: from Series A'))
  }
  for (const tier of [1, 2, 3] as const satisfies readonly FenceTier[]) {
    out.push(entry({ tool: 'tier', tier }, 'fences', `${FENCES[tier].name} fence (per fence cell)`, FENCES[tier].costPerFenceCellM, null))
  }
  out.push(entry({ tool: 'walk' }, 'walk', `${PARTS.path.name} (per cell)`, partCost('path'), later))
  // The seed round takes one viewing point, on the demo pen.
  const view = seed && park.views.length > 0 ? 'The demo has its viewing point' : null
  out.push(entry({ tool: 'view', kind: 'platform' }, 'walk', PARTS.platform.name, partCost('platform'), view))
  out.push(entry({ tool: 'view', kind: 'deck' }, 'walk', PARTS.deck.name, partCost('deck'), view))
  out.push(entry({ tool: 'glass' }, 'walk', `${PARTS.glass.name} (per cell)`, partCost('glass'), later))
  out.push(entry({ tool: 'station' }, 'security', PARTS.station.name, partCost('station'), later))
  out.push(entry({ tool: 'tunnel' }, 'security', `${PARTS.keeperTunnel.name} (per cell)`, partCost('keeperTunnel'), later))
  out.push(entry({ tool: 'remove' }, 'tools', 'Remove', 0, null))
  return out
}

/**
 * Where a held part would go, so its rule is seen before a click is refused. Round five play: the
 * strongpoint and the command center keep their distance from each other and the strongpoint stays
 * near the walk (six probes to find that band). A station fits on any open cell, but the probes in
 * round five were on the walk itself ("The walk in the way"): its wash is the open cells beside the
 * walk and the service roads, where it covers most (its own road is free, and coverage counts along it).
 */
function fitsFor(park: ParkState, risk: RiskRecord, round: BuildRound, tool: BuilderTool): readonly SiteCell[] {
  const building = tool.tool === 'building' && (tool.building === 'strongpoint' || tool.building === 'bunker') ? tool.building : null
  if (building === null && tool.tool !== 'station') return []
  // A sweep of the site costs about 100 ms, so it is made once per park, round and part, not per pointer move.
  const key = `${round} ${building ?? 'station'}`
  const known = fitsMemo.get(park)?.get(key)
  if (known) return known
  const out: SiteCell[] = []
  // The money is the tip's to say; the map shows where the part would stand.
  const fits = (command: BuilderCommand) => {
    const check = checkCommand(park, risk, command, round)
    return check.ok || check.refusals.every((r) => r.code === 'cannotAfford')
  }
  if (building !== null) {
    for (let y = 0; y < SITE.height; y++) for (let x = 0; x < SITE.width; x++) {
      const corner = cellAt(x, y)
      if (corner === null || buildingRefusals(park, building, corner).length > 0) continue
      if (fits({ kind: 'placeBuilding', building, corner })) out.push(corner)
    }
  } else {
    // Before there is a walk, the walk starts at the visitor center.
    const walked = networkCells(park)
    const network = walked.size > 0 ? walked : new Set(buildingCells('visitorCenter', park.visitorCenter))
    const beside = new Set([...network].flatMap(neighbours).filter((c) => !network.has(c)))
    for (const cell of beside) if (fits({ kind: 'placeStation', cell })) out.push(cell)
  }
  fitsMemo.set(park, (fitsMemo.get(park) ?? new Map()).set(key, out))
  return out
}
const fitsMemo = new WeakMap<ParkState, Map<string, readonly SiteCell[]>>()

const penAt = (park: ParkState, cell: SiteCell) => park.pens.find((p) => penCells(p).includes(cell))

/**
 * The pen a viewing point at `cell` faces: the nearest; between two at the same distance, one nobody
 * sees yet (found by play: a deck between the raptors and the unseen diplodocus went to the raptors).
 */
function nearestPen(park: ParkState, cell: SiteCell) {
  const seen = new Set(park.views.map((v) => v.pen))
  let best: { pen: ParkState['pens'][number]; gap: number } | null = null
  for (const pen of park.pens) {
    const gap = gapBetween([cell], penCells(pen))
    if (!best || gap < best.gap || (gap === best.gap && seen.has(best.pen.id) && !seen.has(pen.id))) best = { pen, gap }
  }
  return best?.pen ?? null
}

/** The straight run of cells from the walk's end to `to` (end excluded) when they share a row or column, else just `to`. */
export function runTo(walk: readonly SiteCell[], to: SiteCell): SiteCell[] {
  const from = walk[walk.length - 1]
  if (from === undefined || from === to) return [to]
  const dx = cellX(to) - cellX(from)
  const dy = cellY(to) - cellY(from)
  if (dx !== 0 && dy !== 0) return [to]
  const steps = Math.abs(dx) + Math.abs(dy)
  const out: SiteCell[] = []
  for (let k = 1; k <= steps; k++) {
    const c = cellAt(cellX(from) + Math.sign(dx) * k, cellY(from) + Math.sign(dy) * k)
    if (c !== null) out.push(c)
  }
  return out
}

/**
 * The glass tunnel a click on `cell` of `pen` lays: right across the pen through that cell, from the
 * side nearest the walk's end (or the visitor center) to the far side (second first-timer, 2026-12-17:
 * a click on the pen "in line with the walk" was refused as not crossing a pen).
 */
export function glassAcross(park: ParkState, pen: ParkState['pens'][number], cell: SiteCell): SiteCell[] {
  const inside = penCells(pen)
  const xs = inside.map(cellX)
  const ys = inside.map(cellY)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const from = park.walk[park.walk.length - 1] ?? buildingCells('visitorCenter', park.visitorCenter)[0]
  const fx = from === undefined ? x0 : cellX(from)
  const fy = from === undefined ? y0 : cellY(from)
  // Across the axis on which the walk lies outside the pen; along a row when it is off to a side.
  const outX = fx < x0 ? x0 - fx : fx > x1 ? fx - x1 : 0
  const outY = fy < y0 ? y0 - fy : fy > y1 ? fy - y1 : 0
  const row = outX >= outY
  const line = row ? xs.filter((_, i) => ys[i] === cellY(cell)).map((x) => cellAt(x, cellY(cell))) : ys.filter((_, i) => xs[i] === cellX(cell)).map((y) => cellAt(cellX(cell), y))
  const cells = line.filter((c): c is SiteCell => c !== null).sort((a, b) => (row ? cellX(a) - cellX(b) : cellY(a) - cellY(b)))
  const nearLow = row ? fx <= (x0 + x1) / 2 : fy <= (y0 + y1) / 2
  return nearLow ? cells : cells.reverse()
}

function placedAt(park: ParkState, cell: SiteCell): PlacedRef | null {
  const view = park.views.find((v) => v.cells.includes(cell))
  if (view) return { kind: 'view', view: view.id }
  if (park.stations.includes(cell)) return { kind: 'station', cell }
  for (const building of LATER_BUILDINGS) {
    const corner = park[building]
    if (corner !== null && buildingCells(building, corner).includes(cell)) return { kind: 'building', building }
  }
  const center = spareCenterAt(park, cell)
  if (center !== null) return { kind: 'center', corner: center }
  const tunnel = park.keeperTunnels.find((t) => t.cells.includes(cell))
  if (tunnel) return { kind: 'tunnel', pen: tunnel.pen }
  const pen = penAt(park, cell)
  return pen ? { kind: 'pen', pen: pen.id } : null
}

/** R39: the command center the player does not sit in that stands on `cell`, by its corner. */
const spareCenterAt = (park: ParkState, cell: SiteCell): SiteCell | null => park.otherCenters.find((c) => buildingCells('bunker', c).includes(cell)) ?? null

const TERRAIN_NAME = { forest: 'Forest', ridge: 'Ridge', water: 'River' } as const

/** What stands on `cell`, in a word or two, for the pointer's tip when no part is in hand. */
export function nameAt(park: ParkState, cell: SiteCell): string | null {
  const view = park.views.find((v) => v.cells.includes(cell))
  if (view) return view.kind === 'deck' ? PARTS.deck.name : view.kind === 'glass' ? PARTS.glass.name : PARTS.platform.name
  if (park.stations.includes(cell)) return PARTS.station.name
  if (spareCenterAt(park, cell) !== null) return PARTS.bunker.name
  for (const building of ['visitorCenter', 'lab', ...LATER_BUILDINGS] as const) {
    const corner = park[building]
    if (corner !== null && buildingCells(building, corner).includes(cell)) return PARTS[BUILDING_PART[building]].name
  }
  const pen = penAt(park, cell)
  // A pen says its animal and its number (second first-timer, 2026-12-17: two orange theropods, and no name on hover).
  if (pen) return `${SPECIES[pen.species].name} ${penLabel(pen.id)}`
  if (park.walk.includes(cell)) return PARTS.path.name
  const terrain = park.terrain[cell]
  return terrain === undefined || terrain === 'open' ? null : TERRAIN_NAME[terrain]
}

/**
 * R85: the cells a drag with the walk tool lays: what it crossed, less the walk it started on and the
 * walk it came back to. Its first cell is beside the walk it left; its last, beside the walk it joins.
 */
export function drawnWalk(walk: readonly SiteCell[], crossed: readonly SiteCell[]): SiteCell[] {
  const on = new Set(walk)
  let from = 0
  let to = crossed.length
  while (from < to && on.has(crossed[from]!)) from++
  while (to > from && on.has(crossed[to - 1]!)) to--
  return crossed.slice(from, to)
}

/** The command the held tool makes at the hovered cell, and the cells it covers; null when it has no target. */
export function commandAt(park: ParkState, cursor: BuilderCursor): { readonly command: BuilderCommand; readonly cells: readonly SiteCell[] } | null {
  const cell = cursor.hover
  if (cell === null) return null
  const tool = cursor.tool
  switch (tool.tool) {
    case 'inspect': {
      // R39: with nothing in hand, a click on another command center moves the player into it.
      const corner = spareCenterAt(park, cell)
      return corner === null ? null : { command: { kind: 'occupy', corner }, cells: buildingCells('bunker', corner) }
    }
    case 'building':
      return { command: { kind: 'placeBuilding', building: tool.building, corner: cell }, cells: buildingCells(tool.building, cell) }
    case 'pen':
      return { command: { kind: 'placePen', species: tool.species, corner: cell }, cells: penCells({ species: tool.species, corner: cell }) }
    case 'tier': {
      const pen = penAt(park, cell)
      return pen ? { command: { kind: 'setTier', pen: pen.id, tier: tool.tier }, cells: penCells(pen) } : null
    }
    case 'walk': {
      // A click on the walk behind its end takes the walk back to there, to turn somewhere new
      // (first-timer, 2026-12-17: a closed walk could not reach a new pen without undoing cell by cell).
      const at = park.walk.lastIndexOf(cell)
      if (cursor.drag.length === 0 && at >= 0 && at < park.walk.length - 1) return { command: { kind: 'trimWalk', count: park.walk.length - 1 - at }, cells: park.walk.slice(at + 1) }
      const cells = cursor.drag.length > 0 ? cursor.drag : runTo(park.walk, cell)
      return { command: { kind: 'extendWalk', cells }, cells }
    }
    case 'view': {
      const pen = nearestPen(park, cell)
      return pen ? { command: { kind: 'placeView', view: tool.kind, pen: pen.id, cell }, cells: [cell] } : null
    }
    case 'glass': {
      const pen = penAt(park, cell)
      if (!pen) return null
      const cells = cursor.drag.length > 0 ? cursor.drag : glassAcross(park, pen, cell)
      return { command: { kind: 'placeGlass', pen: pen.id, cells }, cells }
    }
    case 'station':
      return { command: { kind: 'placeStation', cell }, cells: [cell] }
    case 'tunnel': {
      const pen = penAt(park, cell)
      return pen ? { command: { kind: 'placeTunnel', pen: pen.id }, cells: penCells(pen) } : null
    }
    case 'remove': {
      const target = placedAt(park, cell)
      return target ? { command: { kind: 'remove', target }, cells: [cell] } : null
    }
  }
}

/**
 * The ghost with the command a click would send. `GhostView` has no command field, so the screen
 * reads it through this type (reported to the integrator as a contract gap).
 */
export type BuilderGhost = GhostView & { readonly command: BuilderCommand }

/** The walk is a loop once it has left the visitor center and come back to it. */
export function walkStateOf(park: ParkState): BuilderView['walkState'] {
  if (park.walk.length === 0) return 'none'
  const vc = buildingCells('visitorCenter', park.visitorCenter)
  const last = park.walk[park.walk.length - 1] as SiteCell
  const back = park.walk.length > 1 && vc.some((c) => gapBetween([c], [last]) === 1 && (cellX(c) === cellX(last) || cellY(c) === cellY(last)))
  return back ? 'closed' : 'open'
}

export const ghostCommand = (ghost: GhostView | null): BuilderCommand | null =>
  ghost !== null && 'command' in ghost ? (ghost as BuilderGhost).command : null

/** The park's valuation, thrill and fear after `command`; in the seed round the demo's thrill stands for thrill. */
function forecast(park: ParkState, risk: RiskRecord, command: BuilderCommand, round: BuildRound): GhostView['after'] {
  const applied = applyCommand(park, risk, command, round)
  if (!('park' in applied)) return null
  const r = ratePark(applied.park, applied.risk)
  const thrill = round === 'seed' ? demoDay(applied.park, applied.risk).demoThrill : r.thrill
  return { valuationM: r.valuationM, thrill, fear: r.fear }
}

/** R66: what the command would do to the value, and why; null in the seed round, where the demo's thrill stands for value. */
function valueOf(park: ParkState, risk: RiskRecord, command: BuilderCommand, round: BuildRound): ValueChange | null {
  if (round === 'seed') return null
  const applied = applyCommand(park, risk, command, round)
  return 'park' in applied ? valueChange(park, risk, command, applied.park, applied.risk) : null
}

/** R94: what the command risks this week, and the chance for the pen it is about; null in the seed round. */
function riskOf(park: ParkState, risk: RiskRecord, command: BuilderCommand, round: BuildRound): GhostView['risk'] {
  if (round === 'seed') return null
  const applied = applyCommand(park, risk, command, round)
  if (!('park' in applied)) return null
  const pen = command.kind === 'placePen' ? (applied.park.pens.find((p) => !park.pens.some((q) => q.id === p.id))?.id ?? null) : 'pen' in command ? command.pen : null
  return handRisk(park, risk, pen, applied.park, applied.risk)
}

function ghostOf(park: ParkState, risk: RiskRecord, round: BuildRound, cursor: BuilderCursor): BuilderGhost | null {
  const at = commandAt(park, cursor)
  if (!at) return null
  const check = checkCommand(park, risk, at.command, round)
  const spur = at.command.kind === 'placeView' && round !== 'seed' ? (spurTo(park, at.command.cell)?.cells ?? []) : []
  if (check.ok) return { cells: at.cells, ok: true, costM: check.costM, why: [], refusals: [], command: at.command, after: forecast(park, risk, at.command, round), value: valueOf(park, risk, at.command, round), risk: riskOf(park, risk, at.command, round), spur, seat: seatOf(park, at.command) }
  const short = check.refusals.find((r) => r.code === 'cannotAfford')
  return {
    cells: at.cells,
    ok: false,
    costM: short?.code === 'cannotAfford' ? short.costM : 0,
    why: check.refusals.map(describeRefusal),
    refusals: check.refusals,
    command: at.command,
    after: null,
    value: null,
  }
}

/**
 * R66: the value against the gate, as one figure: the demo's Series A in the seed round, the IPO's
 * valuation after, held still while the walk is edited and with unseen animals at cost (R76, `shownValue`).
 */
export function gaugeOf(report: GateReport, shown: ShownValue | null = null): ValueGauge {
  const valueM = shown?.valueM ?? report.valuationM
  return {
    valueM,
    targetM: report.targetM,
    share: report.targetM > 0 ? Math.max(0, valueM / report.targetM) : 0,
    gate: report.gate,
    pendingM: shown?.pendingM ?? null,
    outOfSightM: shown?.outOfSightM ?? 0,
  }
}

// ---------------------------------------------------------------- the walk, ratings and the main button

function ratingsPanel(park: ParkState, risk: RiskRecord, gate: Gate): RatingsPanel {
  const r = ratePark(park, risk)
  return {
    thrill: r.thrill,
    fear: r.fear,
    fearBand: r.fearBand,
    guestQuote: r.guestQuote,
    appeal: r.appeal,
    guestsPerDay: r.guestsPerDay,
    ticketDollars: r.ticketDollars,
    revenueM: r.revenueM,
    multiple: r.multiple,
    valuationM: r.valuationM,
    lines: r.breakdown,
    moments: r.moments,
    gate: gateReport(park, risk, gate),
  }
}

function stopMarkers(park: ParkState, risk: RiskRecord, ratings: RatingsPanel): WalkMarker[] {
  const check = walkCheck(park)
  const reached = new Map(check.ok ? check.stops.map((s) => [s.view, s.at]) : [])
  const facts = allPenFacts(park, risk)
  const out: WalkMarker[] = []
  park.stops.forEach((id, order) => {
    const view = park.views.find((v) => v.id === id)
    if (!view) return
    const at = reached.get(id)
    const cell = (at === undefined ? undefined : park.walk[at]) ?? view.cells[0]
    if (cell === undefined) return
    const moment = ratings.moments.find((m) => m.view === id)
    const pen = facts.get(view.pen)
    const tags: WalkMarker['tags'][number][] = []
    if (moment?.reveal) tags.push('reveal')
    if (moment?.finale) tags.push('finale')
    if (pen?.hungry) tags.push('hungry')
    if (view.kind === 'deck') tags.push('deck')
    if (view.kind === 'glass') tags.push('glass')
    if (park.terrain[cell] === 'ridge') tags.push('ridge')
    if (pen?.watched) tags.push('sweetSpot')
    out.push({ view: id, cell, order, thrill: moment?.thrill ?? 0, fear: moment?.fear ?? 0, tags })
  })
  return out
}

const MISSING_WORD: Readonly<Record<Extract<Refusal, { code: 'missing' }>['what'], string>> = {
  bunker: 'a command center',
  strongpoint: 'a strongpoint',
  demoPen: 'a demo pen',
  demoMoment: 'a viewing point on the demo pen',
  walk: 'a guest walk',
  view: 'a viewing point',
}

/**
 * R78: why the main button is shut, in a few words, naming the pen when a pen is the reason ("no
 * state exists in which the park cannot open without the screen naming the pen and the reason").
 */
export function advanceWhy(park: ParkState, refusal: Refusal): string {
  switch (refusal.code) {
    case 'missing':
      return `Needs ${MISSING_WORD[refusal.what]}`
    case 'stopNotReached': {
      const view = park.views.find((v) => v.id === refusal.view)
      const pen = view ? park.pens.find((p) => p.id === view.pen) : undefined
      return pen ? `The walk misses the ${SPECIES[pen.species].name.toLowerCase()} ${penLabel(pen.id)}'s viewing point` : describeRefusal(refusal)
    }
    default:
      return describeRefusal(refusal)
  }
}

/** R98: the part in the palette that answers a refusal of the main button, or null when none does (the walk lays itself). */
function lacksFor(refusal: Refusal | undefined, palette: readonly PaletteEntry[]): BuilderTool | null {
  if (!refusal) return null
  // The demo waits for an animal: the first one the palette shows is the one it lights (the seed's palette is the demo's animals).
  if (refusal.code === 'missing' && refusal.what === 'demoPen') return palette.find((e) => e.shown && e.tool.tool === 'pen')?.tool ?? null
  if (refusal.code === 'regulation') return { tool: 'station' }
  if (refusal.code !== 'missing') return null
  switch (refusal.what) {
    case 'bunker':
    case 'strongpoint':
      return { tool: 'building', building: refusal.what }
    case 'demoMoment':
    case 'view':
      return { tool: 'view', kind: 'platform' }
    default:
      return null
  }
}

function advanceOf(park: ParkState, risk: RiskRecord, round: BuildRound): { label: string; refusals: readonly Refusal[] } {
  if (round === 'betweenDays') return { label: 'Back to the console', refusals: [] }
  const command: BuilderCommand = round === 'seed' ? { kind: 'presentDemo' } : { kind: 'openPark' }
  const check = checkCommand(park, risk, command, round)
  return { label: round === 'seed' ? 'Present the demo' : 'Open the park', refusals: check.ok ? [] : check.refusals }
}

function demoOf(park: ParkState, risk: RiskRecord): BuilderView['demo'] {
  const demo = demoDay(park, risk)
  return { thrill: demo.demoThrill, needed: demo.gate, raiseM: gateReport(park, risk, 'seriesA').valuationM }
}

const GATE_OF: Readonly<Record<BuildRound, Gate>> = { seed: 'seriesA', seriesA: 'ipo', bridge: 'ipo', betweenDays: 'ipo' }

/** The top bar's name for each round; R75: the rebuild after Series B's day, when Series B has just been paid, is 'Series B'. */
const ROUND_TITLES: Readonly<Record<BuildRound, string>> = { seed: 'Seed round', seriesA: 'Series A', bridge: 'Bridge round', betweenDays: 'Rebuild' }
const roundTitle = (state: SeedAct | BuildAct | OperationsAct, round: BuildRound): string => (state.act === 'operations' && seriesBToSpend(state) ? 'Series B' : ROUND_TITLES[round])

export const soundsOf = (events: readonly GameEvent[]): SoundCue[] => (events.length > 0 ? soundsFor(events) : [])

/** Operations between days shows the builder for r56's rebuild. */
export function builderView(state: SeedAct | BuildAct | OperationsAct, cursor: BuilderCursor, events: readonly GameEvent[]): BuilderView {
  const { park, risk } = state
  const round = roundOf(state)
  const ratings = ratingsPanel(park, risk, GATE_OF[round])
  const demo = round === 'seed' ? demoOf(park, risk) : null
  const checked = advanceOf(park, risk, round)
  const advance = checked
  const shownPalette = palette(park, round).map((e) => ({ ...e, shown: introduced(e, park, round === 'seed') }))
  return {
    act: state.act,
    round,
    roundName: roundTitle(state, round),
    site: { width: SITE.width, height: SITE.height, terrain: park.terrain, cellWorldMetres: M },
    entities: parkEntities(park, risk),
    pens: penPlans(park, risk, daysAheadOf(state)),
    opening: openingGround(park),
    meadow: meadowOf(park),
    plaza: buildingCells('lab', park.lab),
    commandCenters: commandCenters(park),
    staff: allStationStaff(park),
    cashM: cashOf(park),
    palette: shownPalette,
    ghost: ghostOf(park, risk, round, cursor),
    route: park.walk,
    walkState: walkStateOf(park),
    stops: stopMarkers(park, risk, ratings),
    // A station in hand shows the coverage it is for (round five play: a stranger never pressed R); R hides it again.
    regulation: cursor.showRegulation !== (cursor.tool.tool === 'station') ? regulationOverlay(park) : null,
    fits: fitsFor(park, risk, round, cursor.tool),
    ratings,
    gauge: gaugeOf(ratings.gate, round === 'seed' ? null : shownValue(park, risk)),
    demo,
    advance: { label: advance.label, refusals: advance.refusals.map((r) => advanceWhy(park, r)), lacks: lacksFor(advance.refusals[0], shownPalette) },
    advice: builderAdvice(state, advance.refusals, demo),
    hoverName: cursor.tool.tool === 'inspect' && cursor.hover !== null ? nameAt(park, cursor.hover) : null,
    pensOnWalk: pensOnWalk(park),
    lighting: 'builderDay',
    sounds: soundsOf(events),
  }
}
