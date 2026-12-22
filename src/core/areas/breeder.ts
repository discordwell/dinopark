/**
 * What the scripted players do in a hatchery: they try a second pen of a kind, or a first, where the hand says a pair
 * will lay, and see to each young one as it is grown. Read by players.ts.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { HATCHERY, PEN } from '../data/areas.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { TURNS, cellOf } from '../frontback/park.ts'
import type { Rng } from '../rng.ts'
import { animalPriceM, areaAct, tryAct, type AreaAct, type Tried } from './acts.ts'
import { isHunter } from './hatchery.ts'
import type { Area, Isle } from './state.ts'

type Ok = Extract<Tried, { ok: true }>
export interface Bred { readonly act: AreaAct; readonly worth: number; readonly tried: Ok }

/** What a laying pair is worth a month, in guests: its young in the yard, and what they fetch grown. */
export const pairWorth = (s: SpeciesId): number =>
  (FB_SPECIES[s].crowd / PEN.per) * HATCHERY.draw * (HATCHERY.growDays / HATCHERY.seasonDays) * 0.7 + (FB_SPECIES[s].priceM * HATCHERY.sellShare * 0.6 * 30) / HATCHERY.seasonDays / 0.2

/**
 * The best pen for the hatchery among the kinds it may keep: worth its guests, the pairs it makes or spoils, and,
 * for a kind that stands alone, half a pair to come.
 */
export function nextPen(isle: Isle, area: Area, rng: Rng, tries: number, spare: number, kinds: readonly SpeciesId[] = Object.keys(FB_SPECIES) as SpeciesId[]): Bred | null {
  const brood = (i: Isle) => i.areas.find((a) => a.id === area.id)!
  const worthOf = (t: Ok): number => {
    const read = (r: Ok['after']) => r.areas.find((a) => a.area.id === area.id)!.brood!
    const lays = (r: Ok['after']): number => read(r).pairs.reduce((n, p) => n + (p.lays ? pairWorth(p.species) : 0), 0)
    const alone = (r: Ok['after']): number => (lays(r) > 0 && read(r).pairs.length >= HATCHERY.nests ? 0 : read(r).parents.filter((p) => p.mate === null && p.hunter === null).length)
    return t.wanted + lays(t.after) - lays(t.before) + (alone(t.after) > alone(t.before) ? 2 : 0)
  }
  let top: Bred | null = null
  const have = new Set(brood(isle).site.pens.map((p) => p.species))
  for (const species of kinds) {
    if (animalPriceM(isle, species) > isle.cashM - spare) continue
    const n = brood(isle).site.pens.filter((p) => p.species === species).length
    if (n >= 2 || (!have.has(species) && have.size >= HATCHERY.nests && [...have].some((s) => brood(isle).site.pens.filter((p) => p.species === s).length < 2))) continue
    for (let i = 0, k = 0; i < tries && k < tries * 6; k++) {
      const act: AreaAct = { do: 'site', area: area.id, action: { type: 'pen', species, corner: cellOf(rng.int(28), rng.int(18)), turn: TURNS[rng.int(4)]!, fence: 'wire' } }
      const t = tryAct(isle, act)
      if (!t.ok) continue
      i++
      const worth = worthOf(t) / (t.priceM + 2)
      if (!top || worth > top.worth) top = { act, worth, tried: t }
    }
  }
  return top && top.tried.wanted + 1 > 0 && top.worth > 0.1 ? top : null
}

/** A grown one stands in a pen where that brings guests enough, and is sold where it does not. */
export function seeOff(isle: Isle, area: Area, rng: Rng, tries: number): AreaAct | null {
  const y = area.brood?.young.find((q) => q.days >= HATCHERY.growDays)
  if (!y) return null
  const out = areaAct(isle, { do: 'young', area: area.id, key: y.key, to: 'crate' })
  if (!out.ok) return null
  const crate = out.isle.crates.at(-1)!.key
  let most = 0
  for (const to of isle.areas) for (let i = 0; i < tries; i++) {
    const t = tryAct(out.isle, { do: 'uncrate', area: to.id, crate, corner: cellOf(rng.int(28), rng.int(18)), turn: TURNS[rng.int(4)]! })
    if (t.ok) most = Math.max(most, t.wanted)
  }
  // Four guests a month are worth what a small one fetches; a wish for one sent away settles it.
  return { do: 'young', area: area.id, key: y.key, to: most > (isHunter(y.species) ? 5 : 3) || ((area.brood?.away ?? 0) === 0 && most > 1) ? 'crate' : 'sell' }
}
