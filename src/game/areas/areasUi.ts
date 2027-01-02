/**
 * The areas' panels in plain DOM (builder/panels.ts's look), beside the zoo's own (running/hud.ts: the letter with its
 * calendar, the money and the clock): the tools of the area in view down the left, the one who speaks at the bottom, cards
 * beside what they are about, and small signs that stand over the ground. An animal's card is the zoo's
 * (running/animalCard.ts). It draws the model and hands back clicks; no rule is here.
 */
import { px, tall, wide, words } from '../front/words.ts'
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import { buildIcon } from '../../assets/looks/brochure/island/icons.ts'
import { LOOKOUT_ICON, MAST_ICON, NET_ICON, flyerHead } from '../../assets/looks/brochure/areas/cliffs/icons.ts'
import { coatInk, type Coat } from '../../assets/looks/brochure/index.ts'
import { advisor as faces } from '../../assets/looks/brochure/ui/advisor.ts'
import { detail } from '../../assets/looks/brochure/ui/detail.ts'
import { menAt } from '../../core/areas/crew.ts'
import { worksHere } from '../../core/view/crewWords.ts'
import { icons } from '../../assets/looks/brochure/ui/icons.ts'
import { CRATE_INKS } from '../../assets/looks/brochure/crate-look.ts'
import { CRATE_WOODS } from '../../core/data/theMove.ts'
import type { SpeciesId } from '../../contract/park.ts'

import { HEARTS, LOAN, LOTS, NET, NURSERY, PLANES, RANGE, RESORT, RIDE, TOWN, areaSpec, heartOf, kindOf, areaOrder, type AreaId, type HeartId, type Speaker, type WishId, type Kind } from '../../core/data/areas.ts'
import { FB_BUILDING, FB_PLAYERS, FB_SPECIES, MOVE, TOWER } from '../../core/data/frontBack.ts'
import { HUNTER, PREY, isHunterKind, type HunterKind, type PreyKind } from '../../core/data/island.ts'
import { animalPriceM, crateSellsM, flyerPriceM, loanMostM, lotPriceM, resortPriceM } from '../../core/areas/acts.ts'
import { givenMasts } from '../../core/areas/net.ts'
import { jeepGateCells, packFed, rangeNight, starvesIn } from '../../core/areas/range.ts'
import { guestsIn, livingIn, looseBy, looseIn, namelessIn, type Living } from '../../core/areas/roamers.ts'
import { readIsle, type AreaReading, type IsleReading, type RangeReading } from '../../core/areas/reading.ts'
import { areaName, areaOf, inWords, nameOf, waysOn, type Area, type Isle, type Range } from '../../core/areas/state.ts'
import { placeOnIsle } from '../../core/journey/place.ts'
import { USE, type Use } from '../../core/data/squares.ts'
import { TOWER_ICON } from '../builder/towerIcon.ts'
import { TOWER_HAND } from '../../core/view/towerHand.ts'
import { LAND } from './landWords.ts'
import { forSale, kinOf, type Owned } from '../../core/areas/bred.ts'
import { bornCoat } from '../../core/data/genes.ts'
import type { Genes } from '../../core/data/genes.ts'
import { penById, sideOf, type FbPen } from '../../core/frontback/park.ts'
import { picture } from '../running/overheads.ts'
import { BORROW } from '../../core/view/noWords.ts'
import { emptyOf, emptyPens } from '../../core/areas/empty.ts'
import type { Shelf as OwnShelf, Tile, Where } from '../../core/areas/where.ts'
import type { Holding } from '../../core/areas/eachBrings.ts'
import { hurtBy } from '../../core/areas/whyLoses.ts'
import type { ViewHelp } from '../../core/areas/viewHelps.ts'
import { stationSays } from './stationSays.ts'
import { canLeave, reachedBy, soonIn } from '../../core/areas/soonOn.ts'
import { viewHelpsHtml } from './viewUi.ts'
import type { Wish } from '../../core/areas/wishes.ts'
import { BUTTON, PART_NAME, animalName } from '../../core/view/fbWords.ts'
import { cannot, dear, unpaid } from '../builder/no.ts'
import { RESORT_NAME_MAX, houseName } from '../../core/areas/resortNames.ts'
import { roomHere } from '../../core/areas/roomHere.ts'
import { roomLacks } from '../../core/areas/hatchery.ts'
import type { Part } from '../../core/areas/fits.ts'
import { isleNo } from './isleNo.ts'
import { esc, money, moneyDelta } from '../builder/panels.ts'
import { isPressed } from '../builder/press.ts'
import { besideHand, overlaps, type Rect } from '../builder/boxPlace.ts'
import { bodyBox } from '../builder/onPage.ts'
import { RANK, type Signs } from '../builder/signs.ts'
import { SURE, createTwice, isMuch, steady } from '../running/twice.ts'
import type { PartyRow } from './partyView.ts'
import { yardFeeds } from '../../core/view/layWay.ts'
import { shelfTiles, waysOf, type Shelf } from '../builder/shelves.ts'
import { barPage } from '../bar/bar.ts'
import { platesHtml } from '../bar/wayPlates.ts'
import { notYet } from '../builder/leastKept.ts'
import type { WayPlate } from '../../core/view/wayPlates.ts'
import type { Paid } from './paidFor.ts'
import { boxOf, windowPlace } from '../bar/window.ts'
import { ASIDE } from '../bar/style.ts'
import { clearOf } from './clearOf.ts'
import { cardArticle } from './cardArticle.ts'
import { houseBy, houseHtml } from './houseCard.ts'
import { createStillLists } from './stillList.ts'
import { headsOf } from './isleView.ts'
import { BROOD_CSS, EGG, hallCard, youngCard, youngTab, type YoungUse } from './broodUi.ts'
import { broodSigns, hallAt } from './eggsWait.ts'
import { CARRY_CSS } from './carry.ts'

import { when } from './broodWords.ts'
import { folkHtml } from '../running/folkCard.ts'
import type { Folk } from '../../core/data/folk.ts'
import { PLACE } from '../../core/view/runWords.ts'
import { emptyCard, spotAt } from './lostUi.ts'
import { HOST_CSS, hostBill, hostSwitch, roomsHtml } from './hostUi.ts'
import { MONEY_CSS, createMoneyTable } from './moneyTable.ts'
import type { LosesNow } from './losesSays.ts'
import { hostSees } from '../../core/areas/host.ts'
import type { ResortOffer } from '../../core/areas/hostOffer.ts'
import { TOWN_WORDS } from './townPost.ts'
import { ANIMAL_NOTE, ANIMAL_PLURAL, FLYERS_LIMIT, HURTS, FLYERS_SAY, HUNT_REST, HUNT_SAYS, HUNT_SPARES, MAST_BRINGS, NO_ROOM_HERE, ROOMS_EMPTY_OF, SAY, SAY_TOWN, SHELF_NAME, SHOWS_IN_VIEW, SIGHT_NAME, capped, VIEW_SAYS, askerOf, inARow, type RoomSays } from './areasWords.ts'
import type { RideReading } from '../../core/areas/ride.ts'
import type { SkyReading } from '../../core/areas/net.ts'
import { KEY } from '../../core/view/keyNames.ts'
import { COASTER_CARD } from '../../core/view/coasterWords.ts'

export type Tab = Exclude<OwnShelf, 'loop'> | 'garden' | 'rides'
/** The tab on which lies what an ask is about: the riding trail lies with the other rides. */
export const tabOfShelf = (s: OwnShelf): Tab => (s === 'loop' ? 'rides' : s)
/**
 * The shelves of the island's tools, in their order: the same in every zone (2026-12-29: whoever looked for the riding trail in a zone without stables found none and went through three trays more). What a zone
 * has no house for says so on its tile (`noRoomOn`). They come once somewhere on his land is a use for them: a garden with his first animal, rides with three in a zone, or at the cliffs one, for there is the net as well.
 */
export function tabsOf(isle: Isle): Tab[] {
  const some = (is: (a: Area) => unknown): boolean => isle.areas.some((a) => Boolean(is(a)))
  // A herd is as good to look down on as three pens are (R383).
  const rides = some((a) => a.site.pens.length >= (a.sky ? 1 : 3) || a.ranges.some((r) => r.prey || r.pack) || a.site.lines?.length || a.site.coasters?.length || heartOf(a).ride) || Boolean(isle.drawings?.length || isle.far?.length)
  return ['animals', 'build', 'range', ...(rides || some((a) => a.sky) ? ['net' as const] : []), ...(some((a) => a.brood) ? ['young' as const] : []), ...(some((a) => a.site.pens.length) ? ['garden' as const] : []), ...(rides ? ['rides' as const] : [])]
}
/** What only one kind of zone has a house for: the trail goes out from the stables' gate, the net hangs from the cliffs. */
interface HouseFor { readonly use: Use; readonly has: (a: Area) => boolean }
const CLIFFS: HouseFor = { use: 'aviary', has: (a) => Boolean(a.sky) }, STABLES: HouseFor = { use: 'stables', has: (a) => Boolean(heartOf(a).ride) }
const HOUSE_FOR: Readonly<Partial<Record<Tool['kind'] | 'flyer', HouseFor>>> = { loop: STABLES, mast: CLIFFS, lookout: CLIFFS, flyer: CLIFFS }
export const hasHouseFor = (a: Area, kind: Tool['kind'] | 'flyer'): boolean => HOUSE_FOR[kind]?.has(a) ?? true
/** What a thing in hand is on its shelf. */
const tileOf = (t: Tool): Tile | null => (t.kind === 'building' ? (t.what === 'station' ? 'station' : null) : t.kind === 'range' ? (t.id === null ? 'fence' : null) : t.kind === 'resort' || t.kind === 'loop' || t.kind === 'mast' || t.kind === 'lookout' ? t.kind : null)
/** An ask, with where it is done. */
export type Ask = Wish & { readonly at: Where }
export type Tool =
  /** `by`: to be set down beside this one of his, by its number among the kin, where the two breed; `then`: and after it this one comes into the hand, to go beside it, or the viewing tower that it makes room for in view. */
  | { readonly kind: 'crate'; readonly key: number; readonly by?: number; readonly then?: number | 'tower' }
  | { readonly kind: 'pen'; readonly species: SpeciesId; readonly by?: number; readonly then?: number | 'tower' }
  /** `whom`: the hungry animal he took a keeper yard for: it is built in its zone, and its best place is one that feeds this one. */
  | { readonly kind: 'building'; readonly what: 'yard' | 'station'; readonly whom?: { readonly area: HeartId; readonly pen: number } }
  /** On a pen's platform (towerInHand.ts). */
  | { readonly kind: 'tower' }
  | { readonly kind: 'resort'; readonly moving?: number }
  | { readonly kind: 'nursery'; readonly moving?: number }
  /** Taken up to stand elsewhere; `from`: the area it stands in. A pen may go to another area, by road. */
  | { readonly kind: 'move'; readonly id: number; readonly from: HeartId; readonly by?: number; readonly then?: number | 'tower'; /** To another zone: its place is looked for there, and put away it waits in a crate. */ readonly away?: true }
  | { readonly kind: 'range'; readonly id: number | null; readonly give: boolean }
  | { readonly kind: 'loop' }
  /** The cliffs' (R275): a mast for the net, a lookout to watch it from. */
  | { readonly kind: 'mast' }
  | { readonly kind: 'lookout'; readonly moving?: number }
export type Inspect = { readonly kind: 'pen' | 'range' | 'resort' | 'building' | 'flyer' | 'mast' | 'lookout' | 'young' | 'nursery' | 'empty'; readonly id: number } | { readonly kind: 'loop' } | { readonly kind: 'heart'; readonly key: string } | { readonly kind: 'folk'; readonly who: Folk; readonly zone: HeartId; readonly at: { readonly x: number; readonly z: number; readonly tall: number } }

