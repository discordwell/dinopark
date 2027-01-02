/**
 * The night across the island (notes/design/12-the-night-across-the-island.md; R339 to R343): the big night as a journey through
 * the areas the player lives in, an area, a road, an area, to the town. Each leg is a level of the one night (`BreachLevel`), one at a
 * time; what goes on from leg to leg is here (`Journey`), beside the night's own state, and what he carries (src/core/journey/carry.ts).
 *
 * Named by its data: the journey (which areas, in what order, which are done, the clock), a road (its two ends, its country, who is
 * out on it) and what stands on it. Absent `BreachAct.journey`, every night is as it was.
 */
import type { Vec2 } from '../core/geom/vec2.ts'
import type { Genes } from '../core/data/genes.ts'
import type { HeartId, Kind } from '../core/data/areas.ts'
import type { ZoneOn } from '../core/squares/zones.ts'
import type { Silence } from '../core/data/silences.ts'
import type { PassingKind } from '../core/data/passing.ts'
import type { PackSpecies, ParkStray, SpeciesId } from './park.ts'
import type { LandCharacter, LandWay } from './land.ts'
import type { ActorId, PackId, PenId, Tick } from './ids.ts'
import type { Joke } from './houses.ts'
import type { FirstTime, MetBelow } from './room.ts'
import type { LevelAnimal } from './level.ts'
import type { LiftOf, OwnLine } from './ownPark.ts'
import type { Dress } from '../core/data/dresses.ts'
import type { LaterId } from '../core/data/laterHalls.ts'

/** Where a road goes: an area he has still to see to, or the town, whose gate is the last. */
export type Goal = HeartId | 'town'
/** What he called his zones, where he gave them a name. */
export type ZoneNames = Readonly<Partial<Record<HeartId, string>>>

/** One leg of the night. */
export type Leg =
  | { readonly kind: 'area'; readonly area: HeartId; /** R427: what the night had had of his hunters as this leg was laid: laid again it is the same. Absent: a night from before that. */ readonly had?: HadHunters;
    /** Left in by a night of writing 5 or 6 (keep/nightKeep.ts), and laid by the rules of then: `Laying.laidBy`. */ readonly laidBy?: 6;
    /** It was laid before 2026-12-31, and its rounds are as they were (Laying.rounds). */ readonly rounds?: 'beside' }
  | { readonly kind: 'road'; readonly road: RoadSpec; /** The zone he was headed for and could not be let into (journey/layAnyway.ts): this road goes on from its gate. Absent: he comes out of a zone. */ readonly locked?: HeartId }

/** R427: where one of his hunters lives by day: a pen or a range of an area, by its number there; one with a name that runs on a range (R425) by its own; one that is for sale (R431) by its kind's (data/journey.ts `FOR_SALE`). */
export interface HomeOf { readonly area: HeartId; readonly home: number }
/** R427: who one of the night's hunters is by day: one with a name, as he has it, or, without, one of so many on a range. */
export interface HunterIs extends HomeOf { readonly name?: string; readonly coat?: string; readonly genes?: Genes }
/** So many of a kind that can come: one with a name, or heads of a range. */
export interface HuntersOf extends HunterIs { readonly species: PackSpecies; readonly n: number; /** One with a name that runs on a range (R425): which. */ readonly range?: number }
/** R427: whom of his a leg can have: the named of this area's own pens; the others, in the order they come (those of one entry by turns, the most first); `back`: the named that have walked tonight and live, once the others are out; and the kind he owns most of, for where he has too few. */
export interface HisHunters { readonly here: readonly HuntersOf[]; readonly come: readonly (readonly HuntersOf[])[]; readonly back: readonly HuntersOf[]; readonly most: PackSpecies;
  /** R431: with too few of them nobody else comes: the places are left open, and those he has are met again. `rest`: whoever waits in an area still to come, for a leg that would have next to nobody. Absent: a night from before that, with others in their stead. */
  readonly again?: { readonly rest: readonly HuntersOf[]; /** So many of `come` and `back` are on this leg at the most: one is kept back for each area still to come that has none of its own. */ readonly most: number } }
/** R427: what the night has had of them: those that have walked, by their homes, and the last leg they were on (0 the landing, 1 the road out of it); and how many of them fell. */
export interface HadHunters { readonly came: readonly (HomeOf & { readonly n: number; readonly leg: number })[]; readonly fell: readonly (HomeOf & { readonly n: number })[]; 
  /** R431: how many without a name each of his ranges had as the night began: a night on which the same ones come again. Absent: one from before that, which keeps the hunters it has. */
  readonly heads?: readonly (HomeOf & { readonly n: number })[]
  /** R431: what each of those with a look of its own that has walked has of the night: where a round of his went into it, how often, and what it knows of him (`PairMind.his`). */
  readonly marks?: readonly HunterMark[] }
export interface HunterMark extends HomeOf { readonly hurt?: { readonly where: 'tail' | 'left' | 'right'; readonly times: number }; readonly his?: { readonly times: number; readonly hurt?: true; readonly met?: true }; readonly had?: number }
/** R427: a pair out on a road: its kind, and who each of the two is; null: nobody he knows; none at all (R431): nobody is at that place yet. */
export interface RoadPair { readonly species: PackSpecies; readonly who: readonly (HunterIs | null)[] }

