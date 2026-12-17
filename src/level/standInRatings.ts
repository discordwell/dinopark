/**
 * Test support for unit `level`: a small stand-in for unit `ratings`' `ratePark` and `isBoltHole`,
 * used by src/level/level.test.ts only while those are still stubs (it falls back to this when the
 * real function throws NotImplemented). It computes just what the generator reads: the headline
 * (r34) and each moment's thrill (r20 to r26, table 3.2), which reproduces seat-a's thrill-seeker
 * table to 0.1. Every other number is left at zero. Delete it once `ratings` lands.
 */
import type { SiteCell } from '../contract/ids.ts'
import type { OpenPark, ParkState, RiskRecord } from '../contract/park.ts'
import type { Gap, Moment, Ratings } from '../contract/ratings.ts'
import { BONUS, PROXIMITY, SIGHT } from '../core/data/economy.ts'
import { FENCES } from '../core/data/parts.ts'
import { PLACEMENT } from '../core/data/regulation.ts'
import { SPECIES } from '../core/data/species.ts'
import { allPenFacts, gapBetween, walkCheck } from '../core/park/facts.ts'
import { penCells, penSide, straightCells } from '../core/park/footprint.ts'

const GAPS: readonly Gap[] = ['fence', 'near', 'far']

export function standInRatings(park: ParkState, risk: RiskRecord): Ratings {
  const facts = allPenFacts(park, risk)
  const check = walkCheck(park)
  const stops = check.ok ? check.stops : []
  const moments: Moment[] = []
  const seen = new Map<string, number>()
  let lastAt = 0
  stops.forEach((stop) => {
    const view = park.views.find((v) => v.id === stop.view)
    const pen = view && park.pens.find((p) => p.id === view.pen)
    const f = pen && facts.get(pen.id)
    if (!view || !pen || !f) return
    const spec = SPECIES[pen.species].builder
    let gap: Gap
    let ridge = false
    if (view.kind === 'glass') gap = 'inside'
    else {
      ridge = view.cells.some((c) => park.terrain[c] === 'ridge')
      const raw = gapBetween(view.cells, penCells(pen)) - 1 - (ridge ? SIGHT.ridgeGapBonus : 0)
      if (raw > SIGHT.maxGap) return
      gap = GAPS[Math.max(0, raw)] as Gap
    }
    // A glass tunnel's walk index is its middle cell's, as in seat-a's sim/ratings.mjs.
    const at = view.kind === 'glass' ? stop.at + Math.floor(view.cells.length / 2) : stop.at
    const n = seen.get(pen.species) ?? 0
    seen.set(pen.species, n + 1)
    const novelty = BONUS.novelty[Math.min(n, BONUS.novelty.length - 1)] ?? 1
    const reveal = at - lastAt >= BONUS.revealQuietCells
    lastAt = at
    const visibility = gap === 'inside' ? 1 : FENCES[pen.tier].visibility * (f.habitat ? BONUS.habitatVisibility : 1)
    const thrill =
      spec.awe *
      PROXIMITY[gap].thrill *
      visibility *
      novelty *
      (view.kind === 'deck' ? BONUS.deckThrill : 1) *
      (ridge ? BONUS.ridgeThrill : 1) *
      (f.hungry ? BONUS.hungryThrill : 1) *
      (f.inspected ? BONUS.sweetSpotThrill : 1) *
      (reveal ? BONUS.revealThrill : 1)
    moments.push({
      view: view.id,
      kind: view.kind,
      pen: pen.id,
      species: pen.species,
      order: moments.length,
      gap,
      reveal,
      finale: false,
      novelty,
      thrill,
      fear: 0,
      thrillFactors: [],
      fearFactors: [],
    })
  })
  const last = moments[moments.length - 1]
  if (last) moments[moments.length - 1] = { ...last, finale: true, thrill: last.thrill * BONUS.finaleThrill }
  const ranked = [...park.pens].sort(
    (a, b) => SPECIES[b.species].builder.menace - SPECIES[a.species].builder.menace || penSide(b) - penSide(a) || a.id - b.id,
  )
  const top = ranked[0]
  return {
    moments,
    lulls: [],
    thrill: moments.reduce((s, m) => s + m.thrill, 0),
    fear: 0,
    fearBand: 'right',
    fearFit: 1,
    guestQuote: '',
    appeal: 0,
    capacity: 0,
    guestsPerDay: 0,
    ticketDollars: 0,
    revenueM: 0,
    operatingCostM: 0,
    profitM: 0,
    headline: top ? { species: top.species, pen: top.id, closeness: 0 } : null,
    multiple: 0,
    valuationM: 0,
    breakdown: [],
  }
}

/** r40 */
export function standInBoltHole(park: OpenPark): boolean {
  return park.pens.every((pen) => penCells(pen).every((c: SiteCell) => straightCells(park.bunker, c) >= PLACEMENT.boltHoleCells))
}
