/**
 * Made-up computers (R464), and what is given up on each: it comes to rest, on the side that is slow, within its time, and never goes to and fro.
 * Each has a screen, a page that takes so many milliseconds a picture and a card that takes so many, with everything drawn. The page begins a picture as the screen shows one, the card works beside it and is
 * at most one picture behind: so the slower of the two says how often there is a new one, and the page's own time and the browser's say only the page's.
 */
import { describe, expect, it } from 'vitest'
import { EVEN, begins, elsewhere, halts, interrupted, next, restOf, type Even, type Levers, type Rest, type Side, type Told } from './decide.ts'

const LEVERS: Levers = { page: [1, 0.86, 0.74, 0.64, 0.55], card: [1, 0.8, 0.64, 0.5, 0.4] }
interface Computer {
  /** Pictures a second of its screen. */
  readonly hertz?: number
  /** Milliseconds a picture with everything drawn, at a second of the play. */
  readonly page: (s: number) => number
  readonly card: (s: number) => number
  /** What its steps really leave, where that is not what is guessed. */
  readonly leaves?: Partial<Record<Side, readonly number[]>>
  /** The browser tells the card's time. */
  readonly tells?: boolean
  /** Whatever is done, no picture sooner than this, ms. */
  readonly capped?: number
}
interface Second { readonly at: number; readonly even: Even; readonly shown: number; readonly late: number }

/** So many seconds played on it: every change of what is given up, and each second's pictures and how many were late. */
function played(c: Computer, seconds: number, rest: Rest | null = null): { readonly even: Even; readonly changes: readonly { readonly at: number; readonly page: number; readonly card: number; readonly every: number }[]; readonly each: readonly Second[] } {
  const tick = 1000 / (c.hertz ?? 60), left = { page: c.leaves?.page ?? LEVERS.page, card: c.leaves?.card ?? LEVERS.card }, changes: { at: number; page: number; card: number; every: number }[] = [], each: Second[] = []
  let even = begins(LEVERS, rest), at = 0, cardFree = 0, last = 0, second: { shown: number; late: number } = { shown: 0, late: 0 }, s = 0
  while (at < seconds * 1000) {
    const page = c.page(at / 1000) * left.page[even.page]!, card = c.card(at / 1000) * left.card[even.card]!, done = at + page
    cardFree = Math.max(cardFree, done) + card
    // The next: when the page is free, the card no more than a picture behind, and ours is due.
    const free = Math.max(done, cardFree - tick, at + (c.capped ?? 0) - 1, at + (even.every - 0.5) * tick)
    at = Math.ceil(free / tick - 1e-6) * tick
    const gap = at - last, told: Told = { gap, tick: even.every > 1 ? tick : gap, page, card: c.tells ? card : null }, was = even
    last = at
    even = next(even, told)
    if (was.page !== even.page || was.card !== even.card || was.every !== even.every) changes.push({ at: at / 1000, page: even.page, card: even.card, every: even.every })
    second.shown++
    if (gap > Math.max(even.every * tick, 1000 / 60) * EVEN.late) second.late++
    if (at / 1000 >= s + 1) { each.push({ at: s++, even, ...second }); second = { shown: 0, late: 0 } }
  }
  return { even, changes, each }
}
const always = (ms: number) => (): number => ms
/** Some noise, the same every time. */
const noisy = (ms: number, by: number) => (s: number): number => { const r = Math.sin(s * 12.9898) * 43758.5453; return ms + by * (r - Math.floor(r)) }
/** It is even in nearly every one of the seconds from here on. */
const evenFrom = (r: ReturnType<typeof played>, from: number): number => { const all = r.each.filter((e) => e.at >= from); return all.filter((e) => e.late <= Math.ceil(e.shown * 0.1)).length / all.length }

const rests = (r: ReturnType<typeof played>): void => {
  // Five minutes: in the last of them at most one step is tried, and taken back.
  expect(r.changes.filter((c) => c.at > 240).length, JSON.stringify(r.changes)).toBeLessThanOrEqual(2)
  expect(evenFrom(r, 12), JSON.stringify(r.changes)).toBeGreaterThan(0.93)
}

