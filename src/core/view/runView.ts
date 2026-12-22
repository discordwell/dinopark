/**
 * The running zoo as its screen reads it (R245 to R247), pure: the ask and how the day stands against it, the days on
 * the calendar, whether today is ahead of yesterday and what did it, and what a guest, a pen or a path says when it is
 * clicked. The words are runWords.ts's; the screen is src/game/running.
 */
import { NOVELTY, ROUNDS, type PartyId } from '../data/frontBack.ts'
import { MOVE_CLOCK } from '../data/theMove.ts'
import { RUN_CLOCK, RUN_ESCAPE } from '../data/running.ts'
import { isPath, penById, type FbPark } from '../frontback/park.ts'
import { reading } from '../frontback/hand.ts'
import { monthsLeft, stageOf } from '../frontback/move.ts'
import { ARRIVAL_SHARE, CLOSES, DAY_TICKS, GATE_FROM, GATE_TO, ofDay } from '../running/clock.ts'
import { drawNow, pull, staysOn, talkNow } from '../running/guests.ts'
import type { More } from '../running/advice.ts'
import { likelies, threatNow } from '../running/escapes.ts'
import { askOf } from '../running/rounds.ts'
import { drawsOf, gateOf, sightsOf, stepsTo, walkTo, wordShare } from '../running/sights.ts'
import { cashOf, type DayTally, type GaveUp, type Party, type Run } from '../running/state.ts'
import { animalName } from './fbWords.ts'
import { GUEST_SAYS, HELD_BY, LEAVING, PATH_SAYS, PEN_SAYS, SHORT_DRAW, THREAT_SAYS, WHY_LINE, WOULD_BRING, namesOf } from './runWords.ts'

/** What an animal is called on its sign; the herd by its kind. */
export const nameOf = (park: FbPark, pen: number): string => penById(park, pen)?.name ?? (park.herd?.id === pen ? 'The mammoths' : '')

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
  const promise = sightsOf(run.park).reduce((n, s) => n + s.guests * wordShare(run.draw.get(s.pen)?.word ?? 1), 0) * pull(run)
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

/** One day on the calendar: gone, today, or to come. */
export interface CalendarDay {
  readonly day: number
  /** Its guests: counted for a day gone, so far for today, null for one to come. */
  readonly guests: number | null
  /** Today's count if the park goes on as it is. */
  readonly expected: number | null
  /** The party stamped on it, and how. */
  readonly stamp: { readonly party: PartyId; readonly met: boolean } | null
  /** The ask falls due at this day's end. */
  readonly due: PartyId | null
}

/** The days the calendar shows: a few behind, today, and on to the date asked for. */
export function calendarOf(run: Run, behind = 3, ahead = 3): CalendarDay[] {
  const today = run.park.day + 1
  const ask = askOf(run)
  const days = behind + ahead + 1
  // The date asked for is always on it, with yesterday: the days behind give way.
  const from = Math.max(1, ask !== null && run.park.deadline > today + ahead ? Math.min(today - 1, run.park.deadline - days + 1) : today - behind)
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
    })
  }
  return out
}

// ---------------------------------------------------------------- better or worse, and why

export type WhyKind = 'new' | 'fed' | 'clear' | 'tower' | 'hungry' | 'works' | 'gone' | 'hurt' | 'calm' | GaveUp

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
      if (!before || before.promised === 0) { put(pen, 'new', mean); continue }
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
    if (worst) put(s.pen, worst.why, -s.guests * (1 - wordShare(d.word)))
  }
  if (staysOn(run) < 1) return { ahead, pen: null, kind: null, text: LEAVING }
  // What is said of the last escape, against everything the zoo draws.
  const talk = talkNow(run) - 1
  if (run.talk && Math.abs(talk) > 0.02) put(run.talk.pen, talk < 0 ? 'hurt' : 'calm', talk * sightsOf(park).reduce((n, s) => n + s.guests, 0))
  const found = top as { pen: number; kind: WhyKind; by: number } | null
  return { ahead, pen: found?.pen ?? null, kind: found?.kind ?? null, text: found ? WHY_LINE[found.kind](found.kind === 'hurt' || found.kind === 'calm' ? run.talk!.name : nameOf(park, found.pen) || 'A pen') : '' }
}

/** The advisor's line when the stars promise the ask and the walk keeps it from coming: null when it comes. */
export function shortOf(run: Run, more: More | null): string | null {
  const ask = askOf(run)
  const draws = Math.round(drawsOf(run.park))
  if (ask === null || draws >= ask) return null
  if (more) return SHORT_DRAW(draws, ask, WOULD_BRING(animalName(more.species).toLowerCase(), Math.round(more.gain)))
  const far = sightsOf(run.park).map((s) => ({ s, lost: s.guests * (1 - wordShare(walkTo(run.park, s.pen))) })).sort((a, b) => b.lost - a.lost)[0]
  return SHORT_DRAW(draws, ask, far && far.lost >= 5 ? WHY_LINE.far(nameOf(run.park, far.s.pen)) : '')
}

