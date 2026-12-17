/**
 * Unit `ratings`. The walk's moments (r20 to r28, table 3.2): where each view stands against its
 * pen, and what it is worth in thrill and fear, with every factor named.
 */
import type { PenFacts } from '../../contract/builder.ts'
import type { PenId, SiteCell, ViewId } from '../../contract/ids.ts'
import type { ParkState, PenState, RiskRecord, SpeciesId, ViewState } from '../../contract/park.ts'
import type { Factor, Gap, Lull, Moment } from '../../contract/ratings.ts'
import { BONUS, CITE, PROXIMITY, SIGHT } from '../data/economy.ts'
import { FENCES } from '../data/parts.ts'
import { SPECIES } from '../data/species.ts'
import { penCells } from '../park/footprint.ts'
import { penId, viewId } from '../ids.ts'
import { allPenFacts, gapBetween, walkCheck } from '../park/facts.ts'

/** Gaps outside the pen, closest first: index 0 is the fence (gap 0). */
const OUTSIDE: readonly Gap[] = ['fence', 'near', 'far']

/** Closest first, for comparing gaps. */
export const GAP_ORDER: readonly Gap[] = ['inside', 'fence', 'near', 'far']

const isRidge = (park: ParkState, cell: SiteCell): boolean => park.terrain[cell] === 'ridge'

/**
 * r20 and table 3.2's note: a cell's gap to a pen's cells, gap 0 when it touches the fence. A ridge
 * cell sees SIGHT.ridgeGapBonus farther and counts that much closer. Null past sight or inside.
 */
function outsideGap(park: ParkState, pen: PenState, cell: SiteCell): Gap | null {
  const cells = penCells(pen)
  const raw = gapBetween([cell], cells) - 1
  if (raw < 0) return null
  const bonus = isRidge(park, cell) ? SIGHT.ridgeGapBonus : 0
  if (raw > SIGHT.maxGap + bonus) return null
  return OUTSIDE[Math.max(0, raw - bonus)] ?? null
}

/**
 * r20: a glass tunnel is inside; a platform or deck is at the fence (gap 0), near (1) or far (2)
 * by its cells from the pen's cells, one closer on a ridge; null when it cannot see the pen.
 */
export function gapOf(park: ParkState, view: Pick<ViewState, 'pen' | 'kind' | 'cells'>): Gap | null {
  const pen = park.pens.find((p) => p.id === view.pen)
  if (!pen) return null
  if (view.kind === 'glass') {
    const inside = new Set(penCells(pen))
    return view.cells.some((c) => inside.has(c)) ? 'inside' : null
  }
  const cell = view.cells[0]
  return cell === undefined ? null : outsideGap(park, pen, cell)
}

/** The same for a cell where a view might go, for the builder's ghost. A cell in the pen is inside (glass). */
export function gapAt(park: ParkState, pen: ViewState['pen'], cell: SiteCell): Gap | null {
  const state = park.pens.find((p) => p.id === pen)
  if (!state) return null
  if (penCells(state).includes(cell)) return 'inside'
  return outsideGap(park, state, cell)
}

/** What-ifs the board's levers ask of the moments (r59). Empty for the rules as written. */
export interface MomentOptions {
  /** Every moment outside the pen taken at this gap instead (the proximity lever). */
  readonly outsideGap?: Gap
  /** Which moment is the finale: the last (r26), or the one worth the most (the finale lever). */
  readonly finale?: 'last' | 'best'
  /**
   * Exhibits seen from one platform at their fence at the end of the walk, in order: a pen that
   * stands but no moment sees yet (`pen`), or one that does not stand yet (`pen: null`, wire-fenced).
   * The animal lever and the advisor's next animal (R67).
   */
  readonly exhibits?: readonly Exhibit[]
}

export interface Exhibit {
  readonly species: SpeciesId
  readonly pen: PenId | null
}

interface Draft {
  readonly view: ViewState
  readonly pen: PenState
  readonly facts: PenFacts
  readonly gap: Gap
  readonly at: number
  readonly stretch: number
}

/** A pen that does not stand yet, wire-fenced: ids below zero name no placed part. */
const exhibitPen = (species: SpeciesId, i: number): PenState => ({ id: penId(-1 - i), species, corner: 0 as SiteCell, tier: 1, dve: 0 })

