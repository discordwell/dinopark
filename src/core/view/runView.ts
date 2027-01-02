/**
 * The running zoo as its screen reads it (R245 to R247), pure: the ask and how the day stands against it, the days on
 * the calendar, whether today is ahead of yesterday and what did it, and what a guest, a pen or a path says when it is
 * clicked. The words are runWords.ts's; the screen is src/game/running.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { statueOf } from '../frontback/pieces.ts'
import { PIECE_NAME, PLATE, PRETTY_SAYS, RESTING, SCREENS_OF } from './gardenWords.ts'
import { momentTold } from './momentWords.ts'
import { onTheSpot } from '../frontback/moments.ts'
import { BRIDGE, FB_FENCE, FB_SPECIES, MOVE, NEAR_MISS, NOVELTY, ROUNDS, TOWER, TUNNELS, type PartyId } from '../data/frontBack.ts'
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
import { TURNS, cellOf, isPath, linesHere, openTo, penById, penEnds, xOf, yOf, type FbPark, type FbPen, type PenLook, type Turn } from '../frontback/park.ts'
import { bestWay } from '../frontback/facing.ts'
import { preview, reading, type Preview } from '../frontback/hand.ts'
import { mayLeave, monthsLeft, stageOf } from '../frontback/move.ts'
import { drawingM, drawingOf, isShipped, shipM } from '../frontback/coasterAct.ts'
import { packingOf, type Packing } from '../frontback/packing.ts'
import { MONTH_TICKS, dateOf, months, monthsAt, ofMonth } from '../running/clock.ts'
import { eveningNow } from '../running/evening.ts'
import { LAST_DAY_WORDS } from './lastDayView.ts'
import { drawNow, fameOf, pull, staysOn, talkNow } from '../running/guests.ts'
import { nextNow, wireEnough } from '../running/escapes.ts'
import { COMFORTS, missingAt } from '../running/further.ts'
import { disturbedAt, restless } from '../running/unrest.ts'
import { leftOf } from '../running/weight.ts'
import { UNREST } from '../data/breaks.ts'
import { billsOf } from '../running/keepers.ts'
import { askOf } from '../running/rounds.ts'
import { tunnelsHide, type TunnelsHide } from '../frontback/serves.ts'
import { FAR_WALK, drawsOf, gateOf, sightsIn, sightsOf, stepsTo, walkTo, wordShare } from '../running/sights.ts'
import { cabinsMost, elsewhere, lineById, readLines, ropeOf } from '../frontback/line.ts'
import { rideRead } from '../running/ride.ts'
import { hypot2 } from '../geom/exactMath.ts'
import { runFor, trainAt, trainsMost } from '../frontback/coaster.ts'
import { coasterById, isStirred, readCoasters } from '../frontback/coasterRead.ts'
import { readingOf, rideById, ridesOf } from '../frontback/rides.ts'
import { COASTER_RIDER } from './coasterWords.ts'
import type { SightMark } from '../frontback/rideSight.ts'
import { crateOf } from '../frontback/lineAct.ts'
import { cabinAt, roundFor } from '../frontback/cabins.ts'
import type { FbLine } from '../frontback/park.ts'
import { FB_BUILDING } from '../data/frontBack.ts'
import { waysIn } from './layWay.ts'
import { zooRound, type RoundOffer } from './wayPlates.ts'
import { roundSides, type RoundSides } from '../frontback/ways.ts'
import { reachOfHeld, yardSays } from './yardReach.ts'
import { sightName } from './lineView.ts'
import { RIDER_SAYS } from './lineWords.ts'
import { noSays, purseOf } from './noWords.ts'
import { isPatient } from '../running/offers.ts'
import { cashOf, type DayTally, type GaveUp, type Offer, type Party, type Run, type Thought } from '../running/state.ts'
import type { Need } from '../frontback/players.ts'
import { STAR_ROUND, hasKeepers, mindsWorks } from '../frontback/rules.ts'
import { guestsOf, type Next } from './whyGuests.ts'
import { betweenFor, screenKind, type Between as Screens } from '../frontback/screen.ts'
import { SIX, carerOf } from '../running/carers.ts'
import { carerSays } from './carerWords.ts'
import { GUARDS_NEED, OUT_WAS, asHead } from './outWords.ts'
import { litFor, richOf, waysHere } from './bestTurn.ts'
import { farEnds, goodSpot, moveSpot } from './goodSpot.ts'
import { viewsLost, worksBy } from '../frontback/laneOff.ts'
import { cutBy, cutRows } from './cutSays.ts'
import { nearFit, nearSays } from './nearFit.ts'
import { handNo, partNo } from './refusals.ts'
import { emptyOf } from '../frontback/left.ts'
import { towerHere, towerNext, towerThere } from './towerSays.ts'
import { KEEPERS_AT, fedSays, type Fed } from './fedSays.ts'
import { wayOut, type Way } from './penReason.ts'
import { THREAT_WORDS, fenceLater, isAbout, putsOff, stationWay, type ThreatRow, stormIn, type StormRow } from './threatRows.ts'
import { heldAction, towerCard, viewsSpoiled, type FbFrame, type HandFrame, type Held, type TowerCard } from './fbView.ts'
import { FITS_TURNED, PART_NAME, animalName } from './fbWords.ts'
import { NOW_GONE, VISIT_LACKS, MANEATER_DANGER, MANEATER_TAG, BILL_NEXT, TALK_OF, CARD_WORDS, CLOSING_LINE, DOING_SAYS, GIFT_BACK, GIFT_SAYS, GUEST_SAYS, HAND_SAYS, HELD_BY, LEAVING, LONG_WALK, ONE_A_PEN, OFFER_SAYS, PACK_READY, PATH_SAYS, PEN_SAYS, POINTED, RAIL_SAYS, ROOM_HELPS, SHORT_DRAW, SHORT_COMES, THREAT_ALOUD, TOO_DEAR, WHY_LINE, WOULD_BRING, namesOf } from './runWords.ts'

/** What an animal is called on its sign; the herd by its kind. */
export const nameOf = (park: FbPark, pen: number): string => penById(park, pen)?.name ?? rideById(park, pen)?.name ?? (park.herd?.id === pen ? 'The mammoths' : '')

/** The same of whatever a run's guests come for: the island's ranges and rides have no name of their own. */
const nameIn = (run: Pick<Run, 'park' | 'offers'>, pen: number): string => run.offers?.sights.find((s) => s.pen === pen)?.name ?? nameOf(run.park, pen)

// ---------------------------------------------------------------- the ask, and the month against it

