/**
 * How much of the picture this computer can have (R464): told of every picture that was drawn, it says how many steps of detail stand given up. Two rows of steps: what the card has to do (`card`: dots)
 * and what the page has to do (`page`: how much of what is far off is worked out, and how often). It pulls on the side that is late, looks whether that helped, and gives back slowly what it took quickly.
 * Nothing here knows of a browser or of what a step is: levers.ts says what each means, meter.ts measures and hands on.
 *
 * What was taken from others who wrote about this: windows of some 45 pictures judged by the 75th of a hundred and not by the mean, and the pictures right after a change left out (dev.to, "A pixel-ratio
 * governor for Three.js that doesn't trust 60 fps"); down after about a second, up after eight with room, and a step up that failed waits longer each time (the same, "Adaptive Graphics Quality in a
 * Three.js Game", and steady-canvas); time won on the side that does not hold the picture up is no progress, and a picture rate the browser itself caps is no trouble (a review of candy_world, 2252).
 */

/** One picture that counts. `makes`: simpler forms are being made and are not there yet, so that it says nothing of what they are worth. `gap`: ms since the one before; `tick`: ms since the browser last asked for one, whether one was drawn then or not; `page`: ms the page's thread was at it; `card`: ms the card was, where the browser says so. */
export interface Told { readonly gap: number; readonly tick: number; readonly page: number; readonly card: number | null; readonly makes?: boolean }
/** `page`, `card`: what each has to do. `form`: everything in the form its size on the screen asks for (src/gfx/form), two steps, off and on: less for the card, and some work more for the page, and nobody sees it. */
export type Side = 'page' | 'form' | 'card'
/** What is left of a side's work at each of its steps, the first 1: a guess to begin with, and made better by what each step was seen to do. */
export type Levers = Readonly<Record<Side, readonly number[]>>

/** What is kept in the browser of where it came to rest. */
export interface Rest { readonly page: number; readonly form: number; readonly card: number; readonly pace: number }

/** What can be given back: a step of a side, or a quicker pace. */
export type Back = Side | 'pace'
/** What is known of each as to giving it back. */
interface Given {
  /** When it was given back last, until that is taken again; and when it was taken again, of late. */
  readonly at: number | null
  readonly taken: readonly number[]
  /** Taken again twice in a short while, as on a computer on which other programs come and go: it is left alone, and this is the most a picture has taken since, ms, with everything drawn; and for how many seconds in a row it has taken plainly less. */
  readonly left: number | null
  readonly less: number
}

/** `from`: the step it stood at when the trouble began, to go back to; `was`: the one before this. */
interface Look { readonly side: Side; readonly from: number; readonly was: number; readonly before: number; readonly gap: number; readonly misses: number }
export interface Even {
  /** Steps given up on each side. */
  readonly page: number
  readonly form: number
  readonly card: number
  /** Till when what is not made yet is waited for; and where it took longer, what a picture took the card before, with everything drawn: to be judged by when it is there. */
  readonly waits: number
  readonly unsure: number | null
  /** Every how manieth picture of the screen is drawn: 1 but on a screen faster than it can follow, or at a slower pace. */
  readonly every: number
  /** How many pictures a second it aims at: 0 sixty, 1 thirty, where sixty cannot be had with everything given up, 2 twenty, where thirty cannot. */
  readonly pace: number
  /** Seconds in a row in which that was not had and nothing more could be given up. */
  readonly bad: number
  /** Ms from one picture of the screen to the next, as it is known by now. */
  readonly screen: number
  /** Seconds told of in all; how many of the next pictures count for nothing, and till when at the most; and until when none does. */
  readonly clock: number
  readonly skip: number
  readonly skips: number
  readonly deaf: number
  readonly seen: readonly Told[]
  /** Seconds in a row with room; and how many each side has to have before it is tried again. */
  readonly ease: number
  readonly wait: Readonly<Record<Back, number>>
  readonly given: Readonly<Record<Back, Given>>
  /** A step down being looked at; a step up (or back to a quicker pace) that may prove too much. */
  readonly look: Look | null
  readonly up: { readonly side: Back; readonly at: number; readonly page: number; readonly form: number; readonly card: number } | null
  /** Until when a side that did not help is left alone, and how long next time. */
  readonly idle: Readonly<Record<Side, number>>
  readonly rest: number
  readonly levers: Levers
}

