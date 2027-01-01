/** An island played by a scripted player on the zoo's clock at its first speed: what he did and when, what happened, and how the island stood at each day's end. */
import { played } from '../playsBy.ts'
import { RUN_CLOCK } from '../data/running.ts'
import { commander, type CommanderName } from '../control/commanders.ts'
import { playEscape } from '../control/escape.ts'
import { resultOf } from '../control/result.ts'
import { DAY_TICKS, ofDay } from '../running/clock.ts'
import { landIsle, type AreaAct } from './acts.ts'
import { bigNow } from './bigOne.ts'
import { dueOut } from './escapes.ts'
import { farClick } from './farPlayers.ts'
import { fieldOf } from './night.ts'
import type { Breeds } from './breeders.ts'
import { hostMayAsk } from './host.ts'
import type { LooksFor } from './looksFor.ts'
import { nextClick, type Hotels, type IslePlayer } from './players.ts'
import { betterIsle, servedOn } from './servedOn.ts'
import type { Keeping } from '../frontback/serves.ts'
import { readIsle, type HeldBy } from './reading.ts'
import { actOn, enterIsle, isleRuns, startIsle, tickIsle, walkOf, type IsleRun } from './run.ts'
import { areaOf, type Happened, type Isle, type ZooLeft } from './state.ts'

export interface PlayedAct { readonly tick: number; readonly act: AreaAct; readonly priceM: number }
export interface DayRow { readonly day: number; readonly cashM: number; readonly guests: number; readonly wanted: number; readonly rooms: number; readonly heldBy: HeldBy; readonly inM: number; readonly outM: number; readonly areas: number; readonly pens: number; readonly beds: number; readonly spentM: number }
export interface IsleGame { readonly isle: Isle; readonly run: IsleRun; readonly acts: readonly PlayedAct[]; readonly happened: readonly (Happened & { readonly tick: number })[]; readonly rows: readonly DayRow[]; readonly cutAt: number | null }

/** A person looks and places about this often: a click every so many seconds of play at the soonest. */
const SECONDS_A_CLICK = 10
/** Choosing an egg, selling or sending somebody off, putting two together is a page read and a click, with no place to look for. */
const SECONDS_A_CHOICE = 4
const isChoice = (a: AreaAct): boolean => ['egg', 'young', 'send', 'sellCrate', 'want', 'ask', 'breed', 'pair', 'write', 'nudge', 'loan'].includes(a.do) && !(a.do === 'young' && a.to === 'crate')

export interface PlayOptions {
  /** Who sits at the control screen when an animal is out; null: nothing gets out. */
  readonly desk?: CommanderName | null
  /** The night when the big one comes: over, with this many pens broken; false: it never comes. */
  readonly night?: boolean
  /** How he breeds (breeders.ts); absent: not at all, but for the hatchery's own houses. */
  readonly breeds?: Breeds
  /** From this day on he has told the nurse what he looks for (looksFor.ts). */
  readonly tells?: { readonly day: number; readonly looks: LooksFor }
  /** He tells the hotel manager yes as he asks (host.ts, R422). */
  readonly host?: boolean
  /** He looks once a month for a gondola from zone to zone that pays (farPlayers.ts), and buys it before anything else. */
  readonly far?: boolean
  /** Where his hotels stand (players.ts); he sees to rooms and planes himself then, so without `host`. */
  readonly hotels?: Hotels
  /** How he has his animals served (frontback/serves.ts); absent: by tunnels, with a walk all round, where that pays. */
  readonly keepers?: Keeping
  /** Hears the island after every tick. */
  readonly onTick?: (r: IsleRun) => void
}

export const playIsle = (seed: number, zoo: ZooLeft, player: IslePlayer, days: number, options: PlayOptions = {}): IsleGame => {
  const play = (): IsleGame => playOn(startIsle(landIsle(seed, zoo)), player, days, options)
  // Whoever hears each tick of it has to be there.
  if (options.onTick) return play()
  const { run, ...game } = played('isle', [seed, zoo, player, days, options], (): Omit<IsleGame, 'run'> & { run?: IsleRun } => play())
  // The run itself goes on from where it is, with guests on their way from zone to zone who are in no record of it: one that was kept is played for that.
  let on = run
  return { ...game, get run() { return (on ??= play().run) } }
}

