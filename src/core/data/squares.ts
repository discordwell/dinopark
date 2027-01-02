/**
 * The island as squares (R449; notes/design/13-the-park-builder.md, "The land"): "the island should be grid squares, and you will want to combine them into zones. There will be minimum
 * space requirements for some of these" (the owner, 2026-12-27). Every number of the land, as data: how large the island is, what a square costs, what each kind of zone wants. Every
 * number a [guess] unless it says otherwise.
 *
 * A square is known by its place in the grid, row by row from the north-west: `y * GRID.w + x`.
 */
import type { AreaSpec, Kind } from './areas.ts'

export const GRID = { w: 12, h: 8 } as const
/** A square is so many of a site's cells to a side; metres: areas.ts SQUARE_M. */
export const SQUARE_CELLS = 10
/** A zone lies inside a block of so many squares: the site its cells are numbered in (frontBack.ts FB_SITE), whose north-west square is in its id. */
export const BLOCK = { w: 3, h: 2 } as const
export const SQUARES_MOST = BLOCK.w * BLOCK.h

/** The island's outline, a letter a square: `.` sea, `K` the lake, `T` the town, `L` the landing, which is given, `o` land for sale. */
export const OUTLINE = [
  '..oooooooo..',
  '.oooooooooo.',
  'ooooooooooo.',
  'LLLoooooooTT',
  'LLLooKKoooTT',
  'oooooKoooooo',
  '.oooooooooo.',
  '..oooooo....',
] as const
/** The road to the town's gate runs between these two, by column and row: one of them stays nobody's, or it ended at his fence (looked at, 2026-12-27). */
export const TOWN_ROAD = [[9, 3], [9, 4]] as const
export type SquareIs = 'sea' | 'lake' | 'town' | 'landing' | 'land'
const IS = { '.': 'sea', K: 'lake', T: 'town', L: 'landing', o: 'land' } as const satisfies Readonly<Record<string, SquareIs>>

export const squareAt = (x: number, y: number): number => (x < 0 || y < 0 || x >= GRID.w || y >= GRID.h ? -1 : y * GRID.w + x)
export const colOf = (q: number): number => q % GRID.w
export const rowOf = (q: number): number => Math.floor(q / GRID.w)
export const squareIs = (q: number): SquareIs => (q < 0 ? 'sea' : IS[OUTLINE[rowOf(q)]![colOf(q)] as keyof typeof IS])
export const SQUARES: readonly number[] = Array.from({ length: GRID.w * GRID.h }, (_, q) => q)

/** What a square's ground is: rock, wood, dry plain, meadow, the shore. */
export type SquareLand = Exclude<AreaSpec['land'], 'cliff'>
/**
 * How the seed draws it, taken over from the first island (notes/design/07 section 4: scrub and forest far out, grass toward the town, high land in the middle): from so many squares from the
 * town out, each ground up to its share of a draw, in order. `rim`: a square by the sea is shore this often. `rock`: so many patches of high land, of so many squares each, in these columns.
 * `alike`: this often a square has the ground of one beside it, so that woods and plains lie together.
 */
export const DRAWN = {
  byDistance: [
    { from: 6, grounds: [['plain', 0.42], ['forest', 0.72], ['meadow', 1]] },
    { from: 3, grounds: [['meadow', 0.52], ['forest', 0.8], ['plain', 1]] },
    { from: 0, grounds: [['meadow', 0.6], ['forest', 0.76], ['shore', 1]] },
  ] as readonly { readonly from: number; readonly grounds: readonly (readonly [SquareLand, number])[] }[],
  rim: 0.3,
  alike: 0.55,
  rock: { patches: [5, 3], columns: [2, 8] },
} as const
/** What lies on a square of each ground: woods, pools, and rocks a mast can stand on (NET) or a wall of them. From, to. */
export const LIES: Readonly<Record<SquareLand, { readonly woods: readonly [number, number]; readonly pools: readonly [number, number]; readonly rocks: readonly [number, number] }>> = {
  shore: { woods: [0, 1], pools: [0, 1], rocks: [0, 0] },
  meadow: { woods: [0, 1], pools: [0, 1], rocks: [0, 0] },
  plain: { woods: [0, 1], pools: [0, 1], rocks: [0, 1] },
  high: { woods: [0, 1], pools: [0, 1], rocks: [4, 5] },
  forest: { woods: [2, 3], pools: [0, 0], rocks: [0, 0] },
}

/**
 * What a square costs, $M, by how many squares it lies from the town: "it costs more as the areas become more inhabited" (the owner). `more`: this share more for each square he has bought.
 * An empty one goes back for `back` of what it costs. Until 2026-12-28 3, 5, 9, 16, 30 and 0.02: one who plays sensibly had fourteen zones by day 20, where he had had eight whole areas by
 * day 22 (tools/areas/land-table.ts). `more` is home/months' number: by its calendar he has his eighth about month 20 and his fourteenth about month 44.
 */
export const LAND_M = { from: [[7, 5], [5, 8], [3, 13], [2, 22], [1, 40]] as readonly (readonly [number, number])[], more: 0.1, back: 0.5 } as const

/** What he picks from: what the zone is for. The landing is given, and there is one. */
export type Use = 'zoo' | 'stables' | 'safari' | 'aviary' | 'hatchery' | 'resort'
export interface UseSpec {
  /** What a zone of it is called till he gives it a name: the first, and those after it with their number. */
  readonly name: string
  /** The fewest squares, and whether one of them has to be rock. */
  readonly least: number
  readonly rock?: true
  /** What the house that comes with it costs, $M. */
  readonly houseM: number
}
export const USE: Readonly<Record<Use, UseSpec>> = {
  zoo: { name: 'Zoo', least: 2, houseM: 6 },
  stables: { name: 'Stables', least: 2, houseM: 14 },
  safari: { name: 'Safari', least: 3, houseM: 20 },
  aviary: { name: 'Cliffs', least: 3, rock: true, houseM: 18 },
  hatchery: { name: 'Breeding', least: 2, houseM: 16 },
  resort: { name: 'Resort', least: 1, houseM: 12 },
}
export const USES = Object.keys(USE) as readonly Use[]
/** A kind by what he picked, and by the ground under it: a zoo on rock, in a wood, or on open land has another hall at night. */
export const kindFor = (use: Use, land: SquareLand): Kind => (use !== 'zoo' ? use : land === 'high' ? 'high' : land === 'forest' ? 'woods' : 'townroad')
export const useOf = (kind: Kind): Use | null => (kind === 'landing' ? null : kind === 'high' || kind === 'woods' || kind === 'townroad' ? 'zoo' : kind)

/**
 * "If you want to breed the big, valuable ones you'll need to allocate more space" (the owner): the squares a breeding zone wants before a kind lays in it. Kinds not named lay in any.
 */
export const BREEDS_FROM: Readonly<Record<string, number>> = { stegosaurus: 3, triceratops: 3, diplodocus: 6, tyrannosaurus: 6 }

/** A kind of animal draws in full in the first zone that shows it, then so much of it ("the game will tell you that visitors want variety", the owner). A breed of his own is a kind of its own. */
export const SEEN_BEFORE = [1, 0.7, 0.5, 0.35] as const
/** The letters a zone's name may have. */
export const ZONE_NAME = 14
