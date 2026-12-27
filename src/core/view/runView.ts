/**
 * The running zoo as its screen reads it (R245 to R247), pure: the ask and how the day stands against it, the days on
 * the calendar, whether today is ahead of yesterday and what did it, and what a guest, a pen or a path says when it is
 * clicked. The words are runWords.ts's; the screen is src/game/running.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { hasCome, statueOf } from '../frontback/pieces.ts'
import { PIECE_NAME, PLATE, PRETTY_SAYS, RESTING, STATUE_SAYS } from './gardenWords.ts'
import { cornerSays } from './cornerWords.ts'
import { momentTold } from './momentWords.ts'
import { onTheSpot } from '../frontback/moments.ts'
import { cornersOf } from '../frontback/corners.ts'
import { BRIDGE, FB_FENCE, FB_SPECIES, MOVE, NEAR_MISS, NOVELTY, ROUNDS, TOWER, type PartyId } from '../data/frontBack.ts'
import type { PartyKind } from '../data/areas.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { bornCoat } from '../data/genes.ts'
import { FURNISHED_BY_HAND, SCENERY_SELLS } from '../data/scenery.ts'
import { atItsRail, furnished } from '../frontback/furnish.ts'
import { WALK } from '../data/corners.ts'
import { LINE as GONDOLA } from '../data/gondola.ts'
import { MOVE_CLOCK } from '../data/theMove.ts'
import { RUN_CLOCK, RUN_LETTERS, RUN_OFFERS } from '../data/running.ts'
import { act } from '../frontback/actions.ts'
import { TURNS, cellOf, isPath, penById, penEnds, xOf, yOf, type FbPark, type FbPen, type PenLook, type Turn } from '../frontback/park.ts'
import { bestWay } from '../frontback/facing.ts'
import { preview, reading, type Preview } from '../frontback/hand.ts'
import { attentionOrder } from '../frontback/attention.ts'
import { mayLeave, monthsLeft, stageOf } from '../frontback/move.ts'
import { isShipped, shipM } from '../frontback/coasterAct.ts'
import { packingOf, type Packing } from '../frontback/packing.ts'
import { ARRIVAL_SHARE, CLOSES, DAY_TICKS, OPEN_TICKS, calledDay, hourAt, GATE_FROM, GATE_TO, ofDay } from '../running/clock.ts'
import { eveningNow } from '../running/evening.ts'
import { LAST_DAY_WORDS } from './lastDayView.ts'
import { drawNow, fameOf, pull, staysOn, talkNow } from '../running/guests.ts'
import type { More } from '../running/advice.ts'
import { caseNow, hasHeld, heldFirst, restless, restlessAll, thenNow, threatNow, untried } from '../running/escapes.ts'
import { nextBill } from '../running/keepers.ts'
import { askOf } from '../running/rounds.ts'
import { drawsOf, gateOf, sightsIn, sightsOf, stepsTo, walkTo, wayTo, wordShare } from '../running/sights.ts'
import { cabinsMost, lineById, readLines, ropeOf } from '../frontback/line.ts'
import { hypot2 } from '../geom/exactMath.ts'
import { runFor, trainAt, trainsMost } from '../frontback/coaster.ts'
import { coasterById, readCoasters } from '../frontback/coasterRead.ts'
import { readingOf, rideById, ridesOf } from '../frontback/rides.ts'
import { COASTER_RIDER } from './coasterWords.ts'
import type { SightMark } from '../frontback/rideSight.ts'
import { crateOf } from '../frontback/lineAct.ts'
import { cabinAt, roundFor } from '../frontback/cabins.ts'
import type { FbLine } from '../frontback/park.ts'
import { lineClock } from '../running/clock.ts'
import { acrossLane } from './laneWay.ts'
import { reachOfHeld, yardSays } from './yardReach.ts'
import { sightName } from './lineView.ts'
import { RIDER_SAYS } from './lineWords.ts'
import { noSays, purseOf } from './noWords.ts'
import { isPatient } from '../running/offers.ts'
import { cashOf, type DayTally, type GaveUp, type Offer, type Party, type Run, type Thought } from '../running/state.ts'
import type { Need } from '../frontback/players.ts'
import { kinOf } from '../frontback/looksOver.ts'
import { STAR_ROUND } from '../frontback/rules.ts'
import { screenKind } from '../frontback/screen.ts'
import { SIX, carerOf } from '../running/carers.ts'
import { carerSays, wellSays } from './carerWords.ts'
import { litFor, richOf, waysHere } from './bestTurn.ts'
import { goodSpot } from './goodSpot.ts'
import { viewsLost, worksBy } from '../frontback/laneOff.ts'
import { cutBy, cutRows } from './cutSays.ts'
import { blockedBy, nearFit, nearSays } from './nearFit.ts'
import { towerHere, towerNext, towerThere } from './towerSays.ts'
import { heldAction, towerCard, viewsSpoiled, type FbFrame, type HandFrame, type Held, type TowerCard } from './fbView.ts'
import { animalName } from './fbWords.ts'
import { WAITS_YET, BILL_NEXT, TALK_OF, CARD_WORDS, CLOSING_LINE, DOING_SAYS, GIFT_BACK, GIFT_SAYS, GOING_SAYS, GUEST_SAYS, HAND_SAYS, HELD_BY, LEAVING, LONG_WALK, ONE_A_PEN, YARD_FIRST, OFFER_SAYS, PACK_SAYS, PATH_SAYS, PEN_SAYS, POINTED, RAIL_SAYS, ROOM_HELPS, REFUSED_ALL, REFUSED_WHY, SHORT_DRAW, SHORT_TODAY, HELD_AT, HELD_TODAY, KIN, THREAT_SAYS, THREAT_THEN, WELL, clockText, TOO_DEAR, WHY_LINE, WOULD_BRING, namesOf } from './runWords.ts'

/** What an animal is called on its sign; the herd by its kind. */
export const nameOf = (park: FbPark, pen: number): string => penById(park, pen)?.name ?? rideById(park, pen)?.name ?? (park.herd?.id === pen ? 'The mammoths' : '')

/** The same of whatever a run's guests come for: the island's ranges and rides have no name of their own. */
const nameIn = (run: Pick<Run, 'park' | 'offers'>, pen: number): string => run.offers?.sights.find((s) => s.pen === pen)?.name ?? nameOf(run.park, pen)

// ---------------------------------------------------------------- the ask, and the day against it

/** Guests in today by the time it is, had the day before gone the same way: that day's count at this hour. */
export function byNow(day: DayTally, tick: number): number {
  const t = (ofDay(tick) * 2) / RUN_CLOCK.hourTicks
  let n = 0
  day.byHalf.forEach((guests, half) => { n += (guests ?? 0) * Math.min(1, Math.max(0, t - half)) })
  return n
}

/** The day's count if the park goes on drawing as it does now: what is in and what the gate still sells. */
export function expected(run: Run): number {
  const t = ofDay(run.tick)
  if (t >= GATE_TO) return run.today.guests
  let left = 0
  for (let i = Math.max(t, GATE_FROM); i <= GATE_TO; i++) left += ARRIVAL_SHARE[i]!
  // The draw is still climbing to what the stars promise: count it halfway there.
  const promise = sightsOf(run.park).reduce((n, s) => n + s.guests * wordShare(run.draw.get(s.pen)?.word ?? 1) * fameOf(run, s.pen), 0) * pull(run)
  return Math.round(run.today.guests + run.owed + left * (drawNow(run) + promise) * 0.5)
}

export interface AskView {
  readonly party: PartyId
  readonly counted: number
  readonly ask: number
  readonly expected: number
  readonly byDay: number
  readonly late: boolean
  readonly bridged: boolean
}

/** The party's ask as the strip shows it; null while no party asks (between a stamp and the next post, and in the closing year). */
export function askView(run: Run): AskView | null {
  const ask = askOf(run)
  if (ask === null) return null
  const shut = reading(run.park).breaches.length > 0
  return { party: ROUNDS[run.park.round]!.partyId, counted: run.today.counted, ask, expected: shut ? run.today.counted : expected(run), byDay: run.park.deadline, late: run.park.late, bridged: run.park.bridged }
}