/** Guests a month the stars promise once word has got round, with what people say of the zoo just now. */
const promised = (run: Run): number => sightsOf(run.park).reduce((n, s) => n + s.guests * wordShare(run.draw.get(s.pen)?.word ?? 1) * fameOf(run, s.pen), 0) * pull(run)
/** How many a month will come if the park goes on drawing as it does now: while the draw still climbs to what the stars promise it is counted halfway there. */
export const expected = (run: Run): number => Math.round((drawNow(run) + promised(run)) * 0.5)
/** The draw has climbed to it, or fallen to it. */
const settledDraw = (run: Run): boolean => Math.abs(drawNow(run) - promised(run)) <= promised(run) * 0.05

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
  return { party: ROUNDS[run.park.round]!.partyId, counted: run.came, ask, expected: shut ? run.came : expected(run), byDay: run.park.deadline, late: run.park.late, bridged: run.park.bridged }
}

/** One sum the clock takes by itself (R327): what for, and $M; those of the bills by the month. */
export interface BillRow { readonly what: string; readonly why: string | null; readonly m: number }
/** Every sum the clock takes without a click: what a month costs, what was lent for an ask, the fee of a month late. */
export function billRows(run: Run): BillRow[] {
  const { keepersM, fencesM, ridesM } = billsOf(run.park), out: BillRow[] = []
  if (keepersM + ridesM > 0) out.push({ what: BILL_NEXT.is(keepersM > 0, ridesM > 0), why: BILL_NEXT.why, m: keepersM + ridesM })
  if (fencesM > 0) out.push({ what: BILL_NEXT.fences, why: BILL_NEXT.fencesWhy, m: fencesM })
  if (askOf(run) === null) return out
  if (run.park.bridged) out.push({ what: BILL_NEXT.loan(run.park.deadline), why: null, m: BRIDGE.loanM })
  if (run.park.late) out.push({ what: BILL_NEXT.late, why: null, m: NEAR_MISS.feeM })
  return out
}

/** What lies between two asks (R308): a letter not opened yet and the month it opens itself in, or no letter at all and the zoo's best month so far. Null while a party asks, and for the while after one was met. */
export type Between = { readonly kind: 'sealed'; readonly party: PartyId; readonly opensOn: number } | { readonly kind: 'none'; readonly best: number } | { readonly kind: 'news' }
export function betweenAsks(run: Run): Between | null {
  // The Ministry's letter, opened, till its notice has been read (runGame.ts closingShown).
  if (run.stage === 'closing') return { kind: 'news' }
  if (run.stage !== 'rounds' || run.park.over) return null
  if (run.sealed) return { kind: 'sealed', party: ROUNDS[run.sealed.round]!.partyId, opensOn: opensIn(run.sealed) }
  return run.letterAt !== null && (run.quiet ?? 0) > 0 ? { kind: 'none', best: Math.max(run.today.guests, run.park.best?.guests ?? 0) } : null
}
/** The month a letter opens itself in, from 1. */
const opensIn = ({ opensAt }: { readonly opensAt: number }): number => monthsAt(opensAt) + 1

/** One month on the calendar: gone, this one, or to come. */
export interface CalendarDay {
  /** Which month, from 1. */
  readonly day: number
  /** Its guests: counted for a month gone, of the last 1,080 ticks for this one, null for one to come. */
  readonly guests: number | null
  /** How many a month will come if the park goes on as it is. */
  readonly expected: number | null
  /** The party stamped on it, and how. */
  readonly stamp: { readonly party: string; readonly met: boolean } | null
  /** The ask falls due at this month's end. */
  readonly due: string | null
  /** The letter that lies there opens itself in it. */
  readonly opens: PartyId | null
  /** A night by lamplight is on, or was: whose. */
  readonly lamps?: string | undefined
  /** On the island: somebody has asked for this day, and what for; `given` once he has said yes (R378). */
  readonly asked?: { readonly says: string; readonly given: boolean } | undefined
}

/** The months the calendar shows: a few behind, this one, and on to the date asked for. */
export function calendarOf(run: Run, behind = 3, ahead = 3): CalendarDay[] {
  const today = run.park.day + 1
  const ask = askOf(run)
  const days = behind + ahead + 1, opens = run.sealed && opensIn(run.sealed)
  // The date asked for, or the month a letter opens itself in, is always on it, with the last one: the months behind give way.
  const till = ask !== null ? run.park.deadline : opens ?? today
  const from = Math.max(1, till > today + ahead ? Math.min(today - 1, till - days + 1) : today - behind)
  const out: CalendarDay[] = []
  for (let day = from; day < from + days; day++) {
    const past = run.past.find((d) => d.day === day)
    const r = run.park.record.find((x) => x.day === day)
    out.push({
      day,
      guests: day === today ? run.came : past ? past.guests : null,
      expected: day === today ? expected(run) : null,
      stamp: r ? { party: ROUNDS[r.round]!.partyId, met: r.met } : null,
      due: ask !== null && day === run.park.deadline ? ROUNDS[run.park.round]!.partyId : null,
      opens: run.sealed && day === opens ? ROUNDS[run.sealed.round]!.partyId : null,
      lamps: run.lastDay && run.lastDay.walk.length && run.lastDay.on + 1 === day ? LAST_DAY_WORDS.walks : run.evenings?.find((e) => e.on + 1 === day)?.name,
    })
  }
  return out
}

// ---------------------------------------------------------------- better or worse, and why

export type WhyKind = 'cabins' | 'trains' | 'new' | 'again' | 'fed' | 'clear' | 'tower' | 'hungry' | 'works' | 'gone' | 'hurt' | 'calm' | 'led' | 'star' | 'goodbye' | 'lamps' | GaveUp

export interface Why {
  /** Guests of the last 1,080 ticks less those of the month before this one; null in the first month. */
  readonly ahead: number | null
  /** The one pen that did most of it, and how. */
  readonly pen: number | null
  readonly kind: WhyKind | null
  readonly text: string
  /** The dead weigh on them: how much of that is left, 0 to 1 (weight.ts), a bar that runs down. The owner, 2026-12-27: "like a hefty moodlet that will tank your guest numbers until it slowly resolves". */
  readonly left?: number
}

/** One that is not in the park any more, by its name: "A pen is gone" said of Daisy, who had been sold that morning (2026-12-28). '' where nothing knows it. */
const goneName = ({ park, gone, events }: Run, id: number): string =>
  emptyOf(park, id)?.name ?? gone?.find((g) => g.pen === id)?.name ?? park.sold?.map((s) => s.pen ?? s.line ?? s.coaster).find((x) => x?.id === id)?.name
  ?? events.flatMap((e) => (e.kind === 'back' ? e.result.animals : [])).findLast((a) => a.pen === id)?.name ?? ''

/** What guests came for by its name, whether or not it is there yet. */
export const nameOrGone = (run: Run, id: number): string => run.offers?.sights.find((s) => s.pen === id)?.name || nameOf(run.park, id) || goneName(run, id) || NOW_GONE

