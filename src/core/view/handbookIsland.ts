/** What the handbook has from the day he is on the island (handbookSays.ts Stage): its own articles, breeding, and to the zoo's articles what is another way there. */
import { DEARER, HOLD, LATE, LOST, LOUD, NET, PEN, RANGE, RATING, RESORT, RIDE, RIDES_GIVE, ROAD, SETS, VOICE } from '../data/areas.ts'
import { LIKED } from '../areas/whyFew.ts'
import { BOARD, BREED, EGGS, LAB, MARKET, NURSERY } from '../data/breeding.ts'
import { COASTER_ANSWERS } from '../data/coaster.ts'
import { TEAM } from '../data/control.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { CLUTCH, TRAIT_DOES, statsOf } from '../data/genes.ts'
import { RIDE_SEES, RIDE_THRILL } from '../data/gondola.ts'
import { HATCHERY } from '../data/hatchery.ts'
import { HUNTER, PREY } from '../data/island.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { BREEDS_FROM, LAND_M, SEEN_BEFORE, SQUARES_MOST } from '../data/squares.ts'
import { GLASS_ANSWERS } from '../data/tunnel.ts'
import { LEAST_SIDE } from '../frontback/park.ts'
import { ANIMALS, andHalf, article, change, inWords, kinds, lines, millions, months, percent, points, r1, share, signed, table, type Stage } from './handbookSays.ts'

/** What guests think of each Safety, those beside each other that are the same as one. */
/** Safety by what it does to the guests; the band they like is one of them, as every hint has it. */
const liked = (i: number): boolean => i >= LIKED[0] && i <= LIKED[1]
export const HANDBOOK_ISLAND_SAFETY = RATING.comfort.reduce<{ from: number; to: number; is: number; most: number }[]>((all, is, i) => { const was = all.at(-1); if (was && (was.is === is || (liked(i) && liked(was.from)))) { was.to = i; was.is = Math.min(was.is, is); was.most = Math.max(was.most, is) } else all.push({ from: i, to: i, is, most: is }); return all }, [])
const meat = (s: 'velociraptor' | 'dilophosaurus' | 'tyrannosaurus'): string => millions(r1(HUNTER[s].killM * RANGE.killShare * 100) / 100)
const red = statsOf('triceratops', { brood: ['red', 'red'] }, false)
/** What one copy brings of what two do. */
const weak = (statsOf('triceratops', { marking: ['stripes', null] }, false).guests - 1) / (statsOf('triceratops', { marking: ['stripes', 'stripes'] }, false).guests - 1)
const T = TRAIT_DOES


const { roams } = RIDE_SEES, flies = COASTER_ANSWERS.pteranodon

