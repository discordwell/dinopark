/**
 * The handbook: how the zoo and the island work, for whoever wants to read it (the owner, 2026-12-28: "It's a videogame; you generally want to have fewer words or put them into, like, a
 * mechanics wiki for those who want to read"). It is opened from the menu, and at one article from the "?" of a window (src/game/front/handbook.ts); nobody meets it unasked, so its words are
 * not counted with those by day (tools/dayWords.ts).
 *
 * Every number is taken from the table the rules read, and never written down here a second time: handbook.test.ts fails on a digit that stands by itself. How a number is said, and what the
 * marks in a text mean: handbookSays.ts. What belongs to a part of the game he has not come to is not here and not hinted at: it is handbookNight.ts's, which only the island hands on, and
 * only once he has been through it.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { DEARER, HOLD, LATE, LOST, LOUD, NET, PEN, RANGE, RATING, RESORT, RIDE, RIDES_GIVE, ROAD, SETS, VOICE } from '../data/areas.ts'
import { MANEATER, TOLD, UNREST, WEIGHT } from '../data/breaks.ts'
import { BOARD, BREED, EGGS, LAB, MARKET, NURSERY } from '../data/breeding.ts'
import { COASTER_ANSWER, COASTER_ANSWERS, COASTER_DRAW, COASTER_THRILL } from '../data/coaster.ts'
import { GUNS, HUNT, LASTS, TEAM, TYRANT, WILD } from '../data/control.ts'
import { BRIDGE, FB_BUILDING, FB_FENCE, FB_SPECIES, LAND, NEAR_MISS, NOVELTY, ROUNDS, SCENE_SPECIES, STARS, STAR_SHARE, TAGS, TOWER, type Tag } from '../data/frontBack.ts'
import { CLUTCH, TRAIT_DOES, statsOf } from '../data/genes.ts'
import { LINE_CARRIES, LINE_DRAW, RIDE_SEES, RIDE_THRILL } from '../data/gondola.ts'
import { HATCHERY } from '../data/hatchery.ts'
import { HUNTER, PREY } from '../data/island.ts'
import { LAST_DAY, RUN_CLOSING, RUN_DRAW, RUN_EVENING, RUN_GUESTS, RUN_KEEPERS, RUN_MENDS, RUN_MISSED, RUN_MONEY, RUN_ROUNDS } from '../data/running.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { SCENERY_DOES } from '../data/scenery.ts'
import { BREEDS_FROM, LAND_M, SEEN_BEFORE, SQUARES_MOST } from '../data/squares.ts'
import { LANDING } from '../data/theMove.ts'
import { GLASS_ANSWERS, GLASS_TIRES } from '../data/tunnel.ts'
import { LEAST_SIDE } from '../frontback/park.ts'
import { STAR_ROUND } from '../frontback/rules.ts'
import { reachShare } from '../running/sights.ts'
import { andHalf, article, change, count, halves, inWords, kinds, millions, percent, points, r1, share, signed, table, thousands, times } from './handbookSays.ts'

/** From the quietest to the largest predator, as its tables have them. */
const ANIMALS = ['gallimimus', 'stegosaurus', 'triceratops', 'diplodocus', 'dilophosaurus', 'velociraptor', 'tyrannosaurus'] as const satisfies readonly SpeciesId[]
const NTH = ['First', 'Second', 'Third', 'Fourth', 'Fifth'] as const
const last = (of: readonly number[]): number => of.indexOf(Math.max(...of))

// ---------------------------------------------------------------- the zoo

/** What animals of one tower share, and only where as many kinds have it as a tower needs: two are colossal. */
const THEME: Readonly<Record<Tag, readonly [one: string, many: string]>> = { hunter: ['predator', 'predators'], grazer: ['plant-eater', 'plant-eaters'], jurassic: ['Jurassic', 'Jurassic'], cretaceous: ['Cretaceous', 'Cretaceous'], large: ['large', 'large'], colossal: ['colossal', 'colossal'] }
const themes = (['hunter', 'grazer', 'jurassic', 'cretaceous', 'large', 'colossal'] as const satisfies readonly (typeof TAGS)[number][]).filter((t) => ANIMALS.filter((s) => FB_SPECIES[s].tags.includes(t)).length >= SCENE_SPECIES)