describe('fourteen computers, five minutes each in one place', () => {
  it.each<readonly [string, Computer, { readonly page: readonly [number, number]; readonly card: readonly [number, number]; readonly every?: number; readonly by?: number }]>([
    ['a fast one gives up nothing', { page: always(6), card: always(3) }, { page: [0, 0], card: [0, 0], every: 1 }],
    ['a slow page, the card told of: the page alone', { page: always(21), card: always(4), tells: true }, { page: [1, 4], card: [0, 0], every: 1, by: 7 }],
    ['a slow page, the card not told of: the page alone', { page: always(21), card: always(4) }, { page: [1, 4], card: [0, 0], every: 1, by: 7 }],
    ['a slow card, told of: the card alone', { page: always(4), card: always(26), tells: true }, { page: [0, 0], card: [2, 4], every: 1, by: 7 }],
    ['a slow card, not told of: the card alone', { page: always(4), card: always(26) }, { page: [0, 0], card: [2, 4], every: 1, by: 7 }],
    ['a page too slow for its steps, and a card that is early: the card is let be', { page: always(60), card: always(4), tells: true }, { page: [0, 4], card: [0, 0], every: 2 }],
    ['both slow', { page: always(20), card: always(24), tells: true }, { page: [1, 4], card: [1, 4], every: 1, by: 12 }],
    ['both slow, the card not told of', { page: always(20), card: always(24) }, { page: [1, 4], card: [1, 4], every: 1, by: 12 }],
    ['one that jitters, now and then a long one', { page: (s) => (Math.floor(s * 60) % 97 === 0 ? 60 : noisy(7, 4)(s)), card: always(5) }, { page: [0, 0], card: [0, 0], every: 1 }],
    ['one held at thirty whatever is done: everything, at an even thirty', { page: always(5), card: always(4), capped: 33.3 }, { page: [0, 0], card: [0, 0], every: 2 }],
    ['one far too slow for sixty: an even thirty, with what thirty can have', { page: always(45), card: always(30), tells: true }, { page: [1, 4], card: [0, 3], every: 2 }],
    ['one too slow for thirty as well: an even twenty, with what twenty can have', { page: always(75), card: always(10), tells: true }, { page: [2, 4], card: [0, 0], every: 3, by: 22 }],
    ['a screen of 120 it can follow: all of it', { hertz: 120, page: always(5), card: always(4) }, { page: [0, 0], card: [0, 0], every: 1 }],
    ['a screen of 120 it cannot: every second picture of it, and nothing given up', { hertz: 120, page: always(6), card: always(10.5) }, { page: [0, 0], card: [0, 0], every: 2 }],
  ])('%s', (_, computer, { page, card, every, by }) => {
    const r = played(computer, 300)
    rests(r)
    const says = JSON.stringify({ changes: r.changes, levers: r.even.levers })
    expect(r.even.page, says).toBeGreaterThanOrEqual(page[0]); expect(r.even.page, says).toBeLessThanOrEqual(page[1])
    expect(r.even.card, says).toBeGreaterThanOrEqual(card[0]); expect(r.even.card, says).toBeLessThanOrEqual(card[1])
    if (every !== undefined) expect(r.even.every, says).toBe(every)
    if (by !== undefined) expect(evenFrom(r, by), says).toBeGreaterThan(0.93)
  })
})

