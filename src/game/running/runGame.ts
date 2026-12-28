/**
 * The zoo that runs, as a game in the page (R245 to R247, `?day=run`): one clock (src/core/running) under the builder's
 * own screen (../builder/fbScreen.ts), whose hands, palette and advisor it keeps; the hand builds while guests walk.
 * This holds what is in hand, the pause and the speed, and what was clicked; the rules are the core's.
 */
import { FB_VIEW, TOWER_MARK_COLOUR } from '../../core/data/fbLook.ts'
import { BUILDING_SIDE, ICE_AGE, LAND, ROUNDS, TOWER, type PartyId } from '../../core/data/frontBack.ts'
import { MOVE_LINES } from '../../core/data/theMove.ts'
import { RUN_CLOCK, RUN_EVENING, RUN_ROUNDS } from '../../core/data/running.ts'
import { act, withLanesToCome, type Action, type Refusal } from '../../core/frontback/actions.ts'
import { caseOf } from '../../core/control/cases.ts'
import type { EscapeResult } from '../../core/control/result.ts'
import type { Case, CaseKind } from '../../core/control/state.ts'
import { cellOf, KIND, TURNS, buildingsOf, isLane, isPath, occupiedRoom, penById, penEnds, sideOf, squareCells, xOf, yOf, type FbPark, type FbPen, type Turn } from '../../core/frontback/park.ts'
import type { Need } from '../../core/frontback/players.ts'
import { viewsLost, worksBy } from '../../core/frontback/laneOff.ts'
import { STAR_ROUND, weaponsHeld, weaponsNeeded } from '../../core/frontback/rules.ts'
import { palette } from '../../core/frontback/view.ts'
import { DAY_TICKS, GATE_FROM, GATE_TO, OPEN_TICKS, hourAt, ofDay } from '../../core/running/clock.ts'
import { moreDraw, roomLeft, type More } from '../../core/running/advice.ts'
import { dueEscape, threatNow } from '../../core/running/escapes.ts'
import { isGift } from '../../core/running/offers.ts'
import { askOf } from '../../core/running/rounds.ts'
import { enter, runs, startRun, tickRun, type Entry, type RunLog, type RunStart } from '../../core/running/step.ts'
import type { ZooAsLeft } from '../../core/keep/zooKeep.ts'
import { cashOf, type Offer, type Run, type RunEvent, type Timed } from '../../core/running/state.ts'
import { rodeIn } from '../../core/running/ride.ts'
import { stationBy } from '../../core/frontback/lineAct.ts'
import { drawsOf, gateOf, walkTo, wayTo } from '../../core/running/sights.ts'
import { animalView, askView, betweenAsks, billRows, byNow, calendarOf, closingView, crossedOut, gateSays, guestSays, handSays, keeperIn, offerUnread, offerView, waitsView,pathSays, shortOf, thoughtSays, threatView, threatensView, wellOf, whyToday, type Says } from '../../core/view/runView.ts'
import { FETCHED, OFFER_OVER, NO_ROOM, BACK_HOME, CLOSING_LINE, FENCE_HELD, FIRST_STAR_IS, GIFT_SAYS, IS_OUT, KIN, LAB_CLICKED, LAND_BACK, LANES_COME, LANES_PAID, NOBODY_ASKS, LOBBY_SAYS, OFFER_GOES, OWN_WAY, PASS, POINTED, RUN_FIRST, RUN_NEED, SALE_FIRST, SEALED, SALE_SAYS, TOWER_WORDS, SOLD, STAMP_UNDER, STILL_ASKS, THREAT_IS, THREAT_POINTED, WITH_THE_POST, asName, namesOf } from '../../core/view/runWords.ts'
import { bestTurn, litFor } from '../../core/view/bestTurn.ts'
import { COUNCIL_SAYS, LETTER_WAITS, closingSays, type Told } from '../../core/view/councilView.ts'
import { councilOf } from '../../core/running/council.ts'
import { goodSpot, judged } from '../../core/view/goodSpot.ts'
import { SEEN_EDGE, createGoldEdge } from './goldEdge.ts'
import { createOwnWay } from './ownWay.ts'
import { createYardMorning } from './yardMorning.ts'
import { KEEPER_SIX } from '../../assets/looks/brochure/assets/person.keeper.ts'
import { createCarerStands } from './carerStands.ts'
import { PAGE_PRINT, createFrontPage } from './frontPage.ts'
import { createPageBoard } from './pageBoard.ts'
import { SCREEN_UP } from '../../gfx/rigs/iso.ts'
import { pageAsks } from '../../core/running/firstPage.ts'
import { PAGE } from '../../core/view/pageWords.ts'
import { carersAsk, yardOf } from '../../core/running/carers.ts'
import type { Heard } from '../../core/running/keeperTalk.ts'
import { CARERS, carerParts, carerSays } from '../../core/view/carerWords.ts'
import { saysMet, saysToday, visitNow, withTalk, zooTalk, type Sentence } from '../../core/view/keeperTalk.ts'
import { createReads, createSixByDay, lanesOf, type Ground } from './sixByDay.ts'
import { needAt } from '../../core/view/needAt.ts'
import { BACK_STUCK, NOTHING_BACK, NO_NOW, noSays, purseOf } from '../../core/view/noWords.ts'
import { squareOf } from '../../core/frontback/since.ts'
import { backNow } from '../../core/running/back.ts'
import { towerNeed, towerNote } from '../../core/view/towerSays.ts'
import { NOTHING_SPOKEN, reasonOf, spokenNext } from '../../core/view/voice.ts'
import { FB_IDLE, fbFrame, heldAction, heldCorner, penClickedThrough, saleSign, screenAdvice, sectionsOpening, shutOf, towerCard, towerTurn, towerWay, type FbFrame, type HandFrame, type Held } from '../../core/view/fbView.ts'
import { yardForHand, type YardSpot } from '../../core/view/yardSpot.ts'
import { reading } from '../../core/frontback/hand.ts'
import { gardenerSays } from '../../core/view/broughtWords.ts'
import { cratedBy, cutBy } from '../../core/view/cutSays.ts'
import { CRATED } from '../../core/view/gardenWords.ts'
import { LETTER, MENDED_NOW, STAR_EARNED, animalName, nearMissNeeds } from '../../core/view/fbWords.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { Group } from 'three'
import type { Stage } from '../../gfx/stage.ts'
import { lampInk } from '../../assets/looks/brochure/garden/index.ts'
import { wornLight } from '../../assets/looks/brochure/corner/index.ts'
import { cornersOf, wearsAt } from '../../core/frontback/corners.ts'
import { cellCentre, gateSignEntity, wornBy } from '../builder/fbScene.ts'
import { mountFbScreen, shutLine, type FbModel, type FbPhase } from '../builder/fbScreen.ts'
import type { Walker } from '../builder/crowd.ts'
import { landingOf } from '../../core/frontback/move.ts'
import { atItsRail } from '../../core/frontback/furnish.ts'
import { saidInOrder } from '../move/said.ts'
import type { PaletteTab, Shelf } from '../builder/shelves.ts'
import { MOVE_WORDS } from '../move/moveWords.ts'
import { dullClicks } from './dullClicks.ts'
import type { ControlView } from '../control/controlScreen.ts'
import { createDusk, type Light } from './dusk.ts'
import { createAnimalCard } from './animalCard.ts'
import { asideFrom, intoRoom, underPanel, type Rect } from '../builder/boxPlace.ts'
import { pointsOff } from '../builder/edgeMark.ts'
import { createSlides } from '../builder/slides.ts'
import { keepOwnWay, knowsToSlide, nowKnowsToSlide, ownWayKept } from '../front/settings.ts'
import { createAloud } from './aloud.ts'
import { createFirstThoughts } from './firstThoughts.ts'
import { hadBefore, momentsOf } from '../../core/frontback/moments.ts'
import { calledDay } from '../../core/running/clock.ts'
import { SIDES_SEEN, createLife, type Place } from './life.ts'
import { KNOCKS } from './atGlass.ts'
import { createEveningCard } from './eveningCard.ts'
import { createNo } from '../builder/no.ts'
import { createThreatCard } from './threatCard.ts'
import { createSoldCard } from './soldCard.ts'
import { createPlaceCard } from './placeCard.ts'
import { fetchAt, fetchOf, type Fetch } from '../builder/fetched.ts'
import type { AnimalPose } from '../builder/roam.ts'
import type { EntityView } from '../../contract/view.ts'
import { emptyOf } from '../../core/frontback/left.ts'
import { goneBefore } from '../../core/running/gone.ts'
import { givenComes } from '../../core/view/givenWords.ts'
import { lastSold, soldName } from '../../core/frontback/sold.ts'
import { EVENING_SEEN, eveningAhead, eveningNow, eveningShines } from '../../core/running/evening.ts'
import { EVENING_SAYS, EVENING_WORDS, eveningPlanned, eveningView } from '../../core/view/eveningView.ts'
import { createWalkShow, type WalkerAt } from './walkShow.ts'
import { EVENING, eveningPace, lightHour, pictureAt, ridesTick, whereNow } from './walkTime.ts'
import { GOODNIGHT, musicOf } from './eveningMusic.ts'
import { beatsOf, phraseOf } from '../../core/data/eveningTune.ts'
import { lastTrain as lastOfTrains, runFor } from '../../core/frontback/coaster.ts'
import { HALF } from './walkLine.ts'
import { createWalkPage } from './walkPage.ts'
import type { Keepsake } from '../app/gameSave.ts'
import { LAST_DAY_SAYS, LAST_DAY_WORDS, lastDayLine, lastDayPrint, lastDayView } from '../../core/view/lastDayView.ts'
import { createLastDayCard } from './lastDayCard.ts'
import { lastDayAhead, lastDayBackM, lastDayNow } from '../../core/running/lastDay.ts'
import { createPackCard } from './packCard.ts'
import { createCrewSays } from './crewSays.ts'
import { createLeaveCard } from './leaveCard.ts'
import { packingOf } from '../../core/frontback/packing.ts'
import { leftStanding, lookedAt } from '../../core/frontback/brought.ts'
import { LEFT_HOUR, LEFT_PRINT, leftSays, strollers } from './leftPicture.ts'
import { reachOfHeld } from '../../core/view/yardReach.ts'
import { photograph, pictureIn } from './picture.ts'
import { createRideHand, roundIt } from './rideHand.ts'
import { CABIN_ROUND, LINE } from '../../core/data/gondola.ts'
import { isRide, rideById } from '../../core/frontback/rides.ts'
import { lineClock } from '../../core/running/clock.ts'
import { COASTER } from '../../core/data/coaster.ts'
import { COASTER_AGAIN, COASTER_COMES } from '../../core/view/coasterWords.ts'
import { CHAIRS_COME, LINE_COMES, LINE_FOR_FAR } from '../../core/view/lineWords.ts'
import { beenNote, createHud, furtherNote, letterNote, newsNote, partySends, stampNote, type HudHandlers, type HudView } from './hud.ts'
import { beenLetter, newsLetter, stampLetter, zooLetters, zooPages } from './zooBar.ts'
import { NEAR_HALF, barOf, type BarHandlers } from '../bar/seam.ts'
import { count, dateNow } from '../bar/reads.ts'
import { ratingOf } from '../../core/view/ratingView.ts'
import { nearInZoo } from '../../core/view/nearView.ts'
import { FURTHER_WORDS, furtherRow, furtherSaid, furtherStill, furtherView } from '../../core/view/furtherWords.ts'
import { middleOf } from '../../core/frontback/pieces.ts'
import { screenKind, screenWanted, type Screen } from '../../core/frontback/screen.ts'
import { attentionOrder } from '../../core/frontback/attention.ts'
import { HEDGE_NEED, PLATE, SHED_SAYS } from '../../core/view/gardenWords.ts'
import { bareOfPlate } from '../../core/frontback/scenery.ts'
import { createGardenHand } from './gardenHand.ts'
import { besidePanel, createOverheads } from './overheads.ts'
import { createPeople } from './people.ts'
import { createRunSound } from './runSound.ts'
import { createVoice } from './voice.ts'
import { drawnWhole } from '../tech/drawnWhole.ts'
import { isAlive, isStopped } from '../front/stopped.ts'

export interface RunGameOptions {
  readonly start: RunStart
  /** A zoo as it was left, to go on from. */
  readonly left?: ZooAsLeft | undefined
  readonly headless?: boolean
  /** Hears the zoo after each act, at each dawn and as the page goes, for the save. */
  readonly onKeep?: (zoo: ZooAsLeft) => void
  /** Two small pictures of it, each morning and as a pen is built: what the title and the list of games show it by. */
  readonly onPicture?: (photo: ZooPhoto) => void
  /** The photograph of the town's last day at its best minute (R382): the one there is already, and one as it is taken. */
  readonly keepsake?: Keepsake | null
  readonly onKeepsake?: (kept: Keepsake) => void
  /** The inbox as it was kept with this zoo, null for one from before it was; and what it is now. */
  readonly inbox?: string | null
  readonly onInbox?: ((text: string) => void) | undefined
  /** The cut has come (04 8.3): the night is ahead on this park. */
  readonly onCut?: (run: Run) => void
  /** The player has left the zoo, or the year ran out: the island is next. */
  readonly onMoved?: (run: Run) => void
  /** Escapes of this kind and no other, a few seconds apart (the test page's `&escape=`). */
  readonly escape?: CaseKind | 'none' | 'held'
}

export interface RunHooks {
  run(): Run
  log(): RunLog
  /** Moves the page's clock on, for a headless check. */
  step(seconds: number): void
  act(action: Action): boolean
  /** Any entry of a log, taken now (the picture tools play a scripted builder's game on the page). */
  enter(e: Entry): boolean
  /** The clock `ticks` on with nothing drawn; it stops where the clock does. */
  skip(ticks: number): void
  /** The animal that is out brought home by a scripted hand, with no screen. */
  answer(): Promise<void>
  /** The control screen, while it is up. */
  control(): ControlView | null
  speed(i: number): void
  screenAt(cell: number): { x: number; y: number } | null
  /** The view brought to a party, one in a cabin too, `step` near. */
  watch(party: number, step: number): boolean
  /** The view brought to so many metres east and south of the middle of what he built, `step` near. */
  look(east: number, south: number, step: number): void
  /** Those who go round on the town's last day, where they are now; and the view brought to one of them, `step` near. */
  walkers(): readonly WalkerAt[]
  watchWalker(i: number, step: number): void
  /** Where one of the six is on the page, on the morning they stand at the yard. */
  keeperAt(who: number): { x: number; y: number } | null
  /** And on any other day, on their lanes and off them (R417); and what the player has heard of them. */
  sixAt(): readonly { readonly who: string; readonly x: number; readonly z: number; readonly moves: boolean; readonly on: { x: number; y: number } | null }[]
  heardOf(): readonly Heard[]
  /** An escape ends as it is told; and who of the six stands where his animal is or was, on the page (R410). */
  back(result: EscapeResult): void
  standsNow(): readonly { readonly who: number; readonly at: { x: number; z: number }; readonly on: { x: number; y: number } | null }[]
  /** Half the view's height, and the ground at its middle, metres. */
  viewNow(): { readonly half: number; readonly x: number; readonly z: number }
  /** The view to the first page at the gate, and where that hangs, metres (R411). */
  toBoard(step: number): { readonly x: number; readonly z: number } | null
  /** The zoo as it stands: as the player sees it now, and the whole of what he built, as pictures; null with nothing drawn. */
  photo(): ZooPhoto | null
  /** The photograph of the town's last day; null while there is none. */
  keepsake(): Keepsake | null
  /** The zoo as it stands once he has left it, which the town sends after him; null with nothing drawn, or nothing built. */
  leftBehind(): Keepsake | null
}

/** Two pictures of the zoo, as data addresses. */
export interface ZooPhoto {
  readonly seen: string
  readonly whole: string
}

export interface RunGame {
  readonly hooks: RunHooks
  dispose(): void
}

type Asked = { readonly kind: 'guest'; readonly id: number } | { readonly kind: 'path'; readonly cell: number } | { readonly kind: 'gate' }
const handKey = (held: Held, turn: Turn): string => `${JSON.stringify(held)}:${turn}`
/** CSS pixels round the pointer whose squares are the ones he works at with something of the garden's in hand: the whole walk's would push its words out of sight. */
const AT_HAND = 150
/** CSS pixels round a guest's feet inside which a click is on them. */
const GUEST_PICK = 13
const M = CELL_WORLD_METRES
/** Metres of half the window's height over which a piece of the garden is a few pixels. */
const GARDEN_FAR = 60
/** Seconds between two escapes the test page asks for. */
const ASKED_GAP = 6
/** Seconds of rain after an escape in it is over. */
const SHOWER_SECONDS = 14
/** Seconds a sum the post brought stands beside the purse. */
const SUM_SECONDS = 7
/** Seconds the whole of a month takes when it is passed with one click. */
const PASS_SECONDS = 3
/** People turned back from one pen in a day, tired, at which the assistant thinks of a gondola. */
const FAR_PEOPLE = 8
/** Seconds the pointer has lain still before the view may go anywhere by itself. */
const HAND_RESTS = 1.2
/** And over one place, before it is looked for where a yard would feed it there. */
const YARD_RESTS = 0.3
/** Seconds the place of a fence that held is pointed at. */
const HELD_SEEN = 9
/** Seconds a line of the assistant's chat stands before the next. */
const CHAT_SECONDS = 7
/** How near the view goes to the six at their yard (an index into PLAN_LOOK.zoomSteps). */
const YARD_STEP = 1
/** Seconds the town's paper's question stands before what the zoo lacks is said again (R411); and pixels round the page at the gate that are the page. */
const PAPER_CALLS = 40, PAGE_REACH = 26

const NONE_MOVED: ReadonlyMap<string, Partial<EntityView> | null> = new Map()
/** The size in pixels of the page of the last day's photograph. */
const KEEPSAKE = { width: 720, height: 450 }
/** How loud the rides are while his animals go round: far off, but for the last of them, which goes for the town. */
const FAR_OFF = 0.12

/** What goes along when the zoo is left, as it stands: read from the packing list, as the crates are (R329). */
const closingLine = (park: FbPark): string => { const { gondola, drawings, shipped } = packingOf(park); return CLOSING_LINE(gondola, drawings, shipped) }