/** One sum the clock will take by itself, before it does (R327): what for, and $M. */
export interface BillRow { readonly what: string; readonly why: string | null; readonly m: number }
/** Every sum the clock may still take without a click, the next to come first: the day's bills, what was lent for an ask, the fee of a day late. */
export function billRows(run: Run): BillRow[] {
  const next = nextBill(run), out: BillRow[] = next && next.m > next.fencesM ? [{ what: BILL_NEXT.is(next.hour, next.rides), why: BILL_NEXT.why, m: next.m - next.fencesM }] : []
  if (next && next.fencesM > 0) out.push({ what: BILL_NEXT.fences(next.hour), why: BILL_NEXT.fencesWhy, m: next.fencesM })
  if (askOf(run) === null) return out
  if (run.park.bridged) out.push({ what: BILL_NEXT.loan(run.park.deadline), why: null, m: BRIDGE.loanM })
  if (run.park.late) out.push({ what: BILL_NEXT.late, why: null, m: NEAR_MISS.feeM })
  return out
}

/** What lies between two asks (R308): a letter not opened yet and the day it opens itself, or no letter this morning and the zoo's best day so far. Null while a party asks, and on the evening one was met. */
export type Between = { readonly kind: 'sealed'; readonly party: PartyId; readonly opensOn: number } | { readonly kind: 'none'; readonly best: number } | { readonly kind: 'news' }
export function betweenAsks(run: Run): Between | null {
  // The Ministry's letter, opened, till its notice has been read (runGame.ts closingShown).
  if (run.stage === 'closing') return { kind: 'news' }
  if (run.stage !== 'rounds' || run.park.over) return null
  if (run.sealed) return { kind: 'sealed', party: ROUNDS[run.sealed.round]!.partyId, opensOn: run.sealed.opensOn }
  // The stamp's own day is the party's still.
  return run.letterAt !== null && (run.park.record.at(-1)?.day ?? run.park.day + 1) <= run.park.day && ofDay(run.tick) >= RUN_LETTERS.postTicks ? { kind: 'none', best: Math.max(run.today.guests, run.park.best?.guests ?? 0) } : null
}

/** One day on the calendar: gone, today, or to come. */
export interface CalendarDay {
  readonly day: number
  /** Its guests: counted for a day gone, so far for today, null for one to come. */
  readonly guests: number | null
  /** Today's count if the park goes on as it is. */
  readonly expected: number | null
  /** The party stamped on it, and how. */
  readonly stamp: { readonly party: string; readonly met: boolean } | null
  /** The ask falls due at this day's end. */
  readonly due: string | null
  /** The letter that lies there opens itself this morning. */
  readonly opens: PartyId | null
  /** A night by lamplight is on, or was: whose. */
  readonly lamps?: string | undefined
  /** On the island: somebody has asked for this day, and what for; `given` once he has said yes (R378). */
  readonly asked?: { readonly says: string; readonly given: boolean } | undefined
}

/** The days the calendar shows: a few behind, today, and on to the date asked for. */
export function calendarOf(run: Run, behind = 3, ahead = 3): CalendarDay[] {
  const today = run.park.day + 1
  const ask = askOf(run)
  const days = behind + ahead + 1
  // The date asked for, or the morning a letter opens itself, is always on it, with yesterday: the days behind give way.
  const till = ask !== null ? run.park.deadline : run.sealed?.opensOn ?? today
  const from = Math.max(1, till > today + ahead ? Math.min(today - 1, till - days + 1) : today - behind)
  const out: CalendarDay[] = []
  for (let day = from; day < from + days; day++) {
    const past = run.past.find((d) => d.day === day)
    const r = run.park.record.find((x) => x.day === day)
    out.push({
      day,
      guests: day === today ? run.today.guests : past ? past.guests : null,
      expected: day === today ? expected(run) : null,
      stamp: r ? { party: ROUNDS[r.round]!.partyId, met: r.met } : null,
      due: ask !== null && day === run.park.deadline ? ROUNDS[run.park.round]!.partyId : null,
      opens: run.sealed && day === run.sealed.opensOn ? ROUNDS[run.sealed.round]!.partyId : null,
      lamps: run.lastDay && run.lastDay.walk.length && run.lastDay.on + 1 === day ? LAST_DAY_WORDS.walks : run.evenings?.find((e) => e.on + 1 === day)?.name,
    })
  }
  return out
}

// ---------------------------------------------------------------- better or worse, and why

export type WhyKind = 'cabins' | 'trains' | 'new' | 'again' | 'fed' | 'clear' | 'tower' | 'hungry' | 'works' | 'gone' | 'hurt' | 'calm' | 'star' | 'goodbye' | 'lamps' | GaveUp

export interface Why {
  /** Guests so far today less yesterday's by this hour; null on the first day, and until the morning has shown which way it goes. */
  readonly ahead: number | null
  /** The one pen that did most of it, and how. */
  readonly pen: number | null
  readonly kind: WhyKind | null
  readonly text: string
}

/** Whether today is better than yesterday by now, and the one thing that did most of it. */
export function whyToday(run: Run): Why {
  const was = run.past.at(-1)
  const { park, today } = run
  const t = ofDay(run.tick) + 1
  let top: { pen: number; kind: WhyKind; by: number } | null = null
  const put = (pen: number, kind: WhyKind, by: number): void => { if (Math.abs(by) >= 5 && (!top || Math.abs(by) > Math.abs(top.by))) top = { pen, kind, by } }
  const by = was && ofDay(run.tick) > GATE_FROM + 2 * RUN_CLOCK.hourTicks ? Math.round(today.guests - byNow(was, run.tick)) : 0
  const ahead = Math.abs(by) >= 5 ? by : null
  if (was) {
    for (const [pen, now] of today.pens) {
      const before = was.pens.get(pen)
      const mean = now.promised / t
      // One that was shut for a day is not new (zoo-1, day 7: "Bramble is new", of the first animal he had).
      if (!before || before.promised === 0) { put(pen, run.past.some((d) => (d.pens.get(pen)?.promised ?? 0) > 0) ? 'again' : 'new', mean); continue }
      const more = mean - before.promised / DAY_TICKS
      const kind: WhyKind | null = more > 0
        ? (now.tower ?? 0) > (before.tower ?? 0) ? 'tower' : now.stars === 3 && before.stars < 3 ? 'clear' : now.stars > before.stars ? 'fed' : before.promised < DAY_TICKS * mean * 0.9 ? 'new' : null
        : now.lack === 'bowl' && before.lack !== 'bowl' ? 'hungry' : now.lack === 'eye' && before.lack !== 'eye' ? 'works' : null
      if (kind) put(pen, kind, more)
    }
    for (const [pen, before] of was.pens) if (!today.pens.has(pen) && before.promised > 0) put(pen, 'gone', -before.promised / DAY_TICKS)
  }
  for (const s of sightsOf(park)) {
    const d = run.draw.get(s.pen)
    const p = today.pens.get(s.pen)
    if (!d || !p) continue
    const worst = worstOf(p.gaveUp)
    if (worst) put(s.pen, worst.why === 'full' && s.line ? (coasterById(run.park, s.pen) ? 'trains' : 'cabins') : worst.why, -s.guests * (1 - wordShare(d.word)))
  }
  const all = sightsOf(park).reduce((n, s) => n + s.guests, 0)
  // What is said of the last escape, against everything the zoo draws.
  const talk = talkNow(run) - 1
  if (run.talk && Math.abs(talk) > 0.01) put(run.talk.pen, talk < 0 ? 'hurt' : 'calm', talk * all)
  // The closing year's own reasons, each for the whole zoo.
  const tonight = eveningNow(run)
  if (tonight && (ahead ?? 0) >= 0) return { ahead, pen: tonight.pen, kind: 'lamps', text: WHY_LINE.lamps(tonight.name) }
  if (run.goodbye !== null && run.goodbye === run.move?.month) return { ahead, pen: null, kind: 'goodbye', text: WHY_LINE.goodbye('') }
  if (staysOn(run) < 1) return { ahead, pen: null, kind: null, text: LEAVING }
  for (const s of sightsOf(park)) if (fameOf(run, s.pen) > 1) put(s.pen, 'star', s.guests * (fameOf(run, s.pen) - 1))
  const found = top as { pen: number; kind: WhyKind; by: number } | null
  return { ahead, pen: found?.pen ?? null, kind: found?.kind ?? null, text: found ? found.kind === 'hurt' ? TALK_OF(run.talk!) : WHY_LINE[found.kind](found.kind === 'calm' ? run.talk!.name : nameOf(park, found.pen) || 'A pen', found.kind === 'far' ? wayTo(park, found.pen).length : undefined) : '' }
}

