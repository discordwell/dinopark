/**
 * Where in the running zoo what the assistant asks for is done: the ground the view goes to, the animal's card that opens
 * there, and the shelf the thing lies on. A click on his line leads there; a player looked a minute for ground that was off
 * the window, and another ten clicks for a thing with no shelf (day-1, isle-4b, 2026-12-23).
 */
import type { SpeciesId } from '../../contract/park.ts'
import { screenFor } from '../frontback/screen.ts'
import type { Need } from '../frontback/players.ts'
import { H, W, cellOf, penById, plotOnOffer, sideOf, squareCells, type FbPark } from '../frontback/park.ts'

export interface NeedAt { readonly cells: readonly number[]; readonly pen: number | null; readonly tab: 'animals' | 'garden' | null; /** What comes into the hand: one of this kind, or a keeper yard for this pen. */ readonly species?: SpeciesId; readonly yardFor?: number }

export function needAt(park: FbPark, need: Need): NeedAt | null {
  const penAt = (id: number, tab: NeedAt['tab'], card: boolean): NeedAt | null => { const p = penById(park, id); return p ? { cells: squareCells(p.corner, sideOf(p)) ?? [], pen: card ? id : null, tab } : null }
  switch (need.kind) {
    // The card has the button, or says what is wrong and has "Move".
    case 'path': case 'mend': case 'tower': return penAt(need.pen, null, true)
    case 'eye': return screenFor(park, need.pen) ? penAt(need.pen, 'garden', false) : penAt(need.pen, null, true)
    case 'bowl': { const at = penAt(need.pen, 'animals', false); return at && { ...at, yardFor: need.pen } }
    case 'animal': return { cells: [], pen: null, tab: 'animals', species: need.species }
    // The sign stands in the middle of the strip next door.
    case 'land': case 'no-room': {
      const plot = plotOnOffer(park)
      return plot ? { cells: [cellOf(Math.min(W - 1, plot.x + (plot.columns >> 1)), H >> 1)], pen: null, tab: null } : null
    }
    case 'section': case 'save': case 'open': return null
  }
}