export interface Journey {
  /** R381, 2026-12-28: where a road goes by a zone he has seen to its entrance stands there, shut (areas.ts shutOn). Absent: a night from before, whose roads have only those of areas it does not go through. */
  readonly seenTo?: true
  /** R448: under every zone after the first of its kind lies a small room (ZoneRoom.plan). Absent: a night from before 2026-12-28, whose halls are their kinds' whole ones. */
  readonly small?: true
  /** R446: how its first scene goes. Absent: a night from before 2026-12-27. */
  readonly opens?: 'shutters'
  /** 691: the one high land the night goes to has no cable to its hall, and his map marks none (paper/isle.ts). Absent: it has one, or there is no such land, or several, or a night from before 2026-12-29. */
  readonly noCable?: true
  /** R446: what had the man before the tunnel's door, for what is said of him at the end. */
  readonly eaten?: SpeciesId
  /** R427: what the night has had of his hunters. Absent: a night from before that; its pairs are of the kinds of each area's own pens. */
  readonly hunters?: HadHunters
  /** The areas of the night, the landing first: every one of his in which animals live (R449); in a night begun before 2026-12-28 four at the most. */
  readonly areas: readonly HeartId[]
  /** R335: the opening's animal, whose own area he left it in: it has the walk to the town. Absent: not known yet, or none is out. */
  readonly big?: BigOut
  /** 420: the guests that were on the island as the night began, and how many of them were gone by the town road before its gate was shut: the rest nobody has found (the morning has them: MORNING.guests). Absent: a night left by an older version, or no guests. */
  readonly guests?: { readonly on: number; readonly out: number }
  /** Every area that is his, for the paper's second sheet. */
  readonly owns: readonly HeartId[]
  /** What he called them. Absent: nothing. */
  readonly names?: ZoneNames
  /** R449: which squares of the island they lie on, and where their roads come in, the landing first (squares/zones.ts). */
  readonly zones: readonly ZoneOn[]
  /** Those he has come to, in his own order; the last is the one he is in, or came from. */
  readonly seen: readonly HeartId[]
  /** Those whose sensor he has torn out. */
  readonly done: readonly HeartId[]
  readonly leg: Leg
  /** The night's clock as this leg began, ticks: the leg's own tick goes on from it. */
  readonly before: Tick
  /** R389: what he did tonight for an animal, unasked, and the area where the morning has it (of a road's, the area it led to). Absent: nothing. */
  readonly did?: readonly { readonly area: HeartId; readonly what: Deed }[]
  /** What each area he has left was like as he left it, for the morning after. */
  readonly past: readonly LeftArea[]
  /** R445: the roads of the paper's that he has struck out, for he has seen them shut (journey/struckOut.ts). Absent: none. */
  readonly shutRoads?: readonly PrintedRoad[]
  /** R394: the men who fell on the roads he has been over, each at its place on the island, metres: a wreath lies there by day. */
  readonly fell?: readonly { readonly name: string; readonly at: Vec2 }[]
  /** R371: something large has stood across the road in his lamps tonight: it is met once (playtest far-5: "the same scene again"). */
  readonly crossed?: true
  /** R371: an area's largest animal has gone by before him tonight (core/journey/goesBy.ts): once. Absent: not yet. */
  readonly goneBy?: true
  /** R390: the pens whose animal has stood before him in the area he is in (core/journey/stood.ts). */
  readonly stood?: readonly number[]
  /** R409: what lies about in the areas and on the roads he has been over. */
  readonly litter?: readonly LitterThing[]
  /** R399, of the area he is in (core/journey/deeds.ts): the rounds he has fired in it, the squares he has gone over on foot, and the pens whose animal stood before him while his gun was loaded. */
  readonly shots?: number
  readonly trod?: readonly number[]
  readonly faced?: readonly number[]
  /** The pens whose animal he has hit with a round. */
  readonly struck?: readonly number[]
  /** The pen of one of his that eats plants, into which he had something after him that came in there too, and how its own took it. */
  readonly led?: LedInto
  /** R438: the coaster of his that he has ridden in the area he is in, once he was home on it. */
  readonly train?: number
  /** R381: the areas whose animal has come to their fence to him tonight: each once. */
  readonly met?: readonly HeartId[]
  /** What he has been told the first time (RoomsNight.first): it is not said again in the next area. */
  readonly told?: readonly FirstTime[]
  /** R415: the houses' jokes that have been told tonight (RoomsNight.jokes). Absent: none. */
  readonly jokes?: readonly Joke[]
  /** R354: what has happened to him in the tunnels (RoomsNight.below): none of it a second time tonight. */
  readonly below?: MetBelow
  /** R418: the cars he has had tonight, on the roads behind him. Absent: none. */
  readonly cars?: CarsHad
  /**
   * R434, 650 (playtest day-7, of the hall under the stables, where one trestle has no saddle and scrapes lead away from it: "somebody took that saddle in a hurry and rode. Nobody says a word of it"): the one of his that the grooms can
   * saddle on whose back that was. Its pen stands open tonight, and on one road of the night it is met, with nobody on it. `met`: he has. Absent: he has no such animal, or a night from before that.
   */
  readonly rode?: HisOut & { readonly met?: true }
  /** R434: what of the open land's things he has come by on the roads behind him, once for each time: none is met a third time. Absent: none. */
  readonly field?: readonly FieldKind[]
  /**
   * He is through the gate at the leg's end, on the way to `to`, since `at`: its leaves shut behind him. He may stand there and look about as long as he likes; once
   * they are shut and he goes on along the road, `goes`, it grows dark, and the next leg begins as soon as it is laid (src/core/journey/legs.ts `nextLeg`). Absent: he is on the leg.
   */
  readonly through?: { readonly to: Goal | 'road'; readonly at: Tick; readonly goes?: Tick; /** What was close behind him, which runs into the shut leaves. */ readonly after?: 'headline' | ActorId; /** He came under it from its outer side: it is dark at once, for beyond it lies the ground he knows. */ readonly inward?: true }
}

/** R399, R436: what he has done in the area he is in: what is taken back of it when he falls there. */
export type Deeds = Pick<Journey, 'shots' | 'trod' | 'faced' | 'struck' | 'led' | 'train'>

/** `slept`: whoever lives there lay asleep from then on, as far as he was in that area; `hatch`: one of them stood over its hatch while he was down there. */
export interface LedInto { readonly pen: number; readonly slept: boolean; readonly hatch: boolean }
/** R389: what he can have done for an animal that nobody asked of him: the lamp of the hatchery (core/data/halls.ts), a bottle there (R433, core/data/bottles.ts), and an area's own (`UnaskedWhat`). */
export type Deed = 'lamp' | 'bottle' | UnaskedWhat

/** R409: something that lay about on his way, at its place on the island's map, metres; `turn`: its front, radians from +Z toward +X (a tree lies along its own X). */
export interface LitterThing { readonly what: 'helicopter' | 'jeep' | 'tree'; readonly x: number; readonly z: number; readonly turn: number }
/** An area as he left it: whose pens stood open, who died there of its own, and which of the men fell and where. */
export interface LeftArea {
  /** R389: the pens whose animals know him since: he has stood by them at their fence, or one bit him and he let it live. Absent: none. */
  readonly knows?: readonly number[]
  readonly area: HeartId
  readonly broken: readonly number[]
  readonly dead: readonly { readonly home: number; readonly count: number }[]
  /** `forHim`: he took what was meant for the player. */
  readonly fallen: readonly { readonly name: string; readonly at: Vec2 | null; readonly forHim?: true }[]
  /** R390: the pens whose animal stood before him, and lived as he left. Absent: none, or a night from before 2026-12-26. */
  readonly seen?: readonly number[]
  /** R399: the squares he went over on foot; the pens he faced with a loaded gun, and fired none of it there; and what lay by the cold nest whose lamp he lit. */
  readonly trod?: readonly number[]
  readonly held?: readonly number[]
  readonly struck?: readonly number[]
  readonly lamp?: SpeciesId
  readonly led?: LedInto
  /** R433: whom he gave a bottle in the hatchery's hall; `who`: his number, where it is one of the player's own yard. */
  readonly fed?: { readonly young: SpeciesId; readonly who?: number }
  /** R435: the pen whose animal had its dinner that night, for he took it to her. */
  readonly dined?: number
  /** R438: the coaster of his that he rode there. Absent: none. */
  readonly train?: number
}

