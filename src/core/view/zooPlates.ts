/** The two plates by the hand in the zoo (wayPlates.ts): those of the place the thing is held over, of the last one that had both, or, before he has pointed anywhere, of its best place, as on the island. */
import { lifted } from '../frontback/actions.ts'
import { penById, type FbPark, type Turn } from '../frontback/park.ts'
import { isFirst } from '../frontback/serves.ts'
import { heldThere, type HandFrame, type Held } from './fbView.ts'
import { goodSpot } from './goodSpot.ts'
import { platesHeld, platesOf, type PlatesAt, type WayPlate } from './wayPlates.ts'

interface Spot { readonly corner: number; readonly turn: Turn }
const platesIn = ({ choice, held }: Pick<HandFrame, 'choice' | 'held'>): readonly WayPlate[] => (choice ? platesOf(choice, isFirst(choice, held)) : [])

/** `hand`: where it is held over the ground now, or null; `was`: what this gave for the last picture. */
export function zooPlates(was: PlatesAt<Spot> | null, park: FbPark, held: Held | null, hand: HandFrame | null): PlatesAt<Spot> | null {
  if (!held || held.kind === 'stake') return null
  const here = hand && { corner: hand.corner, turn: hand.turn }, moving = held.kind === 'moving' ? penById(park, held.id) : undefined, species = held.kind === 'moving' ? moving?.species : held.part.type === 'pen' ? held.part.species : undefined
  return platesHeld<Spot>(was, held.kind === 'moving' ? `moving:${held.id}` : JSON.stringify(held.part), [park.kind, park.pens, held.said], here, (p) => platesIn(p === here ? hand! : heldThere(park, held, p.corner, p.turn)),
    () => (species ? goodSpot(moving ? lifted(park, moving.id) : park, species) : null))
}
