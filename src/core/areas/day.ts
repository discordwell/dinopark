/**
 * What a month does to the island besides its guests' walks (R254, R272, R441): the herds breed and eat, the hunters
 * go out, a letter is met as a plane fills the beds or decided at the end of its month, a wish is paid as what it asked for
 * stands. Each is a function from an island to the next; run.ts calls them at their moments (ISLE_MONTH).
 */
import type { Books } from '../running/books.ts'
import { HEARTS, HOLD, ISLE_MONTH, LATE, LETTERS, LETTER_ONCE, LOAN, RANGE, type HeartId } from '../data/areas.ts'
import { WISH_GIVES } from '../data/breeding.ts'
import { HUNTER } from '../data/island.ts'
import { createRng } from '../rng.ts'
import { MONTH_TICKS, months, ofMonth } from '../running/clock.ts'
import { asksNow } from './ask.ts'
import { bornTo } from './calves.ts'
import { withJars } from './laboratory.ts'
import { rangeLand, rangeNight, suggestedKeep, touching } from './range.ts'
import { namedIn, settledRange } from './roamers.ts'
import { staying } from './ownDay.ts'
import { readIsle } from './reading.ts'
import { groundOf } from './site.ts'
import { letterNow, withArea, inOrder, type Area, type Happened, type Isle, type LetterOutcome, type Range } from './state.ts'
import { whereOf } from './where.ts'
import { orderOf, wishNow } from './wishes.ts'

export interface Passed { readonly isle: Isle; readonly happened: readonly Happened[] }

/** One thing done to every area's ranges, and the money of it. */
function overRanges(isle: Isle, each: (area: Area, happened: Happened[]) => readonly [Area, number]): Passed & { readonly paidM: number } {
  const happened: Happened[] = []
  let next = isle, paidM = 0
  for (const area of isle.areas) {
    if (!area.ranges.length) continue
    const [stepped, paid] = each(area, happened)
    paidM += paid
    if (stepped !== area) next = withArea(next, stepped)
  }
  return { isle: next, happened, paidM }
}

/** Once a month every herd breeds toward what its ground feeds, and what hunts it eats and has young, or starves. */
export const herds =(isle: Isle): Passed => overRanges(isle, (area, happened) => {
  let changed = false
  let key = area.site.nextId
  const ranges = area.ranges.map((r): Range => {
    if (!r.prey && !r.pack) return r
    changed = true
    const m = rangeNight(r, rangeLand(area, groundOf(area, r.id)!.cells))
    // One of them at the most is told apart, for whose it is (R425, calves.ts).
    const rng = createRng(isle.seed).fork(`calf:${area.id}:${r.id}:${isle.day}`), calf = bornTo(r, 'prey', m.born, key, isle.day + 1, rng) ?? bornTo(r, 'pack', m.young, key, isle.day + 1, rng)
    if (calf) key++
    if (m.born + m.young > 0) happened.push({ kind: 'born', area: area.id, range: r.id, n: m.born + m.young, ...(calf ? { calf } : {}) })
    if (m.starved > 0) happened.push({ kind: 'starved', area: area.id, range: r.id, n: m.starved, of: r.pack!.kind })
    return settledRange({ ...r, young: [...(r.young ?? []), ...(calf ? [calf] : [])], prey: r.prey && m.prey > 0 ? { kind: r.prey.kind, n: m.prey } : null, pack: r.pack && m.hunters > 0 ? { kind: r.pack.kind, n: m.hunters } : null })
  })
  return [changed ? { ...area, ranges, ...(key === area.site.nextId ? {} : { site: { ...area.site, nextId: key } }) } : area, 0]
})

