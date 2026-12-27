/** The words of the player's own scenery (R299 to R301): few and plain; the assistant's, or said of the thing in hand. */
import { SCENERY_DOES, type SceneryKind } from '../data/scenery.ts'
import { inARow } from './momentWords.ts'
import type { FbPiece } from '../frontback/park.ts'
import type { Screen } from '../frontback/screen.ts'

const count = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`

export const PIECE_NAME: Readonly<Record<SceneryKind, string>> = {
  flowers: 'Flowers', hedge: 'Hedge', trees: 'Trees', bench: 'Bench', lamp: 'Lamp', swing: 'Swing', seesaw: 'See-saw', sandpit: 'Sandpit', wall: 'Wall', stall: 'Stall', fountain: 'Fountain', arch: 'Arch',
  topiary: 'Topiary', statue: 'Statue', roof: 'Roof', rack: 'Rack', pool: 'Pool', shade: 'Shade', post: 'Post', stone: 'The stone',
}
/** Its styles, in the order they are drawn. */
export const LOOK_NAME: Readonly<Partial<Record<SceneryKind, readonly string[]>>> = {
  trees: ['Poplars', 'Palms', 'Blossom', 'Copper'], wall: ['Boards', 'Jungle', 'Beasts'], stall: ['Ices', 'Toys', 'Drinks'], fountain: ['Tiers', 'Beast'],
  arch: ['Bones', 'Flowers'], topiary: ['Stego', 'Trike', 'Galli', 'T. rex'], statue: ['Stone', 'Gold', 'Painted'], pool: ['Reeds', 'Rocks'],
  shade: ['Broad', 'Tall', 'Copper'], post: ['Trunk', 'Rock'],
}
export const INK_NAME = ['White', 'Gold', 'Red', 'Pink', 'Violet', 'Blue'] as const

export const TAKE_UP = 'Take up'
/** Over the tiles that stand inside a pen. */
export const IN_A_PEN = 'In a pen'
/** On the island, where they cost nothing (scenery.ts forLooks) and bring nobody but to a window: before one the animal at its pool is a second thing to look at (reading.ts lookedAt). */
export const FOR_LOOKS = {
  over: 'In a pen, and for a window', price: 'Free',
  window: (at: string, m: string): string => `Out of a window here: ${at}, ${m} a night more`,
  gold: 'On the gold a window has it in sight.',
} as const
export const PIECE_BUTTON = { wheel: 'Wheel', nearer: 'Nearer', turn: 'Turn', away: 'Put away', move: 'Move', take: (m: string): string => `Take up +${m}`, crate: 'Into a crate' } as const

/** Under the tiles, while something is in hand. */
export const DRAW_HINT = 'Drag to draw a row.'
export const FIELD_HINT = 'Drag to fill a field.'

/** What the thing in hand would do here. */
export const GARDEN_SAYS = {
  /** What came along from the zoo, or is only moved. */
  free: 'No charge',
  /** What the walk had of its own where this is laid; taken up again, it stands there as before. */
  makesWay: (things: string, many: boolean): string => `The ${things} there ${many ? 'make' : 'makes'} way for it.`,
  hides: (names: string): string => `Hides the works from the guests at ${names}.`,
  hidesSome: (names: string): string => `The guests at ${names} see less of the works. Go on.`,
  /** The gold spots, seen from the piece in hand: what they take, and for whom. */
  gold: (n: number, names: string): string => `On the gold, ${n} more would hide the works from the guests at ${names}.`,
  goldOther: (what: string, name: string): string => `Too low for ${name}’s guests. The gold wants ${what}.`,
  tooLow: (wall: boolean): string => `Too low for this. ${wall ? 'A painted wall or trees' : 'Trees'} would do.`,
  nothingWould: (name: string): string => `Nothing will hide the works from ${name}’s rail. Its pen has to move.`,
  seen: (names: string): string => `People see it on the way to ${names}.`,
  /** `of`: whose statue it is that stands there (day-5, D213: "though that statue is another animal's"). */
  seenAlready: (what: string, of?: string): string => (of ? `This walk has ${what} already, of ${of}. One more is for looks.` : `This walk has ${what} already.`),
  unseen: 'No walk goes by here.',
  /** Why nobody sees a thing worth seeing: too far from any walk, on one that leads to no animal, or behind something (zoo-1: "No walk goes by here", one step from the path, with a wood between). */
  tooFar: 'Too far from the walk: people see it from two squares.',
  leadsNowhere: 'This walk leads to no animal, so hardly anybody comes by.',
  behind: { trees: 'Trees stand between it and the walk.', building: 'A house stands between it and the walk.', ridge: 'Rock stands between it and the walk.', piece: 'Something of ours stands between it and the walk.' },
  looks: 'For looks. It brings nobody more.',
  /** Beside a lane or a yard the riders look down on: what is only high beside it hides nothing from them. */
  notFromAbove: (ride: string, roof: boolean): string => `It hides nothing from ${ride}: they look straight down on it.${roof ? ' A roof over it would.' : ''}`,
  /** A roof in hand off the squares its riders look down on, which are gold. */
  roofGold: (ride: string): string => `Over the gold it would hide the works from ${ride}.`,
  roofMore: (n: number, ride: string): string => `It hides a part of the works. ${n === 1 ? 'One more' : `${n} more`} beside it on the gold, and ${ride} does not see them.`,
  beds: (n: number): string => `${count(n, 'bed')} by this walk. ${SCENERY_DOES.gardenBeds} make a garden.`,
  garden: 'A garden: people sit down in it.',
  rests: (names: string): string => `A rest on the way to ${names}.`,
  tooSoon: 'Too near the gate. Nobody is tired yet.',
  sits: 'People who have walked a while sit down here.',
  /** R439: what children play on; and where none comes by. */
  plays: 'Families stop here, and stay an hour longer.',
  playFar: 'No child would see it from the walk.',
  passes: (n: number): string => `About ${n} a day come past.`,
  /** Everybody buys at one stall a visit. */
  soldTo: 'They have all been to a stall by then.',
  lit: (names: string): string => `The walk to ${names} is lit: people stay later.`,
  // In squares, since one lamp lights one to four of them: "10 more lamps" stood at ten after six (zoo-3).
  lamps: (name: string, lit: number, wants: number): string => `The walk to ${name}: ${lit} of its squares lit, and ${wants} make it a lit walk. The dark ones are gold.`,
  litTwice: 'A lamp lights these squares already.',
  closeBy: (name: string, does: string): string => `${name} will ${does} here, right at the rail.`,
  /** It stays in his hand: a second by the same rail brings nobody more. */
  hasOne: (name: string): string => `${name} has one at the rail already.`,
  farOff: (name: string, does: string): string => `${name} will ${does} here, a long way from the rail.`,
  /** Beside a ride: that its riders see it, that they would with a few beds more, and that people walk about in it when they come off. */
  ridersSee: (ride: string): string => `The riders of ${ride} see it.`,
  ridersWould: (ride: string): string => `Four beds together here, and the riders of ${ride} see a garden.`,
  afterRide: (ride: string): string => `People walk about here after ${ride}.`,
  fromRide:(ride: string, what: 'View' | 'Thrill', by: number): string => `From ${ride}: ${what} ${by > 0 ? '+' : '−'}${Math.abs(by).toFixed(1)}`,
} as const
/** What its animal does at each piece in a pen. */
export const COMES_TO = { rack: 'eat', pool: 'drink', shade: 'rest', post: 'scratch' } as const

export const PEN_HINT = (does: string): string => `Inside a pen. Where it stands is where the animal will ${does}.`

/** Why a piece cannot stand there. */

export const NOT_HERE: Readonly<Record<'off-site' | 'parcel-closed' | 'ground' | 'occupied' | 'way' | 'lane' | 'walk' | 'works' | 'pen' | 'taken', string>> = {
  'off-site': 'Off our land.', 'parcel-closed': 'This land is not ours yet.', ground: 'Not on water or rock.', occupied: 'Something stands here.', way: 'People walk here.', lane: 'The keepers drive here.',
  walk: 'It goes over a straight walk.', works: 'It goes over a lane or a yard.', pen: 'It goes inside a pen.', taken: 'Nothing of ours to take up here.',
}
export const NO_CASH = (needM: string, haveM: string): string => `${needM}, and we have ${haveM}.`

/** A piece clicked: what became of it today. */
export const PIECE_SAYS = {
  sat: (n: number): string => (n ? `${count(n, 'guest')} sat down here today.` : 'Nobody has sat here today.'),
  played: (n: number): string => (n ? `${count(n, 'child', 'children')} played here today.` : 'No child has been here today.'),
  bought: (n: number, m: string): string => (n ? `${count(n, 'guest')} bought something here today: ${m}.` : 'Nobody has bought anything today.'),
  looked: (n: number): string => (n ? `${count(n, 'guest')} stopped to look today.` : 'Nobody has stopped here today.'),
  hides: (names: string): string => `It hides the works from the guests at ${names}.`,
  statue: (name: string): string => `${name}, for good.`,
} as const

export const SCREENS: Readonly<Record<Screen, string>> = { hedge: 'a hedge', wall: 'a painted wall', trees: 'a row of trees' }
/** The assistant, once: the first time guests see the works, with what would hide them ringed on the palette: he said a hedge, and with one in hand it was too low and the gold wanted trees. */
export const HEDGE_FIRST = (pen: string, by: Screen): string => `From ${pen}’s rail they see our lanes and yards. ${SCREENS[by].charAt(0).toUpperCase()}${SCREENS[by].slice(1)} between would hide them.`
/** His need while a view is spoilt, after that. */
export const HEDGE_NEED = (pen: string, by: Screen): string => `Guests at ${pen}’s rail see the works, in red. Hide them behind ${SCREENS[by]}, or move the pen.`

/** The pen's own look, on its animal's card (R301). */
export const PEN_WORDS = {
  open: 'Its pen', fence: 'Fence', ground: 'Ground', plants: 'Plants', sign: 'Sign',
  // R350, 2026-12-24: the walk before it in the same look; its pieces, each of which can be chosen by hand.
  walk: 'And the walk to it', walkDoes: 'The roof, the paving, the lamps and the stands wear what the pen wears.', walkBack: 'Once more to take it back.',
  roof: 'Roof', paving: 'Paving', lamps: 'Lamps', stall: 'Stands', asPen: 'as the pen', asCome: 'as walks come',
} as const


/** The assistant, once each, on the morning a new kind comes to the garden (R309): what it is, and what it does here. `animal`: the one he has cared for most; `line`: a gondola goes over the park. */
export const SHED_SAYS: Readonly<Partial<Record<SceneryKind, (animal: string, line: boolean) => string>>> = {
  lamp: () => 'Lamps came this morning. People stay later where the walk is lit. They are in the Garden.',
  rack: () => 'A rack came, to stand in a pen. Where it stands is where the animal eats.',
  fountain: () => 'Somebody sent us a fountain. People like a walk better that goes by one.',
  stall: () => 'We can put stalls by the walks now. They sit down, and they pay.',
  swing: () => 'A swing came, with a see-saw and a sandpit. I have tried the swing. Somebody had to.',
  wall: () => 'Painted walls came. Those are high enough to hide a yard.',
  roof: (_, line) => (line ? 'From the gondola they look down on our lanes and yards. A roof with a garden on it came, to go over them.' : 'A roof with a garden on it came, to go over a lane or a yard.'),
  statue: (animal) => `There is a mason in town. He would do us a statue of ${animal}.`,
  arch: () => 'An arch came, to go over the walk. They will all want a picture under it.',
  topiary: () => 'The gardener has been at the hedges. One of them is a stegosaurus now.',
}
/** In place of a statue's price on the island, while one that came over with its animal has not been stood up (R329). */
export const CAME_ALONG = 'came along'
/** Over the names and at the pointer, once the statue in his hand stands (day-7, D361). */
export const STATUE_STANDS = 'It stands. Whose is the next?'
export const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)
/** One of his own pieces by name, with the words on its plate: "the statue of Sorrel (“He only wanted a ride”)". */
export const CALLED = (p: Pick<FbPiece, 'kind' | 'of' | 'plate' | 'names'>): string => `${p.names ? `the stone for ${inARow(p.names)}` : p.kind === 'statue' && p.of ? `the statue of ${p.of.name}` : `your ${PIECE_NAME[p.kind].toLowerCase()}`}${p.plate ? ` (“${p.plate}”)` : ''}`
/** What is built over and never lost (day-3, D75): before the click, after it, in the Garden and on the List. `n`: how many. */
export const CRATED = {
  will: (names: string, n: number): string => `${capital(names)} ${n > 1 ? 'go into crates. They' : 'goes into a crate. It'} can stand again for nothing.`,
  did: (names: string, n: number): string => `${capital(names)} ${n > 1 ? 'are in crates. They stand' : 'is in a crate. It stands'} again for nothing, wherever you like: look under Garden.`,
  tile: 'free',
  asks: 'Out of its crate, for nothing',
  fresh: 'a new one',
  listed: 'It waits in a crate, and stands again for nothing.',
  stand: 'Stand it up',
} as const
/** On a tile that came this morning. */
export const NEW = 'New'

/** What a guest says of something by the walk. */
export const PRETTY_SAYS: Readonly<Record<'fountain' | 'arch' | 'topiary' | 'garden', string>> = {
  fountain: 'I want to put my feet in it.', arch: 'Stand under it. I’ll take a picture.', topiary: 'Somebody cut that with scissors?', garden: 'It smells of summer here.',
}
export const STATUE_SAYS = (name: string): string => `Look, it’s ${name}!`
export const RESTING = 'Ah. My feet.'
/** R362: his own words on a plate, and how those who sit there or stop there read them out. */
export const PLATE = {
  ask: 'A plate on it: your words',
  /** Under his words where there are more of them than go on it: they stay in the field, and nothing is cut off them. */
  over: (n: number): string => `${count(n, 'letter')} too many for the plate.`,
  /** On the one the assistant speaks of, until it is clicked. */
  bare: 'Your words',
  reads: [(t) => `“${t}”`, (t) => `It says “${t}”.`, (t) => `Read this one: “${t}”`, (t) => `“${t}” Who wrote that?`] as readonly ((text: string) => string)[],
  /** The assistant, once, in an afternoon in which nobody asks for anything. */
  offer: (what: string): string => `A plate would go on ${what}, with your own words on it. It costs nothing. Click it, and write.`,
} as const