export interface UiModel {
  readonly isle: Isle
  /** Those of the four who are out with their truck (R412). */
  readonly outMen: readonly string[]
  readonly reading: IsleReading
  readonly active: HeartId
  /** The whole island is in view, not one area's ground. */
  readonly whole: boolean
  /** "Show names" is on (R469). */
  readonly names: boolean
  /** The view is at the town, which is no area of his. */
  readonly looking: 'town' | null
  /** The grid is up, and he draws land. */
  readonly land: boolean
  readonly tab: Tab
  readonly tool: Tool | null
  /** The garden's tiles, while its tab is open (areaGarden.ts). */
  readonly garden: Shelf | null
  /** The assistant has asked for a hedge here, and the garden's tab is shut: it is ringed. */
  readonly wanted: Tab | null
  readonly inspect: Inspect | null
  readonly wishes: readonly Ask[]
  /** Somebody's ask was clicked: where it is done is ringed. */
  readonly ring: Where | null
  /** Who says it: the assistant, or whoever runs a heart, or who asks for this wish there. */
  readonly line: { readonly who: Speaker | null; readonly text: string; readonly by?: WishId; /** Somebody else of that heart's than who runs it. */ readonly as?: string; /** A click on it leads somewhere. */ readonly goes?: boolean; /** The button beside it. */ readonly act?: { readonly says: string; readonly no?: string } } | null
  /** Under what is in hand: its best place here, or the one thing that would make one (areasWords.ts ROOM_SAYS); null while that is being looked for. */
  readonly room: RoomSays | null
  /** What the bank would lend for the hotel in his hand, $M; null where he can pay it, or it would not. */
  readonly lends: number | null
  /** How keepers would come to what is in hand (bar/wayPlates.ts). */
  readonly ways: readonly WayPlate[]
  /** Over that ground: the best place, or what goes where first and what then, in the island's metres. */
  readonly signs: readonly { readonly key: string; readonly text: string; /** How soon guards are at the pen under it, now and then. */ readonly soon?: 'sooner' | 'later'; /** Under its name, what came with land just bought (newLand.ts). */ readonly says?: string; readonly gold: boolean; readonly x: number; readonly z: number; /** Metres over the ground, and never over the window's top. */ readonly up?: number; /** What a click on it does, and to what. */ readonly act?: string; /** And that as it is said there (areasGame.ts `Deed`). */ readonly deed?: number; readonly v?: string }[]
  /** What was set down last, or what is looked at and was set down since the clock last moved: it can be turned, or taken back whole for this money (R359). */
  /** What was sold off a range this month and can be had back: whose, how many and what it costs. */
  readonly herdSold: { readonly area: HeartId; readonly range: number; readonly kind: PreyKind | HunterKind; readonly n: number; readonly m: number } | null
  readonly justSet: { readonly id: number; readonly backM: number; /** What it brought as it was set down (undo.ts paidWith), and goes back with it. */ readonly paidM: number; readonly turns: boolean; /** Which setting down it is, and of what. */ readonly key: string; readonly name: string } | null
  /** What he has paid for last, whatever it is: one press gives it all back. */
  readonly paid: Paid | null
  /** The hand's words, beside the ground of what is held on the page and clear of the other panels there. */
  readonly tip: { readonly held: Rect; readonly clear: readonly Rect[]; readonly lines: readonly string[]; readonly bad: boolean } | null
  readonly hoverArea: AreaId | null
  /** What rises over the ground. On the page with a bar that is only what his own click gave him `back` (bar/style.ts). */
  readonly floats: readonly { readonly x: number; readonly y: number; readonly text: string; readonly good: boolean; readonly back: boolean; readonly age: number }[]
  readonly toScreen: (x: number, z: number, y?: number) => { x: number; y: number }
  /** Where all signs over the ground find their places (builder/signs.ts). */
  readonly apart: Signs
  /** The beginning, and none of them has a place yet: their names and nothing beside them (R421). `opens`: the view is still coming down; `rooms`: they are spoken of. */
  readonly alone: boolean
  readonly opens: boolean
  readonly rooms: boolean
  /** Something hangs on his wall (R400, R420): the hotel leads there, for whoever has no nurse yet. */
  readonly pictures: boolean
  /** The garden's hand or a ride's holds something. */
  readonly busy: boolean
  /** The pteranodon the view follows. */
  readonly watching: number | null
  /** What an animal for sale or in its crate shows, in a line; and what one was born with, for its card (breedGame.ts). */
  readonly shows: (species: SpeciesId, genes: Genes) => string
  /** The animal he breeds toward, for his breeding zone's sign on the island's map (breedUi.ts wishSignHtml). */
  readonly wishSign: () => string
  /** What he breeds toward, and the way to choose it (breedUi.ts goalHtml). */
  readonly goal: (hall?: boolean) => string
  /** Until when the animals for sale are those, and what is said under one of them in hand (breedGame.ts). */
  readonly saleTill: () => string
  readonly saleFoot: (species: SpeciesId) => string
  readonly born: (species: SpeciesId, genes: Genes) => string
  readonly young: YoungUse
  /** What would give the hotel whose card is open more to look out on. */
  readonly views: readonly ViewHelp[]
  /** Where a box of the page lies once the view has come to rest. */
  readonly settled: (b: Rect) => Rect
  /** Why a thing loses money, and what helps (losesSays.ts); null for one that does not. */
  readonly loses: (t: Holding) => LosesNow | null
  /** Who else has written, while it is to be done, is promised or is on (partyView.ts). */
  readonly party: PartyRow | null
  /** One more resort, as the hotel manager offers it (hostUi.ts). */
  readonly offer: ResortOffer | null
  /** What a thing of the lists costs at the least in the zone in view, with its ways (leastSeek.ts); null for what has one price wherever it stands. */
  readonly least: (t: Tool, area?: HeartId) => number | null | undefined
  /** Those out on the riding loop of the area in view, by their pens, and where each is on it, metres. */
  readonly riding: ReadonlyMap<number, { readonly x: number; readonly z: number; readonly tall: number }>
  /** Those with a name on its ranges, and where each is (R425): their signs are over them wherever the area's gate boards are to be read. */
  readonly roaming: ReadonlyMap<number, { readonly x: number; readonly z: number; readonly tall: number }>
  /** A young one's picture, or null until it is drawn. */
  readonly picture: (species: SpeciesId, genes: Genes, coat: string | undefined) => string | null
  readonly places: (who: { readonly species: SpeciesId; readonly genes: Genes; readonly at: Exclude<Owned['at'], { readonly kind: 'pen' | 'range' }> }) => string
}

export interface UiHandlers {
  tab(t: Tab): void
  hold(t: Tool | null): void
  whole(): void
  enter(id: AreaId): void
  /** The grid over the island (landTool.ts), or away with it; `use`: up, with this kind picked. */
  land(use?: Use): void
  /** An animal of the player's looked for: the view goes to it. */
  find(area: HeartId, pen: number): void
  /** To a thing of a zone, whatever it is, with its window open. */
  goes(to: Holding): void
  close(): void
  act(name: string, data: DOMStringMap): void
  /** A click in the garden's tab. */
  garden(action: string, data: DOMStringMap): void
  line(): void
  /** The button beside the line that is up. */
  lineAct(): void
  /** The wheel turned over a sign that stands on the ground: the view's, as on the ground beside it. */
  wheel(e: WheelEvent): void
}

const CSS = `
.ar{position:fixed;inset:0;pointer-events:none;color:#123849;font:14px/1.35 var(--b-type);user-select:none;-webkit-user-select:none;--ink:#123849;--stock:#fff5d5;--gold:#ffb928;--bad:#b3261e;--good:#007b4f}
.ar [hidden]{display:none!important}
.ar .p{position:absolute;pointer-events:auto;background:var(--stock);border:2px solid var(--ink);border-radius:var(--b-round-key);box-shadow:2px 3px 0 #0326334d}
.ar button{font:inherit;color:var(--ink);background:var(--b-paper);border:1.5px solid #12384933;border-radius:var(--b-round-key);cursor:pointer;padding:3px 8px;font-weight:700}
.ar button:hover:not(:disabled){border-color:var(--gold);background:#fff}
.ar button:disabled{opacity:.42;cursor:default}
/* What is chosen is seen to be with the pointer still on it, too. */
.ar button.on,.ar button.on:hover:not(:disabled){background:var(--gold);border-color:var(--ink)}
/* On the main colour the words have its own ink: in look A they stood dark on red. */
.ar button.on,.ar .room:not(.poor) button,.ar .room:not(.poor) button:hover:not(:disabled),.ar .chips .chip.here.gold{color:var(--b-act-on-ink,var(--ink))}
.ar svg{display:block;width:100%;height:100%}
.ar .n{font-variant-numeric:tabular-nums}
.ar .bad{color:var(--bad)}.ar .warn{color:#9a5b00}.ar .good{color:var(--good)}.ar .dim{color:#123849a6}
.ar .tools{top:62px;left:8px;width:214px;padding:7px;display:flex;flex-direction:column;gap:5px;max-height:calc(100% - 150px);overflow:auto;scrollbar-width:thin}
/* What is chosen for the piece in hand stays in sight, as in the zoo: what the mason asks lay below the window's foot. */
.ar .tools .beneath{position:sticky;bottom:-7px;margin:0 -7px -7px;padding:4px 7px 7px;display:flex;flex-direction:column;gap:5px;background:var(--stock,#fff5d5);z-index:1}
/* Longer than the window it scrolls: its rows shrank instead, and their lines lay over each other (five eggs, isle-3). */
.ar .tools>*{flex-shrink:0}
/* Two rows from the first: a tab that comes moves no crate from under the pointer. */
/* And they stay where they are as the list under them is scrolled: they were gone from under his hand, and the press took a crate (day-7, D374). */
.ar .tabs{display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:27px;min-height:58px;align-content:start;gap:4px 3px;position:sticky;top:-7px;z-index:2;margin:-7px -7px 0;padding:7px 7px 4px;background:var(--stock,#fff5d5)}
.ar .tabs button{flex:1 1 auto;padding:4px 1px;font-size:12px;letter-spacing:-.3px}
.ar .tile{display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:3px 7px 3px 4px;min-height:34px}
.ar .tile .ic{width:28px;height:28px;flex:none}
.ar .tile span{flex:1;min-width:0}
.ar .crated{display:flex;flex-wrap:wrap;gap:4px}.ar .crated small{width:100%}.ar .crated button{font-size:12.5px;padding:3px 7px}
.ar .foot{position:sticky;bottom:-7px;z-index:1;margin:0 -7px -7px;padding:5px 7px 7px;background:var(--stock);border-top:1.5px solid #12384929;display:flex;flex-direction:column;gap:5px}
.ar .room{font-weight:600;font-size:13px;line-height:1.25;border-left:5px solid #ed4034;padding-left:7px}.ar .room.good{color:var(--ink);border-left-color:var(--gold)}.ar .room:not(:has(span)){border-left:0;padding-left:0}
.ar .room button{display:block}.ar .room:not(.poor) button,.ar .room:not(.poor) button:hover:not(:disabled){background:var(--gold);border-color:var(--ink)}.ar .room span+button{margin-top:4px}
.ar .tile .pr{flex:none;font-weight:600;color:#123849a6;font-size:13px}
.ar .tile.on .pr{color:var(--ink)}
.ar .tile.poor:not(.on){opacity:.62}.ar .tile.poor .pr{color:var(--bad)}
.ar .tabs button.wanted,.ar .tile.wanted{box-shadow:inset 0 0 0 3px var(--gold)}
.ar .rd{display:flex;flex-direction:column;gap:5px}.ar .rd .dp-tile{display:flex;align-items:center;gap:8px;text-align:left;padding:3px 7px 3px 4px;min-height:40px}.ar .rd .dp-tile.on{background:var(--gold);border-color:var(--ink)}.ar .rd .dp-tile svg{width:32px;height:32px;flex:none}.ar .rd .nm{flex:1}.ar .rd .nm b{display:block}.ar .rd .pr{font-size:12.5px;font-weight:600;color:#123849a6}
.ar .gd{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.ar .gd>i{grid-column:1/-1;font:700 12px var(--b-type);color:#136372;margin-top:2px}
.ar .gd .dp-tile{min-height:0;padding:4px 2px 3px;display:flex;flex-direction:column;align-items:center;gap:1px;text-align:center}
.ar .gd .dp-tile.on{background:var(--gold);border-color:var(--ink)}
.ar .gd .dp-tile svg{width:30px;height:28px}
.ar .gd .dp-tile b{display:block;font-size:11px;white-space:nowrap}
.ar .gd .dp-tile .pr{display:block;font-size:10.5px;letter-spacing:-.045em;white-space:nowrap;font-weight:600;color:#123849a6}
.ar .crates{display:grid;grid-template-columns:1fr 1fr;gap:4px}
.ar .crates .tile{padding-right:3px;font-size:13px;gap:5px;overflow:hidden}
.ar .crates .tile.gone{border:1.5px dashed #12384926;border-radius:var(--b-round-key);box-sizing:border-box}
.ar .crates .tile .ic{width:26px;height:26px}
.ar .crates .tile span{overflow:hidden;text-overflow:ellipsis}
.ar .crates .tile .ic{position:relative}.ar .crates .ic .bowl{position:absolute;right:-7px;bottom:-1px;width:19px;height:19px;box-sizing:border-box;padding:2px;border-radius:50%;background:var(--b-low,#b3261e);color:#fff}.ar .crates .ic .bowl svg{display:block;width:100%!important;height:100%!important}
.ar .sub{font-size:12px;font-weight:700;color:#136372;margin:3px 2px 0}.ar .sub small{font-weight:600;color:#123849a0;margin-left:4px}.ar .tile small.step{display:inline-block;font-weight:700;color:#7a4a00;background:#ffe7a8;border-radius:var(--b-round-key);padding:0 6px;margin-top:1px}
.ar .tools .tile small .leads{display:block;width:max-content;max-width:100%;box-sizing:border-box;margin:3px auto 0;padding:1px 7px 2px;border-radius:var(--b-round-key,5px);background:var(--b-act,#fffaea);color:var(--b-act-ink,inherit);box-shadow:var(--b-act-edge,0 0 0 1.5px #12384933);font-weight:700}
.ar kbd{font:700 11px var(--b-type);border:1.5px solid var(--ink);border-radius:var(--b-round-key);padding:0 5px;margin-left:auto}
/* What is missing has the whole width of the row under it: beside the sum it had been ten lines of a word each (looked at, 2026-12-27). */
.ar .ours{display:flex;flex-wrap:wrap;gap:2px;justify-content:center;max-width:232px;pointer-events:auto}
.ar .ours button{display:flex;align-items:center;gap:2px;height:24px;font-size:13px;padding:1px 3px;background:var(--b-paper);color:var(--b-ink);border:0;border-radius:var(--b-round-key);box-shadow:var(--b-shade-near)}
.ar .ours button svg{width:20px;height:20px}
.isle-foot{display:flex;flex-direction:column;gap:5px;padding-top:2px}
.isle-foot .bills{display:flex;justify-content:space-between;font-size:12.5px;color:#45616a}.isle-foot .bills.bad{color:#b3261e}
.isle-foot .net{font-size:13px;width:100%}.isle-foot .net.good{color:#007b4f}.isle-foot .net.bad{color:#b3261e}
.isle-foot .loan{display:flex;flex-wrap:wrap;align-items:stretch;gap:4px;font-size:12.5px}.isle-foot .loan span{flex:1 0 100%}.isle-foot .loan button{flex:1;padding:3px 6px;font-weight:700}.isle-foot .loan small{display:block;font-weight:500}
/* The page's own .card (index.html) stands in the middle of the window by a transform: here a card stands beside its thing. */
.ar .card{transform:none}
.ar .card .calf{flex-wrap:nowrap}.ar .card .calf .ic{width:24px;height:24px;flex:none}.ar .card .calf input{width:88px;box-sizing:border-box;font:700 14px var(--b-type);padding:2px 6px;border:1.5px solid var(--ink);border-radius:var(--b-round-key);background:var(--b-paper);color:var(--ink);text-transform:uppercase}.ar .card .calf input::placeholder{text-transform:none;font-weight:600;color:#123849a0}
.ar .card .crates{display:flex;flex-wrap:wrap}.ar .card .crates .tile{width:auto;min-height:30px;padding:2px 7px 2px 3px}.ar .card .crates .tile .ic{width:22px;height:22px}
.ar .card .r{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.ar .card .r>span{flex:1}
.ar .card .stars{font-size:18px;letter-spacing:1px;color:#507883;flex:none!important}
.ar .card .stars i{font-style:normal;color:#ffca28;-webkit-text-stroke:1px #123849}
.ar .card .coat{width:20px;height:20px;padding:0;border-radius:50%;border:2px solid var(--ink)}
.ar .card .coat.on{outline:3px solid var(--gold)}
/* Its edge is red for a no and for nothing else: what is only advice looked like a refusal (2026-12-29). */
.ar .tip{position:absolute;pointer-events:none;background:var(--b-paper);color:var(--b-ink);border-radius:var(--b-round);box-shadow:var(--b-shade-near);border-left:5px solid var(--b-ink);padding:6px 11px 7px;font:600 var(--b-size)/1.3 var(--b-type);font-variant-numeric:tabular-nums;width:max-content;max-width:330px;z-index:5}
.ar .tip div+div{margin-top:2px}
.ar .tip.no{border-left-color:var(--b-low)}
.ar .tip div:first-child{font-weight:700}
.ar .chips{position:absolute;inset:0}
.ar .chip{position:absolute;transform:translate(-50%,-100%);display:flex;align-items:center;gap:6px;height:26px;box-sizing:border-box;background:var(--b-paper);color:var(--b-ink);border-radius:var(--b-round);box-shadow:var(--b-shade-near);padding:0 10px;font:600 var(--b-size)/1.3 var(--b-type);white-space:nowrap;pointer-events:auto;cursor:pointer}
/* While something is in hand a sign over the ground is read and not clicked: a click on one threw a half-drawn loop away (breeds-1). */
.ar .chips.busy .chip{pointer-events:none}
/* And the asks at the side give the ground they lie over back to whoever builds there. */
.ar .chips .chip.here{pointer-events:none;opacity:1;transform:translate(-50%,-50%);height:24px;padding:3px 9px 0;border-top:3px solid #6fb7e6;box-shadow:none;background:var(--b-sign);color:var(--b-sign-ink);font:var(--b-sign-type);letter-spacing:.03em;text-transform:uppercase}.ar .chips .chip.here.gold{background:var(--b-sign-gold);color:var(--b-ink);border-top-color:var(--b-ink)}.ar .chips .chip.here.does{pointer-events:auto;cursor:pointer}.ar .chips .chip.here.does:hover{outline:2px solid var(--b-paper)}.ar .chips .chip.here.soon{border-top-color:#57c98a}.ar .chips .chip.here.soon.later{border-top-color:#ed4034}
.ar .chips .chip.here.new{flex-direction:column;gap:0;transform:translate(-50%,-100%);height:auto;padding:4px 15px 6px;font-size:20px;line-height:1.25}.ar .chip.new small{font:600 var(--b-size)/1.3 var(--b-type);letter-spacing:0;text-transform:none}
.ar .chip.empty{color:var(--b-dim)}
/* On the plate of a zone's name, light enough to be read there. */
.ar .area .nm .good{color:#8fe3b0}.ar .area .nm .bad{color:#ffa595}.ar .area .nm .dim{color:#c4d0d2}
/* It is seen as it comes: "clicked before I read", and $9.7M back stood there for him (day-4, D137). */
@keyframes ar-just{0%{transform:translateX(-24px)}55%{transform:translateX(7px)}100%{transform:none}}
/* No wider than it must be: a place for what is in the hand that lies under it cannot be built on from here, and at the island's edge the map slides no further. */
.ar .just{background:var(--b-paper);color:var(--b-ink);border-radius:var(--b-round);box-shadow:var(--b-shade-near);animation:ar-just .55s ease-out;left:8px;width:226px;box-sizing:border-box;padding:6px 8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font:600 var(--b-size)/1.3 var(--b-type);border:0}.ar .just small{flex:1 0 100%;font-weight:600;font-size:13px;color:var(--b-dim)}.ar .just button{min-height:32px;padding:4px 12px;border:0;border-radius:var(--b-round-key);background:var(--b-act);color:var(--b-act-ink);box-shadow:var(--b-act-edge);font:600 var(--b-size)/1.2 var(--b-type)}.ar .just button:hover{background:var(--b-act-over)}.ar .just button small{flex:none;display:block;color:inherit;opacity:.8}.ar .just.held{animation:none}.ar .just .room{flex:1 0 100%;box-sizing:border-box}.ar .just kbd{font:600 12px/1 var(--b-type);border:1px solid var(--b-edge);border-radius:0;padding:2px 5px;margin-left:5px}
.ar .chip.lost{height:34px;padding:0 11px 0 4px;color:var(--b-low)}.ar .chip.lost .ic{width:30px;height:30px}
.ar .chip .ic{width:20px;height:20px;margin-left:-3px}
.ar .chip.eggs{height:30px}
.ar .chip.rider{height:20px;font-size:13px;padding:0 7px 0 4px;gap:3px}.ar .chip.rider .ic{width:15px;height:15px}
.ar .chip.named{height:20px;padding:0 7px;border-top:0;box-shadow:none;background:var(--b-sign);color:var(--b-sign-ink);font:var(--b-sign-type);letter-spacing:.03em;text-transform:uppercase;font-size:13px}
.ar .chip.warn{color:var(--b-low)}
.ar .area{position:absolute;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:3px;pointer-events:auto;cursor:pointer;text-align:center}
.ar .area .nm{border-top:3px solid var(--b-sign-gold);padding:3px 12px 4px;background:var(--b-sign);color:var(--b-sign-ink);font:var(--b-sign-type);letter-spacing:.03em;text-transform:uppercase;font-size:17px}
.ar .area .nm small{display:block;font:600 13px/1.3 var(--b-type);letter-spacing:0;text-transform:none}.ar .area .nm small.dim{max-width:290px}
.ar .area.wild .nm{border-top-color:#8fa3a8;background:#13272fb8;font-size:14px;padding:2px 9px 3px}
.ar .area.plain{transform:translate(-50%,-50%)}.ar .area.plain .nm{border-top:0;font-size:11.5px;line-height:1.2;padding:2px 6px 3px;box-shadow:var(--b-shade-near)}
.ar .area:hover .nm{outline:2px solid var(--b-sign-gold)}
/* The name of one of ours keeps its place however many live there: with a second row of them it had gone up, and a press where it had been was an animal's (day-6, D348). */
.ar .area.mine{transform:translate(-50%,-24px);padding-top:3px}.ar .area.mine>.nm{position:absolute;bottom:calc(100% - 3px);left:50%;translate:-50% 0;width:max-content;max-width:300px;box-sizing:border-box}
.ar .area button{background:var(--b-act-on);color:var(--b-act-on-ink);border:0;border-radius:var(--b-round-key);box-shadow:var(--b-act-on-edge);font-size:15px;padding:6px 12px}
.ar .float{position:absolute;transform:translate(-50%,-50%);height:24px;box-sizing:border-box;padding:3px 9px 0;border-top:3px solid #ed4034;white-space:nowrap;background:var(--b-sign);color:var(--b-sign-ink);font:var(--b-sign-type);letter-spacing:.03em;text-transform:uppercase}
.ar .float.good{border-top-color:#57c98a}
.ar .card .men{display:flex;align-items:center;gap:5px;margin:5px 0}.ar .card .men .face{width:34px;height:34px;flex:none;border-radius:50%;overflow:hidden;border:2px solid var(--ink);background:#d6edb0}.ar .card .men .face svg{width:100%;height:100%;display:block}
${CARRY_CSS}
/* In a small window, or with large words: what stands at the left keeps clear of the strip of days, and the signs over the island of each other. */
@container page (max-width:1100px){
  .ar .tools{top:120px;max-height:calc(100% - 212px)}
  .ar .area{scale:.82;transform-origin:50% 100%}.ar .area.mine{transform-origin:50% 0}
}
`