/** Whether more come than in the last month, and the one thing that did most of it. */
export function whyToday(run: Run): Why {
  const was = run.past.at(-1)
  const { park, today } = run
  const t = ofMonth(run.tick) + 1
  let top: { pen: number; kind: WhyKind; by: number } | null = null
  const put = (pen: number, kind: WhyKind, by: number): void => { if (Math.abs(by) >= 5 && (!top || Math.abs(by) > Math.abs(top.by))) top = { pen, kind, by } }
  const by = was ? run.came - was.counted : 0
  const ahead = Math.abs(by) >= 5 ? by : null
  if (was) {
    for (const [pen, now] of today.pens) {
      const before = was.pens.get(pen)
      const mean = now.promised / t
      // One that was shut for a day is not new (zoo-1, day 7: "Bramble is new", of the first animal he had).
      if (!before || before.promised === 0) { put(pen, run.past.some((d) => (d.pens.get(pen)?.promised ?? 0) > 0) ? 'again' : 'new', mean); continue }
      const more = mean - before.promised / MONTH_TICKS
      const kind: WhyKind | null = more > 0
        ? (now.tower ?? 0) > (before.tower ?? 0) ? 'tower' : now.stars === 3 && before.stars < 3 ? 'clear' : now.stars > before.stars ? 'fed' : before.promised < MONTH_TICKS * mean * 0.9 ? 'new' : null
        : now.lack === 'bowl' && before.lack !== 'bowl' ? 'hungry' : now.lack === 'eye' && before.lack !== 'eye' ? 'works' : null
      if (kind) put(pen, kind, more)
    }
    for (const [pen, before] of was.pens) if (!today.pens.has(pen) && before.promised > 0) put(pen, 'gone', -before.promised / MONTH_TICKS)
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
  // While the dead weigh on them that is what is said, whatever else there is.
  if (run.talk?.hurt && talk < -0.005) return { ahead, pen: run.talk.pen, kind: 'hurt', text: TALK_OF(run.talk, -talk), left: leftOf(run.talk, run.tick) }
  if (run.talk && Math.abs(talk) > 0.01) put(run.talk.pen, talk < 0 ? 'hurt' : run.talk.led ? 'led' : 'calm', talk * all)
  // The closing year's own reasons, each for the whole zoo.
  const tonight = eveningNow(run)
  if (tonight && (ahead ?? 0) >= 0) return { ahead, pen: tonight.pen, kind: 'lamps', text: '' }
  if (run.goodbye !== null && run.goodbye === run.move?.month) return { ahead, pen: null, kind: 'goodbye', text: '' }
  if (staysOn(run) < 1) return { ahead, pen: null, kind: null, text: LEAVING }
  for (const s of sightsOf(park)) if (fameOf(run, s.pen) > 1) put(s.pen, 'star', s.guests * (fameOf(run, s.pen) - 1))
  const found = top as { pen: number; kind: WhyKind; by: number } | null
  return { ahead, pen: found?.pen ?? null, kind: found?.kind ?? null, text: found ? found.kind === 'hurt' ? TALK_OF(run.talk!, -talk) : holdsBack(found.kind) ? WHY_LINE[found.kind](nameOf(park, found.pen) || goneName(run, found.pen) || 'A pen') : '' : '' }
}

/** The advisor's line when the stars promise the ask and the walk keeps it from coming: null when it comes. */
export function shortOf(run: Run, more: Next | null): string | null {
  const ask = askOf(run)
  const draws = Math.round(drawsOf(run.park))
  if (ask === null) return null
  if (draws >= ask) {
    // Twice in one game the pens promised 440, 434 and 436 came, and he said "That should do" to the last (played by hand, 2026-12-23).
    const by = expected(run), why = whyToday(run)
    // While they talk of the hurt it is known at once: "That should do", and 719 of 1040 came (played by hand, 2026-12-23).
    if (run.talk && talkNow(run) < 0.99 && by < ask) return SHORT_COMES(TALK_OF(run.talk, 1 - talkNow(run)))
    return settledDraw(run) && by < ask ? SHORT_COMES(holdsBack(why.kind) ? why.text : '') : null
  }
  if (more) return SHORT_DRAW(draws, ask, WOULD_BRING(animalName(more.species).toLowerCase(), Math.round(more.guests)))
  const far = sightsOf(run.park).map((s) => ({ s, lost: s.guests * (1 - wordShare(walkTo(run.park, s.pen))) })).sort((a, b) => b.lost - a.lost)[0]
  return SHORT_DRAW(draws, ask, far && far.lost >= 5 ? WHY_LINE.far(nameOf(run.park, far.s.pen)) : '')
}

/** Of the day's reasons, those that keep people away. */
export type HoldsBack = (typeof KEEP_AWAY)[number]
const KEEP_AWAY = ['cabins', 'trains', 'far', 'full', 'shut', 'hungry', 'works', 'gone', 'hurt'] as const satisfies readonly WhyKind[]
const holdsBack = (k: WhyKind | null): k is HoldsBack => k !== null && KEEP_AWAY.some((x) => x === k)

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
    if (p.doing === 'wait') return { icon: 'ride', text: RIDER_SAYS.waits(coaster.name) }
    if (p.doing === 'ride') {
      const at = trainAt(r.run, coaster.trains, p.ride!.cabin, run.tick), by = at.stands ? undefined : r.answers.find((a) => at.s > a.from - 0.5 && at.s < a.to + 0.8)
      return { icon: 'ride', text: by ? W.by(by.name) : W.up }
    }
    const best = [...r.answers].sort((a, b) => b.worth - a.worth)[p.id % 3 === 2 ? 1 : 0] ?? r.answers[0]
    return { icon: 'ride', text: best && p.id % 3 ? RIDER_SAYS.rode(best.name) : W.rode }
  }
  const ride = p.ride ? linesHere(park).find((l) => l.id === p.ride!.line) : undefined
  if (ride && (p.doing === 'wait' || p.doing === 'ride')) {
    if (p.doing === 'wait') return { icon: 'ride', text: p.ride!.tour || ride.posts.some((q) => elsewhere(q)) ? RIDER_SAYS.waits(ride.name) : p.pen < 0 ? RIDER_SAYS.tired : GUEST_SAYS.next(name(p.pen)) }
    // What the cabin hangs over just now, by the animals' own names.
    const over = overNow(run, ride, p)
    return { icon: 'ride', text: over ? GUEST_SAYS.lovely(over) : RIDER_SAYS.up }
  }
  if (p.about !== undefined && (p.thought === 'rode' || p.thought === 'tame' || p.thought === 'wild' || p.thought === 'dear' || (p.thought === 'works' && rideById(park, p.about)))) {
    const r = rideRead(run, p.about), best = r?.best ? sightName(park, r.best) : ''
    switch (p.thought) {
      case 'rode': return { icon: 'ride', text: best ? RIDER_SAYS.rode(best) : RIDER_SAYS.nothing }
      case 'works': return { icon: 'eye', text: RIDER_SAYS.works }
      default: return { icon: p.thought, text: RIDER_SAYS[p.thought] }
    }
  }
  const before = p.doing === 'rest' ? park.decor?.find((d) => d.id === p.seat) : undefined, cut = before && statueOf(park, before)
  if (cut?.moment) return { icon: 'flower', text: momentTold(cut.moment, cut.name, true) ?? GUEST_SAYS.lovely(cut.name) }
  if (before?.plate) return { icon: 'flower', text: PLATE.reads(before.plate) }
  if (p.doing === 'rest') return { icon: 'heart', text: RESTING }
  if (p.thought === 'pretty' && run.tick - p.thoughtAt < 60) {
    const piece = park.decor?.find((d) => d.id === p.piece), of = piece ? statueOf(park, piece) : null, what = p.pretty.at(-1)
    if (piece?.plate) return { icon: 'flower', text: PLATE.reads(piece.plate) }
    if (of) return { icon: 'flower', text: (of.moment && momentTold(of.moment, of.name, onTheSpot(piece!))) ?? GUEST_SAYS.lovely(of.name) }
    const says = what && PRETTY_SAYS[what]
    if (says) return { icon: 'flower', text: says }
  }
  if (p.doing === 'wait') return { icon: 'full', text: GUEST_SAYS.waiting(name(p.pen)) }
  if (p.doing === 'look') {
    const s = sightsIn(run).find((x) => x.pen === p.pen)
    const kind = penById(park, p.pen)?.species
    if (s?.lack === 'bowl') return { icon: 'bowl', text: GUEST_SAYS.hungry(name(p.pen)) }
    if (s?.lack === 'eye') return { icon: 'eye', text: GUEST_SAYS.works }
    if (s && s.nth > 1 && kind && !p.thrill) return { icon: 'same', text: GUEST_SAYS.same(animalName(kind).toLowerCase()) }
    return { icon: 'heart', text: GUEST_SAYS.lovely(name(p.pen)) }
  }
  if (p.pen < 0) {
    switch (p.thought) {
      case 'far': return { icon: 'far', text: GUEST_SAYS.far(name(p.came)) }
      case 'full': return { icon: 'full', text: GUEST_SAYS.full(name(p.came)) }
      case 'shut': return { icon: 'shut', text: GUEST_SAYS.shut(name(p.came)) }
      case 'scared': return { icon: 'out', text: GUEST_SAYS.scared }
      default: return { icon: 'walk', text: GUEST_SAYS.home }
    }
  }
  return p.pen === p.came && !p.answered ? { icon: 'walk', text: (p.thrill ? GUEST_SAYS.thrill : GUEST_SAYS.came)(name(p.pen)) } : { icon: 'walk', text: GUEST_SAYS.next(name(p.pen)) }
}