/** Once a month: what is over a breeding range's keep goes into the hunted one beside it, or is sold; then the guns go out. */
export const guns = (isle: Isle): Passed & { readonly paidM: number } => overRanges(isle, (area, happened) => {
  let paidM = 0, heads = area.shot
  const rows = new Map(area.ranges.map((r) => [r.id, { ...r }]))
  const set = (id: number, change: Partial<Range>): void => { rows.set(id, { ...rows.get(id)!, ...change }) }
  const landOf = (id: number) => rangeLand(area, groundOf(area, id)!.cells)
  // Whoever has a name among them is no hunter's and nobody's to send off (R425).
  const keepOf = (r: Range): number => Math.max(namedIn(r).pack, r.keep ?? Infinity)
  // A breeding range sends what is over its keep into the hunted one beside it, before the guns go out.
  for (const r of [...rows.values()]) {
    if (!r.pack || r.hunted || r.pack.n <= keepOf(r)) continue
    const to = [...rows.values()].find((q) => q.id !== r.id && (!q.pack || q.pack.kind === r.pack!.kind) && q.hunted && touching(groundOf(area, r.id)!, groundOf(area, q.id)!))
    const n = r.pack.n - keepOf(r)
    if (to) {
      set(to.id, { pack: { kind: r.pack.kind, n: (to.pack?.n ?? 0) + n } })
      happened.push({ kind: 'moved', area: area.id, range: r.id, to: to.id, n })
    } else {
      const m = n * HUNTER[r.pack.kind].eggM * 0.5
      paidM += m
      happened.push({ kind: 'sold', area: area.id, range: r.id, n, paidM: m })
    }
    set(r.id, { pack: keepOf(r) > 0 ? { kind: r.pack.kind, n: keepOf(r) } : null })
  }
  for (const r of [...rows.values()]) {
    if (!r.hunted) continue
    // Hunters shoot down to the keep; with none set, to the card's suggestion.
    const keep = Math.max(namedIn(r).pack, r.keep ?? suggestedKeep(landOf(r.id), r.prey?.kind))
    if (!r.pack || r.pack.n <= keep) continue
    const shot = Math.min(RANGE.huntersMost, r.pack.n - keep)
    const m = shot * HUNTER[r.pack.kind].killM * RANGE.killShare
    paidM += m
    set(r.id, { pack: r.pack.n > shot ? { kind: r.pack.kind, n: r.pack.n - shot } : null })
    heads = { ...heads, [r.pack.kind]: (heads?.[r.pack.kind] ?? 0) + shot }
    happened.push({ kind: 'shot', area: area.id, range: r.id, n: shot, paidM: m })
  }
  return [area.ranges.some((r) => rows.get(r.id)!.pack !== r.pack) ? { ...area, ranges: area.ranges.map((r) => rows.get(r.id)!), ...(heads ? { shot: heads } : {}) } : area, paidM]
})

/** What the island is held for, a month, besides the lease's share of what comes in: the lease, and the bank's of what is owed. */
export const heldFor = (isle: Isle): number => (isle.town ? 0 : HOLD.leaseM) + isle.loanM * LOAN.dayShare
/** What a month costs, $M: the keepers of every area, the lease and the bank. */
export const billsM = (isle: Isle): number => heldFor(isle) + readIsle(isle).areas.reduce((n, a) => n + a.costsM, 0)
/** The same by the lines of the books. */
export const billsBy = (isle: Isle): Readonly<Books> => {
  const areas = readIsle(isle).areas, of = (m: (a: (typeof areas)[number]) => number): number => areas.reduce((n, a) => n + m(a), 0)
  return { lease: isle.town ? 0 : HOLD.leaseM, bank: isle.loanM * LOAN.dayShare, guards: of((a) => a.guardsM), wages: of((a) => a.wagesM), upkeep: of((a) => a.costsM - a.guardsM - a.wagesM) }
}
/** What the lease's share of `inM` of one month comes to, besides what it takes at any rate, $M. */
export const leaseShareOf = (isle: Isle, inM: number): number => (isle.town ? 0 : HOLD.leaseShare * Math.max(0, Math.min(inM, HOLD.richM) - HOLD.clearM) + HOLD.richShare * Math.max(0, inM - HOLD.richM))
/** The money in of the last 1,080 ticks, about: this month's `inM`, and of the last month's what is not a month ago yet. */
export const lastMonthM = (isle: Pick<Isle, 'nights'>, tick: number, inM: number): number => inM + (isle.nights.at(-1)?.inM ?? 0) * (1 - ofMonth(tick) / MONTH_TICKS)
/** The lease's share of the next money in, $M of each: the same all through a month, by what came in over the last. */
export const leaseTakes = (isle: Isle, tick: number, inM: number): number => { const m = lastMonthM(isle, tick, inM); return m > 0 ? leaseShareOf(isle, m) / m : 0 }

/** Which letter that counts guests comes after the one that lies there: in the first months the next; after them the last of them alone, and none where this one was written then or later (R395). */
function after({ letter, day }: Isle): { readonly open: number; readonly waits?: true } {
  if (day + 2 < LETTER_ONCE.from) return { open: letter.open + 1 }
  const last = LETTERS.length - 1, counted = (letter.from ?? 0) + 1 >= LETTER_ONCE.from
  return counted || letter.open >= last ? { open: LETTERS.length } : { open: last, waits: true }
}
/** The next letter is here: what it asks is set by what is here now (ask.ts), and the month that runs is counted, unless half of it is over. */
function opens(isle: Isle, tick: number): Isle {
  const { at: _, waits: __, ...letter } = isle.letter, next = asksNow({ ...isle, letter: { ...letter, from: isle.day } })
  return ofMonth(tick) * 2 < MONTH_TICKS ? next : { ...next, letter: { ...next.letter, by: next.letter.by + 1 } }
}
/** Asked at every tick: the next letter, once its time has come. */
export const letterComes = (isle: Isle, tick: number): Isle => (isle.letter.at !== undefined && tick >= isle.letter.at ? opens(isle, tick) : isle)
/** Once a month: the Book of Records writes as soon as its number could be had. */
export function recordComes(isle: Isle, tick: number): Isle {
  const l = LETTERS[isle.letter.open]
  return isle.letter.waits && l && isle.guests >= l.ask * LETTER_ONCE.share ? opens(isle, tick) : isle
}

