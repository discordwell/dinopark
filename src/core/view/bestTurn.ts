/** Which way round what is in hand stands in the zoo (R312): the way that works best at the spot under the pointer, and the ground to light for it. */
import { FB_SPECIES } from '../data/frontBack.ts'
import { preview } from '../frontback/hand.ts'
import { bestWay, litGround, type Lit, type Way } from '../frontback/facing.ts'
import { TURNS, penById, xOf, yOf, type FbPark, type Turn } from '../frontback/park.ts'
import { STAR_ROUND } from '../frontback/rules.ts'
import { cornerAt, fitCorners, heldAction, heldCorner, sideOfHeld, towersOpened, viewsSpoiled, type Held } from './fbView.ts'

let last: { readonly of: FbPark; readonly rich: FbPark } | null = null
/** The park with money for anything: a place is as good when the purse is short. One value for as long as what stands is the same, so that what is worked out of it is kept. */
function richOf(park: FbPark): FbPark {
  if (last && last.of.kind === park.kind && last.of.pens === park.pens && last.of.round === park.round && last.of.bought === park.bought && last.of.sale === park.sale) return last.rich
  last = { of: park, rich: { ...park, cashM: 1e6 } }
  return last.rich
}

/** Every way round the held thing can stand at the spot nearest `cell` where it fits some way, as the hand would place it. */
export function waysHere(park: FbPark, held: Held, cell: number, gain: (before: FbPark, after: FbPark) => number): Way[] {
  const rich = richOf(park), want = cornerAt(cell, sideOfHeld(rich, held))
  const at = TURNS.flatMap((turn) => {
    const corner = heldCorner(rich, held, cell, turn)
    return fitCorners(rich, held, turn).includes(corner) ? [{ turn, corner, off: Math.max(Math.abs(xOf(corner) - xOf(want)), Math.abs(yOf(corner) - yOf(want))) }] : []
  })
  const near = Math.min(...at.map((a) => a.off)), id = held.kind === 'moving' ? held.id : park.nextId
  return at.filter((a) => a.off === near).flatMap(({ turn, corner }): Way[] => {
    const pr = preview(rich, heldAction(held, corner, turn))
    if (!pr.ok) return []
    const mine = pr.reading.pens.find((p) => p.pen.id === id)
    // A place that would open a tower turned one way is worth more than a few steps' walk.
    const opens = mine ? Math.min(1, towersOpened(rich, pr).length) : 0
    return [{ turn, fed: mine ? Number(mine.kept) : pr.feeds.length, clear: !mine || rich.round < STAR_ROUND.unspoilt || mine.spoiledBy.length === 0, spoils: viewsSpoiled(rich, pr, held.kind === 'moving' ? held.id : null).length, guests: gain(rich, pr.after) + 1000 * opens, priceM: pr.priceM }]
  })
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
    const reach = species && park.round >= STAR_ROUND.kept ? FB_SPECIES[species].reach : Infinity
    lit = litGround(rich, sideOfHeld(rich, held), reach, (t) => fitCorners(rich, held, t), turns)
    // What is not fed by keepers has no far ground.
    if (reach === Infinity) lit = { near: [...lit.near, ...lit.far], far: [] }
    of.set(key, lit)
  }
  return lit
}
