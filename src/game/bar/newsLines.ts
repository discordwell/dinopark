/**
 * Every line the bar can say, by the table it stands in, with the names of whoever asks: newsFits.test.ts measures them with the longest there are, and tools/areas/promises.ts presses each on the page with the names of those who live there.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { TAGS } from '../../core/data/frontBack.ts'
import { CARERS } from '../../core/view/carerWords.ts'
import { COASTER_AGAIN, COASTER_COMES } from '../../core/view/coasterWords.ts'
import { COUNCIL_SAYS } from '../../core/view/councilView.ts'
import { broughtHome, goodMorning } from '../../core/view/crewWords.ts'
import { AT_THE_BOTTLES, SEEN_TO } from '../../core/view/deedWords.ts'
import { EVENING_SAYS, EVENING_WORDS } from '../../core/view/eveningView.ts'
import { BOWL_MOVE, FIRST_LINE, HAMMER_SAYS, LACK_FIRST, LANES_LAID, LAND_FIRST, LIT_GROUND, MEND_BOWL, MEND_PATH, NEED_LINE, STAR_EARNED, TOWER_MOVE, TOWER_TURN } from '../../core/view/fbWords.ts'
import { CRATED, HEDGE_FIRST, PLATE } from '../../core/view/gardenWords.ts'
import { givenComes } from '../../core/view/givenWords.ts'
import { LAST_DAY_SAYS, LAST_DAY_WORDS } from '../../core/view/lastDayView.ts'
import { CHAIRS_COME, LINE_COMES, LINE_FOR_FAR } from '../../core/view/lineWords.ts'
import { PAGE } from '../../core/view/pageWords.ts'
import { BACK_HOME, CLOSING_LINE, FIRST_STAR_IS, GIFT_SAYS, IS_OUT, LAB_CLICKED, LANES_COME, LOBBY_SAYS, NO_ROOM, OWN_WAY, PACK_READY, PASS, RUN_FIRST, RUN_NEED, SALE_SAYS, SHORT_DRAW, STORM_ALOUD, THREAT_ALOUD, THREAT_IS, TOWER_WORDS, WHY_LINE, WITH_THE_POST, WOULD_BRING } from '../../core/view/runWords.ts'
import { SEAT_WORDS } from '../../core/view/seatWords.ts'
import { SAY, STORM_WARNS, THREAT_WARNS } from '../areas/areasWords.ts'
import { ZONE_NAME } from '../../core/data/squares.ts'
import { SAY_BREED, SAY_OWN } from '../areas/breedWords.ts'
import { EGGS_WAIT, SAY_BROOD } from '../areas/broodWords.ts'
import { CARRY_SAYS } from '../areas/carry.ts'
import { SAY_HOST } from '../areas/hostUi.ts'
import { PHOTO } from '../areas/keepsake.ts'
import { LAND } from '../areas/landWords.ts'
import { LOST_SAYS } from '../areas/lostUi.ts'
import { OWN_DAY_SAYS } from '../../core/view/ownDayView.ts'
import { DUSK_FILM, PARTY_ENDS, PARTY_GROUND } from '../../core/view/partyWords.ts'
import { ON_ITS_WAY } from '../areas/underWay.ts'

export interface Names { readonly NAME: string; readonly SECOND: string; readonly MAN: string; /** A kind as it is said, and one as the rules have it. */ readonly KIND: string; readonly SPECIES: SpeciesId }
export type Lines = Readonly<Record<string, readonly (string | null | undefined)[]>>

