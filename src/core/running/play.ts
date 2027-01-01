/**
 * The scripted builders (frontback/players.ts) on the running clock at a person's pace: they read a letter before
 * they build to it, take their time over each click, and wait for the money while the zoo earns it. What a player
 * meets on the clock is measured with them (tools/play/running.ts); the same seed, builder and pace give the same game.
 */
import { played } from '../playsBy.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { RUN_CLOCK } from '../data/running.ts'
import { createRng, type Rng } from '../rng.ts'
import { act, type Action } from '../frontback/actions.ts'
import { animalPriceM, type FbPark } from '../frontback/park.ts'
import { isShipped, shipM } from '../frontback/coasterAct.ts'
import { emptyPens } from '../frontback/left.ts'
import { PLAYER, TOUCH, newMemo, penOptions, sensibleClick, unlockedSpecies, type PlayerName } from '../frontback/players.ts'
import { moreDraw } from './advice.ts'
import { gardenNow, scatteredLike, type Gardens } from './gardener.ts'
import { commander, type CommanderName } from '../control/commanders.ts'
import { playEscape } from '../control/escape.ts'
import { resultOf, type EscapeResult } from '../control/result.ts'
import { leaseMonth } from '../frontback/move.ts'
import { dueEscape } from './escapes.ts'
import { LINE } from '../data/gondola.ts'
import { COASTER_BUILDER } from './coasterBuilders.ts'
import { LINE_BUILDER, type LineBuilder } from './lineBuilders.ts'
import { askOf } from './rounds.ts'
import { drawsOf } from './sights.ts'
import { enter, runs, startRun, tickRun, type Entry } from './step.ts'
import { towards } from './furtherPlayers.ts'
import { cashOf, type Escape, type Further, type Offer, type Run } from './state.ts'
import { betterZoo, servedBest, type Keeping } from '../frontback/serves.ts'

export interface Pace {
  /** Seconds a person takes over a click, at least and at most; the choice is made when they are up. */
  readonly click: readonly [number, number]
  /** Seconds a letter is read before the first click it asks for. */
  readonly letter: number
  /** Seconds between looks at whether the money is there yet, when there was nothing to do. */
  readonly look: number
  /** The clock's speed he plays at, as a multiple of the first (RUN_CLOCK.speeds); the first when left out. */
  readonly speed?: number
}
/** Strangers on the day by the button took 10 to 30 seconds over a click (docs/play); on a clock a person is quicker. [guess] */
export const PERSON: Pace = { click: [9, 24], letter: 8, look: 4 }
/** Two fresh players of 2026-12-22 (play-run-2, play-run-3): they paused to build and ran the rest at the fastest speed, a whole zoo in 5 to 7 minutes of running clock. */
export const HURRIED: Pace = { click: [0, 1], letter: 0, look: 0.5, speed: 6 }

/** The scripted builders of the zoo by the button, and one who never feeds, turns or moves anything and buys what he fancies. */
export type Builder = PlayerName | 'careless'

/** What a builder does with the closing year: whether he goes on building, pays the lobbyists, takes an offer, and how many months he stays once the island is named. */
export interface Leaving {
  readonly builds: boolean
  readonly lobby: boolean
  readonly takes: (run: Run, offer: Offer) => boolean
  /** Whether he buys DinoTopia's animals. */
  readonly buys: boolean
  readonly goodbye: boolean
  /** He makes for the crossing what he can: each month's half-price animal straight into a crate, and his coasters taken apart and sent. */
  readonly cargo?: boolean
  readonly stays: number
}
const LEAVING: Readonly<Record<Builder, Leaving>> = {
  follower: { builds: false, lobby: true, takes: (_, o) => o.kind !== 'company', buys: true, goodbye: true, stays: 1 },
  optimiser: { builds: true, lobby: false, takes: (_, o) => o.kind !== 'buyer' && o.kind !== 'company', buys: true, goodbye: true, stays: 2 },
  careful: { builds: true, lobby: true, takes: (_, o) => o.kind !== 'buyer' && o.kind !== 'company' && o.kind !== 'camp', buys: true, goodbye: true, stays: 1 },
  careless: { builds: false, lobby: false, takes: () => false, buys: false, goodbye: false, stays: 12 },
}

