/** The shapes (shape.ts) of the island as it is kept, with everybody on it. How to change one: keep.ts. */
import type { Camp, RoadThing } from '../../contract/journey.ts'
import type { Crew, CrewMan, Hunt, Hunted, LostMan, Post, Truck } from '../areas/crew.ts'
import type { Deed, DeedKind } from '../areas/deeds.ts'
import type { Host } from '../areas/host.ts'
import type { ItsUnrest } from '../areas/itsUnrest.ts'
import type { Litter } from '../areas/litter.ts'
import type { LooksFor } from '../areas/looksFor.ts'
import type { IsleRun } from '../areas/run.ts'
import type { Goer, OwnDay } from '../areas/ownDay.ts'
import type { TownIs } from '../areas/ourTown.ts'
import type { Home } from '../areas/homes.ts'
import type { SeatTold } from '../areas/seatTold.ts'
import type { StoneAsked } from '../areas/stone.ts'
import {
  NO_BROOD, type Area, type Bred, type Breed, type Brood, type Calf, type Clutch, type Courting, type Crate, type Egg, type FarLine, type FarPost, type FirstKey, type Flyer, type Friend, type Given, type Head, type Isle, type Jar, type Kin, type LetterOutcome, type Lookout, type Lost, type Night, type Nursery, type Order, type Party, type PartyOutcome, type Range,
  type Resort, type Roamer, type Said, type Sky, type Want, type Young,
  type SmallOne,
} from '../areas/state.ts'
import type { Sets } from '../areas/setBy.ts'
import { AGAIN, DEEDS, GREAT, WISHES, isZone, type AgainKey, type GreatKey, type HeartId, type HeartPiece, type HeartSpec, type LetterId, type PartyKind, type SpotId, type WishId } from '../data/areas.ts'
import type { Asked, Whom } from '../data/breeding.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { COPIES } from '../data/genes.ts'
import { SCENERY, type SceneryKind } from '../data/scenery.ts'
import type { Furnished } from '../frontback/packing.ts'
import type { HunterKind, PreyKind } from '../data/island.ts'
import type { LineCrate } from '../frontback/lineAct.ts'
import { BEFORE_ISLE, isleDated } from './dated.ts'
import { anyLine, attention, brought, cast, copy, drawing, farPost, fence, genes, had, killed, lately, lineCrate, parkShape, penLook, species, trait, turn } from './parkShape.ts'
import { books, caseKind, caseShape, ended, offerKind, stormsShape, talk, walkShape, type WalkKept } from './runShape.ts'
import { bool, either, flag, later, list, mapOf, maybe, namesOf, notKept, num, oneOf, orNull, pair, priced, recordOf, str, thing, whole, Unread, type Shape } from './shape.ts'

/** A zone's id: a kind, or a kind with its number and place. */
const heart: Shape<HeartId> = { is: 'zone', read: (raw) => { if (typeof raw !== 'string' || !isZone(raw)) throw new Unread(`${JSON.stringify(raw)} is no zone`); return raw }, write: (v) => v }
const hunter = namesOf<HunterKind>({ velociraptor: 1, dilophosaurus: 1, tyrannosaurus: 1 })
const prey = namesOf<PreyKind>({ gallimimus: 1, stegosaurus: 1, triceratops: 1, diplodocus: 1 })
const headOf = <K extends string>(kind: Shape<K>): Shape<Head<K> | null> => orNull(thing<Head<K>>({ kind, n: num }))
const asked: Shape<Asked> = pair(trait, copy)