/** The animal a rider's cabin is over or beside at this tick, by name; '' between them. */
function overNow(run: Run, line: FbLine, p: Party): string {
  const at = cabinAt(roundFor(run.park, line), line, p.ride!.cabin, run.tick), r = rideRead(run, line.id)
  const near = r?.marks.filter((m): m is SightMark => m.mark === 'sight' && (m.thing.pen !== null || m.thing.heads !== undefined) && Math.abs(m.at - at.s) < 2.4).sort((a, b) => Math.abs(a.at - at.s) - Math.abs(b.at - at.s))[0]
  return near ? sightName(run.park, near) : ''
}

/** What would take more people where there was no room, as this zoo stands; '' where nothing would (day-1 saw them give up for days and never found what to do about it). */
export function roomHelps(park: FbPark, id: number): string {
  const line = lineById(park, id), coaster = coasterById(park, id), pen = penById(park, id)
  if (line) return line.cabins < cabinsMost(line, ropeOf(park, line).long) ? ROOM_HELPS.cabins : ''
  if (coaster) return coaster.trains < trainsMost(runFor(coaster)!) ? ROOM_HELPS.trains : ''
  if (!pen || pen.tower || openTo(park) < TOWER.round) return ''
  return towerCard({ ...park, cashM: 1e6 }, id).offer ? ROOM_HELPS.tower : ''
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

/** `hides`: what would hide the works from its guests. `does`: which of its card's own buttons a press on the line stands for, where one of them is what helps; `planes`: larger planes, under Buildings. */
export type HeldBack = Says & { /** What it may say in a moment, once that is worked out: its place is kept for that from the first picture on, or the buttons under it would jump (2026-12-31). */ readonly room?: string; /** It is so, and nothing is to be done about it: no trouble, and no reason for a star that is missing. */ readonly note?: true; /** What put between hides them, laid whole by a press. */ readonly hides?: Pick<Screens, 'kind' | 'n' | 'priceM'> & { readonly affordable: boolean }; /** The tunnels that take them out of sight, laid by a press: to which pens and houses. */ readonly digs?: TunnelsHide & { readonly affordable: boolean }; /** `sees`: nothing takes the staff areas out of its guests' sight, and a press shows which they are. */ readonly does?: 'fence' | 'sell' | 'crate' | 'move' | 'planes' | 'rooms' | 'tower' | 'sees' | 'gondola'; /** It is told to move, which `plain` leaves out where a move would not spare it that (areas/moveHelps.ts). */ readonly moves?: { readonly spares: 'works' | 'loud' | 'walk'; readonly plain: string } }
export interface PenSaysView {
  /** Guests a month who come for it: the number the handbook has for its kind at so many stars. */
  readonly guests: number
  readonly fed: Fed
  /** The one thing besides that holds it back; no words where nothing does. */
  readonly held: HeldBack
  /** Another of its kind stands here already: so it is, nothing is wrong with this pen, and nobody can do anything about it there. */
  readonly same?: string
  /** What keeps some of them away where nothing is to be done about it there. */
  readonly note?: string
}

/** Nothing keeps anybody away. */
export const FINE: Says = { icon: null, text: '' }

/** Of a pen whose guests see staff areas: that, and what helps: a row of hedge, else tunnels and their price; other ground for it only where neither can be. */
export function worksSays(park: FbPark, pen: number, cashM: number, moves = true): HeldBack {
  const by = betweenFor(park, pen), digs = by ? null : tunnelsHide(park, pen)
  return { icon: 'eye', text: PEN_SAYS.eye(by && { says: SCREENS_OF(by.kind, by.n), priceM: by.priceM }, digs, moves), ...(by ? { hides: { kind: by.kind, n: by.n, priceM: by.priceM, affordable: by.priceM <= cashM + 1e-9 } } : {}), ...(digs ? { digs: { ...digs, affordable: digs.priceM <= cashM + 1e-9 } } : {}), ...(by || digs ? {} : moves ? { does: 'move' as const, moves: { spares: 'works' as const, plain: PEN_SAYS.eye(null, null, false) } } : { does: 'sees' as const }) }
}
/**
 * An animal's card, told to move only where that helps. Where it does not, few that come for the place it stands at are a note on it, and no trouble: nothing is to be done about them there. Staff areas in view stay, for they
 * are why a star is missing. `helps` null: not known yet; what is so is said, and what may be done has its room. Each of the three stands in the same place.
 */
export function movedIf(v: AnimalView, helps: (spares: NonNullable<HeldBack['moves']>['spares']) => boolean | null): AnimalView {
  const said = (h: HeldBack): HeldBack => {
    if (!h.moves) return h
    const { moves: { spares, plain }, does: _does, ...rest } = h, is = helps(spares), text = spares === 'works' ? plain : `${plain}.`
    return is ? h : is === null ? { ...rest, text, room: h.text } : spares === 'works' ? { ...rest, text, does: 'sees' } : { ...rest, text, note: true }
  }
  return { ...v, held: said(v.held), ...(v.lacks ? { lacks: said(v.lacks) } : {}) }
}

/** What a pen's card says of it: whether it is fed, who comes for it, and the one thing that keeps more away. */
export function penSays(run: Run, pen: number): PenSaysView | null {
  const { park, today } = run
  const s = sightsIn(run).find((x) => x.pen === pen)
  const now = today.pens.get(pen)
  const r = reading(park).pens.find((p) => p.pen.id === pen)
  if (!r) return null
  const count = { guests: guestsOf(run, pen), fed: fedSays(run, r, run.offers !== null, cashOf(run)), ...(s && s.nth > 1 ? { same: PEN_SAYS.same(animalName(penById(park, pen)!.species).toLowerCase(), NOVELTY[Math.min(s.nth, NOVELTY.length) - 1]!) } : {}) }
  const star = run.fame.get(pen)
  if (star && run.tick < star.from) return { ...count, held: { icon: 'shut', text: PEN_SAYS.filmed } }
  if (run.shut.has(pen)) return { ...count, held: { icon: 'shut', text: PEN_SAYS.shut } }
  if (r.broken) return { ...count, held: !r.seen ? { icon: 'path', text: PEN_SAYS.downUnseen } : { icon: 'shut', text: r.kept ? PEN_SAYS.down : PEN_SAYS.downHungry } }
  if (r.lack === 'path' || !s) return { ...count, held: { icon: 'path', text: PEN_SAYS.path, does: 'move' } }
  if (s.lack === 'eye') return { ...count, held: worksSays(park, pen, cashOf(run), run.offers !== null || moveSpot(park, pen) !== null) }
  const worst = now ? worstOf(now.gaveUp) : null
  if (worst && now && worst.n * 10 > now.looked) {
    // With what helps it is the line of its card, and a press on that; where nothing does there it is a note (2026-12-31: "3 guests gave up: too crowded." stood in red with nothing to press).
    const room = worst.why === 'full' ? roomHelps(park, pen) : '', does = room ? 'tower' as const : worst.why === 'far' ? farEnds(park, pen) : null, text = HELD_BY[worst.why](worst.n)
    return does ? { ...count, held: { icon: worst.why, text: [text, room].filter(Boolean).join(' '), does } } : { ...count, held: FINE, note: text }
  }
  // What a star more wants is said once it can be had, and till then when that is (a52, a56: "The third star needs a view without staff areas", and it could not be had yet).
  return { ...count, held: r.kept && !mindsWorks(park) ? { icon: null, text: PEN_SAYS.starLater } : FINE }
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
  return worst && worst.n * 20 > run.today.guests ? { icon: worst.why, text: HELD_BY[worst.why](worst.n) } : { icon: 'walk', text: PATH_SAYS.gate(inside) }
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
  /** How many more guests a month a yes brings, for the button. */
  readonly guests?: number
  /** Asked before `yes` is done, where it cannot be undone. */
  readonly sure?: string
  readonly no: string
  /** It waits for an answer however long that takes: no time runs out under it (D339). */
  readonly patient?: true
  /** A third answer, where he may be asked again (R422). */
  readonly later?: string
}
/** How many more a month come to a pen once whoever had it to himself for a month has gone, as the zoo draws now. */
function visitBrings(run: Run, pen: number, kind: 'film' | 'class'): number {
  const s = sightsOf(run.park).find((x) => x.pen === pen)
  return s ? Math.round(s.guests * wordShare(run.draw.get(pen)?.word ?? 1) * RUN_OFFERS.fame[kind] * pull(run)) : 0
}
/** This month's offer as its card says it, or one of those that wait. */
export function offerView(run: Run, o: Offer | null = run.offer): OfferView | null {
  if (!o) return null
  const pen = penById(run.park, o.pen)
  if (!pen) return null
  if (o.taken !== undefined && (o.kind === 'sign' || o.kind === 'museum')) return { kind: o.kind, species: pen.species, says: GIFT_SAYS[o.kind].promised(pen.name), yes: null, no: GIFT_BACK }
  return { kind: o.kind, species: pen.species, ...(isPatient(o.kind) ? { patient: true as const } : {}), ...(o.kind === 'film' || o.kind === 'class' ? { guests: visitBrings(run, pen.id, o.kind) } : {}), ...OFFER_SAYS[o.kind]({ who: pen.name, m: o.m, nth: o.nth }) }
}

/** Seconds a month's offer has to have been before him to be read. */
const OFFER_READ = 6
/** (Of those that end with the month, D339: the others wait.) The month is nearly out over an offer whose card has stood before him for only so many `seconds`, somebody else's post or his own building having been in its place (day-6, D267). */
export const offerUnread = (run: Pick<Run, 'offer' | 'tick'>, seconds: number): boolean =>
  run.offer !== null && run.offer.taken === undefined && !isPatient(run.offer.kind) && seconds < OFFER_READ && run.offer.until - run.tick < months(0.3)

export interface ClosingView {
  /** Everything that goes with the player as the zoo stands. */
  readonly packing: Packing
  /** DinoTopia's animal, which can go straight into a crate; null once this month's has. */
  readonly sale: { readonly species: SpeciesId; readonly priceM: number; readonly affordable: boolean } | null
  /** The coasters that stand open: what it costs to take all of one along, and whether that is paid. */
  readonly ships: readonly { readonly id: number; readonly name: string; readonly priceM: number; /** What it costs to build it again from its blueprint afterwards, where this is not paid. */ readonly laterM: number; readonly affordable: boolean; readonly paid: boolean }[]
  /** The other gondolas that stand open, by name: the cabins of one come along, and these stay (lineAct.ts crateOf). */
  readonly hang: readonly string[]
  readonly monthsLeft: number
  readonly lobby: { readonly priceM: number; readonly affordable: boolean } | null
  readonly canMove: boolean
  /** He would leave before the assistant has found an island, and wait for one with everything in crates. */
  readonly early: boolean
}
/** What the assistant says in the closing year while nothing presses: what comes along, and a month later that he may go whenever he likes. */
export const packSays = (run: Run): string => ({ 0: CLOSING_LINE, 1: PACK_READY } as Readonly<Record<number, string>>)[run.move?.month ?? 0] ?? ''
export function closingView(run: Run): ClosingView | null {
  if (run.stage !== 'closing' || !run.move) return null
  const stage = stageOf(run.move)
  return {
    packing: packingOf(run.park),
    sale: run.park.sale ? { ...run.park.sale, affordable: cashOf(run) >= run.park.sale.priceM } : null,
    ships: (run.park.coasters ?? []).filter((c) => c.open !== undefined).map((c) => ({ id: c.id, name: c.name, priceM: shipM(c), laterM: drawingM(drawingOf(c, 0, 0)), affordable: cashOf(run) >= shipM(c), paid: isShipped(run.park, c) })),
    hang: ((all) => { const one = all.reduce<(typeof all)[number] | null>((a, b) => (!a || b.best > a.best ? b : a), null); return all.filter((l) => l !== one).map((l) => l.name) })((run.park.lines ?? []).filter((l) => l.open)),
    monthsLeft: monthsLeft(run.move),
    lobby: run.move.paid === null && stage === 'clock' ? { priceM: MOVE_CLOCK.lobbyM, affordable: cashOf(run) >= MOVE_CLOCK.lobbyM } : null,
    canMove: mayLeave(run.move),
    early: stage === 'clock',
  }
}

// ---------------------------------------------------------------- the THREAT needle

export interface ThreatView {
  /** The pen the next animal gets out of, and all of them where two go together. */
  readonly pen: number | null
  readonly pens: readonly number[]
  /** It can go at any hour now. */
  readonly soon: boolean
  /** It can come at any hour now, and something would still hold it: that, to be said aloud once (R332). */
  readonly warns: string | null
}
/** Which animal the needle means: the very one that will go as the zoo stands (escapes.ts nextNow). Null before the first pen. */
export function threatView(run: Run): ThreatView | null {
  if (!run.park.pens.length) return null
  const next = nextNow(run)
  if (!next) return { pen: null, pens: [], soon: false, warns: null }
  const names = next.pens.map((id) => nameOf(run.park, id)), soon = next.months <= UNREST.within, stars = openTo(run.park) >= STAR_ROUND.kept
  const fence = stars && next.why !== 'hungry' && next.pens.some((id) => penById(run.park, id)?.fence === 'wire')
  // Of one that a ride disturbs a fence is not the best of what its row has, where there is ground that ends it.
  const moves = soon && next.pens.length === 1 && isStirred(run.park, next.pens[0]!) && moveSpot(run.park, next.pens[0]!) !== null
  // Nor is a yard said where it has no room near any of them: its row has what there is.
  const yard = !fence && soon && next.pens.some((id) => { const p = reading(run.park).pens.find((x) => x.pen.id === id); return p !== undefined && fedSays(run, p, run.offers !== null).cure === 'yard' })
  return { pen: next.pens[0]!, pens: next.pens, soon, warns: soon && stars && (fence || next.why === 'hungry') ? THREAT_ALOUD[yard ? 'hungry' : !fence ? 'soon' : next.why === 'first' || next.storm || moves ? 'soon' : 'fence'](names) : null }
}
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
  /** Why, and what helps, for the pointer on it. */
  readonly doesWhy?: string
  readonly stars: 0 | 1 | 2 | 3
  /** Of one with a pen: guests a month who come for it, and whether it is fed. Null for one that runs loose, which has `where` to say. */
  readonly guests: number | null
  readonly fed: Fed | null
  readonly where?: string
  readonly held: HeldBack
  /** What the pen itself lacks, where `held` says why it loses money (areas/losesSays.ts): its stars and its tab speak of that. */
  readonly lacks?: HeldBack
  /** What one of those at its rail says now. */
  readonly quote: string | null
  readonly broken: boolean
  readonly mendsIn: number | null
  readonly mend: { readonly priceM: number; readonly affordable: boolean } | null
  /** What a party that is to come would not see at its front yet, and what sets that there (further.ts). */
  readonly visit?: { readonly text: string; readonly way: Way | null }
  /** When there will be one, while there is none to be had. */
  readonly fenceLater?: string | undefined
  readonly fence: { readonly priceM: number; readonly affordable: boolean; /** On the island: what it does to how safe the place is, and to who comes (day-3, D93). */ readonly safety?: { readonly good: boolean; readonly text: string } | null; /** Wire holds it for good: nobody is to pay for nothing (a60 of the fifteen jobs, 2026-12-29). */ readonly enough: boolean } | null
  /** It has the electric fence already. */
  readonly fenced: boolean
  /** The walk all the way round it, with the tunnel that needs (wayPlates.ts). */
  readonly round?: RoundOffer | null
  /** Or they can already. */
  readonly allRound?: RoundSides
  readonly tower: TowerCard
  readonly towerWanted: boolean
  /** Guests a day the tower on offer would bring. */
  readonly towerBrings: number
  /** The pen whose tower that one would take from. */
  readonly towerShares: string | null
  /** Null while it is being worked out. */
  readonly moveM: number | null
  readonly sellM: number
  /** That it may escape, when, why, and how soon guards would be at it, with what helps; and what came of the last time it was out. */
  readonly mayGo?: readonly { readonly text: string; readonly way: Way | null; /** What only puts it off, after what ends it. */ readonly then?: Way; /** While it is worked out how soon guards are there: the longest it may say then, and the button that may come with it. */ readonly room?: { readonly text: string; readonly way: Way | null } }[]
  readonly wasOut?: string
  /** On the island what else is true of it there; and what crating it up for another area costs. */
  readonly notes?: readonly { readonly text: string; readonly good: boolean | null }[]
  /** It has killed (R451): what it is called for it, and how dangerous it is, over everything else. */
  readonly tag?: { readonly says: string; readonly danger: string }
  /** Which of the six looks after it (R410). */
  /** `who` null: nobody yet, and it can be said; `of`: whoever could. */
  readonly carer?: { readonly who: number | null; readonly name: string; readonly of: readonly number[] }
  readonly crateM?: number | null
  /** On the island: it runs loose on a range (R425), and has no pen to be spoken of. */
  readonly loose?: true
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
  return p.fence === 'wire' && !fenceLater(run.park, p) ? { priceM, affordable: priceM <= cashOf(run) + 1e-9, enough: wireEnough(run, p.id) } : null
}

