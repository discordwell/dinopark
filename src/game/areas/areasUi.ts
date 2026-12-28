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
import type { Goal } from '../../contract/journey.ts'
import type { SpeciesId } from '../../contract/park.ts'

import { AREAS, DEARER, HEARTS, HOLD, ISLE_DAY, LOAN, LOTS, NET, NURSERY, PLANES, RANGE, RESORT, RIDE, TOWN, areaSpec, heartOf, kindOf, areaOrder, type AreaId, type HeartId, type WishId, type Kind } from '../../core/data/areas.ts'
import { FB_BUILDING, FB_PLAYERS, FB_SPECIES, MOVE } from '../../core/data/frontBack.ts'
import { HUNTER, PREY, isHunterKind, type HunterKind, type PreyKind } from '../../core/data/island.ts'
import { animalPriceM, crateSellsM, flyerPriceM, loanMostM, lotPriceM, resortPriceM } from '../../core/areas/acts.ts'
import { givenMasts } from '../../core/areas/net.ts'
import { fillsTo, rangeNight, starvesIn } from '../../core/areas/range.ts'
import { guestsIn, livingIn, looseBy, looseIn, namelessIn, type Living } from '../../core/areas/roamers.ts'
import { readIsle, type AreaReading, type IsleReading, type RangeReading } from '../../core/areas/reading.ts'
import { leaseShareOf } from '../../core/areas/day.ts'
import { areaOf, areaPriceM, letterNow, type Isle, type Range } from '../../core/areas/state.ts'
import { forSale, kinOf, type Owned } from '../../core/areas/bred.ts'
import { bornCoat } from '../../core/data/genes.ts'
import type { Genes } from '../../core/data/genes.ts'
import { penById, sideOf, type FbPen } from '../../core/frontback/park.ts'
import { emptyOf, emptyPens } from '../../core/areas/empty.ts'
import type { Shelf as OwnShelf, Tile, Where } from '../../core/areas/where.ts'
import type { Wish } from '../../core/areas/wishes.ts'
import { PART_NAME, animalName } from '../../core/view/fbWords.ts'
import { cannot, unpaid } from '../builder/no.ts'
import { RESORT_NAME_MAX } from '../../core/areas/resortNames.ts'
import { roomHere } from '../../core/areas/roomHere.ts'
import type { Part } from '../../core/areas/fits.ts'
import { isleNo } from './isleNo.ts'
import { esc, money, moneyDelta } from '../builder/panels.ts'
import { isPressed } from '../builder/press.ts'
import { besideHand, type Rect } from '../builder/boxPlace.ts'
import { SURE, createTwice, isMuch, steady } from '../running/twice.ts'
import type { PartyRow } from './partyView.ts'
import { shelfTiles, type Shelf } from '../builder/shelves.ts'
import { createSpeaker } from '../builder/speaksBeside.ts'
import { barOf } from '../bar/seam.ts'
import { clearOf } from './clearOf.ts'
import { createStillLists } from './stillList.ts'
import { headsOf } from './isleView.ts'
import { BROOD_CSS, EGG, lampChip, yardChip, youngCard, youngTab, type YoungUse } from './broodUi.ts'
import { SAY_BROOD } from './broodWords.ts'
import { cardFrom, roadCard } from './roadHand.ts'
import { PLACE } from '../../core/view/runWords.ts'
import { LOST_CSS, emptyCard, lostRow, spotAt } from './lostUi.ts'
import { HOST_CSS, hostBill, hostSwitch, offerRow, roomsHtml } from './hostUi.ts'
import { hostSees } from '../../core/areas/host.ts'
import type { ResortOffer } from '../../core/areas/hostOffer.ts'
import { TOWN_CSS, TOWN_WORDS } from './townPost.ts'
import { ANIMAL_PLURAL, HEART_SAYS, HUNT_SAYS, HUNT_SPARES, NO_ROOM_HERE, SAY, SAY_TOWN, SHELF_NAME, SIGHT_NAME, WHERE_SAYS, WINDOWS, WINDOW_WANTS, WILD_SAYS, WISH_SHORT_NOW, askerOf, inARow, showsSay } from './areasWords.ts'
import { KEY } from '../../core/view/keyNames.ts'
import { calledNow, inTheHall } from '../../core/areas/given.ts'
import { hallSays } from '../../core/view/givenWords.ts'

export type Tab = OwnShelf | 'garden' | 'rides'
/** The shelves of an area's tools, in their order: what an area has no use for has no tab. */
export function tabsOf(isle: Isle, a: AreaReading): Tab[] {
  const { site, id } = a.area, pens = site.pens.length
  return [
    'animals', 'build', 'range', ...(heartOf(a.area).ride ? ['loop' as const] : []), ...(a.sky ? ['net' as const] : []), ...(a.brood ? ['young' as const] : []), ...(pens ? ['garden' as const] : []),
    // A herd is as good to look down on as three pens are (R383).
    ...(pens > (a.sky ? 0 : 2) || a.ranges.some((r) => r.range.prey || r.range.pack) || isle.drawings?.length || site.lines?.length || site.coasters?.length ? ['rides' as const] : []),
  ]
}
/** What a thing in hand is on its shelf. */
const tileOf = (t: Tool): Tile | null => (t.kind === 'building' ? (t.what === 'station' ? 'station' : null) : t.kind === 'range' ? (t.id === null ? 'fence' : null) : t.kind === 'resort' || t.kind === 'loop' || t.kind === 'mast' || t.kind === 'lookout' ? t.kind : null)
/** An ask, with where it is done. */
export type Ask = Wish & { readonly at: Where }
export type Tool =
  | { readonly kind: 'crate'; readonly key: number }
  | { readonly kind: 'pen'; readonly species: SpeciesId }
  | { readonly kind: 'building'; readonly what: 'yard' | 'station' }
  | { readonly kind: 'resort'; readonly moving?: number }
  | { readonly kind: 'nursery'; readonly moving?: number }
  /** Taken up to stand elsewhere; `from`: the area it stands in. A pen may go to another area, by road. */
  | { readonly kind: 'move'; readonly id: number; readonly from: HeartId }
  | { readonly kind: 'range'; readonly id: number | null; readonly give: boolean }
  | { readonly kind: 'loop' }
  /** The cliffs' (R275): a mast for the net, a lookout to watch it from. */
  | { readonly kind: 'mast' }
  | { readonly kind: 'lookout'; readonly moving?: number }
export type Inspect = { readonly kind: 'pen' | 'range' | 'resort' | 'building' | 'flyer' | 'mast' | 'lookout' | 'young' | 'nursery' | 'empty'; readonly id: number } | { readonly kind: 'loop' } | { readonly kind: 'heart'; readonly key: string } | { readonly kind: 'camp'; readonly key: Goal }

export interface UiModel {
  readonly isle: Isle
  /** Those of the four who are out with their truck (R412). */
  readonly outMen: readonly string[]
  readonly reading: IsleReading
  readonly active: HeartId
  /** The whole island is in view, not one area's ground. */
  readonly whole: boolean
  /** The area for sale the view is down in; null in one of ours. */
  readonly looking: HeartId | 'town' | null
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
  readonly line: { readonly who: HeartId | null; readonly text: string; readonly by?: WishId; /** Somebody else of that heart's than who runs it. */ readonly as?: string; /** A click on it leads somewhere. */ readonly goes?: boolean } | null
  /** Under what is in hand: its best place here, or the one thing that would make one (areasWords.ts ROOM_SAYS); null while that is being looked for. */
  readonly room: { readonly text: string; readonly button: string | null; readonly good: boolean } | null
  /** Over that ground: the best place, or what goes where first and what then, in the island's metres. */
  readonly signs: readonly { readonly key: string; readonly text: string; readonly gold: boolean; readonly x: number; readonly z: number }[]
  /** What was set down last, or what is looked at and was set down since the clock last moved: it can be turned, or taken back whole for this money (R359). */
  /** What was sold off a range today and can be had back: whose, how many and what it costs. */
  readonly herdSold: { readonly area: HeartId; readonly range: number; readonly kind: PreyKind | HunterKind; readonly n: number; readonly m: number } | null
  readonly justSet: { readonly id: number; readonly backM: number; /** What it brought as it was set down (undo.ts paidWith), and goes back with it. */ readonly paidM: number; readonly turns: boolean; /** Which setting down it is, and of what. */ readonly key: string; readonly name: string } | null
  /** Seconds men need by road to an area without a station of its own. */
  readonly road: number
  /** The hand's words, beside the ground of what is held on the page and clear of the other panels there. */
  readonly tip: { readonly held: Rect; readonly clear: readonly Rect[]; readonly lines: readonly string[]; readonly bad: boolean } | null
  readonly hoverArea: AreaId | null
  readonly floats: readonly { readonly x: number; readonly y: number; readonly text: string; readonly good: boolean; readonly age: number }[]
  readonly toScreen: (x: number, z: number, y?: number) => { x: number; y: number }
  /** The first morning, and none of them has a place yet: their names and nothing beside them (R421). `opens`: the view is still coming down; `rooms`: they are spoken of. */
  readonly alone: boolean
  readonly opens: boolean
  readonly rooms: boolean
  /** Something hangs on his wall (R400, R420): the hotel leads there, for whoever has no nurse yet. */
  readonly pictures: boolean
  /** The sign to walk in the park (R444), and whether he is looking for the place; null: there is none, and not a word of it. */
  readonly walk: { readonly sign: string; readonly where: string | null; /** Then also when he goes, to choose from. */ readonly hours: readonly { readonly id: string; readonly name: string; readonly on: boolean }[] } | null
  /** The garden's hand or a ride's holds something. */
  readonly busy: boolean
  /** Pixels from the window's top that the panels at the right end at: the wishes stand under them. */
  readonly under: number
  /** The pteranodon the view follows. */
  readonly watching: number | null
  /** What an animal for sale or in its crate shows, in a line; and what one was born with, for its card (breedGame.ts). */
  readonly shows: (species: SpeciesId, genes: Genes) => string
  /** The animal he would want, for the hatchery's sign on the island's map (breedUi.ts wishSignHtml). */
  readonly wishSign: (ours: boolean) => string
  /** Until when the animals for sale are those, and what is said under one of them in hand (breedGame.ts). */
  readonly saleTill: () => string
  readonly saleFoot: (species: SpeciesId) => string
  readonly born: (species: SpeciesId, genes: Genes) => string
  readonly young: YoungUse
  /** Who else has written, while it is to be done, is promised or is on (partyView.ts). */
  readonly party: PartyRow | null
  /** One more resort, as the hotel manager offers it (hostUi.ts). */
  readonly offer: ResortOffer | null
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
  buy(id: AreaId): void
  /** An animal of the player's looked for: the view goes to it. */
  find(area: HeartId, pen: number): void
  close(): void
  act(name: string, data: DOMStringMap): void
  /** A click in the garden's tab. */
  garden(action: string, data: DOMStringMap): void
  line(): void
  /** The wheel turned over a sign that stands on the ground: the view's, as on the ground beside it. */
  wheel(e: WheelEvent): void
}