const resort = thing<Resort>({ id: num, corner: num, side: num, turn, given: bool, spotters: flag, name: maybe(str) })
const courting = thing<Courting>({ a: num, b: num, days: num, nudge: maybe(asked), rests: flag, lays: flag })
const egg = thing<Egg>({ genes, wrote: maybe(trait), extra: maybe(trait) })
const names2 = pair(str, str)
const clutch = thing<Clutch>({ key: num, species, parents: names2, of: pair(num, num), eggs: whole(egg), keep: num, news: maybe(whole(thing<NonNullable<Clutch['news']>[number]>({ egg: num, copy }))), kept: whole(num), settled: bool, now: flag, days: num, needs: num })
const young = thing<Young>({ key: num, who: num, species, name: str, coat: maybe(str), genes, parents: names2, days: num, named: flag, knows: flag })
const brood = later(thing<Brood>({ courting: list(courting), clutches: list(clutch), young: list(young), sold: list(thing<Brood['sold'][number]>({ species, days: num })), away: num, next: num, lamp: maybe(num) }), NO_BROOD)
const nursery = thing<Nursery>({ id: num, corner: num, turn })
const sky = thing<Sky>({ masts: list(num), flyers: list(thing<Flyer>({ id: num, name: str, coat: maybe(str) })), lookouts: list(thing<Lookout>({ id: num, corner: num, turn })) })
const animal = { species, name: str, coat: maybe(str), genes: maybe(genes), who: maybe(num), zoo: flag, strong: flag, care: maybe(attention), look: maybe(penLook), casts: maybe(list(cast)), had: maybe(list(had)), carer: maybe(num), wood: maybe(num), own: maybe(list(thing<Furnished>({ kind: namesOf(SCENERY), dx: num, dy: num, turn, look: num, ink: num }))), raised: flag, knows: flag, killed, fence: maybe(fence), unrest: maybe(thing<ItsUnrest>({ at: num, named: maybe(num), first: flag })) }
const range = thing<Range>({ id: num, prey: headOf(prey), pack: headOf(hunter), keep: orNull(num), founders: maybe(list(genes)), named: maybe(list(thing<Roamer>({ id: num, lately, ...animal }))), young: maybe(list(thing<Calf>({ key: num, species, of: pair(num, num), genes, born: num }))), hunted: bool })
/** The house that came with a zone, as it was fitted onto its squares (R449). */
const place = thing<HeartSpec['halt']>({ x: num, y: num, turn }), cell2 = pair(num, num)
const fitted_ = thing<HeartSpec>({
  halt: place, keepers: place, control: orNull(place),
  pieces: list(thing<HeartPiece>({ key: str, what: oneOf<HeartPiece['what']>('strip', 'hotel', 'barn', 'treats', 'rideYard', 'lodge', 'jeepYard', 'gunRoom', 'gorge', 'nestHouse', 'incubator', 'nursery', 'silo'), x: num, y: num, w: num, d: num, turn, walls: oneOf('solid', 'rooms', 'open', 'rail'), storeys: num, highM: num, inside: str })),
  paths: whole(whole(cell2)), lanes: whole(whole(cell2)), ride: orNull(thing<NonNullable<HeartSpec['ride']>>({ out: cell2, in: cell2 })), jeepGate: orNull(whole(cell2)),
  pens: list(thing<HeartSpec['pens'][number]>({ species, x: num, y: num, turn })), net: maybe(thing<NonNullable<HeartSpec['net']>>({ rocks: whole(cell2), masts: whole(cell2), flyers: num })),
})
const area = thing<Area>({
  id: heart, name: maybe(str), squares: maybe(whole(num)), heart: maybe(fitted_), land: maybe(oneOf('shore', 'meadow', 'plain', 'cliff', 'high', 'forest')), site: parkShape, resorts: list(resort), ranges: list(range), ride: orNull(whole(num)), sky: orNull(sky), shot: maybe(recordOf(hunter, num)), since: num, brood: maybe(brood), nursery: maybe(nursery), small: maybe(list(namesOf<SmallOne>({ sling: 1, hollow: 1, net: 1, crate: 1, coat: 1 }))),
})
const crate = thing<Crate>({ key: num, ...animal, at: maybe(heart) })
const lost = thing<Lost>({
  key: num, animal: thing<Lost['animal']>(animal), from: thing<Lost['from']>({ area: heart, pen: num }), day: num, due: num,
  seen: orNull(thing<NonNullable<Lost['seen']>>({ at: namesOf<SpotId>({ lake: 1, road: 1, beach: 1, rocks: 1, woods: 1, town: 1 }), day: num })), sent: orNull(num), tries: num,
})

const givenKind = namesOf<Given['kind']>({ buyer: 1, company: 1, sign: 1, film: 1, class: 1, museum: 1, camp: 1, park: 1, order: 1 })
const want = thing<Want>({ species, name: str, genes })
const whom: Shape<Whom> = oneOf<Whom>('any', 'hunter', 'grazer', ...(Object.keys(FB_SPECIES) as (keyof typeof FB_SPECIES)[]))
const kin = thing<Kin>({ who: num, name: str, species, genes, of: orNull(pair(num, num)), born: num })
const order = thing<Order>({ key: num, id: str, whom, wants: whole(asked), gives: maybe(asked) })
const jar = thing<Jar>({ trait, copy, of: orNull(str) })
const breed = thing<Breed>({ name: str, species, shows: whole(asked) })
const looks = thing<LooksFor>({ drawn: bool, letters: bool, coats: list(oneOf(...COPIES.coat)), sizes: list(oneOf('small', 'big')), pairs: list(pair(num, num)), homes: flag })
const homes = thing<NonNullable<Bred['homes']>>({ sent: list(thing<Home>({ name: orNull(str), species, to: num, day: num })), n: num })
const bred = thing<Bred>({
  looks: maybe(orNull(looks)), seen: maybe(list(str)), homes: maybe(homes),
  met: list(trait), clutches: num, want: later(orNull(want), null), got: list(thing<Bred['got'][number]>({ want, who: num, day: num })), kin: list(kin), asked: later(orNull(thing<NonNullable<Bred['asked']>>({ species, what: asked, on: num })), null),
  orders: list(order), filled: num, lastOrder: num, wrote: maybe(list(str)), jars: list(jar), breeds: list(breed), bought: recordOf(species, num),
})

