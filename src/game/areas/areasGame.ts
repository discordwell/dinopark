/**
 * The island of areas in the page (`?areas=1`, and `?day=run` through the move; R251 to R254, R272 to R274): the zoo's
 * clock under it (core/areas/run.ts), the view that goes from the whole island down into an area and back, what is in the
 * hand, the zoo's own panels, people and living animals in the area in view, and the control screen when one of them is
 * out. The rules are src/core/areas; the drawing is areasScene.ts and areasUi.ts. Loaded for those addresses alone.
 */
import { Group, type Object3D } from 'three'
import { guestScale, handPreview, penDisplay, viewCrosses, waysPreview, type Placement } from '../../assets/looks/brochure/index.ts'
import { lampInk } from '../../assets/looks/brochure/garden/index.ts'
import { wornLight } from '../../assets/looks/brochure/corner/index.ts'
import { cornersOf, wearsAt } from '../../core/frontback/corners.ts'
import type { Goal, RoadKind } from '../../contract/journey.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { EntityView } from '../../contract/view.ts'
import type { SoundCue } from '../../contract/view.ts'
import { HEARTS, HOLD, ISLE_DAY, OURS, PLANES, RANGE, RESORT, RIDE, TOWN, areaSpec, heartOf, kindOf, type AreaId, type HeartId, type WishId } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { FB_VIEW } from '../../core/data/fbLook.ts'
import { goneBefore } from '../../core/areas/given.ts'
import { acrossLane } from '../../core/view/laneWay.ts'
import { yardReach, yardSays } from '../../core/view/yardReach.ts'
import { FETCHED } from '../../core/view/runWords.ts'
import { fetchAt, fetchOf, type Fetch } from '../builder/fetched.ts'
import type { AnimalPose } from '../builder/roam.ts'
import type { Walker } from '../builder/crowd.ts'
import type { Body } from '../builder/lived.ts'
import { FB_SPECIES } from '../../core/data/frontBack.ts'
import { SKY_SOUND } from '../../core/data/skySound.ts'
import { isHunterKind, type HunterKind, type PreyKind } from '../../core/data/island.ts'
import { RUN_CLOCK } from '../../core/data/running.ts'
import { areaAct, landIsle, loanMostM, resortPriceM, tryAct, type AreaAct, type AreaRefusal, type Tried } from '../../core/areas/acts.ts'
import { bigNow } from '../../core/areas/bigOne.ts'
import { dueOut, roadTo } from '../../core/areas/escapes.ts'
import { fieldOf } from '../../core/areas/night.ts'
import { bestWay, viewsLost, waysAt, type IsleWay } from '../../core/areas/facing.ts'
import { emptyOf, emptyPens, fenceM, fitsIn } from '../../core/areas/empty.ts'
import { fedIn, nearestPlace, type Found, type InHand, type Place } from '../../core/areas/places.ts'
import { litGround, type Lit } from '../../core/frontback/facing.ts'
import { cornerUnder, fitCells, fitCorners, partSide, type Part } from '../../core/areas/fits.ts'
import { savesNow, smallThings, type Small } from '../../core/areas/idle.ts'
import { LENT_M, groundOf, lent, newArea } from '../../core/areas/site.ts'
import { coasterById, readCoasters } from '../../core/frontback/coasterRead.ts'
import { betterRide, type Better } from '../../core/view/betterRide.ts'
import { loudCells, lookedAt, readIsle, viewCells, type AreaReading } from '../../core/areas/reading.ts'
import { coveredBy, fanOf, shadeOf } from '../../core/areas/net.ts'
import { atJeepGate, jeepGateCells, rangeLand, rangeNight, rectCells, reshaped } from '../../core/areas/range.ts'
import { readRide, rideAim, rideGates, rideOn } from '../../core/areas/ride.ts'
import { clickOf, goneOn, lastStep, numberOf, numbered, paidWith, setBy, takenBack, turnedRound, type Done, type Stood, type Undone } from '../../core/areas/undo.ts'
import { billsNext, enterIsle, isleRuns, restood, startIsle, tickIsle, walkOf, type IsleEntry, type IsleRun } from '../../core/areas/run.ts'
import type { IsleAsLeft } from '../../core/keep/isleKeep.ts'
import { leaseShareOf } from '../../core/areas/day.ts'
import { seenSo, standing } from '../../core/areas/parties.ts'
import { windowOver } from '../../core/areas/windowOver.ts'
import { ownDayNow } from '../../core/areas/ownDay.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { besideIt, spotsFor, type Spot } from '../../core/areas/partyAsks.ts'
import { mayBring, thingsReady, type Brought, type Thing } from '../../core/areas/pace.ts'
import { areaOf, areaPriceM, letterNow, nextArea, firstOf, inOrder, type Area, type Crate, type Given, type Happened, type Isle, type Lost, type Range, type ZooLeft } from '../../core/areas/state.ts'
import { towerNext, whereOf, type Where } from '../../core/areas/where.ts'
import { wishNow } from '../../core/areas/wishes.ts'
import { commander } from '../../core/control/commanders.ts'
import { playEscape } from '../../core/control/escape.ts'
import { resultOf, type EscapeResult } from '../../core/control/result.ts'
import { atItsRail } from '../../core/frontback/furnish.ts'
import { isRide } from '../../core/frontback/rides.ts'
import { H, KIND, N, TURNS, W, buildingsOf, cellOf, cheb, endsOf, isPath, penById, penEnds, sideOf, squareCells, xOf, yOf, type FbPen, type Had, type Sold, type Turn } from '../../core/frontback/park.ts'
import { isleDay, momentsOf } from '../../core/frontback/moments.ts'
import { DAY_TICKS, GATE_FROM, OPEN_TICKS, dayNamed, hourAt, ofDay, ridesOn, tickAt } from '../../core/running/clock.ts'
import { byNow, gateSays, guestSays, pathSays, thoughtSays, type Says } from '../../core/view/runView.ts'
import { BACK_HOME, FENCE_HELD, IS_OUT, POINTED, RUN_FIRST, SOLD, TOWER_WORDS } from '../../core/view/runWords.ts'
import { HEDGE_FIRST } from '../../core/view/gardenWords.ts'
import { cellOfSpot, middleOf as middleOfPiece, type StatueOf } from '../../core/frontback/pieces.ts'
import { squareOf } from '../../core/frontback/since.ts'
import { HAMMER_SAYS, LACK_FIRST, animalName } from '../../core/view/fbWords.ts'
import { mendOrder } from '../../core/frontback/view.ts'
import { towerCard } from '../../core/view/fbView.ts'
import type { Stage } from '../../gfx/stage.ts'
import { builtEntities, penEntities, wornBy } from '../builder/fbScene.ts'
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
import { GIVES_YOUNG, givesAsks, givesAway, isMuchGiven } from './gives.ts'
import { handNo, isleNo, islePurse } from './isleNo.ts'
import { esc, mountOverlay, money, moneyDelta } from '../builder/panels.ts'
import type { Rect } from '../builder/boxPlace.ts'
import { dullClicks } from '../running/dullClicks.ts'
import { openControl, readyControl, type ControlView } from '../control/controlScreen.ts'
import { createAnimalCard } from '../running/animalCard.ts'
import { asideFrom, intoRoom, underPanel } from '../builder/boxPlace.ts'
import { roundIt } from '../running/rideHand.ts'
import { createSoldCard } from '../running/soldCard.ts'
import { lastSold, soldName } from '../../core/frontback/sold.ts'
import { createAloud, type AtRail } from '../running/aloud.ts'
import { calledNow, inTheHall } from '../../core/areas/given.ts'
import { givenComes, givenRail } from '../../core/view/givenWords.ts'
import { createDusk, lampsAt, type Light } from '../running/dusk.ts'
import { createHud, letterNote, stampNote, type HudHandlers, type HudView } from '../running/hud.ts'
import { NEAR_HALF, barOf, type BarHandlers } from '../bar/seam.ts'
import { isleLetters, islePages } from './isleBar.ts'
import { nearOnIsle } from '../../core/view/nearIsle.ts'
import { ratingOf } from '../../core/view/ratingView.ts'
import { createLife } from '../running/life.ts'
import { KNOCKS } from '../running/atGlass.ts'
import { besidePanel, createOverheads } from '../running/overheads.ts'
import { createBeside } from '../running/beside.ts'
import { createPeople } from '../running/people.ts'
import { stairsIn, type Stairs } from '../running/stairs.ts'
import { NOBODY_PLAYS } from '../builder/playParts.ts'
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
import { ONE_OF, SAY_OWN } from './breedWords.ts'
import { createPortraits } from './portrait.ts'
import { areaEntities, crateStands, mid, nurseryPiece, rangeFence, resortPiece } from './areaEntities.ts'
import { createAreaGarden, type AreaGarden, type AreaPlanting } from './areaGarden.ts'
import { photograph, pictureIn } from '../running/picture.ts'
import { drawnWhole } from '../tech/drawnWhole.ts'
import type { Hung, Keepsake, Photo } from '../app/gameSave.ts'
import { createFilm } from './film.ts'
import { PRINT, createHisCamera } from './hisWall.ts'
import { BESIDE, PHOTO, createKeepsake, photoAt, photoFits, type KeepsakeWall, type PhotoAt } from './keepsake.ts'
import { createOwnDayPage } from './ownDayPage.ts'
import { FEET, hasSeat } from '../../core/areas/frontSeat.ts'
import { seatToTell } from '../../core/areas/seatTold.ts'
import { SEAT_TOLD } from '../../core/view/seatTold.ts'
import type { PenWays } from '../../core/areas/hatches.ts'
import { hatchToTell } from '../../core/areas/hatchTold.ts'
import { SEAT_WORDS } from '../../core/view/seatWords.ts'
import type { Round, Stand } from '../../core/geom/drawnWorld.ts'
import { FOV, createFrontSeat } from './frontSeat.ts'
import { createNearTalk } from './nearTalk.ts'
import { createGround } from './underfoot.ts'
import { createSeatAnswers } from './seatAnswers.ts'
import { createAtLid, heardUnder } from './atLid.ts'
import { createHatches } from './hatchAsk.ts'
import { createHatchMarks } from './hatchMarks.ts'
import { underLid } from './underLid.ts'
import { createAreaLines, type AreaLines } from './areaLine.ts'
import type { Shelf } from '../builder/shelves.ts'
import type { Held } from './areaStage.ts'
import { PLANE, createAreasScene, type IslandView } from './areasScene.ts'
import { OWN_DAY_SAYS, ownDayIs } from '../../core/view/ownDayView.ts'
import { DUSK_THANKS, PARTY_ENDS, PARTY_FROM, PARTY_GROUND, PARTY_HAND, PARTY_PAST, PARTY_THANKS, PRINT_SAYS, TILL_DUSK, givesOf } from '../../core/view/partyWords.ts'
import { ASHORE, atTheRail, heardThere, partyLacks, partyNames, partyNote, partyOffer, printNote, printOf, partyRow, shipFor, stoneOffer, tailOf } from './partyView.ts'
import { footOf, footSmall, mountAreasUi, type Ask, type Inspect, type Tab, type Tool, type UiHandlers, type UiModel } from './areasUi.ts'
import { askedAlready, wordOfRanges } from './fromRanges.ts'
import { ANIMAL_PLURAL, NEAREST_SAYS, askerOf, FOR_TOWER, GUESTS_AT_ONCE, LETTER_FROM, PAID_BY, REFUSED, ROOM_SAYS, SAY, SIGHT_NAME, ROOMS_EMPTY, SAFER, SAY_TOWN, STAMPED, THING, WINDOWS, WINDOW_OVER, WINDOW_WANTS, WISH_ASKED, wishMet } from './areasWords.ts'
import { LOST_SAYS, lostNote, spotAt } from './lostUi.ts'
import { SAY_HOST, createOfferSeek, hostAsk, seatsToo } from './hostUi.ts'
import { hostSees } from '../../core/areas/host.ts'
import type { ResortOffer } from '../../core/areas/hostOffer.ts'
import { painting } from './painting.ts'
import { TOWN_WORDS, postComes, townNote } from './townPost.ts'
import { ARRIVAL, inTheWay, onlyThey, tellsMoney, tellsRooms } from './arrival.ts'
import { createSeek } from './placeSeek.ts'
import { isDone, type Sets } from '../../core/areas/setBy.ts'
import { createLastSet } from './lastSet.ts'
import { createTownCard } from './ourTown.ts'
import { createCrewWalk, type CrewWalk } from './crewWalk.ts'
import { SPOT } from '../../core/data/scenery.ts'
import { asideFor, goesFor } from './aside.ts'
import { townLights } from './townLife.ts'
import { ON_ITS_WAY, asksHim, onItsWay } from './underWay.ts'
import { createWhoWasThere } from './whoWasThere.ts'
import { byTheCrates, createCarerStands } from '../running/carerStands.ts'
import { carerParts, carerSays } from '../../core/view/carerWords.ts'
import { isleTalk } from '../../core/view/isleTalk.ts'
import { saysMet, saysToday, visitNow, withTalk, type Sentence } from '../../core/view/keeperTalk.ts'
import { createReads, createSixByDay, lanesOf } from '../running/sixByDay.ts'
import { asPen, livingBy, livingIn, looseBy, looseIn, looseWho } from '../../core/areas/roamers.ts'
import { goodMorning, lateMorning } from '../../core/view/crewWords.ts'
import { huntToday, menOut } from '../../core/areas/crew.ts'
import { dinedLastNight, fedLastNight, ledLastNight, rodeHome, trainLastNight, whoWasThere } from '../../core/areas/deeds.ts'
import { broughtBy } from '../../core/areas/hunt.ts'
import { litterNow } from '../../core/areas/litter.ts'
import { campsNow, pictureHangs } from '../../core/areas/campsOut.ts'
import { createCamps } from './camps.ts'
import { TIMES } from './roadside.ts'
import { cardAct, roadHand, roadThingLights, roadThingView } from './roadHand.ts'
import { small } from '../../core/view/gardenView.ts'
import { AT_THE_BOTTLES, HEARD_IT_GO, LED, RODE, SEEN_TO } from '../../core/view/deedWords.ts'
import { forTheSquare, townAfter, type TownIs } from '../../core/areas/ourTown.ts'
import { createOwnCard, createOwnMoment, hisOwnIn, stillThere, type HisOwn } from './hisOwn.ts'
import { huntersOf } from '../../core/areas/hatchery.ts'
import { SAY_BROOD, others, pairSays, penLines, whoIs } from './broodWords.ts'
import { RED, nestWashes } from './broodHand.ts'
import { EGG, tipHtml } from './broodUi.ts'
import { lookoutPiece } from './cliffs.ts'
import { facesNet, lookoutLines, mastInHand } from './cliffHand.ts'
import { createGroundMarks, type Wash } from './groundMarks.ts'
import { animalOf, askOf, calendarOf, cameStrip, looseOf, senderOf, threatOf, wellAt, whyOf } from './isleView.ts'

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
  enter(id: AreaId): void
  /** Checks only: stands the view, with no glide. */
  look(v: IslandView): void
  /** Where a place of the island, metres, is on the page; and whether a pack is after its herd in the area in view. */
  pageOf(x: number, z: number): { x: number; y: number }
  /** The men who came home with him, those of the area in view: where each stands (R408). */
  crew(): ReturnType<CrewWalk['where']>
  /** And the six before it (R417). */
  six(): readonly { readonly who: string; readonly x: number; readonly z: number; readonly moves: boolean; readonly on: { x: number; y: number } | null }[]
  /** And those who sit by the roads this evening (R432), in the island's metres. */
  camps(): readonly { readonly who: string; readonly x: number; readonly z: number; readonly on: { x: number; y: number } }[]
  chasing(): boolean
  cost(): ReturnType<ReturnType<typeof createAreasScene>['cost']>
  parts(): ReturnType<ReturnType<typeof createAreasScene>['parts']>
  /** Checks only: the front seat of a ride of the area in view, taken as by its button, his head turned as by the mouse, and up again (R405). */
  readonly seat: { take(ride: number): void; /** Under the lid of a pen's hatch (R429), and where those of the area in view are. */ lift(pen: number): void; /** On his feet at a place of the area in view, in its metres (R444), and how high its ground is there. */ stand(x: number, z: number, yaw?: number): void; where(): Stand | null; press(code: string, down: boolean): void; up(x: number, z: number): number; /** Who is about in the area in view, in its metres: its guests, and those that carry one round the riding loop. */ guests(): readonly Walker[]; riders(): readonly Body[]; /** Those of its ranges' herds. */ herds(): readonly { readonly x: number; readonly z: number; readonly kind: string }[]; hatches(): readonly PenWays[]; /** Those written on the ground now. */ marks(): PenWays | null; animal(pen: number): AnimalPose | undefined; faces(yaw: number, pitch: number): void; on(): boolean; rides(): boolean; look(dx: number, dy: number): void; end(): void }
  dispose(): void
}

/** Half the view's height, metres, past which the whole island is in view and an area's tools are put away. */
const WHOLE_FROM = 470
/** Pixels of the photograph of a day of his own, as the zoo's last evening's. */
const OWN_PRINT = { width: 720, height: 450 }
/** What the island's clock goes at while a film is on, in times its first speed. */
const FILM_PACE = 0.3
/** And the hour it is lit at, whenever he looks at it: it was made that night, after dusk. */
const FILM_HOUR = 21.2
/** Milliseconds of a picture that go to reading the ground he is on his way to walk on (R444). */
const READS_MS = 4
/** How near he comes to the town he owns (R398), and what it is before he has done anything there. */
const TOWN_VIEW = 150, AS_IT_WAS: TownIs = {}
const NEAREST = 24
/** One notch of the wheel, and the seconds a glide takes. */
const ZOOM = 1.28
const GLIDE = 0.9
const PALETTE_SHARE = 0.15
/** The share of the window the money, the clock and what people ask for take at its right. */
const ASKS_SHARE = 0.15
/** Where news of eggs and young ones is told from: over the yard of the hatchery, or the nursery. */
const yardOf = (a: Pick<Area, 'nursery'> | undefined): number => (a?.nursery ? a.nursery.corner + W + 1 : cellOf(14, 9))
/** Seconds a line stands before another may take its place: a long one as long as it takes to read. */
const READ = 4
const NOBODY_RIDES: UiModel['riding'] = new Map()
/** Seconds money that came is held out beside the purse. */
const PAID_SECONDS = 7
/** Seconds with nobody speaking before advice nobody asked for. */
const BREATH = 5
/** Seconds without a click on the island after which he is waiting, and something small of his own may be named. */
const STILL = 12

const readFor = (text: string): number => Math.max(READ, text.length / FB_VIEW.readCharsPerSecond)
/** As many guests as an area's are heard as from under a lid in one of its pens. */
const FAR_CROWD = 14
/** How much higher a young one calls, in cents. */
const YOUNG_CENTS = 900
/** Pixels round a guest's feet inside which a click is on them. */
const GUEST_PICK = 13
/** Half the view's height an animal looked for is shown at, and the one that is out. */
const FOUND = 62, OUT_VIEW = 150
/** And the one he drew himself, in its yard: near enough to see its face (R392). */
const HIS_OWN = 30
/** Metres what is in hand stands up, its animal and its name board. */
const TALL = 12
/** Seconds of rain after an escape in it is over. */
const SHOWER = 14

/** What the hand says fits beside the pointer: of more lines than this the grey ones go first, then the last. */
const HAND_LINES = 7
const few = (lines: readonly string[]): readonly string[] => {
  const out = [...lines]
  // First what is said in passing, then what is good; what is wrong stays.
  for (const goes of [(l: string) => l.includes('class="dim"'), (l: string) => !/class="(n )?(bad|warn)"/.test(l)]) for (let i = out.length - 1; i > 0 && out.length > HAND_LINES; i--) if (goes(out[i]!)) out.splice(i, 1)
  return out.slice(0, HAND_LINES)
}