const CSS = `
.ar{position:fixed;inset:0;pointer-events:none;color:#123849;font:14px/1.35 system-ui,sans-serif;user-select:none;-webkit-user-select:none;--ink:#123849;--stock:#fff5d5;--gold:#ffb928;--bad:#b3261e;--good:#007b4f}
.ar [hidden]{display:none!important}
.ar .p{position:absolute;pointer-events:auto;background:var(--stock);border:2px solid var(--ink);border-radius:9px;box-shadow:2px 3px 0 #0326334d}
.ar button{font:inherit;color:var(--ink);background:#fffaea;border:1.5px solid #12384933;border-radius:7px;cursor:pointer;padding:3px 8px;font-weight:700}
.ar button:hover:not(:disabled){border-color:var(--gold);background:#fff}
.ar button:disabled{opacity:.42;cursor:default}
/* What is chosen is seen to be with the pointer still on it, too. */
.ar button.on,.ar button.on:hover:not(:disabled){background:var(--gold);border-color:var(--ink)}
.ar svg{display:block;width:100%;height:100%}
.ar .n{font-variant-numeric:tabular-nums}
.ar .bad{color:var(--bad)}.ar .warn{color:#9a5b00}.ar .good{color:var(--good)}.ar .dim{color:#123849a6}
.ar .home{top:8px;left:8px;display:flex;gap:6px;padding:5px;align-items:center}
.ar .home button{display:flex;align-items:center;gap:6px;height:34px}
.ar .home .ic{width:24px;height:24px}
.ar .home .dearer{max-width:128px;font-size:12px;line-height:1.2;color:#123849a6;padding-right:4px}
.ar .home .where{max-width:150px;font:600 14px/1.2 system-ui,sans-serif;padding:0 8px 0 2px}
/* While he chooses the hour to walk at it lies over the list below it: he has nothing of that in his hand. */
.ar .home:has([data-a="hours"]){flex-wrap:wrap;width:300px;max-width:300px;z-index:3}
/* On the page with a bar (bar/style.ts) this panel is gone but for the sign to walk, till the bar has one of its own. */
.with-bar .ar .home:has([data-a="walk"]){display:flex!important}
.with-bar .ar .home>:not([data-a="walk"],.where,[data-a="hours"]){display:none}
.ar .home b{padding:0 8px 0 4px;font:700 17px Georgia,serif;white-space:nowrap}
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
.ar .room{font-weight:600;font-size:13px;line-height:1.25;border-left:5px solid #ed4034;padding-left:7px}.ar .room.good{color:var(--ink);border-left-color:var(--gold)}
.ar .room button{display:block;margin-top:4px;background:var(--gold);border-color:var(--ink)}
.ar .tile .pr{flex:none;font-weight:600;color:#123849a6;font-size:13px}
.ar .tile.on .pr{color:var(--ink)}
.ar .tile.poor{opacity:.62}.ar .tile.poor .pr{color:var(--bad)}
.ar .tabs button.wanted,.ar .tile.wanted{box-shadow:inset 0 0 0 3px var(--gold)}
.ar .rd{display:flex;flex-direction:column;gap:5px}.ar .rd .dp-tile{display:flex;align-items:center;gap:8px;text-align:left;padding:3px 7px 3px 4px;min-height:40px}.ar .rd .dp-tile.on{background:var(--gold);border-color:var(--ink)}.ar .rd .dp-tile svg{width:32px;height:32px;flex:none}.ar .rd .nm{flex:1}.ar .rd .nm b{display:block}.ar .rd .pr{font-size:12.5px;font-weight:600;color:#123849a6}
.ar .gd{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.ar .gd>i{grid-column:1/-1;font:700 12px system-ui;color:#136372;margin-top:2px}
.ar .gd .dp-tile{min-height:0;padding:4px 2px 3px;display:flex;flex-direction:column;align-items:center;gap:1px;text-align:center}
.ar .gd .dp-tile.on{background:var(--gold);border-color:var(--ink)}
.ar .gd .dp-tile svg{width:30px;height:28px}
.ar .gd .dp-tile b{display:block;font-size:11px;white-space:nowrap}
.ar .gd .dp-tile .pr{display:block;font-size:10.5px;letter-spacing:-.045em;white-space:nowrap;font-weight:600;color:#123849a6}
.ar .crates{display:grid;grid-template-columns:1fr 1fr;gap:4px}
.ar .crates .tile{padding-right:3px;font-size:13px;gap:5px;overflow:hidden}
.ar .crates .tile.gone{border:1.5px dashed #12384926;border-radius:7px;box-sizing:border-box}
.ar .crates .tile .ic{width:26px;height:26px}
.ar .crates .tile span{overflow:hidden;text-overflow:ellipsis}
.ar .sub{font-size:12px;font-weight:800;color:#136372;margin:3px 2px 0}.ar .sub small{font-weight:600;color:#123849a0;margin-left:4px}.ar .tile small.step{display:inline-block;font-weight:700;color:#7a4a00;background:#ffe7a8;border-radius:5px;padding:0 6px;margin-top:1px}
.ar kbd{font:700 11px system-ui;border:1.5px solid var(--ink);border-radius:4px;padding:0 5px;margin-left:auto}
.ar .say{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);display:flex;gap:9px;align-items:flex-end;pointer-events:auto;max-width:min(660px,calc(100% - 420px));cursor:pointer}
.ar .say .face{width:56px;height:56px;flex:none;border-radius:50%;overflow:hidden}
.ar .say .badge{width:52px;height:52px;flex:none;border-radius:50%;background:var(--gold);border:2.5px solid var(--ink);padding:8px;box-sizing:border-box}
.ar .say .t{background:var(--stock);border:2px solid var(--ink);border-radius:14px;padding:8px 14px;font-weight:600;font-size:15px;box-shadow:2px 3px 0 #0326334d;margin-bottom:5px;text-wrap:balance;max-width:440px}
.ar .say .t.long{max-width:600px;font-size:14px}
.ar .say .t b.goes{margin-top:3px;font:800 13px system-ui;color:#136372;text-decoration:underline;text-underline-offset:2px}
.ar .say .t b{display:block;font:700 13px Georgia,serif;color:#136372}
.ar .wish{right:8px;width:206px;box-sizing:border-box;padding:7px 9px;display:flex;flex-direction:column;gap:7px;overflow-y:auto;scrollbar-width:thin}
.ar .wish>*{flex-shrink:0}
.ar .wish .w{display:flex;gap:7px;align-items:center;font-size:13px;line-height:1.25}
.ar .wish .w.wrote{background:#fffdf2;border:1.5px solid #12384955;border-radius:7px;padding:5px 6px;margin:-1px -4px 2px}
/* What is missing has the whole width of the row under it: beside the sum it had been ten lines of a word each (looked at, 2026-12-27). */
.ar .wish .w.wrote:has(.lacks){flex-wrap:wrap}.ar .wish .w.wrote>span{min-width:0}.ar .wish .w .lacks{flex:1 0 100%;font-family:inherit;color:var(--bad)}
.ar .wish .w .ic{width:28px;height:28px;flex:none}
.ar .wish .w>span{flex:1}
.ar .wish .w small{display:block;font:700 12px Georgia,serif;color:#136372}
.ar .wish .w em{font-style:normal;font-weight:800;color:var(--good);white-space:nowrap}
.ar .wish .w u{display:block;font-weight:700;font-size:12px;color:#136372;text-underline-offset:2px}.ar .wish .w:hover u{color:var(--ink)}
.ar .ours{display:flex;flex-wrap:wrap;gap:2px;justify-content:center;max-width:232px;pointer-events:auto}
.ar .ours button{display:flex;align-items:center;gap:2px;height:24px;font-size:12px;padding:1px 2px;background:#fff5d5;border:1.5px solid var(--ink);border-radius:6px;box-shadow:none}
.ar .ours button svg{width:20px;height:20px}
.isle-foot{display:flex;flex-direction:column;gap:5px;border-top:1.5px solid #12384929;padding-top:6px}
.isle-foot .bills{display:flex;justify-content:space-between;font-size:12.5px;color:#45616a}.isle-foot .bills.bad{color:#b3261e}
.isle-foot .net{font-size:13px;width:100%}.isle-foot .net.good{color:#007b4f}.isle-foot .net.bad{color:#b3261e}
.isle-foot .loan{display:flex;align-items:center;gap:4px;font-size:12.5px}.isle-foot .loan span{flex:1}.isle-foot .loan button{padding:1px 9px;font-weight:800}
/* The page's own .card (index.html) stands in the middle of the window by a transform: here a card stands beside its thing. */
.ar .card{transform:none;box-sizing:border-box;overflow-y:auto;scrollbar-width:thin;width:270px;padding:8px 10px;display:flex;flex-direction:column;gap:6px;z-index:4}
.ar .card>*{flex-shrink:0}
.ar .card .calf{flex-wrap:nowrap}.ar .card .calf .ic{width:24px;height:24px;flex:none}.ar .card .calf input{width:88px;box-sizing:border-box;font:700 14px system-ui;padding:2px 6px;border:1.5px solid var(--ink);border-radius:6px;background:#fffaea;color:var(--ink);text-transform:uppercase}.ar .card .calf input::placeholder{text-transform:none;font-weight:600;color:#123849a0}
.ar .card .crates{display:flex;flex-wrap:wrap}.ar .card .crates .tile{width:auto;min-height:30px;padding:2px 7px 2px 3px}.ar .card .crates .tile .ic{width:22px;height:22px}
.ar .card .h{display:flex;align-items:center;gap:8px}
.ar .card .h .ic{width:36px;height:36px;flex:none}
.ar .card .h b{flex:1;font:700 16px Georgia,serif}
.ar .card .h input{flex:1;min-width:0;font:700 16px system-ui;padding:2px 6px;border:1.5px solid var(--ink);border-radius:6px;background:#fffaea;color:var(--ink);text-transform:uppercase}.ar .card .h input[data-house]{font:700 15px Georgia,serif;text-transform:none}
.ar .card .x{border:0;background:none;padding:0 4px}
.ar .card .r{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.ar .card .r>span{flex:1}
.ar .card .stars{font-size:18px;letter-spacing:1px;color:#507883;flex:none!important}
.ar .card .stars i{font-style:normal;color:#ffca28;-webkit-text-stroke:1px #123849}
.ar .card .coat{width:20px;height:20px;padding:0;border-radius:50%;border:2px solid var(--ink)}
.ar .card .coat.on{outline:3px solid var(--gold)}
.ar .tip{position:absolute;pointer-events:none;background:var(--stock);border:2px solid var(--ink);border-left:6px solid var(--gold);border-radius:7px;padding:4px 9px;font-weight:600;width:max-content;max-width:330px;line-height:1.25;box-shadow:2px 3px 0 #0326334d;z-index:5}
.ar .tip div+div{margin-top:2px}
.ar .tip.no{border-left-color:#ed4034}
.ar .tip div:first-child{font-weight:800}
.ar .chips{position:absolute;inset:0}
.ar .chip{position:absolute;transform:translate(-50%,-100%);display:flex;align-items:center;gap:5px;background:var(--stock);border:2px solid var(--ink);border-radius:6px;padding:1px 7px;font-weight:700;font-size:13px;white-space:nowrap;box-shadow:1px 2px 0 #0326334d;pointer-events:auto;cursor:pointer}
/* While something is in hand a sign over the ground is read and not clicked: a click on one threw a half-drawn loop away (breeds-1). */
.ar .chips.busy .chip{pointer-events:none;opacity:.62}
/* And the asks at the side give the ground they lie over back to whoever builds there. */
.ar .wish{transition:opacity .18s}.ar .wish.aside{opacity:0;pointer-events:none}
.ar .chips .chip.here{pointer-events:none;opacity:1;background:#1fb6e0;transform:translate(-50%,-50%);font-size:14px}.ar .chips .chip.here.gold{background:var(--gold)}
.ar .chip.empty{border-style:dashed}
/* It is seen as it comes: "clicked before I read", and $9.7M back stood there for him (day-4, D137). */
@keyframes ar-just{0%{transform:translateX(-24px)}55%{transform:translateX(7px)}100%{transform:none}}
.ar .just{background:#ffe2ad;animation:ar-just .55s ease-out;left:8px;width:214px;padding:6px 8px;display:flex;flex-wrap:wrap;gap:5px;align-items:center}.ar .just small{flex:1 0 100%;font-weight:700;color:#45616a}.ar .just button{padding:3px 8px;font-size:13px;min-height:0}.ar .just kbd{font:700 11px system-ui;border:1.5px solid var(--ink);border-radius:4px;padding:0 4px;margin-left:3px}
.ar .chip.lost{border-radius:12px;padding:1px 9px 1px 3px;border-color:#ed4034}.ar .chip.lost .ic{width:30px;height:30px}
.ar .chip .ic{width:20px;height:20px}
.ar .chip.eggs{background:var(--gold);font-size:14px;padding:3px 9px}
.ar .chip.rider{font-size:11px;padding:0 6px 0 3px;gap:2px;border-width:1.5px;border-radius:9px}.ar .chip.rider .ic{width:15px;height:15px}
.ar .chip.named{padding:0 7px;text-transform:uppercase;letter-spacing:.2px}
.ar .chip.warn{border-color:var(--bad);color:var(--bad)}
.ar .area{position:absolute;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:3px;pointer-events:auto;cursor:pointer;text-align:center}
.ar .area .nm{background:var(--stock);border:2px solid var(--ink);border-radius:8px;padding:2px 11px 3px;font:700 16px Georgia,serif;box-shadow:2px 3px 0 #0326334d}
.ar .area .nm small{display:block;font:700 13px system-ui;line-height:1.25}.ar .area .nm small.dim{max-width:290px}
.ar .area.wild .nm{background:#ffffffb8;border-color:#12384966;color:#123849b0;font-size:13px;padding:0 8px;box-shadow:none}
.ar .area:hover .nm{border-color:var(--gold)}
/* The name of one of ours keeps its place however many live there: with a second row of them it had gone up, and a press where it had been was an animal's (day-6, D348). */
.ar .area.mine{transform:translate(-50%,-24px);padding-top:3px}.ar .area.mine>.nm{position:absolute;bottom:calc(100% - 3px);left:50%;translate:-50% 0;width:max-content;max-width:300px;box-sizing:border-box}
.ar .area.sale{transform:translate(-50%,0)}.ar .area.sale:hover{z-index:3}
.ar .area .about{font:600 13.5px/1.3 system-ui;width:250px;padding:5px 10px 6px;text-wrap:balance}.ar .area .about .dearer{display:block;margin-top:3px;font-size:12.5px;color:#b3261e}
.ar .area button{background:var(--gold);border:2px solid var(--ink);box-shadow:1px 2px 0 #0326334d;font-size:15px}
.ar .float{position:absolute;transform:translate(-50%,-50%);font:900 18px system-ui;color:#fff;background:var(--bad);border-radius:7px;padding:1px 9px;white-space:nowrap}
.ar .float.good{background:var(--good)}
.ar .acct{right:8px;bottom:56px;width:300px;padding:8px 10px}
.ar .acct table{border-collapse:collapse;width:100%}.ar .acct td{padding:1px 2px}.ar .acct td.n{text-align:right}
.ar .acct small{display:block;font-size:11.5px;line-height:1.25}
.ar .card .men{display:flex;align-items:center;gap:5px;margin:5px 0}.ar .card .men .face{width:34px;height:34px;flex:none;border-radius:50%;overflow:hidden;border:2px solid var(--ink);background:#d6edb0}.ar .card .men .face svg{width:100%;height:100%;display:block}
.ar .acct tr.sum td{border-top:1.5px solid var(--ink);font-weight:800}
/* In a small window, or with large words: what stands at the left keeps clear of the strip of days, and the signs over the island of each other. */
@container page (max-width:1100px){
  .ar .home{flex-wrap:wrap;max-width:178px;gap:0 6px}
  .ar .tools{top:120px;max-height:calc(100% - 212px)}
  .ar .area{scale:.82;transform-origin:50% 100%}.ar .area.sale,.ar .area.mine{transform-origin:50% 0}
}
`

