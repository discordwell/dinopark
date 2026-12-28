/** The words of the zoo's garden as it goes with him (R420): on the list of the closing year, the gardener's sentence, in the Garden on the island, and the town's picture of what it keeps. */
import { SCENERY, SCENERY_KINDS, type SceneryKind } from '../data/scenery.ts'
import { grows } from '../frontback/brought.ts'
import type { Brought } from '../frontback/park.ts'
import { INK_NAME, LOOK_NAME, PIECE_NAME } from './gardenWords.ts'

const and = (all: readonly string[]): string => all.join(', ').replace(/, ([^,]*)$/, ' and $1')
const MANY: Readonly<Partial<Record<SceneryKind, string>>> = { bench: 'Benches', lamp: 'Lamps', swing: 'Swings', seesaw: 'See-saws', sandpit: 'Sandpits', wall: 'Walls', stall: 'Stalls', fountain: 'Fountains', arch: 'Arches', roof: 'Roofs', easel: 'Painters’ decks', telescope: 'Telescopes', bandstand: 'Bandstands', kites: 'Kite meadows', phone: 'Phone boxes', tap: 'Taps and beds', shelter: 'Shelters', cycles: 'Bicycle racks', fireplace: 'Fireplaces' }

/** What tells one of a kind from another: its shape, its colour, both or neither. */
function sortOf({ kind, look, ink }: Pick<Brought, 'kind' | 'look' | 'ink'>): string {
  const { looks, inks } = SCENERY[kind]
  return [...(looks > 1 ? [LOOK_NAME[kind]?.[look] ?? ''] : []), ...(inks > 1 ? [INK_NAME[ink] ?? ''] : [])].filter(Boolean).join(', ')
}

/** The list of what goes with him, after the animals: a line for each kind. */
export function gardenRows(garden: readonly Brought[]): readonly { readonly kind: SceneryKind; readonly name: string; readonly says: string }[] {
  return SCENERY_KINDS.flatMap((kind) => {
    const of = garden.filter((b) => b.kind === kind), n = of.reduce((m, b) => m + b.n, 0)
    if (!n) return []
    return [{ kind, name: n > 1 ? MANY[kind] ?? PIECE_NAME[kind] : PIECE_NAME[kind], says: kind === 'hedge' || !grows(kind) ? (grows(kind) ? `${n}, as cuttings` : n > 1 ? `${n}, in crates` : 'in a crate') : `${and(of.map((b) => `${b.n} ${sortOf(b).toLowerCase()}`))}, as cuttings` }]
  })
}

/** What grows, as somebody speaks of it. */
const TREES = ['the poplars', 'the palms', 'the blossom', 'the copper trees'] as const
const plantOf = (b: Pick<Brought, 'kind' | 'look'>): string => (b.kind === 'trees' ? TREES[b.look] ?? 'the trees' : b.kind === 'hedge' ? 'the hedge' : 'the flowers')

/** In the Garden on the island, under a kind of which something came. */
export const BROUGHT = {
  asks: 'Out of your garden at the zoo, for nothing',
  /** So many of one look and colour: "9 Blossom", "Beast, Blue". */
  sort: (b: Pick<Brought, 'kind' | 'look' | 'ink'>, n: number): string => `${n > 1 || !sortOf(b) ? `${n} ` : ''}${sortOf(b) || (n > 1 ? MANY[b.kind] ?? PIECE_NAME[b.kind] : PIECE_NAME[b.kind])}`,
  /** Taken up: no money, and nothing lost. */
  back: 'It came along from the zoo, and waits here.',
} as const

/** What stands under the town's picture of the zoo he left. `plant`: what he set most of there that is still there. */
export const townKeeps = (plant: Pick<Brought, 'kind' | 'look'> | null): string => `The town keeps your old zoo for a park${plant ? `, and waters ${plantOf(plant)}` : ''}.`
