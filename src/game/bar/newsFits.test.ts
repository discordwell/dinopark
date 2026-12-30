/**
 * Every line the bar can say stands whole in its two rows at 1280, with the longest names in it, in both looks. "Guests at Charlie's pen see staff ..." was all that could be read of one, in the
 * pictures of the plain words (the coordinator, 2026-12-29). A longer line is read a page at a time and then rests on "its first page ...", which is right for the owner's own lines alone.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MORE_NAMES, LATE_NAMES } from '../../core/data/areas.ts'
import { ANIMAL_NAMES, FB_SPECIES, TAGS } from '../../core/data/frontBack.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { CARERS } from '../../core/view/carerWords.ts'
import { COASTER_AGAIN, COASTER_COMES } from '../../core/view/coasterWords.ts'
import { COUNCIL_SAYS } from '../../core/view/councilView.ts'
import { broughtHome, goodMorning } from '../../core/view/crewWords.ts'
import { AT_THE_BOTTLES, SEEN_TO } from '../../core/view/deedWords.ts'
import { EVENING_SAYS, EVENING_WORDS } from '../../core/view/eveningView.ts'
import { BOWL_MOVE, FIRST_LINE, HAMMER_SAYS, LACK_FIRST, LANES_LAID, LAND_FIRST, LIT_GROUND, MEND_BOWL, MEND_PATH, NEED_LINE, STAR_EARNED, TOWER_MOVE, TOWER_TURN, animalName } from '../../core/view/fbWords.ts'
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
import { linesOf } from './bar.ts'
import { LOOK_A } from './lookA.ts'
import { LOOK_B } from './lookB.ts'
import { NEWS_ACT, newsField, newsText } from './style.ts'
import { wideIn } from './typeWidths.ts'

const LOOKS = {
  A: { news: wideIn('A', 'news', parseFloat(LOOK_A.values.size)), alarm: wideIn('A', 'alarm', parseFloat(LOOK_A.values.large)), edges: 0 },
  // Its news, its inbox and its menu lie in the bar with a gap at either side.
  B: { news: wideIn('B', 'news', parseFloat(LOOK_B.values.size)), alarm: wideIn('B', 'alarm', parseFloat(LOOK_B.values.large)), edges: 2 * 7 + 2 * 2 + 2 * 1 },
} as const
const rows = (look: 'A' | 'B', what: 'news' | 'alarm', text: string, page = 1280): number => linesOf(text, newsText(newsField(page) - LOOKS[look].edges, what === 'news'), LOOKS[look][what])

const widest = (of: readonly string[]): readonly string[] => [...of].sort((a, b) => LOOKS.B.news(b) - LOOKS.B.news(a))
const [NAME, SECOND] = widest([...ANIMAL_NAMES, ...MORE_NAMES, ...LATE_NAMES]) as [string, string], MAN = widest(ROSTER)[0]!
const KIND = widest((Object.keys(FB_SPECIES) as SpeciesId[]).map((s) => animalName(s).toLowerCase()))[0]!, SPECIES = (Object.keys(FB_SPECIES) as SpeciesId[]).sort((a, b) => animalName(b).length - animalName(a).length)[0]!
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
const LINES: Readonly<Record<string, readonly (string | null | undefined)[]>> = {
  ...NEEDS,
  first: [FIRST_LINE.animal(SPECIES), FIRST_LINE.open, FIRST_STAR_IS(NAME), RUN_FIRST.debt, RUN_FIRST.slide, THREAT_IS, OWN_WAY.says, LAB_CLICKED, LIT_GROUND, LAND_FIRST, CLOSING_LINE, PACK_READY],
  threat: [...Object.values(THREAT_ALOUD).flatMap((says) => [says([NAME]), says([NAME, SECOND])]), STORM_ALOUD],
  stars: [STAR_EARNED[1](NAME), STAR_EARNED[2](NAME), STAR_EARNED[3](NAME)],
  lacks: [LACK_FIRST.path(NAME), LACK_FIRST.bowl(NAME), LACK_FIRST.eye(NAME), ...(['hedge', 'wall', 'trees'] as const).map((by) => HEDGE_FIRST(NAME, by)), MEND_PATH(NAME), MEND_BOWL(NAME), ...[null, 0.2, 1, 2.4].flatMap((months) => [HAMMER_SAYS(NAME, months, true), HAMMER_SAYS(NAME, months, false)])],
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
  morning: [SEEN_TO, AT_THE_BOTTLES, SEAT_WORDS.caught, SEAT_WORDS.told, PHOTO.back, ON_ITS_WAY],
}

describe('the news in the bar at 1280', () => {
  it.each(Object.entries(LINES))('%s: each of its lines stands whole in two rows', (_, lines) => {
    const over = lines.filter((l): l is string => !!l).flatMap((l) => (['A', 'B'] as const).filter((look) => rows(look, 'news', l) > 2).map((look) => `${look}, ${rows(look, 'news', l)} rows: ${l}`))
    expect(over).toEqual([])
  })
  it('and the one that has a button beside it, in what that leaves', () => {
    for (const look of ['A', 'B'] as const) for (const l of [THREAT_WARNS([NAME], 'fence'), THREAT_WARNS([NAME, SECOND], 'fence')]) expect(linesOf(l, newsText(newsField(1280) - LOOKS[look].edges, false) - NEWS_ACT, LOOKS[look].news), `${look}: ${l}`).toBeLessThanOrEqual(2)
  })
  it('the alarm as well, over two of them', () => {
    for (const look of ['A', 'B'] as const) for (const l of [`${NAME} is breaking out! Click here.`, `${NAME} and ${SECOND} are breaking out! Click here.`]) expect(rows(look, 'alarm', l), `${look}: ${l}`).toBeLessThanOrEqual(2)
  })
  it('has the field that was measured on the page', () => { expect([newsField(1400), newsField(1280)]).toEqual([370, 326]) })

  // The owner's own words, which stay as he wrote them; and names that are no table of lines.
  const NOT = /^(FB_VIEW|CHAT_SECONDS|LETTER|ROUNDS|HOLD|ANIMAL_PLURAL|PARTY_FROM|ROSTER|MOST|NOTHING_BACK|BACK_STUCK|RODE|HEARD_IT_GO|MOVE_LINES)\b/
  it.each(['running/runGame.ts', 'builder/fbScreen.ts', 'areas/areasGame.ts'])('and all that %s says to it is asked for here', (file) => {
    const src = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), here = readFileSync(new URL(import.meta.url), 'utf8'), missing = new Set<string>()
    for (const call of src.matchAll(/(?<!no\.)\b(?:voice\.say|advisor\.react|chat\.(?:push|unshift)|sums\.push|once|speak|say)\(/g)) {
      let depth = 1, end = call.index + call[0].length
      for (; depth > 0 && end < src.length; end++) depth += src[end] === '(' ? 1 : src[end] === ')' ? -1 : 0
      for (const [name] of src.slice(call.index + call[0].length, end - 1).replace(/\/\/.*$/gm, '').matchAll(/\b[A-Z][A-Z0-9_]{2,}\b(?:\.\w+)?/g)) if (!NOT.test(name) && !here.includes(name)) missing.add(name)
    }
    expect([...missing]).toEqual([])
  })
})