/** How an area of the journey is laid, where that is not as the night of one level is (src/core/breach/oneNight.ts). */
export interface Laying {
  /** One keepers' hall with a tunnel to every pen near enough, in place of a room a zone (R339). */
  readonly halls: 1
  /** What its order in the night has done to it (R341): 0 as it was, then hurt, lost, theirs. */
  readonly late: number
  /** His chair is in it, with the guard post and the airfield: he does not come to it by road. */
  readonly chair?: true
  /** The zone it is: a leg of the journey always says so (journey/legs.ts layingOf), a hall laid by itself does not. */
  readonly area?: HeartId
  /** R354: whose hall it has: its kind's own (src/core/data/halls.ts). */
  readonly hall: Kind
  /** R448, R449: which small room lies under it in place of that hall (ZoneRoom.plan), and what the keepers' own things in it are dressed as (ZoneRoom.wears). Absent: it is the first of its kind. */
  readonly plan?: LaterId
  readonly wears?: Dress
  /** R371: what it does to him to see to its sensor (src/core/data/silences.ts). Absent: it is the night's first. */
  readonly silence?: Silence
  /** What is set where its ways are emptiest (src/core/journey/finds.ts). Absent: nothing. */
  readonly finds?: readonly FindKind[]
  /** R377: the small things of its emptiest places (src/core/journey/passing.ts). Absent: none. */
  readonly passing?: readonly PassingKind[]
  /** R402: what the high land's old lift wears, where he hung no line there. Absent: it is not the high land, or he hung none anywhere and has no animal there. */
  readonly lift?: LiftLook
  /** R427: whose its hunters are. Absent: a night from before that. */
  readonly his?: HisHunters
  /** R446: it begins with the shutters and the man outside. Absent: a night from before that, whose ground is laid as it was. */
  readonly opens?: 'shutters'
  /** One he was in before the version changed (writing 6 and 5): the radio stands where no leaves were asked (breach/radioPlace.ts), and what lies along his ways ends where they broke off (ground/ways.ts BY_BROKEN_WAYS). */
  readonly laidBy?: 6
  /** Its pens' rounds go by the iron grates in them as they did before 2026-12-31: a night begun before that, on the ground it was left on. Absent: they go over them (breach/overGrates.ts). */
  readonly rounds?: 'beside'
}
/** R402: the cabins and colours of the line he hung elsewhere on the island, and the head of the animal of the high land he did most for (src/core/journey/legs.ts). 630: not its name, which is that line's own, where it hangs. */
export type LiftLook = Partial<Pick<OwnLine, 'cabin' | 'ink'>> & { readonly head?: NonNullable<LiftOf['head']> }

/** A battery lamp left burning by a pushchair on its side; a set somebody left playing; a flare that has just been lit; a balloon under the one lamp that stands alone. */
export type FindKind = 'lamp' | 'radio' | 'flare' | 'balloon' | StillKind | 'brood'
/**
 * R386: what lies at a light out by a road of the night (src/core/journey/atLights.ts): something somebody left a minute ago, still going, and some of it stops as he comes to it (AT_LIGHTS.stops); and `brood`: small ones asleep in the
 * warmth under it, who run.
 */
export const STILL_KINDS = ['bicycle', 'kettle', 'swing', 'telephone', 'raincoat', 'telescope', 'easel', 'gramophone', 'tap', 'kite'] as const
export type StillKind = (typeof STILL_KINDS)[number]
/** R432: those of them that belong to somebody who is there on ordinary evenings (core/journey/camps.ts). */
export type CampKind = Extract<StillKind, 'kettle' | 'gramophone' | 'easel' | 'kite'>
/** Where theirs lies: at the tall thing by the road before the gate of `by`, by day and by night. */
export interface Camp { readonly kind: CampKind; readonly by: Goal }
/** Theirs on a road of the night. `over`: he has come out of that gate again, and what went on there as he went in has come to its end. */
export interface CampOnRoad extends Camp { readonly over?: true }
/** What of the garden he may set for them by the road (core/areas/roadThings.ts), one of each at each place of theirs. */
export type RoadKind = 'bench' | 'lamp' | 'roof' | 'flowers'
/** `ink`: its colour, by its place in the garden's inks; `day`: isle.day it was set on. */
export interface RoadThing { readonly by: Goal; readonly kind: RoadKind; readonly ink: number; readonly day: number }
/** The same as it stands on a road of the night. `burns`: a lamp that has not gone out. */
export interface RoadThingAt extends Pick<RoadThing, 'by' | 'kind' | 'ink'> { readonly at: Vec2; /** As an entity's. */ readonly facing: number; readonly burns?: true }
/** Those of them his hand can do something for (journey/byHand.ts). */
export type LeftKind = Extract<StillKind, 'telephone' | 'tap' | 'gramophone'>
/** One he has had his hand at, by its number among the finds: how far it is wound or shut, 0 to 1; since when it is done. */
export interface HandledFind { readonly find: number; readonly share: number; readonly done?: Tick }
export interface Find {
  readonly kind: FindKind
  readonly at: Vec2
  /** As an entity's: 0 leaves its front at +Z. */
  readonly facing: number
  /** R432: it had come to its end before he came: the kettle has boiled dry, the record has run out. */
  readonly over?: true
  /** It goes on where he built it (13 "People", breach/ownFolk.ts): of which piece of his, how high over the ground, how large beside the one by a road, and from how far his hand gets to it where that is not as by a road. Absent: the night set it there. */
  readonly on?: { readonly piece: number; readonly up: number; readonly size: number; readonly reach?: number }
}

