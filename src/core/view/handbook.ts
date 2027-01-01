/**
 * The handbook, as everybody has it from the first day: how the zoo works, for whoever wants to read it (the owner, 2026-12-28: "It's a videogame; you generally want to have fewer words or
 * put them into, like, a mechanics wiki for those who want to read"). It is opened from the menu, and at one article from the "?" of a window (src/game/bar/ask.ts); nobody meets it unasked,
 * so its words are not counted with those by day (tools/dayWords.ts).
 *
 * Every number is taken from the table the rules read, and never written down here a second time: handbook.test.ts fails on a digit that stands by itself. How a number is said, and what the
 * marks in a text mean: handbookSays.ts. What belongs to a part of the game he has not come to is not here and not hinted at, neither in the text nor in what this file imports: each such
 * stage has its own file, fetched once he is there (src/game/front/handbookSoFar.ts).
 */
import type { SpeciesId } from '../../contract/park.ts'
import { MANEATER, TOLD, UNREST, WEIGHT } from '../data/breaks.ts'
import { COASTER_ANSWER, COASTER_ANSWERS, COASTER_DRAW, COASTER_THRILL } from '../data/coaster.ts'
import { GUNS, HUNT, LASTS, TYRANT, WILD } from '../data/control.ts'
import { STORM } from '../data/storm.ts'
import { ALL_ROUND, BRIDGE, FB_BUILDING, FB_FENCE, FB_SPECIES, NEAR_MISS, NOVELTY, ROUNDS, SCENE_SPECIES, STARS, STAR_SHARE, TAGS, TOWER, TUNNELS, type Tag } from '../data/frontBack.ts'
import { LINE_CARRIES, LINE_DRAW, RIDE_SEES, RIDE_THRILL } from '../data/gondola.ts'
import { RUN_DRAW, RUN_GUESTS, RUN_KEEPERS, RUN_MENDS, RUN_MISSED, RUN_MONEY, RUN_ROUNDS, ZOO_ENDS_AT } from '../data/running.ts'
import { SCENERY_DOES } from '../data/scenery.ts'
import { GLASS_ANSWERS, GLASS_TIRES } from '../data/tunnel.ts'
import { STAR_ROUND } from '../frontback/rules.ts'
import { reachShare } from '../running/sights.ts'
import { ANIMALS, andHalf, article, change, count, halves, inWords, kinds, millions, months, percent, points, r1, share, signed, table, thousands, times } from './handbookSays.ts'

const NTH = ['First', 'Second', 'Third', 'Fourth', 'Fifth'] as const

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
const holds = (s: SpeciesId, how: 'fed' | 'hungry' | 'stirred'): string => { const rise = how === 'fed' ? UNREST.temper[s] - (FB_SPECIES[s].tags.includes('hunter') ? 0 : UNREST.calms) : UNREST.temper[s] * UNREST[how]; return halves(rise < 1e-9 ? Infinity : UNREST.height.wire / rise) }
const heldRow = (...of: readonly SpeciesId[]): readonly string[] => [kinds(...of), holds(of[0]!, 'fed'), holds(of[0]!, 'hungry'), holds(of[0]!, 'stirred')]
const shots = (s: SpeciesId): readonly number[] => [WILD[s].darts, WILD[s].rounds]
const faultRow = (says: string, w: (typeof WEIGHT)['hard']): readonly string[] => [says, change(-w.first), change(-w.more), months(w.months)]
const SEES = RIDE_SEES.worth, OVER = RIDE_THRILL
const best = COASTER_THRILL

