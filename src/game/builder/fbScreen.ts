/**
 * The zoo on screen as its player builds in it (src/game/running): the park from above (topDownScene.ts) with the few
 * words 04 and the brief allow: the palette's names and the advisor's one line. The ask, the letters, the money and the
 * day stand in panels of the running zoo's own (running/hud.ts). Everything else is a picture:
 * the gate sign over each pen (its stars and the one thing it lacks), art/signs' hand before the click
 * (the ghost, the path and lane it would lay with their prices, the stars and the change in guests, or
 * the refusal), the purple glow on the room the player sits in.
 *
 * The screen computes no rule: it draws the frame `fbFrame` makes from the core lane's functions.
 */
import { px, tall, wide, words } from '../front/words.ts'
import { KEY } from '../../core/view/keyNames.ts'
import { Group, type Object3D } from 'three'
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView, GuestView } from '../../contract/view.ts'
import { coatInk, handPreview, viewCrosses, type Coat, type Placement, type Stars } from '../../assets/looks/brochure/index.ts'
import { salePieces } from '../../assets/looks/brochure/parcels.ts'
import { iceAge, type Part } from '../../core/frontback/view.ts'
import { reading } from '../../core/frontback/hand.ts'
import { glyph, icons } from '../../assets/looks/brochure/ui/icons.ts'
import { LETTER_CSS } from './letterCss.ts'
import { FB_VIEW, TOWER_MARK_COLOUR } from '../../core/data/fbLook.ts'
import { isStopped } from '../front/stopped.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { OWNER_LINES } from '../../core/data/advisor.ts'
import { withEmpty } from '../../core/frontback/left.ts'
import { H, KIND, TURNS, W, buildingById, buildingsOf, cellOf, isPath, maxXOf, penById, penEnds, sideOf, squareCells, xOf, yOf, type FbPark, type Turn } from '../../core/frontback/park.ts'
import { litFor } from '../../core/view/bestTurn.ts'
import type { Lit } from '../../core/frontback/facing.ts'
import { viewsLost, worksBy } from '../../core/frontback/laneOff.ts'
import { landSays } from '../../core/view/landSays.ts'
import { STAR_ROUND, hasKeepers, mindsWorks } from '../../core/frontback/rules.ts'
import type { Lack } from '../../core/frontback/rules.ts'
import { memorialPieces } from '../../assets/looks/brochure/morning.ts'
import { blockedUnder, nearFit } from '../../core/view/nearFit.ts'
import { FITS_EDGE, GOLD_EDGE, createEdgeButton, edgeOf, offWindow } from './edgeMark.ts'
import { boardHangs, buildingEntities, builtEntities, cellCentre, fbEntities, fbMeadow, fbOpening, fbPenPlans, laneDepths, occupiedGlow, penEntities, plotEntity } from './fbScene.ts'
import { armouryOutOfReachM, gateRound, heldPaid, heldWay, fitsKept, lostLines, momentPast, openFirst, ownerMoment, saleSign, towerSpots, shortOfCash, shownGain, shutOf, stationSpots, viewsSpoiled, tileTitle, type FbFrame, type HandFrame, type Held, type OwnerMoment, type PaletteTile, type Shut } from '../../core/view/fbView.ts'
import { YARD_DOES, ARMOURY_WORD, BROKEN_LABEL, BUTTON, HAMMER_SAYS, OPEN_FIRST, STAKE_NO_ROOM, ICE_AGE_LETTER, ICE_AGE_PART, MEND_BOWL, MEND_PATH, FITS_NOWHERE, FITS_TURNED, LACK_FIRST, LAND_FIRST, LAND_YES, LANES_LAID, NO_STATION_SPOT, PART_NAME, LIT_GROUND, SHUT_LINE, animalName, ticketOf } from '../../core/view/fbWords.ts'
import { ACT, ARMOURY, ICE_AGE, MOVE, SECTIONS, type SectionId } from '../../core/data/frontBack.ts'
import { uncoveredPath, weaponsHeld, weaponsNeeded } from '../../core/frontback/rules.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { Stage } from '../../gfx/stage.ts'
import { ADVISOR_CSS } from './advisor.ts'
import { barPage } from '../bar/bar.ts'
import { yardFeeds } from '../../core/view/layWay.ts'
import { yardToFeed } from '../../core/view/yardSpot.ts'
import { BADGE } from './boards.ts'
import { createQuiet, type Hangs } from '../bar/boards.ts'
import { TOWER_ICON } from './towerIcon.ts'
import { TOWER_HAND } from '../../core/view/towerHand.ts'
import { TOP } from '../bar/style.ts'
import { wheelThrough } from './wheelThrough.ts'
import { cannot, dear, unpaid } from './no.ts'
import { FROM } from '../../core/view/noWords.ts'
import { NO_ROOM_FOR, createRoomWatch, type NoRoom } from '../../core/view/roomFor.ts'
import { createPanel, esc, money, mountOverlay } from './panels.ts'
import './slid.ts'
import { SURE_MS } from '../running/twice.ts'
import { looseAt, withLoose } from './loose.ts'
import { betweenFor } from '../../core/frontback/screen.ts'
import { HEDGE_FIRST, LAYS_NAME } from '../../core/view/gardenWords.ts'
import { bestPlaceM } from '../../core/view/goodSpot.ts'
import { placesOf } from '../../core/view/leastZoo.ts'
import { createLeastKept, notYet } from './leastKept.ts'
import { BEST_PLACE, OWN_WAY, SALE_TILL, WAY_NAMES } from '../../core/view/runWords.ts'
import { ticketAt, type Spot, type Ticket } from './ticketAt.ts'
import { createTickets, ticketsOf, type GroundTicket } from './tickets.ts'
import { RANK, type Signs } from './signs.ts'
import type { Body } from './lived.ts'
import { SHELF_CSS, shelfTiles, tabOpen, tabRow, waysOf, type PaletteTab, type Shelf, type ShelfTab } from './shelves.ts'
import { tunnelsOf, tunnelsWith } from './underground.ts'
import { platesHtml } from '../bar/wayPlates.ts'
import type { WayPlate } from '../../core/view/wayPlates.ts'
import { heldOver, type HeldOver } from '../../core/view/heldOver.ts'
import { zooPlates } from '../../core/view/zooPlates.ts'
import { createTopDownScene, type CellMark, type PlanFrame } from './topDownScene.ts'
import type { Walker } from './crowd.ts'
import type { AnimalPose } from './roam.ts'

const M = CELL_WORLD_METRES

/** What the game asks the screen to show beside the park and the frame. */
export type FbPhase =
  /** `open`: after the bell, the night behind it: no party asks (round fourteen). */
  | { readonly kind: 'build'; readonly open?: boolean }
  /** Animals out of these pens, before the chair turns: seen, and answered on the control screen (R268). */
  | { readonly kind: 'out'; readonly pens: readonly number[] }
  | { readonly kind: 'end' }

export interface FbModel {
  readonly park: FbPark
  readonly frame: FbFrame
  readonly phase: FbPhase
  /** A pen whose card is open (its name, stars and lack, its move). */
  readonly inspecting: number | null
  /** The guests, where the clock has them. */
  readonly guests: readonly Walker[]
  /** What is in hand, and which way it is turned, whether or not the pointer is over the site. */
  readonly held: Held | null
  readonly turn: Turn
  /** The pen whose name was just clicked on its sign: its card's name field takes the keys. */
  readonly naming: number | null
  /** The zoo that runs (src/game/running, R245): the build never stops, and its own panels say the ask, the day and the money. */
  readonly running: RunningPart
}

/** What the running zoo gives this screen beside the park. */
export interface RunningPart {
  /** Its panels on the page, which a ticket on the land keeps clear of as it does of this screen's own. */
  readonly panels: readonly HTMLElement[]
  /** The pen looked at is being dressed: nothing is laid over its colours. */
  readonly dressing?: boolean
  /** A ride, something for the garden or a viewing tower is in hand. */
  readonly holding?: boolean
  /** Something is in the hand, or the pointer is on its way to a click: the view goes nowhere by itself (D263). */
  readonly still?: boolean
  /** The assistant's button under the animals, for whoever is no longer shown the gold (R407): what stands on it. */
  readonly ask?: string | null
  /** The viewing tower has a tile among the buildings: in his hand or not. */
  readonly tower?: { readonly on: boolean; readonly priceM: number } | null
  /** And in his hand the platforms it could stand on (towerRings.ts). */
  readonly rings?: Object3D | null
  /** The piece of the garden he points at with nothing in hand, and whose sign hangs before it (bar/boards.ts). */
  readonly piece?: { readonly id: number; readonly sign: number | null } | null
  /** "Show tunnels" is on. */
  readonly tunnels?: boolean
  /** Those about to go, whose names stand over them already: their boards are not drawn. */
  readonly goes?: readonly number[]
  /** The keepers on their rounds. */
  readonly keepers: readonly GuestView[]
  /** What the children of the garden have set going (R439). */
  readonly play?: PlanFrame['play'] | undefined
  /** Seconds of the zoo's life this frame: none while it is paused. */
  readonly life: number
  /** Guests step off the shuttle: the gate is open. */
  readonly arriving: boolean
  /** Guests a day a click would bring, long walks counted (the hand's +N). */
  gain(before: FbPark, after: FbPark): number
  /** The hand turns what it holds by itself (R312): the ground is lit for every way round. */
  readonly anyWay?: boolean
  /** Where what the assistant asks for is done: these squares, and `there` as the view sets out for them. */
  /** Why a pen has fewer stars than three, as its card says it. */
  why?(pen: number): string | null
  readonly asked?: { readonly cells: readonly number[]; there(): void; /** The line is not of what the zoo lacks: no picture of that beside it. */ readonly bare?: true } | null
  /** Each animal where its own day has it (src/game/running/life.ts). */
  readonly poses: ReadonlyMap<string, AnimalPose>
  /** The purse at this moment; the park's own cash is read again only when it passes a price. */
  readonly cashM: number
  /** Pens whose view is crossed out from their platform to every lane and yard their guests see. */
  readonly crossed: readonly number[]
  /** The scenery in hand (gardenHand.ts): how it would stand, the ground it is laid on, and the park as it would be, for the lines from each platform to the works. */
  readonly garden?: { readonly ghost: readonly EntityView[]; readonly marks: readonly CellMark[]; readonly after: FbPark; /** A tunnel is in the hand, or would be taken up: the ground whose tunnels are seen. */ readonly digs?: FbPark; readonly crossed: readonly number[] } | null
  /** The palette's tabs beside the animals' (shelves.ts), and the one chosen; absent, the animals alone. */
  readonly shelves?: readonly Shelf[]
  readonly tab?: PaletteTab
  /** What another module lays on the plan itself (the gondolas), and the squares it lights. */
  readonly also?: PlanFrame['also']
  /** On the town's last day: what of the plan's own is elsewhere now, by its key, or not to be seen (null); and who goes with it (running/walkShow.ts). */
  readonly walking?: { readonly moved: ReadonlyMap<string, Partial<EntityView> | null>; readonly more: readonly EntityView[]; /** What stands about on a walk and is out of the way that day. */ readonly aside: (e: EntityView) => boolean } | null
  readonly marks?: readonly { readonly cell: number; readonly colour: string; readonly opacity: number }[]
}

export interface FbHandlers {
  pick(cell: number): void
  hold(tile: PaletteTile): void
  turn(): void
  /** The one of the two plates he wants for what is in hand (bar/wayPlates.ts). */
  way?(is: 'first' | 'back'): void
  /** The assistant asked where he would put it, or which he would buy. */
  ask?(): void
  putDown(): void
  /** A click on a gate sign's name: its pen's card opens with the name ready to type over (R111). */
  /** `badge`: on the sign for what it lacks, at the board's right end. */
  nameSign(pen: number, badge: boolean): void
  move(id: number): void
  /** s.11: certify a station as the armoury, with the weapons the Act wants. */
  certify(id: number): void
  /** The Ice Age project's next part into the hand (04 8.3). */
  stake(): void
  /** R148: the land for sale bought, from a click on its sign. */
  buy(): void
  closeCard(): void
  /** Right click on the land; true when it was dealt with, else everything in hand is put down. */
  back?(): boolean
  /** Whether something is in his hand: then the right button is a step back wherever it falls. */
  full?(): boolean
  /** The viewing tower's tile was pressed. */
  tower?(): void
  /** Whether a press on the plan now draws (a hedge in hand, a gondola's post taken up) instead of moving the view, and that it moved or was let go. */
  draws?(): boolean
  drawn?(done: boolean): void
  /** A tab of the palette opened. */
  tab?(tab: PaletteTab): void
  /** A click on a tab's own tile (`action` 'shelf', `data.id`), or on anything it put under them. */
  shelf?(tab: ShelfTab, action: string, data: DOMStringMap): void
}

export interface FbScreen {
  /** Draws `model`, `seconds` after the last draw (a step, never the time since the page loaded). */
  draw(model: FbModel, seconds: number): void
  /** The site cell under the pointer, or null. */
  hover(): number | null
  /** The point of the ground under the pointer, in metres; null off the site. */
  pointer(): { readonly x: number; readonly z: number } | null
  /** Where a site cell's middle is on the page, in CSS pixels; null off the view. */
  /** Where a pen's animal is drawn now, and how large. */
  animalAt(pen: number): Body | null
  screenAt(cell: number): { x: number; y: number } | null
  /** Where a point of the ground (world metres), `y` metres up, is on the page; null off the view. */
  screenOf(x: number, z: number, y?: number): { x: number; y: number } | null
  /** The same, off the window too. */
  pageOf(x: number, z: number): { x: number; y: number }
  /** A pen's animal drawn close in a box of the page, after the frame (the running zoo's card); or whatever is at a place in the air. */
  closeUp(pen: number | { readonly x: number; readonly y: number; readonly z: number; readonly half: number }, box: DOMRect, signs?: boolean): void
  /** Half the view's height in metres, and the metres a CSS pixel spans. */
  half(): number
  /** The step of PLAN_LOOK.zoomSteps he can zoom in to. */
  nearest(step: number): void
  /** Checks only: what lay on the ground in the last picture. */
  washes(): readonly CellMark[]
  /** How often he has slid it himself, and the ground at its middle (slides.ts). */
  slid(): number
  /** The same with every step he has zoomed. */
  moves(): number
  middle(): { readonly x: number; readonly z: number }
  metresPerPixel(): number
  /** A place on the page lies under one of the panels. */
  covered(x: number, y: number): boolean
  /** The view goes in to a pen's animal and stays with it; null: back to where it was. */
  /** `atOnce`: back out with the press itself: something has been taken in hand, and the ground is not to slide under it. */
  stayWith(pen: number | null, atOnce?: boolean): void
  staysWith(): number | null
  /** The view goes along with a place that moves, until he moves it himself (topDownScene.ts). */
  goAlong(at: { readonly x: number; readonly z: number } | null, step: number): void
  goesAlong(): boolean
  /** Glides the view to a point of the ground, zoomed in to `step` or nearer. */
  look(x: number, z: number, step?: number): void
  /** Glides it, at its zoom, so that the ground goes so many pixels right and down. */
  shift(dx: number, dy: number): void
  /** Round twenty-four: each pen's gate board as the last frame drew it, in CSS pixels (the move's answers stand by them); or each tower's roof badge. */
  signs(of?: 'prop.sign.gate' | 'platform.tower'): readonly PenSign[]
  /** R137: whether one of the lost's cards is open (its sign clicked), for the sound. */
  lostOpen(): boolean
  /** The pen whose spoiled view the adviser's line names for the first time, while it stands there; or null. */
  spoilt(): number | null
  /** The advisor says `text` for a few seconds (a star earned). */
  react(text: string, seconds: number): void
  /** The words of the reaction now up, or null. */
  reacting(): string | null
  /** One of the owner's long lines is on screen: what can wait, waits. */
  speaks(): boolean
  /** Which of them is being read now, or null: what it is about is lit meanwhile. */
  speaksOf(): OwnerMoment | null
  dispose(): void
}