/** R377: a place on his way where one of the small things may happen (src/core/journey/passing.ts): where, which way his way goes there, and to which side of it. */
export interface PassingPlace { readonly at: Vec2; readonly on: Vec2; readonly hand: 1 | -1 }
/** The places of a leg, and the things it has for them, in their order. */
export interface PassingLevel { readonly places: readonly PassingPlace[]; readonly kinds: readonly PassingKind[] }
/** The same as it goes: since when he has heard and met nothing living; and each that has been: what, at which place, when, how far he had walked by then, whether he came from the other side. */
export interface PassingNight { readonly quiet: Tick; readonly met: readonly { readonly what: PassingKind; readonly place: number; readonly since: Tick; readonly from: number; readonly back: boolean }[] }

/** The opening's animal as it goes from its own area to the last road: its kind and what he gave it. */
export type BigOut = Pick<LevelAnimal, 'species' | 'coat' | 'genes'> & { /** R435: she has had her dinner, for he took it to her. */ readonly fed?: true }

/** Whose print it is: a raptor's, one of the crested ones', a plant-eater's, a tyrannosaur's; `many`: a piece of ground that a great many of them went over. */
export type PrintOf = 'raptor' | 'crested' | 'heavy' | 'king' | 'many'

/**
 * R377: once the last of the night's sensors is out, all that hunts goes one way, to the town, and leaves this on the ways of the last area (where nothing of it is seen before that) and on the road to
 * the town (`BreachLevel.tide`; laid by src/core/journey/tide.ts, stepped by src/core/breach/tide.ts).
 */
export interface TideLevel {
  /** A print where a foot stood, all of them pointing one way (`facing` as an entity's). */
  readonly prints: readonly { readonly at: Vec2; readonly facing: number; readonly of: PrintOf }[]
  /** What was left lying on that way: what one of them was eating; a visitor's thing one of them had carried so far. */
  readonly left: readonly { readonly what: 'kill' | 'toy'; readonly at: Vec2; readonly facing: number }[]
  /** The way they went, from the middle of this ground on and out of it: the far calls come from along it. */
  readonly way: readonly Vec2[]
  /** Who calls out there: the kinds of this ground, those that hunt first. */
  readonly kinds: readonly (SpeciesId | PackSpecies)[]
  /** A run of wire beside the last area's gate, bay by bay; they went over the bay `over`. */
  readonly wire?: { readonly bays: readonly { readonly at: Vec2; readonly facing: number }[]; readonly over: number }
  /** Where one of them stands and looks after the others, and by what way it goes at last. */
  readonly stands?: { readonly at: Vec2; readonly goes: readonly Vec2[] }
}

/** R377: the same as it goes (`BreachState.tide`): there from the moment the last sensor is out. */
export interface TideNight {
  /** Those that have gone: on no ground of his any more. */
  readonly out: readonly ActorId[]
  /** Since he first had a lid up after it. */
  readonly up?: Tick
  /** The one that stands by the gate; since when he has had it before him; since when it goes after the others. */
  readonly one?: { readonly id: ActorId; readonly seen?: Tick; readonly goes?: Tick }
}

/** What a road is laid from: the same spec gives the same road. */
export interface RoadSpec {
  readonly seed: number
  readonly from: HeartId
  /** What he called his zones, and where they lie (Journey.names, zones). */
  readonly names?: ZoneNames
  readonly zones: readonly ZoneOn[]
  /** Where its arms go, in the order the signpost at the fork has them; one: no fork. */
  readonly to: readonly Goal[]
  /** How many areas he has seen to by now: what is left of the night's order out here (R341). */
  readonly late: number
  /** How bad each place its arms go to is by now, 0 to 3 (R341): the smoke over it. */
  readonly bad: readonly number[]
  /** R335, on the road to the town alone: the opening's animal, which is on it. */
  readonly big?: BigOut
  /** The kinds that live wild between the areas and are large: one of them has this road (R343). */
  readonly wild: SpeciesId
  /** The kinds of the island's own that hunt out here (R141). */
  readonly hunters: readonly PackSpecies[]
  /** R427: the pairs that are out on it, the first of them first, as many as a road can have. Absent: a night from before that; they are of `hunters`, by turns. */
  readonly pairs?: readonly RoadPair[]
  /** R371: nothing stands across it in a jeep's lamps: that has been tonight. */
  readonly crossed?: true
  /** R418: how many cars he has driven tonight as he comes out on it, and whether one has died under his hand: its own has the next one's scene (journey/carScenes.ts). Absent: a night from before 2026-12-27, whose cars go by the road's number. */
  readonly cars?: CarsHad
  /** R418: one of those that hunt on it is alone, tonight on this road and on no other (breach/animals/lonely.ts). */
  readonly lone?: true
  /** Those that got away by day and are met on this road (R331, R343), by name and in their colours. */
  readonly strays: readonly ParkStray[]
  /** R381: his areas that are not the night's: where the road goes by one its entrance stands shut (shutGates.ts). Absent: he has none, or a night from before. */
  readonly shut?: readonly ShutArea[]
  /** R449: areas he has still to see to and that none of its arms goes to: no road off it that lies shut is one of theirs. Absent: there are none. */
  readonly later?: readonly HeartId[]
  /**
   * The areas he has seen tonight in their order, the one this road leaves the last: a road off it that he came along may lie shut by now, but his pen leaves it alone; and none lies shut that leads to the town or to an area he
   * has still to see to, however far behind another. Absent: a road from before 2027-01-02, on which the town's was shut and lay open again on the last one.
   */
  readonly came?: readonly HeartId[]
  /** R437: a road he was on before 2026-12-27, whose bends were by chance: it goes on as it lay (journey/byChance.ts). Every other turns as the paper has it. */
  readonly byChance?: true
  /**
   * A road he was on before the version changed: in one of 4 and before (306) the town's wall may stand across another gate (breach/townWall.ts `roadWalls`), in one of 3 and before (305) a hut where its land ends (road.ts `hutsOf`),
   * and in one of 2 two of its gates nearer than AS_PRINTED.gatesLeast.
   */
  readonly laidBy?: 2 | 3 | 4
  /** R432: what those left who sat by it in the evening (camps.ts). Absent: a night from before 2026-12-27, whose stills lie wherever its road's number has them. */
  readonly camps?: readonly CampOnRoad[]
  /** Those of the ten that stand on his land because he built them, and by none of its roads (breach/ownFolk.ts). Absent: he built none. */
  readonly built?: readonly StillKind[]
  /** R432: what he had set for them there. Absent: nothing. */
  readonly things?: readonly RoadThing[]
  /** R434: its open land has something on every straight way (fieldPlaces.ts), and whom of his is out there. Absent: a night from before that, whose land is as it was. */
  readonly field?: FieldSpec
}