/** The advisor's line when the stars promise the ask and the walk keeps it from coming: null when it comes. */
export function shortOf(run: Run, more: More | null): string | null {
  const ask = askOf(run)
  const draws = Math.round(drawsOf(run.park))
  if (ask === null) return null
  if (draws >= ask) {
    // Twice in one game the pens promised 440, 434 and 436 came, and he said "That should do" to the last (played by hand, 2026-12-23).
    const by = expected(run), why = whyToday(run)
    // While they talk of the hurt it is known in the morning already: "That should do", and 719 of 1040 came (played by hand, 2026-12-23).
    if (run.talk && talkNow(run) < 0.99 && by < ask) return SHORT_TODAY(by, ask, TALK_OF(run.talk), ofDay(run.tick) >= GATE_TO)
    return ofDay(run.tick) > (GATE_FROM + GATE_TO) / 2 && by < ask ? SHORT_TODAY(by, ask, why.kind !== null && HOLDS_BACK.has(why.kind) ? why.text : '', ofDay(run.tick) >= GATE_TO) : null
  }
  if (more) return SHORT_DRAW(draws, ask, WOULD_BRING(animalName(more.species).toLowerCase(), Math.round(more.gain)))
  const far = sightsOf(run.park).map((s) => ({ s, lost: s.guests * (1 - wordShare(walkTo(run.park, s.pen))) })).sort((a, b) => b.lost - a.lost)[0]
  return SHORT_DRAW(draws, ask, far && far.lost >= 5 ? WHY_LINE.far(nameOf(run.park, far.s.pen), wayTo(run.park, far.s.pen).length) : '')
}

/** Of the day's reasons, those that keep people away. */
const HOLDS_BACK: ReadonlySet<WhyKind> = new Set(['cabins', 'trains', 'far', 'full', 'shut', 'hungry', 'works', 'gone', 'hurt'])

function worstOf(gaveUp: Readonly<Record<GaveUp, number>>): { why: GaveUp; n: number } | null {
  let out: { why: GaveUp; n: number } | null = null
  for (const why of ['far', 'full', 'shut'] as const) if (gaveUp[why] > (out?.n ?? 0)) out = { why, n: gaveUp[why] }
  return out
}

// ---------------------------------------------------------------- what is said by what is clicked

/** The picture beside what is said: a sign's own pennants, and the few a guest has besides. */
export type SaysIcon = 'ride' | 'paw' | 'tame' | 'wild' | 'dear' | 'path' | 'bowl' | 'eye' | 'view' | 'far' | 'full' | 'shut' | 'same' | 'heart' | 'flower' | 'out' | 'walk' | null
export interface Says {
  readonly icon: SaysIcon
  readonly text: string
}

/** What a guest thinks, in a few words. */
export function guestSays(run: Run, p: Party): Says {
  const { park } = run
  const name = (pen: number): string => nameIn(run, pen)
  const coaster = coasterById(park, p.ride ? p.ride.line : p.thought === 'rode' ? p.about ?? -1 : -1)
  if (coaster) {
    const r = readCoasters(park).get(coaster.id)!, W = COASTER_RIDER
    if (p.doing === 'wait') return { icon: 'ride', text: W.waits(coaster.name) }
    if (p.doing === 'ride') {
      const at = trainAt(r.run, coaster.trains, p.ride!.cabin, lineClock(run.tick)), by = at.stands ? undefined : r.answers.find((a) => at.s > a.from - 0.5 && at.s < a.to + 0.8)
      return { icon: 'ride', text: by ? W.by[p.id % W.by.length]!(by.name) : W.up[p.id % W.up.length]! }
    }
    if (coaster.zoo && p.id % 4 === 1) return { icon: 'ride', text: RIDER_SAYS.known(coaster.name) }
    const best = [...r.answers].sort((a, b) => b.worth - a.worth)[p.id % 3 === 2 ? 1 : 0] ?? r.answers[0]
    return { icon: 'ride', text: best && p.id % 5 !== 4 ? W.rode[best.does](best.name) : W.plain[p.id % W.plain.length]! }
  }
  const ride = p.ride ? lineById(park, p.ride.line) : undefined
  if (ride && (p.doing === 'wait' || p.doing === 'ride')) {
    if (p.doing === 'wait') return { icon: 'ride', text: p.ride!.tour ? RIDER_SAYS.waits(ride.name) : RIDER_SAYS.waitsTo(p.pen < 0 ? '' : name(p.pen)) }
    // What the cabin hangs over just now, by the animals' own names.
    const over = overNow(run, ride, p)
    return { icon: 'ride', text: over ? RIDER_SAYS.over[p.id % RIDER_SAYS.over.length]!(over) : RIDER_SAYS.up[p.id % RIDER_SAYS.up.length]! }
  }
  if (p.about !== undefined && (p.thought === 'rode' || p.thought === 'tame' || p.thought === 'wild' || p.thought === 'dear' || (p.thought === 'works' && rideById(park, p.about)))) {
    const r = readingOf(park, p.about), best = r?.best ? sightName(park, r.best) : ''
    switch (p.thought) {
      case 'rode': return { icon: 'ride', text: p.id % 4 === 1 && lineById(park, p.about)?.zoo ? RIDER_SAYS.known(lineById(park, p.about)!.name) : best ? RIDER_SAYS.rode[p.id % RIDER_SAYS.rode.length]!(best) : RIDER_SAYS.nothing }
      case 'works': return { icon: 'eye', text: RIDER_SAYS.works }
      default: return { icon: p.thought, text: RIDER_SAYS[p.thought] }
    }
  }
  const before = p.doing === 'rest' ? park.decor?.find((d) => d.id === p.seat) : undefined, cut = before && statueOf(park, before)
  if (cut?.moment) return { icon: 'flower', text: momentTold(cut.moment, cut.name, true) }
  if (before?.plate) return { icon: 'flower', text: PLATE.reads[p.id % PLATE.reads.length]!(before.plate) }
  if (p.doing === 'rest') return { icon: 'heart', text: RESTING }
  if (p.thought === 'pretty' && run.tick - p.thoughtAt < 60) {
    const piece = park.decor?.find((d) => d.id === p.piece), of = piece ? statueOf(park, piece) : null, what = p.pretty.at(-1)
    if (piece?.plate) return { icon: 'flower', text: PLATE.reads[p.id % PLATE.reads.length]!(piece.plate) }
    if (of) return { icon: 'flower', text: of.moment ? momentTold(of.moment, of.name, onTheSpot(piece!)) : STATUE_SAYS(of.name) }
    if (what && what !== 'statue') return { icon: 'flower', text: PRETTY_SAYS[what] }
  }
  if (p.doing === 'wait') return { icon: 'full', text: GUEST_SAYS.waiting(name(p.pen)) }
  if (p.doing === 'look') {
    const s = sightsIn(run).find((x) => x.pen === p.pen)
    const kind = penById(park, p.pen)?.species
    if (s?.lack === 'bowl') return { icon: 'bowl', text: GUEST_SAYS.hungry(name(p.pen)) }
    if (s?.lack === 'eye') return { icon: 'eye', text: GUEST_SAYS.works }
    const dressed = p.id % 2 ? cornerSays(cornersOf(park), p.at, cornerDay(run)) : null
    if (dressed) return { icon: 'flower', text: dressed }
    if (s && s.nth > 1 && kind) return { icon: 'same', text: GUEST_SAYS.same(animalName(kind).toLowerCase()) }
    return { icon: 'heart', text: GUEST_SAYS.lovely(name(p.pen)) }
  }
  if (p.pen < 0) {
    switch (p.thought) {
      case 'far': return { icon: 'far', text: GUEST_SAYS.far(name(p.came)) }
      case 'full': return { icon: 'full', text: GUEST_SAYS.full(name(p.came)) }
      case 'shut': return { icon: 'shut', text: GUEST_SAYS.shut(name(p.came)) }
      case 'scared': return { icon: 'out', text: GUEST_SAYS.scared }
      default: return { icon: 'walk', text: GUEST_SAYS.home(p.seen.length) }
    }
  }
  const dressed = p.doing === 'walk' && p.id % 2 ? cornerSays(cornersOf(park), p.at, cornerDay(run)) : null
  if (dressed) return { icon: 'flower', text: dressed }
  return p.pen === p.came && !p.answered ? { icon: 'walk', text: GUEST_SAYS.came(name(p.pen)) } : { icon: 'walk', text: GUEST_SAYS.next(name(p.pen)) }
}