const visitsOf = new WeakMap<FbPark, Map<number, number | null>>()
/** What a party that is to come would miss at a pen, with the key that sets all of it there at one press; no key where none of it finds room. */
function visitOffer(run: Run, p: FbPen, cashM: number): AnimalView['visit'] {
  const lacks = missingAt(run, p)
  if (!lacks.length) return undefined
  let known = visitsOf.get(run.park)
  if (!known) visitsOf.set(run.park, (known = new Map()))
  let priceM = known.get(p.id)
  if (priceM === undefined) { const all = atItsRail(run.park, p.id, COMFORTS), set = all && act({ ...run.park, cashM: 1e6 }, all); known.set(p.id, (priceM = set?.ok ? set.priceM : null)) }
  return { text: VISIT_LACKS(listOf(lacks.map((k) => PIECE_NAME[k].toLowerCase()))), way: priceM === null ? null : wayOut('visit', CARD_WORDS.furnish, priceM, cashM) }
}
/** That it may escape with what ends that, and that no road leads to it with what brings guards there: each line with its own button, as its row in the Threat window has them. Hunger has its line over these, and is pressed there. */
const mayGo = (goes: ThreatRow, when: string, cashM: number, storm: StormRow | null): NonNullable<AnimalView['mayGo']> => {
  // In a storm before there are stations nothing else helps but that nobody is there: "May escape in the storm." had nothing to press (2027-01-01).
  const closes: Way | null = when === THREAT_WORDS.inIt && storm && !storm.shut ? { action: 'closes', data: {}, says: THREAT_WORDS.close, brings: THREAT_WORDS.closing(storm.closingM), priceM: 0 } : null
  const road = goes.guards !== Infinity, fence = goes.fence && (!goes.lacks || putsOff(goes)) ? { ...wayOut('fence', CARD_WORDS.fence, goes.fence.priceM, cashM), ...(goes.fence.holds === undefined ? {} : { brings: THREAT_WORDS.holds(goes.fence.holds) }) } : null
  // What ends it first, then what puts it off, as in the window: the fence that would have held him five months more lay folded away at the foot of his card, under two that did nothing (2027-01-02).
  const ends = goes.lacks ? (goes.lacks === 'feed' ? null : goes.way ?? closes) : null, [first, then] = (goes.fenceFirst ? [fence, ends] : [ends, fence]).filter((w) => w !== null)
  return [{ text: THREAT_WORDS.may(when, goes.why, road ? goes.guards ?? null : null), way: first ?? null, ...(then ? { then } : {}), ...(goes.waits ? { room: { text: THREAT_WORDS.may(when, goes.why, Infinity), way: first ? null : goes.lacks === 'station' && !goes.later && !goes.never ? stationWay(cashM) : null } } : closes && ends === closes ? { room: { text: THREAT_WORDS.may(when, goes.why, null), way: closes } } : {}) }, ...(road ? [] : [{ text: `${asHead(GUARDS_NEED(Infinity))}.`, way: goes.road?.action === first?.action ? null : goes.road ?? null }])]
}
/** The walk to a pen in the pen's own look: its price, or less than nothing for one that has it. */
function walkOffer(park: FbPark, p: FbPen, cashM: number): AnimalView['walk'] {
  const { front } = penEnds(p)
  if (front < 0 || !isPath(park.kind[front]!)) return null
  const has = p.look?.walk, priceM = has ? -WALK.priceM * (has.day === park.day ? 1 : SCENERY_SELLS) : WALK.priceM
  return { priceM, affordable: priceM <= cashM }
}

