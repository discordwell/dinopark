/**
 * The builder of 04 (front and back) on screen: the park from above (topDownScene.ts) with the few
 * words 04 and the brief allow: the party's top strip, the palette's names, the advisor's one line,
 * a day's one line at its end, and a party's letter when a round opens. Everything else is a picture:
 * the gate sign over each pen (its stars and the one thing it lacks), art/signs' hand before the click
 * (the ghost, the path and lane it would lay with their prices, the stars and the change in guests, or
 * the refusal), the purple glow on the room the player sits in.
 *
 * The screen computes no rule: it draws the frame `fbFrame` makes from the core lane's functions.
 */
import { Group, type Object3D } from 'three'
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView, GuestView } from '../../contract/view.ts'
import { coatInk, gateSign, handPreview, viewCrosses, type Coat, type Placement, type Stars } from '../../assets/looks/brochure/index.ts'
import { mammothIcon } from '../../assets/looks/brochure/ui/mammoth.ts'
import { threatMeter } from '../../assets/looks/brochure/ui/zoo.ts'
import { salePieces } from '../../assets/looks/brochure/parcels.ts'
import { mammothSeal } from '../../assets/looks/brochure/ui/landing.ts'
import { iceAge } from '../../core/frontback/view.ts'
import { parkOpen } from '../../core/frontback/morning.ts'
import { reading } from '../../core/frontback/hand.ts'
import { glyph, icons } from '../../assets/looks/brochure/ui/icons.ts'
import { dater, guestsMark, seal, stationery } from '../../assets/looks/brochure/ui/letters.ts'
import { cream } from '../../assets/looks/brochure/ui/print.ts'
import { FB_VIEW, TOWER_MARK_COLOUR } from '../../core/data/fbLook.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { OWNER_LINES } from '../../core/data/advisor.ts'
import type { Answer, NearMiss, Siren } from '../../core/frontback/day.ts'
import type { Stamp } from '../../core/view/fbFlow.ts'
import { H, W, buildingById, buildingsOf, cellOf, isPath, penById, penEnds, sideOf, squareCells, xOf, yOf, type FbPark, type Turn } from '../../core/frontback/park.ts'
import { STAR_ROUND } from '../../core/frontback/rules.ts'
import type { GateSign } from '../../core/frontback/view.ts'
import type { Lack } from '../../core/frontback/rules.ts'
import { memorialPieces } from '../../assets/looks/brochure/morning.ts'
import { edgeMark } from './edgeMark.ts'
import { buildingEntities, builtEntities, cellCentre, fbBuilt, fbEntities, fbMeadow, fbOpening, fbPenPlans, laneDepths, occupiedGlow, penEntities, plotEntity } from './fbScene.ts'
import { armouryOutOfReachM, gateRound, grantOf, heldPaid, heldPriceM, sectionsOpening, fitsKept, lostLines, openFirst, ownerMoment, repeatKind, saleSign, towerCard, towersOpened, towerSpots, shortOfCash, shownGain, shutOf, stationSpots, viewsSpoiled, tileTitle, type FbFrame, type HandFrame, type Held, type OwnerMoment, type PaletteTile, type Shut } from '../../core/view/fbView.ts'
import { ARMOURY_WORD, BROKEN_LABEL, BUTTON, LANDED_CARD, LAST_NIGHT, MEND_NOW, MENDS_IN, OPEN_FIRST, OPEN_RUN_LEFT, OPEN_STRIP, STAKE_NO_ROOM, ICE_AGE_LETTER, ICE_AGE_PART, LAST_CARD, MEND_BOWL, MEND_PATH, MORNING_LINE, GUESTS_A_DAY, PER_DAY, FITS_CASH, FITS_WAY_CASH, GRANT_LINE, SPENT, FITS_NOWHERE, FITS_TURNED, FORECAST, LACK_FIRST, LACK_LABEL, LAND_FIRST, LANES_LAID, LETTER, NO_STATION_SPOT, PART_NAME, VERDICT_UNDER, LIT_GROUND, REPEAT_KIND, RED_LINE, SHORT_BY, SHUT_LINE, SIREN_FIRST, STAMP, THREAT_FIRST, THREAT_NAME, TOWER_OPENS, animalName, ticketOf } from '../../core/view/fbWords.ts'
import { ACT, ARMOURY, FB_PLAYERS, FB_SPECIES, ICE_AGE, MOVE, ROUNDS, SECTIONS, type PartyId, type SectionId } from '../../core/data/frontBack.ts'
import { uncoveredPath, weaponsHeld, weaponsNeeded } from '../../core/frontback/rules.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { Stage } from '../../gfx/stage.ts'
import { ADVISOR_CSS, createAdvisor } from './advisor.ts'
import { createPanel, esc, money, mountOverlay } from './panels.ts'
import { looseAnimal } from './loose.ts'
import { screenFor } from '../../core/frontback/screen.ts'
import { HEDGE_FIRST } from '../../core/view/gardenWords.ts'
import { SHELF_CSS, shelfTiles, tabOpen, tabRow, type PaletteTab, type Shelf, type ShelfTab } from './shelves.ts'
import { createTopDownScene, type CellMark } from './topDownScene.ts'
import type { Walker } from './crowd.ts'
import type { AnimalPose } from './roam.ts'

const M = CELL_WORLD_METRES

/** What the game asks the screen to show beside the park and the frame. */
export type FbPhase =
  | { readonly kind: 'letter' }
  /** `open`: after the bell, the night behind it: no party asks and no day runs (round fourteen). */
  | { readonly kind: 'build'; readonly open?: boolean }
  | { readonly kind: 'day'; readonly t: number }
  /** `t`: the share of the day run when the siren stopped it (the strip's count stands there). */
  | { readonly kind: 'siren'; readonly siren: Siren; readonly t: number }
  /** Animals out of these pens in the running zoo, before the chair turns: seen, and answered on the control screen (R268). */
  | { readonly kind: 'out'; readonly pens: readonly number[] }
  | { readonly kind: 'verdict'; readonly party: PartyId; readonly stamp: Stamp; readonly late: boolean; readonly nearMiss: NearMiss | null; readonly counted: number; readonly demand: number; readonly byDay: number }
  | { readonly kind: 'end' }
  /** The last card, after the bell on a park whose night is behind it. */
  | { readonly kind: 'last' }
  /** R138 (2): the mammoths' one card when they land. */
  | { readonly kind: 'landed' }

export interface FbModel {
  readonly park: FbPark
  readonly frame: FbFrame
  readonly phase: FbPhase
  /** A pen whose card is open (its name, stars and lack, its move). */
  readonly inspecting: number | null
  /** The day's guests walking in, while a day runs. */
  readonly guests: readonly Walker[]
  /** What is in hand, and which way it is turned, whether or not the pointer is over the site. */
  readonly held: Held | null
  readonly turn: Turn
  /** The pen whose name was just clicked on its sign: its card's name field takes the keys. */
  readonly naming: number | null
  /** The first frames of the morning after: nothing done since the night (round fourteen). */
  readonly morning: boolean
  /** The zoo that runs (src/game/running, R245): the build never stops, and its own panels say the ask, the day and the money. */
  readonly running?: RunningPart
}

/** What the running zoo gives this screen beside the park. */
export interface RunningPart {
  /** Its panels on the page, which a ticket on the land keeps clear of as it does of this screen's own. */
  readonly panels: readonly HTMLElement[]
  /** The keepers on their rounds. */
  readonly keepers: readonly GuestView[]
  /** Seconds of the zoo's life this frame: none while it is paused. */
  readonly life: number
  /** Guests step off the shuttle: the gate is open. */
  readonly arriving: boolean
  /** Guests a day a click would bring, long walks counted (the hand's +N). */
  gain(before: FbPark, after: FbPark): number
  /** Each animal where its own day has it (src/game/running/life.ts). */
  readonly poses: ReadonlyMap<string, AnimalPose>
  /** The purse at this moment; the park's own cash is read again only when it passes a price. */
  readonly cashM: number
  /** Pens whose view is crossed out from their platform to every lane and yard their guests see. */
  readonly crossed: readonly number[]
  /** The scenery in hand (gardenHand.ts): how it would stand, the ground it is laid on, and the park as it would be, for the lines from each platform to the works. */
  readonly garden?: { readonly ghost: readonly EntityView[]; readonly marks: readonly CellMark[]; readonly after: FbPark; readonly crossed: readonly number[] } | null
  /** The palette's tabs beside the animals' (shelves.ts), and the one chosen; absent, the animals alone. */
  readonly shelves?: readonly Shelf[]
  readonly tab?: PaletteTab
}

export interface FbHandlers {
  pick(cell: number): void
  hold(tile: PaletteTile): void
  turn(): void
  putDown(): void
  runDay(): void
  answer(answer: Answer): void
  closeLetter(): void
  closeVerdict(): void
  rename(pen: number, name: string): void
  /** A click on a gate sign's name: its pen's card opens with the name ready to type over (R111). */
  nameSign(pen: number): void
  move(id: number): void
  /** 04 3.9: a pen sold, for half its animal's price. */
  sell(id: number): void
  /** s.11: certify a station as the armoury, with the weapons the Act wants. */
  certify(id: number): void
  /** The Ice Age project's next part into the hand (04 8.3). */
  stake(): void
  /** R136 (2): a broken pen mended now, for its price. */
  mend(id: number): void
  /** R148: a pen's platform upgraded to a themed tower, or a tower to its second tier. */
  tower(id: number): void
  /** R148: the land for sale bought, from a click on its sign. */
  buy(): void
  /** R150, round twenty: a pen's animal painted a coat, from the swatches on its card. */
  paint(id: number, coat: string): void
  closeCard(): void
  /** Whether a press on the plan now draws (a hedge in hand) instead of moving the view, and that it moved or was let go. */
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
  screenAt(cell: number): { x: number; y: number } | null
  /** Where a point of the ground (world metres), `y` metres up, is on the page; null off the view. */
  screenOf(x: number, z: number, y?: number): { x: number; y: number } | null
  /** A pen's animal drawn close in a box of the page, after the frame (the running zoo's card). */
  closeUp(pen: number, box: DOMRect): void
  /** The view goes in to a pen's animal and stays with it; null: back to where it was. */
  stayWith(pen: number | null): void
  staysWith(): number | null
  /** Glides the view to a point of the ground, zoomed in to `step` or nearer. */
  look(x: number, z: number, step?: number): void
  /** Round twenty-four: each pen's gate board as the last frame drew it, in CSS pixels (the move's answers stand by them); or each tower's roof badge. */
  signs(of?: 'prop.sign.gate' | 'platform.tower'): readonly PenSign[]
  /** R137: whether one of the lost's cards is open (its sign clicked), for the sound. */
  lostOpen(): boolean
  /** The advisor says `text` for a few seconds (a star earned). */
  react(text: string, seconds: number): void
  /** One of the owner's long lines is on screen: what can wait, waits. */
  speaks(): boolean
  /**
   * A day's end: the advisor says its line for a few seconds, and the cash panel keeps it under the day's
   * button until the next day's (round sixteen: "Mended: Tansy." gave way to the advisor's next need before
   * it could be read).
   */
  dayEnd(text: string, seconds: number): void
  dispose(): void
}

