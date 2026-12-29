/** The words of the zoo's garden as it goes with him (R420): on the list of the closing year, the gardener's sentence, in the Garden on the island, and the town's picture of what it keeps. */
import { SCENERY, SCENERY_KINDS, type SceneryKind } from '../data/scenery.ts'
import { grows } from '../frontback/brought.ts'
import type { Brought } from '../frontback/park.ts'
import { INK_NAME, LOOK_NAME, PIECE_NAME } from './gardenWords.ts'

const and = (all: readonly string[]): string => all.join(', ').replace(/, ([^,]*)$/, ' and $1')
const MANY: Readonly<Partial<Record<SceneryKind, string>>> = { bench: 'Benches', lamp: 'Lamps', swing: 'Swings', seesaw: 'See-saws', sandpit: 'Sandpits', wall: 'Walls', stall: 'Stalls', fountain: 'Fountains', arch: 'Arches', roof: 'Roofs', easel: 'Easels', telescope: 'Telescopes', bandstand: 'Bandstands', kites: 'Kite meadows', phone: 'Phone booths', tap: 'Garden taps', shelter: 'Shelters', cycles: 'Bike racks', fireplace: 'Fireplaces' }

/** What tells one of a kind from another: its shape, its colour, both or neither. */
function sortOf({ kind, look, ink }: Pick<Brought, 'kind' | 'look' | 'ink'>): string {
  const { looks, inks } = SCENERY[kind]
  return [...(looks > 1 ? [LOOK_NAME[kind]?.[look] ?? ''] : []), ...(inks > 1 ? [INK_NAME[ink] ?? ''] : [])].filter(Boolean).join(', ')
}

/** The list of what goes with him, after the animals: a line for each kind, with how many there are where it is more than one. */
export function gardenRows(garden: readonly Brought[]): readonly { readonly kind: SceneryKind; readonly name: string; readonly says: string }[] {
  return SCENERY_KINDS.flatMap((kind) => {
    const of = garden.filter((b) => b.kind === kind), n = of.reduce((m, b) => m + b.n, 0)
    if (!n) return []
    return [{ kind, name: n > 1 ? MANY[kind] ?? PIECE_NAME[kind] : PIECE_NAME[kind], says: kind !== 'hedge' && grows(kind) ? and(of.map((b) => `${b.n} ${sortOf(b).toLowerCase()}`)) : n > 1 ? String(n) : '' }]
  })
}

/** In the Garden on the island, under a kind of which something came. */
export const BROUGHT = {
  asks: 'From your zoo, free',
  /** So many of one look and colour: "9 Blossom", "Beast, Blue". */
  sort: (b: Pick<Brought, 'kind' | 'look' | 'ink'>, n: number): string => `${n > 1 || !sortOf(b) ? `${n} ` : ''}${sortOf(b) || (n > 1 ? MANY[b.kind] ?? PIECE_NAME[b.kind] : PIECE_NAME[b.kind])}`,
  /** Taken up: no money, and nothing lost. */
  back: 'From your zoo: free to place again.',
} as const

/** What stands under the town's picture of the zoo he left. */
export const TOWN_KEEPS = 'Your old zoo is a town park now.'