const hunt = thing<Hunt>({
  day: num, back: num, hurt: num, animals: list(thing<Hunted>({ name: str, species, fate: oneOf('home', 'carried', 'shot', 'dead', 'gone'), by: orNull(oneOf('team', 'keepers')) })),
  trucks: list(thing<Truck>({ kind: oneOf('team', 'keepers'), men: list(str), hurt: list(str), fired: num, took: list(num), brought: list(num) })),
})
const crew = thing<Crew>({ hunt: maybe(hunt), day: num, men: list(thing<CrewMan>({ name: str, post: maybe(thing<Post>({ area: heart, building: num })) })), lost: list(thing<LostMan>({ name: str, how: oneOf('room', 'first', 'fell') })) })
const goal: Shape<Camp['by']> = { is: 'zone or town', read: (raw, on) => (raw === 'town' ? raw : heart.read(raw, on)), write: (v) => v }
const camp = thing<Camp>({ kind: oneOf('kettle', 'gramophone', 'easel', 'kite'), by: goal })
const roadThing = thing<RoadThing>({ by: goal, kind: oneOf('bench', 'lamp', 'roof', 'flowers'), ink: num, day: num })
type Did<K extends DeedKind> = Extract<Deed, { readonly what: K }>
const deed: Shape<Deed> = either<'what', Deed>('what', {
  lamp: thing<Did<'lamp'>>({ what: oneOf('lamp'), area: heart, day: num, young: species }), held: thing<Did<'held'>>({ what: oneOf('held'), area: heart, day: num, who: num, by: str }),
  way: thing<Did<'way'>>({ what: oneOf('way'), area: heart, day: num, cells: list(num), by: str }), fell: thing<Did<'fell'>>({ what: oneOf('fell'), area: heart, day: num, name: str, x: num, z: num, by: str }),
  home: thing<Did<'home'>>({ what: oneOf('home'), area: heart, day: num, pen: num, at: num }), hatched: thing<Did<'hatched'>>({ what: oneOf('hatched'), area: heart, day: num, who: num }),
  train: thing<Did<'train'>>({ what: oneOf('train'), area: heart, day: num, coaster: num, by: str }),
  dinner: thing<Did<'dinner'>>({ what: oneOf('dinner'), area: heart, day: num, pen: num }),
  led: thing<Did<'led'>>({ what: oneOf('led'), area: heart, day: num, pen: num, slept: bool, hatch: bool }), rode: thing<Did<'rode'>>({ what: oneOf('rode'), area: heart, day: num, pen: num }), bottle: thing<Did<'bottle'>>({ what: oneOf('bottle'), area: heart, day: num, young: species, who: maybe(num) }),
})
const unrest = thing<NonNullable<Isle['unrest']>[number]>({ area: heart, pen: num, at: num, since: maybe(num) })
const wish: Shape<WishId> = oneOf<WishId>(...Object.values(WISHES).flatMap((all) => all.map((w) => w.id)))
const letter = namesOf<LetterId>({ council: 1, tourism: 1, paper: 1, investors: 1, airline: 1, television: 1, cruise: 1, record: 1 })
const partyKind = oneOf<PartyKind>('sees', 'rail', 'quiet', 'sets')
const againKeys = Object.keys(AGAIN) as AgainKey[], said: Shape<Said> = oneOf<Said>(...againKeys.map((k): Said => `again:${k}`), ...(Object.keys(GREAT) as GreatKey[]).map((k): Said => `great:${k}`))
/** Who wrote is only remembered: one nobody knows any more is nobody's to answer. */
const wrote = str as Shape<Said | FirstKey>
const sets = thing<Sets>({ piece: oneOf<Sets['piece']>('ride', ...(Object.keys(SCENERY) as SceneryKind[])), n: num, at: oneOf('pen', 'landing') })
const friend = thing<Friend>({ kind: offerKind, nth: num })
const party = thing<Party>({ friend: maybe(friend), kind: partyKind, nth: num, on: num, by: num, paysM: num, who: whole(num), how: maybe(oneOf('water', 'window', 'rail', 'loop')), sets: maybe(sets), said: maybe(said), ride: maybe(str), way: maybe(oneOf('animal', 'resort', 'built', 'set')), costM: num, fewer: maybe(num), most: maybe(num), yes: flag })
const farLine = thing<FarLine>({ ...anyLine, posts: whole(thing<FarPost>({ zone: heart, post: farPost })) })
export const isleShape: Shape<Isle> = thing<Isle>({
  seed: num, day: num, cashM: num, loanM: num, guests: num, planes: num, most: maybe(num), sat: maybe(num), brought: maybe(list(brought)), asked: maybe(list(namesOf(SCENERY))), seat:maybe(thing<SeatTold>({ since: num, on: maybe(num), said: flag })), hatch: maybe(num), town: bool, townIs: maybe(thing<TownIs>({ name: maybe(str), roofs: maybe(str), statue: maybe(thing<NonNullable<TownIs['statue']>>({ species, name: str, coat: maybe(str), genes: maybe(genes) })) })), areas: list(area), crates: list(priced(crate, (c) => FB_SPECIES[c.species].priceM), 'animal'), nextCrate: num, far: maybe(list(priced(farLine, (l) => l.costM), 'gondola')), farBack: notKept, gondola: maybe(thing<LineCrate>(lineCrate)), drawings: maybe(list(drawing)),
  since: later(num, BEFORE_ISLE),
  letter: thing<Isle['letter']>({ open: num, by: num, late: bool, waits: flag, at: maybe(num), decided: list(thing<LetterOutcome>({ id: letter, day: num, how: oneOf('met', 'late', 'missed') })), from: maybe(num), ask: maybe(num), paysM: maybe(num) }),
  ownDays: maybe(list(thing<OwnDay>({
    on: num, hung: num, name: str, words: str, area: heart, who: thing<OwnDay['who']>({ area: heart, pen: num, name: str, species, coat: maybe(str) }), walk: list(thing<Goer>({ area: heart, pen: num, name: str, species, float: bool })),
    past: whole(num), sky: whole(num), water: whole(num), ride: orNull(num), rideName: orNull(str), paidM: num, came: maybe(num), guests: orNull(num),
  }))),
  camps: maybe(list(camp)), byRoad: maybe(list(roadThing)),
  host: maybe(thing<Host>({ says: oneOf('asks', 'later', 'yes', 'no'), on: num, planes: flag, left: maybe(num) })), stone: maybe(thing<StoneAsked>({ names: list(str), on: num, yes: flag })), litter: maybe(list(thing<Litter>({ what: oneOf('helicopter', 'jeep', 'tree'), x: num, z: num, turn: num, day: num }))), crew: maybe(crew), deeds: maybe(list(deed)), seenWhy: maybe(list(namesOf<DeedKind>(DEEDS.days))), fell: maybe(list(thing<NonNullable<Isle['fell']>[number]>({ name: str, x: num, z: num }))), party: maybe(party), parties: maybe(list(thing<PartyOutcome>({ kind: partyKind, day: num, how: oneOf('met', 'missed', 'no'), who: whole(num), friend: maybe(friend), said: maybe(wrote) }))),
  wishes: recordOf(heart, num), order: maybe(recordOf(heart, list(wish))), asks: recordOf(heart, num), nights: list(thing<Night>({ day: num, beds: num, inM: num, outM: num, by: maybe(books) })), shut: list(thing<Isle['shut'][number]>({ area: heart, pen: num, until: num })),
  talk: later(orNull(talk), null), met: list(caseKind), outs: num, unrest: maybe(list(unrest)), first: maybe(thing<NonNullable<Isle['first']>>({ area: heart, pen: num })), storms: maybe(stormsShape(maybe(heart))), lastOut: later(orNull(thing<NonNullable<Isle['lastOut']>>({ area: heart, pen: num })), null), lastOver: num, ended, big: orNull(thing<NonNullable<Isle['big']>>({ on: num, came: orNull(num) })), nears: maybe(num), bred, gone: maybe(list(str)), lost: maybe(list(lost)), lostKeys: maybe(num),
  given: maybe(list(thing<Given>({ kind: givenKind, nth: num, species, name: str, who: maybe(num), on: num, came: flag }))),
}, isleDated)

/** What of the island's clock is kept: what has happened has been shown. */
export type IsleKept = Omit<IsleRun, 'walks' | 'began' | 'events' | 'told'> & { readonly walks: ReadonlyMap<HeartId, WalkKept> }
export const isleRunShape: Shape<IsleKept> = thing<IsleKept>({
  isle: isleShape, tick: num, inM: num, outM: num, by: maybe(books), cut: bool, escape: orNull(thing<NonNullable<IsleRun['escape']>>({ area: heart, case: caseShape, tick: num })), walks: mapOf(heart, walkShape),
})