const ISLAND = `<svg viewBox="0 0 32 32"><path d="M2 20Q5 11 14 9T29 14Q32 21 22 25T4 25Z" fill="#a5de5d" stroke="#123849" stroke-width="2"/><path d="M9 17l5 3 6-4 5 2" fill="none" stroke="#fff5d5" stroke-width="2.4"/><circle cx="20" cy="13" r="2.6" fill="#ed4034"/></svg>`
/** A quiet island: the moon. */
const QUIET = `<svg viewBox="0 0 32 32"><path d="M20 5a11 11 0 1 0 7 17A12 12 0 0 1 20 5Z" fill="#ffe08a" stroke="#123849" stroke-width="2"/></svg>`
const FENCE = `<svg viewBox="0 0 32 32"><path d="M3 11l13-7 13 7v11l-13 7-13-7z" fill="#a5de5d" stroke="#123849" stroke-width="2"/><path d="M3 15l13 7 13-7M3 20l13 7 13-7M16 20v9M9 17v8M23 17v8" fill="none" stroke="#fff5d5" stroke-width="2.2"/></svg>`
const LOOP = `<svg viewBox="0 0 32 32"><path d="M9 27V14Q9 5 17 5t8 8-7 8q-4 0-4 6" fill="none" stroke="#123849" stroke-width="7" stroke-linecap="round"/><path d="M9 27V14Q9 5 17 5t8 8-7 8q-4 0-4 6" fill="none" stroke="#ffe2ad" stroke-width="4" stroke-linecap="round"/><circle cx="9" cy="27" r="3" fill="#ed4034"/><circle cx="14" cy="27" r="3" fill="#2ec4c7"/></svg>`
export const HERO: Readonly<Record<Kind, string>> = { landing: buildIcon('resort'), stables: buildIcon('stable'), safari: buildIcon('track'), aviary: NET_ICON, hatchery: EGG, high: ISLAND, woods: ISLAND, townroad: ISLAND }
const TURN = `<svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 12a8 8 0 1 1 3 6" fill="none" stroke="#123849" stroke-width="2.6"/><path d="M3 21l3-5 4 4z" fill="#123849"/></svg>`


const names = (species: SpeciesId): string => animalName(species)
const head = (species: SpeciesId, coat?: string, genes?: Genes): string => animalHead(species, coat ?? null, genes)
const sameTool = (a: Tool | null, b: Tool): boolean => JSON.stringify(a) === JSON.stringify(b)

export interface AreasUi {
  draw(m: UiModel): void
  /** What each area brings and costs, shown or put away. */
  account(): void
  readonly el: HTMLElement
  /** What stands over the ground on the left and by a clicked thing: nothing said over a head is drawn across it. */
  readonly panels: readonly HTMLElement[]
  dispose(): void
}

/** Every animal that came over from the zoo and is out of its crate, in a pen or loose on a range (R425), wherever it is. */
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

/** What a day costs for guards and strong fences over the whole island, $M: a row of its own wherever the bills stand (R373). */
const guardsOf = (r: IsleReading): number => r.areas.reduce((n, a) => n + a.guardsM, 0)
/** The island's rows under the zoo's clock: what a day brings, which opens the account, and the bank. */
export const footOf = (isle: Isle, r: IsleReading, bills: { readonly hour: number; readonly m: number } | null, inM = 0): string => {
  const net = r.takesM - r.costsM, guardsM = guardsOf(r) / ISLE_DAY.pays.length
  const due = (what: string, m: number): string => `<div class="bills${bills!.m > isle.cashM ? ' bad' : ''}"><span>${what}</span><b class="n">${moneyDelta(-m)}</b></div>`
  const lease = leaseShareOf(isle, inM), larger = hostBill(isle)
  return `<div class="isle-foot">${lease >= 0.05 ? `<div class="bills"><span>${SAY.leaseNow}</span><b class="n">${moneyDelta(-lease)}</b></div>` : ''}${bills ? `${due(SAY.billsAt(bills.hour), bills.m - guardsM)}${guardsM >= 0.05 ? due(SAY.guards, guardsM) : ''}` : ''}${larger ? `<div class="bills"><span>${larger.what}</span><b class="n">${moneyDelta(-larger.m)}</b></div>` : ''}<button class="net ${net < 0 ? 'bad' : 'good'}" data-do="acct" title="What each area brings and costs">${moneyDelta(net)} a day</button>` +
    `<div class="loan"><span title="${`${moneyDelta(-LOAN.stepM * LOAN.dayShare)} a day for each $${LOAN.stepM}M`}">Bank loan <b>$${isle.loanM}M</b></span><button data-do="repay" ${isle.loanM < LOAN.stepM ? cannot(isleNo(isle, { do: 'loan', take: false }, { code: 'bank' })) : isle.cashM < LOAN.stepM ? unpaid(LOAN.stepM) : ''} title="Pay back $${LOAN.stepM}M" aria-label="Pay back">−</button><button data-do="borrow" ${isle.loanM >= loanMostM(isle) ? cannot(isleNo(isle, { do: 'loan', take: true }, { code: 'bank' })) : ''} title="Borrow $${LOAN.stepM}M" aria-label="Borrow">+</button></div></div>`
}

/** The same on the first day, for whoever looks for it. */
export const footSmall = (): string => `<div class="isle-foot"><button class="net" data-do="acct">${esc(SAY.dayCosts)}</button></div>`