/** `frame`: the screen's own reading of the park (its signs, mends and the advisor's need); `elsewhere`: rails furnished on ground that is not this park; `goes`: its row in the Threat window. */
export function animalView(run: Run, pen: number, doing: { readonly what: Doing; readonly there: boolean; /** Whom it calls to. */ readonly to?: number } | null, frame: Pick<FbFrame, 'signs' | 'mends' | 'need'>, elsewhere = 0, here: readonly number[] = SIX, goes: ThreatRow | null = null): AnimalView | null {
  const p = penById(run.park, pen), says = penSays(run, pen)
  if (!p || !says) return null
  const cash = cashOf(run) + 1e-9
  const sign = frame.signs.find((s) => s.pen === pen), row = frame.mends.find((r) => r.pen === pen)
  const looking = run.parties.filter((q) => q.doing === 'look' && q.pen === pen)
  // One of them speaks for as long as he looks.
  const [first] = looking
  // Of a pen that lacks something they say so; else what they see it do.
  const quote = first ? (doing?.there && says.held.icon !== 'eye' ? RAIL_SAYS[doing.what] : undefined) ?? guestSays(run, first).text : null
  const { tower, brings, shares } = towerOf(run.park, pen, run.offers === null)
  const out = p.had?.findLast((h) => h.what === 'out')
  return {
    pen, name: p.name, species: p.species, coat: p.coat ?? null, painted: p.coat !== bornCoat(p.genes), look: p.look ?? null, walk: walkOffer(run.park, p, cash), ...isAbout(doing?.what, goes), stars: sign?.stars ?? 0,
    guests: says.guests, fed: says.fed, held: says.held, ...(says.same || says.note ? { notes: [says.note, says.same].flatMap((text) => (text ? [{ text, good: null }] : [])) } : {}), quote,
    broken: sign?.broken === true, mendsIn: row?.days ?? null, mend: row && row.need === null ? { priceM: row.priceM, affordable: row.priceM <= cash } : null,
    fence: fenceOffer(run, p), fenceLater: fenceLater(run.park, p), ...(run.offers ? {} : { round: zooRound(run.park, pen, cash) }), ...(TUNNELS.offered && reading(run.park).pens.some((r) => r.pen.id === pen && r.allRound) ? { allRound: roundSides(run.park, p) } : {}),
    fenced: p.fence === 'electric', ...(p.fence === 'electric' ? { unfenceM: 0 } : {}),
    // The money is the clock's, which has run on since the park was last built in.
    tower: tower.offer ? { ...tower, offer: { ...tower.offer, affordable: tower.offer.priceM <= cash } } : tower, towerBrings: brings, towerShares: shares, towerWanted: frame.need.kind === 'tower' && frame.need.pen === pen,
    // In the zoo from the morning on on which they asked; on the island from the first day.
    ...(here.length && (run.carers || run.offers) ? { carer: ((by) => ({ who: by ? p.carer! : null, name: by?.name ?? '', of: here }))(carerSays(p)) } : {}),
    moveM: MOVE.priceM, sellM: FB_SPECIES[p.species].priceM * MOVE.sellShare, furnish: railOffer(run.park, pen, cash, elsewhere), ...((visit) => (visit ? { visit } : {}))(visitOffer(run, p, cash)),
    ...(p.killed ? { tag: { says: MANEATER_TAG(p.killed.people), danger: MANEATER_DANGER } } : {}),
    // One that hunger or a ride drives to its fence is told of from the first day on, as its row in the window has it: later than that names anybody its card had been silent, with two offers in the window.
    ...(goes && (goes.when ?? (goes.lacks === 'move' || goes.lacks === 'feed' ? goes.then : undefined)) ? { mayGo: mayGo(goes, goes.when ?? goes.then!, cash, stormIn(run)) } : {}), ...(out ? { wasOut: OUT_WAS([p.name], out.when, out.came) } : {}),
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

/** What is in the hand, by the name on its tile; one of his that is moved by its own. */
const heldName = (park: FbPark, held: Exclude<Held, { readonly kind: 'stake' }>): string => {
  if (held.kind === 'part') return held.part.type === 'pen' ? animalName(held.part.species) : PART_NAME[held.part.kind as keyof typeof PART_NAME]
  return penById(park, held.id)?.name ?? PART_NAME[park.buildings.find((b) => b.id === held.id)?.kind as keyof typeof PART_NAME]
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
 * place is refused. `anyWay`: the hand has tried every way round there (R312), so what it lacks no turn would give it. `yard`: where another keepers' yard would feed it just here (yardSpot.ts), marked in blue.
 */
export function handSays(run: Run, park: FbPark, hand: HandFrame, anyWay = false, yard: { readonly priceM: number } | null = null): HandLine[] {
  const { preview: pr, held } = hand
  const line = (icon: HandLine['icon'], text: string, bad = false): HandLine => ({ icon, text, bad })
  if (!pr.ok) {
    const r = pr.refusal
    // What it would do here is said before it can be paid for: he was saving for one, and could not compare (day-3, 2026-12-25).
    if (r.code === 'cash') {
      const rich = richOf(park), could = couldBe(rich, held, hand.corner, hand.turn), dear = line('money', TOO_DEAR(r.priceM, cashOf(run)), true)
      if (!could.ok || held.kind === 'stake') return [dear]
      const m = Math.round(drawsOf(could.after) - drawsOf(rich)) * A_GUEST_M
      return [dear, ...(m ? [line(null, HAND_SAYS.would(m), m < 0)] : []), ...handSays(run, rich, { ...hand, preview: could }, anyWay, yard).slice(1)]
    }
    const why = partNo(park, r) ?? handNo(r.code, anyWay)
    if (!why) return [line(null, noSays(park, heldAction(held, hand.corner, hand.turn), r, purseOf(run)), true)]
    // Where the ground is what refuses it, what is in the way and the nearest ground that would not.
    const off = r.code === 'off-site' || r.code === 'parcel-closed', near = off || held.kind === 'stake' ? null : nearFit(park, held, middleCell(hand), anyWay ? TURNS : [hand.turn])
    const kin = held.kind === 'part' && held.part.type === 'pen' ? penById(park, park.owner[middleCell(hand)] ?? -1) : undefined, own = kin && held.kind === 'part' && held.part.type === 'pen' && kin.species === held.part.species ? ONE_A_PEN : null
    // On land that is for sale what it would lack there is said before the land is paid for (day-7, D314).
    return [line(null, own ?? why, true), ...(yard && r.code === 'parcel-closed' ? [line('bowl', HAND_SAYS.yardThere(yard.priceM), true)] : []), ...(off || held.kind === 'stake' ? [] : [line(null, !near && !anyWay && nearFit(park, held, middleCell(hand), TURNS) ? FITS_TURNED() : nearSays(near))]
)]
  }
  if (held.kind === 'stake') return []
  const gain = Math.round(drawsOf(pr.after) - drawsOf(park)), costs = HAND_SAYS.costs(heldName(park, held), pr.priceM)
  const out: HandLine[] = [line('money', gain ? `${costs}, ${HAND_SAYS.brings(gain * A_GUEST_M)}` : costs, gain < 0)]
  const id = held.kind === 'moving' ? held.id : park.nextId, house = held.kind === 'part' && held.part.type === 'building' ? FB_BUILDING[held.part.kind].upkeepM : 0
  // What of it is for its ways, and what it costs by the month, as on the island.
  if (held.kind === 'part' && held.part.type === 'building') { const ways = waysIn(pr.laid); if (ways) out.push(line(null, ways)) }
  if (house > 0) out.push(line(null, HAND_SAYS.monthly(house, gain ? gain * A_GUEST_M - house : null)))
  const mine = pr.reading.pens.find((p) => p.pen.id === id)
  const each = (ids: readonly number[]): string[] => ids.map((x) => nameOf(pr.after, x)), names = (ids: readonly number[]): string => namesOf(each(ids))
  const spoilt = mindsWorks(park) ? viewsSpoiled(park, pr, held.kind === 'moving' ? held.id : null) : hasKeepers(park) ? viewsLost(park, pr.after) : [], cut = cutBy(park, pr.after, pr.laid)
  // A pen where few could walk to it.
  const long = pr.stars !== null ? walkTo(pr.after, id) : 1
  if (mine) {
    // What another way round would give it, where the player holds it to this one.
    const best = anyWay ? null : bestWay(waysHere(park, held, middleCell(hand), (a, b) => drawsOf(b) - drawsOf(a)), hand.turn)
    if (hasKeepers(park)) {
      // What is wrong and what mends it are one line.
      if (!mine.kept) out.push(line('bowl', best?.fed ? HAND_SAYS.turnFed : HAND_SAYS.hungry, true))
      if (!mine.kept && !best?.fed && yard) out.push(line('bowl', HAND_SAYS.yardHere(yard.priceM)))
    } else if (!park.pens.length) out.push(line('bowl', HAND_SAYS.first(KEEPERS_AT)))
    const trains = disturbedAt(pr.after, mine.pen, mine.lack === 'bowl')
    // On a row of its own: among the others it took the place of "Too far for almost all guests".
    if (trains) out.push({ ...line(null, HAND_SAYS.trains(trains.months, trains.calm), true), own: true })
    if (long < FAR_WALK) out.push(line('walk', LONG_WALK(1 - long, openTo(park) >= GONDOLA.round), true))
    if (spoilt.length) out.push(line('eye', HAND_SAYS.spoils(each(spoilt), false), true))
    out.push(...cutRows(cut))
    // From the first lanes on, though it is a star only from the third letter: by then three of a stranger's views were gone (day-2).
    if (hasKeepers(park) && worksBy(pr.after).get(id)!.length) out.push(line('eye', best?.clear ? HAND_SAYS.turnClear : anyWay ? HAND_SAYS.worksAll : HAND_SAYS.works, true))
    if (held.kind === 'part' && mine.nth > 1) out.push(line('same', HAND_SAYS.again(animalName(mine.pen.species).toLowerCase(), NOVELTY[Math.min(mine.nth, NOVELTY.length) - 1]!), true))
  } else {
    const reach = pr.feeds.length ? null : reachOfHeld(park, hand)
    if (pr.feeds.length) out.push(line('bowl', HAND_SAYS.feeds(names(pr.feeds))))
    else if (reach) out.push(line('bowl', yardSays(reach), reach.misses !== null))
    if (spoilt.length) out.push(line('eye', HAND_SAYS.spoils(each(spoilt), true), true))
    out.push(...cutRows(cut))
  }
  const tower = mine ? towerHere(park, hand) ?? towerThere(park, held, anyWay ? TURNS : [hand.turn]) : null
  if (tower) out.push(line('heart', tower))
  return out
}

/** The standing pens whose view is crossed out on the ground now, of these: the one clicked, and the one the advisor speaks of. */
export const crossedOut = (park: FbPark, ...pens: readonly (number | null)[]): number[] =>
  !mindsWorks(park) ? [] : [...new Set(pens.flatMap((p) => p ?? []))].filter((id) => (reading(park).pens.find((p) => p.pen.id === id)?.spoiledBy.length ?? 0) > 0)