export const EVEN = {
  /** Sixty a second; and no screen is taken for faster than this. */
  aim: 1000 / 60, fastest: 1000 / 260,
  /** A picture later than so many times its due is late; one in so many late is trouble; fewer than one in so many, all is well. */
  late: 1.4, trouble: 0.12, well: 0.03,
  /** A window: seconds, and pictures at the least; and where they are so few that this would take too long, so many seconds and so few. */
  window: 0.75, least: 8, long: 2.5, few: 3,
  /** A gap longer than this, ms, and so many times the longest of the last so many, is a halt and no picture. */
  halt: 1000, halts: 4, lately: 6,
  /** Pictures left out after a change, or as many as come in so many seconds. */
  settle: 10, settles: 1.2,
  /** The share of a picture's time a side may fill: more, and it is that side that is late; what a step down goes for; what a step up may come to; and less than what is no matter at all. */
  full: 0.75, goal: 0.82, room: 0.7, early: 0.45,
  /** The least share of the longest there is in a picture, the card's time or else the picture's own, that makes the page what holds it up: 13 ms are most of 17, and nothing where a picture takes 600. */
  part: 0.45,
  /** Of a picture that is late both together are at least so much, or what is said of the card is not true: a processor that draws answers too, with some time that has nothing to do with it. */
  told: 0.4,
  /** Seconds of ease before a step up, and the longest that grows to. */
  ease: 8, longest: 512,
  /** Seconds that count for nothing as the game opens, and as he comes to be somewhere else in it: things are made then that are made once. */
  opens: 2.5, comes: 1.5,
  /** In its first seconds after that it goes as far down at once as it reckons it has to. */
  first: 6,
  /** Seconds the forms have to be made in, before it is judged what they are worth. */
  makes: 4,
  /** Trouble within so many seconds of a step up is that step's. */
  blame: 4,
  /** What had to be taken again so many times in so many seconds is left alone while he is at that place, or until a picture has taken no more than this share of what it took then for so many seconds. */
  twice: 2, within: 120, plainly: 2 / 3, calm: 30,
  /** Seconds a side that did not help is left alone, at first. */
  idle: 60,
  /** The slowest pace, an even twenty; and the seconds thirty has not been had for when it goes there. */
  slowest: 2, sinks: 4,
  /** Steps on one side that may help nothing before the other is tried; and what counts as help. */
  misses: 2, helps: 0.04,
} as const

const NEVER: Given = { at: null, taken: [], left: null, less: 0 }, NONE = { page: NEVER, form: NEVER, card: NEVER, pace: NEVER } as const, WAITS = { page: EVEN.ease, form: EVEN.ease, card: EVEN.ease, pace: EVEN.ease } as const

/** As it begins: at what this browser came to rest at last time, or with everything. What was kept before there were forms does not count: it has fewer dots than are needed now. */
export const begins = (levers: Levers, kept: Rest | null = null): Even => {
  const rest = kept?.form === undefined ? null : kept, step = (side: Side): number => Math.max(0, Math.min(levers[side].length - 1, Math.round(rest?.[side] ?? 0) || 0)), pace = Math.max(0, Math.min(EVEN.slowest, Math.round(rest?.pace ?? 0) || 0))
  return { page: step('page'), form: step('form'), card: step('card'), waits: EVEN.opens + EVEN.makes, unsure: null, every: pace + 1, pace, bad: 0, screen: EVEN.aim, clock: 0, skip: EVEN.settle, skips: EVEN.settles, deaf: EVEN.opens, seen: [], ease: 0, wait: WAITS, given: NONE, look: null, up: null, idle: { page: 0, form: 0, card: 0 }, rest: EVEN.idle, levers }
}
export const restOf = ({ page, form, card, pace }: Even): Rest => ({ page, form, card, pace })

/** Something happened that says nothing of this computer: a tab he left, a cut, a part being fetched; and for so many seconds nothing does. */
export const interrupted = (e: Even, seconds = 0): Even => ({ ...e, seen: [], skip: EVEN.settle, skips: e.clock + EVEN.settles, deaf: Math.max(e.deaf, e.clock + seconds) })

