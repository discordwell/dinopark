/**
 * The builder's beats as a pure value: the party's letter, the build, a day with its sirens, the
 * day's line, the verdict, and the next letter or the cut. The page (src/game/app/fbGame.ts) holds
 * one Flow and draws it; the headless checks and the test page drive the same functions. The run is
 * the list of what the player did, so a save is that list and a reload replays it.
 */
import { FB_VIEW } from '../data/fbLook.ts'
import { ICE_AGE, ROUNDS } from '../data/frontBack.ts'
import { nightAhead } from '../frontback/iceAge.ts'
import { act, type Action } from '../frontback/actions.ts'
import { runDay, sirensOf, sureSiren, type Answer, type EscapeAnswer, type NearMiss, type Response, type Siren } from '../frontback/day.ts'
import { afterEscape, type EscapeResult } from '../control/result.ts'
import { breakoutSeed, outcomeOf, playBreakout, type TimedOrder } from '../desk/breakout.ts'
import { reading } from '../frontback/hand.ts'
import { morningAfter, parkOpen, type NightReport } from '../frontback/morning.ts'
import { newFbPark, type FbPark } from '../frontback/park.ts'
import { sirenTimes } from './fbView.ts'
import { DAY_END, DAY_LATE, DAY_MONEY, FIRST_STAR, MENDED, MENDED_NOW, MET_LATE_LINE, OPEN_DAY, STAR_EARNED } from './fbWords.ts'

/** One thing the player did, in the order they did it: the run. */
export type Step =
  | { readonly kind: 'act'; readonly action: Action }
  /**
   * A day run, with the answer given to each siren: [pen, team, rounds]; a siren answered on the response screen
   * (`?desk=1`) has its orders in `responses` instead: [pen, orders]; one played on the control screen (`?desk=2`) what it
   * came to, in `escapes`: [pen, result].
   */
  | { readonly kind: 'day'; readonly answers: readonly (readonly [number, number, Answer['rounds']])[]; readonly responses?: readonly (readonly [number, readonly TimedOrder[]])[]; readonly escapes?: readonly (readonly [number, EscapeResult])[] }
  /** A letter, a verdict or the last card put away. */
  | { readonly kind: 'read' }
  /**
   * The night over, as it reported back to the park (04 8.5): the morning after starts here. The report
   * lives in the run, after the click that was the cut, so a reload replays the morning (round fourteen).
   */
  | { readonly kind: 'night'; readonly report: NightReport }

/** How a siren was answered: on its card, on the response screen, or on the control screen. */
export type Given = Answer | Response | EscapeAnswer

export interface FbRun {
  readonly seed: number
  readonly steps: readonly Step[]
}

/**
 * The round whose verdict, put away, is the cut when no click has made it first: the IPO, decided at its
 * bell (round thirteen, step 6; Series B at step 3, the licence at 4, the headline at 5). Inside the IPO
 * the Ice Age project's Nth part staked, or a part lifted on the last day, is the cut at that click (04 8).
 */
export const CUT_AFTER_ROUND = ICE_AGE.round

/**
 * A day that decided something: the round met or missed, or a bridge (more days: a card like a verdict,
 * never a silent change of the date; the coordinator's hand play, round twelve). `shown` is the park as
 * the day left it in its own round, drawn until the card is put away, so the next party's strip, money
 * and lanes never come before this party's verdict (stranger G: "the next party's strip already up").
 */
export type Stamp = 'met' | 'missed' | 'bridge' | 'late'

export type Verdict = {
  readonly kind: 'verdict'
  readonly round: number
  /** 'late': short by under NEAR_MISS.share on the deadline, the round runs one day more (R127 (1)). */
  readonly stamp: Stamp
  /** A round met on its day late, for NEAR_MISS's fee: the MET card says so, from the day's own near miss. */
  readonly late: boolean
  readonly nearMiss: NearMiss | null
  readonly counted: number
  readonly demand: number
  /** The day the round is due by now: the bridge's new date. */
  readonly byDay: number
  readonly shown: FbPark
  /**
   * The IPO's number met before its bell (stranger R: no stamp on day 12 with 1604 of 1500, where the earlier
   * parties stamped MET the first day; he waited two empty days). The core decides the round at the bell (04 8.3),
   * so this card stamps the day it is first met and, put away, goes back to the build; the bell's card still comes.
   */
  readonly early?: boolean
}

