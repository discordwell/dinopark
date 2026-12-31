/** What a thing costs him at the least in the zoo, its ways with it (frontback/least.ts), for what its tile and its card say first. */
import { FB_SPECIES, MOVE, TUNNELS } from '../data/frontBack.ts'
import { act } from '../frontback/actions.ts'
import { palette, type PartId } from '../frontback/view.ts'
import type { LeastOf } from '../frontback/least.ts'
import { penById, sideOf, type FbPark } from '../frontback/park.ts'
import { choiceOf, costsIn } from '../frontback/serves.ts'
import { hasKeepers } from '../frontback/rules.ts'
import { richOf } from './bestTurn.ts'
import { fitCorners, heldAction, sideOfHeld, type Held } from './fbView.ts'

/** Of a tile of the palette, or of what is moved. */
export function placesOf(park: FbPark, of: PartId | { readonly moving: number }): LeastOf | null {
  const tile = typeof of === 'object' ? null : palette(park).find((p) => p.id === of)
  const held: Held | null = typeof of === 'object' ? { kind: 'moving', id: of.moving } : tile ? { kind: 'part', part: tile.part } : null
  if (!held) return null
  const rich = richOf(park), pen = held.kind === 'moving' ? penById(park, held.id) : undefined, species = pen?.species ?? (held.kind === 'part' && held.part.type === 'pen' ? held.part.species : null), id = held.kind === 'moving' ? held.id : park.nextId
  const chooses = TUNNELS.offered && hasKeepers(park)
  return {
    park: rich, side: sideOfHeld(rich, held), ownM: tile ? tile.priceM : MOVE.priceM, is: species ? { reach: FB_SPECIES[species].reach } : 'house',
    corners: (turn) => fitCorners(rich, held, turn),
    tries(corner, turn) {
      const a = heldAction(held, corner, turn)
      if (!chooses) { const out = act(rich, a); return out.ok ? [{ priceM: out.priceM, fed: true }] : [] }
      const { first, back } = choiceOf(species !== null, (s) => costsIn(rich, { ...a, ...s } as typeof a, id), true)
      return [first, back].flatMap((w) => (w ? [{ priceM: w.costs.priceM, fed: w.costs.fed }] : []))
    },
  }
}
