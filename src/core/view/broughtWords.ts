/** The words of the zoo's garden as it goes with him (R420): on the list of the closing year, the gardener's sentence, in the Garden on the island, and the town's picture of what it keeps. */
import { SCENERY, SCENERY_KINDS, type SceneryKind } from '../data/scenery.ts'
import { grows } from '../frontback/brought.ts'
import type { Brought } from '../frontback/park.ts'
import { INK_NAME, LOOK_NAME, PIECE_NAME, capital } from './gardenWords.ts'

const and = (all: readonly string[]): string => all.join(', ').replace(/, ([^,]*)$/, ' and $1')
const MANY: Readonly<Partial<Record<SceneryKind, string>>> = { bench: 'Benches', lamp: 'Lamps', wall: 'Walls', stall: 'Stalls', fountain: 'Fountains', arch: 'Arches', roof: 'Roofs' }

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

/** What grows, as somebody speaks of it; and whether that is more than one. */
const TREES = [['the poplars', true], ['the palms', true], ['the blossom', false], ['the copper trees', true]] as const
function plantOf(b: Brought): readonly [string, boolean] {
  return b.kind === 'trees' ? TREES[b.look] ?? ['the trees', true] : b.kind === 'hedge' ? ['the hedge', false] : ['the flowers', true]
}
const growing = (garden: readonly Brought[]): readonly Brought[] => garden.filter((b) => grows(b.kind))
/** The gardener, once, on the day of the Ministry's news: what grows is not left behind. Null where nothing does. The most of it is the first line (frontback/brought.ts). */
export function gardenerSays(garden: readonly Brought[]): string | null {
  const [first, ...rest] = growing(garden)
  if (!first) return null
  const [plant, more] = plantOf(first), one = rest.every((b) => plantOf(b)[0] === plant)
  return `The gardener: “${one ? `I have taken cuttings of ${plant}. ${more ? 'They' : 'It'} will not know the difference.` : `I have taken cuttings of all of it, ${plant} first. It will not know the difference.`}”`
}

/** In the Garden on the island, under a kind of which something came. */
export const BROUGHT = {
  asks: 'Out of your garden at the zoo, for nothing',
  /** So many of one look and colour: "9 Blossom", "Beast, Blue". */
  sort: (b: Pick<Brought, 'kind' | 'look' | 'ink'>, n: number): string => `${n > 1 || !sortOf(b) ? `${n} ` : ''}${sortOf(b) || (n > 1 ? MANY[b.kind] ?? PIECE_NAME[b.kind] : PIECE_NAME[b.kind])}`,
  /** Taken up: no money, and nothing lost. */
  back: 'It came along from the zoo. It waits here till you set it out again.',
} as const

/** What stands under the town's picture of the zoo he left. `plant`: what he set most of there that is still there; `couple`: the animal whose old sign two people have over their door, who write in the town's place. */
export function townKeeps(plant: Pick<Brought, 'kind' | 'look' | 'ink'> | null, couple: string | null): string {
  const does = plant ? `Somebody waters ${plantOf({ key: 0, turn: 'south', n: 1, ...plant })[0]}.` : 'Somebody sweeps the walks.'
  return couple ? `The two with ${couple}’s old sign write: “We walk there on Sundays. The town keeps it. ${does}”` : `The town keeps your old zoo for a park. ${does}`
}
/** What the assistant says as the picture comes. */
export const TOWN_WRITES = (couple: string | null): string => capital(couple ? 'a picture came with the post, from the two with your old sign.' : 'a picture came with the post, from the town.')
