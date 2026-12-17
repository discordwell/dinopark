/** Unit `ops`. Rule 47 and table 3.4: a pen's chance to breach in a day. */
import type { PenId } from '../../contract/ids.ts'
import type { ParkState, RiskRecord } from '../../contract/park.ts'
import type { Factor } from '../../contract/ratings.ts'
import { SMALL_BREACH } from '../data/operations.ts'
import { SPECIES } from '../data/species.ts'
import { penFacts } from '../park/facts.ts'

/** The rule every term of the breach chance belongs to: r47 adds up rules 14 to 17 and 21. */
const RULE = 47

/** Points a day (percent) with each term named: menace behind the fence (R94), hungry, deck, defect, habitat, tunnel; never below the floor. */
export function breachPoints(park: ParkState, risk: RiskRecord, pen: PenId): { readonly points: number; readonly factors: readonly Factor[] } {
  const state = park.pens.find((p) => p.id === pen)
  if (!state) throw new Error(`breachPoints: no pen ${pen}`)
  const facts = penFacts(park, risk, state)
  const menace = SPECIES[state.species].builder.menace
  const term = (label: string, value: number): Factor => ({ label, op: 'plus', value, rule: RULE })
  // R94: the red bar behind its fence.
  const factors: Factor[] = [term('Menace against fence', SMALL_BREACH.perMenace * menace * (SMALL_BREACH.fence[state.tier] ?? 1))]
  if (facts.hungry) factors.push(term('Hungry', SMALL_BREACH.hungry))
  if (facts.deck) factors.push(term('Feeding deck', SMALL_BREACH.deck))
  if (facts.defect) factors.push(term('Hidden defect', SMALL_BREACH.defect))
  if (facts.habitat) factors.push(term('Habitat', SMALL_BREACH.habitat))
  if (facts.tunnel) factors.push(term('Keeper tunnel', SMALL_BREACH.keeperTunnel))
  const sum = factors.reduce((s, f) => s + f.value, 0)
  return { points: Math.max(SMALL_BREACH.floor, sum), factors }
}