/** The day, and whose guests they are: an area of the island offers its own (state.ts). */
const cornerDay = (run: Pick<Run, 'tick' | 'offers'>): { readonly day: number; readonly isle: boolean } => ({ day: Math.floor(run.tick / DAY_TICKS), isle: run.offers !== null })
/** The animal a rider's cabin is over or beside at this tick, by name; '' between them. */
function overNow(run: Run, line: FbLine, p: Party): string {
  const at = cabinAt(roundFor(run.park, line), line, p.ride!.cabin, lineClock(run.tick)), r = readLines(run.park).get(line.id)
  const near = r?.marks.filter((m): m is SightMark => m.mark === 'sight' && (m.thing.pen !== null || m.thing.heads !== undefined) && Math.abs(m.at - at.s) < 2.4).sort((a, b) => Math.abs(a.at - at.s) - Math.abs(b.at - at.s))[0]
  return near ? sightName(run.park, near) : ''
}

/** What would take more people where there was no room, as this zoo stands; '' where nothing would (day-1 saw them give up for days and never found what to do about it). */
function roomHelps(park: FbPark, id: number): string {
  const line = lineById(park, id), coaster = coasterById(park, id), pen = penById(park, id)
  if (line) return line.cabins < cabinsMost(line, ropeOf(park, line).long) ? ROOM_HELPS.cabins : ''
  if (coaster) return coaster.trains < trainsMost(runFor(coaster)!) ? ROOM_HELPS.trains : ''
  if (!pen || pen.tower || park.round < TOWER.round) return ''
  return towerCard({ ...park, cashM: 1e6 }, id).offer ? ROOM_HELPS.tower : ROOM_HELPS.towerLater
}
/** What a thought over a head means, and where it was had: `at`, in the park's metres. */
export function thoughtSays(run: Pick<Run, 'park'>, thought: Thought, at: { readonly x: number; readonly z: number }): string {
  const here = (cell: number): number => (cell < 0 ? Infinity : hypot2((xOf(cell) + 0.5) * CELL_WORLD_METRES - at.x, (yOf(cell) + 0.5) * CELL_WORLD_METRES - at.z))
  if (thought === 'works') {
    // Whose guests, at whose rail, and what would mend it (day-6, D252: "never found who said it or about what").
    const pen = [...run.park.pens].sort((a, b) => here(penEnds(a).front) - here(penEnds(b).front))[0], by = pen ? screenKind(run.park, pen.id) : null
    return pen ? POINTED.works(pen.name, by) : POINTED.thoughts.works
  }
  if (thought !== 'full') return POINTED.thoughts[thought]
  const near = [...run.park.pens.map((p) => ({ id: p.id, ride: false, d: here(penEnds(p).front) })), ...ridesOf(run.park).map((r) => ({ id: r.id, ride: true, d: Math.min(...r.stops.map((d) => here(d.door))) }))].sort((a, b) => a.d - b.d)[0]
  return near ? [near.ride ? POINTED.thoughts.fullRide : POINTED.thoughts.full, roomHelps(run.park, near.id)].filter(Boolean).join(' ') : POINTED.thoughts.full
}

export interface PenSaysView {
  /** Who stood at it today, and yesterday. */
  readonly count: string
  /** The one thing that holds it back, or that nothing does. */
  readonly held: Says
}

/** What a pen's card says of its day: who looked, and the one thing that keeps more away. */
export function penSays(run: Run, pen: number): PenSaysView | null {
  const { park, today } = run
  const s = sightsIn(run).find((x) => x.pen === pen)
  const now = today.pens.get(pen)
  const was = run.past.at(-1)?.pens.get(pen)
  const coming = ofDay(run.tick) >= GATE_FROM && ofDay(run.tick) < CLOSES ? run.parties.reduce((n, q) => n + (q.pen === pen && q.doing !== 'look' ? q.size : 0), 0) : null
  const count = PEN_SAYS.looked(now?.looked ?? 0, coming, was?.looked ?? null)
  const r = reading(park).pens.find((p) => p.pen.id === pen)
  const star = run.fame.get(pen)
  if (star && run.tick < star.from) return { count, held: { icon: 'shut', text: PEN_SAYS.filmed } }
  if (run.shut.has(pen)) return { count, held: { icon: 'shut', text: PEN_SAYS.shut } }
  if (r?.broken) return { count, held: r.kept ? r.seen ? { icon: 'shut', text: PEN_SAYS.down } : { icon: 'path', text: PEN_SAYS.downUnseen } : { icon: 'bowl', text: PEN_SAYS.downHungry } }
  if (r?.lack === 'path' || !s) return { count, held: { icon: 'path', text: PEN_SAYS.path } }
  if (s.lack === 'bowl') return { count, held: { icon: 'bowl', text: PEN_SAYS.bowl } }
  if (s.lack === 'eye') return { count, held: { icon: 'eye', text: PEN_SAYS.eye } }
  const worst = now ? worstOf(now.gaveUp) : null
  const d = run.draw.get(pen)
  if (worst && now && worst.n * 10 > now.looked) return { count, held: { icon: worst.why, text: [HELD_BY[worst.why](worst.n), worst.why === 'full' ? roomHelps(park, pen) : ''].filter(Boolean).join(' ') } }
  if (d && d.now < s.guests * wordShare(d.word) * 0.9) return { count, held: { icon: 'walk', text: PEN_SAYS.rising(Math.round(d.now), s.guests) } }
  if (s.nth === 1 && s.stars < 3 && park.round < STAR_ROUND.unspoilt) return { count, held: park.round < STAR_ROUND.kept ? { icon: 'heart', text: PEN_SAYS.nothingYet } : worksBy(park).get(pen)?.length ? { icon: 'eye', text: PEN_SAYS.worksYet } : { icon: 'heart', text: PEN_SAYS.clearYet } }
  if (s.nth > 1) return { count, held: { icon: 'same', text: PEN_SAYS.same(animalName(penById(park, pen)!.species).toLowerCase(), NOVELTY[Math.min(s.nth, NOVELTY.length) - 1]!) } }
  return { count, held: { icon: 'heart', text: PEN_SAYS.nothing } }
}

/** What a path cell says: how many came this way today, and where it leads; and the pen on it too far to walk to. */
export function pathSays(run: Run, cell: number): Says | null {
  const { park } = run
  if (!isPath(park.kind[cell]!)) return null
  const gate = gateOf(park)
  const home = stepsTo(park, gate)
  if (home[cell]! < 0) return null
  const leads = sightsIn(run).filter((s) => home[cell]! + stepsTo(park, s.front)[cell]! === home[s.front])
  const far = leads.map((s) => ({ s, n: run.today.pens.get(s.pen)?.gaveUp.far ?? 0 })).sort((a, b) => b.n - a.n)[0]
  if (far && far.n > 0) return { icon: 'far', text: PATH_SAYS.far(far.n, nameIn(run, far.s.pen)) }
  return { icon: 'walk', text: PATH_SAYS.passed(run.passed[cell]!, namesOf(leads.map((s) => nameIn(run, s.pen)))) }
}