export interface Played {
  readonly run: Run
  readonly entries: readonly Entry[]
  /** Seconds of play at which each click was made. */
  readonly clicks: readonly { readonly at: number; readonly action: Action }[]
  /** Each escape: the second it came at, and what it came to. */
  readonly escapes: readonly { readonly at: number; readonly result: EscapeResult }[]
}

export interface PlayRunning {
  readonly endsAt?: number | null
  readonly pace?: Pace
  /** Stop after this many days, or at the news of the closure unless `leaves`. */
  readonly days?: number
  /** Play the closing year too, to the last card of the move. */
  readonly leaves?: boolean | Leaving
  /** Leaving, he takes along all that can be paid for (Leaving.cargo). */
  readonly cargo?: boolean
  /** He lays gondolas too, well or carelessly: the first when he has two animals and the money lies about, one more a letter at most. */
  readonly lines?: LineBuilder
  /** He lays a coaster too, once it has come and there is money for one. */
  readonly coasters?: LineBuilder
  /** Who sits at the control screen (control/commanders.ts); 'closed': nothing gets out, for whoever wants a zoo to look at something else in. */
  readonly answers?: CommanderName | 'closed'
  /** What he does with a letter that has come (R308): opens it at once, or lets it lie and builds till it opens itself. */
  readonly post?: 'opens' | 'waits'
  /** Whether he has a party come and look on the letter's own day (R406), when he has met its ask before; he then sees to what it would like first. Left out, he takes the money. */
  readonly further?: (further: Further, run: Run) => boolean
  /** Whether he furnishes the zoo (gardener.ts): hedges and one garden, the same strewn about, or nothing. */
  readonly gardens?: Gardens
  /** How he has his animals served (frontback/serves.ts): by tunnels and with a walk all round where that pays, or as before there were any. */
  readonly keepers?: Keeping
  /** Hears each tick, for the measures. */
  readonly onTick?: (run: Run) => void
}

/** What he fancies, where it first fits, while he has fewer than a pen or two a letter. */
function careless(park: FbPark, rng: Rng): Action | null {
  if (park.pens.length >= 2 + Math.floor(park.round * 0.8)) return null
  const can = unlockedSpecies(park).filter((s) => animalPriceM(park, s) + 3 <= park.cashM)
  const of = can.length ? penOptions(park, [can[rng.int(can.length)]!], () => 'wire', 60, false, false).filter((a) => act(park, a).ok) : []
  return of.length ? of[rng.int(of.length)]! : null
}