const CSS = `
.fb-strip{position:absolute;top:8px;left:50%;transform:translateX(-50%);width:586px;height:52px;pointer-events:none;color:#123849;font:15px Arial,sans-serif;box-shadow:1px 4px 0 #03263355}
.fb-strip>svg,.fb-strip>.bg>svg{position:absolute;inset:0;width:100%;height:100%}
.fb-strip>*{position:absolute;white-space:nowrap}
.fb-strip .seal{left:10px;top:5px;width:42px;height:42px}
.fb-strip .seal svg{width:100%;height:100%;display:block}
.fb-strip strong{left:60px;top:6px;font:700 16px Georgia,serif}
.fb-strip .says{left:60px;top:27px;font-size:15px}
.fb-strip .says.shut{color:#b3261e;font-weight:700;font-size:13px;max-width:285px;white-space:normal;line-height:1.05;top:24px}
.fb-strip .guests{left:351px;top:12px;display:flex;align-items:center;gap:6px;font-weight:800;font-size:21px;font-variant-numeric:tabular-nums}
.fb-strip .guests svg{width:24px;height:22px}
.fb-strip .guests span{font-size:75%;color:#45616a;font-weight:600}
.fb-strip .guests i{position:absolute;left:30px;top:24px;font:italic 600 11px Arial,sans-serif;color:#45616a}
.fb-strip .date{left:517px;top:3px;width:59px;height:45px}
.fb-strip .date svg{position:absolute;inset:0;width:100%;height:100%}
.fb-strip .date b{position:absolute;left:0;right:0;top:4px;text-align:center;color:#fff5d5;font-size:8px;letter-spacing:.06em}
.fb-strip .date span{position:absolute;left:0;right:0;top:19px;text-align:center;font:800 21px Georgia,serif}
.fb-cash{top:8px;right:8px;padding:8px 12px;display:flex;flex-direction:column;align-items:stretch;gap:6px;min-width:150px}
.fb-cash .m{font-size:20px;font-weight:800;font-variant-numeric:tabular-nums;text-align:right}
.fb-cash .spent{text-align:right;color:#b3261e;font-weight:800;font-size:16px;font-variant-numeric:tabular-nums}
.fb-cash button.go{padding:8px 14px}
.fb-cash .threat{width:150px;height:56px;align-self:flex-end}
.fb-cash .threat svg{display:block;width:100%;height:100%}
.fb-cash .yday{max-width:190px;font-size:12px;line-height:1.3;color:#45616a;white-space:normal}
.fb-cash .yday.for{font-weight:700;color:#123849;text-align:center}
.fb-pal{top:8px;left:8px;width:196px;padding:8px;display:flex;flex-direction:column;gap:4px}
.fb-pal .dp-tile{min-height:44px}
.fb-pal .dp-tile .ic{width:36px;height:36px}
.fb-pal .dp-tile .pr{font-variant-numeric:tabular-nums;color:var(--dim);font-weight:600}
.fb-pal .dp-tile.saving{background:linear-gradient(90deg,#ffd98a var(--has),#fffaea var(--has))}
.fb-pal .dp-tile.on{background:var(--gold);border-color:var(--ink)}
/* Stranger I (007, 270): the advisor's card was filled gold like a card in hand, and a click on the land did
   nothing. The card he names is ringed and pulses; only a card in hand is filled. */
.fb-pal .dp-tile.wanted{background:#fffaea;box-shadow:inset 0 0 0 3px var(--gold);animation:fb-want 1.6s ease-in-out infinite}
@keyframes fb-want{50%{box-shadow:inset 0 0 0 3px var(--gold),0 0 0 4px rgba(255,185,40,.55)}}
.fb-pal .turn{display:flex;align-items:center;gap:8px;margin-top:6px;padding:6px 8px;font-size:15px}
.fb-pal .turn .pic{display:inline-flex;width:52px;height:52px;flex:none;align-items:center;justify-content:center}
.fb-pal .turn svg{width:50px;height:50px}
.fb-pal .turn b{font-weight:700}
.fb-pal.many{width:230px}
.fb-pal.many .dp-tile{min-height:32px}
.fb-pal.many .dp-tile .ic{width:28px;height:28px}
.fb-pal.many .dp-tile .nm{flex-direction:row;align-items:center;gap:6px}
.fb-pal.many .turn{margin-top:4px;padding:3px 8px}
.fb-pal.many .turn .pic{width:34px;height:34px}
.fb-pal.many .turn svg{width:32px;height:32px}
.fb-pal .turn kbd{font:700 12px system-ui;border:1.5px solid var(--ink);border-radius:4px;padding:0 5px;margin-left:auto}
.fb-letter{left:50%;top:50%;transform:translate(-50%,-58%) scale(1.5);width:352px;height:174px;padding:0;border:0;border-radius:0;background:none;box-shadow:1px 5px 0 #03263355;font:16px Arial,sans-serif}
.fb-letter>svg{position:absolute;inset:0;width:100%;height:100%}
.fb-letter>*{position:absolute;white-space:nowrap}
.fb-letter .seal{left:13px;top:9px;width:62px;height:62px}
.fb-letter .seal svg{width:100%;height:100%;display:block}
.fb-letter strong{left:82px;top:22px;font:700 21px Georgia,serif}
.fb-letter .says{left:27px;top:75px;font-size:18px}
/* The landing's line is longer than the card (the seventeenth play: "other." stood off its right edge): it wraps in two. */
.fb-letter .says.wrap{width:300px;white-space:normal;font-size:16px;line-height:1.1;top:70px}
/* The note's paper covers the sheet's two ruled lines from where they start (x 23): from 27 it left their ends
   showing, a stray "=" before "The night took" (stranger U, round twenty-one). */
.fb-letter .note{left:23px;top:98px;font:600 13px Arial,sans-serif;color:#45616a;background:${cream};padding:0 4px}
/* A note longer than the room left of the date (the investors' towers) is printed on the letter itself, under its
   number: the sheet is taller (round twenty: the slip under the card read as a sticker beside its button). Round
   twenty-one: art's tall sheet, the whole card; the note under its rule, as brochure.md places it. */
.fb-letter.tall{height:${FB_VIEW.tallLetterPixels}px}
.fb-letter .note.long{left:27px;top:174px;width:300px;white-space:normal;font:700 13px/16px Arial,sans-serif;color:#123849;background:none;padding:0}
.fb-letter .note.why{display:flex;align-items:center;gap:4px;top:95px;font-size:12px;color:#b3261e}
.fb-letter .note.why svg{width:24px;height:18px;flex:none}
.fb-letter .guests{left:27px;top:114px;display:flex;align-items:center;gap:7px;font-weight:800;font-size:30px;font-variant-numeric:tabular-nums}
.fb-letter .guests em{font:600 15px Arial,sans-serif;color:#45616a;font-style:normal}
.fb-letter .guests span{font-size:60%;color:#45616a;font-weight:600}
.fb-letter .guests svg{width:36px;height:32px}
.fb-letter .date{left:253px;top:95px;width:76px;height:59px;transform:rotate(-6deg)}
.fb-letter .date svg{position:absolute;inset:0;width:100%;height:100%}
.fb-letter .date b{position:absolute;left:0;right:0;top:6px;text-align:center;color:#fff5d5;font-size:10px;letter-spacing:.06em}
.fb-letter .date span{position:absolute;left:0;right:0;top:24px;text-align:center;font:800 28px Georgia,serif}
.fb-letter button.go{left:auto;right:-6px;bottom:-34px;font-size:14px;padding:4px 14px}
/* Right of the guests line, not over it (stranger I, 126, 298: A DAY LATE covered the ask's number): on a
   verdict the line is set smaller, so the count and the ask end before the stamp. */
.fb-letter:has(.stamp) .guests{font-size:24px}
.fb-letter .stamp{left:232px;top:96px;padding:2px 10px;border:4px solid currentColor;border-radius:6px;font:900 30px Georgia,serif;letter-spacing:.08em;transform:rotate(-12deg);opacity:.86}
.fb-letter .stamp.met{color:#148363}
.fb-letter .stamp.missed{color:#ed4034}
.fb-letter .stamp.bridge{color:#c86a00;font-size:24px}
.fb-letter .stamp.late{color:#c86a00;font-size:20px}
.fb-letter .stamp small{display:block;font:700 12px Arial,sans-serif;letter-spacing:0;text-align:center}
.fb-letter .rounds{left:auto;right:30px;top:147px;display:flex;gap:2px}
.fb-letter .rounds span{position:relative;width:21px;height:21px}
.fb-letter .rounds span svg{width:100%;height:100%;display:block}
.fb-letter .rounds span.missed{opacity:.35}
.fb-letter .rounds span.missed::after{content:'';position:absolute;left:3px;right:3px;top:9px;height:3px;background:#ed4034;transform:rotate(-35deg)}
.fb-letter .secs{left:14px;right:14px;top:178px;display:flex;flex-direction:column;gap:5px;white-space:normal;background:#fff5d5;border:2px solid #123849;border-radius:4px;padding:7px 9px;box-shadow:1px 3px 0 #03263355}
.fb-letter .sec{display:flex;gap:8px;align-items:center;font-size:12.5px;line-height:1.25;white-space:normal}
.fb-letter .sec svg{width:34px;height:26px;flex:none}
.fb-letter.act{top:24px;transform:translate(-50%,0) scale(1.25);transform-origin:top center}
.fb-letter .secs button.go{position:static;align-self:flex-end;margin-top:2px}
.fb-marks{position:absolute;inset:0;pointer-events:none}
.fb-name{position:absolute;padding:0;border:0;background:none;cursor:text;pointer-events:auto}
.fb-name:hover{outline:2px dashed #ffb928;outline-offset:1px;border-radius:4px}
.fb-sale{position:absolute;padding:0;border:0;background:none;cursor:pointer;pointer-events:auto}
.fb-sale:hover{outline:2px dashed #ffb928;outline-offset:1px;border-radius:4px}
.fb-sale b{position:absolute;left:50%;bottom:100%;transform:translate(-50%,-3px);padding:1px 6px;border:2px solid #123849;border-radius:4px;background:#fff8e0;color:#123849;font:800 14px Arial,sans-serif;white-space:nowrap;box-shadow:1px 2px 0 #03263355}
.fb-sale.no b{background:#ed4034;border-color:#7a1410;color:#fff}
.fb-siren{padding:10px 12px;display:flex;flex-direction:column;gap:8px;min-width:200px;border-color:#ed4034;box-shadow:0 0 0 4px rgba(237,64,52,.35),3px 4px 0 rgba(6,60,68,.34)}
.fb-siren .who{display:flex;align-items:center;gap:8px;font-size:17px;font-weight:800}
.fb-siren .who .ic{width:36px;height:36px}
.fb-siren .who .bell{width:22px;height:22px;flex:none}
.fb-siren .pair{display:flex;gap:6px}
.fb-siren .pair button{flex:1;display:flex;flex-direction:column;align-items:center;padding:6px 8px;font-size:15px}
.fb-siren .pair button small{font-size:14px;font-variant-numeric:tabular-nums;color:#ed4034}
.fb-card{padding:8px 10px;display:flex;flex-direction:column;gap:6px;width:200px}
.fb-card .row{display:flex;align-items:center;gap:8px}
.fb-card .row.tower{flex-wrap:wrap;gap:6px}
.fb-card .row.tower .sees{font-size:12px;line-height:1.3;color:#45616a}
/* R150, round twenty: the coats, swatches only; the animal's own is ringed. */
.fb-card .row.coats{gap:5px}
.fb-card button.coat{width:22px;height:22px;min-width:0;padding:0;border-radius:50%;border:2px solid var(--ink);box-shadow:none}
.fb-card button.coat.on{outline:3px solid var(--gold);outline-offset:1px;opacity:1}
.fb-card .ic{width:34px;height:34px;flex:none}
.fb-card input{font:700 15px system-ui;width:100%;min-width:0;padding:3px 4px;border:1.5px solid var(--ink);border-radius:6px;background:#fffaea;color:var(--ink);text-transform:uppercase}
.fb-card .stars{font-size:20px;letter-spacing:2px;color:#507883}
.fb-card .stars b{color:#ffca28;-webkit-text-stroke:1px #123849}
.fb-card .lack{width:30px;height:30px;flex:none}
.fb-card .x{margin-left:auto;padding:0 8px}
.fb-card .broken{width:30px;height:30px;flex:none}
.fb-card button.sure{background:var(--gold);border-color:var(--ink)}
.fb-card .lost{font-size:14px;line-height:1.3}
.fb-cash button.go .of{font-weight:600;opacity:.75}
/* R137: the lost, on a sign the size of a gate board at the building they fell at, at every zoom. */
.fb-lost{position:absolute;display:flex;align-items:center;gap:.25em;padding:.12em .4em .12em .2em;border:2px solid #fff5d5;border-radius:4px;background:#231d32;color:#fff5d5;font:800 12px Arial,sans-serif;letter-spacing:.04em;text-transform:uppercase;white-space:nowrap;cursor:pointer;pointer-events:auto;box-shadow:1px 3px 0 #03263355;transform:translate(-50%,-100%)}
.fb-lost[hidden]{display:none}
/* Core nine's open ground: its board at the gate, named, with its head. */
.fb-lost.herd{background:#fff5d5;color:#123849;border-color:#123849;cursor:default}
.fb-lost.herd b{color:#ffca28;-webkit-text-stroke:1px #123849;letter-spacing:1px}
.fb-lost.herd svg.broken{width:1.5em;height:1.5em}
/* R136: the days until a broken pen's turn to mend, on its board's hammer. */
.fb-days{position:absolute;min-width:1.3em;height:1.3em;padding:0 .2em;border:2px solid #123849;border-radius:1em;background:#ffb928;color:#123849;font:900 12px Arial,sans-serif;line-height:1.3em;text-align:center;pointer-events:none;transform:translate(-30%,-45%);font-variant-numeric:tabular-nums}
.fb-days[hidden]{display:none}
/* Round twenty-one: a spot that opens a tower, off screen: the tower's mark at the window's edge, its point towards it. */
.fb-brush{position:absolute;pointer-events:none;filter:drop-shadow(1px 2px 0 #03263355)}
.fb-brush svg{display:block;overflow:visible}
.fb-tower-edge{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;pointer-events:none;filter:drop-shadow(1px 2px 0 #03263355)}
.fb-tower-edge[hidden]{display:none}
.fb-tower-move{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:visible}
.fb-tower-edge svg{display:block;width:100%;height:100%;overflow:visible}
.fb-card button.mend{display:flex;align-items:center;gap:4px}
.fb-card button.mend.wanted{background:#fffaea;box-shadow:inset 0 0 0 3px var(--gold)}
.fb-lost svg{height:1.6em;width:1.6em;flex:none}
@media (max-width:1100px){.fb-strip{transform:translateX(-50%) scale(.8);transform-origin:top center}.fb-pal{width:170px}}
@media (max-width:820px){.fb-strip{left:214px;transform:scale(.62);transform-origin:top left}}
`