describe('as he plays', () => {
  it('goes down within some two seconds of trouble, and has given everything back a while after it is over', () => {
    const r = played({ page: (s) => (s >= 40 && s < 80 ? 21 : 8), card: always(4), tells: true }, 200)
    expect(r.changes.filter((c) => c.at < 40)).toEqual([])
    expect(r.changes[0]!.at).toBeLessThan(42)
    expect(r.each.filter((e) => e.at >= 46 && e.at < 80).every((e) => e.late <= 6), JSON.stringify(r.changes)).toBe(true)
    // Slowly: no step sooner than eight seconds after the one before.
    const back = r.changes.filter((c) => c.at > 80)
    expect(back[0]!.at).toBeGreaterThan(80 + EVEN.ease - 1.5)
    back.slice(1).forEach((c, i) => expect(c.at - back[i]!.at).toBeGreaterThan(EVEN.ease))
    expect([r.even.page, r.even.card]).toEqual([0, 0])
  })
  it('tries a step up that proved too much once more, after longer, and then leaves it alone', () => {
    const r = played({ page: always(4), card: always(20), leaves: { card: [1, 0.8, 0.4, 0.3, 0.2] } }, 300), ups = r.changes.filter((c, i) => i > 0 && c.card < r.changes[i - 1]!.card).map((c) => c.at), last = ups.slice(-3)
    // The first of them all hold; the last two are the same step.
    expect(last[2]! - last[1]!, JSON.stringify(ups)).toBeGreaterThan((last[1]! - last[0]!) * 1.5)
    expect(r.changes.filter((c) => c.at > last[2]! + EVEN.blame), JSON.stringify(r.changes)).toEqual([])
  })
  /** Other programs come and go every ten seconds, for so many seconds; each takes its share of the computer while it is there. */
  const busy = (until: number, by: number) => (s: number): number => (s < until && s % 20 >= 10 ? by : 1)
  it.each<readonly [string, (by: (s: number) => number) => Computer]>([
    ['the page', (by) => ({ page: (s) => 11 * by(s), card: always(4), tells: true })],
    ['the page, the card not told of', (by) => ({ page: (s) => 11 * by(s), card: always(4) })],
    ['the card', (by) => ({ page: always(4), card: (s) => 12 * by(s), tells: true })],
    ['the card, not told of', (by) => ({ page: always(4), card: (s) => 12 * by(s) })],
    ['both', (by) => ({ page: (s) => 11 * by(s), card: (s) => 11 * by(s), tells: true })],
    ['both, and even thirty is hard', (by) => ({ page: (s) => 14 * by(s) * by(s), card: (s) => 9 * by(s), tells: true })],
  ])('comes to rest while other programs come and go every ten seconds: %s', (_, computer) => {
    const r = played(computer(busy(1e9, 1.8)), 300), late = r.changes.filter((c) => c.at > 100)
    expect(late, JSON.stringify(r.changes)).toEqual([])
  })
  it('gives back what it had left alone when the load is plainly another for half a minute, and where he is somewhere else', () => {
    // Another program is there for half a minute in each minute, long enough away for every step to be given back; at 400 s it is gone for good.
    const r = played({ page: (s) => 11 * (s < 400 && s % 60 >= 30 ? 1.8 : 1), card: always(4), tells: true }, 600), left = r.each.find((e) => e.at >= 380)!.even, says = JSON.stringify(r.changes)
    expect(left.given.page.left, says).not.toBe(null)
    // Twice it had to be taken again; from then on it is let be, though there is room in every other half minute.
    expect(r.changes.filter((c) => c.at > 160 && c.at < 400), says).toEqual([])
    expect(r.even.page, says).toBe(0)
    expect(elsewhere(left).given.page.left).toBe(null)
  })
  it('takes a step that did not help back, and tries the other side', () => {
    // It looks like the card, for the page is done early; but what holds the picture up is what the page asks for, and the page's steps are what helps.
    const r = played({ page: always(6), card: (s) => (s < 0 ? 0 : 22), leaves: { card: [1, 1, 1, 1, 1] } }, 60)
    expect(r.changes.some((c) => c.card > 0), 'it tried the card').toBe(true)
    expect(r.changes.some((c) => c.page > 0 && c.card === 0), 'and then the page').toBe(true)
    expect(r.even.card).toBe(0)
  })
  it('hears nothing of what is made once as the game opens, or as he comes down into his park', () => {
    // Two seconds of pictures three times too long, as each zone is built; then all is well.
    const opens = played({ page: (s) => (s < 2 ? 45 : 6), card: always(3) }, 60)
    expect(opens.changes).toEqual([])
    let e = opens.even
    e = interrupted(e, EVEN.comes)
    for (let i = 0; i < 25; i++) e = next(e, { gap: 50, tick: 50, page: 45, card: null })
    for (let i = 0; i < 600; i++) e = next(e, { gap: 1000 / 60, tick: 1000 / 60, page: 6, card: null })
    expect([e.page, e.card, e.pace]).toEqual([0, 0, 0])
  })
  it('begins where it came to rest last time, and stays there', () => {
    const slow: Computer = { page: always(4), card: always(26), tells: true }, first = played(slow, 60), again = played(slow, 60, restOf(first.even))
    expect(first.changes.length).toBeGreaterThan(0)
    expect(again.changes, JSON.stringify(again.changes)).toEqual([])
  })
  it('takes for nothing what says nothing: one long picture, a tab he left, what was kept by nobody it knows', () => {
    let e = begins(LEVERS)
    for (let i = 0; i < 600; i++) { if (i % 150 === 149) e = interrupted(e); const gap = i % 45 === 20 ? 400 : 1000 / 60; e = next(e, { gap, tick: gap, page: 5, card: null }) }
    expect([e.page, e.card, e.every]).toEqual([0, 0, 1])
    expect(begins(LEVERS, { page: 99, card: Number.NaN, pace: 7 })).toMatchObject({ page: 4, card: 0, pace: 2 })
  })
  it('does not take a screen for a faster one because a busy browser asks twice at once', () => {
    let e = begins(LEVERS)
    for (let i = 0; i < 6000; i++) { const gap = 6 + 21 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1); e = next(e, { gap, tick: gap, page: 6, card: 3 }) }
    expect(e.screen).toBeGreaterThan(13)
    expect(e.every).toBeLessThanOrEqual(3)
  })
  it('takes one long wait for a halt, and long pictures with short ones between for what they are', () => {
    expect(halts(3000, [17, 17, 17, 17, 17, 17])).toBe(true)
    expect(halts(900, [17, 17])).toBe(false)
    const told: boolean[] = [], lately: number[] = []
    for (let i = 0; i < 40; i++) { const gap = i % 2 ? 90 : 2600; told.push(halts(gap, lately.slice(-EVEN.lately))); lately.push(gap) }
    expect(told.filter(Boolean)).toHaveLength(1)
  })
  it('gives nothing back while a page lies over the island, however long and however quick that is', () => {
    const slow = played({ page: always(4), card: always(26), tells: true }, 40).even
    expect(slow.card).toBeGreaterThan(0)
    let e = slow
    for (let i = 0; i < 60 * 90; i++) e = next(interrupted(e), { gap: EVEN.aim, tick: EVEN.aim, page: 1, card: 0.5 })
    expect([e.page, e.card, e.pace]).toEqual([slow.page, slow.card, slow.pace])
  })
  it('does not wait for ever where a picture takes a second: within a quarter of a minute it has given up what there is', () => {
    const r = played({ page: always(25), card: always(1100) }, 40)
    expect(r.changes[0]!.at, JSON.stringify(r.changes)).toBeLessThan(9)
    expect(r.each.at(-1)!.even.card, JSON.stringify(r.changes)).toBe(4)
    expect(r.changes.find((c) => c.card === 4)!.at).toBeLessThan(15)
  })
  it('leaves a side with nothing to give up alone: the night has no steps for the card', () => {
    const night: Levers = { page: LEVERS.page, card: [1] }
    let e = begins(night)
    for (let i = 0; i < 1200; i++) { const gap = i % 2 ? 1000 / 60 : 2000 / 60; e = next(e, { gap, tick: gap, page: 6, card: 24 }) }
    expect(e.card).toBe(0)
    expect(e.pace).toBe(1)
  })
})