/** Whether nothing was drawn for a while, and not one picture for long: a slow computer's long ones come again and again, with short ones between, for its browser asks twice after each. */
export const halts = (since: number, lately: readonly number[]): boolean => since > EVEN.halt && since > EVEN.halts * Math.max(0, ...lately)

/** He is somewhere else in the game: what is made there once counts for nothing, and what was left alone may be tried again. */
export const elsewhere = (e: Even): Even => ({ ...interrupted(e, EVEN.comes), given: NONE, wait: WAITS, waits: e.clock + EVEN.comes + EVEN.makes })

const upTo = (all: readonly number[], share: number): number => { const s = [...all].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * share))]! }
const mean = (all: readonly number[]): number => all.reduce((n, v) => n + v, 0) / all.length
/** How many of the screen's pictures make one of ours: as many as still give sixty a second, or thirty, or twenty. */
const everyOf = (screen: number, pace: number): number => Math.max(1, Math.floor(((pace + 1) * EVEN.aim) / screen + 0.15))

interface Window { readonly makes: boolean; readonly due: number; readonly late: number; readonly gap: number; readonly page: number; readonly card: number | null }
function judged(e: Even, seen: readonly Told[]): Window {
  // The longest of them counts for nothing: one long picture alone is no trouble.
  const longest = seen.reduce((k, t, i) => (t.gap > seen[k]!.gap ? i : k), 0), all = seen.filter((_, i) => i !== longest), cards = all.flatMap((t) => (t.card === null ? [] : [t.card]))
  // On a screen faster than sixty it is even or it is not; for sixty alone something is given up.
  const own = e.every * e.screen, due = e.every < everyOf(e.screen, e.pace) ? own : Math.max(own, (e.pace + 1) * EVEN.aim)
  const gap = mean(all.map((t) => t.gap)), page = upTo(all.map((t) => t.page), 0.75), says = cards.length * 2 > all.length ? upTo(cards, 0.75) : null
  return { makes: seen.some((t) => t.makes === true), due, late: all.filter((t) => t.gap > due * EVEN.late).length / all.length, gap, page, card: says !== null && gap > due * EVEN.late && page + says < gap * EVEN.told ? null : says }
}