/** The hand's turn picture: the pen from above, its front (pale, the deck) on the side it faces, its back (brown, the keeper gate) opposite. */
const TURN_SVG = `<svg viewBox="-24 -24 48 48" aria-hidden="true"><rect x="-13" y="-13" width="26" height="26" rx="2" fill="#8fbf6a" stroke="#123849" stroke-width="2.5"/><rect x="-7" y="-23" width="14" height="9" rx="2" fill="#ffe2ad" stroke="#123849" stroke-width="2"/><rect x="-5" y="14" width="10" height="8" rx="1" fill="#a55635" stroke="#123849" stroke-width="2"/><path d="M15 -20a19 19 0 0 1 6 12" fill="none" stroke="#123849" stroke-width="2.5"/><path d="M22 -6l-1-6-5 3" fill="none" stroke="#123849" stroke-width="2.5"/></svg>`
/** Degrees the picture turns for each turn: its pale front drawn north at 0; the plan's north is up and to the right, so the picture turns 45 more, then is flattened as the plan is. */
const TURN_DEG: Readonly<Record<Turn, number>> = { north: 0, east: 90, south: 180, west: 270 }

/** The siren's bell, drawn. */
const BELL = `<svg class="bell" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c-4 0-6 3-6 7v5l-2 3h16l-2-3v-5c0-4-2-7-6-7z" fill="#ed4034" stroke="#123849" stroke-width="1.6"/><circle cx="12" cy="20.5" r="2" fill="#123849"/></svg>`

/** The lack's pictures for the pen's card, drawn as the gate sign's pennant draws them. */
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

/**
 * R224's round (2026-12-22): "The Animal Welfare Board" and "A tyrannosaur would make the headlines." ran past the letter's
 * right edge. The lines of a letter that never wrap and where each one's room ends, in the sheet's own 352 px across: the title before the corner's
 * mark, the sentence at the margin. How wide a line is depends on the fonts a machine has, so it is measured as it is set.
 */
const LETTER_LINES = [['strong', 326], ['.says:not(.wrap)', 334]] as const

/** The size a line `width` wide at `size` is set at to stand in `room`: its own where it fits, else the most that does, to a tenth of a pixel. */
export const fittedSize = (size: number, width: number, room: number): number => (width <= room ? size : Math.floor(((size * room) / width) * 10) / 10)

/** A section of the Act as its stamp: the section's number in the Ministry's red, for its line and its letter. */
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

/** R146 (2): the strip's line for what shuts the park. */
export function shutLine(park: FbPark, shut: Shut): string {
  const pen = shut.pen === null ? null : penById(park, shut.pen)?.name ?? null
  return SHUT_LINE[shut.section](pen, { short: Math.max(0, weaponsNeeded(park) - weaponsHeld(park)), shelter: buildingsOf(park, 'shelter').length > 0, armouryM: armouryOutOfReachM(park) })
}

/** The sections of the Act that come into force with the park's round: the Ministry's letter's notices. */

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

/** The room a page over the watched zoo keeps, in CSS pixels: its left column, and its top (the move's bar and captions). */
export interface WatchRoom {
  readonly left: number
  readonly top: number
}