/** The farthest pen in squares from the entrance to which more than `least` of a hundred can walk. */
const farthest = (enough: (share: number) => boolean): number => { let s = 1; while (enough(reachShare(s + 1))) s++; return s }
const halfWalk = farthest((x) => x > 0.5) + 1
/** People, where the rules count parties. */
const people = RUN_GUESTS.party.reduce<number>((a, b) => a + b, 0) / RUN_GUESTS.party.length
const atOnce = (parties: number): number => Math.round((parties * people) / 5) * 5
/** Months from calm until a wire fence holds it no longer, in whole ones. */
const holds = (s: SpeciesId, how: 'fed' | 'hungry' | 'stirred'): string => { const rise = how === 'fed' ? UNREST.temper[s] - UNREST.calms : UNREST.temper[s] * UNREST[how]; return halves(rise < 1e-9 ? Infinity : UNREST.height.wire / rise) }
const heldRow = (...of: readonly SpeciesId[]): readonly string[] => [kinds(...of), holds(of[0]!, 'fed'), holds(of[0]!, 'hungry'), holds(of[0]!, 'stirred')]
const months = (n: number): string => `${n} ${n === 1 ? 'month' : 'months'}`
const shots = (s: SpeciesId): readonly number[] => [WILD[s].darts, WILD[s].rounds]
const faultRow = (says: string, w: (typeof WEIGHT)['hard']): readonly string[] => [says, change(-w.first), change(-w.more), months(w.months)]
const SEES = RIDE_SEES.worth, ROAMS = RIDE_SEES.roams, OVER = RIDE_THRILL
const best = COASTER_THRILL

// ---------------------------------------------------------------- the island

/** What guests think of each Safety, those beside each other that are the same as one. */
const comfort = RATING.comfort.reduce<{ from: number; to: number; is: number }[]>((all, is, i) => { const was = all.at(-1); if (was?.is === is) was.to = i; else all.push({ from: i, to: i, is }); return all }, [])
const meat = (s: 'velociraptor' | 'dilophosaurus' | 'tyrannosaurus'): string => millions(r1(HUNTER[s].killM * RANGE.killShare * 100) / 100)
const red = statsOf('triceratops', { brood: ['red', 'red'] }, false)
/** What one copy brings of what two do. */
const weak = (statsOf('triceratops', { marking: ['stripes', null] }, false).guests - 1) / (statsOf('triceratops', { marking: ['stripes', 'stripes'] }, false).guests - 1)
const T = TRAIT_DOES

