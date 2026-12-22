/**
 * What the scripted players do in a hatchery: they try a second pen of a kind, or a first, where the hand says a pair
 * will lay, and see to each young one as it is grown. Read by players.ts.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { HATCHERY, PEN, type HeartId } from '../data/areas.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { TURNS, cellOf } from '../frontback/park.ts'
import type { Rng } from '../rng.ts'
import { animalPriceM, areaAct, tryAct, type AreaAct, type Tried } from './acts.ts'
import { isHunter } from './hatchery.ts'
import type { Area, Isle } from './state.ts'
import { wishNow } from './wishes.ts'

type Ok = Extract<Tried, { ok: true }>
export interface Bred { readonly act: AreaAct; readonly worth: number; readonly tried: Ok }

/** What a laying pair is worth a day, in guests: its young in the yard, and what they fetch grown. */
export const pairWorth = (s: SpeciesId): number =>
  (FB_SPECIES[s].crowd / PEN.per) * HATCHERY.draw * (HATCHERY.growDays / HATCHERY.seasonDays) * 0.7 + (FB_SPECIES[s].priceM * HATCHERY.sellShare[isHunter(s) ? 'hunter' : 'grazer'] * 0.65) / HATCHERY.seasonDays / 0.36

/** What an act does to the pairs that lay in an area, in guests a day: a person does not stand a raptor before a nest. */
export function nestsWorth(t: Ok, id: HeartId): number {
  const sum = (r: Ok['after']): number => r.areas.find((a) => a.area.id === id)?.brood?.pairs.reduce((n, p) => n + (p.lays ? pairWorth(p.species) : 0), 0) ?? 0
  return sum(t.after) - sum(t.before)
}

/**
 * The best pen for the hatchery among the kinds it may keep: the second of a kind where the hand says the two will lay,
 * or the first where a second would find room in its sight, tried together as a person plans a pair. `byYard`: the nurse has
 * asked for one that calls to its young, so a place that sees the yard is worth more.
 */
export function nextPen(isle: Isle, area: Area, rng: Rng, tries: number, spare: number, kinds: readonly SpeciesId[] = Object.keys(FB_SPECIES) as SpeciesId[], byYard = false): Bred | null {
  const pens = area.site.pens
  const lays = (r: Ok['after']): number => r.areas.find((a) => a.area.id === area.id)!.brood!.pairs.reduce((n, p) => n + (p.lays ? pairWorth(p.species) : p.why === 'hungry' ? pairWorth(p.species) * 0.8 : 0), 0)
  const pen = (species: SpeciesId, corner: number): AreaAct => ({ do: 'site', area: area.id, action: { type: 'pen', species, corner, turn: TURNS[rng.int(4)]!, fence: 'wire' } })
  const have = (species: SpeciesId): number => pens.filter((p) => p.species === species).length
  // A mate for one that stands alone comes first; a new kind when no place would give it one.
  for (const n of [1, 0]) {
    let top: Bred | null = null
    for (const species of kinds) {
      if (animalPriceM(isle, species) > isle.cashM - spare || have(species) !== n) continue
      for (let i = 0, k = 0; i < tries && k < tries * 6; k++) {
        const x = rng.int(28), y = rng.int(18), act = pen(species, cellOf(x, y)), t = tryAct(isle, act)
        // Never at the price of a pair that lays: the mate it is meant for may be days away.
        if (!t.ok || lays(t.after) < lays(t.before) - 1e-9) continue
        i++
        // For the first of a kind, a few places for the second within its sight.
        let end: Ok | null = n === 0 ? null : t
        if (n === 0) for (let j = 0; j < 5; j++) {
          const u = tryAct({ ...t.isle, cashM: 1e4 }, pen(species, cellOf(x + rng.int(15) - 7, y + rng.int(15) - 7)))
          if (u.ok && (!end || lays(u.after) + u.after.wanted > lays(end.after) + end.after.wanted)) end = u
        }
        // Two that would not lay are one animal too many.
        if (!end || lays(end.after) <= lays(t.before)) continue
        const calls = byYard && end.after.areas.find((a) => a.area.id === area.id)!.brood!.parents.some((p) => p.seesYard && !pens.some((q) => q.id === p.pen)) ? 0.6 : 0
        const worth = (end.after.wanted - t.before.wanted + lays(end.after) - lays(t.before)) / (t.priceM + (end === t ? 0 : end.priceM) + 2) + calls
        if (!top || worth > top.worth) top = { act, worth, tried: t }
      }
    }
    if (top && top.worth > 0.1) return top
    // Short of the money for a mate it waits, sooner than begin another kind it cannot finish.
    if (n === 1 && kinds.some((s) => have(s) === 1 && animalPriceM(isle, s) > isle.cashM - spare)) return null
  }
  return null
}

/** A grown one stands in a pen where that brings guests enough, and is sold where it does not. */
export function seeOff(isle: Isle, area: Area, rng: Rng, tries: number): AreaAct | null {
  const wish = wishNow(isle, area.id)?.id
  // The nurse wants to see her yard full: nobody goes till it has been.
  if (wish === 'fullYard') return null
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
  // Four guests a day are worth what a small one fetches; a wish for one sent away settles it.
  return { do: 'young', area: area.id, key: y.key, to: most > (isHunter(y.species) ? 5 : 3) || (((area.brood?.away ?? 0) === 0 || wish === 'away') && most > 0) ? 'crate' : 'sell' }
}