const BREEDING = [
  article('breeding', 'Breeding',
    `Two animals of a kind lay eggs if they see each other (up to ${HATCHERY.sight} squares, no building, trees or rocks between), both are fed, and no predator of another kind sees them. Stegosaurus and triceratops need a zone of ${BREEDS_FROM.triceratops} plots, diplodocus and tyrannosaurus ${BREEDS_FROM.tyrannosaurus}.`,
    table(['', 'Pairs', 'Incubators', 'Babies'], ['Nursery', NURSERY.nests, NURSERY.lamps, NURSERY.room], ['Breeding zone', `1 for every ${SQUARES_MOST / HATCHERY.nests} plots`, HATCHERY.lamps, HATCHERY.room]),
    `A new pair lays after a month, then every ${HATCHERY.seasonDays} months. Eggs hatch after ${HATCHERY.hatchDays}, babies grow for ${HATCHERY.growDays}. Eggs you have not chosen from wait ${EGGS.waits === 1 ? 'a month' : `${EGGS.waits} months`} longer, then the nurse chooses. While the nursery is full, pairs wait.`,
    points(
      `A baby brings ${percent(HATCHERY.draw)} of a grown animal's guests, ${percent(HATCHERY.calls - 1)} more while a grown one of its kind sees the nursery from its pen.`,
      `The second of a breeding pair brings ${share(HATCHERY.couple)} of the first one's guests.`,
      `Grown-up babies sell for ${share(HATCHERY.sellShare.grazer)} their price, predators for ${percent(HATCHERY.sellShare.hunter)}, and ${share(1 - HATCHERY.sellLess)} less for each of the kind sold in the last ${HATCHERY.sellDays} months.`,
      '*Spare animals*: grown-up babies with no name or paint of yours that fit no order, design or breed.')),

  article('traits', 'Traits',
    table(['Full trait', 'Guests', 'Food', 'Escapes', 'Also'],
      ['Big', change(T.size.big.guests), change(T.size.big.food), change(T.size.big.out), ''],
      ['Small', change(T.size.small.guests), change(T.size.small.food), '', `smaller pen, but never under ${LEAST_SIDE} squares wide`],
      ['Pattern', change(T.marking.guests), '', '', ''],
      ['Larger crest, horns, frill, plates, ruff', change(T.crown.guests), '', change(T.crown.out), ''],
      ['Fierce', `predators ${change(T.temper.fierce.guests)}`, '', change(T.temper.fierce.out), 'cannot be ridden'],
      ['Gentle', change(T.temper.gentle.guests), '', change(T.temper.gentle.out), 'carries more riders'],
      ['Heavy', '', change(T.build.stout.food), '', `price ${change(T.build.stout.sells)}`],
      ['Lean', '', change(T.build.lean.food), '', `price ${change(T.build.lean.sells)}`],
      ['Red throat', '', change(T.brood.food), '', `${red.eggs} eggs instead of ${CLUTCH.eggs}, you keep ${red.keep} (pink: ${CLUTCH.keep})`],
      ['Glowing belly', change(T.glow.guests), '', '', 'only from a DNA sample']),
    `A weak trait gives ${share(weak)} of the guests and half of the rest.`,
    points(
      'A full trait comes from both parents, and every baby gets it at least weakly. A weak one comes from one parent, and half of the babies get it. Small and big together look average, but either can be passed on. The same goes for voice, temper and weight.',
      '1 egg in 4 for each of two traits makes 1 in 16 for both.',
      `A baby takes the color of its body from one parent, that of its back from the other, painted colors too. 1 egg in ${Math.round(1 / EGGS.luck)} has a trait neither parent has.`,
      `An animal brings as many guests as the first of its kind if no other in the zone has its two colors, or its full size, pattern, crest or belly. So do up to ${BREED.most} animals of a breed you named (${inWords(BREED.animals)} that share ${BREED.traits} traits).`)),

  article('lab-dealer-and-buyers', 'Lab, dealer and buyers',
    points(
      `The lab adds a trait to an egg, which then takes a month longer. A trait its kind never has costs ${millions(LAB.borrowM)} instead of ${millions(LAB.writeM)}. All but colors need a DNA sample, left by a baby that grows up with the full trait.`,
      `The dealer's animals change every ${MARKET.days} months, with random traits. For a fee he finds one with a trait its kind can have; it stays until you buy it.`,
      '*Buyers* pay for the traits on top of the price of the animal. Weak traits pay half. Animals you named, painted, designed or have a statue of are never offered.'),
    table(['Traits the buyer wants','Pays up to', 'For a predator'], ...BOARD.paysM.map((m, i) => [i + 1, millions(m), millions(r1(m * BOARD.hunter))]))),
] as const