const ZOO = [
  article('why-guests-come', 'Why guests come',
    table(['Stars', 'The pen has', 'Guests'],
      ['★', 'a path to its front', percent(STAR_SHARE[1])],
      ['★★', 'also food from a [keeper yard](#keepers-and-hunger)', percent(STAR_SHARE[2])],
      ['★★★', 'also no staff areas in sight', percent(STAR_SHARE[3])]),
    `The second star counts from the ${NTH[STAR_ROUND.kept]!.toLowerCase()} goal on, the third from the ${NTH[STAR_ROUND.unspoilt]!.toLowerCase()}.`,
    table(['Animal', 'Guests a month at ★★★', 'Themes'], ...ANIMALS.map((s) => [kinds(s), FB_SPECIES[s].crowd, themes.filter((t) => FB_SPECIES[s].tags.includes(t)).map((t) => THEME[t][0]).join(', ')])),
    points(
      `The second animal of a kind brings ${share(NOVELTY[1])} as many guests, every later one ${share(NOVELTY[2])}. [Breeds and rare looks](#traits) are exceptions.`,
      `A new pen brings all its guests after ${share(RUN_DRAW.rises)} of a month.`,
      `If guests do not get to see the animal they came for, it brings fewer, down to ${percent(RUN_DRAW.least)}.`,
      '*Park rating*: of 100 guests, how many saw the animal they came for.')),

  article('how-far-guests-walk', 'How far guests walk',
    table(['Squares from the entrance', 'Who can walk to the pen'], [farthest((x) => x === 1), 'everybody'], [halfWalk, 'half of the guests'], [`more than ${farthest((x) => x > 0)}`, 'nobody']),
    "On the island guests start at the nearest hotel door or the zone's entrance.",
    points(
      `After ${SCENERY_DOES.restEvery} squares guests rest on a bench, in a garden or at a stall, then walk ${SCENERY_DOES.restLegs} squares more.`,
      `A [gondola](#gondolas) ride counts as ${LINE_CARRIES.steps} squares. Guests take it to far pens and back.`),
    table(['Pen', 'Room for guests at once'], ['As it is', atOnce(RUN_GUESTS.room.plain)], ['With a [viewing tower](#viewing-towers)', atOnce(RUN_GUESTS.room[3])], ['Tower upgraded', atOnce(RUN_GUESTS.room[5])])),

  article('viewing-towers', 'Viewing towers',
    `A viewing tower needs ${SCENE_SPECIES} different animals of one theme: ${themes.map((t) => THEME[t][1]).join(', ')}.`,
    table(['', 'Animals it shows', 'Fronts of their pens within', 'They bring'], ['Viewing tower', SCENE_SPECIES, `${TOWER.view[0]} squares`, `${change(TOWER.bonus[0])} guests`], ['Upgraded', TOWER.five, `${TOWER.view[1]} squares`, `${change(TOWER.bonus[1])} guests`]),
    `Only animals with a path and a whole fence count. Two towers cannot count the same ${inWords(SCENE_SPECIES)} animals. If they share ${inWords(TOWER.sharedAnimals)}, each brings ${share(1 - TOWER.sharedShare)} fewer extra guests.`),

  article('garden', 'Garden',
    table(['Thing', 'What it does'],
      ['Fountain, arch, topiary, statue', `In sight of a path, within ${SCENERY_DOES.seenCells} squares: ${percent(SCENERY_DOES.worthShare)} more guests for each pen on it. Each kind counts once`],
      [`${SCENERY_DOES.gardenBeds} flower beds by a path`, 'The same, and guests rest there'],
      [`Lamps along ${share(SCENERY_DOES.litShare)} of a path`, `${percent(SCENERY_DOES.litDraws)} more guests for its pen`],
      ['Feeder, pool, shade tree, scratching post', `Near a pen's front, in the zoo: ${percent(SCENERY_DOES.closeShare)} more guests each`],
      ['Stall', 'Guests buy once a visit, at the first one on the way']),
    `Things for people with a wish earn nothing. What somebody wants at a pen counts up to ${andHalf(SETS.byPenM / CELL_WORLD_METRES)} squares from its fence.`),

  article('gondolas', 'Gondolas',
    `Each point of *View* brings ${LINE_DRAW.aPoint} guests a month.`,
    table(['*View*: in sight', 'From a low cable', 'From a high one'],
      ['Animal', SEES.animal.close, SEES.animal.far], ['Herd in a [field](#fields)', ROAMS.herd.close, ROAMS.herd.far], ['Predators in a field', ROAMS.pack.close, ROAMS.pack.far], ['Pteranodons', ROAMS.flock.close, ROAMS.flock.far],
      ['Staff building', signed(-RIDE_SEES.works.house), signed(-RIDE_SEES.works.house)], ['Each square of staff path', signed(-RIDE_SEES.works.lane), signed(-RIDE_SEES.works.lane)]),
    points(
      `Low cables see animals ${RIDE_SEES.live.near} squares to each side, high ones ${RIDE_SEES.live.far}.`,
      `The second animal of a kind counts ${share(RIDE_SEES.again[1])}, later ones ${share(RIDE_SEES.again[2])}.`),
    table(['*Thrill*', ''],
      ['Low over a tyrannosaurus', signed(OVER.over.largeHunter)], ['Low over another predator', signed(OVER.over.hunter)], ['Low over a large plant-eater', signed(OVER.over.large)],
      [`${OVER.longFrom} squares of cable between high pylons`, signed(OVER.long)], ['Drop to a low pylon', signed(OVER.fall)], ['Open chairs', signed(OVER.cabin.chair)], ['Glass floors', signed(OVER.cabin.glass)]),
    table(['Price', 'Guests'], ['Free', change(LINE_DRAW.free - 1)], ['Half what the ride is worth', change(LINE_DRAW.good - 1)], ['Twice what it is worth', 'none'])),

  article('coasters', 'Coasters',
    `Each point of *Thrill* brings ${COASTER_DRAW.thrill} guests a month, each point of View ${COASTER_DRAW.view}.`,
    table(['The track gives', 'Thrill'],
      ['Longest drop, for every 10 m', signed(r1(best.best * 10))], ['Other drops, for every 10 m', signed(r1(best.other * 10))], [`Speed, for every 10 km/h above ${Math.round(best.speedFrom * 3.6)}`, signed(r1((best.speed * 10) / 3.6))],
      ['Rise that lifts riders off their seats', `up to ${signed(best.lifts[0])}`], ['Fast curve', signed(r1(best.pressed))]),
    `Animals react to a track within ${COASTER_ANSWER.near} square of their fence. In a *glass tunnel* they come to the glass.`,
    table(['Animal', 'Thrill up to', 'In a tunnel', 'Trains a month it bears'], ...(['velociraptor', 'tyrannosaurus', 'pteranodon', 'dilophosaurus', 'gallimimus', 'triceratops', 'diplodocus', 'stegosaurus'] as const)
      .map((s) => [kinds(s), r1(COASTER_ANSWERS[s].worth + COASTER_ANSWERS[s].aSquare * COASTER_ANSWERS[s].squares), GLASS_ANSWERS[s].worth, Math.round(GLASS_ANSWERS[s].bears)])),
    points(
      'Animals that run or fly along give more the longer they keep up; a train that is too fast outruns them.',
      'Triceratops and stegosaurus react beside their pen, not under the track. Hungry animals never do.',
      `The second animal of a kind counts ${share(COASTER_ANSWER.again)}, the third ${share(COASTER_ANSWER.again * COASTER_ANSWER.again)}.`,
      `With too many trains (or ${Math.round(1 / GLASS_TIRES.cabin)} times as many cabins) an animal tires of a tunnel, turns its back and gives less Thrill. It recovers when fewer run, ${times(GLASS_TIRES.blinds / GLASS_TIRES.rests)} as fast behind closed blinds. Blinds open again at the end of the month.`)),

  article('money-in-the-zoo', 'Money in the zoo',
    table(['A guest pays', ''], ['Ticket', thousands(RUN_MONEY.gateM)], ['Each animal at ★', thousands(RUN_MONEY.treatM[1])], ['Each animal at ★★', thousands(RUN_MONEY.treatM[2])], ['Each animal at ★★★', thousands(RUN_MONEY.treatM[3])], ['Stall', thousands(SCENERY_DOES.stallM)]),
    table(['You pay each month', ''],
      ['Keeper yard, food included', millions(FB_BUILDING.yard.upkeepM)], ['Electric fence', millions(FB_FENCE.electric.dayM)], ['Hungry animal', millions(RUN_KEEPERS.vetM)],
      ['Gondola', millions(LINE_DRAW.upkeepM)], ['Each of its cabins', millions(LINE_DRAW.cabinUpkeepM)], ['Coaster', millions(COASTER_DRAW.upkeepM)], ['Each of its trains', millions(COASTER_DRAW.trainUpkeepM)])),

  article('goals', 'Goals',
    table(['Zoo goal', 'Guests', 'Months', 'Pays'], ...[0, 1, 2].map((i) => [NTH[i]!, count(ROUNDS[i]!.guests), RUN_ROUNDS[i]!.months, millions(RUN_ROUNDS[i]!.grantM)])),
    'In the zoo a goal counts the guests of the last month, on the island those there now.',
    table(['Not reached', 'More time', 'It pays'],
      [`Zoo, short by less than ${percent(NEAR_MISS.share)}`, 'one month', `all, less ${millions(NEAR_MISS.feeM)}`],
      ['Zoo, short by more', `${BRIDGE.days} months and a ${millions(BRIDGE.loanM)} loan`, percent(BRIDGE.nextGrantShare)],
      ['Then missed again', 'none, and the loan is taken back', percent(RUN_MISSED.nextGrantShare)],
      [`Island, short by less than ${percent(LATE.near)}`, `${LATE.days} months`, percent(LATE.share)])),

  article('the-zoos-last-year', "The zoo's last year",
    points(
      `Land bought in the ${LAND.backDays} months before the news is paid back, and you keep it.`,
      `Once the island is found, ${percent(RUN_CLOSING.fadesAMonth)} fewer guests come each month.`,
      `The farewell brings ${percent(RUN_CLOSING.goodbye)} more guests, then ${percent(RUN_CLOSING.afterGoodbye)} fewer each month.`,
      `A farewell parade (${percent(LAST_DAY.perM)} more guests for each $M) and a late opening bring the most if planned ${inWords(Math.max(last(LAST_DAY.told), last(RUN_EVENING.posters)))} months ahead.`),
    table(['The island council pays', 'Up to', 'All of it with'], ['In any case', millions(LANDING.leastM), ''], ['For your best month', millions(LANDING.best.m), `${count(LANDING.best.to)} guests`], ['For the farewell month', millions(LANDING.goodbye.m), `${count(LANDING.goodbye.to)} guests`], ['For good looks', millions(LANDING.looks.m), '']),
    `*Good looks*: pens with a clear view, ${inWords(LANDING.looks.stops)} different sights by their paths or a look of their own, open rides, late openings.`),
] as const