/** How the run stands between beats. */
export type Beat =
  | { readonly kind: 'letter' }
  | { readonly kind: 'build' }
  | { readonly kind: 'day'; readonly t: number; readonly queue: readonly { readonly siren: Siren; readonly at: number }[]; readonly answers: ReadonlyMap<number, Given>; readonly waiting: Siren | null }
  /** The day is over and its line is being read; nothing can be placed until the verdict (or the build) comes. `shown` as the verdict's. */
  | { readonly kind: 'closing'; readonly left: number; readonly next: Verdict | { readonly kind: 'build' } | { readonly kind: 'landed'; readonly then: Verdict | { readonly kind: 'build' } }; readonly shown: FbPark }
  | Verdict
  /** The night is ahead: the cut has come (the page goes to the night). */
  | { readonly kind: 'end' }
  /**
   * The bell has rung on a park whose night is behind it: the last card. Put away, the park stays open to
   * build in, its days running with no party asking (round fourteen, step 3; R138 (1)).
   */
  | { readonly kind: 'last' }
  /** R138 (2): the mammoths landed at the day's end: their one card, then `then` (the day's verdict, or the build). */
  | { readonly kind: 'landed'; readonly then: Verdict | { readonly kind: 'build' } }

export interface Flow {
  readonly seed: number
  readonly park: FbPark
  readonly beat: Beat
  readonly steps: readonly Step[]
  /** What the advisor says about the move that made this Flow (a star earned, the day's line), or null. */
  readonly said: { readonly text: string; readonly seconds: number } | null
  /** The round whose number was stamped met before its bell (Verdict.early), once a round. */
  readonly stamped?: number
}

const roundOf = (park: FbPark) => ROUNDS[Math.min(park.round, ROUNDS.length - 1)]!

export const flowStart = (seed: number): Flow => ({ seed, park: newFbPark(seed), beat: { kind: 'letter' }, steps: [], said: null })

/**
 * The zoo, the move, the island (07 step 10, behind the test page's switch in main.ts): the move begins where the
 * licence's round would, its letter never read. The rounds before it are the zoo; the island replaces the rest.
 */
export const MOVE_AT_ROUND = ROUNDS.findIndex((r) => r.partyId === 'ministry')

/** True when the run stands at the licence's letter, unread: on the island day the page takes the zoo to the move. */
export const atTheMove = (f: Flow): boolean => f.beat.kind === 'letter' && f.park.round === MOVE_AT_ROUND

/** A flow on a park built elsewhere (the test door's reference parks), in its build; never saved. */
export const flowAt = (seed: number, park: FbPark): Flow => ({ seed, park, beat: { kind: 'build' }, steps: [], said: null })

/** A flow on a park built elsewhere and cut there (the test door's reference park at its cut): its night ahead; never saved. */
export function flowAtCut(seed: number, park: FbPark): Flow {
  if (!nightAhead(park)) throw new Error('flowAtCut takes a park whose night is ahead')
  return { seed, park, beat: { kind: 'end' }, steps: [], said: null }
}

const recorded = (f: Flow, step: Step, change: Partial<Flow>): Flow => ({ ...f, said: null, ...change, steps: [...f.steps, step] })

/** True once the night is over and its report is in the park: the morning after, and the rest of the game. */
export const nightBehind = (park: FbPark): boolean => park.attack !== null && park.attack.ending !== null

/** After the bell, with the night behind it: the park is open, no party asks and no day runs (the core's). */
export { parkOpen }