const ISLAND = [
  article('guests-on-the-island', 'Guests on the island',
    `The smallest of three numbers counts: guests who want to come, rooms, plane seats. One guest here stands for ${PEN.per} of the zoo's: a gallimimus brings ${FB_SPECIES.gallimimus.crowd / PEN.per} and not ${FB_SPECIES.gallimimus.crowd}.`,
    table(['*Variety*: zones that show a kind', 'It brings'], ['First', percent(SEEN_BEFORE[0])], ['Second', percent(SEEN_BEFORE[1])], ['Third', percent(SEEN_BEFORE[2])], ['Later ones', percent(SEEN_BEFORE[3])]),
    table(['*Distance*: their hotel is', 'Guests who come'], ['In the same zone', percent(ROAD.share[0])], ['Up to 1 plot away', percent(ROAD.share[1])], ['2 or 3 plots away', percent(ROAD.share[2])], ['4 or 5 plots away', percent(ROAD.share[3])], ['Farther', percent(ROAD.share[4])]),
    points(
      `A popular ride there wins back up to ${share(RIDES_GIVE.knownMost)} of the guests lost to distance.`,
      'A hotel manager who looks after rooms and planes buys larger planes with your money. You can change this under Buildings.')),

  article('safety-of-a-zone', 'Safety of a zone',
    `A zone starts at ${RATING.base}.`,
    table(['', 'Safety'],
      ['First security station, second', RATING.station.map(signed).join(', ')], ['Command center', signed(RATING.control)],
      ['Each predator behind a wire fence', `${signed(RATING.wireHunter)}, at most ${signed(RATING.wireHunterMost)}`],
      ['Predators in a [field](#fields)', `${signed(RATING.loose)}, more than ${RATING.many}: ${signed(RATING.loose + RATING.manyLoose)}`]),
    table(['Safety', ...HANDBOOK_ISLAND_SAFETY.map(({ from, to }) => (from === to ? String(from) : `${from} to ${to}`))], ['Guests', ...HANDBOOK_ISLAND_SAFETY.map(({ is, most }) => (is === most ? percent(is) : `${percent(is).replace('%', '')} to ${percent(most)}`))])),

  article('hotels', 'Hotels',
    `A room costs ${millions(RESORT.roomM)}, and $${RESORT.viewM.toFixed(2)}M more for each different view, up to ${inWords(RESORT.viewsMost)}: water, a kind of animal, a herd or a ride within ${RESORT.viewCells} squares in front.`,
    table(['Too loud', 'With fewer free squares than', 'Rooms empty', 'Pens there bring'],
      ['Airstrip', LOUD.strip, percent(1 - LOUD.roomsLet), `${change(LOUD.penDraw - 1)} guests`], ['Hunting', LOUD.guns, percent(1 - LOUD.roomsLet), `${change(LOUD.penDraw - 1)} guests`], ['Animal with a deep voice', VOICE.cells, `up to ${percent(VOICE.empties)}`, '']),
    `An animal with a high voice counts as a view, with fewer than ${VOICE.cells} free squares between.`),

  article('fields', 'Fields',
    table(['Animal', 'Eats a month', 'Guests a month', 'Hunters pay'],
      [kinds('gallimimus'), `${PREY.gallimimus.weight} food`, PREY.gallimimus.draw, ''],
      [kinds('stegosaurus', 'triceratops'), `${PREY.triceratops.weight} food`, PREY.triceratops.draw, ''],
      [kinds('diplodocus'), `${PREY.diplodocus.weight} food`, PREY.diplodocus.draw, ''],
      [kinds('velociraptor'), `${HUNTER.velociraptor.n} gallimimus`, HUNTER.velociraptor.draw, meat('velociraptor')],
      [kinds('dilophosaurus'), `${HUNTER.dilophosaurus.n} gallimimus`, HUNTER.dilophosaurus.draw, meat('dilophosaurus')],
      [kinds('tyrannosaurus'), `${share(HUNTER.tyrannosaurus.n)} a large plant-eater`, HUNTER.tyrannosaurus.draw, meat('tyrannosaurus')]),
    table(['Ground', 'Food a square grows'], ['Meadow', RANGE.feeds.meadow], ['Plain', RANGE.feeds.plain], ['Shore', RANGE.feeds.shore], ['High land, forest', RANGE.feeds.high], ['Water in the field or beside its fence', change(RANGE.water - 1)]),
    points(
      'A herd stops breeding when the field is full. Half of the hungry predators starve each month.',
      `By jeep ${percent(RANGE.drive)} of these guests come to a field of ${RANGE.roomCells} squares, fewer to a smaller one, along the path ${percent(RANGE.look)}. Only ${RANGE.countMost} animals of a kind count.`,
      'A herd takes its looks and traits from the last two named animals of its kind that you released.',
      `*Hunters* shoot predators down to the number you keep, ${RANGE.huntersMost} a month at most. A field without jeeps beside it sends over the predators above its own limit.`)),

  article('riding-trails', 'Riding trails',
    `A trail of ${RIDE.full} squares brings ${RIDE.base} riders a month and ${RIDE.sight} more for each different sight, up to ${RIDE.sightsMost}: animals, a herd or water within ${RIDE.sightCells} squares, woods and rocks right beside it. Each crossing with a path costs ${percent(RIDE.crossing)}.`,
    `Animals within ${RIDE.reach} squares of a keeper yard carry riders. Gentle ones carry up to ${percent(RIDE.gentle)} more, fully fierce ones nobody.`,
    table(['Animal', 'Riders a month'], ...ANIMALS.flatMap((s) => (RIDE.saddles[s] ? [[kinds(s), RIDE.saddles[s]]] : [])))),

  article('pteranodons', 'Pteranodons',
    `Each needs ${NET.room} squares of net; ${NET.flyersMost} is the most per zone. Each brings ${NET.draw} guests, and ${NET.showDraw} more for each thing seen from a lookout: circling, hanging from rocks, diving into water, gliding under a net ${NET.glide} squares long, flying as a flock of ${NET.flock}.`,
    `Animals in pens under the net cannot escape, but bring ${share(NET.dark)} the guests.`),

  article('money-on-the-island', 'Money on the island',
    table(['*Lease*', 'Each month'], ['In any case', millions(HOLD.leaseM)], [`Of income between ${millions(HOLD.clearM)} and ${millions(HOLD.richM)}`, percent(HOLD.leaseShare)], ['Of all above', percent(HOLD.richShare)], ['Once you own the town', 'none']),
    table(['*Prices*: each one you have', 'The next costs more'], ['Animal of a kind', change(DEARER.animal)], ['Hotel', `+${millions(DEARER.resortM)}`], ['Plot', change(LAND_M.more)]),
    `An empty plot sells for ${share(LAND_M.back)}.`,
    'In the table of zones a thing *brings* what the island would earn less each month without it, rooms and all.'),
] as const
export type IslandArticle = (typeof BREEDING)[number]['id'] | (typeof ISLAND)[number]['id']