/** The page takes more than that share of the time there is, and is what holds the picture up. */
const pageLate = (w: Window, share: number): boolean => w.page > w.due * share && w.page > (w.card ?? w.gap) * EVEN.part
const lowest = (e: Even, s: Side): boolean => e[s] >= e.levers[s].length - 1
/** Whether a step of that side is worth trying: it has one left, was not found useless just now, and is not known to be done long before the picture is due while the other is not. */
const may = (e: Even, w: Window, s: Side): boolean => {
  const early = (ms: number | null): boolean => ms !== null && ms < w.due * EVEN.early
  // Whatever makes work for the page is not tried where that is late.
  if (s === 'form' && pageLate(w, EVEN.full)) return false
  // Nor are dots given up where the page alone takes longer than there is, whatever the card does.
  if (s === 'card' && pageLate(w, 1)) return false
  return !lowest(e, s) && e.idle[s] <= e.clock && !(early(s === 'page' ? w.page : w.card) && !early(s === 'page' ? w.card : w.page) && w.card !== null)
}
/** What holds the picture up: the side whose own time fills it; where the browser does not tell the card's, that is reckoned from a page that is done early. */
function sideOf(w: Window): Side {
  if (w.card !== null && w.card > w.page && w.card > w.due * EVEN.full * 0.8) return 'card'
  if (pageLate(w, EVEN.full)) return 'page'
  // Neither of them is late by its own clock: it is the way between them, which the page's many calls fill.
  return w.card !== null ? 'page' : 'card'
}
/** What is tried, in turn, by what holds the picture up: of a late card first what nobody sees. */
const orderOf = (w: Window): readonly Side[] => (sideOf(w) === 'card' ? ['form', 'card', 'page'] : ['page', 'card'])
/** And when one of them was no help, the others. */
const OTHERS: Readonly<Record<Exclude<Side, 'form'>, readonly Side[]>> = { page: ['form', 'card'], card: ['page'] }
/** The time that side takes, as far as it can be known. */
const costOf = (w: Window, s: Side): number => (s === 'page' ? w.page : w.card ?? w.gap)
/** The step at which it would take as long as it should: the next one, or in its first seconds, or where far too much is to be done, all of them at once. */
function goesTo(e: Even, s: Side, cost: number, due: number): number {
  const all = e.levers[s], now = e[s], last = all.length - 1, far = cost > due * 1.6 || e.clock < EVEN.opens + EVEN.first
  if (!far) return Math.min(last, now + 1)
  for (let k = now + 1; k < last; k++) if ((cost * all[k]!) / all[now]! <= due * EVEN.goal) return k
  return last
}
/** What a picture would take of the side with everything drawn; of the pace, of whichever side takes longer. */
const wholeOf = (e: Even, w: Window, b: Back): number => (b === 'pace' ? Math.max(wholeOf(e, w, 'page'), wholeOf(e, w, 'card')) : b === 'page' ? w.page / e.levers.page[e.page]! : costOf(w, 'card') / (e.levers.card[e.card]! * e.levers.form[e.form]!))
/** One of them has to be taken again, if it had been given back: next time it waits twice as long, however long this time it held. */
function taken(e: Even, w: Window, b: Back): Even {
  const g = e.given[b]
  if (g.at === null) return e
  const all = [...g.taken.filter((t) => t > e.clock - EVEN.within), e.clock]
  return { ...e, wait: { ...e.wait, [b]: Math.min(EVEN.longest, e.wait[b] * 2) }, given: { ...e.given, [b]: { at: null, taken: all, left: all.length >= EVEN.twice ? wholeOf(e, w, b) : g.left, less: 0 } } }
}
/** Some seconds with ease: what is left alone may be tried again once that has plainly been another load for long enough. */
function calmer(e: Even, w: Window, long: number): Even {
  const given = { ...e.given }, wait = { ...e.wait }
  for (const b of ['page', 'form', 'card', 'pace'] as const) {
    const g = given[b]
    if (g.left === null) continue
    // The most since then: in the window it was taken again in, whatever came had only begun.
    const takes = wholeOf(e, w, b), left = Math.max(g.left, takes), less = takes <= left * EVEN.plainly ? g.less + long : 0
    given[b] = less >= EVEN.calm ? NEVER : { ...g, left, less }
    if (less >= EVEN.calm) wait[b] = EVEN.ease
  }
  return { ...e, given, wait }
}
const settled = (e: Even, to: Partial<Even>): Even => ({ ...e, seen: [], skip: EVEN.settle, skips: e.clock + EVEN.settles, ease: 0, ...to })
const gives = (was: Even, w: Window, side: Side, misses = 0): Even => {
  const e = taken(was, w, side), cost = costOf(w, side)
  return settled(e, { [side]: goesTo(e, side, cost, w.due), look: { side, from: misses && e.look ? e.look.from : e[side], was: e[side], before: cost, gap: w.gap, misses }, up: null, ...(side === 'form' ? { waits: e.clock + EVEN.makes } : {}) })
}
/** The page is late, and the choosing of forms is its work: that is taken off it first. Null: it is not on, or was found to be worth it just now. */
const unforms = (e: Even, w: Window): Even | null => (e.form === 0 || e.idle.form > e.clock || !pageLate(w, EVEN.full) || sideOf(w) !== 'page' ? null
  : settled(e, { form: 0, idle: { ...e.idle, form: e.clock + e.rest }, look: { side: 'form', from: e.form, was: e.form, before: w.page, gap: w.gap, misses: 0 }, up: null }))
/** Everything has been tried: an even thirty; and where that is not had for some seconds either, an even twenty. Below that nothing more is tried for a while. */
function atRest(was: Even, w: Window, long: number, from: Pick<Even, 'page' | 'form' | 'card'>): Even {
  const e = was.pace < EVEN.slowest && (was.pace === 0 || was.bad + long >= EVEN.sinks) ? taken(was, w, 'pace') : was, rest = Math.min(EVEN.longest, e.rest * 2), bad = e.bad + long
  if (e.pace === EVEN.slowest) return settled(e, { look: null, up: null, idle: { page: e.clock + e.rest, form: e.clock + e.rest, card: e.clock + e.rest }, rest })
  if (e.pace > 0 && bad < EVEN.sinks) return { ...e, ...from, look: null, up: null, bad }
  return settled(e, { ...from, pace: e.pace + 1, every: everyOf(e.screen, e.pace + 1), bad: 0, look: null, up: null, idle: { page: 0, form: 0, card: 0 }, wait: { ...e.wait, pace: w.page < w.due ? e.wait.pace : e.wait.pace * 2 }, rest })
}