/** What the gate says: who is in, and what sent people away today. */
export function gateSays(run: Run): Says {
  const inside = run.parties.reduce((n, p) => n + p.size, 0)
  let worst: { why: GaveUp; n: number } | null = null
  for (const why of ['far', 'full', 'shut'] as const) {
    let n = 0
    for (const p of run.today.pens.values()) n += p.gaveUp[why]
    if (n > (worst?.n ?? 0)) worst = { why, n }
  }
  return worst && worst.n * 20 > run.today.guests ? { icon: worst.why, text: HELD_BY[worst.why](worst.n) } : { icon: 'walk', text: ofDay(run.tick) >= CLOSES ? PATH_SAYS.closed : PATH_SAYS.gate(run.today.guests, inside) }
}

// ---------------------------------------------------------------- the closing year

export interface OfferView {
  readonly kind: Offer['kind'] | PartyKind | 'stone' | 'host'
  /** The animal its picture is of, or none. */
  readonly species: SpeciesId | null
  /** On the island: who asks, over what is said, and what it costs him, under it. */
  readonly from?: string
  readonly costs?: string
  readonly says: string
  /** Null once he has said it, where it can still be taken back. */
  readonly yes: string | null
  /** Asked before `yes` is done, where it cannot be undone. */
  readonly sure?: string
  readonly no: string
  /** It waits for an answer however long that takes: no time runs out under it (D339). */
  readonly patient?: true
  /** A third answer, where he may be asked again (R422). */
  readonly later?: string
}
/** Those who wait yet from months gone by, a small button each. */
export const waitsView = (run: Pick<Run, 'waiting' | 'park'>): readonly { readonly month: number; readonly says: string }[] =>
  (run.waiting ?? []).flatMap((o) => { const pen = penById(run.park, o.pen); return pen && (o.kind === 'buyer' || o.kind === 'company' || o.kind === 'sign' || o.kind === 'museum') ? [{ month: o.month, says: WAITS_YET[o.kind](pen.name, o.nth) }] : [] })
/** This month's offer as its card says it, or one of those that wait. */
export function offerView(run: Pick<Run, 'park' | 'offer'>, o: Offer | null = run.offer): OfferView | null {
  if (!o) return null
  const pen = penById(run.park, o.pen)
  if (!pen) return null
  if (o.taken !== undefined && (o.kind === 'sign' || o.kind === 'museum')) return { kind: o.kind, species: pen.species, says: GIFT_SAYS[o.kind].promised(pen.name), yes: null, no: GIFT_BACK }
  return { kind: o.kind, species: pen.species, ...(isPatient(o.kind) ? { patient: true as const } : {}), ...OFFER_SAYS[o.kind]({ who: pen.name, animal: animalName(pen.species).toLowerCase(), m: o.m, nth: o.nth }) }
}

/** Seconds a month's offer has to have been before him to be read. */
const OFFER_READ = 6
/** (Of those that end with the month, D339: the others wait.) The month is nearly out over an offer whose card has stood before him for only so many `seconds`, somebody else's post or his own building having been in its place (day-6, D267). */
export const offerUnread = (run: Pick<Run, 'offer' | 'tick'>, seconds: number): boolean =>
  run.offer !== null && run.offer.taken === undefined && !isPatient(run.offer.kind) && seconds < OFFER_READ && ofDay(run.tick) > OPEN_TICKS * 0.7 && ofDay(run.tick) < OPEN_TICKS

export interface ClosingView {
  /** Everything that goes with the player as the zoo stands. */
  readonly packing: Packing
  /** DinoTopia's animal, which can go straight into a crate; null once this month's has. */
  readonly sale: { readonly species: SpeciesId; readonly priceM: number; readonly affordable: boolean } | null
  /** The coasters that stand open: what it costs to take all of one along, and whether that is paid. */
  readonly ships: readonly { readonly id: number; readonly name: string; readonly priceM: number; readonly affordable: boolean; readonly paid: boolean }[]
  /** The other gondolas that stand open, by name: the cabins of one come along, and these stay (lineAct.ts crateOf). */
  readonly hang: readonly string[]
  readonly monthsLeft: number
  readonly lobby: { readonly priceM: number; readonly affordable: boolean } | null
  readonly canMove: boolean
  /** He would leave before the assistant has found an island, and wait for one with everything in crates. */
  readonly early: boolean
}
/** What the assistant says in the closing year while nothing presses: what comes along, and from the second month what could still be made for the crossing, a pen's look and a statue by turns; and when there is nothing left to make, that all is ready. */
export function packSays(run: Run): string {
  const p = packingOf(run.park), month = run.move?.month ?? 0
  if (month === 0) return CLOSING_LINE(p.gondola, p.drawings, p.shipped)
  const cared = attentionOrder(run.park).map((a) => p.animals.find((x) => x.pen === a.pen)!), statues = hasCome(run.park, 'statue')
  if (cared.every((a) => a.look && (a.casts.length || !statues))) return PACK_SAYS.ready
  // Down the list, a pair of months to each, so that nobody is named twice for the same thing (R328).
  const on = cared.slice(Math.floor((month - 1) / 2)), plain = on.find((a) => !a.look), bare = statues ? on.find((a) => !a.casts.length) : undefined
  const says = [bare && PACK_SAYS.statue(bare.name), plain && PACK_SAYS.plain(plain.name)]
  return says[(month + 1) % 2] ?? ''
}
export function closingView(run: Run): ClosingView | null {
  if (run.stage !== 'closing' || !run.move) return null
  const stage = stageOf(run.move)
  return {
    packing: packingOf(run.park),
    sale: run.park.sale ? { ...run.park.sale, affordable: cashOf(run) >= run.park.sale.priceM } : null,
    ships: (run.park.coasters ?? []).filter((c) => c.open !== undefined).map((c) => ({ id: c.id, name: c.name, priceM: shipM(c), affordable: cashOf(run) >= shipM(c), paid: isShipped(run.park, c) })),
    hang: ((all) => { const one = all.reduce<(typeof all)[number] | null>((a, b) => (!a || b.best > a.best ? b : a), null); return all.filter((l) => l !== one).map((l) => l.name) })((run.park.lines ?? []).filter((l) => l.open)),
    monthsLeft: monthsLeft(run.move),
    lobby: run.move.paid === null && stage === 'clock' ? { priceM: MOVE_CLOCK.lobbyM, affordable: cashOf(run) >= MOVE_CLOCK.lobbyM } : null,
    canMove: mayLeave(run.move),
    early: stage === 'clock',
  }
}

// ---------------------------------------------------------------- the THREAT needle