const ISLAND = `<svg viewBox="0 0 32 32"><path d="M2 20Q5 11 14 9T29 14Q32 21 22 25T4 25Z" fill="#a5de5d" stroke="#123849" stroke-width="2"/><path d="M9 17l5 3 6-4 5 2" fill="none" stroke="#fff5d5" stroke-width="2.4"/><circle cx="20" cy="13" r="2.6" fill="#ed4034"/></svg>`
/** A quiet island: the moon. */
const FENCE = `<svg viewBox="0 0 32 32"><path d="M3 11l13-7 13 7v11l-13 7-13-7z" fill="#a5de5d" stroke="#123849" stroke-width="2"/><path d="M3 15l13 7 13-7M3 20l13 7 13-7M16 20v9M9 17v8M23 17v8" fill="none" stroke="#fff5d5" stroke-width="2.2"/></svg>`
const LOOP = `<svg viewBox="0 0 32 32"><path d="M9 27V14Q9 5 17 5t8 8-7 8q-4 0-4 6" fill="none" stroke="#123849" stroke-width="7" stroke-linecap="round"/><path d="M9 27V14Q9 5 17 5t8 8-7 8q-4 0-4 6" fill="none" stroke="#ffe2ad" stroke-width="4" stroke-linecap="round"/><circle cx="9" cy="27" r="3" fill="#ed4034"/><circle cx="14" cy="27" r="3" fill="#2ec4c7"/></svg>`
type Face = readonly [icon: string, name: string]
/** What is no animal, as its shelf draws and calls it. */
const FACE = {
  resort: [buildIcon('resort'), 'Hotel'], nursery: [EGG, 'Nursery'], tower: [TOWER_ICON, BUTTON.tower], yard: [icons.yard, PART_NAME.yard], station: [icons.station ?? icons.lab, PART_NAME.station],
  range: [FENCE, 'New field'], loop: [LOOP, SAY.trail], mast: [MAST_ICON, 'Mast'], lookout: [LOOKOUT_ICON, 'Lookout'],
} as const satisfies Readonly<Record<string, Face>>
/** The same of what is in his hand; null for an animal. */
export function faceOf(t: Tool, isle: Isle): Face | null {
  if (t.kind === 'crate' || t.kind === 'pen') return null
  if (t.kind === 'building') return FACE[t.what]
  if (t.kind !== 'move') return FACE[t.kind]
  const house = areaOf(isle, t.from)?.site.buildings.find((b) => b.id === t.id)
  return house ? FACE[house.kind === 'station' ? 'station' : 'yard'] : null
}
/** Before its price in the hand: one of his own by its name, everything else by its tile's. */
export const nameOfHeld = (t: Tool, isle: Isle): string =>
  t.kind === 'pen' ? names(t.species) : t.kind === 'crate' ? isle.crates.find((c) => c.key === t.key)?.name ?? '' : t.kind === 'range' ? 'Field' : (t.kind === 'move' && areaOf(isle, t.from)?.site.pens.find((p) => p.id === t.id)?.name) || (faceOf(t, isle)?.[1] ?? '')
/** Pixels from the window's top that a sign of two lines needs over its foot. */
const SIGN_HIGH = 72
export const HERO: Readonly<Record<Kind, string>> = { landing: buildIcon('resort'), stables: buildIcon('stable'), safari: buildIcon('track'), aviary: NET_ICON, hatchery: EGG, high: ISLAND, woods: ISLAND, townroad: ISLAND, resort: buildIcon('resort') }



const names = (species: SpeciesId): string => animalName(species)
const head = (species: SpeciesId, coat?: string, genes?: Genes): string => animalHead(species, coat ?? null, genes)
/** Whether two are of one tile: for whom a yard is meant makes no other house of it. */
export const sameTool = (a: Tool | null, b: Tool | null): boolean => (a?.kind === 'building' && b?.kind === 'building' ? a.what === b.what : JSON.stringify(a) === JSON.stringify(b))

/** The row under a herd that sells some of it: how many (`wants`, or what is over his "keep at most", or one), stepped or all of them, and on the button how many go and for what. '' where nobody without a name is in it. */
export function herdSaleHtml(range: Range, what: 'prey' | 'pack', wants: number | undefined, sure: boolean): string {
  // Whoever has a name is not in the count (R425).
  const h = range[what], most = namelessIn(range, what), key = `${range.id}:${what}`
  if (!h || most < 1) return ''
  const over = what === 'pack' && range.keep !== null ? h.n - range.keep : 0, n = Math.min(most, Math.max(1, wants ?? (over > 0 ? over : 1))), sum = `+${money((n * (isHunterKind(h.kind) ? HUNTER[h.kind] : PREY[h.kind]).eggM) / 2)}`, sells = `${SAY.herd.sell} ${n} ${sum}`
  const step = (to: number, sign: string): string => `<button data-a="goes" data-key="${key}" data-v="${to}" ${to < 1 || to > most ? 'disabled style="opacity:.4"' : ''}>${sign}</button>`
  return `<div class="r">${step(n - 1, '−')}<b class="n">${n}</b>${step(n + 1, '+')}${most > 1 ? `<button data-a="goes" data-key="${key}" data-v="${most}" class="${n === most ? 'on' : ''}">${SAY.herd.all(most)}</button>` : ''}<button data-a="clear" data-id="${range.id}" data-v="${what}" data-n="${n}" data-asks="clear:${key}" data-sure="1" class="${sure ? 'on' : ''}">${sure ? steady(esc(SURE(sum)), esc(sells)) : steady(esc(sells), esc(SURE(sum)))}</button></div>${most < h.n ? `<div class="dim">${esc(SAY.herd.named)}</div>` : ''}`
}

/** What in the hand has a front, and can be turned. */
const TURNED: ReadonlySet<Tool['kind']> = new Set(['crate', 'pen', 'building', 'resort', 'nursery', 'move', 'lookout'])
export interface AreasUi {
  draw(m: UiModel): void
  /** What each area brings and costs, shown or put away; `at`: as it was left, scrolled so far. */
  account(show?: boolean, at?: number): void
  /** How far it is scrolled; null while it is not open. */
  accountAt(): number | null
  /** A tile stands as after its first press: lit, and asks for its price. Whoever is led to it from a trouble sees which of them helps. */
  offers(asks: string): void
  readonly el: HTMLElement
  /** What stands over the ground on the left and by a clicked thing: nothing said over a head is drawn across it. */
  readonly panels: readonly HTMLElement[]
  dispose(): void
}

/** Every animal that came over from the zoo and is out of its crate, in a pen or loose on a range (R425), wherever it is. */
interface Found { readonly area: HeartId; readonly pen: Pick<FbPen, 'id' | 'species' | 'coat' | 'genes' | 'name'>; readonly hungry?: boolean }
export const zooPens = (isle: Isle): { readonly area: HeartId; readonly pen: Living }[] => isle.areas.flatMap((a) => livingIn(a).filter((p) => p.zoo).map((pen) => ({ area: a.id, pen })))

/**
 * Each crate's place in the list, by its key: one that is emptied leaves its place, and one that comes takes the first left, so
 * that the others and the prices under them stay where the next click looks for them.
 */
export function placesKept(was: readonly (number | null)[], keys: readonly number[]): (number | null)[] {
  const now = was.map((k) => (k !== null && keys.includes(k) ? k : null))
  for (const k of keys) if (!now.includes(k)) { const free = now.indexOf(null); if (free < 0) now.push(k); else now[free] = k }
  return now
}