const BEASTS = [
  article('keepers-and-hunger', 'Keepers and hunger',
    'Keepers carry food along staff paths from a keeper yard, in the zoo also from the lab.',
    table(['Animal', 'Squares they walk to it'], ['Plant-eaters', FB_SPECIES.gallimimus.reach], [kinds('dilophosaurus', 'velociraptor'), FB_SPECIES.velociraptor.reach], [kinds('tyrannosaurus'), FB_SPECIES.tyrannosaurus.reach]),
    points(
      `A hungry animal brings fewer guests, [escapes sooner](#when-animals-escape) and costs ${millions(RUN_KEEPERS.vetM)} a month for the vet, on the island ${millions(HOLD.vetM)}.`,
      `Staff paths, keeper yards, the lab, security stations and the command center are staff areas. Within ${STARS.unspoiltCells} squares of a pen's front they spoil the view.`,
      "The first staff paths come with the keepers. Their price is already off that goal's pay.",
      `Each yard repairs one fence at a time, in ${share(RUN_MENDS.months)} a month, if the pen has a path and is in reach.`)),

  article('when-animals-escape', 'When animals escape',
    `*Threat* shows how near the next escape is. A wire fence holds an animal for so many months, an electric fence ${times(UNREST.height.electric / UNREST.height.wire)} as long:`,
    table(['Animal', 'Fed', 'Hungry', 'Disturbed by a ride'], heldRow('gallimimus', 'triceratops'), heldRow('stegosaurus'), heldRow('diplodocus'), heldRow('dilophosaurus'), heldRow('velociraptor'), heldRow('tyrannosaurus')),
    points(
      '[Coasters](#coasters) disturb most animals that react to them, glass tunnels those inside. A tunnel is as strong as the fence.',
      // A quiet one, and it is owed to everybody (running/escapes.ts, areas/escapes.ts `owed`): "for good" is true of every one after it.
      'The first escape comes in any case, in the zoo and on the island.',
      'Nothing escapes in the month after an escape, nor in the month of a parade.')),

  article('when-an-animal-is-loose', 'When an animal is loose',
    table(['Animal', 'It goes for', 'Stun shots', 'Lethal shots'],
      [kinds('velociraptor', 'dilophosaurus'), 'the nearest person', ...shots('velociraptor')],
      [kinds('tyrannosaurus'), 'the largest crowd', ...shots('tyrannosaurus')],
      [kinds('stegosaurus', 'triceratops'), 'people', ...shots('stegosaurus')],
      [kinds('diplodocus'), 'people', ...shots('diplodocus')],
      [kinds('gallimimus'), 'the exit, then it is missing', ...shots('gallimimus')]),
    points(
      `*Stun* reaches ${GUNS.stun.metres} m, and the animal sleeps ${andHalf(GUNS.takes)} seconds after the last shot. *Lethal* reaches ${GUNS.lethal.metres} m.`,
      'Plant-eaters harm nobody until a crowd, a truck or shots frighten them. Calm ones follow the keepers home.',
      `Guards come from the ${TEAM.most} nearest security stations, in the zoo from the lab.`),
    `All animals go home after ${LASTS.most / 60} minutes, predators sooner:`,
    table(['Animal', 'With nobody in reach', 'After killing'], [kinds('velociraptor', 'dilophosaurus'), `${HUNT.bores} seconds`, `${HUNT.enough} people`], [kinds('tyrannosaurus'), `${HUNT.bores} seconds`, `${TYRANT.enough} people`])),

  article('after-an-escape', 'After an escape',
    table(['Nobody hurt, every animal back', 'Guests', 'Gone after'], ['Led home by the keepers', change(TOLD.led.share), months(TOLD.led.months)], ['In any other way', change(TOLD.clean.share), months(TOLD.clean.months)]),
    `Each guest killed keeps others away, at most ${percent(WEIGHT.most)}:`,
    table(['', 'First', 'Each further', 'Gone after'],
      faultRow('Guards could have shot the animal in time', WEIGHT.hard), faultRow('Guards were too late or too few', WEIGHT.moderate), faultRow('No guards could have been in time', WEIGHT.little)),
    `A *Maneater* has killed somebody. It grows restless ${times(UNREST.maneater)} as fast, but ${percent(MANEATER.thrill.more)} more guests come and pay ${times(MANEATER.thrill.pays)} the price for it. After killing in ${inWords(MANEATER.putDownAfter)} escapes it is put down.`,
    `In the zoo a missing animal is gone for good. On the island it is seen after ${LOST.seenAfter.join(' or ')} months; once caught it goes back to its pen, or into a crate.`),

  article('breeding', 'Breeding',
    `Two animals of a kind lay eggs if they see each other (up to ${HATCHERY.sight} squares, no building, trees or rocks between), both are fed, and no predator of another kind sees them. Stegosaurus and triceratops need a zone of ${BREEDS_FROM.triceratops} plots, diplodocus and tyrannosaurus ${BREEDS_FROM.tyrannosaurus}.`,
    table(['', 'Pairs', 'Incubators', 'Babies'], ['Nursery', NURSERY.nests, NURSERY.lamps, NURSERY.room], ['Breeding zone', `1 for every ${SQUARES_MOST / HATCHERY.nests} plots`, HATCHERY.lamps, HATCHERY.room]),
    `A new pair lays after a month, then every ${HATCHERY.seasonDays} months. Eggs hatch after ${HATCHERY.hatchDays}, babies grow for ${HATCHERY.growDays}. While the nursery is full, pairs wait.`,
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

  article('lab-dealer-and-orders', 'Lab, dealer and orders',
    points(
      `The lab adds a trait to an egg, which then takes a month longer. A trait its kind never has costs ${millions(LAB.borrowM)} instead of ${millions(LAB.writeM)}. All but colors need a DNA sample, left by a baby that grows up with the full trait.`,
      `The dealer's animals change every ${MARKET.days} months, with random traits. For a fee he finds one with a trait its kind can have; it stays until you buy it.`,
      '*Orders* pay for the traits on top of the price of the animal. Weak traits pay half. Animals you named, painted, designed or have a statue of are never offered.'),
    table(['Traits in the order', 'Pays up to', 'For a predator'], ...BOARD.paysM.map((m, i) => [i + 1, millions(m), millions(r1(m * BOARD.hunter))]))),
] as const

const ISLAND = [
  article('guests-on-the-island', 'Guests on the island',
    `The smallest of three numbers counts: guests who want to come, rooms, plane seats. One guest here stands for ${PEN.per} of the zoo's: a gallimimus brings ${FB_SPECIES.gallimimus.crowd / PEN.per} and not ${FB_SPECIES.gallimimus.crowd}.`,
    table(['*Variety*: zones that show a kind', 'It brings'], ['First', percent(SEEN_BEFORE[0])], ['Second', percent(SEEN_BEFORE[1])], ['Third', percent(SEEN_BEFORE[2])], ['Later ones', percent(SEEN_BEFORE[3])]),
    table(['*Distance*: their hotel is', 'Guests who come'], ['In the same zone', percent(ROAD.share[0])], ['Up to 1 plot away', percent(ROAD.share[1])], ['2 or 3 plots away', percent(ROAD.share[2])], ['4 or 5 plots away', percent(ROAD.share[3])], ['Farther', percent(ROAD.share[4])]),
    points(
      `A popular ride brings back up to ${share(RIDES_GIVE.knownMost)} of those the distance keeps away.`,
      'A hotel manager who looks after rooms and planes buys larger planes with your money. You can change this under Buildings.')),

  article('safety-of-a-zone', 'Safety of a zone',
    `A zone starts at ${RATING.base}.`,
    table(['', 'Safety'],
      ['First security station, second', RATING.station.map(signed).join(', ')], ['Command center', signed(RATING.control)],
      ['Each predator behind a wire fence', `${signed(RATING.wireHunter)}, at most ${signed(RATING.wireHunterMost)}`],
      ['Predators in a [field](#fields)', `${signed(RATING.loose)}, more than ${RATING.many}: ${signed(RATING.loose + RATING.manyLoose)}`]),
    table(['Safety', ...comfort.map(({ from, to }) => (from === to ? String(from) : `${from} to ${to}`))], ['Guests', ...comfort.map(({ is }) => percent(is))])),

  article('resorts', 'Resorts',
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
    `Each needs ${NET.room} squares of net; ${NET.flyersMost} is the most there can be. Each brings ${NET.draw} guests, and ${NET.showDraw} more for each thing seen from a lookout: circling, hanging from rocks, diving into water, gliding under a net ${NET.glide} squares long, flying as a flock of ${NET.flock}.`,
    `Animals in pens under the net cannot escape, but bring ${share(NET.dark)} the guests.`),

  article('money-on-the-island', 'Money on the island',
    table(['*Lease*', 'Each month'], ['In any case', millions(HOLD.leaseM)], [`Of income between ${millions(HOLD.clearM)} and ${millions(HOLD.richM)}`, percent(HOLD.leaseShare)], ['Of all above', percent(HOLD.richShare)], ['Once you own the town', 'none']),
    table(['*Prices*: each one you have', 'The next costs more'], ['Animal of a kind', change(DEARER.animal)], ['Resort', `+${millions(DEARER.resortM)}`], ['Plot', change(LAND_M.more)]),
    `An empty plot sells for ${share(LAND_M.back)}.`),
] as const

/** What everybody finds in it, under its heads. */
export const HANDBOOK = [{ title: 'The zoo', articles: ZOO }, { title: 'Animals', articles: BEASTS }, { title: 'The island', articles: ISLAND }] as const
export type ArticleId = (typeof HANDBOOK)[number]['articles'][number]['id']