const CSS = `
.fb-pal{top:8px;left:8px;width:196px;padding:8px;display:flex;flex-direction:column;gap:4px}
.fb-pal{max-height:calc(100% - 16px);overflow-y:auto;scrollbar-width:thin}
.fb-pal>*{flex-shrink:0}
/* What the thing in hand can be stays in view, however long the list over it is. */
.fb-pal .under{position:sticky;bottom:-8px;margin:0 -8px -8px;padding:4px 8px 8px;display:flex;flex-direction:column;gap:4px;background:var(--stock,#fff5d5);z-index:1}
.fb-pal .dp-tile{min-height:44px}
/* A name is never cut: a long one takes a second line. */
.fb-pal .dp-tile .nm>b{white-space:normal;overflow-wrap:normal;line-height:1.15}
.fb-pal .dp-tile .ic{width:36px;height:36px}
.fb-pal .dp-tile .no-room{font:600 12px/1.15 var(--b-type);color:#b3261e}.fb-pal .dp-tile .no-room.none{color:#45616a}
.fb-pal .none-fits{font:600 12.5px/1.25 var(--b-type);color:#b3261e;padding:1px 3px 3px}
.fb-pal .dp-tile.roomless{background:#efe8d3;color:#5b7078}.fb-pal .dp-tile.roomless svg{filter:grayscale(.75);opacity:.7}
.fb-pal.many .dp-tile .nm{flex-wrap:wrap}.fb-pal.many .dp-tile .no-room{flex-basis:100%}
.fb-pal .dp-tile .pr{font-variant-numeric:tabular-nums;color:var(--dim);font-weight:600}
.fb-pal .dp-tile.saving{background:linear-gradient(90deg,#ffd98a var(--has),#fffaea var(--has))}
.fb-pal .dp-tile.on{background:var(--gold);border-color:var(--ink)}
/* Stranger I (007, 270): the advisor's card was filled gold like a card in hand, and a click on the land did
   nothing. The card he names is ringed and pulses; only a card in hand is filled. */
.fb-pal .dp-tile.wanted{background:var(--b-paper);box-shadow:inset 0 0 0 3px var(--gold);animation:fb-want 1.6s ease-in-out infinite}
@keyframes fb-want{50%{box-shadow:inset 0 0 0 3px var(--gold),0 0 0 4px rgba(255,185,40,.55)}}
.fb-pal .turn{display:flex;align-items:center;gap:8px;margin-top:6px;padding:6px 8px;font-size:15px}
.fb-pal .turn .pic{display:inline-flex;width:52px;height:52px;flex:none;align-items:center;justify-content:center}
.fb-pal .turn svg{width:50px;height:50px}
.fb-pal .turn b{font-weight:700}
.fb-pal .turn.ask{font-size:13px;line-height:1.15;text-align:left}
.fb-pal.many{width:230px}
.fb-pal.many .dp-tile{min-height:32px}
.fb-pal.many .dp-tile .ic{width:28px;height:28px}
.fb-pal.many .dp-tile .nm{flex-direction:row;align-items:center;gap:6px}
/* Two prices and till when: on as many lines as they take, and never out over the edge of the list (day-7, D334). */
.fb-pal .dp-tile .sub:has(.half){min-width:0;max-width:100%;margin-left:auto}.fb-pal .dp-tile .pr.half{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:0 6px;min-width:0}
.fb-pal.many .turn{margin-top:4px;padding:3px 8px}
.fb-pal.many .turn .pic{width:34px;height:34px}
.fb-pal.many .turn svg{width:32px;height:32px}
.fb-pal .turn kbd{font:700 12px var(--b-type);border:1.5px solid var(--ink);border-radius:var(--b-round-key);padding:0 5px;margin-left:auto}
${LETTER_CSS}.fb-marks{position:absolute;inset:0;pointer-events:none}
.fb-name{position:absolute;padding:0;border:0;background:none;cursor:text;pointer-events:auto}
.fb-marks.hand :is(.fb-name,.fb-sale,.fb-lost){pointer-events:none}
/* While he speaks of viewing platforms: each stands under its pen's board, which hid the light on it. */
.fb-marks.platforms .fb-name{outline:3px solid #ffb928;outline-offset:3px;border-radius:var(--b-round-key)}
.fb-name:hover{outline:2px dashed #ffb928;outline-offset:1px;border-radius:var(--b-round-key)}
/* Over the boards' unseen buttons: under one of them "Buy" had opened an animal's card (a newcomer, 2027-01-02). */
.fb-sale{position:absolute;padding:0;border:0;background:none;cursor:pointer;pointer-events:auto;z-index:2}
.fb-sale:hover{
outline:2px dashed #ffb928;outline-offset:1px;border-radius:var(--b-round-key)}
.fb-sale b{position:absolute;left:50%;bottom:100%;transform:translate(-50%,-3px);height:24px;box-sizing:border-box;padding:3px 9px 0;border-top:3px solid var(--b-sign-gold);white-space:nowrap;background:var(--b-sign);color:var(--b-sign-ink);font:var(--b-sign-type);letter-spacing:.03em;text-transform:uppercase}
.fb-sale.no b{border-top-color:#ed4034}
.fb-sale b.asks{height:auto;white-space:normal;width:190px;border:0;padding:8px 11px 10px;background:var(--b-paper);color:var(--b-ink);border-radius:var(--b-round);box-shadow:var(--b-shade-near);font:600 var(--b-size)/1.3 var(--b-type);letter-spacing:0;text-transform:none;text-align:left}.fb-sale b.asks i{display:block;margin-top:7px;padding:6px 8px;background:var(--b-act-on);color:var(--b-act-on-ink);box-shadow:var(--b-act-on-edge);font:600 var(--b-size)/1.2 var(--b-type);text-align:center}.fb-sale b.asks i:hover{filter:brightness(1.12)}
.fb-card{padding:8px 10px;display:flex;flex-direction:column;gap:6px;width:200px}
.fb-card .row{display:flex;align-items:center;gap:8px}
.fb-card .ic{width:34px;height:34px;flex:none}
.fb-card .x{margin-left:auto;padding:0 8px}
.fb-card button.sure{background:var(--gold);border-color:var(--ink)}
.fb-card .lost{font-size:14px;line-height:1.3}
/* R137: the lost, on a sign the size of a gate board at the building they fell at, at every zoom. */
.fb-lost{position:absolute;display:flex;align-items:center;gap:.25em;padding:.12em .4em .12em .2em;border:2px solid #fff5d5;border-radius:var(--b-round-key);background:#231d32;color:#fff5d5;font:700 12px var(--b-type);letter-spacing:.04em;text-transform:uppercase;white-space:nowrap;cursor:pointer;pointer-events:auto;box-shadow:1px 3px 0 #03263355;transform:translate(-50%,-100%)}
.fb-lost[hidden]{display:none}
/* Core nine's open ground: its board at the gate, named, with its head. */
.fb-lost.herd{background:var(--b-paper);color:#123849;border-color:#123849;cursor:default}
.fb-lost.herd b{color:#ffca28;-webkit-text-stroke:1px #123849;letter-spacing:1px}
.fb-lost.herd svg.broken{width:1.5em;height:1.5em}
/* R136: the days until a broken pen's turn to mend, on its board's hammer. */
.fb-days{position:absolute;min-width:1.3em;height:1.3em;padding:0 .2em;border:2px solid #123849;border-radius:1em;background:#ffb928;color:#123849;font:700 12px var(--b-type);line-height:1.3em;text-align:center;pointer-events:none;transform:translate(-30%,-45%);font-variant-numeric:tabular-nums}
.fb-days[hidden]{display:none}
/* Round twenty-one: a spot that opens a tower, off screen: the tower's mark at the window's edge, its point towards it. */
.fb-brush{position:absolute;pointer-events:none;filter:drop-shadow(1px 2px 0 #03263355)}
.fb-brush svg{display:block;overflow:visible}

.fb-tower-move{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:visible}

.fb-lost svg{height:1.6em;width:1.6em;flex:none}
`

/** The hand's turn picture: the pen from above, its front (pale, the deck) on the side it faces, its back (brown, the keeper gate) opposite. */
const TURN_SVG = `<svg viewBox="-24 -24 48 48" aria-hidden="true"><rect x="-13" y="-13" width="26" height="26" rx="2" fill="#8fbf6a" stroke="#123849" stroke-width="2.5"/><rect x="-7" y="-23" width="14" height="9" rx="2" fill="#ffe2ad" stroke="#123849" stroke-width="2"/><rect x="-5" y="14" width="10" height="8" rx="1" fill="#a55635" stroke="#123849" stroke-width="2"/><path d="M15 -20a19 19 0 0 1 6 12" fill="none" stroke="#123849" stroke-width="2.5"/><path d="M22 -6l-1-6-5 3" fill="none" stroke="#123849" stroke-width="2.5"/></svg>`
/** Degrees the picture turns for each turn: its pale front drawn north at 0; the plan's north is up and to the right, so the picture turns 45 more, then is flattened as the plan is. */
const TURN_DEG: Readonly<Record<Turn, number>> = { north: 0, east: 90, south: 180, west: 270 }

/** The lack's pictures for the advisor's line, drawn as the gate sign's pennant draws them. */
const LACK_SVG: Readonly<Record<'path' | 'bowl' | 'eye', string>> = {
  path: `<svg class="lack" viewBox="0 0 30 30"><rect width="30" height="30" rx="5" fill="#ffb928"/><path d="M5 14q10 9 20 0" fill="none" stroke="#123849" stroke-width="3"/><path d="M8 18l-2 4M15 20v4M22 18l2 4" stroke="#123849" stroke-width="2.5"/></svg>`,
  bowl: `<svg class="lack" viewBox="0 0 30 30"><rect width="30" height="30" rx="5" fill="#2aa5b5"/><path d="M5 13h20q-1 10-10 10T5 13z" fill="#123849"/><ellipse cx="15" cy="13" rx="10" ry="3.5" fill="#fff5d5" stroke="#123849" stroke-width="2"/></svg>`,
  eye: `<svg class="lack" viewBox="0 0 30 30"><rect width="30" height="30" rx="5" fill="#ed4034"/><path d="M3 15q12-12 24 0q-12 12-24 0z" fill="#fff5d5"/><circle cx="15" cy="15" r="4" fill="#123849"/><path d="M6 25L24 5" stroke="#123849" stroke-width="3"/></svg>`,
}

/** The broken board's hammer, for the pen's card (art/morning2's board carries the same on the plan). */
/** Round twenty-one: a coat's name as core keeps it is one of art's six tins (brochure.md, "Coats and letters"). */
const isCoat = (name: string): name is Coat => Object.hasOwn(coatInk, name)
/** The brush that paints a coat: a wooden handle, a tin ferrule, bristles wet with the coat's ink, tip at the bottom middle. */
const brushSvg = (ink: string): string => {
  const h = FB_VIEW.brushPixels
  return `<svg viewBox="0 0 18 44" width="${(h * 18 / 44).toFixed(0)}" height="${h}" aria-hidden="true"><rect x="6" y="1" width="6" height="22" rx="3" fill="#a55635" stroke="#123849" stroke-width="1.8"/><rect x="4.5" y="22" width="9" height="7" fill="#d9dcd2" stroke="#123849" stroke-width="1.8"/><path d="M4.5 29h9l1.5 8c0 4-4 6-6 6s-6-2-6-6z" fill="${ink}" stroke="#123849" stroke-width="1.8" stroke-linejoin="round"/></svg>`
}
const HAMMER_SVG = `<svg class="broken" viewBox="0 0 30 30"><circle cx="15" cy="15" r="14" fill="#ffb928" stroke="#123849" stroke-width="2"/><path d="M9 22l9-9" stroke="#123849" stroke-width="3.5" stroke-linecap="round"/><path d="M14 8l6-2 5 5-2 6z" fill="#123849"/></svg>`
/** The black loop of the wreath's ribbon (art/morning2's half-mast cloth), for the lost's sign and card. */
const RIBBON_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M9 12l-5 9M15 12l5 9" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`

const tileIcon = (t: PaletteTile): string =>
  t.part.type === 'pen' ? glyph({ tool: 'pen', species: t.part.species }) : t.part.kind === 'station' ? glyph({ tool: 'station' }) ?? '' : glyph({ tool: 'building', building: t.part.kind === 'yard' ? 'lab' : t.part.kind === 'control' ? 'bunker' : 'strongpoint' }) ?? ''

/** A section of the Act as its stamp: the section's number in the Ministry's red, for its line. */
const sectionStamp = (id: SectionId): string =>
  `<svg viewBox="0 0 40 30" aria-hidden="true"><rect x="2" y="2" width="36" height="26" rx="4" fill="#fff5d5" stroke="#b3261e" stroke-width="3" transform="rotate(-6 20 15)"/><text x="20" y="21" text-anchor="middle" font-family="Georgia,serif" font-weight="800" font-size="15" fill="#b3261e" transform="rotate(-6 20 15)">s.${id.slice(1)}</text></svg>`

/** The palette id of the part in hand (the game keeps it in the frame's hand, or in its own ui when the pointer is off the site). */
/** The project's tile and the advisor's picture for it: art/morning2's survey stake, chalk line and earth. */
const PLOT_SVG = icons.plot

const heldId = (held: FbModel['held']): string | null => {
  const h = held
  if (!h || h.kind !== 'part') return null
  return h.part.type === 'pen' ? `pen.${h.part.species}.${h.part.fence}` : `building.${h.part.kind}`
}

/** The path cells and whether a station stands within s.7's reach of each, as the core reads it (uncoveredPath). */
function coverageOf(park: FbPark): { cell: SiteCell; covered: boolean }[] {
  const open = new Set(uncoveredPath(park))
  const out: { cell: SiteCell; covered: boolean }[] = []
  for (let c = 0; c < park.kind.length; c++) if (isPath(park.kind[c]!)) out.push({ cell: c as SiteCell, covered: !open.has(c) })
  return out
}

/** The cells on the edge of the Act's 500 m round a building whose corner is `corner`. */
function ringOf(corner: number): number[] {
  const r = ACT.radiusCells, out: number[] = []
  const cx = xOf(corner) + 1, cy = yOf(corner) + 1
  for (let c = 0; c < W * H; c++) {
    const d = Math.hypot(xOf(c) + 0.5 - cx, yOf(c) + 0.5 - cy)
    if (d > r - 0.5 && d <= r + 0.5) out.push(c)
  }
  return out
}
/** The cells on the edge of the Act's 500 m round each building of `kind`: a station's reach, the control room's no-nearer ring (s.14). */
const stationRings = (park: FbPark, kind: 'station' | 'control' = 'station'): number[] => buildingsOf(park, kind).flatMap((b) => ringOf(b.corner))