export interface ThreatView {
  /** The pen the next animal gets out of, all of them where two go together, and the line that names them. */
  readonly pen: number | null
  readonly pens: readonly number[]
  /** Who goes the same day after it, since a new electric fence holds the first try (R387); the line names them too. */
  readonly then: readonly number[]
  readonly says: string
  /** What the keeper says of it where nothing is wrong with it (R387), or null: it is hungry, or a ride has stirred it up, and the line says so. */
  readonly well: string | null
  /** It can go at any hour now: those who look over their fence (src/game/running/life.ts). */
  readonly soon: boolean
  /** It can come at any hour now, and something would still hold it: the same line, to be said aloud once (R332). */
  readonly warns: string | null
}
/** Ticks one that goes for its fence takes to get there: what comes of it is not said before it is seen. */
const SEEN_TICKS = 40
/** Which animal the needle means, `quiet` seconds of play after the last escape: the very one that would go (escapes.ts caseNow). Null before the first pen. */
export function threatView(run: Run, quiet: number): ThreatView | null {
  if (!run.park.pens.length) return null
  const next = caseNow(run)
  if (!next) return { pen: null, pens: [], then: [], says: THREAT_SAYS.none([]), well: null, soon: false, warns: null }
  const names = next.pens.map((id) => nameOf(run.park, id)), held = run.holds?.at(-1), then = thenNow(run)
  // The one whose fence held today, while nothing else is due: that is what he paid for.
  const kept = held && run.tick - held.tick >= SEEN_TICKS && Math.floor(held.tick / DAY_TICKS) === Math.floor(run.tick / DAY_TICKS) && penById(run.park, held.pen)
  // A fence that held before the first is out gives no rest: who is next is said at once.
  const soon = heldFirst(run), rest = !soon && threatNow(run, quiet) <= threatNow(run, Infinity) * 0.5, whole = restlessAll(run.park, next.pens)
  const why = whole === 'strong' && untried(run.park, next.pens, hasHeld(run)) !== null ? 'untried' : whole
  const fence = !rest && next.pens.length === 1 && why !== 'hungry' && penById(run.park, next.pens[0]!)?.fence === 'wire' && run.park.round >= STAR_ROUND.kept
  // Two that go together: a fence round either of them would change it.
  const two = !rest && next.pens.length > 1 && run.park.round >= STAR_ROUND.kept && next.pens.some((id) => penById(run.park, id)?.fence === 'wire')
  const line = THREAT_SAYS[rest ? 'rest' : why ?? 'both'](names) + (fence || (two && why !== 'hungry') ? THREAT_SAYS.fenced : '')
  const says = line + (then.length ? THREAT_THEN(then.map((id) => nameOf(run.park, id))) : '')
  if (kept && rest) {
    const after = next.pens.filter((id) => id !== kept.id)
    return { pen: kept.id, pens: [kept.id], then: after, says: HELD_TODAY(kept.name, clockText(hourAt(held.tick))) + (after.length ? THREAT_THEN(after.map((id) => nameOf(run.park, id))) : ''), well: wellOf(run.park, [kept.id], 'wanted'), soon: false, warns: null }
  }
  return {
    pen: next.pens[0]!, pens: next.pens, then, says: kept && soon ? `${HELD_AT(kept.name, clockText(hourAt(held.tick)))} ${says}` : says, well: wellOf(run.park, next.pens, 'wants'), soon: !rest,
    warns: !rest && run.park.round >= STAR_ROUND.kept && (fence || two || why === 'hungry') ? line + (why === 'hungry' ? '' : THREAT_SAYS.there) : null,
  }
}
/**
 * The keeper's word for these, where neither hunger nor a ride is why they go (R387): of one, whoever looks after it, in his own words, and of another of his in others (D304).
 * `before`: how many of his there are in the areas before this one, on the island (core/areas/carers.ts).
 */
export function wellOf(park: FbPark, pens: readonly number[], how: keyof typeof WELL, before = 0): string | null {
  if (pens.some((id) => ['hungry', 'stirred', 'cabins'].includes(restless(park, id)))) return null
  const p = penById(park, pens[0]!)
  if (pens.length !== 1 || !p) return WELL[how](pens.map((id) => nameOf(park, id)), carerOf(park, pens[0]!) ?? undefined)
  return wellSays(p.carer, before + (p.carer === undefined ? park.pens : park.pens.filter((q) => q.carer === p.carer)).indexOf(p), p.name, how)
}
/**
 * What the keeper has to say on this animal's card (R387): that it wants to see the other side while the dial names it and it can go at any hour, or that it
 * wanted to, for a day after it tried: held by its fence, or out and home again; not of somebody new in the pen of a lost one.
 * `last`: the last try's tick, the pen whose fence held it, and its day as the calendar says it.
 */
export const keeperOn = (p: FbPen, tick: number, soon: readonly number[], last: { readonly tick: number; readonly held: number | null; readonly day: string } | null): keyof typeof WELL | null =>
  (last && tick - last.tick < DAY_TICKS && (last.held === null ? p.had?.some((h) => h.what === 'out' && h.when === last.day) : last.held === p.id) ? 'wanted' : soon.includes(p.id) ? 'wants' : null)
/** The same in the zoo. */
export function keeperIn(run: Run, quiet: number, pen: number): string | null {
  const p = penById(run.park, pen), t = p && threatView(run, quiet), held = run.holds?.at(-1)
  const how = p && t ? keeperOn(p, run.tick, t.soon ? t.pens : [], run.met.length || held ? { tick: run.lastOver, held: held?.tick === run.lastOver ? held.pen : null, day: calledDay(run, Math.floor(run.lastOver / DAY_TICKS)) } : null) : null
  return how && wellOf(run.park, [pen], how)
}
/** Worked out once for each park and what it has met: the line is asked for at every frame it stands. */

// ---------------------------------------------------------------- an animal's card

/** What an animal is about in its pen: src/game/running/life.ts draws it. */
export type Doing = 'grazes' | 'prowls' | 'drinks' | 'eats' | 'rests' | 'scratches' | 'shows' | 'paces' | 'tramps' | 'gazes' | 'knows' | 'hails' | 'sleeps' | 'hides' | 'beside' | 'tries' | 'stung'

/** The animal of a clicked pen, as its card says it. */
export interface AnimalView {
  readonly pen: number
  readonly name: string
  readonly species: SpeciesId
  readonly coat: string | null
  /** He has painted it: it can have its own colours again. */
  readonly painted: boolean
  /** R301: its pen's own look; null as it came. */
  readonly look: PenLook | null
  /** R350: what it costs to have the walk to it wear the same, or what taking that back brings; null where no walk comes to it. */
  readonly walk: { readonly priceM: number; readonly affordable: boolean } | null
  readonly does: string
  readonly stars: 0 | 1 | 2 | 3
  readonly count: string
  readonly held: Says
  /** What one of those at its rail says now. */
  readonly quote: string | null
  readonly broken: boolean
  readonly mendsIn: number | null
  readonly mend: { readonly priceM: number; readonly affordable: boolean } | null
  readonly fence: { readonly priceM: number; readonly affordable: boolean; /** On the island: what it does to how safe the place is, and to who comes (day-3, D93). */ readonly safety?: { readonly good: boolean; readonly text: string } | null } | null
  /** It has the electric fence already. */
  readonly fenced: boolean
  /** How many tries that has stopped. */
  readonly stopped: number
  readonly tower: TowerCard
  readonly towerWanted: boolean
  /** Guests a day the tower on offer would bring. */
  readonly towerBrings: number
  /** The pen whose tower that one would take from. */
  readonly towerShares: string | null
  readonly moveM: number
  readonly sellM: number
  /** What its keeper says of it (R387), and on the island what else is true of it there; and what crating it up for another area costs. */
  readonly notes?: readonly { readonly text: string; readonly good: boolean | null }[]
  /** Which of the six looks after it, and what he says of it (R410). */
  /** `who` null: nobody yet, and it can be said; `of`: whoever could. */
  readonly carer?: { readonly who: number | null; readonly name: string; readonly text: string; readonly of: readonly number[] }
  readonly crateM?: number
  /** On the island: it runs loose on a range (R425), and has no pen to be spoken of. */
  readonly loose?: true
  /** The words of one more button of its pen, on the island alone (areas/areasGame.ts). */
  readonly hatch?: string
  /** Set down since the clock last moved: it can be turned, or taken back whole (R359), in the words of its buttons. */
  readonly justSet?: { readonly turns: boolean; readonly turn: string; readonly back: string; /** Why it costs something to take it back. */ readonly why?: string }
  /** What its electric fence brings back, taken down: on the island what it cost, in the zoo nothing but its cost a day. */
  readonly unfenceM?: number
  /** R376: what is not yet at its rail of shade, post, rack and pool, set there at once, for one who has furnished two others by hand; and the guests a day that brings. */
  readonly furnish: { readonly what: string; readonly priceM: number; readonly affordable: boolean; readonly guests: number } | null
}

