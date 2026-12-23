/** The words of the player's own scenery (R299 to R301): few and plain; the assistant's, or said of the thing in hand. */
import { SCENERY_DOES, type SceneryKind } from '../data/scenery.ts'

const count = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`

export const PIECE_NAME: Readonly<Record<SceneryKind, string>> = {
  flowers: 'Flowers', hedge: 'Hedge', trees: 'Trees', bench: 'Bench', lamp: 'Lamp', wall: 'Wall', stall: 'Stall', fountain: 'Fountain', arch: 'Arch',
  topiary: 'Topiary', statue: 'Statue', roof: 'Roof', rack: 'Rack', pool: 'Pool', shade: 'Shade', post: 'Post',
}
/** Its styles, in the order they are drawn. */
export const LOOK_NAME: Readonly<Partial<Record<SceneryKind, readonly string[]>>> = {
  trees: ['Poplars', 'Palms', 'Blossom', 'Copper'], wall: ['Boards', 'Jungle', 'Beasts'], stall: ['Ices', 'Toys', 'Drinks'], fountain: ['Tiers', 'Beast'],
  arch: ['Bones', 'Flowers'], topiary: ['Stego', 'Trike', 'Galli', 'T. rex'], statue: ['Stone', 'Gold', 'Painted'], pool: ['Reeds', 'Rocks'],
  shade: ['Broad', 'Tall', 'Broad', 'Copper'], post: ['Trunk', 'Rock'],
}
export const INK_NAME = ['White', 'Gold', 'Red', 'Pink', 'Violet', 'Blue'] as const

export const TAKE_UP = 'Take up'
/** Over the tiles that stand inside a pen. */
export const IN_A_PEN = 'In a pen'
export const PIECE_BUTTON = { turn: 'Turn', move: 'Move', take: (m: string): string => `Take up +${m}` } as const

/** Under the tiles, while something is in hand. */
export const DRAW_HINT = 'Drag to draw a row.'
export const FIELD_HINT = 'Drag to fill a field.'

/** What the thing in hand would do here. */
export const GARDEN_SAYS = {
  hides: (names: string): string => `Hides the works from the guests at ${names}.`,
  hidesSome: (names: string): string => `The guests at ${names} see less of the works. Go on.`,
  tooLow: 'Too low for this. A painted wall or trees would do.',
  nothingWould: (name: string): string => `Nothing will hide the works from ${name}’s rail. Its pen has to move.`,
  seen: (names: string): string => `People see it on the way to ${names}.`,
  seenAlready: (what: string): string => `This walk has ${what} already.`,
  unseen: 'No walk goes by here.',
  beds: (n: number): string => `${count(n, 'bed')} by this walk. ${SCENERY_DOES.gardenBeds} make a garden.`,
  garden: 'A garden: people sit down in it.',
  rests: (names: string): string => `A rest on the way to ${names}.`,
  tooSoon: 'Too near the gate. Nobody is tired yet.',
  sits: 'People who have walked a while sit down here.',
  passes: (n: number): string => `About ${n} a day come past.`,
  lit: (names: string): string => `The walk to ${names} is lit: people stay later.`,
  lamps: (n: number, name: string): string => `${count(n, 'more lamp')} would light the walk to ${name}.`,
  closeBy: (name: string, does: string): string => `${name} will ${does} here, right at the rail.`,
  farOff: (name: string, does: string): string => `${name} will ${does} here, a long way from the rail.`,
} as const
/** What its animal does at each piece in a pen. */
export const COMES_TO = { rack: 'eat', pool: 'drink', shade: 'rest', post: 'scratch' } as const

/** Why a piece cannot stand there. */
export const NOT_HERE: Readonly<Record<'off-site' | 'parcel-closed' | 'ground' | 'occupied' | 'way' | 'walk' | 'works' | 'pen' | 'taken', string>> = {
  'off-site': 'Off our land.', 'parcel-closed': 'This land is not ours yet.', ground: 'Not on water or rock.', occupied: 'Something stands here.', way: 'People walk here.',
  walk: 'It goes over a straight walk.', works: 'It goes over a lane or a yard.', pen: 'It goes inside a pen.', taken: 'Nothing of ours to take up here.',
}
export const NO_CASH = (needM: string, haveM: string): string => `${needM}, and we have ${haveM}.`

/** A piece clicked: what became of it today. */
export const PIECE_SAYS = {
  sat: (n: number): string => (n ? `${count(n, 'guest')} sat down here today.` : 'Nobody has sat here today.'),
  bought: (n: number): string => (n ? `${count(n, 'guest')} bought something here today.` : 'Nobody has bought anything today.'),
  looked: (n: number): string => (n ? `${count(n, 'guest')} stopped to look today.` : 'Nobody has stopped here today.'),
  hides: (names: string): string => `It hides the works from the guests at ${names}.`,
  statue: (name: string): string => `${name}, for good.`,
} as const

/** The assistant, once: the first time guests see the works, with the hedge ringed on the palette. */
export const HEDGE_FIRST = (pen: string): string => `From ${pen}’s rail they see our lanes and yards. A hedge between would hide them.`
/** His need while a view is spoilt, after that. */
export const HEDGE_NEED = (pen: string): string => `Guests at ${pen}’s rail can see the works. Hide them behind a hedge, or move the pen.`

/** The pen's own look, on its animal's card (R301). */
export const PEN_WORDS = { open: 'Its pen', fence: 'Fence', ground: 'Ground', plants: 'Plants', sign: 'Sign' } as const

/** The assistant in the closing year, once, while there is no statue yet: money without a use, and goodbye. */
export const STATUE_FIRST = (name: string): string => `We will not be here long. A statue of ${name} would be, and they would come to see it.`

/** What a guest says of something by the walk. */
export const PRETTY_SAYS: Readonly<Record<'fountain' | 'arch' | 'topiary' | 'garden', string>> = {
  fountain: 'I want to put my feet in it.', arch: 'Stand under it. I’ll take a picture.', topiary: 'Somebody cut that with scissors?', garden: 'It smells of summer here.',
}
export const STATUE_SAYS = (name: string): string => `Look, it’s ${name}!`
export const RESTING = 'Ah. My feet.'