/** R146 (2): the line for what shuts the park. */
export function shutLine(park: FbPark, shut: Shut): string {
  const pen = shut.pen === null ? null : penById(park, shut.pen)?.name ?? null
  return SHUT_LINE[shut.section](pen, { short: Math.max(0, weaponsNeeded(park) - weaponsHeld(park)), shelter: buildingsOf(park, 'shelter').length > 0, armouryM: armouryOutOfReachM(park) })
}

/** The held part's name, as the palette names it. */
function heldName(park: FbPark, held: Held): string {
  if (held.kind === 'part') return held.part.type === 'pen' ? animalName(held.part.species) : PART_NAME[held.part.kind as keyof typeof PART_NAME] ?? held.part.kind
  if (held.kind === 'stake') return ICE_AGE_PART
  const pen = penById(park, held.id)
  if (pen) return animalName(pen.species)
  const b = buildingById(park, held.id)
  return b ? (PART_NAME[b.kind as keyof typeof PART_NAME] ?? b.kind) : ''
}

/** A pen's gate board as drawn, in CSS pixels. */
export interface PenSign {
  readonly pen: number
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

export function mountFbScreen(host: { readonly stage: Stage; readonly overlay: HTMLElement; readonly signs: Signs }, on: FbHandlers): FbScreen {
  const { overlay, signs } = host
  const unmount = mountOverlay(overlay)
  const style = document.createElement('style')
  style.textContent = CSS + SHELF_CSS + ADVISOR_CSS
  overlay.append(style)
  // What stands on the land (the signs' name buttons, days chips, lost flags) lies under every panel drawn after it:
  // core round ten, a board under the palette took its tile's click and named Rook.
  const onLand = Object.assign(document.createElement('div'), { className: 'fb-marks' })
  overlay.append(onLand)
  /** Round twenty-one: the mark at the window's edge that points to a tower spot off screen. */

  /** What the mark at the edge points at: a click on it goes there, and builds nothing where it stands (the whole zoo by hand, 2026-12-23: it had built a stegosaurus). */
  let edgeAt: readonly number[] = []
  const towerEdge = createEdgeButton(onLand, () => { if (edgeAt.length) glideClear(edgeAt) })
  // Round twenty-three: the move the advisor names for a tower, an arrow from the pen to where it opens one.
  const towerMoveArrow = Object.assign(document.createElementNS('http://www.w3.org/2000/svg', 'svg'), { id: 'fb-tower-move' })
  towerMoveArrow.setAttribute('class', 'fb-tower-move')
  towerMoveArrow.setAttribute('aria-hidden', 'true')
  onLand.append(towerMoveArrow)
  let towerEdgeKey = ''
  const meant = (cell: number): number => onStar()?.cell ?? cell
  const scene = createTopDownScene(host, { width: W, height: H, cellWorldMetres: M }, (cell) => on.pick(meant(cell)), { draws: () => on.draws?.() ?? false, onDraw: (_, done) => on.drawn?.(done) })
  const advisor = barPage(overlay).advisor()
  let askedAt: NonNullable<RunningPart['asked']> | null = null

  /** The two ways to serve what is in the hand, for as long as it is there (wayPlates.ts platesHeld). */
  let platesAt: ReturnType<typeof zooPlates> = null, plates: readonly WayPlate[] = [], heldAt: HeldOver | null = null
  /** What is in the hand would bring a tunnel; and he has held it over ground that takes it: the plates are there before that, and the map is not dark for them. */
  let digs = false, pointed = false
  const waysAt = createPanel(overlay, 'ways-at', (action, data) => { if (action === 'way') on.way?.(data.v === plates[0]?.is ? 'first' : 'back') })
  const pal = createPanel(overlay, 'fb-pal', (action, data) => {
    if (action === 'turn') return on.turn()
    if (action === 'ask') return on.ask?.()
    if (action === 'stake') return on.stake()
    if (action === 'tower') return on.tower?.()
    if (action === 'hold') {
      const tile = shownTiles.find((t) => t.id === data.id)
      if (tile) on.hold(tile)
      return
    }
    if (action === 'tab') return on.tab?.(data.tab as PaletteTab)
    if (openTab !== 'animals') on.shelf?.(openTab, action, data)
    else if (action === 'shelf') on.shelf?.('garden', action, data)
  })
  /** The palette's tab as last drawn: whose click it is. */
  let openTab: PaletteTab = 'animals'
  let shownTiles: readonly PaletteTile[] = []
  /** When the open park was first drawn: its day and the parts staked then (its first line is the project's until either moves). */
  let openAt: { day: number; staked: number } | null = null
  /** The id whose move has been pressed once: the second press lifts it (stranger L: "I moved Marrow by accident"). */
  /**
   * The station whose Armoury has been pressed once: the second press certifies it. Stranger R: Move and Sell each
   * took two clicks (the button grows) and the Armoury one; all three now take two, as the money moved is alike.
   */
  let certifySure: number | null = null
  /** When either was pressed last: a click that was on its way answers neither. */
  let pressedAt = 0
  const card = createPanel(overlay, 'fb-card', (action, data) => {
    // One press takes it up, as on the island: nothing is paid till it is set down, and Escape puts it back.
    if (action === 'move') on.move(Number(data.id))
    if (action === 'certify') {
      const id = Number(data.id)
      if (certifySure === id && performance.now() - pressedAt >= SURE_MS) {
        certifySure = null
        on.certify(id)
      } else { certifySure = id; pressedAt = performance.now() }
    }
    if (action === 'x') on.closeCard()
  })
  const canvas = host.stage.renderer.domElement
  const onContext = (e: MouseEvent) => {
    e.preventDefault()
    if (!on.back?.()) on.putDown()
  }
  canvas.addEventListener('contextmenu', onContext)
  overlay.addEventListener('contextmenu', (e) => { if (on.full?.() && !(e.target instanceof HTMLInputElement)) onContext(e) })
  wheelThrough(overlay, canvas)
  const onKey = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement) return
    if (e.code === 'KeyR' && !e.repeat) on.turn()
    if (e.code === 'KeyT' && !e.repeat && plates.length) on.way?.(plates[1]!.on ? 'first' : 'back')
    if (e.code === 'Escape') {
      lostShown = null
      certifySure = null
      on.putDown()
    }
  }
  window.addEventListener('keydown', onKey)

  // ---------------------------------------------------------------- the plan's entities, laid again only when the park changes

  let laid: { park: FbPark; skip: number; lanes: number; entities: readonly EntityView[] } | null = null
  /** `lanes`: lane cells up to this many steps from their door are drawn (Infinity: all, -1: none). */
  const entitiesOf = (park: FbPark, skip: number, lanes = Infinity) => {
    if (laid?.park !== park || laid.skip !== skip || laid.lanes !== lanes) {
      const depth = lanes === Infinity ? null : laneDepths(park)
      laid = { park, skip, lanes, entities: fbEntities(park, skip, depth ? (c) => depth[c]! <= lanes : undefined) }
    }
    return laid.entities
  }

  /** The ghost of what is held, tinted by whether it can go there. */
  const ghostOf = (park: FbPark, h: HandFrame): EntityView[] => {
    const tint = h.preview.ok ? 'ghostOk' : 'ghostBad'
    if (squareCells(h.corner, h.side) === null) return []
    if (h.held.kind === 'part') {
      const part = h.held.part
      if (part.type === 'pen') {
        const pen = { id: park.nextId, corner: h.corner, species: part.species, turn: h.turn, fence: part.fence, ...(heldWay(park, h.held) === 'tunnel' ? { tunnel: true as const } : {}) }
        return ghostly(penEntities(pen, tint))
      }
      // R179: a control room comes with its guard post at the tunnel's exit; the ghost shows where it will stand.
      const room = { id: park.nextId, kind: part.kind, corner: h.corner, turn: h.turn, armoury: false }
      return ghostly(builtEntities(room, tint))
    }
    if (h.held.kind === 'stake') return ghostly([{ ...plotEntity({ id: -1, corner: h.corner, side: h.side, part: park.plots.length }), tint }])
    const pen = penById(park, h.held.id)
    if (pen) { const { tunnel: _, ...its } = pen; return ghostly(penEntities({ ...its, corner: h.corner, turn: h.turn, ...(heldWay(park, h.held) === 'tunnel' ? { tunnel: true as const } : {}) }, tint)) }
    const b = buildingById(park, h.held.id)
    const moved = b ? { ...b, corner: h.corner, turn: h.turn } : null
    return moved ? ghostly(builtEntities(moved, tint)) : []
  }
  /**
   * The ghost's own keys, the same from cell to cell so its layer moves it rather than making it again, and
   * its animal stands still where it would go. Its floor is the cell marks, green or red.
   */
  const ghostly = (entities: readonly EntityView[]): EntityView[] =>
    entities.map((e) => ({ ...e, key: `ghost:${e.key}`, clip: e.clip === 'idle' ? null : e.clip }))

  // ---------------------------------------------------------------- art/signs' hand before the click

  /** The zoo's own panels (RunningPart.panels), and its part of this frame. */
  let running: readonly HTMLElement[] = []
  let runningPart: RunningPart | null = null
  /** Pixels a card keeps clear at the window's top: the zoo's ask and calendar. */
  const topRoom = (): number => TOP
  let handShown: { key: string; root: Object3D; readonly tickets: readonly GroundTicket[]; dispose(): void } | null = null
  const tickets = createTickets(overlay, signs, RANK.ticket, (p) => scene.toScreen(p.x, p.z, p.y))
  /** The words lane's lines said once each at their moment: the first red line, the first lit ground, the land for sale, a second of a kind. */
  const firstSaid = new Set<'red' | 'lit' | 'land' | 'repeat'>()
  /** A route in walking order: from the cell it joins, through the laid cells, to the end it was laid for. */
  const routeOf = (cells: readonly number[], parent: Int16Array, y: number) => {
    if (cells.length === 0) return null
    const order = [...cells].reverse()
    const join = parent[order[0]!]!
    return (join >= 0 ? [join, ...order] : order).map((c) => ({ ...cellCentre(c), y }))
  }
  /**
   * Glides the view (at its zoom) so the middle of `cells` comes to the middle of the window's clear room: right of
   * the palette, not the window's own middle. Stranger R (timeline 08:14, 08:35): picking a card
   * slid the view to its lit ground, and that ground lay under the left panel; a ghost there hid its price.
   */
  const glideClear = (cells: readonly number[], edge = 0, to = innerWidth): void => {
    const xs = cells.map((c) => cellCentre(c))
    const x = xs.reduce((a, c) => a + c.x, 0) / xs.length, z = xs.reduce((a, c) => a + c.z, 0) / xs.length
    const left = Math.max(edge, pal.el.hidden ? 0 : pal.el.getBoundingClientRect().right), aside = left - (innerWidth - to)
    // The screen's pixels per ground metre at this zoom, read off the view (a metre east and a metre south).
    const o = scene.toScreen(x, z), e = scene.toScreen(x + 1, z), sth = scene.toScreen(x, z + 1)
    if (!o || !e || !sth) return scene.glide(x, z, Infinity, FB_VIEW.glideSeconds)
    const a = e.x - o.x, b = sth.x - o.x, c = e.y - o.y, d = sth.y - o.y
    const det = a * d - b * c
    if (Math.abs(det) < 1e-9) return scene.glide(x, z, Infinity, FB_VIEW.glideSeconds)
    // The view's middle goes this many metres from the spot, so the spot lands half the palette's room right of the window's middle.
    const dx = (d * (aside / 2)) / det, dz = (-c * (aside / 2)) / det
    scene.glide(x - dx, z - dz, Infinity, FB_VIEW.glideSeconds)
  }
  /** Whether a screen point lies within `pad` pixels of a panel that is showing (the palette, the advisor, a card, the zoo's own). */
  const covered = (x: number, y: number, pad: number): boolean => {
    // While something is in hand his words are seen through, and clicked through (advisor.ts): they cover nothing.
    for (const el of [pal.el, waysAt.el, card.el, overlay.querySelector<HTMLElement>('.dp-advisor:not(.through)'), ...running]) {
      if (!el || el.hidden) continue
      const r = el.getBoundingClientRect()
      if (r.width > 0 && x + pad > r.left && x - pad < r.right && y + pad > r.top && y - pad < r.bottom) return true
    }
    return false
  }
  /**
   * Round twenty-one: when none of the held pen's marked spots is on screen clear of the panels, the nearest one's mark
   * stands at the window's edge, its point towards it (round twenty's seed 7: all three were off screen): a tower's, or the
   * gold square's (zoo-1 looked for ground a keeper reaches in about twenty places).
   */
  /** What the best place for the animal in hand costs with the way to it. */
  const bestM = ({ park, held }: FbModel): string | null => { const m = held && bestPlaceM(park, held); return m === null ? null : money(m) }
  /** The place the star is for, and where the star stands if that is over the place itself; at the window's edge it is a button (edgeMark.ts). On the star he means the place: at the edge no pen was to be seen while he pointed at it (player a of 2026-12-30). */
  let star: { readonly cell: number; readonly over: { readonly x: number; readonly y: number } | null } | null = null
  const mouse = { x: -1, y: -1, /** Over the land, his own or not, and not over a panel. */ land: false }, onMouse = (e: PointerEvent): void => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.land = e.target === canvas }
  for (const kind of ['pointermove', 'pointerdown'] as const) window.addEventListener(kind, onMouse, { capture: true })
  const onStar = (): typeof star => (star && (star.over ? Math.hypot(mouse.x - star.over.x, mouse.y - star.over.y) < STAR_PX : towerEdge.pointed()) ? star : null)
  const drawEdge = (spots: readonly { corner: number; colour: string; icon: string; says?: string }[], side: number): void => {
    const margin = FB_VIEW.towerEdgePixels
    const middles = spots.map((t) => {
      const c = cellCentre(cellOf(Math.min(W - 1, xOf(t.corner) + (side >> 1)), Math.min(H - 1, yOf(t.corner) + (side >> 1))))
      return { ...t, at: scene.pageAt(c.x, c.z) }
    })
    const cx = innerWidth / 2, cy = innerHeight / 2, byNearness = [...middles].sort((a, b) => Math.hypot(a.at.x - cx, a.at.y - cy) - Math.hypot(b.at.x - cx, b.at.y - cy))
    const to = offWindow({ width: innerWidth, height: innerHeight }, byNearness.map((m) => m.at), margin, (p) => covered(p.x, p.y, 0)), far = to && byNearness[0]
    if (far) edgeAt = squareCells(far.corner, side) ?? []
    // On the window and seen from afar it is a few pixels of gold among as many colours ("looking for the gold square took me 6 tries", day-6): its mark stands over it.
    const near = to ? undefined : byNearness[0], small = near && (side * M) / scene.metresPerPixel() < FB_VIEW.goldSmallPixels
    const marked = far || (small ? near : undefined)
    star = marked ? { cell: cellOf(xOf(marked.corner) + (side >> 1), yOf(marked.corner) + (side >> 1)), over: far ? null : { x: marked.at.x, y: marked.at.y - FB_VIEW.goldMarkUp } } : null
    towerEdge.show(far ? { at: far.at, colour: far.colour, icon: far.icon, ...(far.says ? { says: far.says } : {}) } : near && small ? { at: { x: near.at.x, y: near.at.y - FB_VIEW.goldMarkUp }, colour: near.colour, icon: near.icon, over: 'through' } : null, margin, (p) => covered(p.x, p.y, margin / 2))
  }
  /** Pixels round the middle of a star that are the star's. */
  const STAR_PX = 16
  const TOWER_EDGE = 'M-4 7V-3L-6 -3L0 -9L6 -3L4 -3V7Z'
  let towerMoveKey = ''
  /**
   * Round twenty-three: the move the advisor names for a tower, drawn over the plan: the pen's square where it stands,
   * dashed gold (lifted); its square where the move puts it, in the tower's mark, with an arrow from one to the other
   * (a turning arrow when it is turned where it stands); a ring on each platform it completes, the tower's sign on the one
   * that becomes the tower.
   */
  const drawTowerMove = (tm: FbFrame['towerMove']): void => {
    const pt = (x: number, z: number) => scene.toScreen(x, z)
    const square = (c: { x: number; y: number }, side: number) => [pt(c.x * M, c.y * M), pt((c.x + side) * M, c.y * M), pt((c.x + side) * M, (c.y + side) * M), pt(c.x * M, (c.y + side) * M)]
    const from = tm ? square(tm.square.from, tm.square.side) : [], to = tm ? square(tm.square.to, tm.square.side) : []
    const ring = (cell: number) => pt(cellCentre(cell).x, cellCentre(cell).z)
    const rings = tm ? [tm.tower, ...tm.seen].map(ring) : []
    const all = [...from, ...to, ...rings]
    const key = tm && all.every((p) => p !== null) ? `${all.map((p) => `${p!.x | 0},${p!.y | 0}`).join(' ')}:${tm.tag}` : ''
    if (key === towerMoveKey) return
    towerMoveKey = key
    if (!tm || key === '') {
      towerMoveArrow.innerHTML = ''
      return
    }
    const ink = TOWER_MARK_COLOUR[tm.tag]
    const poly = (ps: typeof from) => ps.map((p) => `${p!.x.toFixed(0)},${p!.y.toFixed(0)}`).join(' ')
    const mid = (ps: typeof from) => ({ x: ps.reduce((a, p) => a + p!.x, 0) / ps.length, y: ps.reduce((a, p) => a + p!.y, 0) / ps.length })
    const a = mid(from), b = mid(to)
    let arrow: string
    if (tm.turnOnly) {
      // Round twenty-four (round twenty-three's turning circle read as "turn the camera"): the gate goes round the pen.
      // The arrow runs along the pen's own fence, the short way, from the gate where it stands to where the turn puts
      // it, and a gate is drawn there: the pen turns, not the view.
      const path = gateRound(tm.square.from, tm.square.side, tm.gates.from, tm.gates.to).map((p) => pt(p.x * M, p.y * M))
      if (path.some((p) => p === null)) return
      const ps = path as { x: number; y: number }[]
      const end = ps[ps.length - 1]!, prev = ps[ps.length - 2] ?? ps[0]!
      const angle = (Math.atan2(end.y - prev.y, end.x - prev.x) * 180) / Math.PI
      const line = `M${ps.map((p) => `${p.x.toFixed(0)} ${p.y.toFixed(0)}`).join('L')}`
      const gate = (p: { x: number; y: number }, fill: string) => `<rect x="${(p.x - 9).toFixed(0)}" y="${(p.y - 6).toFixed(0)}" width="18" height="12" rx="2" fill="${fill}" stroke="#123849" stroke-width="2.5"/>`
      arrow = gate(ps[0]!, '#ffb92899') +
        `<path d="${line}" fill="none" stroke="#123849" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="${line}" fill="none" stroke="${ink}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="M-2 -11L16 0L-2 11Z" fill="${ink}" stroke="#123849" stroke-width="2.5" transform="translate(${end.x.toFixed(0)} ${end.y.toFixed(0)}) rotate(${angle.toFixed(0)})"/>` +
        gate(end, ink)
    } else {
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
      const ux = (b.x - a.x) / len, uy = (b.y - a.y) / len, end = { x: b.x - ux * 14, y: b.y - uy * 14 }
      const angle = (Math.atan2(uy, ux) * 180) / Math.PI
      const line = `M${a.x.toFixed(0)} ${a.y.toFixed(0)}L${end.x.toFixed(0)} ${end.y.toFixed(0)}`
      arrow = `<path d="${line}" stroke="#123849" stroke-width="7" stroke-linecap="round"/><path d="${line}" stroke="${ink}" stroke-width="4" stroke-dasharray="10 7" stroke-linecap="round"/>` +
        `<path d="M0 -11L18 0L0 11Z" fill="${ink}" stroke="#123849" stroke-width="2.5" transform="translate(${end.x.toFixed(0)} ${end.y.toFixed(0)}) rotate(${angle.toFixed(0)})"/>`
    }
    const [t, ...seen] = rings
    towerMoveArrow.innerHTML =
      `<polygon points="${poly(from)}" fill="#ffb92833" stroke="#ffb928" stroke-width="3" stroke-dasharray="8 6"/>` +
      (tm.turnOnly ? '' : `<polygon points="${poly(to)}" fill="${ink}44" stroke="#123849" stroke-width="7"/><polygon points="${poly(to)}" fill="none" stroke="${ink}" stroke-width="3.5"/>`) +
      arrow +
      seen.map((p) => `<ellipse cx="${p!.x.toFixed(0)}" cy="${p!.y.toFixed(0)}" rx="13" ry="8" fill="none" stroke="#123849" stroke-width="6"/><ellipse cx="${p!.x.toFixed(0)}" cy="${p!.y.toFixed(0)}" rx="13" ry="8" fill="none" stroke="${ink}" stroke-width="3"/>`).join('') +
      `<ellipse cx="${t!.x.toFixed(0)}" cy="${t!.y.toFixed(0)}" rx="13" ry="8" fill="${ink}" stroke="#123849" stroke-width="3"/>` +
      `<g transform="translate(${t!.x.toFixed(0)} ${(t!.y - 24).toFixed(0)})"><circle r="12" fill="${ink}" stroke="#123849" stroke-width="2.5"/><path d="M-4 7V-3L-6 -3L0 -9L6 -3L4 -3V7Z" fill="#123849"/></g>`
  }
  const handObject = (park: FbPark, h: HandFrame | null, mpp: number): Object3D | null => {
    // A part of the Ice Age where it fits wants no ticket: it brings no guests, and the hand must not say
    // what the click would bring (core: never show from the preview that a click is the cut).
    if (!h || (h.held.kind === 'stake' && h.preview.ok)) {
      handShown?.dispose()
      handShown = null
      return null
    }
    const pr = h.preview
    const part = h.held.kind === 'part' ? h.held.part : null
    const isPen = part ? part.type === 'pen' : penById(park, (h.held as { id: number }).id) !== undefined
    const species = part?.type === 'pen' ? part.species : h.held.kind === 'moving' ? penById(park, h.held.id)?.species : undefined
    const front = isPen && species ? penEnds({ id: -1, species, corner: h.corner, turn: h.turn, fence: 'wire', name: '' }).front : -1
    // The ticket stands at the first cell of the part, its front first, that no panel covers and the window
    // does not cut (round sixteen, frame 18: 'NEED…' cut off under the cash; seventeen: a gallimimus's stars
    // and guests past the window's right edge).
    const cells = [...(front >= 0 ? [front] : []), ...(squareCells(h.corner, h.side) ?? [h.corner])]
    const clear = (c: number): boolean => {
      const w = cellCentre(c)
      const at = scene.toScreen(w.x, w.z, 2.83)
      const pad = FB_VIEW.ticketClearPixels
      return at !== null && at.x >= pad && at.y >= pad && at.x <= innerWidth - pad && at.y <= innerHeight - pad && !covered(at.x, at.y, pad)
    }
    const spotCell = cells.find(clear) ?? cells[0]!
    const key = `${JSON.stringify(h.held)}:${h.corner}:${h.turn}:${park.nextId}:${park.cashM}:${mpp.toFixed(3)}:${spotCell}`
    if (handShown?.key === key) return handShown.root
    handShown?.dispose()
    const spot = { ...cellCentre(spotCell), y: 2.83 }
    let placement: Placement
    /** A click that would shut the park: its red ticket at the place the shut is (stranger R, f146). */
    let shut: Placement | null = null
    if (!pr.ok) placement = { spot, reason: ticketOf(pr.refusal) }
    else {
      const after = pr.after
      const path = routeOf(pr.laid.path, after.pathParent, 0.2)
      const lane = routeOf(pr.laid.lane, after.laneParent, 0.2), dug = pr.laid.tunnel?.length ? routeOf(pr.laid.tunnel, after.below!, 0.2) : null, ring = pr.laid.round?.length ? pr.laid.round.map((c) => ({ ...cellCentre(c), y: 0.2 })) : null
      const fed = pr.feeds.map((id) => penById(after, id)).filter((p) => p !== undefined).map((p) => ({ x: (xOf(p.corner) + sideOf(p) / 2) * M, z: (yOf(p.corner) + sideOf(p) / 2) * M, y: 3 }))
      // The red lines (04 3.8): from the held pen's spot to each works that spoils it, and from held works to each
      // standing pen's front it would spoil (the third star it costs).
      // From the first lanes on, before the star for it comes.
      const early = !mindsWorks(park), mine = h.held.kind === 'moving' ? h.held.id : park.nextId
      const fronts = (early ? viewsLost(park, after) : viewsSpoiled(park, pr, h.held.kind === 'moving' ? h.held.id : null)).map((id) => penById(after, id) ?? penById(park, id)).filter((p) => p !== undefined).map((p) => penEnds(p).front).filter((c) => c >= 0)
      const spoils = hasKeepers(park) ? [...(early ? worksBy(after).get(mine) ?? [] : pr.spoiledBy), ...fronts].map((c) => ({ ...cellCentre(c), y: 3 })) : []
      const gain = shownGain(park, pr)

      if (gain.ticket) {
        const where = shutOf(after)?.cells ?? []
        const near = (c: number) => Math.hypot(xOf(c) - xOf(spotCell), yOf(c) - yOf(spotCell))
        // On the unguarded place nearest the ghost, but clear of the ghost's own ticket.
        const byNear = [...where].sort((a, b) => near(a) - near(b))
        const at = byNear.find((c) => near(c) >= FB_VIEW.shutTicketCells && clear(c)) ?? byNear.find(clear) ?? where[0]
        if (at !== undefined) shut = { spot: { ...cellCentre(at), y: 2.83 }, reason: gain.ticket }
      }
      const guests = runningPart ? Math.round(runningPart.gain(park, pr.after)) : gain.guests, on: Ticket[] = [{ at: spot, text: `+${guests}`, stars: true }]
      /** A way with its price, clear of the tickets that are there. */
      const priced = (cells: readonly Spot[], text: string): { cells: readonly Spot[]; price: string; ticket: Spot } => { const ticket = ticketAt(cells, text, on, (p) => scene.toScreen(p.x, p.z, p.y)); on.push({ at: ticket, text }); return { cells, price: text, ticket } }
      placement = {
        spot,
        stars: (pr.stars ?? undefined) as Stars,
        guests,
        seen: fed,
        spoils,
        ...(path ?? ring ? { path: { ...priced(path ?? ring!, `${LAYS_NAME.path} ${money(pr.laid.pathM + (pr.laid.roundM ?? 0))}`), cells: [...(path ?? []), ...(ring ?? [])] } } : {}),
        ...(lane ?? dug ? { lane: { ...priced((lane ?? dug)!, `${WAY_NAMES[lane ? 'back' : 'tunnel']} ${money(lane ? pr.laid.laneM : pr.laid.tunnelM!)}`), below: !lane } } : {}),
      }
    }
    const made = handPreview(placement, mpp, false)
    const also = shut ? handPreview(shut, mpp, false) : null
    const root = also ? new Group().add(made.root, also.root) : made.root
    handShown = { key, root, tickets: [...(shut ? ticketsOf(shut) : []), ...ticketsOf(placement)], dispose: () => { made.dispose(); also?.dispose() } }
    return root
  }

  let lit: readonly CellMark[] = []
  let crossedShown: { key: string; root: Object3D; dispose(): void } | null = null
  /** The red crosses of standing pens, as the hand shows them while a pen is moved (R259: four players praised those and could not find them). */
  const crosses = (park: FbPark, pens: readonly number[], mpp: number): Object3D | null => {
    const read = pens.length ? reading(park).pens.filter((p) => pens.includes(p.pen.id) && p.spoiledBy.length > 0) : []
    const key = read.length ? `${mpp.toFixed(3)}:${read.map((p) => `${penEnds(p.pen).front}>${p.spoiledBy.join()}`).join()}` : ''
    if (crossedShown?.key === key) return crossedShown.root
    crossedShown?.dispose()
    crossedShown = null
    if (key === '') return null
    const made = read.map((p) => viewCrosses({ ...cellCentre(penEnds(p.pen).front), y: 2.83 }, p.spoiledBy.map((c) => ({ ...cellCentre(c), y: 3 })), mpp))
    const root = new Group().add(...made.map((x) => x.root))
    crossedShown = { key, root, dispose: () => { for (const x of made) x.dispose() } }
    return root
  }

  // ---------------------------------------------------------------- drawing

  /** What each tile costs with its ways. */
  const least = createLeastKept()
  /** What has no ground on our land, said on its row (D112). A row grows by a line for it, so while the pointer is on the list it stays as it was (R380). */
  const rooms = createRoomWatch(() => performance.now()), noRoom = new Map<string, NoRoom | null>()
  const roomOf = (park: FbPark, part: Part): NoRoom | null => rooms.of(park, part.type === 'pen' ? { pen: part.species } : { house: part.kind })
  /** Over the tray and not in it, where they would lie past its end; nor by the pointer, for what is in the hand goes with that. */
  const drawWays = (m: FbModel): void => {
    const { hand } = m.frame, boxes = m.held ? [...overlay.querySelectorAll<HTMLElement>('.ways-at:not([hidden]),.dp-edge:not([hidden]):not(.through)')].map((e) => e.getBoundingClientRect()) : []
    heldAt = heldOver(heldAt, m.held, mouse, mouse.land, boxes, clock)
    plates = (platesAt = zooPlates(platesAt, m.park, m.held, heldAt?.going ? null : hand))?.plates ?? []
    waysAt.el.hidden = m.phase.kind !== 'build' || !plates.length
    if (!waysAt.el.hidden) waysAt.set(platesHtml(plates, 'data-action', KEY.way))
  }
  const drawPalette = (m: FbModel) => {
    drawWays(m)
    const f = m.frame
    shownTiles = f.palette
    const held = heldId(m.held)
    const building = m.phase.kind === 'build'
    pal.el.hidden = !building
    const shelves = m.running.shelves ?? []
    openTab = tabOpen(shelves, m.running.tab ?? 'animals')
    const row = tabRow(shelves, openTab, f.palette.some((t) => t.hinted))
    const shelf = shelves.find((s) => s.tab === openTab)
    if (shelf) {
      pal.el.classList.remove('many')
      pal.set(`${row}<div class="dp-tiles${shelf.small ? ' small' : ''}">${shelfTiles(shelf)}</div>${shelf.under ? `<div class="under">${shelf.under}</div>` : ''}`)
      return
    }
    // A part the purse does not reach yet fills as the money comes in: something to watch while saving
    // (39 s at the fastest speed with every button grey, play-run-2). It is taken in hand all the same: what it would bring is seen before it is paid for (day-3).
    if (!pal.el.matches(':hover')) for (const t of f.palette) noRoom.set(t.id, roomOf(m.park, t.part))
    rooms.step()
    // What each costs with its ways, at the least (the fifth jobs, 2026-12-30: "Stegosaurus $8.0M", and at its place $13.0M).
    const leastOf = new Map(f.palette.map((t) => [t.id, noRoom.get(t.id) ? null : least.of(t.id, [m.park.kind, m.park.pens, m.park.buildings, m.park.plots, m.park.decor], t.priceM, () => placesOf(m.park, t.id))]))
    least.step()
    // Where none of the animals fits it is said once, over them, and their rows are only grey.
    const animals = f.palette.filter((t) => t.part.type === 'pen'), without = animals.flatMap((t) => { const no = noRoom.get(t.id); return no ? [{ what: t.name.toLowerCase(), no }] : [] }), none = animals.length > 1 && without.length === animals.length
    const wholeM = (t: PaletteTile): number => leastOf.get(t.id) ?? t.priceM, costs = (t: PaletteTile): string => ((least_) => (least_ === null ? money(t.priceM) : least_ === undefined ? notYet(FROM(money(t.priceM))) : FROM(money(least_))))(leastOf.get(t.id)), filled = (t: PaletteTile): string => (wholeM(t) <= m.running.cashM + 1e-9 ? '' : ` style="--has:${Math.floor((Math.max(0, m.running.cashM) / wholeM(t)) * 50) * 2}%"`)
    // Like for like: "$14.0M" struck out, the animal alone, stood beside "from $17.2M" with its ways, and nobody bought the half price (2027-01-02).
    const tiles = f.palette.map((t) =>
      `<button class="dp-tile${t.id === held ? ' on' : ''}${t.hinted && t.id !== held ? ' wanted' : ''}${filled(t) ? ' saving' : ''}${none && t.part.type === 'pen' ? ' roomless' : ''}"${filled(t)} ${dear(wholeM(t), m.running.cashM)} data-action="hold" data-id="${t.id}" ${t.part.type === 'building' && t.part.kind === 'yard' && !noRoom.get(t.id) ? `data-tip="${esc(YARD_DOES)}" ` : ''}data-sort="${t.part.type === 'pen' ? 'pen' : 'house'}" title="${esc(((no) => (no ? NO_ROOM_FOR.says(t.name.toLowerCase(), no) : t.part.type === 'pen' ? tileTitle(t.part.species) : t.name))(noRoom.get(t.id)))}">` +
      `${tileIcon(t)}<span class="nm"><b>${esc(t.name)}</b><span class="sub">${t.fullM === null ? `<span class="pr">${costs(t)}</span>` : `<span class="pr half"><s>${money(wholeM(t) + t.fullM - t.priceM)}</s><span>${costs(t)}</span><span>${esc(SALE_TILL)}</span></span>`}</span>${((no) => (no && !(none && t.part.type === 'pen') ? `<i class="no-room${no.how ? '' : ' none'}">${esc(NO_ROOM_FOR.row(no))}</i>` : ''))(noRoom.get(t.id))}</span></button>`).join('')
    // The hand's turn, as a picture: the pen from above, its pale front where the deck and the gate sign go.
    const turn = m.held ? `<button class="turn" data-action="turn" title="${esc(`${BUTTON.turn} (${KEY.turn})`)}"><span class="pic" style="transform:scale(1,.58) rotate(${TURN_DEG[m.turn] + 45}deg)">${TURN_SVG}</span><b>${esc(BUTTON.turn)}</b><kbd>${esc(KEY.turn)}</kbd></button>` : ''
    const ask = m.running.ask ? `<button class="turn ask" data-action="ask"><b>${esc(m.running.ask)}</b>${m.running.ask === OWN_WAY.always ? '' : `<kbd>${esc(KEY.ask)}</kbd>`}</button>` : ''
    // From the licence the palette holds more than a column of full tiles: each goes to one line, so the
    // Turn tile stays on the window (round thirteen's r3 frames: it was cut off under the shelter).
    // The Ice Age project's tile (04 8.3): its next part, never how many are left. While nothing is staked it waits
    // for the project's sentence (the words lane: seed 1's follower saw "Mammoth ground" before the sentence said it).
    const st = f.stake && (!f.stake.first || iceAgeSaid) ? f.stake : null
    pal.el.classList.toggle('many', f.palette.length + (st ? 1 : 0) > FB_VIEW.paletteFullTiles)
    const up = m.running.tower, tower = up ? `<button class="dp-tile${up.on ? ' on' : ''}" ${dear(up.priceM, m.running.cashM)} data-action="tower" data-sort="house" title="${esc(BUTTON.tower)}">${TOWER_ICON}<span class="nm"><b>${esc(BUTTON.tower)}</b><span class="sub">${esc(TOWER_HAND.wants)} <span class="pr">${money(up.priceM)}</span></span></span></button>` : ''
    const stake = st ? `<button class="dp-tile${m.held?.kind === 'stake' ? ' on' : st.first ? ' wanted' : ''}" data-action="stake" ${st.affordable ? '' : st.noRoom ? cannot(STAKE_NO_ROOM) : unpaid(st.priceM)} title="${esc(ICE_AGE_PART)}">${PLOT_SVG}<span class="nm"><b>${esc(ICE_AGE_PART)}</b><span class="sub"><span class="pr">${money(st.priceM)}</span></span></span></button>` : ''
    const ways = waysOf(shelves.find((s) => s.tab === 'garden'))
    pal.set(`${row}${none ? `<div class="none-fits">${esc(NO_ROOM_FOR.none(without))}</div>` : ''}<div class="dp-tiles">${ways ? shelfTiles(ways, 'house') : ''}${tiles}${tower}${stake}</div>${turn}${ask}`)
  }

  /** The card's move, with what it costs at the least. */
  const moveButton = ({ park }: FbModel, id: number): string => ((m) =>
    `<button data-action="move" data-id="${id}" style="margin-left:auto">&#10021; ${esc(BUTTON.moveSure)} ${m === undefined ? notYet(FROM(money(MOVE.priceM))) : FROM(money(m ?? MOVE.priceM))}</button>`)(least.of(`move:${id}`, [park.kind, park.pens, park.buildings, park.plots, park.decor], MOVE.priceM, () => placesOf(park, { moving: id })))

  /** A building's card: its name, its move, and for a station from the tyrannosaur's round the armoury (s.11). An animal's is the zoo's own (src/game/running/animalCard.ts). */
  const drawCard = (m: FbModel) => {
    const b = m.inspecting === null ? undefined : buildingById(m.park, m.inspecting)
    card.el.hidden = !b || m.phase.kind !== 'build'
    if (!b || card.el.hidden) return
    const name = PART_NAME[b.kind as keyof typeof PART_NAME] ?? b.kind
    const armoury = b.kind === 'station' && m.park.round >= SECTIONS.s11.round
    const price = (b.armoury ? 0 : ARMOURY.certifyM) + Math.max(0, weaponsNeeded(m.park) - weaponsHeld(m.park)) * ARMOURY.weaponM
    const feeds = yardFeeds(m.park, b.id) ?? YARD_DOES
    const key = `b:${b.id}:${b.kind === 'yard' ? feeds : ''}:${b.armoury}:${b.weapons}:${price}:${armoury}:${least.of(`move:${b.id}`, [m.park.kind, m.park.pens, m.park.buildings, m.park.plots, m.park.decor], MOVE.priceM, () => placesOf(m.park, { moving: b.id }))}:${certifySure === b.id}`
    if (card.el.dataset.key !== key) {
      card.el.dataset.key = key
      card.set(`<div class="row">${b.kind === 'station' ? glyph({ tool: 'station' }) ?? '' : glyph({ tool: 'building', building: b.kind === 'control' ? 'bunker' : b.kind === 'shelter' ? 'strongpoint' : b.kind === 'yard' ? 'yard' : 'lab' }) ?? ''}<b>${esc(name)}${b.armoury ? ` · ${esc(ARMOURY_WORD)}${b.weapons > 0 ? ` ${b.weapons}` : ''}` : ''}</b><button class="x ghost" data-action="x" aria-label="Close">&#10005;</button></div>${b.kind === 'yard' ? `<div>${esc(feeds)}</div>` : ''}` +
        `<div class="row">${armoury && (!b.armoury || price > 0) ? `<button data-action="certify" data-id="${b.id}" class="${certifySure === b.id ? 'sure' : ''}">${esc(certifySure === b.id ? BUTTON.certifySure : BUTTON.certify)} ${money(price)}</button>` : ''}${moveButton(m, b.id)}</div>`)
    }
    const at = scene.toScreen((xOf(b.corner) + 2) * M, yOf(b.corner) * M) ?? { x: innerWidth / 2, y: innerHeight / 2 }
    card.el.style.left = px(Math.min(innerWidth - 216 * words(), Math.max(8, at.x + 8)))
    card.el.style.top = px(Math.min(innerHeight - 120 * words(), Math.max(topRoom(), at.y - 40)))
  }

  // Each gate sign's name is a button over the board (R111: players may name their animals):
  // one click opens its card with the name ready to type over.
  const names: HTMLButtonElement[] = []
  /** What mends a lack. Where hedges can be had (the running zoo, R299) and one would do, the crossed eye is met with it, not with a pen moved. */
  const lackSays = (park: FbPark, lack: Exclude<Lack, null>, pen: number, name: string): string => {
    const by = lack === 'eye' && runningPart?.shelves?.some((s) => s.tab === 'garden') ? betweenFor(park, pen) : null
    return by ? HEDGE_FIRST(name, by.kind, by.n) : LACK_FIRST[lack](name, lack !== 'bowl' || yardToFeed(park, pen) !== null)
  }
  const quietNow = createQuiet()
  /** The gate boards the last frame placed, for signs(). */
  let lastBoards: readonly EntityView[] = []
  /** Each of them, and where it is drawn on the page. */
  const boardsOf = (of: 'prop.sign.gate' | 'platform.tower'): readonly PenSign[] => {
    const drawnBoards = scene.boards().filter((d) => d.asset === of)
    return lastBoards.filter((e) => e.asset === of).flatMap((e) => {
      const d = drawnBoards.find((b) => Math.abs(b.x - e.at.x) < 0.5 && Math.abs(b.z - e.at.z) < 0.5)
      return d ? [{ pen: Number(e.key.split(':')[1]), left: d.left, top: d.top, width: d.width, height: d.height }] : []
    })
  }
  const daysChips: HTMLElement[] = []
  const drawNames = (m: FbModel, entities: readonly EntityView[]) => {
    const on = m.phase.kind === 'build' && m.held === null && !m.running.garden
    const mpp = scene.metresPerPixel()
    const boards = on ? entities.filter((e) => e.asset === 'prop.sign.gate') : []
    // Each board as the last frame drew it, grown with the view and lifted clear of the others (stranger L
    // clicked Rook's board and nothing came; the target stood at the board's true size, at its foot).
    const drawnBoards = on ? scene.boards().filter((d) => d.asset === 'prop.sign.gate') : []
    const drawnOf = (e: EntityView) => drawnBoards.find((d) => Math.abs(d.x - e.at.x) < 0.5 && Math.abs(d.z - e.at.z) < 0.5)
    while (names.length < boards.length) {
      const b = document.createElement('button')
      b.className = 'fb-name'
      b.dataset.action = 'name'
      // A badge always answers on hover: the advisor says its rule, as the tooltip does (stranger R: Juniper's
      // bowl was explained by the advisor and Rook's eye and Ember's badge by nothing; tooltips never showed for him).
      b.addEventListener('pointerenter', () => {
        if (b.dataset.lack) advisor.react(b.dataset.lack, FB_VIEW.reactSeconds)
      })
      onLand.append(b)
      names.push(b)
    }
    names.forEach((el, i) => {
      const e = boards[i]
      const at = e ? scene.toScreen(e.at.x, e.at.z, e.at.y + (signSize[1] * e.scale) / 2) : null
      // A sign too small to aim at still takes a click, on a button the least size one can aim at (stranger I,
      // 118, 119: two clicks on Sorrel's sign did nothing at a wide zoom, the button hidden there).
      const w = Math.max(FB_VIEW.nameMinPixels, (signSize[0] * (e?.scale ?? 1)) / mpp), h = Math.max(FB_VIEW.nameMinPixels, (signSize[1] * (e?.scale ?? 1)) / mpp)
      el.hidden = !e || !at
      if (el.hidden || !e || !at) return
      const d = drawnOf(e)
      const pen = e.key.split(':')[1]!
      // A sign explains itself on hover: its name, and its plate's rule (stranger N: "Hovering the eye explained nothing").
      const sign = m.frame.signs.find((x) => String(x.pen) === pen)
      const down = sign !== undefined && m.park.broken.includes(sign.pen)
      const title = !sign ? '' : down ? HAMMER_SAYS(sign.name, m.frame.mends.find((r) => r.pen === sign.pen)?.days ?? null, reading(m.park).pens.find((p) => p.pen.id === sign.pen)?.seen === true) : (sign.stars < 3 ? m.running.why?.(sign.pen) : null) ?? (sign.lack ? lackSays(m.park, sign.lack, sign.pen, sign.name) : sign.name)
      if (el.dataset.pen !== pen || el.title !== title) {
        el.dataset.pen = pen
        el.title = title
        el.dataset.lack = sign?.lack || down ? title : ''
        el.setAttribute('aria-label', `${sign?.name ?? ''}`)
      }
      // The badge hangs at the board's right end: the button reaches over it, a board's height more.
      const box = d ? { left: d.left, top: d.top, width: Math.max(w, d.width) + (sign?.lack ? d.height : 0), height: Math.max(FB_VIEW.nameMinPixels, d.height) } : { left: at.x - w / 2, top: at.y - h / 2, width: w, height: h }
      el.style.left = px(box.left)
      el.style.top = px(box.top)
      el.style.width = px(box.width)
      el.style.height = px(box.height)
    })
    // R136: the days until each broken pen's turn, on its board's hammer (the board's left end) as drawn now.
    const turns = new Map(m.frame.mends.filter((r) => r.days !== null).map((r) => [r.pen, r.days!]))
    let k = 0
    for (const e of boards) {
      const pen = Number(e.key.split(':')[1])
      const d = turns.get(pen)
      const box = d === undefined ? undefined : drawnOf(e)
      if (d === undefined || !box) continue
      const chip = daysChips[k] ?? onLand.appendChild(Object.assign(document.createElement('b'), { className: 'fb-days' }))
      daysChips[k++] = chip
      chip.hidden = false
      chip.textContent = String(d)
      chip.style.left = px(box.left + box.height * FB_VIEW.daysAlong)
      chip.style.top = px(box.top)
      chip.style.fontSize = px(Math.max(FB_VIEW.lostMinPixels * words(), box.height * FB_VIEW.lostOfBoard))
    }
    for (; k < daysChips.length; k++) daysChips[k]!.hidden = true
    // R137: the lost's sign the size of the boards as drawn now, so it reads at every zoom.
    boardHeight = drawnBoards.length ? drawnBoards.map((d) => d.height).sort((a, b) => a - b)[drawnBoards.length >> 1]! : boardHeight
  }
  let boardHeight = 0

  // R137: each building the night named someone at carries the lost's sign over its half-mast flag; a click
  // gives each name with where they stood, the night card's own words (lostLines).
  const lostSigns: HTMLButtonElement[] = []
  const groundSigns: HTMLDivElement[] = []
  let lostShown: number | null = null
  const lostCard = createPanel(overlay, 'fb-card', (action) => {
    if (action === 'x') lostShown = null
  })
  const drawLost = (m: FbModel) => {
    const shown = m.phase.kind === 'build' && m.held === null
    const at = shown ? [...new Set(m.park.fallen.map((f) => f.building))] : []
    while (lostSigns.length < at.length) {
      const b = document.createElement('button')
      b.className = 'fb-lost'
      b.dataset.action = 'lost'
      onLand.append(b)
      lostSigns.push(b)
    }
    const flagTop = (id: number) => {
      const b = buildingById(m.park, id)
      const drawn = b ? buildingEntities(b) : []
      const flag = drawn.length === 1 ? memorialPieces(drawn[0]!, ['']).find((e) => e.asset === 'prop.half-mast') : undefined
      const spec = assetSpec('prop.half-mast').size
      return flag ? scene.toScreen(flag.at.x, flag.at.z, flag.at.y + spec[1]) : null
    }
    lostSigns.forEach((el, i) => {
      const id = at[i]
      const top = id === undefined ? null : flagTop(id)
      el.hidden = id === undefined || top === null
      if (el.hidden || id === undefined || !top) return
      const names = m.park.fallen.filter((f) => f.building === id).map((f) => f.name)
      const key = `${id}:${names.join()}`
      if (el.dataset.key !== key) {
        el.dataset.key = key
        el.dataset.id = String(id)
        el.innerHTML = `${RIBBON_SVG}<span>${esc(names.join(' · '))}</span>`
        el.setAttribute('aria-label', names.join(', '))
      }
      el.style.left = px(top.x)
      el.style.top = px(top.y)
      el.style.fontSize = px(Math.max(FB_VIEW.lostMinPixels * words(), boardHeight * FB_VIEW.lostOfBoard))
      // Never over a panel (the seventeenth play: three names across the top strip's line).
      el.hidden = covered(top.x, top.y - tall(el) / 2, wide(el) / 2)
    })
    // Core round nine's open grounds (the test parks'): one board at each gate, its name and head, the hammer while broken.
    const grounds = shown ? m.park.grounds.filter((g) => !g.empty) : []
    while (groundSigns.length < grounds.length) groundSigns.push(onLand.appendChild(Object.assign(document.createElement('div'), { className: 'fb-lost herd' })))
    groundSigns.forEach((el, i) => {
      const g = grounds[i]
      const inside = g ? [g.front - W, g.front + W, g.front - 1, g.front + 1].find((c) => g.cells.includes(c)) : undefined
      const top = g && inside !== undefined
        ? scene.toScreen((xOf(g.front) + xOf(inside) + 1) / 2 * M, (yOf(g.front) + yOf(inside) + 1) / 2 * M, assetSpec('gate.pen').size[1])
        : null
      el.hidden = !g || !top
      if (!g || !top) return
      const broken = m.park.broken.includes(g.id)
      const key = `${g.name}:${g.head}:${broken}`
      if (el.dataset.key !== key) {
        el.dataset.key = key
        el.innerHTML = `${broken ? HAMMER_SVG : ''}<span>${esc(g.name)}</span><b>${g.head}</b>`
        el.setAttribute('aria-label', `${g.name}, ${g.head}${broken ? `, ${BROKEN_LABEL}` : ''}`)
      }
      el.style.left = px(top.x)
      el.style.top = px(top.y)
      el.style.fontSize = px(Math.max(FB_VIEW.lostMinPixels * words(), boardHeight * FB_VIEW.lostOfBoard))
      // Never over a panel (the seventeenth play: the hunting ground's board lay across the palette's raptor).
      el.hidden = covered(top.x, top.y - tall(el) / 2, wide(el) / 2)
    })
    if (lostShown !== null && (!shown || m.inspecting !== null)) lostShown = null
    lostCard.el.hidden = lostShown === null
    if (lostShown === null) return
    const key = `lost:${lostShown}:${m.park.fallen.length}`
    if (lostCard.el.dataset.key !== key) {
      lostCard.el.dataset.key = key
      const lines = lostLines(m.park).filter((_, i) => m.park.fallen[i]!.building === lostShown)
      lostCard.set(`<div class="row"><span style="width:26px;height:26px;display:inline-flex;color:#231d32">${RIBBON_SVG}</span><button class="x ghost" data-action="x" aria-label="Close">&#10005;</button></div>` +
        lines.map((l) => `<div class="row lost">${esc(l)}</div>`).join(''))
    }
    const top = flagTop(lostShown)
    lostCard.el.style.left = px(Math.min(innerWidth - 216 * words(), Math.max(8, (top?.x ?? innerWidth / 2) + 12)))
    lostCard.el.style.top = px(Math.min(innerHeight - 140 * words(), Math.max(70, (top?.y ?? innerHeight / 2) - 10)))
  }
  // R148: the land for sale: a click on its sign (art/zoo's SALE board, the price over it) buys it, or the board
  // says in three words why not.
  const saleButton = onLand.appendChild(Object.assign(document.createElement('button'), { className: 'fb-sale' }))
  saleButton.dataset.action = 'buy'
  saleButton.hidden = true
  /** `asks`: the sign was clicked, and the strip it means is gold until it is bought or something else is clicked. */
  let sale: { sign: NonNullable<ReturnType<typeof saleSign>>; until: number; ticket: string | null; asks: boolean } | null = null
  const saleSize = assetSpec('prop.sign.sale').size
  const drawSale = (m: FbModel) => {
    const sign = m.phase.kind === 'build' && m.held === null && !m.running.garden ? saleSign(m.park) : null
    sale = sign ? { sign, until: sale?.until ?? 0, ticket: sale?.ticket ?? null, asks: sale?.asks === true && sale.sign.x === sign.x } : null
    const foot = sign ? scene.toScreen((sign.x + sign.columns / 2) * M, (H / 2) * M, 0) : null
    const top = sign ? scene.toScreen((sign.x + sign.columns / 2) * M, (H / 2) * M, saleSize[1]) : null
    saleButton.hidden = !sale || !foot || !top
    if (!sale || !foot || !top) return
    const ticket = clock < sale.until ? sale.ticket : null
    const label = ticket ?? (sale.asks ? landSays(m.park) : money(sale.sign.priceM))
    if (saleButton.dataset.label !== label) {
      saleButton.dataset.label = label
      saleButton.innerHTML = `<b${sale.asks && !ticket ? ' class="asks"' : ''}>${esc(label)}${sale.asks && !ticket ? `<i data-yes>${LAND_YES} ${money(sale.sign.priceM)}</i>` : ''}</b>`
      saleButton.classList.toggle('no', ticket !== null)
      saleButton.setAttribute('aria-label', `${BUTTON.buy} ${money(sale.sign.priceM)}`)
    }
    // The board as the last frame drew it (seated and grown with the view), else its true size at its foot.
    const d = scene.boards().find((b) => b.asset === 'prop.sign.sale')
    const w = Math.max(FB_VIEW.nameMinPixels, d?.width ?? saleSize[0] / scene.metresPerPixel())
    const h = Math.max(FB_VIEW.nameMinPixels, d?.height ?? foot.y - top.y)
    const left = d ? d.left : foot.x - w / 2, upper = d ? d.top : foot.y - h
    saleButton.style.left = px(left)
    saleButton.style.top = px(upper)
    saleButton.style.width = px(w)
    saleButton.style.height = px(h)
    saleButton.hidden = covered(left + w / 2, upper + h / 2, w / 2)
    if (!saleButton.hidden) { signs.fixed({ left, top: upper, right: left + w, bottom: upper + h }); signs.fixed(saleButton.querySelector('b')!.getBoundingClientRect()) }
    // What it says stays on the page: at the window's edge the end of each line had been cut.
    const says = sale.asks ? saleButton.querySelector<HTMLElement>('b.asks') : null
    if (says) { const half = wide(says) / 2, mid = left + w / 2; says.style.left = px(w / 2 + Math.min(0, innerWidth - 8 - mid - half) + Math.max(0, 8 - mid + half)) }
  }
  const onName = (e: MouseEvent) => {
    const t = e.target instanceof Element ? e.target.closest('button') : null
    if (t === saleButton && sale) {
      if (sale.sign.refused !== null) { sale = { ...sale, until: clock + FB_VIEW.saleTicketSeconds, ticket: sale.sign.refused }; on.buy() }
      else if (sale.asks && (e.target as Element).closest('[data-yes]')) { sale = { ...sale, asks: false }; on.buy() }
      else sale = { ...sale, asks: !sale.asks }
    }
    if (t instanceof HTMLButtonElement && t.dataset.action === 'name' && t.dataset.pen) on.nameSign(Number(t.dataset.pen), t.dataset.lack !== '' && e.clientX > t.getBoundingClientRect().right - (1 + BADGE) * t.getBoundingClientRect().height)
    if (t instanceof HTMLButtonElement && t.dataset.action === 'lost' && t.dataset.id) {
      on.closeCard()
      lostShown = Number(t.dataset.id)
    }
  }
  overlay.addEventListener('click', onName)
  /** A press anywhere else is a no. */
  const onElsewhere = (e: PointerEvent): void => { if (sale?.asks && !(e.target instanceof Element && saleButton.contains(e.target))) sale = { ...sale, asks: false } }
  window.addEventListener('pointerdown', onElsewhere, { capture: true })

  // The ground the held thing fits on, and whether it fits turned, worked out once per park, thing and turn.
  const kept = fitsKept()
  const fitsTurned = (m: FbModel): boolean => m.phase.kind === 'build' && m.held !== null && kept.turned(m.park, m.held, m.turn)
  const litNow = (m: FbModel): Lit | null => (m.phase.kind !== 'build' || m.held === null || m.held.kind === 'stake' ? null : litFor(m.park, m.held, m.running.anyWay ? TURNS : [m.turn]))
  const nowhereAt = (m: FbModel): NoRoom | null => (m.held?.kind === 'part' ? roomOf(m.park, m.held.part) : null)
  const fitsNow = (m: FbModel): readonly number[] => { const lit = litNow(m); return lit && m.held && heldPaid(m.park, m.held) ? [...lit.near, ...lit.far] : m.phase.kind !== 'build' || m.held === null ? [] : kept.fits(m.park, m.held, m.turn) }
  /** The ways round the held thing can come to stand under the pointer. */
  const ways = (m: FbModel): readonly Turn[] => (m.running.anyWay ? TURNS : [m.turn])
  /** Seconds the screen has been drawn for: `draw` is given each frame's step, not the time. */
  let clock = 0
  /** R150: each pen's coat as last seen, and when the brush started on it (the clock), for the paint to take a moment. */
  const coatSeen = new Map<number, { coat: Coat | null; over: Coat | null; from: number }>()
  /** Round twenty-one: the brushes at work, by pen, drawn on the page over the animal (drawBrushes). */
  const brushes = new Map<number, HTMLElement>()
  /** The coat each animal wears, by its entity key: the old one until the brush is halfway, then the new. */
  const coatsShown = (park: FbPark): Map<string, Coat> => {
    const out = new Map<string, Coat>()
    for (const p of park.pens) {
      const coat = p.coat !== undefined && isCoat(p.coat) ? p.coat : null
      const was = coatSeen.get(p.id)
      if (!was) coatSeen.set(p.id, { coat, over: null, from: -Infinity })
      else if (was.coat !== coat) coatSeen.set(p.id, { coat, over: was.coat, from: clock })
      const now = coatSeen.get(p.id)!
      const worn = (clock - now.from) / FB_VIEW.paintSeconds < 0.5 ? now.over : now.coat
      if (worn) out.set(`pen:${p.id}:animal`, worn)
    }
    return out
  }
  /**
   * Round twenty-one: a brush in the new coat's ink sweeps across each animal being painted, sized on the page so it
   * is seen at the day's ordinary zoom; the coat goes on halfway (coatsShown).
   */
  const drawBrushes = (entities: readonly EntityView[]): void => {
    for (const [id, seen] of coatSeen) {
      const t = (clock - seen.from) / FB_VIEW.paintSeconds
      const coat = t >= 0 && t < 1 ? seen.coat : null
      const animal = coat ? entities.find((e) => e.key === `pen:${id}:animal`) : undefined
      const at = animal ? scene.toScreen(animal.at.x, animal.at.z, animal.at.y) : null
      let el = brushes.get(id)
      if (!at || !coat) {
        el?.remove()
        brushes.delete(id)
        continue
      }
      if (!el) {
        el = Object.assign(document.createElement('div'), { className: 'fb-brush' })
        el.innerHTML = brushSvg(coatInk[coat])
        onLand.append(el)
        brushes.set(id, el)
      }
      const h = FB_VIEW.brushPixels, sweep = FB_VIEW.brushSweepPixels
      // Two strokes, left to right and back, the bristles at the animal's middle.
      const x = at.x + sweep * Math.cos(Math.PI * 2 * t + Math.PI)
      el.style.left = px(x - h * 0.2)
      el.style.top = px(at.y - h)
      el.style.transform = `rotate(${(18 * Math.sin(Math.PI * 2 * t)).toFixed(0)}deg)`
      el.style.transformOrigin = `${(h * 0.2).toFixed(0)}px ${h}px`
    }
  }
  let lineShown = ''
  let lastHeld: string | null = null
  /** The place of the last shut park the view was taken to (R146 (2)). */
  let shutShown: string | null = null
  /** The parcel's east edge at the last frame, and the columns that became ours since the last day ran. */
  let lastParcel: number | null = null
  let freshColumns: { from: number; to: number; day: number } | null = null
  const ownerSaid = new Set<OwnerMoment>()
  const lacksSaid = new Set<Exclude<Lack, null>>()
  /** A lack's first time on a sign; `shown`: its line has stood (a line kept off it by another, the owner's, is named again at the next part). */
  let intro: { lack: Exclude<Lack, null>; name: string; pen: number; park: FbPark; from: number; shown: boolean; /** Seconds its line has been up. */ stood: number } | null = null
  const introSays = (i: NonNullable<typeof intro>): string => lackSays(i.park, i.lack, i.pen, i.name)
  /** The pen whose spoiled view his line names for the first time, while it stands there. */
  let spoiltNamed: number | null = null
  let sirenShown: number | null = null, sirenWent = false
  let lanesLaidFor = -1
  let lanesSaidAt = -1
  /** Whether the Ice Age's sentence has stood: the project's palette tile waits for it while nothing is staked. */
  let iceAgeSaid = false
  let landLineUntil = -1
  let offeredBefore: { x: number; columns: number; bought: number } | null = null
  let soldBoard: { x: number; columns: number; until: number } | null = null
  let layingFrom: number | null = null
  let owner: { moment: OwnerMoment; pens: number; day: number; from: number; shown: boolean; times: number; readFor: number } | null = null
  let speaking = false
  const speaksOf = (): ReturnType<FbScreen['speaksOf']> => (speaking && !advisor.reacting() ? owner?.moment ?? null : null)
  /** Seconds his hands have been free: a long line begins where it is not cut off at once. */
  let idle = 0
  /** The park the last frame drew: the owner's moments are arrivals, read against it. */
  let ownerPark: FbPark | null = null
  return {
    draw(m, seconds) {
      clock += seconds
      const f = m.frame
      running = m.running.panels
      runningPart = m.running
      drawPalette(m)
      drawCard(m)
      // The breakout is seen: until the chair turns the view glides to the animal outside its gate, and back after
      // (round twelve's frames: at the far zoom a stranger could miss it, "I still do not know what happened").
      const outPens = m.phase.kind === 'out' ? m.phase.pens : []
      const sirenPen = outPens[0] ?? null
      if (sirenPen !== sirenShown) {
        const at = sirenPen === null ? null : looseAt(m.park, sirenPen)
        // Not from under his hand (D263): then an eye at the window's edge says where it is, for the moment until the chair turns.
        if (at && !m.running.still) { scene.glide(at.x, at.z, FB_VIEW.sirenStep, FB_VIEW.glideSeconds); sirenWent = true }
        else if (sirenWent && !at) { scene.glideBack(FB_VIEW.glideSeconds); sirenWent = false }
        sirenShown = sirenPen
      }

      // The lab's lanes, laid for the pens already standing as the keepers come, are drawn being laid from its
      // door, with the advisor's word for them (stranger G: "a track I did not build").
      let lanes = Infinity
      if (hasKeepers(m.park) && m.park.round <= STAR_ROUND.kept && lanesLaidFor < 0) {
        if (m.phase.kind === 'build') {
          if (layingFrom === null) {
            layingFrom = clock
            const { pens } = reading(m.park), who = (fed: boolean): string[] => pens.filter((p) => p.kept === fed).map((p) => p.pen.name)
            if (pens.length) {
              advisor.react(LANES_LAID(who(true), who(false)), FB_VIEW.reactSeconds)
              lanesSaidAt = clock
            }
          }
          const deepest = Math.max(0, ...laneDepths(m.park))
          lanes = Math.floor((clock - layingFrom) * FB_VIEW.laneCellsPerSecond)
          if (lanes > deepest) {
            lanesLaidFor = m.park.round
            lanes = Infinity
          }
        }
      }
      // R148: the first land for sale, said once, once the lanes' word has had its time when both come as Series
      // A opens (a reaction replaces the one before it: said at once, it took the lanes' word off the screen).
      if (m.phase.kind === 'build' && saleSign(m.park) && !firstSaid.has('land') && (lanesSaidAt < 0 || clock >= lanesSaidAt + FB_VIEW.reactSeconds)) {
        firstSaid.add('land')
        advisor.react(LAND_FIRST, FB_VIEW.reactSeconds * 2)
        landLineUntil = clock + FB_VIEW.reactSeconds * 2
      }
      // The land just bought keeps its board, turned to BOUGHT, a moment (art/zoo's handoff).
      const offered = saleSign(m.park)
      if (offeredBefore && m.park.bought > offeredBefore.bought) {
        soldBoard = { x: offeredBefore.x, columns: offeredBefore.columns, until: clock + FB_VIEW.boughtSeconds }
        // Bought while the advisor still says it is for sale: the line goes with the sign.
        if (clock < landLineUntil) advisor.hush()
      }
      offeredBefore = offered ? { x: offered.x, columns: offered.columns, bought: m.park.bought } : null
      if (soldBoard && clock >= soldBoard.until) soldBoard = null

      // The advisor's one line in the build, the first that applies: the owner's line where R118 (5) puts it;
      // the held part fitting nowhere on our land, with the way out; a lack's first time on a sign, named with
      // its pennant and what mends it, until the next part goes down; else the one need.
      // R146 (2): what shuts the park, and with a station in hand the spots that would reach the red path.
      const shut = m.phase.kind === 'build' ? shutOf(m.park) : null
      const spots = m.phase.kind === 'build' && m.held !== null && shut?.section === 's7' ? ways(m).flatMap((t) => stationSpots(m.park, m.held!, t)) : []
      const moment = ownerMoment(m.park, ownerPark)
      ownerPark = m.park
      if (moment && !ownerSaid.has(moment) && owner?.moment !== moment) owner = { moment, pens: m.park.pens.length, day: m.park.day, from: clock, shown: false, times: 0, readFor: 0 }
      // A spoiled view can be lived with: that line goes once it has stood to be read (day-2 heard of the same two on three days).
      if (intro && (intro.park !== m.park || (intro.lack === 'eye' && intro.stood > FB_VIEW.reactSeconds * 4))) {
        if (intro.shown) lacksSaid.add(intro.lack)
        intro = null
      }
      // After the cut every lack has been met and named: the morning after does not name them again.
      if (!intro && m.phase.kind === 'build' && m.park.attack === null) {
        const first = f.signs.find((x) => x.lack !== null && !lacksSaid.has(x.lack))
        if (first?.lack) intro = { lack: first.lack, name: first.name, pen: first.pen, park: m.park, from: clock, shown: false, stood: 0 }
      }
      if (owner && momentPast(owner.moment, m.park)) { ownerSaid.add(owner.moment); owner = null }
      // It leaves at the first part taken in hand once it has been said (the coordinator, 08:58Z (d): the clone
      // line covered the map while the player worked), and waits while a part is in hand.
      // Said, it goes at the next part, a part in hand, or a day run (seed 1 after core round eleven: `underwhelmed` stood
      // from the headline into the IPO in place of the Ice Age's sentence, no part placed after the tyrannosaur).
      if (owner?.shown && (m.park.pens.length !== owner.pens || m.held !== null || m.inspecting !== null)) {
        // Each is said once: one cut off before a word of it was read waits, and is said whole (day-3 had the viewing platforms three times, word for word; zoo-3 the darts joke four or five).
        if (owner.readFor < FB_VIEW.ownerBegunSeconds && owner.times < 2) owner = { ...owner, shown: false }
        else { ownerSaid.add(owner.moment); owner = null }
      }
      // How long it stands is the bar's to say, which knows whether it is seen (bar/ownLine.ts); it gives way to a card.
      const behindCard = m.inspecting !== null
      idle = m.held === null && !behindCard && m.running.holding !== true ? idle + seconds : 0
      // The eye is named before the owner's raptor line (and a lack before his tower line) that comes with it (the words lane's item 3; stranger N met
      // the eye's rule only after lifting a pen, the raptor line having stood in its place); the raptor line follows a beat later.
      const introFirst = intro !== null && (owner?.moment === 'expect' || owner?.moment === 'tower') && clock - intro.from < FB_VIEW.introBeatSeconds
      const ownerNow = owner && !introFirst && !behindCard && m.held === null && clock - owner.from >= (owner.moment === 'underwhelmed' ? FB_VIEW.ownerBeatSeconds : 0) && (owner.shown || owner.moment === 'clone' || idle >= FB_VIEW.ownerBeatSeconds) ? OWNER_LINES[owner.moment] : null
      // His line is an instruction, under any reaction: when it comes, the reaction goes, or a star earned by the
      // same click stood over it until the next part dropped it unread (first-half-check, seed 1's tyrannosaur
      // after core round eleven: "Biscuit is fed" in place of `underwhelmed`).
      if (ownerNow && owner && !owner.shown) {
        owner = { ...owner, shown: true, times: owner.times + 1, pens: m.park.pens.length, day: m.park.day }
        advisor.hush()
      }
      if (ownerNow && owner && !isStopped()) owner.readFor += seconds
      speaking = ownerNow !== null
      // Nowhere this way round: said only when no other way round fits either (stranger I, 227, 261, 266: "No room
      // for a tyrannosaurus" stood while a spot fitted, turned).
      const nowhere = m.phase.kind === 'build' && m.held !== null && fitsNow(m).length === 0
        // One that has no ground anywhere is not saved for in vain (D112). What it costs and what there is stands on its tile and at the pointer.
        ? (nowhereAt(m) ? NO_ROOM_FOR.says(heldName(m.park, m.held).toLowerCase(), nowhereAt(m)!)
          : !heldPaid(m.park, m.held) ? null
          : fitsTurned(m) ? FITS_TURNED()
          : shortOfCash(m.park, m.held) ? null : FITS_NOWHERE(heldName(m.park, m.held)))
        // R146 (2): a station in hand that fits, but nowhere it would reach the red path.
        : shut?.section === 's7' && spots.length === 0 && heldId(m.held) === 'building.station' ? NO_STATION_SPOT
        : null
      const needPic = m.running?.asked?.bare ? '' : f.need.kind === 'bowl' || f.need.kind === 'eye' || f.need.kind === 'path' ? LACK_SVG[f.need.kind] : f.need.kind === 'section' ? sectionStamp(f.need.section) : f.need.kind === 'mend' ? HAMMER_SVG : ''
      // R128 (3): a broken pen no keeper or no guest reaches is his first need on the morning after, said as a broken pen.
      const need = f.need
      const mending = need.kind === 'bowl' || need.kind === 'path' ? f.signs.find((x) => x.pen === need.pen && x.broken) : undefined
      const isOpen = m.phase.kind === 'build' && m.phase.open === true
      if (isOpen && openAt === null) openAt = { day: m.park.day, staked: m.park.plots.length }
      const isFirst = isOpen && openFirst(m.park, openAt)
      const said: { text: string; pic: string } = m.phase.kind !== 'build' ? { text: '', pic: '' }
        : ownerNow ? { text: ownerNow, pic: '' }
        : nowhere ? { text: nowhere, pic: '' }
        : intro ? { text: introSays(intro), pic: LACK_SVG[intro.lack] }
        // 04 8.1: the project's sentence while nothing is staked, then the advisor's need again.
        : f.stake?.first && m.held === null ? { text: ICE_AGE_LETTER, pic: PLOT_SVG }
        // R138: the open park's first line is the project, until a part is marked or a day runs.
        : isFirst && f.stake && m.held === null ? { text: OPEN_FIRST(ICE_AGE.parts.length - m.park.plots.length), pic: PLOT_SVG }
        // Core (round eight): a part asked and none fits beside the ground, so the mammoths cannot land until it does.
        : f.stake?.noRoom && m.held === null ? { text: STAKE_NO_ROOM, pic: PLOT_SVG }
        : mending ? { text: (need.kind === 'path' ? MEND_PATH : MEND_BOWL)(mending.name), pic: needPic }
        : { text: f.line, pic: needPic }
      if (intro && said.text === introSays(intro)) { intro.shown = true; if (!advisor.reacting()) intro.stood += seconds }
      spoiltNamed = intro?.lack === 'eye' && said.text === introSays(intro) && !advisor.reacting() ? intro.pen : null
      if (said.text === ICE_AGE_LETTER) iceAgeSaid = true
      // His need leads there with a click, once nothing is in hand.
      const leads = said.text === f.line && m.held === null && !!m.running.asked
      askedAt = m.running.asked ?? null
      if (`${leads}${said.text}${said.pic}` !== lineShown) {
        lineShown = `${leads}${said.text}${said.pic}`
        const moment = ownerNow && said.text === ownerNow ? owner?.moment : undefined
        advisor.instruct({ key: said.text, text: said.text, pic: said.pic, go: leads ? () => { if (!askedAt) return; askedAt.there(); if (askedAt.cells.length) glideClear(askedAt.cells) } : null, ...(moment ? { waits: moment === 'clone', close: () => { ownerSaid.add(moment); owner = null } } : {}) })
      }
      advisor.through(m.held !== null || m.running.holding === true, (m.held !== null ? f.suggested : m.running.garden?.marks.flatMap((x) => (x.colour === '#ffb928' ? [x.cell as number] : [])) ?? []).map((c) => { const at = cellCentre(c); return scene.pageAt(at.x, at.z) }), said.text !== f.line)
      // With something in hand a click by a name board is for the ground under it (with a track in hand it opened the card).
      onLand.classList.toggle('hand', m.held !== null || m.running.holding === true)
      onLand.classList.toggle('platforms', speaksOf() === 'tower')
      advisor.frame(seconds)

      // A part taken in hand that fits nowhere in view: a star at the window's edge points to the good spot (drawEdge), and the
      // map stays where he has it. It had gone there by itself, under the hand (R380).
      // R142 (1): the Ice Age's part has no advisor's spot; the view goes to the place nearest the middle of the
      // window where it may be staked, when none is in view clear of the panels (round sixteen: the only one
      // at the opening view lay under the palette).
      const heldNow = m.phase.kind === 'build' ? heldId(m.held) : null
      const stakeAt = m.held?.kind === 'stake' ? iceAge(m.park).corners : []
      if (heldNow !== null && heldNow !== lastHeld && stakeAt.length > 0) {
        const margin = FB_VIEW.spotMarginPixels
        const inView = (c: number): boolean => {
          const w = cellCentre(c)
          const at = scene.toScreen(w.x, w.z)
          return at !== null && at.x >= margin && at.y >= margin && at.x <= innerWidth - margin && at.y <= innerHeight - margin && !covered(at.x, at.y, 0)
        }
        if (!fitsNow(m).some(inView)) {
          const side = f.stake?.side ?? 1
          const fromMiddle = (c: number): number => {
            const w = cellCentre(c + (side >> 1) * (W + 1))
            const at = scene.toScreen(w.x, w.z)
            return at ? Math.hypot(at.x - innerWidth / 2, at.y - innerHeight / 2) : Infinity
          }
          const spot = squareCells(stakeAt.reduce((a, c) => (fromMiddle(c) < fromMiddle(a) ? c : a)), side) ?? []
          if (spot.length > 0) glideClear(spot)
        }
      }
      if (heldNow !== null && f.suggested.length > 0 && fitsNow(m).length > 0 && !firstSaid.has('lit')) {
        firstSaid.add('lit')
        advisor.react(LIT_GROUND, FB_VIEW.reactSeconds)
      }
      // It is about what is in the hand, and goes with it.
      if (heldNow === null && advisor.reaction() === LIT_GROUND) advisor.hush()
      lastHeld = heldNow
      // R146 (2): when a section first shuts the park, the view goes to the place when none of it is in view
      // (stranger N read "0" through three letters and found where only by accident).
      const shutKey = shut && shut.cells.length > 0 && m.phase.kind === 'build' && m.held === null ? `${shut.section}:${shut.cells.join()}` : null
      if (shutKey !== null && shutKey !== shutShown && shut) {
        const margin = FB_VIEW.spotMarginPixels
        const seen = shut.cells.some((c) => {
          const w = cellCentre(c)
          const at = scene.toScreen(w.x, w.z)
          return at !== null && at.x >= margin && at.y >= margin && at.x <= innerWidth - margin && at.y <= innerHeight - margin && !covered(at.x, at.y, 0)
        })
        if (!seen) glideClear(shut.cells)
      }
      if (shutKey !== null) shutShown = shutKey
      const hand = m.phase.kind === 'build' ? f.hand : null
      const skip = hand?.held.kind === 'moving' ? hand.held.id : -1
      // What brings a tunnel shows it, from when it is first held over ground that takes it till the hand is empty or he chooses the other way.
      if (!m.held) digs = pointed = false
      else if (m.frame.hand?.choice?.first) pointed = true
      if (pointed && plates.length) digs = plates.some((p) => p.on && p.is !== 'back')
      const own = outPens.reduce((all, pen) => withLoose(all, m.park, pen), entitiesOf(m.park, skip, lanes)), goes = m.running.walking
      const base = goes ? [...own.flatMap((e) => { const as = goes.moved.get(e.key); return as === undefined ? (goes.aside(e) ? [] : [e]) : as === null ? [] : [{ ...e, ...as }] }), ...goes.more] : own
      const inHand = hand ? hand.held.kind === 'moving' ? hand.held.id : m.park.nextId : -1
      const ghost = hand ? ghostOf(m.park, hand) : []
      const marks: CellMark[] = []
      // The ground beyond the round's parcel is shaded: it opens in a later round (04 5).
      const onSale = saleSign(m.park)
      for (let x = f.parcelMaxX + 1; x < W; x++) for (let y = 0; y < H; y++) if (!onSale || x < onSale.x || x >= onSale.x + onSale.columns) marks.push({ cell: (y * W + x) as never, colour: '#123849', opacity: 0.16 })
      // Columns that just became ours (a near miss's day, a new round) are washed gold until the next day runs:
      // stranger I (298) never found the "2 more columns" the advisor named.
      if (lastParcel !== null && f.parcelMaxX > lastParcel) freshColumns = { from: lastParcel + 1, to: f.parcelMaxX, day: m.park.day }
      if (freshColumns && m.park.day > freshColumns.day) freshColumns = null
      lastParcel = f.parcelMaxX
      // Not under what has been built there since: the wash lay as a pale grid over a new pen's pool (zoo-3).
      // What the sign sells is seen as it is pointed at, before the click (day-3 paid $6M for "the whole field": it was three squares wide).
      if (sale && onSale && (sale.asks || saleButton.matches(':hover'))) for (let x = onSale.x; x < onSale.x + onSale.columns; x++) for (let y = 0; y < H; y++) marks.push({ cell: (y * W + x) as never, colour: '#ffb928', opacity: 0.45 })
      if (freshColumns) for (let x = freshColumns.from;
 x <= freshColumns.to; x++) for (let y = 0; y < H; y++) if (m.park.kind[y * W + x] === KIND.free) marks.push({ cell: (y * W + x) as never, colour: '#ffb928', opacity: FB_VIEW.freshLandOpacity })
      // Every cell where the held part fits, faintly, while it is in hand (round twelve, the coordinator's hand play).
      // Where no keeper would bring it food the ground is dark (R312): how far they walk for this animal, seen before a spot is tried.
      const far = new Set(litNow(m)?.far ?? [])
      for (const c of fitsNow(m)) marks.push(far.has(c) ? { cell: c as never, colour: '#0c3f52', opacity: FB_VIEW.hungryOpacity } : { cell: c as never, colour: '#fff8e0', opacity: FB_VIEW.fitsOpacity })
      // One good spot for the part the advisor names, while it is in hand.
      if (m.phase.kind === 'build') for (const c of f.suggested) marks.push({ cell: c as never, colour: '#ffb928', opacity: FB_VIEW.suggestedOpacity })
      // Round twenty-one: with a pen in hand, the ground where placing it lets a platform become a tower, in the tower's
      // own mark (round twenty: "nothing on the map lights the spots that open a tower"); off screen, its mark at the edge.
      const towerAt = m.phase.kind === 'build' && m.held !== null ? ways(m).flatMap((t) => towerSpots(m.park, m.held!, t)) : []
      const towerSide = hand?.side ?? 2
      for (const t of towerAt) for (const c of squareCells(t.corner, towerSide) ?? []) marks.push({ cell: c as never, colour: TOWER_MARK_COLOUR[t.tag], opacity: FB_VIEW.towerSpotOpacity })
      // Refused by the ground, the nearest that would take it (view/nearFit.ts): what the hand calls white is pointed at too while it is off the window.
      const blocked = hand && !hand.preview.ok && m.held && m.held.kind !== 'stake' && !['cash', 'off-site', 'parcel-closed'].includes(hand.preview.refusal.code) ? { hand, held: m.held } : null
      const white = blocked ? nearFit(m.park, blocked.held, cellOf(xOf(blocked.hand.corner) + (blocked.hand.side >> 1), yOf(blocked.hand.corner) + (blocked.hand.side >> 1)), ways(m))?.cells ?? [] : []
      // What stands there for as long as it is in the hand, whatever he points at on the way to it: "Best place $17.3M" had become the white one as he came over a pen, and the press was that pen's (a newcomer, 2027-01-02).
      drawEdge(edgeOf<Parameters<typeof drawEdge>[0][number]>(towerAt.map((t) => ({ corner: t.corner, colour: TOWER_MARK_COLOUR[t.tag], icon: TOWER_EDGE })), m.held && f.suggested.length ? [{ corner: Math.min(...f.suggested), colour: '#ffb928', icon: GOLD_EDGE, says: BEST_PLACE(bestM(m)) }] : [], white.length ? [{ corner: white[0]!, colour: '#ffffff', icon: FITS_EDGE }] : []), towerAt.length || !f.suggested.length ? towerSide : Math.round(Math.sqrt(f.suggested.length)) || towerSide)
      for (const x of m.running.marks ?? []) marks.push(x as CellMark)
      // Round twenty-three: a move the advisor names for a tower, in pictures: the pen lifted where it stands, its ground
      // where the move puts it, and the platform that becomes the tower with the two it already sees, in the tower's mark.
      const tm = m.phase.kind === 'build' ? f.towerMove : null
      drawTowerMove(tm)
      // The pen the advisor's need is about: its back gate's cell when it is hungry, its front when its view is spoilt.
      if (m.phase.kind === 'build' && f.needPen !== null) {
        const pen = penById(m.park, f.needPen)
        if (pen) {
          const end = f.need.kind === 'bowl' ? penEnds(pen).back : penEnds(pen).front
          if (end >= 0) marks.push({ cell: end as never, colour: '#ffb928', opacity: 0.55 })
        }
      }
      if (hand) for (const c of squareCells(hand.corner, hand.side) ?? []) marks.push({ cell: c as never, colour: hand.preview.ok ? '#7bd389' : '#ed4034', opacity: 0.3 })
      // Every square in its way is red, and the nearest that would take it is white.
      if (blocked) for (const c of blockedUnder(m.park, blocked.held, blocked.hand.corner)) marks.push({ cell: c as never, colour: '#b3261e', opacity: 0.7 })
      for (const c of white) marks.push({ cell: c as never, colour: '#ffffff', opacity: 0.85 })
      // The pen a held pen would touch, washed red under its TOUCHES ticket (stranger I, 087, 090: too close to what?).
      if (hand && !hand.preview.ok && hand.preview.refusal.code === 'touches-pen') {
        const owner = m.park.owner[hand.preview.refusal.cell]
        for (let c = 0; c < m.park.owner.length; c++) if (m.park.owner[c] === owner) marks.push({ cell: c as never, colour: '#ed4034', opacity: 0.3 })
      }
      for (const id of outPens) {
        const pen = penById(m.park, id)
        if (pen) for (const c of squareCells(pen.corner, sideOf(pen)) ?? []) marks.push({ cell: c as never, colour: '#ed4034', opacity: 0.32 })
        // The ground the animal stands on outside, ringed brighter than its pen.
        const at = looseAt(m.park, id)
        const cell = at ? Math.floor(at.z / M) * W + Math.floor(at.x / M) : -1
        if (at && cell >= 0 && cell < W * H) marks.push({ cell: cell as never, colour: '#ed4034', opacity: 0.6 })
      }
      if (m.inspecting !== null && !m.running?.dressing) {
        const pen = penById(m.park, m.inspecting)
        if (pen) for (const c of squareCells(pen.corner, sideOf(pen)) ?? []) marks.push({ cell: c as never, colour: '#ffb928', opacity: 0.22 })
      }
      const room = occupiedGlow(m.park)
      // R146 (2): the place that shuts the park, washed red (s.7's path is lit by the reach below).
      if (shut && shut.section !== 's7') for (const c of shut.cells) marks.push({ cell: c as never, colour: '#ed4034', opacity: 0.45 })
      // With a station in hand, the land where it would reach the red path, gold, before a spot is valid.
      const side = hand?.side ?? 2
      for (const corner of spots) for (const c of squareCells(corner, side) ?? []) marks.push({ cell: c as never, colour: '#ffb928', opacity: 0.4 })
      // s.7's reach (the owner's 500 m, ten cells on the plan's paper): while a station is in hand, s.7 is the
      // need, or s.7 shuts the park, every path cell lit by whether a station stands within it, and each
      // station's ring.
      const showReach = (m.phase.kind === 'build' || shut?.section === 's7') && m.park.round >= SECTIONS.s7.round && (heldId(m.held) === 'building.station' || shut?.section === 's7' || (f.need.kind === 'section' && f.need.section === 's7'))
      const reachPark = showReach && hand?.preview.ok && heldId(m.held) === 'building.station' ? hand.preview.after : m.park
      const coverage = showReach ? coverageOf(reachPark) : null
      // The kit's chips are small at the plan's zoom: each path cell is washed too, blue within a station's
      // reach and red outside it (round thirteen's r3 frames: the cover could not be told from the guests).
      if (coverage) for (const c of coverage) marks.push({ cell: c.cell as never, colour: c.covered ? '#1f7ab8' : '#ed4034', opacity: c.covered ? 0.4 : 0.5 })
      if (showReach) for (const c of stationRings(reachPark)) marks.push({ cell: c as never, colour: '#0b3a6e', opacity: 0.45 })
      // The held station's own reach, round the ghost wherever it stands, valid or not (stranger N, 137: "the
      // ghost shows no reach circle" until a spot is valid).
      if (showReach && hand && !hand.preview.ok && heldId(m.held) === 'building.station') for (const c of ringOf(hand.corner)) marks.push({ cell: c as never, colour: '#0b3a6e', opacity: 0.45 })
      // s.14: a shelter no nearer than 500 m to the control room: its ring, while a shelter is in hand or s.14 is
      // the need (stranger I, 151: "the shelter's 500 m from the control room never shows at all").
      const shelterRing = m.phase.kind === 'build' && m.park.round >= SECTIONS.s14.round && (heldId(m.held) === 'building.shelter' || (f.need.kind === 'section' && f.need.section === 's14'))
      if (shelterRing) for (const c of stationRings(m.park, 'control')) marks.push({ cell: c as never, colour: '#ed4034', opacity: 0.45 })
      const sold = soldBoard ? salePieces(soldBoard.x, 0, soldBoard.columns, H, 'bought') : []
      const drawn = sold.length ? [...base, ...sold] : base
      const at = scene.hover(), over = at === null ? undefined : m.park.pens.find((p) => squareCells(p.corner, sideOf(p))?.includes(at)), named = names.find((n) => !n.hidden && n.matches(':hover'))?.dataset.pen
      const quiet = m.phase.kind === 'build' ? new Map(quietNow(m.park, scene.half(), { piece: m.running.piece?.id ?? null, over: [over?.id, named === undefined ? null : Number(named)], open: m.inspecting, before: () => m.running.piece?.sign, pointer: mouse, now: clock, box: (pen) => { const b = boardsOf('prop.sign.gate').find((s) => s.pen === pen); return b ? { left: b.left, top: b.top, right: b.left + b.width, bottom: b.top + b.height } : null } }).concat(m.park.pens.filter((p) => m.running.goes?.includes(p.id))).map((p) => [p.id, boardHangs(p)])) : new Map<number, Hangs>()
      drawNames(m, quiet.size ? drawn.filter((e) => e.asset !== 'prop.sign.gate' || !quiet.has(Number(e.key.split(':')[1]))) : drawn)
      lastBoards = drawn.filter((e) => e.asset === 'prop.sign.gate' || e.asset === 'platform.tower')
      drawLost(m)
      drawSale(m)
      drawBrushes(drawn)
      scene.frame(seconds, {
        entities: drawn,
        coats: coatsShown(withEmpty(m.park)),
        ghost: m.running.garden ? m.running.garden.ghost : ghost,
        pens: fbPenPlans(m.park),
        marks: (lit = m.running.garden ? [...marks, ...m.running.garden.marks] : marks),
        opening: fbOpening(m.park),
        land: maxXOf(m.park),
        // art/morning2: the opening frames the park in the room beside the palette.
        roomTop: topRoom(),
        quiet: [...quiet.values()],
        meadow: fbMeadow(m.park),
        dressed: true,
        pointing: hand === null && m.phase.kind === 'build' && m.held !== null,
        still: m.running.still === true,
        arriving: m.running.arriving,
        guests: m.guests,
        keepers: m.running.keepers, life: m.running.life, poses: m.running.poses, also: m.running.also, play: m.running.play,
        commandCenters: [{ x: room.x, z: room.z, span: room.span, corner: room.corner as never, occupied: true, watchMetres: 0 }],
        coverage,
        tunnels: { on: m.running.tunnels === true || digs || m.running.garden?.digs !== undefined, all: () => (digs && hand?.preview.ok ? tunnelsWith({ from: m.park, after: hand.preview.after, of: inHand }) : m.running.garden?.digs ? tunnelsWith({ from: m.park, after: m.running.garden.digs, of: -1 }) : tunnelsOf(m.park)) },
        extra: m.running.rings ? m.running.rings : m.phase.kind === 'build' ? handObject(m.park, hand, scene.metresPerPixel()) ?? crosses(m.running.garden?.after ?? m.park, hand ? [] : m.running.garden?.crossed ?? m.running.crossed ?? [], scene.metresPerPixel()) : handObject(m.park, null, 0),
      })
      tickets.frame(handShown?.tickets ?? [])
    },
    hover() { const at = scene.hover() as number | null; return onStar()?.cell ?? at },
    pointer: () => scene.pointer(),
    screenOf: (x, z, y) => scene.toScreen(x, z, y),
    pageOf: (x, z) => scene.pageAt(x, z),
    closeUp: (pen, box, signs) => scene.closeUp(typeof pen === 'number' ? `pen:${pen}:animal` : pen, box, signs),
    half: () => scene.half(),
    nearest: (step) => scene.nearest(step),
    washes: () => lit,
    slid: () => scene.slid(),
    moves: () => scene.moves(),
    middle: () => scene.middle(),
    metresPerPixel: () => scene.metresPerPixel(),
    covered: (x, y) => covered(x, y, 4),
    stayWith: (pen, atOnce) => scene.stayWith(pen === null ? null : `pen:${pen}:animal`, atOnce),
    staysWith: () => { const k = scene.staysWith(); return k === null ? null : Number(k.split(':')[1]) },
    goAlong: (at, step) => scene.goAlong(at, step),
    goesAlong: () => scene.goesAlong(),
    look: (x, z, step = Infinity) => scene.glide(x, z, step, FB_VIEW.glideSeconds),
    shift(dx, dy) {
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return
      // The page's pixels a metre east and a metre south, and with them the ground that is to come to the window's middle.
      const o = scene.pageAt(0, 0), e = scene.pageAt(1, 0), s = scene.pageAt(0, 1), a = e.x - o.x, b = s.x - o.x, c = e.y - o.y, d = s.y - o.y, det = a * d - b * c
      if (Math.abs(det) < 1e-9) return
      const px = innerWidth / 2 - dx - o.x, py = innerHeight / 2 - dy - o.y
      scene.glide((d * px - b * py) / det, (a * py - c * px) / det, Infinity, FB_VIEW.glideSeconds)
    },
    animalAt: (pen) => scene.bodyAt(`pen:${pen}:animal`),
    screenAt(cell) {
      const c = cellCentre(cell)
      return scene.toScreen(c.x, c.z) ?? null
    },
    signs: (of = 'prop.sign.gate') => boardsOf(of),
    lostOpen: () => !lostCard.el.hidden,
    react(text, secs) {
      advisor.react(text, secs)
    },
    reacting: () => advisor.reaction(),
    speaks: () => speaking,
    speaksOf,
    spoilt: () => spoiltNamed,
    dispose() {
      handShown?.dispose()
      crossedShown?.dispose()
      canvas.removeEventListener('contextmenu', onContext)
      window.removeEventListener('keydown', onKey)
      for (const kind of ['pointermove', 'pointerdown'] as const) window.removeEventListener(kind, onMouse, { capture: true })
      overlay.removeEventListener('click', onName)
      window.removeEventListener('pointerdown', onElsewhere, { capture: true })
      onLand.remove()
      lostCard.dispose()
      scene.dispose()
      advisor.dispose()
      for (const p of [pal, card]) p.dispose()
      style.remove()
      unmount()
    },
  }
}

export const signSize = assetSpec('prop.sign.gate').size