/** R437, R445: what an animal has done to a road of the paper's that he cannot go tonight, before the reserve's wire that it dragged over it: the telephone's mast torn down, a lorry thrown over, a shuttle on its side with claws gone through its roof; `wire`: that alone. */
export type StubBy = 'mast' | 'truck' | 'bus' | 'wire'
/** A piece of a road as the island's sheet has it, metres of the island: from the junction on. */
export interface PrintedRoad { readonly from: Vec2; readonly to: Vec2 }
/** One as it leaves the road: at which place of its middle, the way it goes, how far to where it is shut, which place its board names, and how the paper has it. */
export interface RoadStub { readonly at: Vec2; readonly out: Vec2; readonly far: number; readonly to: Goal; readonly by: StubBy; readonly printed: PrintedRoad; /** He came along it tonight: whatever lies there now, his pen does not strike it out. */ readonly came?: true }

/**
 * R434: what stands by itself in the open land between the roads (data/field.ts): hives, a scarecrow in a visitor's raincoat, a line of washing, a horse trough, a boat turned over, a field gate, a balloon caught on a fence, a hat put on a
 * post, a weathercock, a hay rick, two poles with a wire that sings, a dovecote, a visitor's umbrella that the wind turns over; `bench`, on the one rise a road has; a hay
 * cart on its shafts, a child's paper windmills in the grass, an empty cage on a pole.
 */
export const FIELD_KINDS = ['umbrella', 'hives', 'scarecrow', 'washing', 'trough', 'skiff', 'gate', 'balloon', 'hat', 'vane', 'rick', 'poles', 'doves', 'bench', 'cart', 'whirls', 'cage'] as const
export type FieldKind = (typeof FIELD_KINDS)[number]
/** `facing` as an entity's: 0 leaves its front at +Z. */
export interface FieldThing { readonly kind: FieldKind; readonly at: Vec2; readonly facing: number }
/** Those of his that eat plants and stood OUT on the board of the hall he comes from: each by its area and pen there. */
/** `saddled`: the one that somebody rode away on (Journey.rode). */
export interface HisOut extends Dear { readonly area: HeartId; readonly pen: number; readonly saddled?: true }
/** `had`: what of it he has come by tonight, once for each time (Journey.field). */
export interface FieldSpec { readonly his: readonly HisOut[]; readonly had?: readonly FieldKind[] }
/** Where one of them stands, and the way its body looks; `along`: it goes beside him for a bit. */
export interface HisOutAt extends HisOut { readonly at: Vec2; readonly facing: number; readonly along?: true }
/** The same laid. */
export interface FieldLevel { readonly things: readonly FieldThing[]; readonly his: readonly HisOutAt[]; readonly prints: TideLevel['prints'] }
/** What it does: feeds or sleeps where it stands; has its head up and looks at him; goes along beside him; stands again, where it has come to; runs from a shot, and is gone. */
export interface HisOutNight { readonly does: 'feeds' | 'looks' | 'along' | 'stands' | 'runs' | 'gone'; readonly since: Tick; readonly at: Vec2; readonly facing: number; /** Metres it has gone beside him; the side of him it goes on (1: his right). */ readonly went: number; readonly hand?: 1 | -1; /** When it first had him in its eye. */ readonly met?: Tick }
/** `gates`: by the thing's number, how far the leaf stands open, 0 to 1, to which side (1: toward its front), since when it gave; since when he is out of its swing; and when it fell to again. */
export interface FieldNight { readonly his: readonly HisOutNight[]; readonly gates: Readonly<Record<number, { readonly open: number; readonly to: 1 | -1; readonly gave: Tick; readonly left?: Tick; readonly fell?: Tick }>>; /** The things he has come by, by their numbers. */ readonly by: readonly number[] }

/** R418: how many cars he has driven tonight, and whether one with its battery all but flat has died as he turned the key. */
export interface CarsHad { readonly drove: number; readonly died?: true }

/**
 * An area of his that the night does not go through, or that he has seen to, and whoever of its animals he has done most for; `dear` absent: none comes to him here (it has tonight already, or there is none).
 * `near`: its entrance stands close by where his map has it or nowhere, one on the road at the most, the first of them there is a good place for, and what is behind it comes without a call and keeps away from whatever hunts. Absent: a road of a night from before 2026-12-28.
 */
export interface ShutArea { readonly area: HeartId; readonly dear?: Dear; readonly near?: true;
  /** Whoever he has done most for there is one of the small ones, whether it comes tonight or not: the entrance stands nearer to the road and is lit from before its fence, or nobody would see who walks behind that (data/dear.ts). */
  readonly small?: true }
/** `carer`: which of his men looks after it by day, by his place in the roster (R410). */
export interface Dear { readonly species: SpeciesId; readonly name: string; readonly coat?: string; readonly genes?: Genes; readonly carer?: number }

/**
 * R381: what he built, as it stands from a road (core/journey/skyline.ts): bars (a coaster's rails and posts, towers, masts and the ropes between them, metres from end to end), blocks (his houses, a rock) and
 * the lights that burn there. For the eye alone.
 */
export interface Skyline {
  readonly bars: readonly { readonly a: readonly [x: number, y: number, z: number]; readonly b: readonly [x: number, y: number, z: number]; readonly thick: number }[]
  /** Half its sides, `turn` as an entity's facing, how high its walls are, and what is over them. */
  readonly blocks: readonly { readonly at: Vec2; readonly half: readonly [x: number, z: number]; readonly turn: number; readonly high: number; readonly top: 'flat' | 'roof' | 'rock' }[]
  readonly lights: readonly { readonly at: readonly [x: number, y: number, z: number]; readonly window: boolean }[]
}

/** The entrance of one, as it stands by a road: the gate's middle, the way its face looks (to the road), on which arm and how far along it, how far off its middle. */
export interface ShutGate extends ShutArea {
  readonly at: Vec2
  readonly yaw: number
  readonly arm: number
  readonly along: number
  readonly off: number
  /** The hand of the gate, along it, on which he comes who comes by the arm from its beginning: 1 its right as it looks. */
  readonly from: 1 | -1
  /** So far from the gate's middle its fence runs on that hand. Absent: as far as on the other. */
  readonly side?: number
}
/** R381: the animal behind such a gate, as it comes to him: `gate` its place in RoadLevel.shut; what it does, since when; where it stands and which way its body looks (an entity's facing); once it has called to him; `came`: when it first set out to him. */
export interface DearNight {
  readonly gate: number
  readonly does: 'waits' | 'comes' | 'stands' | 'goes' | 'runs' | 'gone'
  readonly since: Tick
  readonly at: Vec2
  readonly facing: number
  readonly called?: Tick
  readonly came?: Tick
  /** Of one behind an entrance that is `near`: how fast it goes, metres a second (absent: it has not stirred); and that it turns on the spot, after him. */
  readonly pace?: number
  readonly turns?: true
}