export function mountFbScreen(host: { readonly stage: Stage; readonly overlay: HTMLElement; readonly room?: () => WatchRoom }, on: FbHandlers): FbScreen {
  const { overlay } = host
  const unmount = mountOverlay(overlay)
  const style = document.createElement('style')
  style.textContent = CSS + SHELF_CSS + ADVISOR_CSS
  overlay.append(style)
  // What stands on the land (the signs' name buttons, days chips, lost flags) lies under every panel drawn after it:
  // core round ten, a board under the palette took its tile's click and named Rook.
  const onLand = Object.assign(document.createElement('div'), { className: 'fb-marks' })
  overlay.append(onLand)
  /** Round twenty-one: the mark at the window's edge that points to a tower spot off screen. */
  const towerEdge = Object.assign(document.createElement('div'), { className: 'fb-tower-edge', hidden: true })
  onLand.append(towerEdge)
  // Round twenty-three: the move the advisor names for a tower, an arrow from the pen to where it opens one.
  const towerMoveArrow = Object.assign(document.createElementNS('http://www.w3.org/2000/svg', 'svg'), { id: 'fb-tower-move' })
  towerMoveArrow.setAttribute('class', 'fb-tower-move')
  towerMoveArrow.setAttribute('aria-hidden', 'true')
  onLand.append(towerMoveArrow)
  let towerEdgeKey = ''
  const scene = createTopDownScene(host, { width: W, height: H, cellWorldMetres: M }, (cell) => on.pick(cell), { draws: () => on.draws?.() ?? false, onDraw: (_, done) => on.drawn?.(done) })
  const advisor = createAdvisor(overlay)

  // The top strip: the party's mark, its one sentence, guests today against the number asked, the day it is due.
  const strip = document.createElement('div')
  strip.className = 'fb-strip'
  strip.setAttribute('role', 'status')
  overlay.append(strip)
  let stripKey = ''

  const cash = createPanel(overlay, 'fb-cash', (action) => {
    if (action === 'run') on.runDay()
  })
  const pal = createPanel(overlay, 'fb-pal', (action, data) => {
    if (action === 'turn') return on.turn()
    if (action === 'stake') return on.stake()
    if (action === 'hold') {
      const tile = shownTiles.find((t) => t.id === data.id)
      if (tile) on.hold(tile)
      return
    }
    if (action === 'tab') return on.tab?.(data.tab as PaletteTab)
    if (openTab !== 'animals') on.shelf?.(openTab, action, data)
  })
  /** The palette's tab as last drawn: whose click it is. */
  let openTab: PaletteTab = 'animals'
  let shownTiles: readonly PaletteTile[] = []
  /** When the open park was first drawn: its day and the parts staked then (its first line is the project's until either moves). */
  let openAt: { day: number; staked: number } | null = null
  /** The last day's line, kept under the day's button. */
  let dayLine = ''
  const letter = createPanel(overlay, 'fb-letter', (action) => {
    if (action === 'close') on.closeLetter()
    if (action === 'verdict') on.closeVerdict()
  })
  const siren = createPanel(overlay, 'fb-siren', (action, data) => {
    const a = sirenAnswers[Number(data.i)]
    if (action === 'answer' && a) on.answer(a)
  })
  let sirenAnswers: readonly Answer[] = []
  /** The id whose move has been pressed once: the second press lifts it (stranger L: "I moved Marrow by accident"). */
  let moveSure: number | null = null
  /** The pen whose sale has been pressed once: the second press sells it. */
  let sellSure: number | null = null
  /**
   * The station whose Armoury has been pressed once: the second press certifies it. Stranger R: Move and Sell each
   * took two clicks (the button grows) and the Armoury one; all three now take two, as the money moved is alike.
   */
  let certifySure: number | null = null
  const card = createPanel(overlay, 'fb-card', (action, data) => {
    if (action === 'move') {
      const id = Number(data.id)
      if (moveSure === id) {
        moveSure = null
        on.move(id)
      } else moveSure = id
    }
    if (action === 'sell') {
      const id = Number(data.id)
      if (sellSure === id) {
        sellSure = null
        on.sell(id)
      } else sellSure = id
    }
    if (action === 'certify') {
      const id = Number(data.id)
      if (certifySure === id) {
        certifySure = null
        on.certify(id)
      } else certifySure = id
    }
    if (action === 'mend') on.mend(Number(data.id))
    if (action === 'tower') on.tower(Number(data.id))
    if (action === 'paint' && data.coat) on.paint(Number(data.id), data.coat)
    if (action === 'x') on.closeCard()
  })
  card.el.addEventListener('change', (e) => {
    const input = e.target
    if (input instanceof HTMLInputElement && input.dataset.pen) on.rename(Number(input.dataset.pen), input.value)
  })
  card.el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.target.blur()
  })

  const canvas = host.stage.renderer.domElement
  const onContext = (e: MouseEvent) => {
    e.preventDefault()
    on.putDown()
  }
  canvas.addEventListener('contextmenu', onContext)
  const onKey = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement) return
    if (e.code === 'KeyR' && !e.repeat) on.turn()
    if (e.code === 'Escape') {
      lostShown = null
      moveSure = null
      sellSure = null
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

  /**
   * While a siren sounds, its pen's animal stands outside its back gate, walking off: the breakout the
   * card asks about (round twelve's frames: in its pen, a stranger took the siren for a false alarm).
   */
  const looseAt = (park: FbPark, penId: number): { x: number; z: number; facing: number } | null => {
    const pen = penById(park, penId)
    if (!pen) return null
    const ends = penEnds(pen)
    const gate = ends.back >= 0 ? ends.back : ends.front
    if (gate < 0) return null
    const middle = squareCells(pen.corner, sideOf(pen.species)) ?? []
    const c = middle.reduce((a, x) => ({ x: a.x + cellCentre(x).x / middle.length, z: a.z + cellCentre(x).z / middle.length }), { x: 0, z: 0 })
    const g = cellCentre(gate)
    const len = Math.hypot(g.x - c.x, g.z - c.z) || 1
    return { x: g.x + ((g.x - c.x) / len) * FB_VIEW.looseMetres, z: g.z + ((g.z - c.z) / len) * FB_VIEW.looseMetres, facing: Math.atan2(g.x - c.x, g.z - c.z) }
  }
  const loose = (entities: readonly EntityView[], park: FbPark, penId: number): readonly EntityView[] => {
    const out = looseAt(park, penId)
    if (!out) return entities
    const key = `pen:${penId}:animal`
    return entities.map((e) => (e.key === key ? looseAnimal(e, penId, out) : e))
  }

  /** The ghost of what is held, tinted by whether it can go there. */
  const ghostOf = (park: FbPark, h: HandFrame): EntityView[] => {
    const tint = h.preview.ok ? 'ghostOk' : 'ghostBad'
    if (squareCells(h.corner, h.side) === null) return []
    if (h.held.kind === 'part') {
      const part = h.held.part
      if (part.type === 'pen') {
        const pen = { id: park.nextId, corner: h.corner, species: part.species, turn: h.turn, fence: part.fence }
        return ghostly(penEntities(pen, tint))
      }
      // R179: a control room comes with its guard post at the tunnel's exit; the ghost shows where it will stand.
      const room = { id: park.nextId, kind: part.kind, corner: h.corner, turn: h.turn, armoury: false }
      return ghostly(builtEntities(room, tint))
    }
    if (h.held.kind === 'stake') return ghostly([{ ...plotEntity({ id: -1, corner: h.corner, side: h.side, part: park.plots.length }), tint }])
    const pen = penById(park, h.held.id)
    if (pen) return ghostly(penEntities({ ...pen, corner: h.corner, turn: h.turn }, tint))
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

  /** The running zoo's own panels, while it draws (RunningPart.panels), and its part of this frame. */
  let running: readonly HTMLElement[] = []
  let runningPart: RunningPart | null = null
  /** Pixels a card keeps clear at the window's top: the strip's, or the running zoo's ask and calendar. */
  const topRoom = (): number => Math.max(70, ...running.slice(0, 1).map((el) => el.getBoundingClientRect().bottom + 6))
  let handShown: { key: string; root: Object3D; dispose(): void } | null = null
  /** The words lane's lines said once each at their moment: the first red line, the first lit ground, the first breakout, the threat meter's first move. */
  const firstSaid = new Set<'red' | 'lit' | 'siren' | 'threat' | 'land' | 'repeat'>()
  /** The threat meter's last reading drawn (null before the first pen, and on the screen's first frame). */
  let threatAt: number | null = null
  /** A route in walking order: from the cell it joins, through the laid cells, to the end it was laid for. */
  const routeOf = (cells: readonly number[], parent: Int16Array, y: number) => {
    if (cells.length === 0) return null
    const order = [...cells].reverse()
    const join = parent[order[0]!]!
    return (join >= 0 ? [join, ...order] : order).map((c) => ({ ...cellCentre(c), y }))
  }
  /**
   * Glides the view (at its zoom) so the middle of `cells` comes to the middle of the window's clear room: right of
   * the palette and below the strip, not the window's own middle. Stranger R (timeline 08:14, 08:35): picking a card
   * slid the view to its lit ground, and that ground lay under the left panel; a ghost there hid its price.
   */
  const glideClear = (cells: readonly number[]): void => {
    const xs = cells.map((c) => cellCentre(c))
    const x = xs.reduce((a, c) => a + c.x, 0) / xs.length, z = xs.reduce((a, c) => a + c.z, 0) / xs.length
    const left = pal.el.hidden ? 0 : Math.max(0, pal.el.getBoundingClientRect().right)
    const top = strip.hidden ? 0 : Math.max(0, strip.getBoundingClientRect().bottom)
    const want = { x: (left + innerWidth) / 2 - innerWidth / 2, y: (top + innerHeight) / 2 - innerHeight / 2 }
    // The screen's pixels per ground metre at this zoom, read off the view (a metre east and a metre south).
    const o = scene.toScreen(x, z), e = scene.toScreen(x + 1, z), sth = scene.toScreen(x, z + 1)
    if (!o || !e || !sth) return scene.glide(x, z, Infinity, FB_VIEW.glideSeconds)
    const a = e.x - o.x, b = sth.x - o.x, c = e.y - o.y, d = sth.y - o.y
    const det = a * d - b * c
    if (Math.abs(det) < 1e-9) return scene.glide(x, z, Infinity, FB_VIEW.glideSeconds)
    // The view's middle goes this many metres from the spot, so the spot lands `want` pixels from the window's middle.
    const dx = (d * want.x - b * want.y) / det, dz = (a * want.y - c * want.x) / det
    scene.glide(x - dx, z - dz, Infinity, FB_VIEW.glideSeconds)
  }
  /** Whether a screen point lies within `pad` pixels of a panel that is showing (the strip, the cash, the palette, the advisor, a card). */
  const covered = (x: number, y: number, pad: number): boolean => {
    for (const el of [strip, cash.el, pal.el, card.el, overlay.querySelector<HTMLElement>('.dp-advisor'), ...running]) {
      if (!el || el.hidden) continue
      const r = el.getBoundingClientRect()
      if (r.width > 0 && x + pad > r.left && x - pad < r.right && y + pad > r.top && y - pad < r.bottom) return true
    }
    return false
  }
  /**
   * Round twenty-one: when none of the held pen's tower spots is on screen clear of the panels, the nearest one's mark
   * stands at the window's edge, its point towards it (round twenty's seed 7: all three were off screen).
   */
  const drawTowerEdge = (spots: readonly { corner: number; tag: keyof typeof TOWER_MARK_COLOUR }[], side: number): void => {
    const margin = FB_VIEW.towerEdgePixels
    const middles = spots.map((t) => {
      const c = cellCentre(cellOf(Math.min(W - 1, xOf(t.corner) + (side >> 1)), Math.min(H - 1, yOf(t.corner) + (side >> 1))))
      return { tag: t.tag, at: scene.toScreen(c.x, c.z) }
    })
    const seen = middles.some(({ at }) => at !== null && at.x >= margin && at.y >= margin && at.x <= innerWidth - margin && at.y <= innerHeight - margin && !covered(at.x, at.y, 0))
    const cx = innerWidth / 2, cy = innerHeight / 2
    const far = seen ? null : middles.filter((m) => m.at !== null).reduce<(typeof middles)[number] | null>((a, b) => (a && Math.hypot(a.at!.x - cx, a.at!.y - cy) <= Math.hypot(b.at!.x - cx, b.at!.y - cy) ? a : b), null)
    if (!far?.at) {
      towerEdge.hidden = true
      return
    }
    const at = edgeMark({ width: innerWidth, height: innerHeight }, far.at, margin, (p) => covered(p.x, p.y, margin / 2))
    const dx = far.at.x - cx, dy = far.at.y - cy
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI
    const key = `${far.tag}:${Math.round(angle)}`
    if (key !== towerEdgeKey) {
      towerEdgeKey = key
      towerEdge.innerHTML = `<svg viewBox="-15 -15 30 30" aria-hidden="true"><path d="M13 -5L22 0L13 5Z" fill="#123849" transform="rotate(${angle.toFixed(0)})"/><circle r="12" fill="${TOWER_MARK_COLOUR[far.tag]}" stroke="#123849" stroke-width="2.5"/><path d="M-4 7V-3L-6 -3L0 -9L6 -3L4 -3V7Z" fill="#123849"/></svg>`
    }
    towerEdge.style.left = `${at.x.toFixed(0)}px`
    towerEdge.style.top = `${at.y.toFixed(0)}px`
    towerEdge.hidden = false
  }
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
    if (!pr.ok) placement = { spot, reason: ticketOf(pr.refusal, park, h.held.kind === 'stake') }
    else {
      const after = pr.after
      /** Where a route's price stands: the cell nearest its middle whose ticket does not lie under the guests' (whole-1, whole-4: hidden on one of four turns). */
      const priced = (cells: readonly { x: number; z: number; y: number }[]): { x: number; z: number; y: number } => {
        const middle = cells.length >> 1, own = scene.toScreen(spot.x, spot.z, spot.y)
        const apart = (c: { x: number; z: number; y: number }): boolean => {
          const at = scene.toScreen(c.x, c.z, c.y)
          return !own || !at || Math.abs(at.y - own.y) > 34 || Math.abs(at.x - own.x) > 120
        }
        return cells.map((c, i) => ({ c, d: Math.abs(i - middle) })).sort((a, b) => a.d - b.d).find((x) => apart(x.c))?.c ?? [...cells].sort((a, b) => Math.hypot(b.x - spot.x, b.z - spot.z) - Math.hypot(a.x - spot.x, a.z - spot.z))[0]!
      }
      const path = routeOf(pr.laid.path, after.pathParent, 0.2)
      const lane = routeOf(pr.laid.lane, after.laneParent, 0.2)
      const fed = pr.feeds.map((id) => penById(after, id)).filter((p) => p !== undefined).map((p) => ({ x: (xOf(p.corner) + sideOf(p.species) / 2) * M, z: (yOf(p.corner) + sideOf(p.species) / 2) * M, y: 3 }))
      // The red lines (04 3.8): from the held pen's spot to each works that spoils it, and from held works to each
      // standing pen's front it would spoil (the third star it costs).
      const fronts = viewsSpoiled(park, pr, h.held.kind === 'moving' ? h.held.id : null).map((id) => penById(after, id) ?? penById(park, id)).filter((p) => p !== undefined).map((p) => penEnds(p).front).filter((c) => c >= 0)
      const spoils = park.round >= STAR_ROUND.unspoilt ? [...pr.spoiledBy, ...fronts].map((c) => ({ ...cellCentre(c), y: 3 })) : []
      if (spoils.length > 0 && !firstSaid.has('red')) {
        firstSaid.add('red')
        advisor.react(RED_LINE, FB_VIEW.reactSeconds)
      }
      const gain = shownGain(park, pr)
      // Round twenty: the spot that lets a platform become a tower is said while it is held (the investors' note says
      // what makes one; this is where a player holding a pen finds it).
      const opens = towersOpened(park, pr)[0]
      if (opens !== undefined) advisor.react(TOWER_OPENS(opens === park.nextId ? null : penById(park, opens)?.name ?? null), FB_VIEW.reactSeconds)
      if (gain.ticket) {
        const where = shutOf(after)?.cells ?? []
        const near = (c: number) => Math.hypot(xOf(c) - xOf(spotCell), yOf(c) - yOf(spotCell))
        // On the unguarded place nearest the ghost, but clear of the ghost's own ticket.
        const byNear = [...where].sort((a, b) => near(a) - near(b))
        const at = byNear.find((c) => near(c) >= FB_VIEW.shutTicketCells && clear(c)) ?? byNear.find(clear) ?? where[0]
        if (at !== undefined) shut = { spot: { ...cellCentre(at), y: 2.83 }, reason: gain.ticket }
      }
      placement = {
        spot,
        stars: (pr.stars ?? undefined) as Stars,
        guests: runningPart ? Math.round(runningPart.gain(park, pr.after)) : gain.guests,
        seen: fed,
        spoils,
        ...(path ? { path: { cells: path, price: money(pr.laid.pathM), ticket: priced(path) } } : {}),
        ...(lane ? { lane: { cells: lane, price: money(pr.laid.laneM), ticket: priced(lane) } } : {}),
      }
    }
    const made = handPreview(placement, mpp)
    const also = shut ? handPreview(shut, mpp) : null
    const root = also ? new Group().add(made.root, also.root) : made.root
    handShown = { key, root, dispose: () => { made.dispose(); also?.dispose() } }
    return root
  }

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

  /**
   * R138: the open park's strip: the Ice Age (parts left to mark out, then the day they land), and once the
   * mammoths are in, the guests a day and the park's best day, with no number to meet.
   */
  const drawOpenStrip = (f: FbFrame, phase: FbPhase, park: FbPark) => {
    const p = iceAge(park)
    const left = p.parts.length - p.staked
    const counted = phase.kind === 'day' || phase.kind === 'siren' ? Math.round(f.bar.counted * Math.min(1, phase.t)) : f.bar.counted
    const best = f.bar.best?.guests ?? 0
    const key = `open:${left}:${p.landsOn}:${p.landed}:${counted}:${best}:${phase.kind === 'build'}:${p.corners.length}`
    if (key === stripKey) return
    stripKey = key
    const says = p.landed ? OPEN_STRIP.landedSays : p.closed ? OPEN_STRIP.closed(p.staked) : left > 0 ? (p.corners.length === 0 ? OPEN_STRIP.noRoom : OPEN_STRIP.left(left)) : `${OPEN_STRIP.lands} ${p.landsOn}.`
    const tile = p.landed ? { b: OPEN_STRIP.best, n: best } : left > 0 && !p.closed ? { b: OPEN_STRIP.partsLeft, n: left } : { b: OPEN_STRIP.landsDay, n: p.landsOn ?? '' }
    strip.innerHTML = `${stationery(f.party, true)}<div class="seal">${p.landed ? guestsMark : mammothIcon}</div><strong>${esc(p.landed ? OPEN_STRIP.landedTitle : OPEN_STRIP.title)}</strong><div class="says">${esc(says)}</div>` +
      `<div class="guests">${guestsMark}${counted}<i>${esc(phase.kind === 'build' ? `${PER_DAY}, ${FORECAST}` : PER_DAY)}</i></div>` +
      `<div class="date">${dater(f.party)}<b>${esc(tile.b)}</b><span>${tile.n}</span></div>`
    strip.setAttribute('aria-label', `${p.landed ? OPEN_STRIP.landedTitle : OPEN_STRIP.title}: ${says} Guests ${counted} a day.`)
  }

  const drawStrip = (f: FbFrame, phase: FbPhase, park: FbPark) => {
    const open = parkOpen(park)
    // While a letter is up it says all of this itself.
    // After the bell, the night behind it, no party asks: no strip (round fourteen, step 3).
    strip.hidden = phase.kind === 'letter' || phase.kind === 'verdict' || phase.kind === 'last' || phase.kind === 'landed'
    if (open) return drawOpenStrip(f, phase, park)
    const L = LETTER[f.party]
    // While the build goes on the number is what the next day will bring (stranger G's frames: 128 / 100
    // read as already met); while a day runs it counts up as the guests come in.
    // A siren stops the count where the day stood (stranger I, 039 to 041: 504 under the siren, then 277 after the stun).
    const counted = phase.kind === 'day' || phase.kind === 'siren' ? Math.round(f.bar.counted * Math.min(1, phase.t)) : f.bar.counted
    const forecast = phase.kind === 'build'
    // R146 (2): while a section shuts the park its sentence gives way to what shuts it, in the Ministry's red.
    const shut = shutOf(park)
    const says = shut ? shutLine(park, shut) : L.says
    const key = `${f.party}:${f.bar.guests}:${counted}:${f.bar.demand}:${f.bar.deadline}:${forecast}:${says}`
    if (key === stripKey) return
    stripKey = key
    // Guests today against the number asked: what counts, which is none while the Act is breached.
    strip.innerHTML = `${stationery(f.party, true)}<div class="seal">${seal(f.party)}</div><strong>${esc(L.from)}</strong><div class="says${shut ? ' shut' : ''}">${esc(says)}</div>` +
      `<div class="guests">${guestsMark}${counted} <span>/ ${f.bar.demand}</span><i>${esc(forecast ? `${PER_DAY}, ${FORECAST}` : PER_DAY)}</i></div>` +
      `<div class="date">${dater(f.party)}<b>BY DAY</b><span>${f.bar.deadline}</span></div>`
    strip.setAttribute('aria-label', `${L.from}: ${says} Guests today ${f.bar.counted} of ${f.bar.demand}, by day ${f.bar.deadline}.`)
  }

  /** The letter's title and sentence kept on its sheet: one too wide for its room is set smaller, one that fits is left as it is. */
  const setLetter = (html: string): void => {
    if (!letter.set(html)) return
    for (const [line, right] of LETTER_LINES) {
      const el = letter.el.querySelector<HTMLElement>(line)
      if (el === null) continue
      const size = parseFloat(getComputedStyle(el).fontSize)
      const fits = fittedSize(size, el.offsetWidth, right - el.offsetLeft)
      if (fits !== size) el.style.fontSize = `${fits}px`
    }
  }

  const drawLetter = (m: FbModel) => {
    const p = m.phase
    letter.el.hidden = p.kind !== 'letter' && p.kind !== 'verdict' && p.kind !== 'last' && p.kind !== 'landed'
    if (letter.el.hidden) return
    if (p.kind === 'last') return drawLast(m)
    if (p.kind === 'landed') return drawLanded(m)
    const party = p.kind === 'verdict' ? p.party : m.frame.party
    const L = LETTER[party]
    // The ask's number with its unit (stranger G read the bare 440 as guests in all, and as a second goal).
    const guests = p.kind === 'verdict' ? `${p.counted} <span>/ ${p.demand} ${esc(PER_DAY)}</span>` : `${m.frame.letter.guests} <em>${esc(GUESTS_A_DAY)}</em>`
    // A bridge's card and a near miss's carry the round's new date in the stamp itself: the change of the date is
    // seen on the card, never only on the strip (the date's own tile sat under the stamp: round thirteen's r2-late).
    const under = p.kind !== 'verdict' ? '' : VERDICT_UNDER(p)
    const stamp = p.kind === 'verdict' ? `<div class="stamp ${p.stamp}">${STAMP[p.stamp]}${under ? `<small>${esc(under)}</small>` : ''}</div>` : ''
    // R146 (2): a miss or a bridge says what was missing: what shut the park, with its section's stamp, or
    // the guests short (stranger N: "+2 DAYS", "MISSED" said nothing about what).
    const shut = p.kind === 'verdict' && p.stamp !== 'met' ? shutOf(m.park) : null
    const missing = p.kind !== 'verdict' || p.stamp === 'met' || p.stamp === 'late' ? ''
      : shut ? `<div class="note why">${sectionStamp(shut.section)}<span>${esc(shutLine(m.park, shut))}</span></div>`
      : p.counted < p.demand ? `<div class="note why"><span>${esc(SHORT_BY(p.demand - p.counted))}</span></div>` : ''
    const byDay = p.kind === 'verdict' ? null : m.frame.letter.byDay
    const day = byDay === null ? '' : `<div class="date">${dater(party)}<b>BY DAY</b><span>${byDay}</span></div>`
    // The Ministry's letter carries the Act's sections that come in with it, each stamped (04 6: "notices arrive
    // as stamped letters"; no letter gives a reason). s.7 is the owner's sentence, word for word.
    const sections = p.kind === 'letter' ? sectionsOpening(m.park) : []
    letter.el.classList.toggle('act', sections.length > 0)
    const act = sections.map((id) => `<div class="sec">${sectionStamp(id)}<span>${esc(SECTIONS[id].text)}</span></div>`).join('')
    const go = `<button class="go" data-action="${p.kind === 'verdict' ? 'verdict' : 'close'}">${esc(BUTTON.letter)} &#9656;</button>`
    const note = p.kind === 'letter' ? m.frame.letter.note : null
    const long = note !== null && note.length > FB_VIEW.letterNoteChars
    letter.el.classList.toggle('tall', long)
    setLetter(`${stationery(party, long ? 'tall' : false)}<div class="seal">${seal(party)}</div><strong>${esc(L.from)}</strong><div class="says">${esc(L.says)}</div>${note ? `<div class="note${long ? ' long' : ''}">${esc(note)}</div>` : ''}${missing}` +
      `<div class="guests">${guestsMark}${guests}</div>${day}${stamp}` +
      // With the Act's sections the button goes under them, where the reading ends (round thirteen's r3-letter: it sat on s.4).
      (act ? `<div class="secs">${act}${go}</div>` : go))
  }

  /**
   * The last card (round fourteen, step 3): the guests a day the bell counted, and each round's party, its
   * seal bright where its ask was met and faded and crossed where it was missed; put away, the park stays open.
   */
  const drawLast = (m: FbModel) => {
    letter.el.classList.remove('act')
    const party = ROUNDS[ICE_AGE.round]!.partyId
    const met = ROUNDS.map((_, i) => m.park.record.filter((r) => r.round === i).at(-1)?.met ?? false)
    const counted = m.park.record.filter((r) => r.round === ICE_AGE.round).at(-1)?.guests ?? 0
    const rounds = ROUNDS.map((r, i) => `<span class="${met[i] ? 'met' : 'missed'}" title="${esc(LETTER[r.partyId].from)}: ${met[i] ? 'met' : 'missed'}">${seal(r.partyId)}</span>`).join('')
    const lost = m.park.fallen.map((f) => f.name)
    const key = `last:${counted}:${met.join()}:${lost.join()}`
    if (letter.el.dataset.key === key) return
    letter.el.dataset.key = key
    setLetter(`${stationery(party)}<div class="seal">${seal(party)}</div><strong>${esc(LAST_CARD.title)}</strong><div class="says">${esc(LAST_CARD.says)}</div><div class="note">${esc(LAST_NIGHT(lost))}</div>` +
      `<div class="guests">${guestsMark}${counted} <em>${esc(GUESTS_A_DAY)}</em></div><div class="rounds">${rounds}</div>` +
      `<button class="go" data-action="close">${esc(LAST_CARD.button)} &#9656;</button>`)
  }

  /** R138 (2): the one card when the mammoths land: their guests a day and their stars, read by the same rules as any pen's. */
  const drawLanded = (m: FbModel) => {
    letter.el.classList.remove('act')
    const herd = reading(m.park).herd
    const stars = herd?.stars ?? 0
    const key = `landed:${herd?.guests}:${stars}`
    if (letter.el.dataset.key === key) return
    letter.el.dataset.key = key
    const starRow = [0, 1, 2].map((i) => (i < stars ? '&#9733;' : '&#9734;')).join('')
    setLetter(`${stationery('underwriters')}<div class="seal">${mammothSeal}</div><strong>${esc(LANDED_CARD.title)}</strong><div class="says wrap">${esc(LANDED_CARD.says)}</div>` +
      `<div class="guests">${guestsMark}${Math.round(herd?.guests ?? 0)} <em>${esc(GUESTS_A_DAY)}</em> <em aria-label="${stars} stars">${starRow}</em></div>` +
      `<button class="go" data-action="close">${esc(LANDED_CARD.button)} &#9656;</button>`)
  }

  const drawPalette = (m: FbModel) => {
    const f = m.frame
    shownTiles = f.palette
    const held = heldId(m.held)
    const building = m.phase.kind === 'build'
    pal.el.hidden = !building
    const shelves = m.running?.shelves ?? []
    openTab = tabOpen(shelves, m.running?.tab ?? 'animals')
    const row = tabRow(shelves, openTab, f.palette.some((t) => t.hinted))
    const shelf = shelves.find((s) => s.tab === openTab)
    if (shelf) {
      pal.el.classList.remove('many')
      pal.set(`${row}<div class="dp-tiles${shelf.small ? ' small' : ''}">${shelfTiles(shelf)}</div>${shelf.under ?? ''}`)
      return
    }
    // On the running clock a part the purse does not reach yet fills as the money comes in: something to watch while saving
    // (39 s at the fastest speed with every button grey, play-run-2).
    const filled = (t: PaletteTile): string => (t.affordable || !m.running ? '' : ` style="--has:${Math.floor((Math.max(0, m.running.cashM) / t.priceM) * 50) * 2}%"`)
    const tiles = f.palette.map((t) =>
      `<button class="dp-tile${t.id === held ? ' on' : ''}${t.hinted && t.id !== held ? ' wanted' : ''}${filled(t) ? ' saving' : ''}"${filled(t)} data-action="hold" data-id="${t.id}" ${t.affordable ? '' : 'disabled'} title="${esc(t.part.type === 'pen' ? tileTitle(t.part.species) : t.name)}">` +
      `${tileIcon(t)}<span class="nm"><b>${esc(t.name)}</b><span class="sub"><span class="pr">${t.fullM === null ? '' : `<s>${money(t.fullM)}</s> `}${money(t.priceM)}</span></span></span></button>`).join('')
    // The hand's turn, as a picture: the pen from above, its pale front where the deck and the gate sign go.
    const turn = m.held ? `<button class="turn" data-action="turn" title="${esc(BUTTON.turn)} (R)"><span class="pic" style="transform:scale(1,.58) rotate(${TURN_DEG[m.turn] + 45}deg)">${TURN_SVG}</span><b>${esc(BUTTON.turn)}</b><kbd>R</kbd></button>` : ''
    // From the licence the palette holds more than a column of full tiles: each goes to one line, so the
    // Turn tile stays on the window (round thirteen's r3 frames: it was cut off under the shelter).
    // The Ice Age project's tile (04 8.3): its next part, never how many are left. While nothing is staked it waits
    // for the project's sentence (the words lane: seed 1's follower saw "Mammoth ground" before the sentence said it).
    const st = f.stake && (!f.stake.first || iceAgeSaid) ? f.stake : null
    pal.el.classList.toggle('many', f.palette.length + (st ? 1 : 0) > FB_VIEW.paletteFullTiles)
    const stake = st ? `<button class="dp-tile${m.held?.kind === 'stake' ? ' on' : st.first ? ' wanted' : ''}" data-action="stake" ${st.affordable ? '' : 'disabled'} title="${esc(st.noRoom ? STAKE_NO_ROOM : ICE_AGE_PART)}">${PLOT_SVG}<span class="nm"><b>${esc(ICE_AGE_PART)}</b><span class="sub"><span class="pr">${money(st.priceM)}</span></span></span></button>` : ''
    pal.set(`${row}<div class="dp-tiles">${tiles}${stake}</div>${turn}`)
  }

  let cashSeen: number | null = null
  let spent: { readonly text: string; readonly until: number } | null = null
  const drawCash = (m: FbModel) => {
    const f = m.frame
    cash.el.hidden = m.phase.kind === 'letter' || m.phase.kind === 'verdict' || m.phase.kind === 'end' || m.phase.kind === 'last'
    const can = m.phase.kind === 'build'
    // After the bell no day runs: the money alone. The button is drawn shut only when it is (stranger L took the
    // pale "Run the day 7" for locked, and it ran), and says the day it runs of the day the round is due by,
    // so "BY DAY 9" on the strip and the 7 on the button read as one count (stranger L, compact's morning).
    // R138 (1): the open park's days run on, with no day to be due by.
    // The park's own state, not the phase's: while an open park's day runs the button said "of 9", the bell's day (the seventeenth play).
    const open = parkOpen(m.park)
    // R138 (2), round sixteen ("'Run the day 10' gives no goal or count"): in the open park the button counts
    // to the day the mammoths land once every part is marked, and says the parts left before that.
    const ice = open ? iceAge(m.park) : null
    const to = ice === null ? f.bar.deadline : ice.landsOn
    const run = `<button class="go" data-action="run" ${can ? '' : 'disabled'}>${esc(BUTTON.runDay)} ${f.bar.day + 1}${to === null ? '' : `<span class="of"> of ${to}</span>`}</button>`
    const left = ice && ice.landsOn === null && !ice.landed && ice.next !== null ? `<div class="yday for">${esc(OPEN_RUN_LEFT(ice.parts.length - ice.staked))}</div>` : ''
    const yday = can && dayLine ? `<div class="yday">${esc(dayLine)}</div>` : ''
    // Stranger Y: the party's money at the round's first build, and an answer's price as it leaves the cash.
    const grant = can ? grantOf(m.park) : null
    const paid = grant ? `<div class="yday">${esc(GRANT_LINE(grant.from, grant.grantM))}</div>` : ''
    if (cashSeen !== null && f.bar.cashM < cashSeen - 0.05 && (m.phase.kind === 'day' || m.phase.kind === 'siren')) spent = { text: SPENT(cashSeen - f.bar.cashM), until: clock + FB_VIEW.reactSeconds }
    cashSeen = f.bar.cashM
    if (spent && clock > spent.until) spent = null
    const out = spent ? `<div class="spent">${esc(spent.text)}</div>` : ''
    // R148: the threat meter, from the first pen (art/zoo's dial, its name cast on it); drawn anew only on a new reading.
    const threat = f.threat === null ? '' : `<div class="threat" role="img" aria-label="${esc(THREAT_NAME)}" title="${esc(THREAT_NAME)}">${threatMeter(f.threat)}</div>`
    cash.set(`<div class="m">${money(f.bar.cashM)}</div>${out}${threat}${run}${left}${yday}${paid}`)
  }

  const drawSiren = (m: FbModel) => {
    const p = m.phase
    siren.el.hidden = p.kind !== 'siren'
    if (p.kind !== 'siren') return
    const pen = penById(m.park, p.siren.pen)
    if (!pen) return
    // The nearest team's two answers, each with its bill, before the click (04 3.10, R118 (2)).
    const team = p.siren.answers[0]!.team
    const pair = (['stun', 'lethal'] as const).map((r) => p.siren.answers.find((a) => a.team === team && a.rounds === r) ?? p.siren.answers.find((a) => a.rounds === r)!)
    sirenAnswers = pair
    siren.set(`<div class="who">${BELL}${glyph({ tool: 'pen', species: pen.species })}<span>${esc(pen.name)}</span></div>` +
      `<div class="pair">${pair.map((a, i) => `<button data-action="answer" data-i="${i}">${esc(a.rounds === 'stun' ? BUTTON.stun : BUTTON.lethal)}<small>-${money(a.billM)}</small></button>`).join('')}</div>`)
    const sq = { x: (xOf(pen.corner) + sideOf(pen.species) / 2) * M, z: (yOf(pen.corner) + sideOf(pen.species) / 2) * M }
    const at = scene.toScreen(sq.x, sq.z) ?? { x: innerWidth / 2, y: innerHeight / 3 }
    siren.el.style.left = `${Math.min(innerWidth - 230, Math.max(8, at.x - 110))}px`
    siren.el.style.top = `${Math.min(innerHeight - 200, Math.max(topRoom(), at.y - 150))}px`
  }

  /** The card's move: once pressed it turns gold and says Move; the second press lifts (moveSure). */
  const moveButton = (id: number): string =>
    `<button data-action="move" data-id="${id}" class="${moveSure === id ? 'sure' : ''}" style="margin-left:auto">&#10021; ${moveSure === id ? `${esc(BUTTON.moveSure)} ` : ''}${money(MOVE.priceM)}</button>`

  let naming: number | null = null
  const drawCard = (m: FbModel) => {
    const pen = m.inspecting === null ? undefined : penById(m.park, m.inspecting)
    const b = m.inspecting === null || pen ? undefined : buildingById(m.park, m.inspecting)
    // The running zoo has a card of its own for an animal (src/game/running/animalCard.ts).
    card.el.hidden = (!pen && !b) || m.phase.kind !== 'build' || (pen !== undefined && m.running !== undefined)
    if (pen && m.running) return
    if (b && !card.el.hidden) {
      // A building's card: its name, its move, and for a station from the tyrannosaur's round the armoury (s.11).
      const name = PART_NAME[b.kind as keyof typeof PART_NAME] ?? b.kind
      const armoury = b.kind === 'station' && m.park.round >= SECTIONS.s11.round
      const price = (b.armoury ? 0 : ARMOURY.certifyM) + Math.max(0, weaponsNeeded(m.park) - weaponsHeld(m.park)) * ARMOURY.weaponM
      const key = `b:${b.id}:${b.armoury}:${b.weapons}:${price}:${armoury}:${moveSure === b.id}:${certifySure === b.id}`
      if (card.el.dataset.key !== key) {
        card.el.dataset.key = key
        card.set(`<div class="row">${b.kind === 'station' ? glyph({ tool: 'station' }) ?? '' : glyph({ tool: 'building', building: b.kind === 'control' ? 'bunker' : b.kind === 'shelter' ? 'strongpoint' : 'lab' }) ?? ''}<b>${esc(name)}${b.armoury ? ` · ${esc(ARMOURY_WORD)}${b.weapons > 0 ? ` ${b.weapons}` : ''}` : ''}</b><button class="x ghost" data-action="x" aria-label="Close">&#10005;</button></div>` +
          `<div class="row">${armoury && (!b.armoury || price > 0) ? `<button data-action="certify" data-id="${b.id}" class="${certifySure === b.id ? 'sure' : ''}">${esc(certifySure === b.id ? BUTTON.certifySure : BUTTON.certify)} ${money(price)}</button>` : ''}${moveButton(b.id)}</div>`)
      }
      const at = scene.toScreen((xOf(b.corner) + 2) * M, yOf(b.corner) * M) ?? { x: innerWidth / 2, y: innerHeight / 2 }
      card.el.style.left = `${Math.min(innerWidth - 216, Math.max(8, at.x + 8))}px`
      card.el.style.top = `${Math.min(innerHeight - 120, Math.max(topRoom(), at.y - 40))}px`
      naming = null
      return
    }
    card.el.dataset.key = ''
    if (!pen) {
      naming = null
      moveSure = null
      sellSure = null
      return
    }
    if (moveSure !== null && moveSure !== pen.id) moveSure = null
    const sign: GateSign | undefined = m.frame.signs.find((s) => s.pen === pen.id)
    const stars = sign?.stars ?? 0
    const lack = sign?.lack ?? null
    // A broken pen's card says so, as its board does: the hammer, and the need that keeps it from mending, or
    // nothing when it only waits (stranger L: "ROOK with zero stars and a $1.0M move, and nothing else").
    const broken = sign?.broken === true
    // R136: its turn in days on the hammer, and one button, mend now with its price; a pen that cannot mend shows its need instead.
    const row = m.frame.mends.find((r) => r.pen === pen.id)
    const days = row?.days ?? null
    const starRow = broken ? `<span title="${esc(BROKEN_LABEL)}" aria-label="${esc(BROKEN_LABEL)}${days === null ? '' : `, ${days} days`}" style="position:relative;display:inline-flex">${HAMMER_SVG}${days === null ? '' : `<b class="fb-days" style="position:absolute;left:24px;top:2px">${days}</b>`}</span>` : [0, 1, 2].map((i) => (i < stars ? '<b>&#9733;</b>' : '&#9734;')).join('')
    const mend = broken && row && row.need === null
      ? `<button class="mend${m.frame.need.kind === 'mend' && m.frame.need.pen === pen.id ? ' wanted' : ''}" data-action="mend" data-id="${pen.id}" ${row.priceM <= m.park.cashM + 1e-9 ? '' : 'disabled'}>${esc(MEND_NOW)} ${money(row.priceM)}</button>`
      : ''
    const focused = document.activeElement instanceof HTMLInputElement && card.el.contains(document.activeElement)
    const newlyNamed = m.naming === pen.id && naming !== pen.id
    if (sellSure !== null && sellSure !== pen.id) sellSure = null
    // R148: the platform's tower, what it sees, and the upgrade on offer (wanted where the advisor names it).
    const tc = towerCard(m.park, pen.id)
    const towerWanted = m.frame.need.kind === 'tower' && m.frame.need.pen === pen.id
    const towerRow = tc.sees || tc.offer
      ? `<div class="row tower">${tc.sees ? `<span class="sees">${esc(tc.sees)}</span>` : ''}${tc.offer ? `<button class="${towerWanted ? 'wanted' : ''}" data-action="tower" data-id="${pen.id}" ${tc.offer.affordable ? '' : 'disabled'}>${esc(tc.offer.label)} ${money(tc.offer.priceM)}</button>` : ''}</div>`
      : ''
    const coats = `<div class="row coats">${FB_PLAYERS.coats.filter(isCoat).map((c) => `<button class="coat${pen.coat === c ? ' on' : ''}" data-action="paint" data-id="${pen.id}" data-coat="${c}" style="background:${coatInk[c]}" aria-label="${c}" ${pen.coat === c ? 'disabled' : ''}></button>`).join('')}</div>`
    const sure = `${pen.id}:${moveSure === pen.id}:${sellSure === pen.id}:${row?.days}:${row?.priceM}:${m.park.cashM}:${m.frame.need.kind}:${towerRow}:${pen.coat}`
    const sell = `<div class="row"><button data-action="sell" data-id="${pen.id}" class="${sellSure === pen.id ? 'sure' : ''}" style="margin-left:auto">${esc(sellSure === pen.id ? BUTTON.sellSure : BUTTON.sell)} +${money(FB_SPECIES[pen.species].priceM * MOVE.sellShare)}</button></div>`
    if (!focused || newlyNamed || card.el.dataset.sure !== sure) {
      card.el.dataset.sure = sure
      card.set(`<div class="row">${glyph({ tool: 'pen', species: pen.species })}<input data-pen="${pen.id}" maxlength="8" value="${esc(pen.name)}" aria-label="Name" spellcheck="false"><button class="x ghost" data-action="x" aria-label="Close">&#10005;</button></div>` +
        `<div class="row"><span class="stars" aria-label="${broken ? esc(BROKEN_LABEL) : `${stars} stars`}">${starRow}</span>${lack ? `<span title="${esc(LACK_FIRST[lack](pen.name))}" aria-label="${esc(LACK_LABEL[lack])}">${LACK_SVG[lack]}</span>` : ''}${mend || moveButton(pen.id)}</div>${broken && days !== null ? `<div class="row tower"><span class="sees">${esc(MENDS_IN(days))}</span></div>` : ''}${towerRow}${coats}${sell}`)
      if (newlyNamed) {
        // One click on the sign's name and the keys type over it (R111).
        const input = card.el.querySelector('input')
        input?.focus()
        input?.select()
      }
    }
    naming = m.naming
    const at = scene.toScreen((xOf(pen.corner) + sideOf(pen.species)) * M, yOf(pen.corner) * M) ?? { x: innerWidth / 2, y: innerHeight / 2 }
    card.el.style.left = `${Math.min(innerWidth - 216, Math.max(8, at.x + 8))}px`
    card.el.style.top = `${Math.min(innerHeight - 120, Math.max(topRoom(), at.y - 40))}px`
  }

  // Each gate sign's name is a button over the board (R111: "if players want to name their dinosaurs, we
  // should let them do that"): one click opens its card with the name ready to type over.
  const names: HTMLButtonElement[] = []
  /** What mends a lack. Where hedges can be had (the running zoo, R299) and one would do, the crossed eye is met with it, not with a pen moved. */
  const lackSays = (park: FbPark, lack: Exclude<Lack, null>, pen: number, name: string): string =>
    lack === 'eye' && runningPart?.shelves?.some((s) => s.tab === 'garden') && screenFor(park, pen) ? HEDGE_FIRST(name) : LACK_FIRST[lack](name)
  /** The gate boards the last frame placed, for signs(). */
  let lastBoards: readonly EntityView[] = []
  const daysChips: HTMLElement[] = []
  const drawNames = (m: FbModel, entities: readonly EntityView[]) => {
    const on = m.phase.kind === 'build' && m.held === null && !m.running?.garden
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
      const title = sign ? (sign.lack ? lackSays(m.park, sign.lack, sign.pen, sign.name) : sign.name) : ''
      if (el.dataset.pen !== pen || el.title !== title) {
        el.dataset.pen = pen
        el.title = title
        el.dataset.lack = sign?.lack ? title : ''
        el.setAttribute('aria-label', `Name ${sign?.name ?? ''}`)
      }
      // The badge hangs at the board's right end: the button reaches over it, a board's height more.
      const box = d ? { left: d.left, top: d.top, width: Math.max(w, d.width) + (sign?.lack ? d.height : 0), height: Math.max(FB_VIEW.nameMinPixels, d.height) } : { left: at.x - w / 2, top: at.y - h / 2, width: w, height: h }
      el.style.left = `${box.left}px`
      el.style.top = `${box.top}px`
      el.style.width = `${box.width}px`
      el.style.height = `${box.height}px`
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
      chip.style.left = `${box.left + box.height * FB_VIEW.daysAlong}px`
      chip.style.top = `${box.top}px`
      chip.style.fontSize = `${Math.max(FB_VIEW.lostMinPixels, box.height * FB_VIEW.lostOfBoard)}px`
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
      el.style.left = `${top.x}px`
      el.style.top = `${top.y}px`
      el.style.fontSize = `${Math.max(FB_VIEW.lostMinPixels, boardHeight * FB_VIEW.lostOfBoard)}px`
      // Never over a panel (the seventeenth play: three names across the top strip's line).
      el.hidden = covered(top.x, top.y - el.offsetHeight / 2, el.offsetWidth / 2)
    })
    // Core round nine's open grounds (the test parks'): one board at each gate, its name and head, the hammer while broken.
    const grounds = shown ? m.park.grounds : []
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
      el.style.left = `${top.x}px`
      el.style.top = `${top.y}px`
      el.style.fontSize = `${Math.max(FB_VIEW.lostMinPixels, boardHeight * FB_VIEW.lostOfBoard)}px`
      // Never over a panel (the seventeenth play: the hunting ground's board lay across the palette's raptor).
      el.hidden = covered(top.x, top.y - el.offsetHeight / 2, el.offsetWidth / 2)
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
    lostCard.el.style.left = `${Math.min(innerWidth - 216, Math.max(8, (top?.x ?? innerWidth / 2) + 12))}px`
    lostCard.el.style.top = `${Math.min(innerHeight - 140, Math.max(70, (top?.y ?? innerHeight / 2) - 10))}px`
  }
  // R148: the land for sale: a click on its sign (art/zoo's SALE board, the price over it) buys it, or the board
  // says in three words why not.
  const saleButton = onLand.appendChild(Object.assign(document.createElement('button'), { className: 'fb-sale' }))
  saleButton.dataset.action = 'buy'
  saleButton.hidden = true
  let sale: { sign: NonNullable<ReturnType<typeof saleSign>>; until: number; ticket: string | null } | null = null
  const saleSize = assetSpec('prop.sign.sale').size
  const drawSale = (m: FbModel) => {
    const sign = m.phase.kind === 'build' && m.held === null && !m.running?.garden ? saleSign(m.park) : null
    sale = sign ? { sign, until: sale?.until ?? 0, ticket: sale?.ticket ?? null } : null
    const foot = sign ? scene.toScreen((sign.x + sign.columns / 2) * M, (H / 2) * M, 0) : null
    const top = sign ? scene.toScreen((sign.x + sign.columns / 2) * M, (H / 2) * M, saleSize[1]) : null
    saleButton.hidden = !sale || !foot || !top
    if (!sale || !foot || !top) return
    const ticket = clock < sale.until ? sale.ticket : null
    const label = ticket ?? money(sale.sign.priceM)
    if (saleButton.dataset.label !== label) {
      saleButton.dataset.label = label
      saleButton.innerHTML = `<b>${esc(label)}</b>`
      saleButton.classList.toggle('no', ticket !== null)
      saleButton.setAttribute('aria-label', `${BUTTON.buy} ${money(sale.sign.priceM)}`)
    }
    // The board as the last frame drew it (seated and grown with the view), else its true size at its foot.
    const d = scene.boards().find((b) => b.asset === 'prop.sign.sale')
    const w = Math.max(FB_VIEW.nameMinPixels, d?.width ?? saleSize[0] / scene.metresPerPixel())
    const h = Math.max(FB_VIEW.nameMinPixels, d?.height ?? foot.y - top.y)
    const left = d ? d.left : foot.x - w / 2, upper = d ? d.top : foot.y - h
    saleButton.style.left = `${left}px`
    saleButton.style.top = `${upper}px`
    saleButton.style.width = `${w}px`
    saleButton.style.height = `${h}px`
    saleButton.hidden = covered(left + w / 2, upper + h / 2, w / 2)
  }
  const onName = (e: MouseEvent) => {
    const t = e.target instanceof Element ? e.target.closest('button') : null
    if (t === saleButton && sale) {
      if (sale.sign.refused !== null) sale = { ...sale, until: clock + FB_VIEW.saleTicketSeconds, ticket: sale.sign.refused }
      on.buy()
    }
    if (t instanceof HTMLButtonElement && t.dataset.action === 'name' && t.dataset.pen) on.nameSign(Number(t.dataset.pen))
    if (t instanceof HTMLButtonElement && t.dataset.action === 'lost' && t.dataset.id) {
      on.closeCard()
      lostShown = Number(t.dataset.id)
    }
  }
  overlay.addEventListener('click', onName)

  // The ground the held thing fits on, and whether it fits turned, worked out once per park, thing and turn.
  const kept = fitsKept()
  const fitsTurned = (m: FbModel): boolean => m.phase.kind === 'build' && m.held !== null && kept.turned(m.park, m.held, m.turn)
  const fitsNow = (m: FbModel): readonly number[] => (m.phase.kind !== 'build' || m.held === null ? [] : kept.fits(m.park, m.held, m.turn))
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
      el.style.left = `${(x - h * 0.2).toFixed(0)}px`
      el.style.top = `${(at.y - h).toFixed(0)}px`
      el.style.transform = `rotate(${(18 * Math.sin(Math.PI * 2 * t)).toFixed(0)}deg)`
      el.style.transformOrigin = `${(h * 0.2).toFixed(0)}px ${h}px`
    }
  }
  let lineShown = ''
  let phaseShown = ''
  let lastHeld: string | null = null
  /** The place of the last shut park the view was taken to (R146 (2)). */
  let shutShown: string | null = null
  /** The parcel's east edge at the last frame, and the columns that became ours since the last day ran. */
  let lastParcel: number | null = null
  let freshColumns: { from: number; to: number; day: number } | null = null
  const ownerSaid = new Set<OwnerMoment>()
  const lacksSaid = new Set<Exclude<Lack, null>>()
  /** A lack's first time on a sign; `shown`: its line has stood (a line kept off it by another, the owner's, is named again at the next part). */
  let intro: { lack: Exclude<Lack, null>; name: string; pen: number; park: FbPark; from: number; shown: boolean } | null = null
  const introSays = (i: NonNullable<typeof intro>): string => lackSays(i.park, i.lack, i.pen, i.name)
  let sirenShown: number | null = null
  let lanesLaidFor = -1
  let lanesSaidAt = -1
  /** Whether the Ice Age's sentence has stood: the project's palette tile waits for it while nothing is staked. */
  let iceAgeSaid = false
  let landLineUntil = -1
  let offeredBefore: { x: number; columns: number; bought: number } | null = null
  let soldBoard: { x: number; columns: number; until: number } | null = null
  let layingFrom: number | null = null
  let owner: { moment: OwnerMoment; pens: number; day: number; from: number; shown: boolean; shownAt?: number; readFor: number } | null = null
  let speaking = false
  /** The park the last frame drew: the owner's moments are arrivals, read against it. */
  let ownerPark: FbPark | null = null
  return {
    draw(m, seconds) {
      clock += seconds
      const f = m.frame
      running = m.running?.panels ?? []
      runningPart = m.running ?? null
      // The running zoo says the ask, the letters, the money and the day in panels of its own (src/game/running/hud.ts).
      if (m.running) strip.hidden = letter.el.hidden = cash.el.hidden = true
      else {
        drawStrip(f, m.phase, m.park)
        drawLetter(m)
        drawCash(m)
      }
      drawPalette(m)
      drawSiren(m)
      drawCard(m)
      // A letter opens on a clean page: the last day's line has been said on the verdict, and would read as the new party's.
      if (m.phase.kind === 'letter' && phaseShown !== 'letter') advisor.hush()

      // R148: the threat meter's first move after it appears (the second pen, a yard, a station), said once; it
      // decides nothing and warns of nothing, so nothing else of the screen ever follows it.
      if (!m.running && f.threat !== null && threatAt !== null && Math.abs(f.threat - threatAt) > 1e-9 && m.phase.kind === 'build' && !firstSaid.has('threat')) {
        firstSaid.add('threat')
        advisor.react(THREAT_FIRST, FB_VIEW.reactSeconds * 2)
      }
      threatAt = f.threat
      // The breakout is seen: while its card is up the view glides to the animal outside its gate, and back after
      // (round twelve's frames: at the far zoom a stranger could miss it, "I still do not know what happened").
      const outPens = m.phase.kind === 'siren' ? [m.phase.siren.pen] : m.phase.kind === 'out' ? m.phase.pens : []
      const sirenPen = outPens[0] ?? null
      if (m.phase.kind === 'siren' && sirenPen !== null && sirenPen !== sirenShown && !firstSaid.has('siren')) {
        firstSaid.add('siren')
        const pen = penById(m.park, sirenPen)
        if (pen) advisor.react(SIREN_FIRST(pen.name, m.park.round >= STAR_ROUND.kept), FB_VIEW.reactSeconds * 2)
      }
      if (sirenPen !== sirenShown) {
        const at = sirenPen === null ? null : looseAt(m.park, sirenPen)
        if (at) scene.glide(at.x, at.z, FB_VIEW.sirenStep, FB_VIEW.glideSeconds)
        else if (sirenShown !== null) scene.glideBack(FB_VIEW.glideSeconds)
        sirenShown = sirenPen
      }

      // The lab's lanes, laid for the pens already standing when Series A opens, are drawn being laid from its
      // door once the letter is put away, with the advisor's word for them (stranger G: "a track I did not build").
      let lanes = Infinity
      if (m.park.round === STAR_ROUND.kept && lanesLaidFor !== m.park.round) {
        if (m.phase.kind === 'letter') lanes = -1
        else if (m.phase.kind === 'build') {
          if (layingFrom === null) {
            layingFrom = clock
            const reached = reading(m.park).pens.filter((p) => p.kept).map((p) => p.pen.name)
            if (reached.length) {
              advisor.react(LANES_LAID(reached), FB_VIEW.reactSeconds)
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
      phaseShown = m.phase.kind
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
      const shut = m.phase.kind === 'build' || m.phase.kind === 'day' || m.phase.kind === 'siren' ? shutOf(m.park) : null
      const spots = m.phase.kind === 'build' && m.held !== null && shut?.section === 's7' ? stationSpots(m.park, m.held, m.turn) : []
      const moment = ownerMoment(m.park, ownerPark)
      ownerPark = m.park
      if (moment && !ownerSaid.has(moment) && owner?.moment !== moment) owner = { moment, pens: m.park.pens.length, day: m.park.day, from: clock, shown: false, readFor: 0 }
      if (intro && intro.park !== m.park) {
        if (intro.shown) lacksSaid.add(intro.lack)
        intro = null
      }
      // After the cut every lack has been met and named: the morning after does not name them again.
      if (!intro && m.phase.kind === 'build' && m.park.attack === null) {
        const first = f.signs.find((x) => x.lack !== null && !lacksSaid.has(x.lack))
        if (first?.lack) intro = { lack: first.lack, name: first.name, pen: first.pen, park: m.park, from: clock, shown: false }
      }
      // It leaves at the first part taken in hand once it has been said (the coordinator, 08:58Z (d): the clone
      // line covered the map while the player worked), and waits while a part is in hand.
      // Said, it goes at the next part, a part in hand, or a day run (seed 1 after core round eleven: "Underwhelmed?" stood
      // from the headline into the IPO in place of the Ice Age's sentence, no part placed after the tyrannosaur).
      if (owner?.shown && (m.park.pens.length !== owner.pens || m.held !== null || m.park.day !== owner.day)) {
        // On the running clock hands are seldom empty for long: one hardly begun waits and is said again whole.
        if (m.running && owner.readFor < FB_VIEW.ownerBegunSeconds) owner = { ...owner, shown: false, readFor: 0 }
        else { ownerSaid.add(owner.moment); owner = null }
      }
      // Round twenty-four (round twenty-three's dull list: his "Personally I recommend..." stood over the advisor's tower
      // move until a part went down): his line first, kept word for word, then the move's line after it.
      if (owner?.shown && f.towerMove && clock - (owner.shownAt ?? clock) >= FB_VIEW.ownerThenMoveSeconds) { ownerSaid.add(owner.moment); owner = null }
      // On the running clock his line lay over the clicked animal's card and stood all day (play-run-2, 2026-12-22): it gives way
      // to a card, and is gone for good once it has been up as long as it takes to read.
      if (owner && m.running && owner.readFor >= OWNER_LINES[owner.moment].length / FB_VIEW.readCharsPerSecond) { ownerSaid.add(owner.moment); owner = null }
      const behindCard = m.running !== undefined && m.inspecting !== null
      // The eye is named before the owner's raptor line (and a lack before his tower line) that comes with it (the words lane's item 3; stranger N met
      // the eye's rule only after lifting a pen, the raptor line having stood in its place); the raptor line follows a beat later.
      const introFirst = intro !== null && (owner?.moment === 'expect' || owner?.moment === 'tower') && clock - intro.from < FB_VIEW.introBeatSeconds
      const ownerNow = owner && !introFirst && !behindCard && m.held === null && clock - owner.from >= (owner.moment === 'underwhelmed' ? FB_VIEW.ownerBeatSeconds : 0) ? OWNER_LINES[owner.moment] : null
      // His line is an instruction, under any reaction: when it comes, the reaction goes, or a star earned by the
      // same click stood over it until the next part dropped it unread (first-half-check, seed 1's tyrannosaur
      // after core round eleven: "Biscuit is fed" in place of "Underwhelmed?").
      if (ownerNow && owner && !owner.shown) {
        owner = { ...owner, shown: true, shownAt: clock, pens: m.park.pens.length, day: m.park.day }
        advisor.hush()
      }
      if (ownerNow && owner && !advisor.reacting()) owner.readFor += seconds
      speaking = ownerNow !== null
      // Nowhere this way round: said only when no other way round fits either (stranger I, 227, 261, 266: "No room
      // for a tyrannosaurus" stood while a spot fitted, turned).
      const nowhere = m.phase.kind === 'build' && m.held !== null && fitsNow(m).length === 0
        // Stranger Y (042): a part the cash does not pay for is said as money, not as land.
        ? (!heldPaid(m.park, m.held) ? FITS_CASH(heldName(m.park, m.held), heldPriceM(m.park, m.held), m.park.cashM)
          : fitsTurned(m) ? FITS_TURNED(heldName(m.park, m.held))
          : shortOfCash(m.park, m.held) ? FITS_WAY_CASH(heldName(m.park, m.held), m.park.cashM) : FITS_NOWHERE(heldName(m.park, m.held)))
        // R146 (2): a station in hand that fits, but nowhere it would reach the red path.
        : shut?.section === 's7' && spots.length === 0 && heldId(m.held) === 'building.station' ? NO_STATION_SPOT
        : null
      const needPic = f.need.kind === 'bowl' || f.need.kind === 'eye' || f.need.kind === 'path' ? LACK_SVG[f.need.kind] : f.need.kind === 'section' ? sectionStamp(f.need.section) : f.need.kind === 'mend' ? HAMMER_SVG : ''
      // R128 (3): a broken pen no keeper or no guest reaches is his first need on the morning after, said as a broken pen.
      const need = f.need
      const mending = need.kind === 'bowl' || need.kind === 'path' ? f.signs.find((x) => x.pen === need.pen && x.broken) : undefined
      const isOpen = m.phase.kind === 'build' && m.phase.open === true
      if (isOpen && openAt === null) openAt = { day: m.park.day, staked: m.park.plots.length }
      const isFirst = isOpen && openFirst(m.park, openAt)
      const said: { text: string; pic: string } = m.phase.kind !== 'build' ? { text: '', pic: '' }
        // The first frame of the morning after: the night's one line, while a pen is broken.
        : m.morning && m.park.broken.length > 0 ? { text: MORNING_LINE, pic: '' }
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
      if (intro && said.text === introSays(intro)) intro.shown = true
      if (said.text === ICE_AGE_LETTER) iceAgeSaid = true
      if (said.text + said.pic !== lineShown) {
        lineShown = said.text + said.pic
        const moment = ownerNow && said.text === ownerNow ? owner?.moment : undefined
        advisor.instruct({ key: said.text, text: said.text, pic: said.pic, ...(moment ? { close: () => { ownerSaid.add(moment); owner = null } } : {}) })
      }
      advisor.frame(seconds)

      // A part taken in hand that fits nowhere in view: the view glides to the advisor's good spot, so a
      // first-timer is never left holding a pen over the trees round the gate (round twelve's frames). Only
      // then: stranger I lost his place each time a card was picked (029, 055, 092, 128, 179, 211), the view
      // leaving ground where the part fitted for the advisor's one spot.
      // R142 (1): the Ice Age's part has no advisor's spot; the view goes to the place nearest the middle of the
      // window where it may be staked, when none is in view clear of the panels (round sixteen: the only one
      // at the opening view lay under the palette).
      const heldNow = m.phase.kind === 'build' ? heldId(m.held) : null
      const stakeAt = m.held?.kind === 'stake' ? iceAge(m.park).corners : []
      if (heldNow !== null && heldNow !== lastHeld && (f.suggested.length > 0 || stakeAt.length > 0)) {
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
          const spot = f.suggested.length > 0 ? f.suggested : squareCells(stakeAt.reduce((a, c) => (fromMiddle(c) < fromMiddle(a) ? c : a)), side) ?? []
          if (spot.length > 0) glideClear(spot)
        }
      }
      if (heldNow !== null && f.suggested.length > 0 && fitsNow(m).length > 0 && !firstSaid.has('lit')) {
        firstSaid.add('lit')
        advisor.react(LIT_GROUND, FB_VIEW.reactSeconds)
      }
      const repeat = heldNow !== null && heldNow !== lastHeld ? repeatKind(m.park, m.held) : null
      if (repeat && !firstSaid.has('repeat')) {
        firstSaid.add('repeat')
        advisor.react(REPEAT_KIND(animalName(repeat.species), repeat.nth, repeat.share), FB_VIEW.reactSeconds)
      }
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
      const base = outPens.reduce((all, pen) => loose(all, m.park, pen), entitiesOf(m.park, skip, lanes))
      const ghost = hand ? ghostOf(m.park, hand) : []
      const marks: CellMark[] = []
      // The ground beyond the round's parcel is shaded: it opens in a later round (04 5).
      const onSale = saleSign(m.park)
      for (let x = f.parcelMaxX + 1; x < W; x++) for (let y = 0; y < H; y++) if (!onSale || x < onSale.x || x >= onSale.x + onSale.columns) marks.push({ cell: (y * W + x) as never, colour: '#123849', opacity: 0.16 })
      // Columns that just became ours (a near miss's day, a new round) are washed gold until the next day runs:
      // stranger I (298) never found the "2 more columns" the advisor named.
      if (lastParcel !== null && f.parcelMaxX > lastParcel) freshColumns = { from: lastParcel + 1, to: f.parcelMaxX, day: m.park.day }
      if (m.phase.kind === 'day' || (m.running && freshColumns && m.park.day > freshColumns.day)) freshColumns = null
      lastParcel = f.parcelMaxX
      if (freshColumns) for (let x = freshColumns.from; x <= freshColumns.to; x++) for (let y = 0; y < H; y++) marks.push({ cell: (y * W + x) as never, colour: '#ffb928', opacity: FB_VIEW.freshLandOpacity })
      // Every cell where the held part fits, faintly, while it is in hand (round twelve, the coordinator's hand play).
      for (const c of fitsNow(m)) marks.push({ cell: c as never, colour: '#fff8e0', opacity: FB_VIEW.fitsOpacity })
      // One good spot for the part the advisor names, while it is in hand.
      if (m.phase.kind === 'build') for (const c of f.suggested) marks.push({ cell: c as never, colour: '#ffb928', opacity: FB_VIEW.suggestedOpacity })
      // Round twenty-one: with a pen in hand, the ground where placing it lets a platform become a tower, in the tower's
      // own mark (round twenty: "nothing on the map lights the spots that open a tower"); off screen, its mark at the edge.
      const towerAt = m.phase.kind === 'build' && m.held !== null ? towerSpots(m.park, m.held, m.turn) : []
      const towerSide = hand?.side ?? 2
      for (const t of towerAt) for (const c of squareCells(t.corner, towerSide) ?? []) marks.push({ cell: c as never, colour: TOWER_MARK_COLOUR[t.tag], opacity: FB_VIEW.towerSpotOpacity })
      drawTowerEdge(towerAt, towerSide)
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
      // The pen a held pen would touch, washed red under its TOUCHES ticket (stranger I, 087, 090: too close to what?).
      if (hand && !hand.preview.ok && hand.preview.refusal.code === 'touches-pen') {
        const owner = m.park.owner[hand.preview.refusal.cell]
        for (let c = 0; c < m.park.owner.length; c++) if (m.park.owner[c] === owner) marks.push({ cell: c as never, colour: '#ed4034', opacity: 0.3 })
      }
      for (const id of outPens) {
        const pen = penById(m.park, id)
        if (pen) for (const c of squareCells(pen.corner, sideOf(pen.species)) ?? []) marks.push({ cell: c as never, colour: '#ed4034', opacity: 0.32 })
        // The ground the animal stands on outside, ringed brighter than its pen.
        const at = looseAt(m.park, id)
        const cell = at ? Math.floor(at.z / M) * W + Math.floor(at.x / M) : -1
        if (at && cell >= 0 && cell < W * H) marks.push({ cell: cell as never, colour: '#ed4034', opacity: 0.6 })
      }
      if (m.inspecting !== null) {
        const pen = penById(m.park, m.inspecting)
        if (pen) for (const c of squareCells(pen.corner, sideOf(pen.species)) ?? []) marks.push({ cell: c as never, colour: '#ffb928', opacity: 0.22 })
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
      drawNames(m, drawn)
      lastBoards = drawn.filter((e) => e.asset === 'prop.sign.gate' || e.asset === 'platform.tower')
      drawLost(m)
      drawSale(m)
      drawBrushes(drawn)
      scene.frame(seconds, {
        entities: drawn,
        coats: coatsShown(m.park),
        ghost: m.running?.garden ? m.running.garden.ghost : ghost,
        pens: fbPenPlans(m.park),
        marks: m.running?.garden ? [...marks, ...m.running.garden.marks] : marks,
        opening: host.room ? fbBuilt(m.park) : fbOpening(m.park),
        // art/morning2: the opening frames the park in the room beside the palette; the morning's, the whole park.
        // Round twenty-three: a page over the watched zoo (the move's chat) keeps the window's left for itself.
        roomTop: host.room ? host.room().top : m.running ? topRoom() : 0,
        paletteRight: host.room ? host.room().left : pal.el.hidden ? 0 : Math.max(0, pal.el.getBoundingClientRect().right - overlay.getBoundingClientRect().left),
        // Round twenty-four: the watched zoo (the move's) is fitted whole in the room beside and below the page over it, so no sign is under that page.
        whole: m.morning || host.room !== undefined,
        meadow: fbMeadow(m.park),
        dressed: true,
        pointing: hand === null && m.phase.kind === 'build' && m.held !== null,
        // The way in frames the first letter; the build opens on the round's parcel (fbOpening), with a glide between.
        wayIn: m.park.pens.length === 0 && m.phase.kind === 'letter',
        arriving: m.running ? m.running.arriving : m.phase.kind === 'day',
        guests: m.guests,
        ...(m.running ? { keepers: m.running.keepers, life: m.running.life, poses: m.running.poses } : {}),
        commandCenters: [{ x: room.x, z: room.z, span: room.span, corner: room.corner as never, occupied: true, watchMetres: 0 }],
        coverage,
        extra: m.phase.kind === 'build' ? handObject(m.park, hand, scene.metresPerPixel()) ?? crosses(m.running?.garden?.after ?? m.park, hand ? [] : m.running?.garden?.crossed ?? m.running?.crossed ?? [], scene.metresPerPixel()) : handObject(m.park, null, 0),
      })
    },
    hover: () => scene.hover() as number | null,
    pointer: () => scene.pointer(),
    screenOf: (x, z, y) => scene.toScreen(x, z, y),
    closeUp: (pen, box) => scene.closeUp(`pen:${pen}:animal`, box),
    stayWith: (pen) => scene.stayWith(pen === null ? null : `pen:${pen}:animal`),
    staysWith: () => { const k = scene.staysWith(); return k === null ? null : Number(k.split(':')[1]) },
    look: (x, z, step = Infinity) => scene.glide(x, z, step, FB_VIEW.glideSeconds),
    screenAt(cell) {
      const c = cellCentre(cell)
      return scene.toScreen(c.x, c.z) ?? null
    },
    signs(of = 'prop.sign.gate') {
      const drawnBoards = scene.boards().filter((d) => d.asset === of)
      return lastBoards.filter((e) => e.asset === of).flatMap((e) => {
        const d = drawnBoards.find((b) => Math.abs(b.x - e.at.x) < 0.5 && Math.abs(b.z - e.at.z) < 0.5)
        return d ? [{ pen: Number(e.key.split(':')[1]), left: d.left, top: d.top, width: d.width, height: d.height }] : []
      })
    },
    lostOpen: () => !lostCard.el.hidden,
    react(text, secs) {
      advisor.react(text, secs)
    },
    speaks: () => speaking,
    dayEnd(text, secs) {
      advisor.react(text, secs)
      dayLine = text.trim()
    },

    dispose() {
      handShown?.dispose()
      crossedShown?.dispose()
      canvas.removeEventListener('contextmenu', onContext)
      window.removeEventListener('keydown', onKey)
      overlay.removeEventListener('click', onName)
      onLand.remove()
      lostCard.dispose()
      scene.dispose()
      advisor.dispose()
      for (const p of [cash, pal, letter, siren, card]) p.dispose()
      strip.remove()
      style.remove()
      unmount()
    },
  }
}

/** The species' gate sign variant, for a test that the sign the plan draws carries the core's name and stars. */
export const signVariant = (s: GateSign): number => gateSign(s.species, s.name, s.stars, s.lack !== null)
export const signSize = assetSpec('prop.sign.gate').size