/** Riders a month of a trail in a zone, as they come: the same number beside the hand, on its sign and in its window. */
export const ridersOf = (a: Pick<AreaReading, 'comfort' | 'road'>, r: Pick<RideReading, 'wanted' | 'saddles'>): number => Math.round(Math.min(r.wanted, r.saddles) * a.comfort * a.road)
/** What keeps guests from seeing the pteranodons; null while they do. */
const netLacks = (s: SkyReading, flyers: number): string | null => (s.wanted > 0 ? null : !flyers ? 'No pteranodons' : !s.lookouts.length ? 'Needs a lookout' : s.lookouts.some((l) => l.joined) ? 'No lookout sees the net' : 'No path to the lookout')
/** The island's rows under the zoo's clock: what a month costs and brings, which opens the account, and the bank. `inM`: what has come in over the last month. */
export const footOf = (isle: Isle, r: IsleReading): string => {
  // What went out by its lines stands over it (bar/books.ts); here what is still to come, and the bank.
  const net = r.takesM - r.costsM, larger = hostBill(isle)
  return `<div class="isle-foot">${larger ? `<div class="bills"><span>${larger.what}</span><b class="n">${moneyDelta(-larger.m)}</b></div>` : ''}<button class="net ${net < 0 ? 'bad' : 'good'}" data-do="acct">If nothing changes: ${moneyDelta(net)} a month &#9656;</button>` +
    // What it costs a month, what one press takes or gives back, and how much there is still to be had: the second and the third press had been refused without a word (b 14 to 18 of the fifth jobs, 2026-12-30).
    `<div class="loan"><span>Loan <b>$${isle.loanM}M</b>${isle.loanM ? `, ${moneyDelta(-isle.loanM * LOAN.dayShare)} a month` : ''}</span><button data-do="repay" ${isle.loanM < LOAN.stepM ? cannot(isleNo(isle, { do: 'loan', take: false }, { code: 'bank' })) : isle.cashM < LOAN.stepM ? unpaid(LOAN.stepM) : ''}>${SAY.repay(LOAN.stepM)}</button><button data-do="borrow" ${isle.loanM >= loanMostM(isle) ? cannot(isleNo(isle, { do: 'loan', take: true }, { code: 'bank' })) : ''}>${SAY.borrow(LOAN.stepM, loanMostM(isle) - isle.loanM)}</button></div></div>`
}

/** The same in the first month, for whoever looks for it. */
export const footSmall = (): string => `<div class="isle-foot"><button class="net" data-do="acct">${esc(SAY.monthCosts)}</button></div>`