/** A click as the rules take it, in the build only; null when it is refused or it is not the build. */
export function flowAct(f: Flow, action: Action): Flow | null {
  if (f.beat.kind !== 'build') return null
  const out = act(f.park, action)
  if (!out.ok) return null
  const before = new Map(reading(f.park).pens.map((r) => [r.pen.id, r.stars]))
  // A star earned by a pen already standing is said in a word or two, once.
  const earned = reading(out.park).pens.find((r) => before.has(r.pen.id) && r.stars > before.get(r.pen.id)!)
  // 04 8.3, 8.4: the click that brings the attack is the cut, there and then.
  if (nightAhead(out.park)) return recorded(f, { kind: 'act', action }, { park: out.park, beat: { kind: 'end' }, said: null })
  // The park's first pen: its star, and what earns the other two (the words lane's item 5: a new pen never "earned" its first).
  const first = f.park.pens.length === 0 && out.park.pens.length === 1 ? reading(out.park).pens.find((r) => r.stars > 0) : undefined
  // A pen mended now gets its stars back at once: it is mended, not fed or seen afresh (stranger U).
  const said = earned && earned.stars > 0
    ? action.type === 'mend' && action.id === earned.pen.id ? MENDED_NOW(earned.pen.name, earned.stars) : STAR_EARNED[earned.stars as 1 | 2 | 3](earned.pen.name)
    : first ? FIRST_STAR(first.pen.name, out.park.round) : null
  return recorded(f, { kind: 'act', action }, { park: out.park, said: said ? { text: said, seconds: FB_VIEW.reactSeconds } : null })
}

/** The letter or the verdict put away: the build, the next letter, the cut, or (the night behind) the last card; the last card put away: the open park. */
export function flowRead(f: Flow): Flow {
  const b = f.beat
  if (b.kind === 'letter') return recorded(f, { kind: 'read' }, { beat: { kind: 'build' } })
  if (b.kind === 'last') return recorded(f, { kind: 'read' }, { beat: { kind: 'build' } })
  if (b.kind === 'landed') return recorded(f, { kind: 'read' }, { beat: b.then })
  if (b.kind === 'verdict') {
    const after: Beat = b.early || b.stamp === 'bridge' || b.stamp === 'late' ? { kind: 'build' } : b.round < CUT_AFTER_ROUND ? { kind: 'letter' } : nightBehind(f.park) ? { kind: 'last' } : { kind: 'end' }
    return recorded(f, { kind: 'read' }, { beat: after })
  }
  return f
}

/**
 * The night told back to the park: the morning after (04 8.5), the same day's build on the park as the
 * night left it, or the last card when the cut came at the bell. Null unless the night is ahead.
 */
export function flowMorning(f: Flow, report: NightReport): Flow | null {
  if (f.beat.kind !== 'end' || !nightAhead(f.park)) return null
  const park = morningAfter(f.park, report)
  return recorded(f, { kind: 'night', report }, { park, beat: park.over ? { kind: 'last' } : { kind: 'build' } })
}

/** The park the screen draws by a day's answers: kept per answers, so a frame draws the same park object as the last. */
const answeredPark = new WeakMap<ReadonlyMap<number, Given>, { readonly of: FbPark; readonly shown: FbPark }>()

/**
 * The park the screen draws: between a day's end and its card put away, the day's own (see Verdict). During a day, a
 * siren answered on the response screen has had its bill rise into the cash there (09 7.1), so the cash drawn after it
 * has that bill off already; a card's bill is paid at the day's end, as before.
 */
export function parkOnScreen(f: Flow): FbPark {
  const b = f.beat
  if (b.kind === 'closing' || b.kind === 'verdict') return b.shown
  if (b.kind !== 'day') return f.park
  const kept = answeredPark.get(b.answers)
  if (kept && kept.of === f.park) return kept.shown
  let billM = 0
  let left = f.park
  for (const [pen, a] of b.answers) {
    if (!('kind' in a)) continue
    if (a.kind === 'escape') {
      billM += a.result.billM
      left = afterEscape(left, a.result)
    } else billM += outcomeOf(playBreakout(f.park, pen, breakoutSeed(f.park, pen), a.orders)).billM
  }
  const shown = billM === 0 && left === f.park ? f.park : { ...left, cashM: f.park.cashM - billM }
  answeredPark.set(b.answers, { of: f.park, shown })
  return shown
}