const times = (label: string, value: number, rule: number): Factor => ({ label, op: 'times', value, rule })
const product = (factors: readonly Factor[]): number => factors.reduce((p, f) => (f.op === 'times' ? p * f.value : p), 1)

/** One moment's factors (r23 to r28) given where it stands in the walk. */
function momentFactors(
  park: ParkState,
  d: Pick<Draft, 'view' | 'pen' | 'facts' | 'gap'>,
  novelty: number,
  reveal: boolean,
  finale: boolean,
): { thrillFactors: Factor[]; fearFactors: Factor[] } {
  const spec = SPECIES[d.pen.species]
  const glass = d.view.kind === 'glass'
  const deck = d.view.kind === 'deck'
  const cell = d.view.cells[0]
  const ridge = !glass && cell !== undefined && isRidge(park, cell)
  const fence = FENCES[d.pen.tier]
  const thrill: Factor[] = [
    times(`${spec.name} awe`, spec.builder.awe, CITE.awe),
    times(`proximity: ${d.gap}`, PROXIMITY[d.gap].thrill, CITE.proximity),
  ]
  // A glass tunnel is inside the pen: no fence stands between guest and animal.
  if (!glass) thrill.push(times(`${fence.name.toLowerCase()} fence visibility`, fence.visibility, CITE.visibility))
  if (d.facts.habitat) thrill.push(times('habitat pen visibility (r14)', BONUS.habitatVisibility, CITE.visibility))
  thrill.push(times('novelty', novelty, CITE.novelty))
  if (deck) thrill.push(times('feeding deck (r21)', BONUS.deckThrill, CITE.bonus))
  if (ridge) thrill.push(times('ridge viewing point', BONUS.ridgeThrill, CITE.bonus))
  if (d.facts.hungry) thrill.push(times('hungry predator (r15)', BONUS.hungryThrill, CITE.bonus))
  if (d.facts.watched) thrill.push(times('sweet spot (r42, R39)', BONUS.sweetSpotThrill, CITE.bonus))
  if (reveal) thrill.push(times('reveal', BONUS.revealThrill, CITE.reveal))
  if (finale) thrill.push(times('finale', BONUS.finaleThrill, CITE.finale))
  const fear: Factor[] = [times(`${spec.name} menace`, spec.builder.menace, CITE.fear), times(`proximity fear: ${d.gap}`, PROXIMITY[d.gap].fear, CITE.fear)]
  if (!glass) fear.push(times(`${fence.name.toLowerCase()} fence fear`, fence.fear, CITE.fear))
  if (deck) fear.push(times('feeding deck', BONUS.deckFear, CITE.fear))
  return { thrillFactors: thrill, fearFactors: fear }
}

const novelty = (seen: number): number => BONUS.novelty[Math.min(seen, BONUS.novelty.length - 1)] ?? 0

/**
 * The walk index of a stop's moment: the cell where the walk reaches it, or a glass tunnel's
 * middle cell among the run of its cells the walk passes (seat-a's sim/ratings.mjs).
 */
function momentIndex(walk: readonly SiteCell[], view: ViewState, at: number): number {
  if (view.kind !== 'glass') return at
  const cells = new Set(view.cells)
  let end = at
  while (end + 1 < walk.length && cells.has(walk[end + 1] as SiteCell)) end++
  return at + Math.floor((end - at) / 2)
}

/** Every moment in walk order and every lull (r22 to r28). Empty while the walk is broken. */
export function moments(park: ParkState, risk: RiskRecord): { readonly moments: readonly Moment[]; readonly lulls: readonly Lull[] } {
  return momentsWith(park, risk, {})
}