/** How fast the screen is: faster than was thought where a good part of the times it asked lie close together at less. Some alone say nothing: after a long picture a browser may ask again at once. */
function screenOf(was: number, ticks: readonly number[]): number {
  const quick = upTo(ticks, 0.1), like = ticks.filter((t) => t > quick * 0.9 && t < quick * 1.15)
  return quick >= EVEN.fastest && quick < was * 0.9 && like.length * 3 >= ticks.length ? mean(like) : was
}

/** One more picture. */
export function next(was: Even, told: Told): Even {
  const clock = was.clock + told.gap / 1000
  if ((was.skip > 0 && was.clock < was.skips) || clock < was.deaf) return { ...was, clock, skip: Math.max(0, was.skip - 1) }
  if (told.makes && was.form > 0 && clock < was.waits) return { ...was, clock, seen: [], skip: EVEN.settle, skips: clock + EVEN.settles }
  const seen = [...was.seen, told], e: Even = { ...was, clock, seen }, long = seen.reduce((n, t) => n + t.gap, 0) / 1000
  if (!(long >= EVEN.window && seen.length >= EVEN.least) && !(long >= EVEN.long && seen.length >= EVEN.few)) return e
  const screen = screenOf(e.screen, seen.map((t) => t.tick)), w = judged({ ...e, screen }, seen), now: Even = { ...e, screen, seen: [] }
  if (now.unsure === null || w.makes || now.form === 0) return decided(now.form === 0 ? { ...now, unsure: null } : now, w, long)
  // They are there now, and were not when the next thing was tried: worth it, or off again.
  const is = w.card === null ? 0 : w.card / now.levers.card[now.card]!
  return is < now.unsure * (1 - EVEN.helps) ? decided({ ...now, unsure: null }, w, long) : settled(now, { form: 0, unsure: null, idle: { ...now.idle, form: now.clock + EVEN.longest }, look: null })
}

function decided(was: Even, w: Window, long: number): Even {
  if (w.late <= EVEN.trouble) return eased(was, w, long)
  const { page, form, card, pace } = was.given, e: Even = { ...was, given: { page: { ...page, less: 0 }, form: { ...form, less: 0 }, card: { ...card, less: 0 }, pace: { ...pace, less: 0 } } }
  // A screen faster than sixty that is not followed evenly: nothing is given up for that, every second of its pictures is drawn.
  if (e.every < everyOf(e.screen, e.pace)) return settled(e, { every: everyOf(e.screen, e.pace), look: null })
  if (e.up && e.clock - e.up.at < EVEN.blame) {
    const { side, page, form, card } = e.up, back = taken(e, w, side)
    // Dots given back were too much: what nobody sees goes first, before they are taken again.
    if (side === 'card' && orderOf(w)[0] === 'form' && may(e, w, 'form')) return gives({ ...e, up: null }, w, 'form')
    return side === 'pace' ? settled(back, { page, form, card, pace: e.pace + 1, every: everyOf(e.screen, e.pace + 1), up: null }) : settled(back, { page, form, card, up: null })
  }
  if (e.look) {
    // Forms were put on for the card, or taken off for the page; and time won for the card is no help if the page is late by it.
    const { side, before, gap, from, misses } = e.look, off = side === 'form' && e.form < from, own = off ? w.page : costOf(w, side), late = side === 'form' && !off && sideOf(w) === 'page'
    const helped = w.gap < gap * (1 - EVEN.helps) || (before > w.due * EVEN.early && own < before * (1 - EVEN.helps) && !late)
    // Not there yet: nobody can say, and the next thing does not wait for it.
    if (side === 'form' && !off && w.makes) {
      const then = orderOf(w).find((s) => may(e, w, s)), open: Even = { ...e, unsure: before / e.levers.card[e.card]! }
      return then ? gives(open, w, then) : { ...open, look: null }
    }
    // It helped, and not enough: on with whichever is late now. Time won by a side that was done early is no help.
    if (helped) {
      const taught = learnt(e, w), then = orderOf(w).find((s) => may(e, w, s))
      return (side === 'form' ? null : unforms(taught, w)) ?? (then ? gives(taught, w, then) : atRest(taught, w, long, e))
    }
    if (misses + 1 < EVEN.misses && !lowest(e, side)) return gives(e, w, side, misses + 1)
    // It did not: back with it, and the others.
    const back: Even = { ...e, [side]: from, idle: { ...e.idle, [side]: e.clock + e.rest } }
    // Forms are work for the page as well: whatever is next is measured against pictures without them, or it would seem to have helped by their going.
    if (side === 'form') return settled(back, { look: null, up: null })
    const then = OTHERS[side].find((s) => may(back, w, s))
    return then ? gives(back, w, then) : atRest(back, w, long, back)
  }
  const lighter = unforms(e, w)
  if (lighter) return lighter
  const side = orderOf(w).find((s) => may(e, w, s))
  if (side) return gives(e, w, side)
  // Whatever could be done has been, not long ago.
  return e.idle.page > e.clock && e.idle.card > e.clock ? e : atRest(e, w, long, e)
}