const ZOO = [
  article('why-guests-come', 'Why guests come',
    table(['Stars', 'The pen has', 'Guests'],
      ['★', 'a path to its front', percent(STAR_SHARE[1])],
      ['★★', 'also food from a [keeper yard](#keepers-and-hunger)', percent(STAR_SHARE[2])],
      ['★★★', 'also no staff areas in sight', percent(STAR_SHARE[3])]),
    `Until the ${NTH[STAR_ROUND.kept - 1]!.toLowerCase()} goal pens can only get ★, until the ${NTH[STAR_ROUND.unspoilt - 1]!.toLowerCase()} ★★.`,
    table(['Animal', 'Guests a month at ★★★', 'Themes'], ...ANIMALS.map((s) => [kinds(s), FB_SPECIES[s].crowd, themes.filter((t) => FB_SPECIES[s].tags.includes(t)).map((t) => THEME[t][0]).join(', ')])),
    points(
      // Its 420 guests were planned for all year, and looked for in the lab (two of four players, 2027-01-01). Not "in the zoo", which says that there is somewhere else.
      ...(FB_SPECIES.tyrannosaurus.round >= ZOO_ENDS_AT ? ['Your zoo can never buy a tyrannosaurus.'] : []),
      `The second animal of a kind brings ${share(NOVELTY[1])} as many guests, every later one ${share(NOVELTY[2])}.`,
      `A new pen brings all its guests after ${share(RUN_DRAW.rises)} of a month.`,
      ...(TUNNELS.offered ? [`If guests can walk all the way round a pen, ${percent(ALL_ROUND.whole)} more come. With a staff path behind it they cannot.`] : []),
      `If guests do not get to see the animal they came for, it brings fewer, down to ${percent(RUN_DRAW.least)}.`,
      '*Park rating*: of 100 guests, how many saw the animal they came for.')),

  article('how-far-guests-walk', 'How far guests walk',
    table(['Squares from the entrance', 'Who can walk to the pen'], [farthest((x) => x === 1), 'everybody'], [halfWalk, 'half of the guests'], [`more than ${farthest((x) => x > 0)}`, 'nobody']),
    points(
      `After ${SCENERY_DOES.restEvery} squares guests rest on a bench, in a garden or at a stall, then walk ${SCENERY_DOES.restLegs} squares more.`,
      `A [gondola](#gondolas) ride counts as ${LINE_CARRIES.steps} squares. Guests take it to far pens and back.`),
    table(['Pen', 'Room for guests at once'], ['As it is', atOnce(RUN_GUESTS.room.plain)], ['With a [viewing tower](#viewing-towers)', atOnce(RUN_GUESTS.room[3])], ['Tower upgraded', atOnce(RUN_GUESTS.room[5])])),

  article('viewing-towers', 'Viewing towers',
    `You find it under Buildings. A viewing tower needs ${SCENE_SPECIES} different animals of one theme: ${themes.map((t) => THEME[t][1]).join(', ')}.`,
    table(['', 'Animals it shows', 'Fronts of their pens within', 'They bring'], ['Viewing tower', SCENE_SPECIES, `${TOWER.view[0]} squares`, `${change(TOWER.bonus[0])} guests`], ['Upgraded', TOWER.five, `${TOWER.view[1]} squares`, `${change(TOWER.bonus[1])} guests`]),
    `Only animals with a path and a whole fence count. Two towers cannot count the same ${inWords(SCENE_SPECIES)} animals. If they share ${inWords(TOWER.sharedAnimals)}, each brings ${share(1 - TOWER.sharedShare)} fewer extra guests.`),

  article('garden', 'Garden',
    'Click a thing to move, turn or remove it.',
    table(['Thing', 'What it does'],
      ['Fountain, arch, topiary, statue', `In sight of a path, within ${SCENERY_DOES.seenCells} squares: ${percent(SCENERY_DOES.worthShare)} more guests for each pen on it. Each kind counts once`],
      [`${SCENERY_DOES.gardenBeds} flower beds by a path`, 'The same, and guests rest there'],
      [`Lamps along ${share(SCENERY_DOES.litShare)} of a path`, `${percent(SCENERY_DOES.litDraws)} more guests for its pen`],
      ['Feeder, pool, shade tree, scratching post', `Near a pen's front: ${percent(SCENERY_DOES.closeShare)} more guests each`],
      ['Stall', 'Guests buy once a visit, at the first one on the way']),
    'Things for people with a wish earn nothing.'),

  article('gondolas', 'Gondolas',
    `Each point of *View* brings ${LINE_DRAW.aPoint} guests a month.`,
    table(['*View*: in sight', 'From a low cable', 'From a high one'],
      ['Animal', SEES.animal.close, SEES.animal.far],
      ['Staff building', signed(-RIDE_SEES.works.house), signed(-RIDE_SEES.works.house)], ['Each square of staff path', signed(-RIDE_SEES.works.lane), signed(-RIDE_SEES.works.lane)]),
    points(
      `Low cables see animals ${RIDE_SEES.live.near} squares to each side, high ones ${RIDE_SEES.live.far}.`,
      `The second animal of a kind counts ${share(RIDE_SEES.again[1])}, later ones ${share(RIDE_SEES.again[2])}.`),
    table(['*Thrill*', ''],
      ['Low over a tyrannosaurus', signed(OVER.over.largeHunter)], ['Low over another predator', signed(OVER.over.hunter)], ['Low over a large plant-eater', signed(OVER.over.large)],
      [`${OVER.longFrom} squares of cable between high pylons`, signed(OVER.long)], ['Drop to a low pylon', signed(OVER.fall)], ['Open chairs', signed(OVER.cabin.chair)]),
    table(['Price', 'Guests'], ['Free', change(LINE_DRAW.free - 1)], ['Half what the ride is worth', change(LINE_DRAW.good - 1)], ['Twice what it is worth', 'none'])),

  article('coasters', 'Coasters',
    `Each point of *Thrill* brings ${COASTER_DRAW.thrill} guests a month, each point of View ${COASTER_DRAW.view}.`,
    table(['The track gives', 'Thrill'],
      ['Longest drop, for every 10 m', signed(r1(best.best * 10))], ['Other drops, for every 10 m', signed(r1(best.other * 10))], [`Speed, for every 10 km/h above ${Math.round(best.speedFrom * 3.6)}`, signed(r1((best.speed * 10) / 3.6))],
      ['Rise that lifts riders off their seats', `up to ${signed(best.lifts[0])}`], ['Fast curve', signed(r1(best.pressed))]),
    `Animals react to a track within ${COASTER_ANSWER.near} square of their fence. In a *glass tunnel* they come to the glass.`,
    table(['Animal', 'Thrill up to', 'In a tunnel', 'Trains a month it bears'], ...(['velociraptor', 'tyrannosaurus', 'dilophosaurus', 'gallimimus', 'triceratops', 'diplodocus', 'stegosaurus'] as const)
      .map((s) => [kinds(s), r1(COASTER_ANSWERS[s].worth + COASTER_ANSWERS[s].aSquare * COASTER_ANSWERS[s].squares), GLASS_ANSWERS[s].worth, Math.round(GLASS_ANSWERS[s].bears)])),
    points(
      'Animals that run along give more the longer they keep up; a train that is too fast outruns them.',
      'Triceratops and stegosaurus react beside their pen, not under the track. Hungry animals never do.',
      `The second animal of a kind counts ${share(COASTER_ANSWER.again)}, the third ${share(COASTER_ANSWER.again * COASTER_ANSWER.again)}.`,
      `With too many trains (or ${Math.round(1 / GLASS_TIRES.cabin)} times as many cabins) an animal tires of a tunnel, turns its back and gives less Thrill. It recovers when fewer run, ${times(GLASS_TIRES.blinds / GLASS_TIRES.rests)} as fast behind closed blinds. Blinds open again at the end of the month.`)),

  article('money-in-the-zoo', 'Money in the zoo',
    table(['A guest pays', ''], ['Ticket', thousands(RUN_MONEY.gateM)], ['Each animal at ★', thousands(RUN_MONEY.treatM[1])], ['Each animal at ★★', thousands(RUN_MONEY.treatM[2])], ['Each animal at ★★★', thousands(RUN_MONEY.treatM[3])], ['Stall', thousands(SCENERY_DOES.stallM)]),
    table(['You pay each month', ''],
      ['Keeper yard, food included', millions(FB_BUILDING.yard.upkeepM)], ['Electric fence', millions(FB_FENCE.electric.dayM)], ['Hungry animal', millions(RUN_KEEPERS.vetM)],
      ['Gondola', millions(LINE_DRAW.upkeepM)], ['Each of its cabins', millions(LINE_DRAW.cabinUpkeepM)], ['Coaster', millions(COASTER_DRAW.upkeepM)], ['Each of its trains', millions(COASTER_DRAW.trainUpkeepM)])),

  article('goals', 'Goals',
    table(['Goal', 'Guests', 'Months', 'Pays'], ...[0, 1, 2].map((i) => [NTH[i]!, count(ROUNDS[i]!.guests), RUN_ROUNDS[i]!.months, millions(RUN_ROUNDS[i]!.grantM)])),
    'A goal counts the guests of the last month.',
    table(['Not reached', 'More time', 'It pays'],
      [`Short by less than ${percent(NEAR_MISS.share)}`, 'one month', `all, less ${millions(NEAR_MISS.feeM)}`],
      ['Short by more', `${BRIDGE.days} months and a ${millions(BRIDGE.loanM)} loan`, percent(BRIDGE.nextGrantShare)],
      ['Then missed again', 'none, and the loan is taken back', percent(RUN_MISSED.nextGrantShare)])),

] as const

