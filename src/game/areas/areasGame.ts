/**
 * The island of areas in the page (`?areas=1`, and `?day=run` through the move; R251 to R254, R272 to R274): the zoo's
 * clock under it (core/areas/run.ts), the view that goes from the whole island down into an area and back, what is in the
 * hand, the zoo's own panels, people and living animals in the area in view, and the control screen when one of them is
 * out. The rules are src/core/areas; the drawing is areasScene.ts and areasUi.ts. Loaded for those addresses alone.
 */
import { Group, type Object3D } from 'three'
import { handPreview, penDisplay, truckRoad, viewCrosses, waysPreview, type Placement } from '../../assets/looks/brochure/index.ts'
import { lampInk } from '../../assets/looks/brochure/garden/index.ts'
import { wornLight } from '../../assets/looks/brochure/corner/index.ts'
import { cornersOf, wearsAt } from '../../core/frontback/corners.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { EntityView } from '../../contract/view.ts'
import type { SoundCue } from '../../contract/view.ts'
import { LOAN, HOLD, ISLE_MONTH, RANGE, RIDE, SQUARE_M, TOWN, areaSpec, heartOf, type HeartId, type Speaker, type WishId } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { FB_VIEW } from '../../core/data/fbLook.ts'
import { goneBefore } from '../../core/areas/given.ts'
import { yardReach, yardSays } from '../../core/view/yardReach.ts'
import { fetchAt, fetchOf, type Fetch } from '../builder/fetched.ts'
import type { AnimalPose } from '../builder/roam.ts'
import type { Walker } from '../builder/crowd.ts'
import type { Body } from '../builder/lived.ts'
import { FB_SPECIES, NOVELTY, TUNNELS, type FenceKind } from '../../core/data/frontBack.ts'
import { SKY_SOUND } from '../../core/data/skySound.ts'
import { isHunterKind, type HunterKind, type PreyKind } from '../../core/data/island.ts'
import { RUN_CLOCK } from '../../core/data/running.ts'
import { animalPriceM, areaAct, landIsle, lendsM, loanMostM, resortPriceM, tryAct, type AreaAct, type AreaRefusal, type Tried } from '../../core/areas/acts.ts'
import { bigCase, bigNear, bigNow, chairIn, lightOn } from '../../core/areas/bigOne.ts'
import { comingOn, dueOut, nextOn, nextOut, outIn, talkOf } from '../../core/areas/escapes.ts'
import { rideAct } from '../../core/areas/farWay.ts'
import { crateStands, fieldOf } from '../../core/areas/night.ts'
import { bestWay, waysAt, type IsleWay } from '../../core/areas/facing.ts'
import { ridersLost, viewsLost } from '../../core/areas/faults.ts'
import { emptyOf, emptyPens, fenceM, fitsIn } from '../../core/areas/empty.ts'
import { betweenFor } from '../../core/frontback/screen.ts'
import { bringsMore, does, fedIn, fitsFed, nearestPlace, type Found, type InHand, type Place } from '../../core/areas/places.ts'
import type { PenReading } from '../../core/frontback/rules.ts'
import { litGround, type Lit } from '../../core/frontback/facing.ts'
import { blockedUnder, cornerUnder, fitCells, fitCorners, partSide, type Part } from '../../core/areas/fits.ts'
import { homesOf } from '../../core/areas/walks.ts'
import { LENT_M, groundOf, lent } from '../../core/areas/site.ts'
import { loudCells, lookedAt, readIsle, viewCells } from '../../core/areas/reading.ts'
import { coveredBy, fanOf, shadeOf } from '../../core/areas/net.ts'
import { atJeepGate, jeepGateCells, rangeLand, rangeNight, rectCells, reshaped } from '../../core/areas/range.ts'
import { crossingsCost, holdsEnd, inOwnWay, readRide, rideAim, rideGates, rideHomeM, rideM, rideOn, ridePulled, shutsHome, type RideReading } from '../../core/areas/ride.ts'
import { clickOf, goneOn, lastStep, numberOf, numbered, paidWith, setBy, takenBack, turnedRound, type Done, type Stood, type Undone } from '../../core/areas/undo.ts'
import { enterIsle, isleRuns, monthsOf, restood, startIsle, tickIsle, walkOf, type IsleEntry, type IsleRun } from '../../core/areas/run.ts'
import type { IsleAsLeft } from '../../core/keep/isleKeep.ts'
import { leaseShareOf } from '../../core/areas/day.ts'
import { seenSo, standing } from '../../core/areas/parties.ts'
import { windowOver } from '../../core/areas/windowOver.ts'
import { ownDayNow } from '../../core/areas/ownDay.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { besideIt, spotsFor, type Spot } from '../../core/areas/partyAsks.ts'
import { mayBring, thingsReady, type Brought, type Thing } from '../../core/areas/pace.ts'
import { areaName, areaOf, areaUnder, inWords, isleDate, letterNow, inOrder, waysOn, zonesOn, type Area, type Crate, type Given, type Happened, type Isle, type Lost, type Range, type ZooLeft } from '../../core/areas/state.ts'
import { towerNext, whereOf, type Where } from '../../core/areas/where.ts'
import { cellsOf, type Holding } from '../../core/areas/eachBrings.ts'
import { wishNow } from '../../core/areas/wishes.ts'
import { commander } from '../../core/control/commanders.ts'
import { playEscape } from '../../core/control/escape.ts'
import { resultOf, type EscapeResult } from '../../core/control/result.ts'
import { atItsRail } from '../../core/frontback/furnish.ts'
import { isRide } from '../../core/frontback/rides.ts'
import { isLane, KIND, N, TURNS, W, buildingsOf, cellOf, cheb, doorOf, endsOf, isPath, penById, penEnds, sideOf, squareCells, xOf, yOf, isSolid, type FbPen, type Had, type Sold, type Turn } from '../../core/frontback/park.ts'
import { momentsOf } from '../../core/frontback/moments.ts'
import { MONTH_TICKS, monthNamed, months, ofMonth } from '../../core/running/clock.ts'
import { gateSays, guestSays, movedIf, pathSays, thoughtSays, type AnimalView, type Says } from '../../core/view/runView.ts'
import { BACK_HOME, HAND_SAYS, RUN_FIRST, SOLD, TOLD_OF, TOWER_WORDS, WAY_NAMES } from '../../core/view/runWords.ts'
import { ticketAt, type Ticket } from '../builder/ticketAt.ts'
import { boardBox, bodyBox, groundBox, type OnPage } from '../builder/onPage.ts'
import { RANK, createSigns } from '../builder/signs.ts'
import { createTickets, ticketsOf, type GroundTicket } from '../builder/tickets.ts'
import { HEDGE_FIRST, LAYS_NAME } from '../../core/view/gardenWords.ts'
import { cellOfSpot, middleOf as middleOfPiece, type StatueOf } from '../../core/frontback/pieces.ts'
import { squareOf } from '../../core/frontback/since.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { towerCard } from '../../core/view/fbView.ts'
import type { Stage } from '../../gfx/stage.ts'
import { evenly } from '../../gfx/even/evenly.ts'
import { eachFrame } from '../tech/frames.ts'
import { builtEntities, penEntities, wornBy } from '../builder/fbScene.ts'
import { waysLit } from '../builder/staffway.ts'
import { hasTunnels, tunnelsWith, type Digs } from '../builder/underground.ts'
import { showNames } from '../front/showNames.ts'
import { showTunnels } from '../front/showTunnels.ts'
import { heldOver, type Box, type HeldOver } from '../../core/view/heldOver.ts'
import { platesHeld, platesOf, type PlatesAt, type WayPlate } from '../../core/view/wayPlates.ts'
import type { Laid } from '../../core/frontback/actions.ts'
import { servedBy, taken } from '../../core/frontback/serves.ts'
import { choiceOn, handServed, laneDugOn, servedSo, type IsleCosts } from '../../core/areas/servedOn.ts'
import { createLaneCard } from '../running/laneCard.ts'
import { LETTER_CSS } from '../builder/letterCss.ts'
import { looseAt } from '../builder/loose.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { pointsOff } from '../builder/edgeMark.ts'
import { createSlides } from '../builder/slides.ts'
import { wheelThrough } from '../builder/wheelThrough.ts'
import { cratedBy, cutBy, cutRows } from '../../core/view/cutSays.ts'
import { CRATED } from '../../core/view/gardenWords.ts'
import { createNo, unpaid } from '../builder/no.ts'
import { BACK_STUCK, MOST, NOTHING_BACK } from '../../core/view/noWords.ts'
import { NO_WHY } from '../../core/view/refusals.ts'
import { GIVES_YOUNG, givesAsks, givesAway, isMuchGiven } from './gives.ts'
import { handNo, isleNo } from './isleNo.ts'
import { handZone, keptIn, noneThere, pricedIn, zoneRested } from './handZone.ts'
import { esc, mountOverlay, money, moneyDelta } from '../builder/panels.ts'
import type { Rect } from '../builder/boxPlace.ts'
import { dullClicks, meansIt } from '../running/dullClicks.ts'
import type { Case } from '../../core/control/state.ts'
import { openControl, readyControl, type ControlView } from '../control/controlScreen.ts'
import { BADGE } from '../builder/boards.ts'
import { LAID, createAnimalCard, takesWay, triedAct, type AnimalCardHandlers } from '../running/animalCard.ts'
import { whyStars, type Reason } from '../../core/view/penReason.ts'
import { asideFrom, inSight, intoRoom, underPanel } from '../builder/boxPlace.ts'
import { roundIt, type RideHand } from '../running/rideHand.ts'
import { createThreatCard, lastSays } from '../running/threatCard.ts'
import { createEnding } from '../control/ending.ts'
import { canLeave, changedBy, firstRoad, saysOf, soonIn, worksOut, type Changes } from '../../core/areas/soonOn.ts'
import { causesOf, disturbedAt } from '../../core/running/unrest.ts'
import { GUESTS_LIKE } from './stationSays.ts'
import { BREAKS_OUT, IS_OUT, whyAll } from '../../core/view/outWords.ts'
import { createSoldCard } from '../running/soldCard.ts'
import { lastSold } from '../../core/frontback/sold.ts'
import { givenComes } from '../../core/view/givenWords.ts'
import { createDusk, lampsAt, type Light } from '../running/dusk.ts'
import type { HudHandlers, HudView } from '../running/hud.ts'
import { createQuiet, furnishes, quietPens } from '../bar/boards.ts'
import { ASIDE, TOP, WINDOW, roomOver } from '../bar/style.ts'
import { viewBeside } from './besideTable.ts'
import { boardHangs } from '../builder/fbScene.ts'
import { HEADROOM, boxOf } from '../bar/window.ts'
import { barPage } from '../bar/bar.ts'
import { BACK } from '../bar/books.ts'
import { NEAR_HALF, type BarHandlers } from '../bar/seam.ts'
import { isleLetters, islePages, isleWhen, lostKey } from './isleBar.ts'
import { createHeldOut } from '../../core/running/heldOut.ts'
import { richOf } from '../../core/view/bestTurn.ts'
import { lineSpares, tooFarFor } from '../../core/view/lineSpares.ts'
import { nearOnIsle } from '../../core/view/nearIsle.ts'
import { ratingOf } from '../../core/view/ratingView.ts'
import { largest, type Short } from '../../core/view/whyGuests.ts'
import { goesFrom, goesTo, islePurse, lossesOn, pensOn, ratingIsle } from '../../core/areas/whyFew.ts'
import { thingIs } from './moneyTable.ts'
import { createLife } from '../running/life.ts'
import { KNOCKS } from '../running/atGlass.ts'
import { besidePanel, createOverheads } from '../running/overheads.ts'
import { createBeside } from '../running/beside.ts'
import { BESIDE as BESIDE_HIM, guestsHere, seenBeside } from '../../core/running/besideHim.ts'
import { createPeople } from '../running/people.ts'
import { speaksFor } from '../running/strollers.ts'
import { stairsIn, type Stairs } from '../running/stairs.ts'
import { createVoice } from '../running/voice.ts'
import { words } from '../front/words.ts'
import { mountCorner } from '../sound/corner.ts'
import { isStopped } from '../front/stopped.ts'
import { hasNowBeen, knowsToSlide, nowKnowsToSlide } from '../front/settings.ts'
import type { SoundScene } from '../sound/scene.ts'
import { createSoundPlayer } from '../sound/sound.ts'
import { repainted } from '../../core/data/coatMix.ts'
import { bornCoat, drawnScale, voiceCents, type Genes } from '../../core/data/genes.ts'
import { forSale as forSaleNow, isFamily, kinOf } from '../../core/areas/bred.ts'
import { boardAt, nurseHouse } from './breedBoard.ts'
import { createBreedGame } from './breedGame.ts'
import { ORDER_FROM, SAY_OWN } from './breedWords.ts'
import { createPortraits } from './portrait.ts'
import { areaEntities, mid, nurseryPiece, rangeFence, resortPiece } from './areaEntities.ts'
import { createAreaGarden, type AreaGarden, type AreaPlanting } from './areaGarden.ts'
import { photograph, pictureIn } from '../running/picture.ts'
import { drawnWhole } from '../tech/drawnWhole.ts'
import type { Hung, Keepsake, Photo } from '../app/gameSave.ts'
import { createFilm } from './film.ts'
import { PRINT, createHisCamera } from './hisWall.ts'
import { BESIDE, PHOTO, createKeepsake, photoAt, photoFits, type KeepsakeWall, type PhotoAt } from './keepsake.ts'
import { createOwnDayPage } from './ownDayPage.ts'
import { FEET, hasSeat } from '../../core/areas/frontSeat.ts'
import { handbookSoFar } from '../front/handbookSoFar.ts'
import { seatToTell } from '../../core/areas/seatTold.ts'
import { SEAT_TOLD } from '../../core/view/seatTold.ts'
import { SEAT_WORDS } from '../../core/view/seatWords.ts'
import { floorAt, roomAt, standNear, type Round, type Stand } from '../../core/geom/drawnWorld.ts'
import { coasterById } from '../../core/frontback/coasterRead.ts'
import { lineById } from '../../core/frontback/line.ts'
import { createFrontSeat } from './frontSeat.ts'
import { createNearTalk } from './nearTalk.ts'
import { createNightVisit, type Hours, type NightVisit } from './nightVisit.ts'
import { COMES_IN, createBoards, seesBy, seesGround, stationBy } from './boards.ts'
import { LEAST_LINE_M, type StationSpot } from '../../core/frontback/lineAct.ts'
import { createFellows } from './fellows.ts'
import { saddleAt } from './saddle.ts'
import { createGrounds } from './underfoot.ts'
import { ROUND, createMakes, createNearby, zoneNow, zonesRound, type Living, type Passed } from './nearby.ts'
import { crossingsOn } from '../../core/areas/crossings.ts'
import { isFar } from '../../core/areas/farGround.ts'
import { createSeatAnswers } from './seatAnswers.ts'
import { createAreaLines, type AreaLines } from './areaLine.ts'
import type { Shelf } from '../builder/shelves.ts'
import type { About, Held } from './areaStage.ts'
import { PLANE, createAreasScene, type IslandView } from './areasScene.ts'
import { BACK_INK, backBand, wayNamed, waysIn } from '../../core/view/layWay.ts'
import { framed } from './framed.ts'
import { OWN_DAY_SAYS, ownDayIs } from '../../core/view/ownDayView.ts'
import { DUSK_FILM, PARTY_ENDS, PARTY_FROM, PARTY_GROUND, PARTY_HAND, PARTY_PAST, PRINT_SAYS, givesOf } from '../../core/view/partyWords.ts'
import { ASHORE, atTheRail, partyLacks, partyNames, partyOffer, printOf, partyRow, shipGone, stoneOffer, tailOf, viewingSides } from './partyView.ts'
import { faceOf, footOf, footSmall, hasHouseFor, mountAreasUi, nameOfHeld, ridersOf, sameTool, tabOfShelf, type Ask, type Inspect, type Tab, type Tool, type UiModel, type UiHandlers } from './areasUi.ts'
import { askedAlready, wordOfRanges } from './fromRanges.ts'
import { trailNo, ANIMAL_NOTE, ANIMAL_PLURAL, COME, FENCE_BUYS, WHY_FEWER, NEAREST_SAYS, NOT_SAFE_SO, askerOf, FOR_TOWER, LETTER_FROM, PAID_BY, ROOM_SAYS, SAY, SIGHT_NAME, ROOMS_EMPTY, ROOMS_EMPTY_OF, STAY, SAFER, STAMPED, THING, VIEW_SAYS, WINDOWS, WINDOW_OVER, WISH_RULE, WISH_SAYS, LOSES } from './areasWords.ts'
import { LOST_SAYS, spotAt } from './lostUi.ts'
import { SAY_HOST, createOfferSeek, hostAsk, seatsToo } from './hostUi.ts'
import { createViewsOf } from './viewUi.ts'
import type { ViewHelp } from '../../core/areas/viewHelps.ts'
import { hostSees } from '../../core/areas/host.ts'
import type { ResortOffer } from '../../core/areas/hostOffer.ts'
import { painting } from './painting.ts'
import { TOWN_WORDS, postComes } from './townPost.ts'
import { ARRIVAL, inTheWay, onlyThey, tellsMoney, tellsRooms } from './arrival.ts'
import { createSeek, type Seek } from './placeSeek.ts'
import { createLeastSeek } from './leastSeek.ts'
import { type Sets } from '../../core/areas/setBy.ts'
import { createLastSet } from './lastSet.ts'
import { paidLast, type Paid } from './paidFor.ts'
import { boundFor } from '../../core/areas/crossOver.ts'
import { aboutBeside, createTurns, zonesBeside } from './beside.ts'
import { SEEN_BEFORE, colOf, rowOf } from '../../core/data/squares.ts'
import { shownTwice } from '../../core/areas/variety.ts'
import { LAND } from './landWords.ts'
import { LAND_CARD_PX, createLandTool, type LandDrawn, type LandTool } from './landTool.ts'
import { createTownCard } from './ourTown.ts'
import { createCrewWalk, type CrewWalk } from './crewWalk.ts'
import { SPOT } from '../../core/data/scenery.ts'
import { asideFor, goesFor } from './aside.ts'
import { townLights } from './townLife.ts'
import { ON_ITS_WAY, onItsWay } from './underWay.ts'
import { COASTER_HAND } from '../../core/view/coasterWords.ts'
import { letGo, type Waits } from './onPlace.ts'
import { createWhoWasThere } from './whoWasThere.ts'
import { byTheCrates, createCarerStands } from '../running/carerStands.ts'
import { keeperSays } from '../../core/view/carerWords.ts'
import { createSixByDay, lanesOf, visitAt } from '../running/sixByDay.ts'
import { createFolkShow, type FolkNow, type FolkShow } from '../running/folk.ts'
import { folkOnIsle } from '../../core/areas/folk.ts'
import { placesTaken } from '../../core/running/playground.ts'
import { FOLK_WANTS, type Folk } from '../../core/data/folk.ts'
import { asPen, livingBy, livingIn, looseBy, looseIn } from '../../core/areas/roamers.ts'
import { goodMorning } from '../../core/view/crewWords.ts'
import { huntToday, menOut } from '../../core/areas/crew.ts'
import { dinedLastNight, fedLastNight, ledLastNight, rodeHome, trainLastNight, whoWasThere } from '../../core/areas/deeds.ts'
import { broughtBy } from '../../core/areas/hunt.ts'
import { litterNow } from '../../core/areas/litter.ts'
import { pictureHangs } from '../../core/areas/campsOut.ts'
import { roadHand, roadThingLights, roadThingView } from './roadHand.ts'
import { small } from '../../core/view/gardenView.ts'
import { AT_THE_BOTTLES, HEARD_IT_GO, LED, RODE, SEEN_TO } from '../../core/view/deedWords.ts'
import { forTheSquare, townAfter, type TownIs } from '../../core/areas/ourTown.ts'
import { createOwnCard, createOwnMoment, hisOwnIn, stillThere, type HisOwn, ownBy, ownKey } from './hisOwn.ts'
import { huntersOf } from '../../core/areas/hatchery.ts'
import { SAY_BROOD, nestsSay, others, penLines, whoIs } from './broodWords.ts'
import { eggNews, eggsOf, type EggsAt } from './eggsWait.ts'
import { hatchesIn } from '../../core/areas/hatchery.ts'
import { RED, nestWashes } from './broodHand.ts'
import { EGG, tipHtml } from './broodUi.ts'
import { lookoutPiece } from './cliffs.ts'
import { facesNet, lookoutLines, mastInHand } from './cliffHand.ts'
import { bestTower, createTowerSeek, together, towerInHand, towerRoom, towerSigns, towersLit } from './towerInHand.ts'
import type { TowerBy } from '../../core/areas/towerBy.ts'
import { createLosesSeek, createMoveSeek, withLoses } from './losesSays.ts'
import { lineGoes, type LineGoes } from './lineGoes.ts'
import { atRest } from './atRest.ts'
import { CARRY_SAYS, awayRoom, createTakerSeek, createZonesLit, farLines, farSigns, goesOf, intoEmpty, intoField, mateOf, notHis, ownedBy, whoIn } from './carry.ts'
import { byMate, type Goes, type NewPair } from '../../core/areas/newPairs.ts'
import type { Takers } from '../../core/areas/takers.ts'
import { byTrail, gateRings } from './trailStart.ts'
import { houseOn, standsUnder, type Drawing, type Drawn, type Pointed } from './underPointer.ts'
import { OF_THE_HALL } from './houseCard.ts'
import { createGroundMarks, type Wash } from './groundMarks.ts'
import { NEW_LAND_SECONDS, newLandSign, newLandWashes } from './newLand.ts'
import { amongWashes, overWashes } from './heldLook.ts'
import { animalOf, askOf, fenceRowsOn, laterFirst, looseOf, stormTold, threatOf, threatRowOf, whyOf } from './isleView.ts'
import { isStorming } from '../../core/running/storm.ts'

export interface AreasStart {
  readonly seed: number
  readonly headless: boolean
  readonly zoo: ZooLeft
  /** An island to open on: one a scripted player built, or a save run on from its last dawn. Absent: the landing. */
  readonly isle?: Isle | undefined
  /** An island as it was left, to go on from. */
  readonly left?: IsleAsLeft | undefined
  /** The assistant has said his piece about towers in the zoo this island was landed from. */
  readonly towerTold?: boolean
  /** Hears what to keep: after each act, at each dawn, and as the page goes. */
  readonly onKeep?: (isle: IsleAsLeft) => void
  /** Hears what it looks like each morning, and as he comes to it. */
  readonly onPicture?: ((photo: Photo) => void) | undefined
  /** The photograph of the town's last day (keepsake.ts). */
  readonly keepsake?: Keepsake | null
  /** Hears where he has hung it (D295). */
  readonly onKeepsake?: ((kept: Keepsake) => void) | undefined
  /** The pictures he took and hung on the nurse's wall (R400), and where they are kept: false where there is no room. */
  readonly wall?: readonly Hung[] | undefined
  readonly onHang?: ((all: readonly Hung[]) => boolean) | undefined
  /** The town's picture of the zoo he left (R420), while it has not come yet; and that it has. */
  readonly fromTown?: Keepsake | null
  /** The inbox as it was kept with this island, and what it is now. */
  readonly inbox?: string | null
  readonly onInbox?: ((text: string) => void) | undefined
  readonly onTown?: (() => void) | undefined
  /** The photograph of the last day of his own (R388): the one there is, and one as it is taken. */
  readonly ownDay?: Keepsake | null
  readonly onOwnDay?: (kept: Keepsake) => void
  /** The big one has come: the night is ahead on this island. */
  readonly onCut?: (r: IsleRun) => void
  /** At each dawn and as the page opens, at a pause and its end (`still`), and as it begins: for whoever works something out ahead. */
  readonly onSoon?: (r: IsleRun, still: boolean) => void
}
export interface AreasHooks {
  isle(): Isle
  run(): IsleRun
  view(): IslandView
  /** Checks only: an act as the player would make it, any entry of a log, the clock on with nothing drawn, the one that is out brought home by a scripted hand. */
  act(a: AreaAct): boolean
  enterLog(e: IsleEntry): boolean
  skip(ticks: number): void
  answer(): void
  control(): ControlView | null
  speed(i: number): void
  step(seconds: number): void
  enter(id: HeartId): void
  /** Checks only: stands the view, with no glide. */
  look(v: IslandView): void
  /** Checks only: the zone in view, whose tray is open, and the one what is in his hand is for (handZone.ts); whether anything is in it, a ride's open card with it; with what a click would do as it is shown now: the act, its price, $M (null: it is refused), and the ground it is drawn on, its first cell and how many squares across; and what he has done today. */
  zones(): { readonly tray: HeartId; readonly hand: HeartId; readonly full: boolean; readonly does: AreaAct | null; readonly priceM: number | null; readonly drawn: readonly [number, number, number?] | null }
  acts(): readonly AreaAct[]
  /** Checks only: this line said now, as his are; and the sign of each pen of the zone in view, where it is drawn on the page. */
  said(text: string): void
  signs(): readonly { readonly pen: number; readonly left: number; readonly top: number; readonly width: number; readonly height: number }[]
  /** Where a place of the island, metres, is on the page; and whether a pack is after its herd in the area in view. */
  pageOf(x: number, z: number): { x: number; y: number }
  /** Checks only: what of the page the thing in the hand takes, as its words keep clear of it; null with nothing to place. */
  handOn(): Rect | null
  /** Checks only: where the things of the zone in view lie on the page that signs speak of. */
  onPage(): OnPage
  /** Checks only: what lies on the ground now for the thing in the hand, in the zone that is for. */
  washes(): readonly Wash[]
  /** The men who came home with him, those of the area in view: where each stands (R408). */
  crew(): ReturnType<CrewWalk['where']>
  /** Of the ten with something of their own to do, those about in the zone in view and in those alive beside it (R443). */
  folk(): readonly { readonly who: string; readonly zone: HeartId; readonly x: number; readonly z: number; readonly at: string | null; readonly on: { x: number; y: number } | null }[]
  /** And the six before it (R417). */
  six(): readonly { readonly who: string; readonly x: number; readonly z: number; readonly moves: boolean; readonly on: { x: number; y: number } | null }[]
  /** Land by the square, as his hand has it (landTool.ts). */
  readonly land: Pick<LandTool, 'open' | 'shut' | 'press' | 'drag' | 'state'>
  chasing(): boolean
  /** The guests on their feet in an area. */
  parties(area: HeartId): NonNullable<ReturnType<typeof walkOf>>['parties']
  cost(): ReturnType<ReturnType<typeof createAreasScene>['cost']>
  parts(): ReturnType<ReturnType<typeof createAreasScene>['parts']>
  /** Checks only: the front seat of a ride of the area in view, taken as by its button, his head turned as by the mouse, and up again (R405). */
  readonly seat: { take(ride: number): void; /** On his feet at a place of the area in view, in its metres (R444), and how high its ground is there. */ stand(x: number, z: number, yaw?: number, hours?: Hours): void; where(): Stand | null; /** The zones that live round him, but for the one he is in: how far each is, metres, and whether it was drawn anew in this picture. */ round(): readonly { readonly id: HeartId; readonly metres: number; readonly drawn: boolean }[]; /** His place in the night, once its first picture is up. */ night(): { readonly x: number; readonly z: number; readonly yaw: number } | null; press(code: string, down: boolean): void; up(x: number, z: number): number; /** Who is about in the area in view, in its metres: its guests, and those that carry one round the riding loop. */ guests(): readonly Walker[]; riders(): readonly Body[]; /** Those of its ranges' herds. */ herds(): readonly { readonly x: number; readonly z: number; readonly kind: string }[]; animal(pen: number): AnimalPose | undefined; faces(yaw: number, pitch: number): void; on(): boolean; rides(): boolean; look(dx: number, dy: number): void; end(): void }
  dispose(): void
}

/** Half the view's height, metres, past which the whole island is in view and an area's tools are put away. */
const WHOLE_FROM = 470
/** Seconds between two times that one which can go at any moment leans on its electric fence. */
const LEANS = 16
/** Pixels of the photograph of a day of his own, as the zoo's last evening's. */
const OWN_PRINT = { width: 720, height: 450 }
/** What the island's clock goes at while a film is on, in times its first speed. */
const FILM_PACE = 0.3
/** And the hour it is lit at, whenever he looks at it: it was made that night, after dusk. */
const FILM_HOUR = 21.2
/** The one he comes down to who visits it by night. */
const NIGHT_HOUR = 23
/** Milliseconds of a picture that go to reading the ground he is on his way to walk on (R444), and to what he will see of the zones he comes near. */
const READS_MS = 4
/** Seconds between two fillings of the page's boxes while none of them is seen. */
const BOXES_S = 0.15
/** Metres to a zone within which he would see a hill of it spring up. */
const HILLS = 200
/** Metres from which he knows one who was there (whoWasThere.ts) by his own eyes; and what is told of the view farther off: near enough to see him stand, and not who he is. */
const KNOWN = 50, UNKNOWN = 200
function* NOTHING_MADE(): Generator<undefined, void> {}
/** How near he comes to the town he owns (R398), and what it is before he has done anything there. */
const TOWN_VIEW = 150, AS_IT_WAS: TownIs = {}
const NEAREST = 24
/** One notch of the wheel, and the seconds a glide takes. */
const ZOOM = 1.28
const GLIDE = 0.9
const PALETTE_SHARE = 0.15
/** Where news of eggs and young ones is told from: over the yard of the hatchery, or the nursery. */
const yardOf = (a: Area | undefined): number => {
  if (a === undefined) return 0
  if (a.nursery) return a.nursery.corner + W + 1
  // Of a breeding zone the yard that came with it, wherever on his squares it was fitted.
  const p = heartOf(a).pieces.find((q) => q.what === 'nursery') ?? heartOf(a).halt
  return cellOf(p.x + 2, p.y + 1)
}
/** Seconds a line stands before another may take its place: a long one as long as it takes to read. */
const READ = 4
const NOBODY_RIDES: UiModel['riding'] = new Map()
/** Seconds money that came is held out beside the purse. */
const PAID_SECONDS = 7
/** And the whole of a month takes, when it is passed at once. */
const PASS_SECONDS = 3
/** So many seconds before the great evening its control screen is worked out, as a small one's is from its warning on. */
const GREAT_READY = 15
/** Seconds with nobody speaking before advice nobody asked for. */
const BREATH = 5

const readFor = (text: string): number => Math.max(READ, text.length / FB_VIEW.readCharsPerSecond)
/** How much higher a young one calls, in cents. */
const YOUNG_CENTS = 900
/** Pixels round a guest's feet inside which a click is on them. */
const GUEST_PICK = 13
/** Half the view's height an animal looked for is shown at, and the one that is out. */
const FOUND = 62, OUT_VIEW = 150, BY_MATE = 210
/** And the one he drew himself, in its yard: near enough to see its face (R392). */
const HIS_OWN = 30
/** Seconds the sides that a goal is about stay marked: time enough to pick one of the pens up. */
const SIDES_STAND = 40
/** Metres what is in hand stands up, its animal and its name board; and a house, for its words lay over a hotel's roof (2026-12-29). */
const TALL = 12, heldM = (p: Part): number => ('resort' in p ? 38 : 'building' in p ? 26 : 'pen' in p ? TALL : 20)
/** Seconds of rain after an escape in it is over. */
const SHOWER = 14

/** Metres north and west of the arch a trail begins at that its hint stands: over it on the page, and not before the blue one. */
const START_M = 30

/** What the hand says fits beside the pointer: of more lines than this the grey ones go first, then the last. */
const HAND_LINES = 7
const few = (lines: readonly string[]): readonly string[] => {
  const out = [...lines]
  // First what is said in passing, then what is good; what is wrong stays.
  for (const goes of [(l: string) => l.includes('class="dim"'), (l: string) => !/class="(n )?(bad|warn)"/.test(l)]) for (let i = out.length - 1; i > 0 && out.length > HAND_LINES; i--) if (goes(out[i]!)) out.splice(i, 1)
  return out.slice(0, HAND_LINES)
}

type Asked = { readonly kind: 'guest'; readonly id: number; /** He is one of those they came with, at this place of the crowd's list, and says what they say. */ readonly slot?: number } | { readonly kind: 'path' | 'lane'; readonly cell: number } | { readonly kind: 'gate' }

export function openAreas(stage: Stage, start: AreasStart): AreasHooks {
  const canvas = stage.renderer.domElement
  const r: IsleRun = start.left?.run ?? startIsle(start.isle ?? landIsle(start.seed, start.zoo))
  const fresh_ = !start.left && !start.isle
  // One who played before a browser kept count of it: the big one has come to this island.
  if (!start.headless) hasNowBeen(r.isle.big?.came != null ? 'through' : 'island')
  /** The night just played, when this is the morning after it. */
  const night = start.left?.night ?? null
  /** Until that morning's first tick. */
  let morning = start.left?.night
  const keep = (): void => start.onKeep?.({ run: r, fight: r.escape && !r.cut ? control?.fight() ?? unfinished : undefined, night: morning })

  const overlay = Object.assign(document.createElement('div'), { className: 'overlay' })
  const signs = createSigns()
  document.body.append(overlay)
  const unmount = mountOverlay(overlay)
  /** The page with one bar at its foot (src/game/bar). */
  const page = barPage(overlay)
  overlay.append(Object.assign(document.createElement('style'), { textContent: LETTER_CSS }))
  const scene = createAreasScene(stage, r.isle.seed)
  /** What is laid on the ground for the thing in his hand, in the metres of the zone it is for (handZone.ts). */
  const handRoot = new Group()
  /** The same for where it goes along outside that zone's frame, over land that is not his. */
  const offRoot = new Group()
  scene.over3d.add(handRoot, offRoot)
  const offMarks = createGroundMarks(offRoot), marks = createGroundMarks(handRoot), sideMarks = createGroundMarks(scene.over3d)
  /** On the hotel's wall: the zoo's last evening, and beside it the last day of his own. */
  const walls = { over: scene.over3d, overlay, toScreen: (x: number, z: number, y: number) => scene.toScreen(x + scene.origin().x, z + scene.origin().z, y), up: (x: number, z: number) => scene.up(x, z) }
  /** The zoo's photograph with the place he has given it (D295); the day of his own; and the one in his hand, where it would stand. */
  let zooPhoto = start.keepsake ?? null, ownPhoto = start.ownDay ?? null, carried: { readonly wall: KeepsakeWall; at: PhotoAt | null } | null = null
  const hung = (): readonly KeepsakeWall[] => {
    const at = zooPhoto && photoAt(zooPhoto, r.isle), beside = zooPhoto && ownPhoto && !at && !carried
    return [zooPhoto && !carried ? createKeepsake({ ...walls, moves: (to) => (to === 'hand' ? carryPhoto() : photoTo(null)) }, zooPhoto, at ?? (beside ? -BESIDE : 0)) : null, ownPhoto ? createKeepsake(walls, ownPhoto, beside ? BESIDE : 0) : null].filter((w) => w !== null)
  }
  let keepsakes = hung()
  const rehang = (): void => { for (const w of keepsakes) w.dispose(); keepsakes = hung() }
  function photoTo(at: PhotoAt | null): void {
    if (!zooPhoto) return
    const { at: _, ...rest } = zooPhoto
    zooPhoto = at ? { ...rest, at } : rest
    start.onKeepsake?.(zooPhoto)
    carried?.wall.dispose()
    carried = null
    rehang()
  }
  function carryPhoto(): void {
    if (!zooPhoto || carried) return
    const ghost = createKeepsake(walls, zooPhoto, { area: active, x: 0, z: 0 })
    if (ghost) { putDown(); inspect = asked = null; carried = { wall: ghost, at: null }; rehang(); sound('ui.click', 0.7) }
  }
  /** Out of the hand again: it hangs where it did. */
  const photoDown = (): boolean => { if (!carried) return false; carried.wall.dispose(); carried = null; rehang(); return true }
  const player = start.headless ? null : createSoundPlayer()
  const corner = player ? mountCorner(player) : null
  let cues: SoundCue[] = []
  const sound = (name: SoundCue['sound'], volume = 1): void => void cues.push({ sound: name, at: null, volume })
  const no = createNo({ overlay, purse: () => islePurse(r.isle), sound: () => sound('ui.refuse') })

  let active: HeartId = 'landing'
  /** How often he has moved the map himself; and what that was as the page last moved it for him, out from under a card or to keep the end of a track in sight (-1: not since he came to this zone or zoomed). */
  let slid = 0, movedFor = -1
  /** The view has gone to the town, which is no area of his. */
  let looking: 'town' | null = null
  let tab: Tab = 'animals'
  let tool: Tool | null = null
  /** The zone what is in his hand is for, with nothing in it the one in view; and why it does not go where he points now (`points`). */
  let handOn: HeartId = active, handOut: string | null = null
  /** The same of a ride he has begun, which says all else itself (`ropeSays`). */
  let rideOut: string | null = null
  /** Where he holds it, and what he only crosses on the way to its card (core/view/heldOver.ts): the zone it is for, the plates and the card itself ask that. */
  let heldAt: HeldOver | null = null
  /** The zone on whose ground the pointer has come to rest last, or pressed; and that it goes over another one's now, which has not been asked yet. */
  let restsOn: HeartId = active, crosses = false
  /** The zone its card and its signs are written for: that in which he held it in the open last. */
  let written: HeartId = active
  /**
   * What is in his hand stands on the place marked for it, since he asked for that place: till he sets it down there, points elsewhere (onPlace.ts `letGo`), or clicks elsewhere.
   * "Best place $2.0M" went there and left him to find out that he was to click the ground (2026-12-29).
   */
  let onPlace: { readonly of: Tool; readonly at: Place; readonly waits: Waits } | null = null
  /** One more resort, as the hotel manager offers it (R422); and the one he has gone to look at, with the resort in his hand. */
  let offer: ResortOffer | null = null, offered: ResortOffer | null = null
  /** What a hotel's card has advised and he has taken into his hand: its place is the gold one. */
  let advised: ViewHelp | null = null
  let turn: Turn = 'south'
  let inspect: Inspect | null = null
  let asked: Asked | null = null
  let speed = 0, paused = false
  /** Ticks owed to the clock: the part of one between two. */
  let owed = 0
  let pointer: { x: number; y: number } | null = null
  /** The corner a fence began at, and the loop drawn so far. */
  let from: number | null = null
  /** How long the loop was before each click of it. */
  const clicksOf: number[] = []
  let line: number[] = []
  /** The pteranodon the view follows (R275). */
  let watch: number | null = null
  let line$: { who: Speaker | null; text: string; since: number; until: number; by?: WishId; as?: string } | null = fresh_ ? { who: null, text: SAY.landed, since: 0, until: 14 }
    : night ? r.isle.crew ? { who: null, text: SAY.mending, since: 0, until: 9 } : { who: null, text: SAY.morning(night.fallen), since: 0, until: 12 } : null
  // Before anybody speaks of anything one of those who came home with him says good morning (R408): who died is told of by them, and by nobody else.
  const morn = night && r.isle.crew ? goodMorning(r.isle.crew, r.isle.seed) : null
  if (morn) line$ = { who: null, as: morn.by, text: morn.text, since: 0, until: 10 }
  /** What somebody means to say: its words, or, as a function, its words for as long as it is so (R328). */
  type Line = string | (() => string | null)
  interface Said { readonly who: Speaker | null; readonly line: Line; readonly seconds: number; readonly wish?: WishId; readonly by?: WishId; readonly as?: string }
  const wordsOf = (l: Line): string | null => (typeof l === 'string' ? l : l())
  const waiting: Said[] = morn ? [{ who: null, line: SAY.mending, seconds: 8 }] : []
  /** The assistant's own voice, the zoo's (running/voice.ts): a line whose reason goes is taken back, and one that changes says what is so now. */
  const voice = createVoice({ react(text, seconds) { line$ = text === '' ? null : line$ && { ...line$, text, until: clock + seconds } }, reacting: () => line$?.text ?? null })
  let floats: { x: number; z: number; text: string; good: boolean; back: boolean; age: number }[] = []
  let clock = 0, lastSaid = -BREATH
  const said = new Set<string>()
  /** The day each area came to be too safe to be a thrill. */
  /** How many of the island's events, and of the area in view's, this page has shown. */
  let toldTo = r.told
  const heard = new Map<HeartId, number>()
  /** The control screen, from the chair's turn to its turn back; seconds of play since the last escape was over. */
  let control: ControlView | null = null
  /** An escape a reload came in the middle of, until the chair has turned to it again. */
  let unfinished = r.escape ? start.left?.fight : undefined
  /** The first morning with none of them set down (R421, arrival.ts), when the first of them was, and whether he has asked what a day costs. */
  let alone = onlyThey(r.isle), firstSet: number | null = null, askedCosts = false
  let rain = 0, dryAt = -1
  let over = false
  /** The game's picture is to be taken with the next frame. */
  let pictured = true
  /** The view as it was before an animal looked at, or one that got out, took it. */
  let before: IslandView | null = null
  /**
   * Something else has the page: an animal that is `out`, or the window of whoever is about to go, which its line opens whatever he holds. Where he was, what was open, and the pull he was in the middle of. His hand is not
   * emptied meanwhile, it waits: nothing of it is drawn, and no press is its own. Once he is back (`comesBack`) he has it as it was, half laid or not: a coaster half laid, a path half pulled and a bench he carried
   * were gone after an alarm in another zone, and the line's window shut in the picture in which it opened (seven newcomers, 2026-12-31).
   */
  let left: { readonly out: boolean; /** He has moved the map himself since: it stays there. */ readonly moved?: true; readonly active: HeartId; readonly handOn: HeartId; readonly view: IslandView; readonly tab: Tab; readonly inspect: Inspect | null; readonly pull: typeof press; readonly land: LandDrawn | null; readonly threat: boolean; /** How far the table of money was scrolled; null: it was not open. */ readonly table: number | null } | null = null
  /** The animal the view stays with, as it moves. */
  let staying: number | null = null
  /** The viewing sides somebody's goal is about, marked for a while since it was clicked, whatever is in the hand meanwhile (partyView.ts viewingSides). */
  let sides: { readonly area: HeartId; readonly cells: readonly number[]; readonly till: number } | null = null
  const sidesNow = (): readonly Wash[] => (sides && sides.area === active && clock < sides.till ? [{ cells: sides.cells, colour: '#ffd23f', opacity: 0.85 }] : [])
  /** Land he has just bought, lit and named till then (newLand.ts). */
  let bought: { readonly id: HeartId; readonly washes: readonly Wash[]; readonly till: number } | null = null
  const boughtNow = (): typeof bought => (bought && clock < bought.till && areaOf(r.isle, bought.id) ? bought : null)
  const boughtLit = (): readonly Wash[] => { const b = boughtNow(); return b?.id === active ? b.washes : [] }
  /** The staff areas that an animal's guests see, as its card was asked for them, lit till then. */
  let works: { readonly id: HeartId; readonly cells: readonly number[]; readonly till: number } | null = null
  const worksLit = (): readonly Wash[] => (works && clock < works.till && works.id === active ? [{ cells: works.cells, colour: '#ed4034', opacity: 0.5, size: 1 }] : [])
  /** The plots he had drawn over as another window took the page. */
  let landLeft: LandDrawn | undefined
  /** The young one of the yard it goes along with, for as long as its card is open. */
  let beside: number | null = null
  /** The animal he drew himself has come (hisOwn.ts): nobody else speaks till he has seen it. */
  const own = createOwnMoment()

  const aspect = (): number => innerWidth / Math.max(1, innerHeight)
  /** The whole island beside the card of its land, whether that is open or not: as he turned to the land the island slid over to make room for it (2026-12-29). */
  const wholeIsle = (): IslandView => scene.whole(aspect(), Math.min(0.4, (LAND_CARD_PX * words()) / innerWidth))
  let view = wholeIsle()
  /** `between`: from one land to another, and not about the ground he works on. */
  let glide: { from: IslandView; to: IslandView; t: number; seconds: number; between?: boolean } | null = null
  const glideTo = (to: IslandView, seconds = GLIDE, between = false): void => { glide = { from: view, to, t: 0, seconds, between } }

  // ---------------------------------------------------------------- saying things
  /** The line that is up, as it was given. */
  let speaks: Said | null = null
  /** Letters and stamps that came while nobody was to speak. */
  let heldPost: Parameters<typeof hud.post>[] = []
  /** Nobody speaks and no letter comes: he has eyes for his own animal, or sits in a ride of his own. */
  const hushes = (): boolean => own.hushes(clock) || seat.on() || film.on()
  const post = (...letter: Parameters<typeof hud.post>): void => { heardNow = true; if (hushes()) heldPost.push(letter); else hud.post(...letter) }
  /** The town's picture of the zoo he left, till its month (R420, townPost.ts); and whether something came or was said this month. */
  let townPicture = start.fromTown ?? null, heardNow = true
  const townComes = (picture: Keepsake): void => {
    townPicture = null
    start.onTown?.()
    hangs([...onWall, { ...picture, day: r.isle.day + 1 }])
    post({ key: 'town', from: TOWN_WORDS.from, says: picture.says, image: picture.url })
    sound('ui.letter')
  }
  /** The painter's by the road hangs there one day, and nobody says so (R432, R443); once, whatever he does with it. */
  let painted = false
  const paintingHangs = (): void => {
    if (painted || !pictureHangs(r.isle)) return
    painted = true
    if (!onWall.some((h) => h.url === painting().url)) hangs([...onWall, { ...painting(), day: r.isle.day + 1 }])
  }
  /** Puts a line up now, unless its reason is gone. */
  const speak = (s: Said): void => {
    const text = wordsOf(s.line)
    if (text === null) return
    heardNow = true
    speaks = s
    line$ = { who: s.who, text, since: clock, until: clock + s.seconds, ...(s.by ? { by: s.by } : {}), ...(s.as ? { as: s.as } : {}) }
    voice.say(s.line, s.seconds)
    sound('advisor.say', 0.8)
  }
  /** `wish`: the wish it asks for, dropped if it is met while the line waits; `by`: the wish it speaks of, for who says it; `as`: somebody else of that heart's. */
  const say = (who: Speaker | null, line: Line, seconds = 6, wish?: WishId, by = wish, as?: string): void => {
    const s: Said = { who, line, seconds, ...(wish ? { wish } : {}), ...(by ? { by } : {}), ...(as ? { as } : {}) }, text = wordsOf(line)
    // A line stands long enough to be read before another takes its place.
    if (hushes() || (line$ && line$.text !== text && clock < Math.min(line$.until, line$.since + readFor(line$.text)))) { if (text !== null && !waiting.some((w) => wordsOf(w.line) === text)) waiting.push(s); return }
    speak(s)
  }
  /** What a press has just done: said now, whatever is up. What had not stood long enough to be read comes after it. "Archie sold" waited behind another line, and the buyer's card was all that had changed (a newcomer, 2026-12-31). */
  let answered: { readonly text: string; readonly till: number } | null = null
  const answers = (text: string, seconds = 7): void => {
    const cut = line$ && speaks && clock < line$.since + readFor(line$.text) && wordsOf(speaks.line) === line$.text ? speaks : null
    if (hushes()) { say(null, text, seconds); return ahead(text) }
    speak({ who: null, line: text, seconds })
    answered = { text, till: clock + readFor(text) }
    if (cut && wordsOf(cut.line) !== text) waiting.unshift(cut)
  }
  /** Of all that waits to be said this comes next: an answer to what he has just done, or what is so tonight. At the fastest speed a day's talk had stood before it (R419). */
  const ahead = (text: string): void => { const at = waiting.findIndex((w) => wordsOf(w.line) === text); if (at > 0) waiting.unshift(...waiting.splice(at, 1)) }
  /** How a tool is used is not said on once it is out of the hand. */
  const hush = (text: string): void => { if (line$?.text === text) line$ = null; const at = waiting.findIndex((w) => wordsOf(w.line) === text); if (at >= 0) waiting.splice(at, 1) }
  /** Said once: true when it was now. As a function it is said for as long as it is so. */
  const once = (key: string, who: Speaker | null, line: Line, seconds = 7, as?: string): boolean => { if (said.has(key) || wordsOf(line) === null) return false; said.add(key); say(who, line, seconds, undefined, undefined, as); return true }
  /** These words while this holds. */
  const while_ = (text: string, holds: () => boolean) => (): string | null => (holds() ? text : null)
  /** Where a line leads that says so itself: by its words, for it may have to wait till another has been read. */
  const ledBy = new Map<string, () => void>()
  const leads = (text: string, go: () => void): void => { ledBy.delete(text); ledBy.set(text, go); if (ledBy.size > 30) ledBy.delete(ledBy.keys().next().value!) }
  let namesIn: { readonly areas: Isle['areas']; readonly crates: Isle['crates']; readonly text: string; readonly to: LineGoes | null } | null = null
  /** What a press on a line does: what it says itself, or to whom or what it names (lineGoes.ts); null for one that leads nowhere, and while something is out. */
  const lineLeads = (text: string): (() => void) | null => {
    if (r.escape || control) return null
    const own = ledBy.get(text), { areas, crates } = r.isle
    if (own) return own
    if (namesIn?.text !== text || namesIn.areas !== areas || namesIn.crates !== crates) namesIn = { areas, crates, text, to: lineGoes(r.isle, text) }
    const { to } = namesIn
    return to && (() => goThere(to))
  }
  /** What his hand waits for is up yet. */
  const elseOpen = (): boolean => threatens.isOpen() || inspect !== null || asked !== null || breed.isOpen() || ending.isOpen() || (!lining() && lines.has(active) && lines.now().showing())
  const goThere = (to: LineGoes): void => {
    switch (to.to) {
      case 'pen': {
        const { asks } = to
        // What goes between is laid whole by the line of its card, with its price there.
        if (asks !== 'station' && asks !== 'yard') return find(to.area, to.id)
        // From over the whole island down to that one's zone: the yard was in his hand there, and nothing on the page had changed (2026-12-31).
        if (to.area !== active || looking || view.half > WHOLE_FROM) enter(to.area)
        return asks === 'station' ? opensTray('rides') : cardDoes.feeds(to.id, 'yard')
      }
      case 'young': return findYoung(to.area, to.id)
      case 'crate': tab = 'animals'; opensNear(tab); return hold({ kind: 'crate', key: to.id })
      case 'flyer': return toThing({ area: to.area, kind: 'net', id: 0 })
      case 'empty': { const at = emptyMid(to.area, to.id); setActive(to.area); if (!left) putDown(); staying = asked = null; if (at) glideTo({ ...at, half: FOUND * 1.9 }, 1.1); inspect = { kind: 'empty', id: to.id }; return sound('ui.card', 0.7) }
      case 'zone': return enter(to.area)
      case 'tab': return opensTray(to.tab)
      case 'money': return hud.toMoney()
      case 'threat': if (!threatens.isOpen()) threatens.toggle()
    }
  }
  /** The tray itself, open: that its page was turned to was not to be seen while it was shut. */
  const opensTray = (t: Tab): void => { putDown(); inspect = asked = null; if (tab !== t) uiDoes.tab(t); page.turns(t) }
  /** The same for what a reason puts in the hand; from over the whole island nothing is opened, for that would go down to the zone in the middle. */
  const opensNear = (t: Tab): void => { if ((glide?.to ?? view).half <= WHOLE_FROM) page.turns(t) }
  /** To a field, with its window open. */
  const toField = (area: HeartId, range: number): void => { enter(area); lastSet.to({ card: range }); inspect = { kind: 'range', id: range } }
  const wishSaid = new Map<HeartId, number>()
  /** Its row says what is asked for. What is said besides: the owner's own line, as the wish comes; and where he has `clicked` it, the rule it hangs on, if there is one. */
  const sayWish = (h: HeartId, clicked = false): void => {
    const w = wishNow(r.isle, h), words = (): string | null => (wishNow(r.isle, h)?.id === w?.id && w ? WISH_SAYS[w.id] ?? (clicked ? WISH_RULE(w.id, whereOf(r.isle, h, w.id), areaOf(r.isle, h)) : null) : null)
    if (w && words() !== null) say(h, words, 9, w.id)
  }
  /** An ask that was clicked: where it is done stays ringed till something else is done; and with the animal in hand that makes a tower (`tool`), the ground for it. */
  let shown: { readonly heart: HeartId; readonly wish: WishId; readonly tool: string | null } | null = null
  const ringNow = (): Where | null => { const w = shown && wishNow(r.isle, shown.heart); return shown && w?.id === shown.wish && active === shown.heart ? whereOf(r.isle, shown.heart, w.id) : null }
  /** The way from an ask to where it is done: its shelf, the card that has the button, or the one animal in hand that would make it so. */
  const showWhere = (h: HeartId): void => {
    const w = wishNow(r.isle, h), at = w && whereOf(r.isle, h, w.id)
    // Asked for, it is said now, whoever is speaking.
    line$ = null
    sayWish(h, true)
    if (!w) return
    if (active !== h || looking || view.half > WHOLE_FROM) enter(h)
    putDown()
    inspect = asked = null
    // Where nothing that stands here now would do it, the thing itself says what is missing.
    if (!at) { opensTray(w.id === 'tower' ? 'build' : 'animals'); if (w.id === 'tower') hold({ kind: 'tower' }); return }
    const next = at.on === 'tower' ? at.tower : null, to = next?.with?.act
    if (at.on === 'shelf') { opensTray(tabOfShelf(at.shelf)); if (at.tile === 'loop') hold({ kind: 'loop' }) }
    else if (at.on === 'resort') toThing({ area: h, kind: 'resort', id: at.resort })
    else if (at.on === 'range') inspect = { kind: 'range', id: at.range }
    else if (at.on === 'pen') find(h, at.pen)
    else if (!next!.with) find(h, next!.pen!)
    else {
      if (to?.do === 'site' && to.action.type === 'move') lift(to.action.id)
      else hold(to?.do === 'uncrate' ? { kind: 'crate', key: to.crate } : { kind: 'pen', species: next!.with.species })
      if (tool?.kind !== 'move') { tab = 'animals'; page.turns(tab) }
      glideTo({ ...localOf(h, next!.with.corner), half: Math.min(view.half, 260) }, 0.9)
    }
    shown = { heart: h, wish: w.id, tool: next?.with ? JSON.stringify(tool) : null }
  }

  const localOf = (id: HeartId, cell: number): { x: number; z: number } => { const s = areaSpec(id), p = mid(cell); return { x: s.x + p.x, z: s.z + p.z } }
  const float = (at: { x: number; z: number }, text: string, good: boolean, back = false): void => { floats = [...floats, { ...at, text, good, back, age: 0 }].slice(-8) }
  const middleOf = (id: HeartId, pen: number): { x: number; z: number } | null => {
    const p = areaOf(r.isle, id)?.site.pens.find((q) => q.id === pen), s = areaSpec(id), k = p ? sideOf(p) / 2 : 0
    // One that runs loose is where it runs; before its area has been looked at, in the middle of its range (R425).
    const l = p ? undefined : looseBy(areaOf(r.isle, id)!, pen), runs = l && scene.stageOf(id)?.roaming().get(pen), mids = l && groundOf(l.area, l.range.id)?.cells
    if (runs) return { x: s.x + runs.x, z: s.z + runs.z }
    if (mids) return localOf(id, mids[mids.length >> 1]!)
    return p ? { x: s.x + (xOf(p.corner) + k) * M, z: s.z + (yOf(p.corner) + k) * M } : null
  }
  const emptyMid = (id: HeartId, pen: number): { x: number; z: number } | null => { const a = areaOf(r.isle, id), p = a && emptyOf(a.site, pen)?.empty.pen, s = areaSpec(id), k = p ? sideOf(p) / 2 : 0; return p ? { x: s.x + (xOf(p.corner) + k) * M, z: s.z + (yOf(p.corner) + k) * M } : null }
  const nameOf = (id: HeartId, pen: number): string => ((a) => a && livingBy(a, pen)?.name)(areaOf(r.isle, id)) ?? ''
  const lostOf = (key: number): Lost | undefined => r.isle.lost?.find((l) => l.key === key)
  const letterOf = (l: Lost): string | null => breed.grown(l.animal.species, l.animal.genes ?? {}, l.animal.coat)
  /** Whoever looks after the one that goes next has seen it begin, and says so once for each animal and cure, on no two days running (R332: three in a row got out before anybody named one). */
  let warned = -9, leansAt = 0
  const warnNow = (): void => {
    const storm = stormTold(r), told = `storm:${storm?.on}`
    if (storm && !said.has(told) && !onTest() && !heldOut.next()) { said.add(told); return say(storm.area, () => (r.escape ? null : stormTold(r)?.warns ?? null), 14, undefined, undefined, 'Head keeper') }
    const t = threatOf(r)
    if (!t?.warns || !t.at || r.isle.day < warned + 2 || said.has(`warns:${t.why}`)) return
    said.add(`warns:${t.why}`)
    warned = r.isle.day
    say(t.at.area, () => { const n = threatOf(r); return n?.why === t.why && !r.escape ? n.warns : null }, 14, undefined, undefined, 'Head keeper')
  }
  /** What is clicked on such a letter, on the island's map or by the asks. */
  const onLost = (e: MouseEvent): void => {
    const d = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-lost]')?.dataset : undefined
    if (d) lostDoes(d.lost!, Number(d.id))
  }
  const lostDoes = (what: string, id: number): void => {
    const l = lostOf(id)
    if (!l || control) return
    if (what === 'fetch') { if (doAct({ do: 'fetch', lost: l.key })) { sound('island.coin'); say(null, LOST_SAYS.out(l.animal.name), 7) } }
    else if (what === 'map' && l.seen) { putDown(); inspect = asked = null; staying = null; glideTo({ ...spotAt(l.seen.at), half: 520 }, 1.2) }
    // Asked for, it comes at once, whoever is speaking.
    else if (what === 'letter' && l.seen) page.reads(lostKey(l))
  }
  overlay.addEventListener('click', onLost)
  /** Money somebody here has paid and is still to be said, beside the purse, the first of it up until `paidTo`. */
  const paid: { readonly m: string; readonly for: string }[] = []
  let paidTo = 0
  /** What the island brought last by itself (core/areas/pace.ts): the next new thing has to wait for it. */
  let brought: Brought | null = null
  /** When the cruise line's people had their ride, and missed the boat for it (partyView.ts shipGone). */
  let shipMet: number | null = null
  const looked = (...things: Brought['thing'][]): void => { if (brought && !brought.looked && things.includes(brought.thing)) brought = { ...brought, at: r.tick, looked: true } }
  const letterUp = (): void => {
    const l = letterNow(r.isle)
    if (l) brought = { thing: 'letter', at: r.tick, looked: true }
  }

  /**
   * The one he drew has come: the clock goes back to its own pace, whoever was speaking waits, and there is a way to it (R392).
   */
  const ownComes = (m: HisOwn): void => {
    // It waits in the inbox, and touches no clock (R442).
    post({ key: ownKey(m), from: SAY_OWN.who, says: `${SAY_OWN.head(m)}. ${SAY_OWN.says(m)}`, goes: true })
    if (speed > 0) speed = 0
    if (line$ && speaks && clock < Math.min(line$.until, line$.since + readFor(line$.text))) waiting.unshift(speaks)
    line$ = null
    own.comes(m, clock)
    sound('verdict.met')
    if (m.kind !== 'egg') cues.push({ sound: 'animal.call', at: null, volume: 0.3, by: m.species, cents: voiceCents(m.genes) + (m.kind === 'hatched' ? YOUNG_CENTS : 0) })
  }
  /** Taken there: the lamp with its eggs, or the yard, where the view goes along with it. */
  const ownGoes = (): void => {
    const m = own.up()
    if (!m) return
    own.over(clock)
    if (!stillThere(m, r.isle)) return
    if (m.kind === 'egg') return breed.open({ kind: 'lamp', area: m.area, clutch: m.clutch })
    breed.open(null)
    setActive(m.area)
    putDown()
    asked = null
    staying = watch = null
    tab = 'young'
    inspect = { kind: 'young', id: m.key }
    beside = m.key
    const at = scene.stageOf(m.area)?.youngAt(m.key), s = areaSpec(m.area), aside = HIS_OWN * aspect() * 0.24 * Math.SQRT1_2
    glideTo({ ...(at ? { x: s.x + at.x + aside, z: s.z + at.z - aside } : localOf(m.area, yardOf(areaOf(r.isle, m.area)))), half: HIS_OWN }, 1.6)
    sound('ui.card', 0.7)
  }

  const tell = (h: Happened): void => {
    const his = hisOwnIn(h, r.isle)
    if (his) ownComes(his)
    switch (h.kind) {
      case 'month':
        morning = undefined
        heardNow = false
        pictured = true
        wallsOwn()
        keep()
        for (const { text, who } of DUSK_FILM(r.isle.parties ?? [], h.day - 1, (who) => partyNames(r.isle, { who: [who] })[0]!)) { say(null, text, 16); ahead(text); leads(text, () => showFilm(who)) }
        break
      case 'post': letterUp(); break
      case 'planes':
        if (h.paidM !== null) { float({ x: areaSpec('landing').x + 24, z: areaSpec('landing').z + 9 * M }, moneyDelta(-h.paidM), false); sound('build.resort') }
        if (h.paidM !== null) say('landing', SAY_HOST.landed(h.seats), 7)
        // Not every month anew while he spends it as fast as it comes in.
        else once(`planesBack:${Math.floor(r.isle.day / 4)}`, 'landing', SAY_HOST.notNow, 7)
        break
      case 'plane': if (h.n !== 0) float({ x: areaSpec('landing').x + 24, z: areaSpec('landing').z + 9 * M }, `${h.n > 0 ? '+' : ''}${h.n} guests`, h.n > 0); break
      case 'mended': say(null, SAY.mended(nameOf(h.area, h.pen)), 5); break
      case 'out': {
        left = { ...(left ?? leaves_()), out: true }
        press = null
        card.keeps()
        inspect = asked = null
        hud.putAway()
        sound('park.siren')
        sound('park.gasp')
        // Who is out, why, and how soon guards are there says the alarm itself (goesNow).
        line$ = null
        // Where it is, on the screen it happens on, before the chair turns.
        before = null
        staying = null
        setActive(h.area)
        const s = areaSpec(h.area), at = looseAt(areaOf(r.isle, h.area)!.site, h.pens[0]!)
        if (at) glideTo({ x: s.x + at.x, z: s.z + at.z, half: OUT_VIEW }, 0.7)
        break
      }
      case 'back': {
        const { result, area } = h
        // Its keeper is by its gate as it comes home, whoever brought it, and by the gate of one that does not (R410).
        for (const a of result.animals) {
          const site = areaOf(r.isle, area)?.site, lost = a.fate === 'dead' || a.fate === 'gone', pen = site && (lost ? emptyOf(site, a.pen)?.empty.pen : penById(site, a.pen))
          if (pen?.carer !== undefined) keeperStands.stand(pen.carer, pen, area, r.isle.day)
        }
        // Whoever got away leaves its pen empty (R331): nobody new has it.
        const by = broughtBy(huntToday(r.isle))
        line$ = { who: null, text: BACK_HOME(result, by), since: clock, until: clock + FB_VIEW.reactSeconds * 4 }
        // A press on it opens what came of it.
        leads(line$.text, () => endsAgain())
        const at = middleOf(area, result.pen) ?? emptyMid(area, result.pen)
        if (at) float(at, moneyDelta(-result.billM), false)
        break
      }
      case 'born': {
        const g = groundIn(h.area, h.range)
        if (g) float(g, `${h.n} born`, true)
        sound('island.young', 0.6)
        break
      }
      case 'starved': { const text = SAY.starved(h.n, ANIMAL_PLURAL[h.of] ?? h.of); if (once(`starved:${h.area}:${h.range}:${Math.floor(r.isle.day / 7)}`, h.area, text, 7)) leads(text, () => toField(h.area, h.range)); break }
      case 'shot':
      case 'sold': { const g = groundIn(h.area, h.range); if (g) float(g, `${h.n} ${h.kind} +$${h.paidM.toFixed(1)}M`, true); sound(h.kind === 'shot' ? 'day.lethal' : 'island.coin', 0.35); break }
      case 'letter': {
        post({ key: `stamp:${h.id}:${r.tick}`, from: LETTER_FROM[h.id], says: STAMPED[h.how](money(h.paidM), r.isle.since + r.isle.letter.by), mark: h.id, ...(h.paidM > 0 ? { pays: `+${money(h.paidM)}` } : {}) })
        if (h.paidM > 0) paid.push(PAID_BY(LETTER_FROM[h.id], h.paidM))
        sound(h.how === 'met' ? 'verdict.met' : h.how === 'late' ? 'verdict.metLate' : h.how === 'more' ? 'verdict.bridge' : 'verdict.missed')
        break
      }
      case 'ownDay': {
        const { day: d } = h, picture = ownPhoto?.says.startsWith(ownDayIs(r.isle, d)) === true
        say(null, d.guests !== null ? OWN_DAY_SAYS.over(d, picture) : d.walk.length ? OWN_DAY_SAYS.now(d) : OWN_DAY_SAYS.off, 10)
        break
      }
      case 'party': {
        const { party: p } = h, names = partyNames(r.isle, p), from = PARTY_FROM(p)
        if (h.how === 'comes') {
          brought = { thing: 'letter', at: r.tick, looked: true }
          // One who asks for a day has a card of his own with two buttons, up till he is answered (partyView.ts partyOffer).
          sound('ui.letter')
          break
        }
        if (h.how === 'no') break
        if (h.how === 'met' && p.said === ASHORE) shipMet = r.tick
        if (h.how === 'met') { paid.push(PAID_BY(from, p.paysM)); sound('verdict.met') } else sound('verdict.missed', 0.6)
        if (h.how === 'met' && givesOf(p) === 'print') prints = [...prints, { who: p.who, from }]
        // What was paid floats up with whose it is, and nobody says thanks.
        if (h.how === 'met') break
        say(null, h.how === 'not' ? PARTY_ENDS.gone(from, names[0]!) : PARTY_ENDS.missed(from, p.kind === 'sees' ? partyLacks(r.isle, p) : ''), 8)
        break
      }
      case 'given': {
        const text = givenComes(h.given, h.name), at = placeOf(h.given)
        if (text) say(null, text, 8)
        // What has come for the garden lies there, and not with the animal it is of.
        if (text && h.given.kind === 'museum') leads(text, () => opensTray('garden'))
        else if (text && at) leads(text, () => find(at.area, at.pen))
        break
      }
      case 'fetched': {
        if (h.home) sound('island.crate')
        say(null, h.home ? LOST_SAYS.home(h.name, h.pen !== null) : LOST_SAYS.ran(h.name), 9)
        break
      }
      case 'laid': case 'nurse': case 'hatched': case 'grown': case 'got': case 'home': case 'jar': case 'order': if (h.kind === 'order' && h.key === 1) brought = { thing: 'orders', at: r.tick, looked: false }; breed.tell(h); break
      case 'wish':
        // What was asked for is done: the asking gives way, and the money floats up with whose it is.
        if (line$?.by === h.id) line$ = null
        paid.push(PAID_BY(`The ${askerOf(h.heart, h.id).toLowerCase()}`, h.paidM))
        sound('island.coin')
        break
      case 'moved':
      case 'big':
        break
    }
  }
  const groundIn = (id: HeartId, range: number): { x: number; z: number } | null => { const a = areaOf(r.isle, id), g = a && groundOf(a, range); return g ? localOf(id, g.cells[Math.floor(g.cells.length / 2)]!) : null }

  // ---------------------------------------------------------------- the clock, the zoo's (R272)
  /** When he last did anything to the island, on the page's clock. */
  let didAt = 0
  /** What he did today, each with the island before it, and the island after the last (core/areas/undo.ts, R359, D319). */
  let done: Stood | null = null
  /** Seconds the clock may still go on before what he set down is no longer offered on its card to be turned or taken back: as for a ride just built (running/lineHand.ts). Z goes back all day. */
  let backFor = 0
  /** What R turns with nothing in the hand (lastSet.ts). */
  const lastSet = createLastSet()
  const BACK_SECONDS = 12
  const enterNow = (e: IsleEntry): boolean => {
    const was = r.isle, clicks = (done && goneOn(done, was, r.tick))?.clicks ?? []
    if (!enterIsle(r, e)) return false
    didAt = clock
    // What he did not do himself, an animal out among it, is the clock's.
    done = e.kind === 'act' ? { tick: r.tick, clicks: [...clicks, { act: e.act, before: was, ...(samePress ? { with: true as const } : {}) }], isle: r.isle } : clicks.length && e.kind !== 'big' ? { tick: r.tick, clicks, isle: was } : null
    const stood = e.kind === 'act' ? setBy({ act: e.act, before: was }) : null
    if (stood) lastSet.set(stood.id)
    backFor = BACK_SECONDS
    if (e.kind === 'big') start.onSoon?.(r, false)
    keep()
    return true
  }
  /** Ticks a second now: the speed, slowed while a letter is read, none while paused. */
  const rate = (): number => {
    // In the front seat the island goes on at a pace of its own, however he had set the clock (R405).
    // A film is looked at in its own time: at the fastest speed a third of the month had gone by before it was over.
    if (film.on() && !control && !isStopped()) return FILM_PACE * RUN_CLOCK.ticksASecond
    const held = control || isStopped() ? null : seat.pace()
    if (held !== null) return held
    // While he lays out a day of his own the clock waits for him: an animal had got out over it (seen 2026-12-26).
    if (paused || control || isStopped() || ownDay.isOpen()) return 0
    // People are seen to run, whatever the speed, before the chair turns.
    if (r.escape) return RUN_CLOCK.ticksASecond
    const chosen = RUN_CLOCK.speeds[speed]!, slow = ownDay.pace()
    if (slow !== null) return slow * chosen
    if (passing) return MONTH_TICKS / PASS_SECONDS
    return chosen * RUN_CLOCK.ticksASecond
  }
  /** The rest of a month goes by at once, as in the zoo (running/runGame.ts): since which one, and what there was in the purse. What gets out stops it, and a day of his own. */
  let passing: { readonly day: number; readonly had: number } | null = null
  const passed = (): void => {
    if (!passing || (r.isle.day === passing.day && !r.escape && !r.cut && !ownDayNow(r.isle))) return
    const m = r.isle.cashM - passing.had
    if (r.isle.day !== passing.day) paid.push({ m: `${m < 0 ? '−' : '+'}$${Math.abs(m).toFixed(1)}M`, for: `in ${monthNamed(r.isle.since + r.isle.day)}` })
    passing = null
    owed = Math.min(owed, 1)
  }
  /** What comes over the player: asked in his own seconds, kept in the log. */
  const comes = (): void => {
    if (r.escape || r.cut) return
    if (ofMonth(r.tick) === 0) start.onSoon?.(r, false)
    const due = (holds: boolean): void => { const goes = heldOut.due(dueOut(r), holds, r.tick); if (goes) enterNow({ tick: r.tick, kind: 'out', ...goes }) }
    // While he sits in a ride of his nothing breaks out.
    if (seat.on()) return due(true)
    if (bigNow(r)) { enterNow({ tick: r.tick, kind: 'big' }); return }
    // As in the zoo, a test ride comes home first.
    due(own.keepsPeace(clock) || onTest())
  }
  const heldOut = createHeldOut<NonNullable<ReturnType<typeof dueOut>>>((w) => { const site = areaOf(r.isle, w.area)?.site; return site !== undefined && w.case.pens.every((id) => penById(site, id) !== undefined) }), onTest = (): boolean => lines.has(active) && lines.now().testing()
  const runClock = (seconds: number): number => {
    const ticks = rate()
    if (!isleRuns(r)) { owed = 0; return 0 }
    owed += seconds * ticks
    while (owed >= 1 && isleRuns(r)) { tickIsle(r); owed--; comes(); passed() }
    if (!isleRuns(r)) owed = 0
    if (leaseShareOf(r.isle, r.inM) >= 0.5) once('lease', null, SAY.leaseFirst(HOLD.clearM, HOLD.leaseShare))
    if (r.isle.cashM < 0) once('debt', null, () => (r.isle.cashM >= 0 ? null : r.isle.loanM < loanMostM(r.isle) ? SAY.debt : SAY.debtFull))
    return paused ? 0 : (seconds * ticks) / RUN_CLOCK.ticksASecond
  }
  const finish = (result: EscapeResult): void => {
    enterNow({ tick: r.tick, kind: 'result', result })
    // The builder as it was left.
    if (left) { ({ active, handOn, tab, view } = left); glide = null }
    if (!control) comesBack()
  }
  const leaves_ = (): NonNullable<typeof left> => ({ out: false, active, handOn, view: glide && !glide.between ? glide.to : view, tab, inspect, pull: press?.button === 0 && press.moved && (pulls || drags || trails || from !== null || garden.hand.draws()) ? press : null, land: land.on() ? land.state() : null, threat: threatens.isOpen(), table: ui.accountAt() })
  /** What else had the page is over: what he had is open, and in his hand again if it is there yet. */
  const comesBack = (): void => {
    const had = left
    if (!had || r.escape) return
    left = null
    if (r.cut) return
    if (had.out) hud.putBack()
    else {
      if (active !== had.active) lines.rests(active)
      ;({ active, handOn, tab } = had)
      if (!had.moved && (Math.hypot(view.x - had.view.x, view.z - had.view.z) > 1 || Math.abs(view.half - had.view.half) > 1)) glideTo(had.view, 0.7)
    }
    // Whoever he had taken up may be gone since.
    if (tool && (tool.kind === 'move' ? !areaOf(r.isle, tool.from)?.site.owner.includes(tool.id) : tool.kind === 'crate' && !r.isle.crates.some((c) => c.key === (tool as { key: number }).key))) putDown()
    // Set down on its best place it stays there till he moves the pointer elsewhere, from wherever that is now.
    if (onPlace) onPlace = { ...onPlace, waits: { from: pointer, met: false, at: pointer, since: Infinity } }
    // The button went up meanwhile: the pull goes on with the pointer, and ends with his next press.
    press = had.pull
    goesOn = press !== null
    // Its own opening moves the view to the whole island: it stays where he had it.
    if (had.land) { const was = view; land.open(had.land); view = was; glide = null }
    if (had.inspect && (had.inspect.kind !== 'pen' || livingBy(areaOf(r.isle, active)!, had.inspect.id))) inspect = had.inspect
    if (had.threat) threatens.toggle()
    if (had.table !== null) ui.account(true, had.table)
  }
  /** He has pressed on one that is out: the control screen comes at once, on the great evening as on any other. There his press had waited for the daylight to go, so that nobody should notice another alarm, and each of four who pressed did (2027-01-02). */
  let hurried = false
  /** The great one's escape, in the seconds before it. */
  let great: { readonly areas: Isle['areas']; readonly area: HeartId; readonly case: Case | null } | null = null
  const giveEscape = (): void => {
    // From the warning on, so that a press as it gets out finds the screen ready; the great one, which nobody is warned of, as long before.
    if (!r.escape && !goesAt.who && !start.headless && bigNear(r, GREAT_READY)) { if (great?.areas !== r.isle.areas) great = { areas: r.isle.areas, area: chairIn(r.isle), case: bigCase(r.isle) } } else great = null
    const comes_ = r.escape ?? (goesAt.who ? nextOut(r.isle, r.tick) : great)
    if (comes_?.case && !control && !start.headless) readyControl(stage, fieldOf(areaOf(r.isle, comes_.area)!), comes_.case)
    if (!r.escape) hurried = false
    if (control || over || (isleRuns(r) && !hurried)) return
    // The big one comes the same way, and does not turn back.
    const cut = r.cut ? (): void => { over = true; start.onCut?.(r) } : undefined
    if (cut && (!r.escape || start.headless)) return cut()
    if (!r.escape || start.headless) return
    control = openControl({ stage, overlay }, fieldOf(areaOf(r.isle, r.escape.area)!), r.escape.case, finish, { big: cut, left: unfinished, ordered: keep, first: r.isle.met.length <= 1 || r.isle.outs <= 1, talk: { now: r.isle.talk, tick: r.tick } })
    unfinished = undefined
  }

  // ---------------------------------------------------------------- acts
  /** The button that is being answered has asked by itself. */
  let asksItself = false
  const asked_ = (act: () => boolean): boolean => { asksItself = true; try { return act() } finally { asksItself = false } }
  /** All that one press buys: one step for Undo as well (core/areas/undo.ts). */
  let samePress = false
  const atOnce = (all: readonly AreaAct[]): boolean => all.reduce((did, a) => { samePress = did; try { return doAct(a) || did } finally { samePress = false } }, false)
  /** So much of the bank at one press, by its own steps. */
  const borrow = (m: number): void => { let got = false; for (let left = m; left > 0 && doAct({ do: 'loan', take: true }); left -= LOAN.stepM) got = true; if (got) sound('island.coin') }
  /** The last herd sold off a range, while the day lasts. */
  let herdSold: UiModel['herdSold'] = null, herdDay = -1
  /** `why`: what is said of a refusal, where the page knows more of it than the rules. */
  const doAct = (a: AreaAct, at?: number, why: (r: AreaRefusal) => string = (q) => isleNo(r.isle, a, q)): boolean => {
    const yard = (): string[] => r.isle.areas.flatMap((x) => (x.brood?.young ?? []).map((y) => y.name)), had = yard()
    const out = tryAct(r.isle, a)
    if (!out.ok) { no.say(why(out.refusal)); return false }
    // Nothing much is given away at one press: what has not asked by its own button is asked about beside it (gives.ts).
    const goes = givesAway(r.isle, a), gives = asksItself ? null : goes
    if (isMuchGiven(gives, r.isle.cashM) && !no.ask(JSON.stringify(a), givesAsks(r.isle, a, gives), gives.animals === 1)) { sound('ui.click', 0.6); return false }
    const stood = 'area' in a ? areaOf(r.isle, a.area as HeartId)?.site : undefined
    const same = shownTwice(r.isle), buyer = a.do === 'send' ? ORDER_FROM[r.isle.bred.orders.find((o) => o.key === a.order)?.id ?? ''] : undefined
    if (!enterNow({ tick: r.tick, kind: 'act', act: a })) return false
    if (!same && shownTwice(r.isle)) once('variety', null, LAND.variety, 7)
    const boxed = stood && 'area' in a && !(a.do === 'site' && a.action.type === 'decor' && a.action.crate !== 'dear') ? cratedBy(stood, areaOf(r.isle, a.area as HeartId)!.site) : null
    if (boxed) say(null, CRATED.did(boxed.names, boxed.n), 7)
    // As in the zoo: what was sold can be had back while the day lasts (D68).
    // One he made something of is fetched (R391): sold off its card, or sent to whoever wrote for one.
    const went = a.do === 'site' && a.action.type === 'sell' ? { area: a.area, pen: a.action.id } : a.do === 'send' && a.from.kind === 'pen' ? { area: a.from.area, pen: a.from.pen } : null
    if (went) isFetched(went.area as HeartId, went.pen)
    if (a.do === 'site' && a.action.type === 'sell') { soldIn = a.area; const s = soldNow(); if (s) sold.show(s) }
    // Of one that has no such card the news says what went, for how much and to whom: a player looked at his money to see whether he had sold it (2026-12-29). Of several at one press nothing is said one by one.
    else if (goes && goes.animals <= 1 && a.do !== 'clear' && a.do !== 'openUp' && !(a.do === 'young' && asksItself)) answers(CARRY_SAYS.sold(goes.what, money(-out.priceM), buyer))
    if (out.priceM !== 0 && at !== undefined && 'area' in a) float(localOf(a.area as HeartId, at), moneyDelta(-out.priceM), out.priceM < 0)
    news()
    // Who has left the yard already is not to be found a place in a line that waited its turn.
    for (const name of had.filter((n) => !yard().includes(n))) hush(SAY_BROOD.grown(name))
    return true
  }
  /** Those on their way out, each so many seconds in; and where each animal of the area in view stood last. */
  let fetches: { readonly area: HeartId; readonly of: Fetch; readonly tick: number; t: number; shut?: true }[] = [], stoodAt: ReadonlyMap<string, AnimalPose> = new Map(), guestsAt: readonly Walker[] = []
  /** Whoever looked after one that went, or that has come home, where it stood (R410). */
  const keeperStands = createCarerStands()
  function isFetched(area: HeartId, pen: number): void {
    const site = areaOf(r.isle, area)?.site, left = site && emptyOf(site, pen)
    if (!site || !left?.empty.to) return
    const p = left.empty.pen, was = area === active ? stoodAt.get(`pen:${pen}:animal`) : undefined, half = (sideOf(p) * M) / 2, f = fetchOf(site, p, was ? { x: was.x, z: was.z, facing: was.facing } : { x: xOf(p.corner) * M + half, z: yOf(p.corner) * M + half, facing: 0 })
    if (f) fetches.push({ area, of: f, tick: r.tick, t: 0 })
  }
  /** Where the last sale was. */
  let soldIn: HeartId | null = null
  const soldNow = (): Sold | null => { const a = soldIn && areaOf(r.isle, soldIn); return a ? lastSold({ sold: a.site.sold, day: r.isle.day }) : null }
  /** What it costs to have it back on this ground: an animal brings what its own build is worth, and its fence (core/areas/acts.ts). */
  const soldM = (): number => { if (!soldIn || !soldNow()) return 0; const out = tryAct({ ...r.isle, cashM: LENT_M }, { do: 'site', area: soldIn, action: { type: 'unsell' } }); return out.ok ? out.priceM : soldNow()!.priceM }
  function unsell(): void {
    const s = soldNow()
    if (!s || !soldIn) return no.say(NOTHING_BACK)
    const area = soldIn, m = soldM()
    if (doAct({ do: 'site', area, action: { type: 'unsell' } }, undefined, (q) => (q.code === 'cash' ? NO_WHY.cash(money(m), money(r.isle.cashM)) : SOLD.taken))) {
      sound('ui.place')
      if (s.pen) find(area, s.pen.id)
    }
  }
  /** Which of the clicks since the clock last moved is spoken of: the one that set down what is looked at, or the last that set anything down here. */
  const setNow = (): number => {
    if (!done || backFor <= 0 || done.tick !== r.tick || done.isle !== r.isle || r.escape || r.cut || control) return -1
    const { clicks } = done, i = inspect && 'id' in inspect ? clickOf(clicks, active, inspect.id) : -1
    if (i >= 0) return i
    const last = clicks.findLast((d) => setBy(d) !== null), s = last && setBy(last)
    // Set down over the line it is spoken of as long as he is at it; the card of another is of the zone in view.
    return s && (s.area === active || (inspect === null && lastSet.atIt())) ? clickOf(clicks, s.area, s.id) : -1
  }
  /** Whether R turns it: his card is open, or he has turned to nothing else since. */
  const turnsNow = (): boolean => lastSet.atIt() || (inspect !== null && 'id' in inspect && done !== null && clickOf(done.clicks, active, inspect.id) >= 0)
  /**
   * The last thing he did today goes back, whichever it was, and with the next press the one before it (D319): day-6 had taken fountains for lamps, five of them, and only the last went
   * back; and "There is nothing to take back" stood beside a button that offered it (day-3, D204).
   */
  const undo = (): void => {
    const today = done && !r.escape && !r.cut && !control ? goneOn(done, r.isle, r.tick) : null, i = today ? lastStep(today.clicks) : -1
    if (!today || i < 0) return unsell()
    const step = today.clicks[i]!, { act: a } = step
    if (a.do === 'site' && a.action.type === 'sell') { soldIn = a.area; return unsell() }
    const out = takenBack(today.clicks, i, r.tick)
    if (!out || out.isle.cashM < Math.min(0, r.isle.cashM)) return no.say(BACK_STUCK)
    madeSo(out, step, 'back')
  }
  /** The square a click was about, for what is said over it and for the view. */
  const cellFor = (step: Done): { readonly area: HeartId; readonly cell: number } | null => {
    const s = setBy(step), { act: a, before: was } = step
    if (a.do === 'site') { const cell = squareOf(a.action, areaOf(was, a.area)!.site); return cell >= 0 ? { area: a.area, cell } : null }
    if (a.do === 'replant') return { area: a.area, cell: cellOfSpot(a.put.spot) }
    const cell = s ? areaOf(r.isle, s.area)!.site.owner.indexOf(s.id) : -1
    return s && cell >= 0 ? { area: s.area, cell } : null
  }
  /** The island is as these clicks make it, one of them turned or gone. */
  const madeSo = (out: Undone, step: Done, how: 'turn' | 'back'): void => {
    const isle = numbered(out.isle, r.isle), m = isle.cashM - r.isle.cashM, at = cellFor(step), set_ = setBy(step)
    // Land goes back as well: he leaves a zone before it is gone, and nothing of the page's stays for it (looked at from inside, its undo had stopped the page).
    const gone = r.isle.areas.flatMap((a) => (areaOf(isle, a.id) ? [] : [a.id]))
    if (gone.includes(active) || gone.includes(handOn)) { setActive(isle.areas[0]!.id); glideTo(wholeIsle()) }
    restood(r, isle)
    for (const id of gone) { lines.gone(id); for (const m_ of [people, tens, wereThere, lives, besides, answering, stairsOf, seeks, heard, wishSaid] as readonly Map<HeartId, unknown>[]) { (m_.get(id) as { dispose?(): void } | undefined)?.dispose?.(); m_.delete(id) } }
    done = { tick: r.tick, clicks: out.done, isle }
    if (at && how === 'back' && !looking && view.half <= WHOLE_FROM) {
      const p = localOf(at.area, at.cell), q = scene.toScreen(p.x, p.z, 0)
      if (q.x < 0 || q.y < 0 || q.x > innerWidth || q.y > innerHeight) { if (at.area !== active) setActive(at.area); glideTo({ ...p, half: view.half }, 0.7) }
    }
    if (Math.abs(m) >= 0.05 && at) float(localOf(at.area, at.cell), moneyDelta(m), m > 0)
    if (how === 'back') { if (set_ && inspect && 'id' in inspect && inspect.id === set_.id) { inspect = null; staying = null } watch = null; sound(Math.abs(m) >= 0.05 ? 'ui.cash' : 'ui.pick') } else sound('ui.turn', 0.7)
    hand = null
    keep()
  }
  /** What it would be to take it back, worked out anew only when something was done. */
  let backKept: { readonly of: unknown; readonly n: number; readonly at: number; readonly is: UiModel['justSet'] } | null = null
  const justSet = (): UiModel['justSet'] => {
    const i = setNow()
    if (i < 0) return null
    const { clicks } = done!
    if (backKept?.of === clicks[i]!.act && backKept.n === clicks.length && backKept.at === didAt) return backKept.is
    const s = setBy(clicks[i]!)!, back = takenBack(clicks, i, r.tick), area = areaOf(r.isle, s.area)!
    const name = area.site.pens.find((p) => p.id === s.id)?.name ?? THING(area, s.id)
    backKept = { of: clicks[i]!.act, n: clicks.length, at: didAt, is: back ? { id: s.id, backM: back.isle.cashM - r.isle.cashM, paidM: paidWith(done!, i), turns: turnedRound(clicks, i, r.tick) !== null, key: String(numberOf(clicks[i]!)), name: `${name.charAt(0).toUpperCase()}${name.slice(1)}` } : null }
    return backKept.is
  }
  /** What he has paid for since, whatever it is, a path and a fence among it (paidFor.ts): worked out anew only when something was done. */
  let paidKept: { readonly at: number; readonly n: number; readonly is: Paid | null } | null = null
  const paidNow = (): Paid | null => {
    if (!done || backFor <= 0 || done.tick !== r.tick || done.isle !== r.isle || r.escape || r.cut || control) return null
    if (paidKept?.at !== didAt || paidKept.n !== done.clicks.length) paidKept = { at: didAt, n: done.clicks.length, is: paidLast(done) }
    return paidKept.is
  }
  /** Turned where it stands, or taken back whole, as if it had been so from the first. */
  const setAgain = (how: 'turn' | 'back', id?: number): boolean => {
    const now = setNow(), i = now < 0 || id === undefined || setBy(done!.clicks[now]!)?.id === id ? now : clickOf(done!.clicks, active, id)
    if (i < 0) return false
    const { clicks } = done!, out = how === 'turn' ? turnedRound(clicks, i, r.tick) : takenBack(clicks, i, r.tick)
    if (!out) { no.say(how === 'turn' ? MOST.turn : BACK_STUCK); return true }
    madeSo(out, clicks[i]!, how)
    return true
  }
  /** Every event since the last time, told. */
  const news = (): void => {
    const fresh = r.told > toldTo ? r.events.slice(toldTo - r.told) : []
    toldTo = r.told
    for (const h of fresh) tell(h)
    const word = fresh.some((h) => h.kind === 'month') && !askedAlready(r.isle, fresh) ? wordOfRanges(r.isle, (key) => said.has(key)) : null
    if (!word) return
    const { key, text, as, area, range } = word
    once(key, null, text, 10, as)
    leads(text, () => toField(area, range))
  }
  /** What is in hand may be set down in another area: one of ours in its crate, or taken up with its pen. */
  const carries = (t: Tool | null): boolean => t?.kind === 'crate' || (t?.kind === 'move' && areaOf(r.isle, t.from)?.site.pens.some((p) => p.id === t.id) === true)
  /** Something is in his hand, of the garden's and the rides' too: whoever has written waits, folded to a row (D311). */
  const handFull = (): boolean => tool !== null || carried !== null || garden.hand.holding() !== null || lining()
  /** Everything but the line's own hand. */
  const putDownAll = (): void => { garden.hand.putDown(); tool = null; from = null }
  const putDown = (): void => { if (left && !left.out) left = null; endsPull(); garden.hand.putDown(); if (lines.has(rideZone())) lines.hand().putDown(); handOn = active; handOut = null; turned = false; tool = offered = advised = onPlace = null; from = null; for (const told of [SAY.loop, SAY.give, ...(lesson ? [lesson] : [])]) hush(told); lesson = null }

  /** Another zone in view while his hand waits: nothing of it is put away. */
  const visits = (id: HeartId): void => {
    looking = null
    movedFor = -1
    if (id === active) return
    lines.rests(active)
    active = id
    inspect = asked = watch = null
    if (lesson) { hush(lesson); lesson = null }
  }

  /** A zone from over it, its own plots in the middle: a zone of one was looked at with the six of its block round it, and lay at the window's edge (2026-12-29). */
  const overZone = (id: HeartId): IslandView => scene.over(id, aspect(), PALETTE_SHARE * words(), areaOf(r.isle, id)?.site.squares)
  /** All his zones, from far enough that each is lit and named. */
  const overZones = (): IslandView => framed(r.isle.areas.flatMap(({ id, site }) => { const s = areaSpec(id); return (site.squares ?? [0, 1, 2, 3, 4, 5]).flatMap((q) => [0, 1].flatMap((i) => [0, 1].map((j) => ({ x: s.x + ((q % 3) + i) * SQUARE_M, z: s.z + (Math.floor(q / 3) + j) * SQUARE_M })))) }), aspect(), WHOLE_FROM + 1)
  const enter = (id: HeartId): void => {
    staying = null
    setActive(id)
    glideTo(overZone(id), GLIDE, true)
    inspect = asked = null
    sound('ui.pick', 0.6)
  }
  /** To the town he owns, from near, with its card. */
  const toTown = (): void => {
    putDown()
    inspect = asked = staying = watch = null
    looking = 'town'
    glideTo({ x: TOWN.x, z: TOWN.z, half: TOWN_VIEW }, 1.4)
    sound('ui.pick', 0.6)
  }
  /** What he holds goes along from the zone in view to another where it may stand there: an animal taken up by road (breeds-3: "Move" let go of it on the island's map), but no house that is moved, nothing begun, and no mast where there is no net. */
  const goesAlong = (t: Tool, was: HeartId, to: HeartId): boolean => {
    const there = readIsle(r.isle).areas.find((a) => a.area.id === to)
    return keptIn(r.isle, t, was, was, from !== null || (t.kind === 'loop' && line.length > 1)) === null && !(there && noneThere(r.isle, there, t) !== null)
  }
  const setActive = (id: HeartId): void => {
    if (left) return visits(id)
    looking = null
    movedFor = -1
    if (id === active) return
    // A new ride and a piece of the garden go into any zone of his: whoever zoomed out with one and came down over another has it in his hand there (2026-12-29).
    const was = active, piece = garden.hand.forOne() || (garden.hand.holding() !== null && !garden.bound()), ride = lining() && (handOn === id || lines.over(handOn, id))
    lines.left(active)
    if (handOn !== active && !(ride && handOn === id)) lines.left(handOn)
    // Not where he goes to the zone he has just set something down in, over the line.
    { const i = setNow(); if (i < 0 || setBy(done!.clicks[i]!)?.area !== id) lastSet.to('area') }
    active = handOn = id
    asked = null
    // The window of one of the ten is his, whichever of two zones the middle of the view is in.
    if (inspect?.kind !== 'folk') inspect = null
    if (!piece) garden.hand.putDown()
    if (tool) {
      const there = areaOf(r.isle, id)
      if (!goesAlong(tool, was, id)) putDown()
      else if (tool.kind === 'loop' && there) line = [rideGates(there)!.out]
    }
    watch = null
    // What is said of the gold and the red is said of the ground in view.
    if (lesson) { hush(lesson); lesson = null }
    if (tool && areaOf(r.isle, id)) { nestsLesson(tool); violetLesson() }
    // Nobody asks him for anything as he walks in.
    if (!seat.on()) tellsOf(id)
  }
  /** What somebody would like there, once. */
  const tellsOf = (id: HeartId): void => {
    if (!areaOf(r.isle, id)) return
    const seen = r.isle.wishes[id] ?? 0
    if (wishNow(r.isle, id) && wishSaid.get(id) !== seen) { wishSaid.set(id, seen); sayWish(id) }
  }
  /**
   * He goes over the line into the next zone of his, on his feet or in a cabin of a gondola that goes there: that is the one he is in from now on. Whatever is near him lives on by its own metres
   * (nearby.ts); only the corner from which everything is told is another, and it is so before anything of this frame asks where it is.
   */
  const goesOver = (): void => {
    if (!seat.on() || !byDay()) return
    const at = seat.where(), carried = boards.his()
    if (!at || (seat.carried() && !(carried && isFar(carried.ride)))) return
    const o = areaSpec(active), to = zoneNow(r.isle, active, { x: o.x + at.x, z: o.z + at.z }), s = areaSpec(to)
    if (to === active) return
    setActive(to)
    scene.from(to)
    seat.moved(o.x - s.x, o.z - s.z)
  }
  /** The view goes to an animal of the player's, and its card opens. */
  const find = (area: HeartId, pen: number): void => {
    const at = middleOf(area, pen)
    if (!at) return
    setActive(area)
    if (!left) putDown()
    staying = null
    glideTo({ ...at, half: FOUND * 1.9 }, 1.1)
    look(pen)
    sound('ui.card', 0.7)
  }
  /** To a thing of a zone, whatever it is, and its window opens: from the money's table and the guests' window (moneyTable.ts, whyGuests.ts). */
  const toThing = ({ area, kind, id }: Holding): void => {
    const a = areaOf(r.isle, area), cure = kind === 'net' ? losing.of(r.isle, { area, kind, id })?.helps?.act : undefined, deck = cure?.do === 'pullDown' ? cure.resort : id, cells = !a || kind === 'ride' ? [] : cellsOf(a, kind, deck), s = areaSpec(area)
    if (!a) return
    const xs = cells.map(xOf), ys = cells.map(yOf), of = { x0: Math.min(...xs) * M, z0: Math.min(...ys) * M, x1: (Math.max(...xs) + 1) * M, z1: (Math.max(...ys) + 1) * M }
    // Beside the table it was pressed in, where that stands open; a ride goes over half a zone, and has no room beside it.
    const to = !cells.length ? null : viewBeside(of, { w: innerWidth, h: innerHeight, list: ASIDE.wide ? (ASIDE.wide + 8) * words() : 0, card: (WINDOW.wide + 22) * words() }, FOUND * 1.9)
    if (!to?.list) ui.account(false)
    if (kind === 'pen') find(area, id)
    else {
      setActive(area)
      if (!left) putDown()
      staying = null
      inspect = asked = null
      if (kind === 'ride') { tab = 'rides'; lines.now().open(id); return }
      inspect = kind === 'loop' ? { kind } : cure?.do === 'sellFlyer' ? { kind: 'flyer', id: cure.flyer } : kind === 'net' ? { kind: 'lookout', id: deck || (a.sky?.lookouts[0]?.id ?? -1) } : kind === 'young' ? { kind: 'nursery', id } : { kind: kind === 'station' ? 'building' : kind, id }
      sound('ui.card', 0.7)
    }
    if (to) glideTo({ x: s.x + to.x, z: s.z + to.z, half: to.half }, 1.1)
  }
  /** And to a young one in its yard. */
  const findYoung = (area: HeartId, key: number): void => { setActive(area); glideTo({ ...localOf(area, yardOf(areaOf(r.isle, area))), half: FOUND * 1.9 }, 1.1); inspect = { kind: 'young', id: key } }
  /** An animal's card opened: what the player looks at counts at night (R150). */
  const look = (pen: number): void => {
    lastSet.to({ card: pen })
    inspect = { kind: 'pen', id: pen }
    asked = null
    const there = areaOf(r.isle, active)
    if (there && livingBy(there, pen)) enterNow({ tick: r.tick, kind: 'act', act: { do: 'site', area: active, action: { type: 'look', id: pen } } })
  }

  /** The first time the ground is washed gold or red, the nurse says which is whose; it is not said on once the hand is empty. */
  let lesson: string | null = null
  /** What the violet ground is, once for each who writes, while what is in the hand has some. */
  const violetLesson = (): void => {
    const p = r.isle.party
    if (p && seenPlaces().length) once(`violet:${p.on}`, null, while_(PARTY_GROUND(PARTY_FROM(p)), () => r.isle.party?.on === p.on && seenPlaces().length > 0), 9)
  }
  const nestsLesson = (t: Tool): void => {
    const p = partOf(t), a = readIsle(r.isle).areas.find((q) => q.area.id === handOn)
    if (!p || !a?.brood) return
    const species = 'pen' in p.part ? p.part.pen : null
    // Its own brother or its mother is not told to it as a mate.
    const who = t.kind === 'crate' ? r.isle.crates.find((q) => q.key === t.key)?.who : t.kind === 'move' ? areaOf(r.isle, t.from)?.site.pens.find((q) => q.id === t.id)?.who : undefined
    const lone = species && a.brood.parents.find((q) => q.mate === null && q.pen !== p.ignore && a.area.site.pens.some((o) => o.id === q.pen && o.species === species && !isFamily(r.isle.bred, who, o.who)))
    const tell = (key: string, text: string): void => { if (once(key, 'hatchery', text, 9)) lesson = text }
    if (lone) tell('gold', SAY_BROOD.gold(whoIs(a, lone.pen), a.brood))
    // What the ground shows, and only then (broodHand.ts).
    const hunter = huntersOf(a.area).find((h) => h.species !== species && h.id !== p.ignore)
    if (hunter && nestWashes(a, null, species ? { species, id: p.ignore, cells: [] } : null).some((w) => w.colour === RED)) tell('red', SAY_BROOD.red(whoIs(a, hunter.id)))
  }

  const hold = (t: Tool | null): void => {
    const same = sameTool(t, tool)
    // A second click on the trail's tile is no wish to be rid of it (day-2, 2026-12-24). It says again how it is drawn; Escape lets go.
    if (same && t?.kind === 'loop') { say(null, SAY.loop, 9); sound('ui.pick', 0.7); return }
    putDown()
    inspect = asked = null
    // Nothing lies under what is carried, and the view follows nobody while it is (day-4, D136: words over words with a ride's card open).
    staying = null
    if (t && lines.has(active)) lines.now().close()
    if (!same && t) {
      lastSet.to('tool')
      tool = t
      if (t.kind === 'loop') { const g = rideGates(areaOf(r.isle, active)!); if (!g || line[0] !== g.out) { line = g ? [g.out] : []; clicksOf.length = 0 } tab = 'rides'; once('loop', null, SAY.loop, 9); if (g && !glide) { const at = mid(g.out); slide(intoRoom([onIsle(active, at.x, at.z)], roomNow_())) } }
      if (t.kind === 'range' && t.give) once('give', null, SAY.give, 8)
      nestsLesson(t)
      violetLesson()
      if (t.kind === 'crate' && r.isle.crates.every((c) => !c.raised)) once('crates', null, while_(SAY.crates, () => tool?.kind === 'crate'), 9)
    }
    sound('ui.pick', 0.7)
  }

  const uiDoes: UiHandlers = {
    tab(t) {
      lastSet.to('tab')
      shown = null
      tab = t
      if (t === 'rides') looked('drawing', 'gondola')
      else if (t === 'garden') looked('hedge')
      else if (t === 'build') looked('nursery')
      putDown()
      sound('ui.click', 0.6)
    },
    hold(t) { shown = null; takesUp(() => hold(t)) },
    whole() { watch = null; glideTo(wholeIsle()); if (!carries(tool)) putDown(); inspect = asked = null; staying = null; sound('ui.click', 0.6) },
    enter,
    find,
    goes: toThing,
    land(use) { if (land.on()) land.shut(); else { hush(SAY.buy); land.open(use ? { use } : landLeft); landLeft = undefined } },
    close() { inspect = null },
    wheel(e) { onWheel(e) },
    line() {
      const go = line$ && lineLeads(line$.text)
      if (line$) line$ = { ...line$, until: clock }
      if (!go) return
      // It does what it says whatever he holds, and that waits while a window it leads to is open.
      if (!left && handFull()) left = leaves_()
      go()
      if (left && !left.out && !elseOpen()) left = null
    },
    // The warning's: a fence round each it speaks of (isleView.ts `wired`), as in the Threat window.
    lineAct() {
      const t = threatOf(r)
      if (!t?.warns || line$?.text !== t.warns) return
      if (atOnce(t.wired.map(({ area, pen }) => ({ do: 'site', area, action: { type: 'fence', id: pen, fence: 'electric' } })))) { sound('ui.place'); line$ = { ...line$, until: clock } }
    },
    garden: (action, data) => takesUp(() => {
      lastSet.to('tool')
      inspect = asked = null
      if (tab === 'rides') {
        putDownAll()
        // The tray is that of the zone in view: a new ride he held over the next one is back in it.
        if (handOn !== active && lines.over(handOn, active)) handOn = active
        lines.now().shelfDid(action, data)
        return
      }
      if (lines.has(rideZone())) lines.hand().putDown()
      if (lines.has(active)) lines.now().close()
      tool = null
      garden.hand.pressed(action, data)
    }),
    act: (name, d) => takesUp(() => {
      // A button of the box beside the list is the hand's: it waits no longer.
      if (left && OF_THE_HAND.has(name)) { threatens.close(); inspect = asked = null; comesBack() }
      const id = Number(d.id ?? d.pen ?? d.range), area = active
      switch (name) {
        case 'turn': turnHand(); break
        case 'way': setWay(d.v); break
        case 'turnSet': setAgain('turn', id); break
        case 'takeBack': if (d.id) setAgain('back', id); else undo(); break
        case 'planes': if (doAct({ do: 'planes' })) sound('build.resort'); break
        case 'host': if (r.isle.host?.says !== d.v) tellHost(d.v as 'yes' | 'no'); break
        case 'spotters': if (doAct({ do: 'spotters', area, resort: id, on: d.v === '1' })) sound('ui.click'); break
        case 'hostShow': toOffer(); break
        case 'viewHelp': toView(Number(d.v)); break
        case 'hostLeave': if (doAct({ do: 'host', says: 'leave' })) { sound('ui.click', 0.6); if (offered) putDown() } break
        case 'town': if (doAct({ do: 'town' })) { sound('verdict.last'); say(null, SAY.town, 9) } break
        case 'ourTown': toTown(); break
        case 'lot': if (doAct({ do: 'lot', area, range: Number(d.range), kind: d.kind as PreyKind | HunterKind })) { sound('island.crate'); warnRange(Number(d.range)) } break
        case 'wish': showWhere(d.v as HeartId); break
        // Whom somebody has written about: the view goes there.
        case 'party': {
          const p = r.isle.party, at = partyRow(r.isle)?.at, two = viewingSides(r.isle)
          // Two to be seen beside each other: both, with the side of each that is meant, and no card over them.
          if (two) { setActive(two.area); putDown(); inspect = null; staying = null; const s = areaSpec(two.area); glideTo({ x: s.x + two.view.x, z: s.z + two.view.z, half: two.view.half }, 1.1); sides = { area: two.area, cells: two.cells, till: clock + SIDES_STAND }; sound('ui.card', 0.7) }
          else if (at) find(at.area, at.pen)
          // What he is to set there comes into the hand, over the ground on which it counts.
          if (at && p?.sets && p.sets.piece !== 'ride') toSet(p.sets, at)
          break
        }
        case 'flyer': if (doAct({ do: 'flyer', area })) { sound('island.crate'); const f = areaOf(r.isle, area)!.sky!.flyers.at(-1)!; inspect = { kind: 'flyer', id: f.id }; putDown() } break
        case 'nameFlyer': doAct({ do: 'dressFlyer', area, flyer: id, name: d.v! }); break
        case 'paintFlyer': if (doAct({ do: 'dressFlyer', area, flyer: id, coat: d.v! })) sound('ui.click'); break
        case 'sellFlyer': if (doAct({ do: 'sellFlyer', area, flyer: id })) { inspect = null; watch = null; sound('island.coin') } break
        case 'watch': watch = watch === id ? null : id; sound('ui.click'); break
        // What one of the ten would like to have comes into the hand, and the tray it is in from now on opens with it.
        case 'folk': {
          // One in the zone beside this one: the hand works where he is, so the view goes over to him.
          if (inspect?.kind === 'folk' && inspect.zone !== active) { const { zone, at } = inspect, s = areaSpec(zone); setActive(zone); glideTo({ x: s.x + at.x, z: s.z + at.z, half: view.half }, 0.7) }
          inspect = null; tab = 'garden'; garden.hand.hold(FOLK_WANTS[d.key as Folk], true); break
        }
        case 'unmast': if (doAct({ do: 'mast', area, cell: id, down: true })) { inspect = null; sound('island.coin') } break
        case 'moveLookout': { tool = { kind: 'lookout', moving: id }; const l = areaOf(r.isle, area)?.sky?.lookouts.find((q) => q.id === id); if (l) turn = l.turn; inspect = null; sound('ui.pick'); break }
        // From the window of a house a zone came with, to where its business is done (houseCard.ts).
        case 'house': {
          inspect = null
          if (d.v !== 'trail') page.turns(d.v!)
          else if (areaOf(r.isle, area)!.ride) inspect = { kind: 'loop' }
          else hold({ kind: 'loop' })
          sound('ui.card', 0.7)
          break
        }
        // A sheet that is open lay over the card.
        case 'inspect': breed.open(null); lastSet.to({ card: id }); inspect = d.kind === 'loop' ? { kind: 'loop' } : { kind: d.kind as 'pen', id }; putDown(); sound('ui.card', 0.7); break
        // From then on it is somebody, and its card opens.
        case 'nameCalf': if (doAct({ do: 'nameCalf', area, range: id, key: Number(d.key), name: d.v! })) { sound('ui.click'); look(Number(d.key)) } break
        case 'nameYoung': doAct({ do: 'young', area, key: id, to: { name: d.v! } }); break
        case 'nameHouse': if (doAct({ do: 'nameHouse', area, resort: id, name: d.v! })) sound('ui.click'); break
        case 'paintYoung': if (doAct({ do: 'young', area, key: id, to: { coat: repainted(areaOf(r.isle, area)?.brood?.young.find((y) => y.key === id)?.coat, d.v!) } })) sound('ui.click'); break
        case 'sellYoung': if (doAct({ do: 'young', area, key: id, to: 'sell' }, yardOf(areaOf(r.isle, area)))) { inspect = null; sound('island.coin') } break
        case 'hatch': if (doAct({ do: 'hatch', area, clutch: id })) sound('ui.click'); break
        case 'sellSpare': {
          const go = readIsle(r.isle).areas.find((q) => q.area.id === area)!, spare = breed.use.spare(go), sum = go.brood!.young.reduce((n, y) => n + (spare.includes(y.young.key) ? y.sellsM : 0), 0)
          if (spare.length > 1 && !no.ask(`spare:${area}:${spare.join()}`, GIVES_YOUNG(spare.length, sum))) { sound('ui.click', 0.6); break }
          if (asked_(() => spare.filter((key) => doAct({ do: 'young', area, key, to: 'sell' })).length > 0)) { inspect = null; float(localOf(area, yardOf(areaOf(r.isle, area))), moneyDelta(sum), true); sound('island.coin') }
          break
        }
        case 'crateYoung': {
          const key = r.isle.nextCrate
          if (!doAct({ do: 'young', area, key: id, to: 'crate' })) break
          hold({ kind: 'crate', key })
          tab = 'animals'
          sound('island.crate')
          break
        }
        case 'sellCrate': if (doAct({ do: 'sellCrate', crate: id })) { sound('island.coin'); putDown() } break
        case 'move': lift(id); break
        case 'moveResort': { tool = { kind: 'resort', moving: id }; const s = areaOf(r.isle, area)?.resorts.find((q) => q.id === id); if (s) turn = s.turn; inspect = null; sound('ui.pick'); break }
        case 'moveNursery': { tool = { kind: 'nursery', moving: id }; const n = areaOf(r.isle, area)?.nursery; if (n) turn = n.turn; inspect = null; sound('ui.pick'); break }
        case 'guardsGo': if (doAct({ do: 'site', area, action: { type: 'sell', id, back: true } })) { inspect = null; sound('ui.place') } break
        case 'placeSign': if (site$({ type: 'placeSign', id, up: d.up === '1' })) sound('ui.click'); break
        case 'noTrail': if (doAct({ do: 'ride', area, line: null })) { inspect = null; sound('ui.place') } break
        case 'guests': inspect = null; hud.toBook('guests'); break
        case 'toPlanes': cardDoes.planes?.(); break
        case 'herd': opensTray('range'); break
        case 'pullDown': if (doAct({ do: 'pullDown', area, resort: id })) { inspect = null; sound('ui.place') } break
        case 'moveIn': if (doAct({ do: 'swap', area, pen: id, from: JSON.parse(d.at!) as Extract<AreaAct, { do: 'swap' }>['from'] })) { sound('island.crate'); find(area, id) } break
        case 'refill': if (doAct({ do: 'refill', area, pen: id, species: d.kind as SpeciesId })) { sound('island.crate'); find(area, id) } break
        case 'hide': { putDown(); inspect = asked = null; tab = 'garden'; const row = garden.hide(); if (row) leadsTo(area, [row], 190); break }
        case 'photo': if (!photoDown()) carryPhoto(); break
        case 'wall': inspect = null; breed.open({ kind: 'book', tab: 'wall' }); sound('ui.card'); break
        case 'layRow': if (garden.row()?.lay()) { sound('ui.place'); garden.hand.putDown(); tab = 'young' } break
        // What stood on it as he pressed, whatever it would say now.
        case 'showRoom': case 'buildHere': case 'buildBest': case 'makeRoom': { const deed = deeds.find((q) => q.n === Number(d.deed)); cardHeld = null; if (deed && deed.of === tool) deed.does(); else sound('ui.refuse'); break }
        case 'borrow': borrow(Number(d.m)); break
        case 'keep': doAct({ do: 'keep', area, range: id, n: Number(d.v) }); sound('ui.click', 0.5); break
        case 'clear': {
          const what = d.v as 'prey' | 'pack', was = areaOf(r.isle, area)!.ranges.find((q) => q.id === id)?.[what], n = Math.min(was?.n ?? 0, Number(d.n)), had = r.isle.cashM
          if (!was || !asked_(() => doAct({ do: 'clear', area, range: id, what, n }))) break
          herdSold = { area, range: id, kind: was.kind, n, m: r.isle.cashM - had }
          herdDay = r.isle.day
          sound('island.coin')
          break
        }
        case 'herdBack': if (herdSold && doAct({ do: 'herdBack', area: herdSold.area, range: herdSold.range, kind: herdSold.kind, n: herdSold.n })) { herdSold = null; sound('ui.place') } break
        case 'hunt': if (doAct({ do: 'hunt', area, range: id, on: d.v === '1' })) sound('ui.click'); break
        case 'give': tool = { kind: 'range', id, give: true }; inspect = null; once('give', null, SAY.give, 7); break
        case 'openUp': {
          const his = areaOf(r.isle, area)?.ranges.find((q) => q.id === id)?.named ?? []
          if (!doAct({ do: 'openUp', area, range: id })) break
          inspect = null
          sound('ui.place')
          if (his.length) { tab = 'animals'; sound('island.crate') }
          break
        }
      }
    }),
  }
  const ui = mountAreasUi(overlay, uiDoes)
  /** What the hotel manager is told (R422), at his question or at the switch in the Build list. */
  const tellHost = (says: 'yes' | 'no' | 'later'): void => {
    if (!doAct({ do: 'host', says })) return
    looked('host')
    sound(says === 'yes' ? 'verdict.met' : 'ui.click', says === 'yes' ? 0.6 : 1)
  }
  /** What would give the hotel whose card is open more to look out on (viewHelps.ts). */
  const views = createViewsOf()
  /** Why something of his loses money, and what helps: for its row in the money's table and for its card. */
  const losing = createLosesSeek(), movesClear = createMoveSeek()
  const viewsNow = (): readonly ViewHelp[] => { const id = inspect?.kind === 'resort' ? inspect.id : null, h = id === null ? undefined : readIsle(r.isle).areas.find((a) => a.area.id === active)?.resorts.find((x) => x.resort.id === id); return views.look(r.isle, active, h ?? null) }
  const toView = (n: number): void => {
    const v = viewsNow()[n]
    if (!v) return
    hold(null)
    tab = v.species ? 'animals' : 'build'
    tool = v.species ? { kind: 'pen', species: v.species } : { kind: 'resort', moving: v.resort }
    turn = v.place.turn
    advised = v
    sound('ui.pick')
    glideTo({ ...localOf(v.area, v.place.corner), half: Math.min(view.half, 260) }, 0.9)
  }
  /** The place for one more resort, looked for while the page draws. */
  const offers = createOfferSeek()
  const toOffer = (): void => {
    if (!offer) return
    const o = offer
    setActive(o.area)
    hold(null)
    tab = 'build'
    tool = { kind: 'resort' }
    turn = o.place.turn
    offered = o
    glideTo({ ...localOf(o.area, o.place.corner), half: Math.min(view.half, 260) }, 1.1)
  }
  /** One of the things somebody has asked for, into the hand: over that animal's pen, or by the hall where people come off the plane; a statue is that animal's, wherever it lives. */
  const toSet = (sets: Sets, at: { readonly area: HeartId; readonly pen: number }): void => {
    const kind = sets.piece, to: HeartId = sets.at === 'landing' ? 'landing' : at.area, hall = areaOf(r.isle, to)?.site.buildings.find((b) => b.kind === 'visitorCenter')
    if (kind === 'ride') return
    setActive(to)
    putDown()
    inspect = asked = null
    tab = 'garden'
    if (sets.at === 'landing' && hall) glideTo({ ...localOf(to, hall.corner + W + 1), half: 170 }, 1.1)
    garden.hand.hold(kind)
    if (kind !== 'statue') return
    // Not one that waits in its crate, which may be anybody's.
    garden.hand.pressed('box', { i: '-1' })
    garden.hand.pressed('whose', { i: String(to === at.area ? at.pen : -(1000 * (r.isle.areas.findIndex((a) => a.id === at.area) + 1) + at.pen)) })
  }
  /** A standing pen or building into the hand, turned as it stands. */
  const lift = (id: number, area = active, to: Pick<Extract<Tool, { kind: 'move' }>, 'away' | 'by' | 'then'> = {}): void => {
    const site = areaOf(r.isle, area)?.site, was = site?.pens.find((q) => q.id === id) ?? site?.buildings.find((q) => q.id === id)
    if (was) turn = was.turn
    lastSet.to('tool')
    putDown()
    tool = { kind: 'move', id, from: area, ...to }
    inspect = null
    staying = null
    sound('ui.pick')
    violetLesson()
  }
  /** One of his into his hand, wherever he lives, or one bought: to be set down beside its mate (core/areas/newPairs.ts). */
  const toHand = (g: Goes, to: { readonly by?: number; readonly then?: number }): void => {
    tab = 'animals'
    if ('buys' in g) return hold({ kind: 'pen', species: g.buys, ...to })
    const { at } = g, key = at.kind === 'crate' ? at.key : r.isle.nextCrate
    if (at.kind === 'pen') return lift(at.pen, at.area, to)
    if (at.kind === 'young' ? !doAct({ do: 'young', area: at.area, key: at.key, to: 'crate' }) : at.kind === 'range' && !doAct({ do: 'fetchHome', area: at.area, id: at.pen })) return
    hold({ kind: 'crate', key, ...to })
  }
  const beginsPair = ({ area, goes, two }: NewPair): void => {
    enter(area)
    const [first, then] = goes
    if (!first) { tab = 'build'; hold({ kind: 'nursery' }); return }
    toHand(first, then && !('buys' in then) ? { then: then.who! } : { by: two[0]!.who! })
    // Over the one that stays, from near enough to see the ground lit beside it.
    const { at } = two[0]!, by = !then && at.kind === 'pen' ? middleOf(area, at.pen) : null
    if (by) glideTo({ ...by, half: BY_MATE }, 1.1)
  }
  /**
   * The card what is in his hand came from, if any, and the view as he last had it by his own hand: put away, it leads back there (jobs-4, 2026-12-30: four clicks to find her again). Only what the page has moved goes back: his own
   * zoom was lost by it four times (two of five players, 2026-12-30). Another thing in the hand came from elsewhere.
   */
  let cameFrom: { readonly area: HeartId; readonly card: Inspect | null; readonly view: IslandView; /** He has moved the view since. */ readonly moved: boolean; readonly tool: Tool | null; readonly piece: ReturnType<typeof garden.hand.holding> } | null = null
  const OF_THE_HAND: ReadonlySet<string> = new Set(['turn', 'way', 'showRoom', 'makeRoom', 'buildHere', 'buildBest', 'borrow'])
  /** Whatever he presses that puts something into his hand, or another thing in its place: whichever card or list it is on. */
  const takesUp = (does: () => void): void => {
    const waited = left !== null, was = { area: active, card: inspect, view: glide && !glide.between ? glide.to : view, moved: false }, full = handFull() && !waited, had = { tool, piece: garden.hand.holding() }
    does()
    const piece = garden.hand.holding()
    // Another thing taken up while the first one waited: that one is put away.
    if (waited && left && (tool !== had.tool || piece !== had.piece)) { left = null; if (piece === had.piece) garden.hand.putDown(); else tool = null; if (lining()) lines.hand().putDown(); handOn = active }
    if (!handFull() || (full && tool === had.tool && piece === had.piece)) return
    cameFrom = { ...(full && cameFrom && cameFrom.tool === had.tool && cameFrom.piece === had.piece ? cameFrom : was), tool, piece }
  }
  /** He has moved the view himself. */
  const movesView = (): void => { if (left && !left.out) left = { ...left, moved: true }; if (cameFrom) cameFrom = { ...cameFrom, view, moved: true } }
  /** To be asked before the hand is emptied. */
  const wayBack = (): (() => void) => {
    const c = handFull() && cameFrom && cameFrom.tool === tool && cameFrom.piece === garden.hand.holding() ? cameFrom : null
    return () => {
      cameFrom = null
      const a = c && areaOf(r.isle, c.area)
      if (!c || !a) return
      if (active !== c.area) setActive(c.area)
      // A card is of its own zone, wherever he looks; from a list the zone he has moved to is the one he is in.
      if (c.card || !c.moved) movedFor = slid
      if (Math.hypot(view.x - c.view.x, view.z - c.view.z) > 1 || Math.abs(view.half - c.view.half) > 1) glideTo(c.view)
      if (c.card?.kind === 'pen') { if (livingBy(a, c.card.id)) look(c.card.id) } else if (c.card) { inspect = c.card; if ('id' in c.card) lastSet.to({ card: c.card.id }) }
    }
  }
  /**
   * What is in the hand put away by himself: it is where it was, and nothing is paid (the fifth jobs, 2026-12-30: "Escape leaves her in her pen, unpaid"; one that was to go to another zone had gone into a crate, for $1M).
   * One that waits in a crate waits on, and that is said; the line leads to the zones that take it, and not into the one he had looked at before.
   */
  const putAway = (): void => {
    const t = tool
    putDown()
    if (t?.kind !== 'crate' || r.isle.day === 0) return
    const { key } = t, c = r.isle.crates.find((x) => x.key === key), text = c && CARRY_SAYS.waits(c.name)
    if (text && once(`waits:${key}`, null, while_(text, () => r.isle.crates.some((x) => x.key === key)), 8)) { ahead(text); leads(text, () => { hold({ kind: 'crate', key }); glideTo(overZones(), 1.1) }) }
  }
  const warnRange = (id: number): void => {
    const g = readIsle(r.isle).areas.find((a) => a.area.id === active)?.ranges.find((q) => q.range.id === id)
    if (g?.range.pack?.kind === 'tyrannosaurus' && g.range.prey?.kind !== 'triceratops') say(active, SAY.wrongMeat, 7)
    else if (g?.range.pack && g.starvesIn !== null && g.starvesIn < 6) say(active, SAY.tooMany(ANIMAL_PLURAL[g.range.pack.kind] ?? g.range.pack.kind, g.starvesIn), 7)
  }
  /** The player has turned what is in the hand: a lookout then stays as he turned it. */
  let turned = false
  const turnHand = (): void => { turned = true; turn = TURNS[(TURNS.indexOf(turn) + 1) % 4]!; hand = null; sound('ui.turn', 0.7) }

  // ---------------------------------------------------------------- the zoo's panels, its people and its animals (R272, R258)
  const site$ = (action: Extract<AreaAct, { do: 'site' }>['action']): boolean => doAct({ do: 'site', area: active, action })
  /** Refused, a piece says why beside the pointer already: nothing more is said of it. */
  const plants = (act: Extract<AreaAct, { do: 'site' | 'replant' }>): boolean => {
    const t = tryAct(r.isle, act), spot = act.do === 'replant' ? act.put.spot : act.action.type === 'decor' ? act.action.put[0]?.spot : undefined
    // What costs a million or more says so where it stands: from high up it is a few pixels, and the press seemed to have done nothing (day-7, D361).
    // And what a piece taken up brings rises where it stood: a click that removed it was answered by nothing but a hint that nothing is there (2026-12-29).
    const [first] = act.do === 'site' && act.action.type === 'decor' && act.action.put.length === 0 ? act.action.take : [], was = first === undefined ? undefined : areaOf(r.isle, act.area)!.site.decor?.find((d) => d.id === first)
    if (!t.ok) { sound('ui.refuse'); return false }
    if (!doAct(act, spot !== undefined && t.priceM >= 1 ? cellOfSpot(spot) : undefined)) return false
    if (was && -t.priceM >= 0.0005) { const s = areaSpec(act.area), at = middleOfPiece(was); float({ x: s.x + at.x, z: s.z + at.z }, `+${small(-t.priceM)}`, true, true) }
    return true
  }
  /** His animals that live in other areas than this one, or run loose in it: a statue of one can stand here (isle-4b wanted Sorrel's where three were hurt, and she had just gone). */
  const elsewhere = (here: HeartId): readonly StatueOf[] => r.isle.areas.flatMap((a, i) => (a.id === here ? looseIn(a).map((l) => l.who) : livingIn(a)).map((p): StatueOf => ({ pen: -(1000 * (i + 1) + p.id), species: p.species, name: p.name, ...(p.coat ? { coat: p.coat } : {}), ...(p.genes ? { genes: p.genes } : {}) })))
  /** What has happened to one of them, wherever it lives (R349): what it brought with it, what it does beside a ride there, and that it hatched here. */
  const lived = (here: HeartId, id: number): readonly Had[] => {
    const a = id < 0 ? r.isle.areas[Math.floor(-id / 1000) - 1] : areaOf(r.isle, here), n = id < 0 ? -id % 1000 : id, l = a && looseBy(a, n), pen = l ? asPen(l) : a && penById(a.site, n)
    if (!a || !pen) return []
    const kin = r.isle.bred.kin.find((k) => k.who === pen.who), nests = r.isle.areas.filter((x) => x.brood)
    const hatched: Had[] = kin?.of ? [{ what: 'hatched', when: isleDate(r.isle, kin.born - 1), on: nests.length === 1 ? nests[0]!.id : 'nowhere', ...(nests.length === 1 ? { at: yardOf(nests[0]!) } : {}) }] : []
    return [...hatched, ...momentsOf(a.site, pen, a.id, (month) => isleDate(r.isle, month))]
  }
  /** One of them as another area numbers it: by its own number where it lives, and by one below nought anywhere else. */
  const asHere = (here: HeartId, on: HeartId, pen: number): number => {
    const i = pen < 0 ? Math.floor(-pen / 1000) - 1 : r.isle.areas.findIndex((a) => a.id === on), n = pen < 0 ? -pen % 1000 : pen
    return i < 0 || !r.isle.areas[i] ? pen : r.isle.areas[i].id === here && penById(r.isle.areas[i].site, n) ? n : -(1000 * (i + 1) + n)
  }
  const covers = (x: number, y: number): boolean =>
 panelsNow().some((b) => b.right > b.left && x > b.left - 6 && x < b.right + 6 && y > b.top - 6 && y < b.bottom + 6)
  /** The zoo's own garden over this area (areaGarden.ts): what it holds stands apart from `tool`. */
  const garden: AreaGarden = createAreaGarden(overlay, { pointer: () => pointer, isle: () => r.isle, active: () => active, on: () => handOn, run: () => walkOf(r, active), act: (area, action) => plants({ do: 'site', area, action }), replant: (area, from, piece, put) => plants({ do: 'replant', area, from, piece, put }), play: (s, v) => sound(s, v), screenOf: (id, x, z, y) => toPage(x, z, y, id), others: elsewhere, moments: lived, asHere, pageOf: onIsle, look: (id, x, z) => glideTo({ x: areaSpec(id).x + x, z: areaSpec(id).z + z, half: view.half }, 0.7), aside(id, places) { const list = ui.panels[1]?.getBoundingClientRect(); if (list && list.width > 0) asideAt(places, list, id) }, covered: covers })
  const slides = createSlides({ known: knowsToSlide, learnt: nowKnowsToSlide })
  /** The zoo's own gondola over the areas (areaLine.ts): it too holds what it holds apart from `tool`. */
  const lines: AreaLines = createAreaLines(overlay, {
    signs,
    borrow,
    isle: () => r.isle, active: () => active, on: () => rideZone(), run: (id) => walkOf(r, id), act: (area, action) => asked_(() => doAct(rideAct(r.isle, area, action))), no: (why) => no.say(why),
    play(id, name, volume = 1, more) { const s = areaSpec(id); cues.push({ sound: name, at: more?.at ? { x: s.x + more.at.x, y: 4, z: s.z + more.at.z } : null, volume, ...(more?.count === undefined ? {} : { count: more.count }) }) },
    screenOf: (id, x, z, y) => toPage(x, z, y, id), point: (id) => pointOf(pointer, id), pointer: () => ({ x: pointer?.x ?? 0, y: pointer?.y ?? 0, plan: pointer !== null && !looking && view.half <= WHOLE_FROM }),
    look(id, x, z) { const s = areaSpec(id); glideTo({ x: s.x + x, z: s.z + z, half: view.half }, 0.7) },
    aside: (id, cells, card) => asideAt(cells.map(mid), card, id), clears: (id, end) => slide(intoRoom(roundIt(end).map(mid).map((p) => onIsle(id, p.x, p.z)), roomNow_())),
    pageOf: onIsle,
    opened() { tool = null; inspect = asked = null; garden.hand.putDown(); tab = 'rides' },
    trays: () => opensNear('rides'),
    full: () => handFull(),
    covered: covers,
    seat: () => hasSeat(r) && r.escape === null && control === null && !ownDay.shows(),
    sits: (ride) => seat.take(ride),
  })
  /** Who answers him as he goes by, an area each. */
  const answering = new Map<HeartId, ReturnType<typeof createSeatAnswers>>()
  /** The clock as he had it when he sat down. */
  let had = { speed: 0, paused: false }
  /** The ground he walks on (R444), and who is in his way there. */
  const walkedOn = createGrounds()
  /** The zones that live round him there (nearby.ts), and what has to be made before one can. */
  const nearby = createNearby(), makes = createMakes()
  /** Those of the last picture, for whoever plays the page by script. */
  let livingNow: readonly Living[] = []
  /** Zones whose stage still has what he alone saw there, who is up again. */
  let letsGo: HeartId[] = []
  const nearTalk = createNearTalk()
  let inHisWay: readonly Round[] = [], toWalk = false
  /** By day the arches between his zones are open to him, and the gondolas that go from one to another take him along; the night is one zone. */
  const byDay = (): boolean => nights.hours() === 'park'
  /** The arches of a zone that he can go through, in its own metres. */
  let arches: { readonly of: Isle['areas']; readonly by: ReadonlyMap<HeartId, readonly { readonly x: number; readonly z: number }[]> } | null = null
  const archesOf = (id: HeartId): readonly { readonly x: number; readonly z: number }[] => {
    if (!byDay()) return []
    if (arches?.of !== r.isle.areas) arches = { of: r.isle.areas, by: new Map(r.isle.areas.map((a) => { const s = areaSpec(a.id); return [a.id, crossingsOn(r.isle).flatMap((c) => (c.a.id === a.id || c.b.id === a.id ? [{ x: c.at.x - s.x, z: c.at.z - s.z }] : []))] })) }
    return arches.by.get(id) ?? []
  }
  /** A place by the metres of the zone he is in, in whichever of his zones it lies and by that one's; null on land that is nobody's. */
  const zoneAt = (x: number, z: number): { readonly area: Area; readonly x: number; readonly z: number } | null => {
    const o = areaSpec(active), area = areaUnder(r.isle, { x: x + o.x, z: z + o.z }), s = area && areaSpec(area.id)
    return area && s ? { area, x: x + o.x - s.x, z: z + o.z - s.z } : null
  }
  /** Metres the ground is raised there. */
  const upAt = (x: number, z: number): number => { const p = zoneAt(x, z); return p && p.area.id !== active ? scene.stageOf(p.area.id)?.up(p.x, p.z) ?? 0 : scene.up(x, z) }
  /** The rides' own ticks they have gone on for beyond the island's clock since he is on his feet. */
  let ridden = { trains: 0, cabins: 0 }
  /** What of his he can get on, and who rides with him (R444): the rides of the zone he is in, and the gondolas from zone to zone wherever they stop. */
  const boards = createBoards({
    rides: () => ({ next: (id) => (isFar(id) ? null : lines.now().next(id)), car: (id, k) => (isFar(id) ? lines.far.car(active, id, k) : lines.now().car(id, k)), mine(at) { lines.far.mine(at && isFar(at.ride) ? at : null); lines.now().mine(at && !isFar(at.ride) ? at : null) } }),
    stairs: () => (byDay() ? [...stairsIn_(active), ...lines.far.stairs(active)] : stairsIn_(active)), ground: upAt,
    cars: (id) => { const site = areaOf(r.isle, active)?.site ?? {}; return isFar(id) ? lines.far.cabins(id) : coasterById(site, id)?.trains ?? lineById(site, id)?.cabins ?? 0 },
    room(x, z, feet) { const w = walkedOn.world(active); return w && Math.abs(floorAt(w, x, z, feet) - feet) < 0.3 && roomAt(w, x, z, feet) },
  }), fellows = createFellows()
  /** The nearest place to one where he has room to stand. */
  const roomBy = (x: number, z: number): Stand | null => { const w = walkedOn.world(active); return w && standNear(w, x, z, upAt, undefined, 5) }
  /** The front seat of his own rides, once he has lived through the night (R405). */
  const seat = createFrontSeat({
    overlay, canvas, headless: start.headless, rides: () => lines.now(), origin: () => areaSpec(active),
    underfoot: {
      world: (now) => walkedOn.world(active, now), ground: upAt, rounds: () => inHisWay,
      // On his own land, in nobody's pen, on no range and in no house: beside it.
      may(x, z) { const p = zoneAt(x, z); if (!p) return false; const { site } = p.area, c = Math.floor(p.z / M) * W + Math.floor(p.x / M), k = site.kind[c]; return k !== KIND.pen && k !== KIND.building && !site.grounds?.some((g) => g.cells.includes(c)) },
    }, boards: (s) => boards.at(s) ?? saddleAt({ saddle: () => scene.stageOf(active)?.saddle, beside: roomBy }, s) ?? scene.stageOf(active)?.jeeps.at(s, roomBy, () => { const run = walkOf(r, active); return run ? seenBeside(guestsHere(run)) : 0 }) ?? null, view: () => view, cue: (c) => void cues.push(c),
    first: () => enterNow({ tick: r.tick, kind: 'act', act: { do: 'sits' } }), hangs: () => breed.hasWall(),
    down() { had = { speed, paused }; paused = false; glide = null; staying = beside = watch = null; press = null; pointer = null; keys.clear(); tapped.clear(); asked = null },
    up(from) {
      ;({ speed, paused } = had)
      view = from
      glide = null
      keys.clear()
      walkedOn.drop()
      fellows.over()
      lines.far.fellows(active, [], clock)
      nearby.over()
      inHisWay = []
      // What only he saw who was down there is let go, a zone in a picture.
      letsGo = r.isle.areas.map((a) => a.id)
      // Out of a cabin over land that is nobody's he looks at the nearest that is his. What somebody there would like is said now, and not while he walked into it.
      const over = hoverArea(from) ?? zonesRound(r.isle, from)[0]!.id
      if (over !== active) setActive(over); else tellsOf(active)
      // The last picture he took from there is held up, for the empty frame (R400).
      if (shot !== null) { const url = shot; shot = null; fromSeat = true; camera.holds(url) }
    },
  })
  let shot: string | null = null, fromSeat = false
  /** And his park by night (R444): the island stands behind it meanwhile. */
  const nights: NightVisit = createNightVisit({
    stage, overlay, headless: start.headless, isle: () => r.isle, seat,
    stands() { const at = seat.rides() && !seat.carried() ? seat.where() : null; return at && { x: at.x, z: at.z, feet: at.feet, yaw: seat.yaw() } },
    hushed: () => player?.play([], null, { kind: 'quiet' }),
    caught: () => say(null, SEAT_WORDS.caught, 5), fails: () => sound('ui.refuse', 0.6),
  })
  /** The hour he sees it at: the island's own, or, as he goes down into the night, on its way there. */
  const hourSeen = (): number => { const h = lightOn(r, owed); return h + (NIGHT_HOUR - h) * nights.dark() }
  /** The map goes from under a card that opens, where what it is about lies there (D114). */
  function aside(cells: readonly number[], card: Rect): void { asideAt(cells.map(mid), card) }
  function asideAt(places: readonly { readonly x: number; readonly z: number }[], card: Rect, on: HeartId = active): void {
    slide(asideFrom(places.map((p) => onIsle(on, p.x, p.z)), card, roomNow_(), { w: innerWidth, h: innerHeight }))
  }
  /** Where a place of an area is on the page, off the window too. */
  function onIsle(id: HeartId, x: number, z: number): { x: number; y: number } { return scene.toScreen(areaSpec(id).x + x, areaSpec(id).z + z) }
  /** What the lists at the left and the money at the right leave of the window. */
  const roomNow_ = roomOver
  /** The map by so many pixels, right and down. */
  function slide({ dx, dy }: { readonly dx: number; readonly dy: number }): void {
    const from = scene.groundAt(innerWidth / 2, innerHeight / 2), to = scene.groundAt(innerWidth / 2 - dx, innerHeight / 2 - dy)
    if (from && to && (Math.abs(dx) >= 1 || Math.abs(dy) >= 1)) { movedFor = slid; glideTo(clampView({ x: view.x + to.x - from.x, z: view.z + to.z - from.z, half: view.half }), 0.7) }
  }
  /** The map to places he is asked to see, in a zone's metres, them in its middle; it stays where it is as long as it is near enough (`most`: half the metres it is high) and all of them are in sight, clear of every panel. */
  /** What is in the hand onto the place marked for it, and the view to it. */
  const standsAt = (at: Place): void => {
    const from = overlay.querySelector('.room button')?.getBoundingClientRect()
    onPlace = { of: tool!, at, waits: { from: from ? { x: from.x + from.width / 2, y: from.y + from.height / 2 } : null, met: false, at: null, since: clock } }
    leadsTo(handOn, (squareCells(at.corner, partSide(partOf(tool!)!.part)) ?? []).map(mid), 260)
  }
  const isSeen = (id: HeartId, places: readonly { readonly x: number; readonly z: number }[], most: number): boolean => { const panels = panelsNow(); return view.half <= most && places.every((p) => { const at = onIsle(id, p.x, p.z); return inSight(at, roomNow_()) && !underPanel(panels, at.x, at.y) }) }
  function leadsTo(id: HeartId, places: readonly { readonly x: number; readonly z: number }[], most: number): void {
    const s = areaSpec(id), n = places.length
    if (!n || isSeen(id, places, most)) return
    glideTo({ x: s.x + places.reduce((t, p) => t + p.x, 0) / n, z: s.z + places.reduce((t, p) => t + p.z, 0) / n, half: Math.min(view.half, most) })
  }
  /** The garden's tab; with a hedge in hand that would shut a hunter out, the whole row of it for one click. */
  const gardenShelf = (): Shelf => {
    const shelf = garden.shelf(), row = garden.row()
    // The zoo's last evening, to stand wherever he likes (D295).
    const s = zooPhoto ? { ...shelf, under: `${shelf.under ?? ''}<button class="tile${carried ? ' on' : ''}" data-a="photo"><img src="${esc(zooPhoto.url)}" alt="" style="width:52px;aspect-ratio:1.6;object-fit:cover;border:3px solid #fffdf4;box-shadow:0 1px 3px #0326336b"><span>${PHOTO.tile}</span><span class="pr">${PHOTO.free}</span></button>` } : shelf
    return row ? { ...s, under: `<button class="tile" data-a="layRow" ${row.priceM > r.isle.cashM ? unpaid(row.priceM) : ''}><span>${SAY.layRow}</span><span class="pr n">${money(row.priceM)}</span></button>${s.under ?? ''}` } : s
  }
  /** The rides' tab, with what came over from the zoo for the first of them. */
  const ridesShelf = (): Shelf => {
    const own = lines.now().shelf(), { gondola } = r.isle, over = lining() && handOn !== active ? lines.hand().shelf() : null
    // A new ride he holds over the zone next door is out of this tray: its tile is the one pressed, and what is said under it is said here.
    // One that is begun is the drawing over there, by its own words and what it costs so far.
    const s = over ? { ...own, tiles: own.tiles.map((t) => { const o = over.tiles.find((x) => x.id === t.id); return o?.on && !lines.hand().fresh() ? { ...t, name: o.name, price: o.price, on: true } : { ...t, on: o?.on === true } }), ...(over.under === undefined ? {} : { under: over.under }) } : own
    return gondola && !lining() ? { ...s, under: `<div class="fb-line-say">${esc(SAY.cabins(gondola.name))}</div>${s.under ?? ''}` } : s
  }
  /** Squares lit for a post, one wash for each strength. */
  const washesOf = (marks: ReturnType<ReturnType<AreaLines['now']>['marks']>): Wash[] => {
    const by = new Map<string, { cells: number[]; colour: string; opacity: number }>()
    for (const m of marks) { const key = `${m.colour}${m.opacity}`, w = by.get(key) ?? { cells: [] as number[], colour: m.colour, opacity: m.opacity }; w.cells.push(m.cell); by.set(key, w) }
    return [...by.values()]
  }
  /** The line hand has the ground: what it holds, or the card it has up. */
  const lining = (): boolean => !looking && lines.holds(handOn)
  /** The zone it has it in. */
  const rideZone = (): HeartId => (lining() ? handOn : active)
  /** The assistant asked for a hedge in this area, and its tab is shut. */
  const hedgeAsked = (): boolean => said.has('hedge') && tab !== 'garden' && garden.wanted() !== null
  /** Under the pointer, in the metres of an area. */
  const pointOf = (p: { x: number; y: number } | null, on: HeartId = active): { x: number; z: number } | null => { const g = p && scene.groundAt(p.x, p.y), s = areaSpec(on); return g && { x: g.x - s.x, z: g.z - s.z } }
  const besides = new Map<HeartId, ReturnType<typeof createBeside>>()
  /** The stairs of an area, as long as nothing else is built there. */
  const stairsOf = new Map<HeartId, { readonly site: Area['site']; readonly all: readonly Stairs[] }>()
  const stairsIn_ = (id: HeartId): readonly Stairs[] => { const a = areaOf(r.isle, id)!; let s = stairsOf.get(id); if (s?.site !== a.site) stairsOf.set(id, (s = { site: a.site, all: stairsIn(areaEntities(a), a.site) })); return s.all }
  const people = new Map<HeartId, ReturnType<typeof createPeople>>()
  /** Those who are about in an area. Whoever would sit where his own company does is not drawn. */
  const peopleOf = (id: HeartId): ReturnType<typeof createPeople> => of(people, id, () => createPeople((l, cabin, k) => ((id === active || isFar(l)) && fellows.has(l, cabin) ? { x: 0, y: -60, z: 0, facing: 0 } : lines.seat(id, l, cabin, k))))
  const six = createSixByDay()
  /** Those of the ten who are about, by the zone each is in (R443): the one in view, and those alive beside it. */
  const tens = new Map<HeartId, FolkShow>(), tenOf = (id: HeartId): FolkShow => of(tens, id, createFolkShow)
  const crewWalk = createCrewWalk()
  // He is greeted before a letter comes, and before anybody speaks of money.
  if (morn) own.quiet(10)
  const wereThere = new Map<HeartId, ReturnType<typeof createWhoWasThere>>(), wasThereIn = (id: HeartId): ReturnType<typeof createWhoWasThere> => of(wereThere, id, () => createWhoWasThere((what) => void enterNow({ tick: r.tick, kind: 'act', act: { do: 'seenWhy', what } })))
  const lives = new Map<HeartId, ReturnType<typeof createLife>>(), turns = createTurns()
  /** The pen whose animal was last heard as its card opened. */
  let heardOn: number | undefined
  const of = <T>(all: Map<HeartId, T>, id: HeartId, make: (id: HeartId) => T): T => { let x = all.get(id); if (!x) all.set(id, (x = make(id))); return x }
  /** The box on the page of a square of the area in view, `x` and `y` its corner and `side` its width in squares of the ground. */
  const squareBox = (x: number, y: number, side: number): Rect | null => { const s = areaSpec(active); return boxOf([[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => scene.toScreen(s.x + (x + i! * side) * M, s.z + (y + j! * side) * M))) }
  const settled = (b: Rect): Rect => (glide ? atRest(b, view, glide.to, (x, z) => scene.toScreen(x, z), HEADROOM) : b)
  const toPage = (x: number, z: number, y = 0, on: HeartId = active): { x: number; y: number } | null => {
    const s = areaSpec(on), p = scene.toScreen(s.x + x, s.z + z, y + (on === active ? scene.up(x, z) : scene.stageOf(on)?.up(x, z) ?? 0))
    return p.x < 0 || p.y < 0 || p.x > innerWidth || p.y > innerHeight ? null : p
  }
  const over_ = createOverheads(overlay, toPage, signs, () => pointer, (action) => { if (lines.has(rideZone())) lines.hand().shelfDid(action, {}) })
  const tickets = createTickets(overlay, signs, RANK.ticket, (p) => toPage(p.x, p.z, p.y, handOn))
  const setSpeed = (i: number): void => { paused = false; passing = null; speed = i; sound('ui.click', 0.7) }
  const pause = (): void => { paused = !paused; passing = null; sound('ui.click', 0.7) }
  /** The staff paths on the ground of every zone while the tunnels are shown. */
  const backs = new Map<HeartId, { readonly root: Group; readonly marks: ReturnType<typeof createGroundMarks> }>()
  const backLit = (areas: readonly Area[]): void => {
    const on = tunnelView.on() ? areas : [], o = areaSpec(active)
    for (const { id, site } of on) {
      const { root, marks: lit } = of(backs, id, () => { const root_ = new Group(); scene.over3d.add(root_); return { root: root_, marks: createGroundMarks(root_) } }), s = areaSpec(id)
      root.position.set(s.x - o.x, 0, s.z - o.z)
      lit.show([{ cells: backBand(site), colour: BACK_INK, opacity: 0.9, size: 1, metres: SPOT.metres }])
    }
    for (const [id, { marks: lit }] of backs) if (!on.some((a) => a.id === id)) lit.show([])
  }
  const nameView = showNames(), tunnelView = showTunnels(r.isle.seed), anyTunnel = (): boolean => r.isle.areas.some((a) => hasTunnels(a.site))
  const hudDoes: HudHandlers = {
    pause,
    speed: setSpeed,
    pass() {
      sound('ui.click', 0.7)
      if (passing) { passing = null; return }
      if (r.escape || r.cut || control || ownDayNow(r.isle)) return
      paused = false
      passing = { day: r.isle.day, had: r.isle.cashM }
    },
    // Rooms that stand empty: to the house they are in, whose card says what would help (day-4, D223); a pen; a zone, whose tray the bar opens.
    why(to, key) {
      const { area, kind, id } = goesFrom(to)
      if (key === 'round') card.means('round')
      if (kind === 'zone') enter(area)
      else toThing({ area, kind, id })
    },
    takes(species) { putDown(); tab = 'animals'; hold({ kind: 'pen', species }) },
    gondola(to) {
      // Other ground spares one what no gondola does: its card says so.
      const { area, id } = goesFrom(to), spot = lineFor(area, id)
      if (!spot) return hudDoes.why(to)
      enter(area)
      putDown()
      tab = 'rides'
      lines.now().lays()
      glideTo({ ...localOf(area, spot.post.corner), half: FOUND * 1.9 }, 1.1)
    },
    builds(house) { if (house === 'planes') return cardDoes.planes?.(); putDown(); tab = 'build'; hold(house === 'resort' ? { kind: 'resort' } : { kind: 'building', what: 'station' }) },
    // The map stays where he has it (D249): whoever is next has a row there, and a press on that goes to it.
    threat() {
      if (!threatOf(r)) return
      const holds = handFull() && !left ? leaves_() : null
      threatens.toggle()
      sound('ui.card', 0.7)
      if (!threatens.isOpen()) return
      if (holds) left = holds
      landAside()
      inspect = asked = null
      if (!left && lines.has(active)) lines.now().close()
    },
    tunnels() { tunnelView.turn(); sound('ui.pick', 0.7) },
    names() { nameView.turn(); sound('ui.pick', 0.7) },
    walk: () => walkSign(), hours: (id) => nights.choose(id as Hours),
    letter() {},
    lobby() {},
    move() {},
    other(what) {
      if (what === 'ended') endsAgain()
      else if (what === 'acct') { ui.account(); askedCosts = true }
      else if (doAct({ do: 'loan', take: what === 'borrow' })) sound('island.coin')
    },
  }
  /** The tab of the area's list on which lies what was just spoken of (UiModel.wanted). */
  let wantsNow: Tab | null = null
  /** Seconds since the page's boxes were last filled. */
  let unfilled = 0
  /** To eggs that wait: before the lamp, or to the window of their house (eggsWait.ts). */
  const toEggs = ({ area, clutch }: EggsAt): void => {
    if (clutch !== null) return breed.open({ kind: 'lamp', area, clutch })
    const there = areaOf(r.isle, area)
    breed.open(null)
    setActive(area)
    putDown()
    asked = staying = null
    glideTo({ ...localOf(area, yardOf(there)), half: FOUND * 1.9 }, 1.1)
    inspect = { kind: 'nursery', id: there?.nursery?.id ?? 0 }
    sound('ui.card', 0.7)
  }
  const barDoes: BarHandlers = {
    articles: { money: 'money-on-the-island', guests: 'guests-on-the-island', goals: 'goals' },
    further: () => Promise.all([handbookSoFar({ closes: true, found: true, there: true }), hasSeat(r) ? import('../../core/view/handbookNight.ts').then((m) => [m.NIGHT_STAGE]) : []]).then((of) => of.flat()),
    pages: (sign) => (r.escape || r.cut || control ? [] : islePages(sign, r.isle, readIsle(r.isle).areas.find((a) => a.area.id === active), ownDay.line())),
    when: (sign) => (r.escape || r.cut || control ? null : isleWhen(sign)),
    at: () => tab,
    wants: () => wantsNow,
    opens(sign, id) {
      if (sign === 'land' || sign === 'evenings') { if (sign === 'land') { if (view.half <= WHOLE_FROM) { putDown(); inspect = asked = null; staying = null } toLand() } return }
      // From far out it is for the zone in the middle of the window, and the view comes down to that; where it is on its way to one already, for that one.
      const at = glide?.to ?? view
      if (at.half > WHOLE_FROM && !looking) enter(hoverArea(at) ?? zonesRound(r.isle, at)[0]!.id)
      else if (looking) enter(active)
      if (id !== tab) uiDoes.tab(id as Tab)
    },
    tile(sign, _, id) {
      if (sign === 'evenings') { putDown(); inspect = asked = null; return ownDay.toggle() }
      if (id === 'town') return uiDoes.act('town', {} as DOMStringMap)
      if (!land.on()) uiDoes.land()
    },
    answers(letter, what) {
      const [kind, of] = letter.split(':') as [string, string | undefined], yes = what === 'yes'
      if (kind === 'stone') { if (doAct({ do: 'stone', yes })) { sound('ui.click'); if (yes) { putDown(); tab = 'garden'; garden.hand.hold('stone') } } }
      else if (kind === 'asks') { if (doAct({ do: 'party', yes })) sound(yes ? 'verdict.met' : 'ui.click', yes ? 0.6 : 1) }
      else if (kind === 'host') tellHost(what as 'yes' | 'no' | 'later')
      else if (kind === 'resort') uiDoes.act(what === 'show' ? 'hostShow' : 'hostLeave', {} as DOMStringMap)
      else if (kind === 'lost') lostDoes(what, Number(of))
    },
    leads(letter) {
      // So many guests by a day: to where they are counted. Pressed a second time the letter had done nothing (tools/areas/asRead.ts, 2027-01-02).
      if (letter.startsWith('ask:')) return hud.toBook('guests')
      const [kind, of] = letter.split(':') as [string, string | undefined], his = kind === 'own' ? ownBy(letter, r.isle) : null
      if (his) { own.comes(his, clock); ownGoes() }
      else if (kind === 'eggs') { const at = eggsOf(r.isle, letter); if (at) toEggs(at) }
      else if (kind === 'wish') uiDoes.act('wish', { v: of } as DOMStringMap)
      else if (kind === 'party') uiDoes.act('party', {} as DOMStringMap)
    },
    busy: () => control !== null || r.escape !== null || handFull() || inspect !== null || threatens.isOpen() || ending.isOpen() || asked !== null || staying !== null || looking === 'town' || breed.isOpen() || ownDay.shows() || ownDay.isOpen() || (lines.has(active) && lines.now().showing() !== false),
    asks: () => own.asked(clock),
    clears() {
      landAside()
      inspect = asked = null
      threatens.close()
      staying = null
      breed.open(null)
      if (lines.has(active)) lines.now().close()
      if (ownDay.isOpen()) ownDay.toggle()
    },
    books: () => breed.book(),
    book: (id) => breed.open({ kind: 'book', tab: id as ReturnType<typeof breed.book>[number]['id'] }),
    sound: (name, volume) => sound(name, volume),
    inbox: { kept: start.inbox ?? null, keep: (text) => start.onInbox?.(text) },
  }
  const hud = page.hud(hudDoes, barDoes)
  /** On the page with a bar: who is about to go for its fence, and the clock back at its first speed as it begins (R442; running/runGame.ts goesNow). */
  let goesAt: { readonly tick: number; readonly of: Isle; readonly who: ReturnType<typeof nearOnIsle> } = { tick: -1, of: r.isle, who: null }
  /** Those seconds at the speed he has chosen. */
  const atSpeed = (seconds: number | null): number | null => seconds && seconds / RUN_CLOCK.speeds[Math.max(0, speed)]!
  /** Where on the page those are that are out. */
  const outAt = (): readonly { x: number; y: number }[] => { const e = r.escape, a = e && areaOf(r.isle, e.area), s = e && areaSpec(e.area); return !a || !s ? [] : e.case.pens.flatMap((id) => { const at = looseAt(a.site, id); return at ? [scene.toScreen(s.x + at.x, s.z + at.z, 4)] : [] }) }
  const goesNow = (): HudView['alarm'] => {
    if (goesAt.tick !== r.tick || goesAt.of !== r.isle) {
      const was = goesAt.who
      goesAt = { tick: r.tick, of: r.isle, who: r.escape || r.cut || control || seat.on() || own.keepsPeace(clock) || onTest() ? null : ((h) => (h ? { area: h.who.area, pens: h.who.case.pens } : nearOnIsle(r)))(heldOut.next()) }
      // As each of them begins, not only the first of a row: Louie went at the fastest speed while the bar had just spoken of Daisy (2026-12-29).
      if (goesAt.who && (was?.area !== goesAt.who.area || was.pens[0] !== goesAt.who.pens[0])) { speed = 0; passing = null }
    }
    if (control) return null
    // The great one begins as any other does, with the same line: that it is another nobody is to notice.
    const out = r.escape, who = out ? { area: out.area, pens: out.case.pens } : goesAt.who
    if (!who) return null
    const names = who.pens.map((pen) => nameOf(who.area, pen))
    if (out) return { names, says: IS_OUT(names, whyAll(out.case.whys)), out: true, at: outAt()[0] ?? null }
    const next = nextOn(r.isle, r.tick), middle = middleOf(who.area, who.pens[0]!)
    // What his own press has just done is read first: "Daisy breaks out any time now" stood there before and after Archie was sold.
    return { names, ...(answered && line$?.text === answered.text && clock < answered.till ? { waits: true as const } : {}), says: ((h) => (h ? BREAKS_OUT(names, atSpeed((h.at - r.tick) / RUN_CLOCK.ticksASecond), whyAll(h.who.case.whys ?? [])) : BREAKS_OUT(names, atSpeed(outIn(r)), next && whyAll(causesOf(next)))))(heldOut.next()), at: middle && scene.toScreen(middle.x, middle.z, 14) }
  }
  const breed = createBreedGame(overlay, {
    wall: () => onWall, hangs: (all) => hangs(all), camera: () => camera.open(),
    isle: () => r.isle, active: () => active, hatches: (c) => monthNamed(r.isle.since + hatchesIn(r.tick, c)), buyM: (species) => animalPriceM(r.isle, species), act: (a) => doAct(a), say: (who, line, seconds) => say(who, line, seconds), once, looked, heard: (key) => said.has(key), leads, hush, sound,
    hear: (species, genes, small) => void cues.push({ sound: 'animal.call', at: null, volume: small ? 0.2 : 0.28, by: species, cents: voiceCents(genes) + (small ? YOUNG_CENTS : 0) }),
    float: (id, text, good) => float(localOf(id, yardOf(areaOf(r.isle, id))), text, good), portraits: createPortraits(stage.renderer),
    door() {
      const all = r.isle.areas.filter((a) => nurseHouse(a) !== null), id = (all.find((a) => a.id === active) ?? all[0])?.id
      return id === undefined ? null : () => {
        const at = boardAt(areaOf(r.isle, id)!, r.isle.bred.breeds), s = areaSpec(id)
        if (!at) return
        setActive(id)
        putDown()
        inspect = asked = staying = null
        glideTo({ x: s.x + at.x, z: s.z + at.z, half: Math.max(FOUND, at.half) }, 1.1)
        sound('ui.card', 0.7)
      }
    },
    pair: (p) => beginsPair(p), sell: (a) => asked_(() => doAct(a)),
    buys(species) {
      if (view.half > WHOLE_FROM) enter(active)
      tab = 'animals'
      hold({ kind: 'pen', species })
    },
    written() {
      // The last of it is in the egg: said over everybody else, and nobody after it for a while.
      if (speed > 0) speed = 0
      line$ = null
      speak({ who: 'hatchery', line: SAY_OWN.written, seconds: 9 })
      own.quiet(clock + 9)
      sound('verdict.met')
    },
    find(at) {
      if (at.kind === 'pen' || at.kind === 'range') find(at.area, at.pen)
      else if (at.kind === 'young') findYoung(at.area, at.key); else { tab = 'animals'; hold({ kind: 'crate', key: at.key }) }
    },
  })
  const townCard = createTownCard(overlay, {
    act(a) {
      const next = townAfter(r.isle, a)
      if (!next || !doAct(a)) return
      sound('name' in a ? 'ui.click' : 'ui.place')
    },
    shut() { looking = null; glideTo(wholeIsle()); sound('ui.click', 0.6) },
  })
  // Land by the square (R449): the grid, the drag, its card.
  let paints = false
  const land = createLandTool(overlay, {
    borrow,
    act(a) {
      const out = areaAct(r.isle, a, r.tick)
      if (!out.ok || !doAct(a)) return out.ok ? null : out
      // To the ground he has just bought.
      if (a.do === 'zone') { const { id } = r.isle.areas.at(-1)!; land.shut(); wishSaid.set(id, 0); enter(id); bought = { id, washes: newLandWashes(areaOf(r.isle, id)!), till: clock + NEW_LAND_SECONDS }; sayWish(id) }
      return out
    },
    sound: (ok) => sound(ok ? 'park.plot' : 'ui.refuse', ok ? 1 : 0.5),
    opened(open) { paints = false; if (open) { putDown(); inspect = asked = staying = watch = null; looking = null; toLand() } sound('ui.click', 0.6) },
  })
  /** Another window takes the page: the land's card and grid had stayed over the money and under the next tray (2026-12-29). What he has drawn is there when he opens it again. */
  function landAside(): void { if (land.on()) { landLeft = land.state(); land.shut() } }
  /** The map goes to the whole island once, as he turns to the land, and stands while he picks: it had moved again with the card, under his next press (2026-12-29). */
  function toLand(): void {
    const to = wholeIsle(), at = glide?.to ?? view
    if (Math.hypot(at.x - to.x, at.z - to.z) > 4 || Math.abs(at.half - to.half) > 4) glideTo(to, 0.9)
  }
  scene.over3d.add(land.root)
  const ownCard = createOwnCard(overlay, { go: ownGoes, later: () => { own.over(clock, false); sound('ui.click') } })
  const sold = createSoldCard(overlay, unsell)
  /** The staff path he has pressed, and what putting all of it underground comes to: worked out once for a square as the island stands. */
  let lane: { readonly areas: Isle['areas']; readonly key: string; readonly is: ReturnType<typeof laneDugOn> } | null = null
  const laneNow = (): { readonly cell: number; readonly key: string; readonly is: ReturnType<typeof laneDugOn> } | null => {
    if (asked?.kind !== 'lane' || inspect || handFull() || r.escape || control || view.half > WHOLE_FROM || looking || !areaOf(r.isle, active)) return null
    const { cell } = asked, key = `${active}:${cell}`
    if (lane?.areas !== r.isle.areas || lane.key !== key) lane = { areas: r.isle.areas, key, is: laneDugOn(r.isle, active, cell) }
    return { cell, key, is: lane.is }
  }
  const laneCard = createLaneCard(overlay, { digs() { const l = laneNow()?.is; if (l && atOnce(l.acts)) { asked = null; sound('ui.place') } }, close() { asked = null } })
  /** One the dial names, by its area and its pen. */
  const goer = (key: string): { readonly area: HeartId; readonly pen: number } => { const [area, pen] = key.split(':') as [HeartId, string]; return { area, pen: Number(pen) } }
  /** A keeper yard for a hungry one, or a security station for one that guards are late at, into the hand: from the Threat list, and from its card. */
  const houseFor = (what: 'yard' | 'station', area: HeartId, pen: number): void => { inspect = null; tab = 'build'; opensNear(tab); hold({ kind: 'building', what, whom: { area, pen } }) }
  const threatens = createThreatCard(overlay, {
    fence(keys) { if (atOnce(keys.map(goer).map(({ area, pen }) => ({ do: 'site', area, action: { type: 'fence', id: pen, fence: 'electric' } })))) sound('ui.place') },
    open(key) { const { area, pen } = goer(key); find(area, pen) },
    // A tunnel is laid as a fence is, with the window open; whatever comes into the hand is for its zone.
    helps(key, way) {
      const { area, pen } = goer(key)
      if (way.action === 'digs') { if (doAct({ do: 'site', area, action: { type: 'tunnel', id: pen } })) sound('ui.place') } else { find(area, pen); takesWay(cardDoes, pen, way) }
    },
    closes(shut) { if (doAct({ do: 'storm', shut })) sound('ui.click') },
    station: () => takesUp(() => { const s = stormTold(r); if (!s) return; enter(s.area); tab = 'build'; hold({ kind: 'building', what: 'station' }) }),
    last: () => endsAgain(),
  })
  /** The closing card of the last escape, over the page. */
  const ending = createEnding(overlay, () => sound('ui.click', 0.6))
  const endsAgain = (): void => { if (r.isle.ended && !r.escape && !control) { ending.open(r.isle.ended); sound('ui.card', 0.7) } }
  const cardDoes: AnimalCardHandlers = {
    rename: (id, name) => void site$({ type: 'rename', id, name }),
    // One of two colours keeps its other parent's down its back (R278).
    paint: (id, coat) => { if (site$({ type: 'paint', id, coat: repainted(livingBy(areaOf(r.isle, active)!, id)?.coat, coat) })) sound('ui.click') },
    move: (id) => takesUp(() => lift(id)),
    turnSet: (id) => void setAgain('turn', id),
    takeBack: (id) => void setAgain('back', id),
    sell(id) { if (asked_(() => (looseBy(areaOf(r.isle, active)!, id) ? doAct({ do: 'sellLoose', area: active, id }) : site$({ type: 'sell', id, back: true, to: { kind: 'park', nth: goneBefore(r.isle, 'park') } })))) { inspect = null; staying = null; sound('island.coin') } },
    mend: (id) => { if (site$({ type: 'mend', id })) sound('ui.place') },
    tower: (id) => { if (site$({ type: 'tower', id })) sound('build.tower') },
    fence: (id) => { if (site$({ type: 'fence', id, fence: 'electric' })) sound('ui.place') },
    round: (id) => { if (site$({ type: 'round', id })) sound('ui.place') },
    digs(to) { if (atOnce(to.map((id) => ({ do: 'site', area: active, action: { type: 'tunnel', id } })))) sound('ui.place') },
    unfence: (id) => { if (site$({ type: 'fence', id, fence: 'wire' })) sound('island.coin') },
    furnish(id) { const all = atItsRail(areaOf(r.isle, active)!.site, id); if (all && site$(all)) sound('ui.place') },
    dress: (id, look) => { if (site$({ type: 'dress', id, look })) sound('ui.click') },
    // Its tray is open with it: what he holds has its name there.
    // All of them that it takes, at one press: "put a hedge between" needed five, laid one by one (player e, 2026-12-30).
    hides(id) { const site = areaOf(r.isle, active)?.site, row = site && betweenFor(site, id)?.row; if (row && site$(row)) sound('ui.place') },
    // Of the island's no one waits for keepers: they came along from the zoo.
    feeds: (id) => takesUp(() => houseFor('yard', active, id)),
    station: (id) => takesUp(() => houseFor('station', active, id)),
    gondola: (id) => hudDoes.gondola(goesTo({ area: active, kind: 'pen', id })),
    sees(id) {
      const cells = readIsle(r.isle).areas.find((a) => a.area.id === active)?.site.pens.find((p) => p.pen.id === id)?.spoiledBy ?? []
      works = { id: active, cells, till: clock + NEW_LAND_SECONDS }
      leadsTo(active, cells.map(mid), 190)
      sound('ui.click')
    },
    rooms: () => takesUp(() => { inspect = null; tab = 'build'; opensNear(tab); hold({ kind: 'resort' }) }),
    // The one it has already is no refusal.
    carer: (id, who) => { if (livingBy(areaOf(r.isle, active)!, id)?.carer !== who && site$({ type: 'carer', id, who })) sound('ui.click') },
    dressing(id, card) {
      const pen = penById(areaOf(r.isle, active)!.site, id)
      if (pen && view.half <= WHOLE_FROM) aside([...squareCells(pen.corner, sideOf(pen)) ?? [], penEnds(pen).front].filter((c) => c >= 0), card)
    },
    // The view goes out till the zones that take it are seen, each lit and named: it had hung in the old one, among red squares (jobs-4, 2026-12-30).
    crate: (id) => takesUp(() => { lift(id, active, { away: true }); glideTo(overZones(), 1.1) }),
    // Its tile lies among the others: lit, and with its price, as after a first press. "Not enough plane seats" had led to the list alone, and a hotel's own line had bought them at once (2026-12-31).
    planes() { staying = null; opensTray('build'); ui.offers('planes') },
    // Off its range and into the hand: let go of, it waits in its crate (R425).
    home(id) {
      const key = r.isle.nextCrate
      if (!doAct({ do: 'fetchHome', area: active, id })) return
      tab = 'animals'
      hold({ kind: 'crate', key })
      sound('island.crate')
    },
    closer() {
      if (staying !== null) { staying = null; if (before) { glideTo(before, 0.7); before = null } return }
      if (inspect?.kind === 'pen') { before = view; staying = inspect.id }
    },
    // The map stays where he looks: gone back as the card shut, his next press fell on other ground (day-6, D296).
    close() { inspect = null; staying = null; before = null },
  }
  const card = createAnimalCard(overlay, cardDoes)
  /** The island with the walk to a pen in its look, its rail furnished or the walk all round it, while the button for it is pointed at (R350, R376). */
  let tried: { readonly of: Isle; readonly key: string; readonly isle: Isle; readonly lays: readonly number[] } | null = null
  const asTried = (isle: Isle): Isle => {
    const t = card.tries()
    if (!t) return isle
    const key = `${active}:${t.pen}:${t.does}`
    if (tried?.of !== isle || tried.key !== key) { const site = areaOf(isle, active)?.site, action = site ? triedAct(site, t) : null, out = action ? tryAct(isle, { do: 'site', area: active, action }) : { ok: false as const }; tried = { of: isle, key, isle: out.ok ? out.isle : isle, lays: out.ok ? out.laid.round ?? [] : [] } }
    return tried.isle
  }
  const dusk = createDusk(stage.scene)
  /** A day of his own (R388): its card, its rehearsal and its evening. */
  const ownDay = createOwnDayPage(stage.scene, overlay, {
    run: () => r, active: () => (view.half > WHOLE_FROM || looking ? null : active), view: () => view, enter, glide: (to) => glideTo(to, 1.4), act: (a) => { const ok = doAct(a); if (ok && a.do === 'ownDay') say(null, () => ownDay.line()?.says ?? null, 9); return ok }, cue: (c) => void cues.push(c),
    photograph: (at) => photograph(stage, (box) => scene.closeUp(at, box), OWN_PRINT), kept(k) { ownPhoto = k; rehang(); start.onOwnDay?.(k); wallsOwn() }, pause: () => void (paused = !paused), paused: () => paused, speed: () => speed,
    busy: () => tool !== null || garden.hand.holding() !== null || lining() || breed.isOpen() || r.escape !== null || control !== null,
    seat: (ride, car, k) => lines.seat(active, ride, car, k),
  })
  let lit: { readonly areas: readonly unknown[]; readonly from: HeartId; readonly lights: readonly Light[] } | null = null
  /** What gives light after dark, over every area of ours, laid from the corner of the one in view. */
  const lights = (): readonly Light[] => {
    const areas = r.isle.areas
    if (lit && lit.areas === areas && lit.from === active) return lit.lights
    const o = areaSpec(active), out: Light[] = []
    for (const a of areas) {
      const s = areaSpec(a.id), dx = s.x - o.x, dz = s.z - o.z
      const corners = cornersOf(a.site), worn = (c: number): { readonly ink?: string } => wornLight(wearsAt(corners.get(c)?.pen, 'lamps'))
      const put = (x: number, z: number, radius: number, ink: { readonly ink?: string } = {}): void => void out.push({ x: x + dx, z: z + dz, r: radius, ...ink })
      a.site.kind.forEach((k, c) => { if (isPath(k) && (xOf(c) + yOf(c)) % 2 === 0) { const p = mid(c); put(p.x, p.z, 15, worn(c)) } })
      for (const b of a.site.buildings) put((xOf(b.corner) + 1) * M, (yOf(b.corner) + 1) * M, 32)
      for (const p of a.site.pens) { const f = mid(Math.max(0, penEnds(p).front)); put(f.x, f.z, 20, worn(penEnds(p).front)) }
      // The player's own lamps, twice each, as in the zoo.
      for (const l of a.site.decor ?? []) if (l.kind === 'lamp') { const m = middleOfPiece(l), w = wornBy(l, corners); for (const r of [19, 8]) out.push({ x: m.x + dx, z: m.z + dz, r, ...(w ? wornLight(w) : lampInk(l)) }) }
      for (const l of waysLit(a.site)) put(l.x, l.z, l.r)
      for (const s2 of a.resorts) put((xOf(s2.corner) + s2.side / 2) * M, (yOf(s2.corner) + s2.side / 2) * M, 62)
    }
    lit = { areas, from: active, lights: out }
    return out
  }
  const thought = new Set<string>()

  // ---------------------------------------------------------------- the hand
  /**
   * What is in his hand goes to the zone he points at (handZone.ts), whichever zone's tray it is out of: the tray and the picture stay as they are. A thing that is there already, or begun, keeps its own;
   * and over one whose tray has none of the kind it stays for the last that has.
   */
  const points = (pressed = false): void => {
    if (left) return
    const ride = lining(), piece = garden.hand.holding(), held = tool ?? piece ?? (ride ? 'ride' : null)
    handOut = rideOut = null
    crosses = false
    heldAt = heldOver(heldAt, held, mouse, pointer !== null, held ? itsCard() : [], clock)
    if (looking || !held) { handOn = restsOn = written = active; return }
    if (onPlace && ((heldAt?.going && !pressed) || !leftIt())) return
    const begun = tool ? from !== null || (tool.kind === 'loop' && line.length > 1) : ride ? !lines.hand().goes() : press?.button === 0 && garden.hand.draws()
    const stays = tool ? keptIn(r.isle, tool, active, handOn, begun) : begun ? handOn : piece && garden.bound() ? active : null
    const g = pointer && view.half <= WHOLE_FROM ? scene.groundAt(pointer.x, pointer.y) : null, rested = zoneRested(restsOn, handOn, g && areaUnder(r.isle, g)?.id, heldAt, pressed, written)
    restsOn = rested.restsOn
    crosses = stays === null && rested.crosses
    const { on, out } = handZone(r.isle, crosses ? null : g, pointer === null && heldAt?.going ? restsOn : handOn, stays)
    // Of a row of hedges and of a field that is drawn what lies over the line is left out (range.ts `reshaped`), as long as the pointer is in the frame; and a ride he has begun says it itself.
    if (out && (tool ? from === null || cellAt(pointer, on) === null : !begun)) handOut = SAY.inside(areaName(r.isle, on))
    else if (out && ride) rideOut = SAY.inside(areaName(r.isle, on))
    if (on === handOn) return
    // A gondola that is begun goes on into any zone of his, whatever that one's tray has.
    const kind = tool ?? (ride ? (lines.hand().fresh() ? 'ride' : null) : piece === 'take' || garden.hand.forOne() ? null : garden.hand.piece() as Exclude<ReturnType<typeof garden.hand.piece>, 'take'>)
    handOut = kind && noneThere(r.isle, readIsle(r.isle).areas.find((a) => a.area.id === on)!, kind)
    if (!handOut && ride && !lines.over(handOn, on)) handOut = SAY.rideBegun(areaName(r.isle, on))
    if (handOut) return
    handOn = on
    // A trail begins at the gate of its own stables.
    if (tool?.kind === 'loop') { line = [rideGates(areaOf(r.isle, on)!)!.out]; clicksOf.length = 0 }
    // What is said of the gold and the red is said of the ground he points at.
    if (lesson) { hush(lesson); lesson = null }
    if (tool) { nestsLesson(tool); violetLesson() }
  }
  /** On the page: the card beside his hand, the signs over its ground, the star that points to its best place. */
  const itsCard = (): readonly Box[] => [...overlay.querySelectorAll<HTMLElement>('.just.held,.chip.here.does,.dp-edge:not(.through)')].flatMap((e) => { const b = e.getBoundingClientRect(); return b.width > 0 ? [b] : [] })
  /** Beside a ride in his hand. Of ground outside its frame the ride knows only that it is none of its own: where that is the next zone's, it is his. */
  const ropeSays = (h: ReturnType<RideHand['hand']>): ReturnType<RideHand['hand']> =>
    crosses && lining() ? null : handOut && lining() ? { rows: [{ icon: null, text: handOut, bad: true }], at: pointer && { x: pointer.x + 14, y: pointer.y }, left: false } : h && rideOut ? { ...h, rows: h.rows.map((x) => (x.bad && x.text === NO_WHY.land ? { ...x, text: rideOut! } : x)) } : h
  /** The cell of an area under the pointer, or null. */
  const cellAt = (p: { x: number; y: number } | null, on: HeartId = active): number | null => {
    const g = p && scene.groundAt(p.x, p.y)
    if (!g) return null
    const s = areaSpec(on), c = cellOf(Math.floor((g.x - s.x) / M), Math.floor((g.z - s.z) / M))
    return c < 0 ? null : c
  }
  /** The square under a place of the page counted from the corner of a zone's frame, which it lies outside of. */
  const squareOff = (p: { x: number; y: number } | null, on: HeartId): { readonly x: number; readonly y: number } | null => { const g = p && scene.groundAt(p.x, p.y), s = areaSpec(on); return g && { x: Math.floor((g.x - s.x) / M), y: Math.floor((g.z - s.z) / M) } }
  const partOf = (t: Tool): { part: Part; ignore: number } | null => {
    const area = areaOf(r.isle, handOn)
    if (!area) return null
    if (t.kind === 'crate') { const c = r.isle.crates.find((q) => q.key === t.key); return c ? { part: { pen: c.species, genes: c.genes }, ignore: -1 } : null }
    if (t.kind === 'pen') return { part: { pen: t.species, genes: forSaleNow(r.isle, t.species) }, ignore: -1 }
    if (t.kind === 'building') return { part: { building: true }, ignore: -1 }
    if (t.kind === 'resort') return { part: { resort: true }, ignore: t.moving ?? -1 }
    if (t.kind === 'nursery') return { part: { nursery: true }, ignore: t.moving ?? -1 }
    if (t.kind === 'lookout') return { part: { lookout: true }, ignore: t.moving ?? -1 }
    if (t.kind === 'move') {
      const p = areaOf(r.isle, t.from)?.site.pens.find((q) => q.id === t.id), here = t.from === handOn
      return p ? { part: { pen: p.species, genes: p.genes }, ignore: here ? p.id : -1 } : here ? { part: { building: true }, ignore: t.id } : null
    }
    return null
  }
  /** Which of the two plates he has chosen himself for what is in hand, and the plates as they were last. */
  let wanted: 'first' | 'back' | undefined, wantedFor: Tool | null = null, ways: readonly WayPlate[] = [], waysAt_: PlatesAt<{ readonly on: HeartId; readonly corner: number; readonly turn: Turn }> | null = null
  /** What is in his hand would bring a tunnel: said from when it is first held over ground that takes it. */
  const digs = (): boolean => tool !== null && wantedFor === tool && ways.some((w) => w.on && w.is !== 'back')
  const waysNow = (): void => { if (wantedFor !== tool) { wantedFor = tool; wanted = undefined; ways = []; waysAt_ = null } }
  /** The plate he presses, or with the key the other one. */
  const setWay = (is?: string): void => {
    if (!tool || !ways.length) return
    wanted = (is === undefined ? ways[1]!.on : is === ways[0]!.is) ? 'first' : 'back'
    hand = null
    sound('ui.pick', 0.7)
  }
  const actOf = (t: Tool, corner: number, way = turn, area: HeartId = handOn): AreaAct | null => {
    const turn = way
    if (t.kind === 'crate') return { do: 'uncrate', area, crate: t.key, corner, turn }
    if (t.kind === 'pen') return { do: 'site', area, action: { type: 'pen', species: t.species, corner, turn, fence: 'wire' } }
    if (t.kind === 'building') return { do: 'site', area, action: { type: 'building', kind: t.what, corner, turn } }
    if (t.kind === 'resort') return { do: 'resort', area, corner, turn, ...(t.moving === undefined ? {} : { moving: t.moving }) }
    if (t.kind === 'nursery') return { do: 'nursery', area, corner, turn, ...(t.moving === undefined ? {} : { moving: t.moving }) }
    if (t.kind === 'lookout') return { do: 'lookout', area, corner, turn, ...(t.moving === undefined ? {} : { moving: t.moving }) }
    if (t.kind === 'move') return t.from === area ? { do: 'site', area, action: { type: 'move', id: t.id, corner, turn } } : { do: 'rehouse', area, from: t.from, pen: t.id, corner, turn }
    return null
  }
  /** Whom the keeper yard in the hand is for, for as long as that one is hungry and it is held over its zone. */
  const whomOf = (t: Tool): PenReading | null => {
    const whom = t.kind === 'building' ? t.whom : undefined
    return (whom && whom.area === handOn && readIsle(r.isle).areas.find((a) => a.area.id === whom.area)?.site.pens.find((p) => p.pen.id === whom.pen && (t.kind !== 'building' || t.what === 'station' || !p.kept))) || null
  }
  /** What is in hand as a thing to find a place for (R330); a mast, a lookout, a fence and a loop have ground of their own lit for them. */
  const toPlace = (t: Tool): InHand | null => {
    const p = partOf(t)
    if (!p || 'lookout' in p.part) return null
    const house = t.kind === 'building' ? t.what : 'building' in p.part ? (areaOf(r.isle, handOn)!.site.buildings.find((b) => b.id === p.ignore)?.kind === 'station' ? 'station' : 'yard') : undefined
    // Not where he has drawn a ride (day-2, 2026-12-24: the gold for Tumble lay under his coaster).
    const drawn = lines.has(handOn) || areaOf(r.isle, handOn)?.site.chalk ? lines.drawnOn(handOn) : undefined
    const who = t.kind === 'crate' ? r.isle.crates.find((x) => x.key === t.key)?.who : t.kind === 'move' ? areaOf(r.isle, t.from)?.site.pens.find((x) => x.id === t.id)?.who : undefined
    return handServed(r.isle, { part: p.part, ignore: p.ignore, drawn, who, whom: whomOf(t)?.pen.id, ...(house ? { kind: house } : {}), act: (area, corner, way) => actOf(t, corner, way, area)! }, wanted)
  }
  /** The same for one of those somebody has written about: only the places where he would have it, and what one click would make them (day-4, D152: nine places tried for one beside another, "only the keepers' reach in the way every time"). */
  const toAsked = (t: Tool, held: InHand): InHand | null => {
    // On its way to its mate it has a place only where the two breed.
    if ('by' in t && t.by !== undefined) return byMate(held, t.by)
    const p = r.isle.party, crate = t.kind === 'crate' ? r.isle.crates.find((x) => x.key === t.key) : undefined, who = t.kind === 'move' ? areaOf(r.isle, t.from)?.site.pens.find((x) => x.id === t.id)?.who : crate?.who
    if (p?.kind !== 'sees' || who === undefined || !p.who.includes(who) || seenSo(r.isle, p)) return null
    return { ...held, asks: (isle, into) => spotsFor(isle, p, { who, ...(crate ? { crate } : {}) }, into), ...(p.who.length > 1 ? { both: (after: Isle, into: Area) => besideIt(after, p, who, into) } : {}) }
  }
  /** Which of his zones take the animal in his hand, while he looks for another than its own (carry.ts). */
  const least = createLeastSeek()
  const seekTakers = createTakerSeek(), zonesLit = createZonesLit()
  scene.over3d.add(zonesLit.root)
  let takers: Takers | null = null
  /** A house that has one best place on the island: a hotel that is new, in any of his zones, and a keeper yard for somebody who is hungry, in its own. Another yard or a station is for the zone that wants one. */
  const newHouse = (t: Tool | null): ((area: HeartId) => InHand | null) | null => {
    const whom = t?.kind === 'building' && whomOf(t) ? t.whom!.area : null, h = t && (whom || (t.kind === 'resort' && t.moving === undefined)) ? toPlace(t) : null
    return h && ((area) => (whom === null ? { ...h, drawn: undefined } : area === whom ? h : null))
  }
  /** From over the whole island: the zones what is in his hand is for, those with ground for it and the house it wants; of what stays where it is that one. Asked anew only for another thing or another island. */
  let roomy: { readonly areas: Isle['areas']; readonly key: string; readonly zones: readonly HeartId[] } | null = null
  const farTakers = (): Takers | null => {
    if (!tool || takers || goesOf(r.isle, tool)) return takers
    const t = tool, kept = keptIn(r.isle, t, active, handOn, from !== null || (t.kind === 'loop' && line.length > 1)), key = `${kept}:${JSON.stringify(t)}`
    if (roomy?.areas !== r.isle.areas || roomy.key !== key) {
      const part = kept === null ? partOf(t)?.part : undefined
      roomy = { areas: r.isle.areas, key, zones: r.isle.areas.filter((a) => (kept === null || a.id === kept) && hasHouseFor(a, t.kind) && (!part || TURNS.some((way) => fitCorners(a, part, way).length > 0))).map((a) => a.id) }
    }
    return { zones: roomy.zones, best: null }
  }
  /** What the garden's hand or a ride's holds, as its tile has it. */
  const tileHeld = (): readonly [icon: string, name: string] | null => {
    const t = (garden.hand.holding() ? garden.shelf() : lining() ? ridesShelf() : null)?.tiles.find((x) => x.on)
    return t ? [t.icon, t.name] : null
  }
  /** One for each zone he holds it over: back over the line, what was found there is there. */
  const seeks = new Map<HeartId, { readonly seek: Seek; readonly seekAsked: Seek }>()
  /** What was found for one somebody has written about; null where nobody has, or while it is looked for. */
  let placeAsked: Found | null = null
  /** Its best place in the zone it is for, or what would make one; null while that is being looked for. */
  let place: Found | null = null
  /** The animal that would give a platform its third kind, while the viewing tower is in the hand and can stand nowhere. */
  const towerSeek = createTowerSeek()
  /** That one into the hand, on the place where it does; set down, the tower is in the hand again (`then`). */
  const takesForTower = ({ area, who, species, place }: TowerBy): void => {
    hold(null)
    tab = 'animals'
    tool = who === null ? { kind: 'pen', species, then: 'tower' } : 'crate' in who ? { kind: 'crate', key: who.crate, then: 'tower' } : { kind: 'move', id: who.pen, from: who.from, then: 'tower', ...(who.from === area ? {} : { away: true as const }) }
    if (active !== area) setActive(area)
    handOn = area
    turn = place.turn
    standsAt(place)
  }
  /** The ground for the tower somebody asked for, while the animal that would make it is in hand. */
  let forTower: Place | null = null
  const towerPlace = (held: InHand): Place | null => {
    const at = handOn === active && shown?.tool === JSON.stringify(tool) && ringNow()?.on === 'tower' ? towerNext(r.isle, handOn)?.with : null
    if (!at) return null
    if (forTower?.corner === at.corner && forTower.turn === at.turn) return forTower
    const [way] = waysAt(r.isle, handOn, held.ignore >= 0 ? held.ignore : areaOf(r.isle, handOn)!.site.nextId, () => at.act, [at.turn])
    return way ? { corner: at.corner, turn: at.turn, way } : null
  }
  /** Refused so often in a row with the same thing in the hand, he is shown the nearest ground to where he pressed last that would do (D350: twenty places with four words each). */
  const PATIENCE = 6
  interface Refusals { readonly tool: string; readonly n: number; readonly at: HeartId; readonly cell: number; readonly why: AreaRefusal }
  let refusals: Refusals | null = null
  let nearBy: { readonly to: Refusals; readonly areas: Isle['areas']; readonly steps: ReturnType<typeof nearestPlace>; found?: Place | null } | null = null
  const refusedHere = (cell: number, why: AreaRefusal): void => { const held = JSON.stringify(tool); refusals = { tool: held, n: (refusals?.tool === held && refusals.at === handOn ? refusals.n : 0) + 1, at: handOn, cell, why } }
  const nearNow = (held: InHand | null): Place | null => {
    if (!held || !refusals || refusals.n < PATIENCE || refusals.at !== handOn || refusals.tool !== JSON.stringify(tool)) return null
    if (nearBy?.to !== refusals || nearBy.areas !== r.isle.areas) nearBy = { to: refusals, areas: r.isle.areas, steps: nearestPlace(r.isle, handOn, held, refusals.cell) }
    for (const end = performance.now() + 6; nearBy.found === undefined && performance.now() < end; ) { const s = nearBy.steps.next(); if (s.done) nearBy.found = s.value }
    return nearBy.found ?? null
  }
  /** Squares from the pointer to where it stands: 0 on it. */
  const offIt = (c: number, { corner }: Place): number => { const side = partSide(partOf(tool!)!.part); return Math.max(xOf(corner) - xOf(c), xOf(c) - xOf(corner) - side + 1, yOf(corner) - yOf(c), yOf(c) - yOf(corner) - side + 1, 0) }
  const leftIt = (): boolean => {
    if (onPlace?.of !== tool) onPlace = null
    if (!onPlace) return true
    const { at, waits } = onPlace, c = cellAt(pointer, handOn), half = (partSide(partOf(onPlace.of)!.part) - 1) >> 1, m = mid(at.corner + half * (W + 1))
    if (letGo(waits, pointer, c !== null ? offIt(c, at) : pointer && scene.groundAt(pointer.x, pointer.y) ? Infinity : null, onIsle(handOn, m.x, m.z), glide !== null, clock)) onPlace = null
    return onPlace === null
  }
  /** The place marked for it: the best there is, where it would do. */
  const goldOf = (t: Tool): Place | null => { if (onPlace) return onPlace.at; const p = partOf(t), best = place?.best ?? null; return best && p && (best === forTower || does({ part: p.part, whom: whomOf(t)?.pen.id }, best)) ? best : null }
  /** What comes of one of his let loose on a range, said before he does it (R425): it stays who it is; and one that hunts takes so many of the herd a night. */
  const letsLoose = (area: Area, r: Range, after: Isle, { name, species }: Pick<Crate, 'name' | 'species'>): string[] => {
    const land = rangeLand(area, groundOf(area, r.id)!.cells), now = areaOf(after, area.id)!.ranges.find((q) => q.id === r.id)!, says = `<span class="good">${esc(SAY.founds(name))}</span>`
    const eats = isHunterKind(species) ? rangeNight(now, land).eaten - rangeNight(r, land).eaten : 0
    return [says, ...(eats > 0 && r.prey ? [`<span class="bad">${esc(SAY.huntsThere(ANIMAL_PLURAL[r.prey.kind] ?? r.prey.kind, eats))}</span>`] : [])]
  }
  /** Which of its kind it is in its zone. */
  const NTH: Readonly<Record<number, string>> = { 2: 'second', 3: 'third', 4: 'fourth', 5: 'fifth' }
  /** What is in hand, as a sentence calls it. */
  const callIt = (t: Tool): string => {
    if (t.kind === 'crate') return r.isle.crates.find((c) => c.key === t.key)?.name ?? 'it'
    if (t.kind === 'pen') return `a ${animalName(t.species).toLowerCase()}`
    if (t.kind === 'building') return t.what === 'yard' ? 'a keeper yard' : 'a security station'
    if (t.kind === 'move') { const from = areaOf(r.isle, t.from); return from?.site.pens.find((p) => p.id === t.id)?.name ?? (from ? THING(from, t.id) : 'it') }
    return `${'moving' in t && t.moving !== undefined ? 'the' : 'a'} ${t.kind === 'nursery' ? 'nursery' : 'hotel'}`
  }
  /** Signs over the ground for it: the best place, or what goes where first and where it stands then. */
  let signsHeld: { readonly of: Tool; readonly key: string; readonly signs: UiModel['signs'] } | null = null
  const signsNow = (): UiModel['signs'] => {
    const key = [wanted, turned ? turn : '', active, view.half > WHOLE_FROM].join()
    // As the card: on his way to them they are what they were as he set out.
    if (tool && signsHeld?.of === tool && signsHeld.key === key && heldAt?.going) return signsHeld.signs
    const signs = signsOf()
    signsHeld = tool && { of: tool, key, signs }
    return signs
  }
  const signsOf = (): UiModel['signs'] => {
    if (left) return []
    const his = tool ? null : boughtNow()
    if (his) return [newLandSign(r.isle, areaOf(r.isle, his.id)!)]
    if (view.half > WHOLE_FROM) return farSigns(r.isle, farTakers())
    // While he holds it over its own zone yet, its best place is marked where that is.
    if (tool && leaves(tool)) { const to = takers?.best, g = goesOf(r.isle, tool); return to && g && !('buys' in g) ? [{ key: 'best', gold: true, text: SAY.buildHere(money(to.place.way.priceM)), act: 'buildBest', deed: deedOf('buildBest', money(to.place.way.priceM), to.place.way.priceM), ...((k) => localOf(to.area, to.place.corner + k * (W + 1)))((sideOf(g) - 1) >> 1) }] : [] }
    if (tool?.kind === 'tower') return towerSigns(r.isle)
    // How a trail runs stands by the arch it begins at, till it has begun.
    if (tool?.kind === 'loop' && line.length <= 1) { const s = areaSpec(handOn), g = mid(rideGates(areaOf(r.isle, handOn)!)!.out); return [{ key: 'start', gold: true, text: SAY.loopFrom, x: s.x + g.x - START_M, z: s.z + g.z - START_M }] }
    const p = tool && place && partOf(tool)
    if (!tool || !place || !p) return []
    const s = areaSpec(handOn), over = (corner: number, side: number) => ({ x: s.x + (xOf(corner) + side / 2) * M, z: s.z + (yOf(corner) + side / 2) * M }), side = partSide(p.part), gold = goldOf(tool), { makes } = place
    // Over each pen it changes, how soon guards are there now and then.
    const soons = (hand?.soon ?? []).flatMap((c) => { const at = middleOf(handOn, c.pen); return at ? [{ key: `soon:${c.pen}`, gold: false, soon: c.then < c.now ? 'sooner' as const : 'later' as const, text: SAY.nowThen(c.now, c.then), x: at.x, z: at.z }] : [] })
    if (gold && !shines) return soons
    if (onPlace && gold) { const m = hand?.tried?.ok ? hand.tried.priceM : gold.way.priceM; return [...soons, { key: 'stands', gold: true, text: SAY.buildHere(money(m)), act: 'buildHere', deed: deedOf('buildHere', money(m), m), ...over(gold.corner, side) }] }
    if (gold) return hand?.ground?.[0] === gold.corner ? soons : [...soons, { key: 'best', gold: true, text: gold === forTower ? `For the viewing tower ${money(gold.way.priceM)}` : gold === offered?.place || gold === advised?.place ? `${SAY_HOST.sign} ${money(gold.way.priceM)}` : SAY.buildHere(money(gold.way.priceM)), act: 'buildBest', deed: deedOf('buildBest', money(gold.way.priceM), gold.way.priceM), ...over(gold.corner, side) }]
    if (!makes || hand?.takes) return soons
    const what = makes.what === 'yard' ? 'a keeper yard' : makes.what === 'move' ? THING(areaOf(r.isle, handOn)!, makes.id) : ''
    return [...(makes.to ? [{ key: 'first', gold: false, text: `First: ${what}`, ...over(makes.to.corner, makes.to.side) }] : []), { key: 'then', gold: true, text: `Then: ${callIt(tool).replace(/^a /, 'the ')}`, ...over(makes.then.corner, side) }]
  }
  /** A range that would take what is in its crate, one here first (D371): asked anew only for another crate or another island. */
  let takes: { readonly of: Isle['areas']; readonly key: string; readonly at: { readonly area: HeartId; readonly range: number } | null } | null = null
  const rangeFor = (t: Tool): { readonly area: HeartId; readonly range: number } | null => {
    if (t.kind !== 'crate' && !carries(t)) return null
    const key = `${handOn}:${JSON.stringify(t)}`
    if (takes?.of !== r.isle.areas || takes.key !== key) {
      const all = [...r.isle.areas].sort((a, b) => Number(b.id === handOn) - Number(a.id === handOn)).flatMap((a) => a.ranges.map((q) => ({ area: a.id, range: q.id })))
      takes = { of: r.isle.areas, key, at: all.find((q) => areaAct(r.isle, intoField(t, q.area, q.range)!).ok) ?? null }
    }
    return takes.at
  }
  /** It is to go to another zone, and he holds it over its own yet, or over the whole island. */
  const leaves = (t: Tool | null): boolean => t?.kind === 'move' && t.away === true && (handOn === t.from || view.half > WHOLE_FROM)
  /** The place his hand is led to, in the zone it is in: what its sign and its button are about. */
  const bestNow = (): { readonly on: HeartId; readonly place: Place } | null => {
    if (!tool) return null
    if (leaves(tool) || view.half > WHOLE_FROM) return takers?.best ? { on: takers.best.area, place: takers.best.place } : null
    const place = goldOf(tool)
    return place && { on: handOn, place }
  }
  /** What a press on the card's button or on a sign does: made with the words on it, and done as they stood there. Of a hotel's "Build here $22.2M" the press had asked anew and moved the next zone's station for $2.8M (2027-01-02). */
  interface Deed { readonly n: number; readonly key: string; readonly of: Tool; readonly does: () => void }
  let deeds: readonly Deed[] = []
  const deedOf = (act: string, says: string, priceM: number | null = null): number => {
    const t = tool!, on = handOn, at = bestNow(), f = place, key = [act, says, on, at?.on, at?.place.corner, at?.place.turn, f?.makes?.id, f?.makes?.to?.corner, f?.elsewhere?.area, takers?.zones[0]].join(), had = deeds.find((d) => d.of === t && d.key === key)
    if (had) return had.n
    const n = (deeds.at(-1)?.n ?? 0) + 1, does = act === 'makeRoom' ? makesRoom(on, f, whomOf(t), t.kind === 'tower' ? towerSeek.look(r.isle, active) : null) : act === 'showRoom' ? leadsThere(leaves(t) || view.half > WHOLE_FROM, at, takers?.zones[0], t.kind === 'tower' ? bestTower(r.isle, active) : null) : (): void => {
      if (!at) return
      if (at.on !== handOn) { setActive(at.on); handOn = at.on }
      standsAt(at.place)
      click(true, priceM)
    }
    deeds = [...deeds.slice(-31), { n, key, of: t, does }]
    return n
  }
  const makesRoom = (on: HeartId, f: Found | null, whom: PenReading | null, by: TowerBy | null) => (): void => {
    if (by) takesForTower(by)
    // No yard here feeds the one it is for: that one comes into the hand, for its zone where keepers reach any ground for it, else for another.
    else if (whom && f && !f.makes) { const { id, species, genes } = whom.pen, area = areaOf(r.isle, on)!; lift(id, on, fitsFed(r.isle, area, { part: { pen: species, genes }, ignore: id, act: (at, corner, way) => ({ do: 'site', area: at, action: { type: 'move', id, corner, turn: way } }) }) ? {} : { away: true }); sound('ui.pick') }
    else if (f?.makes) { const { act, id: of, to, priceM } = f.makes, now = tryAct(r.isle, act); if (now.ok && !isSaid(now.priceM, priceM)) return sound('ui.refuse'); if (doAct(act, to?.corner)) { sound(of < 0 ? 'build.yard' : 'ui.place'); hand = null } } else if (f?.elsewhere) enter(f.elsewhere.area)
  }
  const leadsThere = (far: boolean, at: ReturnType<typeof bestNow>, zone: HeartId | undefined, up: ReturnType<typeof bestTower>) => (): void => {
    // It is to go to another zone: there, with it in the hand.
    if (far) { const on = at?.on ?? zone; if (!on) return; setActive(on); handOn = on; if (!at) return glideTo(overZone(on), 1.1) }
    if (up) leadsTo(up.area, roundIt(up.at.cell).map(mid), 170)
    if (at) standsAt(at.place)
  }
  /** Whether a sum is the one that stood there, as far as it was written out. */
  const isSaid = (m: number, said: number): boolean => Math.abs(m - said) < 0.051
  /** The card beside his hand as it was written last, and of what: on his way to it, and on it, it stays so. Once he has chosen or turned something, or the view is another, it is written anew. */
  let cardHeld: { readonly of: Tool; readonly key: string; readonly room: UiModel['room']; readonly lends: number | null; readonly ways: readonly WayPlate[] } | null = null
  const cardNow = (): Pick<UiModel, 'room' | 'lends' | 'ways'> => {
    const key = tool ? [wanted, turned ? turn : '', active, view.x, view.z, view.half].join() : ''
    if (tool && cardHeld?.of === tool && cardHeld.key === key && cardHeld.room && heldAt?.going) return cardHeld
    const room = roomNow(), lends = tool?.kind === 'resort' && tool.moving === undefined && place?.best ? lendsM(r.isle, place.best.way.priceM) : null
    cardHeld = tool && { of: tool, key, room, lends, ways }
    return { room, lends, ways }
  }
  /**
   * One rule for the place marked for what he holds, whatever it is and whichever list or card it is from (2026-12-31: of two labels alike the one had led there, the other had built at once for $9.0M): where he sees it, "Build
   * here" with its price, over it and in the box, and the first press builds; where he does not, "Best place", and the press brings it into view.
   */
  const roomNow = (): UiModel['room'] => {
    const room = roomFor(), b = room?.good && room.button !== null && tool?.kind !== 'tower' ? bestNow() : null
    if (!room) return null
    if (!b || glide || !isSeen(b.on, (squareCells(b.place.corner, partSide(partOf(tool!)!.part)) ?? []).map(mid), 260)) return { ...room, deed: deedOf(room.good ? 'showRoom' : 'makeRoom', room.button ?? room.text) }
    const priceM = onPlace && hand?.tried?.ok ? hand.tried.priceM : b.place.way.priceM, { netM = 0 } = b.place.way.tried ?? {}, button = `${SAY.buildHere(money(priceM))}${room.poor ? LOSES(netM) : ''}`
    return { ...room, button, act: 'buildBest', deed: deedOf('buildBest', button, priceM) }
  }
  const roomFor = (): UiModel['room'] => {
    if (leaves(tool)) return awayRoom(r.isle, takers)
    if (view.half > WHOLE_FROM) return takers?.best ? awayRoom(r.isle, takers) : null
    if (tool?.kind === 'tower') return towerRoom(r.isle, active, towerSeek.look(r.isle, active))
    const area = areaOf(r.isle, handOn), p = tool && place && partOf(tool)
    const at = handOn === active && forTower && ringNow()
    if (area && at && at.on === 'tower') return { text: FOR_TOWER(at, area), button: null, good: true }
    if (area && tool && p && nearBy?.to && place?.best && place.best === nearBy.found) {
      return NEAREST_SAYS
    }
    // No two would breed by it here: why is said where he holds it.
    if (place?.idle) return null
    const mate = mateOf(r.isle, tool)
    if (mate && placeAsked && !placeAsked.best && !placeAsked.makes) return { text: CARRY_SAYS.alone(mate), button: null, good: false }
    // What would make room for its pen is no second answer beside a field or an empty pen that takes it as it is (2026-12-29).
    if (hand?.takes && !(place?.best && goldOf(tool!))) return null
    // Beside its mate it is to breed: neither that it could live in a field nor the guests it brings is asked there.
    if (mate && tool && place?.makes && area) return ROOM_SAYS(callIt(tool), area, (id) => areaName(r.isle, id), place, null)
    return tool && place && p && area ? ROOM_SAYS(callIt(tool), area, (id) => areaName(r.isle, id), onPlace ? { ...place, best: onPlace.at, makes: null } : place, 'pen' in p.part ? partSide(p.part) : null, 'pen' in p.part && (tool.kind !== 'pen' || r.isle.bred.want?.species === p.part.pen) ? p.part.pen : null, ((to) => to && SAY.runsOn(to.area === handOn ? null : inWords(areaName(r.isle, to.area))))(rangeFor(tool)), askedRoom(tool), ((w) => w && { name: w.pen.name, guards: tool.kind === 'building' && tool.what === 'station' })(whomOf(tool))) : null
  }
  /** Whoever has written about what is in hand, for what the panel says of its place. */
  const askedRoom = (t: Tool): Parameters<typeof ROOM_SAYS>[7] => {
    const p = r.isle.party
    if (!placeAsked || p?.kind !== 'sees' || mateOf(r.isle, t)) return null
    const own = t.kind === 'move' ? areaOf(r.isle, t.from)?.site.pens.find((x) => x.id === t.id)?.who : t.kind === 'crate' ? r.isle.crates.find((x) => x.key === t.key)?.who : undefined, other = p.who.find((w) => w !== own)
    return { from: PARTY_FROM(p), none: !(placeAsked.best && placeAsked.best.way.fed > 0) && !placeAsked.makes, other: other === undefined ? '' : kinOf(r.isle.bred, other)?.name ?? '' }
  }
  interface HandNow { /** Where a click would dig a tunnel. */ readonly digs?: Digs; readonly key: string; readonly act: AreaAct | null; readonly tried: Tried | null; /** A field or an empty pen under the pointer takes it as it is. */ readonly takes?: true; readonly held: Held | null; /** With a station in it: whom it changes how soon guards are at, the most first. */ readonly soon?: readonly Changes[]; readonly lines: readonly string[]; /** Why a trail cannot go there, for the press. */ readonly no?: string; readonly bad: boolean; readonly washes: readonly Wash[]; readonly three: { readonly root: Object3D; dispose(): void } | null; /** What stands written on the ground with it. */ readonly tickets?: readonly GroundTicket[]; readonly stretch: readonly number[] | null; /** The ground it is about: its first cell, how many squares it is across, and how many metres what is shown there stands up. */ readonly ground: readonly [number, number, number?] | null; /** Over land that is not his, outside the frame of the zone it is for: how far from there the first square of that frame lies then, metres, and how many squares it is across. */ readonly off?: { readonly x: number; readonly z: number; readonly side: number; readonly high: number } }
  let hand: HandNow | null = null
  /** Its best place brings more than the ground beside it, and is gold for that. */
  let shines = true
  /** What lies on the ground for it now, as it was drawn last. */
  let washed: readonly Wash[] = []
  let fits: { key: string; at: ReadonlyMap<Turn, readonly number[]>; corners: readonly number[]; lit: Lit } | null = null
  /** Where what is in the hand would let whoever has written see what he wants (partyAsks.ts), in the zone it is for: worked out once for a thing in hand, not for a place of it. */
  let seenKept: { readonly tool: Tool; readonly areas: Isle['areas']; readonly at: HeartId; readonly spots: readonly Spot[] } | null = null
  const seenPlaces = (): readonly Spot[] => {
    const p = r.isle.party, into = areaOf(r.isle, handOn)
    if (p?.kind !== 'sees' || !tool || !into) return []
    if (seenKept?.tool === tool && seenKept.areas === r.isle.areas && seenKept.at === handOn) return seenKept.spots
    const held = tool, crate = held.kind === 'crate' ? r.isle.crates.find((x) => x.key === held.key) : undefined, who = held.kind === 'move' ? areaOf(r.isle, held.from)?.site.pens.find((x) => x.id === held.id)?.who : crate?.who
    const hand = who !== undefined ? { who, ...(crate ? { crate } : {}) } : held.kind === 'resort' ? { resort: held.moving } : null
    seenKept = { tool, areas: r.isle.areas, at: handOn, spots: hand && !seenSo(r.isle, p) ? spotsFor(r.isle, p, hand, into) : [] }
    return seenKept.spots
  }
  /** Where what is in his hand would breed with the mate it is taken to, in the zone it is for; null for what is taken to none. */
  let mateKept: { readonly tool: Tool; readonly areas: Isle['areas']; readonly at: HeartId; readonly spots: readonly Spot[] } | null = null
  const matePlaces = (): readonly Spot[] | null => {
    const into = areaOf(r.isle, handOn), held = tool && 'by' in tool && tool.by !== undefined ? toPlace(tool) : null
    if (!tool || !into || !held) return null
    if (mateKept?.tool !== tool || mateKept.areas !== r.isle.areas || mateKept.at !== handOn) mateKept = { tool, areas: r.isle.areas, at: handOn, spots: toAsked(tool, held)!.asks!(r.isle, into) }
    return mateKept.spots
  }
  /** What whoever has written would say of what is in the hand where it is held, once set down; null where it is not about that. */
  const askedOf = (after: Isle): { readonly good: boolean; readonly text: string } | null => {
    const p = r.isle.party, held = tool
    if (p?.kind !== 'sees' || !held || seenSo(r.isle, p)) return null
    const who = held.kind === 'move' ? areaOf(r.isle, held.from)?.site.pens.find((x) => x.id === held.id)?.who : held.kind === 'crate' ? r.isle.crates.find((x) => x.key === held.key)?.who : undefined
    if (who === undefined || !p.who.includes(who)) return null
    const good = seenSo(after, p), from = PARTY_FROM(p)
    return { good, text: good ? PARTY_HAND.does(from) : seenPlaces().length ? PARTY_HAND.not(from) : PARTY_HAND.none(from) }
  }
  /** While a loop is drawn: whether it goes by the one somebody wants to ride past (D317). */
  const loopFor = (whole: readonly number[]): string[] => {
    const p = r.isle.party, at = p?.how === 'loop' && !seenSo(r.isle, p) ? standing(r.isle, p.who[0]!) : null
    if (!p || at?.area.id !== handOn) return []
    const past = squareCells(at.pen.corner, sideOf(at.pen))!.some((c) => whole.some((l) => cheb(c, l) <= RIDE.sightCells)), from = PARTY_FROM(p)
    return [past ? `<span class="good">${esc(PARTY_HAND.does(from))}</span>` : `<span class="dim">${esc(PARTY_PAST(from, at.pen.name))}</span>`]
  }
  /** Under a trail as it is drawn: the riders its window and its sign would tell of; good only where it is more than now. */
  const ridersSay = (ride: RideReading): string[] => {
    const a = readIsle(r.isle).areas.find((q) => q.area.id === handOn)!, n = ridersOf(a, ride), few = ride.saddles < ride.wanted - 1
    return ride.wanted > 0 ? [`<span class="n${n > (a.ride ? ridersOf(a, a.ride) : 0) ? ' good' : ''}">${SAY.riders(n)} a month</span>${few ? '<span class="bad">: not enough riding animals</span>' : ''}`] : []
  }
  const NONE: HandNow = { key: '', act: null, tried: null, held: null, lines: [], bad: false, washes: [], three: null, stretch: null, ground: null }

  const money2 = (t: Extract<Tried, { ok: true }>): string => `<span class="n">${esc(tool ? nameOfHeld(tool, r.isle) : '')} ${t.priceM >= 0 ? money(t.priceM) : `+${money(-t.priceM)}`}</span>`
  /** `costsM`: what it costs itself by the month, for a house whose card says so too. */
  const worth = (t: Extract<Tried, { ok: true }>, costsM = 0): string[] => {
    const out: string[] = []
    // A house while rooms are what is wanting: who finds one, not who would come for it. "Too few hotel rooms +21" led to one in the hand that said +11, and 33 more stayed (2027-01-02).
    const stay = tool?.kind === 'resort' && tool.moving === undefined && t.before.heldBy === 'beds', w = Math.round(stay ? t.guests : t.wanted)
    if (stay && w > 0) out.push(`<span class="n good">${STAY(w)}</span>`)
    else if (w !== 0) out.push(`<span class="n ${w > 0 ? 'good' : 'bad'}">${COME(w)}</span>`)
    if (w > 1 && t.guests < w * 0.4 && t.after.heldBy !== 'wanted') out.push(`<span class="bad">${t.after.heldBy === 'beds' ? SAY.noRooms : SAY.noSeats}</span>`)
    if (Math.abs(t.rooms) >= 1) out.push(`<span class="n ${t.rooms > 0 ? 'good' : 'bad'}">${t.rooms > 0 ? '+' : ''}${t.rooms} rooms</span>`)
    if (costsM > 0) out.push(`<span class="n ${t.netM > 0 ? 'good' : 'bad'}">${HAND_SAYS.monthly(costsM, Math.abs(t.netM + costsM) >= 0.05 ? t.netM : null)}</span>`)
    else if (Math.abs(t.netM) >= 0.05) out.push(`<span class="n ${t.netM > 0 ? 'good' : 'bad'}">${moneyDelta(t.netM)} a month</span>`)
    return out
  }
  /** What the click would cost what stands already: riders, where a path or a lane would cross the loop, and those whose guests would see it. */
  const spoils = (t: Extract<Tried, { ok: true }>, own: number, house: boolean): string[] => {
    const out: string[] = [], lost = ridersLost(t, handOn), seen = viewsLost(t, handOn, own)
    if (lost > 0) out.push(`<span class="warn">${SAY.crosses(lost)}</span>`)
    // Of a house that is in view itself another thing is said than of the staff path it brings, or of one that was there already.
    for (const itself of [true, false]) { const names = seen.filter((s) => (house && s.itself) === itself).map((s) => s.name); if (names.length) out.push(`<span class="bad">${esc(HAND_SAYS.spoils(names, itself))}</span>`) }
    return out
  }
  const ghost = (e: readonly EntityView[], ok: boolean): EntityView[] => e.map((x) => ({ ...x, key: `held:${x.key}`, tint: ok ? 'ghostOk' : 'ghostBad', clip: x.clip === 'idle' ? null : x.clip }))
  /** The fence that was paid for round whoever is in the hand comes along. */
  const fenceOf = (t: Tool | null): FenceKind => (t?.kind === 'move' ? areaOf(r.isle, t.from)?.site.pens.find((q) => q.id === t.id)?.fence : t?.kind === 'crate' ? r.isle.crates.find((q) => q.key === t.key)?.fence : undefined) ?? 'wire'
  /** A pen in the hand with its animal in it, as large as the plan draws one there and in its own coat: who it is, before the click. */
  const penInHand = (species: SpeciesId, genes: Genes | undefined, corner: number, ok: boolean, way = turn, below = false): EntityView[] => {
    const own = { species, ...(genes ? { genes } : {}) }, span = sideOf(own) * M, pen = { x: xOf(corner) * M, z: yOf(corner) * M, span }
    const d = penDisplay(species, pen, { x: pen.x + span / 2, z: pen.z + span / 2, facing: 0.5 }, view.half, false, drawnScale(genes))
    return ghost(penEntities({ id: 998, corner, ...own, turn: way, fence: fenceOf(tool), ...(below ? { tunnel: true as const } : {}) }), ok).map((e) => (!e.asset.startsWith('animal.') ? e : { ...e, scale: e.scale * d.scale, facing: d.facing, variant: d.variant, ...(ok ? { tint: 'none' as const, clip: 'idle' as const, clipTime: 0 } : {}) }))
  }

  const routeOf = (cells: readonly number[], parent: Int16Array, y: number): { x: number; z: number; y: number }[] | null => {
    if (!cells.length) return null
    const order = [...cells].reverse(), join = parent[order[0]!]!
    return (join >= 0 ? [join, ...order] : order).map((c) => ({ ...mid(c), y }))
  }
  /** What a click lays, for the lines over the ground: the walk, with that round the pen, and the lane or the tunnel, each with its price, clear of the tickets that are there. */
  const laidRoutes = (laid: Laid, site: Area['site'], there: readonly Ticket[] = []): Parameters<typeof waysPreview>[0] => {
    const on = [...there]
    const priced = (cells: { x: number; y: number; z: number }[], text: string): { cells: typeof cells; price: string; ticket: (typeof cells)[number] } => { const ticket = ticketAt(cells, text, on, (p) => toPage(p.x, p.z, p.y, handOn)); on.push({ at: ticket, text }); return { cells, price: text, ticket } }
    const to = routeOf(laid.path, site.pathParent, 0.2), ring = (laid.round ?? []).map((c) => ({ ...mid(c), y: 0.2 })), path = to || ring.length ? [...(to ?? []), ...ring] : null, lane = routeOf(laid.lane, site.laneParent, 0.2), dug = laid.tunnel?.length ? routeOf(laid.tunnel, site.below!, 0.2) : null
    return { ...(path ? { path: priced(path, `${LAYS_NAME.path} ${money(laid.pathM + (laid.roundM ?? 0))}`) } : {}), ...(lane ? { lane: priced(lane, `${WAY_NAMES.back} ${money(laid.laneM)}`) } : dug ? { lane: { ...priced(dug, `${WAY_NAMES.tunnel} ${money(laid.tunnelM!)}`), below: true } } : {}) }
  }

  /** Round the pointer, for a piece small beside its words. */
  const around = (p: { x: number; y: number }): Rect => ({ left: p.x - 26, top: p.y - 26, right: p.x + 26, bottom: p.y + 26 })
  /** The bar's news as well, which on a small page lies on the bar and over whatever is said there (seen at 1100 by 700 with the largest words, 2026-12-29). */
  const panelsNow = (alarm = true): Rect[] => [...hud.panels, ...ui.panels, ...breed.panels, ...overlay.querySelectorAll(alarm ? '.b-news,.b-alarm:not([hidden])' : '.b-news,.b-pages,[data-win]')].map((p) => p.getBoundingClientRect())
  /** An animal of the zone in view as it lies on the page now. */
  const bodyOnPage = (pen: number): Rect | null => { const b = scene.stageOf(active)?.animalAt(pen); return b ? bodyBox(toPage(b.x, b.z), toPage(b.x, b.z, b.tall), b.long * innerHeight / (2 * view.half)) : null }
  const goingBodies = (): Rect[] => { const of = r.escape ? { area: r.escape.area, pens: r.escape.case.pens } : goesAt.who; return of?.area === active ? of.pens.flatMap((pen) => bodyOnPage(pen) ?? []) : [] }
  /** What a square of ground and all that stands on it cover on the page, with the row round it where its ways and their prices are. */
  const onPage = (corner: number, side: number, high = TALL, off = { x: 0, z: 0 }): Rect => {
    const o = areaSpec(handOn), s = { x: o.x + off.x, z: o.z + off.z }, at = [-1, side + 1].flatMap((i) => [-1, side + 1].flatMap((j) => [0, high].map((y) => scene.toScreen(s.x + (xOf(corner) + i) * M, s.z + (yOf(corner) + j) * M, y))))
    return { left: Math.min(...at.map((p) => p.x)), right: Math.max(...at.map((p) => p.x)), top: Math.min(...at.map((p) => p.y)), bottom: Math.max(...at.map((p) => p.y)) }
  }

  /** The way it goes down where it stands so, and the two to choose from. */
  const platesAt = (stands: AreaAct): { readonly way: ReturnType<typeof taken<IsleCosts>>; readonly plates: readonly WayPlate[] } => {
    const choice = TUNNELS.offered ? choiceOn(r.isle, stands, true) : null, way = choice && taken(choice, wanted, r.isle.cashM)
    return { way, plates: choice && way ? platesOf(choice, way === choice.first) : [] }
  }
  /** What is in hand over the ground, worked out again only when something it stands on has changed. */
  const updateHand = (): void => {
    waysNow()
    const area = areaOf(r.isle, handOn), hover = onPlace ? onPlace.at.corner : crosses || (handOut && from === null) ? null : cellAt(pointer, handOn), mpp = (2 * view.half) / Math.max(1, innerHeight), { seek, seekAsked } = of(seeks, handOn, () => ({ seek: createSeek(), seekAsked: createSeek() }))
    takers = seekTakers.look(r.isle, tool && !looking && (view.half > WHOLE_FROM || (tool.kind === 'move' && tool.away)) ? tool : null, newHouse(tool))
    const held$ = tool && area && !looking && view.half <= WHOLE_FROM && !leaves(tool) ? toPlace(tool) : null
    const about = `${JSON.stringify(tool)}:${wanted}:${[...held$?.drawn ?? []].join()}`, asked$ = tool && held$ ? toAsked(tool, held$) : null
    placeAsked = seekAsked.look(r.isle, handOn, `${about}:${r.isle.party?.on}`, asked$)
    // Where nothing here would do for whoever has written, it is shown the best place there is for it all the same.
    const none = placeAsked !== null && !(placeAsked.best && placeAsked.best.way.fed > 0) && !placeAsked.makes && !mateOf(r.isle, tool), sought = asked$ && !none ? placeAsked : seek.look(r.isle, handOn, about, held$)
    forTower = tool && held$ ? towerPlace(held$) : null
    const near = asked$ ? null : nearNow(held$), shownTo = near ?? (offered && tool?.kind === 'resort' && offered.area === handOn ? offered.place : advised && advised.area === handOn && (advised.species ? tool?.kind === 'pen' && tool.species === advised.species : tool?.kind === 'resort' && tool.moving === advised.resort) ? advised.place : null)
    // Of what somebody has asked for, and of a place he was led to, the place itself is what is said.
    const plainly = !(forTower ?? shownTo) && sought !== placeAsked && held$ ? sought?.best ?? null : null
    shines = onPlace !== null || !plainly || bringsMore(r.isle, handOn, held$!, plainly)
    place = forTower ?? shownTo ? { best: forTower ?? shownTo, makes: null, elsewhere: null } : sought && none ? { ...sought, ...(placeAsked!.both ? { both: placeAsked!.both } : {}) } : sought
    if (!tool || !area || left || view.half > WHOLE_FROM) { if (hand !== NONE) { hand?.three?.dispose(); hand = NONE } return }
    const off = hover === null && from === null && !handOut && !crosses ? squareOff(pointer, handOn) : null
    // With a station in it: where each animal of the zone would be found, one a frame.
    const guards = tool.kind === 'building' && tool.what === 'station' || (tool.kind === 'move' && area.site.buildings.some((b) => tool!.kind === 'move' && b.id === tool!.id && b.kind === 'station')), leaves_ = guards ? canLeave(area) : []
    if (guards) worksOut(r.isle, handOn, leaves_)
    const key = `${guards ? leaves_.filter((pen) => soonIn(r.isle, area, pen)).length : ''}:${off ? `${off.x},${off.y}` : ''}:${handOn}:${handOut}:${seek.version}:${seekAsked.version}:${forTower?.corner ?? ''}:${shownTo?.corner ?? ''}:${JSON.stringify(tool)}:${wanted}:${turned ? turn : '*'}:${hover}:${heldAt?.going}:${from}:${line.length}:${Math.round(r.isle.cashM * 2)}:${area.site.nextId}:${area.ranges.length}:${area.sky ? `${area.sky.masts.length}/${area.sky.lookouts.length}/${area.sky.flyers.length}` : ''}:${mpp.toFixed(2)}`
    if (hand?.key === key) return
    hand?.three?.dispose()
    const washes: Wash[] = []
    const loud = loudCells(area)
    // Where planes or guns are heard: orange, for it may stand there, and red is where nothing may.
    const loudWash = (m: Uint8Array | null, on?: ReadonlySet<number>): void => { if (m) washes.push({ cells: Array.from({ length: N }, (_, c) => c).filter((c) => m[c] && (on === undefined || on.has(c))), colour: '#ff7a1a', opacity: 0.2, size: 1 }) }
    const done = (h: Partial<HandNow>): void => {
      // Where the click would let somebody see what he has written for, the hand says so: played by hand, it was a guess (R378).
      const p = r.isle.party, does = p?.kind === 'sees' && h.tried?.ok && !seenSo(r.isle, p) && seenSo(h.tried.isle, p)
      hand = { ...NONE, washes, ground: hover === null ? null : [hover, 1], ...h, ...(does ? { lines: [...(h.lines ?? []).slice(0, 1), `<span class="good">Goal done: ${moneyDelta(p.paysM)}</span>`, ...(h.lines ?? []).slice(1)] } : {}), ...(handOut ? { act: null, tried: null, lines: [`<span class="bad">${esc(handOut)}</span>`], bad: true } : {}), key }
    }

    // Over land that is nobody's of his it goes along, red, and says so: with the pointer there nothing was under it and nothing was said (2026-12-29).
    const s_ = areaSpec(handOn), out: Pick<HandNow, 'lines' | 'bad'> | null = off && { lines: [`<span class="bad">${esc(notHis({ x: s_.x + (off.x + 0.5) * M, z: s_.z + (off.y + 0.5) * M }))}</span>`], bad: true }
    if (tool.kind === 'range') {
      if (out) return done(out)
      const toolId = tool.id
      const own = toolId === null ? [] : groundOf(area, toolId)?.cells ?? []
      const a0 = from ?? hover
      if (hover === null || a0 === null) return done({ lines: [], held: null })
      const rect = rectCells(a0, hover), act: AreaAct = { do: 'range', area: handOn, range: tool.id, from: a0, to: hover, ...(tool.give ? { give: true as const } : {}) }
      const cells = tool.give ? reshaped(area, tool.id, [], rect) : reshaped(area, tool.id, rect)
      const t = tryAct(r.isle, act)
      const land = rangeLand(area, cells)
      washes.push({ cells: tool.give ? rect.filter((c) => own.includes(c)) : cells, colour: t.ok || from === null ? '#ffd23f' : '#ed4034', opacity: from === null ? 0.18 : 0.34, size: 1 })
      // The jeeps' gate is lit while no range has reached it, and a range that would miss it says so.
      const gate = jeepGateCells(area), driven = area.ranges.some((r) => r.id !== toolId && atJeepGate(area, groundOf(area, r.id)!))
      if (gate.length && !driven && !cells.some((c) => gate.includes(c))) washes.push({ cells: gate, colour: '#1fb6e0', opacity: 0.8, size: 1 })
      if (from === null && !tool.give) return done({ lines: ['Drag to draw the field', `<span class="dim">${SAY.rangeCosts(RANGE.fenceM)}</span>`], act: null })
      const misses = gate.length > 0 && !driven && !cells.some((c) => gate.includes(c))
      const lines = [`<span class="n">${SAY.fieldFeeds(land.cells, land.feeds)}</span>`, ...(from === null ? [`<span class="dim">${SAY.rangeCosts(RANGE.fenceM)}</span>`] : []), ...(misses ? [`<span class="bad">${SAY.missesGate}</span>`] : []), ...(gate.length > 0 && driven && toolId === null && !cells.some((c) => gate.includes(c)) ? [`<span class="dim">${SAY.offJeeps}</span>`] : []), ...(t.ok ? [money2(t)] : [`<span class="bad">${handNo(r.isle, act, t.refusal)}</span>`])]
      return done({ act, tried: t, lines, bad: !t.ok, held: { entities: ghost(rangeFence({ id: 999, cells, front: -1 }, area), t.ok), pieces: [] } })
    }
    if (tool.kind === 'loop') {
      // On the end of what is drawn the hand says what that is worth so far.
      const g = rideGates(area)!, aim = hover === null ? null : line.at(-1) === g.home ? g.home : rideAim(area, line, hover), stretch = aim === null ? null : aim === line.at(-1) ? [] : rideOn(area, line, aim)
      const whole = [...line, ...(stretch ?? [])]
      const ride = readRide(area, whole)
      const home = whole[whole.length - 1] === g.home
      const act: AreaAct | null = home ? { do: 'ride', area: handOn, line: whole } : null
      const t = act && tryAct(r.isle, act)
      washes.push({ cells: ride.sights.map((s) => s.cell), colour: '#ffb928', opacity: 0.6 }, { cells: ride.crossed, colour: '#ed4034', opacity: 0.8 })
      const shuts = shutsHome(area, whole), own = aim !== null && !stretch && inOwnWay(area, line, aim), not = aim === null || stretch ? null : own ? SAY.ownWay : trailNo(area, aim), lines = not !== null ? [`<span class="bad">${esc(not)}</span>`, ...(own ? [`<span class="dim">${SAY.loop}</span>`] : [])] : [
        `<span class="n${home && ride.cells < RIDE.least ? ' bad' : ''}">${SAY.trailCount(whole.length > 1 ? ride.cells : 0)}${ride.crossings ? `, <span class="${crossingsCost(ride) < 0.005 ? '' : 'bad'}">${SAY.fewRiders(ride)}</span>` : ''}</span>`,
        ...(area.ride ? [`<span class="warn">${SAY.replaces}</span>`] : []),
        ...(shuts ? [`<span class="bad">${SAY.noHome}</span>`, `<span class="dim">${SAY.loop}</span>`] : []),
        `Sights: ${ride.sights.length ? ride.sights.map((s) => SIGHT_NAME[s.sight]).join(', ') : 'none yet'}`,
        ...loopFor(whole),
        ...ridersSay(ride),
        // From the first square on: what it costs brought home from there (the fifth jobs, 2026-12-30: nothing is paid without a sum having stood there).
        ...(home || shuts ? [] : ((m, least) => [`<span class="n${(m ?? least) > r.isle.cashM ? ' bad' : ''}">${m === null ? COASTER_HAND.least(least, r.isle.cashM) : COASTER_HAND.finished(m, r.isle.cashM)}</span>`])(rideHomeM(area, whole), Math.max(RIDE.least * RIDE.cellM, rideM(area, whole)))),
        ...(line.at(-1) === g.home ? [COASTER_HAND.builds] : []),
        // That it is too short the count says, in red.
        ...(t && (t.ok || t.refusal.code !== 'small') ? [t.ok ? money2(t) : `<span class="bad">${handNo(r.isle, act!, t.refusal)}</span>`] : []),
      ]
      return done({ act, tried: t, stretch, lines, ...(not === null ? {} : { no: not }), bad: hover !== null && !stretch, three: gateRings([...(line.length <= 1 ? [mid(g.out)] : []), { ...mid(g.home), shut: shuts }]), held: { entities: [], pieces: [], trail: { line: whole, home } } })
    }
    if (tool.kind === 'mast') return done({ ...mastInHand(r.isle, area, hover, washes), ...out })
    if (tool.kind === 'tower') return done({ ...towerInHand(r.isle, area, hover, worth), ...out })
    // One of ours held over a range, in its crate or taken up with its pen: let loose there, and the herd takes after it.
    const one = area.ranges.length && carries(tool) ? goesOf(r.isle, tool) : null, over = one && hover !== null ? area.ranges.find((q) => groundOf(area, q.id)!.cells.includes(hover)) : undefined
    if (one && !('buys' in one) && over) {
      const act = intoField(tool, handOn, over.id)!, t = tryAct(r.isle, act), fence = fenceOf(tool), costs = t.ok ? t.priceM + fenceM(fence) : 0
      washes.push({ cells: groundOf(area, over.id)!.cells, colour: t.ok ? '#ffd23f' : '#ed4034', opacity: 0.34, size: 1 })
      return done({ act: t.ok ? act : null, tried: t, bad: !t.ok, ...(t.ok ? { takes: true as const } : {}), lines: t.ok ? [...(costs > 0.05 ? [`<span class="n">${money(costs)}</span>`] : []), ...letsLoose(area, over, t.isle, one), ...(fence === 'wire' ? [] : [`<span class="good">${CARRY_SAYS.fence(money(fenceM(fence)))}</span>`]), `<span class="dim">${SAY.foundsHome}</span>`, ...worth(t)] : [`<span class="bad">${handNo(r.isle, act, t.refusal)}</span>`] })
    }
    // Every range here that would take it is lit as the pens that stand empty are.
    if (one) washes.push({ cells: area.ranges.filter((q) => areaAct(r.isle, intoField(tool!, handOn, q.id)!).ok).flatMap((q) => groundOf(area, q.id)!.cells), colour: '#ffd23f', opacity: 0.22, size: 1 })
    const p = partOf(tool)
    if (!p) return done({})
    // A pen of its size that stands empty takes it in as it is (R331).
    const who = 'pen' in p.part ? { species: p.part.pen, genes: p.part.genes } : null, bare = who ? emptyPens(area.site) : [], into = hover === null ? undefined : bare.find((g) => g.cells.includes(hover)), enters = who && into && fitsIn(into.empty.pen, who) ? intoEmpty(tool, handOn, into.id) : null
    if (who) washes.push({ cells: bare.filter((g) => g !== into && fitsIn(g.empty.pen, who)).flatMap((g) => g.cells), colour: '#ffd23f', opacity: 0.45, size: 1 })
    if (who && into && enters) {
      const t = tryAct(r.isle, enters), { pen } = into.empty
      return done({ act: enters, tried: t, bad: !t.ok, ...(t.ok ? { takes: true as const } : {}), ground: [pen.corner, sideOf(pen)], lines: t.ok ? [money2(t), `<span class="good">${SAY.intoPen(pen.name)}</span>`, ...(fedIn(area, pen, who.species) ? [] : [`<span class="bad">${LOST_SAYS.unfed}</span>`]), ...worth(t)] : [`<span class="bad">${handNo(r.isle, enters, t.refusal)}</span>`], held: { entities: penInHand(who.species, who.genes, pen.corner, t.ok, pen.turn).filter((e) => e.asset.startsWith('animal.')), pieces: [], coat: bornCoat(who.genes) } })
    }
    // What lies under the cliffs' net is dark, whatever is in the hand.
    const shade = area.sky ? shadeOf(area) : null
    if (shade) washes.push({ cells: coveredBy(area.sky!.masts), colour: 'lookout' in p.part ? '#1fb6e0' : '#0c3f52', opacity: 'lookout' in p.part ? 0.2 : 0.26, size: 1 })
    const side = partSide(p.part)
    // A lookout faces the net wherever it is held, until the player turns it himself; anything else takes the way that works best there (R312).
    if ('lookout' in p.part && !turned && hover !== null) turn = facesNet(area, hover, p.ignore) ?? turn
    const turnsItself = !turned && !('lookout' in p.part), turns = turnsItself ? TURNS : [turn]
    const fk = `${handOn}:${JSON.stringify(p)}:${turns.join()}:${area.site.nextId}:${area.site.pens.length}:${area.resorts.length}:${area.ranges.map((r) => groundOf(area, r.id)!.cells.length).join()}:${area.ride?.length}`
    if (fits?.key !== fk) {
      const at = new Map(turns.map((t) => [t, fitCorners(area, p.part, t, p.ignore)])), corners = [...new Set([...at.values()].flat())]
      fits = { key: fk, at, corners, lit: 'pen' in p.part ? litGround(area.site, side, FB_SPECIES[p.part.pen].reach, corners, (cell) => { const c = cornerUnder(corners, side, cell); return turns.filter((t) => at.get(t)!.includes(c)).map((t) => [c, t]) }) : { near: fitCells(corners, side), far: [] } }
    }
    // Light where it would be fed, dark where it fits and no keeper walks so far with its food; and on its way to its mate gold where the two breed, and nothing else.
    const byIt = matePlaces()
    washes.push(...(byIt ? [{ cells: fitCells([...new Set(byIt.map((s) => s.corner))], side), colour: '#ffc21a', opacity: 0.5 }] : [{ cells: fits.lit.near, colour: '#fff7c9', opacity: 0.36 }, { cells: fits.lit.far, colour: '#0c3f52', opacity: 0.24 }]))
    // Only of the ground it fits on: over paths and pens too it said that a hotel may stand there (2026-12-31).
    if ('resort' in p.part || 'pen' in p.part) { const on = new Set([...fits.lit.near, ...fits.lit.far]); loudWash(loud.strip, on); loudWash(loud.guns, on) }
    const nests = area.brood ? readIsle(r.isle).areas.find((q) => q.area.id === handOn)! : null
    const heldPen = (after: Area | null, cells: readonly number[]) => ('pen' in p.part ? { species: p.part.pen, id: p.ignore >= 0 ? p.ignore : after ? area.site.nextId : -1, cells } : null)
    // Its best place here, and where nothing is, what would make one: the thing to move, where to, and the ground it has then (R330).
    const its = goldOf(tool), gold = shines ? its : null, goldCells = gold ? squareCells(gold.corner, side) ?? [] : [], makes = its ? null : place?.makes ?? null
    if (gold) washes.push({ cells: goldCells, colour: '#ffb928', opacity: 0.85 })
    if (makes) {
      const now = makes.what === 'yard' ? [] : [...area.site.owner].flatMap((o, c) => (o === makes.id ? [c] : []))
      washes.push({ cells: now, colour: '#1fb6e0', opacity: 0.4, size: 1 }, ...(makes.to ? [{ cells: squareCells(makes.to.corner, makes.to.side) ?? [], colour: '#1fb6e0', opacity: 0.85 }] : []), { cells: squareCells(makes.then.corner, side) ?? [], colour: '#ffb928', opacity: 0.85 })
    }
    const seenAt = byIt ?? seenPlaces(), nestsLit = (of: Wash[]): Wash[] => (byIt ? of.filter((w) => w.colour === RED) : of)
    if (!byIt && seenAt.length) washes.push({ cells: [...new Set(seenAt.map((s) => s.corner + ((side - 1) >> 1) * (W + 1)))], colour: '#a24fd0', opacity: 0.7 })
    if (hover === null && nests) washes.push(...nestsLit(nestWashes(nests, null, heldPen(null, []))))
    /** It as it stands at a corner. */
    const stood = (corner: number, ok: boolean, below = false): Pick<Held, 'entities' | 'pieces' | 'coat'> => ({
      entities: 'pen' in p.part ? penInHand(p.part.pen, p.part.genes, corner, ok, turn, below) : 'building' in p.part ? ghost(builtEntities({ id: 998, kind: tool!.kind === 'building' ? tool!.what : area.site.buildings.find((b) => b.id === p.ignore)!.kind, corner, turn, armoury: false }), ok) : [],
      pieces: 'resort' in p.part ? [resortPiece({ id: p.ignore >= 0 ? p.ignore : area.site.nextId, corner, side, turn }, 'held')] : 'nursery' in p.part ? [nurseryPiece({ corner, turn }, 'held')] : [],
      coat: tool!.kind === 'pen' ? bornCoat('pen' in p.part ? p.part.genes : undefined) : tool!.kind === 'crate' ? r.isle.crates.find((q) => q.key === (tool as { key: number }).key)?.coat : tool!.kind === 'move' ? areaOf(r.isle, tool!.from)?.site.pens.find((q) => q.id === (tool as { id: number }).id)?.coat : undefined,
    })
    // Before he points anywhere the ways are those at its best place: whoever pressed "Build here" at once would never have been offered the two (2026-12-31).
    const waysOver = (here: { readonly corner: number; readonly plates: readonly WayPlate[] } | null): void => {
      waysAt_ = platesHeld(waysAt_, '', [handOn, wanted, area.site.kind, area.site.pens], here && { on: handOn, corner: here.corner, turn }, (at) => (at.on !== handOn ? [] : at.corner === here?.corner ? here.plates : platesAt(actOf(tool!, at.corner, at.turn)!).plates), () => its && { on: handOn, corner: its.corner, turn: its.turn })
      ways = waysAt_?.plates ?? []
    }
    // On the way to the two they say what they said at the place he had it over last, till he presses one.
    const stand = heldAt?.going === true && waysAt_ !== null && waysAt_.seen[1] === wanted
    if (hover === null && !stand) waysOver(null)
    if (hover === null) return done(out ? { ...out, held: { ...stood(0, false), ...('pen' in p.part ? {} : { look: 'whole' as const }) }, off: { x: (off!.x - ((side - 1) >> 1)) * M, z: (off!.y - ((side - 1) >> 1)) * M, side, high: heldM(p.part) } } : {})
    // On the marked ground it stands as it was marked.
    const onGold = gold && goldCells.includes(hover) ? gold : null
    const corner = onGold ? onGold.corner : cornerUnder(fits.corners, side, hover)
    const ownId = p.ignore >= 0 ? p.ignore : area.site.nextId, held_ = tool
    const waysOf = (turns: readonly Turn[]): IsleWay[] => waysAt(r.isle, handOn, ownId, (t) => actOf(held_, corner, t)!, turns, whomOf(held_)?.pen.id)
    // On ground he was led to after so many refusals it stands as it can stand there, however he had turned it.
    if (onGold && (turnsItself || onGold === nearBy?.found)) turn = onGold.turn
    else if (turnsItself) {
      // On the violet ground it turns the way in which whoever has written would have it.
      const asked = seenAt.filter((s) => s.corner === corner).map((s) => s.turn)
      turn = bestWay(waysOf(turns.filter((t) => (asked.length ? asked.includes(t) : fits!.at.get(t)!.includes(corner)))), turn)?.turn ?? turn
    }
    // All the way round or at the back, as he chose or as is usual there (core/frontback/serves.ts).
    const stands = actOf(tool, corner)!, { way, plates } = platesAt(stands), act = way ? servedSo(stands, servedBy(way))! : stands
    if (!stand) waysOver({ corner, plates })
    // Short of the money, the hand still says what the place is worth: a player saves for a place, not for a price.
    const asked = tryAct(r.isle, act), short = !asked.ok && asked.refusal.code === 'cash'
    const t = short ? tryAct({ ...r.isle, cashM: LENT_M }, act) : asked
    const after = t.ok ? areaOf(t.isle, handOn)! : null
    washes.push({ cells: squareCells(corner, side) ?? [], colour: t.ok && !short ? '#ffd23f' : '#ed4034', opacity: t.ok ? 0.4 : 0.55, size: 1 })
    if (nests) washes.push(...nestsLit(nestWashes(nests, after, heldPen(after, squareCells(corner, side) ?? []))))
    // The squares that are in the way: all there are under it, where the one the refusal names is one of them.
    const blocked = !t.ok && 'cell' in t.refusal ? blockedUnder(area, p.part, corner, p.ignore) : [], inWay = !t.ok && 'cell' in t.refusal && blocked.includes(t.refusal.cell)
    if (!t.ok && 'cell' in t.refusal) washes.push({ cells: inWay ? blocked : [t.refusal.cell], colour: '#b3261e', opacity: inWay ? 0.6 : 0.85, size: 1 })
    // The square its guests look from and the one its food comes by, where the player has turned it himself or it cannot stand (breeds-3: "which side is the front?").
    if ('pen' in p.part && (turned || !t.ok)) { const e = endsOf(corner, side, turn); washes.push({ cells: [e.front].filter((c) => c >= 0), colour: '#fffbe6', opacity: 0.95 }, { cells: [e.back].filter((c) => c >= 0), colour: '#7a4a21', opacity: 0.8 })
      // Of the two the one that has no room is red, and not only the whole pen (63 of the strangers' pictures, 2026-12-29).
      if (!t.ok && (t.refusal.code === 'front-blocked' || t.refusal.code === 'back-blocked')) { const { cell } = t.refusal; washes.push({ cells: [e.front, e.back].filter((c) => c >= 0 && (c === cell || isSolid(area.site.kind[c]!) || area.site.terrain[c] === 'ridge' || area.site.terrain[c] === 'water')), colour: '#b3261e', opacity: 0.95, size: 1 }) } }
    // What its rooms would look over.
    if ('resort' in p.part) {
      const looks = lookedAt(after ?? area), over = viewCells({ corner, side, turn })
      // And of that what a window counts, in gold (day-3, D88: a fountain did not count, and nothing said so). A little gold lay over the same all over the zone till 2026-12-31: over pens and paths, where no hotel stands.
      washes.push({ cells: over, colour: '#1fb6e0', opacity: 0.42, size: 1 }, { cells: over.filter((c) => looks(c).length > 0), colour: '#ffb928', opacity: 0.8, size: 1 })
    }
    const drawn = stood(corner, t.ok, way?.way === 'tunnel')
    let three: HandNow['three'] = null, written: readonly GroundTicket[] = []
    if ('lookout' in p.part) {
      const deck = lookoutPiece({ corner, turn })
      const back = amongWashes(deck.root, inWay)
      three = { root: deck.root, dispose: () => { back(); deck.dispose() } }
      washes.push({ cells: fanOf({ corner, turn }).filter((c) => shade?.[c]), colour: '#ffd23f', opacity: 0.42, size: 1 })
    }
    const lines: string[] = [], cuts = t.ok ? cutRows(cutBy(area.site, after!.site, t.laid)) : []
    if (!t.ok) lines.push(`<span class="bad">${handNo(r.isle, act, t.refusal, turnsItself)}</span>`)
    else {
      const read = t.after.areas.find((q) => q.area.id === handOn)!
      const fresh = 'pen' in p.part ? read.site.pens.find((q) => q.pen.id === (p.ignore >= 0 ? p.ignore : area.site.nextId)) : null
      if ('pen' in p.part && fresh) {
        const row = read.pens.find((q) => q.pen === fresh.pen.id)!
        const spot = mid(penEnds(fresh.pen).front)
        const routes = laidRoutes(t.laid, after!.site, [{ at: { ...spot, y: 2.8 }, text: `+${Math.round(t.wanted)}`, stars: true }])
        // A gold line to its mate, a red one to the hunter that sees it.
        const parent = read.brood?.parents.find((q) => q.pen === fresh.pen.id)
        const to = (id: number | null | undefined): { x: number; y: number; z: number }[] => { const o = after!.site.pens.find((q) => q.id === id), c = o ? cellOf(xOf(o.corner) + (sideOf(o) >> 1), yOf(o.corner) + (sideOf(o) >> 1)) : -1; return c < 0 ? [] : [{ ...mid(c), y: 4 }] }
        const placement: Placement = {
          spot: { ...spot, y: 2.8 }, stars: fresh.stars, guests: Math.round(t.wanted), seen: to(parent?.mate), spoils: [...fresh.spoiledBy.map((c) => ({ ...mid(c), y: 3 })), ...to(parent?.hunter)],
          ...routes,
        }
        three = together(overWashes(handPreview(placement, mpp, false)), towersLit(r.isle, area, p.part.pen, after))
        written = ticketsOf(placement)
        // In the hatchery what it is to the nests comes first.
        const shows = tool.kind === 'pen' && p.part.genes ? breed.shows(p.part.pen, p.part.genes) : ''
        const asks_ = askedOf(t.isle)
        lines.push(money2(t), ...(asks_ ? [`<span class="${asks_.good ? 'good' : 'bad'}">${esc(asks_.text)}</span>`] : []), ...(shows ? [shows] : []), ...(read.brood ? penLines(readIsle(r.isle).areas.find((q) => q.area.id === handOn)!, read, fresh.pen.id).map(tipHtml) : []), ...worth(t).slice(0, read.brood ? 2 : 4))
        // What it lacks, and the one thing that would give it: another way round where the player holds it to this one, else other ground.
        const other = turnsItself || fresh.lack === null ? null : bestWay(waysOf(TURNS), turn), reach = FB_SPECIES[fresh.pen.species].reach
        // What is wrong and what mends it are one line, the zoo's own (runView.ts handSays).
        if (fresh.lack === 'bowl') lines.push(`<span class="bad">${other?.fed ? HAND_SAYS.turnFed : HAND_SAYS.hungry}</span>`, ...(!other?.fed && !gold && fits.lit.near.length ? [SAY.toLight] : []))
        if (fresh.lack === 'eye') lines.push(`<span class="bad">${other?.clear ? HAND_SAYS.turnClear : turnsItself ? HAND_SAYS.worksAll : HAND_SAYS.works}</span>`)
        const trains = row.dark ? null : disturbedAt(after!.site, fresh.pen, fresh.lack === 'bowl')
        if (trains) lines.push(`<span class="bad">${esc(HAND_SAYS.trains(trains.months, trains.calm))}</span>`)
        if (row.walk < 0.9) lines.push(`<span class="bad">${ANIMAL_NOTE.walk(1 - row.walk)}</span>`)
        if (row.dark) lines.push('<span class="good">Cannot escape under the net</span>', '<span class="bad">50% fewer guests: under the net</span>')
        if (row.loud) lines.push(`<span class="bad">${ANIMAL_NOTE.loud(row.loud)}</span>`)
        if (row.own === 'coat' || row.own === 'look') lines.push(`<span class="good">${row.own === 'coat' ? 'First of this color here' : 'First with this look here'}: counts as a new kind</span>`)
        else if (row.breed && fresh.nth > 1) lines.push(`<span class="good">${esc(row.breed)} breed: counts as a new kind</span>`)
        // Of the two of a pair nothing is said: they bring more than two others would, and less than two kinds.
        else if (fresh.nth > 1 && row.own !== 'pair') lines.push(`<span class="bad">${Math.round((1 - NOVELTY[Math.min(fresh.nth, NOVELTY.length) - 1]!) * 100)}% fewer guests: ${NTH[fresh.nth] ?? `${fresh.nth}th`} of its kind here</span>`)
        if (row.seenIn > 0) lines.push(`<span class="bad">${esc(LAND.seen(row.seenIn, SEEN_BEFORE[Math.min(row.seenIn, SEEN_BEFORE.length - 1)]!))}</span>`)
        const rated = readIsle(r.isle).areas.find((q) => q.area.id === handOn)!.rating
        if (read.rating < rated && read.rating <= 3) lines.push(`<span class="bad">${SAY.lessSafe(read.rating)}</span>`)
        else if (read.comfort < 0.8) lines.push(`<span class="bad">${Math.round((1 - read.comfort) * 100)}% fewer guests: ${NOT_SAFE_SO(read.rating)}</span>`)
        const was = readIsle(r.isle).areas.find((q) => q.area.id === handOn)!.ride, now = read.ride
        if (now && was && now.saddles > was.saddles) lines.push(`<span class="good">Can carry ${now.saddles - was.saddles} riders a month</span>`)
        else if (heartOf(area).ride && RIDE.saddles[fresh.pen.species] && fresh.keeperSteps > RIDE.reach) lines.push(`<span class="bad">${SAY.farGrooms(fresh.keeperSteps, RIDE.reach)}</span>`)
      } else if ('lookout' in p.part) {
        lines.push(money2(t), ...lookoutLines(read, p.ignore >= 0 ? p.ignore : area.site.nextId), ...worth(t))
      } else if ('nursery' in p.part) {
        const b = read.brood!, was = readIsle(r.isle).areas.find((q) => q.area.id === handOn)!.brood
        lines.push(money2(t), tipHtml(nestsSay(read)))
        if (b.watched !== null && was?.watched !== b.watched) lines.push(`<span class="bad">${whoIs(read, b.watched)} would scare babies of other kinds: guests won’t see them</span>`)
      } else if ('resort' in p.part) {
        const rs = read.resorts.find((q) => q.resort.id === (p.ignore >= 0 ? p.ignore : area.site.nextId))!, asks = r.isle.party, seated = p.ignore < 0 && !short ? seatsToo(r.isle, t) : null
        // Somebody waits for such a window (D317), and this is not it; where it is, `done` says so.
        const not = asks?.kind === 'sees' && seenAt.length && !seenSo(t.isle, asks) ? [`<span class="dim">${esc(PARTY_HAND.not(PARTY_FROM(asks)))}</span>`] : []
        // Whoever has rooms enough is told that, and not of those that would be too loud besides: the two spoke against each other.
        const enough = p.ignore < 0 && t.guests < 3
        const over = windowOver(area, { corner, turn }, turnsItself ? TURNS : [turn], (c, way) => fits!.at.get(way)?.includes(c) === true)
        if (over) washes.push({ cells: squareCells(over.corner, side) ?? [], colour: '#ffb928', opacity: 0.3, size: 1 })
        lines.push(money2(t), ...(seated ? [`<span class="n">${seated}</span>`] : []), ((why) => (why ? `<span class="n bad">${esc(why)}</span>` : `<span class="n good">${rs.rooms} rooms</span>`))(enough ? null : ROOMS_EMPTY_OF(after!, rs)), rs.views.length ? `<span class="good">${VIEW_SAYS(after!, rs)}</span>` : `<span class="bad">${SAY.blindResort}</span>`,
          ...not, ...(over ? [`<span class="good">${WINDOW_OVER(rs.views.length, WINDOWS(area, over).join(', '))}</span>`] : []), ...worth(t).filter((l) => !l.includes('rooms')),
          ...(enough ? [`<span class="bad">${ROOMS_EMPTY(t.after.heldBy, Math.round(t.before.wanted), t.before.rooms)}</span>`] : []))
        if (read.brood) lines.push(...others(readIsle(r.isle).areas.find((q) => q.area.id === handOn)!, read).map(tipHtml))
      } else {
        lines.push(money2(t), ...worth(t, tool.kind === 'building' ? HOLD[tool.what] : 0))
        if (read.brood) lines.push(...others(readIsle(r.isle).areas.find((q) => q.area.id === handOn)!, read).map(tipHtml))
        if (tool.kind === 'building' && tool.what === 'yard') {
          const was = readIsle(r.isle).areas.find((q) => q.area.id === handOn)!.site.pens, whom = whomOf(tool)
          const fed = read.site.pens.filter((q) => q.kept && !was.find((o) => o.pen.id === q.pen.id)?.kept).map((q) => q.pen.name), reach = yardReach(lent(area), lent(after!), p.ignore >= 0 ? p.ignore : area.site.nextId, read.site.pens.filter((q) => !whom || q.pen.id === whom.pen.id))
          lines.push(fed.length && (!whom || fed.includes(whom.pen.name)) ? SAY.feeds(fed) : `<span class="${reach.misses ? 'bad' : 'dim'}">${esc(yardSays(reach))}</span>`)
          washes.push({ cells: reach.all, colour: '#ffb928', opacity: 0.45 }, { cells: reach.grazers, colour: '#ffb928', opacity: 0.26 })
        }
        if (tool.kind === 'building' && tool.what === 'station') {
          const was = readIsle(r.isle).areas.find((q) => q.area.id === handOn)!
          // What makes a place too safe to be a thrill is red before it is paid for (day-3, D93). The guests stand above: the house costs some for its ground too, and safety had been blamed for all of them.
          const over_ = read.comfort < was.comfort && (read.rating > 7 || read.rating < 3)
          lines.push(`<span class="n${over_ ? ' bad' : read.comfort > was.comfort ? ' good' : ''}">${SAFER(was.rating, read.rating)}${over_ ? `: ${GUESTS_LIKE}` : ''}</span>`)
        }
      }
    }
    if (t.ok) lines.splice('resort' in p.part ? 1 : lines.length, 0, ...spoils(t, ownId, 'building' in p.part))
    // Of a pen each way has its own price on the ground.
    const ways_ = t.ok && !('pen' in p.part) ? waysIn(t.laid) : null
    if (ways_) lines.splice(1, 0, `<span class="n">${ways_}</span>`)
    lines.push(...cuts.map((c) => `<span class="bad">${esc(c.text)}</span>`))
    // What a click lays with a house it shows, as with a pen; and what it takes away is marked where it stands (D294, day-6: a yard's lane took the ground its pen was to have, "without a word").
    if (t.ok && !three) {
      const routes = laidRoutes(t.laid, after!.site)
      if (routes.path || routes.lane) { three = overWashes(waysPreview(routes, mpp, false)); written = ticketsOf(routes) }
    }
    // What he builds it for, first of all: how soon guards are there now and then. Two players had paid $10.7M and $9.2M, and nobody had said a word of seconds (2026-12-30).
    const soon = guards && t.ok ? changedBy(r.isle, handOn, after!) : undefined
    if (guards && leaves_.length) {
      // The one he took it for comes first, then the one that goes next, where it helps that one.
      const next = nextOn(r.isle, r.tick), sooner = soon?.filter((c) => c.then < c.now) ?? [], mine = whomOf(tool)?.pen.id, best = sooner.find((c) => c.pen === mine) ?? sooner.find((c) => next?.area === handOn && next.pens.includes(c.pen)) ?? sooner[0], on = hover !== null && area.site.kind[hover] === KIND.pen ? area.site.owner[hover]! : -1, at = leaves_.includes(on) ? on : null, now = at === null ? null : soonIn(r.isle, area, at)
      if (soon) lines.splice(short ? 1 : 0, 0, best ? `<span class="n good">${esc(SAY.sooner(nameOf(handOn, best.pen), best.now, best.then))}</span>` : `<span class="bad">${esc(SAY.noSooner)}</span>`)
      // Over a pen it cannot stand, and he asks how they come to that one now.
      else if (now) lines.unshift(`<span class="n">${esc(SAY.reaches([{ name: nameOf(handOn, at!), seconds: now.seconds }]))}</span>`)
      // The road that truck takes: to the one he points at, or to the one it helps most.
      const to = at ?? best?.pen, way = to === undefined ? [] : firstRoad(r.isle, handOn, after ?? area, to).map((q) => ({ x: q.x, z: q.y }))
      if (way.length > 1) { const road = overWashes(truckRoad(way, mpp)); three = three ? together(three, road) : road }
    }
    if (t.ok) washes.push({ cells: goesFor(area.site, after!.site), colour: '#ed4034', opacity: 0.8, metres: SPOT.metres, size: 1 })
    // Moved aside to the nearest ground that takes it, it says for what.
    const aside = onGold ? null : asideFor(area.site, side, hover, corner, p.ignore)
    if (aside) { washes.push({ cells: aside.cells, colour: '#b3261e', opacity: 0.6, size: 1, under: true }); if (t.ok) lines.push(`<span class="warn">${SAY.aside}</span>`) }
    // Where more goes out than comes in: said before the click that would leave less than a month of that.
    const is = t.ok && !short && t.priceM > 0 ? readIsle(r.isle) : null, lossM = is ? is.costsM - is.takesM : 0
    if (t.ok && lossM >= 0.05 && r.isle.cashM - t.priceM < lossM) lines.splice(1, 0, `<span class="bad">${SAY.billsTake}</span>`)
    if (short && t.ok) lines[0] = `<span class="bad">${handNo(r.isle, act, (asked as Extract<Tried, { ok: false }>).refusal)}</span>`
    done({ act, tried: t, ...(soon ? { soon } : {}), lines: lines.filter((l) => l), bad: !t.ok || short, three, tickets: written, ...(t.ok && digs() ? { digs: { from: area.site, after: after!.site, of: ownId } } : {}), ...('pen' in p.part ? { pen: ownId } : {}), ground: [corner, side, heldM(p.part)], held: { ...drawn, ...('pen' in p.part ? {} : { look: inWay ? 'glass' as const : 'whole' as const }) } })
  }

  /** What he has hung (R400): with nowhere to keep it, it hangs while the page is open. */
  let onWall: readonly Hung[] = start.wall ?? []
  const hangs = (all: readonly Hung[]): boolean => { if (start.onHang && !start.onHang(all)) return false; onWall = all; return true }
  /** The photograph of a day of his own on his wall as well (D325), once he has a wall to look at: once for each, for he may take it down; and one an old game has kept. */
  const wallsOwn = (): void => {
    if (!ownPhoto || ownPhoto.walled || !breed.mayWall() || !hangs([...onWall, { url: ownPhoto.url, says: ownPhoto.says, day: (r.isle.ownDays?.findLast((d) => ownPhoto!.says.startsWith(ownDayIs(r.isle, d)))?.on ?? r.isle.day) + 1 }])) return
    ownPhoto = { ...ownPhoto, walled: true }
    start.onOwnDay?.(ownPhoto)
  }
  wallsOwn()
  /** What some of those who write pay with (R419): the film of that night, and a picture of what he did for them. */
  const film = createFilm(overlay)
  function showFilm(who: number): void {
    const at = standing(r.isle, who), pen = at && middleOf(at.area.id, at.pen.id)
    if (!at || !pen || control || r.escape || seat.on()) return
    photoDown()
    putDown()
    inspect = asked = null
    if (at.area.id !== active || looking) setActive(at.area.id)
    film.show(pen, sideOf(at.pen) * M, at.pen.name, view)
    sound('ui.card', 0.7)
  }
  /** Those not taken yet: the first is, as soon as he is in the area it is of and nothing lies over the island. */
  let prints: readonly { readonly who: readonly number[]; readonly from: string }[] = []
  const takePrint = (): void => {
    const [one, ...rest] = prints, at = one ? one.who.flatMap((w) => standing(r.isle, w) ?? []) : []
    if (!one) return
    if (!at.length) { prints = rest; return }
    if (at[0]!.area.id !== active || looking || view.half > WHOLE_FROM || control || r.escape || seat.on() || film.on() || camera.on()) return
    prints = rest
    const day = r.isle.day + 1, says = PRINT_SAYS(one.from, partyNames(r.isle, one), isleDate(r.isle, r.isle.day)), wall = breed.mayWall()
    const url = photograph(stage, (box) => scene.closeUp(printOf(at.filter((x) => x.area.id === active).map((x) => x.pen)), box), OWN_PRINT)
    if (wall) hangs([...onWall, { url, says, day }])
    post({ key: `print:${r.tick}`, from: one.from, says, image: url })
  }
  const camera = createHisCamera(overlay, {
    take(box) {
      let url = ''
      drawnWhole(() => stage.plainly(() => { url = pictureIn(stage, box, PRINT.wide) }))
      sound('ui.card', 0.8)
      return url
    },
    hang: (url, says) => hangs([...onWall, { url, says, day: r.isle.day + 1 }]),
    // Back to the wall he came from, or to see it hang there; one from the front seat that he throws away leaves him where he was.
    done(hung) { sound(hung ? 'ui.place' : 'ui.click', 0.7); if (hung || !fromSeat) breed.open({ kind: 'book', tab: 'wall' }); fromSeat = false },
  })
  /** What is in the garden's hand, over a place of those who sit by the road; null: it is over none. */
  const byRoadNow = (): ReturnType<typeof roadHand> => (garden.hand.holding() && pointer ? roadHand(r.isle, garden.hand.piece(), scene.groundAt(pointer.x, pointer.y)) : null)
  /** He may walk in his park (R444): after his night, and with nothing going on that wants him here. */
  const mayWalk = (): boolean => hasSeat(r) && r.escape === null && control === null && !ownDay.shows()
  /** The sign: he looks for the place to stand at, or thinks better of it. */
  const walkSign = (): void => {
    if (!mayWalk()) return
    toWalk = !toWalk
    if (toWalk) { putDownAll(); if (lining()) lines.hand().putDown(); inspect = asked = null }
    sound('ui.click', 0.7)
  }
  /** Down to where he has clicked, in whichever area of his that is. */
  const walkTo = (): void => {
    const g = pointer && scene.groundAt(pointer.x, pointer.y), h = g && hoverArea(g)
    if (!g || !h || !areaOf(r.isle, h)) return sound('ui.refuse', 0.6)
    toWalk = false
    setActive(h as HeartId)
    const s = areaSpec(h)
    nights.goes(h as HeartId)
    seat.stand(g.x - s.x, g.z - s.z)
  }
  /** `here`: on the sign over what stands on its marked place; `saidM`: the sum on it. */
  const click = (here = false, saidM: number | null = null): void => {
    if (camera.on()) return
    if (toWalk) return walkTo()
    threatens.close()
    // The press that shuts the window his hand waited for is not the hand's.
    if (left) { inspect = asked = null; return }
    points(!here)
    const c = here && onPlace ? onPlace.at.corner : cellAt(pointer, handOn)
    if (carried) { if (carried.at) { photoTo(carried.at); sound('ui.place') } else sound('ui.click', 0.6); return }
    if (ownDay.isOpen() && view.half <= WHOLE_FROM && !looking && ownDay.click(pointOf(pointer), c)) return
    const forThem = view.half <= WHOLE_FROM && !looking ? byRoadNow() : null
    if (forThem) return void sound(doAct(forThem.act) ? 'ui.place' : 'ui.refuse', 0.8)
    if (garden.hand.holding() && view.half <= WHOLE_FROM) return void (handOut ? sound('ui.refuse') : garden.hand.click(pointOf(pointer, handOn)))
    const thing = pointsAt()
    // A piece of the garden before a sign that is only there because he points into its pen, and with the garden's tray open before all else: a click on a rack was the animal's, twice (2026-12-29).
    if (thing?.is.kind === 'piece' && (furnishes() || signGives(signUnder(pointer!)?.pen.id))) return opensPiece(thing.on, thing.is.id)
    // A sign is its animal's, whatever ground, guest or post of an open ride lies behind it (day-3, D191: two clicks on Tiger's did nothing).
    const signed = pointer && !tool && !looking && garden.hand.holding() === null && !lining() ? signUnder(pointer) : null
    // From far off too it is that one's card, and not the way into its zone (2026-12-31: "a click on DAISY only brought the map nearer").
    if (signed && view.half > WHOLE_FROM) return find(signed.on, signed.pen.id)
    if (signed && signed.on !== active) setActive(signed.on)
    if (signed) { staying = watch = null; inspect = { kind: 'pen', id: signed.pen.id }; asked = null; look(signed.pen.id); if (lines.has(active)) lines.now().close(); sound('ui.card', 0.7); return }
    // One of the ten looks up; for whom nothing is built yet, his window says what might be (R443).
    const one = pointer && !tool && view.half <= WHOLE_FROM && !looking && !r.escape && garden.hand.holding() === null && !lining() ? [...tens].flatMap(([zone, ten]) => { const who = ten.under(pointer!, (x, z, y) => toPage(x, z, y, zone)); return who ? [{ zone, who, ten }] : [] })[0] : undefined
    if (one) {
      const f = one.ten.find(one.who)!
      one.ten.looksUp(one.who)
      six.hush()
      staying = watch = asked = null
      inspect = f.out.piece ? null : { kind: 'folk', who: one.who, zone: one.zone, at: { ...f.out.at, tall: f.tall } }
      if (lines.has(active)) lines.now().close()
      sound('ui.pick', 0.6)
      return
    }
    // One of the six, where he walks or sits: he says what he has to say today (R417).
    const man = pointer && !tool && view.half <= WHOLE_FROM && !looking && !r.escape && garden.hand.holding() === null && !lining() ? six.at(pointer, (x, z, y) => toPage(x, z, y)) : null
    if (man !== null) {
      const by = six.by(man), { site } = areaOf(r.isle, active)!
      six.speaks(man, keeperSays(site.pens.find((p) => (by === null ? p.carer === man : p.id === by))))
      staying = watch = null
      inspect = asked = null
      sound('ui.pick', 0.6)
      return
    }
    if (lining() && handOut && view.half <= WHOLE_FROM) return sound('ui.refuse')
    if (!tool && view.half <= WHOLE_FROM && !looking && lines.has(rideZone()) && lines.hand().pick()) {
      // A post of it stands next door: from now on that zone's tray is the one he goes on with (`followView`), and there its card opens as it is whole.
      if (handOn !== active && ((lining() && !lines.hand().fresh()) || lines.hand().showing())) { const to = handOn; handOn = active; setActive(to); tab = 'rides' }
      return
    }
    if (!tool || view.half > WHOLE_FROM) {
      if (view.half > WHOLE_FROM) { const g = pointer && scene.groundAt(pointer.x, pointer.y); const h = g && hoverArea(g); if (h && !(tool && h !== active && !goesAlong(tool, active, h))) enter(h); else if (handFull()) sound('ui.refuse'); else if (g && r.isle.town && Math.abs(g.x - TOWN.x) < 165 && Math.abs(g.z - TOWN.z) < 110) toTown(); return }
      staying = null
      const print = pointer && keepsakes.find((k) => k.under(pointer!.x, pointer!.y))
      if (print) { print.open(); inspect = asked = null; sound('ui.card', 0.7); return }
      const runs = roamerUnder(pointer)
      if (runs !== null) { asked = null; look(runs); if (lines.has(active)) lines.now().close(); sound('ui.card', 0.7); return }
      const flyer = flyerUnder(pointer)
      if (flyer) { inspect = flyer; asked = null; sound('ui.card', 0.7); return }
      watch = null
      const guest = guestAt()
      if (guest !== null) { asked = { kind: 'guest', ...guest }; inspect = null; sound('ui.click', 0.6); return }
      // What he clicks on the land next door is that zone's, and makes it the one in view; the map stays (2026-12-29).
      const g = pointer && scene.groundAt(pointer.x, pointer.y), on = thing?.on ?? (g && hoverArea(g))
      if (on && on !== active) { setActive(on); movedFor = slid; if (lines.has(active) && lines.hand().pick()) return }
      if (thing?.is.kind === 'piece') return opensPiece(thing.on, thing.is.id)
      if (thing?.is.kind === 'crate') { tab = 'animals'; if (tool?.kind !== 'crate') hold({ kind: 'crate', key: thing.is.id }); return }
      if (thing?.is.kind === 'ride') { tab = 'rides'; lines.now().open(thing.is.id); return }
      const c = cellAt(pointer), owner = c === null ? -1 : areaOf(r.isle, active)?.site.owner[c] ?? -1
      if (!thing && isRide(areaOf(r.isle, active)?.site ?? {}, owner)) { tab = 'rides'; lines.now().open(owner); return }
      if (thing?.is.kind === 'gate') { inspect = null; asked = { kind: 'gate' }; if (lines.has(active)) lines.now().close(); sound('ui.card', 0.7); return }
      inspect = areaOf(r.isle, active) ? windowOf(thing?.is ?? null, c) : null
      if (inspect && 'id' in inspect) lastSet.to({ card: inspect.id })
      asked = null
      if (inspect?.kind === 'pen') look(inspect.id)
      else if (!inspect && c !== null) {
        const site = areaOf(r.isle, active)?.site
        if (site && isPath(site.kind[c]!)) asked = { kind: 'path', cell: c }
        else if (site && isLane(site.kind[c]!)) asked = { kind: 'lane', cell: c }
      } else if (inspect?.kind === 'building' && areaOf(r.isle, active)?.site.buildings.some((b) => b.id === (inspect as { id: number }).id && b.kind === 'visitorCenter')) { inspect = null; asked = { kind: 'gate' } }
      if (inspect || asked) sound('ui.card', 0.7)
      if (inspect && lines.has(active)) lines.now().close()
      return
    }
    // Elsewhere he takes it up again, and nothing is paid for.
    // On another zone's ground as well: there it hung in the old one, and a click did nothing without a word (a player of 2026-12-30).
    if (onPlace && !here && (c === null || offIt(c, onPlace.at) > 0)) { onPlace = null; sound('ui.pick', 0.6); return }
    updateHand()
    // It costs another sum than stood on the button: that one is not paid, and stands there now.
    if (saidM !== null && hand?.tried?.ok && !isSaid(hand.tried.priceM, saidM)) return sound('ui.refuse')
    if (tool.kind === 'loop') {
      // No bubble over the count, which says it already (2026-12-29).
      if (hand?.tried && !hand.tried.ok && hand.tried.refusal.code === 'small') return sound('ui.refuse')
      // The click that brings it home pays for it only where its price has stood beside the hand long enough to be read; else it lies there whole, with the price, and the next one does.
      if (hand?.act && line.at(-1) !== rideGates(areaOf(r.isle, handOn)!)?.home && !(sumStood?.of === hand.key && clock - sumStood.since >= SUM_READ)) { clicksOf.push(line.length); line = [...(hand.act as Extract<AreaAct, { do: 'ride' }>).line!]; hand = null; sound('ui.place', 0.8); return }
      if (hand?.act) { if (doAct(hand.act, line[Math.floor(line.length / 2)])) { sound('build.yard'); line = []; putDown() } return }
      if (hand?.stretch) { if (hand.stretch.length) clicksOf.push(line.length); line = [...line, ...hand.stretch]; hand = null; sound('ui.place', 0.8) } else { const why = handOut ?? hand?.no; if (why) no.say(why); else sound('ui.refuse') }
      return
    }
    if (tool.kind === 'range') return
    if (!hand?.act || c === null) { if (c === null || handOut || tool.kind === 'tower') sound('ui.refuse'); return }
    // Whoever goes by road to where it is set down.
    const opened_ = tool.kind === 'crate' ? r.isle.crates.find((q) => q.key === (tool as { key: number }).key) : undefined
    const crated = opened_ ?? (tool.kind === 'move' && tool.from !== handOn ? { at: tool.from, name: callIt(tool) } : undefined)
    const t = tool, there = handOn, mine = whoIn(r.isle, tool), at = 'corner' in hand.act ? hand.act.corner : hand.act.do === 'site' && 'corner' in hand.act.action ? hand.act.action.corner : c
    const refused = hand.tried && !hand.tried.ok ? hand.tried.refusal : null
    if (!doAct(hand.act, at)) { if (refused && refused.code !== 'cash') refusedHere(c, refused); return }
    refusals = null
    sound(t.kind === 'resort' || t.kind === 'nursery' || t.kind === 'lookout' ? 'build.resort' : t.kind === 'mast' || t.kind === 'tower' ? 'build.tower' : t.kind === 'building' ? (t.what === 'yard' ? 'build.yard' : 'build.station') : t.kind === 'crate' ? 'island.crate' : 'build.pen')
    putDown()
    if (crated?.at && crated.at !== there) say(crated.at, SAY_BROOD.moved(crated.name, inWords(areaName(r.isle, there))), 5)
    if (opened_?.strong && !opened_.fence && areaOf(r.isle, there)?.site.pens.at(-1)?.name === opened_.name) {
      const pen = areaOf(r.isle, there)!.site.pens.at(-1)!, area = there, text = SAY.wantsFence(opened_.name, fenceM('electric'))
      // For as long as it is so, and once for each: it was said three times of one whose fence had been bought meanwhile (day-5, D214).
      if (once(`fence:${opened_.name}`, null, () => (areaOf(r.isle, area)?.site.pens.find((p) => p.id === pen.id)?.fence === 'wire' ? text : null), 11)) leads(text, () => find(area, pen.id))
    } else if (opened_?.casts?.length) once('itsStatue', null, SAY.itsStatue(opened_.name), 9)
    // Of two that both move for each other the second follows at once, to be set down where the two breed.
    if ('then' in t && t.then === 'tower') { tab = 'build'; hold({ kind: 'tower' }) }
    const next = 'then' in t && typeof t.then === 'number' ? ownedBy(r.isle, t.then) : undefined
    if (next && mine !== undefined) toHand(next, { by: mine })
    // While we unpack the next crate comes into the hand by itself; later nobody asked for it (breeds-2).
    if (t.kind === 'crate' && r.isle.crates.length && r.isle.day === 0) tool = { kind: 'crate', key: r.isle.crates[0]!.key }
    // A net is let out mast by mast.
    if (t.kind === 'mast') { tool = t; handOn = there }
  }
  /** Since when the price of what a click would pay for stands beside the hand as it is; and how long is time enough to read it, seconds. */
  let sumStood: { readonly of: string; readonly since: number } | null = null
  const SUM_READ = 0.6
  let struck_: { readonly key: string; readonly areas: Isle['areas']; readonly at: ReturnType<Drawing> } | null = null
  /** What is drawn there; asked again once the pointer, the view or the island is another. */
  const drawnThere: Drawing = (id) => {
    const key = [id, pointer!.x, pointer!.y, view.x, view.z, view.half].join()
    if (struck_?.key !== key || struck_.areas !== r.isle.areas) struck_ = { key, areas: r.isle.areas, at: scene.struck(id, pointer!.x, pointer!.y) }
    return struck_.at
  }
  /** What stands under the pointer in the picture, in the zone in view or beside it (underPointer.ts); null with something in his hand. With the garden's tray open its pieces come before what stands before them. */
  const pointsAt = (): Pointed | null => {
    const g = pointer && !tool && !carried && view.half <= WHOLE_FROM && !looking && garden.hand.holding() === null && !lining() ? scene.groundAt(pointer.x, pointer.y) : null
    if (!g) return null
    const { areas, crates } = r.isle, drawn = (id: HeartId): Drawn[] => { const at = scene.stageOf(id); return at ? areaOf(r.isle, id)!.site.pens.flatMap((p) => { const b = at.animalAt(p.id); return b ? [{ pen: p.id, x: b.x, z: b.z, long: b.long, tall: b.tall }] : [] }) : [] }
    return (furnishes() ? standsUnder(areas, g, drawn, crates, true) : null) ?? standsUnder(areas, g, drawn, crates, false, drawnThere, (2 * view.half) / Math.max(1, innerHeight))
  }
  /** This pen's sign hangs there only for as long as he points at the pen (bar/boards.ts). */
  const signGives = (pen: number | undefined): boolean => pen === undefined || quietPens(areaOf(r.isle, active)!.site, view.half, [inspect?.kind === 'pen' ? inspect.id : null]).some((p) => p.id === pen)
  const opensPiece = (on: HeartId, id: number): void => {
    if (on !== active) { setActive(on); movedFor = slid }
    inspect = asked = staying = watch = null
    if (lines.has(active)) lines.now().close()
    garden.hand.open(id)
    sound('ui.click', 0.6)
  }
  /** The window that opens for what he clicked: what stood there in the picture, or lies on this square of the zone in view. */
  const windowOf = (is: Pointed['is'] | null, c: number | null): Inspect | null => {
    const area = areaOf(r.isle, active)!
    if (is?.kind === 'nursery' && is.id === area.nursery?.id) return pick(area.nursery.corner)
    return is === null ? (c === null ? null : pick(c) ?? houseOn(area, c) ?? (byTrail(area.ride, pointOf(pointer)) && !isPath(area.site.kind[c]!) ? { kind: 'loop' } : null)) : is.kind === 'piece' || is.kind === 'crate' || is.kind === 'gate' || is.kind === 'ride' ? null : is
  }
  const HALLS: ReadonlySet<string> = new Set(OF_THE_HALL)
  const pick = (c: number): Inspect | null => {
    const area = areaOf(r.isle, active)
    if (!area) return null
    const id = area.site.owner[c]!
    if (area.ride?.includes(c)) return { kind: 'loop' }
    if (area.sky?.masts.includes(c)) return { kind: 'mast', id: c }
    if (area.sky?.lookouts.some((l) => l.id === id)) return { kind: 'lookout', id }
    if (area.nursery?.id === id) return { kind: 'nursery', id }
    if (area.site.pens.some((p) => p.id === id)) return { kind: 'pen', id }
    if (emptyOf(area.site, id)) return { kind: 'empty', id }
    // Its platform is its pen's too.
    const seen = area.site.pens.find((p) => penEnds(p).front === c)
    if (seen) return { kind: 'pen', id: seen.id }
    if (area.ranges.some((r) => r.id === id)) return { kind: 'range', id }
    const rs = area.resorts.find((q) => squareCells(q.corner, q.side)?.includes(c))
    if (rs) return { kind: 'resort', id: rs.id }
    if (area.site.buildings.some((b) => b.id === id)) return { kind: 'building', id }
    // The glass house, the halls with the nests, the yard and the silo are one house, with one window.
    if (area.brood && heartOf(area).pieces.some((q) => HALLS.has(q.what) && xOf(c) >= q.x && xOf(c) < q.x + q.w && yOf(c) >= q.y && yOf(c) < q.y + q.d)) return { kind: 'nursery', id: 0 }
    return null
  }
  /** The pteranodon under the pointer: near enough on the page, the nearest of them. */
  const flyerUnder = (p: { x: number; y: number } | null): Inspect | null => {
    if (!p) return null
    const s = areaSpec(active), reach = Math.max(16, Math.min(46, (9 * innerHeight) / (2 * view.half)))
    let best: Inspect | null = null, far = reach
    for (const f of scene.stageOf(active)?.flyers() ?? []) { const q = scene.toScreen(s.x + f.x, s.z + f.z, f.y), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < far) { far = d; best = { kind: 'flyer', id: f.id } } }
    return best
  }
  /** Whoever has a name and runs loose under the pointer (R425), by its number: any of its body will do. */
  const roamerUnder = (p: { x: number; y: number } | null): number | null => {
    const s = areaSpec(active), perM = innerHeight / (2 * view.half)
    let best: number | null = null, far = 1
    for (const [id, a] of p ? scene.stageOf(active)?.roaming() ?? [] : []) { const q = scene.toScreen(s.x + a.x, s.z + a.z, a.tall * 0.5), d = Math.hypot(q.x - p!.x, q.y - p!.y) / Math.max(13, a.long * 0.5 * perM); if (d < far) { far = d; best = id } }
    return best
  }
  const hoverArea = (g: { x: number; z: number }): HeartId | null => areaUnder(r.isle, g)?.id ?? null

  // ---------------------------------------------------------------- the pointer, the wheel, the keys
  let press: { x: number; y: number; moved: boolean; grab: { x: number; z: number } | null; view: IslandView; button: number; /** The map was still on its way (D379). */ early: boolean } | null = null
  const keys = new Set<string>(), tapped = new Set<string>()
  /** The press has taken up a post of a gondola, or its cable. */
  let drags = false
  /** Or a piece of the garden, whose tray is open. */
  let pulls = false
  /** Or the end of the riding trail in his hand; and it has drawn some of it since. */
  let trails = false, trailed = false
  /** A pull that something else broke into goes on with the button up. */
  let goesOn = false
  const endsPull = (): void => { if (goesOn) { goesOn = pulls = drags = trails = false; press = null } }
  const isWhole = (): boolean => view.half > WHOLE_FROM
  const trailUnder = (): boolean => { const c = tool?.kind === 'loop' && !isWhole() && !handOut ? cellAt(pointer, handOn) : null; return c !== null && holdsEnd(areaOf(r.isle, handOn)!, line, c) }
  /** The end of the trail goes along with the pointer; the right button takes back what one pull has drawn. */
  const pullTrail = (): void => {
    const c = cellAt(pointer, handOn), next = c === null ? line : ridePulled(areaOf(r.isle, handOn)!, line, c)
    if (next === line) return
    if (!trailed) clicksOf.push(line.length)
    trailed = true
    line = [...next]
    while (clicksOf.length > 1 && clicksOf.at(-1)! >= line.length) clicksOf.pop()
    hand = null
  }
  const clampView = (v: IslandView): IslandView => { const most = wholeIsle().half; return { ...scene.ashore(v.x, v.z), half: Math.max(NEAREST, Math.min(most, v.half)) } }
  const zoom = (by: number, at: { x: number; y: number }): void => {
    movedFor = -1
    glide = null
    ownDay.letGo()
    const g = scene.groundAt(at.x, at.y) ?? { x: view.x, z: view.z }
    const most = wholeIsle()
    const half = Math.max(NEAREST, Math.min(most.half, view.half * by)), k = half / view.half
    // Coming back up, the island settles into the middle of the window.
    const settle = by > 1 && half > WHOLE_FROM ? Math.min(1, (half - WHOLE_FROM) / (most.half - WHOLE_FROM)) : 0
    const v = { x: g.x + (view.x - g.x) * k, z: g.z + (view.z - g.z) * k, half }
    view = clampView({ x: v.x + (most.x - v.x) * settle, z: v.z + (most.z - v.z) * settle, half })
    // The next notch may come before this one is drawn: the ground under the pointer is then asked of the view as it is now, or the view slides away from it.
    scene.look(view)
    movesView()
  }
  /** The pointer on the page, over the land or a panel; `pointer` is over the land alone. */
  let mouse: { readonly x: number; readonly y: number } | null = null
  const onMouse = (e: PointerEvent): void => { mouse = { x: e.clientX, y: e.clientY } }
  const onDown = (e: PointerEvent): void => {
    if (film.on()) return film.end()
    if (e.button === 2 || control || left?.out || seat.on()) return
    canvas.setPointerCapture(e.pointerId)
    pointer = { x: e.clientX, y: e.clientY }
    if (goesOn && e.button === 0) { goesOn = false; return }
    if (land.on() && e.button === 0) { glide = null; paints = true; land.press(scene.groundAt(e.clientX, e.clientY)); return }
    // A finger is over no ground before it is down.
    points(e.button === 0)
    press = { x: e.clientX, y: e.clientY, moved: false, grab: scene.groundAt(e.clientX, e.clientY), view, button: e.button, early: onItsWay(view, glide?.to ?? null, glide?.between) }
    // What he sets down goes where he sees it as he presses.
    if (glide && !press.early && e.button === 0 && handFull()) glide = null
    if (left) return
    if (tool?.kind === 'range' && e.button === 0 && from === null && !press.early && !handOut && !isWhole()) from = cellAt(pointer, handOn)
    trails = e.button === 0 && !press.early && trailUnder()
    trailed = false
    const pulled = e.button === 0 && !press.early && !toWalk && furnishes() ? pointsAt() : null
    if (pulled?.is.kind === 'piece' && pulled.on !== active) { setActive(pulled.on); movedFor = slid }
    pulls = pulled?.is.kind === 'piece' && garden.hand.pulls(pointOf(pointer))
    drags = !pulls && e.button === 0 && !press.early && !tool && !garden.hand.holding() && !looking && view.half <= WHOLE_FROM && lines.has(rideZone()) && lines.hand().draws()
  }
  const onMove = (e: PointerEvent): void => {
    if (seat.on()) return
    pointer = { x: e.clientX, y: e.clientY }
    if (left?.out) return
    if (land.on()) { const g = scene.groundAt(e.clientX, e.clientY); if (paints) return land.drag(g); land.over(g) }
    if (!press) return
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) press.moved = true
    const plants = !left && garden.hand.draws() && press.button === 0 && !isWhole(), draws = plants || drags || pulls || trails || (!left && tool?.kind === 'range' && press.button === 0 && !isWhole())
    if (trails && press.moved) pullTrail()
    if (pulls && press.moved) { inspect = asked = null; garden.hand.drawn(pointOf(pointer, handOn), false) }
    if (drags && press.moved) lines.hand().drawn(false)
    if (plants && press.moved && !handOut) garden.hand.drawn(pointOf(pointer, handOn), false, pointOf(press, handOn))
    if (press.moved && press.grab && !draws) {
      const g = scene.groundAt(e.clientX, e.clientY)
      if (g) { slid++; glide = null; staying = beside = null; ownDay.letGo(); view = clampView({ ...view, x: view.x + press.grab.x - g.x, z: view.z + press.grab.z - g.z }); scene.look(view); movesView() }
    }
  }
  const onUp = (e: PointerEvent): void => {
    if (e.button === 0) paints = false
    if (left?.out) return
    if (!press || e.button !== press.button) return
    const p = press
    press = null
    pointer = { x: e.clientX, y: e.clientY }
    if (left) { if (!p.moved && p.button === 0) click(); return }
    // What he pressed on is not where it was: nothing in his hand is set down by it.
    if (p.early && p.button === 0 && handFull() && view.half <= WHOLE_FROM && (!p.moved || garden.hand.draws() || tool?.kind === 'range')) return no.say(ON_ITS_WAY)
    if (pulls) { pulls = false; if (p.moved) { points(); if (handOut) sound('ui.refuse'); return garden.hand.drawn(handOut ? null : pointOf(pointer, handOn), true) } }
    if (trails) {
      trails = false
      if (p.moved) {
        pullTrail()
        // Let go at the arch home it is laid, as by a click there; where it cannot be yet its end is before the arch again, to be pulled on.
        if (line.at(-1) !== rideGates(areaOf(r.isle, handOn)!)!.home) return sound('ui.place', 0.8)
        click()
        if (tool?.kind === 'loop' && line.length > 1) { line = line.slice(0, -1); hand = null }
        return
      }
    }
    if (garden.hand.draws() && p.button === 0 && p.moved && !isWhole()) return handOut ? sound('ui.refuse') : garden.hand.drawn(pointOf(pointer, handOn), true, pointOf(p, handOn))
    if (drags) { drags = false; if (p.moved) return lines.hand().drawn(true) }
    if (tool?.kind === 'range' && p.button === 0 && (from !== null || !isWhole())) {
      // A drag fences from where it began to where it is let go; a click sets the first corner and the next click the other.
      if (from === null && handOut) return sound('ui.refuse')
      const c = cellAt(pointer, handOn)
      if (!p.moved && from === c && !said.has('corner')) { said.add('corner'); return }
      if (p.moved || from !== c) {
        updateHand()
        const t = tool
        if (hand?.act && doAct(hand.act, c ?? undefined)) { sound('ui.place'); if (t.id === null || t.give) putDown() }
        from = null
        said.delete('corner')
      }
      return
    }
    if (!p.moved && p.button === 0) click()
  }
  const onWheel = (e: WheelEvent): void => {
    e.preventDefault()
    if (control || seat.on()) return
    staying = null
    if (watch !== null && e.deltaY > 0) watch = null
    const px = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY
    zoom(ZOOM ** Math.max(-3, Math.min(3, px / 90)), { x: e.clientX, y: e.clientY })
  }
  const onContext = (e: MouseEvent): void => {
    e.preventDefault()
    if (control || left?.out || seat.on()) return
    if (left) { threatens.close(); inspect = asked = null; return }
    endsPull()
    if (tool?.kind === 'loop' && line.length > 1) { line = line.slice(0, Math.max(1, clicksOf.pop() ?? line.length - 6)); hand = null; sound('ui.turn', 0.6); return }
    if (from !== null) { from = null; return }
    const back = wayBack()
    if (garden.hand.putDown()) return back()
    if (lining() && lines.hand().back()) return void (lining() || back())
    if (tool) { putAway(); back() }
    else inspect = asked = null
  }
  const onKey = (e: KeyboardEvent): void => {
    if (film.on()) return film.end()
    // With the window it belongs to, or the card he went to from it: it stayed over the sign he pressed next (e 52 of the fourth jobs, 2026-12-30).
    if (e.code === 'Escape') ui.account(false)
    if (camera.on() && (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); if (e.code === 'Escape') camera.shut(); else camera.press(); return }
    // On the control screen the numbers are its cards' (control/controlScreen.ts).
    if (e.target instanceof HTMLInputElement || control || r.escape) return
    if (seat.on()) return seat.key(e)
    if (e.code === 'Escape' && toWalk) { toWalk = false; return }
    if (e.code === 'Escape' && threatens.isOpen()) { threatens.close(); return }
    keys.add(e.code)
    if (e.repeat) return
    tapped.add(e.code)
    if (e.code === 'KeyR' && !left && !(lines.has(rideZone()) && lines.hand().turn())) garden.hand.holding() ? garden.hand.turn() : tool ? turnHand() : turnsNow() && setAgain('turn')
    if (e.code === 'KeyT' && tool && !left) setWay()
    if (e.code === 'KeyZ') undo()
    if (e.code === 'KeyV' && anyTunnel() && !seat.on()) hudDoes.tunnels!()
    if (e.code === 'KeyN' && isWhole() && !seat.on()) hudDoes.names!()
    if (e.code === 'Escape' && (photoDown() || keepsakes.some((k) => k.close()))) return
    if (e.code === 'Escape' && ownDay.puts()) return
    if (e.code === 'Escape' && land.on()) return land.back()
    if (e.code === 'Escape' && looking === 'town') { looking = null; glideTo(wholeIsle()); return }
    if (e.code === 'Escape' && breed.isOpen()) { breed.open(null); return }
    if (e.code === 'Escape' && left) { inspect = asked = staying = null; return }
    if (e.code === 'Escape') endsPull()
    // What is in the hand goes first, whatever is open: a click meant for the card had set an animal down in a corner, $6.3M (day-4, D136). A loop goes with all that was drawn of it.
    if (e.code === 'Escape' && tool) { if (tool.kind === 'loop') { line = []; clicksOf.length = 0 } const back = wayBack(); putAway(); back(); return }
    const back = wayBack()
    if (e.code === 'Escape' && garden.hand.putDown()) return back()
    if (e.code === 'Escape' && lines.has(rideZone()) && (lines.hand().steps() || lines.hand().putDown() || lines.now().showing())) { lines.now().close(); return back() }
    if (e.code === 'Escape' && !garden.hand.putDown()) { watch = null; if (staying !== null) { staying = null; before = null } else if (tool || inspect || asked) { putDown(); inspect = asked = null } else if (tunnelView.on()) hudDoes.tunnels!() }
    if (e.code === 'Space') { e.preventDefault(); pause() }
    if (e.code === 'Digit3' && ((speed === 2 && !paused) || passing)) hudDoes.pass()
    else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') setSpeed(Number(e.code.at(-1)) - 1)
    if (e.code === 'Home') { e.preventDefault(); staying = null; view.half > WHOLE_FROM ? enter(active) : glideTo(wholeIsle()) }
    if (e.code === 'Equal') zoom(1 / ZOOM, { x: innerWidth / 2, y: innerHeight / 2 })
    if (e.code === 'Minus') zoom(ZOOM, { x: innerWidth / 2, y: innerHeight / 2 })
  }
  const onKeyUp = (e: KeyboardEvent): void => { keys.delete(e.code); seat.released(e) }
  const onLeave = (): void => { if (!press) pointer = null }
  for (const kind of ['pointermove', 'pointerdown'] as const) window.addEventListener(kind, onMouse, { capture: true })
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointerleave', onLeave)
  canvas.addEventListener('wheel', onWheel, { passive: false })
  wheelThrough(overlay, canvas)
  canvas.addEventListener('contextmenu', onContext)
  // With something in his hand it is a step back wherever it falls: on a sign or a plate over the ground nobody had heard it.
  const onContextOver = (e: MouseEvent): void => { if (handFull() && !(e.target instanceof HTMLInputElement)) onContext(e) }
  overlay.addEventListener('contextmenu', onContextOver)
  window.addEventListener('keydown', onKey)
  const stopDulling = dullClicks(() => r.escape !== null && !control && !start.headless, () => sound('ui.refuse', 0.35), (e) => { if (!r.escape || !meansIt(e, outAt())) return false; hurried = true; sound('ui.click', 0.7); return true })
  window.addEventListener('keyup', onKeyUp)

  /** The area whose ground is in the middle of the view, once the view is down among them. */
  const followView = (): void => {
    if (view.half > WHOLE_FROM) looked('area')
    if (glide || view.half > WHOLE_FROM || staying !== null || beside !== null || seat.on()) return
    // Not where the page moved it, till he moves it himself: the middle lay over the next zone then, whose turn it was. The card of a coaster shut before he could sell it, and he who shut it
    // himself had the trays of the zone next door (2026-12-28).
    if (movedFor === slid) return
    // Nor with anything in his hand, wherever he looks meanwhile: it goes down on any land of his (`points`), and its tray stays. A ride he had begun went back to its shelf as he moved the map toward the fence.
    // As its last station is set its card opens, and the middle may lie over the next zone by then: it stays open till he moves the map again, or it would be shut before he can pay.
    if (!looking && (tool || garden.hand.holding() || lining())) { if (lining() && !lines.hand().fresh()) movedFor = slid; return }
    const h = hoverArea({ x: view.x, z: view.z })
    if (h && (h !== active || looking)) setActive(h)
    else if (looking === 'town' && Math.hypot(view.x - TOWN.x, view.z - TOWN.z) > 420) looking = null
  }

  // ---------------------------------------------------------------- what is clicked says something
  /** The guest under the pointer in the area in view, or null. */
  const guestAt = (): { readonly id: number; readonly slot?: number } | null => {
    const run = walkOf(r, active), folk = people.get(active)
    if (!pointer || view.half > 330 || !run || !folk) return null
    let best: ReturnType<typeof guestAt> = null, near = GUEST_PICK
    const off = (p: { readonly x: number; readonly z: number }): number => { const at = toPage(p.x, p.z, 2); return at ? Math.hypot(at.x - pointer!.x, at.y - pointer!.y) : Infinity }
    for (const p of folk.at()) { const d = off(p); if (d < near) { near = d; best = { id: p.party.id } } }
    for (const p of folk.others()) { const d = off(p); if (d < near) { const says = speaksFor(run, p.pen, p.slot); if (says) { near = d; best = { id: says.id, slot: p.slot } } } }
    return best
  }
  const saidNow = (): { says: Says; at: { x: number; z: number; y?: number } } | null => {
    const run = walkOf(r, active)
    if (!asked || !run || view.half > WHOLE_FROM) return null
    if (asked.kind === 'guest') {
      const { id, slot } = asked, folk = people.get(active), p = folk?.at().find((x) => x.party.id === id), on = p && boundFor(r.walks, p.party), at = slot === undefined ? p : folk?.others().find((o) => o.slot === slot)
      return p && at ? { says: on ? { icon: 'walk', text: LAND.onTo(inWords(areaName(r.isle, on))) } : guestSays(run, p.party), at: { x: at.x, z: at.z, y: 5 } } : null
    }
    if (asked.kind === 'gate') {
      const b = buildingsOf(run.park, 'visitorCenter')[0]!
      return { says: gateSays(run), at: { x: (xOf(b.corner) + 1) * M, z: (yOf(b.corner) + 1) * M, y: 14 } }
    }
    if (asked.kind === 'lane') return null
    const s = pathSays(run, asked.cell)
    return s ? { says: s, at: mid(asked.cell) } : null
  }

  /** The zones alive beside the one in view, as they were drawn last. */
  let livesBeside: readonly HeartId[] = []
  /** The pen whose sign, its name's or its tower's, is under a place of the page, and its zone. */
  const signUnder = (p: { readonly x: number; readonly y: number }): { readonly pen: FbPen; readonly tower: boolean; /** On what it lacks, at the board's right end. */ readonly badge: boolean; readonly on: HeartId } | null => {
    // Those of the zones beside it too: the eye by a name over the line said nothing, and its press was the ground's (player c of 2026-12-30).
    const hit = [active, ...livesBeside].flatMap((id) => { const area = areaOf(r.isle, id), board = area && scene.boards(id).find((b) => p.x >= b.left && p.x <= b.left + b.width && p.y >= b.top && p.y <= b.top + b.height); return area && board ? [{ id, area, board }] : [] })[0]
    if (!hit) return null
    const { id, area, board } = hit, s = areaSpec(id), off = (pen: FbPen): number => { const f = mid(Math.max(0, penEnds(pen).front)); return Math.hypot(f.x + s.x - board.x, f.z + s.z - board.z) }
    const [pen] = [...area.site.pens].sort((a, b) => off(a) - off(b))
    return pen ? { pen, tower: board.asset === 'platform.tower', badge: p.x > board.left + board.width - BADGE * board.height, on: id } : null
  }
  /** Told to move only where a move helps (tools/areas/views.ts): on its card and at every other sign of it. */
  const ifItHelps = (v: AnimalView, area: HeartId): AnimalView => movedIf(v, (spares) => movesClear(r.isle, area, v.pen, spares))
  /** Where a gondola's station spares a pen's guests the walk; null where none does. Kept for as long as nothing is built there. */
  const lineFor = (area: HeartId, id: number): StationSpot | null => {
    const of = readIsle(r.isle).areas.find((a) => a.area.id === area)
    if (!of) return null
    const known = farBy.get(of.area.site) ?? new Map<number, StationSpot | null>()
    farBy.set(of.area.site, known)
    if (!known.has(id)) known.set(id, tooFarFor(of.pens.find((p) => p.pen === id)?.walk ?? 1) ? lineSpares(richOf(lent(of.area)), id, homesOf(of.area)) : null)
    return known.get(id)!
  }
  /** Of pens that are too far to walk to, first those a gondola spares it, then those that other ground does; no others. One is worked out a picture. */
  const farHelped = (to: readonly string[]): readonly string[] | undefined => {
    const lines: string[] = [], moves: string[] = []
    let busy = false
    for (const at of to) {
      const { area, id } = goesFrom(at), site = areaOf(r.isle, area)?.site
      if (!site) continue
      if (!farBy.get(site)?.has(id)) { if (farLooked) continue; farLooked = true }
      if (lineFor(area, id)) lines.push(at)
      else if (!busy) { const is = movesClear(r.isle, area, id, 'walk'); if (is) moves.push(at); busy = is === null }
    }
    return lines.length + moves.length ? [...lines, ...moves] : undefined
  }
  const farBy = new WeakMap<Area['site'], Map<number, StationSpot | null>>()
  let farLooked = false
  /** "Too noisy: 3 pens" leads to one that other ground spares that, as soon as it is known of one: it led to the noisiest, whose card had nothing to press (2027-01-01). */
  const helpedFirst = (row: Short): Short => {
    if (row.key === 'far' && row.to) return ((to) => ({ ...row, to, ...(to?.[0] && ((g) => lineFor(g.area, g.id))(goesFrom(to[0])) ? { priceM: LEAST_LINE_M, from: true as const, ...(LEAST_LINE_M > r.isle.cashM + 1e-9 ? { dear: true as const } : {}) } : {}) }))(farHelped(row.to))
    if (row.key !== 'loud' || !row.to) return row
    // And is no button where no ground spares any of them: "Too noisy: Greta" led to a card with nothing to press (2027-01-02).
    const to: string[] = []
    for (const t of row.to) { const { area, id } = goesFrom(t), is = movesClear(r.isle, area, id, 'loud'); if (is === null) break; if (is) to.push(t) }
    return { ...row, to: to.length ? to : undefined }
  }
  /** Why a pen has not three stars, in the words of its card. */
  let lessOf: { readonly areas: Isle['areas']; readonly by: Map<string, AnimalView | null> } | null = null
  const whyLess = (area: HeartId, pen: number): Reason | null => {
    if (lessOf?.areas !== r.isle.areas) lessOf = { areas: r.isle.areas, by: new Map() }
    const key = `${area}:${pen}`
    if (!lessOf.by.has(key)) lessOf.by.set(key, animalOf(r, area, pen, null))
    const v = lessOf.by.get(key)
    return v ? whyStars(ifItHelps(v, area)) : null
  }
  /** What a picture under the pointer means, as in the zoo (R283): a thought over a head, what a pen's sign lacks, a tower that earns less than it could. */
  const pointedAt = (): string | null => {
    const area = areaOf(r.isle, active), p = pointer
    if (!p || !area || tool || press || view.half > WHOLE_FROM || looking) return null
    const sign = lines.has(active) && !lining() ? lines.now().saysAt(p.x, p.y) : null
    if (sign) return sign
    const thought = over_.thoughtAt(p.x, p.y)
    if (thought) return thoughtSays({ park: area.site }, thought.thought, thought)
    const board = signUnder(p)
    if (!board) return null
    const { pen, on } = board, read = readIsle(r.isle).areas.find((a) => a.area.id === on)!.site, tower = board.tower ? read.towers.find((t) => t.pen === pen.id) : undefined
    if (tower) return tower.shared || tower.tag === null ? towerCard(areaOf(r.isle, on)!.site, pen.id).sees ?? '' : TOWER_WORDS.sign(pen.name, tower.tag)
    // The line of its card, word for word (c48, e45 of the fifteen jobs, 2026-12-29: "turn or move the pen" here and "put a hedge between" there, at once).
    return read.pens.find((q) => q.pen.id === pen.id)!.stars < 3 ? whyLess(on, pen.id)?.text ?? null : null
  }

  // ---------------------------------------------------------------- the frame
  const three = new Group()
  handRoot.add(three)
  /** The first station of a new ride over a zone next door that is only a picture from this high: it is drawn by itself there. */
  const farRide = new Group()
  handRoot.add(farRide)
  let threeShown: Object3D | null = null
  /** A clicked pen whose guests see lanes or yards: each of them crossed out on the ground, as the hand shows it (R270). */
  let crossed: { readonly key: string; readonly made: { readonly root: Object3D; dispose(): void } | null } = { key: '', made: null }
  const worksSeen = (pen: number): readonly number[] => { const p = readIsle(r.isle).areas.find((a) => a.area.id === active)?.site.pens.find((q) => q.pen.id === pen); return p?.lack === 'eye' ? p.spoiledBy : [] }
  const crossesOf = (i: Inspect | null): Object3D | null => {
    const p = i?.kind === 'pen' ? readIsle(r.isle).areas.find((a) => a.area.id === active)?.site.pens.find((q) => q.pen.id === i.id) : undefined
    const mpp = (2 * view.half) / Math.max(1, innerHeight), key = p && p.lack === 'eye' && p.spoiledBy.length ? `${p.pen.id}:${p.pen.corner}:${p.pen.turn}:${p.spoiledBy.join()}:${mpp.toFixed(2)}` : ''
    if (key !== crossed.key) {
      crossed.made?.dispose()
      crossed = { key, made: key ? viewCrosses({ ...mid(penEnds(p!.pen).front), y: 2.8 }, p!.spoiledBy.map((c) => ({ ...mid(c), y: 3 })), mpp) : null }
    }
    return crossed.made?.root ?? null
  }
  const quiet = createQuiet()
  let opened = false
  /** Seconds of the first speed from the nearest landing of a plane, or null while none is about. */
  const flight = (): number | null => {
    const t = ofMonth(r.tick) + Math.min(1, owed)
    // The one that brought us stands on the strip at the beginning.
    const lands = [...(r.isle.day === 0 && fresh_ ? [-30] : []), ...ISLE_MONTH.planes.map(months)]
    for (const at of lands) { const s = (t - at) / RUN_CLOCK.ticksASecond; if (s > -PLANE.comes && s < PLANE.goes) return s }
    return null
  }

  /** Whether the island stood at the last frame. */
  let stands: boolean | null = null
  const step = (passed: number): void => {
    // Under the title or a page nothing goes on: the picture stands.
    const seconds = isStopped() ? 0 : passed
    const still = paused || isStopped()
    if (stands !== still) { stands = still; start.onSoon?.(r, still) }
    // While he walks there by night the island stands, and nothing of it is drawn.
    if (!seat.on() || seat.rises()) nights.up()
    if (!seat.on()) nights.looks(toWalk ? active : null)
    if (nights.frame(seconds)) return
    clock += seconds
    if (control && control.frame(seconds) === 'closed') {
      control.dispose()
      control = null
      comesBack()
    }
    if (control && !control.holds()) {
      // The island behind it stands and is not drawn: its picture is made again as the chair begins to turn back. How quick that is says nothing of the island.
      evenly.interrupt()
      stage.render()
      return control.rendered()
    }
    if (!opened) {
      opened = true
      scene.look(view)
      if (fresh_ || night) glide = { from: view, to: overZone('landing'), t: -0.9, seconds: 2.4 }
    }
    // The first letter comes when one of his own has its place, and not over the ground while another is being set down.
    if (alone) {
      if (firstSet === null && !onlyThey(r.isle)) firstSet = clock
      if (clock > ARRIVAL.waits || (firstSet !== null && !tool && clock > firstSet + ARRIVAL.after)) { alone = false; letterUp() }
    }
    const ran = runClock(seconds), life = ran > 0 && seat.afoot() ? seconds : ran
    if (done && (done.tick !== r.tick || done.isle !== r.isle)) { backFor -= seconds; done = goneOn(done, r.isle, r.tick) }
    news()
    draw(seconds, life, ran)
    giveEscape()
  }

  /** `life`: seconds of what lives; `ran`: of the island's clock, by which the people go where the rules have them. The same but while he is on his feet (R444). */
  const draw = (seconds: number, life: number, ran: number): void => {
    goesOver()
    const filmed = film.view(seconds), along = filmed ?? ownDay.goes(seconds)
    if (along) { view = along; glide = null; staying = beside = null; watch = null }
    else if (glide) {
      glide.t = Math.min(1, glide.t + seconds / glide.seconds)
      const k = Math.max(0, glide.t), e = k * k * (3 - 2 * k), { from: a, to: b } = glide
      // The zoom eases by ratio, and the ground slides in step with it, so the way down is one straight fall.
      const half = a.half * (b.half / a.half) ** e, s = Math.abs(b.half - a.half) < 1 ? e : (half - a.half) / (b.half - a.half)
      view = { x: a.x + (b.x - a.x) * s, z: a.z + (b.z - a.z) * s, half }
      if (glide.t >= 1) glide = null
    } else if (staying !== null) {
      // It is stayed with as it walks about.
      const a = scene.stageOf(active)?.animalAt(staying), o = areaSpec(active), k = 1 - Math.exp(-3 * seconds)
      if (!a) staying = null
      else { const to = Math.max(26, (a.long + a.tall) * 1.15); view = { x: view.x + (o.x + a.x - a.tall * 0.28 - view.x) * k, z: view.z + (o.z + a.z - a.tall * 0.28 - view.z) * k, half: view.half * (to / view.half) ** k } }
    } else if (beside !== null && !press && !keys.size && inspect?.kind === 'young' && inspect.id === beside) {
      // Along with the one he drew, as it goes round after its keeper: it is seen left of the middle, for its card lies at the right. No letter falls over the two meanwhile.
      const at = scene.stageOf(active)?.youngAt(beside), o = areaSpec(active), k = 1 - Math.exp(-4 * seconds), aside = view.half * aspect() * 0.24 * Math.SQRT1_2
      if (at) view = { ...view, x: view.x + (o.x + at.x + aside - view.x) * k, z: view.z + (o.z + at.z - aside - view.z) * k }
      own.with(clock)
    } else if (watch !== null && !press) {
      // The view goes with it, a little behind, as a person's eye would.
      const s = areaSpec(active), f = scene.stageOf(active)?.flyers().find((q) => q.id === watch)
      if (!f) watch = null
      else {
        // What stands up is seen further up the page: the ground behind it is what the view stands over.
        const x = s.x + f.x - f.y * 1.22, z = s.z + f.z - f.y * 1.22, k = Math.min(1, seconds * 2.2)
        view = { x: view.x + (x - view.x) * k, z: view.z + (z - view.z) * k, half: view.half + ((view.half > 92 ? 60 : view.half) - view.half) * k }
      }
    } else if (keys.size || tapped.size) {
      // A key let go before the next frame moves the view a step all the same, as in the zoo (day-3, D86).
      const down = (code: string): boolean => keys.has(code) || tapped.has(code), pan = view.half * 1.5 * ([...tapped].some((c) => !keys.has(c)) ? PLAN_LOOK.panStepSeconds : Math.min(seconds, 0.1))
      const across = (down('KeyD') || down('ArrowRight') ? 1 : 0) - (down('KeyA') || down('ArrowLeft') ? 1 : 0)
      const up = (down('KeyW') || down('ArrowUp') ? 1 : 0) - (down('KeyS') || down('ArrowDown') ? 1 : 0)
      if (across || up) { slid++; view = clampView({ ...view, x: view.x + (across - 2 * up) * pan * Math.SQRT1_2, z: view.z + (-across - 2 * up) * pan * Math.SQRT1_2 }); movesView() }
    }
    if (beside !== null && !glide && (keys.size || !(inspect?.kind === 'young' && inspect.id === beside))) beside = null
    tapped.clear()
    followView()
    scene.look(view)
    if (left && !left.out && !elseOpen()) comesBack()
    points()
    if (!heldAt?.going) written = handOn
    updateHand()
    // Over an area for sale the hand is empty: what it holds is laid in the metres of one of ours.
    // On the way down to the town from the whole island he looks at it already: no ground of an area tells so on arrival.
    if (view.half > WHOLE_FROM * 1.6 && !(looking === 'town' && glide && glide.to.half < WHOLE_FROM)) looking = null
    townCard.frame(looking === 'town' && r.isle.town && !r.escape && !control ? r.isle.townIs ?? AS_IT_WAS : null, () => forTheSquare(r.isle))
    const { isle } = r, now = looking ? NONE : hand ?? NONE, whole = view.half > WHOLE_FROM
    // The piece looked at: only down in an area of ours. What is in the garden's hand stays there from over the whole island.
    if (((whole || left) && garden.hand.holding() === null) || looking) garden.hand.putDown()
    if (whole || left) garden.hand.rests()
    const forThem = whole || looking || left ? null : byRoadNow(), planted = whole || looking || left ? null : garden.frame(forThem || handOut || crosses || (press?.moved && !garden.hand.holding()) ? null : pointOf(pointer, handOn), (2 * view.half) / Math.max(1, innerHeight))
    // What he had set by a road is taken up from there as anything of the garden (R432, roadHand.ts).
    const planting: AreaPlanting | null = forThem ? { held: { entities: [], pieces: [] }, washes: [], three: null, bad: false, lines: [`${esc(forThem.text)}: <span class="n">+${small(-forThem.priceM)}</span>`] } : planted && handOut ? { ...planted, lines: [`<span class="bad">${esc(handOut)}</span>`], bad: true } : planted
    // Something in his hand, or something that wants him here: he is not going down.
    if (toWalk && (tool || garden.hand.holding() || lining() || !mayWalk())) toWalk = false
    if (areaOf(isle, active)) garden.hand.card()
    const shows = planting ? planting.three : now.three?.root ?? crossesOf(whole || looking || seat.on() ? null : inspect)
    { const s = areaSpec(handOn), o = areaSpec(active), { off } = now; handRoot.position.set(s.x - o.x, 0, s.z - o.z); offRoot.position.set(s.x - o.x + (off?.x ?? 0), 0, s.z - o.z + (off?.z ?? 0)); offMarks.show(off ? [{ cells: squareCells(0, off.side) ?? [], colour: '#ed4034', opacity: 0.55, size: 1 }] : []) }
    if (threeShown !== shows) { threeShown?.removeFromParent(); threeShown = shows; if (threeShown) three.add(threeShown) }
    // While he is on his feet the island's clock nearly stands, and the trains go at their own speed all the same.
    const more = ran > 0 && seat.afoot() ? seconds * RUN_CLOCK.ticksASecond : 0, ridesNow = ownDay.ridesAt(paused ? 0 : Math.min(1, owed)), tickNow = r.tick + (paused ? 0 : Math.min(1, owed))
    ridden = seat.afoot() ? { trains: ridden.trains + more * (FEET.rides - FEET.pace), cabins: ridden.cabins + more * (FEET.cabins - FEET.pace) } : { trains: 0, cabins: 0 }
    // A gondola in the hand, those that stand with who rides them, and the empty cabin on its first round.
    if ((looking || ((r.escape || control) && !left) || (whole && drags)) && lines.has(rideZone())) lines.hand().putDown()
    if (whole) drags = false
    const mpp = (2 * view.half) / Math.max(1, innerHeight), runs_ = !paused && isleRuns(r), cabinsNow = ridesNow ?? tickNow + ridden.cabins
    const ridesIn = (id: HeartId, by: number): ReturnType<AreaLines['beside']> => lines.beside(id, by, view.half, mpp, runs_, ridesNow ?? tickNow + ridden.trains, cabinsNow)
    // On his feet the zone he is in is one of several, and its rides are drawn as theirs are.
    const going = seat.afoot() ? ridesIn(active, seconds)?.also ?? null : lines.frame(seconds, view.half, mpp, runs_, ridesNow ?? tickNow + ridden.trains, cabinsNow)
    lines.farFrame(seconds, view.half, mpp, cabinsNow)
    // Where his eyes are, now that the trains stand where they do.
    const sits = seat.frame(seconds)
    const stands = sits?.afoot && sits.lens && !sits.carried ? seat.where() : null
    if (stands && sits?.lens) {
      // On his way up to a track with one train he finds it coming in, if neither it nor where it comes from is in his sight; and by the riding loop one that stands ready.
      const by = stationBy(stairsIn_(active), upAt, stands, COMES_IN.stairs), sees = seesBy(sits.lens)
      if (by) ridden = { ...ridden, trains: ridden.trains + lines.now().sooner(by.of.ride, COMES_IN.seconds * RUN_CLOCK.ticksASecond * FEET.rides, sees) }
      scene.stageOf(active)?.saddle.saddles(stands, sees)
    } else if (!sits) scene.stageOf(active)?.saddle.saddles(null, () => false)
    if (sits) { view = sits.view; scene.look(view) }
    const roped = going && !whole && !looking ? lines.now() : null, ropes = roped && lines.hand()
    // One he has stood somewhere goes home where something else has come to stand there since.
    if (zooPhoto?.at && !carried && !photoAt(zooPhoto, isle)) { photoTo(null); say(null, PHOTO.back, 8) }
    for (const k of keepsakes) k.frame(active === k.area && !whole && !looking)
    if (carried && (whole || looking || r.escape || control || tool || planting)) photoDown()
    if (carried) {
      const p = pointOf(pointer), site = areaOf(isle, active)?.site, ok = p !== null && site !== undefined && photoFits(site, p.x, p.z)
      carried.at = p && ok ? { area: active, x: p.x, z: p.z } : null
      if (p) carried.wall.carry(p.x, p.z, ok)
      carried.wall.frame(p !== null)
    }
    marks.show((washed = whole ? [] : ropes?.holding() || drags ? handOut ? [] : washesOf(ropes?.marks() ?? []) : planting?.washes ?? now.washes))
    backLit(whole ? [] : isle.areas)
    sideMarks.show(whole || ropes?.holding() || drags || planting ? [] : [...sidesNow(), ...boughtLit(), ...worksLit(), ...(asTried(isle) === isle ? [] : [{ cells: tried!.lays, ...LAID }]), ...(inspect?.kind === 'loop' ? [{ cells: readIsle(isle).areas.find((a) => a.area.id === active)?.ride?.crossed ?? [], colour: '#ed4034', opacity: 0.8 }] : [])])
    const read = readIsle(asTried(isle)), run = walkOf(r, active), light_ = lightOn(r, owed)
    const frac = paused ? 0 : Math.min(1, owed), soon = threatOf(r)?.soon ?? [], at_ = areaSpec(active)
    // Where he stands among them on his feet, or is on his way to; and what his eyes see from there.
    const afoot: Stand | null = sits?.afoot === true && run && !looking ? seat.where() ?? { x: view.x - at_.x, z: view.z - at_.z, feet: 0, falls: 0 } : null, eyes = afoot && sits?.lens ? seesBy(sits.lens) : null
    // Whoever he comes by looks up at him, and one that knows him calls.
    const goesBy = sits?.lens && (!sits.afoot || sits.carried) ? sits.lens : null
    if (!sits) for (const a of answering.values()) a.over()
    fetches = fetches.filter((f) => f.t < f.of.times.gone && areaOf(isle, f.area) && emptyOf(areaOf(isle, f.area)!.site, f.of.pen.id))
    const leaving = fetches.flatMap((f) => {
      f.t += life
      const at = fetchAt(f.of, f.t, view.half), { pen } = f.of
      if (at.shut && !f.shut) { f.shut = true; if (pen.carer !== undefined) keeperStands.stand(pen.carer, pen, f.area, isle.day, at.keeper) }
      return [{ area: f.area, pen: pen.id, ...at }]
    })
    /** Where the panels lie, asked of the browser once a picture and only if somebody has to know. */
    let panes: readonly Rect[] | null = null, lying: readonly Rect[] | null = null
    // By his own eyes, while he has them there; else on the page, and under a panel nobody sees him.
    const inSight = (x: number, z: number, on: HeartId = active): boolean => { if (eyes) { const s = areaSpec(on); return eyes(x + s.x - at_.x, 1, z + s.z - at_.z) } const p = toPage(x, z, 0, on); return p !== null && !underPanel((panes ??= [...hud.panels, ...ui.panels].map((el) => el.getBoundingClientRect())), p.x, p.y) }
    keeperStands.frame(run && !looking ? active : null, isle.day, seconds, inSight)
    six.frame(run && !looking && !isle.crew ? {
      on: active, site: run.park, seed: isle.seed, day: isle.day, part: ofMonth(r.tick) / MONTH_TICKS, lanes: lanesOf(run, paused ? 0 : Math.min(1, owed)), visit: !isle.crew && visitAt(isle.day, isle.seed, ofMonth(r.tick) / MONTH_TICKS), out: new Set(r.escape?.area === active ? r.escape.case.pens : []),
      usual: !r.escape && !isle.big && ownDayNow(isle) === null, away: keeperStands.man(),
    } : null, life, seconds, view.half, inSight)
    const tenOut = run && !looking && !alone && !r.cut ? folkOnIsle(isle) : null
    const tenIn = (id: HeartId): FolkNow | null => {
      const its = tenOut && walkOf(r, id), gate = its?.park.buildings.find((b) => b.kind === 'visitorCenter')
      return its && gate ? { on: id, site: its.park, out: tenOut!.filter((o) => o.on === id), run: r.escape !== null, gate: mid(doorOf(gate)), seats: (piece) => placesTaken(its, piece.id, its.tick) } : null
    }
    // Who goes down into the night finds the guests gone home.
    const home = nights.empty()
    // Round him who walks among them there are more, and each goes on his own feet (R444): whoever comes along behind a party goes where that has been, so their ways are kept wherever he may come to.
    if (hasSeat(r) && !home && !looking) for (const [id, w] of r.walks) of(besides, id, () => createBeside(peopleOf(id))).notes(w.run)
    // Whoever sits with him: in a cabin of a gondola from zone to zone they hang with it, in whichever zone he is.
    const rides = boards.his(), goesOut_ = rides !== null && isFar(rides.ride), mates = run && afoot ? fellows.frame(goesOut_ ? { park: run.park, parties: [...r.walks.values()].flatMap((w) => w.run.parties) } : run, rides, seconds, (ride, k, i) => lines.seat(active, ride, k, i), ((rides && (goesOut_ ? lines.far.car(active, rides.ride, rides.k) : lines.now().car(rides.ride, rides.k))?.slope) ?? 0) < -0.25) : []
    // They stay in it a while after he has got off.
    const out_ = isFar(fellows.ride() ?? 0)
    lines.far.fellows(active, out_ ? mates : [], clock)
    /**
     * Everybody in an area, so long after they were seen last: in the one he has in view, and while he is on his feet in every one that lives round him, all by the same rules and each by its own metres. So
     * nobody in any of them can tell in which of them he is. `near`: near enough to be heard.
     */
    const lifeIn = (id: HeartId, t: Passed, its_: Pick<NonNullable<ReturnType<AreaLines['beside']>>, 'trains' | 'glass'> | null, near: boolean) => {
      const walks = walkOf(r, id), area = areaOf(isle, id)
      if (!walks || !area || looking) return null
      const here = id === active, s = areaSpec(id), [dx, dz] = [at_.x - s.x, at_.z - s.z], sight = (x: number, z: number): boolean => inSight(x, z, id), stage_ = scene.stageOf(id)
      const him = afoot && { ...afoot, x: afoot.x + dx, z: afoot.z + dz }, by = goesBy && { x: goesBy.position.x + dx, z: goesBy.position.z + dz }
      const lived = of(lives, id, createLife), folk = peopleOf(id), ten = tenOf(id), trains = its_?.trains ?? []
      const poses = lived.frame(walks, t.life, trains, t.seconds, its_?.glass ?? [], soon.flatMap((g) => (g.area === id ? [g.pen] : [])), him && !sits?.carried && seat.where() ? him : null)
      const greets = by ? of(answering, id, createSeatAnswers).animals(poses, by, new Set(area.site.pens.flatMap((p) => (p.knows ? [p.id] : []))), t.life) : []
      const walking = here ? ownDay.frame(frac, seconds, life, poses, TOP) : null
      const called = [...lived.called(), ...greets], goes = leaving.filter((f) => f.area === id)
      // Among them they are as large as he is (guests.ts).
      const half = him ? 0 : view.half
      ten.frame(tenIn(id), t.life, t.seconds, half, sight)
      const seen = folk.frame(walks, frac, t.ran, new Set([...called.map((c) => c.pen), ...goes.filter((f) => f.leaves).map((f) => f.pen)]), undefined, !isle.crew, half, ten.has(), r.escape?.area === id ? r.escape.case.pens : [])
      if (!paused && near) for (const h of folk.heard(sight, t.seconds)) cues.push({ sound: h.sound, at: { x: s.x + h.x, y: 2, z: s.z + h.z }, volume: h.volume })
      // Whoever has a rail for the month stands at it.
      const theirs = atTheRail(isle, id, walks.park, clock, shipGone(shipMet, r.tick)), with_ = hasSeat(r) && !home ? of(besides, id, () => createBeside(folk)) : null
      if (home) besides.get(id)?.over()
      folk.beside(him !== null)
      if (!him) with_?.over()
      // Those with him last, or everybody else would be somebody new as he gets on.
      const with_him = here && him ? [...(out_ ? [] : mates), ...(stage_?.jeeps.people() ?? [])] : []
      const about = home ? with_him : with_ && him ? [...with_.frame(walks, Math.min(1, owed), t.seconds, theirs.length ? [...seen.guests, ...theirs] : seen.guests, him, walkedOn.of(id), [...stairsIn_(id), ...lines.far.stairs(id)], (x, z) => stage_?.up(x, z) ?? 0).slice(0, BESIDE_HIM.most - with_him.length), ...with_him] : theirs.length ? [...theirs, ...seen.guests] : seen.guests
      // Who is in his way, by the metres of the zone he is in.
      const inWay: readonly Round[] = (with_ || home) && him ? [...(with_?.rounds() ?? []), ...(stage_?.jeeps.rounds() ?? []), ...[...seen.keepers, ...crewWalk.where(id), ...(here ? six.where() : [])].filter((k) => Math.hypot(k.x - him.x, k.z - him.z) < 3).map((k) => ({ x: k.x, z: k.z, r: 0.2 })), ...[...(stage_?.riding().values() ?? [])].map((b) => ({ x: b.x, z: b.z, r: 1.5 }))].map((q) => ({ ...q, x: q.x - dx, z: q.z - dz })) : []
      const answers = by && answering.get(id)
      return {
        lived, folk, poses, called, with_, about, inWay,
        // After the night each of them has his post by day (crewWalk.ts): on the lanes goes nobody in particular then, or one man would be in two places.
        is: { ...seen, play: ten.swings(seen.play), keepers: isle.crew ? seen.keepers.map((k) => ({ ...k, variant: 0 })) : seen.keepers, guests: answers ? answers.people(about, by) : about, carried: sits?.carried === true, lifeSize: sits?.life ?? 0, afoot: him ? { x: him.x, z: him.z } : false, poses, trains, out: r.escape?.area === id ? r.escape.case.pens : [], more: [...goes.flatMap((f) => f.views), ...seen.below, ...keeperStands.views(view.half, clock, id), ...(here ? six.views(view.half, clock) : []), ...ten.views(), ...(isle.crew ? [] : byTheCrates(crateStands(area, isle.crates), new Set(six.where().map((m) => ROSTER.indexOf(m.who))), view.half, clock)), ...wasThereIn(id).views(view.half, clock), ...crewWalk.views(view.half, clock, id)], walking } satisfies About,
      }
    }
    const present = lifeIn(active, { seconds, life, ran }, lines.has(active) ? { trains: lines.now().trains(), glass: lines.now().glass() } : null, true)
    if (!present) { ownDay.frame(frac, seconds, life, new Map(), TOP); tenOf(active).frame(null, life, seconds, view.half, inSight) }
    const lived = present?.lived ?? null, folk = present?.folk ?? null, called = present?.called ?? [], with_ = present?.with_ ?? null
    stoodAt = present?.poses ?? new Map()
    // One that can go at any moment leans on its electric fence now and then, and is thrown back: seen, and not said.
    if (lived && clock > leansAt && !r.escape) { leansAt = clock + LEANS; for (const g of soon) if (g.area === active && penById(areaOf(isle, active)!.site, g.pen)?.fence === 'electric') lived.tries(g.pen) }
    if (inspect?.kind === 'folk' && (r.escape || (tenOf(inspect.zone).find(inspect.who)?.out.piece ?? null) !== null || !tenOf(inspect.zone).find(inspect.who))) inspect = null
    guestsAt = present?.about ?? []
    if (land.on() && (control || r.escape || seat.on() || toWalk)) land.shut()
    land.frame(isle, scene.origin())
    zonesLit.show(isle, !whole ? [] : tool ? farTakers()?.zones ?? [] : ((b) => (b ? [b.id] : []))(boughtNow()), scene.origin())
    // The zones beside this one live as well: on the page those in the window (beside.ts), and round him on his feet those near him (nearby.ts).
    const spot = afoot && { x: at_.x + afoot.x, z: at_.z + afoot.z }, sights = afoot && sits?.lens ? seesGround(sits.lens) : null
    const seesZone = (id: HeartId): boolean => zonesOn(isle).find((z) => z.id === id)!.squares.some((q) => sights?.(colOf(q) * SQUARE_M - at_.x, rowOf(q) * SQUARE_M - at_.z, SQUARE_M))
    const living = spot && byDay() ? nearby.frame({ isle, at: spot, active, passed: { seconds, life, ran }, ready: (id) => makes.ready(id) && scene.stageOf(id) !== undefined, sees: seesZone, detail: evenly.detail() }) : []
    livingNow = living
    const others = living.flatMap(({ id, at, metres }) => { const its = at && ridesIn(id, at.seconds), l = at && lifeIn(id, at, its, metres < ROUND.near); return [{ inWay: l?.inWay ?? [], is: { id, about: l?.is ?? null, also: its?.also ?? null, at } }] })
    inHisWay = [...(present?.inWay ?? []), ...others.flatMap((o) => o.inWay)]
    if (stands && eyes) for (const { id, metres } of living) { const s = areaSpec(id), [dx, dz] = [s.x - at_.x, s.z - at_.z]; if (metres < ROUND.near) scene.stageOf(id)?.saddle.saddles({ x: stands.x - dx, z: stands.z - dz }, (x, y, z) => eyes(x + dx, y, z + dz)) }
    const alive = afoot ? others.map((o) => o.is) : turns(looking || control || sits ? [] : zonesBeside(isle, active, view, aspect()), seconds, life).map(({ id, at }) => at === null ? { id, about: null, also: null, at } : aboutBeside(r, id, { ...at, owed: frac, half: view.half }, of(lives, id, createLife), peopleOf(id),
      ridesIn(id, at.seconds), { show: tenOf(id), now: tenIn(id), on: (x, z) => inSight(x, z, id) }))
    // Whoever is left behind stands nowhere in particular any more.
    for (const [id, b] of besides) if (id !== active && !living.some((z) => z.id === id)) b.over()
    for (const [id, t] of tens) if (id !== active && !alive.some((z) => z.id === id)) t.frame(null, 0, 0, view.half, inSight)
    farRide.clear()
    if (lining() && handOn !== active && !handOut && !alive.some((z) => z.id === handOn)) { const f = lines.hand().frame(r.tick, seconds, view.half, (2 * view.half) / Math.max(1, innerHeight), false); farRide.add(f.still, f.moving) }
    // A name that would come only because he points into its pen stays away while he points at a piece of the garden there; and with the garden's tray open one that hangs before the piece goes.
    const thing = press || sits ? null : pointsAt(), siteNow = areaOf(isle, active)?.site, over = siteNow && cellAt(pointer), sign_ = (): number | null | undefined => pointer && signUnder(pointer)?.pen.id
    // With a tower in the hand the names give way to what is seen from each platform: they hang right over them.
    const pens = !siteNow || sits ? [] : tool?.kind === 'tower' ? siteNow.pens : quiet(siteNow, view.half, { piece: thing?.is.kind === 'piece' ? thing.is.id : null, over: [over === null || over === undefined ? null : siteNow.pens.find((p) => squareCells(p.corner, sideOf(p))?.includes(over))?.id, sign_()], open: inspect?.kind === 'pen' ? inspect.id : null, before: sign_, pointer: mouse, now: clock, box: (pen) => { for (const b of scene.boards(active)) if (signUnder({ x: b.left + b.width / 2, y: b.top + b.height / 2 })?.pen.id === pen) return { left: b.left, top: b.top, right: b.left + b.width, bottom: b.top + b.height }; return null } })
    // What answers a click is seen to.
    const cursor = toWalk ? 'crosshair' : thing || (over !== null && over !== undefined && !press && !tool && !planting && !lining() && !whole && !looking && (siteNow!.owner[over] ?? -1) >= 0) ? 'pointer' : ''
    if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor
    const dug = planting ? planting.digs : tool ? now.digs : undefined
    scene.frame({
      // Nor that of one who is about to go: his name stands over him already, and there were two of it side by side.
      quiet: [...pens, ...(r.escape || goesAt.who?.area !== active ? [] : siteNow?.pens.filter((p) => goesAt.who!.pens.includes(p.id)) ?? [])].map(boardHangs), beside: (livesBeside = alive.map((a) => a.id), alive),
      tunnels: { on: tunnelView.on() || digs() || garden.hand.holding() === 'tunnel' || dug !== undefined, hand: dug ? { area: handOn, all: tunnelsWith(dug) } : null },
      seconds, life, areas: read.areas, active, full: isle.guests >= read.rooms - 1, skip: tool?.kind === 'move' && tool.from === active ? tool.id : -1, held: planting?.held ?? now.held, heldOff: now.off ? { x: offRoot.position.x, z: offRoot.position.z } : handOn === active ? null : { x: handRoot.position.x, z: handRoot.position.z }, level: tool !== null, plane: flight(), tail: tailOf(isle), fell: isle.fell, lies: litterNow(isle, r.tick), camps: [...(isle.byRoad ?? []).filter((t) => !forThem?.ghost.some((g) => g.tint === 'highlight' && g.key === `byroad:${t.by}:${t.kind}:highlight`)).map((t) => roadThingView(waysOn(isle), t)), ...(forThem?.ghost ?? [])], town: isle.town ? isle.townIs ?? AS_IT_WAS : null, hour: light_, crates: isle.crates,
      also: going, far: lines.far, arches: archesOf, looksAt: (id) => seat.where() !== null && (id === active || living.some((z) => z.id === id && z.metres < HILLS)) && seesZone(id), lens: sits ? sits.lens ?? 'soon' : toWalk ? 'soon' : null, dark: sits ? lampsAt(hourSeen()) : 0, lamps: sits || toWalk ? lights() : [],
      about: present?.is ?? null, works: handFull() || ownDay.isOpen() || (lines.has(rideZone()) && lines.hand().showing()), alarm: r.escape ? { area: r.escape.area, pens: r.escape.case.pens, out: true } : goesAt.who ? { area: goesAt.who.area, pens: goesAt.who.pens, out: false } : null,
    })
    // What only he sees who walks there is made while he looks for the place, and after that for the zones he comes near: a little in each picture, after the ground he may come to walk on.
    const looksAt = spot ?? (toWalk ? (pointer && scene.groundAt(pointer.x, pointer.y)) ?? view : null)
    if (!looksAt) {
      makes.over()
      const id = letsGo.pop()
      if (id) scene.stageOf(id)?.leaves()
    } else {
      letsGo = []
      const from = performance.now(), round = byDay() ? zonesRound(isle, looksAt) : [{ id: active, metres: 0 }], more = scene.walls()
      if (sits?.afoot) walkedOn.frame([...round.filter((z) => z.id === active), ...round.filter((z) => z.id !== active && z.metres < ROUND.near && alive.some((a) => a.id === z.id))].flatMap(({ id }) => { const s = scene.stageOf(id); return s ? [{ id, root: s.root, more: [...more.roots, lines.far.stands], laid: `${s.laid()}#${more.key}#${lines.far.laid()}` }] : [] }), READS_MS)
      makes.frame(round.filter((z) => z.metres < ROUND.comes).map((z) => z.id), (id) => scene.stageOf(id)?.readies(archesOf(id)) ?? NOTHING_MADE(), READS_MS - (performance.now() - from))
    }
    // Whoever is before him and near says what is in his mind.
    if (seat.on()) seat.hears(nearTalk.frame(seconds, seat.where(), seat.yaw(), () => (folk && with_ ? folk.at().flatMap((p) => { const s = with_.at(p.slot); return s ? [{ party: p.party, x: s.x, y: s.feet, z: s.z }] : [] }) : []), (p) => (run ? guestSays(run, p).text : '')))
    if (seat.snaps()) { const wide = Math.min(innerWidth, innerHeight * PRINT.shape), high = wide / PRINT.shape; shot = pictureIn(stage, { x: (innerWidth - wide) / 2, y: (innerHeight - high) / 2, width: wide, height: high }, PRINT.wide) }
    // The clicked pen's animal: its card, and the window in it, drawn after the frame.
    // One page at a time: under the breeding pages it is put away (breeds-3).
    const shownPen = !whole && !looking && (!tool || left) && !control && !breed.isOpen() && inspect?.kind === 'pen' ? penById(areaOf(isle, active)!.site, inspect.id) : undefined
    // One that runs loose has the same card, and the view stays with it as it goes (R425).
    const runs = !whole && !looking && (!tool || left) && !control && !breed.isOpen() && inspect?.kind === 'pen' && !shownPen ? looseBy(areaOf(isle, active)!, inspect.id) : undefined, runsAt = runs && scene.stageOf(active)?.roaming().get(runs.who.id)
    if (staying !== null && staying !== (shownPen?.id ?? runs?.who.id)) staying = null
    const shownWho = shownPen ?? runs?.who
    // With the works its guests see, which are crossed out on the ground: its card lay over half of them (2026-12-29).
    const itsBox = shownPen ? boxOf([squareBox(xOf(shownPen.corner), yOf(shownPen.corner), sideOf(shownPen)), ...worksSeen(shownPen.id).map((c) => squareBox(xOf(c), yOf(c), 1))].flatMap((b) => (b ? [{ x: b.left, y: b.top }, { x: b.right, y: b.bottom }] : [])), 0) : runsAt ? squareBox(runsAt.x / M - 1, runsAt.z / M - 1, 2) : null
    losing.frame()
    farLooked = false
    let known = shownPen ? withLoses(animalOf(r, active, shownPen.id, lived?.doing(shownPen.id) ?? null), losing.of(isle, { area: active, kind: 'pen', id: shownPen.id })) : runs ? looseOf(r, active, runs.who.id) : null
    if (known && shownPen) known = ifItHelps(known, active)
    // What is ringed is what the line speaks of, and for as long as that can be read.
    const ring = shown && line$?.by === shown.wish ? ringNow() : null, set = known && justSet()
    const animal = known && scene.stageOf(active)?.rides(known.pen) ? { ...known, does: SAY.onLoop } : known
    let clicked = animal && set?.id === animal.pen ? { ...animal, justSet: { turns: set.turns, turn: SAY.justSet.turn, back: SAY.justSet.back(set.backM), ...(SAY.justSet.why(set.paidM) ? { why: SAY.justSet.why(set.paidM) } : {}) } } : animal
    // What it costs to move at the least, within its zone and to another one that takes it (leastSeek.ts).
    if (clicked && shownPen) {
      const move: Tool = { kind: 'move', id: shownPen.id, from: active }, others = isle.areas.flatMap((q) => (q.id === active ? [] : [least.of(isle, q.id, move)])), there = others.filter((m) => typeof m === 'number'), here = least.of(isle, active, move)
      clicked = { ...clicked, moveM: here === undefined ? null : here ?? clicked.moveM, ...(clicked.crateM === undefined ? {} : { crateM: others.includes(undefined) ? null : there.length ? Math.min(...there) : clicked.crateM }) }
    }
    card.frame(clicked && ring?.on === 'tower' && ring.tower.pen === clicked.pen ? { ...clicked, towerWanted: true } : clicked, itsBox && settled(itsBox), staying !== null, false, seconds, shownWho ? { shows: breed.born(shownWho.species, shownWho.genes ?? {}), mates: shownPen ? breed.mates(active, shownPen.id) : '', mate: shownPen ? breed.mate(active, shownPen.id) : '', buyer: clicked ? breed.buyer(active, shownWho.id, clicked.sellM) : '' } : undefined)
    // Its card opened, it is heard once in its own voice, unless it is asleep.
    if (shownWho?.id !== heardOn) {
      heardOn = shownWho?.id
      if (shownWho?.genes && !(shownPen && lived?.doing(shownPen.id)?.what === 'sleeps')) cues.push({ sound: 'animal.call', at: null, volume: 0.28, by: shownWho.species, cents: voiceCents(shownWho.genes) })
    }
    // One thrown back by its fence: the spark and its cry.
    for (const s of lived?.sparks() ?? []) {
      const p = penById(areaOf(isle, active)!.site, s.pen), at = { x: areaSpec(active).x + s.x, y: 2, z: areaSpec(active).z + s.z }
      over_.spark(s.x, s.z)
      cues.push({ sound: 'relay.breaker', at, volume: 0.8 })
      if (p) cues.push({ sound: 'animal.roar', at, volume: 0.7, by: p.species, cents: voiceCents(p.genes) })
    }
    for (const k of lived?.knocks() ?? []) cues.push({ sound: KNOCKS[k.how].sound, at: { x: areaSpec(active).x + k.x, y: 2, z: areaSpec(active).z + k.z }, volume: 0.6, count: KNOCKS[k.how].heavy })
    for (const c of lived?.cries() ?? []) cues.push({ sound: c.how === 'roar' ? 'animal.roar' : 'animal.call', at: { x: areaSpec(active).x + c.x, y: 2, z: areaSpec(active).z + c.z }, volume: 0.6, by: penById(areaOf(isle, active)!.site, c.pen)!.species })
    if (pictured && start.onPicture && !glide && !control && !seat.on()) {
      pictured = false
      drawnWhole(() => stage.plainly(() => {
        const seen = pictureIn(stage, { x: 0, y: 0, width: innerWidth, height: innerHeight }, 640)
        start.onPicture!({ seen, whole: seen })
      }))
    }
    // The camera by the track goes off.
    const snap = seat.on() ? null : roped?.snap()
    if (snap) roped!.took(snap.id, photograph(stage, (box) => scene.closeUp(snap.at, box)))
    const cabin = roped?.window()
    if (cabin) scene.closeUp(cabin.at, cabin.box)
    // Not while he looks out of the pen its card is of.
    const window_ = seat.on() ? null : card.window()
    // The window is a hole to the animal: a card so long that it starts beside the letter would show the letter in it, so that waits.
    const letter = hud.panels[0]!, by = window_ && letter.getBoundingClientRect(), covers = by && window_.top < by.bottom && window_.left < by.right && window_.right > by.left ? 'hidden' : ''
    if (letter.style.visibility !== covers) letter.style.visibility = covers
    if (window_ && shownWho) scene.closeUp(shownWho.id, window_)

    // One voice at a time (R310): a letter that comes is read before anything more is said, and lines wait for one another.
    if (line$ && (clock >= line$.until || (waiting.length && clock > line$.since + readFor(line$.text)))) line$ = null
    voice.frame(seconds)
    // A wish done while its line waited is not said; it is the zone itself that says a wish.
    while (waiting.length && waiting[0]!.wish !== undefined && waiting[0]!.wish !== wishNow(isle, waiting[0]!.who as HeartId)?.id) waiting.shift()
    if (line$) lastSaid = clock
    // Seen without being taken there, by its own card or at the lamp; or gone from where it was.
    const his = own.up()
    if (his && (his.kind === 'egg' ? breed.isOpen(his.clutch) : inspect?.kind === 'young' && inspect.id === his.key)) own.over(clock)
    else if (his && !stillThere(his, isle)) own.over(clock, false)
    const hushed = hushes()
    const full = !hushed && handFull()
    // Not for what is in his hand: a window of the bar's is there only when he pressed for it, and with an animal in hand that press did nothing he could see (2026-12-28).
    hud.waits(hushed)
    if (!hushed && heldPost.length) { for (const l of heldPost) hud.post(...l); heldPost = [] }
    // He brought hunters into the pen of one of his, and does not know what became of it (far-9): the head keeper has been there first thing.
    const led = !line$ && !hushed && !r.escape && !control && !paused ? ledLastNight(isle) : null
    if (led) {
      const { deed: d, name } = led, text = LED(name)
      say(d.area, text, 10, undefined, undefined, 'Head keeper')
      leads(text, () => find(d.area, d.pen))
      enterNow({ tick: r.tick, kind: 'act', act: { do: 'seenWhy', what: 'led' } })
    }
    // R435: he took her the dinner nobody had brought her, and whoever looks after her finds the trolley empty. The line leads to her.
    const dined = !led && !line$ && !hushed && !r.escape && !control && !paused ? dinedLastNight(isle) : null
    if (dined) {
      say(dined.area, SEEN_TO, 9, undefined, undefined, dined.carer === null ? 'A keeper' : ROSTER[dined.carer] ?? 'A keeper')
      leads(SEEN_TO, () => find(dined.area, dined.pen))
      enterNow({ tick: r.tick, kind: 'act', act: { do: 'seenWhy', what: 'dinner' } })
    }
    // R433: he fed the one that cried in the hatchery's hall, and the head nurse has found a bottle empty. The line leads to whoever had it.
    const fed = !led && !dined && !line$ && !hushed && !r.escape && !control && !paused ? fedLastNight(isle) : null
    if (fed) {
      const { area, young } = fed
      say(area, AT_THE_BOTTLES, 9, undefined, undefined, 'Head nurse')
      if (young !== null) leads(AT_THE_BOTTLES, () => findYoung(area, young))
      enterNow({ tick: r.tick, kind: 'act', act: { do: 'seenWhy', what: 'bottle' } })
    }
    // R434, 650: he met the one that somebody rode away on, and it is home. The line leads to it.
    const rode = !led && !dined && !fed && !line$ && !hushed && !r.escape && !control && !paused ? rodeHome(isle) : null
    if (rode) {
      say(rode.area, RODE, 10, undefined, undefined, 'Stable manager')
      leads(RODE, () => find(rode.area, rode.pen))
      enterNow({ tick: r.tick, kind: 'act', act: { do: 'seenWhy', what: 'rode' } })
    }
    // R438: and when those have been said, or there is nothing of them, the one of his men who heard his coaster go.
    const went = !led && !dined && !fed && !rode && !line$ && !hushed && !r.escape && !control && !paused ? trainLastNight(isle) : null
    if (went) {
      say(went.area, HEARD_IT_GO, 9, undefined, undefined, went.by)
      enterNow({ tick: r.tick, kind: 'act', act: { do: 'seenWhy', what: 'train' } })
    }
    // Once, on a quiet morning after his night: one of them tells him of the seat in his own ride, and the line leads to its card (D326).
    const tells = !led && !dined && !fed && !rode && !went && !line$ && !waiting.length && !hushed && !r.escape && !control && !paused ? seatToTell(isle) : null
    if (tells) {
      const text = SEAT_TOLD[tells.what]
      say(tells.by === null ? tells.area : null, text, 14, undefined, undefined, tells.by ?? 'Head keeper')
      leads(text, () => { enter(tells.area); putDown(); tab = 'rides'; lines.now().open(tells.ride) })
      enterNow({ tick: r.tick, kind: 'act', act: { do: 'toldSeat' } })
    }
    if (!line$ && !hushed && waiting.length) speak(waiting.shift()!)
    if (!whole && slides.frame({ seconds, half: view.half, at: { x: view.x, z: view.z }, slid, star: pointsOff(overlay) })) say(null, RUN_FIRST.slide, 9)
    if (!line$ && !r.escape && !hushed && !control) warnNow()
    paintingHangs()
    if (!alone && !line$ && !r.escape && !hushed && clock > lastSaid + BREATH) { if (townPicture && !control && postComes({ month: isle.day, said: heardNow })) townComes(townPicture); else hint(read) }
    { const m = r.escape || control ? null : own.up(); ownCard.frame(m, m && m.kind !== 'egg' ? (m.kind === 'grown' ? breed.grown : breed.young)(m.species, m.genes, m.coat) : null, EGG) }
    floats = floats.map((f) => ({ ...f, age: f.age + seconds })).filter((f) => f.age < 2.6)

    if (paid.length && paidTo === 0) paidTo = clock + PAID_SECONDS
    else if (paid.length && clock >= paidTo) { paid.shift(); paidTo = 0 }
    offer = control || r.escape || r.cut || offered ? offer : offers.look(isle)
    // At first they are all there is; what a month costs and the rooms come forward as they stand in his way (R421).
    const way = inTheWay(isle, read), rooms = tellsRooms(isle, way), whyNow = whyOf(r)
    const ask = alone ? null : askOf(isle), threat = threatOf(r)
    // The hotel's manager, who asks for a resort, waits as his word does (hint): till they are all out of their crates, or somebody finds no room.
    const asks = (h: HeartId): boolean => !alone && !(h === 'landing' && !rooms && isle.crates.some((c) => c.zoo))
    const wishes: Ask[] = inOrder(isle).flatMap(({ id: h }) => { const w = asks(h) ? wishNow(isle, h) : null, at = w && whereOf(isle, h, w.id); return w && at ? [{ ...w, at }] : [] })
    // On foot and in a cabin none of the page's own boxes is seen (frontSeat.ts, `seated`): they are filled now and then, to be right when he is up again.
    unfilled += seconds
    if (!seat.on() || unfilled > BOXES_S) {
    page.learns(alone)
    page.far(view.half > NEAR_HALF)
    page.card(inspect !== null || threatens.isOpen() || breed.isOpen() || ownDay.isOpen() || (lines.has(active) && lines.now().showing()), handFull())
    if (!whole && inspect?.kind === 'nursery') breed.saw(active)
    hud.frame({
      alarm: goesNow(), told: isle.talk?.name ? TOLD_OF(isle.talk.name, talkOf(isle, r.tick) - 1) : null, noneYet: isle.outs === 0, later: laterFirst(r), ended: isle.ended ? { n: Math.floor(isle.lastOver / MONTH_TICKS) + 1, says: lastSays(isle.ended)! } : null, passing: passing !== null, letters: isleLetters(isle, [['stone', stoneOffer(isle)], ['asks', partyOffer(isle)], ['host', hostAsk(isle)]], wishes, partyRow(isle), offered ? null : offer, letterOf), rating: ratingOf([...r.walks.values()].map((w) => w.run)), coming: threat && threat.all.flatMap((g) => penById(areaOf(isle, g.area)!.site, g.pen)?.name ?? []), threatOpen: threatens.isOpen(),
      tunnels: anyTunnel() ? { on: tunnelView.on() } : null,
      names: { on: nameView.on(), here: whole && !seat.on() },
      walk: mayWalk() ? { sign: SEAT_WORDS.walk, where: toWalk ? SEAT_WORDS.where : null, hours: (['park', 'calm', 'hunted'] as const).map((id) => ({ id, name: SEAT_WORDS.hours[id], on: nights.hours() === id })) } : null,
      waits: alone ? null : eggNews(isle, breed.seen, toEggs),
      ask, shut: null, since: isle.since, why: rooms ? whyNow : { ...whyNow, text: '' }, counted: isle.guests,
      cashM: isle.cashM, money: monthsOf(r, BACK).map((n) => ({ n: isle.since + n.day, inM: n.inM, outM: n.outM, by: n.by })), guests: monthsOf(r, BACK).map((n) => ({ n: isle.since + n.day, guests: n.beds })), rated: () => ratingIsle(r.walks).map((l) => (l.why === 'far' && l.to ? { ...l, to: farHelped(l.to) } : l)), short: () => (!rooms ? [] : [...(whyNow.text && whyNow.left === undefined ? [{ key: 'said', says: whyNow.text, guests: 0 }] : []), ...largest(lossesOn(isle, whyNow.left !== undefined), WHY_FEWER, isle.cashM).map(helpedFirst)]), pens: () => pensOn(isle).map((p) => ({ ...p, icon: thingIs(isle, { ...goesFrom(p.to), kind: 'pen' }).icon, why: p.stars < 3 ? whyLess(goesFrom(p.to).area, p.pen) : null })),
      inM: r.inM, outM: r.outM, day: isle.day + 1, speed: paused ? -1 : speed, closing: null, came: paid[0] ?? null,
      foot: tellsMoney(isle, way, askedCosts) ? footOf(isle, read) : footSmall(),
    }, unfilled)
    unfilled = 0
    const g = pointer && scene.groundAt(pointer.x, pointer.y), lies = g && !whole && !looking && !press && !toWalk && !land.on() && inspect === null && asked?.kind !== 'lane' && !handFull() ? hoverArea(g) : null, wayUnder = lies && wayNamed(areaOf(isle, lies)!.site, cellAt(pointer, lies) ?? -1, tunnelView.on())
    const model: UiModel = {
      isle, outMen: menOut(isle, r.tick), reading: read, active, whole, names: nameView.on(), looking, tab, tool, garden: looking || !areaOf(isle, active) ? null : tab === 'garden' ? gardenShelf() : tab === 'rides' ? ridesShelf() : tab === 'build' ? garden.shelf() : null, wanted: whole || looking || !areaOf(isle, active) ? null : hedgeAsked() ? 'garden' : tab !== 'build' && breed.wants() ? 'build' : null, inspect, wishes, ring, line: line$ && { ...line$, goes: lineLeads(line$.text) !== null, ...(threat?.wired.length && line$.text === threat.warns ? { act: ((m) => ({ says: FENCE_BUYS(threat.wired.length, m), ...(m > isle.cashM ? { no: unpaid(m) } : {}) }))(fenceM('electric') * threat.wired.length) } : {}) },

 watching: watch,
      tip: carried && !carried.at && pointer ? { held: around(pointer), clear: panelsNow(), lines: carried.at ? [] : [`<span class="bad">${PHOTO.not}</span>`], bad: !carried.at } : planting ? (planting.lines.length && pointer ? { held: around(pointer), clear: [...panelsNow(), ...(planting.gold ?? []).flatMap((p) => { const at = toPage(p.x, p.z, 0, handOn); return at ? [{ left: at.x - 14, right: at.x + 14, top: at.y - 9, bottom: at.y + 9 }] : [] })], lines: planting.lines, bad: planting.bad } : null)
        : whole && !looking && !left && pointer && handFull() ? { held: around(pointer), clear: panelsNow(), lines: farLines(isle, tool, farTakers(), g && (hoverArea(g) ?? g), tool ? faceOf(tool, isle) : tileHeld()), bad: g !== null && hoverArea(g) === null }
        : !whole && !looking && pointer && wayUnder ? { held: around(pointer), clear: panelsNow(), lines: wayUnder.map(esc), bad: false }
        : now.lines.length && (pointer || onPlace) && (!press?.moved || trails || tool?.kind === 'range') ? { held: now.off ? onPage(0, now.off.side, now.off.high, now.off) : now.ground ? onPage(...now.ground) : around(pointer!), clear: panelsNow(), lines: few(now.lines), bad: now.bad } : null,
      hoverArea: g && whole ? hoverArea(g) : null,
      floats: floats.map((f) => { const p = scene.toScreen(f.x, f.z, 12); return { ...p, text: f.text, good: f.good, back: f.back, age: f.age } }),
      alone, opens: alone && whole && glide !== null, rooms, pictures: onWall.length > 0, land: land.on(), busy: planting !== null || garden.hand.holding() !== null || ropes?.holding() === true || toWalk || land.on(), ...cardNow(), herdSold: herdDay === r.isle.day ? herdSold : null, justSet: whole || looking ? null : justSet(), paid: looking ? null : paidNow(), signs: looking ? [] : ownDay.isOpen() && !whole ? ownDay.signs() : signsNow(),
      toScreen: scene.toScreen, apart: signs, settled, shows: breed.shows, wishSign: breed.sign, goal: breed.goal, saleTill: breed.saleTill, saleFoot: breed.saleFoot, born: breed.born, picture: breed.young, places: breed.places, young: breed.use, views: whole || looking ? [] : viewsNow(), least: (t, area = pricedIn(t, tool, active, handOn)) => least.of(isle, area, t), loses: (t) => losing.of(isle, t), party: partyRow(isle), offer: offered ? null : offer, roaming: whole || looking ? NOBODY_RIDES : scene.stageOf(active)?.roaming() ?? NOBODY_RIDES, riding: whole || looking ? NOBODY_RIDES : scene.stageOf(active)?.riding() ?? NOBODY_RIDES,
    }
    wantsNow = model.wanted
    // The boards of the pens stand where they are, and every other sign gives way to them.
    if (!whole && !looking) { for (const b of scene.boards(active)) signs.fixed(boardBox(b)); for (const p of areaOf(isle, active)?.site.pens ?? []) signs.animal(bodyOnPage(p.id)) }
    ui.draw(model)
    tickets.frame(whole || looking || control ? [] : hand?.tickets ?? [])
    if (tool?.kind !== 'loop' || !now.act) sumStood = null; else if (sumStood?.of !== now.key) sumStood = { of: now.key, since: clock }
    least.step()
    breed.frame({ quiet: control !== null || looking !== null || (!whole && (tool !== null || planting !== null)) })
    }

    // Over their heads: what guests think as they turn from a thing, the money as it moves, the cameras.
    if (run && folk && !whole) {
      for (const e of run.events.slice(Math.max(0, run.events.length - (run.told - (heard.get(active) ?? run.told))))) if (e.kind === 'pay') { const p = mid(e.cell); over_.money(String(e.cell), p.x, p.z, e.m) }
      for (const p of folk.at()) {
        const key = `${p.party.id}:${p.party.seen.length}`
        if (p.party.thought && p.party.thought !== 'home' && r.tick - p.party.thoughtAt < 3 && !thought.has(key)) { thought.add(key); over_.think({ id: p.party.id, thought: p.party.thought, x: p.x, z: p.z }) }
      }
      if (life > 0) for (const p of folk.at()) if (p.party.doing === 'look' && (called.some((c) => c.pen === p.party.pen) ? p.party.id % 2 === 0 : (p.party.id * 7 + Math.floor(clock * 30)) % 900 === 0)) over_.flash(p.x, p.z)
      for (const c of called) if (toPage(c.x, c.z)) cues.push({ sound: 'animal.call', at: { x: areaSpec(active).x + c.x, y: 2, z: areaSpec(active).z + c.z }, volume: 0.4, by: penById(run.park, c.pen)!.species, cents: voiceCents(penById(run.park, c.pen)!.genes) })
    }
    for (const [id, w] of r.walks) heard.set(id, w.run.told)
    // With something in hand nobody speaks over the ground he builds on, and what he had asked is over, as in the zoo (day-5, D178).
    const builds = tool !== null || garden.hand.holding() !== null || ropes?.holding() === true
    if (builds) asked = null
    const answer = saidNow(), said = builds ? null : answer
    if (!answer && asked?.kind !== 'lane') asked = null
    // One who was there, at something he has made of it (R399): for nobody but who comes near.
    const near_ = run && !whole && !looking && !r.escape && !control ? areaOf(isle, active)! : null
    const about_ = near_ ? [active, ...living.map((z) => z.id)] : [], inView = (x: number, z: number, on: HeartId): boolean => (eyes ? inSight(x, z, on) : toPage(x, z, 0, on) !== null)
    for (const id of new Set([active, ...about_, ...wereThere.keys()])) {
      const a = about_.includes(id) ? areaOf(isle, id)! : null, seen = a && whoWasThere(isle, a), s = areaSpec(id)
      // By his own eyes one is seen from far off, and known from near.
      const off = seen && afoot && Math.hypot(seen.at.x + s.x - at_.x - afoot.x, seen.at.z + s.z - at_.z - afoot.z) > KNOWN
      wasThereIn(id).frame({ seen, site: a?.site ?? null, half: off ? UNKNOWN : view.half, on: (x, z) => inView(x, z, id) }, paused ? 0 : seconds)
    }
    crewWalk.frame(isle, near_ ? active : null, r.tick, clock, inView, life, [...about_.map((id) => wasThereIn(id).man()), keeperStands.man()], about_)
    const man = crewWalk.under(near_ && !builds && view.half <= 330 ? pointer : null, (x, z, y) => toPage(x, z, y), isle)
    const parts = near_ && !builds ? six.says() : null
    const saidHere = man ? { says: { icon: null, text: man.text }, at: { ...man.at, y: 6 } } : parts ? { says: { icon: null, text: parts.text, who: parts.who }, at: parts.at } : said
    over_.say(saidHere?.says ?? null)
    // The marks and bars of a ride's line, pointed at.
    const bar = overlay.querySelector('.strip [data-says]:hover') ?? overlay.querySelector('.strip[data-says]:hover')
    if (bar) { const b = besidePanel(bar); over_.tip(bar.getAttribute('data-says'), b.x, b.y) }
    else { const says = answer ? null : pointedAt(), its = says && pointer && signUnder(pointer); over_.tip(says, pointer?.x ?? 0, pointer?.y ?? 0, its && its.on === active ? bodyOnPage(its.pen.id) : null) }
    no.frame(seconds)
    const grey = no.pointed()
    if (grey) over_.tip(grey, no.at().x, no.at().y)
    const where = new Map((folk?.at() ?? []).map((p) => [p.party.id, p]))
    const rope = r.escape || control || left ? null : ropeSays(ropes?.hand() ?? null)
    over_.hand(rope && { ...rope, lines: rope.rows, side: rope.at })
    if (inspect || tool || roped?.showing() || ropes?.holding() || garden.hand.holding() !== null || whole) sold.close()
    { const s = control || r.escape ? null : soldNow(); sold.frame(s, soldM, seconds) }
    { const l = laneNow(), says = l && wayNamed(areaOf(isle, active)!.site, l.cell); laneCard.frame(l && says ? { key: l.key, says, dug: l.is, cashM: isle.cashM } : null, l && squareBox(xOf(l.cell), yOf(l.cell), 1), seconds) }
    if (inspect || (tool && !left) || roped?.showing() || breed.isOpen() || ownDay.isOpen()) threatens.close()
    // How soon guards would be there, of whoever is spoken of: one of them a frame, till all are known.
    if (!control && !r.escape) {
      const of = inspect, rain = (g: { readonly area: HeartId; readonly pen: number }): boolean => comingOn(isle, r.tick).some((x) => x.area === g.area && x.pen === g.pen && x.storm)
      // With nobody named it lists them all.
      if (threatens.isOpen()) (threat?.all.length ? threat.all : isle.areas.flatMap((a) => canLeave(a).map((pen) => ({ area: a.id, pen })))).some((g) => worksOut(isle, g.area, [g.pen], rain(g)))
      else if (of?.kind === 'pen') worksOut(isle, active, [of.id], rain({ area: active, pen: of.id }))
      else if (of?.kind === 'building') worksOut(isle, active, canLeave(areaOf(isle, active)!))
    }
    threatens.frame(control || r.escape || r.cut || !threat ? null : {
      rows: threatens.isOpen() ? threat.all.flatMap((g) => threatRowOf(r, g.area, g.pen) ?? []) : [], pens: () => fenceRowsOn(r), of: (key) => { const { area, pen } = goer(key); return threatRowOf(r, area, pen) }, cashM: isle.cashM, storm: stormTold(r)?.row ?? null, noneYet: isle.outs === 0, later: laterFirst(r), last: lastSays(isle.ended),
    }, seconds)
    if (roped) roped.card(!control && !r.escape, seconds)
    else if (lines.has(active)) lines.now().card(false, 0)
    over_.frame(whole ? 99 : seconds, (id) => where.get(id) ?? null, saidHere?.at ?? null, (x, y) => underPanel((lying ??= [...hud.panels, ...ui.panels, ...breed.panels].map((el) => el.getBoundingClientRect())), x, y), whole ? 99 : paused ? 0 : seconds)
    const whom = hud.overWhom()
    if (whom) signs.add(whom.el, { at: whom.at, rank: RANK.alarm, about: whole ? [] : goingBodies(), stem: true })
    hud.ends(seconds)
    signs.set(panelsNow(false))
    // A shower comes with an escape in the rain, and passes a while after.
    if (r.escape?.case.rain) dryAt = clock + SHOWER
    else if (isStorming(isle.storms?.now, r.tick)) dryAt = Math.max(dryAt, clock + 1)
    rain = Math.max(0, Math.min(1, rain + (clock < dryAt ? seconds / 0.8 : -seconds / 5)))
    const light = ownDay.light(film.on() ? FILM_HOUR : hourSeen(), lights(), seconds)
    // The town's as well (D288): from the hour its first window lights, else its gate's lamp alone.
    const o = areaSpec(active), inTown = townLights(light.hour, r.isle.big?.came != null).map((l) => ({ ...l, x: l.x - o.x, z: l.z - o.z }))
    const byRoads = roadThingLights(waysOn(r.isle), r.isle.byRoad ?? []).map((l) => ({ ...l, x: l.x - o.x, z: l.z - o.z }))
    dusk.frame(light.hour, [...light.lights, ...inTown, ...byRoads], rain, seconds, [...(scene.stageOf(active)?.shining() ?? []), ...living.flatMap(({ id }) => { const s = areaSpec(id); return (scene.stageOf(id)?.shining() ?? []).map((l) => ({ ...l, x: l.x + s.x - at_.x, z: l.z + s.z - at_.z })) })], sits?.lens != null)
    // The pteranodons are heard where they are, and only from near enough to see them do it.
    const near = Math.max(0, 1 - view.half / SKY_SOUND.fromHalfM), here = areaSpec(active)
    for (const h of scene.stageOf(active)?.heard() ?? []) if (near > 0) cues.push({ sound: h.sound, at: { x: here.x + h.x, y: 0, z: here.z + h.z }, volume: 0.35 + 0.65 * near })
    for (const [id, t] of tens) { const s = areaSpec(id); cues.push(...t.heard({ x: view.x - s.x, z: view.z - s.z }, view.half).map((h) => ({ ...h, at: { x: s.x + h.at!.x, y: 2, z: s.z + h.at!.z } }))) }
    player?.play(cues, sits?.ears ?? null, hears(read))
    cues = []
    ownDay.rendered()
    if (prints.length) takePrint()
    // Last, when the panels and the signs over the ground are drawn too: the picture on the room's monitor is all of it (isle-1: the landing's sign over the hatchery).
    control?.rendered()
  }
  /** What the island sounds like from where the view stands: its sea, its animals, its guests (sound/scene.ts, the island's bed). */
  const hears = (read: ReturnType<typeof readIsle>): SoundScene => {
    const animals = read.areas.flatMap((a) => {
      const s = areaSpec(a.area.id), at = (c: number) => { const p = mid(c); return { x: s.x + p.x, z: s.z + p.z } }
      return [
        ...a.area.site.pens.map((p) => ({ at: at(p.corner), kind: p.species, hunts: isHunterKind(p.species), cents: voiceCents(p.genes) })),
        ...[...new Set(a.brood?.young.map((y) => y.young.species))].map((k) => ({ at: at(yardOf(a.area)), kind: k, hunts: false, herd: a.brood!.young.filter((y) => y.young.species === k).length, key: `yard:${k}` })),
        ...a.ranges.flatMap((q) => [q.range.prey, q.range.pack].flatMap((h) => (h ? [{ at: at(q.ground.cells[q.ground.cells.length >> 1]!), kind: h.kind, hunts: isHunterKind(h.kind), herd: h.n, key: `${a.area.id}:${q.range.id}:${h.kind}` }] : []))),
      ]
    })
    const guests = [...r.walks].flatMap(([id, w]) => { const n = w.run.parties.reduce((k, p) => k + p.size, 0); return n > 1 && !paused ? [{ at: { x: areaSpec(id).x + 360, z: areaSpec(id).z + 240 }, n }] : [] })
    const shore = Math.min(view.x + 60, view.z + 160, 3100 - view.x, 1900 - view.z)
    return { kind: 'island', centre: { x: view.x, z: view.z }, span: view.half * 2 * aspect(), coast: Math.max(0, Math.min(1, 1 - shore / 700)), town: TOWN, animals, guests }
  }
  /** The pen of whoever something he gave is about. */
  const placeOf = (g: Given): { readonly area: HeartId; readonly pen: number } | null => {
    if (g.who === undefined) return null
    for (const a of r.isle.areas) { const p = a.site.pens.find((x) => x.who === g.who); if (p) return { area: a.id, pen: p.id } }
    return null
  }
  /** The way from a line at the foot of the page to what it speaks of. */
  /** One new thing, in the words of whoever knows of it; false where that has been said. */
  const brings = (thing: Thing): boolean => {
    const { isle } = r
    switch (thing) {
      case 'hedge': { const minds = garden.wanted(); return minds !== null && once('hedge', null, HEDGE_FIRST(minds.pen, minds.kind, minds.n), 9) }
      case 'drawing': { const drawn = isle.drawings!.find((d) => d.shipped) ?? isle.drawings!.at(-1)!; return once('drawing', null, (drawn.shipped ? SAY.shipped : SAY.drawing)(drawn.name), 10) }
      case 'gondola': return once('gondola', null, SAY.gondola, 10)
      case 'area': return once(`buy:${isle.areas.length}`, null, SAY.buy, 8)
      // His card stands where a letter does, and has its three answers on it.
      case 'host': return !stoneOffer(isle) && !partyOffer(isle) && doAct({ do: 'host', says: 'asks' })
      default: return breed.brings(thing)
    }
  }
  /** With nothing said: the wish that opened, or what the money is for. */
  const hint = (read: ReturnType<typeof readIsle>): void => {
    const { isle } = r
    const h = view.half > WHOLE_FROM ? null : active
    // What somebody would like lies in the inbox, and nobody gives advice he has not asked for: only what is met for the first time is said (R442).
    // Whoever has given the counting away is not told to count (R422).
    if (!hostSees(isle) && read.heldBy === 'beds' && read.wanted > read.rooms + 6 && ofMonth(r.tick) > MONTH_TICKS / 5) {
      once('firstBeds', null, SAY.firstBeds, 8)
      if (isle.cashM < resortPriceM(isle) && isle.loanM < loanMostM(isle)) once(`bank:${isle.day}`, null, SAY.bank, 8)
      return
    }
    if (mayBring(brought, r.tick)) for (const thing of thingsReady(isle, looking ? null : h)) if (brings(thing)) { brought = { thing, at: r.tick, looked: false }; return }
  }

  let last = performance.now()
  const stop = start.headless ? null : eachFrame((t) => {
    const s = Math.min(0.1, Math.max(0, (t - last) / 1000))
    last = t
    step(s)
  }, () => over)
  const onHide = (): void => keep()
  window.addEventListener('pagehide', onHide)

  return {
    isle: () => r.isle,
    run: () => r,
    view: () => view,
    act: (a) => asked_(() => doAct(a)),
    enterLog: (e) => enterNow({ ...e, tick: r.tick }),
    skip(ticks) { for (let i = 0; i < ticks && isleRuns(r); i++) tickIsle(r) },
    answer() { if (!r.escape || control) return; finish(resultOf(playEscape(fieldOf(areaOf(r.isle, r.escape.area)!), r.escape.case, commander('good')))) },
    control: () => control,
    speed: setSpeed,
    step,
    enter,
    look(v) { opened = true; glide = null; movedFor = -1; view = v },
    zones: () => ({ tray: active, hand: handOn, full: handFull(), does: hand?.act ?? null, priceM: hand?.tried?.ok ? hand.tried.priceM : null, drawn: hand?.ground ?? null }),
    acts: () => done?.clicks.map((d) => d.act) ?? [],
    said(text) { line$ = null; speak({ who: null, line: text, seconds: 600 }) },
    signs: () => scene.boards(active).flatMap(({ left, top, width, height }) => { const s = signUnder({ x: left + width / 2, y: top + height / 2 }); return s && !s.tower ? [{ pen: s.pen.id, left, top, width, height }] : [] }),
    pageOf: (x, z) => scene.toScreen(x, z),
    handOn: () => (hand?.ground ? onPage(...hand.ground) : null),
    onPage() {
      const a = areaOf(r.isle, active), mpp = (2 * view.half) / Math.max(1, innerHeight), square = (c: number, side: number, up: number): Rect | null => groundBox([[0, 0], [side, 0], [0, side], [side, side]].flatMap(([i, j]) => (up ? [0, up] : [0]).map((y) => toPage((xOf(c) + i!) * M, (yOf(c) + j!) * M, y))))
      return {
        drawn: scene.boards(active).map((b, i) => ({ key: `board ${i}`, box: boardBox(b) })),
        animals: a?.site.pens.flatMap((p) => { const box = bodyOnPage(p.id); return box ? [{ pen: p.id, box }] : [] }) ?? [],
        track: lines.has(active) ? [...lines.drawnOn(active)].flatMap((c) => square(c, 1, 0) ?? []) : [],
        hotels: a?.resorts.flatMap((h) => { const k = h.side / 2, x = (xOf(h.corner) + k) * M, z = (yOf(h.corner) + k) * M, box = bodyBox(toPage(x, z), toPage(x, z, 26), (h.side * M * 0.8) / mpp); return box ? [{ id: h.id, box }] : [] }) ?? [],
      }
    },
    washes: () => washed,
    crew: () => crewWalk.where(),
    folk: () => [...tens].flatMap(([zone, t]) => t.where().map((m) => ({ ...m, zone, on: toPage(m.x, m.z, 1, zone) }))),
    six: () => six.where().map((m) => ({ ...m, on: toPage(m.x, m.z, 1) })),
    land,
    chasing: () => scene.stageOf(active)?.chasing() ?? false,
    parties: (area) => walkOf(r, area)?.parties ?? [],
    cost: () => scene.cost(),
    parts: () => scene.parts(),
    seat: { take: (ride) => { if (hasSeat(r)) seat.take(ride) }, stand: (x, z, yaw, hours = 'park') => { if (hasSeat(r)) { nights.choose(hours); nights.goes(active); seat.stand(x, z, yaw) } }, night: () => nights.at(), where: () => seat.where(), round: () => livingNow.map(({ id, metres, at }) => ({ id, metres, drawn: at !== null })), press: (code, down) => { const e = { code, repeat: false, preventDefault() {} } as unknown as KeyboardEvent; if (down) seat.key(e); else seat.released(e) }, up: (x, z) => scene.up(x, z), guests: () => guestsAt.filter((g) => !g.hidden), riders: () => [...(scene.stageOf(active)?.riding().values() ?? [])], herds: () => scene.stageOf(active)?.herds().map(({ x, z, kind }) => ({ x, z, kind })) ?? [], animal: (pen) => stoodAt.get(`pen:${pen}:animal`), faces: (yaw, pitch) => seat.faces(yaw, pitch), on: () => seat.on(), rides: () => seat.rides(), look: (dx, dy) => seat.look(dx, dy), end: () => seat.end() },
    dispose() {
      stop?.()
      over = true
      control?.dispose()
      window.removeEventListener('pagehide', onHide)
      for (const [k, f] of [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointerleave', onLeave], ['wheel', onWheel], ['contextmenu', onContext]] as const) canvas.removeEventListener(k, f as EventListener)
      for (const kind of ['pointermove', 'pointerdown'] as const) window.removeEventListener(kind, onMouse, { capture: true })
      window.removeEventListener('keydown', onKey)
      stopDulling()
      no.dispose()

      window.removeEventListener('keyup', onKeyUp)
      hand?.three?.dispose()
      garden.dispose()
      nights.dispose()
      seat.dispose()
      lines.dispose()
      crossed.made?.dispose()
      marks.dispose()
      offMarks.dispose()
      for (const b of backs.values()) b.marks.dispose()
      sideMarks.dispose()
      for (const k of keepsakes) k.dispose()
      card.dispose()
      ownCard.dispose()
      townCard.dispose()
      threatens.dispose()
      ending.dispose()
      land.dispose()
      zonesLit.dispose()
      camera.dispose()
      film.dispose()
      sold.dispose()
      laneCard.dispose()
      breed.dispose()
      hud.dispose()
      over_.dispose()
      ui.dispose()
      dusk.dispose()
      ownDay.dispose()
      scene.dispose()
      corner?.remove()
      player?.dispose()
      unmount()
      overlay.remove()
    },
  }
}
