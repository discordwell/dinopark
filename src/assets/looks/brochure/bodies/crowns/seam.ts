/**
 * The five crowns (docs/design/11 section 4) as a kind that has none by nature grows them: which hand draws them, and where
 * they are cut in. A crown is cut into a piece the body has already, so it moves with it and costs no draw call.
 */
import type { SpeciesId } from '../../../../../contract/park.ts'
import type { Crown, Look as Traits } from '../../../../../core/data/genes.ts'
import type { Cut } from '../../ink.ts'

/** 1: one copy, a small one. 2: two copies, a great one. */
export type Copies = 1 | 2

export interface CrownHand {
  /** On the head: `m` is the kind's head piece, in the head's own space (its `head` cut in assets/animal.*.ts, or `face` in runners.ts). */
  head(m: Cut, kind: SpeciesId, what: 'crest' | 'horns' | 'frill', n: Copies): void
  /** Down the back: `trunk` and `tail` are those pieces, each in its own space. */
  plates(trunk: Cut, tail: Cut, kind: SpeciesId, n: Copies): void
  /** Round the neck: `m` is the piece the neck is part of: the neck of a plant-eater, the trunk of a hunter. */
  ruff(m: Cut, kind: SpeciesId, n: Copies): void
}

/** What a kind has by nature and its own file makes larger. */
const OWN: Partial<Record<SpeciesId, readonly Crown[]>> = {
  triceratops: ['frill', 'horns'], stegosaurus: ['plates'], dilophosaurus: ['crest', 'frill'], velociraptor: ['crest'], tyrannosaurus: ['horns'],
}
export const ownCrown = (kind: SpeciesId, what: Crown): boolean => OWN[kind]?.includes(what) ?? false
/** How many copies it has of a crown its kind has by nature: 0 the usual size. */
export const taller = (t: Traits | undefined, what: Crown): 0 | 1 | 2 => t?.crowns.find((c) => c.what === what)?.n ?? 0

export function grow(hand: CrownHand, t: Traits | undefined, kind: SpeciesId, on: { readonly head: Cut; readonly neck: Cut; readonly trunk: Cut; readonly tail: Cut }): void {
  for (const { what, n } of t?.crowns ?? []) {
    if (ownCrown(kind, what)) continue
    if (what === 'plates') hand.plates(on.trunk, on.tail, kind, n)
    else if (what === 'ruff') hand.ruff(on.neck, kind, n)
    else hand.head(on.head, kind, what, n)
  }
}