/** What a step was seen to leave of the work, taken half as it was guessed and half as it was seen; nothing where the card's time is not told, for the gap between two pictures is not all of it its. */
function learnt(e: Even, w: Window): Even {
  if (!e.look) return e
  const { side, was, before } = e.look, cost = side === 'page' ? w.page : w.card
  if (cost === null || e[side] <= was) return e
  const all = e.levers[side], now = e[side], guessed = all[now]! / all[was]!, is = Math.max(0.2, Math.min(0.99, (guessed + cost / before) / 2)), by = is / guessed
  return { ...e, levers: { ...e.levers, [side]: all.map((v, k) => (k >= now ? v * by : v)) } }
}

function eased(was: Even, w: Window, long: number): Even {
  const e = calmer(learnt(was, w), w, long)
  /** What a side would take with one step given back; nothing is known of a card that is not told of. */
  const fits = (s: Side): boolean => { const cost = s === 'page' ? w.page : w.card; return e[s] > 0 && e.given[s].left === null && (cost === null || (cost * e.levers[s][e[s] - 1]!) / e.levers[s][e[s]]! <= w.due * EVEN.room) }
  const quicker = e.pace * EVEN.aim * EVEN.room, faster = e.pace > 0 && e.given.pace.left === null && w.page <= quicker && (w.card === null || w.card <= quicker), seen = (['page', 'card'] as const).filter(fits)
  // Forms last of all, for they are not seen.
  const back: readonly Side[] = e.page === 0 && e.card === 0 && fits('form') ? ['form'] : seen
  // Dots are given up, and what nobody sees was not tried: as on a computer that came to rest before there was such a thing. Where the card's time is told, that can be tried at rest.
  const tries = e.card > 0 && e.form === 0 && w.card !== null && may(e, w, 'form')
  // Ease is seconds in which there was room for something, one after the other.
  const ease = w.late <= EVEN.well && (faster || back.length || tries) ? e.ease + long : 0, on: Even = { ...e, ease, bad: 0, look: null, up: e.up && e.clock - e.up.at < EVEN.blame ? e.up : null }
  const to = (side: Back, what: Partial<Even>): Even => settled(on, { ...what, given: { ...on.given, [side]: { ...on.given[side], at: e.clock } }, up: { side, at: e.clock, page: e.page, form: e.form, card: e.card } })
  // Back to the quicker pace first, where what stands now would go into it.
  if (faster && ease >= e.wait.pace) return to('pace', { pace: e.pace - 1, every: everyOf(e.screen, e.pace - 1) })
  if (tries && ease >= e.wait.form) return settled(on, { form: 1, unsure: w.card! / e.levers.card[e.card]!, waits: e.clock + EVEN.makes })
  // Then the side that stands lower.
  const side = back.filter((s) => ease >= e.wait[s]).sort((a, b) => e[b] / e.levers[b].length - e[a] / e.levers[a].length)[0]
  return side ? to(side, { [side]: e[side] - 1 }) : on
}
