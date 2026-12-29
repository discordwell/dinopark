/**
 * Where another keepers' yard would have to stand for an animal to be fed where it is held (D314). day-7 bought a wood next door for a raptor to hide in, $6M, and read "Hungry here" in twelve
 * places of it and four ways round: "a chore for ten minutes, REGRET". That a yard in the wood would have fed it nobody said, neither beside the hand nor on the sign that sold the land.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { FB_BUILDING, FB_SPECIES } from '../data/frontBack.ts'
import { act } from '../frontback/actions.ts'
import { foodSteps } from '../frontback/facing.ts'
import { H, TURNS, W, cellOf, cheb, keepersAt, penById, plotOnOffer, sideOf, xOf, yOf, type FbPark, type Turn } from '../frontback/park.ts'
import { STAR_ROUND, fedFrom, stepsTo } from '../frontback/rules.ts'
import { richOf } from './bestTurn.ts'
import { heldAction, type HandFrame, type Held } from './fbView.ts'

export interface YardSpot { readonly corner: number; readonly turn: Turn; /** With its lane, $M. */ readonly priceM: number }
/** Squares off the pen's back it is looked for in, and how many places that take a yard are tried. */
const NEAR = 8, TRIED = 16

const kept = new WeakMap<FbPark['kind'], Map<string, YardSpot | null>>()
/** The nearest place that would do it; null where it is fed already, cannot stand there, or no yard near it would feed it. The purse is not asked. */
export function yardFor(park: FbPark, held: Held, corner: number, turn: Turn): YardSpot | null {
  if (held.kind === 'stake' || (held.kind === 'part' && held.part.type !== 'pen') || park.round < Math.max(STAR_ROUND.kept, FB_BUILDING.yard.round)) return null
  let all = kept.get(park.kind)
  if (!all) kept.set(park.kind, (all = new Map()))
  const key = `${JSON.stringify(held)}:${corner}:${turn}:${park.pens.length}:${park.round}`
  let out = all.get(key)
  if (out === undefined) all.set(key, (out = findYard(richOf(park), held, corner, turn)))
  return out
}
function findYard(rich: FbPark, held: Exclude<Held, { kind: 'stake' }>, corner: number, turn: Turn): YardSpot | null {
  const stood = act(rich, heldAction(held, corner, turn)), pen = stood.ok ? penById(stood.park, held.kind === 'moving' ? held.id : rich.nextId) : undefined
  if (!stood.ok || !pen) return null
  const back = keepersAt(pen), { reach } = FB_SPECIES[pen.species], fed = (p: FbPark): boolean => { const n = stepsTo(fedFrom(p), pen); return n >= 0 && n <= reach }, by = pen.tunnel ? 'tunnel' : 'back'
  if (back < 0 || fed(stood.park)) return null
  const near: number[] = []
  for (let y = Math.max(0, yOf(back) - NEAR); y <= Math.min(H - 1, yOf(back) + NEAR); y++) for (let x = Math.max(0, xOf(back) - NEAR); x <= Math.min(W - 1, xOf(back) + NEAR); x++) near.push(cellOf(x, y))
  let tried = 0
  for (const at of near.sort((a, b) => cheb(a, back) - cheb(b, back) || a - b)) for (const way of TURNS) {
    const yard = act(stood.park, { type: 'building', kind: 'yard', corner: at, turn: way, way: by })
    if (!yard.ok) continue
    if (fed(yard.park)) return { corner: at, turn: way, priceM: yard.priceM }
    if (++tried >= TRIED) return null
  }
  return null
}

let next: { readonly of: FbPark; readonly park: FbPark | null } | null = null
/** The zoo with the strip that is for sale his already, or null with none. */
function withLand(park: FbPark): FbPark | null {
  const rich = richOf(park)
  if (next?.of !== rich) { const out = plotOnOffer(park) ? act(rich, { type: 'land' }) : null; next = { of: rich, park: out?.ok ? { ...out.park, cashM: 1e6 } : null } }
  return next!.park
}
/** The same for what the hand holds where it is held, on land that is not his yet as well. */
export function yardForHand(park: FbPark, hand: Pick<HandFrame, 'held' | 'corner' | 'turn' | 'preview'>): YardSpot | null {
  const code = hand.preview.ok ? null : hand.preview.refusal.code, on = code === null || code === 'cash' ? park : code === 'parcel-closed' ? withLand(park) : null
  return on && yardFor(on, hand.held, hand.corner, hand.turn)
}

/**
 * Of these animals, which would find a place on the strip that is for sale and go hungry in every one of them, though a yard on it would feed them; before the land is paid for.
 */
export function hungryThere(park: FbPark, kinds: readonly SpeciesId[]): readonly SpeciesId[] {
  const plot = plotOnOffer(park), bought = withLand(park)
  if (!plot || !bought || park.round < Math.max(STAR_ROUND.kept, FB_BUILDING.yard.round)) return []
  return kinds.filter((species) => {
    const side = sideOf(species)
    let last: { readonly corner: number; readonly turn: Turn } | null = null
    // From the zoo's own side on: where one place feeds it, it is fed there.
    for (let x = Math.max(0, plot.x - side + 1); x < plot.x + plot.columns && x + side <= W; x++) for (let y = 0; y + side <= H; y++) for (const turn of TURNS) {
      const corner = cellOf(x, y), eats = (['tunnel', 'back'] as const).some((way) => { const n = foodSteps(bought, corner, side, turn, way); return n >= 0 && n <= FB_SPECIES[species].reach })
      if (!eats && last) continue
      if (!act(bought, { type: 'pen', species, corner, turn, fence: 'wire' }).ok) continue
      if (eats) return false
      last = { corner, turn }
    }
    return last !== null && findYard(bought, { kind: 'part', part: { type: 'pen', species, fence: 'wire' } }, last.corner, last.turn) !== null
  })
}