/** `sure`: the day sounds a siren even when no die does (`?desk=2`, from the round with keepers on). */
export function flowRunDay(f: Flow, sure = false): Flow {
  // R138 (1): after the last card the days run on, with no number to meet.
  if (f.beat.kind !== 'build' || (f.park.over && !parkOpen(f.park))) return f
  const sirens = sirensOf(f.park)
  const forced = sure && !sirens.length && f.park.round >= 1 ? sureSiren(f.park) : null
  return { ...f, said: null, beat: { kind: 'day', t: 0, queue: sirenTimes(forced ? [forced] : sirens), answers: new Map(), waiting: null } }
}

/** The player's answer to the siren that stopped the day (R118 (2)), or the orders given on the response screen. */
export function flowAnswer(f: Flow, answer: Given): Flow {
  const b = f.beat
  if (b.kind !== 'day' || !b.waiting) return f
  return { ...f, said: null, beat: { ...b, answers: new Map([...b.answers, [b.waiting.pen, answer]]), waiting: null } }
}

/** The core settles the day with the answers given. */
function settle(f: Flow, answers: ReadonlyMap<number, Given>): { park: FbPark; next: Verdict | { kind: 'build' } | Extract<Beat, { kind: 'landed' }>; step: Step; line: string; shown: FbPark; stamped: number | undefined } {
  const sirens = sirensOf(f.park)
  // The day's sirens are read again here, so an answer is matched by its team and rounds.
  const chosen = sirens.map((s): Given => {
    const given = answers.get(s.pen)
    if (given !== undefined && 'kind' in given) return given
    return s.answers.find((a) => given !== undefined && a.team === given.team && a.rounds === given.rounds) ?? s.answers[0]!
  })
  // Escapes the day had beside its dice's (flowRunDay's `sure`).
  const beside = [...answers].flatMap(([pen, a]) => ('kind' in a && a.kind === 'escape' && !sirens.some((s) => s.pen === pen) ? [[pen, a.result] as const] : []))
  const demand = roundOf(f.park).guests
  const ran = runDay(f.park, (_p, s) => {
    const c = chosen[sirens.findIndex((x) => x.pen === s.pen)]
    if (c !== undefined && 'kind' in c) return c
    return s.answers.find((a) => c !== undefined && a.team === c.team && a.rounds === c.rounds) ?? s.answers[0]!
  }, beside.map(([, result]) => result))
  const r = ran.report
  // The day's own park: its takings in, its bills paid, the day moved on; the next round's grant and lanes wait for its letter.
  const billsM = r.breakouts.reduce((n, b) => n + b.billM, 0)
  const shown: FbPark = ran.park.round === f.park.round ? ran.park : { ...f.park, day: r.day, cashM: f.park.cashM + r.takingsM - r.upkeepM - billsM, breakouts: ran.park.breakouts }
  // A near miss is a card of its own, as a bridge is (R127 (1)): the round runs one day more.
  const stamp: Stamp | null = r.verdict === 'running' ? (r.late ? 'late' : null) : r.verdict
  const open = parkOpen(f.park)
  // The IPO's number met before the bell: stamped that day, once (Verdict.early).
  const early = !open && stamp === null && f.park.round === CUT_AFTER_ROUND && f.stamped !== f.park.round && r.counted >= demand && ran.park.round === f.park.round && !ran.park.over
  const decided: Verdict | { kind: 'build' } = early
    ? { kind: 'verdict', round: f.park.round, stamp: 'met', late: false, nearMiss: null, counted: r.counted, demand, byDay: f.park.deadline, shown, early: true }
    : stamp === null || open
    ? { kind: 'build' }
    : { kind: 'verdict', round: f.park.round, stamp, late: stamp === 'met' && f.park.late, nearMiss: r.nearMiss, counted: r.counted, demand, byDay: stamp === 'bridge' || stamp === 'late' ? ran.park.deadline : f.park.deadline, shown: stamp === 'late' ? ran.park : shown }
  return {
    park: ran.park,
    next: r.landed ? { kind: 'landed', then: decided } : decided,
    step: dayStep(sirens, chosen, beside),
    line: (open ? OPEN_DAY(r) : r.late ? DAY_LATE(r, demand) : r.verdict === 'met' && f.park.late ? MET_LATE_LINE(r, demand) : DAY_END[r.verdict](r, demand)) +
      DAY_MONEY(r.takingsM - r.upkeepM - billsM) +
      MENDED(r.mended.map((id) => f.park.pens.find((p) => p.id === id)?.name ?? '').filter((n) => n !== '')),
    shown,
    stamped: early ? f.park.round : f.stamped,
  }
}