/** `moments` with the board's what-ifs (r59). */
export function momentsWith(
  park: ParkState,
  risk: RiskRecord,
  options: MomentOptions,
): { readonly moments: readonly Moment[]; readonly lulls: readonly Lull[] } {
  const check = walkCheck(park)
  // A broken walk shows guests nothing; only the what-if exhibits are seen.
  if (!check.ok && (options.exhibits ?? []).length === 0) return { moments: [], lulls: [] }
  const facts = allPenFacts(park, risk)
  const drafts: Draft[] = []
  const lulls: Lull[] = []
  let last = 0
  for (const stop of check.ok ? check.stops : []) {
    const view = park.views.find((v) => v.id === stop.view)
    const pen = view && park.pens.find((p) => p.id === view.pen)
    const penFacts = pen && facts.get(pen.id)
    const seen = view && gapOf(park, view)
    if (!view || !pen || !penFacts || !seen) continue
    const gap = seen !== 'inside' && options.outsideGap !== undefined ? options.outsideGap : seen
    const at = momentIndex(park.walk, view, stop.at)
    const stretch = at - last
    // r27: a stretch of more than BONUS.lullCells walk cells without a moment.
    if (stretch > BONUS.lullCells) lulls.push({ from: last, to: at, cells: stretch, thrillCost: BONUS.lullThrill })
    drafts.push({ view, pen, facts: penFacts, gap, at, stretch })
    last = at
  }
  ;(options.exhibits ?? []).forEach((exhibit, i) => {
    const pen = (exhibit.pen === null ? undefined : park.pens.find((p) => p.id === exhibit.pen)) ?? exhibitPen(exhibit.species, i)
    const view: ViewState = { id: viewId(-1 - i), pen: pen.id, kind: 'platform', cells: [], dve: 0 }
    const penFacts = facts.get(pen.id) ?? { pen: pen.id, cells: [], fenceCells: 0, gate: 0 as SiteCell, habitat: false, hungry: false, tunnel: false, deck: false, defect: false, watched: false }
    last += 1
    drafts.push({ view, pen, facts: penFacts, gap: 'fence', at: last, stretch: 1 })
  })
  const seenBySpecies = new Map<SpeciesId, number>()
  const plain = drafts.map((d) => {
    const n = seenBySpecies.get(d.pen.species) ?? 0
    seenBySpecies.set(d.pen.species, n + 1)
    const reveal = d.stretch >= BONUS.revealQuietCells
    return { d, novelty: novelty(n), reveal, thrill: product(momentFactors(park, d, novelty(n), reveal, false).thrillFactors) }
  })
  let finaleAt = plain.length - 1
  if (options.finale === 'best') {
    plain.forEach((m, i) => {
      if (m.thrill > (plain[finaleAt]?.thrill ?? -Infinity)) finaleAt = i
    })
  }
  const out: Moment[] = plain.map(({ d, novelty: nov, reveal }, order) => {
    const finale = order === finaleAt
    const { thrillFactors, fearFactors } = momentFactors(park, d, nov, reveal, finale)
    return {
      view: d.view.id,
      kind: d.view.kind,
      pen: d.pen.id,
      species: d.pen.species,
      order,
      gap: d.gap,
      reveal,
      finale,
      novelty: nov,
      thrill: product(thrillFactors),
      fear: product(fearFactors),
      thrillFactors,
      fearFactors,
    }
  })
  return { moments: out, lulls }
}

/**
 * r7: the demo moment, the seed act's one view of the demo pen, as a first moment with no reveal
 * and no finale. Null when there is no view that sees the pen.
 */
export function demoMoment(park: ParkState, risk: RiskRecord, options: Pick<MomentOptions, 'outsideGap'> = {}): Moment | null {
  const pen = park.pens[0]
  if (!pen) return null
  const ordered: ViewId[] = [...park.stops, ...park.views.map((v) => v.id)]
  const view = ordered.map((id) => park.views.find((v) => v.id === id)).find((v) => v !== undefined && v.pen === pen.id)
  const seen = view && gapOf(park, view)
  const facts = allPenFacts(park, risk).get(pen.id)
  if (!view || !seen || !facts) return null
  const gap = seen !== 'inside' && options.outsideGap !== undefined ? options.outsideGap : seen
  const first = novelty(0)
  const { thrillFactors, fearFactors } = momentFactors(park, { view, pen, facts, gap }, first, false, false)
  return {
    view: view.id,
    kind: view.kind,
    pen: pen.id,
    species: pen.species,
    order: 0,
    gap,
    reveal: false,
    finale: false,
    novelty: first,
    thrill: product(thrillFactors),
    fear: product(fearFactors),
    thrillFactors,
    fearFactors,
  }
}

/** The closest gap among moments of a pen set, or null if none is seen. */
export function closestGap(list: readonly Moment[], pens: ReadonlySet<PenId>): Gap | null {
  let best: Gap | null = null
  for (const m of list) if (pens.has(m.pen) && (best === null || GAP_ORDER.indexOf(m.gap) < GAP_ORDER.indexOf(best))) best = m.gap
  return best
}