type Asked = { readonly kind: 'guest'; readonly id: number } | { readonly kind: 'path'; readonly cell: number } | { readonly kind: 'gate' }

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
  document.body.append(overlay)
  const unmount = mountOverlay(overlay)
  /** The page with one bar at its foot, where the address asks for it (src/game/bar/seam.ts). */
  const page = barOf(overlay)
  overlay.append(Object.assign(document.createElement('style'), { textContent: LETTER_CSS }))
  const scene = createAreasScene(stage, r.isle.seed)
  const marks = createGroundMarks(scene.over3d), hatchMarks = createHatchMarks(scene.over3d)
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
  /** An area for sale the view has gone down to: drawn whole and alive, as one of ours is. */
  let looking: HeartId | 'town' | null = null
  const lookingAt = (): HeartId | null => (looking === 'town' ? null : looking)
  let tab: Tab = 'animals'
  let tool: Tool | null = null
  /** One more resort, as the hotel manager offers it (R422); and the one he has gone to look at, with the resort in his hand. */
  let offer: ResortOffer | null = null, offered: ResortOffer | null = null
  let turn: Turn = 'south'
  let inspect: Inspect | null = null
  let asked: Asked | null = null
  let speed = 0, paused = false
  /** Ticks owed to the clock: the part of one between two. */
  let owed = 0
  let pointer: { x: number; y: number } | null = null
  /** The corner a fence began at, and the loop drawn so far. */
  let from: number | null = null
  /** One was crated up while the houses were open: the list stays as it is under his hand, and the animals' own is marked (day-4, D140). */
  let boxed = false
  /** How long the loop was before each click of it. */
  const clicksOf: number[] = []
  let line: number[] = []
  /** The pteranodon the view follows (R275). */
  let watch: number | null = null
  let line$: { who: HeartId | null; text: string; since: number; until: number; by?: WishId; as?: string } | null = fresh_ ? { who: null, text: SAY.landed, since: 0, until: 14 }
    : night ? r.isle.crew ? { who: null, text: SAY.mending, since: 0, until: 9 } : { who: null, text: SAY.morning(night.fallen), since: 0, until: 12 } : null
  // Before anybody speaks of anything one of those who came home with him says good morning (R408): who died is told of by them, and by nobody else.
  const morn = night && r.isle.crew ? goodMorning(r.isle.crew, r.isle.seed) : null
  if (morn) line$ = { who: null, as: morn.by, text: morn.text, since: 0, until: 16 }
  /** What somebody means to say: its words, or, as a function, its words for as long as it is so (R328). */
  type Line = string | (() => string | null)
  interface Said { readonly who: HeartId | null; readonly line: Line; readonly seconds: number; readonly wish?: WishId; readonly by?: WishId; readonly as?: string }
  const wordsOf = (l: Line): string | null => (typeof l === 'string' ? l : l())
  const waiting: Said[] = morn ? [{ who: null, line: SAY.mending, seconds: 8 }] : []
  /** The assistant's own voice, the zoo's (running/voice.ts): a line whose reason goes is taken back, and one that changes says what is so now. */
  const voice = createVoice({ react(text, seconds) { line$ = text === '' ? null : line$ && { ...line$, text, until: clock + seconds } }, reacting: () => line$?.text ?? null })
  let floats: { x: number; z: number; text: string; good: boolean; age: number }[] = []
  let clock = 0, lastSaid = -BREATH
  const said = new Set<string>()
  /** The day each area came to be too safe to be a thrill. */
  const tooSafe = new Map<HeartId, number>()
  /** How many of the island's events, and of the area in view's, this page has shown. */
  let toldTo = r.told
  const heard = new Map<HeartId, number>()
  /** The control screen, from the chair's turn to its turn back; seconds of play since the last escape was over. */
  let control: ControlView | null = null
  /** An escape a reload came in the middle of, until the chair has turned to it again. */
  let unfinished = r.escape ? start.left?.fight : undefined
  /** The first morning with none of them set down (R421, arrival.ts), when the first of them was, and whether he has asked what a day costs. */
  let alone = onlyThey(r.isle), firstSet: number | null = null, askedCosts = false
  let quiet = Math.max(0, r.tick - r.isle.lastOver) / RUN_CLOCK.ticksASecond
  let rain = 0, dryAt = -1
  let over = false
  /** The game's picture is to be taken with the next frame. */
  let pictured = true
  /** The view as it was before an animal looked at, or one that got out, took it. */
  let before: IslandView | null = null
  /** The area and the shelf that were open when an escape took the view to another. */
  let left: { readonly active: HeartId; readonly tab: Tab } | null = null
  /** The animal the view stays with, as it moves. */
  let staying: number | null = null
  /** The young one of the yard it goes along with, for as long as its card is open. */
  let beside: number | null = null
  /** The animal he drew himself has come (hisOwn.ts): nobody else speaks till he has seen it. */
  const own = createOwnMoment()

  const aspect = (): number => innerWidth / Math.max(1, innerHeight)
  const wholeIsle = (): IslandView => scene.whole(aspect(), ASKS_SHARE * words())
  let view = wholeIsle()
  let glide: { from: IslandView; to: IslandView; t: number; seconds: number } | null = null
  const glideTo = (to: IslandView, seconds = GLIDE): void => { glide = { from: view, to, t: 0, seconds } }

  // ---------------------------------------------------------------- the areas for sale, as a new owner would find them
  const fresh = new Map<HeartId, Isle>()
  const forSale = (): AreaReading[] => OURS.filter((h) => areaPriceM(r.isle, h) !== null).map((h) => {
    let i = fresh.get(h)
    if (!i) { i = { ...landIsle(r.isle.seed, { cashM: 0, crates: [] }), areas: [newArea(r.isle.seed, h, 0)] }; fresh.set(h, i) }
    return readIsle(i).areas[0]!
  })

  // ---------------------------------------------------------------- saying things
  /** The line that is up, as it was given. */
  let speaks: Said | null = null
  /** Letters and stamps that came while nobody was to speak. */
  let heldPost: Parameters<typeof hud.post>[0][] = []
  /** Nobody speaks and no letter comes: he has eyes for his own animal, or sits in a ride of his own. */
  const hushes = (): boolean => own.hushes(clock) || seat.on() || film.on()
  const post = (note: Parameters<typeof hud.post>[0]): void => { heardToday = true; if (hushes()) heldPost.push(note); else hud.post(note) }
  /** The town's picture of the zoo he left, till its morning (R420, townPost.ts); and whether something came or was said since this day's dawn. */
  let townPicture = start.fromTown ?? null, heardToday = true
  const townComes = (picture: Keepsake): void => {
    townPicture = null
    start.onTown?.()
    hangs([...onWall, { ...picture, day: r.isle.day + 1 }])
    post({ html: townNote(picture), seconds: 30, slows: true, letter: { key: 'town', from: TOWN_WORDS.from, says: picture.says, whole: `<img src="${esc(picture.url)}" alt="">` } })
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
    heardToday = true
    speaks = s
    line$ = { who: s.who, text, since: clock, until: clock + s.seconds, ...(s.by ? { by: s.by } : {}), ...(s.as ? { as: s.as } : {}) }
    voice.say(s.line, s.seconds)
    sound('advisor.say', 0.8)
  }
  /** `wish`: the wish it asks for, dropped if it is met while the line waits; `by`: the wish it speaks of, for who says it; `as`: somebody else of that heart's. */
  const say = (who: HeartId | null, line: Line, seconds = 6, wish?: WishId, by = wish, as?: string): void => {
    const s: Said = { who, line, seconds, ...(wish ? { wish } : {}), ...(by ? { by } : {}), ...(as ? { as } : {}) }, text = wordsOf(line)
    // A line stands long enough to be read before another takes its place.
    if (hud.slows() || hushes() || (line$ && line$.text !== text && clock < Math.min(line$.until, line$.since + readFor(line$.text)))) { if (text !== null && !waiting.some((w) => wordsOf(w.line) === text)) waiting.push(s); return }
    speak(s)
  }
  /** Of all that waits to be said this comes next: an answer to what he has just done, or what is so tonight. At the fastest speed a day's talk had stood before it (R419). */
  const ahead = (text: string): void => { const at = waiting.findIndex((w) => wordsOf(w.line) === text); if (at > 0) waiting.unshift(...waiting.splice(at, 1)) }
  /** How a tool is used is not said on once it is out of the hand. */
  const hush = (text: string): void => { if (line$?.text === text) line$ = null; const at = waiting.findIndex((w) => wordsOf(w.line) === text); if (at >= 0) waiting.splice(at, 1) }
  /** Said once: true when it was now. As a function it is said for as long as it is so. */
  const once = (key: string, who: HeartId | null, line: Line, seconds = 7, as?: string): boolean => { if (said.has(key) || wordsOf(line) === null) return false; said.add(key); say(who, line, seconds, undefined, undefined, as); return true }
  /** These words while this holds. */
  const while_ = (text: string, holds: () => boolean) => (): string | null => (holds() ? text : null)
  const wishSaid = new Map<HeartId, number>()
  const sayWish = (h: HeartId): void => { const w = wishNow(r.isle, h); if (w) say(h, () => (wishNow(r.isle, h)?.id === w.id ? WISH_ASKED(w.id, whereOf(r.isle, h, w.id), areaOf(r.isle, h)?.ranges.some((x) => x.pack !== null) === true)
 : null), 9, w.id) }
  /** An ask that was clicked: where it is done stays ringed till something else is done; and with the animal in hand that makes a tower (`tool`), the ground for it. */
  let shown: { readonly heart: HeartId; readonly wish: WishId; readonly tool: string | null } | null = null
  const ringNow = (): Where | null => { const w = shown && wishNow(r.isle, shown.heart); return shown && w?.id === shown.wish && active === shown.heart ? whereOf(r.isle, shown.heart, w.id) : null }
  /** The way from an ask to where it is done: its shelf, the card that has the button, or the one animal in hand that would make it so. */
  const showWhere = (h: HeartId): void => {
    const w = wishNow(r.isle, h), at = w && whereOf(r.isle, h, w.id)
    // Asked for, it is said now, whoever is speaking.
    line$ = null
    sayWish(h)
    if (!w || !at) return
    if (active !== h || looking || view.half > WHOLE_FROM) enter(h)
    putDown()
    inspect = asked = null
    const next = at.on === 'tower' ? at.tower : null, to = next?.with?.act
    if (at.on === 'shelf') { tab = at.shelf; if (at.tile === 'loop') hold({ kind: 'loop' }) }
    else if (at.on === 'range') inspect = { kind: 'range', id: at.range }
    else if (at.on === 'pen') find(h, at.pen)
    else if (!next!.with) find(h, next!.pen!)
    else {
      if (to?.do === 'site' && to.action.type === 'move') lift(to.action.id)
      else hold(to?.do === 'uncrate' ? { kind: 'crate', key: to.crate } : { kind: 'pen', species: next!.with.species })
      if (tool?.kind !== 'move') tab = 'animals'
      glideTo({ ...localOf(h, next!.with.corner), half: Math.min(view.half, 260) }, 0.9)
    }
    shown = { heart: h, wish: w.id, tool: next?.with ? JSON.stringify(tool) : null }
  }

  const localOf = (id: HeartId, cell: number): { x: number; z: number } => { const s = areaSpec(id), p = mid(cell); return { x: s.x + p.x, z: s.z + p.z } }
  const float = (at: { x: number; z: number }, text: string, good: boolean): void => { floats = [...floats, { ...at, text, good, age: 0 }].slice(-8) }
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
  /** Those of the lost whose letter is still to be shown, as soon as their picture is drawn. */
  const letters: number[] = []
  const lostOf = (key: number): Lost | undefined => r.isle.lost?.find((l) => l.key === key)
  const letterOf = (l: Lost): string | null => breed.grown(l.animal.species, l.animal.genes ?? {}, l.animal.coat)
  /** The letter of whoever has seen one of the lost (R331), read before anything more is said. */
  const lostLetters = (): void => {
    const l = letters.length ? lostOf(letters[0]!) : undefined
    if (letters.length && !l?.seen) { letters.shift(); return }
    const picture = l && letterOf(l)
    if (!l || !picture || control || r.escape) return
    letters.shift()
    showLost(l, picture)
  }
  const showLost = (l: Lost, picture: string | null): void => { post({ html: lostNote(r.isle, l, picture), seconds: 24, slows: true, from: l.animal.name }); sound('ui.card') }
  /** Whoever looks after the one that goes next has seen it begin, and says so once for each animal and cure, on no two days running (R332: three in a row got out before anybody named one). */
  let warned = -9
  /** Those who have been named to him as the next to try their fence, till they have been out (D340). */
  const tipped = new Set<string>(), named = (all: readonly { readonly area: HeartId; readonly pen: number }[]): void => { for (const g of all) tipped.add(nameOf(g.area, g.pen)) }
  const warnNow = (): void => {
    const t = threatOf(r, quiet)
    if (!t?.warns || !t.at || r.isle.day < warned + 2 || said.has(`warns:${t.why}`)) return
    said.add(`warns:${t.why}`)
    warned = r.isle.day
    named(t.soon)
    say(t.at.area, () => { const n = threatOf(r, quiet); return n?.why === t.why && !r.escape ? n.warns : null }, 14, undefined, undefined, 'The head keeper')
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
    else if (what === 'letter' && l.seen) { inspect = null; hud.putAway(); if (letters.includes(l.key)) letters.splice(letters.indexOf(l.key), 1); showLost(l, letterOf(l)) }
  }
  overlay.addEventListener('click', onLost)
  /** Money somebody here has paid and is still to be said, beside the purse, the first of it up until `paidTo`. */
  const paid: { readonly m: string; readonly for: string }[] = []
  let paidTo = 0
  /** What the island brought last by itself (core/areas/pace.ts): the next new thing has to wait for it. */
  let brought: Brought | null = null
  /** When the cruise line's people had their ride, and missed the boat for it (partyView.ts shipFor). */
  let shipMet: number | null = null
  const looked = (...things: Brought['thing'][]): void => { if (brought && !brought.looked && things.includes(brought.thing)) brought = { ...brought, at: r.tick, looked: true } }
  const letterUp = (): void => {
    const l = letterNow(r.isle)
    if (l) brought = { thing: 'letter', at: r.tick, looked: true }
    if (l) post({ html: letterNote(senderOf(l.id), l.ask, r.isle.letter.by, l.paysM, null, [], GUESTS_AT_ONCE), seconds: 12, slows: true, from: LETTER_FROM[l.id] })
  }

  /**
   * The one he drew has come: the clock goes back to its own pace, whoever was speaking waits, and there is a way to it (R392).
   */
  const ownComes = (m: HisOwn): void => {
    // On the page with a bar it waits in the inbox, and touches no clock (R442).
    if (page) {
      const key = `own:${m.kind}:${m.kind === 'egg' ? m.clutch : m.key}`
      ownLetters.set(key, m)
      return post({ html: '', seconds: 0, slows: false, letter: { key, from: SAY_OWN.who, says: `${SAY_OWN.head(m)}. ${SAY_OWN.says(m)}`, goes: true } })
    }
    if (speed > 0) speed = 0
    if (line$ && speaks && clock < Math.min(line$.until, line$.since + readFor(line$.text))) waiting.unshift(speaks)
    line$ = null
    own.comes(m, clock)
    sound('verdict.met')
    if (m.kind !== 'egg') cues.push({ sound: 'animal.call', at: null, volume: 0.3, by: m.species, cents: voiceCents(m.genes) + (m.kind === 'hatched' ? YOUNG_CENTS : 0) })
  }
  const ownLetters = new Map<string, HisOwn>()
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
    if (speed > 0 && asksHim(r.isle, h)) speed = 0
    switch (h.kind) {
      // Before anything else that morning brings: no letter comes till it is said.
      case 'greets': { const m = lateMorning(r.isle.crew!, r.isle.seed); if (m) { speak({ who: null, line: m.text, seconds: 14, as: m.by }); own.quiet(clock + 15) } break }
      case 'dawn':
        sound('park.chime', 0.7)
        morning = undefined
        heardToday = false
        pictured = true
        wallsOwn()
        keep()
        if (r.isle.letter.from === r.isle.day) letterUp()
        // The bill for larger planes stands with the others from now on: he says so as it comes (R327, R422).
        if (r.isle.host?.planes) say('landing', () => { const next = r.isle.host?.planes && PLANES.bigger[r.isle.planes]; return next ? SAY_HOST.ordered(next.seats, next.priceM) : null }, 9)
        break
      case 'planes':
        if (h.paidM !== null) { float({ x: areaSpec('landing').x + 24, z: areaSpec('landing').z + 9 * M }, moneyDelta(-h.paidM), false); sound('build.resort') }
        if (h.paidM !== null) say('landing', SAY_HOST.landed(h.seats), 7)
        // Not every day anew while he spends it as fast as it comes in.
        else once(`planesBack:${Math.floor(r.isle.day / 4)}`, 'landing', SAY_HOST.notNow, 7)
        break
      case 'dusk':
        if (h.day === 1) once('night', null, SAY.night)
        for (const { from, text, who } of DUSK_THANKS(r.isle.parties ?? [], h.day, (who) => partyNames(r.isle, { who: [who] })[0]!)) { say(null, text, 16, undefined, undefined, from); ahead(text); leads = { text, go: () => showFilm(who) } }
        break
      case 'plane': if (h.n !== 0) float({ x: areaSpec('landing').x + 24, z: areaSpec('landing').z + 9 * M }, `${h.n > 0 ? '+' : ''}${h.n} guests`, h.n > 0); break
      case 'mended': say(null, SAY.mended(nameOf(h.area, h.pen)), 5); break
      case 'out': {
        inspect = asked = null
        hud.putAway()
        sound('park.siren')
        sound('park.gasp')
        const names = h.pens.map((p) => nameOf(h.area, p))
        line$ = { who: null, text: `${IS_OUT(names)}${r.escape?.case.road ? ` ${SAY.farOff}` : ''}`, since: clock, until: clock + 5 }
        // Where it is, on the screen it happens on, before the chair turns.
        before = view
        staying = null
        left = { active, tab }
        setActive(h.area)
        const s = areaSpec(h.area), at = looseAt(areaOf(r.isle, h.area)!.site, h.pens[0]!)
        if (at) glideTo({ x: s.x + at.x, z: s.z + at.z, half: OUT_VIEW }, 0.7)
        break
      }
      case 'held': {
        const name = nameOf(h.area, h.pen)
        // Seen where the view is on it (life.ts, a spark where it meets the wire); said wherever he is.
        if (h.area === active && view.half <= WHOLE_FROM) of(lives, h.area, createLife).tries(h.pen)
        else { sound('relay.breaker', 0.4); say(null, [FENCE_HELD(name), wellAt(r.isle, h.area, [h.pen], 'wanted') ?? ''].join(' ').trim(), 7) }
        break
      }
      case 'back': {
        const { result, area } = h
        // Its keeper is by its gate as it comes home, whoever brought it, and by the gate of one that does not (R410).
        for (const a of result.animals) {
          const site = areaOf(r.isle, area)?.site, lost = a.fate === 'dead' || a.fate === 'gone', pen = site && (lost ? emptyOf(site, a.pen)?.empty.pen : penById(site, a.pen))
          if (pen?.carer !== undefined) keeperStands.stand(pen.carer, pen, area, r.isle.day, lost ? carerParts(pen.carer, pen, a.fate === 'dead' ? 'dead' : 'off', r.tick) : null)
        }
        // Whoever got away leaves its pen empty (R331): nobody new has it.
        const by = broughtBy(huntToday(r.isle))
        line$ = { who: null, text: BACK_HOME(result, () => null, by), since: clock, until: clock + FB_VIEW.reactSeconds * (by.length ? 2.1 : 1.6) }
        for (const a of result.animals) tipped.delete(a.name)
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
      case 'starved': once(`starved:${h.area}:${h.range}:${Math.floor(r.isle.day / 7)}`, h.area, SAY.starved(h.n, ANIMAL_PLURAL[h.of] ?? h.of), 7); break
      case 'shot':
      case 'sold': { const g = groundIn(h.area, h.range); if (g) float(g, `${h.n} ${h.kind} +$${h.paidM.toFixed(1)}M`, true); sound(h.kind === 'shot' ? 'day.lethal' : 'island.coin', 0.35); break }
      case 'letter': {
        const stamp = h.how === 'more' ? 'bridge' : h.how
        post({ html: stampNote(senderOf(h.id), stamp, r.isle.guests, h.ask, STAMPED[h.how](money(h.paidM), r.isle.letter.by)), seconds: 7, slows: false, from: LETTER_FROM[h.id], letter: { key: `stamp:${h.id}:${r.tick}`, from: LETTER_FROM[h.id], says: STAMPED[h.how](money(h.paidM), r.isle.letter.by), picture: senderOf(h.id).mark, ...(h.paidM > 0 ? { pays: `+${money(h.paidM)}` } : {}) } })
        if (h.paidM > 0) paid.push(PAID_BY(LETTER_FROM[h.id], h.paidM))
        sound(h.how === 'met' ? 'verdict.met' : h.how === 'late' ? 'verdict.metLate' : h.how === 'more' ? 'verdict.bridge' : 'verdict.missed')
        break
      }
      case 'ownDay': {
        const { day: d } = h, picture = ownPhoto?.says.startsWith(ownDayIs(d)) === true
        say(null, d.guests !== null ? OWN_DAY_SAYS.over(d, picture, picture && ownPhoto?.walled) : OWN_DAY_SAYS[d.walk.length ? 'today' : 'off'](d), 10)
        break
      }
      case 'party': {
        const { party: p } = h, names = partyNames(r.isle, p), from = PARTY_FROM(p)
        if (h.how === 'comes') {
          brought = { thing: 'letter', at: r.tick, looked: true }
          // One who asks for a day has a card of his own with two buttons, up till he is answered (partyView.ts partyOffer).
          if (isDone(p)) post({ html: partyNote(r.isle, p), seconds: 22, slows: true, from: PARTY_FROM(p) })
          sound('ui.letter')
          break
        }
        if (h.how === 'no') break
        if (h.how === 'met' && p.said === ASHORE) shipMet = r.tick
        if (h.how === 'met') { paid.push(PAID_BY(from, p.paysM)); sound('verdict.met') } else sound('verdict.missed', 0.6)
        if (h.how === 'met' && givesOf(p) === 'print') prints = [...prints, { who: p.who, from }]
        // Whoever writes has a name of his own, over the assistant's face.
        // What is said of the dusk to come is not said after it.
        const till = h.how === 'met' && ofDay(r.tick) < OPEN_TICKS ? TILL_DUSK(p.said) : null, on = r.isle.day
        if (till !== null) { say(null, while_(till, () => r.isle.day === on && ofDay(r.tick) < OPEN_TICKS), 8, undefined, undefined, from); ahead(till); break }
        const why = h.how === 'missed' && p.kind === 'sees' ? partyLacks(r.isle, p) : ''
        say(null, h.how === 'met' ? PARTY_THANKS(p, names) : h.how === 'not' ? PARTY_ENDS.gone(from, names[0]!) : PARTY_ENDS.missed(from, why), why ? 12 : 8, undefined, undefined, h.how === 'met' ? from : undefined)
        if (h.how === 'met') ahead(PARTY_THANKS(p, names))
        break
      }
      case 'seen': letters.push(h.key); break
      case 'given': {
        const text = givenComes(h.given, h.name), at = placeOf(h.given)
        say(null, text, 10)
        if (at) leads = { text, go: () => find(at.area, at.pen) }
        break
      }
      case 'fetched': {
        const at = h.home ? middleOf(h.area, h.pen ?? -1) : null
        if (at) float(at, `${h.name} is home`, true)
        if (h.home) sound('island.crate')
        say(null, h.home ? LOST_SAYS.home(h.name, h.pen !== null) : LOST_SAYS.ran(h.name), 9)
        break
      }
      case 'laid': case 'nurse': case 'hatched': case 'grown': case 'got': case 'home': case 'word': case 'jar': case 'order': if (h.kind === 'order' && h.key === 1) brought = { thing: 'orders', at: r.tick, looked: false }; breed.tell(h); break
      case 'wish':
        // What was asked for is done: the asking gives way.
        if (line$?.by === h.id) line$ = null
        say(h.heart, `${wishMet(h.id, readIsle(r.isle))} ${moneyDelta(h.paidM)}`, 7, undefined, h.id)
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
    // What he has heard of a keeper is no click of his: the last he has built is still the last, and Z takes that back (R417).
    if (e.kind === 'act' && e.act.do === 'heard') { if (done?.isle === was) done = { ...done, isle: r.isle }; keep(); return true }
    didAt = clock
    // What he did not do himself, an animal out among it, is the clock's.
    done = e.kind === 'act' ? { tick: r.tick, clicks: [...clicks, { act: e.act, before: was }], isle: r.isle } : clicks.length && e.kind !== 'big' ? { tick: r.tick, clicks, isle: was } : null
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
    // A film is looked at in its own time: at the fastest speed it had been morning before it was over.
    if (film.on() && !control && !isStopped()) return FILM_PACE * RUN_CLOCK.ticksASecond
    const held = control || isStopped() ? null : seat.pace()
    if (held !== null) return held
    // While he lays out a day of his own the clock waits for him: an animal had got out over it (seen 2026-12-26).
    if (paused || control || isStopped() || ownDay.isOpen()) return 0
    // People are seen to run, whatever the speed, before the chair turns.
    if (r.escape) return RUN_CLOCK.ticksASecond
    const chosen = RUN_CLOCK.speeds[speed]!, slow = ownDay.pace()
    if (slow !== null) return slow * chosen
    return (hud.slows() ? (chosen > 1 ? 1 : RUN_CLOCK.letterSpeed) : chosen) * RUN_CLOCK.ticksASecond
  }
  /** What comes over the player: asked in his own seconds, kept in the log. */
  const comes = (): void => {
    if (r.escape || r.cut) return
    if (ofDay(r.tick) === 0) start.onSoon?.(r, false)
    // While he sits in a ride of his nothing breaks out.
    if (seat.on()) return
    if (bigNow(r, quiet)) { enterNow({ tick: r.tick, kind: 'big' }); return }
    if (own.keepsPeace(clock)) return
    // As in the zoo, a test ride comes home first.
    if (lines.has(active) && lines.now().testing()) return
    const c = dueOut(r, quiet)
    if (!c) return
    if (c.held === null) return void enterNow({ tick: r.tick, kind: 'out', area: c.area, case: c.case })
    // The fence held: as after an escape, nothing tries again for a while.
    quiet = 0
    enterNow({ tick: r.tick, kind: 'held', area: c.area, pen: c.held, case: c.case.kind })
  }
  const runClock = (seconds: number): number => {
    const ticks = rate()
    if (!isleRuns(r)) { owed = 0; return 0 }
    if (!paused && !isStopped() && !ownDay.isOpen() && !seat.on()) quiet += seconds
    owed += seconds * ticks
    while (owed >= 1 && isleRuns(r)) { tickIsle(r); owed--; comes() }
    if (!isleRuns(r)) owed = 0
    if (leaseShareOf(r.isle, r.inM) >= 0.5) once('lease', null, SAY.leaseFirst(HOLD.clearM, HOLD.leaseShare))
    if (r.isle.cashM < 0) once('debt', null, () => (r.isle.cashM >= 0 ? null : r.isle.loanM < loanMostM(r.isle) ? SAY.debt : SAY.debtFull))
    return paused ? 0 : (seconds * ticks) / RUN_CLOCK.ticksASecond
  }
  const finish = (result: EscapeResult): void => {
    quiet = 0
    enterNow({ tick: r.tick, kind: 'result', result })
    // The builder as it was left.
    if (before) { view = before; before = null; glide = null }
    if (left) { ({ active, tab } = left); left = null }
  }
  const giveEscape = (): void => {
    if (r.escape && !control && !start.headless) readyControl(stage, fieldOf(areaOf(r.isle, r.escape.area)!), r.escape.case)
    if (control || over || isleRuns(r)) return
    // The big one comes the same way, and does not turn back.
    const cut = r.cut ? (): void => { over = true; start.onCut?.(r) } : undefined
    if (cut && (!r.escape || start.headless)) return cut()
    if (!r.escape || start.headless) return
    control = openControl({ stage, overlay }, fieldOf(areaOf(r.isle, r.escape.area)!), r.escape.case, finish, { big: cut, left: unfinished, ordered: keep, first: r.isle.met.length <= 1 || (r.isle.outs <= 1 && 'guards') })
    unfinished = undefined
  }

  // ---------------------------------------------------------------- acts
  /** The button that is being answered has asked by itself. */
  let asksItself = false
  const asked_ = (act: () => boolean): boolean => { asksItself = true; try { return act() } finally { asksItself = false } }
  /** The last herd sold off a range, while the day lasts. */
  let herdSold: UiModel['herdSold'] = null, herdDay = -1
  /** `why`: what is said of a refusal, where the page knows more of it than the rules. */
  const doAct = (a: AreaAct, at?: number, why: (r: AreaRefusal) => string = (q) => isleNo(r.isle, a, q)): boolean => {
    const yard = (): string[] => r.isle.areas.flatMap((x) => (x.brood?.young ?? []).map((y) => y.name)), had = yard()
    const out = tryAct(r.isle, a)
    if (!out.ok) { no.say(why(out.refusal)); return false }
    // Nothing much is given away at one press: what has not asked by its own button is asked about beside it (gives.ts).
    const gives = asksItself ? null : givesAway(r.isle, a)
    if (isMuchGiven(gives, r.isle.cashM) && !no.ask(JSON.stringify(a), givesAsks(r.isle, a, gives))) { sound('ui.click', 0.6); return false }
    const stood = 'area' in a ? areaOf(r.isle, a.area as HeartId)?.site : undefined
    if (!enterNow({ tick: r.tick, kind: 'act', act: a })) return false
    const boxed = stood && 'area' in a && !(a.do === 'site' && a.action.type === 'decor' && a.action.crate !== 'dear') ? cratedBy(stood, areaOf(r.isle, a.area as HeartId)!.site) : null
    if (boxed) say(null, CRATED.did(boxed.names, boxed.n), 7)
    // As in the zoo: what was sold can be had back while the day lasts (D68).
    // One he made something of is fetched (R391): sold off its card, or sent to whoever wrote for one.
    const went = a.do === 'site' && a.action.type === 'sell' ? { area: a.area, pen: a.action.id } : a.do === 'send' && a.from.kind === 'pen' ? { area: a.from.area, pen: a.from.pen } : null
    if (went) isFetched(went.area as HeartId, went.pen)
    if (a.do === 'site' && a.action.type === 'sell') { soldIn = a.area; const s = soldNow(); if (s) sold.show(s) }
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
    if (f) { fetches.push({ area, of: f, tick: r.tick, t: 0 }); say(null, FETCHED(p.name, left.empty.to), 9) }
  }
  /** Where the last sale was. */
  let soldIn: HeartId | null = null
  const soldNow = (): Sold | null => { const a = soldIn && areaOf(r.isle, soldIn); return a ? lastSold({ sold: a.site.sold, day: r.isle.day }) : null }
  /** What it costs to have it back on this ground: an animal brings what its own build is worth, and its fence (core/areas/acts.ts). */
  const soldM = (): number => { if (!soldIn || !soldNow()) return 0; const out = tryAct({ ...r.isle, cashM: LENT_M }, { do: 'site', area: soldIn, action: { type: 'unsell' } }); return out.ok ? out.priceM : soldNow()!.priceM }
  function unsell(): void {
    const s = soldNow()
    if (!s || !soldIn) return no.say(NOTHING_BACK)
    const name = soldName(s) || SOLD.house, area = soldIn, m = soldM()
    if (doAct({ do: 'site', area, action: { type: 'unsell' } }, undefined, (q) => (q.code === 'cash' ? SOLD.cash(name, money(m)) : SOLD.taken(name)))) {
      sound('ui.place')
      say(null, SOLD.again(name), 4)
      if (s.pen) find(area, s.pen.id)
    }
  }
  /** Which of the clicks since the clock last moved is spoken of: the one that set down what is looked at, or the last that set anything down here. */
  const setNow = (): number => {
    if (!done || backFor <= 0 || done.tick !== r.tick || done.isle !== r.isle || r.escape || r.cut || control) return -1
    const { clicks } = done, i = inspect && 'id' in inspect ? clickOf(clicks, active, inspect.id) : -1
    if (i >= 0) return i
    const last = clicks.findLast((d) => setBy(d) !== null), s = last && setBy(last)
    return s?.area === active ? clickOf(clicks, active, s.id) : -1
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
    const out = takenBack(today.clicks, i)
    if (!out || out.isle.cashM < Math.min(0, r.isle.cashM)) return no.say(BACK_STUCK)
    madeSo(out, step, 'back')
  }
  /** The square a click was about, for what is said over it and for the view. */
  const cellFor = (step: Done): { readonly area: HeartId; readonly cell: number } | null => {
    const s = setBy(step), { act: a, before: was } = step
    if (a.do === 'site') { const cell = squareOf(a.action, areaOf(was, a.area)!.site); return cell >= 0 ? { area: a.area, cell } : null }
    const cell = s ? areaOf(r.isle, s.area)!.site.owner.indexOf(s.id) : -1
    return s && cell >= 0 ? { area: s.area, cell } : null
  }
  /** The island is as these clicks make it, one of them turned or gone. */
  const madeSo = (out: Undone, step: Done, how: 'turn' | 'back'): void => {
    const isle = numbered(out.isle, r.isle), m = isle.cashM - r.isle.cashM, at = cellFor(step), set_ = setBy(step)
    restood(r, isle)
    done = { tick: r.tick, clicks: out.done, isle }
    if (at && how === 'back' && !looking && view.half <= WHOLE_FROM) {
      if (at.area !== active) setActive(at.area)
      const p = localOf(at.area, at.cell), q = scene.toScreen(p.x, p.z, 0)
      if (q.x < 0 || q.y < 0 || q.x > innerWidth || q.y > innerHeight) glideTo({ ...p, half: view.half }, 0.7)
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
    const s = setBy(clicks[i]!)!, back = takenBack(clicks, i), area = areaOf(r.isle, s.area)!
    const name = area.site.pens.find((p) => p.id === s.id)?.name ?? THING(area, s.id)
    backKept = { of: clicks[i]!.act, n: clicks.length, at: didAt, is: back ? { id: s.id, backM: back.isle.cashM - r.isle.cashM, paidM: paidWith(done!, i), turns: turnedRound(clicks, i) !== null, key: String(numberOf(clicks[i]!)), name: `${name.charAt(0).toUpperCase()}${name.slice(1)}, just set down` } : null }
    return backKept.is
  }
  /** Turned where it stands, or taken back whole, as if it had been so from the first. */
  const setAgain = (how: 'turn' | 'back', id?: number): boolean => {
    const i = setNow() < 0 ? -1 : id === undefined ? setNow() : clickOf(done!.clicks, active, id)
    if (i < 0) return false
    const { clicks } = done!, out = how === 'turn' ? turnedRound(clicks, i) : takenBack(clicks, i)
    if (!out) { no.say(how === 'turn' ? MOST.turn : BACK_STUCK); return true }
    madeSo(out, clicks[i]!, how)
    return true
  }
  /** Every event since the last time, told. */
  const news = (): void => {
    const fresh = r.told > toldTo ? r.events.slice(toldTo - r.told) : []
    toldTo = r.told
    for (const h of fresh) tell(h)
    const word = fresh.some((h) => h.kind === 'dawn') && !askedAlready(r.isle, fresh) ? wordOfRanges(r.isle, (key) => said.has(key)) : null
    if (!word) return
    const { key, text, as, area, range } = word
    once(key, null, text, 10, as)
    leads = { text, go: () => { enter(area); lastSet.to({ card: range }); inspect = { kind: 'range', id: range } } }
  }
  /** What is in hand may be set down in another area: one of ours in its crate, or taken up with its pen. */
  const carries = (t: Tool | null): boolean => t?.kind === 'crate' || (t?.kind === 'move' && areaOf(r.isle, t.from)?.site.pens.some((p) => p.id === t.id) === true)
  /** Something is in his hand, of the garden's and the rides' too: whoever has written waits, folded to a row (D311). */
  const handFull = (): boolean => tool !== null || carried !== null || garden.hand.holding() !== null || lining()
  /** Everything but the line's own hand. */
  const putDownAll = (): void => { garden.hand.putDown(); tool = null; from = null }
  const putDown = (): void => { garden.hand.putDown(); if (lines.has(active)) lines.now().putDown(); turned = false; tool = offered = null; from = null; for (const told of [SAY.loop, SAY.range, SAY.give, ...(lesson ? [lesson] : [])]) hush(told); lesson = null }

  const enter = (id: AreaId): void => {
    const owned = areaOf(r.isle, id)
    staying = null
    looking = !owned && id !== 'lake' ? id : null
    if (owned) { setActive(id as HeartId); glideTo(scene.over(id, aspect(), PALETTE_SHARE * words())) } else glideTo({ ...scene.over(id, aspect(), 0), half: scene.over(id, aspect(), 0).half * 1.7 })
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
  const setActive = (id: HeartId): void => {
    looking = null
    if (id === active) return
    lines.left(active)
    lastSet.to('area')
    active = id
    inspect = asked = null
    garden.hand.putDown()
    // An animal taken up goes along by road (breeds-3: "Move" let go of it on the island's map); a yard stays in its area.
    if (tool && (['range', 'loop', 'mast', 'lookout'].includes(tool.kind) || (tool.kind === 'move' && !carries(tool)))) putDown()
    if ((tab === 'loop' && kindOf(id) !== 'stables') || (tab === 'young' && !areaOf(r.isle, id)?.brood)) tab = 'animals'
    watch = null
    // What is said of the gold and the red is said of the ground in view.
    if (lesson) { hush(lesson); lesson = null }
    if (tool && areaOf(r.isle, id)) { nestsLesson(tool); violetLesson() }
    // The cliffs open on their net until somebody can see it.
    const cliffs = areaOf(r.isle, id)?.sky
    if (cliffs && !cliffs.lookouts.length) tab = 'net'
    else if (tab === 'net' && !cliffs) tab = 'animals'
    if (!areaOf(r.isle, id)) return
    const seen = r.isle.wishes[id] ?? 0
    if (wishNow(r.isle, id) && wishSaid.get(id) !== seen) { wishSaid.set(id, seen); sayWish(id) }
  }
  /** The view goes to an animal of the player's, and its card opens. */
  const find = (area: HeartId, pen: number): void => {
    const at = middleOf(area, pen)
    if (!at) return
    setActive(area)
    putDown()
    staying = null
    glideTo({ ...at, half: FOUND * 1.9 }, 1.1)
    look(pen)
    sound('ui.card', 0.7)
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
    const p = partOf(t), a = readIsle(r.isle).areas.find((q) => q.area.id === active)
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
    const same = JSON.stringify(t) === JSON.stringify(tool)
    // Opening the riders' tab has put the loop in his hand: a click on its tile is no wish to be rid of it (day-2, 2026-12-24). It says again how it is drawn; Escape lets go.
    if (same && t?.kind === 'loop') { say(null, SAY.loop, 9); sound('ui.pick', 0.7); return }
    putDown()
    inspect = asked = null
    // Nothing lies under what is carried, and the view follows nobody while it is (day-4, D136: words over words with a ride's card open).
    staying = null
    if (t && lines.has(active)) lines.now().close()
    if (!same && t) {
      lastSet.to('tool')
      tool = t
      if (t.kind === 'loop') { const g = rideGates({ id: active }); if (!g || line[0] !== g.out) { line = g ? [g.out] : []; clicksOf.length = 0 } tab = 'loop'; once('loop', null, SAY.loop, 9) }
      if (t.kind === 'range') once(t.give ? 'give' : 'range', null, t.give ? SAY.give : SAY.range, 8)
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
      boxed = false
      if (t === 'rides') looked('drawing', 'gondola')
      else if (t === 'garden') looked('hedge')
      else if (t === 'build') looked('nursery')
      putDown()
      sound('ui.click', 0.6)
      // The riders' tab has one thing to do while there is no loop.
      if (t === 'loop' && !areaOf(r.isle, active)?.ride) hold({ kind: 'loop' })
    },
    hold(t) { shown = null; hold(t) },
    whole() { watch = null; glideTo(wholeIsle()); if (!carries(tool)) putDown(); inspect = asked = null; staying = null; sound('ui.click', 0.6) },
    enter,
    find,
    buy(id) {
      if (!doAct({ do: 'buy', area: id })) return
      hush(SAY.buy)
      sound('park.plot')
      const h = id as HeartId
      setActive(h)
      wishSaid.set(h, r.isle.wishes[h] ?? 0)
      glideTo(scene.over(id, aspect(), PALETTE_SHARE * words()), 1.6)
      sayWish(h)
      if (HEARTS.every((x) => firstOf(r.isle, x))) once('wild', null, SAY.wild, 11)
    },
    close() { inspect = null },
    wheel(e) { onWheel(e) },
    line() {
      const go = line$?.text === leads?.text ? leads?.go : undefined
      if (line$) line$ = { ...line$, until: clock }
      leads = null
      go?.()
    },
    garden(action, data) {
      lastSet.to('tool')
      inspect = asked = null
      if (tab === 'rides') { putDownAll(); lines.now().shelfDid(action, data); return }
      if (lines.has(active)) { lines.now().putDown(); lines.now().close() }
      tool = null
      garden.hand.pressed(action, data)
    },
    act(name, d) {
      const id = Number(d.id ?? d.pen ?? d.range), area = active
      switch (name) {
        case 'walk': walkSign(); break
        case 'turn': turnHand(); break
        case 'turnSet': setAgain('turn', id); break
        case 'takeBack': setAgain('back', id); break
        case 'planes': if (doAct({ do: 'planes' })) sound('build.resort'); break
        case 'host': if (r.isle.host?.says !== d.v) tellHost(d.v as 'yes' | 'no'); break
        case 'spotters': if (doAct({ do: 'spotters', area, resort: id, on: d.v === '1' })) sound('ui.click'); break
        case 'hostShow': toOffer(); break
        case 'hostLeave': if (doAct({ do: 'host', says: 'leave' })) { sound('ui.click', 0.6); if (offered) putDown() } break
        case 'town': if (doAct({ do: 'town' })) { sound('verdict.last'); say(null, SAY.town, 9) } break
        case 'ourTown': toTown(); break
        case 'lot': if (doAct({ do: 'lot', area, range: Number(d.range), kind: d.kind as PreyKind | HunterKind })) { sound('island.crate'); warnRange(Number(d.range)) } break
        case 'wish': showWhere(d.v as HeartId); break
        // Whom somebody has written about: the view goes there.
        case 'party': {
          const p = r.isle.party, at = partyRow(r.isle)?.at
          if (at) find(at.area, at.pen)
          // What he is to set there comes into the hand, over the ground on which it counts.
          if (at && p?.sets && p.sets.piece !== 'ride') toSet(p.sets, at)
          // And what he wrote is read again.
          if (p && isDone(p) && hud.empty()) hud.post({ html: partyNote(r.isle, p), seconds: 22, slows: true, from: PARTY_FROM(p) })
          break
        }
        case 'flyer': if (doAct({ do: 'flyer', area })) { sound('island.crate'); const f = areaOf(r.isle, area)!.sky!.flyers.at(-1)!; inspect = { kind: 'flyer', id: f.id }; putDown() } break
        case 'nameFlyer': doAct({ do: 'dressFlyer', area, flyer: id, name: d.v! }); break
        case 'paintFlyer': if (doAct({ do: 'dressFlyer', area, flyer: id, coat: d.v! })) sound('ui.click'); break
        case 'sellFlyer': if (doAct({ do: 'sellFlyer', area, flyer: id })) { inspect = null; watch = null; sound('island.coin') } break
        case 'watch': watch = watch === id ? null : id; sound('ui.click'); break
        // For those who sit by the road (R432): their card stays open, and they get up and use it.
        case 'forThem': if (doAct(cardAct(r.isle, d.key as Goal, d.v as RoadKind))) sound('ui.place', 0.8); break
        case 'unmast': if (doAct({ do: 'mast', area, cell: id, down: true })) { inspect = null; sound('island.coin') } break
        case 'moveLookout': { tool = { kind: 'lookout', moving: id }; const l = areaOf(r.isle, area)?.sky?.lookouts.find((q) => q.id === id); if (l) turn = l.turn; inspect = null; sound('ui.pick'); break }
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
          // Said while it is in its crate, and no longer (breeds-2: she spoke of Hazel's crate when Hazel stood in her pen).
          once('crateYoung', 'hatchery', while_(SAY_BROOD.crate(r.isle.crates.at(-1)!.name), () => r.isle.crates.some((c) => c.key === key)), 9)
          sound('island.crate')
          break
        }
        case 'sellCrate': if (doAct({ do: 'sellCrate', crate: id })) { sound('island.coin'); putDown() } break
        case 'move': lift(id); break
        case 'moveResort': { tool = { kind: 'resort', moving: id }; const s = areaOf(r.isle, area)?.resorts.find((q) => q.id === id); if (s) turn = s.turn; inspect = null; sound('ui.pick'); break }
        case 'moveNursery': { tool = { kind: 'nursery', moving: id }; const n = areaOf(r.isle, area)?.nursery; if (n) turn = n.turn; inspect = null; sound('ui.pick'); break }
        case 'guardsGo': if (doAct({ do: 'site', area, action: { type: 'sell', id, back: true } })) { inspect = null; sound('ui.place') } break
        case 'placeSign': if (site$({ type: 'placeSign', id, up: d.up === '1' })) sound('ui.click'); break
        case 'pullDown': if (doAct({ do: 'pullDown', area, resort: id })) { inspect = null; sound('ui.place') } break
        case 'moveIn': if (doAct({ do: 'swap', area, pen: id, from: JSON.parse(d.at!) as Extract<AreaAct, { do: 'swap' }>['from'] })) { sound('island.crate'); find(area, id) } break
        case 'refill': if (doAct({ do: 'refill', area, pen: id, species: d.kind as SpeciesId })) { sound('island.crate'); find(area, id) } break
        case 'hide': { putDown(); inspect = asked = null; tab = 'garden'; const row = garden.hide(), s = areaSpec(area); if (row) glideTo({ x: s.x + row.x, z: s.z + row.z, half: Math.min(view.half, 190) }, 0.9); break }
        case 'photo': if (!photoDown()) carryPhoto(); break
        case 'wall': inspect = null; breed.open({ kind: 'book', tab: 'wall' }); sound('ui.card'); break
        case 'layRow': if (garden.row()?.lay()) { sound('ui.place'); garden.hand.putDown(); tab = 'young' } break
        case 'showRoom': { const b = tool && goldOf(tool); if (b) glideTo({ ...localOf(area, b.corner), half: Math.min(view.half, 260) }, 0.9); break }
        case 'makeRoom': {
          const f = place
          if (f?.makes) { const { act, id: of, to } = f.makes; if (doAct(act, to?.corner)) { sound(of < 0 ? 'build.yard' : 'ui.place'); hand = null } } else if (f?.elsewhere) enter(f.elsewhere.area)
          break
        }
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
    },
  }
  const ui = mountAreasUi(overlay, uiDoes)
  /** What the hotel manager is told (R422), at his question or at the switch in the Build list. */
  const tellHost = (says: 'yes' | 'no' | 'later'): void => {
    if (!doAct({ do: 'host', says })) return
    looked('host')
    sound(says === 'yes' ? 'verdict.met' : 'ui.click', says === 'yes' ? 0.6 : 1)
    if (says !== 'later') once(`host:${says}`, 'landing', SAY_HOST.told[says], 6)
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
  const lift = (id: number): void => {
    const site = areaOf(r.isle, active)?.site, was = site?.pens.find((q) => q.id === id) ?? site?.buildings.find((q) => q.id === id)
    if (was) turn = was.turn
    lastSet.to('tool')
    putDown()
    tool = { kind: 'move', id, from: active }
    inspect = null
    staying = null
    sound('ui.pick')
    violetLesson()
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
  const plants = (action: Extract<AreaAct, { do: 'site' }>['action']): boolean => {
    const t = tryAct(r.isle, { do: 'site', area: active, action }), spot = action.type === 'decor' ? action.put[0]?.spot : undefined
    // What costs a million or more says so where it stands: from high up it is a few pixels, and the press seemed to have done nothing (day-7, D361).
    if (t.ok) return doAct({ do: 'site', area: active, action }, spot !== undefined && t.priceM >= 1 ? cellOfSpot(spot) : undefined)
    sound('ui.refuse')
    return false
  }
  /** His animals that live in other areas than the one in view, or run loose in this one: a statue of one can stand here (isle-4b wanted Sorrel's where three were hurt, and she had just gone). */
  const elsewhere = (): readonly StatueOf[] => r.isle.areas.flatMap((a, i) => (a.id === active ? looseIn(a).map((l) => l.who) : livingIn(a)).map((p): StatueOf => ({ pen: -(1000 * (i + 1) + p.id), species: p.species, name: p.name, ...(p.coat ? { coat: p.coat } : {}), ...(p.genes ? { genes: p.genes } : {}) })))
  /** What has happened to one of them, wherever it lives (R349): what it brought with it, what it does beside a ride there, and that it hatched here. */
  const lived = (id: number): readonly Had[] => {
    const a = id < 0 ? r.isle.areas[Math.floor(-id / 1000) - 1] : areaOf(r.isle, active), n = id < 0 ? -id % 1000 : id, l = a && looseBy(a, n), pen = l ? asPen(l) : a && penById(a.site, n)
    if (!a || !pen) return []
    const kin = r.isle.bred.kin.find((k) => k.who === pen.who), nests = r.isle.areas.filter((x) => x.brood)
    const hatched: Had[] = kin?.of ? [{ what: 'hatched', when: isleDay(kin.born), on: nests.length === 1 ? nests[0]!.id : 'nowhere', ...(nests.length === 1 ? { at: yardOf(nests[0]!) } : {}) }] : []
    return [...hatched, ...momentsOf(a.site, pen, a.id, (day) => isleDay(day + 1))]
  }
  const covers = (x: number, y: number): boolean =>
 panelsNow().some((b) => b.right > b.left && x > b.left - 6 && x < b.right + 6 && y > b.top - 6 && y < b.bottom + 6)
  /** The zoo's own garden over this area (areaGarden.ts): what it holds stands apart from `tool`. */
  const garden: AreaGarden = createAreaGarden(overlay, { isle: () => r.isle, active: () => active, run: () => walkOf(r, active), act: plants, play: (s, v) => sound(s, v), screenOf: (x, z, y) => toPage(x, z, y), others: elsewhere, moments: lived, pageOf: (x, z) => scene.toScreen(areaSpec(active).x + x, areaSpec(active).z + z), look: (x, z) => glideTo({ x: areaSpec(active).x + x, z: areaSpec(active).z + z, half: view.half }, 0.7), aside(places) { const list = ui.panels[1]?.getBoundingClientRect(); if (list && list.width > 0) asideAt(places, list) }, covered: covers })
  const slides = createSlides({ known: knowsToSlide, learnt: nowKnowsToSlide })
  let slid = 0
  /** The zoo's own gondola over the areas (areaLine.ts): it too holds what it holds apart from `tool`. */
  const lines: AreaLines = createAreaLines(overlay, {
    isle: () => r.isle, active: () => active, run: (id) => walkOf(r, id), act: (area, action) => asked_(() => doAct({ do: 'site', area, action })), no: (why) => no.say(why),
    play(id, name, volume = 1, more) { const s = areaSpec(id); cues.push({ sound: name, at: more?.at ? { x: s.x + more.at.x, y: 4, z: s.z + more.at.z } : null, volume, ...(more?.count === undefined ? {} : { count: more.count }) }) },
    screenOf: (x, z, y) => toPage(x, z, y), point: () => pointOf(pointer), pointer: () => ({ x: pointer?.x ?? 0, y: pointer?.y ?? 0, plan: pointer !== null && !looking && view.half <= WHOLE_FROM }),
    look(x, z) { const s = areaSpec(active); glideTo({ x: s.x + x, z: s.z + z, half: view.half }, 0.7) },
    aside: (cells, card) => aside(cells, card), clears: (end) => slide(intoRoom(roundIt(end).map(mid).map(onWindow), roomNow_())),
    pageOf: (x, z) => scene.toScreen(areaSpec(active).x + x, areaSpec(active).z + z),
    opened() { tool = null; inspect = asked = null; garden.hand.putDown(); tab = 'rides' },
    covered: covers,
    seat: () => hasSeat(r) && r.escape === null && control === null && !ownDay.shows(),
    sits: (ride) => seat.take(ride),
  })
  const answers = createSeatAnswers(), atLid = createAtLid()
  /** Where the night has the hatches of the area in view (R429): asked only once his night has been. */
  const hatches = createHatches(() => new Worker(new URL('./hatches.worker.ts', import.meta.url), { type: 'module' }))
  const hatchesNow = (): readonly PenWays[] => { const area = hasSeat(r) ? areaOf(r.isle, active) : undefined; return (area && hatches.standing({ seed: r.isle.seed, area, lost: r.isle.lost })) ?? [] }
  const hatchOf = (pen: number): PenWays | undefined => hatchesNow().find((h) => h.pen === pen)
  /** Those to show on the ground: of the pen in his hand where he holds it, or, with nothing in it, of the one whose card is open. */
  const hatchShown = (now: HandNow): PenWays | null => {
    if (tool) { const after = hasSeat(r) && now.tried?.ok && now.pen !== undefined ? areaOf(now.tried.isle, active) : undefined; return after && hatches.held({ seed: r.isle.seed, area: after, lost: r.isle.lost }, now.pen!) || null }
    return inspect?.kind === 'pen' && !breed.isOpen() ? hatchOf(inspect.id) ?? null : null
  }
  /** The clock as he had it when he sat down. */
  let had = { speed: 0, paused: false }
  /** The ground he walks on (R444), and who is in his way there. */
  const walkedOn = createGround()
  const nearTalk = createNearTalk()
  let inHisWay: readonly Round[] = [], toWalk = false
  /** Pictures since he took up the sign. */
  let readied = 0
  /** The rides' own ticks they have gone on for beyond the island's clock since he is on his feet. */
  let ridden = 0
  /** The front seat of his own rides, once he has lived through the night (R405). */
  const seat = createFrontSeat({
    overlay, canvas, headless: start.headless, rides: () => lines.now(), origin: () => areaSpec(active),
    underfoot: {
      world: (now) => walkedOn.world(now), ground: (x, z) => scene.up(x, z), rounds: () => inHisWay,
      // In nobody's pen, on no range and in no house: beside it.
      may(x, z) { const { site } = areaOf(r.isle, active)!, c = Math.floor(z / M) * W + Math.floor(x / M), k = site.kind[c]; return k !== KIND.pen && k !== KIND.building && !site.grounds?.some((g) => g.cells.includes(c)) },
    }, view: () => view, cue: (c) => void cues.push(c),
    lid(id) {
      const at = hatchOf(id), pen = penById(areaOf(r.isle, active)!.site, id)
      // The first he sees is its animal, or, with nobody there, the middle of the pen.
      return at && pen ? underLid(at, scene.over3d, FOV, () => scene.up(at.hatch.x, at.hatch.z), () => stoodAt.get(`pen:${id}:animal`) ?? { x: (xOf(pen.corner) + sideOf(pen) / 2) * M, z: (yOf(pen.corner) + sideOf(pen) / 2) * M }) : null
    },
    first: () => enterNow({ tick: r.tick, kind: 'act', act: { do: 'sits' } }), hangs: () => breed.hasWall(),
    down() { had = { speed, paused }; paused = false; glide = null; staying = beside = watch = null; press = null; pointer = null; keys.clear(); tapped.clear(); asked = null },
    up(from) {
      ;({ speed, paused } = had)
      view = from
      glide = null
      keys.clear()
      walkedOn.drop()
      inHisWay = []
      // The last picture he took from there is held up, for the empty frame (R400).
      if (shot !== null) { const url = shot; shot = null; fromSeat = true; camera.holds(url) }
    },
  })
  let shot: string | null = null, fromSeat = false
  /** The map goes from under a card that opens, where what it is about lies there (D114). */
  function aside(cells: readonly number[], card: Rect): void { asideAt(cells.map(mid), card) }
  function asideAt(places: readonly { readonly x: number; readonly z: number }[], card: Rect): void {
    slide(asideFrom(places.map(onWindow), card, roomNow_(), { w: innerWidth, h: innerHeight }))
  }
  const onWindow = (p: { readonly x: number; readonly z: number }): { x: number; y: number } => { const s = areaSpec(active); return scene.toScreen(s.x + p.x, s.z + p.z) }
  /** What the lists at the left and the money at the right leave of the window. */
  const roomNow_ = (): Rect => ({ left: (ui.panels[0]?.getBoundingClientRect().right ?? 0) + 8, top: 118, right: innerWidth * (1 - ASKS_SHARE * words()), bottom: innerHeight - 90 })
  /** The map by so many pixels, right and down. */
  function slide({ dx, dy }: { readonly dx: number; readonly dy: number }): void {
    const from = scene.groundAt(innerWidth / 2, innerHeight / 2), to = scene.groundAt(innerWidth / 2 - dx, innerHeight / 2 - dy)
    if (from && to && (Math.abs(dx) >= 1 || Math.abs(dy) >= 1)) glideTo(clampView({ x: view.x + to.x - from.x, z: view.z + to.z - from.z, half: view.half }), 0.7)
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
    const s = lines.now().shelf(), { gondola } = r.isle
    return gondola && !lines.now().holding() ? { ...s, under: `<div class="fb-line-say">${esc(SAY.cabins(gondola.name))}</div>${s.under ?? ''}` } : s
  }
  /** Squares lit for a post, one wash for each strength. */
  const washesOf = (marks: ReturnType<ReturnType<AreaLines['now']>['marks']>): Wash[] => {
    const by = new Map<string, { cells: number[]; colour: string; opacity: number }>()
    for (const m of marks) { const key = `${m.colour}${m.opacity}`, w = by.get(key) ?? { cells: [] as number[], colour: m.colour, opacity: m.opacity }; w.cells.push(m.cell); by.set(key, w) }
    return [...by.values()]
  }
  /** The line hand has the ground: what it holds, or the card it has up. */
  const lining = (): boolean => !looking && lines.has(active) && lines.now().holding()
  /** The assistant asked for a hedge in this area, and its tab is shut. */
  const hedgeAsked = (): boolean => said.has('hedge') && tab !== 'garden' && garden.wanted() !== null
  /** Under the pointer, in the metres of the area in view. */
  const pointOf = (p: { x: number; y: number } | null): { x: number; z: number } | null => { const g = p && scene.groundAt(p.x, p.y), s = areaSpec(active); return g && { x: g.x - s.x, z: g.z - s.z } }
  const besides = new Map<HeartId, ReturnType<typeof createBeside>>()
  /** The stairs of the area in view, as long as nothing else is built there. */
  let stairsOf: { readonly area: Area; readonly all: readonly Stairs[] } | null = null
  const stairsNow = (): readonly Stairs[] => { const a = areaOf(r.isle, active)!; if (stairsOf?.area.site !== a.site) stairsOf = { area: a, all: stairsIn(areaEntities(a), a.site) }; return stairsOf!.all }
  const people = new Map<HeartId, ReturnType<typeof createPeople>>()
  const alouds = new Map<HeartId, ReturnType<typeof createAloud>>()
  /** The six before the night, and what they and the four after it have to say each day (R417). */
  const talkNow = (): ReturnType<typeof isleTalk> => isleTalk(r.isle, r.tick, r.escape?.case.pens.map((pen) => ({ area: r.escape!.area, pen })))
  const heardOut = ({ told }: Sentence): void => { if (told) enterNow({ tick: r.tick, kind: 'act', act: { do: 'heard', told } }) }
  const six = createSixByDay(heardOut), reads = createReads(heardOut)
  // Those who sit by the roads of an evening (R432): from near as large as the tall thing they sit by, which is over its size; at a guest's own they were ants beside it (looked at, 2026-12-27).
  const camps = createCamps((half) => Math.max(TIMES.mark, guestScale(half)))
  const crewWalk = createCrewWalk((man) => void enterNow({ tick: r.tick, kind: 'act', act: { do: 'toldHunt', man } }), { says: (who) => saysToday(talkNow(), who, null), heard: heardOut })
  // He is greeted before a letter comes, and before anybody speaks of money.
  if (morn) own.quiet(16)
  const wasThere = createWhoWasThere((what) => void enterNow({ tick: r.tick, kind: 'act', act: { do: 'seenWhy', what } }))
  const lives = new Map<HeartId, ReturnType<typeof createLife>>()
  /** The pen whose animal was last heard as its card opened. */
  let heardOn: number | undefined
  const of = <T>(all: Map<HeartId, T>, id: HeartId, make: (id: HeartId) => T): T => { let x = all.get(id); if (!x) all.set(id, (x = make(id))); return x }
  const toPage = (x: number, z: number, y = 0): { x: number; y: number } | null => {
    const s = areaSpec(active), p = scene.toScreen(s.x + x, s.z + z, y + scene.up(x, z))
    return p.x < 0 || p.y < 0 || p.x > innerWidth || p.y > innerHeight ? null : p
  }
  const over_ = createOverheads(overlay, toPage, (action) => { if (lines.has(active)) lines.now().shelfDid(action, {}) })
  const setSpeed = (i: number): void => { paused = false; speed = i; sound('ui.click', 0.7) }
  const pause = (): void => { paused = !paused; sound('ui.click', 0.7) }
  const hudDoes: HudHandlers = {
    pause,
    speed: setSpeed,
    // Rooms that stand empty: to the house they are in, whose card says what would help (day-4, D223).
    why() {
      const empty = readIsle(r.isle).areas.flatMap((a) => a.resorts.filter((h) => h.rooms < h.beds).map((h) => ({ area: a.area.id, h }))).sort((p, q) => q.h.beds - q.h.rooms - p.h.beds + p.h.rooms)[0]
      if (!empty) return
      enter(empty.area)
      putDown()
      inspect = { kind: 'resort', id: empty.h.resort.id }
    },
    threat() {
      const t = threatOf(r, quiet)
      if (!t) return
      // As it stands from one moment to the next, with the cure; and there, with the card that has it.
      say(null, () => threatOf(r, quiet)?.says ?? null, 12)
      named(t.soon)
      if (t.at) find(t.at.area, t.at.pen)
    },
    letter() { if (hud.empty()) letterUp() },
    lobby() {},
    move() {},
    lastDay() { putDown(); inspect = asked = null; ownDay.toggle() },
    offer(take, later) {
      if (stoneOffer(r.isle)) {
        if (!doAct({ do: 'stone', yes: take })) return
        sound('ui.click')
        if (take) { putDown(); tab = 'garden'; garden.hand.hold('stone') }
        return
      }
      if (!partyOffer(r.isle) && hostAsk(r.isle)) return tellHost(later ? 'later' : take ? 'yes' : 'no')
      if (doAct({ do: 'party', yes: take })) sound(take ? 'verdict.met' : 'ui.click', take ? 0.6 : 1)
    },
    unfold() { photoDown(); putDown(); sound('ui.card', 0.7) },
    other(what) {
      if (what === 'acct') { ui.account(); askedCosts = true }
      else if (doAct({ do: 'loan', take: what === 'borrow' })) sound('island.coin')
    },
  }
  /** The tab of the area's list on which lies what was just spoken of (UiModel.wanted). */
  let wantsNow: Tab | null = null
  const barDoes: BarHandlers = {
    pages: (sign) => (r.escape || r.cut || control ? [] : islePages(sign, r.isle, readIsle(r.isle).areas.find((a) => a.area.id === active), looking, ownDay.line())),
    at: () => tab,
    wants: () => wantsNow,
    opens(sign, id) {
      if (sign === 'land' || sign === 'evenings') { if (sign === 'land' && view.half <= WHOLE_FROM) { putDown(); inspect = asked = null; staying = null; glideTo(wholeIsle()) } return }
      if (view.half > WHOLE_FROM || looking) enter(active)
      if (id !== tab) uiDoes.tab(id as Tab)
    },
    tile(sign, _, id) {
      if (sign === 'evenings') return hudDoes.lastDay!()
      if (id === 'town') return uiDoes.act('town', {} as DOMStringMap)
      if (looking === id) uiDoes.buy(id as AreaId)
      else enter(id as AreaId)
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
      const [kind, of] = letter.split(':') as [string, string | undefined], his = ownLetters.get(letter)
      if (his) { own.comes(his, clock); ownGoes() }
      else if (kind === 'wish') uiDoes.act('wish', { v: of } as DOMStringMap)
      else if (kind === 'party') uiDoes.act('party', {} as DOMStringMap)
    },
    busy: () => control !== null || r.escape !== null || handFull() || inspect !== null || asked !== null || staying !== null || looking === 'town' || breed.isOpen() || ownDay.shows() || ownDay.isOpen() || (lines.has(active) && lines.now().showing() !== false),
    clears() {
      inspect = asked = null
      staying = null
      breed.open(null)
      if (lines.has(active)) lines.now().close()
      if (ownDay.isOpen()) ownDay.toggle()
    },
    books: () => breed.book(),
    book: (id) => breed.open({ kind: 'book', tab: id as ReturnType<typeof breed.book>[number]['id'] }),
    sound: (name, volume) => sound(name, volume),
  }
  const hud = page?.hud(hudDoes, barDoes) ?? createHud(overlay, hudDoes)
  /** On the page with a bar: who is about to go for its fence, and the clock back at its first speed as it begins (R442; running/runGame.ts goesNow). */
  let goesAt: { readonly tick: number; readonly of: Isle; readonly who: ReturnType<typeof nearOnIsle> } = { tick: -1, of: r.isle, who: null }
  const goesNow = (): HudView['alarm'] => {
    if (goesAt.tick !== r.tick || goesAt.of !== r.isle) {
      const was = goesAt.who
      goesAt = { tick: r.tick, of: r.isle, who: r.escape || r.cut || control || seat.on() || own.keepsPeace(clock) ? null : nearOnIsle(r, quiet) }
      if (goesAt.who && !was) { speed = 0; named(goesAt.who.pens.map((pen) => ({ area: goesAt.who!.area, pen }))) }
    }
    const { who } = goesAt, middle = who && middleOf(who.area, who.pens[0]!), p = middle && scene.toScreen(middle.x, middle.z, 14)
    return who && { names: who.pens.map((pen) => nameOf(who.area, pen)), at: p }
  }
  const breed = createBreedGame(overlay, {
    wall: () => onWall, hangs: (all) => hangs(all), camera: () => camera.open(),
    isle: () => r.isle, active: () => active, act: (a) => doAct(a), say: (who, line, seconds) => say(who, line, seconds), once, looked, heard: (key) => said.has(key), leads: (text, go) => { leads = { text, go } }, hush, sound,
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
    written(name) {
      // The last of it is in the egg: said over everybody else, and nobody after it for a while.
      if (speed > 0) speed = 0
      line$ = null
      speak({ who: 'hatchery', line: SAY_OWN.written(name), seconds: 9 })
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
      if ('name' in a && next.name) say(null, SAY_TOWN.named(next.name), 5)
      else if ('roofs' in a && next.roofs) once('townRoofs', null, SAY_TOWN.painted)
      else if ('statue' in a && next.statue) say(null, SAY_TOWN.stands(next.statue.name), 5)
    },
    shut() { looking = null; glideTo(wholeIsle()); sound('ui.click', 0.6) },
  })
  const ownCard = createOwnCard(overlay, { go: ownGoes, later: () => { own.over(clock, false); sound('ui.click') } })
  const sold = createSoldCard(overlay, unsell)
  const card = createAnimalCard(overlay, {
    rename: (id, name) => void site$({ type: 'rename', id, name }),
    // One of two colours keeps its other parent's down its back (R278).
    paint: (id, coat) => { if (site$({ type: 'paint', id, coat: repainted(livingBy(areaOf(r.isle, active)!, id)?.coat, coat) })) sound('ui.click') },
    move: lift,
    turnSet: (id) => void setAgain('turn', id),
    takeBack: (id) => void setAgain('back', id),
    sell(id) { if (asked_(() => site$({ type: 'sell', id, back: true, to: { kind: 'park', nth: goneBefore(r.isle, 'park') } }))) { inspect = null; staying = null; sound('island.coin') } },
    mend: (id) => { if (site$({ type: 'mend', id })) sound('ui.place') },
    tower: (id) => { if (site$({ type: 'tower', id })) sound('build.tower') },
    fence: (id) => { if (site$({ type: 'fence', id, fence: 'electric' })) sound('ui.place') },
    unfence: (id) => { if (site$({ type: 'fence', id, fence: 'wire' })) sound('island.coin') },
    furnish(id) { const all = atItsRail(areaOf(r.isle, active)!.site, id); if (all && site$(all)) sound('ui.place') },
    dress: (id, look) => { if (site$({ type: 'dress', id, look })) sound('ui.click') },
    // The one it has already is no refusal.
    carer: (id, who) => { if (livingBy(areaOf(r.isle, active)!, id)?.carer !== who && site$({ type: 'carer', id, who })) sound('ui.click') },
    dressing(id, card) {
      const pen = penById(areaOf(r.isle, active)!.site, id)
      if (pen && view.half <= WHOLE_FROM) aside([...squareCells(pen.corner, sideOf(pen)) ?? [], penEnds(pen).front].filter((c) => c >= 0), card)
    },
    hatch: (id) => seat.lift(id),
    crate(id) { if (doAct({ do: 'crate', area: active, pen: id })) { inspect = null; staying = null; boxed = tab === 'build'; if (!boxed) tab = 'animals'; sound('island.crate') } },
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
  })
  /** The island with the walk to a pen in its look, or its rail furnished, while the button for it is pointed at (R350, R376). */
  let tried: { readonly of: Isle; readonly key: string; readonly isle: Isle } | null = null
  const asTried = (isle: Isle): Isle => {
    const t = card.tries()
    if (!t) return isle
    const key = `${active}:${t.pen}:${t.look ? 'walk' : 'rail'}`
    if (tried?.of !== isle || tried.key !== key) { const site = areaOf(isle, active)?.site, action = t.look ? { type: 'dress' as const, id: t.pen, look: t.look } : site ? atItsRail(site, t.pen) : null, out = action ? tryAct(isle, { do: 'site', area: active, action }) : { ok: false as const }; tried = { of: isle, key, isle: out.ok ? out.isle : isle } }
    return tried.isle
  }
  const dusk = createDusk(stage.scene)
  /** A day of his own (R388): its card, its rehearsal and its evening. */
  const ownDay = createOwnDayPage(stage.scene, overlay, {
    run: () => r, active: () => (view.half > WHOLE_FROM || looking ? null : active), view: () => view, enter, glide: (to) => glideTo(to, 1.4), act: doAct, cue: (c) => void cues.push(c),
    photograph: (at) => photograph(stage, (box) => scene.closeUp(at, box), OWN_PRINT), kept(k) { ownPhoto = k; rehang(); start.onOwnDay?.(k); wallsOwn() }, pause: () => void (paused = !paused), paused: () => paused, speed: () => speed,
    busy: () => tool !== null || garden.hand.holding() !== null || (lines.has(active) && lines.now().holding()) || breed.isOpen() || r.escape !== null || control !== null,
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
      for (const s2 of a.resorts) put((xOf(s2.corner) + s2.side / 2) * M, (yOf(s2.corner) + s2.side / 2) * M, 62)
    }
    lit = { areas, from: active, lights: out }
    return out
  }
  const thought = new Set<string>()

  // ---------------------------------------------------------------- the hand
  /** The cell of the area in view under the pointer, or null. */
  const cellAt = (p: { x: number; y: number } | null): number | null => {
    const g = p && scene.groundAt(p.x, p.y)
    if (!g) return null
    const s = areaSpec(active), c = cellOf(Math.floor((g.x - s.x) / M), Math.floor((g.z - s.z) / M))
    return c < 0 ? null : c
  }
  const partOf = (t: Tool): { part: Part; ignore: number } | null => {
    const area = areaOf(r.isle, active)
    if (!area) return null
    if (t.kind === 'crate') { const c = r.isle.crates.find((q) => q.key === t.key); return c ? { part: { pen: c.species, genes: c.genes }, ignore: -1 } : null }
    if (t.kind === 'pen') return { part: { pen: t.species, genes: forSaleNow(r.isle, t.species) }, ignore: -1 }
    if (t.kind === 'building') return { part: { building: true }, ignore: -1 }
    if (t.kind === 'resort') return { part: { resort: true }, ignore: t.moving ?? -1 }
    if (t.kind === 'nursery') return { part: { nursery: true }, ignore: t.moving ?? -1 }
    if (t.kind === 'lookout') return { part: { lookout: true }, ignore: t.moving ?? -1 }
    if (t.kind === 'move') {
      const p = areaOf(r.isle, t.from)?.site.pens.find((q) => q.id === t.id), here = t.from === active
      return p ? { part: { pen: p.species, genes: p.genes }, ignore: here ? p.id : -1 } : here ? { part: { building: true }, ignore: t.id } : null
    }
    return null
  }
  const actOf = (t: Tool, corner: number, way = turn, area: HeartId = active): AreaAct | null => {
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
  /** What is in hand as a thing to find a place for (R330); a mast, a lookout, a fence and a loop have ground of their own lit for them. */
  const toPlace = (t: Tool): InHand | null => {
    const p = partOf(t)
    if (!p || 'lookout' in p.part) return null
    const house = t.kind === 'building' ? t.what : 'building' in p.part ? (areaOf(r.isle, active)!.site.buildings.find((b) => b.id === p.ignore)?.kind === 'station' ? 'station' : 'yard') : undefined
    // Not where he has drawn a ride (day-2, 2026-12-24: the gold for Tumble lay under his coaster).
    const drawn = lines.has(active) || areaOf(r.isle, active)?.site.chalk ? lines.now().drawnOn() : undefined
    const who = t.kind === 'crate' ? r.isle.crates.find((x) => x.key === t.key)?.who : t.kind === 'move' ? areaOf(r.isle, t.from)?.site.pens.find((x) => x.id === t.id)?.who : undefined
    return { part: p.part, ignore: p.ignore, drawn, who, ...(house ? { kind: house } : {}), act: (area, corner, way) => actOf(t, corner, way, area)! }
  }
  /** The same for one of those somebody has written about: only the places where he would have it, and what one click would make them (day-4, D152: nine places tried for one beside another, "only the keepers' reach in the way every time"). */
  const toAsked = (t: Tool, held: InHand): InHand | null => {
    const p = r.isle.party, crate = t.kind === 'crate' ? r.isle.crates.find((x) => x.key === t.key) : undefined, who = t.kind === 'move' ? areaOf(r.isle, t.from)?.site.pens.find((x) => x.id === t.id)?.who : crate?.who
    if (p?.kind !== 'sees' || who === undefined || !p.who.includes(who) || seenSo(r.isle, p)) return null
    return { ...held, asks: (isle, into) => spotsFor(isle, p, { who, ...(crate ? { crate } : {}) }, into), ...(p.who.length > 1 ? { both: (after: Isle, into: Area) => besideIt(after, p, who, into) } : {}) }
  }
  const seek = createSeek(), seekAsked = createSeek()
  /** What was found for one somebody has written about; null where nobody has, or while it is looked for. */
  let placeAsked: Found | null = null
  /** Its best place in the area in view, or what would make one; null while that is being looked for. */
  let place: Found | null = null
  /** The ground for the tower somebody asked for, while the animal that would make it is in hand. */
  let forTower: Place | null = null
  const towerPlace = (held: InHand): Place | null => {
    const at = shown?.tool === JSON.stringify(tool) && ringNow()?.on === 'tower' ? towerNext(r.isle, active)?.with : null
    if (!at) return null
    if (forTower?.corner === at.corner && forTower.turn === at.turn) return forTower
    const [way] = waysAt(r.isle, active, held.ignore >= 0 ? held.ignore : areaOf(r.isle, active)!.site.nextId, () => at.act, [at.turn])
    return way ? { corner: at.corner, turn: at.turn, way } : null
  }
  /** Refused so often in a row with the same thing in the hand, he is shown the nearest ground to where he pressed last that would do (D350: twenty places with four words each). */
  const PATIENCE = 6
  interface Refusals { readonly tool: string; readonly n: number; readonly at: HeartId; readonly cell: number; readonly why: AreaRefusal }
  let refusals: Refusals | null = null
  let nearBy: { readonly to: Refusals; readonly areas: Isle['areas']; readonly steps: ReturnType<typeof nearestPlace>; found?: Place | null } | null = null
  const refusedHere = (cell: number, why: AreaRefusal): void => { const held = JSON.stringify(tool); refusals = { tool: held, n: (refusals?.tool === held && refusals.at === active ? refusals.n : 0) + 1, at: active, cell, why } }
  const nearNow = (held: InHand | null): Place | null => {
    if (!held || !refusals || refusals.n < PATIENCE || refusals.at !== active || refusals.tool !== JSON.stringify(tool)) return null
    if (nearBy?.to !== refusals || nearBy.areas !== r.isle.areas) nearBy = { to: refusals, areas: r.isle.areas, steps: nearestPlace(r.isle, active, held, refusals.cell) }
    for (const end = performance.now() + 6; nearBy.found === undefined && performance.now() < end; ) { const s = nearBy.steps.next(); if (s.done) nearBy.found = s.value }
    return nearBy.found ?? null
  }
  /** The place marked for it: the best there is, where it would do. */
  const goldOf = (t: Tool): Place | null => { const p = partOf(t), best = place?.best ?? null; return best && p && (!('pen' in p.part) || best === forTower || best.way.fed > 0) ? best : null }
  /** What comes of one of his let loose on a range, said before he does it (R425): it stays who it is; and one that hunts takes so many of the herd a night. */
  const letsLoose = (area: Area, r: Range, after: Isle, { name, species }: Pick<Crate, 'name' | 'species'>): string[] => {
    const herd = r.prey ? ANIMAL_PLURAL[r.prey.kind] ?? r.prey.kind : '', land = rangeLand(area, groundOf(area, r.id)!.cells), now = areaOf(after, area.id)!.ranges.find((q) => q.id === r.id)!
    if (!isHunterKind(species)) return [`<span class="good">${esc(r.prey && r.prey.kind !== species ? SAY.foundsAmong(name, herd) : SAY.founds(name, !r.prey ? 'none' : r.founders?.length ? 'second' : 'first'))}</span>`]
    const eats = rangeNight(now, land).eaten - rangeNight(r, land).eaten
    return [`<span class="good">${esc(SAY.foundsHunter(name))}</span>`, ...(eats > 0 ? [`<span class="bad">${esc(SAY.huntsThere(name, herd, eats))}</span>`] : [])]
  }
  /** What is in hand, as a sentence calls it. */
  const callIt = (t: Tool): string => {
    if (t.kind === 'crate') return r.isle.crates.find((c) => c.key === t.key)?.name ?? 'it'
    if (t.kind === 'pen') return `a ${animalName(t.species).toLowerCase()}`
    if (t.kind === 'building') return t.what === 'yard' ? 'a keepers’ yard' : 'a guard station'
    if (t.kind === 'move') { const from = areaOf(r.isle, t.from); return from?.site.pens.find((p) => p.id === t.id)?.name ?? (from ? THING(from, t.id) : 'it') }
    return `${'moving' in t && t.moving !== undefined ? 'the' : 'a'} ${t.kind === 'nursery' ? 'nursery' : 'resort'}`
  }
  /** Signs over the ground for it: the best place, or what goes where first and where it stands then. */
  const signsNow = (): UiModel['signs'] => {
    const p = tool && place && partOf(tool)
    if (!tool || !place || !p) return []
    const s = areaSpec(active), over = (corner: number, side: number) => ({ x: s.x + (xOf(corner) + side / 2) * M, z: s.z + (yOf(corner) + side / 2) * M }), side = partSide(p.part), gold = goldOf(tool), { makes } = place
    if (gold) return hand?.ground?.[0] === gold.corner ? [] : [{ key: 'best', gold: true, text: gold === forTower ? 'For the tower' : gold === nearBy?.found ? 'The nearest' : gold === offered?.place ? SAY_HOST.sign : placeAsked?.best === gold ? 'Here' : 'Best place', ...over(gold.corner, side) }]
    if (!makes) return []
    const what = makes.what === 'yard' ? 'a yard' : makes.what === 'move' ? THING(areaOf(r.isle, active)!, makes.id) : ''
    return [...(makes.to ? [{ key: 'first', gold: false, text: `First ${what} here`, ...over(makes.to.corner, makes.to.side) }] : []), { key: 'then', gold: true, text: `Then ${callIt(tool).replace(/^a /, 'the ')} here`, ...over(makes.then.corner, side) }]
  }
  /** What the panel says under what is in hand of its place here. */
  /** A range that would take what is in its crate, one here first (D371): asked anew only for another crate or another island. */
  let takes: { readonly of: Isle['areas']; readonly key: string; readonly at: { readonly area: HeartId; readonly range: number } | null } | null = null
  const rangeFor = (t: Tool): { readonly area: HeartId; readonly range: number } | null => {
    if (t.kind !== 'crate') return null
    const key = `${active}:${t.key}`
    if (takes?.of !== r.isle.areas || takes.key !== key) {
      const all = [...r.isle.areas].sort((a, b) => Number(b.id === active) - Number(a.id === active)).flatMap((a) => a.ranges.map((q) => ({ area: a.id, range: q.id })))
      takes = { of: r.isle.areas, key, at: all.find((q) => areaAct(r.isle, { do: 'found', ...q, crate: t.key }).ok) ?? null }
    }
    return takes.at
  }
  const roomNow = (): UiModel['room'] => {
    const area = areaOf(r.isle, active), p = tool && place && partOf(tool)
    const at = forTower && ringNow()
    if (area && at && at.on === 'tower') return { text: FOR_TOWER(at, area), button: null, good: true }
    if (area && tool && p && nearBy?.to && place?.best && place.best === nearBy.found) {
      const own = p.ignore >= 0 ? p.ignore : area.site.nextId, pen = place.best.way.tried.after.areas.find((a) => a.area.id === active)?.site.pens.find((q) => q.pen.id === own)
      return { text: NEAREST_SAYS(callIt(tool), nearBy.to.why, area, pen ? pen.keeperSteps : null), button: null, good: true }
    }
    return tool && place && p && area ? ROOM_SAYS(callIt(tool), area, areaSpec(active).name, place, 'pen' in p.part ? partSide(p.part) : null, 'pen' in p.part && (tool.kind !== 'pen' || r.isle.bred.want?.species === p.part.pen), ((to) => to && SAY.runsOn(to.area === active ? null : areaSpec(to.area).name.replace(/^The /, 'the ')))(rangeFor(tool)), askedRoom(tool)) : null
  }
  /** Whoever has written about what is in hand, for what the panel says of its place. */
  const askedRoom = (t: Tool): Parameters<typeof ROOM_SAYS>[7] => {
    const p = r.isle.party
    if (!placeAsked || p?.kind !== 'sees') return null
    const own = t.kind === 'move' ? areaOf(r.isle, t.from)?.site.pens.find((x) => x.id === t.id)?.who : t.kind === 'crate' ? r.isle.crates.find((x) => x.key === t.key)?.who : undefined, other = p.who.find((w) => w !== own)
    return { from: PARTY_FROM(p), none: !(placeAsked.best && placeAsked.best.way.fed > 0) && !placeAsked.makes, other: other === undefined ? '' : kinOf(r.isle.bred, other)?.name ?? '' }
  }
  /** One of ours in its crate, or one bought, straight into a pen that stands empty. */
  const intoEmpty = (t: Tool, pen: number): AreaAct | null =>
    t.kind === 'crate' ? { do: 'swap', area: active, pen, from: { kind: 'crate', key: t.key } } : t.kind === 'pen' ? { do: 'refill', area: active, pen, species: t.species } : null

  interface HandNow { readonly key: string; readonly act: AreaAct | null; readonly tried: Tried | null; /** The number the pen in his hand would have there. */ readonly pen?: number; readonly held: Held | null; readonly lines: readonly string[]; readonly bad: boolean; readonly washes: readonly Wash[]; readonly three: { readonly root: Object3D; dispose(): void } | null; readonly stretch: readonly number[] | null; /** The ground it is about: its first cell and how many squares it is across. */ readonly ground: readonly [number, number] | null }
  let hand: HandNow | null = null
  let fits: { key: string; at: ReadonlyMap<Turn, readonly number[]>; corners: readonly number[]; lit: Lit } | null = null
  /** Where what is in the hand would let whoever has written see what he wants (partyAsks.ts), in the area in view: worked out once for a thing in hand, not for a place of it. */
  let seenKept: { readonly tool: Tool; readonly areas: Isle['areas']; readonly at: HeartId; readonly spots: readonly Spot[] } | null = null
  const seenPlaces = (): readonly Spot[] => {
    const p = r.isle.party, into = areaOf(r.isle, active)
    if (p?.kind !== 'sees' || !tool || !into) return []
    if (seenKept?.tool === tool && seenKept.areas === r.isle.areas && seenKept.at === active) return seenKept.spots
    const held = tool, crate = held.kind === 'crate' ? r.isle.crates.find((x) => x.key === held.key) : undefined, who = held.kind === 'move' ? areaOf(r.isle, held.from)?.site.pens.find((x) => x.id === held.id)?.who : crate?.who
    const hand = who !== undefined ? { who, ...(crate ? { crate } : {}) } : held.kind === 'resort' ? { resort: held.moving } : null
    seenKept = { tool, areas: r.isle.areas, at: active, spots: hand && !seenSo(r.isle, p) ? spotsFor(r.isle, p, hand, into) : [] }
    return seenKept.spots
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
    if (!p || at?.area.id !== active) return []
    const past = squareCells(at.pen.corner, sideOf(at.pen))!.some((c) => whole.some((l) => cheb(c, l) <= RIDE.sightCells)), from = PARTY_FROM(p)
    return [past ? `<span class="good">${esc(PARTY_HAND.does(from))}</span>` : `<span class="dim">${esc(PARTY_PAST(from, at.pen.name))}</span>`]
  }
  const NONE: HandNow = { key: '', act: null, tried: null, held: null, lines: [], bad: false, washes: [], three: null, stretch: null, ground: null }

  const money2 = (t: Extract<Tried, { ok: true }>): string => `<span class="n">${t.priceM >= 0 ? money(t.priceM) : `+${money(-t.priceM)}`}</span>`
  const worth = (t: Extract<Tried, { ok: true }>): string[] => {
    const out: string[] = []
    const w = Math.round(t.wanted)
    if (w !== 0) out.push(`<span class="n ${w > 0 ? 'good' : 'bad'}">${w > 0 ? '+' : ''}${w} ${Math.abs(w) === 1 ? 'guest wants' : 'guests want'} to come</span>`)
    if (w > 1 && t.guests < w * 0.4 && t.after.heldBy !== 'wanted') out.push(`<span class="bad">${t.after.heldBy === 'beds' ? SAY.noRooms : SAY.noSeats}</span>`)
    if (Math.abs(t.rooms) >= 1) out.push(`<span class="n ${t.rooms > 0 ? 'good' : 'bad'}">${t.rooms > 0 ? '+' : ''}${t.rooms} rooms</span>`)
    if (Math.abs(t.netM) >= 0.05) out.push(`<span class="n ${t.netM > 0 ? 'good' : 'bad'}">${t.netM > 0 ? 'brings' : 'costs'} ${money(Math.abs(t.netM))} a day</span>`)
    return out
  }
  /** What the click would cost what stands already: riders, where a path or a lane would cross the loop, and those whose guests would see it. */
  const spoils = (t: Extract<Tried, { ok: true }>, own: number): string[] => {
    const out: string[] = [], ride = (read: typeof t.after) => read.areas.find((q) => q.area.id === active)!.ride
    const was = ride(t.before), now = ride(t.after)
    if (was && now && now.crossings > was.crossings) out.push(`<span class="warn">${SAY.crosses(Math.round(Math.min(was.wanted, was.saddles) - Math.min(now.wanted, now.saddles)))}</span>`)
    const seen = viewsLost(t, active, own)
    if (seen.length) out.push(`<span class="bad">${SAY.inView(seen)}</span>`)
    return out
  }
  const ghost = (e: readonly EntityView[], ok: boolean): EntityView[] => e.map((x) => ({ ...x, key: `held:${x.key}`, tint: ok ? 'ghostOk' : 'ghostBad', clip: x.clip === 'idle' ? null : x.clip }))
  /** A pen in the hand with its animal in it, as large as the plan draws one there and in its own coat: who it is, before the click. */
  const penInHand = (species: SpeciesId, genes: Genes | undefined, corner: number, ok: boolean, way = turn): EntityView[] => {
    const own = { species, ...(genes ? { genes } : {}) }, span = sideOf(own) * M, pen = { x: xOf(corner) * M, z: yOf(corner) * M, span }
    const d = penDisplay(species, pen, { x: pen.x + span / 2, z: pen.z + span / 2, facing: 0.5 }, view.half, false, drawnScale(genes))
    return ghost(penEntities({ id: 998, corner, ...own, turn: way, fence: 'wire' }), ok).map((e) => (!e.asset.startsWith('animal.') ? e : { ...e, scale: e.scale * d.scale, facing: d.facing, variant: d.variant, ...(ok ? { tint: 'none' as const, clip: 'idle' as const, clipTime: 0 } : {}) }))
  }

  const routeOf = (cells: readonly number[], parent: Int16Array, y: number): { x: number; z: number; y: number }[] | null => {
    if (!cells.length) return null
    const order = [...cells].reverse(), join = parent[order[0]!]!
    return (join >= 0 ? [join, ...order] : order).map((c) => ({ ...mid(c), y }))
  }

  /** Round the pointer, for a piece small beside its words. */
  const around = (p: { x: number; y: number }): Rect => ({ left: p.x - 26, top: p.y - 26, right: p.x + 26, bottom: p.y + 26 })
  const panelsNow = (): Rect[] => [...hud.panels, ...ui.panels, ...breed.panels].map((p) => p.getBoundingClientRect())
  /** What a square of ground and all that stands on it cover on the page, with the row round it where its ways and their prices are. */
  const onPage = (corner: number, side: number): Rect => {
    const s = areaSpec(active), at = [-1, side + 1].flatMap((i) => [-1, side + 1].flatMap((j) => [0, TALL].map((y) => scene.toScreen(s.x + (xOf(corner) + i) * M, s.z + (yOf(corner) + j) * M, y))))
    return { left: Math.min(...at.map((p) => p.x)), right: Math.max(...at.map((p) => p.x)), top: Math.min(...at.map((p) => p.y)), bottom: Math.max(...at.map((p) => p.y)) }
  }

  /** What is in hand over the ground, worked out again only when something it stands on has changed. */
  const updateHand = (): void => {
    const area = areaOf(r.isle, active), hover = cellAt(pointer), mpp = (2 * view.half) / Math.max(1, innerHeight)
    const held$ = tool && area && !looking && view.half <= WHOLE_FROM ? toPlace(tool) : null
    const about = `${JSON.stringify(tool)}:${[...held$?.drawn ?? []].join()}`, asked$ = tool && held$ ? toAsked(tool, held$) : null
    placeAsked = seekAsked.look(r.isle, active, `${about}:${r.isle.party?.on}`, asked$)
    // Where nothing here would do for whoever has written, it is shown the best place there is for it all the same.
    const none = placeAsked !== null && !(placeAsked.best && placeAsked.best.way.fed > 0) && !placeAsked.makes, sought = asked$ && !none ? placeAsked : seek.look(r.isle, active, about, held$)
    forTower = tool && held$ ? towerPlace(held$) : null
    const near = asked$ ? null : nearNow(held$), shownTo = near ?? (offered && tool?.kind === 'resort' && offered.area === active ? offered.place : null)
    place = forTower ?? shownTo ? { best: forTower ?? shownTo, makes: null, elsewhere: null } : sought && none ? { ...sought, ...(placeAsked!.both ? { both: placeAsked!.both } : {}) } : sought
    if (!tool || !area || view.half > WHOLE_FROM) { if (hand !== NONE) { hand?.three?.dispose(); hand = NONE } return }
    const key = `${seek.version}:${seekAsked.version}:${forTower?.corner ?? ''}:${shownTo?.corner ?? ''}:${JSON.stringify(tool)}:${turned ? turn : '*'}:${hover}:${from}:${line.length}:${Math.round(r.isle.cashM * 2)}:${area.site.nextId}:${area.ranges.length}:${area.sky ? `${area.sky.masts.length}/${area.sky.lookouts.length}/${area.sky.flyers.length}` : ''}:${mpp.toFixed(2)}`
    if (hand?.key === key) return
    hand?.three?.dispose()
    const washes: Wash[] = []
    const loud = loudCells(area)
    const loudWash = (m: Uint8Array | null): void => { if (m) washes.push({ cells: Array.from({ length: N }, (_, c) => c).filter((c) => m[c]), colour: '#ed4034', opacity: 0.16, size: 1 }) }
    const done = (h: Partial<HandNow>): void => {
      // Where the click would let somebody see what he has written for, the hand says so: played by hand, it was a guess (R378).
      const p = r.isle.party, does = p?.kind === 'sees' && h.tried?.ok && !seenSo(r.isle, p) && seenSo(h.tried.isle, p)
      hand = { ...NONE, washes, ground: hover === null ? null : [hover, 1], ...h, ...(does ? { lines: [...(h.lines ?? []).slice(0, 1), `<span class="good">${esc(PARTY_FROM(p))} would have it: ${moneyDelta(p.paysM)}</span>`, ...(h.lines ?? []).slice(1)] } : {}), key }
    }

    if (tool.kind === 'range') {
      const toolId = tool.id
      const own = toolId === null ? [] : groundOf(area, toolId)?.cells ?? []
      const a0 = from ?? hover
      if (hover === null || a0 === null) return done({ lines: [], held: null })
      const rect = rectCells(a0, hover), act: AreaAct = { do: 'range', area: active, range: tool.id, from: a0, to: hover, ...(tool.give ? { give: true as const } : {}) }
      const cells = tool.give ? reshaped(area, tool.id, [], rect) : reshaped(area, tool.id, rect)
      const t = tryAct(r.isle, act)
      const land = rangeLand(area, cells)
      washes.push({ cells: tool.give ? rect.filter((c) => own.includes(c)) : cells, colour: t.ok || from === null ? '#ffd23f' : '#ed4034', opacity: from === null ? 0.18 : 0.34, size: 1 })
      // The jeeps' gate is lit while no range has reached it, and a range that would miss it says so.
      const gate = jeepGateCells({ id: active }), driven = area.ranges.some((r) => r.id !== toolId && atJeepGate(area, groundOf(area, r.id)!))
      if (gate.length && !driven && !cells.some((c) => gate.includes(c))) washes.push({ cells: gate, colour: '#1fb6e0', opacity: 0.8, size: 1 })
      if (from === null && !tool.give) return done({ lines: ['Drag to fence', `<span class="dim">${SAY.rangeCosts(RANGE.fenceM)}</span>`], act: null })
      const misses = gate.length > 0 && !driven && !cells.some((c) => gate.includes(c))
      const lines = [`<span class="n">${land.cells} squares, feeds ${land.feeds}${land.water ? ', water' : ''}</span>`, ...(from === null ? [`<span class="dim">${SAY.rangeCosts(RANGE.fenceM)}</span>`] : []), ...(misses ? [`<span class="bad">${SAY.missesGate}</span>`] : []), ...(gate.length > 0 && driven && toolId === null && !cells.some((c) => gate.includes(c)) ? [`<span class="dim">${SAY.offJeeps}</span>`] : []), ...(t.ok ? [money2(t)] : [`<span class="bad">${handNo(r.isle, act, t.refusal)}</span>`])]
      return done({ act, tried: t, lines, bad: !t.ok, held: { entities: ghost(rangeFence({ id: 999, cells, front: -1 }, active), t.ok), pieces: [] } })
    }
    if (tool.kind === 'loop') {
      // On the end of what is drawn the hand says what that is worth so far.
      const stretch = hover === null ? null : line.length > 1 && hover === line.at(-1) ? [] : rideOn(area, line, rideAim(area, line, hover))
      const whole = [...line, ...(stretch ?? [])], g = rideGates({ id: active })!
      const ride = readRide(area, whole)
      const home = whole[whole.length - 1] === g.home
      const act: AreaAct | null = home ? { do: 'ride', area: active, line: whole } : null
      const t = act && tryAct(r.isle, act)
      washes.push({ cells: ride.sights.map((s) => s.cell), colour: '#ffb928', opacity: 0.6 })
      const lines = hover !== null && !stretch ? [`<span class="bad">${SAY.noWay}</span>`] : [
        ...(line.length <= 1 ? [`<span class="n">${SAY.loopFrom}</span>`] : []),
        `<span class="n">${ride.cells} squares${ride.crossings ? `, <span class="bad">${ride.crossings} crossings</span>` : ''}</span>`,
        `Passes ${ride.sights.length ? ride.sights.map((s) => SIGHT_NAME[s.sight]).join(', ') : 'nothing yet'}`,
        ...loopFor(whole),
        ...(ride.wanted > 0 ? [`<span class="n good">${Math.round(ride.wanted)} would ride</span>${ride.saddles < ride.wanted ? `, <span class="n">saddles for ${ride.saddles}</span>` : ''}`] : []),
        ...(t ? [t.ok ? money2(t) : `<span class="bad">${REFUSED(t.refusal)}</span>`] : []),
      ]
      return done({ act, tried: t, stretch, lines, bad: hover !== null && !stretch, held: { entities: [], pieces: [], trail: { line: whole, home } } })
    }
    if (tool.kind === 'mast') return done(mastInHand(r.isle, area, hover, washes))
    // One of ours in its crate held over a range: let loose there, and the herd takes after it.
    const pasture = tool.kind === 'crate' && hover !== null ? area.ranges.find((q) => groundOf(area, q.id)!.cells.includes(hover)) : undefined
    if (tool.kind === 'crate' && pasture) {
      const act: AreaAct = { do: 'found', area: active, range: pasture.id, crate: tool.key }, t = tryAct(r.isle, act), c = r.isle.crates.find((q) => q.key === (tool as { key: number }).key)
      washes.push({ cells: groundOf(area, pasture.id)!.cells, colour: t.ok ? '#ffd23f' : '#ed4034', opacity: 0.34, size: 1 })
      return done({ act: t.ok ? act : null, tried: t, bad: !t.ok, lines: t.ok ? [...letsLoose(area, pasture, t.isle, c!), `<span class="dim">${SAY.foundsHome}</span>`, ...worth(t)] : [`<span class="bad">${REFUSED(t.refusal)}</span>`] })
    }
    // Every range here that would take it is lit as the pens that stand empty are.
    if (tool.kind === 'crate') { const { key } = tool; washes.push({ cells: area.ranges.filter((q) => areaAct(r.isle, { do: 'found', area: active, range: q.id, crate: key }).ok).flatMap((q) => groundOf(area, q.id)!.cells), colour: '#ffd23f', opacity: 0.22, size: 1 }) }
    const p = partOf(tool)
    if (!p) return done({})
    // A pen of its size that stands empty takes it in as it is (R331).
    const who = 'pen' in p.part ? { species: p.part.pen, genes: p.part.genes } : null, bare = who ? emptyPens(area.site) : [], into = hover === null ? undefined : bare.find((g) => g.cells.includes(hover)), enters = who && into && fitsIn(into.empty.pen, who) ? intoEmpty(tool, into.id) : null
    if (who && intoEmpty(tool, -1)) washes.push({ cells: bare.filter((g) => g !== into && fitsIn(g.empty.pen, who)).flatMap((g) => g.cells), colour: '#ffd23f', opacity: 0.45, size: 1 })
    if (who && into && enters) {
      const t = tryAct(r.isle, enters), { pen } = into.empty
      return done({ act: enters, tried: t, bad: !t.ok, pen: into.id, ground: [pen.corner, sideOf(pen)], lines: t.ok ? [money2(t), `<span class="good">${SAY.intoPen(pen.name)}</span>`, ...(fedIn(area, pen, who.species) ? [] : [`<span class="bad">${LOST_SAYS.unfed}</span>`]), ...worth(t)] : [`<span class="bad">${REFUSED(t.refusal, area)}</span>`], held: { entities: penInHand(who.species, who.genes, pen.corner, t.ok, pen.turn).filter((e) => e.asset.startsWith('animal.')), pieces: [], coat: bornCoat(who.genes) } })
    }
    // What lies under the cliffs' net is dark, whatever is in the hand.
    const shade = area.sky ? shadeOf(area) : null
    if (shade) washes.push({ cells: coveredBy(area.sky!.masts), colour: 'lookout' in p.part ? '#1fb6e0' : '#0c3f52', opacity: 'lookout' in p.part ? 0.2 : 0.26, size: 1 })
    const side = partSide(p.part)
    // A lookout faces the net wherever it is held, until the player turns it himself; anything else takes the way that works best there (R312).
    if ('lookout' in p.part && !turned && hover !== null) turn = facesNet(area, hover, p.ignore) ?? turn
    const turnsItself = !turned && !('lookout' in p.part), turns = turnsItself ? TURNS : [turn]
    const fk = `${JSON.stringify(p)}:${turns.join()}:${area.site.nextId}:${area.site.pens.length}:${area.resorts.length}:${area.ranges.map((r) => groundOf(area, r.id)!.cells.length).join()}:${area.ride?.length}`
    if (fits?.key !== fk) {
      const at = new Map(turns.map((t) => [t, fitCorners(area, p.part, t, p.ignore)])), corners = [...new Set([...at.values()].flat())]
      fits = { key: fk, at, corners, lit: 'pen' in p.part ? litGround(area.site, side, FB_SPECIES[p.part.pen].reach, corners, (cell) => { const c = cornerUnder(corners, side, cell); return turns.filter((t) => at.get(t)!.includes(c)).map((t) => [c, t]) }) : { near: fitCells(corners, side), far: [] } }
    }
    // Light where it would be fed, dark where it fits and no keeper walks so far with its food.
    washes.push({ cells: fits.lit.near, colour: '#fff7c9', opacity: 0.36 }, { cells: fits.lit.far, colour: '#0c3f52', opacity: 0.24 })
    if ('resort' in p.part || 'pen' in p.part) { loudWash(loud.strip); loudWash(loud.guns) }
    const nests = area.brood ? readIsle(r.isle).areas.find((q) => q.area.id === active)! : null
    const heldPen = (after: Area | null, cells: readonly number[]) => ('pen' in p.part ? { species: p.part.pen, id: p.ignore >= 0 ? p.ignore : after ? area.site.nextId : -1, cells } : null)
    // Its best place here, and where nothing is, what would make one: the thing to move, where to, and the ground it has then (R330).
    const gold = goldOf(tool), goldCells = gold ? squareCells(gold.corner, side) ?? [] : [], makes = gold ? null : place?.makes ?? null
    if (gold) washes.push({ cells: goldCells, colour: '#ffb928', opacity: 0.85 })
    if (makes) {
      const now = makes.what === 'yard' ? [] : [...area.site.owner].flatMap((o, c) => (o === makes.id ? [c] : []))
      washes.push({ cells: now, colour: '#1fb6e0', opacity: 0.4, size: 1 }, ...(makes.to ? [{ cells: squareCells(makes.to.corner, makes.to.side) ?? [], colour: '#1fb6e0', opacity: 0.85 }] : []), { cells: squareCells(makes.then.corner, side) ?? [], colour: '#ffb928', opacity: 0.85 })
    }
    const seenAt = seenPlaces()
    if (seenAt.length) washes.push({ cells: [...new Set(seenAt.map((s) => s.corner + ((side - 1) >> 1) * (W + 1)))], colour: '#a24fd0', opacity: 0.7 })
    if (hover === null && nests) washes.push(...nestWashes(nests, null, heldPen(null, [])))
    if (hover === null) return done(pointer && !press?.moved && scene.groundAt(pointer.x, pointer.y) ? { lines: [`<span class="bad">${SAY.offGround(areaSpec(active).name)}</span>`], bad: true } : {})
    // On the marked ground it stands as it was marked.
    const onGold = gold && goldCells.includes(hover) ? gold : null
    const corner = onGold ? onGold.corner : cornerUnder(fits.corners, side, hover)
    const ownId = p.ignore >= 0 ? p.ignore : area.site.nextId, held_ = tool
    const waysOf = (turns: readonly Turn[]): IsleWay[] => waysAt(r.isle, active, ownId, (t) => actOf(held_, corner, t)!, turns)
    // On ground he was led to after so many refusals it stands as it can stand there, however he had turned it.
    if (onGold && (turnsItself || onGold === nearBy?.found)) turn = onGold.turn
    else if (turnsItself) {
      // On the violet ground it turns the way in which whoever has written would have it.
      const asked = seenAt.filter((s) => s.corner === corner).map((s) => s.turn)
      turn = bestWay(waysOf(turns.filter((t) => (asked.length ? asked.includes(t) : fits!.at.get(t)!.includes(corner)))), turn)?.turn ?? turn
    }
    const act = actOf(tool, corner)!
    // Short of the money, the hand still says what the place is worth: a player saves for a place, not for a price.
    const asked = tryAct(r.isle, act), short = !asked.ok && asked.refusal.code === 'cash'
    const t = short ? tryAct({ ...r.isle, cashM: LENT_M }, act) : asked
    const after = t.ok ? areaOf(t.isle, active)! : null
    washes.push({ cells: squareCells(corner, side) ?? [], colour: t.ok && !short ? '#ffd23f' : '#ed4034', opacity: t.ok ? 0.4 : 0.55, size: 1 })
    if (nests) washes.push(...nestWashes(nests, after, heldPen(after, squareCells(corner, side) ?? [])))
    // The square that is in the way.
    if (!t.ok && 'cell' in t.refusal) washes.push({ cells: [t.refusal.cell], colour: '#b3261e', opacity: 0.85, size: 1 })
    // The square its guests look from and the one its food comes by, where the player has turned it himself or it cannot stand (breeds-3: "which side is the front?").
    if ('pen' in p.part && (turned || !t.ok)) { const e = endsOf(corner, side, turn); washes.push({ cells: [e.front].filter((c) => c >= 0), colour: '#fffbe6', opacity: 0.95 }, { cells: [e.back].filter((c) => c >= 0), colour: '#7a4a21', opacity: 0.8 }) }
    // What its rooms would look over.
    if ('resort' in p.part) {
      const looks = lookedAt(after ?? area), over = viewCells({ corner, side, turn }), all = Array.from({ length: N }, (_, c) => c).filter((c) => looks(c).length > 0)
      // And whatever a window counts, wherever it is: gold before these windows, a little gold elsewhere (day-3, D88: a fountain did not count, and nothing said so).
      washes.push({ cells: over, colour: '#1fb6e0', opacity: 0.42, size: 1 }, { cells: all.filter((c) => !over.includes(c)), colour: '#ffb928', opacity: 0.22, size: 1 }, { cells: all.filter((c) => over.includes(c)), colour: '#ffb928', opacity: 0.8, size: 1 })
    }
    const entities: EntityView[] = 'pen' in p.part
      ? penInHand(p.part.pen, p.part.genes, corner, t.ok)
      : 'building' in p.part ? ghost(builtEntities({ id: 998, kind: tool.kind === 'building' ? tool.what : area.site.buildings.find((b) => b.id === p.ignore)!.kind, corner, turn, armoury: false }), t.ok) : []
    const pieces = 'resort' in p.part ? [resortPiece({ corner, side, turn }, 'held')] : 'nursery' in p.part ? [nurseryPiece({ corner, turn }, 'held')] : []
    let three: HandNow['three'] = null
    if ('lookout' in p.part) {
      const deck = lookoutPiece({ corner, turn })
      three = { root: deck.root, dispose: () => deck.dispose() }
      washes.push({ cells: fanOf({ corner, turn }).filter((c) => shade?.[c]), colour: '#ffd23f', opacity: 0.42, size: 1 })
    }
    const lines: string[] = [], cuts = t.ok ? cutRows(cutBy(area.site, after!.site, t.laid)) : []
    if (!t.ok) lines.push(`<span class="bad">${handNo(r.isle, act, t.refusal, turnsItself)}</span>`, ...('pen' in p.part && turned ? [SAY.front(turn)] : []))
    else {
      const read = t.after.areas.find((q) => q.area.id === active)!
      const fresh = 'pen' in p.part ? read.site.pens.find((q) => q.pen.id === (p.ignore >= 0 ? p.ignore : area.site.nextId)) : null
      if ('pen' in p.part && fresh) {
        const row = read.pens.find((q) => q.pen === fresh.pen.id)!
        const spot = mid(penEnds(fresh.pen).front)
        const path = routeOf(t.laid.path, after!.site.pathParent, 0.2), lane = routeOf(t.laid.lane, after!.site.laneParent, 0.2)
        // A gold line to its mate, a red one to the hunter that sees it.
        const parent = read.brood?.parents.find((q) => q.pen === fresh.pen.id)
        const to = (id: number | null | undefined): { x: number; y: number; z: number }[] => { const o = after!.site.pens.find((q) => q.id === id), c = o ? cellOf(xOf(o.corner) + (sideOf(o) >> 1), yOf(o.corner) + (sideOf(o) >> 1)) : -1; return c < 0 ? [] : [{ ...mid(c), y: 4 }] }
        const placement: Placement = {
          spot: { ...spot, y: 2.8 }, stars: fresh.stars, guests: Math.round(t.wanted), seen: to(parent?.mate), spoils: [...fresh.spoiledBy.map((c) => ({ ...mid(c), y: 3 })), ...to(parent?.hunter)],
          ...(path ? { path: { cells: path, price: money(t.laid.pathM) } } : {}), ...(lane ? { lane: { cells: lane, price: money(t.laid.laneM) } } : {}),
        }
        three = handPreview(placement, mpp)
        // In the hatchery what it is to the nests comes first.
        const shows = tool.kind === 'pen' && p.part.genes ? breed.shows(p.part.pen, p.part.genes) : ''
        const crated_ = tool.kind === 'crate' ? r.isle.crates.find((q) => q.key === (tool as { key: number }).key) : undefined
        const asks_ = askedOf(t.isle)
        lines.push(money2(t), ...(asks_ ? [`<span class="${asks_.good ? 'good' : 'bad'}">${esc(asks_.text)}</span>`] : []), ...(crated_?.strong && !crated_.fence ? [`<span class="warn">${SAY.wireHere(r.isle.day === 0 || !crated_.at)}</span>`] : []), ...(shows ? [shows] : []), ...(read.brood ? penLines(readIsle(r.isle).areas.find((q) => q.area.id === active)!, read, fresh.pen.id).map(tipHtml) : []), ...worth(t).slice(0, read.brood ? 2 : 4))
        // What it lacks, and the one thing that would give it: another way round where the player holds it to this one, else other ground.
        const other = turnsItself || fresh.lack === null ? null : bestWay(waysOf(TURNS), turn), reach = FB_SPECIES[fresh.pen.species].reach
        const across = fresh.lack === 'bowl' ? acrossLane(area.site, fresh.pen) : null
        if (fresh.lack === 'bowl') lines.push(`<span class="bad">${across ? SAY.acrossLane(esc(across)) : fresh.keeperSteps >= 0 ? SAY.farKeepers(fresh.keeperSteps, reach) : SAY.noKeepers}</span>`, other?.fed ? SAY.turnFed : gold ? SAY.toGold : fits.lit.near.length ? SAY.toLight : place ? SAY.atLeft : '')
        else lines.push(`<span class="dim">${SAY.fedFrom(fresh.keeperSteps, reach)}</span>`)
        if (fresh.lack === 'eye') lines.push(`<span class="bad">${turnsItself || !other?.clear ? SAY.worksAll : SAY.works}</span>`, ...(other?.clear ? [SAY.turnClear] : []))
        if (row.walk < 0.9) lines.push(`<span class="bad">${Math.round((1 - row.walk) * 100)}% would turn back: a long walk from their beds</span>`)
        if (row.dark) lines.push('<span class="good">Under the net: it cannot get out</span>', '<span class="bad">and guests see half of it</span>')
        if (row.loud) lines.push(`<span class="bad">${row.loud === 'strip' ? 'In earshot of the planes' : 'In earshot of the guns'}</span>`)
        if (row.own === 'coat' || row.own === 'look') lines.push(`<span class="good">${row.own === 'coat' ? 'Nobody has seen a coat like it' : 'No other of its kind here looks like this'}: it draws as a first</span>`)
        else if (row.own === 'pair') lines.push(`<span class="good">${after!.site.pens.some((q) => q.id !== fresh.pen.id && q.species === fresh.pen.species && isFamily(t.isle.bred, q.who, fresh.pen.who)) ? 'Two of one family' : 'One of a pair'}: they come to see the two of them</span>`)
        else if (row.breed && fresh.nth > 1) lines.push(`<span class="good">${esc(ONE_OF(row.breed).replace(/^./, (c) => c.toUpperCase()))}: it draws as a first</span>`)
        else if (fresh.nth > 1) lines.push(`<span class="dim">The ${fresh.nth === 2 ? 'second' : 'third'} here draws less</span>`)
        const rated = readIsle(r.isle).areas.find((q) => q.area.id === active)!.rating
        if (read.rating < rated && read.rating <= 3) lines.push(`<span class="bad">${SAY.lessSafe(rated, read.rating)}</span>`)
        else if (read.comfort < 0.8) lines.push(`<span class="bad">${Math.round((1 - read.comfort) * 100)}% keep away: safety here is ${read.rating} of 10</span>`)
        const was = readIsle(r.isle).areas.find((q) => q.area.id === active)!.ride, now = read.ride
        if (now && was && now.saddles > was.saddles) lines.push(`<span class="good">Carries ${now.saddles - was.saddles} riders</span>`)
        else if (heartOf({ id: active }).ride && RIDE.saddles[fresh.pen.species] && fresh.keeperSteps > RIDE.reach) lines.push(`<span class="bad">${SAY.farGrooms(fresh.keeperSteps, RIDE.reach)}</span>`)
      } else if ('lookout' in p.part) {
        lines.push(money2(t), ...lookoutLines(read, p.ignore >= 0 ? p.ignore : area.site.nextId), ...worth(t))
      } else if ('nursery' in p.part) {
        const b = read.brood!, was = readIsle(r.isle).areas.find((q) => q.area.id === active)!.brood
        const apart = b.parents.find((q) => q.unseen !== null)
        const pairs = b.pairs.filter((q) => q.lays).map((q) => q.pens.map((id) => after!.site.pens.find((o) => o.id === id)!.name).join(' and '))
        lines.push(money2(t), pairs.length ? `<span class="good">${pairs.join(', ')} would lay</span>` : b.pairs[0] ? tipHtml(pairSays(read, b.pairs[0]))
          : apart ? `<span class="bad">${whoIs(read, apart.pen)} and ${whoIs(read, apart.unseen!)} would lay, if they saw each other</span>` : '<span class="dim">Two of a kind that see each other would lay</span>')
        if (b.watched !== null && was?.watched !== b.watched) lines.push(`<span class="bad">${whoIs(read, b.watched)} could see the yard: young of another kind would hide</span>`)
      } else if ('resort' in p.part) {
        const rs = read.resorts.find((q) => q.resort.id === (p.ignore >= 0 ? p.ignore : area.site.nextId))!, asks = r.isle.party, seated = p.ignore < 0 && !short ? seatsToo(r.isle, t) : null
        // Somebody waits for such a window (D317), and this is not it; where it is, `done` says so.
        const not = asks?.kind === 'sees' && seenAt.length && !seenSo(t.isle, asks) ? [`<span class="dim">${esc(PARTY_HAND.not(PARTY_FROM(asks)))}</span>`] : []
        const over = windowOver(area, { corner, turn }, turnsItself ? TURNS : [turn], (c, way) => fits!.at.get(way)?.includes(c) === true)
        if (over) washes.push({ cells: squareCells(over.corner, side) ?? [], colour: '#ffb928', opacity: 0.3, size: 1 })
        lines.push(money2(t), ...(seated ? [`<span class="n">${seated}</span>`] : []), `<span class="n ${rs.loud ? 'bad' : 'good'}">${rs.rooms} rooms${rs.loud === 'strip' ? ': the planes' : rs.loud === 'guns' ? ': the guns' : ''}</span>`, rs.views.length ? `<span class="good">Its windows: ${WINDOWS(after!, rs).join(', ')}</span>` : `<span class="bad">${SAY.blindResort}</span>`,
          ...not, ...(over ? [`<span class="good">${WINDOW_OVER(rs.views.length, WINDOWS(area, { views: over.views, sees: over.sees, sings: null }).join(', '))}</span>`] : rs.views.length < RESORT.viewsMost ? [`<span class="dim">${WINDOW_WANTS(rs.views.length, rs.rooms * RESORT.viewM)}</span>`] : []), ...worth(t).filter((l) => !l.includes('rooms')),
          ...(p.ignore < 0 && t.guests < 3 ? [`<span class="bad">${ROOMS_EMPTY(t.after.heldBy, Math.round(t.before.wanted), t.before.rooms, t.after.seats)}</span>`] : []))
        if (read.brood) lines.push(...others(readIsle(r.isle).areas.find((q) => q.area.id === active)!, read).map(tipHtml))
      } else {
        lines.push(money2(t), ...worth(t))
        if (read.brood) lines.push(...others(readIsle(r.isle).areas.find((q) => q.area.id === active)!, read).map(tipHtml))
        if (tool.kind === 'building' && tool.what === 'yard') {
          const was = readIsle(r.isle).areas.find((q) => q.area.id === active)!.site.pens
          const fed = read.site.pens.filter((q) => q.kept && !was.find((o) => o.pen.id === q.pen.id)?.kept).map((q) => q.pen.name), reach = yardReach(lent(area), lent(after!), p.ignore >= 0 ? p.ignore : area.site.nextId, read.site.pens)
          lines.push(fed.length ? SAY.feeds(fed) : `<span class="${reach.misses ? 'bad' : 'dim'}">${esc(yardSays(reach))}</span>`)
          washes.push({ cells: reach.all, colour: '#ffb928', opacity: 0.45 }, { cells: reach.grazers, colour: '#ffb928', opacity: 0.26 })
        }
        if (tool.kind === 'building' && tool.what === 'station') {
          const road = roadTo(r.isle, active)
          if (road > 0) lines.push(`<span class="good">${SAY.onTheSpot(road)}</span>`)
          const was = readIsle(r.isle).areas.find((q) => q.area.id === active)!
          // What makes a place too safe to be a thrill says so before it is paid for (day-3, D93).
          lines.push(`<span class="n${read.comfort < was.comfort ? ' bad' : read.comfort > was.comfort ? ' good' : ''}">${read.comfort === was.comfort ? `Safety here ${was.rating} to ${read.rating}, of 10` : SAFER(was.rating, read.rating, Math.round(t.wanted))}</span>`)
        }
      }
    }
    if (t.ok) lines.splice('resort' in p.part ? 1 : lines.length, 0, ...spoils(t, ownId))
    lines.push(...cuts.map((c) => `<span class="bad">${esc(c.text)}</span>`))
    // What a click lays with a house it shows, as with a pen; and what it takes away is marked where it stands (D294, day-6: a yard's lane took the ground its pen was to have, "without a word").
    if (t.ok && !three) {
      const path = routeOf(t.laid.path, after!.site.pathParent, 0.2), lane = routeOf(t.laid.lane, after!.site.laneParent, 0.2)
      if (path || lane) three = waysPreview({ ...(path ? { path: { cells: path, price: money(t.laid.pathM) } } : {}), ...(lane ? { lane: { cells: lane, price: money(t.laid.laneM) } } : {}) }, mpp)
    }
    if (t.ok) washes.push({ cells: goesFor(area.site, after!.site), colour: '#ed4034', opacity: 0.8, metres: SPOT.metres, size: 1 })
    // Moved aside to the nearest ground that takes it, it says for what.
    const aside = onGold ? null : asideFor(area.site, side, hover, corner, p.ignore)
    if (aside) { washes.push({ cells: aside.cells, colour: '#b3261e', opacity: 0.6, size: 1 }); lines.push(`<span class="warn">${esc(SAY.aside(aside.what))}</span>`) }
    // The day's bills come at their hour: said before the click that would leave too little for them.
    const bills = billsNext(r)
    if (t.ok && !short && t.priceM > 0 && bills && r.isle.cashM - t.priceM < bills.m) lines.splice(1, 0, `<span class="bad">${SAY.billsTake(bills.m, bills.hour)}</span>`)
    if (short && t.ok) lines[0] = `<span class="bad">${REFUSED((asked as Extract<Tried, { ok: false }>).refusal)}</span>`
    done({ act, tried: t, lines: lines.filter((l) => l), bad: !t.ok || short, three, ...('pen' in p.part ? { pen: ownId } : {}), ground: [corner, side], held: { entities, pieces, coat: tool.kind === 'pen' ? bornCoat('pen' in p.part ? p.part.genes : undefined) : tool.kind === 'crate' ? r.isle.crates.find((q) => q.key === (tool as { key: number }).key)?.coat : tool.kind === 'move' ? areaOf(r.isle, tool.from)?.site.pens.find((q) => q.id === (tool as { id: number }).id)?.coat : undefined } })
  }

  /** What he has hung (R400): with nowhere to keep it, it hangs while the page is open. */
  let onWall: readonly Hung[] = start.wall ?? []
  const hangs = (all: readonly Hung[]): boolean => { if (start.onHang && !start.onHang(all)) return false; onWall = all; return true }
  /** The photograph of a day of his own on his wall as well (D325), once he has a wall to look at: once for each, for he may take it down; and one an old game has kept. */
  const wallsOwn = (): void => {
    if (!ownPhoto || ownPhoto.walled || !breed.mayWall() || !hangs([...onWall, { url: ownPhoto.url, says: ownPhoto.says, day: (r.isle.ownDays?.findLast((d) => ownPhoto!.says.startsWith(ownDayIs(d)))?.on ?? r.isle.day) + 1 }])) return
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
    const day = r.isle.day + 1, says = PRINT_SAYS(one.from, partyNames(r.isle, one), day), wall = breed.mayWall()
    const url = photograph(stage, (box) => scene.closeUp(printOf(at.filter((x) => x.area.id === active).map((x) => x.pen)), box), OWN_PRINT)
    if (wall) hangs([...onWall, { url, says, day }])
    post({ html: printNote(url, says, wall), seconds: 16, slows: false, from: one.from, letter: { key: `print:${r.tick}`, from: one.from, says, whole: `<img src="${esc(url)}" alt="">` } })
  }
  const camera = createHisCamera(overlay, {
    take(box) {
      let url = ''
      drawnWhole(() => { stage.render(); url = pictureIn(stage, box, PRINT.wide) })
      sound('ui.card', 0.8)
      return url
    },
    hang: (url, says) => hangs([...onWall, { url, says, day: r.isle.day + 1 }]),
    // Back to the wall he came from, or to see it hang there; one from the front seat that he throws away leaves him where he was.
    done(hung) { sound(hung ? 'ui.place' : 'ui.click', 0.7); if (hung || !fromSeat) breed.open({ kind: 'book', tab: 'wall' }); fromSeat = false },
  })
  /** What is in the garden's hand, over a place of those who sit by the road; null: it is over none. */
  const byRoadNow = (): ReturnType<typeof roadHand> => (garden.hand.holding() && pointer ? roadHand(r.isle, garden.hand.holding(), garden.hand.ink(), scene.groundAt(pointer.x, pointer.y)) : null)
  /** He may walk in his park (R444): after his night, and with nothing going on that wants him here. */
  const mayWalk = (): boolean => hasSeat(r) && r.escape === null && control === null && !ownDay.shows()
  /** The sign: he looks for the place to stand at, or thinks better of it. */
  const walkSign = (): void => {
    if (!mayWalk()) return
    toWalk = !toWalk
    if (toWalk) { putDownAll(); if (lines.has(active)) lines.now().putDown(); inspect = asked = null }
    sound('ui.click', 0.7)
  }
  /** Down to where he has clicked, in whichever area of his that is. */
  const walkTo = (): void => {
    const g = pointer && scene.groundAt(pointer.x, pointer.y), h = g && hoverArea(g)
    if (!g || !h || !areaOf(r.isle, h)) return sound('ui.refuse', 0.6)
    toWalk = false
    setActive(h as HeartId)
    const s = areaSpec(h)
    seat.stand(g.x - s.x, g.z - s.z)
  }
  const click = (): void => {
    if (camera.on()) return
    if (toWalk) return walkTo()
    const c = cellAt(pointer)
    if (carried) { if (carried.at) { photoTo(carried.at); sound('ui.place') } else sound('ui.click', 0.6); return }
    if (ownDay.isOpen() && view.half <= WHOLE_FROM && !looking && ownDay.click(pointOf(pointer), c)) return
    const forThem = view.half <= WHOLE_FROM && !looking ? byRoadNow() : null
    if (forThem) { if (forThem.act && doAct(forThem.act)) sound('ui.place', 0.8); else { if (!forThem.act) no.say(forThem.text); sound('ui.refuse') } return }
    if (garden.hand.holding() && view.half <= WHOLE_FROM) return void garden.hand.click(pointOf(pointer))
    // A sign is its animal's, whatever ground, guest or post of an open ride lies behind it (day-3, D191: two clicks on Tiger's did nothing).
    const signed = pointer && !tool && view.half <= WHOLE_FROM && !looking && garden.hand.holding() === null && !(lines.has(active) && lines.now().holding()) ? signUnder(pointer) : null
    if (signed) { staying = watch = null; inspect = { kind: 'pen', id: signed.pen.id }; asked = null; look(signed.pen.id); if (lines.has(active)) lines.now().close(); sound('ui.card', 0.7); return }
    // Somebody by the road looks up, and beside him is what may be set for them (R432, R443).
    const theirs = pointer && !tool && view.half <= WHOLE_FROM && !looking && !r.escape && garden.hand.holding() === null && !(lines.has(active) && lines.now().holding()) ? camps.press(pointer, (x, z, y) => scene.toScreen(x, z, y)) : null
    if (theirs) {
      six.hush()
      staying = watch = asked = null
      inspect = { kind: 'camp', key: theirs }
      if (lines.has(active)) lines.now().close()
      sound('ui.card', 0.7)
      return
    }
    // One of the six, where he walks or sits: he says what he has to say today (R417).
    const man = pointer && !tool && view.half <= WHOLE_FROM && !looking && !r.escape && garden.hand.holding() === null && !(lines.has(active) && lines.now().holding()) ? six.at(pointer, (x, z, y) => toPage(x, z, y)) : null
    if (man !== null) {
      const by = six.by(man), says = saysMet(talkNow(), man, by === null ? null : { on: active, pen: by }), site = areaOf(r.isle, active)!.site
      const of = site.pens.find((p) => (by === null ? p.carer === man : p.id === by)), usual = says || !of ? null : carerSays({ park: site, holds: r.isle.holds?.filter((h) => h.area === active) }, of)
      six.speaks(man, says ?? (usual && { who: usual.name, text: usual.text, told: null }))
      staying = watch = null
      inspect = asked = null
      sound('ui.pick', 0.6)
      return
    }
    if (!tool && view.half <= WHOLE_FROM && !looking && lines.has(active) && lines.now().pick()) return
    if (!tool || view.half > WHOLE_FROM) {
      if (view.half > WHOLE_FROM) { const g = pointer && scene.groundAt(pointer.x, pointer.y); const h = g && hoverArea(g); if (h) enter(h); else if (g && r.isle.town && Math.abs(g.x - TOWN.x) < 165 && Math.abs(g.z - TOWN.z) < 110) toTown(); return }
      staying = null
      const print = pointer && keepsakes.find((k) => k.under(pointer!.x, pointer!.y))
      if (print) { print.open(); inspect = asked = null; sound('ui.card', 0.7); return }
      const runs = roamerUnder(pointer)
      if (runs !== null) { asked = null; look(runs); if (lines.has(active)) lines.now().close(); sound('ui.card', 0.7); return }
      const flyer = flyerUnder(pointer)
      if (flyer) { inspect = flyer; asked = null; sound('ui.card', 0.7); return }
      watch = null
      const guest = guestAt()
      if (guest !== null) { asked = { kind: 'guest', id: guest }; inspect = null; sound('ui.click', 0.6); return }
      if (areaOf(r.isle, active) && garden.hand.click(pointOf(pointer))) { inspect = asked = null; return }
      const owner = c === null ? -1 : areaOf(r.isle, active)?.site.owner[c] ?? -1
      if (isRide(areaOf(r.isle, active)?.site ?? {}, owner)) { tab = 'rides'; lines.now().open(owner); return }
      inspect = c === null ? null : pick(c)
      if (inspect && 'id' in inspect) lastSet.to({ card: inspect.id })
      asked = null
      if (inspect?.kind === 'pen') look(inspect.id)
      else if (!inspect && c !== null) {
        const site = areaOf(r.isle, active)?.site
        if (site && isPath(site.kind[c]!)) asked = { kind: 'path', cell: c }
      } else if (inspect?.kind === 'building' && areaOf(r.isle, active)?.site.buildings.some((b) => b.id === (inspect as { id: number }).id && b.kind === 'visitorCenter')) { inspect = null; asked = { kind: 'gate' } }
      if (inspect || asked) sound('ui.card', 0.7)
      if (inspect && lines.has(active)) lines.now().close()
      return
    }
    updateHand()
    if (tool.kind === 'loop') {
      if (hand?.act) { if (doAct(hand.act, line[Math.floor(line.length / 2)])) { sound('build.yard'); line = []; putDown() } return }
      if (hand?.stretch) { if (hand.stretch.length) clicksOf.push(line.length); line = [...line, ...hand.stretch]; hand = null; sound('ui.place', 0.8) } else sound('ui.refuse')
      return
    }
    if (tool.kind === 'range') return
    if (!hand?.act || c === null) { if (c === null) sound('ui.refuse'); return }
    // Whoever goes by road to where it is set down.
    const opened_ = tool.kind === 'crate' ? r.isle.crates.find((q) => q.key === (tool as { key: number }).key) : undefined
    const crated = opened_ ?? (tool.kind === 'move' && tool.from !== active ? { at: tool.from, name: callIt(tool) } : undefined)
    const t = tool, at = 'corner' in hand.act ? hand.act.corner : hand.act.do === 'site' && 'corner' in hand.act.action ? hand.act.action.corner : c
    const refused = hand.tried && !hand.tried.ok ? hand.tried.refusal : null
    if (!doAct(hand.act, at)) { if (refused && refused.code !== 'cash') refusedHere(c, refused); return }
    refusals = null
    sound(t.kind === 'resort' || t.kind === 'nursery' || t.kind === 'lookout' ? 'build.resort' : t.kind === 'mast' ? 'build.tower' : t.kind === 'building' ? (t.what === 'yard' ? 'build.yard' : 'build.station') : t.kind === 'crate' ? 'island.crate' : 'build.pen')
    putDown()
    if (crated?.at && crated.at !== active) { scene.send(crated.at, active, crated.name); say(crated.at, SAY_BROOD.road(crated.name, areaSpec(active).name.toLowerCase()), 5) }
    if (opened_?.strong && !opened_.fence && areaOf(r.isle, active)?.site.pens.at(-1)?.name === opened_.name) {
      const pen = areaOf(r.isle, active)!.site.pens.at(-1)!, area = active, text = SAY.wantsFence(opened_.name, fenceM('electric'), r.isle.day === 0 || !opened_.at)
      // For as long as it is so, and once for each: it was said three times of one whose fence had been bought meanwhile (day-5, D214).
      if (once(`fence:${opened_.name}`, null, () => (areaOf(r.isle, area)?.site.pens.find((p) => p.id === pen.id)?.fence === 'wire' ? text : null), 11)) leads = { text, go: () => find(area, pen.id) }
    } else if (opened_?.casts?.length) once('itsStatue', null, SAY.itsStatue(opened_.name), 9)
    else if (opened_?.look) once('itsPen', null, SAY.itsPen(opened_.name), 7)
    // While we unpack the next crate comes into the hand by itself; later nobody asked for it (breeds-2).
    if (t.kind === 'crate' && r.isle.crates.length && r.isle.day === 0) tool = { kind: 'crate', key: r.isle.crates[0]!.key }
    // A net is let out mast by mast.
    if (t.kind === 'mast') tool = t
  }
  const pick = (c: number): Inspect | null => {
    const area = areaOf(r.isle, active)
    if (!area) return null
    const id = area.site.owner[c]!
    if (area.ride?.includes(c)) return { kind: 'loop' }
    if (area.sky?.masts.includes(c)) return { kind: 'mast', id: c }
    if (area.sky?.lookouts.some((l) => l.id === id)) return { kind: 'lookout', id }
    if (area.nursery?.id === id) { tab = 'young'; const y = area.brood!.young[0]; return y ? { kind: 'young', id: y.key } : { kind: 'nursery', id } }
    if (area.site.pens.some((p) => p.id === id)) return { kind: 'pen', id }
    if (emptyOf(area.site, id)) return { kind: 'empty', id }
    // Its platform is its pen's too.
    const seen = area.site.pens.find((p) => penEnds(p).front === c)
    if (seen) return { kind: 'pen', id: seen.id }
    if (area.ranges.some((r) => r.id === id)) return { kind: 'range', id }
    const rs = area.resorts.find((q) => squareCells(q.corner, q.side)?.includes(c))
    if (rs) return { kind: 'resort', id: rs.id }
    if (area.site.buildings.some((b) => b.id === id)) return { kind: 'building', id }
    const yard = area.brood && heartOf(area).pieces.find((q) => q.what === 'nursery')
    if (yard && xOf(c) >= yard.x && xOf(c) < yard.x + yard.w && yOf(c) >= yard.y && yOf(c) < yard.y + yard.d) { tab = 'young'; const y = area.brood!.young[0]; return y ? { kind: 'young', id: y.key } : null }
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
  const hoverArea = (g: { x: number; z: number }): AreaId | null => {
    for (const h of new Set([...r.isle.areas.map((a) => a.id), ...OURS])) { const s = areaSpec(h); if (g.x >= s.x && g.x < s.x + W * M && g.z >= s.z && g.z < s.z + H * M && (areaOf(r.isle, h) || areaPriceM(r.isle, h) !== null)) return h }
    return null
  }

  // ---------------------------------------------------------------- the pointer, the wheel, the keys
  let press: { x: number; y: number; moved: boolean; grab: { x: number; z: number } | null; view: IslandView; button: number; /** The map was still on its way (D379). */ early: boolean } | null = null
  const keys = new Set<string>(), tapped = new Set<string>()
  /** The press has taken up a post of a gondola, or its cable. */
  let drags = false
  const clampView = (v: IslandView): IslandView => { const most = wholeIsle().half; return { ...scene.ashore(v.x, v.z), half: Math.max(NEAREST, Math.min(most, v.half)) } }
  const zoom = (by: number, at: { x: number; y: number }): void => {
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
  }
  const onDown = (e: PointerEvent): void => {
    if (film.on()) return film.end()
    if (e.button === 2 || control || seat.on()) return
    canvas.setPointerCapture(e.pointerId)
    pointer = { x: e.clientX, y: e.clientY }
    press = { x: e.clientX, y: e.clientY, moved: false, grab: scene.groundAt(e.clientX, e.clientY), view, button: e.button, early: onItsWay(view, glide?.to ?? null) }
    if (tool?.kind === 'range' && e.button === 0 && from === null && !press.early) from = cellAt(pointer)
    drags = e.button === 0 && !press.early && !tool && !garden.hand.holding() && !looking && view.half <= WHOLE_FROM && lines.has(active) && lines.now().draws()
  }
  const onMove = (e: PointerEvent): void => {
    if (seat.on()) return
    pointer = { x: e.clientX, y: e.clientY }
    if (!press) return
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) press.moved = true
    const plants = garden.hand.draws() && press.button === 0, draws = plants || drags || (tool?.kind === 'range' && press.button === 0)
    if (drags && press.moved) lines.now().drawn(false)
    if (plants && press.moved) garden.hand.drawn(pointOf(pointer), false)
    if (press.moved && press.grab && !draws) {
      const g = scene.groundAt(e.clientX, e.clientY)
      if (g) { slid++; glide = null; staying = beside = null; ownDay.letGo(); view = clampView({ ...view, x: view.x + press.grab.x - g.x, z: view.z + press.grab.z - g.z }); scene.look(view) }
    }
  }
  const onUp = (e: PointerEvent): void => {
    if (!press || e.button !== press.button) return
    const p = press
    press = null
    pointer = { x: e.clientX, y: e.clientY }
    // What he pressed on is not where it was: nothing in his hand is set down by it.
    if (p.early && p.button === 0 && handFull() && view.half <= WHOLE_FROM && (!p.moved || garden.hand.draws() || tool?.kind === 'range')) return no.say(ON_ITS_WAY)
    if (garden.hand.draws() && p.button === 0 && p.moved) return garden.hand.drawn(pointOf(pointer), true)
    if (drags) { drags = false; if (p.moved) return lines.now().drawn(true) }
    if (tool?.kind === 'range' && p.button === 0) {
      // A drag fences from where it began to where it is let go; a click sets the first corner and the next click the other.
      const c = cellAt(pointer)
      if (!p.moved && from === c && !said.has('corner')) { said.add('corner'); return }
      if (p.moved || from !== c) {
        updateHand()
        const t = tool
        if (hand?.act && doAct(hand.act, c ?? undefined)) { sound('ui.place'); if (t.id === null || t.give) putDown(); else hush(SAY.range) }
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
    if (control || seat.on()) return
    if (tool?.kind === 'loop' && line.length > 1) { line = line.slice(0, Math.max(1, clicksOf.pop() ?? line.length - 6)); hand = null; sound('ui.turn', 0.6); return }
    if (from !== null) { from = null; return }
    if (garden.hand.putDown()) return
    if (lining() && lines.now().back()) return
    if (tool) putDown()
    else inspect = asked = null
  }
  const onKey = (e: KeyboardEvent): void => {
    if (film.on()) return film.end()
    if (camera.on() && (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); if (e.code === 'Escape') camera.shut(); else camera.press(); return }
    // On the control screen the numbers are its cards' (control/controlScreen.ts).
    if (e.target instanceof HTMLInputElement || control || r.escape) return
    if (seat.on()) return seat.key(e)
    if (e.code === 'Escape' && toWalk) { toWalk = false; return }
    keys.add(e.code)
    if (e.repeat) return
    tapped.add(e.code)
    if (e.code === 'KeyR' && !(lines.has(active) && lines.now().turn())) garden.hand.holding() ? garden.hand.turn() : tool ? turnHand() : turnsNow() && setAgain('turn')
    if (e.code === 'KeyZ') undo()
    if (e.code === 'Escape' && (photoDown() || keepsakes.some((k) => k.close()))) return
    if (e.code === 'Escape' && ownDay.puts()) return
    if (e.code === 'Escape' && looking === 'town') { looking = null; glideTo(wholeIsle()); return }
    if (e.code === 'Escape' && breed.isOpen()) { breed.open(null); return }
    // What is in the hand goes first, whatever is open: a click meant for the card had set an animal down in a corner, $6.3M (day-4, D136). A loop goes with all that was drawn of it.
    if (e.code === 'Escape' && tool) { if (tool.kind === 'loop') { line = []; clicksOf.length = 0 } putDown(); return }
    if (e.code === 'Escape' && garden.hand.putDown()) return
    if (e.code === 'Escape' && lines.has(active) && (lines.now().putDown() || lines.now().showing())) { lines.now().close(); return }
    if (e.code === 'Escape' && !garden.hand.putDown()) { watch = null; if (staying !== null) { staying = null; before = null } else if (tool || inspect || asked) { putDown(); inspect = asked = null } }
    if (e.code === 'Space') { e.preventDefault(); pause() }
    if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') setSpeed(Number(e.code.at(-1)) - 1)
    // On the page with a bar the Tab key goes along its keys, as everywhere.
    if ((e.code === 'Tab' && !page) || e.code === 'Home') { e.preventDefault(); staying = null; view.half > WHOLE_FROM ? enter(active) : glideTo(wholeIsle()) }
    if (e.code === 'Equal') zoom(1 / ZOOM, { x: innerWidth / 2, y: innerHeight / 2 })
    if (e.code === 'Minus') zoom(ZOOM, { x: innerWidth / 2, y: innerHeight / 2 })
  }
  const onKeyUp = (e: KeyboardEvent): void => { keys.delete(e.code); seat.released(e) }
  const onLeave = (): void => { if (!press) pointer = null }
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointerleave', onLeave)
  canvas.addEventListener('wheel', onWheel, { passive: false })
  wheelThrough(overlay, canvas)
  canvas.addEventListener('contextmenu', onContext)
  window.addEventListener('keydown', onKey)
  const stopDulling = dullClicks(() => r.escape !== null && !control && !start.headless, () => sound('ui.refuse', 0.35))
  window.addEventListener('keyup', onKeyUp)

  /** The area whose ground is in the middle of the view, once the view is down among them. */
  const followView = (): void => {
    if (view.half > WHOLE_FROM) looked('area')
    if (glide || view.half > WHOLE_FROM || staying !== null || beside !== null || seat.on()) return
    const h = hoverArea({ x: view.x, z: view.z })
    if (h && (h !== active || looking) && areaOf(r.isle, h)) setActive(h as HeartId)
    else if (h && h !== 'lake' && !areaOf(r.isle, h)) looking = h
    else if (looking === 'town' && Math.hypot(view.x - TOWN.x, view.z - TOWN.z) > 420) looking = null
  }

  // ---------------------------------------------------------------- what is clicked says something
  /** The guest under the pointer in the area in view, or null. */
  const guestAt = (): number | null => {
    if (!pointer || view.half > 330) return null
    let best: number | null = null, near = GUEST_PICK
    for (const p of people.get(active)?.at() ?? []) {
      const at = toPage(p.x, p.z, 2), d = at ? Math.hypot(at.x - pointer.x, at.y - pointer.y) : Infinity
      if (d < near) { near = d; best = p.party.id }
    }
    return best
  }
  const saidNow = (): { says: Says; at: { x: number; z: number; y?: number } } | null => {
    const run = walkOf(r, active)
    if (!asked || !run || view.half > WHOLE_FROM) return null
    if (asked.kind === 'guest') {
      const { id } = asked, p = people.get(active)?.at().find((x) => x.party.id === id)
      return p ? { says: guestSays(run, p.party), at: { x: p.x, z: p.z, y: 5 } } : null
    }
    if (asked.kind === 'gate') {
      const b = buildingsOf(run.park, 'visitorCenter')[0]!
      return { says: gateSays(run), at: { x: (xOf(b.corner) + 1) * M, z: (yOf(b.corner) + 1) * M, y: 14 } }
    }
    const s = pathSays(run, asked.cell)
    return s ? { says: s, at: mid(asked.cell) } : null
  }

  /** The pen whose sign, its name's or its tower's, is under a place of the page. */
  const signUnder = (p: { readonly x: number; readonly y: number }): { readonly pen: FbPen; readonly tower: boolean } | null => {
    const area = areaOf(r.isle, active), board = area && scene.boards(active).find((b) => p.x >= b.left && p.x <= b.left + b.width && p.y >= b.top && p.y <= b.top + b.height)
    if (!area || !board) return null
    const s = areaSpec(active), off = (pen: FbPen): number => { const f = mid(Math.max(0, penEnds(pen).front)); return Math.hypot(f.x + s.x - board.x, f.z + s.z - board.z) }
    const [pen] = [...area.site.pens].sort((a, b) => off(a) - off(b))
    return pen ? { pen, tower: board.asset === 'platform.tower' } : null
  }
  /** What a picture under the pointer means, as in the zoo (R283): a thought over a head, what a pen's sign lacks, a tower that earns less than it could. */
  const pointedAt = (): string | null => {
    const area = areaOf(r.isle, active), p = pointer
    if (!p || !area || tool || press || view.half > WHOLE_FROM || looking) return null
    const sign = lines.has(active) && !lines.now().holding() ? lines.now().saysAt(p.x, p.y) : null
    if (sign) return sign
    const thought = over_.thoughtAt(p.x, p.y)
    if (thought) return thoughtSays({ park: area.site }, thought.thought, thought)
    const board = signUnder(p)
    if (!board) return null
    const { pen } = board, read = readIsle(r.isle).areas.find((a) => a.area.id === active)!.site, tower = board.tower ? read.towers.find((t) => t.pen === pen.id) : undefined
    if (tower) return tower.shared || tower.tag === null ? POINTED.tower(towerCard(area.site, pen.id).sees ?? '') : TOWER_WORDS.sign(pen.name, tower.tag)
    if (area.site.broken.includes(pen.id)) return HAMMER_SAYS(pen.name, mendOrder(area.site).find((m) => m.pen === pen.id)?.days ?? null)
    const lack = read.pens.find((q) => q.pen.id === pen.id)?.lack
    return lack ? LACK_FIRST[lack](pen.name) : null
  }

  // ---------------------------------------------------------------- the frame
  const three = new Group()
  scene.over3d.add(three)
  let threeShown: Object3D | null = null
  /** A clicked pen whose guests see lanes or yards: each of them crossed out on the ground, as the hand shows it (R270). */
  let crossed: { readonly key: string; readonly made: { readonly root: Object3D; dispose(): void } | null } = { key: '', made: null }
  const crossesOf = (i: Inspect | null): Object3D | null => {
    const p = i?.kind === 'pen' ? readIsle(r.isle).areas.find((a) => a.area.id === active)?.site.pens.find((q) => q.pen.id === i.id) : undefined
    const mpp = (2 * view.half) / Math.max(1, innerHeight), key = p && p.lack === 'eye' && p.spoiledBy.length ? `${p.pen.id}:${p.pen.corner}:${p.pen.turn}:${p.spoiledBy.join()}:${mpp.toFixed(2)}` : ''
    if (key !== crossed.key) {
      crossed.made?.dispose()
      crossed = { key, made: key ? viewCrosses({ ...mid(penEnds(p!.pen).front), y: 2.8 }, p!.spoiledBy.map((c) => ({ ...mid(c), y: 3 })), mpp) : null }
    }
    return crossed.made?.root ?? null
  }
  let opened = false
  /** Seconds of the first speed from the nearest landing of a plane, or null while none is about. */
  const flight = (): number | null => {
    const t = ofDay(r.tick) + Math.min(1, owed)
    // The one that brought us stands on the strip as the first morning begins.
    const lands = [...(r.isle.day === 0 && fresh_ ? [-30] : []), ...ISLE_DAY.planes.map(tickAt)]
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
    clock += seconds
    if (control && control.frame(seconds) === 'closed') {
      control.dispose()
      control = null
    }
    if (control && !control.holds()) {
      // The island behind it stands and is not drawn: its picture is made again as the chair begins to turn back.
      stage.render()
      return control.rendered()
    }
    if (!opened) {
      opened = true
      scene.look(view)
      if (fresh_ || night) glide = { from: view, to: scene.over('landing', aspect(), PALETTE_SHARE * words()), t: -0.9, seconds: 2.4 }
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
      if (across || up) slid++
      if (across || up) view = clampView({ ...view, x: view.x + (across - 2 * up) * pan * Math.SQRT1_2, z: view.z + (-across - 2 * up) * pan * Math.SQRT1_2 })
    }
    if (beside !== null && !glide && (keys.size || !(inspect?.kind === 'young' && inspect.id === beside))) beside = null
    tapped.clear()
    followView()
    scene.look(view)
    updateHand()
    // Over an area for sale the hand is empty: what it holds is laid in the metres of one of ours.
    // On the way down to the town from the whole island he looks at it already: no ground of an area tells so on arrival.
    if ((view.half > WHOLE_FROM * 1.6 && !(looking === 'town' && glide && glide.to.half < WHOLE_FROM)) || (lookingAt() && areaOf(r.isle, lookingAt()!))) looking = null
    townCard.frame(looking === 'town' && r.isle.town && !r.escape && !control ? r.isle.townIs ?? AS_IT_WAS : null, () => forTheSquare(r.isle))
    const { isle } = r, now = looking ? NONE : hand ?? NONE, whole = view.half > WHOLE_FROM
    // What stands in the garden's hand, and the piece looked at: only down in an area of ours.
    if (whole || looking || r.escape || control) garden.hand.putDown()
    const forThem = whole || looking ? null : byRoadNow(), planted = whole || looking ? null : garden.frame(forThem || (press?.moved && !garden.hand.holding()) ? null : pointOf(pointer), (2 * view.half) / Math.max(1, innerHeight))
    // Over a place of those who sit by the road the garden's hand is for them (R432, roadHand.ts).
    const planting: AreaPlanting | null = forThem ? { held: { entities: [], pieces: [] }, washes: [], three: null, bad: forThem.bad || forThem.priceM > isle.cashM, lines: [forThem.bad ? `<span class="bad">${esc(forThem.text)}</span>` : `${esc(forThem.text)}: <span class="n${forThem.priceM > isle.cashM ? ' bad' : ''}">${forThem.priceM < 0 ? '+' : ''}${small(Math.abs(forThem.priceM))}</span>`] } : planted
    // Something in his hand, or something that wants him here: he is not going down.
    if (toWalk && (tool || garden.hand.holding() || lining() || !mayWalk())) toWalk = false
    canvas.style.cursor = toWalk ? 'crosshair' : ''
    if (areaOf(isle, active)) garden.hand.card()
    const shows = planting ? planting.three : now.three?.root ?? crossesOf(whole || looking || seat.on() ? null : inspect)
    if (threeShown !== shows) { threeShown?.removeFromParent(); threeShown = shows; if (threeShown) three.add(threeShown) }
    // While he is on his feet the island's clock nearly stands, and the trains go at their own speed all the same.
    ridden = seat.afoot() ? ridden + (ran > 0 ? seconds * RUN_CLOCK.ticksASecond * (FEET.rides - FEET.pace) : 0) : 0
    // A gondola in the hand, those that stand with who rides them, and the empty cabin on its first round.
    if ((whole || looking || r.escape || control) && lines.has(active)) lines.now().putDown()
    const going = lines.frame(seconds, view.half, (2 * view.half) / Math.max(1, innerHeight), !paused && isleRuns(r), ownDay.ridesAt(paused ? 0 : Math.min(1, owed)) ?? ridesOn(r.tick + (paused ? 0 : Math.min(1, owed)), ridden))
    // Where his eyes are, now that the trains stand where they do.
    const sits = seat.frame(seconds)
    if (sits) { view = sits.view; scene.look(view) }
    const roped = going && !whole && !looking ? lines.now() : null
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
    marks.show(whole ? [] : roped?.holding() || drags ? washesOf(roped?.marks() ?? []) : planting?.washes ?? now.washes)
    hatchMarks.show(whole || looking || seat.on() || planting || control ? null : hatchShown(now), (2 * view.half) / Math.max(1, innerHeight), seconds, scene.up)
    const read = readIsle(asTried(isle)), run = walkOf(r, active), t = ofDay(r.tick), open = t > GATE_FROM && t < OPEN_TICKS
    // Everyone in the area in view, as the zoo's own screens have them.
    const lived = run && !looking ? of(lives, active, createLife) : null, folk = run && !looking ? of(people, active, (id) => createPeople((l, cabin, k) => lines.seat(id, l, cabin, k))) : null
    const poses = run && lived ? lived.frame(run, life, lines.has(active) ? lines.now().trains() : [], seconds, lines.has(active) ? lines.now().glass() : [], threatOf(r, quiet)?.soon.flatMap((g) => (g.area === active ? [g.pen] : [])), sits?.afoot ? seat.where() : null) : new Map()
    // Whoever he comes by looks up at him, and one that knows him calls.
    const under = sits?.under, own_ = under && run ? penById(run.park, under.pen) : undefined, its = under && hatchOf(under.pen)
    // Under the lid of its hatch it is the pen's own animal that comes to him, and nobody else knows that he is there.
    if (under && own_ && its) {
      const { heard, knocks } = atLid.frame(poses, own_, its, life)
      cues.push(...heard.map((c) => heardUnder(c, its.hatch, (sits.ears?.yaw ?? 0) + Math.PI, view, view.half * aspect())))
      if (knocks) under.knocked(knocks)
    } else atLid.over()
    if (under && sits.lens) under.before(sits.lens)
    const greets = sits?.lens && lived && !under && !sits.afoot ? answers.animals(poses, sits.lens.position, new Set(areaOf(isle, active)?.site.pens.flatMap((p) => (p.knows ? [p.id] : []))), life) : []
    if (!sits) answers.over()
    const walking = ownDay.frame(paused ? 0 : Math.min(1, owed), seconds, life, poses, ui.panels[0]!.getBoundingClientRect().top || 76)
    const called = [...(lived?.called() ?? []), ...greets]
    stoodAt = poses
    fetches = fetches.filter((f) => f.t < f.of.times.gone && areaOf(isle, f.area) && emptyOf(areaOf(isle, f.area)!.site, f.of.pen.id))
    const leaving = fetches.flatMap((f) => {
      f.t += life
      const at = fetchAt(f.of, f.t, view.half), { pen } = f.of
      if (at.shut && !f.shut) { f.shut = true; if (pen.carer !== undefined) keeperStands.stand(pen.carer, pen, f.area, isle.day, carerParts(pen.carer, pen, 'fetched', f.tick), at.keeper) }
      return f.area === active ? [{ pen: pen.id, ...at }] : []
    })
    // Under a panel nobody sees him, and what he has to say but once would be over.
    const inSight = (x: number, z: number): boolean => { const p = toPage(x, z); return p !== null && !underPanel([...hud.panels, ...ui.panels].map((el) => el.getBoundingClientRect()), p.x, p.y) }
    keeperStands.frame(run && !looking ? active : null, isle.day, seconds, inSight)
    six.frame(run && !looking && !isle.crew ? {
      on: active, site: run.park, seed: isle.seed, day: isle.day, hour: hourAt(r.tick), lanes: lanesOf(run, paused ? 0 : Math.min(1, owed)), visit: visitNow(talkNow()), out: new Set(r.escape?.area === active ? r.escape.case.pens : []),
      usual: !r.escape && !isle.big && ownDayNow(isle) === null, away: keeperStands.man(),
    } : null, life, seconds, view.half, inSight, over_.saying() ? seconds : 0)
    const seen = run && folk ? folk.frame(run, paused ? 0 : Math.min(1, owed), ran, new Set([...called.map((c) => c.pen), ...leaving.filter((f) => f.leaves).map((f) => f.pen)]), undefined, !isle.crew, view.half) : { guests: [], keepers: [], play: NOBODY_PLAYS }
    if (folk && !paused) for (const h of folk.heard(inSight, seconds)) cues.push({ sound: h.sound, at: { x: areaSpec(active).x + h.x, y: 2, z: areaSpec(active).z + h.z }, volume: h.volume })
    // Whoever has a rail for the day stands at it.
    const theirs = run && folk ? atTheRail(isle, active, run.park, clock, open, shipFor(shipMet, r.tick)) : []
    camps.frame(alone || sits ? [] : campsNow(isle, hourAt(r.tick)), seconds, paused ? 0 : seconds, view.half, r.cut)
    // Round him who walks among them there are more, and each goes on his own feet (R444).
    const with_ = run && folk && hasSeat(r) ? of(besides, active, () => createBeside(folk)) : null, afoot = sits?.afoot === true && run && !looking ? seat.where() ?? { x: view.x - areaSpec(active).x, z: view.z - areaSpec(active).z, feet: 0, falls: 0 } : null
    if (with_ && run) with_.notes(run)
    folk?.beside(afoot !== null)
    if (!afoot) with_?.over()
    const about = with_ && run && afoot ? with_.frame(run, Math.min(1, owed), seconds, theirs.length ? [...seen.guests, ...theirs] : seen.guests, afoot, walkedOn.world(), stairsNow(), scene.up) : theirs.length ? [...theirs, ...seen.guests] : seen.guests
    inHisWay = with_ && afoot ? [...with_.rounds(), ...[...seen.keepers, ...crewWalk.where(), ...six.where()].filter((k) => Math.hypot(k.x - afoot.x, k.z - afoot.z) < 3).map((k) => ({ x: k.x, z: k.z, r: 0.2 })), ...[...(scene.stageOf(active)?.riding().values() ?? [])].map((b) => ({ x: b.x, z: b.z, r: 1.5 }))] : []
    guestsAt = about
    scene.frame({
      seconds, life, areas: read.areas, forSale: forSale(), active: lookingAt() ?? active, full: isle.guests >= read.rooms - 1, skip: tool?.kind === 'move' && tool.from === active ? tool.id : -1, held: planting?.held ?? now.held, level: tool !== null, plane: flight(), tail: tailOf(isle), fell: isle.fell, lies: litterNow(isle, hourAt(r.tick)), camps: [...camps.views(), ...(isle.byRoad ?? []).filter((t) => !forThem?.ghost.some((g) => g.tint === 'highlight' && g.key === `byroad:${t.by}:${t.kind}:highlight`)).map((t) => roadThingView(t)), ...(forThem?.ghost ?? [])], town: isle.town ? isle.townIs ?? AS_IT_WAS : null, hour: hourAt(r.tick), open, crates: isle.crates,
      also: going, lens: sits ? sits.lens ?? 'soon' : toWalk ? 'soon' : null, dark: sits ? lampsAt(hourAt(r.tick + owed)) : 0, lamps: sits || toWalk ? lights() : [],
      // After the night each of them has his post by day (crewWalk.ts): on the lanes goes nobody in particular then, or one man would be in two places.
      about: run && !looking ? { ...seen, keepers: isle.crew ? seen.keepers.map((k) => ({ ...k, variant: 0 })) : seen.keepers, guests: !sits?.lens || sits.afoot ? about : under ? atLid.people(about) : answers.people(about, sits.lens.position), lifeSize: under ? 1 : sits?.life ?? 0, afoot: sits?.afoot === true && (seat.where() ?? { x: view.x - areaSpec(active).x, z: view.z - areaSpec(active).z }), under: under?.at, poses, trains: lines.has(active) ? lines.now().trains() : [], out: r.escape?.area === active ? r.escape.case.pens : [], more: [...leaving.flatMap((f) => f.views), ...keeperStands.views(view.half, clock), ...six.views(view.half, clock), ...(isle.crew ? [] : byTheCrates(crateStands(active, isle.crates), new Set(six.where().map((m) => ROSTER.indexOf(m.who))), view.half, clock)), ...wasThere.views(view.half, clock), ...crewWalk.views(view.half, clock)], walking } : null,
    })
    // What only he sees who walks there is made while he looks for the place, a thing in a picture.
    readied = toWalk ? readied + 1 : 0
    if (readied > 1) scene.stageOf(active)?.ready(readied - 2)
    if (sits?.afoot) walkedOn.frame(scene.stageOf(active)!, READS_MS)
    // Whoever is before him and near says what is in his mind.
    if (seat.on()) seat.hears(nearTalk.frame(seconds, seat.where(), seat.yaw(), () => (folk && with_ ? folk.at().flatMap((p) => { const s = with_.at(p.slot); return s ? [{ party: p.party, x: s.x, y: s.feet, z: s.z }] : [] }) : []), (p) => (run ? guestSays(run, p).text : '')))
    if (seat.snaps()) { const wide = Math.min(innerWidth, innerHeight * PRINT.shape), high = wide / PRINT.shape; shot = pictureIn(stage, { x: (innerWidth - wide) / 2, y: (innerHeight - high) / 2, width: wide, height: high }, PRINT.wide) }
    // The clicked pen's animal: its card, and the window in it, drawn after the frame.
    // One page at a time: under the breeding pages it is put away (breeds-3).
    const shownPen = !whole && !looking && !tool && !control && !breed.isOpen() && inspect?.kind === 'pen' ? penById(areaOf(isle, active)!.site, inspect.id) : undefined
    // One that runs loose has the same card, and the view stays with it as it goes (R425).
    const runs = !whole && !looking && !tool && !control && !breed.isOpen() && inspect?.kind === 'pen' && !shownPen ? looseBy(areaOf(isle, active)!, inspect.id) : undefined, runsAt = runs && scene.stageOf(active)?.roaming().get(runs.who.id)
    if (staying !== null && staying !== (shownPen?.id ?? runs?.who.id)) staying = null
    const corner = shownPen ? toPage((xOf(shownPen.corner) + sideOf(shownPen)) * M, yOf(shownPen.corner) * M) : runsAt ? toPage(runsAt.x, runsAt.z) : null, shownWho = shownPen ?? runs?.who
    const keeperSays = shownWho?.carer === undefined ? null : saysToday(talkNow(), shownWho.carer, { on: active, pen: shownWho.id })
    const itsCard = shownPen ? animalOf(r, active, shownPen.id, lived?.doing(shownPen.id) ?? null, quiet) : runs ? looseOf(r, active, runs.who.id, runsAt?.does ?? null) : null
    const ring = ringNow(), known = itsCard && withTalk(itsCard, keeperSays), set = known && justSet()
    reads(known?.carer?.text && !card.isDressing() ? keeperSays : null, seconds)
    const animal = known && scene.stageOf(active)?.rides(known.pen) ? { ...known, does: SAY.onLoop } : known
    const clicked = animal && set?.id === animal.pen ? { ...animal, justSet: { turns: set.turns, turn: SAY.justSet.turn, back: SAY.justSet.back(set.backM), ...(SAY.justSet.why(set.paidM) ? { why: SAY.justSet.why(set.paidM) } : {}) } } : animal
    const opens = clicked && shownPen && r.escape === null && !ownDay.shows() && hatchOf(shownPen.id) ? { ...clicked, hatch: SEAT_WORDS.lid } : clicked
    card.frame(opens && ring?.on === 'tower' && ring.tower.pen === opens.pen ? { ...opens, towerWanted: true } : opens, corner, staying !== null, hud.panels[0]!.getBoundingClientRect().bottom + 6, false, [...hud.right, ...ui.panels.slice(0, 3), ...breed.panels], shownWho ? { shows: breed.born(shownWho.species, shownWho.genes ?? {}), mates: shownPen ? breed.mates(active, shownPen.id) : '', right: Math.min(innerWidth, ...hud.right.map((el) => el.getBoundingClientRect()).filter((b) => b.width > 0).map((b) => b.left)) } : undefined)
    // Its card opened, it is heard once in its own voice, unless it is asleep.
    if (shownWho?.id !== heardOn) {
      heardOn = shownWho?.id
      if (shownWho?.genes && !(shownPen && lived?.doing(shownPen.id)?.what === 'sleeps')) cues.push({ sound: 'animal.call', at: null, volume: 0.28, by: shownWho.species, cents: voiceCents(shownWho.genes) })
    }
    // One thrown back by its fence: the spark, its cry, and whose it was, as it happens.
    for (const s of lived?.sparks() ?? []) {
      const p = penById(areaOf(isle, active)!.site, s.pen), at = { x: areaSpec(active).x + s.x, y: 2, z: areaSpec(active).z + s.z }
      over_.spark(s.x, s.z)
      cues.push({ sound: 'relay.breaker', at, volume: 0.8 }, { sound: 'park.gasp', at: null, volume: 0.35 })
      if (p) { cues.push({ sound: 'animal.roar', at, volume: 0.7, by: p.species, cents: voiceCents(p.genes) }); say(null, [FENCE_HELD(p.name), wellAt(isle, active, [p.id], 'wanted') ?? ''].join(' ').trim(), 7) }
    }
    for (const k of lived?.knocks() ?? []) cues.push({ sound: KNOCKS[k.how].sound, at: { x: areaSpec(active).x + k.x, y: 2, z: areaSpec(active).z + k.z }, volume: 0.6, count: KNOCKS[k.how].heavy })
    for (const c of lived?.cries() ?? []) cues.push({ sound: c.how === 'roar' ? 'animal.roar' : 'animal.call', at: { x: areaSpec(active).x + c.x, y: 2, z: areaSpec(active).z + c.z }, volume: 0.6, by: penById(areaOf(isle, active)!.site, c.pen)!.species })
    if (pictured && start.onPicture && !glide && !control && !seat.on()) {
      pictured = false
      drawnWhole(() => {
        stage.render()
        const seen = pictureIn(stage, { x: 0, y: 0, width: innerWidth, height: innerHeight }, 640)
        start.onPicture!({ seen, whole: seen })
      })
    }
    // The camera by the track goes off.
    const snap = seat.on() ? null : roped?.snap()
    if (snap) roped!.took(snap.id, photograph(stage, (box) => scene.closeUp(snap.at, box)))
    const cabin = roped?.window()
    hud.clears(cabin?.card ?? null)
    if (cabin) scene.closeUp(cabin.at, cabin.box)
    // Not while he looks out of the pen its card is of.
    const window_ = seat.on() ? null : card.window()
    // The window is a hole to the animal: a card so long that it starts beside the letter would show the letter in it, so that waits.
    const letter = hud.panels[0]!, by = letter.getBoundingClientRect()
    letter.style.visibility = window_ && window_.top < by.bottom && window_.left < by.right && window_.right > by.left ? 'hidden' : ''
    if (window_ && shownWho) scene.closeUp(shownWho.id, window_)

    // One voice at a time (R310): a letter that comes is read before anything more is said, and lines wait for one another.
    if (hud.slows() && line$ && clock > line$.since + readFor(line$.text)) line$ = null
    if (line$ && (clock >= line$.until || (waiting.length && clock > line$.since + readFor(line$.text)))) line$ = null
    voice.frame(seconds)
    // A wish done while its line waited is not said.
    while (waiting.length && waiting[0]!.wish !== undefined && waiting[0]!.wish !== wishNow(isle, waiting[0]!.who!)?.id) waiting.shift()
    if (line$) lastSaid = clock
    // Seen without being taken there, by its own card or at the lamp; or gone from where it was.
    const his = own.up()
    if (his && (his.kind === 'egg' ? breed.isOpen(his.clutch) : inspect?.kind === 'young' && inspect.id === his.key)) own.over(clock)
    else if (his && !stillThere(his, isle)) own.over(clock, false)
    const hushed = hushes()
    const full = !hushed && handFull(), asker = control || r.escape || r.cut || hushed ? null : stoneOffer(isle) ?? partyOffer(isle) ?? hostAsk(isle)
    hud.waits(hushed || full)
    hud.folds(full ? (asker?.from ? [asker.from] : []) : null)
    if (!hushed && heldPost.length) { for (const n of heldPost) hud.post(n); heldPost = [] }
    const floor = wasThere.floor()
    // He brought hunters into the pen of one of his, and does not know what became of it (far-9): the head keeper has been there first thing.
    // Those let loose while the game forgot them (R425): who looks after the first of them says so, once.
    const back = !line$ && !hushed && !hud.slows() && !r.escape && !control && !paused && isle.back ? isle.back.flatMap((w) => looseWho(isle, w) ?? []) : null
    if (back) {
      const first = back.find((l) => l.who.care?.named) ?? back[0], by = first?.who.carer === undefined ? 'A keeper' : ROSTER[first.who.carer] ?? 'A keeper'
      if (first) { const text = SAY.back(first.who.name); say(null, text, 11, undefined, undefined, by); leads = { text, go: () => find(first.area.id, first.who.id) } }
      enterNow({ tick: r.tick, kind: 'act', act: { do: 'saidBack' } })
    }
    const led = !line$ && !hushed && !hud.slows() && !r.escape && !control && !paused ? ledLastNight(isle) : null
    if (led) {
      const { deed: d, name } = led, text = LED(name, d.slept, d.hatch)
      say(d.area, text, 10, undefined, undefined, 'The head keeper')
      leads = { text, go: () => find(d.area, d.pen) }
      enterNow({ tick: r.tick, kind: 'act', act: { do: 'seenWhy', what: 'led' } })
    }
    // R435: he took her the dinner nobody had brought her, and whoever looks after her finds the trolley empty. The line leads to her.
    const dined = !led && !line$ && !hushed && !hud.slows() && !r.escape && !control && !paused ? dinedLastNight(isle) : null
    if (dined) {
      say(dined.area, SEEN_TO, 9, undefined, undefined, dined.carer === null ? 'A keeper' : ROSTER[dined.carer] ?? 'A keeper')
      leads = { text: SEEN_TO, go: () => find(dined.area, dined.pen) }
      enterNow({ tick: r.tick, kind: 'act', act: { do: 'seenWhy', what: 'dinner' } })
    }
    // R433: he fed the one that cried in the hatchery's hall, and the head nurse has found a bottle empty. The line leads to whoever had it.
    const fed = !led && !dined && !line$ && !hushed && !hud.slows() && !r.escape && !control && !paused ? fedLastNight(isle) : null
    if (fed) {
      const { area, young } = fed
      say(area, AT_THE_BOTTLES, 9, undefined, undefined, 'The head nurse')
      if (young !== null) leads = { text: AT_THE_BOTTLES, go: () => findYoung(area, young) }
      enterNow({ tick: r.tick, kind: 'act', act: { do: 'seenWhy', what: 'bottle' } })
    }
    // R434, 650: he met the one that somebody rode away on, and it is home. The line leads to it.
    const rode = !led && !dined && !fed && !line$ && !hushed && !hud.slows() && !r.escape && !control && !paused ? rodeHome(isle) : null
    if (rode) {
      say(rode.area, RODE, 10, undefined, undefined, 'The head groom')
      leads = { text: RODE, go: () => find(rode.area, rode.pen) }
      enterNow({ tick: r.tick, kind: 'act', act: { do: 'seenWhy', what: 'rode' } })
    }
    // R438: and when those have been said, or there is nothing of them, the one of his men who heard his coaster go.
    const went = !led && !dined && !fed && !rode && !line$ && !hushed && !hud.slows() && !r.escape && !control && !paused ? trainLastNight(isle) : null
    if (went) {
      say(went.area, HEARD_IT_GO, 9, undefined, undefined, went.by)
      enterNow({ tick: r.tick, kind: 'act', act: { do: 'seenWhy', what: 'train' } })
    }
    // Once, on a quiet morning after his night: one of them tells him of the seat in his own ride, and the line leads to its card (D326).
    const tells = !led && !dined && !fed && !rode && !went && !line$ && !waiting.length && !hushed && !hud.slows() && !floor && !r.escape && !control && !paused ? seatToTell(isle) : null
    if (tells) {
      const text = SEAT_TOLD[tells.what]
      say(tells.by === null ? tells.area : null, text, 14, undefined, undefined, tells.by ?? 'The head keeper')
      leads = { text, go: () => goSmall({ ...tells, kind: 'ride', name: '' }) }
      enterNow({ tick: r.tick, kind: 'act', act: { do: 'toldSeat' } })
    }
    // Once, some days after that, while the hatch of the pen whose card is open shows on its ground: one of the men who came home with him (R429).
    const hatchBy = !tells && !line$ && !waiting.length && !hushed && !hud.slows() && !floor && !r.escape && !control && !paused && !tool && inspect?.kind === 'pen' && hatchOf(inspect.id) ? hatchToTell(isle) : null
    if (hatchBy !== null) {
      say(null, SEAT_WORDS.told, 10, undefined, undefined, hatchBy)
      enterNow({ tick: r.tick, kind: 'act', act: { do: 'toldHatch' } })
    }
    if (!line$ && !hud.slows() && !hushed && !floor && waiting.length) speak(waiting.shift()!)
    if (!whole && slides.frame({ seconds, half: view.half, at: { x: view.x, z: view.z }, slid, star: pointsOff(overlay) })) say(null, RUN_FIRST.slide, 9)
    if (!line$ && !r.escape && !hud.slows() && !hushed && !floor && !control) { lostLetters(); warnNow() }
    paintingHangs()
    if (!alone && !line$ && !r.escape && !hud.slows() && !hushed && !floor && clock > lastSaid + BREATH) { if (townPicture && !control && postComes({ day: isle.day, hour: hourAt(r.tick), said: heardToday })) townComes(townPicture); else hint(read) }
    { const m = r.escape || control ? null : own.up(); ownCard.frame(m, m && m.kind !== 'egg' ? (m.kind === 'grown' ? breed.grown : breed.young)(m.species, m.genes, m.coat) : null, EGG) }
    floats = floats.map((f) => ({ ...f, age: f.age + seconds })).filter((f) => f.age < 2.6)

    if (paid.length && paidTo === 0) paidTo = clock + PAID_SECONDS
    else if (paid.length && clock >= paidTo) { paid.shift(); paidTo = 0 }
    offer = control || r.escape || r.cut || offered ? offer : offers.look(isle)
    // On the first morning they are all there is; what a day costs and the rooms come forward as they stand in his way (R421).
    const bills = billsNext(r), way = inTheWay(isle, read, bills), rooms = tellsRooms(isle, way), whyNow = whyOf(r, tooSafe), days = calendarOf(r)
    const { strip, ask } = alone ? { strip: cameStrip(isle), ask: null } : askOf(isle), was = isle.nights.at(-1), threat = threatOf(r, quiet)
    // The hotel's manager, who asks for a resort, waits as his word does (hint): till they are all out of their crates, or somebody finds no room.
    const asks = (h: HeartId): boolean => !alone && !(h === 'landing' && !rooms && isle.crates.some((c) => c.zoo))
    const wishes: Ask[] = inOrder(isle).flatMap(({ id: h }) => { const w = asks(h) ? wishNow(isle, h) : null, at = w && whereOf(isle, h, w.id); return w && at ? [{ ...w, at }] : [] })
    page?.learns(alone)
    page?.far(view.half > NEAR_HALF)
    page?.card(inspect !== null || breed.isOpen() || ownDay.isOpen())
    hud.frame({
      ...(page ? { letters: isleLetters(isle, [['stone', stoneOffer(isle)], ['asks', partyOffer(isle)], ['host', hostAsk(isle)]], wishes, partyRow(isle), offered ? null : offer), rating: ratingOf([...r.walks.values()].map((w) => w.run)), alarm: goesNow() } : {}),
      strip, ask, shut: null, calendar: alone ? days.map((d) => ({ ...d, due: null })) : days, today: Math.min(1, t / DAY_TICKS), hour: hourAt(r.tick), byNow: was ? was.beds : null, why: rooms ? whyNow : { ...whyNow, text: '' }, counted: isle.guests,
      cashM: isle.cashM, inM: r.inM, outM: r.outM, threat: threat?.needle ?? null, threatIs: threat?.says ?? null, day: dayNamed(r.tick), month: null, speed: paused ? -1 : speed, closing: null, offer: full ? null : asker, lastDay: control || r.escape || r.cut ? null : ownDay.line(), landing: null, came: paid[0] ?? null,
      stampedNow: null, foot: tellsMoney(isle, way, askedCosts) ? footOf(isle, read, bills, r.inM) : footSmall(),
    }, seconds)
    // Under the letter's button, while one is up.
    const right = Math.max(...hud.right.map((el) => (el.hidden || !el.childElementCount ? 0 : el.getBoundingClientRect().bottom))) + (hud.empty() ? 0 : 16)
    const g = pointer && scene.groundAt(pointer.x, pointer.y)
    const model: UiModel = {
      walk: mayWalk() ? { sign: SEAT_WORDS.walk, where: toWalk ? SEAT_WORDS.where : null } : null,
      isle, outMen: menOut(isle, r.tick), reading: read, active, whole, looking: lookingAt() && areaOf(isle, lookingAt()!) ? null : looking, tab, tool, garden: whole || looking || !areaOf(isle, active) ? null : tab === 'garden' ? gardenShelf() : tab === 'rides' ? ridesShelf() : null, wanted: whole || looking || !areaOf(isle, active) ? null : hedgeAsked() ? 'garden' : tab !== 'build' && breed.wants() ? 'build' : tab === 'build' && boxed ? 'animals' : null, inspect, wishes, ring, line: line$ && line$.text === leads?.text ? { ...line$, goes: true } : line$,

 watching: watch, under: right,
      tip: carried && pointer ? { held: around(pointer), clear: panelsNow(), lines: [carried.at ? PHOTO.hand : `<span class="bad">${PHOTO.not}</span>`], bad: !carried.at } : planting ? (planting.lines.length && pointer ? { held: around(pointer), clear: panelsNow(), lines: planting.lines, bad: planting.bad } : null)
        : now.lines.length && pointer && (!press?.moved || tool?.kind === 'range') ? { held: now.ground ? onPage(...now.ground) : around(pointer), clear: panelsNow(), lines: few(now.lines), bad: now.bad } : null,
      hoverArea: g && whole ? hoverArea(g) : null,
      floats: floats.map((f) => { const p = scene.toScreen(f.x, f.z, 12); return { ...p, text: f.text, good: f.good, age: f.age } }),
      alone, opens: alone && whole && glide !== null, rooms, pictures: onWall.length > 0, busy: planting !== null || roped?.holding() === true || toWalk, road: roadTo(isle, active), room: roomNow(), herdSold: herdDay === r.isle.day ? herdSold : null, justSet: whole || looking ? null : justSet(), signs: whole || looking ? [] : ownDay.isOpen() ? ownDay.signs() : signsNow(),
      toScreen: scene.toScreen, shows: breed.shows, wishSign: breed.sign, saleTill: breed.saleTill, saleFoot: breed.saleFoot, born: breed.born, picture: breed.young, places: breed.places, young: breed.use, party: partyRow(isle), offer: offered ? null : offer, roaming: whole || looking ? NOBODY_RIDES : scene.stageOf(active)?.roaming() ?? NOBODY_RIDES, riding: whole || looking ? NOBODY_RIDES : scene.stageOf(active)?.riding() ?? NOBODY_RIDES,
    }
    wantsNow = model.wanted
    ui.draw(model)
    const asked_ = ui.panels[2]!.getBoundingClientRect()
    breed.frame({ whole, right: asked_.height > 0 ? asked_.bottom : right, quiet: control !== null || looking !== null || (!whole && (tool !== null || planting !== null)) })

    // Over their heads: what guests think as they turn from a thing, the money as it moves, the cameras.
    if (run && folk && !whole) {
      for (const e of run.events.slice(Math.max(0, run.events.length - (run.told - (heard.get(active) ?? run.told))))) if (e.kind === 'pay' || e.kind === 'spend') { const p = mid(e.cell); over_.money(String(e.cell), p.x, p.z, e.kind === 'pay' ? e.m : -e.m) }
      for (const p of folk.at()) {
        const key = `${p.party.id}:${p.party.seen.length}`
        if (p.party.thought && p.party.thought !== 'home' && r.tick - p.party.thoughtAt < 3 && !thought.has(key)) { thought.add(key); over_.think({ id: p.party.id, thought: p.party.thought, x: p.x, z: p.z }) }
      }
      if (life > 0) for (const p of folk.at()) if (p.party.doing === 'look' && (called.some((c) => c.pen === p.party.pen) ? p.party.id % 2 === 0 : (p.party.id * 7 + Math.floor(clock * 30)) % 900 === 0)) over_.flash(p.x, p.z)
      for (const c of called) if (toPage(c.x, c.z)) cues.push({ sound: 'animal.call', at: { x: areaSpec(active).x + c.x, y: 2, z: areaSpec(active).z + c.z }, volume: 0.4, by: penById(run.park, c.pen)!.species, cents: voiceCents(penById(run.park, c.pen)!.genes) })
    }
    for (const [id, w] of r.walks) heard.set(id, w.run.told)
    const there = run && !whole && !looking ? heardThere(isle, active, run.park, clock, open, shipFor(shipMet, r.tick)) : null
    // With something in hand nobody speaks over the ground he builds on, and what he had asked is over, as in the zoo (day-5, D178).
    const builds = tool !== null || garden.hand.holding() !== null || roped?.holding() === true
    if (builds) asked = null
    const heard_ = ownDay.voice(), answer = saidNow(), said = builds ? null : (heard_ && { says: { icon: 'view' as const, text: `${heard_.from}: “${heard_.says}”` }, at: { ...heard_.at, y: 6 } }) ?? answer ?? (there && toPage(there.x, there.z) ? { says: { icon: 'view' as const, text: there.text }, at: { x: there.x, z: there.z, y: 6 } } : null) ?? (run && folk && !whole ? of(alouds, active, () => createAloud((x, z) => toPage(x, z) !== null, () => givenAt(active)))(run.park, folk.at(), life) : null)
    if (!answer) asked = null
    // One who was there, at something he has made of it (R399): after everybody else, and for nobody but who comes near.
    const near_ = run && !whole && !looking && !r.escape && !control ? areaOf(isle, active)! : null
    const why = wasThere.frame({ seen: near_ && open ? whoWasThere(isle, near_) : null, site: near_?.site ?? null, half: view.half, free: !answer && !builds && !hushed && !hud.slows() && !paused && !breed.isOpen(), quiet: !line$, on: (x, z) => toPage(x, z) !== null, time: clock }, seconds)
    crewWalk.frame(isle, near_ ? active : null, r.tick, clock, (x, z) => toPage(x, z) !== null, life, wasThere.man() ?? keeperStands.man() ?? camps.man())
    const man = crewWalk.under(near_ && !builds && view.half <= 330 ? pointer : null, (x, z, y) => toPage(x, z, y), isle, over_.saying() ? seconds : 0)
    const parts = near_ && !builds ? six.says() ?? keeperStands.says() : null, sitter = near_ && !builds ? camps.says() : null, corner_ = areaSpec(active)
    const saidHere = sitter ? { says: { icon: null, text: sitter.text }, at: { x: sitter.at.x - corner_.x, z: sitter.at.z - corner_.z, y: sitter.at.y } } : man ? { says: { icon: null, text: man.text }, at: { ...man.at, y: 6 } } : why ? { says: { icon: null, text: why.text }, at: { ...why.at, y: 6 } } : parts ? { says: { icon: null, text: parts.text, who: parts.who }, at: parts.at } : said
    over_.say(saidHere?.says ?? null)
    // The dial, pointed at: who goes next and what would hold it (R332).
    const dial = overlay.querySelector('.threat:hover')?.getBoundingClientRect()
    const bar = overlay.querySelector('.strip [data-says]:hover') ?? overlay.querySelector('.strip[data-says]:hover')
    if (dial && threat && inspect?.kind !== 'pen') over_.tip(threat.says, dial.left, dial.top - 18)
    // And the marks and bars of a ride's line.
    else if (bar) { const b = besidePanel(bar); over_.tip(bar.getAttribute('data-says'), b.x, b.y) }
    else over_.tip(answer ? null : pointedAt(), pointer?.x ?? 0, pointer?.y ?? 0)
    no.frame(seconds)
    const grey = no.pointed()
    if (grey) over_.tip(grey, no.at().x, no.at().y)
    const where = new Map((folk?.at() ?? []).map((p) => [p.party.id, p]))
    const rope = r.escape || control ? null : roped?.hand() ?? null
    over_.hand(rope?.rows ?? null, rope?.foot ?? null, rope?.at ?? null, rope?.left, null, rope?.asks, rope?.works)
    if (inspect || tool || roped?.showing() || roped?.holding() || garden.hand.holding() !== null || whole) sold.close()
    { const s = control || r.escape ? null : soldNow(), list = ui.panels[0]?.getBoundingClientRect(); sold.frame(s, soldM, (list?.right ?? 0) + 8, hud.panels[0]!.getBoundingClientRect().bottom + 6) }
    if (roped) roped.card(control || r.escape ? null : ui.panels[1]!.getBoundingClientRect().bottom + 8)
    else if (lines.has(active)) lines.now().card(null)
    const lying = [...hud.panels, ...ui.panels, ...breed.panels].map((el) => el.getBoundingClientRect())
    over_.frame(whole ? 99 : seconds, (id) => where.get(id) ?? null, saidHere?.at ?? null, (x, y) => underPanel(lying, x, y), [], whole ? 99 : paused ? 0 : seconds)
    // A shower comes with an escape in the rain, and passes a while after.
    if (r.escape?.case.rain) dryAt = clock + SHOWER
    rain = Math.max(0, Math.min(1, rain + (clock < dryAt ? seconds / 0.8 : -seconds / 5)))
    const light = ownDay.light(film.on() ? FILM_HOUR : hourAt(r.tick + owed), lights(), seconds)
    // The town's as well (D288): from the hour its first window lights, else its gate's lamp alone.
    const o = areaSpec(active), inTown = townLights(light.hour, r.isle.big?.came != null).map((l) => ({ ...l, x: l.x - o.x, z: l.z - o.z }))
    const byRoads = [...camps.lights(), ...roadThingLights(r.isle.byRoad ?? [])].map((l) => ({ ...l, x: l.x - o.x, z: l.z - o.z }))
    dusk.frame(light.hour, [...light.lights, ...inTown, ...byRoads], rain, seconds, scene.stageOf(lookingAt() ?? active)?.shining(), sits?.lens != null)
    // The pteranodons are heard where they are, and only from near enough to see them do it.
    const near = Math.max(0, 1 - view.half / SKY_SOUND.fromHalfM), here = areaSpec(lookingAt() ?? active)
    for (const h of scene.stageOf(lookingAt() ?? active)?.heard() ?? []) if (near > 0) cues.push({ sound: h.sound, at: { x: here.x + h.x, y: 0, z: here.z + h.z }, volume: 0.35 + 0.65 * near })
    cues.push(...camps.heard(view))
    player?.play(cues, sits?.ears ?? null, hears(read, under !== undefined))
    cues = []
    ownDay.rendered()
    if (prints.length) takePrint()
    // Last, when the panels and the signs over the ground are drawn too: the picture on the room's monitor is all of it (isle-1: the landing's sign over the hatchery).
    control?.rendered()
  }
  /** What the island sounds like from where the view stands: its sea, its animals, its guests (sound/scene.ts, the island's bed). `low`: from under a lid, where the guests of the area are a murmur far off. */
  const hears = (read: ReturnType<typeof readIsle>, low: boolean): SoundScene => {
    const animals = read.areas.flatMap((a) => {
      const s = areaSpec(a.area.id), at = (c: number) => { const p = mid(c); return { x: s.x + p.x, z: s.z + p.z } }
      return [
        ...a.area.site.pens.map((p) => ({ at: at(p.corner), kind: p.species, hunts: isHunterKind(p.species), cents: voiceCents(p.genes) })),
        ...[...new Set(a.brood?.young.map((y) => y.young.species))].map((k) => ({ at: at(yardOf(a.area)), kind: k, hunts: false, herd: a.brood!.young.filter((y) => y.young.species === k).length, key: `yard:${k}` })),
        ...a.ranges.flatMap((q) => [q.range.prey, q.range.pack].flatMap((h) => (h ? [{ at: at(q.ground.cells[q.ground.cells.length >> 1]!), kind: h.kind, hunts: isHunterKind(h.kind), herd: h.n, key: `${a.area.id}:${q.range.id}:${h.kind}` }] : []))),
      ]
    })
    const guests = [...r.walks].flatMap(([id, w]) => { const n = w.run.parties.reduce((k, p) => k + p.size, 0); return n > 1 && !paused && (!low || id === active) ? [low ? { at: { x: view.x, z: view.z }, n: Math.min(FAR_CROWD, n) } : { at: { x: areaSpec(id).x + 360, z: areaSpec(id).z + 240 }, n }] : [] })
    const shore = Math.min(view.x + 60, view.z + 160, 3100 - view.x, 1900 - view.z)
    return { kind: 'island', centre: { x: view.x, z: view.z }, span: view.half * 2 * aspect(), coast: Math.max(0, Math.min(1, 1 - shore / 700)), town: TOWN, animals, guests }
  }
  /** The pen of whoever something he gave is about. */
  const placeOf = (g: Given): { readonly area: HeartId; readonly pen: number } | null => {
    if (g.who === undefined) return null
    for (const a of r.isle.areas) { const p = a.site.pens.find((x) => x.who === g.who); if (p) return { area: a.id, pen: p.id } }
    return null
  }
  /** Those who have come for an animal of an area of late, at its rail. */
  const givenAt = (area: HeartId): AtRail => new Map([...nightAt(area), ...inTheHall(r.isle).flatMap((g) => {
    const at = r.isle.day - g.on <= 1 ? placeOf(g) : null, text = at?.area === area ? givenRail(g, calledNow(r.isle, g)) : null
    return text ? [[at!.pen, { key: `given:${g.on}`, text }] as const] : []
  })])
  /** The night fades: once the talk of it no longer keeps anybody away, somebody at that animal's rail still speaks of it, every other day, less and less (day-4, D222: "for four days, and then nobody: a bit too fast for me"). */
  const nightAt = (area: HeartId): (readonly [number, { readonly key: string; readonly text: string }])[] => {
    const { talk, big, day } = r.isle, since = big?.came == null ? -1 : day + 1 - big.came, nth = SAY.nightAfter.findIndex(([d]) => d === since), p = nth < 0 ? undefined : areaOf(r.isle, area)?.site.pens.find((x) => x.name === talk?.name)
    return p ? [[p.id, { key: `night:${since}`, text: SAY.nightAfter[nth]![1](p.name) }]] : []
  }
  /** The day something small was last offered, and the way to it from the line that says so. */
  let suggested = -1, leads: { readonly text: string; readonly go: () => void } | null = null
  /** What would better a coaster of his with a stretch where nothing happens, tried on its drawing a few at a time while the page draws; null: nothing would; undefined: not known yet (D347). */
  let tries: { readonly areas: Isle['areas']; readonly of: Map<string, { readonly steps: ReturnType<typeof betterRide>; found?: Better | null }> } | null = null
  const betterOf = (area: HeartId, ride: number): Better | null | undefined => {
    if (tries?.areas !== r.isle.areas) tries = { areas: r.isle.areas, of: new Map() }
    const key = `${area}:${ride}`
    let t = tries.of.get(key)
    if (!t) {
      const site = lent(areaOf(r.isle, area)!, r.isle.day), read = readCoasters(site).get(ride), c = coasterById(site, ride)
      if (!read || !c) return null
      tries.of.set(key, (t = { steps: betterRide(site, c, read) }))
    }
    for (const end = performance.now() + 4; t.found === undefined && performance.now() < end; ) { const s = t.steps.next(); if (s.done) t.found = s.value }
    return t.found
  }
  const goSmall = (s: Small): void => {
    if (s.kind === 'ride') {
      const b = betterOf(s.area, s.ride)
      enter(s.area)
      putDown()
      tab = 'rides'
      lines.now().open(s.ride)
      if (b) glideTo({ ...localOf(s.area, b.cell), half: Math.min(view.half, 190) }, 1.1)
    }
    else if (s.kind === 'plate') {
      if (active !== s.area) setActive(s.area)
      putDown()
      inspect = asked = null
      const p = areaOf(r.isle, s.area)?.site.decor?.find((x) => x.id === s.piece), at = p && middleOfPiece(p), o = areaSpec(s.area)
      if (at) glideTo({ x: o.x + at.x, z: o.z + at.z, half: FOUND * 1.9 }, 1.1)
      garden.hand.open(s.piece)
    } else if (s.kind === 'garden') { if (active !== s.area) enter(s.area); putDown(); tab = 'garden' }
    else { find(s.area, s.pen); if (s.kind === 'pen') card.dressing() }
  }
  /** One new thing, in the words of whoever knows of it; false where that has been said. */
  const brings = (thing: Thing): boolean => {
    const { isle } = r
    switch (thing) {
      case 'hedge': { const minds = garden.wanted(); return minds !== null && once('hedge', null, HEDGE_FIRST(minds.pen, minds.kind), 9) }
      case 'drawing': { const drawn = isle.drawings!.find((d) => d.shipped) ?? isle.drawings!.at(-1)!; return once('drawing', null, (drawn.shipped ? SAY.shipped : SAY.drawing)(drawn.name), 10) }
      case 'gondola': return once('gondola', null, isle.gondola ? SAY.gondolaCrate(isle.gondola.name) : SAY.gondola, 10)
      case 'area': return once(`buy:${nextArea(isle)!.id}`, null, SAY.buy, 8)
      // His card stands where a letter does, and has its three answers on it.
      case 'host': return hud.empty() && !stoneOffer(isle) && !partyOffer(isle) && doAct({ do: 'host', says: 'asks' })
      default: return breed.brings(thing)
    }
  }
  /** With nothing said: the wish that opened, or what the money is for. */
  const hint = (read: ReturnType<typeof readIsle>): void => {
    const { isle } = r
    const h = view.half > WHOLE_FROM ? null : active
    const seen = h && areaOf(isle, h) ? isle.wishes[h] ?? 0 : null
    // On the page with a bar what somebody would like lies in the inbox, and nobody gives advice he has not asked for: only what is met for the first time is said (R442).
    if (!page && h && seen !== null && wishNow(isle, h) && wishSaid.get(h) !== seen && !(h === 'landing' && isle.crates.length)) { wishSaid.set(h, seen); sayWish(h); return }
    if (!page && breed.hint()) return
    // Whoever has given the counting away is not told to count (R422).
    if (!hostSees(isle) && read.heldBy === 'beds' && read.wanted > read.rooms + 6 && ofDay(r.tick) > OPEN_TICKS / 3) {
      once('firstBeds', null, SAY.firstBeds(read.rooms), 8)
      if (isle.cashM < resortPriceM(isle) && isle.loanM < loanMostM(isle)) once(`bank:${isle.day}`, null, SAY.bank, 8)
      return
    }
    if (mayBring(brought, r.tick)) for (const thing of thingsReady(isle, looking ? null : h)) if (brings(thing)) { brought = { thing, at: r.tick, looked: false }; return }
    if (!page && h && !looking && isle.day !== suggested && !paused && !tool && inspect === null && clock > didAt + STILL && savesNow(isle)) {
      const s = smallThings(isle, h).find((x) => !said.has(`small:${JSON.stringify(x)}`) && (x.kind !== 'ride' || betterOf(x.area, x.ride) !== null)), better = s?.kind === 'ride' ? betterOf(s.area, s.ride) : null
      if (better === undefined) return
      if (s) { suggested = isle.day; const text = s.kind === 'ride' ? SAY.small.ride(s.name, better!) : SAY.small[s.kind](s.name); if (once(`small:${JSON.stringify(s)}`, null, text, 14)) leads = { text, go: () => goSmall(s) }; return }
    }
  }

  let last = performance.now(), raf = 0
  const loop = (t: number): void => {
    const s = Math.min(0.1, Math.max(0, (t - last) / 1000))
    last = t
    if (!over) step(s)
    if (!over) raf = requestAnimationFrame(loop)
  }
  if (!start.headless) raf = requestAnimationFrame(loop)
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
    look(v) { opened = true; glide = null; view = v },
    pageOf: (x, z) => scene.toScreen(x, z),
    crew: () => crewWalk.where(),
    six: () => six.where().map((m) => ({ ...m, on: toPage(m.x, m.z, 1) })),
    camps: () => camps.where().map((m) => ({ ...m, on: scene.toScreen(m.x, m.z, 1) })),
    chasing: () => scene.stageOf(active)?.chasing() ?? false,
    cost: () => scene.cost(),
    parts: () => scene.parts(),
    seat: { take: (ride) => { if (hasSeat(r)) seat.take(ride) }, lift: (pen) => seat.lift(pen), stand: (x, z, yaw) => { if (hasSeat(r)) seat.stand(x, z, yaw) }, where: () => seat.where(), press: (code, down) => { const e = { code, repeat: false, preventDefault() {} } as unknown as KeyboardEvent; if (down) seat.key(e); else seat.released(e) }, up: (x, z) => scene.up(x, z), guests: () => guestsAt.filter((g) => !g.hidden), riders: () => [...(scene.stageOf(active)?.riding().values() ?? [])], herds: () => scene.stageOf(active)?.herds().map(({ x, z, kind }) => ({ x, z, kind })) ?? [], hatches: hatchesNow, marks: () => hatchMarks.now(), animal: (pen) => stoodAt.get(`pen:${pen}:animal`), faces: (yaw, pitch) => seat.faces(yaw, pitch), on: () => seat.on(), rides: () => seat.rides(), look: (dx, dy) => seat.look(dx, dy), end: () => seat.end() },
    dispose() {
      cancelAnimationFrame(raf)
      over = true
      control?.dispose()
      window.removeEventListener('pagehide', onHide)
      for (const [k, f] of [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointerleave', onLeave], ['wheel', onWheel], ['contextmenu', onContext]] as const) canvas.removeEventListener(k, f as EventListener)
      window.removeEventListener('keydown', onKey)
      stopDulling()
      no.dispose()

      window.removeEventListener('keyup', onKeyUp)
      hand?.three?.dispose()
      garden.dispose()
      seat.dispose()
      hatches.dispose()
      lines.dispose()
      crossed.made?.dispose()
      marks.dispose()
      hatchMarks.dispose()
      for (const k of keepsakes) k.dispose()
      card.dispose()
      ownCard.dispose()
      townCard.dispose()
      camera.dispose()
      film.dispose()
      sold.dispose()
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