function decided(isle: Isle, tick: number, how: LetterOutcome['how'], happened: Happened[]): Isle {
  const l = letterNow(isle)!, went = after(isle), paidM = how === 'met' ? l.paysM : how === 'late' ? l.paysM * LATE.share : 0
  happened.push({ kind: 'letter', id: l.id, how, paidM, ask: l.ask })
  return {
    ...isle, cashM: isle.cashM + paidM,
    letter: { ...went, late: false, by: isle.letter.by, from: isle.day, ...(went.waits || !LETTERS[went.open] ? {} : { at: tick + months(ISLE_MONTH.post) }), decided: [...isle.letter.decided, { id: l.id, day: isle.day + 1, how }] },
  }
}

/** The letter is met as the guests on the island reach its ask. The next comes a while after (day-1 met the first soon after he had landed and had the second in the same breath). */
export function lettersMet(isle: Isle, tick: number): Passed {
  const happened: Happened[] = [], l = letterNow(isle)
  return { isle: l && staying(isle) >= l.ask ? decided(isle, tick, isle.letter.late ? 'late' : 'met', happened) : isle, happened }
}
/** The end of its month: more months once, for less money (LATE); else missed, and the next one comes all the same. */
export function letterDue(isle: Isle, tick: number): Passed {
  const happened: Happened[] = [], l = letterNow(isle)
  if (!l || isle.day + 1 < isle.letter.by) return { isle, happened }
  const far = l.ask > LETTERS[isle.letter.open]!.ask && staying(isle) < l.ask * (1 - LATE.near)
  if (isle.letter.late || far) return { isle: decided(isle, tick, 'missed', happened), happened }
  happened.push({ kind: 'letter', id: l.id, how: 'more', paidM: 0, ask: l.ask })
  return { isle: { ...isle, letter: { ...isle.letter, late: true, by: isle.letter.by + LATE.days } }, happened }
}

/**
 * Each heart's wish, once what it asks for stands: paid, and the next one asked a while after (ISLE_MONTH.post). One at a time from
 * each heart: a loop drawn well stood for four of the groom's at once, and they were over before one was read (R281).
 */
export function wishesMet(isle: Isle, tick: number): Passed {
  const happened: Happened[] = []
  let next = isle
  for (const { id: heart } of inOrder(isle)) {
    const w = wishNow(next, heart)
    if (!w?.done) continue
    happened.push({ kind: 'wish', heart, id: w.id, paidM: w.paysM })
    const gift = WISH_GIVES[w.id]
    if (gift && !next.bred.jars.some((j) => j.copy === gift[1])) next = { ...next, bred: withJars(next.bred, [{ trait: gift[0], copy: gift[1], of: null }], happened) }
    next = { ...next, cashM: next.cashM + w.paysM, wishes: { ...next.wishes, [heart]: (next.wishes[heart] ?? 0) + 1 }, asks: { ...next.asks, [heart]: tick + months(ISLE_MONTH.post) } }
  }
  return { isle: askable(next, tick), happened }
}

/**
 * Nobody asks for what cannot be had (where.ts): a wish that nothing on its heart's ground lets stand waits behind the first that
 * can be done now; where none can, that heart is quiet for a while. And whoever has been quiet long enough asks again.
 */
export function askable(isle: Isle, tick: number): Isle {
  const quiet = Object.entries(isle.asks).filter(([, till]) => till !== undefined && till > tick)
  let next = quiet.length < Object.keys(isle.asks).length ? { ...isle, asks: Object.fromEntries(quiet) as Isle['asks'] } : isle
  for (const { id: heart } of inOrder(isle)) {
    const w = wishNow(next, heart)
    if (!w || w.done || whereOf(next, heart, w.id)) continue
    const at = next.wishes[heart] ?? 0, order = orderOf(next, heart), can = order.find((id, i) => i > at && whereOf(next, heart, id) !== null)
    next = can ? { ...next, order: { ...next.order, [heart]: [...order.slice(0, at), can, ...order.slice(at).filter((id) => id !== can)] } } : { ...next, asks: { ...next.asks, [heart]: tick + months(ISLE_MONTH.post) } }
  }
  return next
}