const BEASTS = [
  article('keepers-and-hunger', 'Keepers and hunger',
    TUNNELS.offered ? 'Keepers carry food from the lab and keeper yards, along staff paths or through tunnels, which no guest sees. “Show tunnels” shows where they run.' : 'Keepers carry food along the brown staff paths from the lab and from keeper yards.',
    table(['Animal', 'Squares they walk to it'], ['Plant-eaters', FB_SPECIES.gallimimus.reach], [kinds('dilophosaurus', 'velociraptor'), FB_SPECIES.velociraptor.reach], [kinds('tyrannosaurus'), FB_SPECIES.tyrannosaurus.reach]),
    points(
      `A hungry animal brings fewer guests, [escapes sooner](#when-animals-escape) and costs ${millions(RUN_KEEPERS.vetM)} a month for the vet.`,
      `Staff paths, keeper yards and the lab are staff areas. Within ${STARS.unspoiltCells} squares of a pen's front they spoil the view.`,
      `Keepers come at ${ROUNDS[STAR_ROUND.kept - 1]!.guests} guests a month, and the first staff paths with them. Their price comes off the second goal's pay.`,
      `Each yard repairs one fence at a time, in ${share(RUN_MENDS.months)} a month, if the pen has a path and is in reach.`,
      'It does not matter which keeper looks after an animal.')),

  // The first is owed to everybody (running/unrest.ts `owedOf`), and is mostly a fed plant-eater: "for good" stood over "The first to escape can be a fed animal.", and nobody could tell which was so (jobs-5, 2026-12-30, picture 57).
  article('when-animals-escape', 'When animals escape',
    `*Threat* names each animal that may escape within ${inWords(UNREST.tells)} months. The first escape always comes, fed or not. After it a wire fence holds an animal for so many months:`,
    table(['Animal', 'Fed', 'Hungry', 'Disturbed by a ride'], heldRow('gallimimus', 'triceratops'), heldRow('stegosaurus'), heldRow('diplodocus'), heldRow('dilophosaurus'), heldRow('velociraptor'), heldRow('tyrannosaurus')),
    points(
      `An electric fence holds a fed animal for good, and any other ${times(UNREST.height.electric / UNREST.height.wire)} as long.`,
      `In a storm the power fails in one place, about every ${inWords(STORM.every)} months, and no fence holds the most restless animal there. *Threat* says it half a month before. Close for it, and no guest is there.`,
      '[Coasters](#coasters) disturb most animals that react to them, glass tunnels those inside. A tunnel is as strong as the fence.',
      `Nothing escapes in the ${inWords(UNREST.rests)} months after an escape.`)),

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
      'Guards come from the lab.'),
    `All animals go home after ${LASTS.most / 60} minutes, predators sooner:`,
    table(['Animal', 'With nobody in reach', 'After killing'], [kinds('velociraptor', 'dilophosaurus'), `${HUNT.bores} seconds`, `${HUNT.enough} people`], [kinds('tyrannosaurus'), `${HUNT.bores} seconds`, `${TYRANT.enough} people`])),

  article('after-an-escape', 'After an escape',
    table(['Why it got out', 'What helps'], ['Only a wire fence', 'an electric fence'], ['Hungry', 'a keeper yard in reach'], ['Near a coaster or gondola', 'moving the pen or the ride'], ['Storm', 'guards nearby, and closing for it; no fence does'], ['The first escape', 'guards nearby; it always comes']),
    'The bill is for guards and keepers sent, for guards hurt, the vet, and a fine for an animal that is missing.',
    table(['Nobody hurt, every animal back', 'Guests', 'Gone after'], ['Led home by the keepers', change(TOLD.led.share), months(TOLD.led.months)], ['In any other way', change(TOLD.clean.share), months(TOLD.clean.months)]),
    `Each guest killed keeps others away, at most ${percent(WEIGHT.most)}:`,
    table(['', 'First', 'Each further', 'Gone after'],
      faultRow('Guards could have shot the animal in time', WEIGHT.hard), faultRow('Guards were too late or too few', WEIGHT.moderate), faultRow('No guards could have been in time', WEIGHT.little)),
    `A *Maneater* has killed somebody. It grows restless ${times(UNREST.maneater)} as fast, but ${percent(MANEATER.thrill.more)} more guests come and pay ${times(MANEATER.thrill.pays)} the price for it. After killing in ${inWords(MANEATER.putDownAfter)} escapes it is put down.`,
    'A missing animal is gone for good.',
    '*Threat* keeps the last escape, and each animal its own on its card.'),

] as const

/** What everybody finds in it from the first day, under its heads. */
export const HANDBOOK = [{ title: 'The zoo', articles: ZOO }, { title: 'Animals', articles: BEASTS }] as const