export function mountAreasUi(host: HTMLElement, on: UiHandlers): AreasUi {
  const el = document.createElement('div')
  el.className = 'ar'
  const style = document.createElement('style')
  style.textContent = CSS + BROOD_CSS + HOST_CSS + MONEY_CSS
  el.append(style)
  host.append(el)
  const panel = (cls: string): HTMLDivElement => { const p = document.createElement('div'); p.className = cls; el.append(p); return p }
  const chips = panel('chips'), tools = panel('p tools'), card = panel('p card'), acct = panel('p acct'), tip = panel('tip'), just = panel('p just')
  /** The thing set down that is offered now, and the one he has turned away from since. */
  let setNow: string | null = null, leftAlone: string | null = null
  const turnsAway = (e: PointerEvent): void => {
    if (!(e.target instanceof Node && just.contains(e.target))) leftAlone = setNow
    // "Buy for $4M?" stood there a day later, for whoever pressed it next to buy one at once.
    if (!(e.target instanceof Element && e.target.closest('[data-asks]'))) twice.letGo()
  }
  window.addEventListener('pointerdown', turnsAway, { capture: true })
  const stands = windowPlace(card, '.h', true, () => asked)
  acct.hidden = true
  let acctOpen = false
  /** Scrolled so far as it comes back. */
  let acctTo: number | null = null
  const table = createMoneyTable((t) => on.goes(t))
  // It lay over the letters and stayed there (day-4, D154): it goes with the next press on anything else.
  window.addEventListener('pointerdown', onElsewhere, { capture: true })
  function onElsewhere(e: PointerEvent): void { if (acctOpen && !(e.target instanceof Element && (acct.contains(e.target) || e.target.closest('[data-do="acct"]')))) acctOpen = false }
  /** The side of what is held its words stand on. */
  let tipSide = 0
  /** The pointer lies on this panel. */
  const over = (p: HTMLElement): boolean => p.matches(':hover')
  /** A tile that spends much at one click asks first (R327, running/twice.ts), and one that lets somebody in with no place to choose for it (`data-sure`: day-3, D97). */
  const twice = createTwice()
  let cashNow = 0
  const htmls = new Map<HTMLElement, string>()
  const set = (p: HTMLElement, html: string): void => { if (htmls.get(p) !== html && !isPressed(p)) { htmls.set(p, html); p.innerHTML = html } }
  /**
   * The list at the left stays where he has scrolled it, each tab's by itself: written anew, shorter by a row and longer again, it had moved under his hand, and he had a raptor in it for a
   * T. rex (day-6, D298). Only he moves it; and the tile under the pointer stays under it.
   */
  const scrolled = new Map<string, number>(), still = createStillLists()
  let listed = ''
  const setList = (p: HTMLElement, tab: string, html: string): void => {
    if (htmls.get(p) === html || isPressed(p) || (listed === tab && still.waits(p, html))) return
    const keyOf = (t: HTMLElement): string => `${t.dataset.a ?? t.dataset.action}|${t.dataset.v ?? t.dataset.id ?? ''}`, held = listed === tab ? p.querySelector<HTMLElement>('.tile:hover') : null, was = held?.getBoundingClientRect().top
    set(p, html)
    listed = tab
    p.scrollTop = scrolled.get(tab) ?? 0
    const now = held && [...p.querySelectorAll<HTMLElement>('.tile')].find((t) => keyOf(t) === keyOf(held))
    if (now) { p.scrollTop += now.getBoundingClientRect().top - was!; scrolled.set(tab, p.scrollTop) }
  }
  for (const kind of ['wheel', 'pointerup', 'touchend', 'keyup'] as const) tools.addEventListener(kind, () => requestAnimationFrame(() => { if (listed) scrolled.set(listed, tools.scrollTop) }), { passive: true })
  const hidden = (p: HTMLElement, h: boolean): void => { if (p.hidden !== h) p.hidden = h }

  // Whatever takes the press, one of these lists or a page of the nurse's: what he pressed for is shown at once.
  el.addEventListener('click', () => still.pressed(), { capture: true })
  el.addEventListener('click', (e) => {
    // The garden's tiles are the zoo's own, and name their clicks as its palette does.
    const g = e.target instanceof Element ? e.target.closest<HTMLElement>('.tools [data-action]') : null
    if (g) return on.garden(g.dataset.action!, g.dataset)
    const inTable = e.target instanceof Element ? e.target.closest<HTMLElement>('.acct [data-money]') : null
    if (inTable) return table.press(inTable.dataset)
    // Between two tiles of the list lies a strip of four pixels: a click on it is the nearer tile's (day-2, 2026-12-24: "a click on an animal in the list does nothing and says nothing", twice at one place).
    const under = (dx: number, dy: number): HTMLElement | null => document.elementFromPoint(e.clientX + dx, e.clientY + dy)?.closest<HTMLElement>('.tools .tile[data-a]') ?? null
    const t = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-a]') ?? (e.target.closest('.tools') && e.isTrusted ? under(0, -4) ?? under(0, 4) ?? under(-4, 0) ?? under(4, 0) : null) : null
    if (!t || (t instanceof HTMLButtonElement && t.disabled)) return
    const d = t.dataset, a = d.a!
    if (!twice.pressed(d.asks ?? `${a}:${d.v ?? d.id ?? ''}`, d.asks !== undefined && (d.sure !== undefined || isMuch(Number(d.much), cashNow)))) return
    if (a === 'goes') { goes.set(d.key!, Number(d.v)); return }
    if (a === 'clear') goes.delete(`${d.id}:${d.v}`)
    if (a === 'tab') return on.tab(d.v as Tab)
    // What there is room for elsewhere is taken there; in his hand already, it stays in it.
    if (a === 'hold') { if (d.in) { on.enter(d.in as HeartId); if (t.classList.contains('on')) return } return on.hold(JSON.parse(d.v!) as Tool) }
    if (a === 'whole') return on.whole()
    if (a === 'enter') return on.enter(d.v as AreaId)
    if (a === 'land') return on.land(d.v as Use | undefined)
    if (a === 'x') return on.close()
    if (a === 'find') return on.find(d.area as HeartId, Number(d.id))
    on.act(a, d)
  })
  el.addEventListener('change', (e) => {
    if (!(e.target instanceof HTMLInputElement)) return
    const { pen, flyer, young, calf, house } = e.target.dataset, v = e.target.value
    // The card is drawn again with whatever it is called now: a name that is none leaves the old one.
    if (calf) { if (v.trim()) { e.target.blur(); on.act('nameCalf', { id: e.target.dataset.range, key: calf, v } as unknown as DOMStringMap) } }
    else if (house) { on.act('nameHouse', { id: house, v } as unknown as DOMStringMap); htmls.delete(card) }
    else if (pen) on.act(flyer ? 'nameFlyer' : 'name', { pen, v } as unknown as DOMStringMap)
    else if (young) on.act('nameYoung', { id: young, v } as unknown as DOMStringMap)
  })
  el.addEventListener('keydown', (e) => { if (e.target instanceof HTMLInputElement) { e.stopPropagation(); if (e.key === 'Enter') e.target.blur() } })
  // A press on a panel is no press on the ground.
  for (const kind of ['pointerdown', 'wheel'] as const) el.addEventListener(kind, (e) => { if ((e.target as Element).closest('.p,.chip,.area')) e.stopPropagation() })

  el.addEventListener('wheel', (e) => { if ((e.target as Element).closest('.chip,.area')) on.wheel(e) }, { passive: false })

  /** The ring round the tile an ask is about. */
  const rung = (m: UiModel, t: Tile | null): string => (t !== null && m.ring?.on === 'shelf' && m.ring.tile === t ? ' wanted' : '')
  /** Said on the row of what has no ground here, before it is saved for (D112). A row grows by a line for it, so while the pointer is on the list it stays as it was. */
  interface Roomless { readonly html: string; /** Where there is room: a press goes there, and has it in the hand. */ readonly in?: HeartId; /** He has no such zone: a press opens the land, with that kind picked. */ readonly land?: Use; /** It cannot be had here at all. */ readonly no?: string }
  const ROOM: Roomless = { html: '' }, roomless = new Map<string, Roomless>()
  const small = (cls: string, text: string): string => `<small class="${cls}" style="display:block;line-height:1.2">${esc(text)}</small>`
  /** "No room here." and "Go to Stables" are two things: the second is what a press does, and looks like it (d 16 of the fourth jobs, 2026-12-30). */
  const roomless_ = (cls: string, text: string): string => { const [no, go] = text.split('\n'); return `<small class="${cls}" style="display:block;line-height:1.2"><i>${esc(no!)}</i>${go ? `<b class="leads">${esc(go)}</b>` : ''}</small>` }
  const noRoomOn = (t: Tool | { readonly kind: 'flyer' }, m: UiModel): Roomless => {
    const here = areaOf(m.isle, m.active), house = HOUSE_FOR[t.kind]
    if (house && here && !house.has(here)) {
      const there = m.isle.areas.find((a) => house.has(a))?.id
      return there ? { html: roomless_('says', NO_ROOM_HERE({ in: there }, (id) => areaName(m.isle, id))), in: there } : { html: small('says', SAY.needsZone(USE[house.use].name)), land: house.use }
    }
    if (t.kind === 'flyer') return ROOM
    if (t.kind === 'nursery' && t.moving === undefined && here?.brood) { const no = isleNo(m.isle, { do: 'nursery', area: here.id, corner: 0, turn: 'south' }, { code: 'has-nursery' }); return { html: small('says', no), no } }
    const part: Part | null = t.kind === 'pen' ? { pen: t.species, genes: forSale(m.isle, t.species) } : t.kind === 'building' ? { building: true } : t.kind === 'resort' && t.moving === undefined ? { resort: true } : t.kind === 'nursery' && t.moving === undefined ? { nursery: true } : t.kind === 'lookout' && t.moving === undefined ? { lookout: true } : null
    const area = part && areaOf(m.isle, m.active), key = `${m.active}:${JSON.stringify(t)}`
    if (!part || !area) return ROOM
    if (!roomless.has(key) || !over(tools)) {
      const no = roomHere(m.isle, area, part), there = no && 'in' in no ? no.in : null
      roomless.set(key, no ? { html: roomless_(there ? 'says' : 'bad', NO_ROOM_HERE(no, (id) => areaName(m.isle, id))), ...(there ? { in: there } : {}) } : ROOM)
    }
    return roomless.get(key)!
  }
  /** `ownM`: its price by itself. With ways to be laid to it the tile says the least that all of it costs here, and that it can be more (the fifth jobs, 2026-12-30: "Stegosaurus $16M", and "Best place $19.6M"). */
  const tile = (t: Tool, icon: string, name: string, ownM: number | null, m: UiModel, cls = '', about = ''): string => {
    const no = noRoomOn(t, m), least = ownM === null || no.html.includes('bad') || no.land ? null : t.kind === 'loop' ? ownM : m.least(t, no.in), priceM = least ?? ownM, poor = priceM !== null && priceM > m.isle.cashM && !no.land
    return `<button class="tile ${cls}${rung(m, tileOf(t))}${sameTool(m.tool, t) ? ' on' : ''}${poor ? ' poor' : ''}" ${poor ? dear(priceM, m.isle.cashM) : ''} ${no.land ? `data-a="land" data-v="${no.land}"` : `data-a="hold" data-v='${JSON.stringify(t)}'`}${no.in ? ` data-in="${no.in}"` : ''}${no.no ? ` ${cannot(no.no)}` : ''} title="${esc(name)}"><div class="ic">${icon}</div><span>${esc(name)}${about}${no.html}</span>${priceM === null || no.land ? '' : `<span class="pr n">${least === undefined ? notYet(LAND.from(money(priceM))) : least === null ? `$${priceM.toFixed(0)}M` : LAND.from(money(least))}</span>`}</button>`
  }

  /** What is for sale, those he can pay for first; while the pointer is on the list each keeps its place. */
  let forPurse: readonly SpeciesId[] = []
  const byPurse = (m: UiModel): readonly SpeciesId[] => {
    if (!forPurse.length || !over(tools)) { const all = Object.keys(FB_SPECIES) as SpeciesId[], can = (s: SpeciesId): boolean => animalPriceM(m.isle, s) <= m.isle.cashM; forPurse = [...all.filter(can), ...all.filter((s) => !can(s))] }
    return forPurse
  }
  const about = (text: string): string => `<small class="dim" style="display:block;line-height:1.2">${esc(text)}</small>`
  /** Where young are raised, on the row of a kind that lays only in a larger zone (hatchery.ts roomLacks): said before he buys two of them. Not `bad`, which is for what cannot be had: the bar draws that grey. */
  const lays = (a: AreaReading, s: SpeciesId): string => { const n = a.brood ? roomLacks(a.area, s) : null; return n === null ? '' : `<small style="display:block;line-height:1.2">${esc(LAND.breeds(n))}</small>` }
  // They keep their places as long as there are any, whatever tab is opened meanwhile, their rows too: what lies under them stays where the next click looks for it (breeds-2, step 265: Gallimimus for sale in place of Copper). At a dawn they close up.
  let slots: readonly (number | null)[] = [], slotsOf = -1
  const crateSlots = (isle: Isle): (Isle['crates'][number] | null)[] => {
    if (slotsOf !== isle.day) { slotsOf = isle.day; if (!over(tools)) slots = [] }
    slots = placesKept(slots, isle.crates.map((c) => c.key))
    return [...slots, ...(slots.length % 2 ? [null] : [])].map((k) => isle.crates.find((c) => c.key === k) ?? null)
  }
  /**
   * Those who are hungry, wherever they came from, and after them those who came over from the zoo, in the places they have had since the day began or another went hungry: each by its area and its pen. Two of five looked for a list
   * of who is hungry, and this one had heads and names (2026-12-30).
   */
  let zooSlots: readonly (number | null)[] = [], zooSlotsOf = ''
  const zooPlaces = (isle: Isle, reading: IsleReading): (Found | null)[] => {
    const hungry = reading.areas.flatMap((a) => a.site.pens.flatMap((p): Found[] => (p.kept ? [] : [{ area: a.area.id, pen: p.pen, hungry: true }]))), at = (o: Found): number => areaOrder(o.area) * 1000 + o.pen.id, first = new Set(hungry.map(at)), of = `${isle.day}|${[...first].join()}`
    if (zooSlotsOf !== of && !over(tools)) { zooSlotsOf = of; zooSlots = [] }
    const all = new Map([...hungry, ...zooPens(isle).filter((o) => !first.has(at(o)))].map((o) => [at(o), o]))
    zooSlots = placesKept(zooSlots, [...all.keys()])
    return zooSlots.map((k) => (k === null ? null : all.get(k)!))
  }
  /** The young in the yard, in the places they have had since its tab was opened. */
  let yardSlots: { readonly of: HeartId; readonly places: readonly (number | null)[] } | null = null
  const youngSlots = (a: AreaReading): readonly (number | null)[] => {
    const was = yardSlots?.of === a.area.id && over(tools) ? yardSlots.places : []
    yardSlots = { of: a.area.id, places: placesKept(was, a.brood!.young.map((y) => y.young.key)) }
    return yardSlots.places
  }
  const drawTools = (m: UiModel): void => {
    if (!m.isle.crates.length) slots = []
    // At every height: from far out the sign on the bar was lit, and nothing came till one was near (jobs-4, 2026-12-30). Whether a sign is open is the bar's to say (bar/style.ts).
    const shut = m.looking !== null
    hidden(tools, shut)
    if (shut) return
    const a = m.reading.areas.find((x) => x.area.id === m.active)
    if (!a) return hidden(tools, true)
    const wanted = m.ring?.on === 'shelf' ? tabOfShelf(m.ring.shelf) : m.wanted
    let body = ''
    if (m.tab === 'animals') {
      const held = m.tool?.kind === 'crate' ? m.isle.crates.find((c) => c.key === (m.tool as { key: number }).key) : undefined
      // One in its crate may also take the place of another of its kind, or be sold: under the crates, where the hand is.
      const also = held ? `<div class="r crated">${m.shows(held.species, held.genes ?? {})}${m.places({ species: held.species, genes: held.genes ?? {}, at: { kind: 'crate', key: held.key } })}<button data-a="sellCrate" data-id="${held.key}">Sell ${esc(held.name)} +$${crateSellsM(held).toFixed(1)}M</button></div>` : ''
      if (m.isle.crates.length) body += `<div class="sub">In crates</div><div class="crates">${crateSlots(m.isle).map((c) => (c === null ? '<div class="tile gone"></div>' : `<button class="tile${m.tool?.kind === 'crate' && m.tool.key === c.key ? ' on' : ''}" data-a="hold" data-v='${JSON.stringify({ kind: 'crate', key: c.key })}' title="${esc(names(c.species))}"${c.wood ? ` style="box-shadow:inset 6px 0 0 ${CRATE_INKS[CRATE_WOODS[c.wood]!].panel}"` : ''}><div class="ic">${head(c.species, c.coat, c.genes)}</div><span>${esc(c.name)}</span></button>`)).join('')}</div>${also}`
      const ours = zooPens(m.isle)
      // What can be bought comes once one of his own has a place (R421).
      if (!m.alone) body += `<div class="sub">New animals <small>${esc(m.saleTill())}</small></div>` + byPurse(m).map((s) => tile({ kind: 'pen', species: s }, head(s, bornCoat(forSale(m.isle, s)), forSale(m.isle, s)), names(s), animalPriceM(m.isle, s), m, '', lays(a, s) + m.shows(s, forSale(m.isle, s)))).join('')
      // Below what can be bought: a zoo of fifteen would push the prices out of sight.
      // Of those that never were in the zoo a pen has a board to be found by; one that runs loose has this (R425).
      const free = m.isle.areas.flatMap((q) => looseIn(q)).filter((l) => !l.who.zoo)
      const finds = (area: HeartId, who: Pick<FbPen, 'id' | 'species' | 'coat' | 'genes' | 'name'>, hungry = false): string => `<button class="tile" data-a="find" data-area="${area}" data-id="${who.id}" title="${esc(`${names(who.species)}${area === m.active ? '' : `, at ${inWords(areaName(m.isle, area))}`}${hungry ? ', hungry' : ''}`)}"><div class="ic">${head(who.species, who.coat, who.genes)}${hungry ? `<i class="bowl">${picture('bowl')}</i>` : ''}</div><span>${esc(who.name)}</span></button>`
      if (ours.length || free.length || m.reading.areas.some((q) => q.site.pens.some((p) => !p.kept))) body += `<div class="sub">Find your animals</div><div class="crates">${zooPlaces(m.isle, m.reading).map((o) => (o === null ? '<div class="tile gone"></div>' : finds(o.area, o.pen, o.hungry))).join('')}${free.map((l) => finds(l.area.id, l.who)).join('')}</div>`
    } else if (m.tab === 'build') {
      const ways = waysOf(m.garden)
      body = (ways ? `<div class="gd">${shelfTiles(ways)}</div>` : '') + tile({ kind: 'resort' }, ...FACE.resort, resortPriceM(m.isle), m) + tile({ kind: 'nursery' }, ...FACE.nursery, NURSERY.priceM, m) + tile({ kind: 'tower' }, ...FACE.tower, TOWER.priceM[0], m, '', `<small class="says">${esc(TOWER_HAND.wants)}</small>`) + tile({ kind: 'building', what: 'yard' }, ...FACE.yard, FB_BUILDING.yard.priceM, m, '', about(SAY.yardDoes)) + tile({ kind: 'building', what: 'station' }, ...FACE.station, FB_BUILDING.station.priceM, m, '', about(SAY.stationDoes))
      // Whoever sees to the hotels buys them himself; where seats are short he has not had the money, and they can be bought here.
      const next = hostSees(m.isle) && m.reading.heldBy !== 'seats' ? undefined : PLANES.bigger[m.isle.planes]
      if (next) body += `<button class="tile${twice.asks('planes') ? ' on' : ''}" data-a="planes" data-asks="planes" data-much="${next.priceM}" ${next.priceM > m.isle.cashM ? unpaid(next.priceM) : ''}><div class="ic">${buildIcon('runway')}</div><span>${twice.asks('planes') ? SAY.buyFor(next.priceM) : SAY.planes}${about(SAY.planesBring(next.seats, Math.round(Math.min(m.reading.wanted, m.reading.rooms, next.seats) - m.reading.guests), m.reading.rooms < Math.min(next.seats, m.reading.wanted)))}</span><span class="pr n">$${next.priceM}M</span></button>`
      body += hostSwitch(m.isle)
    } else if (m.tab === 'range') {
      body = tile({ kind: 'range', id: null, give: false }, ...FACE.range, null, m, '', about(SAY.rangeCosts(RANGE.fenceM)))
      for (const r of a.ranges) {
        body += `<div class="sub">${r.jeeps ? 'Safari field' : 'Field'}, ${r.land.cells} squares</div>` + tile({ kind: 'range', id: r.range.id, give: false }, FENCE, 'Make bigger', null, m) +
          LOTS.filter((l) => !l.led || r.range.prey?.kind === l.kind).map((l) => lotTile(m, r, l.kind, l.heads)).join('') + (r.jeeps ? huntRow(m, r) : '')
      }
    } else if (m.tab === 'net') {
      body = netTools(m, a)
    } else if (m.tab === 'rides') {
      if (m.garden) body = `<div class="rd">${shelfTiles(m.garden)}</div>${tile({ kind: 'loop' }, ...FACE.loop, RIDE.least * RIDE.cellM, m)}${m.garden.under ?? ''}`
    } else if (m.tab === 'garden') {
      if (m.garden) body = `<div class="gd">${shelfTiles(m.garden)}</div>${m.garden.under ? `<div class="beneath">${m.garden.under}</div>` : ''}`
    } else {
      // The babies are where they were born: from any other zone a press goes there.
      const there = m.isle.areas.find((x) => x.brood)
      if (a.brood) body = youngTab(a, m.young, youngSlots(a), m.goal())
      else if (there) body = `<button class="tile" data-a="enter" data-v="${there.id}"><div class="ic">${EGG}</div><span>${SHELF_NAME.young}${small('says', SAY.goTo(areaName(m.isle, there.id)))}</span></button>`
    }
    const sale = m.tool?.kind === 'pen' ? m.saleFoot(m.tool.species) : ''
    setList(tools, m.tab, `<div class="tabs">${tabsOf(m.isle).map((v) => `<button data-a="tab" data-v="${v}" class="${m.tab === v ? 'on' : v === wanted ? 'wanted' : ''}">${SHELF_NAME[v]}</button>`).join('')}</div>${body}${sale && `<div class="foot">${sale}</div>`}`)
  }

  /** A lot of one kind for a range, and why it would do badly there. */
  const lotTile = (m: UiModel, r: RangeReading, kind: PreyKind | HunterKind, heads: number): string => {
    const p = lotPriceM(kind), lives = isHunterKind(kind) ? r.range.pack : r.range.prey, other = lives && lives.kind !== kind && namelessIn(r.range, isHunterKind(kind) ? 'pack' : 'prey') > 0
    const gate = kind === 'tyrannosaurus' && !r.jeeps
    const starves = isHunterKind(kind) && (starvesIn({ ...r.range, pack: { kind, n: (r.range.pack?.n ?? 0) + heads } }, r.land) ?? 12) < 2
    const why = other ? `<br><span class="dim">Field already has ${esc(ANIMAL_PLURAL[lives.kind] ?? lives.kind)}</span>` : gate ? `<br><span class="dim">${SAY.onlyJeeps}</span>` : starves ? `<br><span class="bad">${kind === 'tyrannosaurus' ? SAY.eatsLarge : 'Not enough prey'}</span>` : ''
    // Where it cannot be had here its price is nothing to know, and lay under the tray's edge beneath the reason.
    const price = other || gate ? '' : `<span class="pr n">$${p.toFixed(0)}M</span>`
    const key = `lot:${r.range.id}:${kind}`, sure = twice.asks(key)
    return `<button class="tile${rung(m, `lot:${kind}`)}${sure ? ' on' : ''}" data-a="lot" data-asks="${key}" data-much="${p}" data-range="${r.range.id}" data-kind="${kind}" ${other || gate ? cannot(isleNo(m.isle, { do: 'lot', area: m.active, range: r.range.id, kind }, other ? { code: 'other', kind: lives.kind } : { code: 'no-jeeps' })) : p > m.isle.cashM ? unpaid(p) : ''}><div class="ic">${head(kind)}</div><span>${sure ? `${SAY.buyFor(p)}<br>` : ''}${heads === 1 ? `A ${esc(names(kind).toLowerCase())}` : `${heads} ${esc(ANIMAL_PLURAL[kind] ?? kind)}`}${why}</span>${price}</button>`
  }

  /** What a hunter pays for one. */
  const shotM = (kind: HunterKind): number => HUNTER[kind].killM * RANGE.killShare
  const huntSays = (r: RangeReading): string => { const { pack, hunted } = r.range; return HUNT_SAYS(hunted, pack && { names: ANIMAL_PLURAL[pack.kind] ?? pack.kind, keep: r.keep }, pack ? shotM(pack.kind) : 0) }
  /** What the range at the jeeps' gate is open for: under what is bought for it, and first of all that nobody he has named is shot (D395). */
  const huntRow = (m: UiModel, r: RangeReading): string => {
    const to = (on: boolean, says: string): string => `<button data-a="hunt" data-id="${r.range.id}" data-v="${on ? 1 : 0}" class="${r.range.hunted === on ? 'on' : on ? rung(m, 'hunting').trim() : ''}">${says}</button>`
    return `${r.range.named?.length ? `<div class="dim" style="margin-top:6px">${esc(HUNT_SPARES)}</div>` : ''}<div class="r">${to(false, 'Hunting off')}${to(true, 'Hunting on')}</div><div class="dim">${esc(huntSays(r))}</div>`
  }

  const skyGuests = (a: AreaReading): number => Math.round(a.sky!.wanted * a.comfort * a.road)
  const netRows = (a: AreaReading): string => {
    const s = a.sky!, n = a.area.sky!.flyers.length
    const lacks = netLacks(s, n)
    return `<div class="n">${FLYERS_SAY(n, s.room, s.cells.length)}</div>` +
      (lacks ? (n ? `<div class="bad">${lacks}</div>` : '') : `<div class="n" title="${esc(SHOWS_IN_VIEW(s.shows))}">${skyGuests(a)} guests a month</div>`) +
      (s.lookouts.length && s.seen < 0.995 ? `<div class="dim">Lookouts see ${Math.round(s.seen * 100)}% of the net.</div>` : '')
  }
  const netTools = (m: UiModel, a: AreaReading): string => {
    const { sky } = a.area, room = a.sky?.room ?? 0, have = sky?.flyers.length ?? 0, full = sky !== null && have >= room, p = flyerPriceM(m.isle), noMore = sky ? MAST_BRINGS(room) : '', no = noRoomOn({ kind: 'flyer' }, m)
    const flyer = no.land ? `data-a="land" data-v="${no.land}"` : no.in ? `data-a="enter" data-v="${no.in}"` : `data-a="flyer" data-asks="flyer" data-sure="1" ${full ? cannot(isleNo(m.isle, { do: 'flyer', area: a.area.id }, { code: 'room', room, have })) : p > m.isle.cashM ? unpaid(p) : ''}`
    const tiles = tile({ kind: 'mast' }, ...FACE.mast, NET.mastM, m, '', noMore ? `<small class="says">${esc(noMore)}</small>` : '') + tile({ kind: 'lookout' }, ...FACE.lookout, NET.lookoutM, m) +
      `<button class="tile${rung(m, 'flyer')}${p > m.isle.cashM ? ' poor' : ''}" ${flyer}><div class="ic">${flyerHead()}</div><span>${twice.asks('flyer') ? SAY.buyFor(p) : 'Pteranodon'}${no.html}${full ? `<br><span class="bad">${have >= NET.flyersMost ? FLYERS_LIMIT : `Full: ${have} of ${room}`}</span>` : ''}</span>${no.land || no.in ? '' : `<span class="pr n">$${p}M</span>`}</button>`
    return !sky ? tiles : tiles + `<div class="dim">${netRows(a)}</div><div class="crates">${sky.flyers.map((f) => `<button class="tile${m.inspect?.kind === 'flyer' && m.inspect.id === f.id ? ' on' : ''}" data-a="inspect" data-kind="flyer" data-id="${f.id}"><div class="ic">${flyerHead(f.coat)}</div><span>${esc(f.name)}</span></button>`).join('')}</div>`
  }

  const rideRows = (a: AreaReading): string => {
    const r = a.ride!
    // How many the animals carry is said while it is they that hold the number down.
    return `<div>${SAY.riders(ridersOf(a, r))} a month</div>${r.saddles < r.wanted - 1 ? `<div class="bad">${Math.round(r.wanted)} want to ride, ${r.saddled.length} ${r.saddled.length === 1 ? 'animal carries' : 'animals carry'} ${r.saddles}.</div>` : ''}<div class="dim">${r.sights.length ? `Sights: ${r.sights.map((s) => SIGHT_NAME[s.sight]).join(', ')}` : `Nothing to see in ${esc(inWords(nameOf(a.area)))}`}</div>${r.crossings ? `<div class="r"><button class="bad helps" data-a="hold" data-v='{"kind":"loop"}'>${SAY.fewRiders(r)} &#9656;</button></div>` : ''}`
  }

  const drawAcct = (m: UiModel): void => {
    hidden(acct, !acctOpen)
    ASIDE.wide = acctOpen ? acct.offsetWidth + 8 : 0
    if (!acctOpen) return
    // Written anew it stays where he has scrolled it.
    const scrollTop = acctTo ?? acct.querySelector('.rows')?.scrollTop ?? 0
    acctTo = null
    set(acct, table.draw(m.isle, m.reading, m.loses))
    const rows = acct.querySelector('.rows')
    if (rows && rows.scrollTop !== scrollTop) rows.scrollTop = scrollTop
  }

  /**
   * What was just set down, and can be turned or taken back whole, under the list it came from. It hung over the ground beside the thing: over the next pen, and a click that was
   * meant for who lives there sold the other back (day-3, D99). So it lies over nothing that is clicked, and goes with the first press on anything else.
   */
  const drawJust = (m: UiModel): void => {
    // With something in the hand its place here, and the way it is turned: beside the list and not in it, where they stood past its end and nobody saw them (2026-12-28).
    // From over the whole island there is only the way to another zone.
    if (m.tool && (TURNED.has(m.tool.kind) || m.tool.kind === 'tower') && (m.whole ? m.room : !tools.hidden)) {
      setNow = m.justSet?.key ?? null
      hidden(just, false)
      just.classList.add('held')
      const r = m.room
      set(just, `${r ? `<div class="room${r.good ? ' good' : ''}${r.poor ? ' poor' : ''}">${r.text ? `<span>${esc(r.text)}</span>` : ''}${r.good || r.button ? `<button data-a="${r.act ?? (r.good ? 'showRoom' : 'makeRoom')}"${r.deed === undefined ? '' : ` data-deed="${r.deed}"`}>${esc(r.button ?? 'Show me')}</button>` : ''}</div>` : ''}${m.lends === null ? '' : `<button data-a="borrow" data-m="${m.lends}">${BORROW(m.lends)}</button>`}${platesHtml(m.ways, 'data-a', KEY.way)}${m.tool.kind === 'tower' || m.whole ? '' : `<button data-a="turn">${SAY.justSet.turn} <kbd>${esc(KEY.turn)}</kbd></button>`}`)
      just.style.top = px(tools.getBoundingClientRect().bottom + 8)
      return
    }
    just.classList.remove('held')
    // What he paid for after it is spoken of before what he set down (the fifth jobs, 2026-12-30: no undo after a path of $6.4M).
    const set_ = m.justSet, later = m.paid && m.paid.key !== set_?.key ? m.paid : null, s = later ?? set_, own = !later && m.inspect && 'id' in m.inspect && m.inspect.id === set_?.id
    setNow = s?.key ?? null
    hidden(just, !s || s.key === leftAlone || m.tool !== null || (m.whole && !later) || m.looking !== null || own === true)
    // The list takes its room back once the hand has left it: its names stood two lines higher under a click that was on its way (day-5, D212).
    if (just.hidden || !s) { if (tools.style.maxHeight && !tools.matches(':hover')) tools.style.maxHeight = ''; return }
    set(just, `<small>${esc(s.name)}</small>${later ? `<button data-a="takeBack">${esc(SAY.justSet.back(later.backM))}${SAY.justSet.why(later.goalM) ? `<small>${esc(SAY.justSet.why(later.goalM))}</small>` : ''}</button>` : justSetRow(m)!}`)
    // A long list gives it the room: it scrolls.
    const from = tools.getBoundingClientRect().top, most = px(innerHeight - 38 - just.offsetHeight * words() - from)
    if (tools.style.maxHeight !== most) tools.style.maxHeight = most
    just.style.top = px(tools.getBoundingClientRect().bottom + 8)
  }

  /** Whoever speaks is in the bar's news. */
  const page = barPage(host)
  const drawSay = (m: UiModel): void => {
    const l = m.line
    page.says(l && { text: l.text, face: l.who ? HERO[kindOf(l.who)] : (l.as !== undefined && detail[l.as]?.day) || faces.neutral, ...(l.as || l.who ? { who: l.as ?? askerOf(l.who!, l.by ?? null) } : {}), ...(l.goes ? { go: () => on.line() } : {}), ...(l.act ? { act: { ...l.act, does: () => on.lineAct() } } : {}) })
  }

  // ---------------------------------------------------------------- what stands over the ground

  const live = new Map<string, HTMLElement>()
  let seen = new Set<string>()
  /** `about`: what of the page it speaks of, which it never lies on. */
  const pin = (key: string, cls: string, html: string, at: { x: number; y: number }, attrs: Readonly<Record<string, string>> = {}, about: Rect | null = null): void => {
    seen.add(key)
    let e = live.get(key)
    if (!e) { e = document.createElement('div'); chips.append(e); live.set(key, e) }
    if (e.className !== cls) e.className = cls
    set(e, html)
    for (const [k, v] of Object.entries(attrs)) if (e.dataset[k] !== v) e.dataset[k] = v
    const left = px(Math.round(at.x)), top = px(Math.round(at.y))
    // What it speaks of is off the window; or an animal's card is open there: its window is a hole, and a sign over the ground stood in it before the animal.
    const inSight = about ? about.right > 0 && about.left < innerWidth && about.bottom > 0 && about.top < innerHeight : at.x > 0 && at.x < innerWidth && at.y > 0 && at.y < innerHeight, chip = cls.startsWith('chip')
    hidden(e, (chip && !inSight) || (cardAt !== null && at.x > cardAt.left - 40 && at.x < cardAt.right + 40 && at.y > cardAt.top && at.y < cardAt.bottom + 30))
    if (e.style.left !== left) e.style.left = left
    if (e.style.top !== top) e.style.top = top
    if (!chip || e.hidden) return
    const is = (word: string): boolean => cls.includes(word), goes = is(' rider')
    apart.add(e, { at, ...(is(' here') && !is(' new') ? { by: { x: 0.5, y: 0.5 } } : {}), rank: is(' here') ? RANK.place : is(' lost') || is(' eggs') ? RANK.asks : is(' warn') ? RANK.warns : goes ? RANK.goes : RANK.says, ...(about ? { about: [about] } : {}), ...(goes ? { within: 40 } : {}) })
  }
  let apart!: Signs
  let cardAt: DOMRect | null = null
  const drawPins = (m: UiModel): void => {
    apart = m.apart
    cardAt = host.querySelector('.run-animal:not([hidden]):not(.near)')?.getBoundingClientRect() ?? null
    seen = new Set()
    chips.classList.toggle('busy', m.tool !== null || m.busy)
    const standsAt = (s: UiModel['signs'][number]): { x: number; y: number } => { const at = m.toScreen(s.x, s.z, s.up ?? 2); return s.up === undefined ? at : { x: at.x, y: Math.max(at.y, SIGN_HIGH * words()) } }
    for (const s of m.signs) pin(`sign:${s.key}`, `chip here${s.gold ? ' gold' : ''}${s.soon ? ` soon ${s.soon}` : ''}${s.says ? ' new' : m.whole ? ' far' : ''}${s.act ? ' does' : ''}`, `${esc(s.text)}${s.says ? `<small>${esc(s.says)}</small>` : ''}`, standsAt(s), s.act ? { a: s.act, ...(s.v ? { v: s.v } : {}), ...(s.deed === undefined ? {} : { deed: String(s.deed) }) } : {})
    // The eggs that wait for him, over their house in every zone; not while he draws land.
    if (!m.opens && !m.looking && !m.land) for (const s of broodSigns(m.reading.areas, m.active, m.whole, m.young.calls)) { const at = m.toScreen(s.at.x, s.at.z, s.at.y); pin(s.key, s.cls, s.html, { x: at.x, y: at.y - s.up }, s.does) }
    // As the page opens he sees his island, and not what the rest of it costs.
    if (m.opens) { /* nothing on it yet */ } else if (m.whole) {
      // Those who got away, where somebody has seen them (R331).
      for (const l of m.isle.lost ?? []) if (l.seen) { const at = spotAt(l.seen.at); pin(`lost:${l.key}`, 'chip lost', `<div class="ic">${head(l.animal.species, l.animal.coat, l.animal.genes)}</div><span>${esc(l.animal.name)}</span>`, m.toScreen(at.x, at.z), { lost: 'letter', id: String(l.key) }) }
      // With "Show names" each zone has its bare name on it, and the one under the pointer its card; without it that one alone (R469). None while he draws land.
      // Nor while the zones that take the animal in his hand have theirs at their arches (carry.ts).
      for (const ours of m.land || m.signs.length ? [] : m.reading.areas) {
        const { id } = ours.area, over = m.hoverArea === id || (live.get(`area:${id}`)?.matches(':hover') ?? false)
        if (!m.names && !over) continue
        // Below the middle of its ground: the words cover no house of it.
        const mid = placeOnIsle(waysOn(m.isle), id), at = m.toScreen(mid.x + 60, mid.z + 60), net = ours.takesM - ours.costsM
        if (!over) { pin(`area:${id}`, 'area plain', `<div class="nm" data-a="enter" data-v="${id}">${esc(areaName(m.isle, id))}</div>`, at); continue }
        const far = over ? roadSays(ours) : '', text = `<small class="n ${net < 0 ? 'bad' : 'good'}">${moneyDelta(net)} a month</small>${far ? `<small class="dim">${esc(far)}</small>` : ''}`
        pin(`area:${id}`, `area mine${over ? ' at' : ''}`,`<div class="nm" data-a="enter" data-v="${id}">${esc(areaName(m.isle, id))}${text}</div><div class="ours">${headsOf(ours.area).map((h) => `<button ${h.pen === null ? `data-a="enter" data-v="${id}"` : `data-a="find" data-area="${id}" data-id="${h.pen}"`} title="${esc(h.name)}">${h.species === 'pteranodon' ? flyerHead(h.coat) : head(h.species, h.coat, h.genes)}${h.n > 1 ? `<b>${h.n}</b>` : ''}</button>`).join('')}</div>${kindOf(id) === 'hatchery' ? m.wishSign() : ''}`, { x: at.x, y: at.y + 30 }, { a: 'enter', v: id })
      }
      const at = m.toScreen(TOWN.x, TOWN.z)
      pin('town', `area${m.isle.town ? '' : ' wild'}`, `<div class="nm"${m.isle.town ? ' data-a="ourTown" style="cursor:pointer"' : ''}>${m.isle.town ? esc(m.isle.townIs?.name ?? SAY_TOWN.none) : 'The town'}</div>${m.isle.town || m.land ? '' : `<button data-a="town" ${TOWN.priceM > m.isle.cashM ? unpaid(TOWN.priceM) : ''}>Buy $${TOWN.priceM}M</button>`}`, { x: at.x, y: at.y + (m.isle.town ? 47 : 64) })
      // A bare name lies over no card: beside one it goes under it, or over it (D388).
      const signs = [...live].flatMap(([key, e]) => (seen.has(key) && e.classList.contains('area') ? [e] : [])), bare = signs.filter((e) => e.classList.contains('wild') && !e.querySelector('button'))
      for (const e of signs) if (e.style.marginTop) e.style.marginTop = ''
      const over = signs.filter((e) => !bare.includes(e)).flatMap((e) => [...e.children].map((c) => c.getBoundingClientRect()))
      for (const e of bare) { const by = clearOf(e.getBoundingClientRect(), over); if (by) e.style.marginTop = px(by) }
      // The names stand, and whatever else is on the island gives way to them.
      for (const b of [...over, ...bare.map((e) => e.getBoundingClientRect())]) apart.fixed(b)
    } else if (!m.looking) {
      const a = m.reading.areas.find((x) => x.area.id === m.active), s = areaSpec(m.active)
      const on3 = (x: number, z: number, y = 0): { x: number; y: number } => m.toScreen(s.x + x, s.z + z, y)
      if (a) {
        for (const g of emptyPens(a.area.site)) {
          // One who went to live elsewhere has its place yet (R391); and may be on its way out of it.
          const { pen, to } = g.empty, k = sideOf(pen) / 2
          pin(`empty:${g.id}`, 'chip empty', `<span>${esc(to ? PLACE.of(pen.name) : 'Empty pen')}</span>`, on3(((pen.corner % 30) + k) * 24, (Math.floor(pen.corner / 30) + k) * 24, 4), { a: 'inspect', kind: 'empty', id: String(g.id) })
        }
        for (const r of a.resorts) {
          const c = r.resort.corner, k = r.resort.side / 2
          const x = ((c % 30) + k) * 24, z = (Math.floor(c / 30) + k) * 24, p = on3(x, z, 44), house = bodyBox(on3(x, z), on3(x, z, 30), 0.8 * Math.abs(on3(x + 2 * k * 24, z).x - on3(x, z + 2 * k * 24).x))
          const full = m.reading.heldBy === 'beds', wrong = ROOMS_EMPTY_OF(a.area, r)
          // A resort says something only while it has something to say: rooms nobody takes, no path, or no room left. What is wrong it says by its name: "20 of 40 rooms empty" was looked for in the wrong one (jobs-3, 2026-12-29).
          // While something is in his hand it is not there: he reads the ground then, and it had stood half through on the runway (the look from outside, 2026-12-31).
          if (m.tool !== null || m.busy || (r.joined && !full && (!wrong || !m.rooms))) continue
          const [short = '', why] = wrong?.split(': ') ?? []
          pin(`resort:${r.resort.id}`, `chip${wrong ? ' warn' : ''}`, `<div class="ic">${buildIcon('resort')}</div><span class="n">${wrong ? esc(`${capped(houseName(r.resort))}: ${short}`) : `${r.rooms} rooms, full`}</span>`, p, { a: 'inspect', kind: 'resort', id: String(r.resort.id), tip: why ? capped(why) : '' }, house)
        }
        for (const r of a.ranges) {
          const c = r.ground.cells
          const x = c.reduce((n, q) => n + (q % 30) + 0.5, 0) / c.length, z = Math.min(...c.map((q) => Math.floor(q / 30)))
          pin(`range:${r.range.id}`, `chip${r.starvesIn !== null && r.starvesIn < 4 ? ' warn' : ''}`, rangeChip(r), on3(x * 24, z * 24 + 14, 16), { a: 'inspect', kind: 'range', id: String(r.range.id) })
        }
        // Its little sign goes where it goes.
        for (const [id, at] of m.roaming) { const l = looseBy(a.area, id); if (l) pin(`loose:${id}`, 'chip rider named', esc(l.who.name), on3(at.x, at.z, at.tall + 1.5), { a: 'inspect', kind: 'pen', id: String(id) }) }
        if (a.sky) {
          const c = a.sky.cells, lacks = netLacks(a.sky, a.area.sky!.flyers.length), x = c.reduce((t, q) => t + (q % 30) + 0.5, 0) / c.length, z = Math.min(...c.map((q) => Math.floor(q / 30)))
          pin('sky', `chip${lacks ? ' warn' : ''}`, `<div class="ic">${flyerHead()}</div><span class="n">${lacks ?? `${skyGuests(a)} guests a month`}</span>`, on3(x * 24, z * 24, 64), { a: 'tab', v: 'net' })
          for (const l of a.sky.lookouts) if (l.under || !l.sees.length) { const q = l.lookout.corner; pin(`deck:${l.lookout.id}`, 'chip warn', `<span>${l.under ? SAY.underNet : l.joined ? SAY.noNet : 'No path'}</span>`, on3(((q % 30) + 1) * 24, (Math.floor(q / 30) + 1) * 24, 30), { a: 'inspect', kind: 'lookout', id: String(l.lookout.id) }) }
        }
        // Not while he draws it: it lay over the arch he begins at.
        if (a.ride && m.tool?.kind !== 'loop') {
          const n = ridersOf(a, a.ride)
          const g = a.area.ride![0]!
          pin('ride', `chip${a.ride.crossings ? ' warn' : ''}`, `<div class="ic">${LOOP}</div><span class="n">${a.ride.crossings ? SAY.fewRiders(a.ride) : `${SAY.riders(n)}${a.ride.saddles < a.ride.wanted - 1 ? ', full' : ''}`}</span>`, on3(((g % 30) + 2) * 24, (Math.floor(g / 30) - 1) * 24, 10), { a: 'inspect', kind: 'loop', id: '0' })
          // Whoever is out with somebody on its back goes by its name: from over the whole area it is small (day-3, D83).
          for (const [pen, at] of m.riding) { const p = penById(a.area.site, pen); if (p) pin(`rider:${pen}`, 'chip rider', `<div class="ic">${LOOP}</div>${esc(p.name)}`, on3(at.x, at.z, at.tall + 3), { a: 'inspect', kind: 'pen', id: String(pen) }) }
        }
      }
    }
    m.floats.forEach((f, i) => pin(`float:${i}`, `float${f.good ? ' good' : ''}${f.back ? ' back' : ''}`, esc(f.text), { x: f.x, y: f.y - f.age * 26 }))
    for (const [k, e] of live) if (!seen.has(k)) { e.remove(); live.delete(k); htmls.delete(e) }
  }
  /** Turned, or taken back whole: what can still be done with a thing just set down. */
  const justSetRow = (m: UiModel, id = m.justSet?.id): string | null => { const s = m.justSet; return !s || s.id !== id ? null : `${s.turns ? `<button data-a="turnSet" data-id="${s.id}">${SAY.justSet.turn} <kbd>${esc(KEY.turn)}</kbd></button>` : ''}<button data-a="takeBack" data-id="${s.id}">${esc(SAY.justSet.back(s.backM))}${SAY.justSet.why(s.paidM) ? `<small>${esc(SAY.justSet.why(s.paidM))}</small>` : ''}</button>` }
  const roadSays = (a: AreaReading): string => (a.road >= 0.985 ? '' : ANIMAL_NOTE.walk(1 - a.road))

  const arrow = (n: number): string => (n > 0 ? '<span class="good">▲</span>' : n < 0 ? '<span class="bad">▼</span>' : '')
  const rangeChip = (r: RangeReading): string => {
    if (!r.range.prey && !r.range.pack) return `<div class="ic">${FENCE}</div><span>No animals yet</span>`
    const n = rangeNight(r.range, r.land)
    const one = (k: PreyKind | HunterKind, now: number, next: number): string => `<div class="ic">${head(k)}</div><span class="n">${now}${arrow(next - now)}</span>`
    const along = guestsIn(r.range), kinds = [...new Set(along.map((g) => g.species as PreyKind | HunterKind))]
    const short = r.starvesIn !== null && r.starvesIn < 4 ? '<span>: too few plant-eaters</span>' : ''
    return `${r.range.prey ? one(r.range.prey.kind, r.range.prey.n, n.prey) : ''}${r.range.pack ? one(r.range.pack.kind, r.range.pack.n, n.hunters) : ''}${kinds.map((k) => { const m = along.filter((g) => g.species === k).length; return one(k, m, m) }).join('')}${short}`
  }

  /** How many of a herd its button would sell, by range and herd: what is over his "keep at most", else one, until he steps it. */
  const goes = new Map<string, number>()
  const herdSale = (m: UiModel, range: Range, what: 'prey' | 'pack'): string => {
    const h = range[what], s = m.herdSold, key = `${range.id}:${what}`
    const back = s && s.area === m.active && s.range === range.id && isHunterKind(s.kind) === (what === 'pack') && (!h || h.kind === s.kind) ? `<div class="r"><button data-a="herdBack">${esc(SAY.herd.back(s.n, ANIMAL_PLURAL[s.kind] ?? s.kind, s.m))}</button></div>` : ''
    return herdSaleHtml(range, what, goes.get(key), twice.asks(`clear:${key}`)) + back
  }

  // ---------------------------------------------------------------- the card beside a thing

  /** What the "?" of the card opens. */
  let asked: ReturnType<typeof cardArticle> = null
  /** Whose card it is: another's opens at its top. */
  let cardOf = ''
  /** Why a hotel, a field or a trail loses money, and at a press what helps: sold, or larger planes, or more to see in the field; and for rooms that stand empty for want of guests, why not more of them come (2026-12-31: it was said, and nothing there could be pressed). */
  /** The room the lines of the card that is open were given while what they say was still worked out (bar/style.ts `.b-room`): it stays till another opens, whatever came of it. */
  let roomsOf = '', rooms = new Map<string, string>()
  const room = (line: string, most: string | null, html: string): string => { if (most && !rooms.has(line)) rooms.set(line, most); const its = rooms.get(line); return its ? `<span class="b-room" data-room="${esc(its)}"><span>${html}</span></span>` : html }
  /** `sells`: the act of its own card that ends it. */
  const losesHtml = (l: LosesNow, id: number, sells: 'pullDown' | 'openUp' | 'guardsGo' | 'noTrail', cashM: number): string => {
    if (!l.known) return `<div class="r"><button class="bad helps" disabled>${room('loses', `${l.most} \u25b8`, esc(l.says))}</button></div>`
    const { helps } = l, lot = helps?.act.do === 'lot' ? helps.act : null
    const does = helps?.how === 'sell' ? sells : helps?.how === 'planes' || l.why === 'seats' ? 'toPlanes' : lot ? 'lot' : l.why === 'rooms' ? 'guests' : l.why === 'few' || l.why === 'bare' ? 'herd' : null
    const says = `${esc(l.says)}${does ? ' &#9656;' : ''}`
    return does ? `<div class="r"><button class="bad helps" data-a="${does}" data-id="${id}" ${lot ? `data-range="${id}" data-kind="${lot.kind}" ${helps!.priceM > cashM ? unpaid(helps!.priceM) : ''}` : ''}>${room('loses', null, says)}</button></div>` : `<div class="bad">${says}</div>`
  }
  /** What a house costs to move at the least, with the ways it has there: by "$1M" he had paid $3.2M. */
  const moves = (m: UiModel, t: Tool): string => ((least) => `Move ${least === undefined ? notYet(LAND.from(money(MOVE.priceM))) : LAND.from(money(least ?? MOVE.priceM))}`)(m.least(t))
  const drawCard = (m: UiModel): void => {
    const a = m.reading.areas.find((x) => x.area.id === m.active), i = m.inspect
    const s = areaSpec(m.active)
    let html = '', at: Rect | null = null
    const its = i ? `${m.active}|${JSON.stringify(i)}` : ''
    if (its !== roomsOf) { roomsOf = its; rooms = new Map() }
    const x = '<button class="x" data-a="x" aria-label="Close">✕</button>'
    if (a && i && !m.whole && !m.looking) {
      const place = (corner: number, w: number, h = w): void => { const cx = corner % 30, cz = Math.floor(corner / 30); at = boxOf([[0, 0], [w, 0], [0, h], [w, h]].map(([i, j]) => m.toScreen(s.x + (cx + i!) * 24, s.z + (cz + j!) * 24))) }
      if (i.kind === 'folk') { const o = areaSpec(i.zone); at = boxOf([m.toScreen(o.x + i.at.x, o.z + i.at.z), m.toScreen(o.x + i.at.x, o.z + i.at.z, i.at.tall)], 8); html = folkHtml(i.who, m.isle.cashM, `data-a="folk" data-key="${i.who}"`, x) }
      if (i.kind === 'young' && a.brood) {
        const n = a.area.nursery, y = a.area.brood!.young.find((q) => q.key === i.id)
        place(n ? n.corner : 7 * 30 + 15, NURSERY.side)
        html = y ? youngCard(a, i.id, x, m.picture(y.species, y.genes, y.coat), m.born(y.species, y.genes), m.places({ species: y.species, genes: y.genes, at: { kind: 'young', area: a.area.id, key: y.key, grown: true } }), m.isle.bred.got.some((g) => g.who === y.who)) : ''
      } else if (i.kind === 'empty') {
        const g = emptyOf(a.area.site, i.id)
        if (g) { place(g.empty.pen.corner, sideOf(g.empty.pen)); html = emptyCard(m.isle, a.area.id, g, x, twice.asks) }
      } else if (i.kind === 'nursery' && a.brood) {
        const n = a.area.nursery, empty = !a.area.brood!.clutches.length && !a.area.brood!.young.length, { corner, side } = hallAt(a)
        place(corner, side)
        html = hallCard(a, m.young, x, m.goal(true), !n ? '' : `<div class="r">${justSetRow(m, n.id) ?? `<button data-a="moveNursery" data-id="${n.id}">${moves(m, { kind: 'nursery', moving: n.id })}</button><button data-a="pullDown" data-id="${n.id}" ${empty ? '' : cannot(isleNo(m.isle, { do: 'pullDown', area: a.area.id, resort: n.id }, { code: 'lived-in' }))}>Sell +$${(NURSERY.priceM * NURSERY.back).toFixed(1)}M</button>`}</div>`)
      } else if (i.kind === 'resort') {
        const r = a.resorts.find((q) => q.resort.id === i.id)
        if (r) {
          place(r.resort.corner, r.resort.side)
          html = `<div class="h"><div class="ic">${buildIcon('resort')}</div><input data-house="${i.id}" maxlength="${RESORT_NAME_MAX}" value="${esc(r.resort.name ?? '')}" placeholder="Hotel" aria-label="Name" spellcheck="false">${x}</div><div class="n">${Math.round((r.rooms * m.reading.guests) / Math.max(1, m.reading.rooms))} of ${r.beds} rooms taken, $${r.roomM.toFixed(2)}M each</div>` +
            roomsHtml(m.isle, a, r) + ((l, x) => `${l ? losesHtml(l, i.id, 'pullDown', m.isle.cashM) : ''}${x && (!l ? null : l.known ? l.helps?.how : l.why === 'seats' ? 'planes' : 'sell') !== 'sell' ? `<div class="dim">${esc(`${SAY.herd.sell}: ${HURTS(x.name, x.share)}`)}</div>` : ''}`)(m.loses({ area: a.area.id, kind: 'resort', id: i.id }), r.resort.given ? null : hurtBy(m.isle, { area: a.area.id, kind: 'resort', id: i.id })) +
            `<div class="${r.views.length ? 'good' : 'dim'}">${r.views.length ? VIEW_SAYS(a.area, r) : 'No view'}</div>` + viewHelpsHtml(m.views, m.isle.cashM) +
            (r.resort.given ? `<div class="dim">${SAY.givenStands}</div>${m.pictures ? `<div class="r"><button data-a="wall">${esc(TOWN_WORDS.wall)}</button></div>` : ''}` : `<div class="r">${justSetRow(m, i.id) ?? `<button data-a="moveResort" data-id="${i.id}">${moves(m, { kind: 'resort', moving: i.id })}</button><button data-a="pullDown" data-id="${i.id}">Sell +$${RESORT.priceM / 2}M</button>`}</div>`)
        }
      } else if (i.kind === 'range') {
        const r = a.ranges.find((q) => q.range.id === i.id)
        if (r) {
          const c = r.ground.cells
          const xs = c.map((q) => q % 30), ys = c.map((q) => Math.floor(q / 30)), x0 = Math.min(...xs), y0 = Math.min(...ys)
          place(y0 * 30 + x0, Math.max(...xs) - x0 + 1, Math.max(...ys) - y0 + 1)
          const n = rangeNight(r.range, r.land), his = r.range.named ?? []
          const pack = r.range.pack, prey = r.range.prey, feeds = packFed(r.range, r.land), month = (now: number, next: number): string => (next === now ? '' : `, ${next > now ? '+' : '−'}${Math.abs(next - now)} next month`)
          html = `<div class="h"><div class="ic">${FENCE}</div><b>${r.jeeps ? 'Safari field' : 'Field'}</b>${x}</div><div class="n">${prey ? `${r.land.cells} squares` : SAY.fieldFeeds(r.land.cells, r.land.feeds)}</div>` +
            (his.length ? `<div class="crates">${his.map((w) => `<button class="tile" data-a="inspect" data-kind="pen" data-id="${w.id}" title="${esc(names(w.species))}"><div class="ic">${head(w.species, w.coat, w.genes)}</div><span>${esc(w.name)}</span></button>`).join('')}</div>` : '') +
            // The young of theirs wait here for a name, or for nothing (D373).
            [...(r.range.young ?? [])].reverse().map((c) => `<div class="r calf"><div class="ic">${head(c.species, bornCoat(c.genes), c.genes)}</div><span>${esc(SAY.calfOf([...new Set(c.of.flatMap((w) => kinOf(m.isle.bred, w)?.name ?? []))]))}</span><input data-calf="${c.key}" data-range="${r.range.id}" maxlength="8" placeholder="${esc(SAY.calfName)}" aria-label="${esc(SAY.calfName)}" spellcheck="false"></div>`).join('') +
            (prey ? `<div class="r"><div class="ic" style="width:24px;height:24px">${head(prey.kind)}</div><span class="n">${prey.n} of ${r.holds}${month(prey.n, n.prey)}</span></div>` : '') + herdSale(m, r.range, 'prey') +
            (pack ? `<div class="r"><div class="ic" style="width:24px;height:24px">${head(pack.kind)}</div><span class="n">${pack.n}${month(pack.n, n.hunters)}</span></div>${herdSale(m, r.range, 'pack')}<div class="r"><span>${SAY.keepMost}</span><button data-a="keep" data-id="${i.id}" data-v="${Math.max(0, r.keep - 1)}">−</button><b class="n">${r.range.keep ?? (r.range.hunted ? r.keep : 'any')}</b><button data-a="keep" data-id="${i.id}" data-v="${r.keep + 1}">+</button></div>${r.jeeps && r.range.hunted ? `<div class="dim">${esc(HUNT_REST(shotM(pack.kind)))}</div>` : ''}<div class="dim">${r.range.keep === undefined || r.range.keep === null || r.range.hunted ? '' : `Any more are ${a.ranges.some((q) => q.range.hunted) ? 'hunted in the field beside it, or sold' : 'sold'}. `}${prey ? `The herd can feed ${feeds} ${esc(feeds === 1 ? names(pack.kind).toLowerCase() : ANIMAL_PLURAL[pack.kind] ?? pack.kind)}.` : 'No prey here.'}</div>${!prey || r.range.keep === feeds ? '' : `<div class="r"><button data-a="keep" data-id="${i.id}" data-v="${feeds}">${SAY.keepMost} ${feeds}</button></div>`}` : '') +
            ((l) => (l ? losesHtml(l, i.id, 'openUp', m.isle.cashM) : ''))(m.loses({ area: a.area.id, kind: 'range', id: i.id })) +
            (r.starvesIn !== null ? `<div class="bad">Some starve ${when(r.starvesIn)}.</div>` : '') +
            // What it is opened for is chosen on the shelf, away from the names (huntRow); here only that it is hunted.
            (r.jeeps ? (r.range.hunted && !pack ? `<div class="dim">${esc(huntSays(r))}</div>` : '') : jeepGateCells(a.area).length ? '<div class="dim">No jeeps here, only at the jeep gate.</div>' : '') +
            `<div class="n">${Math.round(r.wanted)} guests a month${r.hunters ? `, ${r.hunters} of them hunters` : ''}</div>` +

            `<div class="r"><button data-a="give" data-id="${i.id}">Make smaller</button><button data-a="openUp" data-id="${i.id}">${SAY.openUp}</button></div>` + (his.length ? `<div class="dim">${esc(SAY.herd.home(inARow(his.map((w) => w.name)), his.length > 1))}</div>` : '')
        }
      } else if (i.kind === 'flyer' && a.area.sky) {
        const f = a.area.sky.flyers.find((q) => q.id === i.id)
        if (f) {
          // It never keeps still, so its card does: where he clicked it.
          html = `<div class="h"><div class="ic">${flyerHead(f.coat)}</div><input data-pen="${f.id}" data-flyer="1" maxlength="8" value="${esc(f.name)}" aria-label="Name" spellcheck="false">${x}</div>` +
            `<div class="r">${FB_PLAYERS.coats.filter((c): c is Coat => c in coatInk).map((c) => `<button class="coat${f.coat === c ? ' on' : ''}" data-a="paintFlyer" data-id="${f.id}" data-v="${c}" style="background:${coatInk[c]}" aria-label="${c}"></button>`).join('')}</div>` +
            `<div class="r"><button data-a="watch" data-id="${f.id}" class="${m.watching === f.id ? 'on' : ''}">${m.watching === f.id ? 'Stop watching' : 'Watch'}</button><button data-a="sellFlyer" data-id="${f.id}">Sell +$${(NET.flyerM * NET.flyerBack).toFixed(0)}M</button></div>`
        }
      } else if (i.kind === 'mast' && a.area.sky?.masts.includes(i.id)) {
        place(i.id, 1)
        const given = givenMasts(a.area).includes(i.id)
        html = `<div class="h"><div class="ic">${MAST_ICON}</div><b>Mast</b>${x}</div>${netRows(a)}` + (given ? '' : `<div class="r"><button data-a="unmast" data-id="${i.id}">Sell +$${(NET.mastM * NET.mastBack).toFixed(0)}M</button></div>`)
      } else if (i.kind === 'lookout' && a.sky) {
        const l = a.sky.lookouts.find((q) => q.lookout.id === i.id)
        if (l) {
          place(l.lookout.corner, NET.lookoutSide)

          html = `<div class="h"><div class="ic">${LOOKOUT_ICON}</div><b>Lookout</b>${x}</div>` + (l.under ? `<div class="bad">${SAY.underNet}</div>` : !l.joined ? '<div class="bad">No path</div>' : l.sees.length ? `<div class="n">Sees ${l.sees.length} of ${a.sky.cells.length} squares of net.</div>` : `<div class="bad">${SAY.noNet}</div>`) +
            `<div class="r">${justSetRow(m, i.id) ?? `<button data-a="moveLookout" data-id="${i.id}">${moves(m, { kind: 'lookout', moving: i.id })}</button><button data-a="pullDown" data-id="${i.id}">Sell +$${NET.lookoutM / 2}M</button>`}</div>`
        }
      } else if (i.kind === 'heart') {
        const p = houseBy(a.area, i.key)
        if (p) { place(p.y * 30 + p.x, p.w, p.d); html = houseHtml(a.area, i.key, x) }
      } else if (i.kind === 'loop' && a.ride) {
        // Beside all of the trail: it lay over half of it.
        const xs = a.area.ride!.map((c) => c % 30), ys = a.area.ride!.map((c) => Math.floor(c / 30)), x0 = Math.min(...xs), y0 = Math.min(...ys)
        place(y0 * 30 + x0, Math.max(...xs) - x0 + 1, Math.max(...ys) - y0 + 1)
        html = `<div class="h"><div class="ic">${LOOP}</div><b>${SAY.trail}</b>${x}</div><div class="good">${esc(COASTER_CARD.open)} &#10003;</div>${rideRows(a)}${((l) => (l ? losesHtml(l, 0, 'noTrail', m.isle.cashM) : ''))(m.loses({ area: a.area.id, kind: 'loop', id: 0 }))}<div class="n">$${a.ride.feeM.toFixed(2)}M a rider, ${a.ride.cells} squares.</div><div class="r"><button data-a="hold" data-v='{"kind":"loop"}'>Redraw</button><button data-a="noTrail">Remove</button></div>`
      } else if (i.kind === 'building') {
        const b = a.area.site.buildings.find((q) => q.id === i.id)
        if (b) {
          place(b.corner, 2)
          const reaches = (id: number): string => { const named = (pen: number): string => a.area.site.pens.find((p) => p.id === pen)!.name, all = reachedBy(m.isle, a.area.id, id).map((x) => ({ name: named(x.pen), seconds: x.seconds })), may = canLeave(a.area), most = may.some((pen) => soonIn(m.isle, a.area, pen) === null) ? SAY.reaches(may.map((pen) => ({ name: named(pen), seconds: 88 }))) : null; return all.length || most || rooms.has('reaches') ? `<div>${room('reaches', most, all.length ? esc(SAY.reaches(all)) : '')}</div>` : '' }
          const name = b.kind === 'control' ? 'Command center' : b.kind === 'lab' ? 'Keeper yard' : b.kind === 'visitorCenter' ? 'Arrivals hall' : PART_NAME[b.kind as keyof typeof PART_NAME] ?? b.kind
          html = `<div class="h"><b>${esc(name)}</b>${x}</div>` + (b.kind === 'station' ? `<div>${SAY.stationDoes}</div>${reaches(b.id)}${((l) => (l ? losesHtml(l, b.id, 'guardsGo', m.isle.cashM) : stationSays(m.isle, a, b.id)))(m.loses({ area: a.area.id, kind: 'station', id: b.id }))}` : b.kind === 'lab' || b.kind === 'yard' ? `<div>${esc(yardFeeds(a.area.site, b.id) ?? SAY.yardDoes)}</div>` : b.kind === 'control' ? reaches(b.id) : '') + ((names) => (names.length ? `<div class="men">${names.map((n) => `<span class="face">${detail[n]?.day ?? ''}</span>`).join('')}<b>${esc(worksHere(names, names.filter((n) => m.outMen.includes(n))))}</b></div>` : ''))(menAt(m.isle, a.area.id, b.id)) + (b.kind === 'yard' || b.kind === 'station' ? `<div class="r">${justSetRow(m, i.id) ?? `<button data-a="move" data-id="${i.id}">${moves(m, { kind: 'move', id: i.id, from: m.active })}</button>${b.kind === 'station' ? `<button data-a="guardsGo" data-id="${i.id}">${esc(SAY.guardsGo)} +${money(FB_BUILDING.station.priceM * MOVE.sellShare)}</button>` : ''}`}</div>` : '')
        }
      }
    }
    hidden(card, html === '')
    if (!html) return stands.shut()
    // While he writes a name on it, it is not written anew under his letters: the rooms let change with every plane.
    if (!(card.contains(document.activeElement) && document.activeElement instanceof HTMLInputElement)) set(card, html)
    asked = i ? cardArticle(i.kind, i.kind === 'building' ? a?.area.site.buildings.find((q) => q.id === i.id)?.kind : undefined) : null
    // Drawn once a frame.
    const key = `${m.active}:${JSON.stringify(i)}`
    if (key !== cardOf) { cardOf = key; card.scrollTop = 0 }
    stands.at(key, at && m.settled(at), 1 / 60)
  }

  return {
    el, panels: [tools, card, acct, just],
    draw(m) {
      cashNow = m.isle.cashM
      drawTools(m); drawJust(m); drawAcct(m); drawSay(m); drawPins(m); drawCard(m)
      hidden(tip, m.tip === null)
      if (m.tip) {
        const cls = `tip${m.tip.bad ? ' no' : ''}`
        if (tip.className !== cls) tip.className = cls
        set(tip, m.tip.lines.map((l) => `<div>${l}</div>`).join(''))
        // Off the signs that have their place as well; the others give way to it ("Best place" stood half under the box).
        const w = wide(tip), h = tall(tip), to = besideHand(w, h, m.tip.held, [...m.tip.clear, ...m.apart.stands, ...m.apart.animals.filter((b) => !overlaps(b, m.tip!.held))], { w: innerWidth, h: innerHeight }, tipSide)
        m.apart.fixed({ left: to.x, top: to.y, right: to.x + w, bottom: to.y + h })
        tipSide = to.side
        tip.style.left = px(Math.round(to.x))
        tip.style.top = px(Math.round(to.y))
      } else tipSide = 0
    },
    account(show = !acctOpen, at) { if (at !== undefined) acctTo = at; else if (show && !acctOpen) table.opens(); acctOpen = show },
    accountAt: () => (acctOpen ? acct.querySelector('.rows')?.scrollTop ?? 0 : null),
    offers(asks) { if (!twice.asks(asks)) twice.pressed(asks, true) },
    dispose() { ASIDE.wide = 0; window.removeEventListener('pointerdown', turnsAway, { capture: true }); window.removeEventListener('pointerdown', onElsewhere, { capture: true }); stands.dispose(); el.remove() },
  }
}
export { HEARTS, HUNTER, PREY, readIsle }