export const ISLAND_STAGE: Stage = {
  parts: [{ title: 'Animals', articles: BREEDING }, { title: 'The island', articles: ISLAND }],
  more: {
    'why-guests-come': lines('On the island animals with [breeds and rare looks](#traits) bring as many guests as the first of their kind.'),
    'how-far-guests-walk': lines("On the island guests start at the nearest hotel door or the zone's entrance."),
    garden: lines(`On the island feeder, pool, shade tree and scratching post bring no more guests. What somebody wants at a pen counts up to ${andHalf(SETS.byPenM / CELL_WORLD_METRES)} squares from its fence.`),
    gondolas: lines(
      table(['*View* on the island', 'From a low cable', 'From a high one'], ['Herd in a [field](#fields)', roams.herd.close, roams.herd.far], ['Predators in a field', roams.pack.close, roams.pack.far], ['Pteranodons', roams.flock.close, roams.flock.far]),
      `Glass floors: Thrill ${signed(RIDE_THRILL.cabin.glass)}.`,
      `Between zones a gondola brings ${percent(ROAD.line)} of guests, however far, and its cabins cost nothing to run.`),
    coasters: lines(table(['On the island', 'Thrill up to', 'In a tunnel', 'Trains a month it bears'], ['Pteranodon', r1(flies.worth + flies.aSquare * flies.squares), GLASS_ANSWERS.pteranodon.worth, Math.round(GLASS_ANSWERS.pteranodon.bears)]), 'Pteranodons give more the longer they fly along.'),
    goals: lines(`On the island a goal counts the guests there now. Short by less than ${percent(LATE.near)}, you have ${months(LATE.days)} more, and it pays ${percent(LATE.share)}.`),
    'keepers-and-hunger': lines(`On the island food comes from keeper yards only, and the vet costs ${millions(HOLD.vetM)}. Security stations and the command center are staff areas too.`),
    'when-animals-escape': lines('On the island too the first escape comes in any case, and nothing escapes in the month of a parade.'),
    'when-an-animal-is-loose': lines('On the island one truck always comes: from the command center or, by road, from the nearest zone with guards.', `Each security station in the zone sends one more, ${inWords(TEAM.most)} at most. With a station in hand you see how soon guards reach each pen.`),
    'after-an-escape': lines(`On the island a missing animal is seen after ${LOST.seenAfter.join(' or ')} months; once caught it goes back to its pen, or into a crate.`),
  },
}
