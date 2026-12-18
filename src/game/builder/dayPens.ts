/**
 * Unit `park-screens`. Astra's day pens (art/day-pens, brochure.md "Inside the fence") on the plan:
 * each pen's gate carries its painted plaque (the species in profile and the pen's number) and, while
 * no viewing point sees the animal, the closed-eye pennant; each feeding deck holds browse or a haunch
 * by its animal's diet; and stopped guests stand at a deck's rail. Drawn only, never part of the game.
 */
import { deckPlace } from '../../assets/looks/brochure/day-pen.ts'
import { penPlaque } from '../../assets/looks/brochure/exhibits.ts'
import type { EntityView, GuestView, PenPlan } from '../../contract/view.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { SPECIES } from '../../core/data/species.ts'
import { penNumber } from '../../core/view/builderView.ts'

type Pen = Pick<PenPlan, 'pen' | 'species' | 'x' | 'z' | 'span'> & { readonly unseen?: boolean }

/** How far a deck's facing may miss the middle of the pen it serves, in radians. */
const FACES = 1e-3

const angleBetween = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

/** The pen a deck looks into: its local +Z is turned to the pen's middle (builderView's facingToward). */
function penFaced(deck: EntityView, pens: readonly Pen[]): Pen | null {
  let best: { pen: Pen; d: number } | null = null
  for (const pen of pens) {
    const cx = pen.x + pen.span / 2
    const cz = pen.z + pen.span / 2
    if (angleBetween(Math.atan2(cx - deck.at.x, cz - deck.at.z), deck.facing) > FACES) continue
    const d = Math.hypot(cx - deck.at.x, cz - deck.at.z)
    if (!best || d < best.d) best = { pen, d }
  }
  return best?.pen ?? null
}

/**
 * The plan's entities with the day pens' variants: `pen:<id>:gate` gets its plaque, with the pennant
 * where `pennants` holds and the pen is unseen (none on demo day, none on paper); `platform.deck` gets
 * its food. Every key, place and clip is kept.
 */
export function dressPens(entities: readonly EntityView[], pens: readonly Pen[], pennants: boolean): EntityView[] {
  const byGate = new Map(pens.map((p) => [`pen:${p.pen}:gate`, p]))
  return entities.map((e) => {
    const gated = byGate.get(e.key)
    if (gated) return { ...e, variant: penPlaque(gated.species, penNumber(gated.pen), pennants && gated.unseen === true) }
    if (e.asset !== 'platform.deck') return e
    const pen = penFaced(e, pens)
    return { ...e, variant: pen ? PLAN_LOOK.deckFood[SPECIES[pen.species].builder.diet] : PLAN_LOOK.deckFood.pred }
  })
}

/** How many guests one deck holds at its rail (deckPlace's slots). */
const DECK_SLOTS = 4

/**
 * The guests, with up to four of those stopped at each deck's fence standing on the deck at its rail
 * instead: a stopped guest faces the viewing point from the walk cell beside it, so one cell on along
 * its facing is the deck's cell. The rest are as they were, in the same order.
 */
export function onDecks<G extends GuestView>(guests: readonly G[], entities: readonly EntityView[], cellMetres: number): (G & { readonly y?: number })[] {
  const decks = entities.filter((e) => e.asset === 'platform.deck')
  if (decks.length === 0) return [...guests]
  const filled = new Map<EntityView, number>()
  const cellOf = (v: number) => (Math.floor(v / cellMetres) + 0.5) * cellMetres
  return guests.map((g) => {
    if (g.clip === undefined) return g
    const x = cellOf(g.x) + Math.sin(g.facing) * cellMetres
    const z = cellOf(g.z) + Math.cos(g.facing) * cellMetres
    const deck = decks.find((d) => Math.abs(d.at.x - x) < cellMetres / 2 && Math.abs(d.at.z - z) < cellMetres / 2)
    const slot = deck ? (filled.get(deck) ?? 0) : DECK_SLOTS
    if (!deck || slot >= DECK_SLOTS) return g
    filled.set(deck, slot + 1)
    return { ...g, ...deckPlace(deck, slot as 0 | 1 | 2 | 3) }
  })
}