/** The day's step: each siren's answer, and the orders of those answered on the response screen. */
function dayStep(sirens: readonly Siren[], chosen: readonly Given[], beside: readonly (readonly [number, EscapeResult])[]): Step {
  const answers = sirens.flatMap((s, i) => {
    const c = chosen[i]!
    return 'kind' in c ? [] : [[s.pen, c.team, c.rounds] as const]
  })
  const responses = sirens.flatMap((s, i) => {
    const c = chosen[i]!
    return 'kind' in c && c.kind === 'response' ? [[s.pen, c.orders] as const] : []
  })
  const escapes = [...sirens.flatMap((s, i) => {
    const c = chosen[i]!
    return 'kind' in c && c.kind === 'escape' ? [[s.pen, c.result] as const] : []
  }), ...beside]
  return { kind: 'day', answers, ...(responses.length ? { responses } : {}), ...(escapes.length ? { escapes } : {}) }
}

/** The clock moves on: the day runs to its next siren or its end; the day's line gives way to the verdict. */
export function flowTick(f: Flow, seconds: number): Flow {
  const b = f.beat
  if (b.kind === 'closing') {
    const left = b.left - seconds
    return left > 0 ? { ...f, said: null, beat: { ...b, left } } : { ...f, said: null, beat: b.next }
  }
  if (b.kind !== 'day' || b.waiting) return f.said ? { ...f, said: null } : f
  const t = b.t + seconds / FB_VIEW.daySeconds
  // The next siren not yet answered stops the day where it sounds.
  const next = b.queue[b.answers.size]
  if (next && next.at <= t) return { ...f, said: null, beat: { ...b, t: next.at, waiting: next.siren } }
  if (t < 1) return { ...f, said: null, beat: { ...b, t } }
  const s = settle(f, b.answers)
  const wait = s.next.kind === 'verdict' || s.next.kind === 'landed' ? FB_VIEW.dayEndSeconds * FB_VIEW.verdictAfter : 0
  return recorded(f, s.step, { park: s.park, stamped: s.stamped, beat: wait > 0 ? { kind: 'closing', left: wait, next: s.next, shown: s.shown } : s.next, said: { text: s.line, seconds: FB_VIEW.dayEndSeconds } })
}

/** A run replayed step by step, as the player played it (a reload). */
export function flowReplay(run: FbRun): Flow {
  let f = flowStart(run.seed)
  for (const step of run.steps) {
    if (step.kind === 'act') {
      const out = act(f.park, step.action)
      f = { ...f, park: out.ok ? out.park : f.park, steps: [...f.steps, step], ...(out.ok && nightAhead(out.park) ? { beat: { kind: 'end' } as const } : {}) }
    } else if (step.kind === 'read') f = flowRead(f)
    else if (step.kind === 'night') f = flowMorning(f, step.report) ?? { ...f, steps: [...f.steps, step] }
    else {
      const answers = new Map<number, Given>((step.escapes ?? []).map(([pen, result]) => [pen, { kind: 'escape', result }]))
      for (const [pen, given] of sirensOf(f.park).flatMap((s): (readonly [number, Given])[] => {
        const orders = step.responses?.find(([pen]) => pen === s.pen)?.[1]
        if (orders) return [[s.pen, { kind: 'response', orders }] as const]
        const given = step.answers.find(([pen]) => pen === s.pen)
        const a = given && s.answers.find((x) => x.team === given[1] && x.rounds === given[2])
        return a ? [[s.pen, a] as const] : []
      })) if (!answers.has(pen)) answers.set(pen, given)
      const s = settle(f, answers)
      f = { ...f, park: s.park, beat: s.next, stamped: s.stamped, steps: [...f.steps, step] }
    }
  }
  return { ...f, said: null }
}