export const playRunning = (seed: number, player: Builder, options: PlayRunning = {}): Played => (options.onTick ? playOut(seed, player, options) : played('zoo', [seed, player, options], () => playOut(seed, player, options)))
function playOut(seed: number, player: Builder, options: PlayRunning): Played {
  const { endsAt = 3, pace = PERSON, days = 60, answers = player === 'careless' ? 'idle' : 'first-timer', onTick } = options
  const gardens = options.gardens ?? (player === 'careless' ? 'none' : 'placed')
  const leaves = options.leaves === true ? LEAVING[player] : options.leaves || null, leaving = leaves && options.cargo ? { ...leaves, cargo: true } : leaves
  const run = startRun({ seed, endsAt })
  const entries: Entry[] = []
  const clicks: { at: number; action: Action }[] = []
  const escapes: { at: number; result: EscapeResult }[] = []
  /** The tick the player's quiet began, his time being the clock's at the first speed. */
  const memo = newMemo()
  const rng = createRng(seed).fork(`pace:${player}`)
  const strewn = new Map<string, number>()
  const strew = createRng(seed).fork(`strew:${player}`)
  /** Ticks of the clock in a second of his. */
  const S = RUN_CLOCK.ticksASecond * (pace.speed ?? 1)
  let laid = 0
  const gondola = (park: FbPark): Action | null => {
    if (!options.lines || park.round < LINE.round || laid >= park.round + (run.stage === 'closing' ? 1 : 0) || park.pens.length < 2 || park.cashM < 8) return null
    const a = LINE_BUILDER[options.lines](park, createRng(seed).fork(`line:${laid}:${park.day}`), Math.min(14, park.cashM))
    if (a) laid++
    return a
  }
  let tried = -1
  const coaster = (park: FbPark): Action | null => {
    // One a zoo; he tries once a day until there is one he can pay.
    if (!options.coasters || run.coaster === undefined || park.coasters?.length || park.cashM < 34 || tried === park.day) return null
    tried = park.day
    return COASTER_BUILDER[options.coasters](park, createRng(seed).fork(`coaster:${park.day}`), Math.min(60, park.cashM))
  }
  let offered: Further | null = null, lookedWith = ''
  const wished = createRng(seed).fork(`further:${player}`)
  const knows = options.keepers === 'tunnel'
  const decide = (park: FbPark): Action | null => {
    const a = choose(park)
    return !knows ? a : a ? servedBest(park, a) : betterZoo(park)
  }
  const choose = (park: FbPark): Action | null => {
    const { further } = run, purse = `${park.nextId}:${Math.floor(park.cashM)}`
    // Asked again only when the purse or what stands has changed.
    if (further?.goes && further.shown === undefined && purse !== lookedWith) {
      lookedWith = purse
      const nearer = towards({ park, today: run.today }, further, wished)
      if (nearer) return nearer
    }
    const big = coaster(park)
    if (big) return big
    if (player === 'careless') return careless(park, rng) ?? gondola(park)
    // In the closing year no party asks: whatever still brings more guests, and DinoTopia's animal when he wants it.
    if (run.stage === 'closing') return (leaving?.builds ? sensibleClick(park) : null) ?? gondola(park)
    // Nothing he would do, and the day still short of the ask: what the walk kept away is made up for.
    const ask = askOf(run)
    return PLAYER[player](park, memo) ?? gondola(park) ?? (ask !== null && drawsOf(park) < ask ? moreDraw(park)?.action ?? null : null)
  }
  let due = pace.letter * S
  let letters = 0
  let month = -1
  const asked = new Set<number>()
  const enterNow = (e: Entry): boolean => {
    const ok = enter(run, e)
    if (ok) entries.push(e)
    return ok
  }
  while (run.park.day < days && (run.stage === 'rounds' || (leaving && run.stage === 'closing')) && !run.cut) {
    if (run.escape && !runs(run)) {
      const result = playedBy(run, run.escape, answers as CommanderName)
      escapes.push({ at: run.tick / S, result })
      enterNow({ tick: run.tick, kind: 'result', result })
      continue
    }
    if (run.sealed && options.post !== 'waits') enterNow({ tick: run.tick, kind: 'open' })
    if (run.further && !run.further.goes && run.further.round !== offered?.round) {
      offered = run.further
      if (options.further?.(offered, run)) enterNow({ tick: run.tick, kind: 'further', go: true })
    }
    if (run.park.round !== letters || (run.move && run.move.month !== month)) {
      letters = run.park.round
      month = run.move?.month ?? month
      due = Math.max(due, run.tick + pace.letter * S)
    }
    if (run.tick >= due && !run.escape) {
      // Whoever plays by a script is fond of none of them: the place one has left, or died in (frontback/left.ts), is ground for the next.
      const left = emptyPens(run.park)[0]
      if (left) enterNow({ tick: run.tick, kind: 'act', action: { type: 'sell', id: left.id } })
      const said = leaving && run.stage === 'closing' ? leave(run, leaving, asked, enterNow) : null
      if (said === 'gone') break
      // He builds by the letters, as he always has: what a goal opens before the next one comes is for a person.
      const { opened: _opened, ...asks } = run.park, park: FbPark = { ...asks, cashM: cashOf(run) }
      const action = said === 'did' ? null : decide(park)
      if (action && enterNow({ tick: run.tick, kind: 'act', action })) {
        clicks.push({ at: run.tick / S, action })
        if (player !== 'careless') for (const touch of TOUCH[player](park, action, run.park)) enterNow({ tick: run.tick, kind: 'act', action: touch })
        due = run.tick + Math.round((pace.click[0] + rng.next() * (pace.click[1] - pace.click[0])) * S * (player === 'careless' ? 2 : 1))
      } else due = run.tick + pace.look * S
      // Small things beside the day's click, one at a time.
      if (gardens !== 'none' && run.stage === 'rounds') {
        const now: FbPark = { ...run.park, cashM: cashOf(run) }, laid = gardenNow(now, gardens === 'scattered' ? 'placed' : gardens)
        // The one who strews never has what he went for, and would go for it again for ever: each kind twice at most.
        const kind = laid?.put[0]?.kind, times = kind ? strewn.get(kind) ?? 0 : 0
        const done = laid && gardens === 'scattered' ? (times < 2 ? scatteredLike(now, laid, strew) : null) : laid
        if (done && kind) strewn.set(kind, times + 1)
        if (done) enterNow({ tick: run.tick, kind: 'act', action: done })
      }
    }
    if (!runs(run)) continue
    tickRun(run)
    const out = answers === 'closed' ? null : dueEscape(run)
    if (out) enterNow({ tick: run.tick, kind: 'out', case: out })
    onTick?.(run)
  }
  return { run, entries, clicks, escapes }
}