export function newsLines({ NAME, SECOND, MAN, KIND, SPECIES }: Names): Lines {
  const month = 9, crowd = 12_345
  /** What a table's functions are given, whatever their types ask for: a line only reads names and sums out of it. */
  const any = (o: object): never => o as never
  const back = (o: object): string => BACK_HOME(any({ animals: [], killed: 0, menHurt: 0, billM: 1, ...o }), [], true)
  const one = (fate: string, name = NAME): object => ({ name, fate })

  /** By table, each line of it that the bar can say. A table's own type names its lines, so that a new one is asked for here. */
  const NEEDS = {
    section: [], path: [NEED_LINE.path(any({ kind: 'path', pen: 1 }), () => NAME)], bowl: [NEED_LINE.bowl(any({ kind: 'bowl', pen: 1 }), () => NAME), BOWL_MOVE(NAME)], mend: [NEED_LINE.mend(any({ kind: 'mend', pen: 1 }), () => NAME)],
    animal: [NEED_LINE.animal(any({ kind: 'animal', species: SPECIES }), () => NAME), ...TAGS.filter((t) => t !== 'colossal').map((tag) => NEED_LINE.animal(any({ kind: 'animal', species: SPECIES, scene: { tag } }), () => NAME))],
    'no-room': [NO_ROOM(true), NO_ROOM(false)], save: [RUN_NEED.save!], open: [RUN_NEED.open!], eye: [NEED_LINE.eye(any({ kind: 'eye', pen: 1 }), () => NAME)], land: [NEED_LINE.land(any({ kind: 'land' }), () => NAME)],
    tower: TAGS.filter((t) => t !== 'colossal').flatMap((tag) => [3, 5].map((tier) => NEED_LINE.tower(any({ kind: 'tower', pen: 1, tier, tag }), () => NAME))),
  } satisfies Record<keyof typeof NEED_LINE, readonly string[]>
  const LINES: Lines = {
    ...NEEDS,
    first: [FIRST_LINE.animal(SPECIES), FIRST_LINE.open, FIRST_STAR_IS(NAME), RUN_FIRST.debt, RUN_FIRST.slide, THREAT_IS, OWN_WAY.says, LAB_CLICKED, LIT_GROUND, LAND_FIRST, CLOSING_LINE, PACK_READY],
    threat: [...Object.values(THREAT_ALOUD).flatMap((says) => [says([NAME]), says([NAME, SECOND])]), STORM_ALOUD],
    stars: [STAR_EARNED[1](NAME), STAR_EARNED[2](NAME), STAR_EARNED[3](NAME)],
    lacks: [LACK_FIRST.path(NAME), LACK_FIRST.bowl(NAME), LACK_FIRST.eye(NAME), ...(['hedge', 'wall', 'trees'] as const).flatMap((by) => [HEDGE_FIRST(NAME, by, 1), HEDGE_FIRST(NAME, by, 3)]), MEND_PATH(NAME), MEND_BOWL(NAME), ...[null, 0.2, 1, 2.4].flatMap((months) => [HAMMER_SAYS(NAME, months, true), HAMMER_SAYS(NAME, months, false)])],
    towers: TAGS.filter((t) => t !== 'colossal').flatMap((tag) => [TOWER_MOVE(NAME, tag), TOWER_TURN(NAME, tag), TOWER_WORDS.next(KIND, tag)]),
    keepers: [LANES_COME('', null), LANES_COME(NAME, null), LANES_COME('', 'your bench'), LANES_LAID([NAME]), LANES_LAID([NAME, SECOND]), LANES_LAID([NAME], [SECOND]), LANES_LAID([NAME, SECOND], [NAME, SECOND]), LANES_LAID([], [NAME, SECOND]), CARERS.there(true), CARERS.there(false)],
    draw: [SHORT_DRAW(crowd, crowd, ''), SHORT_DRAW(crowd, crowd, WHY_LINE.far(NAME)), SHORT_DRAW(crowd, crowd, WOULD_BRING(KIND, 280))],
    rides: [COASTER_COMES, COASTER_AGAIN(false), COASTER_AGAIN(true), LINE_COMES, CHAIRS_COME, LINE_FOR_FAR(NAME)],
    garden: [CRATED.did('two benches', 2), PLATE.offer(`${NAME}’s statue`)],
    escapes: [IS_OUT([NAME]), IS_OUT([NAME, SECOND]), back({ animals: [one('home')] }), back({ animals: [one('home')], killed: 12 }), back({ animals: [one('home')], menHurt: 2 }), back({ animals: [one('dead')], killed: 1 }), back({ animals: [one('gone')] }), back({ animals: [{ ...one('dead'), putDown: true }] })],
    sales: [SALE_SAYS(KIND), ...Object.values(GIFT_SAYS).flatMap((g) => [g.promised(NAME), g.fetched(NAME, 12.5)]), LOBBY_SAYS.paid],
    sums: [WITH_THE_POST.land(6), WITH_THE_POST.party('The Animal Welfare Board', 122.5), { m: '+$133.4M', for: PASS.brought(month) }].map((s) => `${s.m} ${s.for}`),
    council: [COUNCIL_SAYS.first, ...['works', 'bare', 'few', 'plain', 'ride', 'full', undefined].map((what) => COUNCIL_SAYS.now(any({ m: 119.5, best: 1240, missed: what && { what, name: NAME } }))), COUNCIL_SAYS.now(any({ m: 119.5, best: 1240 }), true, true), ...[null, { what: 'walk', piece: 'fountain', name: NAME }, { what: 'look', name: NAME }].map((liked) => COUNCIL_SAYS.been(any({ liked })))],
    evenings: [EVENING_WORDS.now(any({ name: NAME })), EVENING_WORDS.planned(any({ name: NAME, on: month })), EVENING_SAYS.could(NAME), EVENING_SAYS.over(any({ name: NAME, guests: crowd })), LAST_DAY_SAYS.asks, LAST_DAY_SAYS.over(any({ guests: crowd })), ...[[], [1]].flatMap((walk) => [LAST_DAY_WORDS.now(any({ walk })), LAST_DAY_WORDS.named(any({ walk, on: month }))])],
    paper: [PAGE.asks, PAGE.goes(NAME), PAGE.out(NAME)],
    comes: (['sign', 'film', 'museum', 'class', 'camp'] as const).flatMap((kind) => [0, 1].map((nth) => givenComes(any({ kind, nth }), NAME))),
    isle: [SAY.landed, SAY.crates, SAY.firstBeds, SAY.itsStatue(NAME), SAY.cabins('The Long Way Round'), SAY.drawing('The Long Way Round'), SAY.shipped('The Long Way Round'), SAY.gondola, SAY.buy, SAY.farOff, SAY.mended(NAME), SAY.mending, SAY.starved(12, 'dilophosaurs'), SAY.tooMany('dilophosaurs', 3), SAY.leaseFirst(40, 0.3), SAY.calf([NAME, SECOND]), SAY.wrongMeat, SAY.wantsFence(NAME, 1), SAY.loop, SAY.give, SAY.town, SAY.debt, SAY.debtFull, SAY.bank, LAND.variety],
    warns: (['feed', 'fence', 'station'] as const).flatMap((cure) => [THREAT_WARNS([NAME], cure), THREAT_WARNS([NAME, SECOND], cure)]).concat(STORM_WARNS('The landing'), STORM_WARNS('The Long Meadow'.slice(0, ZONE_NAME))),
    lost: [LOST_SAYS.out(NAME), LOST_SAYS.home(NAME, true), LOST_SAYS.home(NAME, false), LOST_SAYS.ran(NAME)],
    planes: [SAY_HOST.landed(1240), SAY_HOST.notNow],
    parades: [OWN_DAY_SAYS.now(any({ name: NAME, walk: [{ name: NAME }] })), OWN_DAY_SAYS.off, OWN_DAY_SAYS.over(any({ guests: crowd })), OWN_DAY_SAYS.over(any({ guests: crowd }), false)],
    parties: [PARTY_ENDS.missed('The engaged couple', ''), PARTY_ENDS.gone('The engaged couple', NAME), PARTY_GROUND('The engaged couple'), DUSK_FILM(any([{ how: 'met', day: 1, said: 'great:television', who: [1] }]), 1, () => NAME)[0]!.text],
    brood: [CARRY_SAYS.waits(NAME), CARRY_SAYS.sold(NAME, '$123.4M'), SAY_BROOD.moved(NAME, 'Breeding 2'), SAY_OWN.written, EGGS_WAIT({ eggs: [{ genes: {} }, { genes: {} }, { genes: {} }, { genes: {} }], keep: 2 }), SAY_BREED.lamp.chosen(NAME, NAME, 2, 'September')],
    men: [...broughtHome([any({ men: [MAN, 'Okafor'], animals: [NAME], how: 'brought' })]), ...broughtHome([any({ men: [MAN, 'Okafor'], animals: [NAME], how: 'stunned' })]), goodMorning(any({ men: [{ name: MAN }, { name: 'Okafor' }], lost: [] }), 0)!.text],
    morning: [SEEN_TO, AT_THE_BOTTLES, SEAT_WORDS.caught, PHOTO.back, ON_ITS_WAY],
  }
  return LINES
}