/** The same from an island that stands already, so many days on: a player's own, kept. */
export function playOn(r: IsleRun, player: IslePlayer, days: number, { desk = null, night = false, breeds = 'none', tells, host = false, far = false, hotels, keepers = 'back', onTick }: PlayOptions = {}): IsleGame {
  const acts: PlayedAct[] = [], happened: (Happened & { tick: number })[] = [], rows: DayRow[] = []
  let told = r.told, cutAt: number | null = null, lookedOn = -1, servedOnDay = -1
  let free = r.tick
  const until = r.tick + days * DAY_TICKS
  while (r.tick < until) {
    if (tells && r.isle.day >= tells.day && !r.isle.bred.looks) actOn(r, { do: 'looks', looks: tells.looks })
    if (host && hostMayAsk(r.isle)) { actOn(r, { do: 'host', says: 'asks' }); actOn(r, { do: 'host', says: 'yes' }) }
    if (r.tick >= free && r.tick % RUN_CLOCK.ticksASecond === 0) {
      const looks = far && r.isle.day !== lookedOn
      if (looks) lookedOn = r.isle.day
      // Once a month he goes over what stands.
      const goesOver = keepers === 'tunnel' && r.isle.day !== servedOnDay
      if (goesOver) servedOnDay = r.isle.day
      const chosen = (looks ? farClick(r.isle) : null) ?? (goesOver ? betterIsle(r.isle) : null) ?? nextClick(r.isle, player, breeds, hotels), act = chosen && keepers === 'tunnel' ? servedOn(r.isle, chosen) : chosen
      const out = act && actOn(r, act)
      if (act && out?.ok) acts.push({ tick: r.tick, act, priceM: out.priceM })
      free = r.tick + (act && isChoice(act) ? SECONDS_A_CHOICE : SECONDS_A_CLICK) * RUN_CLOCK.ticksASecond
    }
    tickIsle(r)
    if (desk && !r.escape) {
      const due = dueOut(r)
      if (due) enterIsle(r, { tick: r.tick, kind: 'out', ...due })
    }
    if (r.escape && !isleRuns(r)) {
      enterIsle(r, { tick: r.tick, kind: 'result', result: resultOf(playEscape(fieldOf(areaOf(r.isle, r.escape.area)!), r.escape.case, commander(desk ?? 'good'))) })
    }
    if (night && bigNow(r)) {
      cutAt = r.tick
      enterIsle(r, { tick: r.tick, kind: 'big' })
      const pens = areaOf(r.isle, 'landing')!.site.pens.slice(0, 3).map((p) => p.id)
      enterIsle(r, { tick: r.tick, kind: 'morning', report: { ending: 'escape', broken: pens, fallen: [] } })
    }
    for (const h of r.events.slice(Math.max(0, r.events.length - (r.told - told)))) happened.push(h)
    told = r.told
    onTick?.(r)
    if (ofDay(r.tick) === 0) {
      const read = readIsle(r.isle), last = r.isle.nights.at(-1)
      rows.push({ day: r.isle.day, cashM: r.isle.cashM, guests: r.isle.guests, wanted: read.wanted, rooms: read.rooms, heldBy: read.heldBy, inM: last?.inM ?? 0, outM: last?.outM ?? 0, areas: r.isle.areas.length, pens: r.isle.areas.reduce((n, a) => n + a.site.pens.length, 0), beds: read.beds, spentM: acts.reduce((n, x) => n + x.priceM, 0) - (rows.reduce((n, x) => n + x.spentM, 0)) })
    }
  }
  return { isle: r.isle, run: r, acts, happened, rows, cutAt }
}
export { walkOf }