function worstOf(gaveUp: Readonly<Record<GaveUp, number>>): { why: GaveUp; n: number } | null {
  let out: { why: GaveUp; n: number } | null = null
  for (const why of ['far', 'full', 'shut'] as const) if (gaveUp[why] > (out?.n ?? 0)) out = { why, n: gaveUp[why] }
  return out
}

// ---------------------------------------------------------------- what is said by what is clicked

/** The picture beside what is said: a sign's own pennants, and the few a guest has besides. */
export type SaysIcon = 'path' | 'bowl' | 'eye' | 'far' | 'full' | 'shut' | 'same' | 'heart' | 'out' | 'walk' | null
export interface Says {
  readonly icon: SaysIcon
  readonly text: string
}

/** What a guest thinks, in a few words. */
export function guestSays(run: Run, p: Party): Says {
  const { park } = run
  const name = (pen: number): string => nameOf(park, pen)
  if (p.doing === 'wait') return { icon: 'full', text: GUEST_SAYS.waiting(name(p.pen)) }
  if (p.doing === 'look') {
    const s = sightsOf(park).find((x) => x.pen === p.pen)
    const kind = penById(park, p.pen)?.species
    if (s?.lack === 'bowl') return { icon: 'bowl', text: GUEST_SAYS.hungry(name(p.pen)) }
    if (s?.lack === 'eye') return { icon: 'eye', text: GUEST_SAYS.works }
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
  return p.pen === p.came && !p.answered ? { icon: 'walk', text: GUEST_SAYS.came(name(p.pen)) } : { icon: 'walk', text: GUEST_SAYS.next(name(p.pen)) }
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
  const s = sightsOf(park).find((x) => x.pen === pen)
  const now = today.pens.get(pen)
  const was = run.past.at(-1)?.pens.get(pen)
  const count = PEN_SAYS.looked(now?.looked ?? 0, was?.looked ?? null)
  const r = reading(park).pens.find((p) => p.pen.id === pen)
  if (run.shut.has(pen)) return { count, held: { icon: 'shut', text: PEN_SAYS.shut } }
  if (r?.lack === 'path' || !s) return { count, held: { icon: 'path', text: PEN_SAYS.path } }
  if (s.lack === 'bowl') return { count, held: { icon: 'bowl', text: PEN_SAYS.bowl } }
  if (s.lack === 'eye') return { count, held: { icon: 'eye', text: PEN_SAYS.eye } }
  const worst = now ? worstOf(now.gaveUp) : null
  const d = run.draw.get(pen)
  if (worst && now && worst.n * 10 > now.looked) return { count, held: { icon: worst.why, text: HELD_BY[worst.why](worst.n) } }
  if (d && d.now < s.guests * wordShare(d.word) * 0.9) return { count, held: { icon: 'walk', text: PEN_SAYS.rising(Math.round(d.now), s.guests) } }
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
  const leads = sightsOf(park).filter((s) => home[cell]! + stepsTo(park, s.front)[cell]! === home[s.front])
  const far = leads.map((s) => ({ s, n: run.today.pens.get(s.pen)?.gaveUp.far ?? 0 })).sort((a, b) => b.n - a.n)[0]
  if (far && far.n > 0) return { icon: 'far', text: PATH_SAYS.far(far.n, nameOf(park, far.s.pen)) }
  return { icon: 'walk', text: PATH_SAYS.passed(run.passed[cell]!, namesOf(leads.map((s) => nameOf(park, s.pen)))) }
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

export interface ClosingView {
  readonly monthsLeft: number
  readonly lobby: { readonly priceM: number; readonly affordable: boolean } | null
  readonly canMove: boolean
}
export function closingView(run: Run): ClosingView | null {
  if (run.stage !== 'closing' || !run.move) return null
  const stage = stageOf(run.move)
  return {
    monthsLeft: monthsLeft(run.move),
    lobby: run.move.paid === null && stage === 'clock' ? { priceM: MOVE_CLOCK.lobbyM, affordable: cashOf(run) >= MOVE_CLOCK.lobbyM } : null,
    canMove: stage === 'located',
  }
}

// ---------------------------------------------------------------- the THREAT needle

export interface ThreatView {
  /** The needle, 0 to 1. */
  readonly needle: number
  /** The pen likeliest to be got out of, and the line that says so. */
  readonly pen: number | null
  readonly says: string
}
/** What the needle says and which animal it means, `quiet` seconds of play after the last escape. Null before the first pen. */
export function threatView(run: Run, quiet: number): ThreatView | null {
  const [top] = likelies(run.park)
  if (!run.park.pens.length) return null
  if (!top) return { needle: 0, pen: null, says: THREAT_SAYS.none('') }
  const rest = quiet < RUN_ESCAPE.restSeconds * 0.5 && run.met.length > 0
  return { needle: threatNow(run.park, quiet), pen: top.pen, says: THREAT_SAYS[rest ? 'rest' : top.why](nameOf(run.park, top.pen)) }
}