export function startRunGame(stage: Stage, options: RunGameOptions): RunGame {
  const run = options.left?.run ?? startRun(options.start)
  /** What was done since the first morning; null for a zoo from another version, whose beginning nobody has. */
  const entries: Entry[] | null = options.left ? options.left.entries && [...options.left.entries] : []
  let speed = 0
  let paused = false
  /** Ticks owed to the clock: the part of one between two. */
  let owed = 0
  let clock = 0
  let held: Held | null = null
  let turn: Turn = FB_IDLE.turn
  /** What the player has turned himself: it keeps his way round for as long as it is in the hand (R312). */
  let turned: Held | null = null
  /** The need the assistant is at, and what he has said already (R328). */
  let spoken = NOTHING_SPOKEN
  const gain = (before: FbPark, after: FbPark): number => drawsOf(after) - drawsOf(before)
  /** The hand turns what it holds to the way that works best at a spot, until the player turns it. */
  const turnsItself = (): boolean => held !== null && turned !== held
  let inspecting: number | null = null
  let naming: number | null = null
  let builtUnder: number | null = null
  let asked: Asked | null = null
  /** The palette's tab the player has open (shelves.ts). */
  let tab: PaletteTab = 'animals'
  /** The control screen, from the chair's turn to its turn back. */
  let control: ControlView | null = null
  /** An escape a reload came in the middle of, until the chair has turned to it again. */
  let left = run.escape ? options.left?.fight : undefined
  /** The control screen's own module: fetched once there is an animal to lose, so that nothing of it comes with the page. */
  let controls: typeof import('../control/controlScreen.ts') | null = null
  let fetching = false
  const fetchControls = (): void => {
    if (fetching) return
    fetching = true
    import('../control/controlScreen.ts').then((m) => { controls = m }, () => { fetching = false })
  }
  /** Seconds of play since the last escape was over: what spaces them (core/running/escapes.ts). A reload counts the clock's. */
  let quiet = (run.tick - run.lastOver) / RUN_CLOCK.ticksASecond
  /** How hard it rains, and when it stops. */
  let rain = 0, dryAt = -1
  let acted = false
  /** The game's picture is to be taken again with the next frame. */
  let pictured = options.left !== undefined
  let over = false
  /** The zoo has been on this page. */
  let drawn = false
  /** How many of the clock's events this page has shown. */
  let heardTo = run.told
  const saidOnce = new Set<string>()
  /** What the assistant has told of the council's people, by what is missing (councilView.ts). */
  const told: Told = new Map()
  /** The closing year shows on the strip once its notice has been read out, not before the good news (four fresh players saw the joke spoiled). */
  let closingShown = run.stage !== 'rounds'
  let stamped: { stamp: 'met' | 'late' | 'bridge' | 'missed'; party: PartyId; until: number } | null = null
  /** The advisor's lines that wait for the post to be read; one that no longer `holds` by then is not said. */
  const chat: { readonly text: string; readonly holds?: () => boolean }[] = []
  let saying: (typeof chat)[number] | null = null
  /** The day the coaster was spoken of. */
  let coasterSaid: number | null = null
  /** Money that came with the post and is still to be said, the first of it up until `sumTo`. */
  const sums: { readonly m: string; readonly for: string }[] = []
  /** What a letter's own money has laid already, said on it each time it is read. */
  let lanesPaid: { readonly round: number; readonly text: string } | null = null
  let sumTo = 0

  /** Until when the line he said last stands: two that came together were one, the first unread. */
  let chatTo = 0

  const fightNow = (): ZooAsLeft['fight'] => (run.escape && control ? control.fight() : left)
  const keep = (): void => options.onKeep?.({ run, fight: fightNow(), entries })
  const take = (e: Entry): boolean => {
    if (!enter(run, e)) return false
    entries?.push(e)
    keep()
    return true
  }
  /** Why the rules do not take it now, whatever the page's own hand has asked before. */
  const refused = (action: Action): Refusal => { const out = act({ ...run.park, cashM: cashOf(run) }, action); return out.ok ? { code: 'out' } : out.refusal }
  /** `why`: what is said of a refusal, where the page knows more of it than the rules; 'inHand': the click of what is held over the ground, beside which its words stand already (runView.ts handSays). */
  const doAct = (action: Action, why: 'inHand' | ((r: Refusal) => string) = (r) => noSays(run.park, action, r, purseOf(run))): boolean => {
    const before = run.park
    if (!take({ tick: run.tick, kind: 'act', action })) {
      if (why === 'inHand') sound?.play('ui.refuse')
      else no.say(why(refused(action)))
      return false
    }
    acted = true
    if (action.type === 'pen') pictured = true
    // What was sold can be had back (D68): on a card that says so, and by the key that takes back whatever he did last.
    if (action.type === 'sell') { const s = lastSold(run.park); if (s) sold.show(s) }
    // No van comes for one he made nothing of (fetchedNow), and nothing of its pen is left: its keeper stands on that ground (R410). Had back, it is his again.
    const went = action.type === 'sell' ? penById(before, action.id) : undefined
    if (went?.carer !== undefined && !emptyOf(run.park, went.id)) keeperStands.stand(went.carer, went, 'zoo', run.park.day, carerParts(went.carer, went, 'sold', run.tick), { x: (xOf(went.corner) + sideOf(went) / 2) * M, z: (yOf(went.corner) + sideOf(went) / 2) * M, facing: Math.atan2(-SCREEN_UP.x, -SCREEN_UP.z) })
    if (action.type === 'unsell') for (const p of run.park.pens) if (!penById(before, p.id)) keeperStands.drop('zoo', p.id)
    // What the click earned, said once: a star more on a standing pen, or the first pen's.
    const was = new Map(reading(before).pens.map((r) => [r.pen.id, r.stars]))
    const now = reading(run.park).pens
    const earned = now.find((r) => was.has(r.pen.id) && r.stars > was.get(r.pen.id)!)
    const first = before.pens.length === 0 ? now.find((r) => r.stars > 0) : undefined
    const said = earned && earned.stars > 0
      ? action.type === 'mend' && action.id === earned.pen.id ? MENDED_NOW(earned.pen.name, earned.stars) : STAR_EARNED[earned.stars as 1 | 2 | 3](earned.pen.name)
      : first ? FIRST_STAR_IS(first.pen.name) : null
    if (said) voice.say(said, FB_VIEW.reactSeconds)
    const boxed = cratedBy(before, run.park)
    if (boxed && action.type !== 'decor') voice.say(CRATED.did(boxed.names, boxed.n), FB_VIEW.reactSeconds)
    return true
  }
  const look = (id: number | null): void => {
    // Kept for the night's order of who was cared for (R150); a park that takes no acts any more refuses it, and nobody need hear that.
    if (id !== null && run.park.pens.some((p) => p.id === id)) take({ tick: run.tick, kind: 'act', action: { type: 'look', id } })
  }
  /** Where another yard would feed what is held just there (view/yardSpot.ts, D314): looked for once the hand has rested, for it takes some tens of milliseconds. */
  let yardAt: { readonly key: string; readonly since: number } | null = null
  const yardNow = (park: FbPark, hand: HandFrame): YardSpot | null => {
    const key = `${JSON.stringify(hand.held)}:${hand.corner}:${hand.turn}`
    if (yardAt?.key !== key) yardAt = { key, since: clock }
    return clock - yardAt.since < YARD_RESTS ? null : yardForHand(park, hand)
  }
  const yardMarks = (park: FbPark, hand: HandFrame): { readonly cell: number; readonly colour: string; readonly opacity: number }[] => { const y = yardNow(park, hand); return y ? (squareCells(y.corner, BUILDING_SIDE) ?? []).map((cell) => ({ cell, colour: '#1fb6e0', opacity: 0.85 })) : [] }
  /** The pen a gondola has been advised for. */
  let farPen: number | null = null
  /** The ground its station would fit on, while that is being said. */
  const farStation = (): readonly number[] => {
    const p = farPen === null ? undefined : penById(run.park, farPen), s = p && screen.reacting() === LINE_FOR_FAR(p.name) ? stationBy(run.park, p.id) : null
    return s ? squareCells(s.post.corner, LINE.side) ?? [] : []
  }
  const unsell = (): void => {
    const s = lastSold(run.park)
    if (!s) return no.say(NOTHING_BACK)
    const name = soldName(s) || SOLD.house
    if (doAct({ type: 'unsell' }, (r) => (r.code === 'cash' ? SOLD.cash(name, `$${s.priceM.toFixed(1)}M`) : SOLD.taken(name)))) {
      sound?.play('ui.place')
      voice.say(SOLD.again(name), FB_VIEW.reactSeconds)
      if (s.pen) { rides.close(); inspecting = s.pen.id } else if (s.line || s.coaster) { tab = 'rides'; rides.open((s.line ?? s.coaster)!.id) }
    }
  }
  // A ride that is drawn or open is what he is at: "There is nothing to take back" was said over a tower he had just pulled out of the cable (day-6, D250).
  // Else the last thing he did today goes back, and with the next press the one before it (D319).
  const undo = (): void => {
    if (rides.undo()) return
    const next = backNow(run)
    if (!next || next.type === 'sell') return unsell()
    const cell = squareOf(next, run.park), at = cell >= 0 ? cellCentre(cell) : null, had = cashOf(run)
    if (!take({ tick: run.tick, kind: 'back' })) return no.say(BACK_STUCK)
    acted = true
    const m = cashOf(run) - had
    if (at && Math.abs(m) >= 0.05) over_.money(`back:${run.told}:${cell}`, at.x, at.z, m)
    sound?.play(Math.abs(m) >= 0.05 ? 'ui.cash' : 'ui.pick')
  }
  /** Anything lifted is the core's pickUp (04 8.4), sent only where it does something. */
  const lift = (): boolean => {
    const out = act({ ...run.park, cashM: cashOf(run) }, { type: 'pickUp' })
    if (!out.ok || !out.park.attack || run.park.attack) return false
    doAct({ type: 'pickUp' })
    return run.cut
  }

  /** A standing pen or building lifted into the hand, turned as it stands, or as the advisor would have it. */
  function lifts(id: number): void {
    inspecting = null
    if (lift()) return
    held = { kind: 'moving', id }
    const placed = run.park.pens.find((p) => p.id === id) ?? run.park.buildings.find((b) => b.id === id)
    if (placed) turn = placed.turn
    const named = building() ? screenAdvice(parkNow()).click : null
    // The way round he means it stays, or the hand would turn it to its own best way and the tower it was lifted for would not be had (zoo-1, $1.5M).
    if (named?.type === 'move' && named.id === id) { turn = named.turn; turned = held }
  }

  // ---------------------------------------------------------------- the park as the screen reads it

  /** What the cash decides on this screen: a price it passes makes the hand and the advisor read the park again. */
  const prices = (park: FbPark): number[] => [...new Set([...palette(park).filter((p) => p.ready).map((p) => p.priceM), ...TOWER.priceM, ...LAND.plots.map((p) => p.priceM), ICE_AGE.stakeM])]
  let read: { of: FbPark; key: string; park: FbPark } | null = null
  /**
   * The park with the cash as it was when it last mattered. The rules' readings are kept by the park's own value, so a
   * park made again with every guest's ticket would work the advisor and the lit ground out thirty times a second.
   * With something in hand the way to it is paid from the same cash, so then every dollar million counts.
   */
  const parkNow = (): FbPark => {
    const cash = cashOf(run)
    const key = `${prices(run.park).filter((p) => p <= cash).length}:${garden.holding() ? (cash < 5 ? cash.toFixed(1) : Math.floor(cash)) : held || rides.holding() ? Math.floor(cash) : ''}`
    if (!read || read.of !== run.park || read.key !== key) read = { of: run.park, key, park: { ...run.park, cashM: cash } }
    return read.park
  }

  /** The animal that would make up what the walk keeps away, while the advisor has nothing else to ask for and the day falls short. */
  const moreNow = (park: FbPark, need: string): More | null => {
    const ask = askOf(run)
    return need === 'open' && ask !== null && drawsOf(park) < ask ? moreDraw(park) : null
  }

  const overlay = Object.assign(document.createElement('div'), { className: 'overlay' })
  document.body.append(overlay)
  const sound = createRunSound(options.headless ?? false)
  const no = createNo({ overlay, purse: () => purseOf(run), sound: () => sound?.play('ui.refuse') })
  /** `plan`: the pointer is over the plan itself, not over a panel. */
  const pointer: { x: number; y: number; plan: boolean; on: Element | null } = { x: 0, y: 0, plan: false, on: null }
  const onPointer = (e: PointerEvent): void => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.plan = e.target === stage.renderer.domElement; pointer.on = e.target instanceof Element ? e.target : null }
  window.addEventListener('pointermove', onPointer, { capture: true })
  window.addEventListener('pointerdown', onPointer, { capture: true })
  const onHand = (e: PointerEvent): void => { pointedAtTime = clock; if (e.type !== 'pointermove') pressing = e.type === 'pointerdown'; if (e.type === 'pointerdown') couldBuild = building() }
  for (const kind of ['pointermove', 'pointerdown', 'pointerup', 'pointercancel'] as const) window.addEventListener(kind, onHand, { capture: true })

  /** The guest under the pointer, or null. */
  const guestAt = (): number | null => {
    let best: number | null = null, near = GUEST_PICK
    for (const p of people.at()) {
      const at = screen.screenOf(p.x, p.z, p.y + 2)
      const d = at ? Math.hypot(at.x - pointer.x, at.y - pointer.y) : Infinity
      if (d < near) { near = d; best = p.party.id }
    }
    return best
  }

  /** The pen whose sign, its name's or its tower's, is under the pointer. */
  const signUnder = (...of: readonly ('prop.sign.gate' | 'platform.tower')[]): number | null =>
    of.flatMap((a) => screen.signs(a)).find((b) => pointer.x >= b.left && pointer.x <= b.left + b.width && pointer.y >= b.top && pointer.y <= b.top + b.height)?.pen ?? null
  const building = (): boolean => !run.escape && !run.cut && !control && !walkPage.shows()
  const own = createOwnWay({ read: ownWayKept, write: keepOwnWay })
  /** His key is held (R407). */
  let asks = false
  /** A button of the mouse is down, and when the pointer last went anywhere, by the page's clock. */
  let pressing = false, pointedAtTime = -Infinity
  /** He could build as the button went down. */
  let couldBuild = false
  /**
   * The view goes nowhere by itself (D249, D263): while something is in the hand, a button is down or the pointer is on its way. Five times in two sittings it had
   * gone as day-6 was about to click. What wants to be seen meanwhile is pointed at (`seenNow`).
   */
  const handFull = (): boolean => held !== null || garden.holding() !== null || rides.holding()
  const handBusy = (): boolean => handFull() || pressing || clock - pointedAtTime < HAND_RESTS
  const screen = mountFbScreen({ stage, overlay }, {
    pick(cell) {
      // Pressed before one got out, and let go after: it is still set down.
      if (!building() && !(couldBuild && run.escape && !control)) return
      if (garden.holding()) return void garden.click(screen.pointer())
      // A sign is its animal's, whatever ground or post of an open ride lies behind it (D183, D191).
      const signed = held || rides.holding() ? null : signUnder('prop.sign.gate', 'platform.tower')
      // The morning at the yard (R410): one of the six spoken to, and then the animal he is to go to.
      if (!held && !rides.holding() && yard.here()) {
        const who = yard.at(pointer, (x, z, y) => screen.screenOf(x, z, y)), one = yard.spoken()
        if (who === 'crowd') return toYard()
        if (who !== null) { yard.speaks(who === one ? null : who); asked = null; inspecting = null; rides.close(); sound?.play('ui.pick', 0.6); return }
        if (one !== null) {
          const to = penById(run.park, signed ?? run.park.owner[cell] ?? -1)
          if (!to) return void yard.speaks(null)
          if (to.carer === one || doAct({ type: 'carer', id: to.id, who: one })) { yard.goes(run, one, to.id); sound?.play('ui.place', 0.7) }
          return
        }
      }
      // The page lies open: an animal pressed is the one on it (R411). And the page at the gate, pressed, is laid open.
      if (!held && !rides.holding()) {
        const of = signed ?? run.park.owner[cell] ?? -1, board = pageAt.at(), hung = board && screen.screenOf(board.x, board.z, board.y)
        if (pageAsks(run) && paper.isOpen() && penById(run.park, of) && paper.pick(of)) return
        if (hung && Math.hypot(hung.x - pointer.x, hung.y - pointer.y) < PAGE_REACH) return paper.open()
        if (paper.isOpen()) return paper.close()
      }
      if (signed !== null) { naming = asked = null; inspecting = signed; rides.close(); look(signed); return }
      // One of the six, wherever he is met: he says what he has to say today (R417).
      const man = held || rides.holding() || run.escape ? null : six.at(pointer, (x, z, y) => screen.screenOf(x, z, y))
      if (man !== null) {
        const by = six.by(man), says = saysMet(zooTalk(run), man, by === null ? null : { on: 'zoo', pen: by }), of = run.park.pens.find((p) => (by === null ? p.carer === man : p.id === by)), usual = says || !of ? null : carerSays(run, of)
        six.speaks(man, says ?? (usual && { who: usual.name, text: usual.text, told: null }))
        naming = asked = null
        inspecting = null
        rides.close()
        sound?.play('ui.pick', 0.6)
        return
      }
      if (!held && rides.pick()) return
      if (!held) {
        naming = null
        asked = null
        const guest = guestAt()
        if (guest !== null) {
          asked = { kind: 'guest', id: guest }
          inspecting = null
          sound?.play('ui.click', 0.6)
          return
        }
        if (garden.click(screen.pointer())) {
          inspecting = null
          return
        }
        const { park } = run
        const owner = park.owner[cell] ?? -1
        if (isRide(park, owner)) {
          tab = 'rides'
          return rides.open(owner)
        }
        // The place one of his has left tells whose it was (R391).
        if (emptyOf(park, owner)) { inspecting = null; rides.close(); place.open(owner); sound?.play('ui.card', 0.7); return }
        place.close()
        const platformOf = park.pens.find((p) => penEnds(p).front === cell)?.id
        const gate = buildingsOf(park, 'visitorCenter')[0]
        inspecting = park.pens.some((p) => p.id === owner) || park.buildings.some((b) => b.id === owner && b.kind !== 'visitorCenter' && b.kind !== 'lab') ? owner : platformOf ?? null
        if (inspecting === null && (owner === gate?.id || cell === gateOf(park))) asked = { kind: 'gate' }
        else if (inspecting === null && isPath(park.kind[cell]!)) asked = { kind: 'path', cell }
        if (inspecting === null && owner === occupiedRoom(park).id && occupiedRoom(park).kind === 'lab') { tab = 'animals'; voice.say(LAB_CLICKED, FB_VIEW.reactSeconds * 1.5); sound?.play('ui.pick', 0.6) }
        if (asked) sound?.play('ui.click', 0.6)
        if (inspecting !== null) rides.close()
        look(inspecting)
        return
      }
      // What is built is what the picture on screen shows (stranger N): the drawn ghost's corner, or, with none drawn of
      // what is in hand, the one the click itself would show.
      const park = parkNow()
      // Drawn for this square: a click that came with no move before it is at its own place, not where the pointer was (zoo-1, zoo-3).
      const pictured = shown !== null && shown.cell === cell && shown.hand === handKey(held, turn) ? shown : null
      if (turnsItself() && !pictured) turn = bestTurn(park, held, cell, turn, gain)
      const drawn = pictured ? pictured.corner : heldCorner(park, held, cell, turn)
      const action = heldAction(held, drawn, turn)
      const through = penClickedThrough({ ...run.park, cashM: cashOf(run) }, held, action, cell)
      if (through !== null) {
        held = null
        inspecting = through
        naming = null
        look(through)
        return
      }
      const how = held.kind === 'part' && action.type === 'pen' ? judged(park, action) : null
      if (!doAct(action, 'inHand')) return
      // He does well without the gold square: it steps back, and the assistant says so once (R407).
      if (own.sets(how)) chat.unshift({ text: OWN_WAY.says })
      // Everything leaves the hand once it stands: with the clock running, a second yard nobody meant is $6M gone
      // (whole-3: "yard tool stays in the hand after placing, pens do not").
      held = null
      builtUnder = cell
    },
    hold(tile) {
      rides.putDown()
      rides.close()
      inspecting = null
      asked = null
      garden.putDown()
      const same = held?.kind === 'part' && JSON.stringify(held.part) === JSON.stringify(tile.part)
      if (!same && lift()) return
      held = same ? null : { kind: 'part', part: tile.part }
      if (!held) return
      turn = towerTurn(parkNow(), held, turn)
      // The advisor's good spot is a place and a way round: the part he names comes turned as he means it (whole-4: the
      // gold square cost 72 guests as it came to hand and brought 114 turned once).
      const says = screenAdvice(parkNow())
      const named = says.click ?? moreNow(parkNow(), says.need.kind)?.action ?? null
      if (named && ((named.type === 'pen' && tile.part.type === 'pen' && named.species === tile.part.species) || (named.type === 'building' && tile.part.type === 'building' && named.kind === tile.part.kind))) turn = named.turn
    },
    stake() {
      inspecting = null
      if (held?.kind === 'stake') held = null
      else if (!lift()) held = { kind: 'stake' }
    },
    turn() {
      if (control) return
      if (garden.holding()) return garden.turn()
      if (rides.turn()) return
      turn = TURNS[(TURNS.indexOf(turn) + 1) % 4]!
      turned = held
    },
    back: () => !control && rides.back(),
    putDown() {
      if (control) return
      garden.putDown()
      threatens.close()
      if (rides.putDown()) return
      rides.close()
      held = null
      inspecting = null
      asked = null
    },
    nameSign(pen) {
      if (!building() || held) return
      // One card at a time: a ride's stood on beside it, and over its cross in a small window.
      rides.close()
      inspecting = pen
      naming = pen
      asked = null
      look(pen)
    },
    move: (id) => lifts(id),
    certify: (id) => void doAct({ type: 'certify', id, weapons: Math.max(0, weaponsNeeded(run.park) - weaponsHeld(run.park)) }),
    closeCard() {
      inspecting = null
      naming = null
    },
    tab(t) {
      turnsTo(t)
      sound?.play('ui.click', 0.6)
    },
    shelf(of, action, data) {
      if (!building()) return
      if (of === 'rides') {
        garden.putDown()
        return rides.shelfDid(action, data)
      }
      rides.putDown()
      rides.close()
      held = null
      inspecting = null
      asked = null
      garden.pressed(action, data)
      // The view stays where he has it: it had gone in to a rail as the first piece was taken in hand, and the first click missed (day-4, D128). The shelf says how to come nearer.
    },
    draws: () => building() && (garden.holding() !== null ? garden.draws() : !held && rides.draws()),
    drawn(done) {
      if (garden.holding() !== null) garden.drawn(building() ? screen.pointer() : null, done)
      else rides.drawn(done)
    },
    ask() {
      own.ask()
      sound?.play('ui.click', 0.7)
    },
    // whole-2: a click on the sale sign with a pen in hand dropped the pen there.
    buy() {
      held = null
      doAct({ type: 'land' })
    },
  })

  const garden = createGardenHand(overlay, {
    ground: () => 'zoo', pointer: () => pointer,
    moments(id) { const pen = penById(run.park, id); return pen ? [...hadBefore(run, pen), ...momentsOf(run.park, pen, 'zoo', (day) => calledDay(run, day))] : [] },
    park: () => parkNow(), run: () => run, act: doAct, play: (s, v) => sound?.play(s, v), screenOf: (x, z, y) => screen.screenOf(x, z, y), pageOf: (x, z) => screen.pageOf(x, z), far: () => screen.half() > GARDEN_FAR, look: (x, z) => screen.look(x, z), covered: (x, y) => screen.covered(x, y),
    aside(places) { const list = overlay.querySelector('.fb-pal')?.getBoundingClientRect(); if (list) asideAt(places, list) },
  })
  const slides = createSlides({ known: knowsToSlide, learnt: nowKnowsToSlide })

  /** What would hide the works is ringed while guests see them and he has laid no hedge yet, nor a wall. Trees say nothing: a row of blossom by the gate kept it from being named (played by hand, 2026-12-23). */
  const hedgeWanted = (park: FbPark): Screen | null => (park.decor?.some((p) => p.kind === 'hedge' || p.kind === 'wall') ? null : screenWanted(park)?.kind ?? null)

  const aloud = createAloud((x, z) => screen.screenOf(x, z) !== null), crewSays = createCrewSays((x, z) => screen.screenOf(x, z) !== null, (x, z) => over_.flash(x, z))
  const firsts = createFirstThoughts((x, z) => screen.screenOf(x, z) !== null)
  const people = createPeople((ride, car, k) => rides.seat(ride, car, k))
  const voice = createVoice(screen)
  const animals = createLife()
  const card = createAnimalCard(overlay, {
    rename: (pen, name) => void doAct({ type: 'rename', id: pen, name: asName(name) }),
    paint: (pen, coat) => void doAct({ type: 'paint', id: pen, coat }),
    move: (pen) => lifts(pen),
    sell(pen) {
      inspecting = null
      place.close()
      doAct({ type: 'sell', id: pen, back: true, to: { kind: 'park', nth: goneBefore(run, 'park') } })
    },
    mend: (pen) => void doAct({ type: 'mend', id: pen }),
    tower: (pen) => void doAct({ type: 'tower', id: pen }),
    fence: (pen) => void doAct({ type: 'fence', id: pen, fence: 'electric' }),
    unfence: (pen) => void doAct({ type: 'fence', id: pen, fence: 'wire' }),
    // The one it has already is no refusal.
    carer: (pen, who) => { if (penById(run.park, pen)?.carer !== who) doAct({ type: 'carer', id: pen, who }) },
    furnish(pen) { const all = atItsRail(run.park, pen); if (all && doAct(all)) sound?.play('ui.place') },
    dress: (pen, look) => void doAct({ type: 'dress', id: pen, look }),
    dressing(id, card) { const pen = penById(run.park, id); if (pen) aside([...squareCells(pen.corner, sideOf(pen)) ?? [], penEnds(pen).front].filter((c) => c >= 0), card) },
    closer: () => screen.stayWith(inspecting),
    close() {
      inspecting = null
      naming = null
    },
  })
  /** Cameras: now and then while people look, and many at once when the animal calls to them. */
  let nextPicture = 1
  const pictures = (life: number, called: readonly number[]): void => {
    nextPicture -= life
    const looking = people.at().filter((p) => p.party.doing === 'look')
    // The film crew's lamp, at the rail of their star.
    for (const [pen, f] of run.fame) {
      const p = run.tick < f.from && nextPicture <= 0 ? penById(run.park, pen) : undefined
      if (p) flashes.push({ ...cellCentre(penEnds(p).front), in: 0.4 })
    }
    const at = looking.filter((p) => called.includes(p.party.pen))
    for (const p of at.filter((_, i) => i % 2 === 0).slice(0, 7)) flashes.push({ x: p.x, z: p.z, in: 0.25 + ((p.party.id * 37) % 100) / 80 })
    if (nextPicture <= 0) {
      nextPicture = 1.4 + (run.tick % 7) * 0.3
      const p = looking[run.tick % Math.max(1, looking.length)]
      if (p) flashes.push({ x: p.x, z: p.z, in: 0 })
    }
    for (let i = flashes.length - 1; i >= 0; i--) if ((flashes[i]!.in -= life) <= 0) { const f = flashes.splice(i, 1)[0]!; over_.flash(f.x, f.z) }
  }
  const flashes: { x: number; z: number; in: number }[] = []
  /** The map goes from under a card that opens, where what it is about lies there (D114). */
  function aside(cells: readonly number[], card: Rect): void { asideAt(cells.map(cellCentre), card) }
  function asideAt(places: readonly { readonly x: number; readonly z: number }[], card: Rect): void {
    const { dx, dy } = asideFrom(places.map((p) => screen.pageOf(p.x, p.z)), card, roomNow(), { w: innerWidth, h: innerHeight })
    screen.shift(dx, dy)
  }
  /** What the lists at the left and the money at the right leave of the window. */
  function roomNow(): Rect {
    const wall = Math.min(innerWidth, ...hud.right.map((el) => el.getBoundingClientRect()).filter((b) => b.width > 0).map((b) => b.left)), shelf = overlay.querySelector('.fb-pal')?.getBoundingClientRect().right ?? 0
    return { left: shelf + 8, top: 118, right: wall - 8, bottom: innerHeight - 90 }
  }
  /** A line that is being drawn has come to this square (D333). */
  function clears(end: number): void {
    const { dx, dy } = intoRoom(roundIt(end).map(cellCentre).map((p) => screen.pageOf(p.x, p.z)), roomNow())
    screen.shift(dx, dy)
  }
  /** On the town's last day the ride that goes last has one of his on its front all day. */
  const faceNow = (): { readonly ride: number; readonly species: SpeciesId } | null => { const d = lastDayNow(run), p = d?.face == null ? undefined : penById(run.park, d.face); return d && d.ride !== null && p ? { ride: d.ride, species: p.species } : null }
  let wore: { readonly of: FbPark; readonly park: FbPark } | null = null
  const faced = (park: FbPark): FbPark => {
    const d = lastDayNow(run), p = d?.face == null ? undefined : penById(park, d.face)
    if (!d || !p || !park.coasters?.some((c) => c.id === d.ride)) return park
    if (wore?.of !== park) wore = { of: park, park: { ...park, coasters: park.coasters.map((c) => (c.id === d.ride ? { ...c, head: { pen: p.id, species: p.species, name: p.name, ...(p.coat ? { coat: p.coat } : {}), ...(p.genes ? { genes: p.genes } : {}) } } : c)) } }
    return wore.park
  }
  const yard = createYardMorning(), keeperStands = createCarerStands()
  /** What one of the six has to say has been heard (R417): over his head, or on his animal's card. */
  const heardOut = ({ told }: Sentence): void => { if (told) take({ tick: run.tick, kind: 'heard', told }) }
  const six = createSixByDay(heardOut), reads = createReads(heardOut)
  /** On an ordinary day, and not on the morning they stand at the yard: that is yardMorning.ts's. */
  const sixAre = (frac: number): Ground | null => (yard.here() ? null : {
    on: 'zoo', site: run.park, seed: run.seed, day: run.park.day, hour: hourAt(run.tick), lanes: lanesOf(run, frac), visit: visitNow(zooTalk(run)), out: new Set(run.escape?.case.pens ?? []),
    usual: !run.escape && !run.cut && run.stage !== 'moved' && eveningNow(run) === null && lastDayNow(run) === null, away: keeperStands.man(),
  })
  /** They stand at the yard, and somebody has nobody yet. */
  const keepersWait = (): boolean => carersAsk(run) && run.park.pens.some((p) => p.carer === undefined)
  /** What the assistant says of it: where they stand. */
  const keepersWord = (): string => CARERS.there(yardOf(run.park)?.kind === 'yard')
  /** To the six at their yard, near enough to tell them apart, and they ask once more. */
  const toYard = (): void => { const a = yard.where(2), b = yard.where(3); yard.again(); if (a && b) screen.look((a.x + b.x) / 2, (a.z + b.z) / 2, YARD_STEP); sound?.play('ui.pick', 0.6) }
  /** The first page of the town's paper (R411): laid open, and as it hangs at the gate; and seconds its question has stood. */
  const pageAt = createPageBoard(stage.scene), paper = createFrontPage(overlay, {
    print: (pen, line) => take({ tick: run.tick, kind: 'page', pen, line }),
    photo: (pen) => (penById(run.park, pen) ? photograph(stage, (box) => screen.closeUp(pen, box), PAGE_PRINT) : null),
    play: (what) => sound?.play(what === 'open' ? 'ui.letter' : what === 'pick' ? 'ui.pick' : 'ui.place', what === 'pick' ? 0.6 : 0.8),
  })
  let paperStood = 0
  const paperWord = (): string => (run.page?.of ? PAGE.goes(run.page.of.name) : PAGE.asks)
  const paperCalls = (): boolean => pageAsks(run) && !run.page!.of && !paper.isOpen() && paperStood < PAPER_CALLS
  const dusk = createDusk(stage.scene), walk = createWalkShow(stage.scene)
  /** The rides and the walk, laid as one. */
  const laid = { still: new Group(), moving: new Group() }
  let walkers: readonly WalkerAt[] = []
  let keepsake: Keepsake | null = options.keepsake ?? null
  /** The phrase of the evening's waltz that plays, and when it is over, by the page's clock. */
  let phrase = '', phraseTo = 0
  /** Where the view that goes with the last ride is. */
  let rideView: { readonly x: number; readonly z: number; readonly half: number } | null = null
  /** What the rides are heard at: all of it, or by the evening. */
  let ridesAt = 1
  /** The town on the last train of all, waving. */
  const lastRiders = (ride: number, train: number | null): Walker[] => (train === null ? [] : Array.from({ length: 14 }, (_, k) => rides.seat(ride, train, k)).flatMap((p, k) => (p ? [{ x: p.x, y: p.y, z: p.z, facing: p.facing, variant: k * 5, clip: k % 4 ? ('wave' as const) : ('idle' as const) }] : [])))
  /** Where the last ride is, as last drawn, while it goes. */
  let lastTrain: { readonly x: number; readonly y: number; readonly z: number } | null = null
  const walkPage = createWalkPage(overlay, { along: (at, step) => screen.goAlong(at, step), goesAlong: () => screen.goesAlong(), pause: () => pause(), click: () => sound?.play('ui.click', 0.6) })
  const over_ = createOverheads(overlay, screen.screenOf, (action) => rides.shelfDid(action, {}))
  const rides = createRideHand({
    overlay, park: () => faced(parkNow()), face: faceNow, cashM: () => cashOf(run), act: (action) => doAct(action), play: (s, v = 1, more) => { if (ridesAt === 1 || (s !== 'line.tune' && (ridesAt > FAR_OFF || s !== 'coaster.chain'))) sound?.play(s, v * ridesAt, more) },
    screenOf: screen.screenOf, pageOf: (x, z) => screen.pageOf(x, z), point: screen.pointer, pointer: () => pointer, look: (x, z) => screen.look(x, z), aside, clears,
    opened() {
      held = null
      inspecting = null
      asked = null
      tab = 'rides'
    },
    covered: (x, y) => screen.covered(x, y),
    rode: (ride) => rodeIn(run, ride),
    coasters: () => run.coaster !== undefined,
    riders: (ride, car) => run.parties.reduce((n, p) => n + (p.doing === 'ride' && p.ride?.line === ride && p.ride.cabin === car ? p.size : 0), 0),
    flash: (x, z) => flashes.push({ x, z, in: 0 }),
    no: (why) => no.say(why),
    carried(line) {
      const to = [...(run.past.at(-1)?.carried?.get(line) ?? [])].sort((a, b) => b[1] - a[1])[0]
      return to ? { guests: to[1], pen: penById(run.park, to[0])?.name ?? rideById(run.park, to[0])?.name ?? '' } : null
    },
  })
  /** While the posters for a night by lamplight are being made the clock stands, and goes on as it was when they are hung or put away. */
  let composing: { readonly paused: boolean } | null = null
  /** The clock may go on: not over posters that were made and never hung, before that has been said once. */
  const mayRun = (): boolean => {
    if (evening.holds()) { sound?.play('ui.refuse'); return false }
    lastDay.close()
    composing = null
    return true
  }
  const setSpeed = (i: number): void => {
    if (!mayRun()) return
    paused = false
    passing = null
    speed = i
    hud.hurry()
    sound?.play('ui.click', 0.7)
  }
  const pause = (): void => {
    if (paused && !mayRun()) return
    paused = !paused
    passing = null
    sound?.play('ui.click', 0.7)
  }
  const letterAgain = (): void => {
    if (closingShown && run.stage === 'closing') {
      // Whatever is in hand or looked at is put away for it: beside an open animal's card it had opened and shut again unseen (co-new-2: "nothing opened").
      held = null
      inspecting = null
      naming = null
      rides.putDown()
      rides.close()
      garden.putDown()
      evening.close()
      pack.toggle()
      sound?.play('ui.card', 0.7)
      return
    }
    if (run.sealed) {
      if (!take({ tick: run.tick, kind: 'open' })) no.say(NO_NOW)
      return
    }
    if (hud.empty() && stampedLast && furtherView(run)) return postStamp(stampedLast)
    if (!hud.empty() || run.stage !== 'rounds' || run.letterAt !== null || run.park.over) return
    postLetter(run.park.round)
  }
  /** The closing year's list: a click on an animal goes to it, where its pen can be dressed. */
  const pack = createPackCard(overlay, (pen) => {
    const p = penById(run.park, pen)
    if (!p || !building()) return
    held = null
    rides.close()
    inspecting = pen
    asked = null
    look(pen)
    screen.look((xOf(p.corner) + sideOf(p) / 2) * M, (yOf(p.corner) + sideOf(p) / 2) * M)
  }, (action) => { if (doAct(action)) sound?.play(action.type === 'wood' ? 'ui.click' : action.type === 'ahead' ? 'island.crate' : 'ui.cash') }, (piece) => {
    if (!building()) return
    held = null
    rides.putDown()
    rides.close()
    inspecting = null
    asked = null
    tab = 'garden'
    garden.unbox(piece)
  })
  /** Whether the clock stood before he was asked whether to go. */
  let goingAt: { readonly paused: boolean } | null = null
  const leaving = createLeaveCard(overlay, (id) => { if (doAct({ type: 'coaster', do: 'ship', id })) sound?.play('ui.cash') }, () => void take({ tick: run.tick, kind: 'move' }))
  /** The THREAT dial's card: who is next, and a fence for that one. */
  const threatens = createThreatCard(overlay, {
    fence: (key) => { if (doAct({ type: 'fence', id: Number(key), fence: 'electric' })) sound?.play('ui.place') },
    open(key) { rides.close(); inspecting = Number(key); look(inspecting) },
  })
  /** What wants to be seen and has not taken the view with it: whoever goes for a fence, or is named by THREAT while its card is open. An eye at the window's edge points there, and a click on it goes there. */
  const seenEdge = createGoldEdge({ overlay, pageOf: (x, z) => screen.pageOf(x, z), look: (x, z) => screen.look(x, z), covered: (x, y) => screen.covered(x, y) }, { colour: '#ed4034', icon: SEEN_EDGE })
  let fenceTried: { readonly pen: number; readonly until: number } | null = null
  const seenNow = (dial: ReturnType<typeof threatView>): FbPen | undefined => {
    if (fenceTried && clock > fenceTried.until) fenceTried = null
    const id = run.escape?.case.pens[0] ?? (threatens.isOpen() ? dial?.pen : null) ?? fenceTried?.pen
    return id === undefined || id === null ? undefined : penById(run.park, id)
  }
  const sold = createSoldCard(overlay, unsell)
  /** The place one of his has left: its card, and it taken up. */
  const place = createPlaceCard(overlay, (id) => { if (doAct({ type: 'sell', id })) sound?.play('ui.place') }, (id, up) => { if (doAct({ type: 'placeSign', id, up })) sound?.play('ui.click') })
  /** Those that are being fetched (R391), each so many seconds in; and how many had gone when that was last looked at. A game opened again has it behind it. */
  let fetches: { readonly of: Fetch; readonly tick: number; t: number; said: boolean; shut?: true }[] = [], goneSeen = run.gone?.length ?? 0
  /** Where each animal stood last. */
  let stoodAt: ReadonlyMap<string, AnimalPose> = new Map()
  const fetchedNow = (life: number): readonly EntityView[] => {
    const all = run.gone ?? []
    for (const g of all.slice(goneSeen)) {
      const left = emptyOf(run.park, g.pen), was = stoodAt.get(`pen:${g.pen}:animal`)
      if (!left) continue
      const { pen } = left.empty, half = (sideOf(pen) * M) / 2, of = fetchOf(run.park, pen, was ? { x: was.x, z: was.z, facing: was.facing } : { x: xOf(pen.corner) * M + half, z: yOf(pen.corner) * M + half, facing: 0 })
      if (of) { fetches.push({ of, tick: run.tick, t: 0, said: false }); voice.say(FETCHED(g.name, g.to), FB_VIEW.reactSeconds * 2) }
    }
    goneSeen = all.length
    // Taken back, it is in its pen and no van comes.
    fetches = fetches.filter((f) => f.t < f.of.times.gone && emptyOf(run.park, f.of.pen.id))
    return fetches.flatMap((f) => {
      f.t += life
      const now = fetchAt(f.of, f.t, screen.half())
      if (now.leaves) waved.add(f.of.pen.id)
      // Whoever looked after it led it there, and stays till he has said a word about it (R410).
      if (now.shut && !f.shut) { f.shut = true; const { pen } = f.of; if (pen.carer !== undefined) keeperStands.stand(pen.carer, pen, 'zoo', run.park.day, carerParts(pen.carer, pen, 'fetched', f.tick), now.keeper) }
      if (!f.said && f.t > f.of.times.led) { f.said = true; if (screen.screenOf(now.at.x, now.at.z)) { sound?.call(f.of.pen.species, now.at.x, now.at.z); sound?.play('park.crowd', 0.35) } }
      // Its sign comes down as the van's doors shut on it (D341).
      return now.shut ? now.views : [...now.views, gateSignEntity(f.of.pen, 0, null)]
    })
  }
  /** Whose rail people wave at in this frame, for it is being fetched. */
  const waved = new Set<number>()
  /** The night by lamplight: whom, which ride and when, on its poster. */
  const evening = createEveningCard(overlay, (asked) => {
    const up = take({ tick: run.tick, kind: 'evening', ...asked })
    sound?.play(up ? 'move.good' : 'ui.refuse')
    return up
  }, () => sound?.play('ui.click', 0.6))
  /** The town's last day: who goes round, the sky, the last ride and the month. */
  const lastDay = createLastDayCard(overlay, (asked) => {
    const told = take({ tick: run.tick, kind: 'lastDay', ...asked })
    sound?.play(told ? 'move.lease' : 'ui.refuse')
    return told
  }, () => { const off = take({ tick: run.tick, kind: 'noLastDay' }); sound?.play(off ? 'ui.cash' : 'ui.refuse'); return off }, () => sound?.play('ui.click', 0.6))
  /** What gives light on such a night besides the zoo's own lamps: round the star's pen, and at the ride's stairs. */
  let lamplit: { readonly key: string; readonly lights: readonly Light[] } = { key: '', lights: [] }
  const lampsNow = (): readonly Light[] => {
    const e = eveningShines(run), p = e && penById(run.park, e.pen)
    if (!e || !p) return []
    const key = `${e.pen}:${e.ride}:${p.corner}`
    if (lamplit.key !== key) {
      const at = squareCells(p.corner, sideOf(p)) ?? [], ride = e.ride === null ? undefined : rideById(run.park, e.ride)
      const round = at.filter((c) => { const x = xOf(c) - xOf(p.corner), y = yOf(c) - yOf(p.corner), s = sideOf(p) - 1; return (x === 0 || y === 0 || x === s || y === s) && (x + y) % 2 === 0 })
      const stairs = ride?.stops.map((s) => cellCentre(s.door)) ?? []
      lamplit = { key, lights: [...round.map((c) => ({ ...cellCentre(c), r: 17 })), { x: (xOf(p.corner) + sideOf(p) / 2) * M, z: (yOf(p.corner) + sideOf(p) / 2) * M, r: 30 }, ...stairs.flatMap((s) => [{ ...s, r: 30 }, { ...s, r: 12 }])] }
    }
    return lamplit.lights
  }
  /** Rockets over the star's pen and cameras at its rail, while its lamps are lit and people are there to see them. */
  let nextRocket = 0, rockets = 0
  const celebrate = (life: number): void => {
    const e = life > 0 && !run.escape ? eveningShines(run) : null, p = e && penById(run.park, e.pen)
    if (!p || !run.parties.length || (nextRocket -= life) > 0) return
    nextRocket = 1.1 + ((rockets * 7) % 5) * 0.35
    over_.rocket((xOf(p.corner) + sideOf(p) / 2) * M, (yOf(p.corner) + sideOf(p) / 2) * M, rockets++)
    const at = people.at().filter((x) => x.party.doing === 'look' && x.party.pen === p.id), who = at[(rockets * 5) % Math.max(1, at.length)]
    if (who) flashes.push({ x: who.x, z: who.z, in: 0.2 })
  }
  /** The list turned to another of its tabs. */
  function turnsTo(t: PaletteTab): void {
    pack.close()
    evening.close()
    lastDay.close()
    if (tab === 'garden' && t !== 'garden') garden.left()
    tab = t
    garden.putDown()
  }
  /** The page with one bar at its foot, where the address asks for it (src/game/bar/seam.ts); and what it was given last. */
  const page = barOf(overlay)
  let given: Pick<HudView, 'evening' | 'lastDay'> = {}
  /** As they were drawn last: they are asked for by every sign. */
  const shelvesLast = (): readonly Shelf[] => drawnLast?.running.shelves ?? shelvesNow(run.park)
  const housesNow = (): boolean => palette(run.park).some((p) => p.ready && p.part.type === 'building')
  const barDoes: BarHandlers = {
    pages: (sign) => (building() ? zooPages(sign, parkNow(), shelvesLast(), housesNow(), given) : []),
    at: () => tab,
    wants() {
      const tile = drawnLast?.frame.palette.find((t) => t.hinted), shelf = shelvesLast().find((s) => s.tiles.some((t) => t.wanted))
      return held ? null : tile ? (tile.part.type === 'pen' ? 'animals' : 'houses') : shelf?.tab ?? null
    },
    opens(_, id) { const to = id === 'rides' || id === 'garden' ? id : id === 'animals' || id === 'houses' ? 'animals' : null; if (to && to !== tab) turnsTo(to) },
    tile(_, __, id) {
      if (id === 'land') { held = null; if (doAct({ type: 'land' })) sound?.play('ui.place') }
      else if (id === 'evening') hudDoes.evening!()
      else hudDoes.lastDay!()
    },
    answers(letter, what) {
      const [kind, of] = letter.split(':')
      if (kind === 'sealed') letterAgain()
      else if (kind === 'further') hudDoes.further!(what === 'come')
      else if (kind === 'offer' || kind === 'waits') {
        const { kind: of_ } = (kind === 'waits' ? run.waiting?.find((o) => o.month === Number(of)) : run.offer) ?? {}, yes = what === 'yes'
        if (take({ tick: run.tick, kind: 'offer', take: yes, ...(kind === 'waits' ? { waits: Number(of) } : {}) })) sound?.play(yes && of_ && !isGift(of_) ? 'ui.cash' : 'ui.click')
        else no.say(NO_NOW)
      }
    },
    leads() {},
    busy: () => !building() || handFull() || inspecting !== null || asked !== null || rides.showing() || evening.isOpen() || lastDay.isOpen() || leaving.isOpen() || threatens.isOpen() || !pack.el.hidden,
    clears() {
      inspecting = naming = asked = null
      rides.close()
      threatens.close()
      pack.close()
      evening.close()
      lastDay.close()
      paper.close()
    },
    sound: (name, volume) => sound?.play(name, volume),
    inbox: { kept: options.inbox ?? null, keep: (text) => options.onInbox?.(text) },
  }
  const hudDoes: HudHandlers = {
    pause,
    speed: setSpeed,
    why(pen) {
      const p = penById(run.park, pen)
      if (!p) return
      const side = sideOf(p)
      screen.look((xOf(p.corner) + side / 2) * M, (yOf(p.corner) + side / 2) * M)
      if (!building() || held) return
      rides.close()
      inspecting = pen
    },
    threat() {
      const t = threatView(run, quiet)
      if (!t || !building()) return
      threatens.toggle()
      sound?.play('ui.card', 0.7)
      if (!threatens.isOpen()) return
      if (t.soon) named(t.pens)
      // The map stays where he has it (D249): the one it names is ringed, and pointed at where it is off the window.
      inspecting = null
      asked = null
      rides.close()
    },
    letter: letterAgain,
    further(come) {
      // The money is what comes if nobody says anything.
      if (run.further?.goes === come) return
      if (!take({ tick: run.tick, kind: 'further', go: come })) return no.say(NO_NOW)
      sound?.play('ui.letter')
      if (come) chat.unshift({ text: furtherStill(run) ?? '', holds: () => run.further?.goes === true })
    },
    lobby() {
      if (take({ tick: run.tick, kind: 'lobby' })) { sound?.play('move.lobby'); chat.unshift({ text: LOBBY_SAYS.paid, holds: () => true }) }
      else no.say(NO_NOW)
    },
    pass() {
      if (page && passing) { passing = null; sound?.play('ui.click', 0.7); return }
      if (!mayRun()) return
      // A yes pressed once is not left behind with the month (day-5, D199).
      if (hud.asking()) return no.say(STILL_ASKS)
      paused = false
      hud.hurry()
      passing = { day: run.park.day, guests: () => run.past.at(-1)?.guests ?? 0, had: cashOf(run) }
      sound?.play('ui.click', 0.7)
    },
    evening() {
      if (!building()) return
      held = null
      inspecting = null
      naming = null
      rides.putDown()
      rides.close()
      garden.putDown()
      pack.close()
      lastDay.close()
      evening.toggle()
      if (evening.isOpen() && !composing) { composing = { paused }; paused = true }
      sound?.play('ui.card', 0.7)
    },
    // Asked once, with what stays behind (D80); the clock stands meanwhile.
    move: () => { if (leaving.isOpen()) return; leaving.open(); goingAt = { paused }; paused = true },
    waits(month) { askedAgain = askedAgain === month ? null : month; sound?.play('ui.card', 0.7) },
    offer(yes) {
      const old = waitsNow(), o = old ?? run.offer
      if (!o) return
      if (old) askedAgain = null
      if (take({ tick: run.tick, kind: 'offer', take: yes, ...(old ? { waits: old.month } : {}) })) sound?.play(yes && !isGift(o.kind) ? 'ui.cash' : 'ui.click')
      else no.say(NO_NOW)
    },
    lastDay() {
      if (!building()) return
      held = null
      inspecting = null
      naming = null
      rides.putDown()
      rides.close()
      garden.putDown()
      pack.close()
      evening.close()
      lastDay.toggle()
      if (lastDay.isOpen() && !composing) { composing = { paused }; paused = true }
      sound?.play('ui.card', 0.7)
    },
  }
  const hud = page?.hud(hudDoes, barDoes) ?? createHud(overlay, hudDoes)
  // Kept from before there was an inbox: what the Ministry wrote lies there again, for whoever has not read it, or wants to.
  if (page && run.stage === 'closing' && (options.inbox ?? null) === null) hud.post({ html: '', seconds: 0, slows: false, letter: newsLetter(ministrysCards(), closingLine(run.park)) })
  const onKey = (e: KeyboardEvent): void => {
    // On the control screen the numbers are its cards' (controlScreen.ts).
    if (e.target instanceof HTMLInputElement || e.repeat || control || run.escape) return
    if (e.code === 'Escape' && walkPage.puts()) return
    if (e.code === 'Escape') { pack.close(); evening.close(); lastDay.close(); paper.close() }
    if (e.code === 'Space') { e.preventDefault(); pause() }
    const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code)
    // The key of the fastest again, while it runs: as its button on the bar.
    if (page && i === 2 && ((speed === 2 && !paused) || passing)) hudDoes.pass!()
    else if (i >= 0) setSpeed(i)
    if (e.code === 'KeyZ' && building()) undo()
  }
  window.addEventListener('keydown', onKey)
  const onAsk = (e: Event): void => { if (e.type === 'blur') asks = false; else if ((e as KeyboardEvent).code === 'KeyF' && !(e.target instanceof HTMLInputElement)) asks = e.type === 'keydown' }
  for (const kind of ['keydown', 'keyup', 'blur'] as const) window.addEventListener(kind, onAsk)
  const stopDulling = dullClicks(() => run.escape !== null && !control && !options.headless, () => sound?.play('ui.refuse', 0.35))

  // ---------------------------------------------------------------- the clock's news

  function postLetter(round: number): void {
    const spec = ROUNDS[round]!
    hud.post({ html: letterNote(partySends(spec.partyId), spec.guests, run.park.deadline, RUN_ROUNDS[round]!.grantM * run.park.grantShare, lanesPaid?.round === round ? lanesPaid.text : round === TOWER.round ? towerNote(run.park) : null, sectionsOpening(run.park)), seconds: 15, slows: true, clears: true })
  }
  /** The last stamp, for whoever asks to see it again before the post comes. */
  let stampedLast: Extract<RunEvent, { kind: 'stamp' }> | null = null
  /** A stamp; and under one set before its day what its party would come to see (R406): the game slows for that, and goes on as it was with either button or with OK. */
  function postStamp(e: Extract<RunEvent, { kind: 'stamp' }>): void {
    const more = e.stamp === 'met' ? furtherView(run) : null
    stampedLast = e
    hud.post({
      html: stampNote(partySends(ROUNDS[e.round]!.partyId), e.stamp, e.counted, e.demand, more && run.further?.goes ? FURTHER_WORDS.brings : STAMP_UNDER[e.stamp](e.byDay, nearMissNeeds(e.demand), e.paysM)) + (more ? furtherNote(more) : ''),
      seconds: more ? 18 : 8, slows: more !== null, ...(more ? { holds: () => furtherView(run) !== null } : {}),
      letter: stampLetter(e),
    })
  }
  /** Those of whom somebody has said, or THREAT has told him, that they would be next to try their fence, by name, till they have been out. */
  const tipped = new Set<string>(), named = (pens: readonly number[]): void => { for (const id of pens) { const p = penById(run.park, id); if (p) tipped.add(p.name) } }
  /** A question of a month gone by whose card he has up again (D339). */
  let askedAgain: number | null = null
  const waitsNow = (): Offer | null => run.waiting?.find((o) => o.month === askedAgain) ?? null
  /** Said once, and for no longer than its reason `holds`. */
  const once = (key: string, text: string, seconds: number, holds: () => boolean = () => true): void => {
    if (saidOnce.has(key)) return
    saidOnce.add(key)
    voice.say(() => (holds() ? text : null), seconds)
  }
  /** The notice of the closing year, card by card. */
  function ministrysCards(): Parameters<typeof newsLetter>[0] { return saidInOrder(['goodNews', 'badNews', 'clock']).flatMap((s) => ('card' in s ? [s.card] : [])) }
  const says = (heard: Parameters<typeof saidInOrder>[0]): void => {
    const cards = page ? saidInOrder(heard).flatMap((s) => ('card' in s ? [s.card] : [])) : []
    // In the inbox it is one letter, all of it in its order; the closing year shows with it, whenever it is read.
    if (cards.length) {
      hud.post({ html: '', seconds: 0, slows: false, letter: newsLetter(cards, closingLine(run.park)), shown: () => sound?.play('move.bad') })
      if (cards.some((c) => c.id === 'clock')) { closingShown = true; stamped = null }
    }
    for (const s of saidInOrder(heard)) {
      if (page && 'card' in s) continue
      if ('chat' in s) chat.push({ text: s.chat.text })
      else {
        const { card } = s
        // The notice says why the year is worth playing, too (play-run-2: "Keep earning for what?").
        // The Ministry's: the town's paper had one of his on its first page, and that is pinned to it (R411). Its words are the owner's and stay as they are.
        hud.post({ html: newsNote(card.print, run.move?.month ?? 0, card.head, card.id === 'clock' ? `${card.text} ${closingLine(run.park)}` : [card.text, card.beside].filter(Boolean).join(' '), card.id === 'clock' ? paper.pinned(run) : ''), seconds: 14, slows: true, chain: true, shown: () => {
          sound?.play(card.id === 'goodNews' ? 'move.good' : card.id === 'badNews' ? 'move.bad' : card.id === 'resorts' ? 'move.island' : 'move.clock')
          if (card.id !== 'clock') return
          closingShown = true
          stamped = null
        } })
      }
    }
  }
  /** While the letter that brings the keepers lies there unopened: the lanes it lays, what they take of its money, and what they spoil or cut. */
  let laneKept: { readonly of: FbPark; readonly out: { readonly cells: readonly number[]; readonly says: string } | null } | null = null
  const lanesAhead = (): { readonly cells: readonly number[]; readonly says: string } | null => {
    if (run.sealed?.round !== STAR_ROUND.kept || run.stage !== 'rounds') return null
    if (laneKept?.of !== run.park) {
      const { park } = run, laid = withLanesToCome(park), cells = [...laid.kind.keys()].filter((c) => isLane(laid.kind[c]!) && !isLane(park.kind[c]!))
      laneKept = { of: park, out: cells.length ? { cells, says: LANES_COME(1e6 - laid.cashM, namesOf(viewsLost(park, laid).map((id) => penById(park, id)?.name ?? '')), cutBy(park, laid, { path: [], lane: cells })?.what ?? null) } : null }
    }
    return laneKept.out
  }
  /** Where along its fence one is best seen to try it: farthest from every name that hangs over the land (Bramble went for it under Juniper's, 2026-12-24). */
  const clearSide = (id: number): Place | undefined => {
    const p = penById(run.park, id)
    if (!p) return undefined
    const names = [...screen.signs(), ...screen.signs('platform.tower')], span = sideOf(p) * M
    const clear = (at: Place): number => {
      // From its feet to its back.
      const body = [0, 5, 10].map((y) => screen.screenOf(xOf(p.corner) * M + at.x * span, yOf(p.corner) * M + at.z * span, y))
      return Math.min(999, ...body.flatMap((q) => (q ? names.map((b) => Math.hypot(Math.max(b.left - q.x, 0, q.x - b.left - b.width), Math.max(b.top - q.y, 0, q.y - b.top - b.height))) : [-1])))
    }
    return [...SIDES_SEEN].sort((a, b) => clear(b) - clear(a))[0]
  }
  const hasStatue = (): boolean => !!run.park.decor?.some((p) => p.kind === 'statue')
  const hear = (e: Timed<RunEvent>): void => {
    switch (e.kind) {
      case 'letter':
        stamped = null
        postLetter(e.round)
        break
      case 'sealed':
        stamped = null
        sound?.play('ui.letter')
        if (lanesAhead()) chat.unshift({ text: lanesAhead()!.says, holds: () => lanesAhead() !== null })
        else if (!saidOnce.has('sealed')) { saidOnce.add('sealed'); chat.unshift({ text: SEALED.first, holds: () => run.sealed !== null }) }
        break
      case 'shed': {
          // The closing year's own line speaks of the statue (packSays).
        const { piece } = e, star = penById(run.park, attentionOrder(run.park)[0]?.pen ?? -1)
        const text = piece === 'statue' && run.stage === 'closing' ? null : SHED_SAYS[piece]?.(star?.name ?? '', run.park.lines?.some((l) => l.open) === true)
        const { day } = run.park
        if (text) chat.push({ text, holds: () => run.park.day === day && !run.park.decor?.some((p) => p.kind === piece) })
        break
      }
      case 'party':
        stamped = null
        sums.push(WITH_THE_POST.party(LETTER[ROUNDS[e.round]!.partyId].from, e.m))
        // The last of them has paid and nobody writes: said once, before he thinks he has missed something.
        // Not on the morning the keepers want something of him (R410), or the town's paper (R411).
        if (run.letterAt !== null) chat.unshift({ text: NOBODY_ASKS.none, holds: () => betweenAsks(run)?.kind === 'none' && !keepersWait() && !pageAsks(run) })
        sound?.play('ui.cash')
        break
      case 'lanes':
        // The letter says it (postLetter).
        lanesPaid = { round: run.park.round, text: LANES_PAID(namesOf(e.pens.map((id) => penById(run.park, id)?.name ?? '')), e.m, RUN_ROUNDS[run.park.round]!.grantM, namesOf(run.park.pens.filter((p) => worksBy(run.park).get(p.id)!.some((c) => isLane(run.park.kind[c]!))).map((p) => p.name))) }
        break
      case 'landBack':
        sums.push(WITH_THE_POST.land(e.m))
        chat.push({ text: LAND_BACK(e.m) })
        break
      case 'sale':
        // That there is no room is said once, and again only after something was for sale. The first is told, and the one that comes as another is bought; what a month's turn brings stands in the list (R328).
        if (e.species && e.why !== 'month') chat.push({ text: (e.why === 'first' ? SALE_FIRST : SALE_SAYS)(animalName(e.species).toLowerCase()), holds: () => run.park.sale?.species === e.species })
        break
      case 'stamp': {
        const party = ROUNDS[e.round]!.partyId
        stamped = { stamp: e.stamp, party, until: e.stamp === 'met' || e.stamp === 'missed' ? Infinity : clock + 9 }
        postStamp(e)
        break
      }
      // They have been and looked, on the evening of the letter's own day (R406).
      case 'further': {
        const { further } = e
        const been = furtherSaid(run, further)
        hud.post({ html: beenNote(been), seconds: 12, slows: false, shown: () => sound?.play(further.shown ? 'move.good' : 'ui.letter'), letter: beenLetter(been, e.tick) })
        break
      }
      case 'night':
        if (e.day === 1) once('night', RUN_FIRST.night, FB_VIEW.reactSeconds)
        break
      case 'morning':
        keep()
        pictured = true
        if (e.day === 2) once('click', RUN_FIRST.click, FB_VIEW.reactSeconds * 2)
        { const tonight = eveningNow(run); if (tonight) chat.push({ text: EVENING_SAYS.today(tonight), holds: () => eveningAhead(run)?.on === run.park.day }) }
        { const today = lastDayNow(run); if (today) chat.push({ text: LAST_DAY_SAYS.today(today), holds: () => lastDayNow(run) !== null }) }
        break
      case 'pay':
      case 'spend': {
        const at = cellCentre(e.cell)
        over_.money(String(e.cell), at.x, at.z, e.kind === 'pay' ? e.m : -e.m)
        break
      }
      case 'back': {
        const r = e.result, p = penById(run.park, r.pen)
        for (const a of r.animals) tipped.delete(a.name)
        voice.say(BACK_HOME(r, (id) => penById(run.park, id)?.name ?? ''), FB_VIEW.reactSeconds * 1.6)
        if (p) over_.money(`bill:${e.tick}`, (xOf(p.corner) + sideOf(p) / 2) * M, (yOf(p.corner) + sideOf(p) / 2) * M, -r.billM)
        break
      }
      case 'out':
        // What is in hand stays in hand: the builder is as it was left when the chair turns back.
        inspecting = null
        asked = null
        naming = null
        hud.putAway()
        voice.say(IS_OUT(run.escape!.case.pens.map((id) => penById(run.park, id)?.name ?? '')), FB_VIEW.reactSeconds)
        break
      case 'held':
        animals.tries(e.pen, clearSide(e.pen))
        fenceTried = { pen: e.pen, until: clock + HELD_SEEN }
        break
      case 'news':
        if (e.news === 'closure') says(['goodNews', 'badNews', 'clock'])
        else if (e.news === 'resorts') says(['resorts'])
        else if (e.news === 'lease') {
          hud.post({ html: newsNote('lease', run.move?.month ?? 0, null, MOVE_LINES.lease.text), seconds: 12, slows: true, shown: () => sound?.play('move.lease'), letter: { key: 'lease', from: LETTER.ministry.from, says: MOVE_LINES.lease.text } })
          chat.push({ text: COUNCIL_SAYS.been(councilOf(run)) })
        } else {
          // It is a letter, and is read when he has time for it: as a word in passing it had come to nobody in six months (day-5, D202).
          if (e.news === 'noDice') hud.post({ html: newsNote('lobby', run.move?.month ?? 0, LOBBY_SAYS.from, LOBBY_SAYS.answer(MOVE_LINES.noDice.text)), seconds: 14, slows: true, shown: () => sound?.play('ui.letter'), letter: { key: `lobby:${e.tick}`, from: LOBBY_SAYS.from, says: LOBBY_SAYS.answer(MOVE_LINES.noDice.text) } })
          else chat.push({ text: MOVE_LINES[e.news].text })
          if (e.news === 'nothingGreat') chat.push({ text: COUNCIL_SAYS.first })
        }
        break
      case 'offer':
        // A question about one of his own does not go by at the second speed (day-7, D339, D356); in the inbox it waits, and no message touches the clock (R442).
        if (!page) speed = 0
        sound?.play('ui.letter')
        break
      case 'offerOver': {
        const { kind, nth, pen } = e.offer, name = penById(run.park, pen)?.name
        if (name && (kind === 'film' || kind === 'class' || kind === 'camp')) chat.push({ text: OFFER_OVER[kind](name, nth) })
        break
      }
      // How one that went away lives there now (R391): it had been waited for a month, and came only on the island (day-5).
      case 'fares': {
        const { gone: g } = e
        chat.unshift({ text: givenComes({ kind: g.to.kind, nth: g.to.nth, species: g.species, name: g.name, on: 0 }, g.name) })
        break
      }
      case 'fetched': {
        const { kind, taken = '', m } = e.offer
        if (kind === 'sign' || kind === 'museum') chat.push({ text: GIFT_SAYS[kind].fetched(taken, m) })
        break
      }
      case 'evening': {
        const g = e.evening
        chat.unshift({ text: EVENING_SAYS.over(g, (run.park.best?.guests ?? 0) <= (g.guests ?? 0)) })
        break
      }
      case 'lastDay':
        chat.unshift({ text: LAST_DAY_SAYS.over(e.day, (run.park.best?.guests ?? 0) <= (e.day.guests ?? 0)) })
        break
      case 'cut':
      case 'gaveUp':
        break
    }
  }

  // ---------------------------------------------------------------- an escape goes out, a result comes back

  /**
   * On the page with a bar: who is about to go for its fence, by name, and where its sign stands (R442). As it begins the clock goes back to its first speed, once; nothing
   * else that comes by itself touches it.
   */
  let goesAt: { readonly tick: number; readonly of: FbPark; readonly pens: readonly number[] } = { tick: -1, of: run.park, pens: [] }
  const goesNow = (): HudView['alarm'] => {
    if (goesAt.tick !== run.tick || goesAt.of !== run.park) {
      const was = goesAt.pens
      goesAt = { tick: run.tick, of: run.park, pens: run.escape || options.escape ? [] : nearInZoo(run, quiet) }
      if (goesAt.pens.length && !was.length) { speed = 0; passing = null; named(goesAt.pens) }
    }
    const pens = goesAt.pens.flatMap((id) => penById(run.park, id) ?? []), first = pens[0]
    if (!first) return null
    const sign = screen.signs().find((s) => s.pen === first.id), middle = sign ? { x: sign.left + sign.width / 2, y: sign.top + sign.height } : screen.pageOf((xOf(first.corner) + sideOf(first) / 2) * M, (yOf(first.corner) + sideOf(first) / 2) * M)
    return { names: pens.map((p) => p.name), at: middle }
  }
  /** The kind the test page asks for, from this park; the last pen out is let be. */
  const askedFor = (kind: CaseKind): Case | null => (quiet < ASKED_GAP ? null : caseOf(run.park, kind, run.seed * 31 + run.tick, (pen) => (pen === run.lastOut && run.park.pens.length > 1 ? 0.01 : 1)))
  /** For the test page's `&escape=held`: the first animal behind an electric fence tries it. */
  const wiredNow = (): Case | null => { const p = quiet < ASKED_GAP ? undefined : run.park.pens.find((x) => x.fence === 'electric'); return p ? { kind: 'hunter', pens: [p.id], rain: false, seed: 1 } : null }
  const escapes = (): void => {
    // Nor in the middle of a test ride: it waits until that has come home (day-3: a breakout cut off the first ride of the coaster he had just built).
    if (run.escape || options.escape === 'none' || rides.testing()) return
    const asked = options.escape === 'held' ? wiredNow() : options.escape ? askedFor(options.escape) : null, due = options.escape ? asked && { case: asked, held: options.escape === 'held' ? asked.pens[0]! : null } : dueEscape(run, quiet)
    if (!due) return
    if (due.held === null) return void take({ tick: run.tick, kind: 'out', case: due.case })
    // The fence held: as after an escape, nothing tries again for a while.
    quiet = 0
    take({ tick: run.tick, kind: 'held', pen: due.held, case: due.case.kind })
  }
  const finish = (result: EscapeResult): void => {
    quiet = 0
    const were = result.animals.map(({ pen }) => penById(run.park, pen))
    take({ tick: run.tick, kind: 'result', result })
    // Its keeper is by its gate as it comes home, whoever brought it, and by the gate of one that does not (R410).
    result.animals.forEach(({ fate }, i) => {
      const pen = were[i]
      if (pen?.carer !== undefined) keeperStands.stand(pen.carer, pen, 'zoo', run.park.day, fate === 'dead' || fate === 'gone' ? carerParts(pen.carer, pen, fate === 'dead' ? 'dead' : 'off', run.tick) : null)
    })
  }
  const giveEscape = (): void => {
    if (options.headless) return
    if (run.park.pens.length) fetchControls()
    if (run.escape && !control) controls?.readyControl(stage, run.park, run.escape.case)
    if (!run.escape || control || runs(run) || !controls) return
    control = controls.openControl({ stage, overlay }, { ...run.park, cashM: cashOf(run) }, run.escape.case, finish, { left, ordered: keep, first: run.met.length <= 1 })

    left = undefined
  }

  /** The zoo as it is seen now and the whole of it, each as large as it is drawn or so many pixels across. The frame is to be drawn again after. */
  const photoOf = (whole?: number, wide?: number): ZooPhoto => {
    stage.render()
    const seen = pictureIn(stage, { x: 0, y: 0, width: innerWidth, height: innerHeight }, wide)
    // The whole of it: everything that stands, in the plan's own slant (30 degrees down, from the south-east).
    const cells = [...run.park.kind.keys()].filter((c) => run.park.kind[c] !== KIND.free), xs = cells.map(xOf), ys = cells.map(yOf)
    const x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, y0 = Math.min(...ys), y1 = Math.max(...ys) + 1
    const aspect = 1.6, height = Math.min(innerHeight, innerWidth / aspect), box = new DOMRect(0, 0, height * aspect, height)
    const across = (x1 - x0 + (y1 - y0)) * M * Math.SQRT1_2
    screen.closeUp({ x: ((x0 + x1) / 2) * M, y: 0, z: ((y0 + y1) / 2) * M, half: Math.max(across / 4 + 14, across / 2 / aspect + 10) }, box)
    return { seen, whole: pictureIn(stage, box, whole) }
  }

  /** What the screen drew last, and how it was lit. */
  let drawnLast: FbModel | null = null, lights: (seconds: number) => void = () => {}
  /** The zoo without him (R420, leftPicture.ts), of a forenoon; what is on the page is drawn again after. */
  const leftBehind = (): Keepsake | null => {
    const at = lookedAt(run.park), was = drawnLast
    if (!at || !was || options.headless) return null
    const park = leftStanding(run.park)
    let url = ''
    drawnWhole(() => {
      screen.draw({
        ...was, park, inspecting: null, held: null, naming: null, guests: strollers(park, at),
        running: { ...was.running, keepers: [], play: undefined, garden: null, marks: [], crossed: [], asked: null, walking: { moved: new Map(run.park.pens.map((p) => [`pen:${p.id}:animal`, null])), more: [], aside: () => false } },
      }, 0)
      dusk.frame(LEFT_HOUR, [], 0, 0)
      url = photograph(stage, (box) => screen.closeUp({ x: at.x, y: 0, z: at.z, half: at.half }, box), LEFT_PRINT)
      screen.draw(was, 0)
      lights(0)
      stage.render()
    })
    return { url, says: leftSays(run, at) }
  }

  // ---------------------------------------------------------------- a frame

  // A play-test's steps are drawn whole however far behind the graphics card is: a frame left out there is a blank picture (tools/proof/hand.ts).
  const gl = options.headless || '__handClock' in window ? null : stage.renderer.getContext()
  let drawing: WebGLSync | null = null
  const gpuBehind = (): boolean => {
    if (!(gl instanceof WebGL2RenderingContext) || drawing === null) return false
    if (gl.clientWaitSync(drawing, 0, 0) === gl.TIMEOUT_EXPIRED) return true
    gl.deleteSync(drawing)
    drawing = null
    return false
  }
  /** The ghost on its way to the screen and the one on it: what it is of, where it stands, and the square it was drawn for. */
  let sent: { hand: string; corner: number; cell: number } | null = null
  let shown: { hand: string; corner: number; cell: number } | null = null

  const lightsKept = new WeakMap<FbPark, readonly Light[]>()
  const lightsOf = (park: FbPark): readonly Light[] => {
    let out = lightsKept.get(park)
    if (!out) {
      const lights: Light[] = [], corners = cornersOf(park), worn = (c: number): { readonly ink?: string } => wornLight(wearsAt(corners.get(c)?.pen, 'lamps'))
      for (let c = 0; c < park.kind.length; c++) if (isPath(park.kind[c]!) && (xOf(c) + yOf(c)) % 2 === 0) lights.push({ ...cellCentre(c), r: 15, ...worn(c) })
      for (const b of park.buildings) lights.push({ x: (xOf(b.corner) + 1) * M, z: (yOf(b.corner) + 1) * M, r: b.kind === 'visitorCenter' ? 44 : 32 })
      for (const p of park.pens) lights.push({ ...cellCentre(Math.max(0, penEnds(p).front)), r: 20, ...worn(penEnds(p).front) })
      // The player's own lamps, twice each: they are the brightest thing on the walk.
      for (const p of park.decor ?? []) if (p.kind === 'lamp') { const w = wornBy(p, corners), ink = w ? wornLight(w) : lampInk(p); lights.push({ ...middleOf(p), r: 19, ...ink }, { ...middleOf(p), r: 8, ...ink }) }
      lightsKept.set(park, (out = lights))
    }
    return out
  }

  let both: { readonly own: readonly Light[]; readonly more: readonly Light[]; readonly all: readonly Light[] } | null = null
  /** What comes of the town's last day if he leaves before it, for the page that asks him. */
  const unheld = (): string | null => {
    const d = lastDayAhead(run)
    return !d ? null : d.on > run.park.day ? LAST_DAY_WORDS.leavesSo(d) : d.walk.length && ofDay(run.tick) < EVENING.sets ? LAST_DAY_WORDS.leavesToday(d) : null
  }
  /** The zoo's lights and the night's, one list while neither changes. */
  const litWith = (more: readonly Light[]): readonly Light[] => {
    const own = lightsOf(run.park)
    if (both?.own !== own || both.more !== more) both = { own, more, all: [...own, ...more] }
    return both.all
  }
  /** Under the clock in the closing year: the button for a night by lamplight, or what is said of the one that is planned. */
  const eveningLine = (): { can: boolean; says: string | null } => {
    const p = eveningPlanned(run)
    return { can: eveningView(run, {}) !== null, says: p && (p.tonight ? EVENING_WORDS.tonight(p.evening) : EVENING_WORDS.planned(p.evening)) }
  }

  /** What the thing clicked says now, and where it stands. */
  const saidNow = (): { says: Says; at: { x: number; z: number; y?: number } } | null => {
    if (!asked) return null
    if (asked.kind === 'guest') {
      const { id } = asked
      const p = people.at().find((x) => x.party.id === id)
      return p ? { says: guestSays(run, p.party), at: { x: p.x, z: p.z, y: 5 } } : null
    }
    if (asked.kind === 'gate') {
      const b = buildingsOf(run.park, 'visitorCenter')[0]!
      return { says: gateSays(run), at: { x: (xOf(b.corner) + 1) * M, z: (yOf(b.corner) + 1) * M, y: 14 } }
    }
    const s = pathSays(run, asked.cell)
    return s ? { says: s, at: cellCentre(asked.cell) } : null
  }

  /** The pens whose works are crossed out on the ground now. */
  let crossing: readonly number[] = []
  /** What the picture under the pointer means: a thought, a tower that earns less, the lab with its light (three nobody could read, 2026-12-22). */
  const pointedAt = (): string | null => {
    // The needle and the bills under the clock (zoo-2: a day and a half with THREAT, and pointing at it said nothing).
    if (pointer.on?.closest('.threat') && !threatens.isOpen()) { const t = threatView(run, quiet); return t && THREAT_POINTED(t.says) }
    const bill = pointer.on?.closest('.bill')
    if (bill) return bill.getAttribute('title')
    const said = pointer.on?.closest('[data-says]')
    if (said) return said.getAttribute('data-says')
    if (!pointer.plan || held || rides.holding() || !building()) return null
    // The signs over what a ride sees and what spoils it (day-3: a crossed eye and a minus, and no words).
    const sign = rides.saysAt(pointer.x, pointer.y)
    if (sign) return sign
    const thought = over_.thoughtAt(pointer.x, pointer.y)
    if (thought) return thoughtSays(run, thought.thought, thought)

    const { towers } = reading(run.park), badge = towers.length ? signUnder('platform.tower') : null, tower = badge === null ? undefined : towers.find((t) => t.pen === badge)
    if (tower) return tower.shared || tower.tag === null ? POINTED.tower(towerCard(run.park, tower.pen).sees ?? '') : TOWER_WORDS.sign(penById(run.park, tower.pen)?.name ?? '', tower.tag)
    const cell = screen.hover(), lab = occupiedRoom(run.park)
    const sees = cell === null ? undefined : reading(run.park).pens.find((p) => crossing.includes(p.pen.id) && p.spoiledBy.includes(cell))
    if (sees) return POINTED.crossed(sees.pen.name, screenKind(run.park, sees.pen.id))
    return cell !== null && run.park.owner[cell] === lab.id && lab.kind === 'lab' ? POINTED.lab : null
  }

  /** While "The way to Juniper is long" is pointed at, that way: her pen stood by the gate, and the walk to it went round three others (co-new-2). */
  const farWay = (park: FbPark): readonly number[] => {
    const why = pointer.on?.closest<HTMLElement>('.run-why button')
    return why?.dataset.kind === 'far' && why.dataset.pen ? wayTo(park, Number(why.dataset.pen)) : []
  }

  /** What stands on the palette's own tabs now: each tab's owner adds his shelf here and answers its clicks in the screen's `shelf`. */
  const shelvesNow = (park: FbPark): readonly Shelf[] => [
    ...(run.park.round >= LINE.round ? [rides.shelf()] : []),
    garden.shelf(hedgeWanted(park) ?? (run.stage === 'closing' && (run.move?.month ?? 0) > 0 && !hasStatue() ? 'statue' : null)),
  ]

  /** What he would start the island with if he left now, under the button. */
  const landsWith = (early: boolean): string => {
    // What is paid for a last day he would not see comes back as he goes.
    const cashM = cashOf(run) + lastDayBackM(run), { councilM, startM } = landingOf(cashM, councilOf(run).m)
    return early ? MOVE_WORDS.leaveDoes(cashM, councilM, startM) : `${MOVE_WORDS.moveDoes(cashM, councilM, startM)} ${MOVE_WORDS.next(MOVE_WORDS.nextPieceM)}`
  }

  /** While nobody asks for anything the advisor has no "that should do" to say. */
  const quietLine = (need: string): string | null => {
    if (need !== 'open' || run.stage !== 'rounds' || run.park.over || run.park.record.length === 0) return null
    if (askOf(run) !== null) return null
    if (keepersWait()) return keepersWord()
    if (pageAsks(run)) return paperWord()
    // Whom he has asked to come, and for what, before that nobody asks for anything.
    const still = furtherStill(run)
    if (still) return still
    const b = betweenAsks(run)
    if (run.sealed?.round === run.endsAt) return LETTER_WAITS(run.park.best?.guests ?? 0)
    // "They have what they asked for" stood over an ask that had been missed (played by hand, 2026-12-23).
    return NOBODY_ASKS[b?.kind === 'sealed' || b?.kind === 'none' ? b.kind : run.park.record.at(-1)!.met ? 'met' : 'missed']
  }

  /** The zoo with the walk to a pen in its look, or its rail furnished, while the button for it is pointed at (R350, R376). */
  let tried: { readonly of: FbPark; readonly key: string; readonly park: FbPark } | null = null
  const asTried = (park: FbPark): FbPark => {
    const t = building() && !held ? card.tries() : null
    if (!t) return park
    const key = `${t.pen}:${t.look ? 'walk' : 'rail'}`
    if (tried?.of !== park || tried.key !== key) { const action = t.look ? { type: 'dress' as const, id: t.pen, look: t.look } : atItsRail(park, t.pen), out = action ? act({ ...park, cashM: cashOf(run) }, action) : { ok: false as const }; tried = { of: park, key, park: out.ok ? { ...out.park, cashM: park.cashM } : park } }
    return tried.park
  }

  /**
   * What the long line about viewing platforms means, lit while it is read (day-3: "I never bought a platform by that name"): the platforms there are, one
   * before each pen; and the animal on the palette, with the ground for it, that would give one of them its three.
   */
  const towerMeant = (park: FbPark): { readonly species: SpeciesId | null; readonly marks: readonly { readonly cell: number; readonly colour: string; readonly opacity: number; readonly through: true }[] } => {
    const way = towerWay(park), species = way?.kind === 'pen' ? way.part.species : null, cells = way?.kind === 'pen' ? squareCells(way.corner, sideOf(way.part.species)) ?? [] : []
    return { species, marks: [...park.pens.map((p) => ({ cell: penEnds(p).front, colour: '#ffb928', opacity: 0.8, through: true as const })).filter((m) => m.cell >= 0), ...(way?.kind === 'pen' ? cells.map((cell) => ({ cell, colour: TOWER_MARK_COLOUR[way.tag], opacity: FB_VIEW.towerSpotOpacity, through: true as const })) : [])] }
  }

  const draw = (seconds: number, life: number, news: readonly Timed<RunEvent>[]): void => {
    const free = building()
    if (composing && !evening.isOpen() && !lastDay.isOpen()) { paused = composing.paused; composing = null }
    if (goingAt && !leaving.isOpen()) { paused = goingAt.paused; goingAt = null }
    const at = screen.hover()
    if (at !== builtUnder) builtUnder = null
    const hover = builtUnder === null ? at : null
    const park = parkNow()
    if (free && held && hover !== null && turnsItself()) turn = bestTurn(park, held, hover, turn, gain)
    const base = fbFrame(park, { held: free ? held : null, turn, hover })
    // While something still fits nobody needs more land: the sign by the field says that it is for sale.
    const need: Need = base.need.kind === 'land' && roomLeft(park) ? { kind: 'open' } : base.need
    spoken = spokenNext(spoken, need, run.park.day, seconds, free && !held && inspecting === null && screen.reacting() === null && !screen.speaks(), need.kind === 'eye' ? screenKind(park, need.pen) : null)
    const more = moreNow(park, need.kind)
    const meant = free && screen.speaksOf() === 'tower' ? towerMeant(park) : null
    // The best place for the animal in hand, in gold, whatever the purse holds; and none where keepers could feed it nowhere.
    const kind = held?.kind === 'part' && held.part.type === 'pen' ? held.part.species : null
    // For whoever does as well without it the gold is there when he asks (R407).
    own.hand(free && held ? JSON.stringify(held) : null, asks)
    const golden = own.shows(), gold = kind ? goodSpot(park, kind) : null
    const unfed = kind !== null && held !== null && park.round >= STAR_ROUND.kept && gold?.fed === false && litFor(park, held, TURNS).near.length === 0
    const tower = held || spoken.quiet ? null : towerNeed(park, need, screenAdvice(park).click)
    /** His one need in words (R328): what the purse alone brings is not said again for some days, and then the day's own count stands there. */
    const screen_ = need.kind === 'eye' ? screenKind(park, need.pen) : null
    const needSays = (): string => {
      // The six want a word (R410): that stands till he has been near them, or for a while.
      if (yard.calls() && keepersWait()) return keepersWord()
      // And so does the town's paper (R411), till he has seen its page, or for as long.
      if (paperCalls()) return paperWord()
      if (need.kind === 'open' || spoken.quiet) return quietLine('open') ?? shortOf(run, more) ?? furtherStill(run) ?? (need.kind === 'open' ? RUN_NEED.open! : '')
      if (need.kind === 'animal' && need.scene) return tower?.text ?? ''
      return (need.kind === 'eye' && screen_ ? HEDGE_NEED(penById(park, need.pen)?.name ?? '', screen_) : need.kind === 'no-room' ? NO_ROOM(saleSign(park) !== null) : null) ?? RUN_NEED[need.kind] ?? base.line
    }
    // What is in hand has its own two lines beside it: he says nothing over them.
    const words = free && held && hover !== null && base.hand ? ''
      // In the closing year nobody asks for more guests: only what is wrong with a pen comes before the packing. Nor does he say beside the notice what stands on it.
      : closingShown && run.stage === 'closing' && (need.kind === 'open' || reasonOf(need) !== null || spoken.quiet) ? (hud.slows() ? '' : closingSays(run, told)) : needSays()
    const toPaper = pageAsks(run) && words === paperWord(), wanted = words === keepersWord() ? toYard : toPaper ? () => paper.open() : null
    if (toPaper && !run.page!.of) paperStood += seconds
    const leads = wanted ? null : free && !held && !spoken.quiet && words === needSays() ? needAt(park, need) : null
    const wordAsked = wanted && free && !held ? { cells: [], there: wanted, bare: true as const } : null
    const frame: FbFrame = {
      ...base,
      need,
      towerMove: spoken.quiet ? null : base.towerMove,
      palette: base.palette.map((p) => {
        // What goes for half its price keeps its frame: that is DinoTopia's, and not his advice.
        const hinted = p.part.type === 'pen' ? (golden && (p.hinted || more?.species === p.part.species)) || p.fullM !== null || meant?.species === p.part.species : p.hinted || (unfed && p.part.kind === 'yard')
        return hinted === p.hinted ? p : { ...p, hinted }
      }),
      ...(kind ? { suggested: golden && gold?.fed ? squareCells(gold.corner, sideOf(kind)) ?? [] : [] } : {}),
      line: words,
    }
    const ghost = free && held && frame.hand && hover !== null ? { hand: handKey(held, turn), corner: frame.hand.corner, cell: hover } : null
    const t = ofDay(run.tick)
    waved.clear()
    const fetched = fetchedNow(life)
    const dial = threatView(run, quiet), poses = animals.frame(run, life, rides.trains(), seconds, rides.glass(), dial?.soon ? dial.pens : [])
    // On the town's last day some of them are not in their pens.
    const frac = paused ? 0 : Math.min(1, owed), slow = eveningPace(run) !== null, goes = walk.frame(run, frac, life, screen.half(), poses, lastTrain)
    walkers = goes?.walkers ?? []
    screen.nearest(eveningShines(run) ? PLAN_LOOK.eveningNearest : 0)
    stoodAt = poses
    // Under the calendar nobody sees him, and what he has to say but once would be over.
    const inSight = (x: number, z: number): boolean => { const p = screen.screenOf(x, z); return p !== null && !screen.covered(p.x, p.y) }
    yard.frame(run, life, seconds, screen.half(), inSight)
    keeperStands.frame('zoo', run.park.day, seconds, inSight)
    six.frame(sixAre(frac), life, seconds, screen.half(), inSight, over_.saying() ? seconds : 0)
    const others = [...fetched, ...keeperStands.views(screen.half(), clock), ...(run.escape ? [] : yard.views(screen.half(), clock)), ...six.views(screen.half(), clock)]
    const moved = others.length ? { moved: goes?.moved ?? NONE_MOVED, aside: goes?.aside ?? (() => false), more: [...(goes?.more ?? []), ...others] } : goes
    // The last ride of all: the view goes with it.
    const by = goes?.part === 'ride' && lastTrain ? { x: lastTrain.x - lastTrain.y * Math.sqrt(1.5), z: lastTrain.z - lastTrain.y * Math.sqrt(1.5), half: 28 } : goes?.focus ?? null
    // A hand that holds a camera is slower than a train: it stops in its station at once, and the view comes to rest.
    rideView = goes?.part === 'ride' && by ? (rideView ? { ...by, x: rideView.x + (by.x - rideView.x) * (1 - Math.exp(-4 * seconds)), z: rideView.z + (by.z - rideView.z) * (1 - Math.exp(-4 * seconds)) } : by) : null
    walkPage.frame(slow && !run.escape ? walkers : [], rideView ?? by, paused, !held && garden.holding() === null && !rides.holding(), goes !== null && t >= EVENING.over, seconds, goes?.part ? { part: goes.part, ride: lastDayNow(run)?.rideName ?? null } : null)
    ridesAt = !slow ? 1 : goes?.part === 'ride' ? 0.9 : FAR_OFF
    const called = [...animals.called().filter((c) => !goes?.moved.has(`pen:${c.pen}:animal`)), ...walk.called()]
    // Before the people: whoever rides sits where his cabin is now.
    if (!free) rides.putDown()
    const also = rides.frame(slow ? ridesTick(run, frac) : run.tick + (runs(run) && !paused ? Math.min(1, owed) : 0), seconds, screen.half(), screen.metresPerPixel(), !paused && lineClock(run.tick) > lineClock(run.tick - 1))
    // Of more trains than one the last to go, from its stand to its stand: the first that ran was gone with half way round, and then another somewhere else (filmed 2026-12-26).
    const last = goes?.part === 'ride' ? lastDayNow(run)?.ride ?? null : null, track = last === null ? undefined : run.park.coasters?.find((c) => c.id === last), laid_ = track && runFor(track), car = track && laid_ ? lastOfTrains(laid_, track.trains) : 0
    lastTrain = last === null ? null : rides.seat(last, car, 2) ?? lastTrain
    if (also.still.parent !== laid.still) { laid.still.add(also.still, walk.still); laid.moving.add(also.moving, walk.moving) }
    const both_ = walk.keys(), all = { ...laid, keys: { still: `${also.keys.still}&${both_.still}`, moving: `${also.keys.moving}&${both_.moving}` } }
    const seen = people.frame(run, paused ? 0 : Math.min(1, owed), life, new Set([...called.map((c) => c.pen), ...waved]), goes ? (x, z, y) => y < 4 && goes.off(x, z) < (y > 1 ? HALF + 8 : HALF + 1.5) : undefined, !yard.here(), screen.half())
    pictures(life, called.map((c) => c.pen))
    celebrate(life)
    // The rockets as they go up and as they open, near or far; the town; and the evening's waltz, each phrase where its part of the evening is.
    const goingUp = walk.sent(), opens = walk.opened()
    if (goingUp.n) sound?.play('sky.rises', 0.8, { at: goingUp })
    if (opens.n) sound?.play('sky.rocket', Math.min(1.3, 0.7 + opens.n * 0.15), { at: opens })
    if (walk.cheers() > 0) sound?.play('park.crowd', walk.cheers())
    const part = slow && !paused && goes ? whereNow(run, frac) : null, plays = part && musicOf(part, RUN_CLOCK.speeds[speed]!, pictureAt(lastDayNow(run)!))
    if (plays && plays.key !== phrase) {
      // One that is under way when the game is opened again, or goes on after a pause, waits for the next.
      if (plays.into < 0.4 && clock > phraseTo - 0.2) { sound?.play('evening.phrase', 1, plays); phraseTo = clock + beatsOf(phraseOf(plays.count).phrase) * plays.beat }
      phrase = plays.key
    }
    if (!slow && phrase && phrase !== 'night' && goes && t >= EVENING.over) { if (walkPage.shows() && clock > phraseTo - 1.5) sound?.play('evening.phrase', 0.9, GOODNIGHT); if (clock > phraseTo - 1.5) phrase = 'night' }
    if (!paused) for (const h of people.heard((x, z) => screen.screenOf(x, z) !== null, seconds)) sound?.play(h.sound, h.volume, { at: h })
    // It calls to the people at its rail, heard while it is on the screen.
    for (const c of called) if (screen.screenOf(c.x, c.z)) sound?.call(penById(park, c.pen)!.species, c.x, c.z)
    for (const c of animals.cries()) if (!goes?.moved.has(`pen:${c.pen}:animal`) && screen.screenOf(c.x, c.z)) sound?.cry(penById(park, c.pen)!.species, c.how, c.x, c.z)
    // At a ride's glass (R351): each blow heard where it lands, while that is on the screen.
    for (const k of animals.knocks()) {
      if (!screen.screenOf(k.x, k.z)) continue
      sound?.play(KNOCKS[k.how].sound, 0.7, { at: k, count: KNOCKS[k.how].heavy })
      if (k.how === 'spits') over_.spat(k.x, k.z, k.y)
    }
    // One thrown back by its fence: the spark, its cry, and whose it was, as it happens.
    for (const s of animals.sparks()) {
      const p = penById(park, s.pen)
      over_.spark(s.x, s.z)
      sound?.play('relay.breaker', 0.8, { at: s })
      sound?.play('park.gasp', 0.35)
      if (p) { sound?.cry(p.species, 'roar', s.x, s.z); voice.say([FENCE_HELD(p.name), wellOf(park, [p.id], 'wanted') ?? ''].join(' ').trim(), FB_VIEW.reactSeconds * 1.8) }
    }
    // Crossed out on the ground while his line speaks of it, or its pen is clicked, and not under some other line (day-2: "never understood the red X by the lab").
    const speaksOfIt = !spoken.quiet && words === needSays() && need.kind === 'eye' && !screen.speaks() && screen.reacting() === null
    const crossed = free && !held ? crossedOut(park, inspecting, speaksOfIt ? need.pen : null, screen.spoilt()) : []
    crossing = crossed
    // The lanes to come lie on the ground while they are spoken of, and while an animal is held whose place they decide: else they were brown squares in the grass, and nobody knew of what (day-7, D307).
    const lanes = free ? lanesAhead() : null, ahead = lanes && (saying?.text === lanes.says || (held !== null && held.kind !== 'stake')) ? lanes : null, pr = free && held ? frame.hand?.preview : undefined, cuts = pr?.ok ? cutBy(park, pr.after, pr.laid)?.cells ?? [] : []
    // With a keepers' yard in hand, how far its keepers walk (D337).
    const yardGround = free && held && frame.hand ? reachOfHeld(park, frame.hand) : null
    const planting = free ? garden.frame(screen.pointer()) : null
    garden.card()
    const seen_ = control ? undefined : seenNow(dial)
    seenEdge.at(seen_ ? { x: (xOf(seen_.corner) + sideOf(seen_) / 2) * M, z: (yOf(seen_.corner) + sideOf(seen_) / 2) * M } : null)
    const phase: FbPhase = run.escape ? { kind: 'out', pens: run.escape.case.pens } : run.cut ? { kind: 'end' } : park.over ? { kind: 'build', open: true } : { kind: 'build' }
    drawnLast = {
      park: asTried(park), frame, phase, inspecting, guests: last === null ? seen.guests : [...seen.guests, ...lastRiders(last, track ? car : null)], held: free ? held : null, turn, naming: inspecting === null ? null : naming,
      running: { panels: [...hud.panels, ...rides.els, threatens.el, sold.el, place.el, leaving.el, paper.el], dressing: card.isDressing(), holding: rides.holding() || garden.holding() !== null, still: handBusy(), ask: own.button(), keepers: seen.keepers, play: seen.play, life, arriving: t > GATE_FROM - 40 && t < GATE_TO, poses, cashM: cashOf(run), crossed, shelves: shelvesNow(park), tab, garden: planting, also: all, walking: moved, marks: free ? [...(threatens.isOpen() && seen_ ? (squareCells(seen_.corner, sideOf(seen_)) ?? []).map((cell) => ({ cell, colour: '#ed4034', opacity: 0.32 })) : []), ...rides.marks(), ...lastDay.way().map((cell) => ({ cell, colour: '#ffb928', opacity: 0.55 })), ...farWay(park).map((cell) => ({ cell, colour: '#ffb928', opacity: 0.75 })), ...(yardGround?.all ?? []).map((cell) => ({ cell, colour: '#ffb928', opacity: 0.4 })), ...(yardGround?.grazers ?? []).map((cell) => ({ cell, colour: '#ffb928', opacity: 0.24 })), ...(ahead?.cells ?? []).map((cell) => ({ cell, colour: '#8a4b2f', opacity: 0.7 })), ...cuts.map((cell) => ({ cell, colour: '#ed4034', opacity: 0.6 })), ...(tower?.cells ?? []).map((cell) => ({ cell, colour: TOWER_MARK_COLOUR[tower!.tag], opacity: FB_VIEW.towerSpotOpacity })), ...(meant?.marks ?? []), ...(free && frame.hand ? yardMarks(park, frame.hand) : []), ...farStation().map((cell) => ({ cell, colour: '#ffb928', opacity: 0.85, through: true as const }))] : [], gain, anyWay: turnsItself(), asked: wordAsked ?? (leads && { cells: leads.cells, there() { if (leads.tab) tab = leads.tab; if (leads.pen !== null) { inspecting = leads.pen; rides.close(); garden.putDown() } sound?.play('ui.pick', 0.6) } }) },
    }
    screen.draw(drawnLast, seconds)
    // The clicked pen's animal: its card, and the window in it (drawn after the frame).
    const shownPen = free && !held && inspecting !== null ? penById(park, inspecting) : undefined
    const corner = shownPen ? screen.screenOf((xOf(shownPen.corner) + sideOf(shownPen)) * M, yOf(shownPen.corner) * M) : null
    if (screen.staysWith() !== null && screen.staysWith() !== shownPen?.id) screen.stayWith(null, held !== null || garden.holding() !== null || rides.holding())
    const keeperSays = shownPen?.carer === undefined ? null : saysToday(zooTalk(run), shownPen.carer, { on: 'zoo', pen: shownPen.id })
    const plainCard = shownPen ? animalView(run, shownPen.id, animals.doing(shownPen.id), frame, 0, keeperIn(run, quiet, shownPen.id)) : null, cardNow = plainCard && withTalk(plainCard, keeperSays)
    reads(cardNow?.carer?.text && !card.isDressing() ? keeperSays : null, seconds)
    card.frame(cardNow, corner, screen.staysWith() !== null, hud.panels[0]!.getBoundingClientRect().bottom + 6, naming !== null, [...hud.right, ...overlay.querySelectorAll<HTMLElement>('.fb-pal')])
    // What the click would do, under the ground it would do it to.
    const inHand = free && frame.hand ? frame.hand : null
    const cornerAt = (i: number, j: number): { x: number; y: number } | null => (inHand ? screen.screenOf((xOf(inHand.corner) + i * inHand.side) * M, (yOf(inHand.corner) + j * inHand.side) * M) : null)
    const foot = planting?.foot, line = free ? rides.hand() : null
    if (planting) over_.hand(planting.lines, foot ? screen.screenOf(foot.x1, foot.z1) : null, foot ? screen.screenOf(foot.x1, foot.z0) : null, false, null, [], planting.works.flatMap((p) => screen.screenOf(p.x, p.z) ?? []).filter((p) => Math.hypot(p.x - pointer.x, p.y - pointer.y) < AT_HAND))
    else if (line) over_.hand(line.rows, line.foot ?? null, line.at, line.left, null, line.asks, line.works)
    else {
      // The gold square stays in sight while its lines speak of it (the whole zoo by hand: they lay over it).
      const goldAt = inHand && golden && gold?.fed && gold.corner !== inHand.corner ? [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => screen.screenOf((xOf(gold.corner) + i! * inHand.side) * M, (yOf(gold.corner) + j! * inHand.side) * M)) : []
      const seen = goldAt.flatMap((p) => p ?? [])
      const goldBox = seen.length === 4 ? { x0: Math.min(...seen.map((p) => p.x)), y0: Math.min(...seen.map((p) => p.y)), x1: Math.max(...seen.map((p) => p.x)), y1: Math.max(...seen.map((p) => p.y)) } : null
      over_.hand(inHand ? handSays(run, park, inHand, turnsItself(), golden, yardNow(park, inHand)) : null, cornerAt(1, 1), cornerAt(1, 0), false, goldBox)
    }
    if (free) rides.card((overlay.querySelector('.fb-pal')?.getBoundingClientRect().bottom ?? 60) + 8)
    else rides.card(null)
    // One card at a time.
    if (inspecting !== null || rides.showing() || held || garden.holding() !== null || rides.holding() || !pack.el.hidden || evening.isOpen()) { sold.close(); place.close() }
    const gone = free ? lastSold(run.park) : null, list = overlay.querySelector('.fb-pal')?.getBoundingClientRect()
    if (free) place.frame((id) => emptyOf(run.park, id) ?? null, (list?.right ?? 0) + 8, hud.panels[0]!.getBoundingClientRect().bottom + 6)
    if (free) sold.frame(gone, () => gone?.priceM ?? 0, (list?.right ?? 0) + 8, hud.panels[0]!.getBoundingClientRect().bottom + 6)
    if (inspecting !== null || rides.showing() || evening.isOpen()) threatens.close()
    const threat = free ? dial : null
    threatens.frame(threat && { says: threat.says, well: threat.well, next: [...threat.pens, ...threat.then].map(String), of: (key) => { const v = threatensView(run, Number(key)); return v && { key, ...v } } }, innerWidth - hud.right[0]!.getBoundingClientRect().left + 8, hud.panels[0]!.getBoundingClientRect().bottom + 6)
    if (stamped && clock > stamped.until) stamped = null
    const closing = closingShown ? closingView(run) : null
    const shut = shutOf(park)
    const yesterday = run.past.at(-1), comes = furtherRow(run)
    given = { evening: closing && eveningLine(), lastDay: closing && lastDayLine(run) }
    page?.learns(run.park.record.length === 0)
    page?.far(screen.half() > NEAR_HALF)
    page?.card(inspecting !== null || rides.showing() !== false || threatens.isOpen() || evening.isOpen() || lastDay.isOpen() || !pack.el.hidden)
    hud.frame({
      // Who goes for its fence is asked first: that ends the pass.
      ...(page ? { alarm: goesNow(), passing: passing !== null, letters: zooLetters(run), rating: ratingOf([run]) } : {}),
      more: furtherView(run) !== null, comes,
      ask: askView(run), between: betweenAsks(run), shut: shut ? shutLine(park, shut) : null, calendar: comes ? calendarOf(run).map((d) => (d.day === comes.day ? { ...d, asked: { says: comes.title, given: true } } : d)) : calendarOf(run), today: Math.min(1, ofDay(run.tick) / DAY_TICKS), hour: hourAt(run.tick),
      byNow: yesterday ? byNow(yesterday, run.tick) : null, why: whyToday(run), counted: run.stage === 'rounds' ? run.today.counted : run.today.guests,
      cashM: cashOf(run), bills: billRows(run), inM: run.today.takenM, outM: run.today.keptM + run.today.escapesM, threat: run.park.pens.length ? threatNow(run, quiet) : null, threatIs: THREAT_IS, day: run.park.day + 1, month: closing && run.move ? run.move.month + 1 : null, speed: paused ? -1 : hud.slows() ? 0 : speed,
      // The question waits while something is in hand, of the garden's and the rides' too, or a pen is being dressed: it lay over the ground being built on (play-run-3; day-6, D279). Unseen it does not run out (offerWaits).
      closing, evening: closing && eveningLine(), lastDay: closing && lastDayLine(run), offer: closing && !handFull() && !card.isDressing() && !evening.isOpen() && !lastDay.isOpen() ? offerView(run, waitsNow() ?? run.offer) : null, waits: closing ? waitsView(run).map((w) => ({ ...w, on: w.month === askedAgain })) : [], came: sums[0] ?? null, landing: closing?.canMove ? landsWith(closing.early) : null, stampedNow: stamped,
    }, seconds)
    if (run.offer && !waitsNow()) offerUp = { month: run.offer.month, seconds: (offerUp.month === run.offer.month ? offerUp.seconds : 0) + (hud.offers() ? seconds : 0) }
    if (offerWaits()) once(`offer:${run.offer!.month}`, OFFER_GOES, FB_VIEW.reactSeconds * 1.6, offerWaits)
    leaving.frame(closing?.canMove && free ? { ...closing, day: unheld() } : null, closing ? landsWith(closing.early) : '')
    pack.frame(closing && free && !held && inspecting === null ? closing : null, hud.panels[0]!.getBoundingClientRect().bottom + 6, cashOf(run))
    evening.frame(closing && free && !held && inspecting === null ? (picked) => eveningView(run, picked) : null, hud.panels[0]!.getBoundingClientRect().bottom + 6)
    lastDay.frame(closing && free && !held && inspecting === null ? (picked) => lastDayView(run, picked) : null, hud.panels[0]!.getBoundingClientRect().bottom + 6)

    for (const p of people.at()) if (p.party.thought && p.party.thought !== 'home' && run.tick - p.party.thoughtAt < 3 && !thought.has(p.party.id * 100 + p.party.seen.length)) {
      thought.add(p.party.id * 100 + p.party.seen.length)
      over_.think({ id: p.party.id, thought: p.party.thought, x: p.x, z: p.z })
      firsts.had(p.party.id, p.party.thought)
      if (p.party.thought === 'pretty' && p.party.id % 2 === 0) flashes.push({ x: p.x, z: p.z, in: 0.3 })
    }
    // With something in hand nobody speaks over the ground he builds on, and what he had asked is over (day-5, D178: a guest's answer lay on it through a whole pen and its pause).
    const builds = held !== null || rides.holding() || garden.holding() !== null
    if (builds) asked = null
    const oneOf = builds || run.escape ? null : yard.says(run) ?? six.says() ?? keeperStands.says()
    const answer = saidNow(), other = answer ?? (oneOf && { says: { icon: null, text: oneOf.text, who: oneOf.who }, at: oneOf.at }) ?? (builds ? null : crewSays(run, life) ?? aloud(run.park, people.at(), life)), first = firsts.says(run, people.at(), life, other === null && free && !held && !rides.holding() && garden.holding() === null), said = other ?? first
    if (!answer) asked = null
    over_.say(said?.says ?? null)
    no.frame(seconds)
    const strip = pointer.on?.closest('.strip'), tipAt = strip && !no.pointed() ? besidePanel(strip) : pointer
    over_.tip(no.pointed() ?? (answer ? null : pointedAt()), tipAt.x, tipAt.y)
    const where = new Map(people.at().map((p) => [p.party.id, p]))
    const lying = hud.panels.map((el) => el.getBoundingClientRect())
    over_.frame(seconds, (id) => where.get(id) ?? null, said?.at ?? null, (x, y) => underPanel(lying, x, y), screen.signs(), paused ? 0 : seconds)
    // A shower comes with an escape in the rain, and passes a while after.
    if (run.escape?.case.rain) dryAt = clock + SHOWER_SECONDS
    rain = Math.max(0, Math.min(1, rain + (clock < dryAt ? seconds / 0.8 : -seconds / 5)))
    const lamps = lampsNow()
    lights = (seconds) => dusk.frame(goes ? lightHour(run, frac) : hourAt(run.tick + owed), goes ? goes.lit(lightsOf(run.park)) : lamps.length ? litWith(lamps) : lightsOf(run.park), rain, seconds)
    lights(seconds)
    sound?.frame({
      park, acted, events: news, inside: Math.max(run.parties.reduce((n, p) => n + p.size, 0), slow ? run.today.guests : 0), open: slow || t > GATE_FROM && t < OPEN_TICKS, paused: paused || run.escape !== null, evening: goes !== null && t >= EVENING.away, screenAt: screen.screenAt,
      hand: { held: held ? handKey(held, 'north') : null, turn, hover: held ? hover : null, ok: held && frame.hand ? frame.hand.preview.ok : null, inspecting, line: frame.line, lost: screen.lostOpen() },
    })
    acted = false
    if (gpuBehind()) return
    shown = sent
    stage.render()
    // The camera by the track goes off: its picture is taken before the windows are drawn.
    const snap = control ? null : rides.snap()
    if (snap) rides.took(snap.id, photograph(stage, (box) => screen.closeUp(snap.at, box)))
    if (!control) {
      const list = overlay.querySelector('.fb-pal')?.getBoundingClientRect(), top = hud.panels[0]?.getBoundingClientRect().bottom ?? 0
      paper.frame(run, (list?.right ?? 0) + 8, top + 8)
      pageAt.frame(run.park, run.page, () => paper.picture(run), screen.half())
    }
    drawn = true
    // The best minute of the town's last day: the last of them in the light, everybody round it, and all the rockets.
    if (goes && goes.since > pictureAt(lastDayNow(run)!) && !saidOnce.has('flash')) {
      saidOnce.add('flash')
      walkPage.flashes()
      sound?.play('evening.camera')
    } else if (goes && saidOnce.has('flash') && !saidOnce.has('keepsake')) {
      saidOnce.add('keepsake')
      // Nearer to the last of them than the view is now, the rockets still over it.
      const sky_ = lastDayNow(run)!.sky.length > 0
      keepsake = { url: photograph(stage, (box) => screen.closeUp({ x: goes.focus.x + (sky_ ? 6 : 0), y: 0, z: goes.focus.z + (sky_ ? 6 : 0), half: goes.focus.half * (sky_ ? 0.8 : 1) }, box, true), KEEPSAKE), says: lastDayPrint(lastDayNow(run)!, run.today.guests) }
      options.onKeepsake?.(keepsake)
      walkPage.takes(keepsake)
      sound?.play('park.crowd', 1.4)
    }
    const window_ = control ? null : card.window()
    if (window_ && inspecting !== null) screen.closeUp(inspecting, window_)
    const cabin = control ? null : rides.window()
    hud.clears(cabin?.card ?? null)
    if (cabin) screen.closeUp(cabin.at, cabin.box)
    control?.rendered()
    sent = ghost
    if (gl instanceof WebGL2RenderingContext) {
      drawing = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      gl.flush()
    } else shown = sent
  }
  const thought = new Set<number>()
  /** The month's offer and the seconds its card has stood before him: not while the post lies over its place, nor while something is in his hand. */
  let offerUp = { month: -1, seconds: 0 }
  /** The day is nearly out, and he has hardly seen it. */
  const offerWaits = (): boolean => !page && offerUnread(run, offerUp.month === run.offer?.month ? offerUp.seconds : 0)
  /** The rest of a month of the closing year goes by at one click: since which day, and what the purse held. An animal that gets out stops it. */
  let passing: { readonly day: number; readonly guests: () => number; readonly had: number } | null = null
  const passed = (): void => {
    if (!passing || (run.park.day === passing.day && !run.escape && (page ? run.stage !== 'moved' : run.stage === 'closing'))) return
    const m = cashOf(run) - passing.had
    if (!run.escape && run.park.day !== passing.day) sums.push({ m: `${m < 0 ? '−' : '+'}$${Math.abs(m).toFixed(1)}M`, for: page ? `and ${count(passing.guests())} guests in ${dateNow(run.park.day).long.split(',')[0]}` : PASS.brought(passing.guests(), run.move?.month ?? 0) })
    passing = null
  }

  /** They set out: the page puts itself at the first speed, once, and shuts what lies open over it. */
  const setsOut = (): void => {
    speed = 0
    inspecting = null
    rides.close()
    evening.close()
    lastDay.close()
    pack.close()
  }
  /** Ticks a second now: the speed, slowed while a letter is read, none while paused. */
  const rate = (): number => {
    if (paused || control || isStopped()) return 0
    // People are seen to run, whatever the speed, before the chair turns.
    if (run.escape) return RUN_CLOCK.ticksASecond
    if (passing) return DAY_TICKS / PASS_SECONDS
    const chosen = RUN_CLOCK.speeds[speed]!, slow = eveningPace(run)
    if (slow !== null) return slow * chosen
    // Nor does the month go out over an offer he has not had before him (D267): its last hours go by as while a letter is read.
    if (offerWaits()) return RUN_CLOCK.letterSpeed * RUN_CLOCK.ticksASecond
    return (hud.slows() ? (chosen > 1 ? 1 : RUN_CLOCK.letterSpeed) : chosen) * RUN_CLOCK.ticksASecond
  }
  const advance = (seconds: number): void => {
    // Under the title or a page nothing happens and nobody speaks; the ground, the water and what flies over it go on.
    if (isStopped() && !control) return draw(seconds, isAlive() ? seconds : 0, [])
    clock += seconds
    if (control && control.frame(seconds) === 'closed') {
      control.dispose()
      control = null
    }
    if (control && !control.holds()) {
      // The zoo behind it stands and is not drawn: its picture is made again as the chair begins to turn back.
      stage.render()
      return control.rendered()
    }
    const ticks = rate()
    if (runs(run)) {
      if (!paused && !isStopped()) quiet += seconds
      owed += seconds * ticks
      while (owed >= 1 && runs(run)) { tickRun(run); owed--; escapes(); if (passing) { passed(); if ((eveningNow(run) && ofDay(run.tick) === EVENING_SEEN) || (lastDayNow(run)?.walk.length && ofDay(run.tick) === EVENING.away)) passing = null; if (!passing) owed = Math.min(owed, 1) } }

      if (!runs(run)) owed = 0
    } else owed = 0
    // A zoo opened again after it was left is drawn once first: the last card stands over it.
    if (run.stage === 'moved' && drawn) {
      if (over) return
      // The zoo stands as it was seen last until the next screen takes its place (play-run-3: "the park vanished", "Day 9", "Click the sale sign").
      over = true
      // Whole, however far behind the graphics card is: it is what stands there while the next screen comes (zoo-3: flat blue, with sums floating in it). Nothing on it answers any more.
      overlay.inert = true
      drawnWhole(() => stage.render())
      return options.onMoved?.(run)
    }
    const news = run.told > heardTo ? run.events.slice(heardTo - run.told) : []
    heardTo = run.told
    for (const e of news) hear(e)
    if (sums.length && sumTo === 0) sumTo = clock + SUM_SECONDS
    else if (sums.length && clock >= sumTo) { sums.shift(); sumTo = 0 }
    while (chat.length && chat[0]!.holds?.() === false) chat.shift()
    voice.frame(seconds)
    if (saying?.holds?.() === false && clock < chatTo) chatTo = clock
    if (clock >= chatTo) saying = null
    // The town's paper is out (R411).
    if (run.page?.of && run.page.printed === run.park.day + 1 && !saidOnce.has('first page')) { saidOnce.add('first page'); chat.unshift({ text: PAGE.out(run.page.of.name) }) }
    /** The six want a word (R410), or the town's paper (R411): what is only news waits behind that. */
    const called = (yard.calls() && keepersWait()) || paperCalls()
    if (chat.length && hud.empty() && clock >= chatTo && !screen.speaks() && !walkPage.shows() && !called) {
      chatTo = clock + CHAT_SECONDS
      const next = (saying = chat.shift()!)
      voice.say(() => (next.holds?.() === false ? null : next.text), CHAT_SECONDS)
    }
    if (slides.frame({ seconds, half: screen.half(), at: screen.middle(), slid: screen.slid(), star: pointsOff(overlay) })) voice.say(RUN_FIRST.slide, FB_VIEW.reactSeconds * 2)
    if (cashOf(run) < 0) once('debt', RUN_FIRST.debt, FB_VIEW.reactSeconds * 2, () => cashOf(run) < 0)
    if (run.tick % DAY_TICKS > GATE_FROM && run.park.pens.length === 1 && run.parties.length > 0) once('gate', RUN_FIRST.gate, FB_VIEW.reactSeconds)
    /** Nobody is speaking or waits to: what has no hurry comes then. In the frame a gondola opened the word on its roof was taken over by the one on its chairs, and never said (seen on the page, 2026-12-24). */
    const silent = (): boolean => chat.length === 0 && !called && clock >= chatTo && screen.reacting() === null && !screen.speaks() && !hud.slows() && !walkPage.shows() && !(lastDayNow(run)?.walk.length && ofDay(run.tick) >= EVENING.fetched)
    const chairless = (): boolean => run.park.lines?.some((l) => l.open && l.cabin === 'closed') === true
    // In an afternoon in which nobody asks for anything: something of his own to make, for nothing (R362).
    const bare = betweenAsks(run)?.kind === 'none' && ofDay(run.tick) > OPEN_TICKS / 3 && !saidOnce.has('plate') && silent() ? bareOfPlate(run.park) : null
    if (bare) { once('plate', PLATE.offer(bare.name), FB_VIEW.reactSeconds * 2.5, () => bareOfPlate(run.park) !== null); garden.invite(bare.id) }
    if (run.park.round >= CABIN_ROUND.chair && chairless() && silent()) once('chairs', CHAIRS_COME, FB_VIEW.reactSeconds * 2, chairless)
    // That there is a coaster is said to whoever sits here, not on the day it came: a zoo gone on with later had been told it before he was there (co-new-2: $66M, and never noticed).
    const laid = (): boolean => (run.park.coasters?.length ?? 0) > 0 || run.park.chalk !== undefined || rides.holding()
    if (run.coaster !== undefined && !saidOnce.has('coaster') && chat.length === 0 && !run.sealed && !laid()) {
      saidOnce.add('coaster')
      coasterSaid = run.park.day
      chat.push({ text: COASTER_COMES, holds: () => !laid() })
    }
    // On the day of the Ministry's news, once that has been read: that what grows is not left behind (R420).
    if (closingShown && run.stage === 'closing' && run.move?.month === 0 && !saidOnce.has('cuttings') && silent()) { const { garden: his } = packingOf(run.park); if (gardenerSays(his)) once('cuttings', gardenerSays(his)!, FB_VIEW.reactSeconds * 3) }
    // From month 4 on the town asks for one last day; he is told once, when nothing else is being said and before anything we could sell him, and it is his to have or leave.
    if (closingShown && run.stage === 'closing' && !saidOnce.has('last day') && !run.lastDay && run.goodbye === null && ofDay(run.tick) > OPEN_TICKS / 8 && silent() && lastDayView(run, {}) !== null) once('last day', LAST_DAY_SAYS.asks, FB_VIEW.reactSeconds * 3, () => !run.lastDay)
    // And once more, a month or a day on, to somebody with the money for one lying about.
    if (saidOnce.has('coaster') && !saidOnce.has('coaster again') && coasterSaid !== null && run.park.day > coasterSaid && cashOf(run) >= COASTER.againM && chat.length === 0 && !laid() && ofDay(run.tick) > OPEN_TICKS / 4) {
      saidOnce.add('coaster again')
      chat.push({ text: COASTER_AGAIN(cashOf(run), run.stage === 'closing'), holds: () => !laid() })
    }
    // In the closing year, with money for it and nothing else being said: that they could put on a night for the guests; and as its lamps are lit.
    if (closingShown && run.stage === 'closing' && (run.move?.month ?? 0) > 0 && !run.evenings && cashOf(run) >= RUN_EVENING.priceM * 3 && ofDay(run.tick) > OPEN_TICKS / 4 && silent()) {
      const star = eveningView(run, {})
      if (star) once('evening', EVENING_SAYS.could(star.who.find((w) => w.pen === star.asked.pen)!.name), FB_VIEW.reactSeconds * 2.5, () => !run.evenings)
    }
    const lit = eveningShines(run)
    if (lit && !saidOnce.has(`lamps:${lit.on}`)) { saidOnce.add(`lamps:${lit.on}`); sound?.play('line.open'); chat.unshift({ text: EVENING_SAYS.dusk(lit), holds: () => eveningShines(run) !== null }) }
    // 11 section 7: with the second letter, once a second pen stands and there is something in the purse.
    if (run.park.round >= LINE.round && run.park.pens.length > 1 && !run.park.lines && silent() && cashOf(run) > LINE.priceM.station && ofDay(run.tick) > OPEN_TICKS / 4) once('gondola', LINE_COMES, FB_VIEW.reactSeconds * 2, () => !run.park.lines && !rides.holding())
    // And where people turn back from a pen for the walk, which it answers: said on the day it happens, if the line itself was not said in the same breath.
    if (run.park.round >= LINE.round && saidOnce.has('gondola') && !saidOnce.has('far') && silent()) {
      // Only where one could stop: four minutes went by over an advice no ground could take (day-3).
      const far = [...run.today.pens].find(([id, p]) => p.gaveUp.far >= FAR_PEOPLE && penById(run.park, id) && walkTo(run.park, id) < 0.9 && stationBy(run.park, id))
      if (far) farPen = far[0]
      if (far) once('far', LINE_FOR_FAR(penById(run.park, far[0])!.name), FB_VIEW.reactSeconds * 2, () => penById(run.park, far[0]) !== undefined && walkTo(run.park, far[0]) < 0.9)
    }
    // What the pictures over their heads are, once, as the first of them has liked what it saw (day-3: "the hearts above guests", never clear by day 5).
    if (!saidOnce.has('heart') && run.parties.some((p) => p.thought === 'lovely') && silent()) once('heart', RUN_FIRST.heart, FB_VIEW.reactSeconds)
    // Two of a kind in sight of each other, as they first do it where he sees them.
    const pair = saidOnce.has('kin') ? undefined : animals.called().find((c) => c.to !== undefined && screen.screenOf(c.x, c.z)), [caller, heard] = [pair?.pen, pair?.to].map((id) => penById(run.park, id ?? -1))
    if (caller && heard && silent()) once('kin', KIN.first(caller.name, heard.name), FB_VIEW.reactSeconds * 1.6)
    // Who is about to try its fence is said aloud, once for each, with what would hold it, when nothing else is being said (R332).
    if (ofDay(run.tick) > GATE_FROM && ofDay(run.tick) < GATE_TO && !run.escape && silent()) {
      const t = threatView(run, quiet)
      // Counted as said when it has stood to be read: in the whole zoo by hand Nettle went on the eighth day and nobody had been told.
      const key = `fence:${t?.pen}`
      if (t?.warns && !saidOnce.has(key)) voice.say(() => (threatView(run, quiet)?.warns === t.warns ? t.warns : null), FB_VIEW.reactSeconds * 2.5, () => { saidOnce.add(key); named(t.pens) })
    }
    // On the first afternoon, as soon as the dial stands there with nothing else being said (zoo-2: it stood for a day and a half without a word).
    if (ofDay(run.tick) > OPEN_TICKS / 2 && run.park.pens.length > 0 && silent()) once('threat', THREAT_IS, FB_VIEW.reactSeconds * 1.5)
    // While they walk the clock goes slower, and nobody's legs with it.
    const slow = eveningPace(run) !== null && !passing
    if (slow && !saidOnce.has('walk')) { saidOnce.add('walk'); setsOut() }
    draw(seconds, paused || !runs(run) || ticks === 0 ? 0 : slow ? seconds * RUN_CLOCK.speeds[speed]! : (seconds * ticks) / RUN_CLOCK.ticksASecond, news)
    if (pictured && options.onPicture && !control && !options.headless) {
      pictured = false
      drawnWhole(() => {
        const photo = photoOf(480, 640)
        stage.render()
        options.onPicture!(photo)
      })
    }
    giveEscape()
    if (over) return
    if (run.cut) { over = true; options.onCut?.(run) }
  }
  let raf = 0
  let last = performance.now()
  const loop = (now: number): void => {
    // Never back: the first frame bears the time from before the game was opened, and after a long opening the clock stood for as long as that had taken (2026-12-26).
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000))
    last = now
    if (!over) advance(dt)
    if (!over) raf = requestAnimationFrame(loop)
  }
  if (!options.headless) raf = requestAnimationFrame(loop)
  else draw(0, 0, [])
  const onHide = (): void => keep()
  window.addEventListener('pagehide', onHide)

  const hooks: RunHooks = {
    run: () => run,
    log: () => ({ seed: run.seed, endsAt: run.endsAt, entries: entries ?? [], tick: run.tick, ...((fight) => (fight ? { fight } : {}))(fightNow()) }),
    step: advance,
    act: doAct,
    enter: (e) => take({ ...e, tick: run.tick }),
    skip(ticks) { for (let i = 0; i < ticks && runs(run); i++) tickRun(run) },
    async answer() {
      const [{ commander }, { playEscape }, { resultOf }] = await Promise.all([import('../../core/control/commanders.ts'), import('../../core/control/escape.ts'), import('../../core/control/result.ts')])
      if (!run.escape || control) return
      finish(resultOf(playEscape(run.park, run.escape.case, commander('good'))))
    },
    control: () => control,
    speed: setSpeed,
    screenAt: screen.screenAt,
    photo() {
      if (options.headless) return null
      let photo: ZooPhoto | null = null
      drawnWhole(() => { photo = photoOf() })
      return photo
    },
    watch(id, step) {
      const p = people.at().find((x) => x.party.id === id)
      if (p) screen.look(p.x - p.y * Math.sqrt(1.5), p.z - p.y * Math.sqrt(1.5), step)
      return p !== undefined
    },
    keepsake: () => keepsake, leftBehind,
    walkers: () => walkers,
    watchWalker(i, step) { const w = walkers[i]; if (w) screen.look(w.x, w.z, step) },
    keeperAt(who) { const p = yard.where(who); return p && screen.screenOf(p.x, p.z, 1) },
    sixAt: () => six.where().map((m) => ({ ...m, on: screen.screenOf(m.x, m.z, 1) })),
    heardOf: () => run.heard ?? [],
    back: finish,
    standsNow: () => keeperStands.views(screen.half(), 0).map((e) => ({ who: (e.variant ?? 0) - KEEPER_SIX, at: { x: e.at.x, z: e.at.z }, on: screen.screenOf(e.at.x, e.at.z, 1) })),
    viewNow: () => ({ half: screen.half(), ...screen.middle() }),
    toBoard(step) { const at = pageAt.at(); if (at) screen.look(at.x, at.z, step); return at },
    look(east, south, step) {
      const cells = [...run.park.kind.keys()].filter((c) => run.park.kind[c] === KIND.pen), middle = (of: (c: number) => number): number => (cells.reduce((s, c) => s + of(c), 0) / Math.max(1, cells.length)) * M
      screen.look(middle(xOf) + east, middle(yOf) + south, step)
    },
  }
  return {
    hooks,
    dispose() {
      cancelAnimationFrame(raf)
      control?.dispose()
      if (drawing && gl instanceof WebGL2RenderingContext) gl.deleteSync(drawing)
      window.removeEventListener('pointermove', onPointer, { capture: true })
      window.removeEventListener('pointerdown', onPointer, { capture: true })
      for (const kind of ['pointermove', 'pointerdown', 'pointerup', 'pointercancel'] as const) window.removeEventListener(kind, onHand, { capture: true })
      for (const kind of ['keydown', 'keyup', 'blur'] as const) window.removeEventListener(kind, onAsk)
      seenEdge.dispose()
      window.removeEventListener('keydown', onKey)
      stopDulling()
      window.removeEventListener('pagehide', onHide)
      sound?.dispose()
      paper.dispose()
      pageAt.dispose()
      dusk.dispose()
      walk.dispose()
      walkPage.dispose()
      over_.dispose()
      card.dispose()
      rides.dispose()
      garden.dispose()
      hud.dispose()
      pack.dispose()
      threatens.dispose()
      sold.dispose()
      place.dispose()
      no.dispose()
      evening.dispose()
      lastDay.dispose()
      screen.dispose()
      overlay.remove()
    },
  }
}