/** R389: an animal he has done something for by day, by its pen on this ground (core/journey/loved.ts). */
export interface LovedPen extends Dear { readonly pen: PenId }
/**
 * R389: one of them by whose pen he has stood tonight (core/breach/atHome.ts): for how many seconds he has stood there quietly by now; what it does, since when; when it was first heard, and had come; when it went
 * again. `at`: where one that is at home goes to at its fence; of one that comes in from outside where it is, the way its body looks, where it goes to and whence it came.
 */
export interface HomeNight {
  readonly pen: PenId
  readonly still: number
  readonly does: 'quiet' | 'comes' | 'stands' | 'goes' | 'runs' | 'gone'
  readonly since: Tick
  readonly called?: Tick
  readonly came?: Tick
  readonly left?: Tick
  readonly at?: Vec2
  readonly facing?: number
  readonly to?: Vec2
  readonly home?: Vec2
  /** It has had a treat from his palm, last at. */
  readonly fed?: Tick
  /** How far it was from there a little while ago, metres (AT_HOME.heldUp). */
  readonly toGo?: number
}

/** R389: what an area has for him to do for an animal, unasked (core/data/unasked.ts). */
export type UnaskedWhat = 'sling' | 'hollow' | 'net' | 'crate' | 'coat' | 'grate' | 'sack'
/** The place of it: where the hand goes, how high over the floor (or the ground), the way its front looks (an entity's facing); the zone in whose hall it is, below ground. */
export interface Unasked { readonly what: UnaskedWhat; readonly at: Vec2; readonly high: number; readonly facing: number; readonly zone?: number }
/** How far it is held, 0 to 1, and when it was done; and the small one that has come out and goes after him: where it is, which way it looks, and the way he went that it has still to go. */
export interface UnaskedNight {
  readonly share: number
  readonly done?: Tick
  readonly small?: { readonly at: Vec2; readonly facing: number; readonly path: readonly Vec2[]; readonly walks: boolean; /** The road's: it has gone off. */ readonly gone?: Tick; /** And is going: from the road, for good. */ readonly off?: true }
}
/** It is being done (`share`), or is done (1); one of his has taken a treat off his palm. */
export type UnaskedEvent = { readonly kind: 'unasked'; readonly what: UnaskedWhat; readonly at: Vec2; readonly share: number } | { readonly kind: 'fed'; readonly species: SpeciesId; readonly at: Vec2 }

/** R389, 407: the young one of the hatchery's hall as he is with it (core/breach/youngOne.ts): where it stands, and the way it looks (an entity's facing); how long he has been down by it, seconds; whether it goes a step; he has been by it (`met`); since when it lies asleep beside him. */
export interface YoungNight {
  readonly at: Vec2; readonly facing: number; readonly sits: number; readonly walks: boolean; readonly met?: true; readonly lies?: Tick
  /** R433: it has gone after a bottle: it is where its own feet have it, and the lamp's warmth no longer draws it in. Absent: it has not. */
  readonly out?: true
  /** R433: since when it is fed. Absent: it is hungry. */
  readonly fed?: Tick
}
/** R433: the young one of the player's own yard that stands there by night (core/journey/yard.ts). */
export interface YardYoung extends Dear { readonly who: number }
/**
 * R433: the feeding bottles of the hatchery's hall (core/breach/bottles.ts): the places on the shelves he has emptied; the one in his free hand, since when, how much is in it, 0 to 1, since when it is drunk from (absent:
 * nobody does now) and since when it is empty; and those he has put down.
 */
export interface BottlesNight {
  readonly gone: readonly number[]
  readonly held?: { readonly since: Tick; readonly milk: number; readonly sucks?: Tick; readonly empty?: Tick }
  readonly stands: readonly { readonly at: Vec2; readonly milk: number }[]
}
/** He has one off the shelf; has put it down; it has been drunk empty. */
export interface BottleEvent { readonly kind: 'bottle'; readonly what: 'taken' | 'down' | 'empty'; readonly at: Vec2; readonly high: number }
/** R389, 625: a telephone he has taken off its hook: when, where it is, its number among a road's finds (-1: on a tunnel's wall); and which of his men has rung, by roster place, null: none whom he has not heard of, and there is only a breath. */
export interface CallNight { readonly at: Tick; readonly place: Vec2; readonly find: number; readonly who: number | null }

/** One end of a road: the gate he comes out of, or the one he goes in at. */
export interface RoadEnd {
  /** The gate's middle, on the road. */
  readonly at: Vec2
  /** The way its face looks: along the road, into the leg (as PlayerState.yaw). */
  readonly yaw: number
  /** Where it goes; null: the way he came. */
  readonly to: Goal | null
}

/** A road as it lies (`BreachLevel.road`). */
export interface RoadLevel {
  readonly spec: RoadSpec
  /** The gate he comes out of, then one for each of `spec.to`, in its order. */
  readonly ends: readonly RoadEnd[]
  /** Where its arms part, and the signpost; null: it has one. */
  readonly fork: Vec2 | null
  /** Each arm's middle line from the gate he comes out of to its own end, every few metres. */
  readonly lines: readonly (readonly Vec2[])[]
  /** R437: how each arm goes with its printed way: metres along the one, metres along the other, corner by corner. Absent: a road from before it, by length alone. */
  readonly prints?: readonly (readonly (readonly [ground: number, paper: number])[])[]
  /** R437: the roads that leave it and are shut tonight. */
  readonly stubs?: readonly RoadStub[]
  /** What its country is made of, from the gate he comes out of on. */
  readonly country: readonly LandCharacter[]
  readonly jeeps: readonly RoadJeep[]
  /** What stops a jeep on each arm, by the arm's place in `lines`: it does not go the whole road (R340). */
  readonly blocks: readonly RoadBlock[]
  readonly posts: readonly RoadPost[]
  /** R386: what its tall things are. Absent: a road from before. */
  readonly labels?: readonly RoadLabel[]
  /** R386: the arms' names where they part. Absent: it does not part. */
  readonly turns?: readonly RoadTurn[]
  /** R381: the entrances of his areas that the night does not go through. */
  readonly shut?: readonly ShutGate[]
  /** What lies past the town's gate, on the road that goes to it (R355). */
  readonly town?: TownEnd
  /** R432: what he had set by day for those who sat here. Absent: nothing. */
  readonly things?: readonly RoadThingAt[]
  /** R434: what its open land has. */
  readonly field?: FieldLevel
}