export function mountAreasUi(host: HTMLElement, on: UiHandlers): AreasUi {
  const el = document.createElement('div')
  el.className = 'ar'
  const style = document.createElement('style')
  style.textContent = CSS + BROOD_CSS + LOST_CSS + HOST_CSS + TOWN_CSS
  el.append(style)
  host.append(el)
  const panel = (cls: string): HTMLDivElement => { const p = document.createElement('div'); p.className = cls; el.append(p); return p }
  const chips = panel('chips'), home = panel('p home'), tools = panel('p tools'), wish = panel('p wish'), say = panel('say'), card = panel('p card'), acct = panel('p acct'), tip = panel('tip'), just = panel('p just')
  /** The thing set down that is offered now, and the one he has turned away from since. */
  let setNow: string | null = null, leftAlone: string | null = null
  const turnsAway = (e: PointerEvent): void => {
    if (!(e.target instanceof Node && just.contains(e.target))) leftAlone = setNow
    // "Buy for $4M?" stood there a day later, for whoever pressed it next to buy one at once.
    if (!(e.target instanceof Element && e.target.closest('[data-asks]'))) twice.letGo()
  }
  window.addEventListener('pointerdown', turnsAway, { capture: true })
  // What somebody says lies over an animal's card where the two meet: the end of the nurse's sentence was under it (breeds-3).
  const saying = Object.assign(document.createElement('div'), { className: 'ar' })
  saying.style.zIndex = '5'
  saying.append(say)
  host.append(saying)
  saying.addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest('[data-a="say"]')) on.line() })
  saying.addEventListener('pointerdown', (e) => { if ((e.target as Element).closest('.say')) e.stopPropagation() })
  acct.hidden = true
  let acctOpen = false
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
    // Between two tiles of the list lies a strip of four pixels: a click on it is the nearer tile's (day-2, 2026-12-24: "a click on an animal in the list does nothing and says nothing", twice at one place).
    const under = (dx: number, dy: number): HTMLElement | null => document.elementFromPoint(e.clientX + dx, e.clientY + dy)?.closest<HTMLElement>('.tools .tile[data-a]') ?? null
    const t = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-a]') ?? (e.target.closest('.tools') && e.isTrusted ? under(0, -4) ?? under(0, 4) ?? under(-4, 0) ?? under(4, 0) : null) : null
    if (!t || (t instanceof HTMLButtonElement && t.disabled)) return
    const d = t.dataset, a = d.a!
    if (!twice.pressed(d.asks ?? `${a}:${d.v ?? d.id ?? ''}`, d.asks !== undefined && (d.sure !== undefined || isMuch(Number(d.much), cashNow)))) return
    if (a === 'goes') { goes.set(d.key!, Number(d.v)); return }
    if (a === 'clear') goes.delete(`${d.id}:${d.v}`)
    if (a === 'tab') return on.tab(d.v as Tab)
    if (a === 'hold') return on.hold(JSON.parse(d.v!) as Tool)
    if (a === 'whole') return on.whole()
    if (a === 'enter') return on.enter(d.v as AreaId)
    if (a === 'buy') return on.buy(d.v as AreaId)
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
  const roomless = new Map<string, string>()
  const noRoomOn = (t: Tool, m: UiModel): string => {
    const part: Part | null = t.kind === 'pen' ? { pen: t.species, genes: forSale(m.isle, t.species) } : t.kind === 'building' ? { building: true } : t.kind === 'resort' && t.moving === undefined ? { resort: true } : t.kind === 'nursery' && t.moving === undefined ? { nursery: true } : t.kind === 'lookout' && t.moving === undefined ? { lookout: true } : null
    const area = part && areaOf(m.isle, m.active), key = `${m.active}:${JSON.stringify(t)}`
    if (!part || !area) return ''
    if (!roomless.has(key) || !over(tools)) { const no = roomHere(m.isle, area, part); roomless.set(key, no ? `<small class="bad" style="display:block;line-height:1.2">${esc(NO_ROOM_HERE(no))}</small>` : '') }
    return roomless.get(key)!
  }
  const tile = (t: Tool, icon: string, name: string, priceM: number | null, m: UiModel, cls = '', about = ''): string =>
    `<button class="tile ${cls}${rung(m, tileOf(t))}${sameTool(m.tool, t) ? ' on' : ''}${priceM !== null && priceM > m.isle.cashM ? ' poor' : ''}" data-a="hold" data-v='${JSON.stringify(t)}' title="${esc(name)}"><div class="ic">${icon}</div><span>${esc(name)}${about}${noRoomOn(t, m)}</span>${priceM === null ? '' : `<span class="pr n">$${priceM.toFixed(0)}M</span>`}</button>`

  const about = (text: string): string => `<small class="dim" style="display:block;line-height:1.2">${esc(text)}</small>`
  // They keep their places as long as there are any, whatever tab is opened meanwhile, their rows too: what lies under them stays where the next click looks for it (breeds-2, step 265: Gallimimus for sale in place of Copper). At a dawn they close up.
  let slots: readonly (number | null)[] = [], slotsOf = -1
  const crateSlots = (isle: Isle): (Isle['crates'][number] | null)[] => {
    if (slotsOf !== isle.day) { slotsOf = isle.day; if (!over(tools)) slots = [] }
    slots = placesKept(slots, isle.crates.map((c) => c.key))
    return [...slots, ...(slots.length % 2 ? [null] : [])].map((k) => isle.crates.find((c) => c.key === k) ?? null)
  }
  /** Those who came over from the zoo, in the places they have had since the day began: each by its area and its pen. */
  let zooSlots: readonly (number | null)[] = [], zooSlotsOf = -1
  const zooPlaces = (isle: Isle): (ReturnType<typeof zooPens>[number] | null)[] => {
    if (zooSlotsOf !== isle.day) { zooSlotsOf = isle.day; if (!over(tools)) zooSlots = [] }
    const all = new Map(zooPens(isle).map((o) => [areaOrder(o.area) * 1000 + o.pen.id, o]))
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
    const shut = (m.whole && !m.opens) || m.looking !== null
    hidden(tools, shut)
    if (shut) return
    const a = m.reading.areas.find((x) => x.area.id === m.active)
    if (!a) return hidden(tools, true)
    const wanted = m.ring?.on === 'shelf' ? m.ring.shelf : m.wanted
    let body = ''
    if (m.tab === 'animals') {
      const held = m.tool?.kind === 'crate' ? m.isle.crates.find((c) => c.key === (m.tool as { key: number }).key) : undefined
      // One in its crate may also take the place of another of its kind, or be sold: under the crates, where the hand is.
      const also = held ? `<div class="r crated">${m.shows(held.species, held.genes ?? {})}${m.places({ species: held.species, genes: held.genes ?? {}, at: { kind: 'crate', key: held.key } })}<button data-a="sellCrate" data-id="${held.key}">Sell ${esc(held.name)} +$${crateSellsM(held).toFixed(1)}M</button></div>` : ''
      if (m.isle.crates.length) body += `<div class="sub">${m.isle.crates.some((c) => c.at) ? 'In their crates' : 'Off the plane'}</div><div class="crates">${crateSlots(m.isle).map((c) => (c === null ? '<div class="tile gone"></div>' : `<button class="tile${m.tool?.kind === 'crate' && m.tool.key === c.key ? ' on' : ''}" data-a="hold" data-v='${JSON.stringify({ kind: 'crate', key: c.key })}' title="${esc(names(c.species))}"${c.wood ? ` style="box-shadow:inset 6px 0 0 ${CRATE_INKS[CRATE_WOODS[c.wood]!].panel}"` : ''}><div class="ic">${head(c.species, c.coat, c.genes)}</div><span>${esc(c.name)}</span></button>`)).join('')}</div>${also}`
      const ours = zooPens(m.isle)
      // What can be bought comes once one of his own has a place (R421).
      if (!m.alone) body += `<div class="sub">New animals <small>${esc(m.saleTill())}</small></div>` + (Object.keys(FB_SPECIES) as SpeciesId[]).map((s) => tile({ kind: 'pen', species: s }, head(s, bornCoat(forSale(m.isle, s)), forSale(m.isle, s)), names(s), animalPriceM(m.isle, s), m, '', m.shows(s, forSale(m.isle, s)))).join('')
      // Below what can be bought: a zoo of fifteen would push the prices out of sight.
      if (ours.length) body += `<div class="sub">From the zoo</div><div class="crates">${zooPlaces(m.isle).map((o) => o === null ? '<div class="tile gone"></div>' : `<button class="tile" data-a="find" data-area="${o.area}" data-id="${o.pen.id}" title="${esc(`${names(o.pen.species)}${o.area === m.active ? '' : `, at ${areaSpec(o.area).name.replace(/^The /, 'the ')}`}`)}"><div class="ic">${head(o.pen.species, o.pen.coat, o.pen.genes)}</div><span>${esc(o.pen.name)}</span></button>`).join('')}</div>`
      // Of those that never were in the zoo a pen has a board to be found by; one that runs loose has this (R425).
      const free = m.isle.areas.flatMap((q) => looseIn(q)).filter((l) => !l.who.zoo)
      if (free.length) body += `<div class="sub">${esc(SAY.runFree)}</div><div class="crates">${free.map((l) => `<button class="tile" data-a="find" data-area="${l.area.id}" data-id="${l.who.id}" title="${esc(`${names(l.who.species)}${l.area.id === m.active ? '' : `, at ${areaSpec(l.area.id).name.replace(/^The /, 'the ')}`}`)}"><div class="ic">${head(l.who.species, l.who.coat, l.who.genes)}</div><span>${esc(l.who.name)}</span></button>`).join('')}</div>`
    } else if (m.tab === 'build') {
      body = tile({ kind: 'resort' }, buildIcon('resort'), 'Resort', resortPriceM(m.isle), m) + (a.brood ? '' : tile({ kind: 'nursery' }, EGG, 'Nursery', NURSERY.priceM, m)) + tile({ kind: 'building', what: 'yard' }, icons.lab, PART_NAME.yard, FB_BUILDING.yard.priceM, m) + tile({ kind: 'building', what: 'station' }, icons.station ?? icons.lab, PART_NAME.station, FB_BUILDING.station.priceM, m, '', about(SAY.stationDoes(m.road, a.area.site.buildings.some((b) => b.kind === 'station'))))
      const next = hostSees(m.isle) ? undefined : PLANES.bigger[m.isle.planes]
      if (next) body += `<button class="tile${twice.asks('planes') ? ' on' : ''}" data-a="planes" data-asks="planes" data-much="${next.priceM}" ${next.priceM > m.isle.cashM ? unpaid(next.priceM) : ''}><div class="ic">${buildIcon('runway')}</div><span>${twice.asks('planes') ? SAY.buyFor(next.priceM) : 'Larger planes'} ${about(SAY.planesBring(next.seats, Math.round(Math.min(m.reading.wanted, m.reading.rooms, next.seats) - m.reading.guests), m.reading.rooms < Math.min(next.seats, m.reading.wanted)))}</span><span class="pr n">$${next.priceM}M</span></button>`
      body += hostSwitch(m.isle)
    } else if (m.tab === 'range') {
      body = tile({ kind: 'range', id: null, give: false }, FENCE, 'Fence new range', null, m, '', about(SAY.rangeCosts(RANGE.fenceM)))
      for (const r of a.ranges) {
        body += `<div class="sub">${r.jeeps ? 'Jeep range' : 'Range'}, ${r.land.cells} squares</div>` + tile({ kind: 'range', id: r.range.id, give: false }, FENCE, 'Fence more', null, m) +
          LOTS.filter((l) => !l.led || r.range.prey?.kind === l.kind).map((l) => lotTile(m, r, l.kind, l.heads)).join('') + (r.jeeps ? huntRow(m, r) : '')
      }
    } else if (m.tab === 'net' && a.sky) {
      body = netTools(m, a)
    } else if (m.tab === 'rides') {
      if (m.garden) body = `<div class="rd">${shelfTiles(m.garden)}</div>${m.garden.under ?? ''}`
    } else if (m.tab === 'garden') {
      if (m.garden) body = `<div class="gd">${shelfTiles(m.garden)}</div>${m.garden.under ? `<div class="beneath">${m.garden.under}</div>` : ''}`
    } else if (m.tab === 'young') {
      if (a.brood) body = youngTab(a, m.young, youngSlots(a))
    } else {
      body = tile({ kind: 'loop' }, LOOP, a.ride ? 'Draw it again' : 'Draw a loop', null, m)
      if (a.ride) body += rideRows(a)
    }
    const turns = m.tool && ['crate', 'pen', 'building', 'resort', 'nursery', 'move', 'lookout'].includes(m.tool.kind)
    setList(tools, m.tab, `<div class="tabs">${tabsOf(m.isle, a).map((v) => `<button data-a="tab" data-v="${v}" class="${m.tab === v ? 'on' : v === wanted ? 'wanted' : ''}">${SHELF_NAME[v]}</button>`).join('')}</div>${body}${turns ? `<div class="foot">${m.tool?.kind === 'pen' ? m.saleFoot(m.tool.species) : ''}${m.room ? `<div class="room${m.room.good ? ' good' : ''}">${esc(m.room.text)}${m.room.good ? '<button data-a="showRoom">Show me</button>' : m.room.button ? `<button data-a="makeRoom">${esc(m.room.button)}</button>` : ''}</div>` : ''}<button class="tile turn" data-a="turn"><div class="ic">${TURN}</div><span>Turn it</span><kbd>${esc(KEY.turn)}</kbd></button></div>` : ''}`)
  }

  /** A lot of one kind for a range, and why it would do badly there. */
  const lotTile = (m: UiModel, r: RangeReading, kind: PreyKind | HunterKind, heads: number): string => {
    const p = lotPriceM(kind), lives = isHunterKind(kind) ? r.range.pack : r.range.prey, other = lives && lives.kind !== kind && namelessIn(r.range, isHunterKind(kind) ? 'pack' : 'prey') > 0
    const gate = kind === 'tyrannosaurus' && !r.jeeps
    const starves = isHunterKind(kind) && (starvesIn({ ...r.range, pack: { kind, n: (r.range.pack?.n ?? 0) + heads } }, r.land) ?? 12) < 2
    const why = other ? `<br><span class="dim">One ${isHunterKind(kind) ? 'pack' : 'herd'} to a range</span>` : gate ? `<br><span class="dim">${SAY.onlyJeeps}</span>` : starves ? `<br><span class="bad">${kind === 'tyrannosaurus' ? SAY.eatsLarge : 'Too little to eat'}</span>` : ''
    const key = `lot:${r.range.id}:${kind}`, sure = twice.asks(key)
    return `<button class="tile${rung(m, `lot:${kind}`)}${sure ? ' on' : ''}" data-a="lot" data-asks="${key}" data-much="${p}" data-range="${r.range.id}" data-kind="${kind}" ${other || gate ? cannot(isleNo(m.isle, { do: 'lot', area: m.active, range: r.range.id, kind }, other ? { code: 'other', kind: lives.kind } : { code: 'no-jeeps' })) : p > m.isle.cashM ? unpaid(p) : ''}><div class="ic">${head(kind)}</div><span>${sure ? `${SAY.buyFor(p)}<br>` : ''}${heads === 1 ? `A ${esc(names(kind).toLowerCase())}` : `${heads} ${esc(ANIMAL_PLURAL[kind] ?? kind)}`}${why}</span><span class="pr n">$${p.toFixed(0)}M</span></button>`
  }

  const huntSays = (r: RangeReading): string => { const { pack, hunted } = r.range; return HUNT_SAYS(hunted, pack && { name: ANIMAL_PLURAL[pack.kind] ?? pack.kind, keep: r.keep }, pack ? HUNTER[pack.kind].killM * RANGE.killShare : 0) }
  /** What the range at the jeeps' gate is open for: under what is bought for it, and first of all that nobody he has named is shot (D395). */
  const huntRow = (m: UiModel, r: RangeReading): string => {
    const to = (on: boolean, says: string): string => `<button data-a="hunt" data-id="${r.range.id}" data-v="${on ? 1 : 0}" class="${r.range.hunted === on ? 'on' : on ? rung(m, 'hunting').trim() : ''}">${says}</button>`
    return `${r.range.named?.length ? `<div class="dim" style="margin-top:6px">${esc(HUNT_SPARES)}</div>` : ''}<div class="r">${to(false, 'Jeep tours')}${to(true, 'Hunting')}</div><div class="dim">${esc(huntSays(r))}</div>`
  }

  const netRows = (a: AreaReading): string => {
    const s = a.sky!, n = a.area.sky!.flyers.length
    return `<div class="n">${s.cells.length} squares under it: room for ${s.room}, and ${n} ${n === 1 ? 'flies' : 'fly'}.</div>` +
      (s.shows.length ? `<div class="n">${Math.round(s.wanted)} guests a day see them ${showsSay(s.shows)}.</div>` : `<div class="bad">${a.area.sky!.lookouts.length ? 'No lookout sees them.' : 'Nobody can see them yet.'}</div>`) +
      (s.lookouts.length && s.seen < 0.995 ? `<div class="dim">The lookouts see ${Math.round(s.seen * 100)}% of the net.</div>` : '')
  }
  const netTools = (m: UiModel, a: AreaReading): string => {
    const sky = a.area.sky!, full = sky.flyers.length >= a.sky!.room, p = flyerPriceM(m.isle)
    return tile({ kind: 'mast' }, MAST_ICON, 'Mast', NET.mastM, m) + tile({ kind: 'lookout' }, LOOKOUT_ICON, 'Lookout', NET.lookoutM, m) +
      `<button class="tile${rung(m, 'flyer')}${p > m.isle.cashM ? ' poor' : ''}" data-a="flyer" data-asks="flyer" data-sure="1" ${full ? cannot(isleNo(m.isle, { do: 'flyer', area: a.area.id }, { code: 'room', room: a.sky!.room, have: sky.flyers.length })) : p > m.isle.cashM ? unpaid(p) : ''}><div class="ic">${flyerHead()}</div><span>${twice.asks('flyer') ? SAY.buyFor(p) : 'Pteranodon'}${full ? '<br><span class="bad">No room under the net</span>' : ''}</span><span class="pr n">$${p}M</span></button>` +
      netRows(a) + `<div class="crates">${sky.flyers.map((f) => `<button class="tile${m.inspect?.kind === 'flyer' && m.inspect.id === f.id ? ' on' : ''}" data-a="inspect" data-kind="flyer" data-id="${f.id}"><div class="ic">${flyerHead(f.coat)}</div><span>${esc(f.name)}</span></button>`).join('')}</div>`
  }

  const rideRows = (a: AreaReading): string => {
    const r = a.ride!
    return `<div class="sub">${Math.round(Math.min(r.wanted, r.saddles))} riders a day</div><div>${Math.round(r.wanted)} want to ride; ${r.saddled.length} ${r.saddled.length === 1 ? 'animal carries' : 'animals carry'} ${r.saddles}.</div><div class="dim">Passes ${r.sights.length ? r.sights.map((s) => SIGHT_NAME[s.sight]).join(', ') : 'nothing'}${r.crossings ? `, crossed ${r.crossings} times` : ''}.</div>`
  }

  const drawAcct = (m: UiModel): void => {
    hidden(acct, !acctOpen)
    if (!acctOpen) return
    const r = m.reading
    const row = (name: string, inM: number, outM: number, extra = ''): string => `<tr class="${extra}"><td>${name}</td><td class="n good">${inM ? `+${inM.toFixed(1)}` : ''}</td><td class="n bad">${outM ? `-${outM.toFixed(1)}` : ''}</td><td class="n"><b>${moneyDelta(inM - outM).replace('$', '').replace('M', '')}</b></td></tr>`
    set(acct, `<b>A day, $M</b><table><tr class="dim"><td></td><td class="n">brings</td><td class="n">costs</td><td></td></tr>${r.areas.map((a) => row(`${areaSpec(a.area.id).name}, ${Math.round(a.guests)} guests`, a.takesM, a.costsM - a.guardsM)).join('')}${guardsOf(r) > 0 ? row(SAY.guards, 0, guardsOf(r)) : ''}${row(`The lease<small class="dim">${SAY.leaseIs(HOLD.leaseM, HOLD.leaseShare, HOLD.clearM, HOLD.richM, HOLD.richShare)}</small>`, 0, r.leaseM)}${m.isle.loanM ? row('The bank', 0, m.isle.loanM * LOAN.dayShare) : ''}${row('In all', r.takesM, r.costsM, 'sum')}</table>`)
  }

  const drawWishes = (m: UiModel): void => {
    const shown = m.whole ? m.wishes : m.wishes.filter((w) => w.heart === m.active && !m.looking), lost = (m.isle.lost ?? []).filter((l) => m.whole || l.seen)
    const { party, offer } = m
    hidden(wish, shown.length + lost.length === 0 && !party && !offer)
    wish.classList.toggle('aside', m.tool !== null && !m.whole)
    wish.style.top = px(m.under + 10)
    // Down to the corner's buttons, and what is more scrolls.
    wish.style.maxHeight = px(Math.max(90 * words(), innerHeight - m.under - 10 - 50 * words()))
    // Whoever has written stands over what the hearts' own people ask, in every area as over the whole island. With no letter that counts guests the strip has the sentence (isleView.ts askOf), and here is what it pays.
    const wrote = party ? `<div class="w wrote" data-a="party" style="cursor:pointer"><div class="ic">${party.species ? head(party.species) : QUIET}</div><span><small>${esc(party.from)}</small>${letterNow(m.isle) ? esc(party.text) : ''}${party.gives ? `<small class="good" style="display:block;font-family:inherit">${esc(party.gives)}</small>` : ''}</span><em class="n">+$${Number(party.paysM.toFixed(1))}M</em>${party.missing ? `<small class="bad lacks">${esc(party.missing)}</small>` : ''}</div>` : ''
    const asks = wrote + (offer ? offerRow(offer) : '') + lost.map(lostRow).join('') + shown.map((w) => `<div class="w" data-a="wish" data-v="${w.heart}" style="cursor:pointer"><div class="ic">${HERO[kindOf(w.heart)]}</div><span><small>${askerOf(w.heart, w.id)}</small>${esc(WISH_SHORT_NOW(w.id, w.at))}${w.need === null ? '' : `: <b class="n">${Math.floor(w.have ?? 0)} of ${w.need}</b>`}<u>${esc(WHERE_SAYS(w.at, m.reading.areas.find((x) => x.area.id === w.heart)!.area))}</u></span><em class="n">+$${w.paysM}M</em></div>`).join('')
    if (!still.waits(wish, asks)) set(wish, asks)
  }

  const drawHome = (m: UiModel): void => {
    if (m.looking === 'town') return set(home, `<button data-a="whole"><div class="ic">${ISLAND}</div>Island</button><b>${esc(m.isle.townIs?.name ?? SAY_TOWN.none)}</b>`)
    const priceM = m.looking && areaPriceM(m.isle, m.looking)
    if (m.looking && priceM !== null) return set(home, `<button data-a="whole"><div class="ic">${ISLAND}</div>Island</button><b>${esc(areaSpec(m.looking).name)}</b><button class="on" data-a="buy" data-v="${m.looking}" ${priceM > m.isle.cashM ? unpaid(priceM) : ''}>Buy it, $${priceM}M</button>${AREAS.some((o) => o.id !== m.looking && areaPriceM(m.isle, o.id) !== null) ? `<small class="dearer">${esc(SAY.dearer(DEARER.areaM))}</small>` : ''}`)
    const walk = m.walk ? `<button data-a="walk" class="${m.walk.where ? 'on' : ''}">${esc(m.walk.sign)}</button>` : ''
    if (m.walk?.where) return set(home, `${walk}<small class="where">${esc(m.walk.where)}</small>${m.walk.hours.map((h) => `<button data-a="hours" data-id="${h.id}" class="${h.on ? 'on' : ''}">${esc(h.name)}</button>`).join('')}`)
    set(home, (m.whole ? `<div class="ic" style="padding-left:6px">${ISLAND}</div><b>The island</b>` : `<button data-a="whole"><div class="ic">${ISLAND}</div>Island</button><b>${esc(areaSpec(m.active).name)}</b>`) + walk)
  }

  /**
   * What was just set down, and can be turned or taken back whole, under the list it came from. It hung over the ground beside the thing: over the next pen, and a click that was
   * meant for who lives there sold the other back (day-3, D99). So it lies over nothing that is clicked, and goes with the first press on anything else.
   */
  const drawJust = (m: UiModel): void => {
    const s = m.justSet, own = m.inspect && 'id' in m.inspect && m.inspect.id === s?.id
    setNow = s?.key ?? null
    hidden(just, !s || s.key === leftAlone || m.tool !== null || m.whole || m.looking !== null || own === true)
    // The list takes its room back once the hand has left it: its names stood two lines higher under a click that was on its way (day-5, D212).
    if (just.hidden || !s) { if (tools.style.maxHeight && !tools.matches(':hover')) tools.style.maxHeight = ''; return }
    set(just, `<small>${esc(s.name)}</small>${justSetRow(m)!}`)
    // A long list gives it the room: it scrolls.
    const from = tools.getBoundingClientRect().top, most = px(innerHeight - 38 - just.offsetHeight * words() - from)
    if (tools.style.maxHeight !== most) tools.style.maxHeight = most
    just.style.top = px(tools.getBoundingClientRect().bottom + 8)
  }

  /** On the page with a bar he who speaks is in its news (src/game/bar/seam.ts). */
  const page = barOf(host)
  const drawSay = (m: UiModel): void => {
    if (page) {
      const l = m.line
      page.says(l && { text: l.text, face: l.who ? HERO[kindOf(l.who)] : (l.as !== undefined && detail[l.as]?.day) || faces.neutral, ...(l.as || l.who ? { who: l.as ?? askerOf(l.who!, l.by ?? null) } : {}), ...(l.goes ? { go: () => on.line() } : {}) })
      return
    }
    hidden(say, m.line === null)
    if (!m.line) return
    set(say, `${m.line.who ? `<div class="badge">${HERO[kindOf(m.line.who)]}</div>` : `<div class="face">${(m.line.as !== undefined && detail[m.line.as]?.day) || faces.neutral}</div>`}<div class="t${m.line.text.length > 180 ? ' long' : ''}" data-a="say">${m.line.as || m.line.who ? `<b>${m.line.as ?? askerOf(m.line.who!, m.line.by ?? null)}</b>` : ''}${esc(m.line.text)}${m.line.goes ? '<b class="goes">Show me &#9656;</b>' : ''}</div>`)
    // Beside an open card, not over its lower buttons (isle-4b; day-3, D95, D163).
    speaker(m.line.text)
  }
  const speaker = createSpeaker(say, host)

  // ---------------------------------------------------------------- what stands over the ground

  const live = new Map<string, HTMLElement>()
  let seen = new Set<string>()
  const pin = (key: string, cls: string, html: string, at: { x: number; y: number }, attrs: Readonly<Record<string, string>> = {}): void => {
    seen.add(key)
    let e = live.get(key)
    if (!e) { e = document.createElement('div'); chips.append(e); live.set(key, e) }
    if (e.className !== cls) e.className = cls
    set(e, html)
    for (const [k, v] of Object.entries(attrs)) if (e.dataset[k] !== v) e.dataset[k] = v
    const left = px(Math.round(at.x)), top = px(Math.round(at.y))
    // An animal's card is open there: its window is a hole, and a sign over the ground stood in it before the animal.
    hidden(e, cardAt !== null && at.x > cardAt.left - 40 && at.x < cardAt.right + 40 && at.y > cardAt.top && at.y < cardAt.bottom + 30)
    if (e.style.left !== left) e.style.left = left
    if (e.style.top !== top) e.style.top = top
  }
  let cardAt: DOMRect | null = null
  const drawPins = (m: UiModel): void => {
    cardAt = host.querySelector('.run-animal.docked:not([hidden])')?.getBoundingClientRect() ?? null
    seen = new Set()
    chips.classList.toggle('busy', m.tool !== null || m.busy)
    for (const s of m.signs) pin(`sign:${s.key}`, `chip here${s.gold ? ' gold' : ''}`, esc(s.text), m.toScreen(s.x, s.z, 2))
    // As the page opens he sees his island, and not what the rest of it costs.
    if (m.opens) { /* nothing on it yet */ } else if (m.whole) {
      // Those who got away, where somebody has seen them (R331).
      for (const l of m.isle.lost ?? []) if (l.seen) { const at = spotAt(l.seen.at); pin(`lost:${l.key}`, 'chip lost', `<div class="ic">${head(l.animal.species, l.animal.coat, l.animal.genes)}</div><span>${esc(l.animal.name)}</span>`, m.toScreen(at.x, at.z), { lost: 'letter', id: String(l.key) }) }
      for (const a of [...AREAS, ...m.reading.areas.map((x) => areaSpec(x.area.id)).filter((s) => !AREAS.includes(s))]) {
        const ours = m.reading.areas.find((x) => x.area.id === a.id)
        const priceM = areaPriceM(m.isle, a.id), sale = priceM !== null
        // Every heart stands in the north of its site: the words lie below the middle, and cover none.
        const low = ours || sale ? 110 : 0, at = m.toScreen(a.x + 360 + low, a.z + 240 + low)
        // What it is stands under its button while the pointer is on any of it: a button must not move from under a click, nor the words go up behind the calendar.
        const over = m.hoverArea === a.id || (live.get(`area:${a.id}`)?.matches(':hover') ?? false)
        const net = ours ? ours.takesM - ours.costsM : 0
        const text = ours ? `<small class="n">${Math.round(ours.guests * Math.min(1, m.isle.guests / Math.max(1, m.reading.guests)))} guests <span class="${net < 0 ? 'bad' : 'good'}">${moneyDelta(net)}</span></small>${over ? `<small class="dim">${esc(roadSays(ours))}</small>` : ''}` : ''
        const about = sale && over ? `<div class="nm about">${esc(HEART_SAYS[kindOf(a.id as HeartId)])}${AREAS.some((o) => o.id !== a.id && areaPriceM(m.isle, o.id) !== null) ? `<span class="dearer">${esc(SAY.dearer(DEARER.areaM))}</span>` : ''}</div>` : ''
        pin(`area:${a.id}`, `area${sale ? ' sale' : ours ? ' mine' : ' wild'}${over ? ' at' : ''}`, `<div class="nm" data-a="enter" data-v="${a.id}" title="${ours || sale ? '' : WILD_SAYS[a.id as keyof typeof WILD_SAYS] ?? ''}">${esc(ours?.area.name ?? a.name)}${text}</div>${sale ? `<button data-a="buy" data-v="${a.id}" ${priceM > m.isle.cashM ? unpaid(priceM) : ''}>Buy it, $${priceM}M</button>${a.id === 'hatchery' ? m.wishSign(false) : ''}${about}` : ''}${ours ? `<div class="ours">${headsOf(ours.area).map((h) => `<button ${h.pen === null ? `data-a="enter" data-v="${a.id}"` : `data-a="find" data-area="${a.id}" data-id="${h.pen}"`} title="${esc(h.name)}">${h.species === 'pteranodon' ? flyerHead(h.coat) : head(h.species, h.coat, h.genes)}${h.n > 1 ? `<b>${h.n}</b>` : ''}</button>`).join('')}</div>${a.id === 'hatchery' ? m.wishSign(true) : ''}` : ''}`, { x: at.x, y: at.y + (sale ? -32 : ours ? 30 : 13) }, { a: 'enter', v: a.id })
      }
      const at = m.toScreen(TOWN.x, TOWN.z)
      pin('town', `area${m.isle.town ? '' : ' wild'}`, `<div class="nm"${m.isle.town ? ' data-a="ourTown" style="cursor:pointer"' : ''}>${m.isle.town ? esc(m.isle.townIs?.name ?? SAY_TOWN.none) : 'The town'}</div>${m.isle.town ? '' : `<button data-a="town" ${TOWN.priceM > m.isle.cashM ? unpaid(TOWN.priceM) : ''}>Buy it, $${TOWN.priceM}M</button>`}`, { x: at.x, y: at.y + (m.isle.town ? 47 : 64) })
      // A bare name lies over no card: beside one it goes under it, or over it (D388).
      const signs = [...live].flatMap(([key, e]) => (seen.has(key) && e.classList.contains('area') ? [e] : [])), bare = signs.filter((e) => e.classList.contains('wild') && !e.querySelector('button'))
      for (const e of signs) if (e.style.marginTop) e.style.marginTop = ''
      const over = signs.filter((e) => !bare.includes(e)).flatMap((e) => [...e.children].map((c) => c.getBoundingClientRect()))
      for (const e of bare) { const by = clearOf(e.getBoundingClientRect(), over); if (by) e.style.marginTop = px(by) }
    } else if (!m.looking) {
      const a = m.reading.areas.find((x) => x.area.id === m.active), s = areaSpec(m.active)
      const on3 = (x: number, z: number, y = 0): { x: number; y: number } => m.toScreen(s.x + x, s.z + z, y)
      if (a) {
        for (const g of emptyPens(a.area.site)) {
          // One who went to live elsewhere has its place yet (R391); and may be on its way out of it.
          const { pen, to } = g.empty, k = sideOf(pen) / 2
          pin(`empty:${g.id}`, 'chip empty', `<span>${esc(to ? PLACE.of(pen.name) : 'Nobody lives here')}</span>`, on3(((pen.corner % 30) + k) * 24, (Math.floor(pen.corner / 30) + k) * 24, 4), { a: 'inspect', kind: 'empty', id: String(g.id) })
        }
        for (const r of a.resorts) {
          const c = r.resort.corner, k = r.resort.side / 2
          const p = on3(((c % 30) + k) * 24, (Math.floor(c / 30) + k) * 24, 44)
          const full = m.reading.heldBy === 'beds'
          // A resort says something only while it has something to say: rooms nobody takes, no path, or no room left.
          if (!full && (!r.loud || !m.rooms) && r.joined) continue
          pin(`resort:${r.resort.id}`, `chip${r.loud || !r.joined ? ' warn' : ''}`, `<div class="ic">${buildIcon('resort')}</div><span class="n">${r.resort.name ? `${esc(r.resort.name)}: ` : ''}${r.joined ? `${r.rooms}${r.rooms < r.beds ? ` of ${r.beds}` : ''} rooms${full && !r.loud ? ', full' : ''}${r.loud === 'strip' ? ': the planes' : r.loud === 'guns' ? ': the guns' : ''}` : 'No path to it'}</span>`, p, { a: 'inspect', kind: 'resort', id: String(r.resort.id) })
        }
        for (const r of a.ranges) {
          const c = r.ground.cells
          const x = c.reduce((n, q) => n + (q % 30) + 0.5, 0) / c.length, z = Math.min(...c.map((q) => Math.floor(q / 30)))
          pin(`range:${r.range.id}`, `chip${r.starvesIn !== null && r.starvesIn < 4 ? ' warn' : ''}`, rangeChip(r), on3(x * 24, z * 24 + 14, 16), { a: 'inspect', kind: 'range', id: String(r.range.id) })
        }
        // Its little sign goes where it goes.
        for (const [id, at] of m.roaming) { const l = looseBy(a.area, id); if (l) pin(`loose:${id}`, 'chip rider named', esc(l.who.name), on3(at.x, at.z, at.tall + 1.5), { a: 'inspect', kind: 'pen', id: String(id) }) }
        const yard = a.brood && yardChip(a), lamp = a.brood && lampChip(a, m.young.calls), n = a.area.nursery
        const over = n ? on3(((n.corner % 30) + 1.5) * 24, (Math.floor(n.corner / 30) + 0.8) * 24, 26) : on3(14.5 * 24, 7.4 * 24, 12)
        if (yard) pin('yard', `chip${yard.warn ? ' warn' : ''}`, `<div class="ic">${EGG}</div>${yard.html}`, over, { a: 'tab', v: 'young' })
        // Eggs to choose from: a click on the sign holds them to the lamp.
        if (lamp) pin('lamp', lamp.quiet ? 'chip' : 'chip eggs', lamp.html, { x: over.x, y: over.y - (yard ? 30 : 0) }, { b: 'lamp', area: a.area.id, id: String(lamp.clutch) })
        if (a.sky) {
          const c = a.sky.cells, n = Math.round(a.sky.wanted * a.comfort * a.road), x = c.reduce((t, q) => t + (q % 30) + 0.5, 0) / c.length, z = Math.min(...c.map((q) => Math.floor(q / 30)))
          pin('sky', `chip${a.sky.wanted > 0 ? '' : ' warn'}`, `<div class="ic">${flyerHead()}</div><span class="n">${a.sky.wanted > 0 ? `${n} come to see them` : 'Nobody can see them'}</span>`, on3(x * 24, z * 24, 64), { a: 'tab', v: 'net' })
          for (const l of a.sky.lookouts) if (l.under || !l.sees.length) { const q = l.lookout.corner; pin(`deck:${l.lookout.id}`, 'chip warn', `<span>${l.under ? 'Under the net: they see rope' : 'Sees none of the net'}</span>`, on3(((q % 30) + 1) * 24, (Math.floor(q / 30) + 1) * 24, 30), { a: 'inspect', kind: 'lookout', id: String(l.lookout.id) }) }
        }
        if (a.ride) {
          const n = Math.round(Math.min(a.ride.wanted, a.ride.saddles) * a.comfort * a.road)
          const g = a.area.ride![0]!
          pin('ride', `chip${a.ride.crossings ? ' warn' : ''}`, `<div class="ic">${LOOP}</div><span class="n">${n} riders${a.ride.saddles < a.ride.wanted - 1 ? ', no more saddles' : ''}</span>`, on3(((g % 30) + 2) * 24, (Math.floor(g / 30) - 1) * 24, 10), { a: 'inspect', kind: 'loop', id: '0' })
          // Whoever is out with somebody on its back goes by its name: from over the whole area it is small (day-3, D83).
          for (const [pen, at] of m.riding) { const p = penById(a.area.site, pen); if (p) pin(`rider:${pen}`, 'chip rider', `<div class="ic">${LOOP}</div>${esc(p.name)}`, on3(at.x, at.z, at.tall + 3), { a: 'inspect', kind: 'pen', id: String(pen) }) }
        }
      }
    }
    m.floats.forEach((f, i) => pin(`float:${i}`, `float${f.good ? ' good' : ''}`, esc(f.text), { x: f.x, y: f.y - f.age * 26 }))
    for (const [k, e] of live) if (!seen.has(k)) { e.remove(); live.delete(k); htmls.delete(e) }
  }
  /** Turned, or taken back whole: what can still be done with a thing just set down. */
  const justSetRow = (m: UiModel, id = m.justSet?.id): string | null => { const s = m.justSet; return !s || s.id !== id ? null : `${s.turns ? `<button data-a="turnSet" data-id="${s.id}">${SAY.justSet.turn} <kbd>${esc(KEY.turn)}</kbd></button>` : ''}<button data-a="takeBack" data-id="${s.id}">${esc(SAY.justSet.back(s.backM))}${SAY.justSet.why(s.paidM) ? `<small>${esc(SAY.justSet.why(s.paidM))}</small>` : ''}</button>` }
  const roadSays = (a: AreaReading): string => `${a.road >= 0.985 ? 'They sleep here.' : `${Math.round((1 - a.road) * 100)}% stay away: it is far from their beds.`}${a.knownFor && a.road < 0.985 ? ` People come for ${a.knownFor.name}, or it would be ${Math.round(((1 - a.road) / (1 - a.knownFor.share)) * 100)}%.` : ''}`

  const arrow = (n: number): string => (n > 0 ? '<span class="good">▲</span>' : n < 0 ? '<span class="bad">▼</span>' : '')
  const rangeChip = (r: RangeReading): string => {
    if (!r.range.prey && !r.range.pack) return `<div class="ic">${FENCE}</div><span>Empty: feeds ${r.land.feeds}</span>`
    const n = rangeNight(r.range, r.land)
    const one = (k: PreyKind | HunterKind, now: number, next: number): string => `<div class="ic">${head(k)}</div><span class="n">${now}${arrow(next - now)}</span>`
    const along = guestsIn(r.range), kinds = [...new Set(along.map((g) => g.species as PreyKind | HunterKind))]
    return `${r.range.prey ? one(r.range.prey.kind, r.range.prey.n, n.prey) : ''}${r.range.pack ? one(r.range.pack.kind, r.range.pack.n, n.hunters) : ''}${kinds.map((k) => { const m = along.filter((g) => g.species === k).length; return one(k, m, m) }).join('')}`
  }

  /** How many of a herd its button would sell, by range and herd: what is over his "keep at most", else one, until he steps it. */
  const goes = new Map<string, number>()
  const herdSale = (m: UiModel, range: Range, what: 'prey' | 'pack'): string => {
    const h = range[what], s = m.herdSold, key = `${range.id}:${what}`
    const back = s && s.area === m.active && s.range === range.id && isHunterKind(s.kind) === (what === 'pack') && (!h || h.kind === s.kind) ? `<div class="r"><button data-a="herdBack">${esc(SAY.herd.back(s.n, ANIMAL_PLURAL[s.kind] ?? s.kind, s.m))}</button></div>` : ''
    if (!h) return back
    // Whoever has a name is not in the count (R425).
    const most = namelessIn(range, what)
    if (most < 1) return back
    const over = what === 'pack' && range.keep !== null ? h.n - range.keep : 0, n = Math.min(most, Math.max(1, goes.get(key) ?? (over > 0 ? over : 1))), sum = `+${money((n * (isHunterKind(h.kind) ? HUNTER[h.kind] : PREY[h.kind]).eggM) / 2)}`, sure = twice.asks(`clear:${key}`)
    const step = (to: number, sign: string): string => `<button data-a="goes" data-key="${key}" data-v="${to}" ${to < 1 || to > most ? 'disabled style="opacity:.4"' : ''}>${sign}</button>`
    return `<div class="r"><span>${SAY.herd.sell}</span>${step(n - 1, '−')}<b class="n">${n}</b>${step(n + 1, '+')}${most > 1 ? `<button data-a="goes" data-key="${key}" data-v="${most}" class="${n === most ? 'on' : ''}">${SAY.herd.all(most)}</button>` : ''}<button data-a="clear" data-id="${range.id}" data-v="${what}" data-n="${n}" data-asks="clear:${key}" data-sure="1" class="${sure ? 'on' : ''}">${sure ? steady(esc(SURE(sum)), esc(sum)) : steady(esc(sum), esc(SURE(sum)))}</button></div>${most < h.n ? `<div class="dim">${esc(SAY.herd.named)}</div>` : ''}${back}`
  }

  // ---------------------------------------------------------------- the card beside a thing

  const drawCard = (m: UiModel): void => {
    const a = m.reading.areas.find((x) => x.area.id === m.active), i = m.inspect
    const s = areaSpec(m.active)
    let html = '', at: { x: number; y: number } | null = null
    const x = '<button class="x" data-a="x" aria-label="Close">✕</button>'
    if (a && i && !m.whole && !m.looking) {
      const place = (cx: number, cz: number): void => { at = m.toScreen(s.x + cx * 24, s.z + cz * 24) }
      if (i.kind === 'camp') { const p = cardFrom(i.key); at = m.toScreen(p.x, p.z); html = roadCard(m.isle, i.key, x) }
      if (i.kind === 'young' && a.brood) {
        const n = a.area.nursery, y = a.area.brood!.young.find((q) => q.key === i.id)
        if (n) place((n.corner % 30) + NURSERY.side, Math.floor(n.corner / 30)); else place(17, 7)
        html = y ? youngCard(a, i.id, x, m.picture(y.species, y.genes, y.coat), m.born(y.species, y.genes), m.places({ species: y.species, genes: y.genes, at: { kind: 'young', area: a.area.id, key: y.key, grown: true } }), m.isle.bred.got.some((g) => g.who === y.who)) : ''
      } else if (i.kind === 'empty') {
        const g = emptyOf(a.area.site, i.id)
        if (g) { place((g.empty.pen.corner % 30) + sideOf(g.empty.pen), Math.floor(g.empty.pen.corner / 30)); html = emptyCard(m.isle, a.area.id, g, x, twice.asks) }
      } else if (i.kind === 'nursery' && a.area.nursery) {
        const n = a.area.nursery, empty = !a.area.brood!.clutches.length && !a.area.brood!.young.length
        place((n.corner % 30) + NURSERY.side, Math.floor(n.corner / 30))
        html = `<div class="h"><div class="ic">${EGG}</div><b>Nursery</b>${x}</div><div>${esc(SAY_BROOD.about)}</div><div class="r">${justSetRow(m, n.id) ?? `<button data-a="moveNursery" data-id="${n.id}">Move $1M</button><button data-a="pullDown" data-id="${n.id}" ${empty ? '' : cannot(isleNo(m.isle, { do: 'pullDown', area: a.area.id, resort: n.id }, { code: 'lived-in' }))}>Pull down +$${(NURSERY.priceM * NURSERY.back).toFixed(1)}M</button>`}</div>`
      } else if (i.kind === 'resort') {
        const r = a.resorts.find((q) => q.resort.id === i.id)
        if (r) {
          place((r.resort.corner % 30) + r.resort.side, Math.floor(r.resort.corner / 30))
          html = `<div class="h"><div class="ic">${buildIcon('resort')}</div><input data-house="${i.id}" maxlength="${RESORT_NAME_MAX}" value="${esc(r.resort.name ?? '')}" placeholder="${r.resort.given ? 'The hotel' : 'Resort'}" aria-label="Name" spellcheck="false">${x}</div><div class="n">${r.rooms} rooms let of ${r.beds}, $${r.roomM.toFixed(2)}M a night each</div>` +
            roomsHtml(m.isle, a, r) +
            `<div class="${r.views.length ? 'good' : 'dim'}">${r.views.length ? `Out of its windows: ${WINDOWS(a.area, r).join(', ')}.` : 'Looks out on nothing.'}</div>${r.views.length < RESORT.viewsMost ? `<div class="dim">${WINDOW_WANTS(r.views.length, r.rooms * RESORT.viewM)}</div>` : ''}` +
            (r.resort.given ? `${inTheHall(m.isle).length ? `<div>${esc(hallSays(inTheHall(m.isle).map((given) => ({ given, name: calledNow(m.isle, given) }))))}</div>` : ''}<div class="dim">${SAY.givenStands}</div>${m.pictures ? `<div class="r"><button data-a="wall">${esc(TOWN_WORDS.wall)}</button></div>` : ''}` : `<div class="r">${justSetRow(m, i.id) ?? `<button data-a="moveResort" data-id="${i.id}">Move $1M</button><button data-a="pullDown" data-id="${i.id}">Pull down +$${RESORT.priceM / 2}M</button>`}</div>`)
        }
      } else if (i.kind === 'range') {
        const r = a.ranges.find((q) => q.range.id === i.id)
        if (r) {
          const c = r.ground.cells
          place(Math.max(...c.map((q) => q % 30)) + 1, Math.min(...c.map((q) => Math.floor(q / 30))))
          const n = rangeNight(r.range, r.land), his = r.range.named ?? []
          const pack = r.range.pack, prey = r.range.prey, fills = fillsTo(r.range, r.land)
          html = `<div class="h"><div class="ic">${FENCE}</div><b>${r.jeeps ? 'Jeep range' : 'Range'}</b>${x}</div><div class="n">${r.land.cells} squares feed ${r.land.feeds} small plant-eaters${r.land.water ? ', more for the water' : '. Water would feed more'}.</div>` +
            (his.length ? `<div class="crates">${his.map((w) => `<button class="tile" data-a="inspect" data-kind="pen" data-id="${w.id}" title="${esc(names(w.species))}"><div class="ic">${head(w.species, w.coat, w.genes)}</div><span>${esc(w.name)}</span></button>`).join('')}</div>` : '') +
            // The young of theirs wait here for a name, or for nothing (D373).
            [...(r.range.young ?? [])].reverse().map((c) => `<div class="r calf"><div class="ic">${head(c.species, bornCoat(c.genes), c.genes)}</div><span>${esc(SAY.calfOf([...new Set(c.of.flatMap((w) => kinOf(m.isle.bred, w)?.name ?? []))]))}</span><input data-calf="${c.key}" data-range="${r.range.id}" maxlength="8" placeholder="${esc(SAY.calfName)}" aria-label="${esc(SAY.calfName)}" spellcheck="false"></div>`).join('') +
            (prey ? `<div class="r"><div class="ic" style="width:24px;height:24px">${head(prey.kind)}</div><span class="n">${prey.n} of ${r.holds} it feeds</span><b class="n">${n.prey - prey.n >= 0 ? '+' : ''}${n.prey - prey.n}</b></div>${fills ? `<div class="dim">${esc(SAY.fills(fills))}</div>` : ''}${herdSale(m, r.range, 'prey')}` : herdSale(m, r.range, 'prey')) +
            (pack ? `<div class="r"><div class="ic" style="width:24px;height:24px">${head(pack.kind)}</div><span class="n">${pack.n}</span><b class="n">${n.hunters - pack.n >= 0 ? '+' : ''}${n.hunters - pack.n}</b></div>${herdSale(m, r.range, 'pack')}<div class="r"><span>Keep at most</span><button data-a="keep" data-id="${i.id}" data-v="${Math.max(0, r.keep - 1)}">−</button><b class="n">${r.range.keep ?? 'any'}</b><button data-a="keep" data-id="${i.id}" data-v="${r.keep + 1}">+</button></div><div class="dim">${r.range.keep === undefined || r.range.keep === null ? '' : `The rest are ${r.range.hunted ? 'shot' : a.ranges.some((q) => q.range.hunted) ? 'let into the hunted range beside it, or sold' : 'sold'}. `}${prey ? `The herd can feed ${r.suggests}.` : 'Nothing here for them to eat.'}</div>` : '') +
            (r.starvesIn !== null ? `<div class="bad">${r.starvesIn < 1 ? 'Some starve tonight.' : `Some starve in ${r.starvesIn} nights.`}</div>` : '') +
            // What it is opened for is chosen on the shelf, away from the names (huntRow); here only that it is hunted.
            (r.jeeps ? (r.range.hunted ? `<div class="dim">${esc(huntSays(r))}</div>` : '') : '<div class="dim">Guests look over the fence: only the jeep gate’s range is driven.</div>') +
            `<div class="n">${Math.round(r.wanted)} guests a day${r.hunters ? `, ${r.hunters} of them to shoot` : ''}</div>` +
            (r.jeeps && r.land.cells < RANGE.roomCells ? `<div class="dim">A longer drive wants ${RANGE.roomCells} squares.</div>` : '') +
            `<div class="r"><button data-a="give" data-id="${i.id}">Give ground back</button><button data-a="openUp" data-id="${i.id}">Take it down</button></div>` + (his.length ? `<div class="dim">${esc(SAY.herd.home(inARow(his.map((w) => w.name)), his.length > 1))}</div>` : '')
        }
      } else if (i.kind === 'flyer' && a.area.sky) {
        const f = a.area.sky.flyers.find((q) => q.id === i.id)
        if (f) {
          // It never keeps still, so its card does: beside the tools.
          at = { x: 236, y: 96 }
          html = `<div class="h"><div class="ic">${flyerHead(f.coat)}</div><input data-pen="${f.id}" data-flyer="1" maxlength="8" value="${esc(f.name)}" aria-label="Name" spellcheck="false">${x}</div>` +
            `<div class="r">${FB_PLAYERS.coats.filter((c): c is Coat => c in coatInk).map((c) => `<button class="coat${f.coat === c ? ' on' : ''}" data-a="paintFlyer" data-id="${f.id}" data-v="${c}" style="background:${coatInk[c]}" aria-label="${c}"></button>`).join('')}</div>` +
            `<div class="r"><button data-a="watch" data-id="${f.id}" class="${m.watching === f.id ? 'on' : ''}">${m.watching === f.id ? 'Stop watching' : 'Watch it fly'}</button><button data-a="sellFlyer" data-id="${f.id}">Sell +$${(NET.flyerM * NET.flyerBack).toFixed(0)}M</button></div>`
        }
      } else if (i.kind === 'mast' && a.area.sky?.masts.includes(i.id)) {
        place((i.id % 30) + 1, Math.floor(i.id / 30))
        const given = givenMasts(a.area).includes(i.id)
        html = `<div class="h"><div class="ic">${MAST_ICON}</div><b>Mast</b>${x}</div>${netRows(a)}` + (given ? '' : `<div class="r"><button data-a="unmast" data-id="${i.id}">Take it down +$${(NET.mastM * NET.mastBack).toFixed(0)}M</button></div>`)
      } else if (i.kind === 'lookout' && a.sky) {
        const l = a.sky.lookouts.find((q) => q.lookout.id === i.id)
        if (l) {
          place((l.lookout.corner % 30) + NET.lookoutSide, Math.floor(l.lookout.corner / 30))
          const twice = l.sees.length - l.fresh
          html = `<div class="h"><div class="ic">${LOOKOUT_ICON}</div><b>Lookout</b>${x}</div>` + (l.under ? '<div class="bad">The net hangs over it now, and they see rope.</div>' : l.sees.length ? `<div class="n">Sees ${l.sees.length} of the ${a.sky.cells.length} squares of net${twice ? `, ${twice} of them seen from another lookout too` : ''}.</div>` : '<div class="bad">None of the net is in its view.</div>') +
            `<div class="r">${justSetRow(m, i.id) ?? `<button data-a="moveLookout" data-id="${i.id}">Move $1M</button><button data-a="pullDown" data-id="${i.id}">Pull down +$${NET.lookoutM / 2}M</button>`}</div>`
        }
      } else if (i.kind === 'loop' && a.ride) {
        const g = a.area.ride![0]!
        place((g % 30) + 4, Math.floor(g / 30))
        html = `<div class="h"><div class="ic">${LOOP}</div><b>Riding loop</b>${x}</div>${rideRows(a)}<div class="n">$${a.ride.feeM.toFixed(2)}M a ride, ${a.ride.cells} squares long${a.ride.cells < RIDE.full ? `. ${RIDE.full} is a proper ride` : ''}.</div><div class="r"><button data-a="hold" data-v='{"kind":"loop"}'>Draw it again</button></div>`
      } else if (i.kind === 'building') {
        const b = a.area.site.buildings.find((q) => q.id === i.id)
        if (b) {
          place((b.corner % 30) + 2, Math.floor(b.corner / 30))
          const name = b.kind === 'control' ? 'Command center' : b.kind === 'lab' ? 'Keeper yard' : b.kind === 'visitorCenter' ? 'Arrivals' : PART_NAME[b.kind as keyof typeof PART_NAME] ?? b.kind
          html = `<div class="h"><b>${esc(name)}</b>${x}</div>` + (b.kind === 'station' ? `<div>Its men catch what gets out, for ${money(HOLD.station)} a day.</div><div class="n">Safety here is ${a.rating} of 10; guests like 3 to 7.</div>` : b.kind === 'lab' || b.kind === 'yard' ? '<div>Feeds the animals its lanes reach.</div>' : b.kind === 'control' ? '<div>Your own desk is in here.</div>' : '') + ((names) => (names.length ? `<div class="men">${names.map((n) => `<span class="face">${detail[n]?.day ?? ''}</span>`).join('')}<b>${esc(worksHere(names, names.filter((n) => m.outMen.includes(n))))}</b></div>` : ''))(menAt(m.isle, a.area.id, b.id)) + (b.kind === 'yard' || b.kind === 'station' ? `<div class="r">${justSetRow(m, i.id) ?? `<button data-a="move" data-id="${i.id}">Move $1M</button>${b.kind === 'station' ? `<button data-a="guardsGo" data-id="${i.id}">${esc(SAY.guardsGo)} +${money(FB_BUILDING.station.priceM * MOVE.sellShare)}</button>` : ''}`}</div>` : '')
        }
      }
    }
    hidden(card, html === '' || !at)
    if (!html || !at) return
    // While he writes a name on it, it is not written anew under his letters: the rooms let change with every plane.
    if (!(card.contains(document.activeElement) && document.activeElement instanceof HTMLInputElement)) set(card, html)
    const p = at as { x: number; y: number }
    // Beside the panels down the window's right side, never over them.
    const left = Math.max(248 * words(), Math.min(innerWidth - 222 * words() - wide(card), p.x + 10))
    card.style.left = px(left)
    // Clear of the calendar, which hangs from the middle of the window's top (running/hud.ts).
    const highest = (Math.abs(left + 123 * words() - innerWidth / 2) < (293 + 130) * words() ? 172 : 66) * words()
    // With many names on a range it is longer than the window: it scrolls.
    card.style.maxHeight = px(innerHeight - highest - 10)
    card.style.top = px(Math.max(highest, Math.min(innerHeight - tall(card) - 10, p.y - 30)))
  }

  return {
    el, panels: [home, tools, wish, card, acct, say],
    draw(m) {
      cashNow = m.isle.cashM
      drawHome(m); drawTools(m); drawJust(m); drawAcct(m); drawWishes(m); drawSay(m); drawPins(m); drawCard(m)
      hidden(tip, m.tip === null)
      if (m.tip) {
        const cls = `tip${m.tip.bad ? ' no' : ''}`
        if (tip.className !== cls) tip.className = cls
        set(tip, m.tip.lines.map((l) => `<div>${l}</div>`).join(''))
        const to = besideHand(wide(tip), tall(tip), m.tip.held, m.tip.clear, { w: innerWidth, h: innerHeight }, tipSide)
        tipSide = to.side
        tip.style.left = px(Math.round(to.x))
        tip.style.top = px(Math.round(to.y))
      } else tipSide = 0
    },
    account() { acctOpen = !acctOpen },
    dispose() { window.removeEventListener('pointerdown', turnsAway, { capture: true }); window.removeEventListener('pointerdown', onElsewhere, { capture: true }); el.remove(); saying.remove() },
  }
}
export { HEARTS, HUNTER, PREY, readIsle }
