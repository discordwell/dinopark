/** Which way round what is in hand stands in the zoo (R312): the way that works best at the spot under the pointer, and the ground to light for it. */
import { FB_SPECIES } from '../data/frontBack.ts'
import { withLanesToCome } from '../frontback/actions.ts'
import { preview } from '../frontback/hand.ts'
import { viewsLost, worksBy } from '../frontback/laneOff.ts'
import { bestWay, litGround, type Lit, type Stand, type Way } from '../frontback/facing.ts'
import { TURNS, penById, squareCells, xOf, yOf, type FbPark, type Turn } from '../frontback/park.ts'
import { STAR_ROUND, hasKeepers } from '../frontback/rules.ts'
import { cornerAt, fitCorners, heldAction, heldCorner, sideOfHeld, towersOpened, viewsSpoiled, type Held } from './fbView.ts'

let last: { readonly of: FbPark; readonly rich: FbPark } | null = null
/** The park with money for anything: a place is as good when the purse is short. One value for as long as what stands is the same, so that what is worked out of it is kept. */
export function richOf(park: FbPark): FbPark {
  if (last && last.of.kind === park.kind && last.of.pens === park.pens && last.of.round === park.round && last.of.opened === park.opened && last.of.bought === park.bought && last.of.sale === park.sale) return last.rich
  last = { of: park, rich: { ...park, cashM: 1e6 } }
  return last.rich
}

/** How the hand would stand it with the pointer on `cell`, each of these ways round that fits as near to it as any. */
function standsAt(rich: FbPark, held: Held, cell: number, turns: readonly Turn[] = TURNS): Stand[] {
  const want = cornerAt(cell, sideOfHeld(rich, held))
  const at = turns.map((turn) => [heldCorner(rich, held, cell, turn), turn] as const).filter(([corner, turn]) => fitCorners(rich, held, turn).includes(corner))
  const off = (corner: number): number => Math.max(Math.abs(xOf(corner) - xOf(want)), Math.abs(yOf(corner) - yOf(want))), near = Math.min(...at.map(([c]) => off(c)))
  return at.filter(([c]) => off(c) === near)
}
/** $M a clear view may cost more than the cheapest way round, before a letter has asked for one: a walk right round a neighbour for $3.6M was no kindness. */
const EARLY_M = 1.5
/** What each of them comes to. */
export function waysHere(park: FbPark, held: Held, cell: number, gain: (before: FbPark, after: FbPark) => number): Way[] {
  const rich = richOf(park), id = held.kind === 'moving' ? held.id : park.nextId
  const ways = standsAt(rich, held, cell).flatMap(([corner, turn]): Way[] => {
    const pr = preview(rich, heldAction(held, corner, turn))
    if (!pr.ok) return []
    const mine = pr.reading.pens.find((p) => p.pen.id === id)
    // What its guests will see, the lanes to come with the keepers among it: three of a stranger's views were gone by the letter that first asked for them (day-2).
    const soon = withLanesToCome(pr.after), sees = mine ? worksBy(soon).get(id)! : []
    // A place that would open a tower turned one way is worth more than a few steps' walk.
    const opens = mine ? Math.min(1, towersOpened(rich, pr).length) : 0
    return [{ turn, fed: mine ? Number(mine.kept) : pr.feeds.length, clear: sees.length === 0, spoils: rich.round >= STAR_ROUND.unspoilt ? viewsSpoiled(rich, pr, held.kind === 'moving' ? held.id : null).length : viewsLost(withLanesToCome(rich), soon).length, guests: gain(rich, pr.after) + 1000 * opens, priceM: pr.priceM }]
  })
  if (rich.round >= STAR_ROUND.unspoilt) return ways
  const least = Math.min(...ways.map((w) => w.priceM))
  return ways.map((w) => (w.clear && w.priceM > least + EARLY_M ? { ...w, clear: false } : w))
}

/** The way the hand turns it there; the one it has where nothing fits. */
export const bestTurn = (park: FbPark, held: Held, cell: number, now: Turn, gain: (before: FbPark, after: FbPark) => number): Turn =>
  held.kind === 'stake' ? now : bestWay(waysHere(park, held, cell, gain), now)?.turn ?? now

const lits = new WeakMap<FbPark, Map<string, Lit>>()
/** The ground the held thing fits on, turned any way or this one: where keepers would feed it, and the rest. */
export function litFor(park: FbPark, held: Held, turns: readonly Turn[]): Lit {
  const rich = richOf(park), key = `${JSON.stringify(held)}:${turns.join()}`
  let of = lits.get(rich)
  if (!of) lits.set(rich, (of = new Map()))
  let lit = of.get(key)
  if (!lit) {
    const species = held.kind === 'part' ? (held.part.type === 'pen' ? held.part.species : null) : held.kind === 'moving' ? penById(park, held.id)?.species ?? null : null
    const fits = turns.flatMap((t) => fitCorners(rich, held, t)), side = sideOfHeld(rich, held)
    // What keepers do not feed has no dark ground.
    lit = species && hasKeepers(park) ? litGround(rich, side, FB_SPECIES[species].reach, fits, (cell) => standsAt(rich, held, cell, turns)) : { near: [...new Set(fits.flatMap((c) => squareCells(c, side) ?? []))], far: [] }
    of.set(key, lit)
  }
  return lit
}