/** A house of the town (R355): what it is drawn as (its place in data/townEnd.ts TOWN_HOUSES), its foot, and its front's facing, as an entity's. */
export interface TownHouseAt {
  readonly make: number
  readonly at: Vec2
  readonly facing: number
}

/** Past the town's gate (R355): the way down into its street, its houses, its first lamp and the places by it. */
export interface TownEnd {
  /** The gate, as its RoadEnd has it. */
  readonly gate: { readonly at: Vec2; readonly yaw: number }
  /** The middle of the way from the gate's line on, a point every few metres, with its height. */
  readonly way: LandWay
  /** The lanes off it. */
  readonly lanes: readonly LandWay[]
  readonly houses: readonly TownHouseAt[]
  /** The dry stone walls beside it, a bay each, seen from the way's side. */
  readonly walls: readonly { readonly a: Vec2; readonly b: Vec2 }[]
  readonly lamp: Vec2
  /** Where each of his men stands by the lamp, by roster place, and where once he is among them (R403). */
  readonly stand: readonly Vec2[]
  readonly among: readonly Vec2[]
}

/** R386: a keepers' board at the foot of a tall thing by the road, that says what it is and points at it (`to`, as an entity's facing). */
export interface RoadLabel { readonly at: Vec2; readonly to: number; readonly text: string }

/** R386: the name of an arm's end in lit letters at the arm's mouth, turned (`yaw`, as an entity's) to whoever comes to the fork: half as wide as it stands, and how far to the right of him it reaches. */
export interface RoadTurn {
  readonly arm: number
  readonly at: Vec2
  readonly yaw: number
  readonly half: number
  readonly to: number
}

/** A signpost by the road: a board for each of `arms` (their places in `lines`) and one back the way he came. */
export interface RoadPost {
  readonly at: Vec2
  readonly fork: boolean
  readonly arms: readonly number[]
  /** R381: it stands at the turning to a shut entrance, by its place in RoadLevel.shut, and names that alone. */
  readonly shut?: number
  /** R437: it stands where a road leaves that is shut tonight, by its place in RoadLevel.stubs: that has a board too. */
  readonly stub?: number
}

/** What a jeep wants before it runs, one thing at the most. */
export type JeepWant = 'battery' | 'key' | 'wheel'

/** A jeep as the road was laid: one that runs, or will with the one thing it wants, or a smashed one, which stands on the land as any wreck does. */
export interface RoadJeep {
  readonly id: number
  readonly at: Vec2
  /** The way its nose points (as PlayerState.yaw). */
  readonly yaw: number
  /** How far along the road it stands. */
  readonly along: number
  readonly wants?: { readonly what: JeepWant; /** Where that lies, near by. */ readonly at: Vec2; /** It is in the open bonnet of a wreck: so high over the ground, lying so, and where one stands to take it. Absent: it lies on the ground. */ readonly under?: { readonly high: number; readonly facing: number; readonly stand: Vec2 } }
}

export interface RoadBlock {
  /** `gate`: nothing lies across; it is the gate at the arm's end that it stops at. `feeds`: a bough, and what feeds on it (R418, journey/carScenes.ts). */
  readonly what: 'mast' | 'wreck' | 'bridge' | 'gate' | 'feeds'
  /** Metres along its arm, and the way the arm goes there (a yaw). */
  readonly along: number
  readonly at: Vec2
  readonly yaw: number
  /** Metres along the arm where something steps out before a jeep that has come so far: open ground on both hands, well off the river. */
  readonly crosses: number
}