/** One thing the closing year asks for, done; or gone from the zoo. `asked`: the months whose sale he has looked at. */
function leave(run: Run, how: Leaving, asked: Set<number>, enterNow: (e: Entry) => boolean): 'did' | 'gone' | null {
  const { tick } = run, move = run.move!
  if (how.lobby && move.paid === null && enterNow({ tick, kind: 'lobby' })) return 'did'
  const sale = !asked.has(move.month) ? run.park.sale : undefined
  if (sale) {
    asked.add(move.month)
    const park = { ...run.park, cashM: cashOf(run) }
    if (how.cargo && park.cashM > sale.priceM + 3 && enterNow({ tick, kind: 'act', action: { type: 'ahead' } })) return 'did'
    const action = how.buys && park.cashM > 12 ? penOptions(park, [sale.species], () => 'wire', 40, false, false).find((a) => act(park, a).ok) : undefined
    if (action && enterNow({ tick, kind: 'act', action })) return 'did'
  }
  if (run.offer && run.offer.taken === undefined && (enterNow({ tick, kind: 'offer', take: how.takes(run, run.offer) }) || enterNow({ tick, kind: 'offer', take: false }))) return 'did'
  if (!move.said.includes('lease')) return null
  if (how.goodbye && enterNow({ tick, kind: 'goodbye' })) return 'did'
  if (move.month < leaseMonth(move) + how.stays) return null
  const ship = how.cargo ? run.park.coasters?.find((c) => c.open !== undefined && !isShipped(run.park, c) && shipM(c) <= cashOf(run)) : undefined
  if (ship && enterNow({ tick, kind: 'act', action: { type: 'coaster', do: 'ship', id: ship.id } })) return 'did'
  return enterNow({ tick, kind: 'move' }) ? 'gone' : null
}

/** The escape the run stands at, played to its end by a scripted hand. */
export const playedBy = (run: Run, escape: Escape, who: CommanderName): EscapeResult => resultOf(playEscape(run.park, escape.case, commander(who)))