interface Upgrade {
  readonly tower: TowerCard
  readonly brings: number
  readonly shares: string | null
}
const towersOf = new WeakMap<FbPark, Map<number, Upgrade>>()
/** `lit`: the zoo's, whose ground lights up for a tower with an animal in hand; the island's does not. */
/** What a pen's platform could be made into and what that brings, worked out once for each park: the card asks at every frame. */
function towerOf(park: FbPark, pen: number, lit: boolean): Upgrade {
  let known = towersOf.get(park)
  if (!known) towersOf.set(park, (known = new Map()))
  let out = known.get(pen)
  if (!out) {
    const rich = { ...park, cashM: 1e6 }, card = towerCard(rich, pen), built = card.offer ? act(rich, { type: 'tower', id: pen }) : null
    // A plain platform speaks of a tower only where some ground would make it one now, and says which.
    const tower = !lit || card.offer || penById(park, pen)?.tower ? card : { ...card, sees: towerNext(rich, pen) }
    known.set(pen, (out = { tower, brings: built?.ok ? Math.round(drawsOf(built.park) - drawsOf(park)) : 0, shares: built?.ok ? towerCard(built.park, pen).sharedWith : null }))
  }
  return out
}

const railsOf = new WeakMap<FbPark, Map<number, Omit<NonNullable<AnimalView['furnish']>, 'affordable'> | null>>()
/** `elsewhere`: the rails he has furnished in other areas of the island. */
function railOffer(park: FbPark, pen: number, cashM: number, elsewhere: number): AnimalView['furnish'] {
  let known = railsOf.get(park)
  if (!known) railsOf.set(park, (known = new Map()))
  const key = pen * (FURNISHED_BY_HAND + 1) + Math.min(elsewhere, FURNISHED_BY_HAND)
  let out = known.get(key)
  if (out === undefined) {
    const all = furnished(park) + elsewhere >= FURNISHED_BY_HAND ? atItsRail(park, pen) : null, set = all && act({ ...park, cashM: 1e6 }, all)
    out = all && set?.ok ? { what: listOf(FURNITURE_SAID.filter((k) => all.put.some((p) => p.kind === k)).map((k) => PIECE_NAME[k].toLowerCase())), priceM: set.priceM, guests: Math.round(drawsOf(set.park) - drawsOf(park)) } : null
    known.set(key, out)
  }
  return out && { ...out, affordable: out.priceM <= cashM }
}
/** The order he sets them in, and says them. */
const FURNITURE_SAID = ['shade', 'post', 'rack', 'pool'] as const
const listOf = (all: readonly string[]): string => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`)

/** An electric fence for a pen behind wire, once there are any. */
function fenceOffer(run: Run, p: FbPen): AnimalView['fence'] {
  const priceM = FB_FENCE.electric.priceM - FB_FENCE[p.fence].priceM
  return p.fence === 'wire' && run.park.round >= STAR_ROUND.kept ? { priceM, affordable: priceM <= cashOf(run) + 1e-9 } : null
}
/** One the THREAT dial has named, on its card: who it is, and the fence that is to be had for it or that it has. */
export function threatensView(run: Run, pen: number): (Pick<AnimalView, 'name' | 'species' | 'fence' | 'fenced'>) | null {
  const p = penById(run.park, pen)
  return p ? { name: p.name, species: p.species, fence: fenceOffer(run, p), fenced: p.fence !== 'wire' } : null
}

/** The walk to a pen in the pen's own look: its price, or less than nothing for one that has it. */
function walkOffer(park: FbPark, p: FbPen, cashM: number): AnimalView['walk'] {
  const { front } = penEnds(p)
  if (front < 0 || !isPath(park.kind[front]!)) return null
  const has = p.look?.walk, priceM = has ? -WALK.priceM * (has.day === park.day ? 1 : SCENERY_SELLS) : WALK.priceM
  return { priceM, affordable: priceM <= cashM }
}

/** `frame`: the screen's own reading of the park (its signs, mends and the advisor's need); `elsewhere`: rails furnished on ground that is not this park; `well`: what its keeper has to say of it (keeperIn). */
export function animalView(run: Run, pen: number, doing: { readonly what: Doing; readonly there: boolean; /** Whom it calls to. */ readonly to?: number } | null, frame: Pick<FbFrame, 'signs' | 'mends' | 'need'>, elsewhere = 0, well: string | null = null, here: readonly number[] = SIX): AnimalView | null {
  const p = penById(run.park, pen), says = penSays(run, pen)
  if (!p || !says) return null
  const cash = cashOf(run) + 1e-9
  const sign = frame.signs.find((s) => s.pen === pen), row = frame.mends.find((r) => r.pen === pen)
  const looking = run.parties.filter((q) => q.doing === 'look' && q.pen === pen)
  // One of them speaks for as long as he looks.
  const [first] = looking
  // Of a pen that lacks something they say so; else what they see it do.
  const lines = doing?.there && says.held.icon !== 'eye' ? RAIL_SAYS[doing.what] : []
  const quote = first ? (lines.length ? lines[first.id % lines.length]!(p.name) : guestSays(run, first).text) : null
  const { tower, brings, shares } = towerOf(run.park, pen, run.offers === null), other = doing?.to === undefined ? undefined : penById(run.park, doing.to)
  // On the island who sees whom is said with the eggs that come of it.
  const kin = run.offers !== null ? [] : (kinOf(run.park).get(pen) ?? []).slice(0, 2).map((id) => nameOf(run.park, id))
  return {
    pen, name: p.name, species: p.species, coat: p.coat ?? null, painted: p.coat !== bornCoat(p.genes), look: p.look ?? null, walk: walkOffer(run.park, p, cash), does: doing ? (other ? (doing.there ? KIN.calls : KIN.goes)(other.name) : (doing.there ? null : GOING_SAYS[doing.what]) ?? DOING_SAYS[doing.what]) : '', stars: sign?.stars ?? 0,
    count: CARD_WORDS.rail(looking.reduce((n, q) => n + q.size, 0), says.count), held: says.held, quote,
    broken: sign?.broken === true, mendsIn: row?.days ?? null, mend: row && row.need === null ? { priceM: row.priceM, affordable: row.priceM <= cash } : null,
    fence: fenceOffer(run, p),
    fenced: p.fence === 'electric', ...(p.fence === 'electric' ? { unfenceM: 0 } : {}), stopped: run.holds?.filter((h) => h.pen === p.id).length ?? 0,
    // The money is the clock's, which has run on since the park was last built in.
    tower: tower.offer ? { ...tower, offer: { ...tower.offer, affordable: tower.offer.priceM <= cash } } : tower, towerBrings: brings, towerShares: shares, towerWanted: frame.need.kind === 'tower' && frame.need.pen === pen,
    // One thing at a time: what he says of its fence stands in the notes already.
    // In the zoo from the morning on on which they asked; on the island from the first day.
    ...(here.length && (run.carers || run.offers) ? { carer: ((by) => ({ who: by ? p.carer! : null, name: by?.name ?? '', text: well || !by ? '' : by.text, of: here }))(carerSays(run, p)) } : {}),
    moveM: MOVE.priceM, sellM: FB_SPECIES[p.species].priceM * MOVE.sellShare, furnish: railOffer(run.park, pen, cash, elsewhere),
    ...(well || kin.length ? { notes: [...(kin.length ? [{ good: true, text: KIN.sees(namesOf(kin)) }] : []), ...(well ? [{ good: null, text: well }] : [])] } : {}),
  }
}

// ---------------------------------------------------------------- what is in hand, before the click

/** The cell the pointer would be on for the hand to stand where it does. */
const middleCell = (h: HandFrame): number => cellOf(xOf(h.corner) + (h.side >> 1), yOf(h.corner) + (h.side >> 1))

/** $M a day the zoo takes for each guest more: the gate, and the stalls after the looks a guest has (measured, tools/play/running.ts). */
const A_GUEST_M = 0.0155

export interface HandLine {
  readonly icon: 'bowl' | 'eye' | 'view' | 'same' | 'money' | 'walk' | 'heart' | 'flower' | 'ride' | 'paw' | null
  readonly text: string
  /** It would be better otherwise. */
  readonly bad: boolean
  /** Said whatever else there is to say, on a row of its own (twoRows.ts). */
  readonly own?: true
}

let lastCould: { readonly of: FbPark; readonly key: string; readonly pr: Preview } | null = null
/** What a click would do with money for it, worked out again only when the hand has gone elsewhere. */
function couldBe(rich: FbPark, held: Held, corner: number, turn: Turn): Preview {
  const key = `${JSON.stringify(held)}:${corner}:${turn}`
  if (lastCould?.of !== rich || lastCould.key !== key) lastCould = { of: rich, key, pr: preview(rich, heldAction(held, corner, turn)) }
  return lastCould.pr
}

/**
 * The lines beside what is in hand (R259): the click's price whole and what it brings a day, who feeds it, what is seen; or why the
 * place is refused. `anyWay`: the hand has tried every way round there (R312), so what it lacks no turn would give it. `golden`: the gold square is
 * on the plan, and can be spoken of (R407). `yard`: where another keepers' yard would feed it just here (yardSpot.ts), marked in blue.
 */
export function handSays(run: Run, park: FbPark, hand: HandFrame, anyWay = false, golden = true, yard: { readonly priceM: number } | null = null): HandLine[] {
  const { preview: pr, held } = hand
  const line = (icon: HandLine['icon'], text: string, bad = false): HandLine => ({ icon, text, bad })
  if (!pr.ok) {
    const r = pr.refusal
    // What it would do here is said before it can be paid for: he was saving for one, and could not compare (day-3, 2026-12-25).
    if (r.code === 'cash') {
      const rich = richOf(park), could = couldBe(rich, held, hand.corner, hand.turn), dear = line('money', TOO_DEAR(r.priceM, r.cashM), true)
      if (!could.ok || held.kind === 'stake') return [dear]
      const m = Math.round(drawsOf(could.after) - drawsOf(rich)) * A_GUEST_M
      return [dear, ...(m ? [line(null, HAND_SAYS.would(m), m < 0)] : []), ...handSays(run, rich, { ...hand, preview: could }, anyWay, golden, yard).slice(1)]
    }
    const why = ((anyWay ? REFUSED_ALL : {}) as Partial<Record<string, string>>)[r.code] ?? (REFUSED_WHY as Partial<Record<string, string>>)[r.code]
    if (!why) return [line(null, noSays(park, heldAction(held, hand.corner, hand.turn), r, purseOf(run)), true)]
    // Where the ground is what refuses it, what is in the way and the nearest ground that would not.
    const off = r.code === 'off-site' || r.code === 'parcel-closed', near = off || held.kind === 'stake' ? null : nearFit(park, held, middleCell(hand), anyWay ? TURNS : [hand.turn])
    const kin = held.kind === 'part' && held.part.type === 'pen' ? penById(park, park.owner[middleCell(hand)] ?? -1) : undefined, own = kin && held.kind === 'part' && held.part.type === 'pen' && kin.species === held.part.species ? ONE_A_PEN(kin.name) : null
    // On land that is for sale what it would lack there is said before the land is paid for (day-7, D314).
    return [line(null, own ?? blockedBy(park, r) ?? why, true), ...(yard && r.code === 'parcel-closed' ? [line('bowl', HAND_SAYS.yardThere(yard.priceM), true)] : []), ...(off || held.kind === 'stake' ? [] : [line(null, nearSays(park, held, near, golden))]
)]
  }
  if (held.kind === 'stake') return []
  const gain = Math.round(drawsOf(pr.after) - drawsOf(park))
  const out: HandLine[] = [line('money', gain ? `${HAND_SAYS.costs(pr.priceM)}, ${HAND_SAYS.brings(gain * A_GUEST_M)}` : HAND_SAYS.costs(pr.priceM), gain < 0)]
  const id = held.kind === 'moving' ? held.id : park.nextId
  const mine = pr.reading.pens.find((p) => p.pen.id === id)
  const names = (ids: readonly number[]): string => namesOf(ids.map((x) => nameOf(pr.after, x)))
  const spoilt = park.round >= STAR_ROUND.unspoilt ? viewsSpoiled(park, pr, held.kind === 'moving' ? held.id : null) : park.round >= STAR_ROUND.kept ? viewsLost(park, pr.after) : [], cut = cutBy(park, pr.after, pr.laid)
  // A pen where few could walk to it.
  const long = pr.stars !== null ? walkTo(pr.after, id) : 1
  if (mine) {
    // What another way round would give it, where the player holds it to this one.
    const best = anyWay ? null : bestWay(waysHere(park, held, middleCell(hand), (a, b) => drawsOf(b) - drawsOf(a)), hand.turn)
    if (park.round >= STAR_ROUND.kept) {
      const { reach } = FB_SPECIES[mine.pen.species], gold = golden && !mine.kept && held.kind === 'part' ? goodSpot(park, mine.pen.species) : null
      const across = mine.kept || best?.fed || gold?.fed ? null : acrossLane(park, mine.pen)
      // What is wrong and what mends it are one line.
      if (!mine.kept) out.push(line('bowl', best?.fed ? HAND_SAYS.turnFed : gold?.fed ? HAND_SAYS.toGold(gold.priceM, gold.clear) : litFor(park, held, TURNS).near.length ? (across ? HAND_SAYS.across(across) : mine.keeperSteps >= 0 ? HAND_SAYS.tooFar(mine.keeperSteps, reach) : HAND_SAYS.hungry) : YARD_FIRST(animalName(mine.pen.species).toLowerCase(), reach), true))
      if (!mine.kept && !best?.fed && yard) out.push(line('bowl', HAND_SAYS.yardHere(yard.priceM)))
    }
    if (long < 0.9) out.push(line('walk', LONG_WALK(1 - long, park.round >= GONDOLA.round), true))
    if (spoilt.length) out.push(line('eye', HAND_SAYS.spoils(names(spoilt)), true))
    out.push(...cutRows(cut))
    // From the first lanes on, though it is a star only from the third letter: by then three of a stranger's views were gone (day-2).
    if (park.round >= STAR_ROUND.kept && worksBy(pr.after).get(id)!.length) out.push(line('eye', best?.clear ? HAND_SAYS.turnClear : anyWay ? HAND_SAYS.worksAll : HAND_SAYS.works, true))
    if (mine.kept && park.round >= STAR_ROUND.kept) out.push(line('bowl', HAND_SAYS.fed))
    if (park.round >= STAR_ROUND.unspoilt && !mine.spoiledBy.length) out.push(line('view', HAND_SAYS.clear))
    if (held.kind === 'part' && mine.nth > 1) out.push(line('same', HAND_SAYS.again(animalName(mine.pen.species).toLowerCase(), NOVELTY[Math.min(mine.nth, NOVELTY.length) - 1]!), true))
    // Whoever buys a second for company is told where they have it of each other: each animal has a pen of its own.
    const kin = park.pens.filter((p) => p.species === mine.pen.species && p.id !== id), near = kin.length ? kinOf(pr.after).get(id) ?? [] : []
    if (near.length) out.push({ ...line('paw', KIN.near(names(near.slice(0, 2)))), own: true })
    else if (kin.length) out.push(line('paw', KIN.far(kin[0]!.name)))
  } else {
    const reach = pr.feeds.length ? null : reachOfHeld(park, hand)
    if (pr.feeds.length) out.push(line('bowl', HAND_SAYS.feeds(names(pr.feeds))))
    else if (reach) out.push(line('bowl', yardSays(reach), reach.misses !== null))
    if (spoilt.length) out.push(line('eye', HAND_SAYS.spoils(names(spoilt)), true))
    out.push(...cutRows(cut))
  }
  const tower = mine ? towerHere(park, hand) ?? towerThere(park, held, anyWay ? TURNS : [hand.turn]) : null
  if (tower) out.push(line('heart', tower))
  return out
}

/** The standing pens whose view is crossed out on the ground now, of these: the one clicked, and the one the advisor speaks of. */
export const crossedOut = (park: FbPark, ...pens: readonly (number | null)[]): number[] =>
  park.round < STAR_ROUND.unspoilt ? [] : [...new Set(pens.flatMap((p) => p ?? []))].filter((id) => (reading(park).pens.find((p) => p.pen.id === id)?.spoiledBy.length ?? 0) > 0)