/** One of the road's jeeps as it is now, in `RoadLevel.jeeps`' order (`BreachState.jeeps`). */
/** A way a jeep goes: along an arm, or back along it to the gate he came from. */
export interface JeepWay { readonly arm: number; readonly back?: true }
export interface JeepNight {
  readonly at: Vec2
  readonly yaw: number
  /** Its motor runs. */
  readonly runs: boolean
  /** Seconds its starter has gone, over all the turns of the key, and its motor after it for as long as that matters (`JEEP.key.settles`). */
  readonly turned: number
  /** The key is turned: the starter goes until it coughs or the motor catches. */
  readonly over?: true
  /** The key he turns it with is down, since before this tick; and when it last coughed. */
  readonly asks?: true
  readonly coughed?: Tick
  /** How far he leans on the wheel, -1 to 1, to the right. */
  readonly lean?: number
  /** R371: the night's first draws to this side (1: the right) until he has held the wheel against it, so many seconds by now. */
  readonly draws?: { readonly hand: 1 | -1; readonly against: number }
  /** What it wanted is in it. */
  readonly has?: true
  /** Its battery was all but flat, and gave out as he turned the key: dark and silent since this tick, until it has another. */
  readonly flat?: Tick
  /** On the road, driven: which arm, how far along it, how far off its middle (to the right), and its pace, metres a second. */
  readonly road?: {
    readonly arm: number; readonly along: number; readonly off: number; readonly pace: number
    /** R396 (journey/jeepDrive.ts): its nose points back along the road. */
    readonly back?: true
    /** Which way it takes at the fork ahead, once a key has said so. */
    readonly to?: JeepWay
    /** The hand his wheel is over to (1: the right), for how many seconds, and whether it all but stood when he put it there; what it brought about is done, or it has answered the fork, till he lets go. */
    readonly hand?: 1 | -1; readonly held?: number; readonly slow?: true; readonly done?: true; readonly answered?: true
    /** It comes round, or goes over to another arm: to that way, by that hand; `by`: for as long as he holds it there; `his`: he began it and has let go. */
    readonly goes?: JeepWay & { readonly hand: 1 | -1; readonly by?: 1 | -1; readonly his?: true }
    /** Seconds it has been caught there between two things; and since then it goes back to the middle of the road by itself. */
    readonly caught?: number; readonly comes?: true
  }
  /** It stands at what stops it for good, since this tick, and its motor is dead. */
  readonly dead?: Tick
  /** What it was held up by on the way has been: the animal across the road, in its lamps. */
  readonly met?: { readonly at: Tick; /** Which animal, and the hand it steps out from. */ readonly actor: ActorId | null; readonly hand: 1 | -1; readonly gone?: true; /** He has sounded the horn at it: it does not stay to look. */ readonly horn?: true }
  /** A large one in its way, before which it stands (journey/inTheRoad.ts): since when, where that stood and looked, the side of the road it goes off to, and whether the horn has sounded at it. Absent: none. */
  readonly before?: { readonly actor: ActorId; readonly at: Tick; readonly from: Vec2; readonly faced: number; readonly hand: 1 | -1; readonly horn?: true }
  /** One that runs beside has drawn in to his window on the `hand` side (1: the right), since when, and which way he has turned the wheel since; when the last one was there, and how many got their teeth in (journey/jeepWindow.ts). */
  readonly sill?: { readonly actor: ActorId; readonly hand: 1 | -1; readonly since: Tick; readonly turned?: 'into' | 'away'; /** R396: its first bite has shut on the frame of the window. */ readonly snapped?: true }
  readonly sillAt?: Tick
  readonly bitten?: number
  /** R418, the night's second: one alone runs beside it since then, on that hand (1: the right), and falls back from `falls` on. The third: which animal feeds across the road, when it last looked round at the horn, and
   *  whether something has set it free. All but the first: the tick its motor caught (journey/carScenes.ts). */
  readonly alone?: { readonly since: Tick; readonly hand: 1 | -1; readonly falls?: Tick }
  readonly feeds?: { readonly actor: ActorId; readonly looks?: Tick; readonly free?: true }
  readonly caught?: Tick
  /** One of its two lamps is broken, by one that came to the window while he was hurt. */
  readonly dark?: true
  /** R375: the roll of dressing that lay on the seat beside his is in his coat. */
  readonly took?: true
  /** And the rounds that lay by it. */
  readonly shells?: true
  /** E is down since he wound a dressing on at this wheel: it does not turn the key before he has let go of it. */
  readonly wound?: true
  /** Blows it has had from what came to it, and the tick of the last. */
  readonly struck: number
  readonly struckAt?: Tick
  /** R430 (journey/shutCar.ts): the door at his side in one that does not go: how far it is to, 0 standing open to 1 shut, since when it is shut; `swings`: he has let go of it on the way, and it goes by itself. Absent: as it was found, open. */
  readonly door?: { readonly shut: number; readonly at?: Tick; readonly swings?: true }
  /** Something comes: his hand goes to that door. */
  readonly comes?: true
  /** A pair that lives near has been sent to look at it since its battery gave out, or none was there to be sent. */
  readonly called?: true
  /** Behind it: how far he has stirred (`SHUT_CAR.stir`), and for how many seconds he has held the key that gets him down. */
  readonly stir?: number
  readonly holdsOut?: number
  /** The glass of that door is gone, since then: it hides nobody any more. */
  readonly broken?: Tick
  /** It was knocked against, stepped on or off: it rocks on its springs since then, as hard as that, 0 to 1. */
  readonly rocked?: { readonly at: Tick; readonly hard: number }
  /** Who looks in at him through it (journey/atTheGlass.ts). */
  readonly looks?: AtGlass
  /** What they left on the glass: a breath and where along the window, a streak and how far along it is drawn. */
  readonly breath?: readonly { readonly at: Tick; readonly ahead: number }[]
  readonly streak?: { readonly at: Tick; readonly share: number }
}

/** R430: a pair, or one alone, that looks for him in a car whose door is shut (journey/atTheGlass.ts). */
export interface AtGlass {
  readonly pack: PackId
  /** Who: the one at his window, and the other. */
  readonly who: readonly ActorId[]
  /** Since when it makes for the car; the seconds of the scene gone by, from when the first of them is there (absent: on their way); and after how many it is over. */
  readonly since: Tick
  readonly gone?: number
  readonly lasts: number
  /** They have stopped and look at him, since then: he stirred. */
  readonly stares?: Tick
  /** They have him, since then. */
  readonly found?: Tick
  /** It has looked in at him through a car's glass before tonight: it does not look for long. */
  readonly knows?: true
  /** How long the hand lamp has burned in there with one of them at the glass, seconds. */
  readonly lamp?: number
  /** The last of them has turned to look back at the car, since then. */
  readonly turns?: Tick
}

/** He is in it: which, since when, and the tick he began to get down (PlayerState.jeep). */
export interface InJeep {
  readonly id: number
  readonly since: Tick
  /** From where he got in, or where he gets down to. */
  readonly door: Vec2
  readonly leaves?: Tick
  /** 450 (far-9: "from the seat I saw only black, because I was still crouched in the car"): he was down as he got in, and sits up in it until he asks to be down again. Absent: he has. */
  readonly sits?: true
  /** The E that got him in is down yet: it pulls the door after him, where that is his to pull (shutCar.ts). Absent: he has let go of it. */
  readonly holds?: true
  /** 568: his hand went to the gun as it drove, and comes back. Absent: it did not. */
  readonly feels?: Tick
}

/** He has come to one of an area's finds (`BreachLevel.finds`). */
export type FindEvent =
  | { readonly kind: 'find'; readonly what: FindKind; readonly at: Vec2 }
  /** 570, 602, 560: he has hung up the telephone, turned off the tap, wound the gramophone; and its crank goes round under his hand. */
  | { readonly kind: 'handled'; readonly what: LeftKind; readonly at: Vec2 }
  | { readonly kind: 'winds'; readonly share: number; readonly at: Vec2 }

/** What is seen and heard of a jeep (sounds, and the tools). */
export type JeepEvent = {
  readonly kind: 'jeep'
  readonly id: number
  readonly at: Vec2
  readonly what: 'in' | 'out' | 'part' | 'fits' | 'turns' | 'dead' | 'coughs' | 'catches' | 'brakes' | 'held' | 'stops' | 'struck' | 'dark' | 'bites' | 'verge' | 'horn'
    /** R430: the starter of a flat one, the key held on; its door shut with a bang, or drawn to till it clicks; his hand closes on its handle; one of them gets up on its bonnet, treads about there, gets down; claws at the door's edge; a snort on the glass; that cracks, and goes. */
    | 'groans' | 'shuts' | 'clicks' | 'grips' | 'mounts' | 'treads' | 'dismounts' | 'claws' | 'fogs' | 'cracks' | 'breaks'
}
